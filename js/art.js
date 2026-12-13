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
    <svg viewBox="0 0 340 330" role="img" aria-label="武器を持った主人公">
      <defs>
        <linearGradient id="cape-${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#2563eb"/><stop offset="1" stop-color="#172554"/>
        </linearGradient>
        <linearGradient id="cloth-${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1d4ed8"/>
        </linearGradient>
      </defs>
      ${evolved ? '<ellipse cx="160" cy="170" rx="128" ry="145" fill="#facc15" opacity="0.16"/>' : ''}
      <path d="M112 118 C55 150 34 230 48 292 C82 268 104 278 126 300 L150 190 Z" fill="url(#cape-${id})" stroke="#172554" stroke-width="5" stroke-linejoin="round"/>
      <path d="M205 126 C260 150 282 218 268 282 C238 254 218 268 198 292 L184 188 Z" fill="url(#cape-${id})" stroke="#172554" stroke-width="5" stroke-linejoin="round"/>
      <path d="M126 238 L104 302 L142 302 L154 252 Z" fill="#334155" stroke="#172554" stroke-width="5" stroke-linejoin="round"/>
      <path d="M190 238 L218 302 L180 302 L168 252 Z" fill="#334155" stroke="#172554" stroke-width="5" stroke-linejoin="round"/>
      <path d="M96 296 L146 296 L150 316 L88 316 C84 306 88 299 96 296Z" fill="#7c3f21" stroke="#3f2010" stroke-width="4"/>
      <path d="M176 296 L228 296 C238 300 240 308 236 316 L172 316Z" fill="#7c3f21" stroke="#3f2010" stroke-width="4"/>
      <path d="M105 142 C118 122 202 122 216 144 L228 248 C190 264 132 264 94 248 Z" fill="url(#cloth-${id})" stroke="#172554" stroke-width="5" stroke-linejoin="round"/>
      <path d="M104 146 L160 190 L218 146 L205 128 L160 158 L116 128Z" fill="#1e40af" stroke="#fbbf24" stroke-width="5" stroke-linejoin="round"/>
      <rect x="104" y="218" width="116" height="22" rx="8" fill="#7c3f21" stroke="#3f2010" stroke-width="4"/>
      <rect x="146" y="216" width="32" height="26" rx="5" fill="#facc15" stroke="#854d0e" stroke-width="4"/>
      <circle cx="160" cy="196" r="7" fill="#e0f2fe" stroke="#fbbf24" stroke-width="3"/>
      <path d="M108 154 C76 172 62 204 70 232 L102 224 C100 202 108 184 124 170Z" fill="#2563eb" stroke="#172554" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="76" cy="238" r="17" fill="#ffd9b3" stroke="#9a5a33" stroke-width="4"/>
      <path d="M205 154 C236 160 252 176 258 198 L228 214 C220 196 208 184 194 176Z" fill="#2563eb" stroke="#172554" stroke-width="5" stroke-linejoin="round"/>
      <g transform="translate(252 190) rotate(13) scale(0.82)">${weaponGroup(weaponId, level, enhancement)}</g>
      <circle cx="252" cy="198" r="17" fill="#ffd9b3" stroke="#9a5a33" stroke-width="4"/>
      <path d="M84 104 C82 42 124 14 164 14 C214 14 242 52 238 112 C224 82 202 62 164 62 C126 62 98 82 84 104Z" fill="#2563eb" stroke="#172554" stroke-width="6" stroke-linejoin="round"/>
      <path d="M92 104 C104 68 132 50 164 50 C198 50 224 72 232 106" fill="none" stroke="#fbbf24" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="162" cy="112" rx="58" ry="54" fill="#ffe0bd" stroke="#9a5a33" stroke-width="4"/>
      <path d="M104 96 C112 58 142 44 170 50 C202 56 220 76 222 102 C202 82 188 92 172 76 C154 94 132 76 118 96 C110 104 104 104 104 96Z" fill="#6b3f22"/>
      <path d="M116 104 L147 114 M208 104 L177 114" stroke="#4a2b12" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="134" cy="124" rx="8" ry="11" fill="#2b1608"/>
      <ellipse cx="190" cy="124" rx="8" ry="11" fill="#2b1608"/>
      <circle cx="137" cy="120" r="3" fill="#fff"/><circle cx="193" cy="120" r="3" fill="#fff"/>
      <path d="M146 150 C156 158 170 158 180 148" fill="none" stroke="#9a3412" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="116" cy="144" rx="10" ry="6" fill="#fda4af" opacity="0.75"/>
      <ellipse cx="208" cy="144" rx="10" ry="6" fill="#fda4af" opacity="0.75"/>
      ${stars(evolved ? 3 : 1, evolved ? 132 : 160, 34, 28, 10, '#fde047')}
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
