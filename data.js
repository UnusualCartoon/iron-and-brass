// data.js — Complete Card Database for IRON & BRASS
const GAME_DATA = {
  weapons: [
    // Handguns
    { id: 'w_m1911', name: 'Colt M1911', type: 'Weapon', weaponType: 'Handgun', rarity: 'common', dmg: 16, rof: 0.9, range: 115 },
    { id: 'w_g17', name: 'Glock 17', type: 'Weapon', weaponType: 'Handgun', rarity: 'common', dmg: 14, rof: 0.72, range: 110 },
    { id: 'w_g19', name: 'Glock 19', type: 'Weapon', weaponType: 'Handgun', rarity: 'common', dmg: 13, rof: 0.68, range: 108 },
    { id: 'w_p08', name: 'Luger P08', type: 'Weapon', weaponType: 'Handgun', rarity: 'rare', dmg: 19, rof: 0.85, range: 120 },
    { id: 'w_m29', name: 'S&W Model 29', type: 'Weapon', weaponType: 'Handgun', rarity: 'rare', dmg: 30, rof: 1.25, range: 125 },
    // Rifles
    { id: 'w_ar15', name: 'AR-15', type: 'Weapon', weaponType: 'Rifle', rarity: 'common', dmg: 18, rof: 0.58, range: 150 },
    { id: 'w_ak47', name: 'AK-47', type: 'Weapon', weaponType: 'Rifle', rarity: 'common', dmg: 22, rof: 0.72, range: 145 },
    { id: 'w_scarl', name: 'SCAR-L Carbine', type: 'Weapon', weaponType: 'Rifle', rarity: 'rare', dmg: 21, rof: 0.54, range: 155 },
    { id: 'w_scarh', name: 'SCAR-H Battle Rifle', type: 'Weapon', weaponType: 'Rifle', rarity: 'epic', dmg: 30, rof: 0.68, range: 165 },
    { id: 'w_garand', name: 'M1 Garand', type: 'Weapon', weaponType: 'Rifle', rarity: 'rare', dmg: 34, rof: 0.92, range: 170 },
    { id: 'w_m1a1', name: 'M1A1 Carbine', type: 'Weapon', weaponType: 'Rifle', rarity: 'common', dmg: 17, rof: 0.55, range: 145 },
    // SMGs
    { id: 'w_thompson', name: 'Thompson SMG', type: 'Weapon', weaponType: 'SMG', rarity: 'common', dmg: 11, rof: 0.3, range: 110 },
    { id: 'w_mp5', name: 'HK MP5', type: 'Weapon', weaponType: 'SMG', rarity: 'rare', dmg: 12, rof: 0.28, range: 115 },
    { id: 'w_p90', name: 'FN P90', type: 'Weapon', weaponType: 'SMG', rarity: 'epic', dmg: 13, rof: 0.22, range: 120 },
    { id: 'w_mp40', name: 'MP 40', type: 'Weapon', weaponType: 'SMG', rarity: 'common', dmg: 12, rof: 0.34, range: 110 },
    // Shotguns
    { id: 'w_r870', name: 'Remington 870', type: 'Weapon', weaponType: 'Shotgun', rarity: 'common', dmg: 38, rof: 1.2, range: 85, splash: 22 },
    { id: 'w_sawed', name: 'Sawed-Off Shotgun', type: 'Weapon', weaponType: 'Shotgun', rarity: 'rare', dmg: 48, rof: 1.15, range: 65, splash: 30 },
    { id: 'w_m1897', name: 'Winchester 1897', type: 'Weapon', weaponType: 'Shotgun', rarity: 'rare', dmg: 40, rof: 1.0, range: 88, splash: 22 },
    // LMGs
    { id: 'w_m249', name: 'M249 SAW', type: 'Weapon', weaponType: 'LMG', rarity: 'rare', dmg: 15, rof: 0.24, range: 150 },
    { id: 'w_lewis', name: 'Lewis Gun', type: 'Weapon', weaponType: 'LMG', rarity: 'common', dmg: 17, rof: 0.34, range: 145 },
    // Machine Guns
    { id: 'w_m2', name: 'M2 Browning', type: 'Weapon', weaponType: 'Machine Gun', rarity: 'epic', dmg: 26, rof: 0.28, range: 165 },
    { id: 'w_mg42', name: 'MG-42', type: 'Weapon', weaponType: 'Machine Gun', rarity: 'epic', dmg: 18, rof: 0.16, range: 155 },
    { id: 'w_minigun', name: 'M134 Minigun', type: 'Weapon', weaponType: 'Machine Gun', rarity: 'legendary', dmg: 20, rof: 0.1, range: 155 },
    // Snipers
    { id: 'w_m40', name: 'M40', type: 'Weapon', weaponType: 'Sniper Rifle', rarity: 'rare', dmg: 78, rof: 1.85, range: 245 },
    { id: 'w_awm', name: 'AWM Sniper Rifle', type: 'Weapon', weaponType: 'Sniper Rifle', rarity: 'epic', dmg: 105, rof: 2.0, range: 270 },
    { id: 'w_m82', name: 'Barrett M82', type: 'Weapon', weaponType: 'Sniper Rifle', rarity: 'legendary', dmg: 140, rof: 2.15, range: 285 },
    // DMRs
    { id: 'w_svd', name: 'SVD Dragunov', type: 'Weapon', weaponType: 'DMR', rarity: 'rare', dmg: 44, rof: 0.95, range: 205 },
    { id: 'w_m110', name: 'M110 SASS', type: 'Weapon', weaponType: 'DMR', rarity: 'epic', dmg: 52, rof: 0.88, range: 215 },
    // Explosives
    { id: 'w_rpg7', name: 'RPG-7', type: 'Weapon', weaponType: 'Explosive', rarity: 'rare', dmg: 90, rof: 2.1, range: 170, splash: 42, isExplosive: true },
    { id: 'w_m79', name: 'M79 Grenade Launcher', type: 'Weapon', weaponType: 'Explosive', rarity: 'common', dmg: 58, rof: 1.75, range: 155, splash: 38 }
  ],

  armor: [
    { id: 'a_h1', name: 'Field Cap', type: 'Armor', slot: 'helmet', rarity: 'common', hp: 20, def: 2, range: 10 },
    { id: 'a_h2', name: 'Steel Pot Helmet', type: 'Armor', slot: 'helmet', rarity: 'common', hp: 50, def: 5, range: 0 },
    { id: 'a_h3', name: 'Kevlar Tactical Helm', type: 'Armor', slot: 'helmet', rarity: 'rare', hp: 75, def: 8, range: 8 },
    { id: 'a_h4', name: 'Ballistic Visor Helm', type: 'Armor', slot: 'helmet', rarity: 'epic', hp: 110, def: 12, range: 15 },
    { id: 'a_v1', name: 'Leather Harness', type: 'Armor', slot: 'vest', rarity: 'common', hp: 35, def: 3, speed: 6 },
    { id: 'a_v2', name: 'Kevlar Vest', type: 'Armor', slot: 'vest', rarity: 'common', hp: 85, def: 7, speed: 0 },
    { id: 'a_v3', name: 'Plated Flak Jacket', type: 'Armor', slot: 'vest', rarity: 'rare', hp: 140, def: 12, speed: -4 },
    { id: 'a_v4', name: 'Ceramic Heavy Plate', type: 'Armor', slot: 'vest', rarity: 'epic', hp: 210, def: 18, speed: -8 },
    { id: 'a_b1', name: 'Canvas Boots', type: 'Armor', slot: 'boots', rarity: 'common', hp: 10, speed: 8 },
    { id: 'a_b2', name: 'Combat Treads', type: 'Armor', slot: 'boots', rarity: 'rare', hp: 30, def: 3, speed: 12 },
    { id: 'a_b3', name: 'Sprinter Greaves', type: 'Armor', slot: 'boots', rarity: 'epic', hp: 40, speed: 20 },
    { id: 'a_s1', name: 'Riot Shield', type: 'Armor', slot: 'shield', rarity: 'rare', hp: 120, def: 10, speed: -8 },
    { id: 'a_s2', name: 'Ballistic Tower Shield', type: 'Armor', slot: 'shield', rarity: 'epic', hp: 220, def: 18, speed: -12 }
  ],

  vehicleParts: [
    { id: 'vp_b1', name: '75mm Smooth Barrel', type: 'Vehicle Part', slot: 'barrel', rarity: 'common', dmg: 18, range: 15 },
    { id: 'vp_b2', name: '120mm Rifled Barrel', type: 'Vehicle Part', slot: 'barrel', rarity: 'epic', dmg: 42, range: 35 },
    { id: 'vp_b3', name: 'Twin Autocannon Pod', type: 'Vehicle Part', slot: 'barrel', rarity: 'rare', dmg: 28, rof: -0.15 },
    { id: 'vp_sh1', name: 'HE Frag Shells', type: 'Vehicle Part', slot: 'shells', rarity: 'common', dmg: 14, splash: 22 },
    { id: 'vp_sh2', name: 'AP Sabot Shells', type: 'Vehicle Part', slot: 'shells', rarity: 'rare', dmg: 34 },
    { id: 'vp_s1', name: 'Thermal Rangefinder', type: 'Vehicle Part', slot: 'sight', rarity: 'rare', range: 40, dmg: 8 },
    { id: 'vp_s2', name: 'Radar Fire Control', type: 'Vehicle Part', slot: 'sight', rarity: 'epic', range: 55, dmg: 16 },
    { id: 'vp_m1', name: 'Reinforced Gun Mount', type: 'Vehicle Part', slot: 'mount', rarity: 'common', hp: 90, def: 6 },
    { id: 'vp_t1', name: 'All-Terrain Treads', type: 'Vehicle Part', slot: 'treads', rarity: 'common', speed: 12, hp: 60 },
    { id: 'vp_p1', name: 'Reactive Steel Plating', type: 'Vehicle Part', slot: 'plating', rarity: 'epic', hp: 260, def: 16 }
  ],

  heals: [
    { id: 'h_band', name: 'Field Bandage', type: 'Heal', cost: 2, rarity: 'common', heal: 140, radius: 58, target: 'infantry' },
    { id: 'h_medkit', name: 'Medkit', type: 'Heal', cost: 3, rarity: 'common', heal: 260, radius: 75, target: 'infantry' },
    { id: 'h_stim', name: 'Combat Stim Pack', type: 'Heal', cost: 3, rarity: 'rare', heal: 180, radius: 70, target: 'infantry' },
    { id: 'h_trauma', name: 'Trauma Kit', type: 'Heal', cost: 4, rarity: 'epic', heal: 420, radius: 85, target: 'all' },
    { id: 'h_wrench', name: 'Repair Wrench', type: 'Heal', cost: 2, rarity: 'common', heal: 220, radius: 65, target: 'vehicle' },
    { id: 'h_weld', name: 'Welding Repair Kit', type: 'Heal', cost: 4, rarity: 'rare', heal: 450, radius: 80, target: 'vehicle' }
  ],

  manuals: [
    { id: 'm_missile', name: 'Precision Missile', type: 'Manual', cost: 3, rarity: 'rare', dmg: 210, radius: 48 },
    { id: 'm_airstrike', name: 'Airstrike Run', type: 'Manual', cost: 5, rarity: 'epic', dmg: 290, radius: 88 },
    { id: 'm_arty', name: 'Artillery Barrage', type: 'Manual', cost: 4, rarity: 'rare', dmg: 180, radius: 92 },
    { id: 'm_smoke', name: 'Tactical Flare', type: 'Manual', cost: 2, rarity: 'common', dmg: 90, radius: 70 }
  ],

  traps: [
    { id: 't_mine', name: 'AP Land Mine', type: 'Trap', cost: 2, rarity: 'common', hp: 60, dmg: 135, radius: 42, armorPen: 0.4, splash: 42 },
    { id: 't_hedgehog', name: 'Anti-Tank Hedgehog', type: 'Trap', cost: 2, rarity: 'rare', hp: 520, dmg: 25, radius: 26, blockVehicle: true }
  ],
  buildings: [
    { id: 'b_oil', name: 'Oil Rig', type: 'Building', cost: 3, rarity: 'rare', hp: 360, regenBoost: 0.15, range: 0, dmg: 0, rof: 9 },
    { id: 'b_mgnest', name: 'MG Nest', type: 'Building', cost: 3, rarity: 'common', hp: 420, dmg: 18, rof: 0.32, range: 155 },
    { id: 'b_turret', name: 'Auto Turret', type: 'Building', cost: 4, rarity: 'rare', hp: 500, dmg: 34, rof: 0.55, range: 175 },
    { id: 'b_sniper', name: 'Sniper Tower', type: 'Building', cost: 4, rarity: 'epic', hp: 440, dmg: 92, rof: 1.8, range: 260, isSniper: true },
    { id: 'b_trench', name: 'Sandbag Trench', type: 'Building', cost: 2, rarity: 'common', hp: 650, dmg: 0, rof: 9, range: 0 }
  ],

  items: [
    { id: 'i_scrap', name: 'Scrap Metal', type: 'Item', rarity: 'common', desc: 'Dropped by destroyed vehicles. Spend 10 in Armory to forge a random part.' },
    { id: 'i_blueprint', name: 'Tactical Blueprint', type: 'Item', rarity: 'rare', desc: 'Reserved for upcoming unit crafting & upgrades.' }
  ],

  units: [
    {
      id: 'u_rifleman', name: 'Rifleman', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 3, rarity: 'common', baseHp: 210, baseSpeed: 48, count: 1,
      allowedWeaponTypes: ['Rifle'], defaultWeapon: 'w_ar15',
      slots: ['weapon', 'helmet', 'vest', 'boots']
    },
    {
      id: 'u_grenadier', name: 'Grenadier', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 5, rarity: 'common', baseHp: 240, baseSpeed: 42, count: 1,
      allowedWeaponTypes: ['Explosive'], defaultWeapon: 'w_m79',
      slots: ['weapon', 'helmet', 'vest', 'boots']
    },
    {
      id: 'u_shotgunner', name: 'Shotgunner', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 3, rarity: 'common', baseHp: 260, baseSpeed: 50, count: 1,
      allowedWeaponTypes: ['Shotgun'], defaultWeapon: 'w_r870',
      slots: ['weapon', 'helmet', 'vest', 'boots', 'shield']
    },
    {
      id: 'u_pistolier', name: 'Scout', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 2, rarity: 'common', baseHp: 145, baseSpeed: 64, count: 2,
      allowedWeaponTypes: ['Handgun'], defaultWeapon: 'w_m1911',
      slots: ['weapon', 'helmet', 'vest', 'boots']
    },
    {
      id: 'u_smg', name: 'SMG Trooper', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 3, rarity: 'rare', baseHp: 225, baseSpeed: 58, count: 1,
      allowedWeaponTypes: ['SMG'], defaultWeapon: 'w_mp5',
      slots: ['weapon', 'helmet', 'vest', 'boots']
    },
    {
      id: 'u_sniper', name: 'Sniper', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 4, rarity: 'rare', baseHp: 155, baseSpeed: 40, count: 1,
      allowedWeaponTypes: ['Sniper Rifle'], defaultWeapon: 'w_m40',
      slots: ['weapon', 'helmet', 'vest', 'boots']
    },
    {
      id: 'u_dmr', name: 'DMR Marksman', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 4, rarity: 'rare', baseHp: 190, baseSpeed: 44, count: 1,
      allowedWeaponTypes: ['DMR'], defaultWeapon: 'w_svd',
      slots: ['weapon', 'helmet', 'vest', 'boots']
    },
    {
      id: 'u_lmg', name: 'LMG', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 4, rarity: 'rare', baseHp: 280, baseSpeed: 40, count: 1,
      allowedWeaponTypes: ['LMG'], defaultWeapon: 'w_m249',
      slots: ['weapon', 'helmet', 'vest', 'boots']
    },
    {
      id: 'u_mg', name: 'Machine Gunner', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 5, rarity: 'epic', baseHp: 340, baseSpeed: 36, count: 1,
      allowedWeaponTypes: ['Machine Gun'], bannedWeapons: ['w_minigun'], defaultWeapon: 'w_mg42',
      slots: ['weapon', 'helmet', 'vest', 'boots', 'shield']
    },
    {
      id: 'u_minigun', name: 'Minigunner', type: 'Unit', unitClass: 'infantry', moveType: 'ground',
      cost: 6, rarity: 'legendary', baseHp: 520, baseSpeed: 32, count: 1,
      allowedWeaponTypes: ['Machine Gun'], onlyWeapons: ['w_minigun'], defaultWeapon: 'w_minigun',
      slots: ['weapon', 'helmet', 'vest', 'boots']
    },
    {
      id: 'u_ltank', name: 'Light Tank', type: 'Unit', unitClass: 'vehicle', moveType: 'ground',
      cost: 4, rarity: 'common', baseHp: 560, baseSpeed: 46, baseDmg: 42, baseRof: 1.25, baseRange: 150, splash: 18, isExplosive: true,
      slots: ['barrel', 'shells', 'treads', 'plating']
    },
    {
      id: 'u_htank', name: 'Heavy Tank', type: 'Unit', unitClass: 'vehicle', moveType: 'ground',
      cost: 6, rarity: 'epic', baseHp: 980, baseSpeed: 30, baseDmg: 82, baseRof: 1.75, baseRange: 165, splash: 26, isExplosive: true,
      slots: ['barrel', 'shells', 'sight', 'treads', 'plating']
    },
    {
      id: 'u_sub', name: 'Attack Submarine', type: 'Unit', unitClass: 'vehicle', moveType: 'water',
      cost: 4, rarity: 'rare', baseHp: 460, baseSpeed: 42, baseDmg: 58, baseRof: 1.5, baseRange: 165,
      slots: ['shells', 'sight', 'plating']
    },
    {
      id: 'u_warship', name: 'Warship', type: 'Unit', unitClass: 'vehicle', moveType: 'water',
      cost: 5, rarity: 'epic', baseHp: 780, baseSpeed: 36, baseDmg: 64, baseRof: 1.35, baseRange: 215, splash: 24,
      slots: ['barrel', 'shells', 'sight', 'plating']
    },
    {
      id: 'u_carrier', name: 'Aircraft Carrier', type: 'Unit', unitClass: 'vehicle', moveType: 'water',
      cost: 7, rarity: 'legendary', baseHp: 1150, baseSpeed: 22, baseDmg: 30, baseRof: 1.8, baseRange: 200, isCarrier: true,
      slots: ['sight', 'mount', 'plating']
    },
    {
      id: 'u_heli', name: 'Attack Heli', type: 'Unit', unitClass: 'vehicle', moveType: 'air',
      cost: 5, rarity: 'epic', baseHp: 440, baseSpeed: 58, baseDmg: 42, baseRof: 0.75, baseRange: 155,
      slots: ['barrel', 'sight', 'mount']
    },
    {
      id: 'u_jet', name: 'Fighter Jet', type: 'Unit', unitClass: 'vehicle', moveType: 'air',
      cost: 4, rarity: 'epic', baseHp: 320, baseSpeed: 88, baseDmg: 52, baseRof: 0.7, baseRange: 175,
      slots: ['barrel', 'sight']
    },
    {
      id: 'u_bomber', name: 'Heavy Bomber', type: 'Unit', unitClass: 'vehicle', moveType: 'air',
      cost: 6, rarity: 'legendary', baseHp: 560, baseSpeed: 54, baseDmg: 120, baseRof: 1.4, baseRange: 110, splash: 54,
      slots: ['shells', 'sight', 'plating']
    },
    {
      id: 'u_kamikaze', name: 'Suicide Drone', type: 'Unit', unitClass: 'vehicle', moveType: 'air',
      cost: 3, rarity: 'rare', baseHp: 90, baseSpeed: 110, baseDmg: 190, baseRof: 1, baseRange: 20, splash: 40, kamikaze: true,
      slots: ['sight', 'mount']
    },
    {
      id: 'u_drone', name: 'Recon Drone', type: 'Unit', unitClass: 'vehicle', moveType: 'air',
      cost: 2, rarity: 'rare', baseHp: 140, baseSpeed: 76, baseDmg: 18, baseRof: 0.48, baseRange: 135,
      slots: ['sight', 'mount']
    }
  ]
};

