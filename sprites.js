// Set to true once custom sprite assets are placed in assets/weapons/ and assets/units/
const USE_CUSTOM_ASSETS = false;

const CUSTOM_ASSET_PATHS = {
  units: {
    grenadier: "assets/units/grenadier.png",
    rifleman: "assets/units/rifleman.png",
    sapper: "assets/units/sapper.png",
    raider: "assets/units/raider.png"
  },
  weapons: {
    grenade: "assets/weapons/grenade.png",
    rifle: "assets/weapons/rifle.png",
    charge: "assets/weapons/charge.png"
  }
};

function drawUnitSprite(ctx, unit) {
  const { x, y, hp, maxHp, color, label } = unit;
  ctx.save();

  // Body block
  ctx.fillStyle = color || "#c9963b";
  ctx.fillRect(x - 16, y - 16, 32, 32);
  ctx.strokeStyle = "#f0e6d2";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 16, y - 16, 32, 32);

  // Label
  ctx.fillStyle = "#141210";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label || "U", x, y + 4);

  // Health bar
  const barW = 34;
  const pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  ctx.fillStyle = "#2b241d";
  ctx.fillRect(x - barW / 2, y - 24, barW, 5);
  ctx.fillStyle = pct > 0.35 ? "#67b96b" : "#d9534f";
  ctx.fillRect(x - barW / 2, y - 24, barW * pct, 5);

  ctx.restore();
}
