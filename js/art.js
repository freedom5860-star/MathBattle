(function (root) {
  'use strict';

  const HERO_IMAGE_SRC = 'assets/hero-e.webp?v=0.3.4';

  // Layered hero composition:
  //   1. weapon layer (SVG today; can be swapped for a transparent weapon image)
  //   2. protagonist image layer
  //   3. effect layer (glow / stars / combo effects)
  // Weapon anchors are in the 1050x880 hero-composite coordinate space.
  const WEAPON_ANCHORS = Object.freeze({
    flame_sword: Object.freeze({ x: 238, y: 318, angle: -4, scale: 1.92 }),
    thunder_hammer: Object.freeze({ x: 238, y: 318, angle: -7, scale: 1.72 }),
    ice_lance: Object.freeze({ x: 238, y: 318, angle: 6, scale: 1.86 }),
    star_staff: Object.freeze({ x: 238, y: 318, angle: -5, scale: 1.8 })
  });

  function uid(value) {
    return String(value || 'art').replace(/[^a-zA-Z0-9_-]/g, '');
  }

  function stars(count, x, y, gap, size, fill) {
    let result = '';
    for (let i = 0; i < count; i += 1) {
      const cx = x + i * gap;
      result += `<path d="M${cx} ${y - size} L${cx + size * 0.28} ${y - size * 0.28} L${cx + size} ${y} L${cx + size * 0.28} ${y + size * 0.28} L${cx} ${y + size} L${cx - size * 0.28} ${y + size * 0.28} L${cx - size} ${y} L${cx - size * 0.28} ${y - size * 0.28} Z" fill="${fill}"/>`;
    }
    return result;
  }

  function weaponDefs(id) {
    return `<defs>
      <linearGradient id="blade-${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#94a3b8"/><stop offset="0.32" stop-color="#f8fafc"/>
        <stop offset="0.58" stop-color="#bae6fd"/><stop offset="1" stop-color="#64748b"/>
      </linearGradient>
      <linearGradient id="gold-${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fef08a"/><stop offset="0.45" stop-color="#f59e0b"/><stop offset="1" stop-color="#92400e"/>
      </linearGradient>
      <linearGradient id="grip-${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#451a03"/><stop offset="0.45" stop-color="#92400e"/><stop offset="1" stop-color="#451a03"/>
      </linearGradient>
      <linearGradient id="hammer-metal-${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e2e8f0"/><stop offset="0.38" stop-color="#94a3b8"/>
        <stop offset="0.72" stop-color="#64748b"/><stop offset="1" stop-color="#334155"/>
      </linearGradient>
      <linearGradient id="ice-${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ecfeff"/><stop offset="0.45" stop-color="#67e8f9"/><stop offset="1" stop-color="#0369a1"/>
      </linearGradient>
      <linearGradient id="staff-${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#4c1d95"/><stop offset="0.5" stop-color="#8b5cf6"/><stop offset="1" stop-color="#312e81"/>
      </linearGradient>
      <radialGradient id="weapon-glow-${id}" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#fef9c3" stop-opacity="0.85"/>
        <stop offset="0.55" stop-color="#facc15" stop-opacity="0.32"/>
        <stop offset="1" stop-color="#facc15" stop-opacity="0"/>
      </radialGradient>
    </defs>`;
  }

  function flameSwordGroup(rarity, enhancement, id) {
    const evolved = rarity >= 4;
    return `
      <g class="weapon-art flame-weapon">
        ${evolved ? `<circle cx="0" cy="-76" r="78" fill="url(#weapon-glow-${id})"/>` : ''}
        <path d="M-30 -8 C-62 -54 -30 -82 -42 -132 C-18 -104 -6 -124 -2 -164 C28 -122 54 -96 34 -42 C26 -20 12 -8 -2 0 Z" fill="#c2410c" opacity="0.96"/>
        <path d="M-22 -14 C-48 -56 -20 -80 -28 -124 C-8 -98 2 -114 0 -148 C24 -112 42 -92 25 -46 C18 -26 8 -16 -2 -8 Z" fill="#f97316"/>
        <path d="M-12 -20 C-28 -54 -8 -72 -10 -106 C8 -84 20 -72 13 -40 C9 -24 0 -16 -5 -10 Z" fill="#fbbf24"/>
        <path d="M-5 -24 C-12 -48 0 -62 -2 -86 C8 -68 13 -56 8 -36 C5 -25 0 -20 -3 -16 Z" fill="#fef9c3"/>
        <path d="M-10 -16 L0 -138 L15 -16 L5 4 L-6 4 Z" fill="url(#blade-${id})" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
        <path d="M1 -126 L5 -18" stroke="#e0f2fe" stroke-width="4" stroke-linecap="round"/>
        <path d="M-38 -8 L40 -8 L30 8 L-28 8 Z" fill="url(#gold-${id})" stroke="#78350f" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-30 -4 L32 -4" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
        <circle cx="1" cy="0" r="8" fill="#38bdf8" stroke="#075985" stroke-width="3"/>
        <circle cx="-2" cy="-3" r="2.5" fill="#e0f2fe"/>
        <rect x="-7" y="7" width="15" height="42" rx="7" fill="url(#grip-${id})" stroke="#2d1708" stroke-width="3"/>
        <path d="M-6 16 L8 22 M-6 28 L8 34 M-6 40 L8 46" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="1" cy="56" r="9" fill="url(#gold-${id})" stroke="#78350f" stroke-width="3"/>
        ${enhancement ? stars(enhancement, -18, 76, 18, 7, '#facc15') : ''}
      </g>`;
  }

  function thunderHammerGroup(rarity, enhancement, id) {
    const evolved = rarity >= 4;
    return `
      <g class="weapon-art thunder-weapon">
        ${evolved ? `<circle cx="0" cy="-86" r="82" fill="url(#weapon-glow-${id})"/>` : ''}
        <path d="M-58 -142 L-24 -94 L-46 -88 L-8 -38 L-16 -88 L6 -94 Z" fill="#fde047" stroke="#a16207" stroke-width="3" stroke-linejoin="round"/>
        <path d="M46 -150 L28 -106 L50 -102 L20 -54 L24 -98 L4 -104 Z" fill="#fef08a" stroke="#a16207" stroke-width="3" stroke-linejoin="round"/>
        <rect x="-8" y="-76" width="17" height="122" rx="8" fill="url(#grip-${id})" stroke="#2d1708" stroke-width="4"/>
        <path d="M-7 -54 L9 -46 M-7 -30 L9 -22 M-7 -6 L9 2 M-7 18 L9 26" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M-64 -150 L54 -150 L70 -122 L58 -70 L-54 -70 L-70 -120 Z" fill="url(#hammer-metal-${id})" stroke="#1e293b" stroke-width="5" stroke-linejoin="round"/>
        <path d="M-54 -140 L44 -140 L56 -120 L47 -82 L-45 -82 L-56 -118 Z" fill="#cbd5e1" opacity="0.72"/>
        <path d="M-64 -150 L54 -150 L62 -136 L-56 -136 Z" fill="#f8fafc" opacity="0.8"/>
        <path d="M-56 -82 L48 -82 L58 -70 L-54 -70 Z" fill="url(#gold-${id})" opacity="0.92"/>
        <path d="M-24 -132 L4 -104 L-14 -98 L20 -72" fill="none" stroke="#fde047" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M-24 -132 L4 -104 L-14 -98 L20 -72" fill="none" stroke="#fff7cc" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="0" cy="-110" r="13" fill="url(#gold-${id})" stroke="#854d0e" stroke-width="3"/>
        <circle cx="-4" cy="-115" r="4" fill="#fef9c3"/>
        <circle cx="1" cy="52" r="8" fill="url(#gold-${id})" stroke="#78350f" stroke-width="3"/>
        ${enhancement ? stars(enhancement, -18, 72, 18, 7, '#fde047') : ''}
      </g>`;
  }


  function iceLanceGroup(rarity, id) {
    const evolved = rarity >= 4;
    return `
      <g class="weapon-art ice-weapon">
        ${evolved ? `<circle cx="0" cy="-92" r="80" fill="url(#weapon-glow-${id})"/>` : ''}
        <path d="M-34 -58 L-58 -118 L-24 -96 L-30 -150 L-4 -104 L8 -166 L16 -100 L42 -142 L30 -88 L58 -108 L34 -52 Z" fill="#a5f3fc" opacity="0.85"/>
        <rect x="-6" y="-72" width="13" height="124" rx="6" fill="url(#staff-${id})" stroke="#1e1b4b" stroke-width="3"/>
        <path d="M-5 -44 L7 -36 M-5 -18 L7 -10 M-5 8 L7 16 M-5 34 L7 42" stroke="#a5f3fc" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M0 -178 L24 -104 L10 -58 L0 -44 L-12 -58 L-24 -104 Z" fill="url(#ice-${id})" stroke="#075985" stroke-width="4" stroke-linejoin="round"/>
        <path d="M0 -164 L0 -58 M0 -120 L16 -102 M0 -120 L-16 -102" stroke="#ecfeff" stroke-width="4" stroke-linecap="round"/>
        <path d="M-34 -56 L34 -56 L24 -38 L-24 -38 Z" fill="url(#gold-${id})" stroke="#78350f" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="0" cy="-47" r="7" fill="#22d3ee" stroke="#075985" stroke-width="3"/>
        <path d="M-44 -132 l5 12 12 2 -10 8 3 12 -10 -7 -10 7 3 -12 -10 -8 12 -2Z M40 -158 l4 10 10 2 -8 7 2 10 -8 -6 -8 6 2 -10 -8 -7 10 -2Z" fill="#ecfeff" stroke="#38bdf8" stroke-width="2"/>
        <circle cx="1" cy="58" r="9" fill="url(#ice-${id})" stroke="#075985" stroke-width="3"/>
        ${rarity > 1 ? stars(rarity, -((rarity - 1) * 9), 80, 18, 7, '#67e8f9') : ''}
      </g>`;
  }

  function starStaffGroup(rarity, id) {
    const evolved = rarity >= 4;
    return `
      <g class="weapon-art star-weapon">
        ${evolved ? `<circle cx="0" cy="-104" r="84" fill="url(#weapon-glow-${id})"/>` : ''}
        <rect x="-7" y="-62" width="15" height="116" rx="7" fill="url(#staff-${id})" stroke="#2e1065" stroke-width="3"/>
        <path d="M-6 -34 L8 -26 M-6 -8 L8 0 M-6 18 L8 26 M-6 42 L8 50" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M-42 -72 C-58 -116 -34 -152 0 -164 C34 -152 58 -116 42 -72 C28 -92 14 -100 0 -100 C-14 -100 -28 -92 -42 -72Z" fill="none" stroke="url(#gold-${id})" stroke-width="11" stroke-linecap="round"/>
        <path d="M0 -176 L13 -140 L51 -138 L21 -114 L31 -78 L0 -98 L-31 -78 L-21 -114 L-51 -138 L-13 -140 Z" fill="url(#gold-${id})" stroke="#92400e" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="0" cy="-122" r="11" fill="#fef9c3" stroke="#d97706" stroke-width="3"/>
        <circle cx="-3" cy="-126" r="3.5" fill="#fff"/>
        <path d="M-56 -150 l4 11 11 2 -9 7 3 11 -9 -7 -9 7 3 -11 -9 -7 11 -2Z M48 -92 l3 9 9 2 -7 6 2 9 -7 -5 -7 5 2 -9 -7 -6 9 -2Z" fill="#fde047" stroke="#d97706" stroke-width="2"/>
        <circle cx="1" cy="60" r="9" fill="url(#gold-${id})" stroke="#78350f" stroke-width="3"/>
        ${rarity > 1 ? stars(rarity, -((rarity - 1) * 9), 82, 18, 7, '#fde047') : ''}
      </g>`;
  }

  const WEAPON_NAMES = {
    flame_sword: 'フレイムソード',
    thunder_hammer: 'サンダーハンマー',
    ice_lance: 'こおりのランス',
    star_staff: 'ほしのスタッフ'
  };

  function weaponGroup(weaponId, rarity, id) {
    const starsCount = Math.min(5, Math.max(1, Math.floor(rarity) || 1));
    if (weaponId === 'thunder_hammer') return thunderHammerGroup(starsCount, starsCount - 1, id);
    if (weaponId === 'ice_lance') return iceLanceGroup(starsCount, id);
    if (weaponId === 'star_staff') return starStaffGroup(starsCount, id);
    return flameSwordGroup(starsCount, starsCount - 1, id);
  }

  function weaponSVG(weaponId, options) {
    const opts = options || {};
    const id = uid(opts.uid || weaponId || 'weapon');
    const rarity = Math.min(5, Math.max(1, Math.floor(opts.rarity) || 1));
    const scale = 0.92 + rarity * 0.045;
    return `<svg viewBox="-105 -190 210 285" role="img" aria-label="${WEAPON_NAMES[weaponId] || 'ぶき'} ほし${rarity}"><g transform="translate(0 ${-190 + 190 * scale}) scale(${scale})">${weaponDefs(id)}${weaponGroup(weaponId, rarity, id)}</g></svg>`;
  }

  function heroArt(weaponId, options) {
    const opts = options || {};
    const rarity = Math.min(5, Math.max(1, Math.floor(opts.rarity) || 1));
    const id = uid(opts.uid || 'hero');
    const evolved = rarity >= 4;
    const anchor = WEAPON_ANCHORS[weaponId] || WEAPON_ANCHORS.flame_sword;
    const weaponName = WEAPON_NAMES[weaponId] || 'ぶき';
    return `
    <div class="hero-composite${evolved ? ' hero-evolved' : ''}" role="img" aria-label="赤いスカーフと星の鎧を身につけ、${weaponName}を持った主人公">
      <svg class="hero-layer hero-weapon-layer" viewBox="0 0 1050 880" aria-hidden="true" focusable="false">
        ${weaponDefs(id)}
        <g transform="translate(${anchor.x} ${anchor.y}) rotate(${anchor.angle}) scale(${anchor.scale * (0.94 + rarity * 0.035)})">
          ${weaponGroup(weaponId, rarity, id)}
        </g>
      </svg>
      <img class="hero-layer hero-image-layer" src="${HERO_IMAGE_SRC}" alt="" aria-hidden="true" draggable="false">
      <svg class="hero-layer hero-effect-layer" viewBox="0 0 1050 880" aria-hidden="true" focusable="false">
        ${evolved ? `
          <ellipse cx="560" cy="438" rx="430" ry="420" fill="none" stroke="#fde047" stroke-width="5" opacity="0.5"/>
          <ellipse cx="560" cy="438" rx="392" ry="382" fill="#facc15" opacity="0.08"/>
          ${stars(3, 452, 54, 92, 17, '#fde047')}
        ` : ''}
        ${rarity > 1 ? stars(rarity, 130, 470, 34, 12, '#fde047') : ''}
      </svg>
    </div>`;
  }

  // Backwards-compatible name used by app.js.
  function heroSVG(weaponId, options) {
    return heroArt(weaponId, options);
  }

  function slimeSVG() {
    return `<svg viewBox="0 0 320 260" role="img" aria-label="スライム">
      <ellipse cx="160" cy="232" rx="105" ry="16" fill="#14532d" opacity="0.18"/>
      <path d="M48 218 C42 150 82 92 128 62 C146 34 174 34 194 62 C242 94 278 152 270 218 C220 238 98 238 48 218Z" fill="#38bdf8" stroke="#0369a1" stroke-width="7" stroke-linejoin="round"/>
      <path d="M78 202 C72 156 98 116 132 92" fill="none" stroke="#bae6fd" stroke-width="16" stroke-linecap="round" opacity="0.8"/>
      <circle cx="122" cy="150" r="11" fill="#082f49"/><circle cx="198" cy="150" r="11" fill="#082f49"/>
      <circle cx="126" cy="146" r="4" fill="#fff"/><circle cx="202" cy="146" r="4" fill="#fff"/>
      <path d="M138 184 C152 198 170 198 184 182" fill="none" stroke="#075985" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="96" cy="180" rx="16" ry="9" fill="#fda4af"/><ellipse cx="226" cy="180" rx="16" ry="9" fill="#fda4af"/>
      <circle cx="248" cy="92" r="13" fill="#7dd3fc" stroke="#0284c7" stroke-width="4"/>
      <circle cx="66" cy="112" r="9" fill="#7dd3fc" stroke="#0284c7" stroke-width="4"/>
      ${stars(3, 92, 58, 68, 10, '#fef08a')}
    </svg>`;
  }

  function goblinSVG() {
    return `<svg viewBox="0 0 320 280" role="img" aria-label="ゴブリン">
      <ellipse cx="160" cy="252" rx="92" ry="14" fill="#14532d" opacity="0.2"/>
      <path d="M104 92 L24 58 L58 132 L104 132Z" fill="#65a30d" stroke="#365314" stroke-width="6" stroke-linejoin="round"/>
      <path d="M216 92 L296 58 L262 132 L216 132Z" fill="#65a30d" stroke="#365314" stroke-width="6" stroke-linejoin="round"/>
      <path d="M92 104 L48 84 L66 118Z M228 104 L272 84 L254 118Z" fill="#bef264"/>
      <path d="M112 190 L88 248 L126 248 L140 204Z M208 190 L234 248 L194 248 L182 204Z" fill="#4d7c0f" stroke="#365314" stroke-width="5" stroke-linejoin="round"/>
      <path d="M102 150 C118 132 202 132 218 152 L232 222 C196 240 124 240 88 222Z" fill="#7c4a21" stroke="#3f2410" stroke-width="6" stroke-linejoin="round"/>
      <path d="M104 158 L216 214 M216 158 L104 214" stroke="#451a03" stroke-width="10" opacity="0.45"/>
      <rect x="98" y="202" width="124" height="20" rx="7" fill="#451a03"/>
      <rect x="146" y="200" width="30" height="24" rx="4" fill="#d6d3d1" stroke="#57534e" stroke-width="4"/>
      <path d="M102 158 C70 168 52 194 56 220 L88 214 C88 196 96 182 112 172Z M218 158 C250 168 268 194 264 220 L232 214 C232 196 224 182 208 172Z" fill="#65a30d" stroke="#365314" stroke-width="5" stroke-linejoin="round"/>
      <path d="M48 218 L34 240 M62 222 L56 246 M76 218 L78 242 M244 218 L242 242 M258 222 L264 246 M272 218 L286 240" stroke="#365314" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="160" cy="108" rx="72" ry="66" fill="#84cc16" stroke="#365314" stroke-width="6"/>
      <path d="M104 88 L146 100 M216 88 L174 100" stroke="#365314" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="128" cy="112" rx="13" ry="16" fill="#fef9c3" stroke="#365314" stroke-width="4"/>
      <ellipse cx="192" cy="112" rx="13" ry="16" fill="#fef9c3" stroke="#365314" stroke-width="4"/>
      <circle cx="132" cy="114" r="6" fill="#1a2e05"/><circle cx="188" cy="114" r="6" fill="#1a2e05"/>
      <path d="M160 118 L148 140 L172 140Z" fill="#65a30d" stroke="#365314" stroke-width="4" stroke-linejoin="round"/>
      <path d="M112 154 C138 172 184 172 210 152 C196 184 126 186 112 154Z" fill="#365314"/>
      <path d="M128 160 L138 160 L132 178Z M188 160 L198 160 L192 178Z" fill="#fff"/>
      <path d="M118 58 L132 72 M196 52 L206 68" stroke="#365314" stroke-width="5" stroke-linecap="round"/>
    </svg>`;
  }

  function golemSVG() {
    return `<svg viewBox="0 0 340 290" role="img" aria-label="ゴーレム">
      <ellipse cx="170" cy="264" rx="116" ry="15" fill="#292524" opacity="0.24"/>
      <path d="M96 196 L76 258 L124 258 L136 210Z M244 196 L266 258 L216 258 L204 210Z" fill="#57534e" stroke="#292524" stroke-width="6" stroke-linejoin="round"/>
      <path d="M82 112 C48 132 34 178 48 220 L92 208 C88 176 96 148 116 130Z" fill="#78716c" stroke="#292524" stroke-width="6" stroke-linejoin="round"/>
      <path d="M258 112 C292 132 306 178 292 220 L248 208 C252 176 244 148 224 130Z" fill="#78716c" stroke="#292524" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="62" cy="226" r="28" fill="#57534e" stroke="#292524" stroke-width="6"/>
      <circle cx="278" cy="226" r="28" fill="#57534e" stroke="#292524" stroke-width="6"/>
      <path d="M92 104 C112 76 228 76 250 106 L262 214 C218 240 122 240 78 214Z" fill="#78716c" stroke="#292524" stroke-width="7" stroke-linejoin="round"/>
      <path d="M104 118 L146 96 L176 124 L214 98 L240 130 L224 204 L170 224 L112 202Z" fill="#a8a29e" opacity="0.65"/>
      <path d="M170 132 L198 164 L170 206 L140 164Z" fill="#f97316" stroke="#9a3412" stroke-width="5" stroke-linejoin="round"/>
      <path d="M170 146 L186 166 L170 190 L154 166Z" fill="#fde047"/>
      <path d="M116 122 L140 146 L124 168 M226 120 L204 148 L224 174" fill="none" stroke="#44403c" stroke-width="5" stroke-linecap="round"/>
      <path d="M112 94 C118 42 150 20 174 20 C210 20 234 48 230 94 C204 78 138 78 112 94Z" fill="#57534e" stroke="#292524" stroke-width="6" stroke-linejoin="round"/>
      <path d="M122 58 L156 70 M220 58 L186 70" stroke="#292524" stroke-width="9" stroke-linecap="round"/>
      <ellipse cx="142" cy="80" rx="11" ry="8" fill="#facc15"/>
      <ellipse cx="200" cy="80" rx="11" ry="8" fill="#facc15"/>
      <path d="M146 104 L196 104" stroke="#292524" stroke-width="8" stroke-linecap="round"/>
      <path d="M96 92 C112 78 132 82 138 96 C120 104 104 104 96 92Z M226 92 C244 78 262 88 264 104 C246 110 232 106 226 92Z" fill="#65a30d"/>
      <circle cx="52" cy="92" r="12" fill="#a8a29e" stroke="#44403c" stroke-width="4"/>
      <circle cx="292" cy="82" r="15" fill="#a8a29e" stroke="#44403c" stroke-width="4"/>
      <circle cx="306" cy="150" r="9" fill="#d6d3d1" stroke="#57534e" stroke-width="3"/>
    </svg>`;
  }

// Strong slime: same species, but unmistakably stronger at a glance --
  // bigger red-purple body, horns, a gold crown, angry brows and fangs,
  // wrapped in a red aura. No new monster species needed.
  function strongSlimeSVG() {
    return `<svg viewBox="0 0 340 300" role="img" aria-label="つよい スライム">
      <ellipse cx="170" cy="150" rx="150" ry="138" fill="#ef4444" opacity="0.16"/>
      <ellipse cx="170" cy="150" rx="128" ry="116" fill="none" stroke="#f87171" stroke-width="6" stroke-dasharray="14 12" opacity="0.75"/>
      <ellipse cx="170" cy="268" rx="118" ry="16" fill="#450a0a" opacity="0.28"/>
      <path d="M92 96 C66 66 58 34 66 8 C92 30 108 58 112 88Z" fill="#fef3c7" stroke="#92400e" stroke-width="6" stroke-linejoin="round"/>
      <path d="M248 96 C274 66 282 34 274 8 C248 30 232 58 228 88Z" fill="#fef3c7" stroke="#92400e" stroke-width="6" stroke-linejoin="round"/>
      <path d="M36 252 C28 168 76 98 130 64 C150 32 192 32 212 64 C268 100 310 172 302 252 C244 276 94 276 36 252Z" fill="#c026d3" stroke="#701a75" stroke-width="8" stroke-linejoin="round"/>
      <path d="M36 252 C28 168 76 98 130 64 C150 32 192 32 212 64 C268 100 310 172 302 252 C244 276 94 276 36 252Z" fill="url(#strong-slime-shade)" opacity="0.55"/>
      <defs><linearGradient id="strong-slime-shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f0abfc"/><stop offset="0.55" stop-color="#e879f9" stop-opacity="0.25"/><stop offset="1" stop-color="#86198f"/>
      </linearGradient></defs>
      <path d="M72 232 C64 176 94 128 134 100" fill="none" stroke="#fae8ff" stroke-width="17" stroke-linecap="round" opacity="0.75"/>
      <path d="M118 78 L138 44 L160 72 L182 40 L202 72 L224 46 L228 88 L114 88Z" fill="#facc15" stroke="#a16207" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="138" cy="44" r="8" fill="#fde047" stroke="#a16207" stroke-width="4"/>
      <circle cx="182" cy="40" r="9" fill="#fde047" stroke="#a16207" stroke-width="4"/>
      <circle cx="224" cy="46" r="8" fill="#fde047" stroke="#a16207" stroke-width="4"/>
      <circle cx="171" cy="76" r="8" fill="#ef4444" stroke="#991b1b" stroke-width="3"/>
      <path d="M92 138 L140 156 M248 138 L200 156" stroke="#4a044e" stroke-width="11" stroke-linecap="round"/>
      <circle cx="122" cy="176" r="14" fill="#2e1065"/><circle cx="218" cy="176" r="14" fill="#2e1065"/>
      <circle cx="127" cy="170" r="5" fill="#fff"/><circle cx="223" cy="170" r="5" fill="#fff"/>
      <path d="M126 222 C150 240 192 240 216 220 C204 252 138 254 126 222Z" fill="#4a044e"/>
      <path d="M142 230 L154 230 L147 250Z M188 230 L200 230 L194 250Z" fill="#fff"/>
      <ellipse cx="82" cy="212" rx="18" ry="10" fill="#f472b6" opacity="0.85"/>
      <ellipse cx="260" cy="212" rx="18" ry="10" fill="#f472b6" opacity="0.85"/>
      ${stars(3, 52, 108, 118, 11, '#fde047')}
    </svg>`;
  }

  function treasureSVG() {
    return `<svg viewBox="0 0 320 260" role="img" aria-label="たからばこ">
      <ellipse cx="160" cy="234" rx="112" ry="15" fill="#451a03" opacity="0.22"/>
      ${stars(4, 52, 44, 72, 13, '#fde047')}
      <path d="M52 118 C52 66 100 40 160 40 C220 40 268 66 268 118Z" fill="#b45309" stroke="#451a03" stroke-width="7" stroke-linejoin="round"/>
      <path d="M52 118 C52 66 100 40 160 40 C220 40 268 66 268 118" fill="none" stroke="#f59e0b" stroke-width="12" opacity="0.55"/>
      <rect x="44" y="112" width="232" height="112" rx="16" fill="#92400e" stroke="#451a03" stroke-width="7"/>
      <path d="M44 150 L276 150 M44 188 L276 188" stroke="#451a03" stroke-width="5" opacity="0.45"/>
      <rect x="44" y="104" width="232" height="24" rx="10" fill="#f59e0b" stroke="#92400e" stroke-width="5"/>
      <rect x="146" y="40" width="28" height="184" fill="#facc15" stroke="#a16207" stroke-width="5"/>
      <rect x="132" y="112" width="56" height="62" rx="12" fill="#fde047" stroke="#a16207" stroke-width="6"/>
      <circle cx="160" cy="136" r="10" fill="#92400e"/>
      <rect x="155" y="140" width="10" height="20" rx="5" fill="#92400e"/>
      <circle cx="86" cy="84" r="9" fill="#fde047"/><circle cx="234" cy="84" r="9" fill="#fde047"/>
    </svg>`;
  }

  function restSVG() {
    return `<svg viewBox="0 0 320 260" role="img" aria-label="やすむ">
      <ellipse cx="160" cy="234" rx="118" ry="15" fill="#172554" opacity="0.22"/>
      <path d="M252 26 C228 44 220 78 236 104 C216 96 202 74 206 48 C209 28 228 16 252 26Z" fill="#fde047" stroke="#a16207" stroke-width="5" stroke-linejoin="round"/>
      ${stars(4, 36, 34, 58, 11, '#fef9c3')}
      <path d="M160 62 L286 226 L34 226Z" fill="#2563eb" stroke="#172554" stroke-width="7" stroke-linejoin="round"/>
      <path d="M160 62 L286 226 L160 226Z" fill="#1d4ed8" opacity="0.65"/>
      <path d="M160 62 L34 226 M160 62 L286 226" stroke="#93c5fd" stroke-width="6" stroke-linecap="round"/>
      <path d="M160 128 L216 226 L104 226Z" fill="#172554"/>
      <path d="M160 128 L216 226 L160 226Z" fill="#f59e0b" opacity="0.9"/>
      <circle cx="160" cy="58" r="9" fill="#facc15" stroke="#a16207" stroke-width="4"/>
      <path d="M58 226 C86 210 118 210 140 226 M182 226 C206 210 238 210 264 226" fill="none" stroke="#22c55e" stroke-width="9" stroke-linecap="round"/>
    </svg>`;
  }

  function enemySVG(enemyId, options) {
    if (options && options.strong) return strongSlimeSVG();
    if (enemyId === 'strong_slime') return strongSlimeSVG();
    if (enemyId === 'goblin') return goblinSVG();
    if (enemyId === 'golem') return golemSVG();
    return slimeSVG();
  }

  // Map node art is chosen by node type, so treasure/rest nodes can
  // never fall back to an enemy picture.
  function nodeArtSVG(node) {
    const type = node && node.type;
    if (type === 'strong') return strongSlimeSVG();
    if (type === 'treasure') return treasureSVG();
    if (type === 'rest') return restSVG();
    if (type === 'boss') return goblinSVG();
    return slimeSVG();
  }

  root.ComboArt = { heroArt, heroSVG, enemySVG, nodeArtSVG, weaponSVG, WEAPON_ANCHORS, HERO_IMAGE_SRC };
})(typeof self !== 'undefined' ? self : this);