GAME_DATA.allById = {};
[
  ...GAME_DATA.weapons, ...GAME_DATA.armor, ...GAME_DATA.vehicleParts,
  ...GAME_DATA.heals, ...GAME_DATA.manuals, ...GAME_DATA.buildings,
  ...GAME_DATA.items, ...GAME_DATA.traps, ...GAME_DATA.units
].forEach(c => { GAME_DATA.allById[c.id] = c; });

GAME_DATA.packPools = {
  standard: [
    ...GAME_DATA.weapons.filter(c => c.rarity === 'common' || c.rarity === 'rare'),
    ...GAME_DATA.armor.filter(c => c.rarity === 'common'),
    ...GAME_DATA.heals.filter(c => c.rarity === 'common'),
    ...GAME_DATA.vehicleParts.filter(c => c.rarity === 'common'),
    ...GAME_DATA.units.filter(c => c.rarity === 'common'),
    ...GAME_DATA.buildings.filter(c => c.rarity === 'common')
  ],
  tactical: [
    ...GAME_DATA.weapons, ...GAME_DATA.armor, ...GAME_DATA.vehicleParts,
    ...GAME_DATA.heals, ...GAME_DATA.manuals, ...GAME_DATA.buildings,
    ...GAME_DATA.units
  ],
  elite: [
    ...GAME_DATA.weapons.filter(c => c.rarity !== 'common'),
    ...GAME_DATA.armor.filter(c => c.rarity !== 'common'),
    ...GAME_DATA.vehicleParts.filter(c => c.rarity !== 'common'),
    ...GAME_DATA.manuals, ...GAME_DATA.buildings,
    ...GAME_DATA.units.filter(c => c.rarity !== 'common'),
    ...GAME_DATA.traps.filter(c => c.rarity !== 'common')
  ],
  trapsAll: GAME_DATA.traps
};

