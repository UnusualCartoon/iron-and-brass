// Core roster, card definitions, and upgrade scaling (+12% per level above Lv.1)
const UPGRADE_STAT_SCALING = 0.12;

const STARTER_CARDS = [
  {
    id: "grenadier",
    name: "Grenadier",
    cost: 3,
    hp: 140,
    atk: 28,
    speed: 62,
    slots: {
      boots: "Iron Treads"
    }
  },
  {
    id: "rifleman",
    name: "Rifleman",
    cost: 2,
    hp: 95,
    atk: 22,
    speed: 74,
    slots: {}
  },
  {
    id: "sapper",
    name: "Sapper",
    cost: 2,
    hp: 85,
    atk: 18,
    speed: 82,
    slots: {}
  }
];

function getScaledStats(baseCard, level) {
  const lvl = Math.max(1, level || 1);
  const multiplier = 1 + (lvl - 1) * UPGRADE_STAT_SCALING;
  return {
    level: lvl,
    hp: Math.round(baseCard.hp * multiplier),
    atk: Math.round(baseCard.atk * multiplier),
    speed: baseCard.speed
  };
}

function getUpgradeCost(level) {
  const lvl = Math.max(1, level || 1);
  return {
    copiesNeeded: 1,
    coinsNeeded: lvl * 25
  };
}
