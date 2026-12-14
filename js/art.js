(function (root) {
  'use strict';

  const HERO_IMAGE_SRC = 'assets/hero-e.webp?v=0.7.1';
  const ASSET_VERSION = '0.7.1';

  function evolutionStage(rarity) {
    const value = Math.min(5, Math.max(1, Math.floor(rarity) || 1));
    return value >= 5 ? 3 : value >= 3 ? 2 : 1;
  }
  function heroWeaponSrc(weaponId, rarity) {
    return `assets/hero-weapons/${weaponId}-${evolutionStage(rarity)}.webp?v=${ASSET_VERSION}`;
  }
  function weaponSrc(weaponId, rarity) {
    return `assets/weapons/${weaponId}-${evolutionStage(rarity)}.webp?v=${ASSET_VERSION}`;
  }
  function monsterSrc(enemyId) {
    return `assets/monsters/${enemyId}.webp?v=${ASSET_VERSION}`;
  }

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
    bubble_gun: 'バブルガン',
    ice_lance: 'こおりのランス',
    candy_hammer: 'キャンディハンマー',
    laser_blaster: 'レーザーブラスター',
    star_staff: 'ほしのスタッフ',
    star_bomb: 'ほしボム',
    thunder_bow: 'かみなりのゆみ',
    dragon_claw: 'ドラゴンのつめ',
    crystal_bomb: 'すいしょうボム',
    magma_launcher: 'マグマランチャー'
  };
  const MONSTER_NAMES = {
    slime: 'スライム', mushroom: 'キノコ', strong_slime: 'つよい スライム',
    goblin: 'ゴブリン', bat: 'コウモリ', armored_goblin: 'よろいゴブリン',
    golem: 'ゴーレム', lava_slime: 'ようがんスライム',
    magma_golem: 'マグマゴーレム', volcano_golem: 'かざんゴーレム'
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
    const stage = evolutionStage(rarity);
    const weaponName = WEAPON_NAMES[weaponId] || 'ぶき';
    const particles = rarity >= 5
      ? Array.from({ length: 10 }, (_, i) =>
          `<span class="rarity-particle" style="--px:${8 + (i * 37) % 84}%;--py:${10 + (i * 29) % 70}%;--pd:${(i % 5) * 0.35}s" aria-hidden="true">✦</span>`).join('')
      : '';
    return `
    <div class="hero-integrated evolution-${stage}${rarity >= 5 ? ' hero-final' : ''}" role="img" aria-label="赤いスカーフと星の鎧を身につけ、${weaponName}を持った主人公">
      <img class="hero-integrated-img" src="${heroWeaponSrc(weaponId, rarity)}" alt="" draggable="false"
        onerror="this.classList.add('art-img-missing');this.nextElementSibling.hidden=false;">
      <div class="art-fallback" hidden>${heroCompositeFallback(weaponId, rarity, opts.uid)}</div>
      ${particles}
    </div>`;
  }

  // Legacy layered composition, kept only as an image-load fallback.
  function heroCompositeFallback(weaponId, rarity, uidValue) {
    const id = uid(uidValue || 'hero');
    const evolved = rarity >= 4;
    const anchor = WEAPON_ANCHORS[weaponId] || WEAPON_ANCHORS.flame_sword;
    return `
    <div class="hero-composite${evolved ? ' hero-evolved' : ''}" aria-hidden="true">
      <svg class="hero-layer hero-weapon-layer" viewBox="0 0 1050 880" aria-hidden="true" focusable="false">
        ${weaponDefs(id)}
        <g transform="translate(${anchor.x} ${anchor.y}) rotate(${anchor.angle}) scale(${anchor.scale * (0.94 + rarity * 0.035)})">
          ${weaponGroup(weaponId, rarity, id)}
        </g>
      </svg>
      <img class="hero-layer hero-image-layer" src="${HERO_IMAGE_SRC}" alt="" aria-hidden="true" draggable="false">
    </div>`;
  }

  // Weapon-only image for draft / collection / forge / reward cards,
  // with the SVG as fallback. silhouette hides unobtained evolutions.
  function weaponArt(weaponId, options) {
    const opts = options || {};
    const rarity = Math.min(5, Math.max(1, Math.floor(opts.rarity) || 1));
    const stage = evolutionStage(rarity);
    return `<span class="weapon-img-wrap evolution-${stage}${opts.silhouette ? ' art-silhouette' : ''}">
      <img class="weapon-img" src="${weaponSrc(weaponId, rarity)}" alt="${WEAPON_NAMES[weaponId] || 'ぶき'} ほし${rarity}" draggable="false"
        onerror="this.classList.add('art-img-missing');this.nextElementSibling.hidden=false;">
      <span class="art-fallback" hidden>${weaponSVG(weaponId, { rarity, uid: opts.uid })}</span>
      ${rarity >= 5 && !opts.silhouette ? '<span class="rarity-particle rarity-particle-card" aria-hidden="true">✦</span>' : ''}
    </span>`;
  }

  // Monster image with SVG fallback; map icons stay as they are and the
  // artId ties the icon to this exact monster.
  function enemyArt(enemyId, options) {
    const id = enemyId || 'slime';
    return `<span class="monster-img-wrap">
      <img class="monster-img" src="${monsterSrc(id)}" alt="${MONSTER_NAMES[id] || 'モンスター'}" draggable="false"
        onerror="this.classList.add('art-img-missing');this.nextElementSibling.hidden=false;">
      <span class="art-fallback" hidden>${enemySVG(id, options)}</span>
    </span>`;
  }

  // Backwards-compatible name used by app.js.
  function heroSVG(weaponId, options) {
    return heroArt(weaponId, options);
  }

  // Weapon-free hero for the home screen: the adventure weapon is
  // decided by the draft, so home shows no weapon name or rarity.
  function heroPlain() {
    return `<div class="hero-plain" role="img" aria-label="赤いスカーフと星の鎧を身につけた主人公">
      <img class="hero-plain-img" src="${HERO_IMAGE_SRC}" alt="" draggable="false">
    </div>`;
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


  // Forest second species: a grumpy mushroom with a spotted cap.
  function mushroomSVG() {
    return `<svg viewBox="0 0 320 280" role="img" aria-label="キノコ">
      <ellipse cx="160" cy="256" rx="96" ry="14" fill="#14532d" opacity="0.2"/>
      <path d="M116 196 L100 250 L142 250 L150 208Z M204 196 L222 250 L180 250 L172 208Z" fill="#d6c7a8" stroke="#6b5636" stroke-width="5" stroke-linejoin="round"/>
      <path d="M104 158 C84 176 76 202 86 224 L116 214 C112 194 118 176 132 164Z M216 158 C236 176 244 202 234 224 L204 214 C208 194 202 176 188 164Z" fill="#e7dcc0" stroke="#6b5636" stroke-width="5" stroke-linejoin="round"/>
      <path d="M102 140 C110 108 210 108 218 140 L226 218 C190 238 130 238 94 218Z" fill="#f3e9d2" stroke="#6b5636" stroke-width="6" stroke-linejoin="round"/>
      <path d="M28 142 C34 66 92 26 160 26 C228 26 286 66 292 142 C238 162 82 162 28 142Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="7" stroke-linejoin="round"/>
      <path d="M28 142 C82 162 238 162 292 142 C276 158 250 168 160 168 C70 168 44 158 28 142Z" fill="#991b1b"/>
      <ellipse cx="96" cy="86" rx="26" ry="17" fill="#fff7ed"/>
      <ellipse cx="196" cy="62" rx="32" ry="20" fill="#fff7ed"/>
      <ellipse cx="240" cy="112" rx="20" ry="13" fill="#fff7ed"/>
      <ellipse cx="140" cy="116" rx="15" ry="10" fill="#ffedd5"/>
      <path d="M112 176 L146 186 M208 176 L174 186" stroke="#6b5636" stroke-width="8" stroke-linecap="round"/>
      <circle cx="130" cy="198" r="10" fill="#292524"/><circle cx="190" cy="198" r="10" fill="#292524"/>
      <circle cx="134" cy="194" r="3.5" fill="#fff"/><circle cx="194" cy="194" r="3.5" fill="#fff"/>
      <path d="M138 226 C152 216 168 216 182 226" fill="none" stroke="#6b5636" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="104" cy="218" rx="14" ry="8" fill="#fda4af"/><ellipse cx="216" cy="218" rx="14" ry="8" fill="#fda4af"/>
    </svg>`;
  }

  // Cave second species: a bat with big ears and fangs.
  function batSVG() {
    return `<svg viewBox="0 0 340 280" role="img" aria-label="コウモリ">
      <ellipse cx="170" cy="256" rx="92" ry="13" fill="#1e1b4b" opacity="0.3"/>
      <path d="M118 118 C70 84 30 84 8 112 C30 122 34 142 26 164 C48 154 62 166 66 190 C88 168 106 164 124 176Z" fill="#4c1d95" stroke="#2e1065" stroke-width="6" stroke-linejoin="round"/>
      <path d="M222 118 C270 84 310 84 332 112 C310 122 306 142 314 164 C292 154 278 166 274 190 C252 168 234 164 216 176Z" fill="#4c1d95" stroke="#2e1065" stroke-width="6" stroke-linejoin="round"/>
      <path d="M112 126 C82 104 52 100 34 116 M228 126 C258 104 288 100 306 116" fill="none" stroke="#7c3aed" stroke-width="6" stroke-linecap="round"/>
      <path d="M126 66 L104 8 L152 40Z M214 66 L236 8 L188 40Z" fill="#5b21b6" stroke="#2e1065" stroke-width="6" stroke-linejoin="round"/>
      <path d="M126 54 L116 24 L142 42Z M214 54 L224 24 L198 42Z" fill="#f9a8d4"/>
      <ellipse cx="170" cy="150" rx="66" ry="82" fill="#6d28d9" stroke="#2e1065" stroke-width="7"/>
      <ellipse cx="170" cy="182" rx="38" ry="44" fill="#c4b5fd"/>
      <path d="M124 108 L154 120 M216 108 L186 120" stroke="#2e1065" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="142" cy="132" rx="13" ry="16" fill="#fef9c3" stroke="#2e1065" stroke-width="4"/>
      <ellipse cx="198" cy="132" rx="13" ry="16" fill="#fef9c3" stroke="#2e1065" stroke-width="4"/>
      <circle cx="146" cy="134" r="6" fill="#1e1b4b"/><circle cx="194" cy="134" r="6" fill="#1e1b4b"/>
      <path d="M170 142 L160 156 L180 156Z" fill="#f472b6" stroke="#9d174d" stroke-width="4" stroke-linejoin="round"/>
      <path d="M136 176 C154 192 188 192 206 174 C194 202 148 204 136 176Z" fill="#2e1065"/>
      <path d="M150 182 L160 182 L154 200Z M184 182 L194 182 L188 200Z" fill="#fff"/>
      <path d="M142 232 L132 252 M156 236 L152 254 M198 232 L208 252 M184 236 L188 254" stroke="#2e1065" stroke-width="6" stroke-linecap="round"/>
      ${stars(3, 96, 52, 74, 9, '#e9d5ff')}
    </svg>`;
  }

  // Cave strong enemy: a goblin in a steel helmet with a shield and spear.
  function armoredGoblinSVG() {
    return `<svg viewBox="0 0 340 300" role="img" aria-label="よろいゴブリン">
      <ellipse cx="170" cy="152" rx="152" ry="140" fill="#ef4444" opacity="0.14"/>
      <ellipse cx="170" cy="152" rx="130" ry="118" fill="none" stroke="#f87171" stroke-width="6" stroke-dasharray="14 12" opacity="0.7"/>
      <ellipse cx="170" cy="276" rx="100" ry="14" fill="#111827" opacity="0.3"/>
      <path d="M286 268 L238 66" stroke="#92400e" stroke-width="11" stroke-linecap="round"/>
      <path d="M238 66 L226 14 L262 44 L248 78Z" fill="#e2e8f0" stroke="#475569" stroke-width="5" stroke-linejoin="round"/>
      <path d="M112 92 L30 56 L62 132 L112 132Z" fill="#65a30d" stroke="#365314" stroke-width="6" stroke-linejoin="round"/>
      <path d="M228 92 L310 56 L278 132 L228 132Z" fill="#65a30d" stroke="#365314" stroke-width="6" stroke-linejoin="round"/>
      <path d="M120 204 L96 262 L136 262 L150 216Z M220 204 L246 262 L206 262 L192 216Z" fill="#4d7c0f" stroke="#365314" stroke-width="5" stroke-linejoin="round"/>
      <path d="M108 152 C126 132 214 132 232 154 L244 230 C204 250 136 250 96 230Z" fill="#64748b" stroke="#1e293b" stroke-width="6" stroke-linejoin="round"/>
      <path d="M116 162 L224 162 M112 192 L230 192 M110 218 L234 218" stroke="#334155" stroke-width="6"/>
      <circle cx="140" cy="176" r="6" fill="#e2e8f0"/><circle cx="200" cy="176" r="6" fill="#e2e8f0"/>
      <circle cx="170" cy="204" r="7" fill="#facc15" stroke="#a16207" stroke-width="3"/>
      <path d="M52 150 C34 190 40 236 70 262 C100 236 106 190 88 150 C76 140 64 140 52 150Z" fill="#94a3b8" stroke="#334155" stroke-width="6" stroke-linejoin="round"/>
      <path d="M70 158 L70 248" stroke="#475569" stroke-width="6"/>
      <circle cx="70" cy="200" r="13" fill="#facc15" stroke="#a16207" stroke-width="4"/>
      <ellipse cx="170" cy="110" rx="74" ry="68" fill="#84cc16" stroke="#365314" stroke-width="6"/>
      <path d="M98 96 C102 40 136 16 170 16 C206 16 238 42 242 96 L214 82 C196 68 144 68 126 82Z" fill="#94a3b8" stroke="#334155" stroke-width="6" stroke-linejoin="round"/>
      <path d="M170 16 C160 -6 182 -14 196 -4 C184 2 180 10 182 20Z" fill="#ef4444" stroke="#991b1b" stroke-width="4" stroke-linejoin="round"/>
      <rect x="160" y="52" width="20" height="52" rx="8" fill="#64748b" stroke="#334155" stroke-width="4"/>
      <path d="M112 92 L150 104 M228 92 L190 104" stroke="#365314" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="136" cy="116" rx="12" ry="15" fill="#fef9c3" stroke="#365314" stroke-width="4"/>
      <ellipse cx="204" cy="116" rx="12" ry="15" fill="#fef9c3" stroke="#365314" stroke-width="4"/>
      <circle cx="140" cy="118" r="6" fill="#1a2e05"/><circle cx="200" cy="118" r="6" fill="#1a2e05"/>
      <path d="M170 122 L158 144 L182 144Z" fill="#65a30d" stroke="#365314" stroke-width="4" stroke-linejoin="round"/>
      <path d="M120 158 C146 176 196 176 222 156 C208 188 134 190 120 158Z" fill="#365314"/>
      <path d="M136 164 L147 164 L140 184Z M196 164 L207 164 L200 184Z" fill="#fff"/>
    </svg>`;
  }

  // Volcano second species: a lava slime with a flame crest.
  function lavaSlimeSVG() {
    return `<svg viewBox="0 0 320 280" role="img" aria-label="ようがんスライム">
      <ellipse cx="160" cy="252" rx="106" ry="15" fill="#450a0a" opacity="0.35"/>
      <path d="M118 74 C104 44 118 22 108 2 C134 24 140 44 136 66 C152 40 150 18 164 0 C178 26 176 50 188 68 C196 46 210 34 222 40 C208 62 210 80 198 94 C170 78 140 78 118 74Z" fill="#f97316" stroke="#9a3412" stroke-width="5" stroke-linejoin="round"/>
      <path d="M140 70 C134 50 146 38 142 24 C158 42 160 56 156 70 C166 52 176 46 184 52 C176 66 178 76 170 84 C158 76 148 76 140 70Z" fill="#fde047"/>
      <path d="M44 236 C38 162 80 104 128 74 C148 48 176 48 196 74 C244 106 280 164 272 236 C220 256 96 256 44 236Z" fill="#ea580c" stroke="#7c2d12" stroke-width="7" stroke-linejoin="round"/>
      <path d="M44 236 C38 162 80 104 128 74 C148 48 176 48 196 74 C244 106 280 164 272 236 C220 256 96 256 44 236Z" fill="#f59e0b" opacity="0.45"/>
      <path d="M76 218 C70 170 98 128 134 104" fill="none" stroke="#fed7aa" stroke-width="15" stroke-linecap="round" opacity="0.85"/>
      <path d="M96 150 L140 162 M224 150 L180 162" stroke="#7c2d12" stroke-width="9" stroke-linecap="round"/>
      <circle cx="124" cy="180" r="12" fill="#431407"/><circle cx="198" cy="180" r="12" fill="#431407"/>
      <circle cx="128" cy="175" r="4.5" fill="#fff"/><circle cx="202" cy="175" r="4.5" fill="#fff"/>
      <path d="M134 214 C150 228 172 228 188 212 C178 236 144 238 134 214Z" fill="#7c2d12"/>
      <path d="M148 220 L158 220 L152 236Z M170 220 L180 220 L174 236Z" fill="#fff"/>
      <path d="M84 196 C96 206 94 220 84 228 M238 192 C228 204 232 218 242 224" fill="none" stroke="#fde047" stroke-width="6" stroke-linecap="round"/>
      <circle cx="66" cy="120" r="9" fill="#fb923c" stroke="#9a3412" stroke-width="4"/>
      <circle cx="256" cy="108" r="12" fill="#fb923c" stroke="#9a3412" stroke-width="4"/>
    </svg>`;
  }

  // Golem variants share the rocky body; palette and extras set them apart.
  function golemVariantSVG(options) {
    const o = options;
    return `<svg viewBox="0 0 340 300" role="img" aria-label="${o.label}">
      ${o.aura ? `<ellipse cx="170" cy="152" rx="154" ry="142" fill="#ef4444" opacity="0.15"/>
      <ellipse cx="170" cy="152" rx="132" ry="120" fill="none" stroke="#f87171" stroke-width="6" stroke-dasharray="14 12" opacity="0.7"/>` : ''}
      <ellipse cx="170" cy="272" rx="118" ry="15" fill="#1c0a00" opacity="0.35"/>
      <path d="M96 204 L76 266 L126 266 L138 218Z M244 204 L266 266 L214 266 L202 218Z" fill="${o.dark}" stroke="${o.outline}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M80 116 C44 138 30 186 46 228 L92 214 C88 180 98 150 118 132Z" fill="${o.mid}" stroke="${o.outline}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M260 116 C296 138 310 186 294 228 L248 214 C252 180 242 150 222 132Z" fill="${o.mid}" stroke="${o.outline}" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="60" cy="234" r="29" fill="${o.dark}" stroke="${o.outline}" stroke-width="6"/>
      <circle cx="280" cy="234" r="29" fill="${o.dark}" stroke="${o.outline}" stroke-width="6"/>
      <path d="M92 106 C112 76 228 76 250 108 L264 222 C218 248 122 248 76 222Z" fill="${o.mid}" stroke="${o.outline}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M104 120 L146 96 L178 126 L216 98 L242 132 L226 212 L170 232 L112 210Z" fill="${o.light}" opacity="0.6"/>
      <path d="M170 136 L200 170 L170 214 L138 170Z" fill="${o.core}" stroke="${o.coreOutline}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M170 150 L187 172 L170 198 L152 172Z" fill="#fde047"/>
      <path d="M114 124 L142 150 L124 176 M228 122 L204 152 L226 180 M140 216 L166 196 L196 218" fill="none" stroke="${o.crack}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      ${o.head}
      <path d="M120 66 L156 78 M222 66 L186 78" stroke="${o.outline}" stroke-width="9" stroke-linecap="round"/>
      <ellipse cx="144" cy="88" rx="11" ry="8" fill="${o.eye}"/>
      <ellipse cx="198" cy="88" rx="11" ry="8" fill="${o.eye}"/>
      <path d="M146 112 L196 112" stroke="${o.outline}" stroke-width="8" stroke-linecap="round"/>
      <path d="M152 112 L160 112 L156 126Z M184 112 L192 112 L188 126Z" fill="#e7e5e4"/>
    </svg>`;
  }

  function magmaGolemSVG() {
    return golemVariantSVG({
      label: 'マグマゴーレム', aura: true,
      dark: '#44403c', mid: '#57534e', light: '#78716c', outline: '#1c0a00',
      core: '#f97316', coreOutline: '#9a3412', crack: '#f97316', eye: '#fde047',
      head: `<path d="M110 98 C116 40 148 14 174 14 C212 14 236 44 232 98 C204 80 138 80 110 98Z" fill="#44403c" stroke="#1c0a00" stroke-width="6" stroke-linejoin="round"/>
      <path d="M128 52 C150 36 196 36 216 54 C196 62 148 62 128 52Z" fill="#f97316"/>
      <path d="M140 58 C142 76 136 86 128 92 M196 58 C194 74 200 84 208 90" fill="none" stroke="#f97316" stroke-width="7" stroke-linecap="round"/>`
    });
  }

  function volcanoGolemSVG() {
    return golemVariantSVG({
      label: 'かざんゴーレム', aura: true,
      dark: '#292524', mid: '#44403c', light: '#57534e', outline: '#0c0503',
      core: '#ef4444', coreOutline: '#7f1d1d', crack: '#ef4444', eye: '#fca5a5',
      head: `<path d="M104 100 L132 26 L208 26 L238 100 C206 82 136 82 104 100Z" fill="#44403c" stroke="#0c0503" stroke-width="6" stroke-linejoin="round"/>
      <ellipse cx="170" cy="28" rx="38" ry="12" fill="#292524" stroke="#0c0503" stroke-width="5"/>
      <ellipse cx="170" cy="26" rx="26" ry="8" fill="#f97316"/>
      <path d="M150 34 C146 56 150 72 140 88 M192 34 C196 54 190 70 200 86" fill="none" stroke="#f97316" stroke-width="8" stroke-linecap="round"/>
      <path d="M162 8 C156 -8 176 -16 188 -6 C176 0 174 8 178 16Z" fill="#f97316" stroke="#9a3412" stroke-width="4" stroke-linejoin="round"/>`
    });
  }

  function enemySVG(enemyId, options) {
    if (options && options.strong && enemyId === 'slime') return strongSlimeSVG();
    if (enemyId === 'strong_slime') return strongSlimeSVG();
    if (enemyId === 'mushroom') return mushroomSVG();
    if (enemyId === 'goblin') return goblinSVG();
    if (enemyId === 'bat') return batSVG();
    if (enemyId === 'armored_goblin') return armoredGoblinSVG();
    if (enemyId === 'golem') return golemSVG();
    if (enemyId === 'lava_slime') return lavaSlimeSVG();
    if (enemyId === 'magma_golem') return magmaGolemSVG();
    if (enemyId === 'volcano_golem') return volcanoGolemSVG();
    return slimeSVG();
  }

  // Map node art is chosen by node type and monster species, so
  // treasure/rest nodes can never fall back to an enemy picture and the
  // map always matches the battle screen.
  function nodeArtSVG(node) {
    const type = node && node.type;
    if (type === 'treasure') return treasureSVG();
    if (type === 'rest') return restSVG();
    return enemySVG(node && (node.artId || node.enemyId));
  }

  root.ComboArt = { heroArt, heroSVG, heroPlain, enemySVG, enemyArt, nodeArtSVG, weaponSVG, weaponArt, evolutionStage, heroWeaponSrc, weaponSrc, monsterSrc, WEAPON_ANCHORS, HERO_IMAGE_SRC };
})(typeof self !== 'undefined' ? self : this);