GAME_DATA.rarityWeight = function(card) {
  const baseW = card.rarity === 'legendary' ? 6 : card.rarity === 'epic' ? 18 : card.rarity === 'rare' ? 38 : 75;
  const highDmgPenalty = (card.dmg || card.baseDmg || 0) >= 95 ? 0.75 : 1.0;
  const specialPenalty = GAME_DATA.boosted?.has(card.id) ? 3 : 1.0;
  const luck = card.rarity === 'common' ? 1 : 1 + 0.15 * (GAME_DATA.luck || 0);
  return Math.max(2, Math.round(baseW * highDmgPenalty * specialPenalty * luck));
};

GAME_DATA.pickWeightedCard = function(pool) {
  const total = pool.reduce((sum, c) => sum + GAME_DATA.rarityWeight(c), 0);
  let r = Math.random() * total;
  for (const c of pool) {
    r -= GAME_DATA.rarityWeight(c);
    if (r <= 0) return c;
  }
  return pool[pool.length - 1];
};


// ---- Pack odds (percent per card) ----
GAME_DATA.cardGroup = c => c.type === 'Unit' ? (c.unitClass === 'infantry' ? 'Infantry' : 'Vehicles')
  : ({ Weapon: 'Weapons', Armor: 'Armor', 'Vehicle Part': 'Vehicle parts', Heal: 'Heals', Building: 'Buildings', Manual: 'Strikes', Trap: 'Traps', Throwable: 'Throwables' })[c.type] || c.type;

