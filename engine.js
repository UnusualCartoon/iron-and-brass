// Simulation engine with slower energy regen (0.68/s) and upgradeable card levels
const GameEngine = {
  baseRegen: 0.68,
  maxEnergy: 10,
  energy: 10,
  coins: 50,
  wave: 1,
  cardLevels: {},
  cardCopies: {},
  friendlyUnits: [],
  enemyUnits: [],
  lastTime: null,
  spawnTimer: 0,
  onStateChange: null,

  init() {
    this.cardLevels = {};
    this.cardCopies = {};
    STARTER_CARDS.forEach((card) => {
      this.cardLevels[card.id] = 1;
      this.cardCopies[card.id] = 1;
    });
    this.friendlyUnits = [];
    this.enemyUnits = [];
    this.energy = this.maxEnergy;
    this.coins = 50;
    this.wave = 1;
    this.spawnTimer = 2.0;
    this.lastTime = performance.now();
    this.notify();
  },

  notify() {
    if (typeof this.onStateChange === "function") {
      this.onStateChange(this.getSnapshot());
    }
  },

  getSnapshot() {
    return {
      energy: this.energy,
      maxEnergy: this.maxEnergy,
      coins: this.coins,
      wave: this.wave,
      cardLevels: { ...this.cardLevels },
      cardCopies: { ...this.cardCopies },
      friendlyUnits: this.friendlyUnits,
      enemyUnits: this.enemyUnits
    };
  },

  deployCard(cardId) {
    const base = STARTER_CARDS.find((c) => c.id === cardId);
    if (!base) return false;
    if (this.energy < base.cost) {
      SoundFX.error();
      return false;
    }
    this.energy = Math.max(0, this.energy - base.cost);
    const stats = getScaledStats(base, this.cardLevels[cardId] || 1);
    this.friendlyUnits.push({
      id: `${cardId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      cardId: base.id,
      label: base.name.slice(0, 2).toUpperCase(),
      color: "#e3b25a",
      x: 110,
      y: 150 + ((this.friendlyUnits.length * 75) % 270),
      hp: stats.hp,
      maxHp: stats.hp,
      atk: stats.atk,
      speed: stats.speed,
      side: "friendly"
    });
    SoundFX.deploy();
    this.notify();
    return true;
  },

  upgradeCard(cardId) {
    const currentLevel = this.cardLevels[cardId] || 1;
    const copies = this.cardCopies[cardId] || 0;
    const req = getUpgradeCost(currentLevel);
    if (copies < req.copiesNeeded || this.coins < req.coinsNeeded) {
      SoundFX.error();
      return false;
    }
    this.cardCopies[cardId] = copies - req.copiesNeeded;
    this.coins -= req.coinsNeeded;
    this.cardLevels[cardId] = currentLevel + 1;
    SoundFX.upgrade();
    this.notify();
    return true;
  },

  spawnEnemy() {
    const hp = 85 + (this.wave - 1) * 20;
    this.enemyUnits.push({
      id: `enemy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      cardId: "raider",
      label: "EN",
      color: "#c9584c",
      x: 850,
      y: 165 + ((this.enemyUnits.length * 75) % 260),
      hp,
      maxHp: hp,
      atk: 14 + (this.wave - 1) * 3,
      speed: 52,
      side: "enemy"
    });
  },

  step(dt) {
    // Regenerate energy smoothly at baseRegen per second
    if (this.energy < this.maxEnergy) {
      this.energy = Math.min(this.maxEnergy, this.energy + this.baseRegen * dt);
    }

    // Move friendly units right
    for (const u of this.friendlyUnits) {
      const blocker = this.enemyUnits.find(
        (e) => Math.abs(e.x - u.x) < 36 && Math.abs(e.y - u.y) < 28
      );
      if (blocker) {
        blocker.hp -= u.atk * dt;
      } else {
        u.x = Math.min(880, u.x + u.speed * dt);
      }
    }

    // Move enemy units left
    for (const e of this.enemyUnits) {
      const blocker = this.friendlyUnits.find(
        (u) => Math.abs(u.x - e.x) < 36 && Math.abs(u.y - e.y) < 28
      );
      if (blocker) {
        blocker.hp -= e.atk * dt;
      } else {
        e.x = Math.max(70, e.x - e.speed * dt);
      }
    }

    // Remove defeated units and reward coins
    const prevEnemies = this.enemyUnits.length;
    this.enemyUnits = this.enemyUnits.filter((e) => e.hp > 0);
    const defeated = prevEnemies - this.enemyUnits.length;
    if (defeated > 0) {
      this.coins += defeated * 10;
      if (this.coins > 0 && this.coins % 50 === 0) {
        this.wave += 1;
        // Grant a spare card copy on wave advance
        const target = STARTER_CARDS[this.wave % STARTER_CARDS.length];
        this.cardCopies[target.id] = (this.cardCopies[target.id] || 0) + 1;
      }
    }
    this.friendlyUnits = this.friendlyUnits.filter((u) => u.hp > 0);

    // Periodic enemy spawn
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnEnemy();
      this.spawnTimer = 4.2;
    }

    this.notify();
  },

  updateLoop(now) {
    if (this.lastTime == null) this.lastTime = now;
    const dt = Math.min(0.1, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.step(dt);
    requestAnimationFrame((t) => this.updateLoop(t));
  },

  start() {
    this.init();
    requestAnimationFrame((t) => this.updateLoop(t));
  }
};
