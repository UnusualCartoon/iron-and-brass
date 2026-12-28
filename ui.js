// ui.js — State, Save/Load, Swipe-to-Open Packs, Loadouts & Weapon-Class Locks
const UI = (() => {
  const DEFAULT_STATE = {
    coins: 600,
    scrap: 15,
    victoryPacks: 1,
    owned: {
      // Starter unlocked troops & gear
      u_rifleman: 1, u_grenadier: 1, u_shotgunner: 1, u_pistolier: 1,
      u_ltank: 1, b_oil: 1, b_mgnest: 1, m_missile: 1, h_band: 1,
      w_ar15: 1, w_ak47: 1, w_m79: 1, w_r870: 1, w_m1911: 1,
      a_h2: 1, a_v2: 1, a_b1: 1, vp_b1: 1, vp_sh1: 1, i_scrap: 15
    },
    deck: ['u_rifleman', 'u_grenadier', 'u_shotgunner', 'u_ltank', 'm_missile', 'b_mgnest'],
    loadouts: {
      u_rifleman: { weapon: 'w_ar15', helmet: 'a_h2', vest: 'a_v2', boots: 'a_b1' },
      u_grenadier: { weapon: 'w_m79', helmet: 'a_h2' },
      u_shotgunner: { weapon: 'w_r870', vest: 'a_v2' },
      u_pistolier: { weapon: 'w_m1911' },
      u_ltank: { barrel: 'vp_b1', shells: 'vp_sh1' }
    }
  };

  let state = JSON.parse(localStorage.getItem('ib_save_v3') || 'null') || DEFAULT_STATE;
  let currentUnitId = null;
  let currentPackCards = [];

  function save() {
    localStorage.setItem('ib_save_v3', JSON.stringify(state));
    updateTopBar();
  }

  function updateTopBar() {
    document.getElementById('coinCount').textContent = state.coins;
    document.getElementById('scrapCount').textContent = state.scrap;
    document.getElementById('freePackCount').textContent = state.victoryPacks;
    document.getElementById('victoryBtnCount').textContent = state.victoryPacks;
    document.getElementById('deckCount').textContent = state.deck.length;
  }

  function getEquippedWeapon(unitId) {
    const lo = state.loadouts[unitId] || {};
    return lo.weapon ? GAME_DATA.allById[lo.weapon] : null;
  }

  function computeUnitStats(unitId) {
    const u = GAME_DATA.allById[unitId];
    const lo = state.loadouts[unitId] || {};
    let hp = u.baseHp, dmg = u.baseDmg || 0, rof = u.baseRof || 0.8, range = u.baseRange || 140, speed = u.baseSpeed || 44, splash = u.splash || 0;
    let weaponType = u.unitClass === 'vehicle' ? 'Cannon' : 'Rifle';
    Object.values(lo).forEach(partId => {
      const p = GAME_DATA.allById[partId];
      if (!p) return;
      if (p.type === 'Weapon') {
        dmg = p.dmg; rof = p.rof; range = p.range; splash = p.splash || 0; weaponType = p.weaponType;
      } else {
        hp += p.hp || 0; dmg += p.dmg || 0; range += p.range || 0; speed += p.speed || 0;
        if (p.rof) rof = Math.max(0.15, rof + p.rof);
        if (p.splash) splash = Math.max(splash, p.splash);
      }
    });
    return { hp, dmg, rof, range, speed: Math.max(18, speed), splash, weaponType };
  }

  function renderCardEl(card, opts = {}) {
    const div = document.createElement('div');
    const inDeck = state.deck.includes(card.id);
    div.className = `game-card ${card.rarity} ${inDeck && !opts.hideDeck ? 'in-deck' : ''}`;
    const qty = state.owned[card.id] || 0;
    const statsHtml = card.type === 'Weapon'
      ? `<span>DMG ${card.dmg}</span><span>RNG ${card.range}</span>`
      : card.type === 'Unit'
      ? `<span>HP ${computeUnitStats(card.id).hp}</span><span>DMG ${computeUnitStats(card.id).dmg}</span>`
      : card.type === 'Building'
      ? `<span>HP ${card.hp}</span>`
      : card.type === 'Manual'
      ? `<span>DMG ${card.dmg}</span>`
      : card.type === 'Heal'
      ? `<span>+${card.heal} HP</span>`
      : '';
    div.innerHTML = `
      ${card.cost ? `<div class="card-cost">${card.cost}</div>` : ''}
      <div class="card-art">${Sprites.getCardSVG(card)}</div>
      <div>
        <div class="card-title">${card.name}</div>
        <div class="card-sub">${card.weaponType || card.slot || card.moveType || card.type}</div>
        <div class="card-stats">${statsHtml}</div>
      </div>
      ${qty > 1 ? `<div class="qty-badge">×${qty}</div>` : ''}
    `;
    if (opts.onClick) div.onclick = opts.onClick;
    return div;
  }

  function renderBarracks() {
    const deckEl = document.getElementById('activeDeckStrip');
    deckEl.innerHTML = '';
    state.deck.forEach(cid => {
      const card = GAME_DATA.allById[cid];
      if (!card) return;
      deckEl.appendChild(renderCardEl(card, {
        hideDeck: true,
        onClick: () => card.type === 'Unit' ? openLoadout(card.id) : toggleDeck(card.id)
      }));
    });

    const filter = document.getElementById('barracksFilter').value;
    const grid = document.getElementById('barracksGrid');
    grid.innerHTML = '';
    const deployables = [...GAME_DATA.units, ...GAME_DATA.buildings, ...GAME_DATA.manuals, ...GAME_DATA.heals]
      .filter(c => state.owned[c.id] && (filter === 'all' || c.type === filter));
    deployables.forEach(card => {
      grid.appendChild(renderCardEl(card, {
        onClick: () => card.type === 'Unit' ? openLoadout(card.id) : toggleDeck(card.id)
      }));
    });
  }

  function renderArmory() {
    const filter = document.getElementById('armoryFilter').value;
    const grid = document.getElementById('armoryGrid');
    grid.innerHTML = '';
    Object.keys(state.owned).forEach(cid => {
      const card = GAME_DATA.allById[cid];
      if (!card || card.type === 'Unit') return;
      if (filter !== 'all' && card.type !== filter) return;
      grid.appendChild(renderCardEl(card, { hideDeck: true }));
    });
  }

  function openLoadout(unitId) {
    currentUnitId = unitId;
    const u = GAME_DATA.allById[unitId];
    if (!state.loadouts[unitId]) state.loadouts[unitId] = {};
    if (u.unitClass === 'infantry' && !state.loadouts[unitId].weapon && u.defaultWeapon) {
      state.loadouts[unitId].weapon = u.defaultWeapon;
    }
    document.getElementById('loadoutTitle').textContent = u.name.toUpperCase();
    document.getElementById('loadoutMeta').textContent = `${u.unitClass.toUpperCase()} • ${u.moveType.toUpperCase()} • Cost ${u.cost}`;
    document.getElementById('loadoutArt').innerHTML = Sprites.getCardSVG(u);

    const slotsEl = document.getElementById('loadoutSlots');
    slotsEl.innerHTML = '';
    u.slots.forEach(slot => {
      const grp = document.createElement('div');
      grp.className = 'slot-group';
      let options = [];
      if (slot === 'weapon') {
        options = GAME_DATA.weapons.filter(w => {
          if (!state.owned[w.id]) return false;
          if (!u.allowedWeaponTypes.includes(w.weaponType)) return false;
          if (u.onlyWeapons && !u.onlyWeapons.includes(w.id)) return false;
          if (u.bannedWeapons && u.bannedWeapons.includes(w.id)) return false;
          return true;
        });
      } else if (['helmet', 'vest', 'boots', 'shield'].includes(slot)) {
        options = GAME_DATA.armor.filter(a => state.owned[a.id] && a.slot === slot);
      } else {
        options = GAME_DATA.vehicleParts.filter(v => state.owned[v.id] && v.slot === slot);
      }

      const sel = document.createElement('select');
      sel.className = 'select-input';
      if (slot !== 'weapon') {
        const noneOpt = document.createElement('option');
        noneOpt.value = ''; noneOpt.textContent = '— Empty —';
        sel.appendChild(noneOpt);
      }
      options.forEach(o => {
        const opt = document.createElement('option');
        opt.value = o.id; opt.textContent = `${o.name} (${o.rarity})`;
        if (state.loadouts[unitId][slot] === o.id) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.onchange = () => {
        state.loadouts[unitId][slot] = sel.value;
        save();
        updateLoadoutStats();
        renderBarracks();
      };
      const lbl = document.createElement('label');
      lbl.textContent = slot === 'weapon' ? `Weapon (Locked: ${u.allowedWeaponTypes.join(', ')})` : slot;
      grp.appendChild(lbl); grp.appendChild(sel);
      slotsEl.appendChild(grp);
    });

    updateLoadoutStats();
    document.getElementById('toggleDeckBtn').textContent = state.deck.includes(unitId) ? 'REMOVE FROM DECK' : 'ADD TO DECK';
    document.getElementById('loadoutModal').classList.remove('hidden');
  }

  function updateLoadoutStats() {
    const s = computeUnitStats(currentUnitId);
    document.getElementById('loadoutStats').innerHTML = `
      <div class="stat-row"><span>HP</span><strong>${s.hp}</strong></div>
      <div class="stat-row"><span>DMG</span><strong>${s.dmg}</strong></div>
      <div class="stat-row"><span>RANGE</span><strong>${s.range}</strong></div>
      <div class="stat-row"><span>FIRE RATE</span><strong>${s.rof.toFixed(2)}s</strong></div>
      <div class="stat-row"><span>SPEED</span><strong>${s.speed}</strong></div>
    `;
  }

  function closeLoadout() { document.getElementById('loadoutModal').classList.add('hidden'); }

  function toggleDeck(cid) {
    if (state.deck.includes(cid)) {
      if (state.deck.length <= 4) return alert('Keep at least 4 cards in your deck.');
      state.deck = state.deck.filter(x => x !== cid);
    } else {
      if (state.deck.length >= 6) return alert('Deck limit is 6 cards. Remove one first.');
      state.deck.push(cid);
    }
    save(); renderBarracks();
  }

  function toggleDeckCurrent() {
    toggleDeck(currentUnitId);
    document.getElementById('toggleDeckBtn').textContent = state.deck.includes(currentUnitId) ? 'REMOVE FROM DECK' : 'ADD TO DECK';
  }

  // SWIPE TO OPEN PACKS
  function openPackModal(tier) {
    const costs = { standard: 150, tactical: 300, elite: 500, victory: 0 };
    if (tier === 'victory') {
      if (state.victoryPacks <= 0) return alert('No Victory Packs yet — win a battle!');
      state.victoryPacks -= 1;
    } else {
      if (state.coins < costs[tier]) return alert('Not enough Coins!');
      state.coins -= costs[tier];
    }
    save();

    const pool = GAME_DATA.packPools[tier === 'victory' ? 'tactical' : tier];
    const count = tier === 'victory' ? 4 : 5;
    currentPackCards = [];
    for (let i = 0; i < count; i++) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      currentPackCards.push(pick);
      state.owned[pick.id] = (state.owned[pick.id] || 0) + 1;
    }
    save();

    document.getElementById('sealedPack').classList.remove('torn');
    document.getElementById('sealedPackArt').innerHTML = Sprites.packSVG(tier);
    document.getElementById('swipeWrapper').classList.remove('hidden');
    document.getElementById('revealedArea').classList.add('hidden');
    document.getElementById('swipeFill').style.width = '0%';
    document.getElementById('swipeHandle').style.left = '2px';
    document.getElementById('packModal').classList.remove('hidden');
  }

  function initSwipe() {
    const track = document.getElementById('swipeTrack');
    const handle = document.getElementById('swipeHandle');
    const fill = document.getElementById('swipeFill');
    let dragging = false;

    function move(clientX) {
      if (!dragging) return;
      const r = track.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (clientX - r.left - 17) / (r.width - 38)));
      handle.style.left = (2 + pct * (r.width - 38)) + 'px';
      fill.style.width = (pct * 100) + '%';
      if (pct >= 0.88) {
        dragging = false;
        Sound.tear();
        document.getElementById('sealedPack').classList.add('torn');
        setTimeout(showRevealedCards, 380);
      }
    }
    handle.addEventListener('pointerdown', () => dragging = true);
    window.addEventListener('pointermove', e => move(e.clientX));
    window.addEventListener('pointerup', () => {
      if (dragging) { dragging = false; handle.style.left = '2px'; fill.style.width = '0%'; }
    });
  }

  function showRevealedCards() {
    document.getElementById('swipeWrapper').classList.add('hidden');
    const grid = document.getElementById('revealGrid');
    grid.innerHTML = '';
    currentPackCards.forEach(c => {
      const fc = document.createElement('div');
      fc.className = `flip-card ${c.rarity}`;
      fc.innerHTML = `
        <div class="flip-inner">
          <div class="flip-back"><div>${c.rarity.toUpperCase()}</div></div>
          <div class="flip-front"></div>
        </div>
      `;
      fc.querySelector('.flip-front').appendChild(renderCardEl(c, { hideDeck: true }));
      fc.onclick = () => {
        if (!fc.classList.contains('flipped')) {
          fc.classList.add('flipped');
          Sound.flip(c.rarity);
        }
      };
      grid.appendChild(fc);
    });
    document.getElementById('revealedArea').classList.remove('hidden');
  }

  function flipAllRevealed() {
    document.querySelectorAll('.flip-card:not(.flipped)').forEach((el, i) => {
      setTimeout(() => el.click(), i * 110);
    });
  }

  function closePackModal() {
    document.getElementById('packModal').classList.add('hidden');
    renderBarracks(); renderArmory();
  }

  function craftWithScrap() {
    if (state.scrap < 10) return alert('Need 10 Scrap Metal (destroy enemy vehicles in Arena!).');
    state.scrap -= 10;
    const pool = [...GAME_DATA.weapons, ...GAME_DATA.vehicleParts, ...GAME_DATA.armor];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    state.owned[pick.id] = (state.owned[pick.id] || 0) + 1;
    save(); renderArmory(); Sound.flip(pick.rarity);
    alert(`Forged: ${pick.name} (${pick.rarity.toUpperCase()})!`);
  }

  function init() {
    // Pack shop SVGs
    document.getElementById('artPackStandard').innerHTML = Sprites.packSVG('standard');
    document.getElementById('artPackTactical').innerHTML = Sprites.packSVG('tactical');
    document.getElementById('artPackElite').innerHTML = Sprites.packSVG('elite');
    document.getElementById('artPackVictory').innerHTML = Sprites.packSVG('victory');

    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.onclick = () => {
        Sound.click();
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('view-' + btn.dataset.tab).classList.add('active');
        if (btn.dataset.tab === 'barracks') renderBarracks();
        if (btn.dataset.tab === 'armory') renderArmory();
      };
    });

    document.getElementById('barracksFilter').onchange = renderBarracks;
    document.getElementById('armoryFilter').onchange = renderArmory;
    document.getElementById('muteBtn').onclick = (e) => {
      const m = Sound.toggleMute();
      e.target.textContent = m ? 'SFX: OFF' : 'SFX: ON';
    };
    document.getElementById('startBattleBtn').onclick = () => Engine.start(state.deck);
    document.getElementById('playAgainBtn').onclick = () => {
      document.getElementById('resultOverlay').classList.add('hidden');
      document.getElementById('battleOverlay').classList.remove('hidden');
    };

    initSwipe();
    updateTopBar();
    renderBarracks();
    renderArmory();
    Engine.init();
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    openLoadout, closeLoadout, toggleDeckCurrent,
    openPackModal, flipAllRevealed, closePackModal, craftWithScrap,
    computeUnitStats, getEquippedWeapon,
    addCoins: (n) => { state.coins += n; save(); },
    addScrap: (n) => { state.scrap += n; state.owned.i_scrap = state.scrap; save(); },
    addVictoryPack: (n) => { state.victoryPacks += n; save(); }
  };
})();
