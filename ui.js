// UI controller handling continuous energy grey-out updates, toast banner, and upgrades
const GameUI = {
  toastTimer: null,

  showToast(message, durationMs = 2400) {
    const banner = document.getElementById("toast-banner");
    if (!banner) return;
    banner.textContent = message;
    banner.classList.remove("hidden");
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      banner.classList.add("hidden");
    }, durationMs);
  },

  updateAbilityGreyOut(currentEnergy) {
    const cards = document.querySelectorAll(".card-btn[data-cost]");
    cards.forEach((btn) => {
      const cost = Number(btn.getAttribute("data-cost") || 0);
      const affordable = currentEnergy >= cost;
      btn.disabled = !affordable;
      btn.classList.toggle("unaffordable", !affordable);
    });
  },

  renderCards(state) {
    const hand = document.getElementById("card-hand");
    if (!hand) return;
    hand.innerHTML = "";

    STARTER_CARDS.forEach((card) => {
      const lvl = state.cardLevels[card.id] || 1;
      const stats = getScaledStats(card, lvl);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card-btn";
      btn.setAttribute("data-card-id", card.id);
      btn.setAttribute("data-cost", String(card.cost));
      btn.innerHTML = `
        <div class="card-title">${card.name} (Lv.${lvl})</div>
        <div class="card-meta">Cost: ${card.cost} Energy | ATK ${stats.atk} | HP ${stats.hp}</div>
      `;
      btn.addEventListener("click", () => {
        const ok = GameEngine.deployCard(card.id);
        if (!ok) {
          this.showToast(`Not enough energy for ${card.name} (need ${card.cost}).`);
        }
      });
      hand.appendChild(btn);
    });

    this.updateAbilityGreyOut(state.energy);
  },

  renderRoster(state) {
    const roster = document.getElementById("roster-list");
    if (!roster) return;
    roster.innerHTML = "";

    STARTER_CARDS.forEach((card) => {
      const lvl = state.cardLevels[card.id] || 1;
      const copies = state.cardCopies[card.id] || 0;
      const req = getUpgradeCost(lvl);
      const canUpgrade = copies >= req.copiesNeeded && state.coins >= req.coinsNeeded;

      const row = document.createElement("div");
      row.className = "roster-row";

      const info = document.createElement("div");
      const slotNote = card.slots && card.slots.boots ? ` [${card.slots.boots}]` : "";
      info.textContent = `${card.name}${slotNote} — Lv.${lvl} (Copies: ${copies})`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "upgrade-btn";
      btn.textContent = `Up (${req.coinsNeeded}c)`;
      btn.disabled = !canUpgrade;
      btn.addEventListener("click", () => {
        if (GameEngine.upgradeCard(card.id)) {
          this.showToast(`${card.name} upgraded to Lv.${lvl + 1} (+12% stats).`);
        }
      });

      row.appendChild(info);
      row.appendChild(btn);
      roster.appendChild(row);
    });
  },

  renderCanvas(state) {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Arena lane lines
    ctx.strokeStyle = "#332a21";
    ctx.lineWidth = 1;
    [150, 225, 300, 375].forEach((laneY) => {
      ctx.beginPath();
      ctx.moveTo(40, laneY);
      ctx.lineTo(canvas.width - 40, laneY);
      ctx.stroke();
    });

    state.friendlyUnits.forEach((u) => drawUnitSprite(ctx, u));
    state.enemyUnits.forEach((e) => drawUnitSprite(ctx, e));
  },

  render(state) {
    document.getElementById("coins-display").textContent = `Coins: ${state.coins}`;
    document.getElementById("energy-display").textContent =
      `Energy: ${state.energy.toFixed(1)} / ${state.maxEnergy}`;
    document.getElementById("wave-display").textContent = `Wave: ${state.wave}`;

    this.renderCards(state);
    this.renderRoster(state);
    this.renderCanvas(state);
    this.updateAbilityGreyOut(state.energy);
  }
};

window.addEventListener("DOMContentLoaded", () => {
  GameEngine.onStateChange = (snapshot) => GameUI.render(snapshot);
  GameEngine.start();
  GameUI.showToast("Build v4 loaded: 0.68/s energy regen, continuous grey-out, and card upgrades.");
});
