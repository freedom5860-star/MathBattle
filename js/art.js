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
    <svg viewBox="0 0 360 352" role="img" aria-label="赤いスカーフと星の鎧を身につけ、武器を持った主人公">
      <defs>
        <linearGradient id="cape-${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#2563eb"/><stop offset="0.55" stop-color="#172554"/><stop offset="1" stop-color="#0b1533"/>
        </linearGradient>
        <linearGradient id="armor-${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f8fafc"/><stop offset="0.52" stop-color="#cbd5e1"/><stop offset="1" stop-color="#7c8da6"/>
        </linearGradient>
        <linearGradient id="scarf-${id}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#ef4444"/><stop offset="1" stop-color="#991b1b"/>
        </linearGradient>
      </defs>
      ${evolved ? '<ellipse cx="178" cy="178" rx="142" ry="158" fill="#facc15" opacity="0.16"/><ellipse cx="178" cy="178" rx="116" ry="132" fill="none" stroke="#fde047" stroke-width="3" opacity="0.55"/>' : ''}
      <!-- Large asymmetric blue cape: the main hero silhouette -->
      <path d="M138 126 C82 140 48 196 34 306 L78 264 L92 326 L124 252 L146 300 L158 178 Z" fill="url(#cape-${id})" stroke="#0b1533" stroke-width="5" stroke-linejoin="round"/>
      <path d="M216 128 C264 142 296 190 306 272 L264 240 L252 300 L226 234 L206 176 Z" fill="url(#cape-${id})" stroke="#0b1533" stroke-width="5" stroke-linejoin="round"/>
      <path d="M48 282 L88 300 L78 264 M286 252 L254 272 L264 240" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linejoin="round" opacity="0.9"/>
      <path d="M196 116 C238 100 278 104 314 82 L302 112 L330 104 C306 136 258 146 214 136 Z" fill="url(#scarf-${id})" stroke="#7f1d1d" stroke-width="4" stroke-linejoin="round"/>
      <!-- Long, slim legs in a dynamic staggered stance -->
      <path d="M146 222 L118 292 L146 300 L166 248 Z" fill="#1d4ed8" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M196 222 L230 286 L204 298 L180 248 Z" fill="#173f9e" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <!-- Armored shin guards with star motifs -->
      <path d="M116 272 L148 278 L144 316 L118 314 Z" fill="url(#armor-${id})" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
      <path d="M202 272 L232 266 L240 304 L210 312 Z" fill="url(#armor-${id})" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
      ${stars(1, 132, 294, 0, 10, '#f59e0b')}
      ${stars(1, 221, 288, 0, 9, '#f59e0b')}
      <path d="M112 310 L146 312 L156 330 L150 342 L88 342 L98 322 Z" fill="#475569" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
      <path d="M204 308 L240 302 L264 322 L262 340 L198 340 L196 322 Z" fill="#475569" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
      <path d="M104 326 L146 328 M206 324 L248 320" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
      <!-- Slim torso: silver breastplate tapering to the waist -->
      <path d="M126 138 C144 124 204 124 222 140 L214 228 C190 240 154 240 132 228 Z" fill="#1e3a8a" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M132 140 L174 164 L216 140 L210 206 L174 228 L138 206 Z" fill="url(#armor-${id})" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
      <path d="M174 164 L174 224 M140 182 L208 182" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
      <path d="M132 140 L174 164 L216 140 L208 128 L174 148 L140 128 Z" fill="#f59e0b" stroke="#92400e" stroke-width="3" stroke-linejoin="round"/>
      ${stars(1, 174, 198, 0, 24, '#facc15')}
      ${stars(1, 174, 198, 0, 13, '#f59e0b')}
      <!-- Leather belt and pouches -->
      <path d="M128 220 L220 220 L218 242 L130 242 Z" fill="#6b3f1d" stroke="#2d1708" stroke-width="4" stroke-linejoin="round"/>
      <rect x="160" y="218" width="30" height="26" rx="5" fill="#facc15" stroke="#854d0e" stroke-width="4"/>
      <path d="M175 223 L182 231 L175 239 L168 231 Z" fill="#38bdf8" stroke="#075985" stroke-width="2"/>
      <path d="M116 224 L142 224 L140 254 L118 250 Z" fill="#8a5527" stroke="#3f2410" stroke-width="3" stroke-linejoin="round"/>
      <path d="M204 224 L230 224 L228 254 L206 250 Z" fill="#8a5527" stroke="#3f2410" stroke-width="3" stroke-linejoin="round"/>
      <path d="M118 236 L140 236 M206 236 L228 236" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
      <!-- Left arm with one oversized pauldron -->
      <path d="M128 146 C100 158 82 184 78 216 L110 224 C114 198 126 178 142 166 Z" fill="#1d4ed8" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M66 146 C72 116 108 102 136 116 C152 124 154 148 140 164 C116 180 78 176 66 146Z" fill="url(#armor-${id})" stroke="#334155" stroke-width="5" stroke-linejoin="round"/>
      <path d="M72 142 C92 158 122 160 144 146" fill="none" stroke="#f59e0b" stroke-width="7" stroke-linecap="round"/>
      ${stars(1, 108, 132, 0, 16, '#facc15')}
      <circle cx="86" cy="228" r="15" fill="#ffd9b3" stroke="#9a5a33" stroke-width="4"/>
      <path d="M74 222 L98 222 M76 234 L96 234" stroke="#9a5a33" stroke-width="3" stroke-linecap="round"/>
      <!-- Right arm, smaller pauldron, interchangeable weapon -->
      <path d="M214 146 C242 152 262 168 274 190 L244 208 C236 188 222 172 204 162 Z" fill="#1d4ed8" stroke="#101827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M202 132 C224 120 248 128 254 148 L232 170 C214 164 200 150 202 132Z" fill="url(#armor-${id})" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
      <path d="M208 142 L246 152" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/>
      <g transform="translate(282 184) rotate(13) scale(0.84)">${weaponGroup(weaponId, level, enhancement)}</g>
      <circle cx="282" cy="192" r="15" fill="#ffd9b3" stroke="#9a5a33" stroke-width="4"/>
      <path d="M270 186 L294 186 M272 198 L292 198" stroke="#9a5a33" stroke-width="3" stroke-linecap="round"/>
      <!-- Flowing red scarf: signature accent, no hood -->
      <path d="M132 118 C152 104 196 104 216 120 L208 146 C188 134 158 134 140 146 Z" fill="url(#scarf-${id})" stroke="#7f1d1d" stroke-width="4" stroke-linejoin="round"/>
      <path d="M146 128 C168 118 192 118 206 128" fill="none" stroke="#fca5a5" stroke-width="4" stroke-linecap="round"/>
      <!-- Smaller, sharper face -->
      <g transform="translate(21 0) scale(0.88)">
      <path d="M136 76 C136 48 154 34 176 34 C198 34 216 50 216 78 C216 104 204 126 188 134 C168 142 146 128 140 104 C137 94 136 85 136 76Z" fill="#ffe0bd" stroke="#9a5a33" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="134" cy="88" r="9" fill="#ffe0bd" stroke="#9a5a33" stroke-width="3"/>
      <circle cx="218" cy="88" r="9" fill="#ffe0bd" stroke="#9a5a33" stroke-width="3"/>
      <!-- Spiky, windswept brown hair -->
      <path d="M126 88 C112 58 128 34 150 28 L142 10 L168 24 L176 4 L190 24 L218 8 L210 30 C234 38 240 64 228 92 L210 66 L200 92 L184 60 L166 90 L150 58 L138 90 L128 68 Z" fill="#5b3418" stroke="#2d1708" stroke-width="4" stroke-linejoin="round"/>
      <path d="M146 42 L166 28 M184 42 L204 28 M160 58 L176 40" fill="none" stroke="#a16207" stroke-width="4" stroke-linecap="round"/>
      <!-- Confident, energetic expression -->
      <path d="M142 88 L166 94 M210 88 L186 94" stroke="#2d1708" stroke-width="6" stroke-linecap="round"/>
      <path d="M144 104 C152 96 164 96 170 104 C162 110 150 110 144 104Z" fill="#fff"/>
      <path d="M184 104 C190 96 202 96 210 104 C202 110 190 110 184 104Z" fill="#fff"/>
      <ellipse cx="158" cy="104" rx="5" ry="7" fill="#1c0f06"/>
      <ellipse cx="196" cy="104" rx="5" ry="7" fill="#1c0f06"/>
      <circle cx="160" cy="101" r="2" fill="#fff"/><circle cx="198" cy="101" r="2" fill="#fff"/>
      <path d="M177 106 L172 118 L180 118" fill="none" stroke="#c07a45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M156 124 C168 136 190 134 202 120 C198 140 164 144 156 124Z" fill="#7c2d12" stroke="#7c2d12" stroke-width="3" stroke-linejoin="round"/>
      <path d="M160 126 C172 132 190 130 198 122 L194 130 C182 136 168 134 162 130Z" fill="#fff"/>
      <ellipse cx="144" cy="118" rx="7" ry="4" fill="#fda4af" opacity="0.45"/>
      <ellipse cx="210" cy="118" rx="7" ry="4" fill="#fda4af" opacity="0.45"/>
      </g>
      ${evolved ? stars(3, 138, 24, 38, 9, '#fde047') : ''}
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