// Fits card weights so both the rarity and the card type percentages come out as set
GAME_DATA.distribution = function(pool, rarity, types) {
  const rows = pool.filter(c => rarity[c.rarity] > 0 && (!types || types[GAME_DATA.cardGroup(c)] > 0))
    .map(c => ({ c, p: GAME_DATA.rarityWeight(c) }));
  const fit = (key, target) => {
    const sum = {};
    rows.forEach(r => { sum[key(r.c)] = (sum[key(r.c)] || 0) + r.p; });
    const all = Object.keys(sum).reduce((n, k) => n + target[k], 0);
    rows.forEach(r => { r.p *= target[key(r.c)] / all / sum[key(r.c)]; });
  };
  for (let i = 0; i < (types ? 300 : 1); i++) {
    if (types) fit(GAME_DATA.cardGroup, types);
    fit(c => c.rarity, rarity);
  }
  return rows;
};

// One distribution per card in the pack
GAME_DATA.packSlots = function(tier) {
  const G = GAME_DATA, R = (common, rare, epic, legendary) => {
    // Trophy luck: up to 15% of the common share moves to better rarities
    const moved = common * 0.15 * (G.luck || 0), up = 1 + moved / (rare + epic + legendary);
    return { common: common - moved, rare: rare * up, epic: epic * up, legendary: legendary * up };
  };
  const all = [...G.weapons, ...G.armor, ...G.vehicleParts, ...G.heals, ...G.manuals, ...G.buildings, ...G.traps, ...G.units, ...G.throwables];
  if (tier === 'standard') return Array(5).fill(G.distribution(all, R(82.5, 14.5, 3, 0),
    { Weapons: 50, Armor: 12, Throwables: 3, 'Vehicle parts': 12, Infantry: 10, Vehicles: 3, Heals: 4, Buildings: 6 }));
  if (tier === 'tactical') return Array(5).fill(G.distribution(all, R(60.7, 30, 8, 1.3),
    { Infantry: 28, Vehicles: 12, Weapons: 12, Throwables: 4, Armor: 7, 'Vehicle parts': 5, Heals: 12, Traps: 9, Buildings: 7, Strikes: 4 }));
  if (tier === 'elite') return Array(5).fill(G.distribution(G.packPools.elite, R(13, 61.9, 22.1, 3)));
  const v = R(65.3, 25.5, 8, 1.2);
  const troop = G.distribution(G.units, v), filler = G.distribution(all, v);
  const bonus = G.distribution([...G.units, ...G.buildings, ...G.manuals], v);
  const second = [...bonus.map(r => ({ c: r.c, p: r.p * 0.6 })), ...filler.map(r => ({ c: r.c, p: r.p * 0.4 }))];
  return [troop, second, filler, filler];
};

