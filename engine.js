// engine.js — v8 Battle Engine: Distinct Sprites, Armor & Splash, Traps, Balanced Combat, Scaled Enemy AI
const Engine = (() => {
  const W = 520, H = 720;
  let canvas, ctx;
  let raf = null, lastTs = 0, animTime = 0;
  let running = false;
  let timer = 180;
  let energy = 5, maxEnergy = 10, baseRegen = 0.68;
  let selectedHandIdx = -1;
  let deckIds = [];
  let hand = [], queue = [];
  let entities = [], bullets = [], bombs = [], fx = [];
  let towers = [];
  let strikes = [], smokes = [], mode = 'standard';
  const has = (u, perk) => !!u.perks && u.perks.includes(perk);
  // Suppressed soldiers and targets inside smoke can't be aimed at from a distance
  const unseen = (s, t) => {
    const d = Math.hypot(t.x - s.x, t.y - s.y);
    return blocked(s, t) || (d > 60 && t.unitClass === 'infantry' && !!roomAt(t)) || (d > 60 && grass.some(([x, y]) => Math.hypot(t.x - x, t.y - y) < 38)) || (has(t, 'quiet') && d > 110) || (d > 50 && !has(s, 'mask') && smokes.some(c => Math.hypot(t.x - c.x, t.y - c.y) < 60));
  };
  let mapId = 'grass', mapTrenches = [], crossings = null;
  const THEMES = {
    grass: null,
    snow: { water: '#0b2b45', shore: '#9fc4d6', land: '#dfe9ee', spot: 'rgba(140,170,190,0.35)' },
    city: { water: '#173447', shore: '#c99a45', land: '#807663', spot: 'rgba(201,154,69,0.35)' },
    ruins: { water: '#1c2f38', shore: '#55574f', land: '#8b8c85', spot: 'rgba(40,40,36,0.35)' },
    desert: { water: '#1d5560', shore: '#a9753f', land: '#d3ad6a', spot: 'rgba(130,90,40,0.28)' }
  };

  const MAPS = {
    grass: ['Training Yard', 'A bridge on the left and a causeway on the right.'],
    snow: ['Frozen Pass', 'One central crossing. The hill gives ground troops extra range.'],
    desert: ['Desert Trenches', 'Dug trenches that either side can use.'],
    city: ['Brass Citadel', 'Three narrow bridges. Walls block ground fire.'],
    crater: ["Warlord's Front", 'Three lanes. Shell craters give cover.'],
    jungle: ['Jungle River', 'Troops in tall grass are hidden until enemies get close.'],
    airfield: ['Airfield', 'No river and nowhere to hide.'],
    ruins: ['Concrete Jungle', 'Infantry hide inside ruined rooms until enemies get close.']
  };
  let mapPick = null, lastMap = null, forced = null, gaps = [], walls = [], grass = [], rooms = [];
  const roomAt = t => rooms.find(([x, y]) => Math.abs(t.x - x) < 30 && Math.abs(t.y - y) < 28);
  const blocked = (s, t) => walls.length && s.cardId && s.moveType !== 'air' && t.moveType !== 'air' && s.weaponType !== 'Mortar' &&
    walls.some(([x, y, w, h]) => [...Array(12).keys()].some(i => {
      const px = s.x + (t.x - s.x) * i / 12, py = s.y + (t.y - s.y) * i / 12;
      return px >= x && px <= x + w && py >= y && py <= y + h;
    }));

  // Top half of the Brass Citadel; the bottom half is the same turned around
  const CITY_TOP = [[176, 20, 9, 210], [185, 221, 30, 9], [96, 66, 66, 9], [96, 66, 9, 60], [100, 250, 44, 9], [135, 250, 9, 46],
    [150, 276, 62, 9], [222, 252, 9, 52], [222, 252, 34, 9], [340, 97, 74, 9], [340, 97, 9, 166], [290, 254, 59, 9], [405, 97, 9, 190], [248, 296, 110, 9], [84, 18, 70, 40]];
  const turn = ([x, y, w, h]) => [W - x - w, 720 - y - h, w, h];
  // Two L-shaped bridges, each made of two rectangles
  const CITY_BRIDGES = [[100, 318, 100, 40], [100, 356, 50, 46]];
  CITY_BRIDGES.push(...CITY_BRIDGES.map(turn));
  let spans = [];

  const inBox = (x, y, [bx, by, bw, bh], pad = 0) => x >= bx - pad && x <= bx + bw + pad && y >= by - pad && y <= by + bh + pad;
  function walkable(x, y) {
    if (x < WATER_LEFT_X + 10 || x > W - WATER_LEFT_X - 10 || y < 30 || y > 690) return false;
    if (y > RIVER_TOP && y < RIVER_BOT && !spans.some(r => inBox(x, y, r))) return false;
    return !walls.some(w => inBox(x, y, w, 6));
  }
  function clear(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8);
    for (let i = 1; i < n; i++) if (!walkable(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
    return true;
  }
  // Breadth-first search from the goal, so each cell points one step closer to it
  function route(u, goal) {
    const S = 12, C = 44, R = 60;
    const cell = p => Math.max(0, Math.min(R - 1, Math.floor(p.y / S))) * C + Math.max(0, Math.min(C - 1, Math.floor(p.x / S)));
    const mid = i => ({ x: (i % C + 0.5) * S, y: (Math.floor(i / C) + 0.5) * S });
    const start = cell(u), end = cell(goal), next = new Map([[end, end]]), queueCells = [end];
    for (let q = 0; q < queueCells.length && !next.has(start); q++) {
      const i = queueCells[q];
      [1, -1, C, -C].forEach(step => {
        const j = i + step;
        if (j < 0 || j >= C * R || next.has(j)) return;
        const p = mid(j);
        if (j !== start && !walkable(p.x, p.y)) return;
        next.set(j, i); queueCells.push(j);
      });
    }
    if (!next.has(start)) return null;
    let i = next.get(start), best = mid(i);
    for (let k = 0; k < 8 && i !== end; k++) { i = next.get(i); if (clear(u, mid(i))) best = mid(i); }
    return best;
  }

  function drawCitadel() {
    const box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const disc = (c, x, y, r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
    // cobbles, then water between the shores
    ctx.strokeStyle = 'rgba(40,30,15,0.18)'; ctx.lineWidth = 1;
    for (let y = 30; y < 700; y += 16) for (let x = 90 + (y % 32 ? 9 : 0); x < 424; x += 18) ctx.strokeRect(x, y, 16, 13);
    box('#10384f', 80, RIVER_TOP - 6, W - 160, RIVER_BOT - RIVER_TOP + 12);
    ctx.strokeStyle = 'rgba(150,200,220,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const x = 160 + (i * 47) % 190, y = 328 + (i % 4) * 20; ctx.beginPath(); ctx.arc(x + Math.sin(animTime + i) * 4, y, 7, 0.3, 2.8); ctx.stroke(); }
    // brass plated bridges with rivets and spiked pillars
    CITY_BRIDGES.forEach(([x, y, w, h]) => box('#3b2a12', x - 3, y - 2, w + 6, h + 4));
    CITY_BRIDGES.forEach(([x, y, w, h]) => {
      box('#a9813a', x, y, w, h);
      for (let py = y + 3; py < y + h - 4; py += 10) { box('#c9a24f', x + 3, py, w - 6, 6); disc('#5a4017', x + 7, py + 3, 1.6); disc('#5a4017', x + w - 7, py + 3, 1.6); }
    });
    [[98, 320], [98, 400], [152, 400], [152, 358], [202, 318], [202, 356]].flatMap(([x, y]) => [[x, y], [W - x, 720 - y]]).forEach(([x, y]) => {
      box('#4a3614', x - 5, y - 4, 10, 10); box('#c99a45', x - 3, y - 20, 6, 20); box('#e8c56a', x - 5, y - 14, 10, 3);
      ctx.fillStyle = '#e8c56a'; ctx.beginPath(); ctx.moveTo(x - 5, y - 20); ctx.lineTo(x, y - 31); ctx.lineTo(x + 5, y - 20); ctx.fill();
    });
    // turret platforms
    [146, 374].forEach(x => [215, 505].forEach(y => { disc('#4a3614', x, y, 30); disc('#b98f3f', x, y, 27); disc('#6d5326', x, y, 22); }));
    walls.filter((w, i) => !(w[2] === 70)).forEach(([x, y, w, h]) => {
      box('rgba(0,0,0,0.35)', x + 3, y + 4, w, h); box('#5b4a36', x, y, w, h); box('#caa052', x, y, w > h ? w : 4, w > h ? 4 : h);
      for (let i = 5; i < Math.max(w, h); i += 14) disc('#f0d488', w > h ? x + i : x + w / 2 + 1, w > h ? y + h / 2 + 1 : y + i, 1.5);
    });
    // domed hall, chimneys and clock tower in opposite corners
    const landmark = (ox, oy) => {
      box('#6d5636', ox, oy + 18, 28, 24); disc('#d9ad52', ox + 14, oy + 18, 14); box('#d9ad52', ox + 12, oy - 2, 4, 8); disc('#2a2118', ox + 14, oy + 31, 5);
      [32, 42].forEach((cx, k) => {
        box('#574330', ox + cx, oy + 12, 7, 30); box('#caa052', ox + cx - 1, oy + 12, 9, 4);
        for (let i = 0; i < 3; i++) { const t = (animTime * 0.5 + i / 3 + k * 0.2) % 1; disc(`rgba(215,210,200,${0.5 * (1 - t)})`, ox + cx + 3 + t * 9, oy + 9 - t * 26, 3 + t * 5); }
      });
      box('#7a6040', ox + 52, oy + 8, 18, 34); ctx.fillStyle = '#d9ad52'; ctx.beginPath(); ctx.moveTo(ox + 50, oy + 8); ctx.lineTo(ox + 61, oy - 10); ctx.lineTo(ox + 72, oy + 8); ctx.fill();
      disc('#f4ecd4', ox + 61, oy + 18, 7);
      ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ox + 61, oy + 13); ctx.lineTo(ox + 61, oy + 18); ctx.lineTo(ox + 65, oy + 20); ctx.stroke();
    };
    landmark(84, 18); landmark(W - 154, 662);
  }

  function setMap(arenaIdx) {
    const pool = ['grass', 'snow', 'desert', 'city', 'crater'].slice(0, arenaIdx + 1);
    if (arenaIdx >= 1) pool.push('jungle');
    if (arenaIdx >= 2) pool.push('airfield');
    if (arenaIdx >= 3) pool.push('ruins');
    if (forced && pool.includes(forced)) mapPick = forced;
    if (!pool.includes(mapPick)) {
      const fresh = pool.filter(m => m !== lastMap);
      mapPick = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    }
    mapId = mapPick;
    crossings = crossings || [BRIDGE_X1, BRIDGE_X2, CAUSEWAY_X1, CAUSEWAY_X2];
    // Frozen Pass has a single wide crossing in the middle, with open water on both sides
    [BRIDGE_X1, BRIDGE_X2, CAUSEWAY_X1, CAUSEWAY_X2] = mapId === 'snow' ? [196, 324, 196, 324] : crossings;
    mapTrenches = mapId === 'desert' ? [[146, 278], [374, 278], [146, 448], [374, 448]].map(([x, y]) => ({ x, y, hp: 1 })) : [];
    if (mapId === 'crater') mapTrenches = [[200, 265], [320, 285], [140, 455], [380, 465], [260, 235], [260, 500]].map(([x, y]) => ({ x, y, hp: 1 }));
    gaps = mapId === 'city' ? [[122, 170], [236, 284], [350, 398]] : mapId === 'crater' ? [[110, 180], [225, 295], [340, 410]]
      : mapId === 'airfield' ? [[88, 432]] : [[BRIDGE_X1, BRIDGE_X2], [CAUSEWAY_X1, CAUSEWAY_X2]];
    walls = mapId === 'city' ? [...CITY_TOP, ...CITY_TOP.map(turn)] : [];
    if (mapId === 'city') gaps = [[100, 150], [370, 420]];
    rooms = mapId === 'ruins' ? [[205, 252], [315, 252], [205, 468], [315, 468]] : [];
    if (rooms.length) {
      walls = [[92, 300, 30, 9], [400, 300, 30, 9], [92, 420, 30, 9], [400, 420, 30, 9]];
      rooms.forEach(([x, y]) => walls.push([x - 36, y - 30, 8, 58], [x + 28, y - 30, 8, 58]));
    }
    spans = mapId === 'city' ? CITY_BRIDGES : gaps.map(([l, r]) => [l, RIVER_TOP, r - l, RIVER_BOT - RIVER_TOP]);
    grass = mapId === 'jungle' ? [[115, 270], [260, 250], [405, 290], [120, 455], [265, 480], [400, 440]] : [];
  }

  const onHill = u => mapId === 'snow' && u.moveType === 'ground' && Math.hypot(u.x - W / 2, u.y - (RIVER_TOP + RIVER_BOT) / 2) <= 66;
  let aiTimer = 2.4;
  let aiLevel = 1;
  let arena = null, aiEnergy = 5, aiNext = null;
  let keyMap = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };

  const WATER_LEFT_X = 76;
  const WATER_RIGHT_X = 444;
  const RIVER_TOP = 320;
  const RIVER_BOT = 400;
  let BRIDGE_X1 = 112, BRIDGE_X2 = 176;
  let CAUSEWAY_X1 = 330, CAUSEWAY_X2 = 418;

  const decor = { tufts: [], rocks: [] };
  for (let i = 0; i < 65; i++) {
    const x = WATER_LEFT_X + 12 + Math.random() * (WATER_RIGHT_X - WATER_LEFT_X - 24);
    const y = 38 + Math.random() * (H - 76);
    if (y > RIVER_TOP - 10 && y < RIVER_BOT + 10) continue;
    decor.tufts.push({ x, y, r: 4 + Math.random() * 5 });
  }
  for (let i = 0; i < 28; i++) {
    const x = WATER_LEFT_X + 16 + Math.random() * (WATER_RIGHT_X - WATER_LEFT_X - 32);
    const y = 40 + Math.random() * (H - 80);
    if (y > RIVER_TOP - 10 && y < RIVER_BOT + 10) continue;
    decor.rocks.push({ x, y, rx: 3 + Math.random() * 4, ry: 2 + Math.random() * 3 });
  }

  function init() {
    canvas = document.getElementById('battleCanvas');
    ctx = canvas.getContext('2d');
    canvas.addEventListener('click', onCanvasClick);
    window.addEventListener('keydown', onKeyDown);
    drawStatic();
  }

  function setKeybinds(binds) {
    if (binds) keyMap = { ...keyMap, ...binds };
  }

  function onKeyDown(e) {
    if (!running) return;
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
      if (idx >= 0 && idx < hand.length) {
        selectedHandIdx = (selectedHandIdx === idx) ? -1 : idx;
        renderHand();
      }
    } else if (e.code === 'Escape') {
      selectedHandIdx = -1;
      renderHand();
    }
  }

  function resetTowers() {
    towers = [
      { id: 'p_hq', team: 'player', isHQ: true, x: 260, y: 615, w: 120, h: 64, hp: 2300, maxHp: 2300, armor: 8, range: 175, dmg: 22, rof: 0.48, cd: 0, alive: true, angle: -Math.PI/2 },
      { id: 'p_left', team: 'player', isSniper: true, lane: 'left', x: 146, y: 505, r: 22, hp: 1150, maxHp: 1150, armor: 10, range: 255, dmg: 76, rof: 1.75, cd: 0, alive: true, angle: -Math.PI/2 },
      { id: 'p_right', team: 'player', isSniper: true, lane: 'right', x: 374, y: 505, r: 22, hp: 1150, maxHp: 1150, armor: 10, range: 255, dmg: 76, rof: 1.75, cd: 0, alive: true, angle: -Math.PI/2 },
      { id: 'e_hq', team: 'enemy', isHQ: true, x: 260, y: 105, w: 120, h: 64, hp: Math.round(2300 * (1 + (aiLevel - 1) * 0.14)), maxHp: Math.round(2300 * (1 + (aiLevel - 1) * 0.14)), armor: 8, range: 175, dmg: Math.round(22 * (1 + (aiLevel - 1) * 0.1)), rof: 0.48, cd: 0, alive: true, angle: Math.PI/2 },
      { id: 'e_left', team: 'enemy', isSniper: true, lane: 'left', x: 146, y: 215, r: 22, hp: Math.round(1150 * (1 + (aiLevel - 1) * 0.14)), maxHp: Math.round(1150 * (1 + (aiLevel - 1) * 0.14)), armor: 10, range: 255, dmg: Math.round(72 * (1 + (aiLevel - 1) * 0.1)), rof: 1.85, cd: 0, alive: true, angle: Math.PI/2 },
      { id: 'e_right', team: 'enemy', isSniper: true, lane: 'right', x: 374, y: 215, r: 22, hp: Math.round(1150 * (1 + (aiLevel - 1) * 0.14)), maxHp: Math.round(1150 * (1 + (aiLevel - 1) * 0.14)), armor: 10, range: 255, dmg: Math.round(72 * (1 + (aiLevel - 1) * 0.1)), rof: 1.85, cd: 0, alive: true, angle: Math.PI/2 }
    ];
  }

  // Show the current arena's map behind the start screen
  function preview(arenaIdx, next) {
    if (next) forced = next;
    if (!ctx || running) return MAPS[mapId];
    setMap(arenaIdx); drawStatic();
    return MAPS[mapId];
  }

  function retreat() { if (running) endBattle(false); }

  function start(playerDeckIds, avgPlayerLevel = 1, arenaIdx = 0, gameMode = 'standard') {
    mode = gameMode;
    arena = GAME_DATA.arenas[arenaIdx];
    setMap(arenaIdx);
    strikes = [];
    smokes = [];
    aiEnergy = 5;
    deckIds = [...playerDeckIds];
    buildEnemyDeck();
    aiLevel = Math.max(arena.level, Math.round(avgPlayerLevel));
    const shuffled = [...deckIds].sort(() => Math.random() - 0.5);
    hand = shuffled.slice(0, 4);
    queue = shuffled.slice(4);
    selectedHandIdx = -1;
    energy = 5; timer = 180;
    aiTimer = 2; aiNext = null;
    entities = []; bullets = []; bombs = []; fx = [];
    resetTowers();
    running = true;
    document.getElementById('battleOverlay').classList.add('hidden');
    document.getElementById('resultOverlay').classList.add('hidden');
    renderHand();
    lastTs = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function cycleHand(idx) {
    const used = hand[idx];
    const capped = id => GAME_DATA.allById[id]?.regenBoost && entities.filter(o => o.team === 'player' && o.regenBoost > 0 && o.hp > 0).length >= 3;
    const i = queue.findIndex(id => !capped(id));
    if (i >= 0) { hand[idx] = queue.splice(i, 1)[0]; queue.push(used); }
    selectedHandIdx = -1;
    renderHand();
  }

  function renderHand() {
    const el = document.getElementById('battleHand');
    el.innerHTML = '';
    hand.forEach((cid, i) => {
      const card = GAME_DATA.allById[cid];
      if (!card) return;
      const can = energy >= card.cost;
      const div = document.createElement('div');
      div.dataset.cost = card.cost;
      div.className = 'hand-card' + (selectedHandIdx === i ? ' selected' : '') + (can ? '' : ' cant-afford');
      div.innerHTML = `
        <div class="cost-badge">${card.cost}</div>
        <div class="svg-slot">${Sprites.getCardSVG(card)}</div>
        <div class="hc-name">${card.name}</div>
        <div class="hc-type">${card.type}</div>
      `;
      div.onclick = () => {
        if (!running) return;
        Sound.click();
        selectedHandIdx = (selectedHandIdx === i) ? -1 : i;
        renderHand();
      };
      el.appendChild(div);
    });
    const nxt = GAME_DATA.allById[queue[0]];
    document.getElementById('nextCardPreview').textContent = nxt ? `${nxt.name} (${nxt.cost})` : '—';
  }

  function syncHandAffordability() {
    document.querySelectorAll('#battleHand .hand-card').forEach(node => {
      const cost = parseFloat(node.dataset.cost || '0');
      node.classList.toggle('cant-afford', energy < cost);
    });
  }

  function getForwardZone(side) {
    const t = towers.find(x => x.id === (side === 'left' ? 'e_left' : 'e_right'));
    return t && !t.alive;
  }

  function onCanvasClick(ev) {
    if (!running || selectedHandIdx < 0) return;
    const rect = canvas.getBoundingClientRect();
    const fit = Math.min(rect.width / W, rect.height / H);
    const x = (ev.clientX - rect.left - (rect.width - W * fit) / 2) / fit;
    const y = (ev.clientY - rect.top - (rect.height - H * fit) / 2) / fit;
    if (x < 0 || x > W || y < 0 || y > H) return;
    const card = GAME_DATA.allById[hand[selectedHandIdx]];
    if (!card || energy < card.cost) return;

    if (card.type === 'Unit') {
      if (card.moveType === 'water') {
        const inWater = x <= WATER_LEFT_X + 18 || x >= WATER_RIGHT_X - 18;
        if (!inWater || y < 380) {
          flashHint('Boats/Subs deploy in left or right water channels!');
          return;
        }
      } else if (card.moveType === 'ground') {
        if (x < WATER_LEFT_X + 12 || x > WATER_RIGHT_X - 12 || (y > RIVER_TOP - 6 && y < RIVER_BOT + 6)) {
          flashHint('Land troops must be placed on solid ground!');
          return;
        }
        const minY = (x < W / 2 && getForwardZone('left')) || (x >= W / 2 && getForwardZone('right')) ? 240 : 410;
        if (y < minY && !card.drop) {
          flashHint('Deploy behind the river (or capture that side tower first)!');
          return;
        }
      } else {
        const minY = (x < W / 2 && getForwardZone('left')) || (x >= W / 2 && getForwardZone('right')) ? 240 : 410;
        if (y < minY) {
          flashHint('Deploy air units behind the river line!');
          return;
        }
      }
      if (card.unitClass === 'infantry' && card.slots.includes('weapon') && !UI.getEquippedWeapon(card.id)) {
        flashHint('Infantry needs a weapon equipped in Barracks!');
        return;
      }
      spawnUnit(card, 'player', x, y);
    } else if (card.type === 'Building' || card.type === 'Trap') {
      if (card.regenBoost && entities.filter(o => o.team === 'player' && o.regenBoost > 0 && o.hp > 0).length >= 3) {
        flashHint('Only 3 Oil Rigs at a time!');
        return;
      }
      const wet = card.regenBoost && y > RIVER_TOP && (x < WATER_LEFT_X - 8 || x > W - WATER_LEFT_X + 8 ||
        (y < RIVER_BOT && !gaps.some(([l, r]) => x > l - 15 && x < r + 15)));
      if (!wet && (y < (getForwardZone(x < W / 2 ? 'left' : 'right') ? 240 : 410) || (y > RIVER_TOP - 6 && y < RIVER_BOT + 6) || x < WATER_LEFT_X + 10 || x > WATER_RIGHT_X - 10)) {
        flashHint('Destroy that side tower to build across the river!');
        return;
      }
      spawnBuildingOrTrap(card, 'player', x, y);
    } else if (card.type === 'Manual') {
      fireManualStrike(card, 'player', x, y);
    } else if (card.type === 'Heal') {
      applyHeal(card, 'player', x, y);
    }

    energy -= card.cost;
    Sound.deploy();
    cycleHand(selectedHandIdx);
  }

  function flashHint(msg) {
    const h = document.getElementById('deployHint');
    h.textContent = msg;
    setTimeout(() => { if (h.textContent === msg) h.textContent = 'Select a card, click map'; }, 2200);
  }

  // Apply damage with Armor & Penetration/Explosive rules
  function trenchAt(u) {
    if (u.unitClass !== 'infantry') return null;
    const near = t => Math.abs(u.x - t.x) <= 44 && Math.abs(u.y - t.y) <= 24;
    return mapTrenches.find(near) || entities.find(t => t.cardId === 'b_trench' && t.hp > 0 && t.team === u.team && Math.abs(u.x - t.x) <= 44 && Math.abs(u.y - t.y) <= 24);
  }

  function applyDamage(target, rawDmg, opts = {}) {
    if (!target) return;
    const isExplosive = !!opts.isExplosive;
    const ap = opts.ap || 0; // 0 to 1
    let armor = target.armor || 0;
    if (isExplosive) {
      armor = 0; // Explosions bypass armor
    } else if (ap > 0) {
      armor = armor * (1 - ap);
    }
    if (opts.share) armor *= opts.share;
    if (has(target, 'flare') && !(target.flareCd > 0) && (opts.isExplosive || target.moveType === 'air')) { target.flareCd = 6; return; }
    target.calm = 0;
    if (opts.fire && has(target, 'mask')) rawDmg *= 0.3;
    if (trenchAt(target) && !opts.fire) rawDmg *= isExplosive ? 0.75 : 0.5;
    const reduced = Math.max(opts.share ? 1 : 2, rawDmg - armor);
    target.hp -= reduced;
  }

  function applySplash(cx, cy, radius, rawDmg, team, opts = {}) {
    entities.forEach(e => {
      if (e.team !== team && e.hp > 0 && !(opts.groundOnly && e.moveType === 'air') && Math.hypot(e.x - cx, e.y - cy) <= radius + e.r * 0.5) {
        applyDamage(e, rawDmg, opts);
      }
    });
    towers.forEach(t => {
      if (t.alive && t.team !== team && Math.hypot(t.x - cx, t.y - cy) <= radius + (t.r || 36)) {
        applyDamage(t, rawDmg * 0.65, opts);
      }
    });
  }

  function spawnUnit(card, team, x, y) {
    const scale = team === 'player' ? 1 : (1 + (aiLevel - 1) * 0.13);
    const stats = team === 'player' ? UI.computeUnitStats(card.id) : {
      hp: Math.round(card.baseHp * scale),
      dmg: Math.round((card.baseDmg || 22) * scale),
      rof: card.baseRof || 0.85,
      range: card.baseRange || 145,
      speed: card.baseSpeed || 44,
      splash: card.splash || 0,
      armor: card.unitClass === 'vehicle' ? (card.id === 'u_htank' ? 22 : card.id === 'u_ltank' ? 14 : 12) : 0,
      weaponType: card.unitClass === 'vehicle' ? 'Cannon' : 'Rifle',
      isExplosive: !!card.isExplosive
    };
    if (team === 'enemy' && card.unitClass === 'infantry') {
      const guns = GAME_DATA.weapons.filter(w => arena.rarities.includes(w.rarity) &&
        w.weaponType === GAME_DATA.allById[card.defaultWeapon]?.weaponType);
      const gun = guns[Math.floor(Math.random() * guns.length)] || GAME_DATA.allById[card.defaultWeapon];
      if (gun) Object.assign(stats, {
        dmg: Math.round(gun.dmg * scale), rof: gun.rof, range: gun.range, splash: gun.splash || card.splash || 0,
        hp: stats.hp + Math.round(65 * scale), armor: 5, speed: stats.speed + 8,
        weaponType: gun.weaponType, weaponId: gun.id, isExplosive: !!gun.isExplosive || !!card.isExplosive
      });
    }
    if (card.weaponType) Object.assign(stats, { weaponType: card.weaponType, weaponId: null, isExplosive: false, splash: card.weaponType === 'Mortar' ? card.splash : 0 });
    const n = card.count || 1;
    for (let i = 0; i < n; i++) {
      entities.push({
        id: Math.random().toString(36).slice(2),
        cardId: card.id, name: card.name, team,
        unitClass: card.unitClass, moveType: card.moveType,
        dug: trenchAt({ unitClass: card.unitClass, team, x: x + (i - (n - 1) / 2) * 18, y }) || (card.unitClass === 'infantry' && roomAt({ x, y }) ? { hp: 1 } : null),
        isCarrier: !!card.isCarrier, spawnCd: 6.0,
        isBomber: card.id === 'u_bomber',
        isHeli: card.id === 'u_heli',
        isJet: card.id === 'u_jet',
        isWarship: card.id === 'u_warship',
        kamikaze: !!card.kamikaze,
        perks: stats.perks || [], heals: card.heals, healRate: stats.healRate, healRadius: stats.healRadius,
        throwType: card.id === 'u_grenadier' ? (team === 'player' ? UI.getThrowable() : arena.level >= 3 ? GAME_DATA.throwables[Math.floor(Math.random() * GAME_DATA.throwables.length)] : null) : null,
        throwCd: 2, throwMult: team === 'player' ? 1 + (UI.getCardLevel(card.id) - 1) * 0.12 : scale,
        x: x + (i - (n - 1) / 2) * 18, y,
        hp: stats.hp, maxHp: stats.hp, dmg: stats.dmg, rof: stats.rof,
        range: stats.range, speed: stats.speed, splash: stats.splash || 0,
        armor: stats.armor || 0,
        isExplosive: !!stats.isExplosive,
        weaponType: stats.weaponType || (card.unitClass === 'vehicle' ? 'Cannon' : 'Rifle'),
        cd: 0, angle: team === 'player' ? -Math.PI / 2 : Math.PI / 2,
        recoil: 0,
        weaponId: card.unitClass === 'vehicle' ? null : stats.weaponId,
        lane: x < W / 2 ? 'left' : 'right',
        r: card.id === 'u_htank' ? 21 : (card.unitClass === 'vehicle' ? 16 : 12)
      });
    }
  }

  function spawnBuildingOrTrap(card, team, x, y) {
    const lvl = team === 'player' ? UI.getCardLevel(card.id) : aiLevel;
    const mult = 1 + (lvl - 1) * 0.12;
    const isTrap = card.type === 'Trap';
    entities.push({
      id: Math.random().toString(36).slice(2),
      cardId: card.id, name: card.name, team,
      isBuilding: !isTrap,
      isTrap,
      blockVehicle: !!card.blockVehicle,
      regenBoost: card.regenBoost || 0,
      isSniper: !!card.isSniper,
      armor: card.id === 'b_trench' || card.blockVehicle ? 16 : card.id === 'b_turret' || card.id === 'b_sniper' ? 10 : 4,
      x, y,
      hp: Math.round(card.hp * mult),
      maxHp: Math.round(card.hp * mult),
      dmg: Math.round((card.dmg || 0) * mult),
      rof: card.rof || 9,
      range: card.range || 0,
      radius: card.radius || 32,
      splash: card.splash || 0,
      isExplosive: !!card.isExplosive || isTrap,
      cd: 0,
      angle: team === 'player' ? -Math.PI/2 : Math.PI/2,
      r: isTrap ? 13 : 18,
      speed: 0
    });
  }

  function fireManualStrike(card, team, x, y) {
    const lvl = team === 'player' ? UI.getCardLevel(card.id) : aiLevel;
    const mult = 1 + (lvl - 1) * 0.12;
    const dmg = Math.round(card.dmg * mult * (team === 'enemy' ? 0.7 : 1));
    // Each hit: when it lands, where, blast size and damage
    const at = (t, dx, dy, r, d) => ({ t, x: x + dx, y: y + dy, r, d: Math.round(d) });
    let hits = [at(0, 0, 0, card.radius, dmg)], kind = card.id;
    if (kind === 'm_airstrike') hits = [[0, 55], [-38, 25], [34, 5], [-18, -30], [26, -52]].map(([dx, dy], i) => at(0.7 + i * 0.09, dx, team === 'player' ? dy : -dy, 46, dmg * 0.45));
    if (kind === 'm_arty') hits = [[-40, -20], [35, 30], [25, -40], [-25, 35]].map(([dx, dy], i) => at(0.6 + i * 0.4, dx, dy, 52, dmg * 0.55));
    if (kind === 'm_smoke') hits = [at(2.6, 0, 0, 80, dmg * 2.1)];
    strikes.push({ kind, team, x, y, t: 0, hits, end: hits[hits.length - 1].t + 0.6 });
    Sound.shot(kind === 'm_missile' ? 'Explosive' : 'Bomb');
  }

  function updateStrikes(dt) {
    strikes = strikes.filter(s => {
      s.t += dt;
      s.hits.forEach(h => {
        if (h.done || s.t < h.t) return;
        h.done = true;
        Sound.shot('Explosive');
        fx.push({ x: h.x, y: h.y, r: h.r, maxR: h.r, life: 0.45, color: '#ff8a47', fill: true });
        applySplash(h.x, h.y, h.r, h.d, s.team, { isExplosive: true });
      });
      return s.t < s.end;
    });
  }

  // A finned bomb seen from above-ish; height shrinks as it falls
  function drawBomb(x, y, fall, size) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, size * (1.5 - fall), size * 0.7 * (1.5 - fall), 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y - fall * 60);
    ctx.fillStyle = '#3f4a3a'; ctx.strokeStyle = '#11150f'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, size * 0.55, size, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillRect(-size * 0.8, -size * 1.4, size * 1.6, size * 0.4); ctx.fillRect(-1.5, -size * 1.5, 3, size * 0.7);
    ctx.fillStyle = '#e5b53c'; ctx.fillRect(-size * 0.5, size * 0.3, size, 2.5);
    ctx.restore();
  }

  function drawPlane(x, y, up) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.6, up ? 1.6 : -1.6);
    ctx.fillStyle = '#8b969c'; ctx.strokeStyle = '#1b2226'; ctx.lineWidth = 1.2; ctx.beginPath();
    [[0, -22], [4, -6], [24, 6], [24, 11], [4, 7], [3, 15], [10, 20], [10, 23], [0, 20], [-10, 23], [-10, 20], [-3, 15], [-4, 7], [-24, 11], [-24, 6], [-4, -6]].forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }

  function drawStrikes() {
    strikes.forEach(s => {
      const up = s.team === 'player', dir = up ? 1 : -1;
      s.hits.forEach(h => {
        const left = h.t - s.t;
        if (s.kind === 'm_arty' && left > 0 && left < 0.5) drawBomb(h.x, h.y, left * 2, 6);
        if (s.kind === 'm_smoke' && left > 0 && left < 0.6) drawBomb(h.x, h.y, left / 0.6, 13);
      });
      if (s.kind === 'm_airstrike') drawPlane(s.x, s.y + dir * (0.85 - s.t) * 600, up);
      if (s.kind === 'm_smoke') {
        const rise = Math.min(1, s.t / 0.7);
        ctx.fillStyle = 'rgba(255,80,60,0.35)'; ctx.beginPath(); ctx.arc(s.x, s.y - rise * 70, 11 + Math.sin(s.t * 30) * 2, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffdf8a'; ctx.beginPath(); ctx.arc(s.x, s.y - rise * 70, 4, 0, 7); ctx.fill();
        if (s.t > 1.2) drawPlane(s.x, s.y + dir * (2.1 - s.t) * 550, up);
      }
    });
  }

  function applyHeal(card, team, x, y) {
    const lvl = team === 'player' ? UI.getCardLevel(card.id) : aiLevel;
    const mult = 1 + (lvl - 1) * 0.12;
    const healAmt = Math.round(card.heal * mult);
    fx.push({ x, y, r: card.radius, maxR: card.radius, life: 0.5, color: '#58e39a', fill: true });
    entities.forEach(e => {
      if (e.team === team && !e.isBuilding && !e.isTrap && Math.hypot(e.x - x, e.y - y) <= card.radius) {
        if (card.target === 'all' || card.target === e.unitClass) {
          e.hp = Math.min(e.maxHp, e.hp + healAmt);
        }
      }
    });
  }

  const isGround = s => s.moveType === 'ground' || s.moveType === 'water';
  const hidden = (from, t) => trenchAt(t) && Math.hypot(t.x - from.x, t.y - from.y) > 70;
  function shoot(shooter, ...args) {
    const n = bullets.length;
    fireBullet(shooter, ...args);
    const aa = airFactor(shooter);
    bullets.slice(n).forEach(b => {
      b.aa = aa;
      if (shooter.cardId === 'u_aatruck') { b.aa = 2.5; b.dmg *= 0.5; }
    });
    bullets.slice(n).filter(b => b.isExplosive).forEach(b => fx.push({ x: b.x, y: b.y, r: 9, maxR: 13, life: 0.12, color: '#ffd66b', fill: true }));
    if (isGround(shooter) && shooter.weaponType !== 'Flamethrower') bullets.slice(n).forEach(b => { b.from = { x: shooter.x, y: shooter.y }; });
  }

  function fireBullet(shooter, target, dmg, splash, weaponType, isExplosive = false) {
    const ang = Math.atan2(target.y - shooter.y, target.x - shooter.x);
    shooter.angle = ang;
    shooter.recoil = 4;
    const muzzleDist = shooter.r + 8;
    if (weaponType === 'Mortar') {
      bombs.push({ x: target.x, y: target.y, timer: 0.9, maxTimer: 0.9, team: shooter.team, dmg, splash: splash || 45 });
      Sound.shot('Bomb');
      return;
    }
    if (weaponType === 'Flamethrower') {
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.2 + (Math.random() - 0.5) * 0.15;
        bullets.push({ x: shooter.x + Math.cos(a) * muzzleDist, y: shooter.y + Math.sin(a) * muzzleDist, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230,
          angle: a, team: shooter.team, dmg: dmg / 3, share: 0.4, fire: true, splash: 0, isExplosive: false, ap: 0, life: 0.3, r: 5, color: i ? '#ff6a28' : '#ffc23a' });
      }
      return;
    }
    if (weaponType === 'Shotgun') {
      for (let i = -2; i <= 2; i++) {
        const a = ang + i * 0.11;
        bullets.push({ x: shooter.x + Math.cos(a) * muzzleDist, y: shooter.y + Math.sin(a) * muzzleDist, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300,
          angle: a, team: shooter.team, dmg: dmg / 5, share: 0.2, splash: 0, isExplosive: false, ap: 0, life: 0.45, r: 2.5, color: '#fff1b0' });
      }
      Sound.shot(weaponType);
      return;
    }
    const sx = shooter.x + Math.cos(ang) * muzzleDist;
    const sy = shooter.y + Math.sin(ang) * muzzleDist;
    const isHeavy = isExplosive || splash > 0 || weaponType === 'Cannon' || weaponType === 'Explosive';
    const isSniper = weaponType === 'Sniper Rifle' || weaponType === 'DMR' || shooter.isSniper;
    const ap = isSniper ? 0.85 : (weaponType === 'Machine Gun' ? 0.25 : 0);
    bullets.push({
      x: sx, y: sy,
      vx: Math.cos(ang) * (isSniper ? 520 : isHeavy ? 210 : 350),
      vy: Math.sin(ang) * (isSniper ? 520 : isHeavy ? 210 : 350),
      angle: ang,
      team: shooter.team,
      dmg,
      splash: splash || 0,
      isExplosive: isHeavy,
      ap,
      life: 1.4,
      r: isHeavy ? 4.5 : isSniper ? 3.2 : 2.5,
      color: isHeavy ? '#ffaa44' : isSniper ? '#fff59d' : (shooter.team === 'player' ? '#ffe082' : '#ff8a80')
    });
    if (Math.random() < 0.45) Sound.shot(weaponType);
  }

  // Share of damage a shooter does to aircraft. 1 means it is a real anti-air counter.
  function airFactor(s) {
    if (!s.cardId || s.isBuilding || s.moveType !== 'ground' || /LMG|Machine|Minigun|Sniper/.test(s.weaponType)) return 1;
    return s.weaponType === 'Shotgun' ? 0.2 : s.unitClass === 'vehicle' ? 0.25 : 0.35;
  }
  const threat = t => (t.dmg || 0) / Math.max(t.rof || 1, 0.1);
  const crowd = (t, list) => list.filter(o => Math.hypot(o.x - t.x, o.y - t.y) < 55).length;
  const isMarksman = u => u.cardId === 'u_sniper' || u.weaponType === 'DMR';

  // Each kind of unit values targets differently. Higher is better; null means just take the closest.
  function priority(u) {
    if (isMarksman(u)) return t => threat(t) + (u.cardId === 'u_sniper' && t.moveType === 'air' ? 10000 : 0);
    if (u.cardId === 'u_grenadier') return (t, list) => crowd(t, list);
    if (u.cardId === 'u_pistolier') return t => 1 - t.hp / (t.maxHp || t.hp);
    if (u.cardId === 'u_jet' || u.cardId === 'u_aatruck') return t => (t.moveType === 'air' ? 1 : 0);
    if (u.unitClass === 'vehicle' && u.moveType === 'ground') return t => (t.unitClass === 'vehicle' || t.isBuilding || !t.cardId ? 1 : 0);
    return null;
  }

  function findTarget(u) {
    const score = priority(u);
    if (score) {
      const list = [...entities.filter(t => t.team !== u.team && t.hp > 0 && !t.isTrap && !(t.away > 0) && !(t.isBomber && airFactor(u) < 1)),
        ...towers.filter(t => t.team !== u.team && t.alive)];
      const reach = isMarksman(u) ? u.range : Math.max(u.range, 170);
      let pick = null, top = -Infinity, near = 0;
      list.forEach(t => {
        const d = Math.hypot(t.x - u.x, t.y - u.y);
        if (d > reach) return;
        const v = score(t, list);
        if (v > top || (v === top && d < near)) { pick = t; top = v; near = d; }
      });
      if (pick) return { target: pick, dist: near };
    }
    let best = null, bestDist = 9999;
    entities.forEach(e => {
      if (e.team === u.team || e.hp <= 0 || e.isTrap || e.away > 0 || (e.isBomber && airFactor(u) < 1)) return;
      const d = Math.hypot(e.x - u.x, e.y - u.y);
      if (d < bestDist) { bestDist = d; best = e; }
    });
    towers.forEach(t => {
      if (t.team === u.team || !t.alive) return;
      const d = Math.hypot(t.x - u.x, t.y - u.y);
      if (d < bestDist) { bestDist = d; best = t; }
    });
    return { target: best, dist: bestDist };
  }

  function clampToLand(u) {
    if (u.moveType !== 'ground') return;
    const inRiver = u.y > RIVER_TOP - 2 && u.y < RIVER_BOT + 2;
    walls.forEach(([x, y, w, h]) => {
      if (!inBox(u.x, u.y, [x, y, w, h], 5)) return;
      const out = [[u.x - (x - 6), 'x', x - 6], [x + w + 6 - u.x, 'x', x + w + 6], [u.y - (y - 6), 'y', y - 6], [y + h + 6 - u.y, 'y', y + h + 6]].sort((p, q) => p[0] - q[0])[0];
      u[out[1]] = out[2];
    });
    if (mapId === 'city' && u.y > RIVER_TOP && u.y < RIVER_BOT) {
      if (!spans.some(r => inBox(u.x, u.y, r))) {
        const near = spans.map(([x, y, w, h]) => ({ x: Math.max(x, Math.min(x + w, u.x)), y: Math.max(y, Math.min(y + h, u.y)) }))
          .sort((p, q) => Math.hypot(p.x - u.x, p.y - u.y) - Math.hypot(q.x - u.x, q.y - u.y))[0];
        u.x = near.x; u.y = near.y;
      }
      return;
    }
    if (inRiver) {
      if (!gaps.some(([l, r]) => u.x >= l + 6 && u.x <= r - 6)) {
        const [l, r] = gaps.slice().sort((p, q) => Math.abs(u.x - (p[0] + p[1]) / 2) - Math.abs(u.x - (q[0] + q[1]) / 2))[0];
        u.x = Math.max(l + 8, Math.min(r - 8, u.x));
      }
    } else {
      u.x = Math.max(WATER_LEFT_X + 12, Math.min(WATER_RIGHT_X - 12, u.x));
    }
  }

  // Bombing runs: fly straight over, leave the map, then come back from a side at a new target
  function flyBomber(u, dt) {
    const foes = [...entities.filter(o => o.team !== u.team && o.hp > 0 && !o.isTrap && !(o.away > 0) && o.moveType !== 'air'),
      ...towers.filter(t => t.team !== u.team && t.alive)];
    const value = t => crowd(t, foes) + (t.isBuilding || !t.cardId ? 2 : 0) + Math.random();
    const pick = () => foes.map(t => [value(t), t]).sort((a, b) => b[0] - a[0])[0]?.[1];
    const aim = t => { u.angle = Math.atan2(t.y - u.y, t.x - u.x); u.flying = true; };
    u.cd = Math.max(0, u.cd);
    if (u.away > 0) {
      u.away -= dt;
      const t = pick();
      if (u.away <= 0 && t) {
        u.x = Math.random() < 0.5 ? -30 : W + 30;
        u.y = Math.max(40, Math.min(H - 40, t.y + Math.random() * 160 - 80));
        aim(t);
      }
      return;
    }
    if (!u.flying) { const t = pick(); if (!t) return; aim(t); }
    u.x += Math.cos(u.angle) * u.speed * 1.6 * dt;
    u.y += Math.sin(u.angle) * u.speed * 1.6 * dt;
    if (u.cd <= 0 && foes.some(t => Math.hypot(t.x - u.x, t.y - u.y) < 45)) {
      u.cd = u.rof;
      bombs.push({ x: u.x, y: u.y, timer: 0.55, maxTimer: 0.55, team: u.team, dmg: u.dmg, splash: u.splash || 54 });
      Sound.shot('Bomb');
    }
    if (u.x < -40 || u.x > W + 40 || u.y < -40 || u.y > H + 40) { u.away = 1.2; u.flying = false; u.x = -999; }
  }

  function moveUnit(u, targetObj, dist, dt) {
    if (u.isBuilding || u.isTrap || u.speed <= 0) return;
    const fwd = u.team === 'player' ? -1 : 1;
    if (walls.length && u.moveType === 'ground' && targetObj) {
      u.wpT = (u.wpT || 0) - dt;
      if (u.wpT <= 0 || !u.wp || Math.hypot(u.wp.x - u.x, u.wp.y - u.y) < 5) {
        u.wpT = 0.4;
        u.wp = clear(u, targetObj) ? targetObj : route(u, targetObj);
      }
      if (u.wp) {
        const dx = u.wp.x - u.x, dy = u.wp.y - u.y, d = Math.hypot(dx, dy) || 1;
        u.x += dx / d * u.speed * dt; u.y += dy / d * u.speed * dt;
        u.angle = Math.atan2(dy, dx);
        clampToLand(u);
        return;
      }
    }
    if ((isMarksman(u) || u.cardId === 'u_grenadier') && entities.some(v => v !== u && v.team === u.team && v.hp > 0 && v.unitClass === 'vehicle' && v.moveType === 'ground' &&
      Math.hypot(v.x - u.x, v.y - u.y) < 130 && (u.y - v.y) * fwd > -20)) return;
    if (u.dug && u.dug.hp > 0 && !(targetObj && dist < 190)) return;

    // Anti-tank hedgehog slows/blocks vehicles
    if (u.unitClass === 'vehicle' && u.moveType === 'ground') {
      for (const tr of entities) {
        if (tr.team !== u.team && tr.isTrap && tr.blockVehicle && tr.hp > 0) {
          if (Math.hypot(tr.x - u.x, tr.y - u.y) < u.r + tr.r + 6) {
            tr.hp -= 18 * dt;
            return;
          }
        }
      }
    }

    let tx = targetObj ? targetObj.x : W / 2;
    let ty = targetObj ? targetObj.y : (u.team === 'player' ? 105 : 615);

    if (u.isBomber) {
      tx = u.lane === 'left' ? 146 : 374;
      ty = u.team === 'player' ? 60 : H - 60;
      const dx = tx - u.x, dy = ty - u.y;
      const len = Math.hypot(dx, dy);
      if (len > 4) {
        u.x += (dx / len) * u.speed * dt;
        u.y += (dy / len) * u.speed * dt;
        u.angle = Math.atan2(dy, dx);
      }
      return;
    }

    if (u.moveType === 'water') {
      tx = u.lane === 'left' ? 38 : W - 38;
      ty = u.team === 'player' ? 120 : 600;
    } else if (u.moveType === 'ground') {
      const needsCross = (u.team === 'player' && u.y > RIVER_TOP + 6) || (u.team === 'enemy' && u.y < RIVER_BOT - 6);
      if (needsCross) {
        const bridgeCX = (BRIDGE_X1 + BRIDGE_X2) / 2;
        const causewayCX = (CAUSEWAY_X1 + CAUSEWAY_X2) / 2;
        const laneCX = gaps.map(([l, r]) => Math.max(l + 8, Math.min(r - 8, u.x))).sort((a, b) => Math.abs(a - u.x) - Math.abs(b - u.x))[0];
        if ((u.team === 'player' && u.y > RIVER_BOT) || (u.team === 'enemy' && u.y < RIVER_TOP)) {
          tx = laneCX;
          ty = (RIVER_TOP + RIVER_BOT) / 2;
        } else {
          tx = laneCX;
          ty = u.team === 'player' ? RIVER_TOP - 20 : RIVER_BOT + 20;
        }
      }
    }

    const dx = tx - u.x, dy = ty - u.y;
    const len = Math.hypot(dx, dy);
    if (len > 2) {
      u.x += (dx / len) * u.speed * dt;
      u.y += (dy / len) * u.speed * dt;
      u.angle = Math.atan2(dy, dx);
    }
    clampToLand(u);
  }

  const DECKS = [
    'u_rifleman u_pistolier u_smg u_shotgunner u_pistolier u_para u_jet m_smoke',
    'u_ltank u_htank u_engineer u_rifleman u_grenadier u_aatruck b_mgnest m_arty',
    'u_heli u_jet u_bomber u_drone u_kamikaze u_rifleman u_aatruck m_missile',
    'u_mortar u_sniper u_dmr u_medic u_lmg u_ltank b_turret m_airstrike m_arty',
    'u_flamer u_shotgunner u_grenadier u_medic u_minigun u_mg b_trench m_missile m_airstrike',
    'u_sub u_warship u_carrier u_rifleman u_sniper u_smg m_missile u_pistolier'
  ];
  let aiHand = [], aiQueue = [], aiStrikeCd = 0, aiVehicleCd = 0;
  function buildEnemyDeck() {
    if (mode === 'random') {
      const same = deckIds.map(id => GAME_DATA.allById[id]).sort(() => Math.random() - 0.5);
      aiHand = same.slice(0, 4); aiQueue = same.slice(4); aiStrikeCd = 12; aiVehicleCd = 0; aiNext = null;
      return;
    }
    const ok = c => c && arena.rarities.includes(c.rarity);
    const shuffle = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const preset = mode === 'random' ? [] : DECKS[Math.floor(Math.random() * DECKS.length)].split(' ');
    const deck = preset.map(id => GAME_DATA.allById[id]).filter(c => ok(c) && (c.type === 'Unit' ? mode !== 'infantry' || c.unitClass === 'infantry' : mode !== 'infantry' && arena.level >= 2));
    shuffle(GAME_DATA.units.filter(c => ok(c) && !deck.includes(c) && (mode !== 'infantry' || c.unitClass === 'infantry'))).forEach(c => { if (deck.length < 8) deck.push(c); });
    const s = shuffle(deck);
    aiHand = s.slice(0, 4); aiQueue = s.slice(4);
    aiStrikeCd = 12; aiVehicleCd = 0; aiNext = null;
  }
  function aiPlay(card) {
    aiEnergy -= card.cost;
    if (mode === 'shared') {
      // The card leaves the one hand both sides are using
      const at = hand.indexOf(card.id);
      if (at >= 0 && queue.length) {
        hand[at] = queue.shift(); queue.push(card.id);
        if (selectedHandIdx === at) selectedHandIdx = -1;
        renderHand();
      }
      return;
    }
    const i = aiHand.indexOf(card);
    if (aiQueue.length) { aiHand[i] = aiQueue.shift(); aiQueue.push(card); }
  }

  function aiTurn() {
    aiTimer = 0.8;
    if (mode === 'shared') { aiHand = hand.map(id => GAME_DATA.allById[id]); aiTimer = 1.2; }
    const rand = list => list[Math.floor(Math.random() * list.length)];
    const foes = entities.filter(u => u.team === 'player' && u.hp > 0 && !u.isBuilding && !u.isTrap);
    const threat = foes.filter(u => u.y < RIVER_BOT + 30).sort((a, b) => a.y - b.y)[0];

    // Strike volley: up to two at bunched or valuable targets, then a long pause
    if (aiStrikeCd <= 0) {
      const target = foes.find(f => foes.filter(o => Math.hypot(o.x - f.x, o.y - f.y) < 60).length >= 3) || (foes.filter(f => f.maxHp > 800).length >= 2 && foes.find(f => f.maxHp > 800));
      let shots = 0;
      if (target) aiHand.filter(c => c.type === 'Manual').forEach(c => {
        if (shots < 2 && c.cost <= aiEnergy) { aiPlay(c); fireManualStrike(c, 'enemy', target.x + shots * 25, target.y); shots++; }
      });
      if (shots) { aiStrikeCd = 18; return; }
    }

    if (!aiNext || !aiHand.includes(aiNext)) {
      let pool = aiHand.filter(c => c.type !== 'Manual' && !(c.unitClass === 'vehicle' && aiVehicleCd > 0));
      if (threat && threat.unitClass === 'vehicle') {
        const counters = pool.filter(c => c.unitClass === 'vehicle' || c.isExplosive || c.splash);
        if (counters.length) pool = counters;
      }
      aiNext = rand(pool);
      if (!aiNext) {
        // A hand with nothing playable throws one card back
        if (aiQueue.length) { const c = aiHand.shift(); aiHand.push(aiQueue.shift()); aiQueue.push(c); }
        return;
      }
    }
    if (aiEnergy < aiNext.cost || (mode !== 'shared' && !threat && aiEnergy < Math.min(8, aiNext.cost + 3))) return;
    const left = threat ? threat.x < W / 2 : Math.random() < 0.5;
    if (aiNext.type === 'Building') spawnBuildingOrTrap(aiNext, 'enemy', left ? 146 : 374, 275);
    else {
      spawnUnit(aiNext, 'enemy', aiNext.moveType === 'water' ? (left ? 38 : W - 38) : (left ? 146 : 374), 165);
      if (aiNext.unitClass === 'vehicle') aiVehicleCd = 5;
    }
    aiPlay(aiNext);
    aiNext = null;
  }

  function update(dt) {
    animTime += dt;
    timer = Math.max(0, timer - dt);
    // Nerfed Oil Rig regen boost from 0.35 to 0.14/s so it doesn't break energy economy
    const oilBoost = entities.filter(e => e.team === 'player' && e.regenBoost > 0).reduce((s, e) => s + e.regenBoost, 0);
    const regen = baseRegen + oilBoost;
    energy = Math.min(maxEnergy, energy + regen * dt);

    document.getElementById('energyText').textContent = `${Math.floor(energy)} / ${maxEnergy}`;
    document.getElementById('energyBarFill').style.width = `${(energy / maxEnergy) * 100}%`;
    document.getElementById('regenRateText').textContent = `${regen.toFixed(2)}/s`;
    const m = Math.floor(timer / 60), s = Math.floor(timer % 60);
    document.getElementById('battleTimerText').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    syncHandAffordability();

    aiEnergy = Math.min(10, aiEnergy + baseRegen * (mode === 'shared' ? 1 : arena.regen * (timer < 60 ? 1.3 : 1)) * dt);
    aiTimer -= dt;
    aiStrikeCd -= dt;
    aiVehicleCd -= dt;
    if (aiTimer <= 0) aiTurn();

    entities.forEach(u => {
      u.cd = Math.max(0, u.cd - dt);
      u.recoil = Math.max(0, (u.recoil || 0) - dt * 18);
      if (u.stun > 0 && !has(u, 'mask')) { u.stun -= dt; return; }
      u.flareCd -= dt;
      u.calm = (u.calm || 0) + dt;
      if (has(u, 'repair') && u.calm > 3) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.03 * dt);
      if (has(u, 'smoker') && !u.smoked && u.hp < u.maxHp * 0.5) { u.smoked = true; smokes.push({ x: u.x, y: u.y, t: 5 }); }
      if (has(u, 'dozer')) entities.forEach(o => { if (o.isTrap && o.team !== u.team && Math.hypot(o.x - u.x, o.y - u.y) < u.r + o.r + 8) o.hp = 0; });
      if (u.heals) {
        const friends = entities.filter(o => o !== u && o.team === u.team && o.hp > 0 && !o.isTrap &&
          (u.heals === 'infantry' ? o.unitClass === 'infantry' : o.unitClass === 'vehicle' || o.isBuilding));
        const hurt = friends.filter(o => o.hp < o.maxHp);
        hurt.forEach(o => { if (Math.hypot(o.x - u.x, o.y - u.y) < (u.healRadius || 75)) o.hp = Math.min(o.maxHp, o.hp + (u.healRate || (u.heals === 'infantry' ? 40 : 55)) * dt); });
        const dist = o => Math.hypot(o.x - u.x, o.y - u.y);
        const keep = u.buddy && friends.includes(u.buddy) && dist(u.buddy) < 260 && (u.buddy.hp < u.buddy.maxHp || !hurt.length);
        if (!keep) u.buddy = (hurt.length ? hurt : friends).filter(o => dist(o) < 220).sort((a, b) => dist(a) - dist(b))[0];
        const buddy = u.buddy;
        const foe = findTarget(u);
        if (buddy && !(foe.target && foe.dist <= u.range)) {
          const d = Math.hypot(buddy.x - u.x, buddy.y - u.y);
          if (d > 35) moveUnit(u, buddy, d, dt);
          return;
        }
      }
      if (u.isBomber) { flyBomber(u, dt); return; }

      // Land Mine proximity detonation
      if (u.isTrap && !u.blockVehicle && u.hp > 0) {
        for (const foe of entities) {
          if (foe.team !== u.team && foe.hp > 0 && !foe.isBuilding && !foe.isTrap && foe.moveType !== 'air' && Math.hypot(foe.x - u.x, foe.y - u.y) <= u.radius + foe.r) {
            Sound.shot('Explosive');
            fx.push({ x: u.x, y: u.y, r: u.radius, maxR: u.radius, life: 0.35, color: '#ff7043', fill: true });
            applySplash(u.x, u.y, u.radius, u.dmg, u.team, { isExplosive: true, groundOnly: true });
            u.hp = 0;
            break;
          }
        }
        return;
      }

      if (u.isCarrier) {
        u.spawnCd -= dt;
        if (u.spawnCd <= 0) {
          u.spawnCd = 6.5;
          spawnUnit(GAME_DATA.allById['u_drone'], u.team, u.x, u.y - (u.team === 'player' ? 20 : -20));
        }
      }

      const { target, dist } = findTarget(u);

      if (u.isBomber) {
        moveUnit(u, target, dist, dt);
        if (target && dist <= 135 && u.cd <= 0) {
          u.cd = u.rof;
          bombs.push({
            x: u.x, y: u.y,
            tx: u.x, ty: u.y + (u.team === 'player' ? -12 : 12),
            timer: 0.55, maxTimer: 0.55,
            team: u.team, dmg: u.dmg, splash: u.splash || 54
          });
          Sound.shot('Bomb');
        }
        return;
      }

      if (u.kamikaze && target) {
        if (dist <= u.r + (target.r || 36)) {
          Sound.shot('Explosive');
          fx.push({ x: u.x, y: u.y, r: u.splash, maxR: u.splash, life: 0.42, color: '#ff7043', fill: true });
          applySplash(u.x, u.y, u.splash, u.dmg, u.team, { isExplosive: true });
          u.hp = 0;
        } else moveUnit(u, target, dist, dt);
        return;
      }
      if (u.throwType && target) {
        u.throwCd -= dt;
        if (u.throwCd <= 0 && dist <= u.throwType.range) {
          u.throwCd = 6;
          bombs.push({ x: target.x, y: target.y, timer: 0.6, maxTimer: 0.6, team: u.team, kind: u.throwType.kind, stun: u.throwType.stun || 2,
            dmg: Math.round(u.throwType.dmg * u.throwMult), splash: u.throwType.radius });
        }
      }
      if (isMarksman(u) && !u.dug && target && target.cardId && target.moveType === 'ground' && dist < u.range * 0.4 && dist > 1) {
        u.x += (u.x - target.x) / dist * u.speed * 0.45 * dt;
        u.y += (u.y - target.y) / dist * u.speed * 0.45 * dt;
        clampToLand(u);
      }
      if (target && dist <= u.range * (onHill(u) ? 1.3 : 1) && u.dmg > 0 && !(isGround(u) && u.weaponType !== 'Flamethrower' && hidden(u, target)) && !unseen(u, target)) {
        if (u.cd <= 0) {
          u.cd = u.rof;
          shoot(u, target, u.dmg, u.splash, u.weaponType, u.isExplosive);
        } else {
          u.angle = Math.atan2(target.y - u.y, target.x - u.x);
        }
      } else {
        moveUnit(u, target, dist, dt);
      }
    });

    bullets = bullets.filter(b => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) return false;

      let hit = null;
      for (const e of entities) {
        if (e.team !== b.team && e.hp > 0 && !e.isTrap && Math.hypot(e.x - b.x, e.y - b.y) <= e.r + b.r) {
          hit = e; break;
        }
      }
      if (!hit) {
        for (const t of towers) {
          if (t.alive && t.team !== b.team && Math.hypot(t.x - b.x, t.y - b.y) <= (t.r || 36) + b.r) {
            hit = t; break;
          }
        }
      }
      if (hit) {
        if (b.from && hidden(b.from, hit)) return true;
        if (hit.moveType === 'air' && b.aa && b.aa !== 1) {
          if (hit.isBomber && b.aa < 1) return true; // flies too high for small arms
          if (b.aa > 1) { applyDamage(hit, b.dmg * b.aa * 2); return false; }
          applyDamage(hit, b.dmg * b.aa, { share: b.share });
          return false;
        }
        if (b.share) { applyDamage(hit, b.dmg, { share: b.share, fire: b.fire }); return false; }
        if (b.splash > 0) {
          fx.push({ x: b.x, y: b.y, r: b.splash, maxR: b.splash, life: 0.25, color: '#ffaa44', fill: true });
          applySplash(b.x, b.y, b.splash, b.dmg, b.team, { isExplosive: true });
        } else {
          applyDamage(hit, b.dmg, { ap: b.ap || 0, isExplosive: b.isExplosive });
          fx.push({ x: b.x, y: b.y, r: 7, maxR: 7, life: 0.12, color: b.color, fill: false });
        }
        return false;
      }
      return true;
    });

    updateStrikes(dt);
    smokes = smokes.filter(c => (c.t -= dt) > 0);
    bombs = bombs.filter(bm => {
      bm.timer -= dt;
      if (bm.kind === 'fire') {
        entities.forEach(o => { if (o.team !== bm.team && o.hp > 0 && o.moveType !== 'air' && !o.isTrap && Math.hypot(o.x - bm.x, o.y - bm.y) <= bm.splash) o.hp -= bm.dmg * dt * (has(o, 'mask') ? 0.3 : 1) * (o.unitClass === 'infantry' ? (trenchAt(o) ? 0.75 : 1) : 0.4); });
        return bm.timer > 0;
      }
      if (bm.kind === 'molotov' && bm.timer <= 0) { Sound.shot('Explosive'); bm.kind = 'fire'; bm.timer = 4; return true; }
      if (bm.timer <= 0) {
        Sound.shot('Explosive');
        fx.push({ x: bm.x, y: bm.y, r: bm.splash, maxR: bm.splash, life: 0.42, color: bm.kind === 'flash' ? '#ffffff' : '#ff7043', fill: true });
        if (bm.kind === 'smoke') { smokes.push({ x: bm.x, y: bm.y, t: 5 }); return false; }
        if (bm.kind === 'flash') {
          entities.forEach(o => { if (o.team !== bm.team && !o.isBuilding && !o.isTrap && Math.hypot(o.x - bm.x, o.y - bm.y) <= bm.splash) o.stun = bm.stun; });
          return false;
        }
        if (bm.kind === 'frag' || bm.kind === 'stick') {
          entities.forEach(o => { if (o.team !== bm.team && o.hp > 0 && o.moveType !== 'air' && Math.hypot(o.x - bm.x, o.y - bm.y) <= bm.splash) applyDamage(o, bm.dmg * (o.unitClass === 'infantry' ? 1.5 : 0.4), { isExplosive: true }); });
          return false;
        }
        applySplash(bm.x, bm.y, bm.splash, bm.dmg, bm.team, { isExplosive: true });
        return false;
      }
      return true;
    });

    towers.forEach(t => {
      if (!t.alive) return;
      if (t.hp <= 0) {
        t.alive = false;
        Sound.shot('Explosive');
        fx.push({ x: t.x, y: t.y, r: 46, maxR: 46, life: 0.5, color: '#ff8a47', fill: true });
        return;
      }
      t.cd = Math.max(0, t.cd - dt);
      let best = null, bestD = t.range;
      entities.forEach(e => {
        if (e.team !== t.team && e.hp > 0 && !e.isTrap && !unseen(t, e)) {
          const d = Math.hypot(e.x - t.x, e.y - t.y);
          if (d < bestD) { bestD = d; best = e; }
        }
      });
      if (best) {
        t.angle = Math.atan2(best.y - t.y, best.x - t.x);
        if (t.cd <= 0) {
          t.cd = t.rof;
          shoot({ x: t.x, y: t.y, r: 16, team: t.team, isSniper: t.isSniper }, best, t.dmg, 0, t.isSniper ? 'Sniper Rifle' : 'Rifle');
        }
      }
    });

    entities = entities.filter(e => {
      if (e.hp <= 0) {
        if (e.team === 'enemy' && e.unitClass === 'vehicle') {
          UI.addScrap(2);
          fx.push({ x: e.x, y: e.y, r: 22, maxR: 22, life: 0.4, color: '#b0bec5', fill: false });
        }
        return false;
      }
      return true;
    });

    fx = fx.filter(f => { f.life -= dt; return f.life > 0; });

    const pHQ = towers.find(t => t.id === 'p_hq');
    const eHQ = towers.find(t => t.id === 'e_hq');
    if (!eHQ.alive) return endBattle(true);
    if (!pHQ.alive || timer <= 0) return endBattle(pHQ.hp >= eHQ.hp);
  }

  function endBattle(win) {
    running = false;
    cancelAnimationFrame(raf);
    if (win) Sound.victory(); else Sound.defeat();
    lastMap = mapPick;
    mapPick = null;
    forced = null;
    const rewards = UI.battleResult(win);
    document.getElementById('resultTitle').textContent = win ? 'VICTORY!' : 'DEFEAT';
    document.getElementById('resultSub').textContent = win ? 'Enemy command base neutralized.' : 'Your peninsula base fell.';
    document.getElementById('resultRewards').innerHTML = rewards;
    document.getElementById('resultOverlay').classList.remove('hidden');
  }

  function drawStatic() {
    const waterGrad = ctx.createLinearGradient(0, 0, W, 0);
    waterGrad.addColorStop(0, '#082538');
    waterGrad.addColorStop(0.18, '#134d70');
    waterGrad.addColorStop(0.5, '#0f3c57');
    waterGrad.addColorStop(0.82, '#134d70');
    waterGrad.addColorStop(1, '#082538');
    const theme = THEMES[mapId];
    ctx.fillStyle = theme ? theme.water : waterGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(155,225,255,0.16)';
    ctx.lineWidth = 2;
    const waveShift = Math.sin(animTime * 1.4) * 5;
    for (let y = 16; y < H; y += 30) {
      ctx.beginPath();
      ctx.moveTo(6 + waveShift, y); ctx.quadraticCurveTo(38, y - 5, 70 + waveShift, y);
      ctx.moveTo(W - 70 - waveShift, y); ctx.quadraticCurveTo(W - 38, y - 5, W - 6 - waveShift, y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(210,240,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 10, 16, WATER_RIGHT_X - WATER_LEFT_X + 20, RIVER_TOP - 6, 34);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 10, RIVER_BOT - 10, WATER_RIGHT_X - WATER_LEFT_X + 20, H - RIVER_BOT - 6, 34);
    ctx.fill();

    ctx.fillStyle = theme ? theme.shore : '#a39166';
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 5, 22, WATER_RIGHT_X - WATER_LEFT_X + 10, RIVER_TOP - 16, 28);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 5, RIVER_BOT - 6, WATER_RIGHT_X - WATER_LEFT_X + 10, H - RIVER_BOT - 16, 28);
    ctx.fill();
    ctx.fillRect(CAUSEWAY_X1 - 4, RIVER_TOP - 10, CAUSEWAY_X2 - CAUSEWAY_X1 + 8, RIVER_BOT - RIVER_TOP + 20);

    const grassGrad = ctx.createLinearGradient(0, 0, 0, H);
    grassGrad.addColorStop(0, '#415933');
    grassGrad.addColorStop(0.5, '#4f6b3e');
    grassGrad.addColorStop(1, '#3b522e');
    ctx.fillStyle = theme ? theme.land : grassGrad;
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X, 26, WATER_RIGHT_X - WATER_LEFT_X, RIVER_TOP - 26, 24);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X, RIVER_BOT, WATER_RIGHT_X - WATER_LEFT_X, H - RIVER_BOT - 26, 24);
    ctx.fill();
    ctx.fillStyle = '#6f7368';
    ctx.fillRect(CAUSEWAY_X1, RIVER_TOP - 10, CAUSEWAY_X2 - CAUSEWAY_X1, RIVER_BOT - RIVER_TOP + 20);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.5;
    for (let y = RIVER_TOP; y <= RIVER_BOT; y += 16) {
      ctx.beginPath(); ctx.moveTo(CAUSEWAY_X1, y); ctx.lineTo(CAUSEWAY_X2, y); ctx.stroke();
    }

    decor.tufts.forEach(t => {
      ctx.fillStyle = theme ? theme.spot : 'rgba(36, 56, 26, 0.35)';
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
    });
    decor.rocks.forEach(r => {
      ctx.fillStyle = 'rgba(130, 134, 124, 0.45)';
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.rx, r.ry, 0.4, 0, Math.PI * 2); ctx.fill();
    });

    ctx.strokeStyle = 'rgba(128, 106, 74, 0.42)';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mapId === 'snow') [144, 374].forEach(x => { ctx.moveTo(x, 150); ctx.lineTo(260, RIVER_TOP - 10); ctx.moveTo(x, 570); ctx.lineTo(260, RIVER_BOT + 10); ctx.strokeStyle = 'rgba(120,150,170,0.22)'; });
    else { ctx.moveTo(144, 150); ctx.lineTo(144, 570); ctx.moveTo(374, 150); ctx.lineTo(374, 570); }
    ctx.stroke();

    if (selectedHandIdx >= 0) {
      ctx.save(); ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(245,205,112,0.6)'; ctx.lineWidth = 2;
      ['left', 'right'].forEach(side => {
        const x1 = side === 'left' ? WATER_LEFT_X + 14 : W / 2 + 6, x2 = side === 'left' ? W / 2 - 6 : WATER_RIGHT_X - 14;
        const y = getForwardZone(side) ? 240 : 410;
        ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      });
      ctx.restore();
    }

    ctx.fillStyle = '#73563a';
    ctx.fillRect(BRIDGE_X1, RIVER_TOP - 8, BRIDGE_X2 - BRIDGE_X1, RIVER_BOT - RIVER_TOP + 16);
    ctx.strokeStyle = '#3b2b1d'; ctx.lineWidth = 2;
    for (let y = RIVER_TOP; y <= RIVER_BOT; y += 11) {
      ctx.beginPath(); ctx.moveTo(BRIDGE_X1, y); ctx.lineTo(BRIDGE_X2, y); ctx.stroke();
    }
    ctx.strokeStyle = '#a37e55'; ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(BRIDGE_X1, RIVER_TOP - 8); ctx.lineTo(BRIDGE_X1, RIVER_BOT + 8);
    ctx.moveTo(BRIDGE_X2, RIVER_TOP - 8); ctx.lineTo(BRIDGE_X2, RIVER_BOT + 8);
    ctx.stroke();

    if (mapId === 'snow') {
      const cy = (RIVER_TOP + RIVER_BOT) / 2;
      const blob = (rx, ry, dy, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(W / 2, cy + dy, rx, ry, 0, 0, 7); ctx.fill(); };
      blob(62, 52, 5, 'rgba(40,70,90,0.35)'); blob(60, 50, 0, '#c3d5df'); blob(44, 35, -3, '#d3e1e9'); blob(26, 20, -5, '#e3edf2');
      [[-44, -18], [40, -24], [48, 14], [-38, 24]].forEach(([x, y]) => {
        ctx.fillStyle = '#2f5b4a'; ctx.beginPath(); ctx.moveTo(W / 2 + x, cy + y - 13); ctx.lineTo(W / 2 + x + 7, cy + y + 5); ctx.lineTo(W / 2 + x - 7, cy + y + 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(W / 2 + x, cy + y - 13); ctx.lineTo(W / 2 + x + 3, cy + y - 5); ctx.lineTo(W / 2 + x - 3, cy + y - 5); ctx.fill();
      });
    }
    if (['crater', 'airfield'].includes(mapId)) {
      const h = RIVER_BOT - RIVER_TOP;
      ctx.fillStyle = '#123f5c'; ctx.fillRect(84, RIVER_TOP - 4, W - 168, h + 8);
      gaps.forEach(([l, r]) => {
        ctx.fillStyle = mapId === 'city' ? '#8d8f8c' : mapId === 'crater' ? '#6d5a41' : '#4b5054';
        ctx.fillRect(l, RIVER_TOP - 10, r - l, h + 20);
      });
    }
    if (mapId === 'airfield') {
      ctx.fillStyle = '#454b50'; ctx.fillRect(226, 130, 68, 460);
      ctx.fillStyle = '#e8e4c8'; for (let y = 145; y < 580; y += 34) ctx.fillRect(257, y, 6, 18);
    }
    rooms.forEach(([x, y]) => {
      ctx.fillStyle = '#6f716c'; ctx.fillRect(x - 28, y - 30, 56, 58);
      ctx.fillStyle = '#55574f'; [[-18, -16], [8, 4], [-6, 14], [14, -20]].forEach(([a, b]) => ctx.fillRect(x + a, y + b, 9, 6));
    });
    if (mapId === 'city') drawCitadel();
    if (mapId !== 'city') walls.forEach(([x, y, w, hh]) => {
      ctx.fillStyle = '#2c2f2d'; ctx.fillRect(x, y + 3, w, hh + 2);
      if (mapId === 'ruins') { ctx.fillStyle = '#b9b8b0'; ctx.fillRect(x, y - 2, w, hh); ctx.fillStyle = '#6a6c66'; ctx.fillRect(x + w / 3, y + hh / 3, 4, 3); }
      else { ctx.fillStyle = '#b08d57'; for (let i = 0; i < w - 4; i += 13) ctx.fillRect(x + i, y - 2, 11, hh); }
    });
    grass.forEach(([x, y]) => {
      for (let i = 0; i < 30; i++) {
        const a = i * 2.4, r = 38 * Math.sqrt(i / 30), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        ctx.strokeStyle = i % 2 ? '#2f6b2c' : '#5a9a3c'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px - 4, py - 7); ctx.lineTo(px, py + 4); ctx.lineTo(px + 4, py - 8); ctx.stroke();
      }
    });
    mapTrenches.forEach(t => {
      if (mapId === 'crater') {
        [['#6a5136', 30], ['#3a2c1c', 22], ['#241a10', 12]].forEach(([c, r]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(t.x, t.y, r, r * 0.75, 0, 0, 7); ctx.fill(); });
        return;
      }
      ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(-Math.PI / 2); drawBuildingUnique({ cardId: 'b_trench' }); ctx.restore();
    });
  }

  function drawBuildingUnique(u, teamFill) {
    if (u.cardId === 'b_oil') {
      // Oil Rig: dark steel platform + derrick tower + pumpjack arm
      ctx.fillStyle = '#2d3538'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-16, -16, 32, 32, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#d4a34a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(0, -10); ctx.lineTo(8, 8); ctx.stroke();
      ctx.fillStyle = '#e09f3e'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else if (u.cardId === 'b_mgnest') {
      // Local +x faces the enemy: dirt floor, horseshoe of sandbags, MG42 on top
      ctx.fillStyle = '#4a3b27'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      for (let a = -2.3; a <= 2.31; a += 0.575) {
        ctx.save(); ctx.rotate(a); ctx.translate(17, 0);
        ctx.fillStyle = '#b59c6c'; ctx.strokeStyle = '#3d3120'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-4, -5.5, 8, 11, 4); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      const mg = Sprites.gunImage('w_mg42');
      if (mg.complete && mg.naturalWidth) ctx.drawImage(mg, -10, -9, 38, 18);
    } else if (u.cardId === 'b_trench') {
      // Rotated so x is toward the enemy and y runs along the trench
      ctx.fillStyle = '#6b5335'; ctx.fillRect(-20, -44, 40, 88);
      ctx.fillStyle = '#2e2316'; ctx.fillRect(-13, -40, 24, 80);
      ctx.strokeStyle = '#8a6b43'; ctx.lineWidth = 2;
      for (let y = -32; y <= 32; y += 16) { ctx.beginPath(); ctx.moveTo(-11, y); ctx.lineTo(9, y); ctx.stroke(); }
      ctx.fillStyle = '#b59c6c'; ctx.strokeStyle = '#3d3120'; ctx.lineWidth = 1.5;
      for (let y = -44; y < 44; y += 11) { ctx.beginPath(); ctx.roundRect(11, y, 9, 11, 4); ctx.fill(); ctx.stroke(); }
    } else if (u.cardId === 'b_mgnest_old') {
      // MG Nest: curved sandbag wall + machine gun with ammo box
      ctx.fillStyle = '#8c7753'; ctx.strokeStyle = '#382e1e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 2, 15, Math.PI, 0); ctx.lineTo(15, 12); ctx.lineTo(-15, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.fillRect(0, -2.5, 18, 5);
      ctx.fillStyle = '#4e5d38'; ctx.fillRect(4, 3, 7, 7);
    } else if (u.cardId === 'b_turret') {
      // Auto Turret: circular armored base + radar dome + dual barrel
      ctx.fillStyle = '#3f4b52'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#202629'; ctx.fillRect(2, -5, 16, 3.5); ctx.fillRect(2, 1.5, 16, 3.5);
      ctx.fillStyle = teamFill; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
    } else if (u.cardId === 'b_sniper') {
      // Sniper Tower: elevated octagonal watchtower + long-barrel sniper rifle
      ctx.fillStyle = '#575248'; ctx.strokeStyle = '#171512'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f5cd70'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#1c211e'; ctx.fillRect(2, -2, 22, 4);
    } else {
      // Sandbag Trench: double sandbag barrier
      ctx.fillStyle = '#9c865e'; ctx.strokeStyle = '#3b301e'; ctx.lineWidth = 2;
      ctx.fillRect(-18, -7, 36, 6); ctx.strokeRect(-18, -7, 36, 6);
      ctx.fillRect(-16, 1, 32, 6); ctx.strokeRect(-16, 1, 32, 6);
    }
  }

  function drawTrapUnique(u) {
    if (u.blockVehicle) {
      // Anti-Tank Hedgehog 3D-ish cross struts
      ctx.strokeStyle = '#252b29'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-11, -11); ctx.lineTo(11, 11); ctx.moveTo(11, -11); ctx.lineTo(-11, 11); ctx.stroke();
      ctx.strokeStyle = '#9aa6a0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-11, -11); ctx.lineTo(11, 11); ctx.moveTo(11, -11); ctx.lineTo(-11, 11); ctx.stroke();
      ctx.fillStyle = '#d4a34a'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      // AP Land Mine disc
      ctx.fillStyle = '#3d4a34'; ctx.strokeStyle = '#12170f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0524d'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawGunSilhouette(wt, rec, id) {
    const img = id && Sprites.gunImage(id);
    if (img && img.complete && img.naturalWidth) {
      const w = wt === 'Handgun' ? 22 : 34;
      ctx.drawImage(img, 3 - rec, -w * 0.24, w, w * 58 / 122);
      return;
    }
    ctx.fillStyle = '#202623';
    if (wt === 'Sniper Rifle' || wt === 'DMR') {
      // Long barrel + scope + bipod
      ctx.fillRect(4 - rec, -2, 26, 4);
      ctx.fillStyle = '#111'; ctx.fillRect(10 - rec, -5.5, 10, 2.5);
      ctx.strokeStyle = '#9aa6a0'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(22 - rec, 2); ctx.lineTo(25 - rec, 6); ctx.stroke();
    } else if (wt === 'Machine Gun' || wt === 'LMG') {
      // Heavy barrel + side ammo box + tripod legs
      ctx.fillRect(4 - rec, -3, 21, 6);
      ctx.fillStyle = '#4e5d38'; ctx.fillRect(9 - rec, 3, 7, 7);
      ctx.strokeStyle = '#cfd6d2'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(18 - rec, 3); ctx.lineTo(21 - rec, 7); ctx.moveTo(18 - rec, -3); ctx.lineTo(21 - rec, -7); ctx.stroke();
    } else if (wt === 'Handgun') {
      ctx.fillRect(5 - rec, -2, 11, 4);
    } else if (wt === 'Shotgun') {
      ctx.fillRect(4 - rec, -2.8, 19, 5.6);
      ctx.fillStyle = '#6b4425'; ctx.fillRect(12 - rec, -3.5, 7, 7);
    } else if (wt === 'Explosive') {
      ctx.fillStyle = '#4b5a3c'; ctx.fillRect(2 - rec, -3.8, 22, 7.6);
      ctx.fillStyle = '#d4a34a'; ctx.beginPath(); ctx.moveTo(24 - rec, -5); ctx.lineTo(29 - rec, 0); ctx.lineTo(24 - rec, 5); ctx.fill();
    } else {
      ctx.fillRect(4 - rec, -2.2, 20, 4.4);
    }
  }

  function drawTopDownEntity(u) {
    ctx.save();
    ctx.translate(u.x, u.y);

    ctx.fillStyle = u.cardId === 'b_trench' ? 'transparent' : 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.arc(0, u.moveType === 'air' ? 14 : 3, u.r * (u.moveType === 'air' ? 0.7 : 0.95), 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(u.angle || 0);
    if (u.isJet) ctx.scale(1.6, 1.6);
    const teamFill = u.team === 'player' ? '#3f8ef7' : '#e0524d';
    const rec = u.recoil || 0;

    if (u.isTrap) {
      drawTrapUnique(u);
    } else if (u.isBuilding) {
      drawBuildingUnique(u, teamFill);
    } else if (u.cardId === 'u_bomber') {
      // B-2 flying wing with a sawtooth trailing edge
      ctx.fillStyle = '#343a42'; ctx.strokeStyle = '#0c0e12'; ctx.lineWidth = 2;
      ctx.beginPath();
      [[17, 0], [-6, 31], [-11, 27], [-5, 18], [-12, 11], [-6, 5], [-13, 0], [-6, -5], [-12, -11], [-5, -18], [-11, -27], [-6, -31]].forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = teamFill; ctx.beginPath(); ctx.ellipse(5, 0, 6, 3.5, 0, 0, 7); ctx.fill();
    } else if (u.cardId === 'u_drone') {
      // Quadcopter with spinning rotors
      ctx.strokeStyle = '#1b2024'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(-9, 9); ctx.lineTo(9, -9); ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#dce6e0';
      [[-9, -9], [9, 9], [-9, 9], [9, -9]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.moveTo(x - Math.cos(animTime * 25) * 5, y - Math.sin(animTime * 25) * 5); ctx.lineTo(x + Math.cos(animTime * 25) * 5, y + Math.sin(animTime * 25) * 5); ctx.stroke();
      });
      ctx.fillStyle = teamFill; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
    } else if (u.cardId === 'u_mortar') {
      ctx.fillStyle = '#33383a'; ctx.beginPath(); ctx.arc(-3, 0, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = '#1b1f20'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(13, -8); ctx.moveTo(8, 0); ctx.lineTo(13, 8); ctx.stroke();
      ctx.fillStyle = '#5c6b45'; ctx.fillRect(-4, -4, 19 - rec, 8); ctx.strokeRect(-4, -4, 19 - rec, 8);
      [-13, 13].forEach(y => {
        ctx.fillStyle = teamFill; ctx.strokeStyle = '#10161a'; ctx.beginPath(); ctx.arc(-6, y, 7, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5c6b45'; ctx.beginPath(); ctx.arc(-6, y, 4, 0, 7); ctx.fill();
      });
    } else if (u.cardId === 'u_aatruck') {
      // Six-wheel truck: cab in front, twin raised barrels on the flatbed
      ctx.fillStyle = '#111';
      [-14, -3, 12].forEach(x => [-13, 9].forEach(y => ctx.fillRect(x, y, 8, 5)));
      ctx.fillStyle = '#5c6b45'; ctx.strokeStyle = '#1b2014'; ctx.lineWidth = 1.5;
      ctx.fillRect(-18, -10, 24, 20); ctx.strokeRect(-18, -10, 24, 20);
      ctx.fillStyle = '#77875a'; ctx.fillRect(8, -10, 13, 20); ctx.strokeRect(8, -10, 13, 20);
      ctx.fillStyle = '#a9d2e8'; ctx.fillRect(16, -8, 3, 16);
      ctx.fillStyle = teamFill; ctx.beginPath(); ctx.arc(-8, 0, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#22282b'; ctx.fillRect(-8, -6, 24, 3); ctx.fillRect(-8, 3, 24, 3);
    } else if (u.cardId === 'u_kamikaze') {
      // Small delta wing with a red warhead
      ctx.fillStyle = '#8a8f7a'; ctx.strokeStyle = '#1b1d16'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-10, 13); ctx.lineTo(-7, 0); ctx.lineTo(-10, -13); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0524d'; ctx.beginPath(); ctx.ellipse(9, 0, 6, 3.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = teamFill; ctx.fillRect(-5, -2.5, 6, 5);
    } else if (u.moveType === 'air') {
      if (u.isHeli) {
        // Helicopter: tail boom + angled tail rotor + teardrop fuselage + spinning main rotor blades
        ctx.fillStyle = '#3f5238'; ctx.strokeStyle = '#111710'; ctx.lineWidth = 2;
        ctx.fillRect(-20, -2.5, 14, 5);
        ctx.fillRect(-22, -7, 4, 14);
        ctx.beginPath(); ctx.ellipse(2, 0, 14, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = teamFill; ctx.beginPath(); ctx.ellipse(8, 0, 6, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.rotate(animTime * 18);
        ctx.strokeStyle = '#dce6e0'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
        ctx.restore();
      } else {
        // Fighter Jet or Heavy Bomber: sleek swept wings + nose cone + twin tail fins
        const wingSpan = u.isBomber ? 25 : 17;
        ctx.fillStyle = u.isBomber ? '#4b594e' : '#586975';
        ctx.strokeStyle = '#111619'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(4, 5.5);
        ctx.lineTo(-4, wingSpan);
        ctx.lineTo(-11, wingSpan);
        ctx.lineTo(-9, 4.5);
        ctx.lineTo(-17, 7);
        ctx.lineTo(-17, -7);
        ctx.lineTo(-9, -4.5);
        ctx.lineTo(-11, -wingSpan);
        ctx.lineTo(-4, -wingSpan);
        ctx.lineTo(4, -5.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = teamFill; ctx.beginPath(); ctx.ellipse(6, 0, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (u.moveType === 'water') {
      if (u.isCarrier) {
        // Aircraft Carrier: wide flat flight deck + centerline stripe + offset control island + deck planes
        ctx.fillStyle = '#38444d'; ctx.strokeStyle = '#10171c'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(-24, -12, 48, 24, 5); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#f5cd70'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(-18, -3); ctx.lineTo(18, -3); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#697e8c'; ctx.fillRect(-4, 5, 12, 6);
        ctx.fillStyle = teamFill; ctx.fillRect(6, -8, 7, 4); ctx.fillRect(-10, -8, 7, 4);
      } else if (u.isWarship) {
        // Warship: pointed cruiser hull + bridge + front & rear turrets
        ctx.fillStyle = '#536878'; ctx.strokeStyle = '#10171c'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(23, 0); ctx.lineTo(10, 9); ctx.lineTo(-20, 8); ctx.lineTo(-20, -8); ctx.lineTo(10, -9);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#738d9e'; ctx.fillRect(-8, -5, 14, 10);
        ctx.fillStyle = '#222'; ctx.fillRect(8 - rec, -2, 13, 4); ctx.fillRect(-16, -2, 10, 4);
        ctx.fillStyle = teamFill; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      } else {
        // Submarine
        ctx.fillStyle = '#32424d'; ctx.strokeStyle = '#10181f'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, 0); ctx.quadraticCurveTo(10, 10, -18, 8); ctx.lineTo(-18, -8); ctx.quadraticCurveTo(10, -10, 20, 0);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = teamFill; ctx.fillRect(-6, -4, 12, 8);
      }
    } else if (u.unitClass === 'vehicle') {
      if (u.cardId === 'u_htank') {
        // Heavy Tank: larger, wider dual treads, side armor skirts, boxy heavy turret & thicker cannon
        ctx.fillStyle = '#1b201d';
        ctx.fillRect(-21, -17, 42, 7.5);
        ctx.fillRect(-21, 9.5, 42, 7.5);
        ctx.fillStyle = u.team === 'player' ? '#3a4f2d' : '#592624';
        ctx.strokeStyle = '#111'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(-19, -12, 38, 24, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = u.team === 'player' ? '#5c7848' : '#7d3a37';
        ctx.fillRect(-12, -13, 8, 2); ctx.fillRect(2, -13, 8, 2);
        ctx.fillRect(-12, 11, 8, 2); ctx.fillRect(2, 11, 8, 2);
        ctx.fillStyle = '#202622';
        ctx.fillRect(5 - rec, -3.5, 24, 7);
        ctx.fillStyle = teamFill;
        ctx.beginPath(); ctx.roundRect(-9, -8.5, 18, 17, 4); ctx.fill(); ctx.stroke();
      } else {
        // Light Tank: compact scout hull
        ctx.fillStyle = '#232824';
        ctx.fillRect(-16, -13, 32, 6);
        ctx.fillRect(-16, 7, 32, 6);
        ctx.fillStyle = u.team === 'player' ? '#4f693d' : '#6b3330';
        ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-14, -9, 28, 18, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#262e29';
        ctx.fillRect(4 - rec, -2.5, 19, 5);
        ctx.fillStyle = teamFill;
        ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else {
      // Top-down .io Infantry with gun silhouette matching equipped weaponType
      drawGunSilhouette(u.weaponType, rec, u.weaponId);
      ctx.fillStyle = teamFill;
      ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = u.team === 'player' ? '#2c4d7a' : '#7a2c29';
      ctx.beginPath(); ctx.arc(-1, 0, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0c0a0';
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(9 - rec, -4.5, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(11 - rec, 3.8, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.restore();

    const bw = 28;
    ctx.fillStyle = '#111'; ctx.fillRect(u.x - bw / 2, u.y - u.r - 10, bw, 4);
    ctx.fillStyle = '#58e39a'; ctx.fillRect(u.x - bw / 2, u.y - u.r - 10, bw * Math.max(0, u.hp / u.maxHp), 4);
  }

  function render() {
    drawStatic();

    towers.forEach(t => {
      if (!t.alive) return;
      if (t.isHQ) {
        ctx.fillStyle = t.team === 'player' ? '#2c4234' : '#4a2826';
        ctx.strokeStyle = t.team === 'player' ? '#d4a34a' : '#e0524d';
        ctx.lineWidth = 3;
        ctx.fillRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
        ctx.strokeRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
        ctx.fillStyle = '#202623';
        ctx.fillRect(t.x - t.w / 2 + 12, t.y - t.h / 2 + 8, 22, t.h - 16);
        ctx.strokeStyle = '#f0c869'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(t.x - t.w / 2 + 23, t.y - t.h / 2 + 12); ctx.lineTo(t.x - t.w / 2 + 23, t.y + t.h / 2 - 12); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#d4a34a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(t.x + 28, t.y, 14, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('H', t.x + 28, t.y + 4);
        ctx.fillText('BASE', t.x - 6, t.y + 4);
      } else {
        ctx.fillStyle = t.team === 'player' ? '#3f5946' : '#5e3230';
        ctx.strokeStyle = t.team === 'player' ? '#58a8ff' : '#ff6b66';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.angle || 0);
        ctx.fillStyle = '#222'; ctx.fillRect(0, -2.5, 22, 5);
        ctx.restore();
      }
      const bw = t.isHQ ? 90 : 42;
      const by = t.isHQ ? t.y - t.h / 2 - 12 : t.y - t.r - 10;
      ctx.fillStyle = '#111'; ctx.fillRect(t.x - bw / 2, by, bw, 6);
      ctx.fillStyle = t.team === 'player' ? '#4da3ff' : '#e0524d';
      ctx.fillRect(t.x - bw / 2, by, bw * Math.max(0, t.hp / t.maxHp), 6);
    });

    bombs.forEach(bm => {
      if (bm.kind === 'fire') {
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4, r = bm.splash * Math.sqrt((i + 0.5) / 14);
          ctx.fillStyle = i % 2 ? 'rgba(255,190,50,0.7)' : 'rgba(240,80,30,0.65)';
          ctx.beginPath(); ctx.arc(bm.x + Math.cos(a) * r, bm.y + Math.sin(a) * r, 7 + Math.sin(animTime * 12 + i) * 2.5, 0, 7); ctx.fill();
        }
        return;
      }
      const pct = bm.timer / bm.maxTimer;
      if (!bm.kind) { drawBomb(bm.x, bm.y, pct, 8); return; }
      ctx.strokeStyle = 'rgba(255,90,60,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bm.x, bm.y, bm.splash * (1 - pct * 0.4), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(bm.x, bm.y, 4 + pct * 5, 0, Math.PI * 2); ctx.fill();
    });

    [...entities].sort((a, b) => (b.cardId === 'b_trench') - (a.cardId === 'b_trench')).forEach(drawTopDownEntity);

    smokes.forEach(c => {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 44 * Math.sqrt(i / 9);
        ctx.fillStyle = `rgba(190,196,200,${0.34 * Math.min(1, c.t)})`; ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, 22, 0, 7); ctx.fill();
      }
    });
    drawStrikes();
    bullets.forEach(b => {
      ctx.save();
      if (b.fire) {
        const age = 1 - Math.max(0, b.life) / 0.3;
        [['rgba(220,50,20,0.55)', 9], ['rgba(255,140,30,0.75)', 6], ['rgba(255,235,130,0.9)', 3]].forEach(([col, r]) => {
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b.x, b.y, r * (0.6 + age), 0, 7); ctx.fill();
        });
        ctx.restore(); return;
      }
      if (b.isExplosive) {
        ctx.translate(b.x, b.y); ctx.rotate(b.angle);
        [[-14, 3, 0.4], [-21, 4, 0.25], [-29, 5, 0.14]].forEach(([px, r, o]) => { ctx.fillStyle = `rgba(200,200,200,${o})`; ctx.beginPath(); ctx.arc(px, 0, r, 0, 7); ctx.fill(); });
        ctx.fillStyle = '#c8a24a'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-8, -3.5); ctx.lineTo(3, -3.5); ctx.quadraticCurveTo(10, -2, 11, 0); ctx.quadraticCurveTo(10, 2, 3, 3.5); ctx.lineTo(-8, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4a5054'; ctx.fillRect(3, -3, 4, 6); ctx.restore(); return;
      }
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.r;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - Math.cos(b.angle) * 10, b.y - Math.sin(b.angle) * 10);
      ctx.stroke();
      ctx.restore();
    });

    fx.forEach(f => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life * 2.2);
      if (f.fill) {
        ctx.fillStyle = f.color;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = f.color; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    });
  }

  function loop(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    raf = requestAnimationFrame(loop);
  }

  return { preview, retreat, init, start, setKeybinds };
})();
