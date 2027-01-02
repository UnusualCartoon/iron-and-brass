// ui.js — v8 UI: Dynamic Gear Stats, Upgrade Preview & Badges, Traps, Checklist, Pack Odds, Settings & Debug Menu
const UI = (() => {
  const DEFAULT_STATE = {
    coins: 600,
    scrap: 15,
    victoryPacks: 1,
    musicVol: 50,
    vibration: true,
    movePreset: 'wasd',
    seenCards: {},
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


  // Compact + XOR-obfuscated + FNV-1a checksum save format: "IB9:<base64>"
  function fnv1aHex(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function xorCipher(str, key = 'IB9_KEY_42') {
    let out = '';
    for (let i = 0; i < str.length; i++) {
      out += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return out;
  }

  function toBase64Unicode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function fromBase64Unicode(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function compactPayload(obj) {
    return {
      c: obj.coins,
      s: obj.scrap,
      vp: obj.victoryPacks,
      mv: obj.musicVol ?? 50,
      vb: obj.vibration !== false ? 1 : 0,
      mp: obj.movePreset || 'wasd',
      o: obj.owned || {},
      lv: obj.levels || {},
      d: obj.deck || [],
      lo: obj.loadouts || {},
      sc: obj.seenCards || {},
      cc: obj.claimedChecklist || {},
      ba: obj.bestArena || 0,
      tr: obj.trophies || 0,
      nm: obj.nextMap || null,
      tk: obj.tech || 0,
      fg: obj.forge || null,
      dk: obj.decks || [],
      ds: obj.deckSlot || 0,
      cf: obj.claimedFullChecklist ? 1 : 0
    };
  }

  function expandPayload(p) {
    if (!p || typeof p !== 'object' || typeof p.c !== 'number' || typeof p.s !== 'number' || !Array.isArray(p.d) || typeof p.o !== 'object') {
      throw new Error('Invalid save schema');
    }
    return {
      ...JSON.parse(JSON.stringify(DEFAULT_STATE)),
      coins: Math.max(0, Math.floor(p.c)),
      scrap: Math.max(0, Math.floor(p.s)),
      victoryPacks: Math.max(0, Math.floor(p.vp || 0)),
      musicVol: typeof p.mv === 'number' ? p.mv : 50,
      vibration: p.vb !== 0,
      movePreset: p.mp === 'arrows' ? 'arrows' : 'wasd',
      owned: p.o,
      levels: p.lv || {},
      deck: p.d,
      loadouts: p.lo || {},
      seenCards: p.sc || {},
      claimedChecklist: p.cc || {},
      bestArena: p.ba || 0,
      nextMap: p.nm || null,
      tech: p.tk || 0,
      forge: p.fg || null,
      decks: p.dk || [],
      deckSlot: p.ds || 0,
      trophies: Math.max(0, Math.floor(p.tr || 0)),
      claimedFullChecklist: !!p.cf
    };
  }

  function encodeSaveString(obj) {
    const raw = JSON.stringify(compactPayload(obj));
    const sig = fnv1aHex(raw);
    const wrapped = JSON.stringify({ sig, data: raw });
    return 'IB9:' + toBase64Unicode(xorCipher(wrapped));
  }

  function decodeSaveString(token) {
    if (typeof token !== 'string') throw new Error('Invalid token');
    const clean = token.trim();
    if (!clean.startsWith('IB9:')) throw new Error('Missing IB9 prefix');
    const decoded = xorCipher(fromBase64Unicode(clean.slice(4)));
    const parsed = JSON.parse(decoded);
    if (!parsed || typeof parsed.sig !== 'string' || typeof parsed.data !== 'string') {
      throw new Error('Malformed save envelope');
    }
    if (fnv1aHex(parsed.data) !== parsed.sig) {
      throw new Error('Save checksum mismatch');
    }
    return expandPayload(JSON.parse(parsed.data));
  }

  let state = (() => { try { const raw = localStorage.getItem('ib_save_v9'); return raw ? decodeSaveString(raw) : JSON.parse(JSON.stringify(DEFAULT_STATE)); } catch (_) { return JSON.parse(JSON.stringify(DEFAULT_STATE)); } })();
  if (!state.levels) state.levels = {};
  if (!state.seenCards) state.seenCards = {};
  let currentCardId = null;
  let currentPackCards = [];
  let barracksFilter = 'all';
  let armoryFilter = 'all';
  let armorySort = 'type';
  let versionClicks = 0;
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
    localStorage.setItem('ib_save_v9', encodeSaveString(state));
    updateTopBar();
  }

  function updateTopBar() {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('coinCount', state.coins);
    set('scrapCount', state.scrap);
    set('techCount', state.tech || 0);
    set('freePackCount', state.victoryPacks);
    set('victoryBtnCount', state.victoryPacks);
    const dc = document.getElementById('deckCount');
    const maxDeck = state.deckSlot === 5 ? 8 : 6;
    if (dc) {
      dc.textContent = state.deck.length;
      if (dc.nextSibling) dc.nextSibling.textContent = `/${maxDeck})`;
    }
    const slotLabel = state.deckSlot === 5 ? 'Big Deck' : `Deck ${(state.deckSlot || 0) + 1}`;
    set('hubDeckSub', `${slotLabel} · ${state.deck.length}/${maxDeck}`);

    // Hub notification badges
    const packBadge = document.getElementById('hubPackBadge');
    if (packBadge) {
      if ((state.victoryPacks || 0) > 0) {
        packBadge.textContent = `${state.victoryPacks} FREE`;
        packBadge.classList.remove('hidden');
      } else {
        packBadge.classList.add('hidden');
      }
    }
    set('hubPackSub', (state.victoryPacks || 0) > 0 ? `${state.victoryPacks} Victory Pack${state.victoryPacks > 1 ? 's' : ''} ready` : 'Supply Drops');

    const barracksBadge = document.getElementById('hubBarracksBadge');
    if (barracksBadge) {
      const deployables = [...GAME_DATA.units, ...GAME_DATA.buildings, ...GAME_DATA.traps, ...GAME_DATA.manuals, ...GAME_DATA.heals];
      const hasUpg = deployables.some(c => state.owned[c.id] && canUpgrade(c.id));
      barracksBadge.classList.toggle('hidden', !hasUpg);
    }

    const armoryBadge = document.getElementById('hubArmoryBadge');
    if (armoryBadge) {
      const items = [...GAME_DATA.weapons, ...GAME_DATA.armor, ...GAME_DATA.vehicleParts];
      const unclaimed = items.filter(it => (state.owned[it.id] || 0) > 0 && !(state.claimedChecklist && state.claimedChecklist[it.id])).length;
      if (unclaimed > 0) {
        armoryBadge.textContent = `${unclaimed} CLAIM`;
        armoryBadge.classList.remove('hidden');
      } else {
        armoryBadge.classList.add('hidden');
      }
    }
  }

  function getCardLevel(cardId) { return state.levels[cardId] || 1; }
  function isGear(c) { return ['Weapon', 'Armor', 'Vehicle Part', 'Throwable'].includes(c?.type); }
  // Each gear level adds 6% to that item's bonuses
  function leveled(item) {
    if (!item) return item;
    const g = 1 + (getCardLevel(item.id) - 1) * 0.06, out = { ...item };
    (item.type === 'Weapon' ? ['dmg'] : ['dmg', 'hp', 'def', 'range', 'speed', 'healRate']).forEach(k => { if (out[k] > 0) out[k] = Math.round(out[k] * g); });
    return out;
  }

  function getUpgradeReq(cardId) {
    const lvl = getCardLevel(cardId);
    const card = GAME_DATA.allById[cardId];
    const price = { common: 1, rare: 1.5, epic: 2, legendary: 3 }[card.rarity] || 1;
    if (isGear(card)) return { copies: lvl + 1, coins: lvl >= 5 ? Infinity : [30, 60, 100, 160][lvl - 1] * price * (lvl === 4 ? 2 : 1), tech: lvl === 4 ? 8 * price : 0 };
    return { copies: lvl + 1, coins: lvl * 100 * price * (lvl === 4 ? 2 : 1), tech: lvl === 4 ? 8 * price : 0 };
  }

  function canUpgrade(cardId) {
    if ((getUpgradeReq(cardId).tech || 0) > (state.tech || 0)) return false;
    const card = GAME_DATA.allById[cardId];
    if (!card || card.type === 'Item') return false;
    const req = getUpgradeReq(cardId);
    return (state.owned[cardId] || 0) >= req.copies && state.coins >= req.coins;
  }

  function getEquippedWeapon(unitId) {
    const lo = state.loadouts[unitId] || {};
    const id = lo.weapon || (state.owned[unitId] ? null : GAME_DATA.allById[unitId].defaultWeapon);
    return id ? GAME_DATA.allById[id] : null;
  }

  // Every infantry unit starts with the same basic kit; a slot you emptied yourself stays empty
  function fillGear(unitId) {
    const u = GAME_DATA.allById[unitId];
    if (!u || u.unitClass !== 'infantry') return;
    const lo = state.loadouts[unitId] || (state.loadouts[unitId] = {});
    if (u.defaultGear) {
      const [slot, item] = u.defaultGear;
      if (state.owned[unitId]) state.owned[item] = state.owned[item] || 1;
      if (lo[slot] === undefined && state.owned[item]) lo[slot] = item;
    }
    state.owned.th_frag = state.owned.th_frag || 1;
    if (!lo.weapon && u.defaultWeapon && state.owned[unitId]) { lo.weapon = u.defaultWeapon; state.owned[u.defaultWeapon] = state.owned[u.defaultWeapon] || 1; }
    Object.entries({ helmet: 'a_h1', vest: 'a_v1', boots: 'a_b1' }).forEach(([slot, id]) => {
      state.owned[id] = state.owned[id] || 1;
      if (lo[slot] === undefined) lo[slot] = id;
    });
  }

  function computeUnitStats(unitId) {
    fillGear(unitId);
    const u = GAME_DATA.allById[unitId];
    const lo = state.loadouts[unitId] || {};
    const lvl = getCardLevel(unitId);
    const mult = 1 + (lvl - 1) * 0.12;
    let hp = u.baseHp;
    let def = u.unitClass === 'vehicle' ? (u.id === 'u_htank' ? 22 : u.id === 'u_ltank' ? 14 : 12) : 0;
    let dmg = u.baseDmg || 0;
    let rof = u.baseRof || 0.8;
    let range = u.baseRange || 140;
    let speed = u.baseSpeed || 44;
    let splash = u.splash || 0;
    let isExplosive = !!u.isExplosive;
    let weaponId = null;
    const perks = [];
    let rofMult = 1, healRate = 0, healRadius = 0;
    let weaponType = u.unitClass === 'vehicle' ? 'Cannon' : 'Rifle';

    [...(!lo.weapon && !state.owned[unitId] && u.defaultWeapon ? [u.defaultWeapon] : []), ...Object.values(lo)].forEach(partId => {
      const p = leveled(GAME_DATA.allById[partId]);
      if (!p) return;
      if (p.type === 'Weapon') {
        dmg = p.dmg;
        rof = p.rof;
        range = p.range;
        splash = p.splash || 0;
        isExplosive = !!p.isExplosive || (p.splash || 0) > 0;
        weaponType = p.weaponType;
        weaponId = p.id;
      } else {
        if (p.perk) perks.push(p.perk);
        rofMult *= p.rofMult || 1;
        healRate = p.healRate || healRate;
        healRadius = p.healRadius || healRadius;
        hp += p.hp || 0;
        def += p.def || 0;
        dmg += p.dmg || 0;
        range += p.range || 0;
        speed += p.speed || 0;
        if (p.rof) rof = Math.max(0.15, rof + p.rof);
        if (p.splash) {
          splash = Math.max(splash, p.splash);
          isExplosive = true;
        }
      }
    });

    rof *= rofMult;
    return { healRate, healRadius, perks, weaponId,
      hp: Math.round(hp * mult),
      def: Math.round(def * mult),
      dmg: Math.round(dmg * mult),
      rof,
      range,
      speed: Math.max(18, speed),
      splash,
      isExplosive,
      weaponType,
      level: lvl
    };
  }

  function getAverageDeckLevel() {
    if (!state.deck.length) return 1;
    const sum = state.deck.reduce((acc, id) => acc + getCardLevel(id), 0);
    return sum / state.deck.length;
  }

  function shortPartStat(p) {
    const parts = [];
    if (p.dmg) parts.push(`DMG +${p.dmg}`);
    if (p.hp) parts.push(`HP +${p.hp}`);
    if (p.def) parts.push(`DEF +${p.def}`);
    if (p.range) parts.push(`RNG ${p.type === 'Weapon' ? p.range : '+' + p.range}`);
    if (p.speed) parts.push(`SPD ${p.speed > 0 ? '+' : ''}${p.speed}`);
    return parts.slice(0, 2).join(' • ') || p.rarity.toUpperCase();
  }

  function renderCardEl(card, opts = {}) {
    const div = document.createElement('div');
    const inDeck = state.deck.includes(card.id);
    const lvl = getCardLevel(card.id);
    const mult = 1 + (lvl - 1) * 0.12;
    const tiers = ['common', 'rare', 'epic', 'legendary', 'legendary mythic'];
    const look = getCardLevel(card.id) >= 5 ? tiers[tiers.indexOf(card.rarity) + 1] : card.rarity;
    div.className = `game-card ${look} ${inDeck && !opts.hideDeck ? 'in-deck' : ''}`;
    const qty = state.owned[card.id] || 0;
    const isNew = !state.seenCards[card.id];
    const upgradable = !isGear(card) && canUpgrade(card.id);

    const statsHtml = card.type === 'Weapon'
      ? `<span>DMG ${card.dmg}</span><span>RNG ${card.range}</span>`
      : card.type === 'Unit'
      ? `<span>HP ${computeUnitStats(card.id).hp}</span><span>DEF ${computeUnitStats(card.id).def}</span><span>${(1 / computeUnitStats(card.id).rof).toFixed(1)}/s</span>`
      : card.type === 'Building'
      ? `<span>HP ${Math.round(card.hp * mult)}</span>`
      : card.type === 'Trap'
      ? `<span>${card.blockVehicle ? 'AT BLOCK' : 'DMG ' + Math.round(card.dmg * mult)}</span>`
      : card.type === 'Manual'
      ? `<span>DMG ${Math.round(card.dmg * mult)}</span>`
      : card.type === 'Heal'
      ? `<span>+${Math.round(card.heal * mult)} HP</span>`
      : '';

    const badgeHtml = upgradable
      ? `<div class="notif-pill upg">UPGRADE</div>`
      : isNew
      ? `<div class="notif-pill newc">NEW</div>`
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
      ${badgeHtml}
      ${qty > 1 ? `<div class="qty-badge">×${qty}</div>` : ''}
    `;
    if (opts.onClick) {
      div.onclick = () => {
        state.seenCards[card.id] = true;
        save();
        opts.onClick();
      };
    }
    return div;
  }

  function renderBarracks() {
    const deckEl = document.getElementById('activeDeckStrip');
    deckEl.innerHTML = '';
    let bar = document.getElementById('deckSlots');
    if (!bar) { bar = document.createElement('div'); bar.id = 'deckSlots'; bar.className = 'pill-filter-bar'; bar.style.marginBottom = '10px'; deckEl.before(bar); }
    bar.innerHTML = '';
    for (let i = 0; i < 6; i++) {
      const btn = document.createElement('button');
      btn.className = 'pill-btn' + (i === (state.deckSlot || 0) ? ' active' : '');
      btn.textContent = i === 5 ? 'Big (8)' : 'Deck ' + (i + 1);
      btn.onclick = () => {
        state.decks = state.decks || [];
        state.decks[state.deckSlot || 0] = [...state.deck];
        state.deckSlot = i;
        state.deck = (state.decks[i] || []).filter(id => state.owned[id] > 0);
        save(); renderBarracks();
      };
      bar.appendChild(btn);
    }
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
    const deployables = [...GAME_DATA.units, ...GAME_DATA.buildings, ...GAME_DATA.traps, ...GAME_DATA.manuals, ...GAME_DATA.heals]
      .filter(c => state.owned[c.id] && (barracksFilter === 'all' || c.type === barracksFilter));
    deployables.forEach(card => {
      grid.appendChild(renderCardEl(card, {
        onClick: () => openCardModal(card.id)
      }));
    });
  }

  function renderArmory() {
    const typeOrder = { 'Weapon': 1, 'Armor': 2, 'Vehicle Part': 3, 'Trap': 4, 'Heal': 5, 'Building': 6, 'Manual': 7, 'Item': 8 };
    const filter = document.getElementById('armoryFilterBar')?.querySelector('.pill-btn.active')?.dataset.filter || armoryFilter;
    const grid = document.getElementById('armoryGrid');
    grid.innerHTML = '';
    Object.keys(state.owned)
      .map(cid => GAME_DATA.allById[cid])
      .filter(card => card && card.type !== 'Unit' && (filter === 'all' || card.type === filter))
      .sort((a, b) => {
        const rank = { legendary: 0, epic: 1, rare: 2, common: 3 };
        const first = armorySort === 'rarity' ? rank[a.rarity] - rank[b.rarity]
          : armorySort === 'copies' ? (state.owned[b.id] || 0) - (state.owned[a.id] || 0) : 0;
        return first || (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99) || a.name.localeCompare(b.name);
      })
      .forEach(card => {
        grid.appendChild(renderCardEl(card, {
          hideDeck: true,
          onClick: isGear(card) || ['Heal', 'Building', 'Trap', 'Manual'].includes(card.type) ? () => openCardModal(card.id) : null
        }));
      });

    renderChecklist();
  }

  function renderChecklist() {
    const box = document.getElementById('collectorChecklist');
    if (!box) return;
    if (!state.claimedChecklist) state.claimedChecklist = {};
    const items = [...GAME_DATA.weapons, ...GAME_DATA.armor, ...GAME_DATA.vehicleParts];
    const ownedCount = items.filter(it => (state.owned[it.id] || 0) > 0).length;
    const allDone = ownedCount === items.length;
    box.innerHTML = '';

    const summary = document.createElement('div');
    summary.className = 'check-item ' + (allDone ? 'done' : '');
    summary.style.gridColumn = '1 / -1';
    if (allDone && !state.claimedFullChecklist) {
      summary.innerHTML = `<strong>Collection Progress: ${ownedCount} / ${items.length}</strong><button class="btn-primary" onclick="UI.claimFullChecklistBonus()">CLAIM +500¢ / +25 SCRAP</button>`;
    } else {
      summary.innerHTML = `<strong>Collection Progress: ${ownedCount} / ${items.length}</strong><span>${state.claimedFullChecklist ? 'Full Set Claimed ✓' : 'Full Set Bonus: +500¢ & +25 Scrap'}</span>`;
    }
    box.appendChild(summary);

    const ready = items.filter(it => (state.owned[it.id] || 0) > 0 && !state.claimedChecklist[it.id]).length;
    if (ready) {
      const all = document.createElement('button');
      all.className = 'btn-accent';
      all.style.gridColumn = '1 / -1';
      all.textContent = `CLAIM ALL (${ready})`;
      all.onclick = claimAllChecklist;
      box.appendChild(all);
    }

    items.forEach(it => {
      const got = (state.owned[it.id] || 0) > 0;
      const claimed = !!state.claimedChecklist[it.id];
      const el = document.createElement('div');
      el.className = 'check-item ' + (claimed ? 'done' : '');
      if (got && !claimed) {
        el.innerHTML = `<span>✓ ${it.name}</span><button class="btn-accent" style="padding:3px 7px;font-size:10px;" onclick="UI.claimChecklistItem('${it.id}')">CLAIM</button>`;
      } else {
        el.innerHTML = `<span>${got ? '✓' : '○'} ${it.name}</span><span>${claimed ? 'Claimed' : '+25¢ / +2'}</span>`;
      }
      box.appendChild(el);
    });
  }

  function cycleArmorySort() {
    const order = ['type', 'rarity', 'copies'];
    armorySort = order[(order.indexOf(armorySort) + 1) % order.length];
    document.getElementById('armorySortBtn').textContent = 'SORT: ' + armorySort.toUpperCase();
    renderArmory();
  }

  function claimAllChecklist() {
    if (!state.claimedChecklist) state.claimedChecklist = {};
    const items = [...GAME_DATA.weapons, ...GAME_DATA.armor, ...GAME_DATA.vehicleParts]
      .filter(it => (state.owned[it.id] || 0) > 0 && !state.claimedChecklist[it.id]);
    if (!items.length) { showToast('Nothing to claim yet.'); return; }
    items.forEach(it => { state.claimedChecklist[it.id] = true; });
    state.coins += 25 * items.length;
    state.scrap += 2 * items.length;
    state.owned.i_scrap = state.scrap;
    save();
    Sound.flip('epic');
    renderChecklist();
    showToast(`Claimed +${25 * items.length} Coins & +${2 * items.length} Scrap!`);
  }

  function claimChecklistItem(id) {
    if (!state.claimedChecklist) state.claimedChecklist = {};
    if ((state.owned[id] || 0) <= 0 || state.claimedChecklist[id]) return;
    state.claimedChecklist[id] = true;
    state.coins += 25;
    state.scrap += 2;
    state.owned.i_scrap = state.scrap;
    save();
    Sound.flip('rare');
    renderChecklist();
    showToast('Claimed +25 Coins & +2 Scrap!');
  }

  function claimFullChecklistBonus() {
    const items = [...GAME_DATA.weapons, ...GAME_DATA.armor, ...GAME_DATA.vehicleParts];
    if (!items.every(it => (state.owned[it.id] || 0) > 0) || state.claimedFullChecklist) return;
    state.claimedFullChecklist = true;
    state.coins += 500;
    state.scrap += 25;
    state.owned.i_scrap = state.scrap;
    save();
    Sound.victory();
    renderChecklist();
    showToast('FULL SET BONUS: +500 Coins & +25 Scrap!');
  }

  function openChecklistModal() {
    try {
      renderChecklist();
    } catch (err) {
      console.error('Checklist render error:', err);
    }
    const modal = document.getElementById('checklistModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
    }
  }

  function closeChecklistModal() {
    const modal = document.getElementById('checklistModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = '';
    }
  }

  function checkCollectorRewards() { return; /* Manual claim only */ }
  function _unusedCheck() {
    if (!state.claimedChecklist) state.claimedChecklist = {};
    const items = [...GAME_DATA.weapons, ...GAME_DATA.armor, ...GAME_DATA.vehicleParts];
    let newlyClaimed = 0;
    items.forEach(it => {
      if ((state.owned[it.id] || 0) > 0 && !state.claimedChecklist[it.id]) {
        state.claimedChecklist[it.id] = true;
        state.coins += 25;
        state.scrap += 2;
        state.owned.i_scrap = state.scrap;
        newlyClaimed++;
      }
    });
    if (newlyClaimed > 0) {
      showToast(`Checklist reward: +${newlyClaimed * 25} Coins & +${newlyClaimed * 2} Scrap!`);
    }
    const allDone = items.every(it => (state.owned[it.id] || 0) > 0);
    if (allDone && !state.claimedFullChecklist) {
      state.claimedFullChecklist = true;
      state.coins += 500;
      state.scrap += 25;
      state.owned.i_scrap = state.scrap;
      showToast('FULL ARMORY CHECKLIST COMPLETE! +500 Coins & +25 Scrap!');
    }
    save();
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
    document.getElementById('toggleDeckBtn').hidden = isGear(card);

    if (card.type === 'Unit') {
      fillGear(cardId);
      if (!state.loadouts[cardId]) state.loadouts[cardId] = {};
      if (card.unitClass === 'infantry' && !state.loadouts[cardId].weapon && card.defaultWeapon) {
        state.loadouts[cardId].weapon = card.defaultWeapon;
      }
      if (cardId === 'u_grenadier') {
        const row = document.createElement('div');
        row.className = 'pill-filter-bar';
        GAME_DATA.throwables.filter(t => state.owned[t.id] > 0).forEach(({ id, name }) => {
          const text = `${name} Lv.${getCardLevel(id)}`;
          const btn = document.createElement('button');
          btn.className = 'pill-btn' + (getThrowable().id === id ? ' active' : '');
          btn.textContent = text;
          btn.onclick = () => { state.loadouts.u_grenadier.throwable = id; save(); openCardModal(cardId); };
          row.appendChild(btn);
        });
        slotsEl.appendChild(row);
      }
      if (card.weaponType) {
        const row = document.createElement('p');
        row.className = 'muted';
        row.textContent = `Built-in weapon: ${card.weaponType}`;
        slotsEl.appendChild(row);
      } else if (card.unitClass === 'infantry' && !card.slots.includes('weapon')) {
        const row = document.createElement('p');
        row.className = 'muted';
        row.textContent = 'Built-in weapon: Sidearm';
        slotsEl.appendChild(row);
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
        } else if (['helmet', 'vest', 'boots', 'shield', 'attachment', 'heal', 'tool'].includes(slot)) {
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
        box.innerHTML = `<strong>Effect:</strong> Restores HP to friendly <strong>${card.target}</strong> units inside a ${card.radius}px radius.<br><br>Upgrade for <strong>+12% healing per level</strong>.`;
      } else if (card.type === 'Manual') {
        box.innerHTML = `<strong>Effect:</strong> Calls down an explosive strike dealing splash damage inside a ${card.radius}px radius (bypasses armor).<br><br>Upgrade for <strong>+12% damage per level</strong>.`;
      } else if (card.type === 'Trap') {
        box.innerHTML = card.blockVehicle
          ? `<strong>Effect:</strong> Anti-Tank Hedgehog blocks &amp; grinds enemy ground vehicles.`
          : `<strong>Effect:</strong> Land Mine detonates on contact, dealing explosive splash damage that bypasses armor.`;
      } else if (card.type === 'Building') {
        box.innerHTML = card.regenBoost
          ? `<strong>Effect:</strong> Oil Rig generates extra battle energy (+${card.regenBoost}/s).`
          : card.id === 'b_trench'
          ? `<strong>Effect:</strong> Friendly infantry inside take half damage. Troops deployed into it hold position.`
          : `<strong>Effect:</strong> Deployable defensive structure on your side of the island.`;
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
    const nextMult = 1 + lvl * 0.12;
    const el = document.getElementById('loadoutStats');
    if (isGear(card)) {
      const g = n => 1 + (n - 1) * 0.06;
      const rows = ['dmg', 'hp', 'def', 'range', 'speed', 'healRate'].filter(k => card[k] > 0 && (card.type !== 'Weapon' || k === 'dmg'))
        .map(k => `<div class="stat-row"><span>${k.toUpperCase()}</span><strong>${Math.round(card[k] * g(lvl))}${lvl < 5 ? ' → ' + Math.round(card[k] * g(lvl + 1)) : ''}</strong></div>`);
      el.innerHTML = `<div class="stat-row"><span>LEVEL</span><strong>${lvl} / 5</strong></div>` + rows.join('') + (card.desc ? `<p class="muted">${card.desc}</p>` : '');
    } else if (card.type === 'Unit') {
      const s = computeUnitStats(currentCardId);
      const nextHp = Math.round(s.hp * (nextMult / mult));
      const nextDmg = Math.round(s.dmg * (nextMult / mult));
      el.innerHTML = `
        <div class="stat-row"><span>LEVEL</span><strong>Lv.${s.level} → Lv.${s.level + 1}</strong></div>
        <div class="stat-row"><span>HP</span><strong>${s.hp} → ${nextHp}</strong></div>
        <div class="stat-row"><span>ARMOR / DEF</span><strong>${s.def}</strong></div>
        <div class="stat-row"><span>DMG</span><strong>${s.dmg} → ${nextDmg}</strong></div>
        <div class="stat-row"><span>RANGE</span><strong>${s.range}</strong></div>
        <div class="stat-row"><span>FIRE RATE</span><strong>${(1 / s.rof).toFixed(2)} shots/s</strong></div>
        <div class="stat-row"><span>SPEED</span><strong>${s.speed}</strong></div>
      `;
    } else if (card.type === 'Heal') {
      el.innerHTML = `
        <div class="stat-row"><span>LEVEL</span><strong>Lv.${lvl} → Lv.${lvl + 1}</strong></div>
        <div class="stat-row"><span>HEAL</span><strong>+${Math.round(card.heal * mult)} → +${Math.round(card.heal * nextMult)} HP</strong></div>
        <div class="stat-row"><span>RADIUS</span><strong>${card.radius}px</strong></div>
      `;
    } else if (card.type === 'Manual' || card.type === 'Trap') {
      el.innerHTML = `
        <div class="stat-row"><span>LEVEL</span><strong>Lv.${lvl} → Lv.${lvl + 1}</strong></div>
        ${card.hp ? `<div class="stat-row"><span>HP</span><strong>${Math.round(card.hp * mult)} → ${Math.round(card.hp * nextMult)}</strong></div>` : ''}
        <div class="stat-row"><span>DMG</span><strong>${Math.round((card.dmg || 0) * mult)} → ${Math.round((card.dmg || 0) * nextMult)}</strong></div>
      `;
    } else if (card.type === 'Building') {
      el.innerHTML = `
        <div class="stat-row"><span>LEVEL</span><strong>Lv.${lvl} → Lv.${lvl + 1}</strong></div>
        <div class="stat-row"><span>HP</span><strong>${Math.round(card.hp * mult)} → ${Math.round(card.hp * nextMult)}</strong></div>
        ${card.dmg ? `<div class="stat-row"><span>DMG</span><strong>${Math.round(card.dmg * mult)} → ${Math.round(card.dmg * nextMult)}</strong></div>` : ''}
        ${card.regenBoost ? `<div class="stat-row"><span>ENERGY</span><strong>+${card.regenBoost}/s</strong></div>` : ''}
      `;
    }
  }

  function updateUpgradeButton() {
    const btn = document.getElementById('upgradeCardBtn');
    if (!btn || !currentCardId) return;
    const req = getUpgradeReq(currentCardId);
    const qty = state.owned[currentCardId] || 0;
    btn.textContent = req.coins === Infinity ? 'MAX LEVEL' : `UPGRADE (${qty}/${req.copies} copies, ${req.coins}¢${req.tech ? `, ${req.tech} Tech: ASCEND` : ''})`;
    btn.disabled = !canUpgrade(currentCardId);
  }

  function upgradeCurrentCard() {
    if (!currentCardId || !canUpgrade(currentCardId)) {
      const req = getUpgradeReq(currentCardId);
      showToast(`Need ${req.copies} copies, ${req.coins} Coins${req.tech ? ` and ${req.tech} Tech Points` : ''}.`);
      return;
    }
    const req = getUpgradeReq(currentCardId);
    state.owned[currentCardId] = (state.owned[currentCardId] || 0) - (req.copies - 1);
    state.coins -= req.coins;
    state.levels[currentCardId] = getCardLevel(currentCardId) + 1;
    state.tech = (state.tech || 0) - (req.tech || 0) + getCardLevel(currentCardId);
    save();
    Sound.flip('rare');
    const card = GAME_DATA.allById[currentCardId];
    document.getElementById('loadoutTitle').textContent = `${card.name.toUpperCase()} (LV.${getCardLevel(currentCardId)})`;
    updateModalStats();
    updateUpgradeButton();
    renderBarracks();
    renderArmory();
    showToast(`${card.name} upgraded to Lv.${getCardLevel(currentCardId)}!`);
  }

  function closeLoadout() { document.getElementById('loadoutModal').classList.add('hidden'); }

  function toggleDeck(cid) {
    if (state.deck.includes(cid)) {
      state.deck = state.deck.filter(x => x !== cid);
    } else {
      const limit = state.deckSlot === 5 ? 8 : 6;
      if (state.deck.length >= limit) { showToast(`Deck limit is ${limit} cards. Remove one first.`); return; }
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

    setBoost();
    currentPackCards = GAME_DATA.rollPack(tier);
    currentPackCards.forEach(pick => {
      state.owned[pick.id] = (state.owned[pick.id] || 0) + 1;
      if (pick.unitClass === 'infantry' && pick.defaultWeapon && !state.owned[pick.defaultWeapon]) state.owned[pick.defaultWeapon] = 1;
    });

    checkCollectorRewards();
    save();

    document.getElementById('sealedPack').classList.remove('torn');
    document.getElementById('sealedPackArt').innerHTML = Sprites.packSVG(tier);
    document.getElementById('swipeWrapper').classList.remove('hidden');
    document.getElementById('revealedArea').classList.add('hidden');
    document.getElementById('swipeFill').style.width = '0%';
    document.getElementById('swipeHandle').style.left = '2px';
    document.getElementById('packModal').classList.remove('hidden');
  }

  function openPacks(tier, n) {
    const cost = { standard: 150, tactical: 300, elite: 500 }[tier];
    if (tier === 'victory') {
      if (state.victoryPacks < n) { showToast(`You need ${n} Victory Packs.`); return; }
      state.victoryPacks -= n;
    } else {
      if (state.coins < cost * n) { showToast(`Need ${cost * n} Coins.`); return; }
      state.coins -= cost * n;
    }
    setBoost();
    const got = [];
    for (let i = 0; i < n; i++) got.push(...GAME_DATA.rollPack(tier));
    const cards = got.map(c => {
      const isNew = !state.owned[c.id];
      state.owned[c.id] = (state.owned[c.id] || 0) + 1;
      if (c.unitClass === 'infantry' && c.defaultWeapon) state.owned[c.defaultWeapon] = state.owned[c.defaultWeapon] || 1;
      return { c, isNew };
    });
    checkCollectorRewards(); save();
    const stacked = {};
    const isLow = x => x.c.rarity === 'common' || x.c.rarity === 'rare';
    cards.filter(isLow).forEach(x => {
      const s = stacked[x.c.id] || (stacked[x.c.id] = { c: x.c, isNew: x.isNew, qty: 0 });
      s.qty++;
    });
    const low = Object.values(stacked), high = cards.filter(x => !isLow(x));
    if (!low.length) reveal(high, false);
    else reveal(low, false, high.length ? () => reveal(high, false) : null);
  }

  function halfCard(c, extra) {
    return `<div class="half ${c.rarity}">${Sprites.getCardSVG(c)}<b>${c.name}</b><small>${c.rarity} · ${extra}</small></div>`;
  }

  // Shows new cards. Packs keep epics and legendaries face down; the forge flips each in turn.
  function reveal(cards, forging, next) {
    const m = document.createElement('div');
    m.className = 'modal';
    m.style.zIndex = 200;
    const wait = forging ? 1.5 : 0;
    m.innerHTML = `<div class="modal-backdrop"></div><div class="workbench-sheet reveal">
      ${forging ? '<div class="anvil"><i>🔨</i><span>✨</span><div></div></div>' : ''}
      <div class="half-grid">${cards.map(({ c, isNew }, i) => {
        const hide = !forging && (c.rarity === 'epic' || c.rarity === 'legendary');
        return `<div class="flip ${hide ? 'hide ' + c.rarity : ''}" style="animation-delay:${wait + i * (forging ? 0.45 : 0.07)}s">${halfCard(c, isNew ? 'NEW!' : '×' + (cards[i].qty || state.owned[c.id]))}</div>`;
      }).join('')}</div>
      <button class="btn-primary" style="width:100%"></button></div>`;
    const btn = m.querySelector('button');
    const label = () => { btn.textContent = m.querySelector('.hide') ? 'REVEAL ALL' : next ? 'NEXT' : 'DONE'; };
    const skip = () => { m.querySelector('.anvil')?.remove(); m.querySelectorAll('.flip').forEach(el => { el.style.animationDelay = '0s'; }); };
    m.onclick = ev => {
      const hidden = ev.target.closest('.hide');
      if (ev.target === btn) {
        if (!m.querySelector('.hide')) { m.remove(); next?.(); return; }
        skip(); m.querySelectorAll('.hide').forEach(el => el.classList.remove('hide'));
      } else if (hidden) { hidden.classList.remove('hide'); Sound.flip('legendary'); }
      else if (forging) skip();
      label();
    };
    label();
    document.body.appendChild(m);
    if (forging) setTimeout(() => m.querySelector('.anvil')?.remove(), 1500);
  }

  const getGun = id => state.loadouts[id]?.weapon;

  const MODES = {
    standard: ['Standard', 'Your deck. Trophies and Victory Packs on the line.'],
    random: ['Random', 'Both sides get the same random deck. Win a Victory Pack.'],
    shared: ['Shared Deck', 'One hand for both sides. Race for the good cards. Win a Victory Pack.'],
    big: ['Big Deck', 'Your 8-card deck, built in Barracks. Coins only.'],
    infantry: ['Infantry', 'Foot soldiers only, for both sides. Coins only.']
  };
  let gameMode = 'standard';

  function modeDeck() {
    const slot = state.deckSlot || 0, saved = i => i === slot ? state.deck : (state.decks?.[i] || []);
    if (gameMode === 'standard') return slot === 5 ? saved(0) : state.deck;
    if (gameMode === 'big') return saved(5);
    const shuffle = list => list.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1].id);
    const infantry = GAME_DATA.units.filter(c => c.unitClass === 'infantry');
    if (gameMode === 'infantry') {
      const mine = infantry.filter(c => state.owned[c.id] > 0);
      return shuffle(mine.length >= 6 ? mine : infantry).slice(0, 8);
    }
    const size = gameMode === 'shared' ? 12 : 8;
    const units = shuffle(GAME_DATA.units).slice(0, size - 3);
    return [...units, ...shuffle([...GAME_DATA.manuals, ...GAME_DATA.buildings]).slice(0, 3)];
  }

  function showArena() {
    const i = GAME_DATA.arenaFor(state.trophies);
    const cur = GAME_DATA.arenas[i];
    const next = GAME_DATA.arenas[i + 1];
    const map = Engine.preview(i, state.nextMap);
    const trophies = state.trophies || 0;

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('hubArenaNum', `ARENA ${i + 1}`);
    set('hubArenaName', cur.name);
    set('hubTrophyCount', trophies);

    const fill = document.getElementById('hubArenaProgFill');
    if (next) {
      const span = Math.max(1, next.at - cur.at);
      const pct = Math.max(0, Math.min(100, ((trophies - cur.at) / span) * 100));
      if (fill) fill.style.width = `${pct}%`;
      set('hubArenaNext', `${next.at - trophies} 🏆 to ${next.name}`);
    } else {
      if (fill) fill.style.width = '100%';
      set('hubArenaNext', 'Max Arena Reached');
    }

    set('hubMapName', `Map: ${map?.[0] || cur.name}`);
    set('hubMapDesc', map?.[1] || '');
    set('hubModeSub', MODES[gameMode][0]);
    set('hubModeChip', `MODE: ${MODES[gameMode][0].toUpperCase()} · 1v1 ▾`);
  }

  function selectTeamSize(size) {
    Sound.click();
    if (size === '1v1') {
      document.getElementById('vs1v1Btn')?.classList.add('active');
    }
  }

  function openGamemodeModal() {
    Sound.click();
    const list = document.getElementById('gamemodeList');
    if (!list) return;
    const rewardTag = {
      standard: '🏆 Trophies + Pack',
      random: '📦 Victory Pack',
      shared: '📦 Victory Pack',
      big: '🪙 Coins Only',
      infantry: '🪙 Coins Only'
    };
    list.innerHTML = '';
    Object.entries(MODES).forEach(([id, [name, desc]]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mode-pick-card' + (gameMode === id ? ' active' : '');
      btn.innerHTML = `
        <div>
          <div class="mode-pick-name">${name}</div>
          <div class="mode-pick-desc">${desc}</div>
        </div>
        <span class="mode-pick-tag">${rewardTag[id] || ''}</span>
      `;
      btn.onclick = () => {
        Sound.click();
        gameMode = id;
        showArena();
        closeGamemodeModal();
        showToast(`Gamemode set to ${name}`);
      };
      list.appendChild(btn);
    });
    const m = document.getElementById('gamemodeModal');
    if (m) { m.classList.remove('hidden'); m.style.display = 'flex'; }
  }

  function closeGamemodeModal() {
    const m = document.getElementById('gamemodeModal');
    if (m) { m.classList.add('hidden'); m.style.display = ''; }
  }

  function openComingSoon(feature) {
    Sound.click();
    const title = document.getElementById('soonTitle');
    const sub = document.getElementById('soonSub');
    const body = document.getElementById('soonBody');
    if (!body) return;
    if (feature === 'missions') {
      title.textContent = 'FIELD MISSIONS';
      sub.textContent = 'Daily & Weekly Operations — Coming Soon';
      body.innerHTML = `
        <p class="muted">Complete tactical objectives in battle to earn bonus Coins, Scrap, Tech Points, and Supply Packs.</p>
        <div class="soon-list">
          <div class="soon-row"><div><strong>Frontline Push</strong>Destroy 5 enemy side towers</div><span class="soon-pill">LOCKED</span></div>
          <div class="soon-row"><div><strong>Heavy Metal</strong>Destroy 12 enemy vehicles</div><span class="soon-pill">LOCKED</span></div>
          <div class="soon-row"><div><strong>Field Commander</strong>Win 3 matches in any gamemode</div><span class="soon-pill">LOCKED</span></div>
        </div>`;
    } else if (feature === 'multiplayer') {
      title.textContent = 'MULTIPLAYER';
      sub.textContent = 'Online PvP & Private Matches — Coming Soon';
      body.innerHTML = `
        <p class="muted">Face off against real commanders in live matches or challenge friends with a room code.</p>
        <div class="soon-list">
          <div class="soon-row"><div><strong>Quick Match (1v1)</strong>Ranked trophy battles against live players</div><span class="soon-pill">COMING SOON</span></div>
          <div class="soon-row"><div><strong>Private Room Code</strong>Host a custom match with a friend</div><span class="soon-pill">COMING SOON</span></div>
        </div>`;
    } else {
      title.textContent = '2v2 CO-OP';
      sub.textContent = 'Team Battles — Coming Soon';
      body.innerHTML = `
        <p class="muted">Team up with a partner for chaotic 2v2 peninsula assaults with shared lanes and combined decks.</p>
        <div class="soon-list">
          <div class="soon-row"><div><strong>2v2 Skirmish</strong>Pair up with an ally against two commanders</div><span class="soon-pill">COMING SOON</span></div>
        </div>`;
    }
    const m = document.getElementById('comingSoonModal');
    if (m) { m.classList.remove('hidden'); m.style.display = 'flex'; }
  }

  function closeComingSoon() {
    const m = document.getElementById('comingSoonModal');
    if (m) { m.classList.add('hidden'); m.style.display = ''; }
  }

  // Updates trophies and coins after a battle and returns the result lines
  function battleResult(win) {
    if (gameMode !== 'standard') {
      const pay = win ? 120 : 0, pack = win && (gameMode === 'random' || gameMode === 'shared');
      state.coins += pay; if (pack) state.victoryPacks += 1; state.nextMap = null; save(); showArena();
      return `<div><strong>+${pay}</strong> Coins (${MODES[gameMode][0]} mode)</div>` + (pack ? '<div><strong>+1</strong> Free Victory Pack</div>' : '');
    }
    state.nextMap = null;
    const before = GAME_DATA.arenaFor(state.trophies);
    state.bestArena = Math.max(state.bestArena || 0, before);
    state.trophies = Math.max(0, (state.trophies || 0) + (win ? 30 : -15));
    const after = GAME_DATA.arenaFor(state.trophies);
    let coins = win ? 160 + Math.round(state.trophies * 0.35) : 45;
    let lines = `<div><strong>${win ? '+30' : '-15'}</strong> Trophies</div>`;
    if (after > state.bestArena) {
      coins += 400 * after;
      state.bestArena = after;
      const fresh = { 1: ['snow', 'Frozen Pass and Jungle River'], 2: ['desert', 'Desert Trenches and Airfield'], 3: ['city', 'Brass Citadel and Concrete Jungle'], 4: ['crater', "Warlord's Front"] }[after];
      state.nextMap = fresh[0];
      lines += `<div>New maps unlocked: <strong>${fresh[1]}</strong></div>`;
      lines += `<div><strong>New arena: ${GAME_DATA.arenas[after].name}!</strong> Includes a ${400 * after} coin bonus.</div>`;
    }
    state.coins += coins;
    if (win) state.victoryPacks += 1;
    save();
    showArena();
    return lines + `<div><strong>+${coins}</strong> Coins</div>` + (win ? '<div><strong>+1</strong> Free Victory Pack</div>' : '');
  }

  function openPackOdds(tier) {
    const names = { standard: 'Standard', tactical: 'Tactical', elite: 'Elite', victory: 'Victory' };
    setBoost();
    const slots = GAME_DATA.packSlots(tier);
    const rarity = {}, type = {};
    slots.forEach(rows => rows.forEach(({ c, p }) => {
      const v = p / rows.reduce((n, r) => n + r.p, 0) * 100 / slots.length;
      rarity[c.rarity] = (rarity[c.rarity] || 0) + v;
      type[GAME_DATA.cardGroup(c)] = (type[GAME_DATA.cardGroup(c)] || 0) + v;
    }));
    const colors = ['#4da3ff', '#f5b942', '#58c98b', '#e0524d', '#b77bff', '#5ad1d1', '#ff8c42', '#d7dedb', '#b08968'];
    const rc = { common: '#9aa6a0', rare: '#4da3ff', epic: '#b77bff', legendary: '#f5b942' };
    const pie = (title, rows) => {
      let at = 0;
      const stops = rows.map(([, v, col]) => `${col} ${at}% ${at += v}%`).join(',');
      return `<h3 style="margin:14px 0 8px">${title}</h3>
        <div style="width:150px;height:150px;margin:0 auto 8px;border-radius:50%;border:3px solid #080b0a;background:conic-gradient(${stops})"></div>` +
        rows.map(([n, v, col]) => `<div class="stat-row"><span><b style="color:${col}">■</b> ${n}</span><strong>${v.toFixed(1)}%</strong></div>`).join('');
    };
    const byRarity = Object.keys(rc).filter(k => rarity[k]).map(k => [k[0].toUpperCase() + k.slice(1), rarity[k], rc[k]]);
    const byType = Object.entries(type).sort((a, b) => b[1] - a[1]).map(([n, v], i) => [n, v, colors[i % colors.length]]);
    const m = document.createElement('div');
    m.className = 'modal';
    m.style.zIndex = 170;
    m.innerHTML = `<div class="modal-backdrop"></div>
      <div class="workbench-sheet" style="position:relative;max-height:85vh;overflow-y:auto;padding:16px;width:min(92vw,380px)">
        <h2>${names[tier]} Pack odds</h2><p class="muted">Chance for each card you pull</p>
        ${pie('By rarity', byRarity)}${pie('By card type', byType)}
        <button class="btn-primary" style="width:100%;margin-top:14px">CLOSE</button>
      </div>`;
    m.querySelector('button').onclick = m.querySelector('.modal-backdrop').onclick = () => m.remove();
    document.body.appendChild(m);
  }

  function toggleOddsBox() {
    const box = document.getElementById('packOddsBox');
    if (!box) return;
    box.innerHTML = `
      <div style="font-weight:800;color:var(--brass-bright);margin-bottom:6px;">PACK ODDS BREAKDOWN</div>
      <div style="margin-bottom:8px;">Tap ODDS on a pack to see its exact chances.</div>
      <div><strong>Victory Pack:</strong> 4 cards total — <strong>1 guaranteed Troop</strong>, and the 2nd card has a <strong>60% bonus roll for a Troop, Building or Strike</strong>.</div>
      <div class="muted" style="font-size:11px;margin-top:4px;">High-damage (95+) cards &amp; Minigunner are slightly lower weight than standard cards of the same rarity.</div>
    `;
    box.classList.toggle('hidden');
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

  const forgeQ = { text: '', rar: 'all', type: 'all' };
  function craftWithScrap() {
    const f = state.forge = state.forge || { max: 1 };
    const gear = [...GAME_DATA.weapons, ...GAME_DATA.vehicleParts, ...GAME_DATA.armor, ...GAME_DATA.throwables];
    const done = Object.values(state.levels).reduce((n, l) => n + l - 1, 0);
    const off = Math.min(40, done * 2);
    const techFor = c => Math.ceil(({ common: 5, rare: 12, epic: 25, legendary: 60 }[c.rarity]) * (1 - off / 100));
    let m = document.getElementById('forgeModal');
    if (!m) { m = document.createElement('div'); m.id = 'forgeModal'; m.className = 'modal'; m.style.zIndex = 150; document.body.appendChild(m); }
    const btn = (act, text, ok = true) => `<button class="btn-accent" style="width:100%;margin:4px 0" data-act="${act}" ${ok ? '' : 'disabled'}>${text}</button>`;
    const have = (scrap, tech) => state.scrap >= scrap && (state.tech || 0) >= tech;
    const picked = gear.find(c => c.id === f.pick) || gear[0];
    m.innerHTML = `<div class="modal-backdrop" data-act="close"></div>
      <div class="workbench-sheet" style="position:relative;max-height:85vh;overflow-y:auto;padding:16px;width:min(92vw,380px)">
        <h2>The Forge</h2><p class="muted">Scrap ${state.scrap} · Tech Points ${state.tech || 0} · Coins ${state.coins}<br>Upgrading cards earns Tech Points.</p>
        ${[1, 2, 3].filter(n => n <= f.max).map(n => btn('any:' + n, `FORGE ×${n} (${10 * n} Scrap)`, have(10 * n, 0))).join('')}
        ${f.max < 3 ? btn('buy:max', `UNLOCK ×${f.max + 1} (${f.max === 1 ? 200 : 500}¢)`) : ''}
        <h3>By type</h3>
        ${f.type ? ['Weapon', 'Armor', 'Vehicle Part', 'Throwable'].map(t => btn('type:' + t, `${t} (10 Scrap, 2 Tech)`, have(10, 2))).join('') : btn('buy:type', 'UNLOCK (400¢)')}
        <h3>Specific item</h3>
        ${f.target ? `<input id="forgeSearch" class="forge-in" placeholder="Search items" value="${forgeQ.text.replace(/"/g, '')}">
          ${[['rar', ['all', 'common', 'rare', 'epic', 'legendary']], ['type', ['all', 'Weapon', 'Armor', 'Vehicle Part', 'Throwable']]].map(([k, list]) =>
            `<div class="pill-filter-bar">${list.map(v => `<button class="pill-btn ${forgeQ[k] === v ? 'active' : ''}" data-f="${k}:${v}">${v}</button>`).join('')}</div>`).join('')}
          <div class="half-grid" id="forgeGrid">${gear.map(c => `<div class="tile ${c === picked ? 'picked' : ''}" data-pick="${c.id}" data-rar="${c.rarity}" data-type="${c.type}">${halfCard(c, '×' + (state.owned[c.id] || 0))}</div>`).join('')}</div>
          ${btn('target', `FORGE ${picked.name} (20 Scrap, ${techFor(picked)} Tech)`, have(20, techFor(picked)))}<p class="muted">Upgrade discount: ${off}%</p>` : btn('buy:target', 'UNLOCK (800¢)')}
        ${btn('close', 'CLOSE')}
      </div>`;
    const filter = () => m.querySelectorAll('.tile').forEach(t => {
      t.hidden = !(t.textContent.toLowerCase().includes(forgeQ.text.toLowerCase()) && (forgeQ.rar === 'all' || forgeQ.rar === t.dataset.rar) && (forgeQ.type === 'all' || forgeQ.type === t.dataset.type));
    });
    filter();
    m.oninput = ev => { forgeQ.text = ev.target.value; filter(); };
    const redraw = () => {
      const top = m.querySelector('.workbench-sheet').scrollTop, inner = m.querySelector('#forgeGrid')?.scrollTop;
      craftWithScrap();
      m.querySelector('.workbench-sheet').scrollTop = top;
      if (inner) m.querySelector('#forgeGrid').scrollTop = inner;
    };
    m.onclick = ev => {
      const pick = ev.target.closest('[data-pick]'), pill = ev.target.closest('[data-f]');
      if (pick) { f.pick = pick.dataset.pick; redraw(); return; }
      if (pill) { const [k, v] = pill.dataset.f.split(':'); forgeQ[k] = v; redraw(); return; }
      const el = ev.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const [act, arg] = el.dataset.act.split(':');
      if (act === 'close') { m.remove(); return; }
      setBoost();
      const give = list => {
        const c = GAME_DATA.pickWeightedCard(list);
        state.owned[c.id] = (state.owned[c.id] || 0) + 1;
        return c;
      };
      let got = [];
      if (act === 'buy') {
        const cost = arg === 'max' ? (f.max === 1 ? 200 : 500) : arg === 'type' ? 400 : 800;
        if (state.coins < cost) { showToast(`Need ${cost} Coins.`); return; }
        state.coins -= cost;
        if (arg === 'max') f.max++; else f[arg] = true;
      } else if (act === 'any') {
        state.scrap -= 10 * arg;
        for (let i = 0; i < Number(arg); i++) got.push(give(gear));
      } else if (act === 'type') {
        state.scrap -= 10; state.tech -= 2;
        got = [give(gear.filter(c => c.type === arg))];
      } else {
        state.scrap -= 20; state.tech -= techFor(picked);
        got = [give([picked])];
      }
      state.owned.i_scrap = state.scrap;
      checkCollectorRewards(); save(); renderArmory();
      redraw();
      if (got.length) { Sound.flip(got[0].rarity); reveal(got.map(c => ({ c, isNew: state.owned[c.id] === 1 })), true); }
    };
  }

  function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + tabName));
    document.body.classList.toggle('in-subview', tabName !== 'arena');
    const setBtn = document.getElementById('settingsNavBtn');
    if (setBtn) setBtn.classList.toggle('active', tabName === 'settings');
    if (tabName === 'arena') { showArena(); updateTopBar(); }
    if (tabName === 'barracks') renderBarracks();
    if (tabName === 'armory') renderArmory();
  }

  const pipe = (bytes, stream) => new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(x => new Uint8Array(x));

  async function exportSave() {
    const box = document.getElementById('saveTransferBox');
    if (!box) return;
    const packed = await pipe(JSON.stringify(compactPayload(state)), new CompressionStream('deflate-raw'));
    box.value = 'IBZ:' + btoa(String.fromCharCode(...packed));
    showToast('Save code exported to box below.');
  }

  async function importSave() {
    const code = document.getElementById('saveTransferBox')?.value.trim();
    if (!code) { showToast('Paste a save code first.'); return; }
    try {
      if (code.startsWith('IBZ:')) {
        const bytes = Uint8Array.from(atob(code.slice(4)), ch => ch.charCodeAt(0));
        state = expandPayload(JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw')))));
      } else state = decodeSaveString(code);
      save(); renderBarracks(); renderArmory(); showArena();
      showToast('Save loaded!');
    } catch (_) {
      showToast('Invalid save code.');
    }
  }

  function resetSave() {
    localStorage.removeItem('ib_save_v9');
    state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    save(); renderBarracks(); renderArmory(); showArena();
    showToast('Save deleted and reset to default.');
  }

  function setBoost() {
    GAME_DATA.luck = Math.min(1, (state.trophies || 0) / 1000);
    GAME_DATA.boosted = new Set(GAME_DATA.units.filter(c => !state.owned[c.id] && c.onlyWeapons?.some(w => state.owned[w] > 0)).map(c => c.id));
  }
  function getThrowable() {
    const id = state.loadouts.u_grenadier?.throwable;
    const t = GAME_DATA.allById[id && state.owned[id] > 0 ? id : 'th_frag'], lvl = getCardLevel(t.id);
    return { ...t, dmg: t.dmg * (1 + (lvl - 1) * 0.06), stun: 2 + (lvl - 1) * 0.2 };
  }

  function buildDebugTools() {
    const body = document.querySelector('#debugModal .workbench-body');
    if (!body || document.getElementById('dbgTools')) return;
    const box = document.createElement('div');
    box.id = 'dbgTools';
    const opts = list => list.map(v => `<option>${v}</option>`).join('');
    box.innerHTML = ['coins', 'scrap', 'trophies'].map(k => `<div class="filter-row"><input type="number" min="0" id="dbg_${k}" placeholder="${k}"><button class="btn-accent" data-set="${k}">SET ${k.toUpperCase()}</button></div>`).join('') +
      `<button class="btn-primary" id="dbgOpen">CARDS</button><div id="dbgCards" hidden>
        <input id="dbgSearch" placeholder="Search cards">
        <select id="dbgRarity">${opts(['All rarities', 'common', 'rare', 'epic', 'legendary'])}</select>
        <select id="dbgType">${opts(['All types', ...new Set(Object.values(GAME_DATA.allById).map(GAME_DATA.cardGroup))])}</select>
        <div id="dbgList"></div></div>`;
    body.prepend(box);
    const $ = id => document.getElementById(id);
    const list = () => {
      const q = $('dbgSearch').value.toLowerCase(), r = $('dbgRarity').value, t = $('dbgType').value;
      $('dbgList').innerHTML = Object.values(GAME_DATA.allById)
        .filter(c => c.type !== 'Item' && c.name.toLowerCase().includes(q) && (r === 'All rarities' || c.rarity === r) && (t === 'All types' || GAME_DATA.cardGroup(c) === t))
        .map(c => `<div class="stat-row" data-id="${c.id}"><span>${c.name} ×${state.owned[c.id] || 0}, Lv.${getCardLevel(c.id)}</span><span>
          <button class="icon-btn" data-a="qty" data-d="-1">−</button><button class="icon-btn" data-a="qty" data-d="1">+</button>
          <button class="icon-btn" data-a="lvl" data-d="-1">Lv−</button><button class="icon-btn" data-a="lvl" data-d="1">Lv+</button></span></div>`).join('');
    };
    box.oninput = e => { if (e.target.closest('#dbgCards')) list(); };
    box.onclick = e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const k = btn.dataset.set, id = btn.closest('[data-id]')?.dataset.id, d = Number(btn.dataset.d);
      if (btn.id === 'dbgOpen') { $('dbgCards').hidden = !$('dbgCards').hidden; list(); return; }
      if (k) {
        const raw = $('dbg_' + k).value;
        if (raw === '') return;
        state[k] = Math.max(0, Math.floor(Number(raw)));
        if (k === 'scrap') state.owned.i_scrap = state.scrap;
        showArena(); showToast(`${k} set to ${state[k]}`);
      } else if (btn.dataset.a === 'lvl') {
        state.levels[id] = Math.max(1, getCardLevel(id) + d);
      } else if (id) {
        state.owned[id] = Math.max(0, (state.owned[id] || 0) + d);
        if (!state.owned[id]) {
          delete state.owned[id];
          state.deck = state.deck.filter(x => x !== id);
          Object.values(state.loadouts).forEach(lo => Object.keys(lo).forEach(s => { if (lo[s] === id) lo[s] = ''; }));
        }
      }
      save(); renderBarracks(); renderArmory();
      if (id) list();
    };
  }

  function openDebug() {
    buildDebugTools();
    try {
      const wrap = document.getElementById('debugCardControls');
      if (wrap) {
        wrap.innerHTML = '';
        ['u_minigun', 'u_htank', 'u_bomber', 'u_carrier', 'b_oil', 't_mine', 't_hedgehog', 'h_medkit'].forEach(cid => {
          const c = GAME_DATA.allById[cid];
          if (!c) return;
          const b = document.createElement('button');
          b.className = 'icon-btn';
          b.textContent = `+1 ${c.name}`;
          b.onclick = () => {
            state.owned[cid] = (state.owned[cid] || 0) + 1;
            if (c.unitClass === 'infantry' && c.defaultWeapon && !state.owned[c.defaultWeapon]) {
              state.owned[c.defaultWeapon] = 1;
            }
            save(); renderBarracks(); renderArmory();
            showToast(`Added +1 ${c.name}`);
          };
          wrap.appendChild(b);
        });
      }
    } catch (err) {
      console.error('Debug modal populate error:', err);
    }
    const modal = document.getElementById('debugModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
    }
  }

  function closeDebug() {
    const modal = document.getElementById('debugModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = '';
    }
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
    try {
    document.getElementById('artPackStandard').innerHTML = Sprites.packSVG('standard');
    document.getElementById('artPackTactical').innerHTML = Sprites.packSVG('tactical');
    document.getElementById('artPackElite').innerHTML = Sprites.packSVG('elite');
    document.getElementById('artPackVictory').innerHTML = Sprites.packSVG('victory');

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.onclick = () => { Sound.click(); switchTab(btn.dataset.tab); };
    });

    bindPillBar('barracksFilterBar', v => { barracksFilter = v; }, renderBarracks);
    GAME_DATA.units.forEach(c => fillGear(c.id));
    showArena();
    bindPillBar('armoryFilterBar', v => { armoryFilter = v; }, renderArmory);

    const sfxSlider = document.getElementById('sfxVolSlider');
    if (sfxSlider) {
      sfxSlider.oninput = (e) => {
        const v = parseInt(e.target.value, 10);
        Sound.setSfxVolume(v / 100);
        document.getElementById('sfxVolLabel').textContent = v + '%';
      };
    }
    const musicSlider = document.getElementById('musicVolSlider');
    if (musicSlider) {
      musicSlider.value = state.musicVol ?? 50;
      document.getElementById('musicVolLabel').textContent = (state.musicVol ?? 50) + '%';
      musicSlider.oninput = (e) => {
        const v = parseInt(e.target.value, 10);
        state.musicVol = v;
        Sound.setMusicVolume(v / 100);
        document.getElementById('musicVolLabel').textContent = v + '%';
        save();
      };
    }
    const vibBtn = document.getElementById('vibToggleBtn');
    if (vibBtn) {
      vibBtn.textContent = `VIBRATION: ${state.vibration ? 'ON' : 'OFF'}`;
      vibBtn.onclick = () => {
        state.vibration = !state.vibration;
        Sound.setVibration(state.vibration);
        vibBtn.textContent = `VIBRATION: ${state.vibration ? 'ON' : 'OFF'}`;
        save();
      };
    }
    const presetSel = document.getElementById('movePresetSelect');
    if (presetSel) {
      presetSel.value = state.movePreset || 'wasd';
      presetSel.onchange = (e) => {
        state.movePreset = e.target.value;
        Engine.setKeybinds(e.target.value === 'arrows' ? { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' } : { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' });
        save();
      };
    }

    const verEl = document.getElementById('versionTrigger');
    if (verEl) {
      verEl.onclick = () => {
        versionClicks++;
        if (versionClicks >= 5) {
          versionClicks = 0;
          openDebug();
        }
      };
    }

    document.getElementById('muteBtn').onclick = (e) => {
      const m = Sound.toggleMute();
      e.target.textContent = m ? 'SFX: OFF' : 'SFX: ON';
    };

    document.getElementById('startBattleBtn').onclick = () => {
      const need = gameMode === 'big' ? 8 : 4;
      if (gameMode === 'big' && modeDeck().length < need) { showToast('Build your 8-card deck in Barracks (Big deck).'); return; }
      if (gameMode === 'standard' && modeDeck().length < need) {
        showToast('Add at least 4 cards to your Battle Deck before starting!');
        return;
      }
      document.body.classList.add('in-battle');
      Engine.start(modeDeck(), getAverageDeckLevel(), GAME_DATA.arenaFor(state.trophies), gameMode);
    };

    const quit = document.createElement('button');
    quit.id = 'retreatBtn';
    quit.className = 'icon-btn';
    quit.textContent = 'RETREAT';
    quit.onclick = () => {
      if (quit.textContent === 'RETREAT') {
        quit.textContent = 'TAP AGAIN TO RETREAT';
        setTimeout(() => { quit.textContent = 'RETREAT'; }, 2500);
      } else { quit.textContent = 'RETREAT'; Engine.retreat(); }
    };
    document.querySelector('.battle-sidebar').appendChild(quit);

    document.getElementById('playAgainBtn').onclick = () => {
      document.body.classList.remove('in-battle');
      showArena();
      document.getElementById('resultOverlay').classList.add('hidden');
      document.getElementById('battleOverlay').classList.remove('hidden');
    };

    initSwipe();
    checkCollectorRewards();
    updateTopBar();
    renderBarracks();
    renderArmory();
    Engine.init();
    showArena();
    } catch (e) {
      console.error('UI init error:', e);
    }
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    getThrowable, openCardModal, closeLoadout, toggleDeckCurrent, upgradeCurrentCard,
    selectTeamSize, openGamemodeModal, closeGamemodeModal, openComingSoon, closeComingSoon,
    openPackModal, flipAllRevealed, closePackModal, craftWithScrap, getGun, toggleOddsBox, openPacks, openPackOdds, battleResult,
    switchTab, exportSave, importSave, resetSave, closeDebug, openChecklistModal, closeChecklistModal, claimChecklistItem, claimFullChecklistBonus, cycleArmorySort,
    computeUnitStats, getEquippedWeapon, getCardLevel,
    addCoins: (n) => { state.coins += n; save(); },
    addScrap: (n) => { state.scrap += n; state.owned.i_scrap = state.scrap; save(); },
    addVictoryPack: (n) => { state.victoryPacks += n; save(); },
    debugGiveCoins: (n) => { state.coins += n; save(); showToast(`+${n} Coins`); },
    debugGiveScrap: (n) => { state.scrap += n; state.owned.i_scrap = state.scrap; save(); showToast(`+${n} Scrap`); },
    debugGiveVictoryPack: (n) => { state.victoryPacks += n; save(); showToast(`+${n} Victory Packs`); },
    debugUnlockAll: () => {
      Object.keys(GAME_DATA.allById).forEach(id => {
        if (!state.owned[id]) state.owned[id] = 1;
      });
      checkCollectorRewards(); save(); renderBarracks(); renderArmory();
      showToast('Unlocked all cards!');
    }
  };
})();