GAME_DATA.rollPack = tier => GAME_DATA.packSlots(tier).map(rows => {
  let n = Math.random() * rows.reduce((s, r) => s + r.p, 0);
  return (rows.find(r => (n -= r.p) <= 0) || rows[rows.length - 1]).c;
});

// ---- Arenas: regen is the enemy's energy income compared with yours ----
GAME_DATA.arenas = [
  { name: 'Training Yard', at: 0, level: 1, regen: 1.1, rarities: ['common'] },
  { name: 'Frozen Pass', at: 90, level: 2, regen: 1.2, rarities: ['common', 'rare'] },
  { name: 'Desert Trenches', at: 240, level: 3, regen: 1.3, rarities: ['common', 'rare', 'epic'] },
  { name: 'Brass Citadel', at: 450, level: 5, regen: 1.4, rarities: ['common', 'rare', 'epic', 'legendary'] },
  { name: 'Warlord’s Front', at: 720, level: 7, regen: 1.55, rarities: ['rare', 'epic', 'legendary'] }
];
GAME_DATA.arenaFor = trophies => GAME_DATA.arenas.filter(a => (trophies || 0) >= a.at).length - 1;

// ---- Throwables (Grenadier gear) ----
GAME_DATA.throwables = [
  { id: 'th_frag', name: 'Frag Grenade', rarity: 'common', kind: 'frag', dmg: 70, radius: 60, range: 140, desc: 'Wide blast. Strong against infantry, weak against vehicles and buildings.' },
  { id: 'th_molotov', name: 'Molotov', rarity: 'rare', kind: 'molotov', dmg: 24, radius: 50, range: 130, desc: 'Leaves fire for 4 seconds that burns ground troops.' },
  { id: 'th_stick', name: 'Stick Grenade', rarity: 'rare', kind: 'stick', dmg: 105, radius: 44, range: 180, desc: 'Thrown farther and hits harder, with a smaller blast.' },
  { id: 'th_flash', name: 'Flashbang', rarity: 'epic', kind: 'flash', dmg: 0, radius: 65, range: 140, desc: 'Stuns troops. Each level adds 0.2 seconds.' }
];
GAME_DATA.throwables.forEach(t => { t.type = 'Throwable'; GAME_DATA.allById[t.id] = t; });
GAME_DATA.packPools.elite.push(...GAME_DATA.throwables.filter(t => t.rarity !== 'common'));

