// ui.js — State, Save/Load, Custom Pill Filters & Visual Gear Workbench (Zero Native <select> Pop-ups)
const UI = (() => {
  const DEFAULT_STATE = {
    coins: 600,
    scrap: 15,
    victoryPacks: 1,
    owned: {
      u_rifleman: 1, u_pistolier: 1, h_medkit: 2, m_missile: 1,
      w_ar15: 1, w_m1911: 1, a_h2: 1, a_v2: 1, a_b1: 1, i_scrap: 15
    },
    levels: {},
    deck: ['u_rifleman', 'u_pistolier', 'h_medkit', 'm_missile'],
    loadouts: {
      u_rifleman: { weapon: 'w_ar15', helmet: 'a_h2', vest: 'a_v2', boots: 'a_b1' },
      u_pistolier: { weapon: 'w_m1911' }
    }
  };

  let state = JSON.parse(localStorage.getItem('ib_save_v6') || 'null') || DEFAULT_STATE;
  if (!state.levels) state.levels = {};
  let currentCardId = null;
  let currentPackCards = [];
  let barracksFilter = 'all';
  let armoryFilter = 'all';
  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function save() {
    localStorage.setItem('ib_save_v6', JSON.stringify(state));
    updateTopBar();
  }

  function updateTopBar() {
    document.getElementById('coinCount').textContent = state.coins;
    document.getElementById('scrapCount').textContent = state.scrap;
    document.getElementById('freePackCount').textContent = state.victoryPacks;
    document.getElementById('victoryBtnCount').textContent = state.victoryPacks;
    document.getElementById('deckCount').textContent = state.deck.length;
  }

  function getCardLevel(cardId) { return state.levels[cardId] || 1; }
  function getUpgradeReq(cardId) {
    const lvl = getCardLevel(cardId);
    return { copies: lvl + 1, coins: lvl * 100 };
  }

  function getEquippedWeapon(unitId) {
    const lo = state.loadouts[unitId] || {};
    return lo.weapon ? GAME_DATA.allById[lo.weapon] : null;
  }

  function computeUnitStats(unitId) {
    const u = GAME_DATA.allById[unitId];
    const lo = state.loadouts[unitId] || {};
    const lvl = getCardLevel(unitId);
    const mult = 1 + (lvl - 1) * 0.12;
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
    return { hp: Math.round(hp * mult), dmg: Math.round(dmg * mult), rof, range, speed: Math.max(18, speed), splash, weaponType, level: lvl };
  }

  function shortPartStat(p) {
    const parts = [];
    if (p.dmg) parts.push(`DMG +${p.dmg}`);
    if (p.hp) parts.push(`HP +${p.hp}`);
    if (p.range) parts.push(`RNG ${p.type === 'Weapon' ? p.range : '+' + p.range}`);
    if (p.speed) parts.push(`SPD ${p.speed > 0 ? '+' : ''}${p.speed}`);
    return parts.slice(0, 2).join(' • ') || p.rarity.toUpperCase();
  }

  function renderCardEl(card, opts = {}) {
    const div = document.createElement('div');
    const inDeck = state.deck.includes(card.id);
    const lvl = getCardLevel(card.id);
    const mult = 1 + (lvl - 1) * 0.12;
    div.className = `game-card ${card.rarity} ${inDeck && !opts.hideDeck ? 'in-deck' : ''}`;
    const qty = state.owned[card.id] || 0;
    const statsHtml = card.type === 'Weapon'
      ? `<span>DMG ${card.dmg}</span><span>RNG ${card.range}</span>`
      : card.type === 'Unit'
      ? `<span>HP ${computeUnitStats(card.id).hp}</span><span>DMG ${computeUnitStats(card.id).dmg}</span>`
      : card.type === 'Building'
      ? `<span>HP ${Math.round(card.hp * mult)}</span>`
      : card.type === 'Manual'
      ? `<span>DMG ${Math.round(card.dmg * mult)}</span>`
      : card.type === 'Heal'
      ? `<span>+${Math.round(card.heal * mult)} HP</span>`
      : '';
    div.innerHTML = `
      ${card.cost ? `<div class="card-cost">${card.cost}</div>` : ''}
      ${lvl > 1 ? `<div class="lvl-badge">Lv.${lvl}</div>` : ''}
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
        onClick: () => openCardModal(card.id)
      }));
    });

    const grid = document.getElementById('barracksGrid');
    grid.innerHTML = '';
    const deployables = [...GAME_DATA.units, ...GAME_DATA.buildings, ...GAME_DATA.manuals, ...GAME_DATA.heals]
      .filter(c => state.owned[c.id] && (barracksFilter === 'all' || c.type === barracksFilter));
    deployables.forEach(card => {
      grid.appendChild(renderCardEl(card, {
        onClick: () => openCardModal(card.id)
      }));
    });
  }

  function renderArmory() {
    const grid = document.getElementById('armoryGrid');
    grid.innerHTML = '';
    Object.keys(state.owned).forEach(cid => {
      const card = GAME_DATA.allById[cid];
      if (!card || card.type === 'Unit') return;
      if (armoryFilter !== 'all' && card.type !== armoryFilter) return;
      grid.appendChild(renderCardEl(card, {
        hideDeck: true,
        onClick: ['Heal', 'Building', 'Manual'].includes(card.type) ? () => openCardModal(card.id) : null
      }));
    });
  }

  function openCardModal(cardId) {
    currentCardId = cardId;
    const card = GAME_DATA.allById[cardId];
    const lvl = getCardLevel(cardId);
    document.getElementById('loadoutTitle').textContent = `${card.name.toUpperCase()} (LV.${lvl})`;
    document.getElementById('loadoutMeta').textContent = card.type === 'Unit'
      ? `${card.unitClass.toUpperCase()} • ${card.moveType.toUpperCase()} • Cost ${card.cost}`
      : `${card.type.toUpperCase()} • ${card.rarity.toUpperCase()} • Cost ${card.cost || 0}`;
    document.getElementById('loadoutArt').innerHTML = Sprites.getCardSVG(card);

    const slotsEl = document.getElementById('loadoutSlots');
    slotsEl.innerHTML = '';

    if (card.type === 'Unit') {
      if (!state.loadouts[cardId]) state.loadouts[cardId] = {};
      if (card.unitClass === 'infantry' && !state.loadouts[cardId].weapon && card.defaultWeapon) {
        state.loadouts[cardId].weapon = card.defaultWeapon;
      }
      card.slots.forEach(slot => {
        const grp = document.createElement('div');
        grp.className = 'slot-group';
        let options = [];
        if (slot === 'weapon') {
          options = GAME_DATA.weapons.filter(w => {
            if (!state.owned[w.id]) return false;
            if (!card.allowedWeaponTypes.includes(w.weaponType)) return false;
            if (card.onlyWeapons && !card.onlyWeapons.includes(w.id)) return false;
            if (card.bannedWeapons && card.bannedWeapons.includes(w.id)) return false;
            return true;
          });
        } else if (['helmet', 'vest', 'boots', 'shield'].includes(slot)) {
          options = GAME_DATA.armor.filter(a => state.owned[a.id] && a.slot === slot);
        } else {
          options = GAME_DATA.vehicleParts.filter(v => state.owned[v.id] && v.slot === slot);
        }

        const lbl = document.createElement('div');
        lbl.className = 'slot-label';
        const lockText = card.onlyWeapons ? 'Minigun' : card.allowedWeaponTypes ? card.allowedWeaponTypes.join(', ') : '';
        lbl.innerHTML = `<span>${slot === 'weapon' ? `Weapon (Locked: ${lockText})` : slot}</span><span>${options.length} owned</span>`;
        grp.appendChild(lbl);

        const picker = document.createElement('div');
        picker.className = 'gear-picker-grid';

        if (slot !== 'weapon') {
          const noneTile = document.createElement('div');
          const isNone = !state.loadouts[cardId][slot];
          noneTile.className = `gear-tile ${isNone ? 'equipped' : ''}`;
          noneTile.innerHTML = `<div class="gt-art" style="color:var(--muted);font-size:18px;">—</div><div class="gt-name">Empty</div><div class="gt-stat">Unequip</div>`;
          noneTile.onclick = () => {
            state.loadouts[cardId][slot] = '';
            Sound.click();
            save(); openCardModal(cardId); renderBarracks();
          };
          picker.appendChild(noneTile);
        }

        options.forEach(o => {
          const tile = document.createElement('div');
          const eq = state.loadouts[cardId][slot] === o.id;
          tile.className = `gear-tile ${o.rarity} ${eq ? 'equipped' : ''}`;
          tile.innerHTML = `
            <div class="gt-art">${Sprites.getCardSVG(o)}</div>
            <div class="gt-name">${o.name}</div>
            <div class="gt-stat">${shortPartStat(o)}</div>
          `;
          tile.onclick = () => {
            state.loadouts[cardId][slot] = o.id;
            Sound.click();
            save(); openCardModal(cardId); renderBarracks();
          };
          picker.appendChild(tile);
        });

        grp.appendChild(picker);
        slotsEl.appendChild(grp);
      });
    } else {
      const box = document.createElement('div');
      box.className = 'info-desc-box';
      if (card.type === 'Heal') {
        box.innerHTML = `<strong>Effect:</strong> Restores HP to friendly <strong>${card.target}</strong> units inside a ${card.radius}px radius.<br><br>Collect duplicate copies from Supply Packs and upgrade here for <strong>+12% healing per level</strong>.`;
      } else if (card.type === 'Manual') {
        box.innerHTML = `<strong>Effect:</strong> Calls down an instant strike dealing heavy splash damage inside a ${card.radius}px radius.<br><br>Upgrade with duplicate copies + Coins for <strong>+12% damage per level</strong>.`;
      } else if (card.type === 'Building') {
        box.innerHTML = `<strong>Effect:</strong> Deployable defensive structure placed on your side of the island.<br><br>Upgrade with duplicate copies + Coins for <strong>+12% HP &amp; DMG per level</strong>.`;
      }
      slotsEl.appendChild(box);
    }

    updateModalStats();
    updateUpgradeButton();
    document.getElementById('toggleDeckBtn').textContent = state.deck.includes(cardId) ? 'REMOVE FROM DECK' : 'ADD TO DECK';
    document.getElementById('loadoutModal').classList.remove('hidden');
  }

  function updateModalStats() {
    const card = GAME_DATA.allById[currentCardId];
    const lvl = getCardLevel(currentCardId);
    const mult = 1 + (lvl - 1) * 0.12;
    const el = document.getElementById('loadoutStats');
    if (card.type === 'Unit') {
      const s = computeUnitStats(currentCardId);
      el.innerHTML = `
        <div class="stat-row"><span>LEVEL</span><strong>Lv.${s.level}</strong></div>
        <div class="stat-row"><span>HP</span><strong>${s.hp}</strong></div>
        <div class="stat-row"><span>DMG</span><strong>${s.dmg}</strong></div>
        <div class="stat-row"><span>RANGE</span><strong>${s.range}</strong></div>
        <div class="stat-row"><span>FIRE RATE</span><strong>${s.rof.toFixed(2)}s</strong></div>
        <div class="stat-row"><span>SPEED</span><strong>${s.speed}</strong></div>
      `;
    } else if (card.type === 'Heal') {
      el.innerHTML = `
        <div class="stat-row"><span>LEVEL</span><strong>Lv.${lvl}</strong></div>
        <div class="stat-row"><span>HEAL</span><strong>+${Math.round(card.heal * mult)} HP</strong></div>
        <div class="stat-row"><span>RADIUS</span><strong>${card.radius}px</strong></div>
        <div class="stat-row"><span>TARGET</span><strong>${card.target.toUpperCase()}</strong></div>
      `;
    } else if (card.type === 'Manual') {
      el.innerHTML = `
        <div class="stat-row"><span>LEVEL</span><strong>Lv.${lvl}</strong></div>
        <div class="stat-row"><span>DAMAGE</span><strong>${Math.round(card.dmg * mult)}</strong></div>
        <div class="stat-row"><span>RADIUS</span><strong>${card.radius}px</strong></div>
      `;
    } else if (card.type === 'Building') {
      el.innerHTML = `
        <div class="stat-row"><span>LEVEL</span><strong>Lv.${lvl}</strong></div>
        <div class="stat-row"><span>HP</span><strong>${Math.round(card.hp * mult)}</strong></div>
        ${card.dmg ? `<div class="stat-row"><span>DMG</span><strong>${Math.round(card.dmg * mult)}</strong></div>` : ''}
        ${card.regenBoost ? `<div class="stat-row"><span>ENERGY</span><strong>+${card.regenBoost}/s</strong></div>` : ''}
      `;
    }
  }

  function updateUpgradeButton() {
    const btn = document.getElementById('upgradeCardBtn');
    if (!btn || !currentCardId) return;
    const req = getUpgradeReq(currentCardId);
    const qty = state.owned[currentCardId] || 0;
    const canUp = qty >= req.copies && state.coins >= req.coins;
    btn.textContent = `UPGRADE (${qty}/${req.copies} copies, ${req.coins}¢)`;
    btn.disabled = !canUp;
  }

  function upgradeCurrentCard() {
    if (!currentCardId) return;
    const req = getUpgradeReq(currentCardId);
    const qty = state.owned[currentCardId] || 0;
    if (qty < req.copies || state.coins < req.coins) {
      showToast(`Need ${req.copies} copies and ${req.coins} Coins to upgrade.`);
      return;
    }
    state.owned[currentCardId] = qty - (req.copies - 1);
    state.coins -= req.coins;
    state.levels[currentCardId] = getCardLevel(currentCardId) + 1;
    save();
    Sound.flip('rare');
    const card = GAME_DATA.allById[currentCardId];
    document.getElementById('loadoutTitle').textContent = `${card.name.toUpperCase()} (LV.${getCardLevel(currentCardId)})`;
    updateModalStats();
    updateUpgradeButton();
    renderBarracks();
    renderArmory();
    showToast(`${card.name} upgraded to Lv.${getCardLevel(currentCardId)} (+12% stats)!`);
  }

  function closeLoadout() { document.getElementById('loadoutModal').classList.add('hidden'); }

  function toggleDeck(cid) {
    if (state.deck.includes(cid)) {
      if (state.deck.length <= 4) { showToast('Keep at least 4 cards in your deck.'); return; }
      state.deck = state.deck.filter(x => x !== cid);
    } else {
      if (state.deck.length >= 6) { showToast('Deck limit is 6 cards. Remove one first.'); return; }
      state.deck.push(cid);
    }
    save(); renderBarracks();
  }

  function toggleDeckCurrent() {
    toggleDeck(currentCardId);
    document.getElementById('toggleDeckBtn').textContent = state.deck.includes(currentCardId) ? 'REMOVE FROM DECK' : 'ADD TO DECK';
  }

  function openPackModal(tier) {
    const costs = { standard: 150, tactical: 300, elite: 500, victory: 0 };
    if (tier === 'victory') {
      if (state.victoryPacks <= 0) { showToast('No Victory Packs yet — win a battle!'); return; }
      state.victoryPacks -= 1;
    } else {
      if (state.coins < costs[tier]) { showToast('Not enough Coins!'); return; }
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
      fc.innerHTML = `<div class="flip-inner"><div class="flip-back"><div>${c.rarity.toUpperCase()}</div></div><div class="flip-front"></div></div>`;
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
    if (state.scrap < 10) { showToast('Need 10 Scrap Metal (destroy enemy vehicles in Arena!).'); return; }
    state.scrap -= 10;
    const pool = [...GAME_DATA.weapons, ...GAME_DATA.vehicleParts, ...GAME_DATA.armor];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    state.owned[pick.id] = (state.owned[pick.id] || 0) + 1;
    save(); renderArmory(); Sound.flip(pick.rarity);
    showToast(`Forged: ${pick.name} (${pick.rarity.toUpperCase()})!`);
  }

  function bindPillBar(barId, setter, rerender) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    bar.querySelectorAll('.pill-btn').forEach(btn => {
      btn.onclick = () => {
        Sound.click();
        bar.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        setter(btn.dataset.filter);
        rerender();
      };
    });
  }

  function init() {
    document.getElementById('artPackStandard').innerHTML = Sprites.packSVG('standard');
    document.getElementById('artPackTactical').innerHTML = Sprites.packSVG('tactical');
    document.getElementById('artPackElite').innerHTML = Sprites.packSVG('elite');
    document.getElementById('artPackVictory').innerHTML = Sprites.packSVG('victory');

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

    bindPillBar('barracksFilterBar', v => { barracksFilter = v; }, renderBarracks);
    bindPillBar('armoryFilterBar', v => { armoryFilter = v; }, renderArmory);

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
    openCardModal, closeLoadout, toggleDeckCurrent, upgradeCurrentCard,
    openPackModal, flipAllRevealed, closePackModal, craftWithScrap,
    computeUnitStats, getEquippedWeapon, getCardLevel,
    addCoins: (n) => { state.coins += n; save(); },
    addScrap: (n) => { state.scrap += n; state.owned.i_scrap = state.scrap; save(); },
    addVictoryPack: (n) => { state.victoryPacks += n; save(); }
  };
})();
