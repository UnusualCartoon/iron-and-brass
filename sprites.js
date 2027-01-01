// sprites.js — Crisp Tactical SVG Art
const USE_CUSTOM_ASSETS = false;

const Sprites = (() => {
  const rColor = {
    common: '#9aa6a0', rare: '#4da3ff', epic: '#b77bff', legendary: '#f5b942'
  };

  function wrap(inner, viewBox = '0 0 120 72') {
    return `<svg viewBox="${viewBox}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  function weaponSVG(card) {
    const wt = card.weaponType;
    const c = rColor[card.rarity] || '#ccc';
    if (wt === 'Handgun') {
      return wrap(`
        <rect x="34" y="24" width="46" height="14" rx="2" fill="#cfd6d2" stroke="#18201b" stroke-width="2"/>
        <rect x="38" y="38" width="14" height="22" rx="2" transform="rotate(-12 38 38)" fill="#5e4b3a" stroke="#18201b" stroke-width="2"/>
        <rect x="52" y="38" width="10" height="8" fill="none" stroke="#9aa6a0" stroke-width="2"/>
        <circle cx="77" cy="27" r="2" fill="${c}"/>
      `);
    }
    if (wt === 'Shotgun') {
      return wrap(`
        <path d="M12 42 L34 33 L42 38 L22 50 Z" fill="#7a5130" stroke="#18201b" stroke-width="2"/>
        <rect x="36" y="28" width="72" height="8" rx="1" fill="#46524c" stroke="#18201b" stroke-width="2"/>
        <rect x="44" y="36" width="44" height="5" rx="1" fill="#2c332f"/>
        <rect x="64" y="35" width="18" height="9" rx="2" fill="#6b4425" stroke="#18201b" stroke-width="1.5"/>
        <line x1="108" y1="30" x2="113" y2="30" stroke="${c}" stroke-width="2"/>
      `);
    }
    if (wt === 'Sniper Rifle' || wt === 'DMR') {
      return wrap(`
        <path d="M10 39 L30 34 L38 40 L14 46 Z" fill="#424d46" stroke="#18201b" stroke-width="2"/>
        <rect x="32" y="32" width="52" height="8" rx="1" fill="#3a453f" stroke="#18201b" stroke-width="2"/>
        <path d="M35 40 L42 40 L38 54 L31 52 Z" fill="#2a322d" stroke="#18201b" stroke-width="1.5"/>
        <rect x="84" y="34" width="32" height="4" fill="#202623"/>
        <rect x="44" y="21" width="28" height="7" rx="3" fill="#262e2a" stroke="${c}" stroke-width="1.8"/>
        <line x1="50" y1="28" x2="50" y2="32" stroke="#9aa6a0" stroke-width="2"/>
        <line x1="66" y1="28" x2="66" y2="32" stroke="#9aa6a0" stroke-width="2"/>
        <line x1="88" y1="38" x2="96" y2="49" stroke="#6d7a72" stroke-width="2"/>
      `);
    }
    if (wt === 'SMG') {
      return wrap(`
        <rect x="26" y="26" width="52" height="13" rx="2" fill="#3c4641" stroke="#18201b" stroke-width="2"/>
        <rect x="78" y="30" width="18" height="5" fill="#232a26"/>
        <rect x="48" y="39" width="8" height="22" rx="1" fill="#242c28" stroke="#18201b" stroke-width="1.5"/>
        <rect x="34" y="39" width="9" height="14" transform="rotate(-10 34 39)" fill="#525f58"/>
        <line x1="20" y1="29" x2="26" y2="29" stroke="${c}" stroke-width="2.5"/>
      `);
    }
    if (wt === 'LMG' || wt === 'Machine Gun') {
      return wrap(`
        <rect x="14" y="32" width="18" height="10" rx="2" fill="#524634" stroke="#18201b" stroke-width="2"/>
        <rect x="32" y="27" width="58" height="15" rx="2" fill="#38423d" stroke="#18201b" stroke-width="2"/>
        <path d="M36 42 L43 42 L40 56 L33 54 Z" fill="#2a322d" stroke="#18201b" stroke-width="1.5"/>
        <rect x="90" y="30" width="24" height="6" fill="#202623"/>
        <rect x="52" y="42" width="18" height="15" rx="2" fill="#4e5d38" stroke="${c}" stroke-width="1.6"/>
        <line x1="86" y1="42" x2="94" y2="54" stroke="#9aa6a0" stroke-width="2"/>
      `);
    }
    if (wt === 'Explosive') {
      return wrap(`
        <rect x="16" y="30" width="76" height="12" rx="2" fill="#4b5a3c" stroke="#18201b" stroke-width="2"/>
        <path d="M92 26 L112 36 L92 46 Z" fill="#6b7f52" stroke="${c}" stroke-width="1.8"/>
        <rect x="44" y="42" width="10" height="16" rx="2" fill="#3b2f26"/>
        <rect x="64" y="42" width="8" height="14" rx="2" fill="#3b2f26"/>
      `);
    }
    return wrap(`
      <path d="M10 38 L28 31 L32 39 L12 47 Z" fill="#4d3d2f" stroke="#18201b" stroke-width="2"/>
      <rect x="28" y="29" width="56" height="10" rx="1" fill="#38423d" stroke="#18201b" stroke-width="2"/>
      <rect x="84" y="32" width="26" height="4" fill="#222925"/>
      <path d="M31 39 L39 39 L35 55 L27 53 Z" fill="#2a322d" stroke="#18201b" stroke-width="1.8"/>
      <rect x="39" y="39" width="11" height="7" rx="1" fill="none" stroke="#9aa6a0" stroke-width="1.6"/>
      <path d="M55 39 L63 39 L68 57 L60 57 Z" fill="#28302c" stroke="#18201b" stroke-width="1.6"/>
      <rect x="68" y="39" width="14" height="5" rx="1" fill="#4d3d2f" stroke="#18201b" stroke-width="1.4"/>
      <rect x="40" y="24" width="18" height="5" rx="1" fill="${c}"/>
    `);
  }

  function unitSVG(card) {
    const c = rColor[card.rarity] || '#ccc';
    if (card.moveType === 'water') {
      if (card.id === 'u_sub') {
        return wrap(`
          <path d="M14 42 Q26 28 60 28 L92 28 Q108 32 108 42 Q108 50 92 50 L26 50 Q14 48 14 42 Z" fill="#3d4e59" stroke="#141d22" stroke-width="2"/>
          <rect x="52" y="16" width="16" height="14" rx="2" fill="#4f6370" stroke="#141d22" stroke-width="2"/>
          <line x1="60" y1="10" x2="60" y2="16" stroke="${c}" stroke-width="2"/>
          <path d="M8 54 Q30 49 60 54 T112 54" fill="none" stroke="#53b8f5" stroke-width="2.5"/>
        `);
      }
      return wrap(`
        <path d="M14 44 L104 44 L94 56 L22 56 Z" fill="#475866" stroke="#131c24" stroke-width="2"/>
        <rect x="34" y="28" width="44" height="16" fill="#5e7282" stroke="#131c24" stroke-width="2"/>
        <rect x="48" y="18" width="16" height="10" fill="#708799" stroke="#131c24" stroke-width="2"/>
        ${card.isCarrier ? `<rect x="18" y="39" width="84" height="6" fill="#2b3338" stroke="${c}" stroke-width="1.5"/>` : `<line x1="78" y1="34" x2="98" y2="30" stroke="${c}" stroke-width="3"/>`}
        <path d="M10 58 Q35 53 60 58 T110 58" fill="none" stroke="#53b8f5" stroke-width="2.5"/>
      `);
    }
    if (card.moveType === 'air') {
      if (card.isCarrier) {
        return wrap(`
          <path d="M10 44 L110 44 L100 56 L20 56 Z" fill="#455763" stroke="#10181f" stroke-width="2"/>
          <rect x="16" y="37" width="88" height="7" rx="2" fill="#2b3338" stroke="${c}" stroke-width="1.6"/>
          <rect x="64" y="25" width="16" height="12" fill="#687e8c" stroke="#10181f" stroke-width="1.5"/>
          <path d="M8 58 Q35 53 60 58 T112 58" fill="none" stroke="#53b8f5" stroke-width="2.5"/>
        `);
      }
      if (card.id === 'u_warship') {
        return wrap(`
          <path d="M14 45 L106 45 L94 56 L24 56 Z" fill="#4c6170" stroke="#10181f" stroke-width="2"/>
          <rect x="34" y="29" width="46" height="16" fill="#688194" stroke="#10181f" stroke-width="2"/>
          <rect x="50" y="18" width="16" height="11" fill="#829eb3" stroke="#10181f" stroke-width="1.8"/>
          <line x1="80" y1="35" x2="104" y2="31" stroke="${c}" stroke-width="3.5"/>
          <line x1="34" y1="35" x2="14" y2="33" stroke="${c}" stroke-width="3"/>
          <path d="M10 58 Q35 53 60 58 T110 58" fill="none" stroke="#53b8f5" stroke-width="2.5"/>
        `);
      }
      if (card.id === 'u_heli') {
        return wrap(`
          <line x1="18" y1="18" x2="102" y2="18" stroke="#cfd6d2" stroke-width="3"/>
          <line x1="60" y1="18" x2="60" y2="28" stroke="#9aa6a0" stroke-width="3"/>
          <ellipse cx="62" cy="38" rx="26" ry="12" fill="#4b5e43" stroke="#151c16" stroke-width="2"/>
          <path d="M22 36 L40 34 L40 42 L22 40 Z" fill="#3c4c36" stroke="#151c16" stroke-width="2"/>
          <ellipse cx="74" cy="36" rx="10" ry="7" fill="#5db4eb" stroke="#151c16" stroke-width="1.5"/>
          <line x1="44" y1="54" x2="80" y2="54" stroke="${c}" stroke-width="3"/>
        `);
      }
      return wrap(`
        <polygon points="60,12 72,34 106,48 70,50 66,60 54,60 50,50 14,48 48,34" fill="#526066" stroke="#151a1d" stroke-width="2"/>
        <ellipse cx="60" cy="30" rx="5" ry="9" fill="#5db4eb" stroke="${c}" stroke-width="1.5"/>
      `);
    }
    if (card.unitClass === 'vehicle') {
      return wrap(`
        <rect x="20" y="38" width="80" height="18" rx="8" fill="#2c332d" stroke="#121613" stroke-width="2"/>
        <circle cx="34" cy="47" r="5" fill="#5e6b60"/><circle cx="52" cy="47" r="5" fill="#5e6b60"/>
        <circle cx="70" cy="47" r="5" fill="#5e6b60"/><circle cx="86" cy="47" r="5" fill="#5e6b60"/>
        <path d="M28 38 L38 26 L78 26 L88 38 Z" fill="#586f43" stroke="#141a15" stroke-width="2"/>
        <rect x="44" y="16" width="32" height="12" rx="3" fill="#6b8552" stroke="${c}" stroke-width="2"/>
        <rect x="76" y="20" width="32" height="5" fill="#3a453f"/>
      `);
    }
    // Top-down .io style troop icon (circle body + two hands + gun)
    return wrap(`
      <rect x="56" y="30" width="34" height="8" rx="2" fill="#2c332f" stroke="#111" stroke-width="2"/>
      <rect x="78" y="32" width="18" height="4" fill="#1b211e"/>
      <circle cx="50" cy="36" r="16" fill="#586f43" stroke="#151a17" stroke-width="2.5"/>
      <circle cx="50" cy="36" r="10" fill="#435633" stroke="${c}" stroke-width="2"/>
      <circle cx="66" cy="28" r="5" fill="#d9b99b" stroke="#151a17" stroke-width="1.5"/>
      <circle cx="68" cy="41" r="5" fill="#d9b99b" stroke="#151a17" stroke-width="1.5"/>
    `);
  }

  function miscSVG(card) {
    const c = rColor[card.rarity] || '#ccc';
    if (card.type === 'Armor') {
      return wrap(`
        <path d="M60 12 L88 22 L84 48 L60 62 L36 48 L32 22 Z" fill="#4a5c52" stroke="${c}" stroke-width="3"/>
        <path d="M60 22 L72 27 L70 42 L60 50 L50 42 L48 27 Z" fill="#2d3832"/>
      `);
    }
    if (card.type === 'Vehicle Part') {
      return wrap(`
        <circle cx="60" cy="36" r="18" fill="#48565e" stroke="${c}" stroke-width="4" stroke-dasharray="9 5"/>
        <circle cx="60" cy="36" r="7" fill="#182024"/>
      `);
    }
    if (card.type === 'Heal') {
      return wrap(`
        <rect x="34" y="16" width="52" height="40" rx="8" fill="#e6ebe7" stroke="#223027" stroke-width="3"/>
        <rect x="54" y="24" width="12" height="24" fill="#d94c4c"/>
        <rect x="48" y="30" width="24" height="12" fill="#d94c4c"/>
      `);
    }
    if (card.type === 'Manual') {
      return wrap(`
        <circle cx="60" cy="36" r="20" fill="none" stroke="#e0524d" stroke-width="3"/>
        <line x1="60" y1="10" x2="60" y2="62" stroke="${c}" stroke-width="2.5"/>
        <line x1="34" y1="36" x2="86" y2="36" stroke="${c}" stroke-width="2.5"/>
        <circle cx="60" cy="36" r="6" fill="#f5b942"/>
      `);
    }
    if (card.type === 'Trap') {
      if (card.blockVehicle) {
        return wrap(`
          <line x1="28" y1="20" x2="92" y2="54" stroke="#9aa6a0" stroke-width="6" stroke-linecap="round"/>
          <line x1="92" y1="20" x2="28" y2="54" stroke="#9aa6a0" stroke-width="6" stroke-linecap="round"/>
          <line x1="60" y1="12" x2="60" y2="62" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
        `);
      }
      return wrap(`
        <ellipse cx="60" cy="40" rx="28" ry="12" fill="#4b5a3c" stroke="#18201b" stroke-width="2.5"/>
        <ellipse cx="60" cy="36" rx="22" ry="8" fill="#647850" stroke="${c}" stroke-width="2"/>
        <circle cx="60" cy="36" r="5" fill="#d94c4c"/>
      `);
    }
    if (card.type === 'Building') {
      return wrap(`
        <rect x="32" y="24" width="56" height="36" rx="3" fill="#4b5750" stroke="${c}" stroke-width="2.5"/>
        <rect x="46" y="12" width="28" height="14" rx="2" fill="#63736a" stroke="#18201b" stroke-width="2"/>
        <line x1="60" y1="19" x2="96" y2="19" stroke="#232a26" stroke-width="4"/>
      `);
    }
    return wrap(`
      <polygon points="40,18 80,18 92,36 80,54 40,54 28,36" fill="#6b7a82" stroke="${c}" stroke-width="2.5"/>
      <text x="60" y="41" text-anchor="middle" fill="#fff" font-size="14" font-weight="bold">SCRAP</text>
    `);
  }

  function packSVG(tier) {
    const color = tier === 'elite' ? '#f5b942' : tier === 'tactical' ? '#4da3ff' : tier === 'victory' ? '#58c98b' : '#9aa6a0';
    return wrap(`
      <rect x="20" y="8" width="80" height="104" rx="8" fill="#1e2823" stroke="${color}" stroke-width="4"/>
      <rect x="26" y="14" width="68" height="14" rx="2" fill="${color}"/>
      <polygon points="60,40 76,60 60,80 44,60" fill="${color}" opacity="0.25" stroke="${color}" stroke-width="2"/>
      <text x="60" y="65" text-anchor="middle" fill="#fff" font-size="14" font-weight="900">I&amp;B</text>
      <text x="60" y="96" text-anchor="middle" fill="${color}" font-size="10" font-weight="800">${tier.toUpperCase()}</text>
    `, '0 0 120 120');
  }

  return {
    getCardSVG(card) {
      if (!card) return '';
      if (USE_CUSTOM_ASSETS) {
        const folder = card.type === 'Weapon' ? 'weapons' : card.type === 'Unit' ? 'units' : 'cards';
        return `<img src="assets/${folder}/${card.id}.png" alt="${card.name}" style="max-width:100%;max-height:100%;object-fit:contain;" />`;
      }
      if (card.type === 'Weapon') return weaponSVG(card);
      if (card.type === 'Unit') return unitSVG(card);
      return miscSVG(card);
    },
    packSVG
  };
})();