// ---- v0.13 units and gear ----
(() => {
  const G = GAME_DATA, add = (list, type, items) => items.forEach(i => { const c = { type, ...i }; list.push(c); G.allById[c.id] = c; if (G.packPools.elite && c.rarity !== 'common') G.packPools.elite.push(c); });
  const kit = ['helmet', 'vest', 'boots'], gun = { unitClass: 'infantry', moveType: 'ground', slots: kit };
  add(G.units, 'Unit', [
    { id: 'u_medic', name: 'Combat Medic', rarity: 'rare', cost: 3, baseHp: 420, baseSpeed: 46, baseDmg: 14, baseRof: 0.7, baseRange: 100, heals: 'infantry', ...gun },
    { id: 'u_engineer', name: 'Engineer', rarity: 'rare', cost: 3, baseHp: 460, baseSpeed: 42, baseDmg: 14, baseRof: 0.7, baseRange: 100, heals: 'machines', ...gun },
    { id: 'u_flamer', name: 'Flamethrower', rarity: 'epic', cost: 4, baseHp: 720, baseSpeed: 42, baseDmg: 30, baseRof: 0.18, baseRange: 72, weaponType: 'Flamethrower', ...gun },
    { id: 'u_mortar', name: 'Mortar Team', rarity: 'epic', cost: 4, baseHp: 380, baseSpeed: 28, baseDmg: 110, baseRof: 2.8, baseRange: 230, splash: 45, weaponType: 'Mortar', ...gun },
    { id: 'u_para', name: 'Paratroopers', rarity: 'epic', cost: 5, count: 3, baseHp: 330, baseSpeed: 46, baseDmg: 20, baseRof: 0.3, baseRange: 120, drop: true, ...gun, slots: ['weapon', ...kit], allowedWeaponTypes: ['SMG'], defaultWeapon: 'w_mp5' },
    { id: 'u_aatruck', name: 'Anti-Air Truck', rarity: 'rare', cost: 4, unitClass: 'vehicle', moveType: 'ground', baseHp: 520, baseSpeed: 44, baseDmg: 18, baseRof: 0.16, baseRange: 190, weaponType: 'Machine Gun', slots: ['treads', 'plating'] }
  ]);
  G.units.forEach(u => { if (u.unitClass === 'vehicle') u.slots.push('utility'); else if (!u.slots.includes('attachment')) u.slots = [...u.slots, 'attachment']; });
  add(G.armor, 'Armor', [
    { id: 'a_at1', name: 'Suppressor', slot: 'attachment', rarity: 'rare', perk: 'quiet', desc: 'Enemies must get close before they can shoot this soldier.' },
    { id: 'a_at2', name: 'Extended Magazine', slot: 'attachment', rarity: 'rare', rofMult: 0.8, desc: 'Fires 25% faster.' },
    { id: 'a_h5', name: 'Gas Mask', slot: 'helmet', rarity: 'epic', hp: 30, def: 3, perk: 'mask', desc: 'Sees through smoke, ignores stuns and resists fire.' }
  ]);
  add(G.vehicleParts, 'Vehicle Part', [
    { id: 'vp_u1', name: 'Flare Dispenser', slot: 'utility', rarity: 'epic', perk: 'flare', desc: 'Dodges one explosive or anti-air hit every 6 seconds.' },
    { id: 'vp_u2', name: 'Auto-Repair Kit', slot: 'utility', rarity: 'rare', perk: 'repair', desc: 'Repairs itself after 3 seconds without being hit.' },
    { id: 'vp_u3', name: 'Dozer Blade', slot: 'utility', rarity: 'rare', def: 12, perk: 'dozer', desc: 'Crushes mines and hedgehogs, with extra armor.' },
    { id: 'vp_u4', name: 'Smoke Launcher', slot: 'utility', rarity: 'rare', perk: 'smoker', desc: 'Drops one smoke screen at half health.' }
  ]);
  add(G.throwables, 'Throwable', [{ id: 'th_smoke', name: 'Smoke Grenade', rarity: 'rare', kind: 'smoke', dmg: 0, radius: 60, range: 150, desc: 'Smoke stops troops aiming into it.' }]);
})();

