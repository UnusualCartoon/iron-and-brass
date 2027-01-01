// engine.js — Real-Time 2-Lane Peninsula Arena (Top-Down .io Troops, Real Bullets, Strict Land Pathing, Non-Stop Bombers)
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
  let aiTimer = 2.2;

  const WATER_LEFT_X = 76;
  const WATER_RIGHT_X = 444;
  const RIVER_TOP = 320;
  const RIVER_BOT = 400;
  const BRIDGE_X1 = 112, BRIDGE_X2 = 176;
  const CAUSEWAY_X1 = 330, CAUSEWAY_X2 = 418;

  // Pre-generated decorative foliage & pebbles so textures aren't flat blocks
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
    drawStatic();
  }

  function resetTowers() {
    towers = [
      { id: 'p_hq', team: 'player', isHQ: true, x: 260, y: 615, w: 120, h: 64, hp: 2200, maxHp: 2200, range: 175, dmg: 22, rof: 0.48, cd: 0, alive: true, angle: -Math.PI/2 },
      { id: 'p_left', team: 'player', isSniper: true, lane: 'left', x: 146, y: 505, r: 22, hp: 1100, maxHp: 1100, range: 255, dmg: 76, rof: 1.75, cd: 0, alive: true, angle: -Math.PI/2 },
      { id: 'p_right', team: 'player', isSniper: true, lane: 'right', x: 374, y: 505, r: 22, hp: 1100, maxHp: 1100, range: 255, dmg: 76, rof: 1.75, cd: 0, alive: true, angle: -Math.PI/2 },
      { id: 'e_hq', team: 'enemy', isHQ: true, x: 260, y: 105, w: 120, h: 64, hp: 2200, maxHp: 2200, range: 175, dmg: 22, rof: 0.48, cd: 0, alive: true, angle: Math.PI/2 },
      { id: 'e_left', team: 'enemy', isSniper: true, lane: 'left', x: 146, y: 215, r: 22, hp: 1100, maxHp: 1100, range: 255, dmg: 72, rof: 1.85, cd: 0, alive: true, angle: Math.PI/2 },
      { id: 'e_right', team: 'enemy', isSniper: true, lane: 'right', x: 374, y: 215, r: 22, hp: 1100, maxHp: 1100, range: 255, dmg: 72, rof: 1.85, cd: 0, alive: true, angle: Math.PI/2 }
    ];
  }

  function start(playerDeckIds) {
    deckIds = [...playerDeckIds];
    const shuffled = [...deckIds].sort(() => Math.random() - 0.5);
    hand = shuffled.slice(0, 4);
    queue = shuffled.slice(4);
    selectedHandIdx = -1;
    energy = 5; timer = 180; aiTimer = 2.2;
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
      } else if (card.moveType === 'ground') {
        if (x < WATER_LEFT_X + 12 || x > WATER_RIGHT_X - 12 || (y > RIVER_TOP - 6 && y < RIVER_BOT + 6)) {
          flashHint('Land troops must be placed on solid ground!');
          return;
        }
        const minY = (x < W / 2 && getForwardZone('left')) || (x >= W / 2 && getForwardZone('right')) ? 240 : 410;
        if (y < minY) {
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
      if (card.unitClass === 'infantry' && !UI.getEquippedWeapon(card.id)) {
        flashHint('Infantry needs a weapon equipped in Barracks!');
        return;
      }
      spawnUnit(card, 'player', x, y);
    } else if (card.type === 'Building') {
      if (y < 410 || x < WATER_LEFT_X + 10 || x > WATER_RIGHT_X - 10) {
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
    setTimeout(() => { if (h.textContent === msg) h.textContent = 'Select a card, click map'; }, 2200);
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
        isBomber: card.id === 'u_bomber',
        x: x + (i - (n - 1) / 2) * 18, y,
        hp: stats.hp, maxHp: stats.hp, dmg: stats.dmg, rof: stats.rof,
        range: stats.range, speed: stats.speed, splash: stats.splash || 0,
        weaponType: stats.weaponType || (card.unitClass === 'vehicle' ? 'Cannon' : 'Rifle'),
        cd: 0, angle: team === 'player' ? -Math.PI / 2 : Math.PI / 2,
        recoil: 0,
        lane: x < W / 2 ? 'left' : 'right',
        r: card.unitClass === 'vehicle' ? 16 : 12
      });
    }
  }

  function spawnBuilding(card, team, x, y) {
    const lvl = team === 'player' ? UI.getCardLevel(card.id) : 1;
    const mult = 1 + (lvl - 1) * 0.12;
    entities.push({
      id: Math.random().toString(36).slice(2),
      cardId: card.id, name: card.name, team,
      isBuilding: true, regenBoost: card.regenBoost || 0, isSniper: !!card.isSniper,
      x, y, hp: Math.round(card.hp * mult), maxHp: Math.round(card.hp * mult),
      dmg: Math.round((card.dmg || 0) * mult), rof: card.rof || 9,
      range: card.range || 0, cd: 0, angle: team === 'player' ? -Math.PI/2 : Math.PI/2,
      r: 18, speed: 0
    });
  }

  function fireManualStrike(card, team, x, y) {
    const lvl = team === 'player' ? UI.getCardLevel(card.id) : 1;
    const mult = 1 + (lvl - 1) * 0.12;
    const dmg = Math.round(card.dmg * mult);
    Sound.shot('Explosive');
    fx.push({ x, y, r: card.radius, maxR: card.radius, life: 0.45, color: '#ff8a47', fill: true });
    entities.forEach(e => {
      if (e.team !== team && Math.hypot(e.x - x, e.y - y) <= card.radius) e.hp -= dmg;
    });
    towers.forEach(t => {
      if (t.alive && t.team !== team && Math.hypot(t.x - x, t.y - y) <= card.radius + 20) t.hp -= dmg * 0.65;
    });
  }

  function applyHeal(card, team, x, y) {
    const lvl = team === 'player' ? UI.getCardLevel(card.id) : 1;
    const mult = 1 + (lvl - 1) * 0.12;
    const healAmt = Math.round(card.heal * mult);
    fx.push({ x, y, r: card.radius, maxR: card.radius, life: 0.5, color: '#58e39a', fill: true });
    entities.forEach(e => {
      if (e.team === team && !e.isBuilding && Math.hypot(e.x - x, e.y - y) <= card.radius) {
        if (card.target === 'all' || card.target === e.unitClass) {
          e.hp = Math.min(e.maxHp, e.hp + healAmt);
        }
      }
    });
  }

  function fireBullet(shooter, target, dmg, splash, weaponType, speed = 340) {
    const ang = Math.atan2(target.y - shooter.y, target.x - shooter.x);
    shooter.angle = ang;
    shooter.recoil = 4;
    const muzzleDist = shooter.r + 8;
    const sx = shooter.x + Math.cos(ang) * muzzleDist;
    const sy = shooter.y + Math.sin(ang) * muzzleDist;
    const isHeavy = weaponType === 'Cannon' || weaponType === 'Explosive';
    const isSniper = weaponType === 'Sniper Rifle' || shooter.isSniper;
    bullets.push({
      x: sx, y: sy,
      vx: Math.cos(ang) * (isSniper ? 520 : isHeavy ? 260 : speed),
      vy: Math.sin(ang) * (isSniper ? 520 : isHeavy ? 260 : speed),
      angle: ang,
      team: shooter.team,
      dmg, splash: splash || 0,
      life: 1.4,
      r: isHeavy ? 4.5 : isSniper ? 3.2 : 2.5,
      color: isHeavy ? '#ffaa44' : isSniper ? '#fff59d' : (shooter.team === 'player' ? '#ffe082' : '#ff8a80')
    });
    if (Math.random() < 0.45) Sound.shot(weaponType);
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
      if (d < bestDist) { bestDist = d; best = t; }
    });
    return { target: best, dist: bestDist };
  }

  // Clamp ground units strictly onto land, bridge, or causeway
  function clampToLand(u) {
    if (u.moveType !== 'ground') return;
    const inRiver = u.y > RIVER_TOP - 2 && u.y < RIVER_BOT + 2;
    if (inRiver) {
      const onBridge = u.x >= BRIDGE_X1 + 6 && u.x <= BRIDGE_X2 - 6;
      const onCauseway = u.x >= CAUSEWAY_X1 + 6 && u.x <= CAUSEWAY_X2 - 6;
      if (!onBridge && !onCauseway) {
        if (Math.abs(u.x - (BRIDGE_X1 + BRIDGE_X2)/2) < Math.abs(u.x - (CAUSEWAY_X1 + CAUSEWAY_X2)/2)) {
          u.x = Math.max(BRIDGE_X1 + 8, Math.min(BRIDGE_X2 - 8, u.x));
        } else {
          u.x = Math.max(CAUSEWAY_X1 + 8, Math.min(CAUSEWAY_X2 - 8, u.x));
        }
      }
    } else {
      u.x = Math.max(WATER_LEFT_X + 12, Math.min(WATER_RIGHT_X - 12, u.x));
    }
  }

  function moveUnit(u, targetObj, dist, dt) {
    if (u.isBuilding || u.speed <= 0) return;
    let tx = targetObj ? targetObj.x : W / 2;
    let ty = targetObj ? targetObj.y : (u.team === 'player' ? 105 : 615);

    if (u.isBomber) {
      // Heavy bomber flies straight toward the enemy HQ and NEVER stops!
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
      if (targetObj && dist < u.range + 30) ty = u.y;
    } else if (u.moveType === 'ground') {
      const needsCross = (u.team === 'player' && u.y > RIVER_TOP + 6) || (u.team === 'enemy' && u.y < RIVER_BOT - 6);
      if (needsCross) {
        const bridgeCX = (BRIDGE_X1 + BRIDGE_X2) / 2;
        const causewayCX = (CAUSEWAY_X1 + CAUSEWAY_X2) / 2;
        const laneCX = u.lane === 'left' ? bridgeCX : causewayCX;
        if ((u.team === 'player' && u.y > RIVER_BOT) || (u.team === 'enemy' && u.y < RIVER_TOP)) {
          tx = laneCX;
          ty = (RIVER_TOP + RIVER_BOT) / 2;
        } else {
          // Inside river corridor: walk straight across bridge/causeway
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

  function update(dt) {
    animTime += dt;
    timer = Math.max(0, timer - dt);
    const oilBoost = entities.filter(e => e.team === 'player' && e.regenBoost > 0).reduce((s, e) => s + e.regenBoost, 0);
    const regen = baseRegen + oilBoost;
    energy = Math.min(maxEnergy, energy + regen * dt);

    document.getElementById('energyText').textContent = `${Math.floor(energy)} / ${maxEnergy}`;
    document.getElementById('energyBarFill').style.width = `${(energy / maxEnergy) * 100}%`;
    document.getElementById('regenRateText').textContent = `${regen.toFixed(2)}/s`;
    const m = Math.floor(timer / 60), s = Math.floor(timer % 60);
    document.getElementById('battleTimerText').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    syncHandAffordability();

    aiTimer -= dt;
    if (aiTimer <= 0) {
      aiTimer = 4.8 + Math.random() * 1.8;
      const pool = ['u_rifleman', 'u_shotgunner', 'u_pistolier', 'u_ltank', 'u_smg', 'u_sub', 'u_drone'];
      const pick = GAME_DATA.allById[pool[Math.floor(Math.random() * pool.length)]];
      const isLeft = Math.random() < 0.5;
      const sx = pick.moveType === 'water' ? (isLeft ? 38 : W - 38) : (isLeft ? 146 : 374);
      spawnUnit(pick, 'enemy', sx, 165);
    }

    entities.forEach(u => {
      u.cd = Math.max(0, u.cd - dt);
      u.recoil = Math.max(0, (u.recoil || 0) - dt * 18);

      if (u.isCarrier) {
        u.spawnCd -= dt;
        if (u.spawnCd <= 0) {
          u.spawnCd = 6.5;
          spawnUnit(GAME_DATA.allById['u_drone'], u.team, u.x, u.y - (u.team === 'player' ? 20 : -20));
        }
      }

      const { target, dist } = findTarget(u);

      if (u.isBomber) {
        // Always keep moving forward, drop bombs while passing over enemies!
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

      if (target && dist <= u.range && u.dmg > 0) {
        if (u.cd <= 0) {
          u.cd = u.rof;
          fireBullet(u, target, u.dmg, u.splash, u.weaponType);
        } else {
          u.angle = Math.atan2(target.y - u.y, target.x - u.x);
        }
      } else {
        moveUnit(u, target, dist, dt);
      }
    });

    // Update moving bullets
    bullets = bullets.filter(b => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) return false;

      let hit = null;
      for (const e of entities) {
        if (e.team !== b.team && e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) <= e.r + b.r) {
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
        if (b.splash > 0) {
          fx.push({ x: b.x, y: b.y, r: b.splash, maxR: b.splash, life: 0.25, color: '#ffaa44', fill: true });
          entities.forEach(e => {
            if (e.team !== b.team && Math.hypot(e.x - b.x, e.y - b.y) <= b.splash) e.hp -= b.dmg;
          });
          towers.forEach(t => {
            if (t.alive && t.team !== b.team && Math.hypot(t.x - b.x, t.y - b.y) <= b.splash + 16) t.hp -= b.dmg * 0.65;
          });
        } else {
          hit.hp -= b.dmg;
          fx.push({ x: b.x, y: b.y, r: 7, maxR: 7, life: 0.12, color: b.color, fill: false });
        }
        return false;
      }
      return true;
    });

    // Update falling bombs from Heavy Bombers
    bombs = bombs.filter(bm => {
      bm.timer -= dt;
      if (bm.timer <= 0) {
        Sound.shot('Explosive');
        fx.push({ x: bm.x, y: bm.y, r: bm.splash, maxR: bm.splash, life: 0.42, color: '#ff7043', fill: true });
        entities.forEach(e => {
          if (e.team !== bm.team && Math.hypot(e.x - bm.x, e.y - bm.y) <= bm.splash) e.hp -= bm.dmg;
        });
        towers.forEach(t => {
          if (t.alive && t.team !== bm.team && Math.hypot(t.x - bm.x, t.y - bm.y) <= bm.splash + 18) t.hp -= bm.dmg * 0.7;
        });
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
        if (e.team !== t.team && e.hp > 0) {
          const d = Math.hypot(e.x - t.x, e.y - t.y);
          if (d < bestD) { bestD = d; best = e; }
        }
      });
      if (best) {
        t.angle = Math.atan2(best.y - t.y, best.x - t.x);
        if (t.cd <= 0) {
          t.cd = t.rof;
          fireBullet({ x: t.x, y: t.y, r: 16, team: t.team, isSniper: t.isSniper }, best, t.dmg, 0, t.isSniper ? 'Sniper Rifle' : 'Rifle');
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
    // Rich water gradient with animated wave ripples
    const waterGrad = ctx.createLinearGradient(0, 0, W, 0);
    waterGrad.addColorStop(0, '#082538');
    waterGrad.addColorStop(0.18, '#134d70');
    waterGrad.addColorStop(0.5, '#0f3c57');
    waterGrad.addColorStop(0.82, '#134d70');
    waterGrad.addColorStop(1, '#082538');
    ctx.fillStyle = waterGrad;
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

    // Coastal foam & sandy shoreline
    ctx.fillStyle = 'rgba(210,240,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 10, 16, WATER_RIGHT_X - WATER_LEFT_X + 20, RIVER_TOP - 6, 34);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 10, RIVER_BOT - 10, WATER_RIGHT_X - WATER_LEFT_X + 20, H - RIVER_BOT - 6, 34);
    ctx.fill();

    ctx.fillStyle = '#a39166';
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 5, 22, WATER_RIGHT_X - WATER_LEFT_X + 10, RIVER_TOP - 16, 28);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X - 5, RIVER_BOT - 6, WATER_RIGHT_X - WATER_LEFT_X + 10, H - RIVER_BOT - 16, 28);
    ctx.fill();
    ctx.fillRect(CAUSEWAY_X1 - 4, RIVER_TOP - 10, CAUSEWAY_X2 - CAUSEWAY_X1 + 8, RIVER_BOT - RIVER_TOP + 20);

    // Grass terrain with subtle gradient
    const grassGrad = ctx.createLinearGradient(0, 0, 0, H);
    grassGrad.addColorStop(0, '#415933');
    grassGrad.addColorStop(0.5, '#4f6b3e');
    grassGrad.addColorStop(1, '#3b522e');
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X, 26, WATER_RIGHT_X - WATER_LEFT_X, RIVER_TOP - 26, 24);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(WATER_LEFT_X, RIVER_BOT, WATER_RIGHT_X - WATER_LEFT_X, H - RIVER_BOT - 26, 24);
    ctx.fill();
    // Stone causeway surface
    ctx.fillStyle = '#6f7368';
    ctx.fillRect(CAUSEWAY_X1, RIVER_TOP - 10, CAUSEWAY_X2 - CAUSEWAY_X1, RIVER_BOT - RIVER_TOP + 20);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.5;
    for (let y = RIVER_TOP; y <= RIVER_BOT; y += 16) {
      ctx.beginPath(); ctx.moveTo(CAUSEWAY_X1, y); ctx.lineTo(CAUSEWAY_X2, y); ctx.stroke();
    }

    // Grass tufts & stones for natural texture
    decor.tufts.forEach(t => {
      ctx.fillStyle = 'rgba(36, 56, 26, 0.35)';
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
    });
    decor.rocks.forEach(r => {
      ctx.fillStyle = 'rgba(130, 134, 124, 0.45)';
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.rx, r.ry, 0.4, 0, Math.PI * 2); ctx.fill();
    });

    // Dirt lane paths
    ctx.strokeStyle = 'rgba(128, 106, 74, 0.42)';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(144, 150); ctx.lineTo(144, 570);
    ctx.moveTo(374, 150); ctx.lineTo(374, 570);
    ctx.stroke();

    if (getForwardZone('left')) {
      ctx.fillStyle = 'rgba(240,200,105,0.14)';
      ctx.fillRect(WATER_LEFT_X, 240, W / 2 - WATER_LEFT_X, 170);
    }
    if (getForwardZone('right')) {
      ctx.fillStyle = 'rgba(240,200,105,0.14)';
      ctx.fillRect(W / 2, 240, WATER_RIGHT_X - W / 2, 170);
    }

    // Left wooden bridge with planks & side rails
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
  }

  // Draw surviv.io / 2D battle royale .io style top-down troop
  function drawTopDownEntity(u) {
    ctx.save();
    ctx.translate(u.x, u.y);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.arc(0, u.moveType === 'air' ? 14 : 3, u.r * (u.moveType === 'air' ? 0.7 : 0.95), 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(u.angle || 0);
    const teamFill = u.team === 'player' ? '#3f8ef7' : '#e0524d';
    const rec = u.recoil || 0;

    if (u.isBuilding) {
      ctx.fillStyle = '#47544c';
      ctx.strokeStyle = '#18201b';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-16, -16, 32, 32, 5); ctx.fill(); ctx.stroke();
      if (u.dmg > 0) {
        ctx.fillStyle = '#222'; ctx.fillRect(2 - rec, -3, 18, 6);
        ctx.fillStyle = teamFill; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      } else if (u.regenBoost > 0) {
        ctx.fillStyle = '#d4a34a'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (u.moveType === 'air') {
      // Top-down plane / heli
      ctx.fillStyle = u.isBomber ? '#4e5b52' : '#586970';
      ctx.strokeStyle = '#121714'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(16, 0); ctx.lineTo(2, 6); ctx.lineTo(-4, u.isBomber ? 22 : 16);
      ctx.lineTo(-10, u.isBomber ? 22 : 16); ctx.lineTo(-8, 4); ctx.lineTo(-16, 2);
      ctx.lineTo(-16, -2); ctx.lineTo(-8, -4); ctx.lineTo(-10, u.isBomber ? -22 : -16);
      ctx.lineTo(-4, u.isBomber ? -22 : -16); ctx.lineTo(2, -6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = teamFill; ctx.beginPath(); ctx.ellipse(4, 0, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    } else if (u.moveType === 'water') {
      ctx.fillStyle = u.cardId === 'u_sub' ? '#32424d' : '#546875';
      ctx.strokeStyle = '#10181f'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.quadraticCurveTo(10, 10, -18, 8); ctx.lineTo(-18, -8); ctx.quadraticCurveTo(10, -10, 20, 0);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = teamFill; ctx.fillRect(-6, -4, 12, 8);
      ctx.fillStyle = '#222'; ctx.fillRect(6 - rec, -2, 14, 4);
    } else if (u.unitClass === 'vehicle') {
      // Top-down tank hull + treads + rotating turret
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
    } else {
      // Top-down surviv.io / 2D .io style Infantry!
      const isLong = u.weaponType === 'Sniper Rifle' || u.weaponType === 'DMR' || u.weaponType === 'Rifle' || u.weaponType === 'LMG' || u.weaponType === 'Machine Gun';
      const gunLen = isLong ? 22 : u.weaponType === 'Shotgun' ? 18 : 13;
      const gunW = u.weaponType === 'Shotgun' || u.weaponType === 'Machine Gun' ? 4.5 : 3.2;

      // Gun barrel + body
      ctx.fillStyle = '#242b27';
      ctx.fillRect(4 - rec, -gunW / 2, gunLen, gunW);
      // Shoulders / body circle
      ctx.fillStyle = teamFill;
      ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Helmet cap
      ctx.fillStyle = u.team === 'player' ? '#2c4d7a' : '#7a2c29';
      ctx.beginPath(); ctx.arc(-1, 0, 6.5, 0, Math.PI * 2); ctx.fill();
      // Two hands gripping the gun
      ctx.fillStyle = '#e0c0a0';
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(10 - rec, -4.5, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(12 - rec, 3.8, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.restore();

    // Health bar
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

    // Draw falling bombs shadow rings
    bombs.forEach(bm => {
      const pct = bm.timer / bm.maxTimer;
      ctx.strokeStyle = 'rgba(255,90,60,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bm.x, bm.y, bm.splash * (1 - pct * 0.4), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(bm.x, bm.y, 4 + pct * 5, 0, Math.PI * 2); ctx.fill();
    });

    entities.forEach(drawTopDownEntity);

    // Real moving bullets with tiny tracer tail
    bullets.forEach(b => {
      ctx.save();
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

  return { init, start };
})();
