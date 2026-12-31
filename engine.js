// engine.js — Real-Time 2-Lane Peninsula Arena with Water Flanking, Air AI, Bases & Forward Spawns
const Engine = (() => {
  const W = 520, H = 720;
  let canvas, ctx;
  let raf = null, lastTs = 0;
  let running = false;
  let timer = 180;
  let energy = 5, maxEnergy = 10, baseRegen = 0.68;
  let selectedHandIdx = -1;
  let deckIds = [];
  let hand = [], queue = [];
  let entities = [], projectiles = [], fx = [];
  let towers = [];
  let aiTimer = 2.0;

  // Map geometry matching sketch (7476.png)
  const WATER_LEFT_X = 76;
  const WATER_RIGHT_X = 444;
  const RIVER_TOP = 320;
  const RIVER_BOT = 400;
  const BRIDGE_X1 = 112, BRIDGE_X2 = 176;
  const CAUSEWAY_X1 = 330, CAUSEWAY_X2 = 418;

  function init() {
    canvas = document.getElementById('battleCanvas');
    ctx = canvas.getContext('2d');
    canvas.addEventListener('click', onCanvasClick);
    drawStatic();
  }

  function resetTowers() {
    towers = [
      { id: 'p_hq', team: 'player', isHQ: true, x: 260, y: 615, w: 120, h: 64, hp: 2200, maxHp: 2200, range: 175, dmg: 22, rof: 0.45, cd: 0, alive: true },
      { id: 'p_left', team: 'player', isSniper: true, lane: 'left', x: 150, y: 505, r: 22, hp: 1100, maxHp: 1100, range: 255, dmg: 76, rof: 1.75, cd: 0, alive: true },
      { id: 'p_right', team: 'player', isSniper: true, lane: 'right', x: 370, y: 505, r: 22, hp: 1100, maxHp: 1100, range: 255, dmg: 76, rof: 1.75, cd: 0, alive: true },
      { id: 'e_hq', team: 'enemy', isHQ: true, x: 260, y: 105, w: 120, h: 64, hp: 2200, maxHp: 2200, range: 175, dmg: 22, rof: 0.45, cd: 0, alive: true },
      { id: 'e_left', team: 'enemy', isSniper: true, lane: 'left', x: 150, y: 215, r: 22, hp: 1100, maxHp: 1100, range: 255, dmg: 72, rof: 1.85, cd: 0, alive: true },
      { id: 'e_right', team: 'enemy', isSniper: true, lane: 'right', x: 370, y: 215, r: 22, hp: 1100, maxHp: 1100, range: 255, dmg: 72, rof: 1.85, cd: 0, alive: true }
    ];
  }

  function start(playerDeckIds) {
    deckIds = [...playerDeckIds];
    const shuffled = [...deckIds].sort(() => Math.random() - 0.5);
    hand = shuffled.slice(0, 4);
    queue = shuffled.slice(4);
    selectedHandIdx = -1;
    energy = 5; timer = 180; aiTimer = 2.0;
    entities = []; projectiles = []; fx = [];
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
    const next = queue.shift() || used;
    hand[idx] = next;
    queue.push(used);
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
    const nodes = document.querySelectorAll('#battleHand .hand-card');
    nodes.forEach(node => {
      const cost = parseFloat(node.dataset.cost || '0');
      if (energy >= cost) {
        node.classList.remove('cant-afford');
      } else {
        node.classList.add('cant-afford');
      }
    });
  }

  function getForwardZone(side) {
    const t = towers.find(x => x.id === (side === 'left' ? 'e_left' : 'e_right'));
    return t && !t.alive;
  }

  function onCanvasClick(ev) {
    if (!running || selectedHandIdx < 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (W / rect.width);
    const y = (ev.clientY - rect.top) * (H / rect.height);
    const card = GAME_DATA.allById[hand[selectedHandIdx]];
    if (!card || energy < card.cost) return;

    if (card.type === 'Unit') {
      if (card.moveType === 'water') {
        const inWater = x <= WATER_LEFT_X + 18 || x >= WATER_RIGHT_X - 18;
        if (!inWater || y < 380) {
          flashHint('Boats/Subs deploy in left or right water channels!');
          return;
        }
      } else {
        const minY = (x < W / 2 && getForwardZone('left')) || (x >= W / 2 && getForwardZone('right')) ? 240 : 410;
        if (y < minY) {
          flashHint('Deploy behind the river (or capture that side tower first)!');
          return;
        }
      }
      if (card.unitClass === 'infantry' && !UI.getEquippedWeapon(card.id)) {
        flashHint('Infantry needs a weapon equipped in Barracks!');
        return;
      }
      spawnUnit(card, 'player', x, y);
    } else if (card.type === 'Building') {
      if (y < 410 || x < WATER_LEFT_X || x > WATER_RIGHT_X) {
        flashHint('Buildings must be placed on your island side!');
        return;
      }
      spawnBuilding(card, 'player', x, y);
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
    setTimeout(() => { if (h.textContent === msg) h.textContent = 'Select a card, click map'; }, 2000);
  }

  function spawnUnit(card, team, x, y) {
    const stats = team === 'player' ? UI.computeUnitStats(card.id) : {
      hp: card.baseHp, dmg: card.baseDmg || 20, rof: card.baseRof || 0.8,
      range: card.baseRange || 145, speed: card.baseSpeed || 44, splash: card.splash || 0
    };
    const n = card.count || 1;
    for (let i = 0; i < n; i++) {
      entities.push({
        id: Math.random().toString(36).slice(2),
        cardId: card.id, name: card.name, team,
        unitClass: card.unitClass, moveType: card.moveType,
        isCarrier: !!card.isCarrier, spawnCd: 5.5,
        x: x + (i - (n - 1) / 2) * 16, y,
        hp: stats.hp, maxHp: stats.hp, dmg: stats.dmg, rof: stats.rof,
        range: stats.range, speed: stats.speed, splash: stats.splash || 0,
        weaponType: stats.weaponType || (card.unitClass === 'vehicle' ? 'Cannon' : 'Rifle'),
        cd: 0, lane: x < W / 2 ? 'left' : 'right',
        r: card.unitClass === 'vehicle' ? 16 : 11
      });
    }
  }

  function spawnBuilding(card, team, x, y) {
    entities.push({
      id: Math.random().toString(36).slice(2),
      cardId: card.id, name: card.name, team,
      isBuilding: true, regenBoost: card.regenBoost || 0, isSniper: !!card.isSniper,
      x, y, hp: card.hp, maxHp: card.hp, dmg: card.dmg || 0, rof: card.rof || 9,
      range: card.range || 0, cd: 0, r: 18, speed: 0
    });
  }

  function fireManualStrike(card, team, x, y) {
    Sound.shot('Explosive');
    fx.push({ x, y, r: card.radius, maxR: card.radius, life: 0.45, color: '#ff8a47' });
    entities.forEach(e => {
      if (e.team !== team && Math.hypot(e.x - x, e.y - y) <= card.radius) {
        e.hp -= card.dmg;
      }
    });
    towers.forEach(t => {
      if (t.alive && t.team !== team && Math.hypot(t.x - x, t.y - y) <= card.radius + 20) {
        t.hp -= card.dmg * 0.65;
      }
    });
  }

  function applyHeal(card, team, x, y) {
    fx.push({ x, y, r: card.radius, maxR: card.radius, life: 0.5, color: '#58e39a' });
    entities.forEach(e => {
      if (e.team === team && !e.isBuilding && Math.hypot(e.x - x, e.y - y) <= card.radius) {
        const ok = card.target === 'all' || card.target === e.unitClass;
        if (ok) e.hp = Math.min(e.maxHp, e.hp + card.heal);
      }
    });
  }

  function findTarget(u) {
    let best = null, bestDist = 9999;
    entities.forEach(e => {
      if (e.team === u.team || e.hp <= 0) return;
      const d = Math.hypot(e.x - u.x, e.y - u.y);
      if (d < bestDist) { bestDist = d; best = e; }
    });
    towers.forEach(t => {
      if (t.team === u.team || !t.alive) return;
      const d = Math.hypot(t.x - u.x, t.y - u.y);
      if (d < bestDist) { bestD = d; bestDist = d; best = t; }
    });
    return { target: best, dist: bestDist };
  }

  function moveUnit(u, targetObj, dist, dt) {
    if (u.isBuilding || u.speed <= 0) return;
    let tx = targetObj ? targetObj.x : W / 2;
    let ty = targetObj ? targetObj.y : (u.team === 'player' ? 105 : 615);

    if (u.moveType === 'air') {
      const aggroRange = 210;
      if (targetObj && dist <= aggroRange) {
        tx = targetObj.x; ty = targetObj.y;
      } else {
        const laneX = u.lane === 'left' ? (BRIDGE_X1 + BRIDGE_X2) / 2 : (CAUSEWAY_X1 + CAUSEWAY_X2) / 2;
        if ((u.team === 'player' && u.y > RIVER_BOT) || (u.team === 'enemy' && u.y < RIVER_TOP)) {
          tx = laneX; ty = (RIVER_TOP + RIVER_BOT) / 2;
        }
      }
    } else if (u.moveType === 'water') {
      tx = u.lane === 'left' ? 40 : W - 40;
      ty = u.team === 'player' ? 120 : 600;
      if (targetObj && dist < u.range + 40) { ty = u.y; }
    } else {
      const needsCross = (u.team === 'player' && u.y > RIVER_TOP + 10) || (u.team === 'enemy' && u.y < RIVER_BOT - 10);
      if (needsCross) {
        const laneX = u.lane === 'left' ? (BRIDGE_X1 + BRIDGE_X2) / 2 : (CAUSEWAY_X1 + CAUSEWAY_X2) / 2;
        if ((u.team === 'player' && u.y > RIVER_BOT) || (u.team === 'enemy' && u.y < RIVER_TOP)) {
          tx = laneX; ty = (RIVER_TOP + RIVER_BOT) / 2;
        }
      }
    }

    const dx = tx - u.x, dy = ty - u.y;
    const len = Math.hypot(dx, dy);
    if (len > 2) {
      u.x += (dx / len) * u.speed * dt;
      u.y += (dy / len) * u.speed * dt;
    }
  }

  function update(dt) {
    timer = Math.max(0, timer - dt);
    const oilBoost = entities.filter(e => e.team === 'player' && e.regenBoost > 0).reduce((s, e) => s + e.regenBoost, 0);
    const regen = baseRegen + oilBoost;
    energy = Math.min(maxEnergy, energy + regen * dt);

    document.getElementById('energyText').textContent = `${Math.floor(energy)} / ${maxEnergy}`;
    document.getElementById('energyBarFill').style.width = `${(energy / maxEnergy) * 100}%`;
    document.getElementById('regenRateText').textContent = `${regen.toFixed(2)}/s`;
    const m = Math.floor(timer / 60), s = Math.floor(timer % 60);
    document.getElementById('battleTimerText').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;

    // Continuously update hand card affordability grey-out states
    syncHandAffordability();

    aiTimer -= dt;
    if (aiTimer <= 0) {
      aiTimer = 4.6 + Math.random() * 1.8;
      const pool = ['u_rifleman', 'u_shotgunner', 'u_pistolier', 'u_ltank', 'u_smg', 'u_sub', 'u_drone'];
      const pick = GAME_DATA.allById[pool[Math.floor(Math.random() * pool.length)]];
      const isLeft = Math.random() < 0.5;
      let sx = pick.moveType === 'water' ? (isLeft ? 38 : W - 38) : (isLeft ? 150 : 370);
      spawnUnit(pick, 'enemy', sx, 165);
    }

    entities.forEach(u => {
      u.cd = Math.max(0, u.cd - dt);
      if (u.isCarrier) {
        u.spawnCd -= dt;
        if (u.spawnCd <= 0) {
          u.spawnCd = 6.5;
          spawnUnit(GAME_DATA.allById['u_drone'], u.team, u.x, u.y - (u.team === 'player' ? 20 : -20));
        }
      }
      const { target, dist } = findTarget(u);
      if (target && dist <= u.range && u.dmg > 0) {
        if (u.cd <= 0) {
          u.cd = u.rof;
          projectiles.push({
            x: u.x, y: u.y, tx: target.x, ty: target.y,
            color: u.isSniper ? '#fff59d' : (u.team === 'player' ? '#58c9ff' : '#ff7b7b'),
            life: 0.14
          });
          if (u.splash > 0) {
            entities.forEach(e => {
              if (e.team !== u.team && Math.hypot(e.x - target.x, e.y - target.y) <= u.splash) e.hp -= u.dmg;
            });
          } else {
            target.hp -= u.dmg;
          }
          if (Math.random() < 0.35) Sound.shot(u.weaponType);
        }
      } else {
        moveUnit(u, target, dist, dt);
      }
    });

    towers.forEach(t => {
      if (!t.alive) return;
      if (t.hp <= 0) {
        t.alive = false;
        Sound.shot('Explosive');
        fx.push({ x: t.x, y: t.y, r: 44, maxR: 44, life: 0.5, color: '#ff8a47' });
        return;
      }
      t.cd = Math.max(0, t.cd - dt);
      let best = null, bestD = t.range;
      entities.forEach(e => {
        if (e.team !== t.team && e.hp > 0) {
          const d = Math.hypot(e.x - t.x, e.y - t.y);
          if (d < bestD) { bestD = d; best = e; }
        }
      });
      if (best && t.cd <= 0) {
        t.cd = t.rof;
        best.hp -= t.dmg;
        projectiles.push({
          x: t.x, y: t.y, tx: best.x, ty: best.y,
          color: t.isSniper ? '#f5d76e' : (t.team === 'player' ? '#7ec8ff' : '#ff8a8a'),
          life: 0.16, width: t.isSniper ? 2.8 : 1.8
        });
      }
    });

    entities = entities.filter(e => {
      if (e.hp <= 0) {
        if (e.team === 'enemy' && e.unitClass === 'vehicle') {
          UI.addScrap(2);
          fx.push({ x: e.x, y: e.y, r: 22, maxR: 22, life: 0.4, color: '#b0bec5' });
        }
        return false;
      }
      return true;
    });

    projectiles = projectiles.filter(p => { p.life -= dt; return p.life > 0; });
    fx = fx.filter(f => { f.life -= dt; return f.life > 0; });

    const pHQ = towers.find(t => t.id === 'p_hq');
    const eHQ = towers.find(t => t.id === 'e_hq');
    if (!eHQ.alive) return endBattle(true);
    if (!pHQ.alive || timer <= 0) return endBattle(pHQ.hp >= eHQ.hp);
  }

  function endBattle(win) {
    running = false;
    cancelAnimationFrame(raf);
    if (win) {
      Sound.victory();
      UI.addCoins(160);
      UI.addVictoryPack(1);
    } else {
      Sound.defeat();
      UI.addCoins(45);
    }
    document.getElementById('resultTitle').textContent = win ? 'VICTORY!' : 'DEFEAT';
    document.getElementById('resultSub').textContent = win ? 'Enemy command base neutralized.' : 'Your peninsula base fell.';
    document.getElementById('resultRewards').innerHTML = win
      ? '<div><strong>+160</strong> Coins</div><div><strong>+1</strong> Free Victory Pack</div>'
      : '<div><strong>+45</strong> Coins</div>';
    document.getElementById('resultOverlay').classList.remove('hidden');
  }

  function drawStatic() {
    // Richer ocean water gradient + wave lines
    const waterGrad = ctx.createLinearGradient(0, 0, W, 0);
    waterGrad.addColorStop(0, '#0a2b40');
    waterGrad.addColorStop(0.16, '#134969');
    waterGrad.addColorStop(0.5, '#0f3952');
    waterGrad.addColorStop(0.84, '#134969');
    waterGrad.addColorStop(1, '#0a2b40');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(130,210,255,0.18)';
    ctx.lineWidth = 2;
    for (let y = 18; y < H; y += 34) {
      ctx.beginPath();
      ctx.moveTo(8, y); ctx.quadraticCurveTo(38, y - 6, 68, y);
      ctx.moveTo(W - 68, y); ctx.quadraticCurveTo(W - 38, y - 6, W - 8, y);
      ctx.stroke();
    }

    // Coastal sandy shoreline rim
    ctx.fillStyle = '#9c8c64';
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 6, 20, WATER_RIGHT_X - WATER_LEFT_X + 12, RIVER_TOP - 14, 30);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 6, RIVER_BOT - 6, WATER_RIGHT_X - WATER_LEFT_X + 12, H - RIVER_BOT - 14, 30);
    ctx.fill();
    ctx.fillRect(CAUSEWAY_X1 - 5, RIVER_TOP - 12, CAUSEWAY_X2 - CAUSEWAY_X1 + 10, RIVER_BOT - RIVER_TOP + 24);

    // Terrain grass with subtle gradient
    const grassGrad = ctx.createLinearGradient(0, 0, 0, H);
    grassGrad.addColorStop(0, '#455c37');
    grassGrad.addColorStop(0.5, '#526b42');
    grassGrad.addColorStop(1, '#3f5432');
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X, 26, WATER_RIGHT_X - WATER_LEFT_X, RIVER_TOP - 26, 26);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X, RIVER_BOT, WATER_RIGHT_X - WATER_LEFT_X, H - RIVER_BOT - 26, 26);
    ctx.fill();
    ctx.fillRect(CAUSEWAY_X1, RIVER_TOP - 10, CAUSEWAY_X2 - CAUSEWAY_X1, RIVER_BOT - RIVER_TOP + 20);

    // Dirt lane paths connecting bases to bridge & causeway
    ctx.strokeStyle = 'rgba(122, 102, 74, 0.42)';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(144, 150); ctx.lineTo(144, 570);
    ctx.moveTo(374, 150); ctx.lineTo(374, 570);
    ctx.stroke();

    // Forward spawn tint when enemy tower is down
    if (getForwardZone('left')) {
      ctx.fillStyle = 'rgba(240,200,105,0.14)';
      ctx.fillRect(WATER_LEFT_X, 240, W / 2 - WATER_LEFT_X, 170);
    }
    if (getForwardZone('right')) {
      ctx.fillStyle = 'rgba(240,200,105,0.14)';
      ctx.fillRect(W / 2, 240, WATER_RIGHT_X - W / 2, 170);
    }

    // Left Bridge (planks + side rails matching sketch)
    ctx.fillStyle = '#73573d';
    ctx.fillRect(BRIDGE_X1, RIVER_TOP - 8, BRIDGE_X2 - BRIDGE_X1, RIVER_BOT - RIVER_TOP + 16);
    ctx.strokeStyle = '#3b2b1d'; ctx.lineWidth = 2;
    for (let y = RIVER_TOP; y <= RIVER_BOT; y += 12) {
      ctx.beginPath(); ctx.moveTo(BRIDGE_X1, y); ctx.lineTo(BRIDGE_X2, y); ctx.stroke();
    }
    ctx.strokeStyle = '#9c7853'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(BRIDGE_X1, RIVER_TOP - 8); ctx.lineTo(BRIDGE_X1, RIVER_BOT + 8);
    ctx.moveTo(BRIDGE_X2, RIVER_TOP - 8); ctx.lineTo(BRIDGE_X2, RIVER_BOT + 8);
    ctx.stroke();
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
        // Runway & Helipad detail
        ctx.fillStyle = '#202623';
        ctx.fillRect(t.x - t.w / 2 + 12, t.y - t.h / 2 + 8, 22, t.h - 16);
        ctx.strokeStyle = '#f0c869'; ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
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
        ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('SNIPER', t.x, t.y + 3);
      }
      const bw = t.isHQ ? 90 : 42;
      const by = t.isHQ ? t.y - t.h / 2 - 12 : t.y - t.r - 10;
      ctx.fillStyle = '#111'; ctx.fillRect(t.x - bw / 2, by, bw, 6);
      ctx.fillStyle = t.team === 'player' ? '#4da3ff' : '#e0524d';
      ctx.fillRect(t.x - bw / 2, by, bw * Math.max(0, t.hp / t.maxHp), 6);
    });

    entities.forEach(u => {
      ctx.fillStyle = u.team === 'player' ? '#3f8ef7' : '#e0524d';
      ctx.strokeStyle = u.moveType === 'air' ? '#f5d76e' : '#111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (u.unitClass === 'vehicle' || u.isBuilding) {
        ctx.roundRect(u.x - u.r, u.y - u.r * 0.75, u.r * 2, u.r * 1.5, 4);
      } else {
        ctx.arc(u.x, u.y, u.r, 0, Math.PI * 2);
      }
      ctx.fill(); ctx.stroke();
      const bw = 28;
      ctx.fillStyle = '#111'; ctx.fillRect(u.x - bw / 2, u.y - u.r - 8, bw, 4);
      ctx.fillStyle = '#58e39a'; ctx.fillRect(u.x - bw / 2, u.y - u.r - 8, bw * Math.max(0, u.hp / u.maxHp), 4);
    });

    projectiles.forEach(p => {
      ctx.strokeStyle = p.color; ctx.lineWidth = p.width || 2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.tx, p.ty); ctx.stroke();
    });

    fx.forEach(f => {
      ctx.strokeStyle = f.color; ctx.globalAlpha = Math.max(0, f.life * 2); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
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

  return { init, start };
})();