// ---- v0.13.1 balance ----
Object.assign(GAME_DATA.allById.u_para, { rarity: 'legendary' });
Object.assign(GAME_DATA.allById.u_heli, { weaponType: 'Machine Gun', baseDmg: 17, baseRof: 0.26 });
Object.assign(GAME_DATA.allById.u_drone, { weaponType: 'Rifle' });

// ---- v0.14 support weapons and tools ----
(() => {
  const G = GAME_DATA, add = (list, type, rows, keys, extra) => rows.forEach(r => {
    const c = { type, ...extra }; keys.forEach((k, i) => { c[k] = r[i]; }); list.push(c); G.allById[c.id] = c;
    if (c.rarity !== 'common') G.packPools.elite.push(c);
  });
  const w = ['id', 'name', 'rarity', 'weaponType', 'dmg', 'rof', 'range', 'splash'];
  add(G.weapons, 'Weapon', [
    ['w_fl1', 'M2 Flamethrower', 'common', 'Flamethrower', 30, 0.18, 72, 0], ['w_fl2', 'Pressure Jet', 'rare', 'Flamethrower', 26, 0.17, 105, 0], ['w_fl3', 'Napalm Thrower', 'epic', 'Flamethrower', 58, 0.28, 80, 0],
    ['w_mo1', '60mm Light Mortar', 'common', 'Mortar', 80, 2.0, 200, 38], ['w_mo2', '81mm Mortar', 'rare', 'Mortar', 125, 2.8, 230, 48], ['w_mo3', '120mm Heavy Mortar', 'epic', 'Mortar', 200, 4.0, 250, 66]
  ], w);
  const h = ['id', 'name', 'rarity', 'slot', 'healRate', 'healRadius'];
  add(G.armor, 'Armor', [
    ['g_med1', 'Med Bag', 'common', 'heal', 40, 75], ['g_med2', 'Injector Gun', 'rare', 'heal', 70, 60], ['g_med3', 'Field Hospital Kit', 'epic', 'heal', 34, 130],
    ['g_tool1', 'Wrench Set', 'common', 'tool', 55, 75], ['g_tool2', 'Arc Welder', 'rare', 'tool', 90, 55], ['g_tool3', 'Repair Drone Pack', 'epic', 'tool', 45, 130]
  ], h);
  const U = G.allById, kit = ['helmet', 'vest', 'boots', 'attachment'];
  [['u_flamer', 'Flamethrower', 'w_fl1'], ['u_mortar', 'Mortar', 'w_mo1']].forEach(([id, type, gun]) => {
    delete U[id].weaponType; Object.assign(U[id], { slots: ['weapon', ...kit], allowedWeaponTypes: [type], defaultWeapon: gun });
  });
  [['u_medic', 'heal', 'g_med1'], ['u_engineer', 'tool', 'g_tool1']].forEach(([id, slot, item]) =>
    Object.assign(U[id], { slots: ['weapon', slot, ...kit], allowedWeaponTypes: ['Handgun'], defaultWeapon: 'w_m1911', defaultGear: [slot, item] }));
  U.u_para.allowedWeaponTypes = ['SMG', 'Rifle'];
  G.arenas.forEach((a, i) => { a.regen = [1.05, 1.1, 1.15, 1.25, 1.4][i]; });
})();
