// sprites.js — Crisp Tactical SVG Art
const USE_CUSTOM_ASSETS = false;

const Sprites = (() => {
  const rColor = {
    common: '#9aa6a0', rare: '#4da3ff', epic: '#b77bff', legendary: '#f5b942'
  };

  function wrap(inner, viewBox = '0 0 120 72') {
    return `<svg viewBox="${viewBox}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  // Per-gun art. "fill shape numbers": r=rect, p=polygon, c=circle, m=line
  const ink = { s:'#69767a', d:'#30383b', l:'#c3ccca', w:'#a0652f', t:'#b39a6b', g:'#647548', b:'#c99a45', r:'#d94c4c', h:'#e9eee9', n:'#c2a878' };
  const GUNS = {
    m1911:'l r 34 12 52 10|d r 86 14 4 5|s p 36,22 82,22 78,28 58,28 56,48 40,48|w p 43,26 53,26 51,45 42,45|d m M58 28q2 11 14 6v-6|d r 34 9 4 3',
    g17:'d r 34 12 54 11|s p 36,23 86,23 84,29 60,29 55,49 39,49 44,29|d m M58 29q3 11 15 5v-5|l m M40 15v6M44 15v6|d r 80 9 4 3',
    g19:'d r 40 13 44 11|s p 42,24 82,24 80,29 64,29 59,46 45,46 49,29|d m M62 29q3 10 14 4v-4|l m M46 16v6M50 16v6',
    p08:'s r 58 15 38 5|s p 32,14 62,13 66,25 38,27|d c 40 13 5|w p 42,26 55,26 44,50 31,46|d m M56 26q0 12 14 4v-6|l r 93 11 3 4',
    m29:'l r 60 13 40 7|l r 60 20 36 3|l p 34,14 62,12 62,28 38,28|s r 46 16 16 11|w p 36,24 48,28 40,50 26,45|d m M48 28q2 12 14 4v-4|d r 30 12 6 5|b r 96 10 3 3',
    ar15:'d p 8,18 28,18 28,27 10,34|d r 28 19 10 5|s r 38 17 30 11|d r 68 18 26 9|l m M72 20v5M78 20v5M84 20v5|d r 94 20 20 3|d r 44 12 26 3|d p 98,20 102,11 105,20|d p 41,28 49,28 45,43 37,41|s p 55,28 65,28 70,44 61,47',
    ak47:'w p 6,22 36,18 36,27 10,36|s r 36 17 34 10|w r 70 18 22 9|d r 72 14 24 4|d r 92 20 22 3|d r 108 12 3 8|d p 40,27 48,27 43,43 35,41|d p 54,27 66,27 69,39 78,49 68,53 58,42',
    scarl:'t p 8,17 32,19 32,27 20,28 10,36|t r 32 16 58 12|d r 40 12 46 4|d r 90 20 20 4|d p 42,28 50,28 46,43 38,41|s p 57,28 68,28 72,45 62,47|l m M72 22h14',
    scarh:'t p 4,16 30,19 30,28 18,29 6,37|t r 30 15 58 14|d r 36 11 50 4|d r 88 19 26 5|d r 111 17 5 9|d p 40,29 49,29 45,45 37,43|d r 56 29 15 15|l m M68 22h16',
    garand:'w p 4,25 28,20 44,18 92,19 92,27 44,29 32,28 8,38|s r 44 14 24 5|d r 92 20 22 3|d r 104 16 3 5|w r 66 15 24 4|d m M44 29q4 9 14 0',
    m1a1:'d m M8 22h28M8 22v14l28-9|w p 34,19 82,19 82,27 46,28 40,42 32,40 38,27|s r 44 15 24 5|d r 82 20 22 3|d p 56,28 66,28 68,43 59,44',
    thompson:'w p 6,22 34,18 34,28 10,38|s r 34 16 44 12|d r 78 20 28 4|d m M82 18v8M86 18v8M90 18v8|w p 40,28 49,28 44,45 35,43|d c 61 36 11|l c 61 36 3|w r 76 27 10 14',
    mp5:'d p 12,18 36,18 36,25 14,34|s r 36 16 42 11|d r 78 17 16 9|d r 94 20 10 3|d c 88 13 4|d p 42,27 50,27 47,43 39,41|d p 58,27 67,27 70,40 75,50 66,52 60,40',
    p90:'d r 14 19 7 24|d a M19 19H86L99 24V33H89Q91 47 78 47L70 44Q66 34 62 35L61 45Q54 50 45 46L39 38L19 44ZM48 30L47 38Q51 44 56 40L55 30ZM69 29H81Q85 40 74 40Z|n r 32 12 52 8|b m M37 16h42|d r 72 7 16 6|l c 85 10 2|s r 99 24 11 5|d r 108 23 6 7|d m M68 31q2 6 6 4',
    mp40:'s m M14 24v14h28M14 24h26|s r 38 18 44 9|d r 82 20 28 4|d p 44,27 54,27 48,43 38,41|d r 66 27 9 27|l m M44 21h30',
    r870:'w p 6,24 34,18 40,27 10,38|s r 36 17 30 11|d r 66 18 46 4|s r 66 23 40 4|w r 70 22 24 8|l m M76 23v6M82 23v6M88 23v6|d m M44 28q3 9 13 0|b r 110 15 3 3',
    sawed:'w p 30,19 50,18 52,28 44,30 36,46 24,42|d r 50 17 38 5|s r 50 23 38 5|l r 47 16 6 13|w r 56 28 20 5|d m M48 29q2 10 12 1',
    m1897:'w p 4,28 32,19 38,27 8,43|s p 36,17 60,17 64,28 36,28|d r 60 17 50 4|s r 60 23 42 4|w r 68 22 20 8|d m M32 18q4-8 8-1|d m M40 28q4 11 16 0',
    m249:'d p 6,18 30,18 30,29 8,34|s r 30 16 52 14|d r 82 19 32 5|d m M46 16q10-10 22 0|g r 50 30 22 18|b m M52 30h18|d m M94 24l-6 20M96 24l8 20|d p 34,30 42,30 38,45 30,43',
    lewis:'w p 6,26 32,19 36,28 10,40|s r 32 19 28 10|g r 60 15 44 15|l m M66 17v11M96 17v11|d r 104 20 12 5|d r 38 10 30 7|s r 48 7 10 3|d m M92 30l-8 18M96 30l8 18',
    m2:'d m M8 14v18M8 18h14M8 28h14|s r 22 14 50 18|d r 72 18 20 10|l m M76 20v6M82 20v6M88 20v6|d r 92 20 24 6|g r 40 32 20 14|b m M44 32v-4M50 32v-4M56 32v-4|d m M58 32l-14 20M62 32l14 20',
    mg42:'w p 4,20 26,18 26,28 4,34 10,27|s r 26 17 30 12|d r 56 17 48 11|l m M62 22h8M76 22h8M90 22h8|d r 104 20 10 5|g c 44 38 10|d p 28,29 36,29 32,44 24,42|d m M92 28l-8 20M96 28l8 20',
    minigun:'d r 10 14 16 30|s r 26 12 30 26|l r 56 13 58 4|s r 56 21 58 4|l r 56 29 58 4|d r 74 10 5 26|d r 104 10 5 26|g r 30 38 22 14|b m M44 38q14 0 14-12|d m M30 12q10-10 20 0',
    m40:'w p 4,26 30,19 46,21 88,21 88,27 50,28 40,40 32,38 34,30 8,40|s r 46 17 24 5|d r 70 18 46 3|d r 42 8 36 6|d r 38 7 8 8|d r 74 7 8 8|s m M52 14v3M66 14v3',
    awm:'g p 4,19 40,19 92,21 92,28 52,30 46,44 38,44 38,30 26,30 22,38 4,38|d c 23 27 4|s r 46 15 30 6|d r 92 22 22 4|d r 110 20 8 8|d r 40 6 40 7|d r 34 5 10 9|d r 76 5 10 9|d r 56 30 12 9|d m M88 28l8 18',
    m82:'d r 4 20 22 15|s r 26 17 58 15|d r 84 21 28 7|s p 108,18 118,21 118,28 108,31 112,24|d r 42 7 36 7|l r 74 6 6 9|d r 58 32 16 12|d p 36,32 44,32 40,46 32,44|d m M86 28l-5 20M90 28l11 20',
    svd:'w p 4,22 40,19 40,27 30,28 24,38 4,40|d p 14,27 28,25 24,32 14,34|s r 40 18 30 10|w r 70 19 20 8|d r 90 21 28 3|d r 44 8 30 7|s m M52 15v3M64 15v3|d p 56,28 66,28 69,41 60,43',
    m110:'t p 6,18 28,19 28,27 8,34|t r 28 18 66 10|d r 38 15 54 3|d r 94 21 10 4|s r 102 19 16 8|d r 44 6 34 7|s m M52 13v3M68 13v3|d p 38,28 46,28 42,43 34,41|d p 54,28 64,28 66,42 57,43',
    rpg7:'d p 6,14 20,21 20,29 6,36|s r 20 21 24 8|w r 44 19 30 12|s r 74 21 16 8|g p 88,20 100,13 118,25 100,37 88,30|b r 98 15 3 20|d r 48 31 6 14|d r 66 31 6 13|d r 56 12 8 7',
    m79:'w p 4,26 34,19 48,21 46,30 30,32 10,42|s r 44 18 18 13|d r 62 17 40 14|l r 100 16 5 16|w r 62 31 22 6|d m M44 30q2 11 16 2|d r 68 11 3 6'
  };

  function shape(str) {
    const k = str[0], type = str[2], rest = str.slice(4), n = rest.split(' ');
    const f = `fill="${ink[k]}" stroke="#0b100d" stroke-width="1.3" stroke-linejoin="round"`;
    if (type === 'r') {
      const [x,y,w,h] = n.map(Number);
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" ${f}/><path d="M${x+1.5} ${y+1.5}h${Math.max(w-3,0)}" stroke="#fff" stroke-opacity=".28"/>`;
    }
    if (type === 'a') return `<path d="${rest}" fill-rule="evenodd" ${f}/>`;
    if (type === 'p') return `<polygon points="${rest}" ${f}/>`;
    if (type === 'c') return `<circle cx="${n[0]}" cy="${n[1]}" r="${n[2]}" ${f}/>`;
    return `<path d="${rest}" fill="none" stroke="${ink[k]}" stroke-width="2.4" stroke-linecap="round"/>`;
  }

  function weaponSVG(card) {
    const fallback = { Handgun:'m1911', Shotgun:'r870', SMG:'mp5', LMG:'m249', 'Machine Gun':'m2', 'Sniper Rifle':'m40', DMR:'m110', Explosive:'rpg7' };
    const art = GUNS[card.id.slice(2)] || GUNS[fallback[card.weaponType] || 'ar15'];
    return wrap(art.split('|').map(shape).join(''), '0 0 122 58');
  }

  function unitSVG(card) {
    // Infantry show the soldier holding whatever is equipped
    if (card.unitClass === 'infantry') {
      const gun = UI.getGun(card.id) || card.defaultWeapon;
      const art = GUNS[String(gun).slice(2)] || GUNS.ar15;
      const body = 'g a M3 57Q4 36 22 36Q40 36 41 57Z|n c 22 24 10|g a M9 23Q9 7 23 7Q36 7 36 23Z|d r 8 21 30 4'.split('|').map(shape).join('');
      const mate = card.id === 'u_mortar' ? `<g transform="translate(80 0)">${body}</g>` : '';
      return wrap(`${body}${mate}<g transform="translate(26 10) scale(.8)">${art.split('|').map(shape).join('')}</g>`, '0 0 122 58');
    }
    if (ITEMS[card.id]) return wrap(ITEMS[card.id].split('|').map(shape).join(''), '0 0 122 58');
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

  Object.assign(GUNS, {
    fl1:'r r 14 12 14 32|r r 30 12 10 28|d m M28 16q14-14 30 10|d r 48 26 52 8|w r 62 34 8 14|s r 100 24 10 12',
    fl2:'s r 10 14 24 26|l r 14 10 16 4|d m M34 18q16-14 30 8|l r 52 27 62 5|w r 66 32 8 14|b r 112 24 6 11',
    fl3:'g r 12 10 18 36|g r 32 10 14 36|b r 12 20 34 4|d m M46 16q10-10 22 10|d r 56 22 42 16|w r 66 38 9 14|r r 98 20 14 20',
    mo1:'s p 34,46 80,10 90,18 46,52|d m M68 22L84 50M68 22L54 50|d r 30 48 30 6',
    mo2:'g p 28,44 84,6 98,18 42,52|d m M72 22L96 52M72 22L62 52|d r 20 48 40 7|b r 66 22 8 8',
    mo3:'d p 22,40 86,2 106,22 40,52|s m M76 24L104 52M76 24L66 52|s c 30 49 8|b r 52 28 9 9|b r 70 17 9 9'
  });

  const ITEMS = {
    g_med1:'h r 30 16 62 36|d m M48 16V8h26v8|r r 55 22 12 24|r r 49 28 24 12',
    g_med2:'h r 22 22 58 14|g r 34 25 30 8|d r 40 36 14 18|s r 80 26 14 6|l m M94 29h18|r c 72 14 7',
    g_med3:'g r 16 18 90 36|d r 16 30 90 4|h c 40 36 11|r r 37 29 6 14|r r 33 33 14 6|h r 62 24 34 22|r r 75 27 8 16',
    g_tool1:'l p 20,44 66,20 70,8 84,4 80,16 88,22 100,14 98,30 84,34 76,30 30,54 20,52|s p 20,14 30,8 92,48 86,54',
    g_tool2:'r r 16 14 28 38|d m M30 14q20-16 40 10t14 8|d r 72 28 22 8|s r 94 30 12 4|b p 106,26 118,32 106,38',
    g_tool3:'g r 38 24 46 24|d m M38 24L18 12M84 24l20-12|s r 6 9 26 4|s r 90 9 26 4|b c 61 36 8',
    u_medic:'g a M3 57Q4 36 22 36Q40 36 41 57Z|n c 22 24 10|g a M9 23Q9 7 23 7Q36 7 36 23Z|h r 56 14 44 36|r r 73 20 10 24|r r 66 27 24 10',
    u_engineer:'g a M3 57Q4 36 22 36Q40 36 41 57Z|n c 22 24 10|g a M9 23Q9 7 23 7Q36 7 36 23Z|l p 52,44 88,18 90,8 104,6 100,16 108,22 118,16 116,30 102,34 96,28 62,52 54,52',
    u_para:'g a M3 57Q4 36 22 36Q40 36 41 57Z|n c 22 24 10|g a M9 23Q9 7 23 7Q36 7 36 23Z|h a M46 22Q82 -14 118 22Q100 16 82 22Q64 16 46 22Z|d m M48 22L80 48M116 22L84 48M82 22V46|g r 72 42 20 14',
    u_aatruck:'g r 14 30 72 16|g p 86,30 104,30 112,40 112,46 86,46|s r 28 20 28 12|d m M44 22L86 4M50 28L92 10|d c 32 48 8|d c 70 48 8|d c 100 48 8',
    a_at1:'d r 24 20 76 18|s r 14 23 12 12|l m M40 24v10M54 24v10M68 24v10M82 24v10',
    a_at2:'d p 46,4 74,4 78,30 90,52 66,56 52,32|b m M52 14h18M55 24h18M62 36h16',
    a_h5:'g a M38 28Q38 4 61 4Q84 4 84 28L76 46H46Z|b c 51 22 9|b c 72 22 9|d c 61 44 11|s c 61 44 5',
    vp_u1:'d r 30 30 62 20|s r 38 20 10 12|s r 56 20 10 12|s r 74 20 10 12|b c 43 10 5|b c 79 8 6|h c 61 6 4',
    vp_u2:'r r 30 18 62 36|d m M48 18V8h26v10|h r 56 24 10 24|h r 49 31 24 10',
    vp_u3:'s p 70,6 92,14 96,44 80,54 72,30|d r 30 24 44 8|d r 30 40 48 8|l m M86 16l4 28',
    vp_u4:'g r 30 34 54 18|d p 38,34 50,10 62,14 52,36|d p 60,34 72,10 84,14 74,36|l c 90 10 9|h c 102 18 7',
    th_smoke:'g r 46 16 30 38|d r 50 8 22 8|l m M72 10q14 4 10 26|h r 46 30 30 7|l c 30 14 8|h c 20 26 6',
    a_h1:'g a M36 38Q36 14 62 14Q86 14 86 36Z|g a M80 32Q104 32 104 40L78 40Z|d r 36 35 46 5|b c 62 14 3',
    a_h2:'s a M32 40Q32 8 61 8Q90 8 90 40Z|s a M24 39H98L94 46H28Z|d m M36 46q25 14 50 0|l m M44 20q8-7 18-7',
    a_h3:'t a M32 38Q32 8 61 8Q90 8 90 34L84 34L82 48L70 48L68 38Z|d r 52 14 18 8|d r 74 26 12 12|d m M72 48q-14 8-30-8',
    a_h4:'d a M32 40Q32 6 61 6Q90 6 90 40L82 50H40Z|b p 40,24 82,24 78,40 44,40|h m M48 28h12|d r 28 26 8 14|d r 86 26 8 14',
    a_v1:'w p 36,6 48,6 74,46 62,46|w p 86,6 74,6 48,46 60,46|w r 38 40 46 9|b r 55 38 12 13|b c 61 22 5',
    a_v2:'g a M36 6H50Q61 20 72 6H86L92 22L84 24V52H38V24L30 22Z|d r 42 34 11 13|d r 55 34 11 13|d r 68 34 11 13|d m M61 20v12',
    a_v3:'s a M34 4H50Q61 16 72 4H88L96 22L84 26V53H38V26L26 22Z|l r 42 22 38 10|l r 42 35 38 10|d c 46 27 2|d c 76 27 2|d c 46 40 2|d c 76 40 2|d r 44 4 8 14|d r 70 4 8 14',
    a_v4:'d a M34 8L48 4Q61 14 74 4L88 8V44L76 54H46L34 44Z|h p 44,18 78,18 78,40 70,48 52,48 44,40|s m M48 24h26M48 32h26|b p 61,34 67,40 61,46 55,40',
    a_b1:'n a M42 6H66V32L88 38Q96 42 94 48H42Z|w r 41 47 55 7|d m M58 12l8 5M58 20l8 5M58 28l8 5|d r 42 6 24 6',
    a_b2:'g a M40 4H68V30L90 36Q100 42 96 46H40Z|d r 36 44 64 11|l c 44 50 3|l c 58 50 3|l c 72 50 3|l c 86 50 3|b r 40 18 28 5|b r 40 28 28 5',
    a_b3:'h a M46 4H70L68 34L90 40Q98 46 92 50H48L44 38Z|r p 52,10 64,10 58,38 50,36|r r 46 48 50 6|l m M8 20h28M14 32h24M6 44h32',
    a_s1:'h a M38 4H84V38Q84 50 61 55Q38 50 38 38Z|d r 44 12 34 10|s m M46 13l10 8|r r 44 30 34 7|l c 44 8 2|l c 78 8 2',
    a_s2:'d a M32 3H90V46L80 55H42L32 46Z|s a M38 8H84V43L77 49H45L38 43Z|b r 46 12 30 9|d m M50 16h22|b p 61,28 70,36 61,46 52,36',
    vp_b1:'s r 14 22 22 16|g r 36 24 70 12|s r 104 21 12 18|d r 46 22 8 16|l m M58 27h40',
    vp_b2:'s r 6 16 28 28|g r 34 20 40 20|s r 74 23 38 14|d r 110 18 8 24|b r 40 18 6 24|b r 52 18 6 24|d m M80 30h26',
    vp_b3:'d r 14 14 40 30|s r 54 18 58 7|s r 54 34 58 7|d r 110 16 8 11|d r 110 32 8 11|g r 22 8 24 8|b m M22 44h24',
    vp_sh1:'r p 22,16 70,16 92,29 70,42 22,42|b r 14 14 10 30|h r 40 16 7 26|d p 98,20 112,14 106,27|d p 98,38 114,42 104,32',
    vp_sh2:'b r 10 18 42 22|d r 52 23 14 12|l r 66 25 34 8|l p 100,22 116,29 100,36|s p 66,25 72,14 80,25|s p 66,33 72,44 80,33',
    vp_s1:'d r 30 12 60 36|g r 36 6 24 8|r c 74 30 13|b c 74 30 6|h c 71 27 2|s r 16 22 14 16|l m M40 22h16M40 30h16M40 38h10',
    vp_s2:'s a M34 8Q78 10 78 40Q40 44 34 8Z|d m M52 30L84 8|r c 86 8 4|d r 54 38 8 12|g r 34 48 50 7|b m M92 14q8 6 8 14M100 8q14 10 12 26',
    vp_m1:'d r 22 44 78 10|s p 36,44 46,18 76,18 86,44|l c 61 28 12|d c 61 28 5|g r 64 22 46 12|d c 44 49 3|d c 78 49 3',
    vp_t1:'d a M26 14H96Q114 31 96 48H26Q8 31 26 14Z|s c 28 31 11|s c 50 31 9|s c 72 31 9|s c 94 31 11|b c 28 31 3|b c 94 31 3|l m M24 12v-4M40 12v-4M56 12v-4M72 12v-4M88 12v-4M24 50v4M40 50v4M56 50v4M72 50v4M88 50v4',
    vp_p1:'s p 20,10 104,6 110,48 16,52|g r 28 16 22 13|g r 54 15 22 13|g r 80 14 20 13|g r 28 33 22 13|g r 54 32 22 13|g r 80 31 20 13',
    th_frag:'g c 60 34 18|d r 53 10 14 9|l m M66 12q16 2 12 24|b c 50 12 4|d m M44 34h32M60 18v32',
    th_molotov:'g p 48,26 55,20 55,12 67,12 67,20 74,26 74,52 48,52|n r 55 6 12 8|r p 61,8 52,2 58,3 60,0 66,4 72,1 68,10|h r 50 32 22 11',
    th_stick:'w r 18 26 60 9|d r 74 17 30 27|s r 79 20 5 21|s r 12 24 8 13',
    th_flash:'s r 46 16 30 38|d r 50 8 22 8|l m M72 10q14 4 10 26|b c 44 10 4|d c 54 28 3|d c 68 28 3|d c 54 42 3|d c 68 42 3|h r 46 33 30 4',
    u_bomber:'d p 108,29 40,2 30,6 46,16 28,22 44,29 28,36 46,42 30,52 40,56|s p 104,29 70,20 58,29 70,38|l p 92,29 80,25 80,33',
    u_drone:'d m M30 14L92 44M30 44L92 14|s c 61 29 13|b c 61 29 5|l m M16 14h28M78 14h28M16 44h28M78 44h28|d c 30 14 4|d c 92 14 4|d c 30 44 4|d c 92 44 4',
    u_kamikaze:'n p 92,29 24,4 38,29 24,54|r p 90,22 108,29 90,36|s r 30 25 60 8|d r 20 20 5 18',
    h_band:'h c 48 32 20|n c 48 32 8|h p 48,48 94,44 98,54 48,52|r r 78 42 9 9|d m M34 22q10-10 24-4',
    h_medkit:'d m M48 16v-8h26v8|r r 28 16 66 38|d r 28 27 66 4|h r 54 24 14 24|h r 47 30 28 12',
    h_stim:'l m M14 29h16|h r 30 22 56 14|g r 44 24 30 10|d r 86 19 6 20|s r 92 26 14 6|d r 106 20 5 18|h r 40 42 44 9|r r 48 43 24 7|l m M26 46h14',
    h_trauma:'d m M46 14q15-18 30 0|g r 30 12 62 42|d r 36 34 50 16|h c 61 28 14|r r 57 18 8 20|r r 51 24 20 8|b r 38 12 6 42|b r 78 12 6 42',
    h_wrench:'l p 20,44 66,20 70,8 84,4 80,16 88,22 100,14 98,30 84,34 76,30 30,54 20,52|d c 27 48 3',
    h_weld:'r r 16 14 22 40|s r 22 6 10 8|r r 40 22 18 32|d m M27 8q26-10 34 12t22 12|b r 74 28 18 7|d r 78 35 8 16|b p 92,28 112,31 92,35|h p 92,30 103,31 92,33',
    b_oil:'n r 14 50 94 6|s m M36 50L56 6L76 50M43 35h26M50 20h12M43 35l19-15M69 35L50 20|d r 50 3 12 6|r r 82 32 20 18|d r 82 38 20 3|d c 25 49 6',
    b_mgnest:'d m M62 30L50 44M64 30l12 14|s r 48 22 30 10|d r 78 25 32 4|g r 52 32 12 9|n r 18 42 30 12|n r 48 42 30 12|n r 78 42 30 12|n r 32 31 20 11|n r 80 31 18 11',
    b_turret:'d p 34,54 46,38 76,38 88,54|s r 54 30 14 10|g r 40 12 40 20|d r 80 15 32 5|d r 80 24 32 5|r c 50 22 4|l m M58 12V5|r c 58 5 2',
    b_sniper:'w m M40 56L48 28M82 56L74 28M43 47L79 36M43 36L79 47|w r 36 24 50 7|g r 42 12 38 12|d p 36,12 61,2 86,12|d r 70 16 36 3|d r 72 11 14 5',
    b_trench:'d r 12 46 98 9|n r 14 36 26 12|n r 40 36 26 12|n r 66 36 26 12|n r 92 36 18 12|n r 24 25 26 11|n r 50 25 26 11|n r 76 25 26 11|w m M20 36V10M102 36V10|s m M20 14q10 8 20 0t20 0t20 0t22 0'
  };

  function miscSVG(card) {
    if (ITEMS[card.id]) return wrap(ITEMS[card.id].split('|').map(shape).join(''), '0 0 122 58');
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

  const images = {};
  function gunImage(id) {
    if (!images[id] && GUNS[id.slice(2)]) {
      const svg = weaponSVG({ id }).replace('width="100%" height="100%"', 'width="244" height="116"');
      images[id] = new Image();
      images[id].src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    return images[id];
  }

  return {
    gunImage,
    getCardSVG(card) {
      if (!card) return '';
      if (USE_CUSTOM_ASSETS) {
        const folder = card.type === 'Weapon' ? 'weapons' : card.type === 'Unit' ? 'units' : 'cards';
        return `<img src="assets/${folder}/${card.id}.png" alt="${card.name}" style="max-width:100%;max-height:100%;object-fit:contain;" />`;
      }
      if (ITEMS[card.id]) return miscSVG(card);
      if (card.type === 'Weapon') return weaponSVG(card);
      if (card.type === 'Unit') return unitSVG(card);
      return miscSVG(card);
    },
    packSVG
  };
})();
