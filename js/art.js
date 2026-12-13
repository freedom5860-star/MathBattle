(function (root) {
  'use strict';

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

  function flameSwordGroup(level, enhancement) {
    const evolved = level >= 5;
    const flameOuter = evolved ? '#ff7a18' : '#f97316';
    const flameInner = evolved ? '#ffe45c' : '#fbbf24';
    return `
      <g class="weapon-art flame-weapon">
        ${evolved ? '<circle cx="0" cy="-72" r="62" fill="#fbbf24" opacity="0.2"/>' : ''}
        <path d="M-22 -18 C-48 -58 -18 -78 -28 -122 C-8 -96 2 -112 0 -148 C24 -112 42 -92 25 -48 C18 -28 8 -18 -2 -8 Z" fill="${flameOuter}" opacity="0.95"/>
        <path d="M-10 -24 C-24 -55 -4 -70 -8 -104 C8 -82 18 -72 12 -42 C8 -26 0 -18 -4 -12 Z" fill="${flameInner}"/>
        <path d="M-8 -18 L0 -132 L13 -18 L4 2 L-5 2 Z" fill="#eef6ff" stroke="#64748b" stroke-width="4" stroke-linejoin="round"/>
        <path d="M1 -122 L4 -16" stroke="#93c5fd" stroke-width="4" stroke-linecap="round"/>
        <rect x="-30" y="-8" width="62" height="14" rx="7" fill="#d99a22" stroke="#7c4a03" stroke-width="3"/>
        <circle cx="1" cy="-1" r="7" fill="#38bdf8" stroke="#075985" stroke-width="3"/>
        <rect x="-6" y="5" width="13" height="38" rx="6" fill="#7c3f21" stroke="#4a2410" stroke-width="3"/>
        <circle cx="1" cy="48" r="8" fill="#d99a22" stroke="#7c4a03" stroke-width="3"/>
        ${enhancement ? stars(enhancement, -18, 66, 18, 7, '#facc15') : ''}
      </g>`;
  }

  function thunderHammerGroup(level, enhancement) {
    const evolved = level >= 5;
    return `
      <g class="weapon-art thunder-weapon">
        ${evolved ? '<circle cx="0" cy="-82" r="64" fill="#facc15" opacity="0.2"/>' : ''}
        <path d="M-48 -132 L-18 -92 L-38 -88 L-4 -42 L-12 -86 L8 -90 Z" fill="#fde047" stroke="#ca8a04" stroke-width="3" stroke-linejoin="round"/>
        <path d="M38 -140 L22 -104 L42 -100 L16 -58 L20 -96 L2 -102 Z" fill="#fef08a" stroke="#ca8a04" stroke-width="3" stroke-linejoin="round"/>
        <rect x="-7" y="-72" width="15" height="112" rx="7" fill="#8a5527" stroke="#4a2b12" stroke-width="4"/>
        <path d="M-58 -142 L48 -142 L62 -118 L52 -72 L-48 -72 L-62 -116 Z" fill="#64748b" stroke="#263449" stroke-width="5" stroke-linejoin="round"/>
        <path d="M-48 -132 L38 -132 L48 -116 L40 -84 L-40 -84 L-50 -114 Z" fill="#94a3b8"/>
        <path d="M-18 -128 L2 -104 L-12 -100 L14 -78" fill="none" stroke="#fde047" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="0" cy="-108" r="11" fill="#facc15" stroke="#a16207" stroke-width="3"/>
        ${enhancement ? stars(enhancement, -18, 58, 18, 7, '#fde047') : ''}
      </g>`;
  }

  function weaponGroup(weaponId, level, enhancement) {
    return weaponId === 'thunder_hammer'
      ? thunderHammerGroup(level || 1, enhancement || 0)
      : flameSwordGroup(level || 1, enhancement || 0);
  }

  function weaponSVG(weaponId, options) {
    const opts = options || {};
    return `<svg viewBox="-95 -175 190 265" role="img" aria-label="${weaponId === 'thunder_hammer' ? 'サンダーハンマー' : 'フレイムソード'}">${weaponGroup(weaponId, opts.level, opts.enhancement)}</svg>`;
  }

  function heroSVG(weaponId, options) {
    const opts = options || {};
    const level = opts.level || 1;
    const enhancement = opts.enhancement || 0;
    const id = uid(opts.uid || 'hero');
    const evolved = level >= 5;
    return `
    <svg viewBox="0 0 360 340" role="img" aria-label="武器を持った主人公">
      <defs>
        <linearGradient id="cape-${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#1d4ed8"/><stop offset="0.55" stop-color="#172554"/><stop offset="1" stop-color="#0b1533"/>
        </linearGradient>
        <linearGradient id="cloth-${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2f6df6"/><stop offset="1" stop-color="#173f9e"/>
        </linearGradient>
        <linearGradient id="armor-${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e8eef8"/><stop offset="0.55" stop-color="#9fb2cc"/><stop offset="1" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      ${evolved ? '<ellipse cx="172" cy="172" rx="140" ry="152" fill="#facc15" opacity="0.17"/><ellipse cx="172" cy="172" rx="112" ry="126" fill="none" stroke="#fde047" stroke-width="3" opacity="0.55"/>' : ''}
      <!-- Flowing, pointed cape -->
      <path d="M126 112 C72 126 38 184 26 292 L72 252 L88 310 L122 242 L142 286 L154 176 Z" fill="url(#cape-${id})" stroke="#0b1533" stroke-width="5" stroke-linejoin="round"/>
      <path d="M214 118 C262 138 292 188 300 268 L258 238 L244 292 L216 232 L198 176 Z" fill="url(#cape-${id})" stroke="#0b1533" stroke-width="5" stroke-linejoin="round"/>
      <path d="M44 268 L88 286 L76 252" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linejoin="round" opacity="0.9"/>
      <!-- Legs in a ready stance -->
      <path d="M132 238 L104 302 L140 306 L156 254 Z" fill="#263449" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M196 238 L232 300 L196 306 L176 254 Z" fill="#263449" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M104 286 L142 288 L148 306 L142 320 L82 320 L92 300 Z" fill="#5b3418" stroke="#2d1708" stroke-width="4" stroke-linejoin="round"/>
      <path d="M194 288 L234 286 L254 306 L252 320 L190 320 L188 304 Z" fill="#5b3418" stroke="#2d1708" stroke-width="4" stroke-linejoin="round"/>
      <path d="M108 288 L140 290 M196 290 L230 288" stroke="#d99a22" stroke-width="5" stroke-linecap="round"/>
      <!-- Torso and armor -->
      <path d="M112 142 C128 124 204 124 222 144 L232 246 C196 262 138 262 102 246 Z" fill="url(#cloth-${id})" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M126 146 L168 176 L210 146 L220 202 L168 226 L114 202 Z" fill="url(#armor-${id})" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
      <path d="M168 176 L168 224 M126 164 L210 164" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
      <path d="M112 144 L168 190 L224 144 L210 124 L168 154 L126 124 Z" fill="#132c63" stroke="#fbbf24" stroke-width="5" stroke-linejoin="round"/>
      <rect x="108" y="224" width="120" height="22" rx="7" fill="#5b3418" stroke="#2d1708" stroke-width="4"/>
      <rect x="152" y="221" width="34" height="28" rx="5" fill="#facc15" stroke="#854d0e" stroke-width="4"/>
      <path d="M169 226 L176 235 L169 244 L162 235 Z" fill="#38bdf8" stroke="#075985" stroke-width="2"/>
      <path d="M196 228 L226 228 L222 254 L198 250 Z" fill="#7c4a21" stroke="#3f2410" stroke-width="3" stroke-linejoin="round"/>
      <!-- Left arm, guarding -->
      <path d="M116 150 C84 164 64 192 62 224 L98 230 C100 206 110 186 128 172 Z" fill="#1d4ed8" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M82 138 C104 126 126 132 134 150 L112 176 C92 172 78 158 82 138Z" fill="url(#armor-${id})" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
      <path d="M88 146 L122 158" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
      <circle cx="72" cy="234" r="16" fill="#ffd9b3" stroke="#9a5a33" stroke-width="4"/>
      <path d="M60 228 L84 228 M62 240 L82 240" stroke="#9a5a33" stroke-width="3" stroke-linecap="round"/>
      <!-- Right arm and interchangeable weapon -->
      <path d="M214 150 C244 156 264 174 274 196 L242 214 C234 194 220 180 202 170 Z" fill="#1d4ed8" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M202 136 C226 126 248 134 254 154 L230 178 C212 172 200 156 202 136Z" fill="url(#armor-${id})" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
      <path d="M210 146 L244 156" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(274 196) rotate(14) scale(0.86)">${weaponGroup(weaponId, level, enhancement)}</g>
      <circle cx="274" cy="204" r="16" fill="#ffd9b3" stroke="#9a5a33" stroke-width="4"/>
      <path d="M262 198 L286 198 M264 210 L284 210" stroke="#9a5a33" stroke-width="3" stroke-linecap="round"/>
      <!-- Pointed hood behind the head -->
      <path d="M100 118 C88 52 124 14 172 10 L246 30 L216 58 C240 76 248 108 236 146 L220 102 C204 66 132 62 112 104 Z" fill="#1d4ed8" stroke="#0b1533" stroke-width="6" stroke-linejoin="round"/>
      <path d="M108 108 C122 62 154 44 184 48 C214 52 232 76 236 108" fill="none" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
      <!-- Sharper face and hair -->
      <path d="M112 84 C112 50 138 34 168 34 C200 34 224 52 224 86 C224 116 208 144 184 154 C158 164 132 150 120 128 C114 114 112 100 112 84Z" fill="#ffe0bd" stroke="#9a5a33" stroke-width="4" stroke-linejoin="round"/>
      <path d="M104 96 C102 58 130 36 166 38 C202 40 228 62 228 98 L208 76 L196 100 L178 70 L158 98 L140 68 L124 98 L112 74 Z" fill="#4a2b16" stroke="#2d1708" stroke-width="3" stroke-linejoin="round"/>
      <path d="M126 58 C146 46 174 44 198 54 M142 70 L158 54 M178 70 L194 54" fill="none" stroke="#8a5527" stroke-width="4" stroke-linecap="round"/>
      <path d="M118 104 L150 112 M218 104 L186 112" stroke="#2d1708" stroke-width="7" stroke-linecap="round"/>
      <path d="M122 124 C132 114 148 114 156 124 C146 132 132 132 122 124Z" fill="#fff"/>
      <path d="M180 124 C188 114 204 114 214 124 C204 132 190 132 180 124Z" fill="#fff"/>
      <ellipse cx="140" cy="124" rx="6" ry="8" fill="#1c0f06"/>
      <ellipse cx="196" cy="124" rx="6" ry="8" fill="#1c0f06"/>
      <circle cx="142" cy="121" r="2" fill="#fff"/><circle cx="198" cy="121" r="2" fill="#fff"/>
      <path d="M168 126 L162 140 L172 140" fill="none" stroke="#c07a45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M148 150 C160 156 176 154 188 144" fill="none" stroke="#8a3b12" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="122" cy="142" rx="8" ry="4" fill="#fda4af" opacity="0.45"/>
      <ellipse cx="214" cy="142" rx="8" ry="4" fill="#fda4af" opacity="0.45"/>
      ${stars(evolved ? 3 : 1, evolved ? 142 : 170, 28, 28, 9, '#fde047')}
    </svg>`;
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

  function enemySVG(enemyId) {
    if (enemyId === 'goblin') return goblinSVG();
    if (enemyId === 'golem') return golemSVG();
    return slimeSVG();
  }

  root.ComboArt = { heroSVG, enemySVG, weaponSVG };
})(typeof self !== 'undefined' ? self : this);
