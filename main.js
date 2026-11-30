/* =========================================================
   COSMOS v2 — age gate → warp → eclipse reveal → one orb, many poses
   ========================================================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 150) : ms));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const isMobile = () => innerWidth < 860;

/* ---------------------------------------------------------
   PRODUCTS
   --------------------------------------------------------- */
const PRODUCTS = [
  { key: 'elevator', name: 'Space Elevator', sub: 'Nirvana', pose: '-0.3,2.6,1.4,6.75,0.12',
    tag: 'Ascend, slowly.',
    copy: 'A gentle, steady rise above the noise. For the moments you want to leave the ground floor of your day behind and take the long way up.',
    specs: [['Feel', 'Ascent'], ['Pace', 'Unhurried'], ['Moment', 'Evening']] },
  { key: 'moon', name: "Goldilocks'", sub: 'Moonwalk Bytes', pose: '-0.3,2.6,1.45,5.85,-0.08',
    tag: 'Not too much. Not too little. Just right.',
    copy: 'Small, measured bites for an easy walk across the lunar surface. Light steps, soft gravity, nothing to rush.',
    specs: [['Feel', 'Light'], ['Format', 'Bites'], ['Moment', 'Anytime']] },
  { key: 'belt', name: 'Asteroid Belt', sub: '', pose: '-0.3,2.6,1.15,6.55,0.35',
    tag: 'A thousand small worlds, held in one ring.',
    copy: 'For gathering scattered thoughts back into a steady orbit. Everything keeps moving, just in the same direction again.',
    specs: [['Feel', 'Grounded'], ['Pace', 'Steady'], ['Moment', 'Daytime']] },
  { key: 'hole', name: 'Event Horizon', sub: '', pose: '-0.3,2.6,1.2,6.283,0.18',
    tag: 'Where the outside world stops pulling.',
    copy: 'Deep, enveloping and still. Cross the line where the old noise can no longer follow you in.',
    specs: [['Feel', 'Deep'], ['Pace', 'Still'], ['Moment', 'Night']] },
  { key: 'sing', name: 'Singularity', sub: '', pose: '-0.3,2.6,1.3,6.283,0',
    tag: 'Everything, in a single point.',
    copy: 'Our most concentrated expression. One point of focus, infinite depth.',
    specs: [['Feel', 'Focused'], ['Strength', 'Concentrated'], ['For', 'Experienced']] },
];

/* ---------------------------------------------------------
   SAMPLE PACKAGING — a stand-up pouch per product, drawn as SVG:
   one colour + one celestial illustration each, shared layout.
   (Placeholder artwork until the client's real print exists.)
   --------------------------------------------------------- */
const POUCH = {
  elev: { c1: '#0d4a44', c2: '#1f8a62', acc: '#b9ec4a', ink: '#ffffff', line: 'Leaf edibles · Ascent' },
  moon: { c1: '#b5591a', c2: '#f2b441', acc: '#fff3c9', ink: '#2a1405', line: 'Leaf edibles · Light' },
  belt: { c1: '#24157a', c2: '#7b5cff', acc: '#e6dcff', ink: '#ffffff', line: 'Leaf edibles · Grounded' },
  hole: { c1: '#05050a', c2: '#2b0f30', acc: '#ff8a3d', ink: '#ffffff', line: 'Leaf edibles · Deep' },
  sing: { c1: '#dcd5ff', c2: '#ffffff', acc: '#5a2fd8', ink: '#160c38', line: 'Leaf edibles · Focused' },
};
const STARS = [[112, 150], [190, 140], [205, 230], [96, 238], [160, 128], [128, 262], [214, 186], [88, 196]];
function glyph(art, c, u) {
  switch (art) {
    case 'elev': return `<circle cx="150" cy="340" r="150" fill="#06201c" stroke="${c.acc}" stroke-width="3"/>
      <rect x="148.5" y="118" width="3" height="80" fill="url(#beam${u})"/><rect x="145" y="168" width="10" height="16" rx="5" fill="#fff"/>`;
    case 'moon': return `<mask id="bite${u}"><rect width="300" height="420" fill="#fff"/><circle cx="196" cy="160" r="26" fill="#000"/></mask>
      <g mask="url(#bite${u})"><circle cx="150" cy="205" r="58" fill="url(#moonG${u})"/><circle cx="130" cy="190" r="9" fill="#000" opacity=".12"/><circle cx="165" cy="225" r="13" fill="#000" opacity=".1"/><circle cx="140" cy="235" r="5" fill="#000" opacity=".1"/></g>`;
    case 'belt': return `<ellipse cx="150" cy="205" rx="84" ry="20" fill="none" stroke="${c.acc}" stroke-width="5" stroke-dasharray="2 7" stroke-linecap="round" transform="rotate(-14 150 205)" opacity=".85"/>
      <circle cx="150" cy="205" r="38" fill="url(#planG${u})"/>
      <path d="M68 222 A84 20 -14 0 0 232 188" fill="none" stroke="${c.acc}" stroke-width="5" stroke-dasharray="2 7" stroke-linecap="round" transform="rotate(0 150 205)" opacity=".95"/>`;
    case 'hole': return `<ellipse cx="150" cy="208" rx="86" ry="16" fill="url(#diskG${u})" opacity=".9" transform="rotate(-8 150 208)"/>
      <circle cx="150" cy="205" r="36" fill="#000" stroke="#ffe3b8" stroke-width="2"/><circle cx="150" cy="205" r="44" fill="none" stroke="${c.acc}" stroke-opacity=".35" stroke-width="6"/>`;
    case 'sing': return `<circle cx="150" cy="205" r="60" fill="url(#singG${u})"/><rect x="70" y="204" width="160" height="2" fill="#fff"/><rect x="149" y="125" width="2" height="160" fill="#fff"/><circle cx="150" cy="205" r="6" fill="#fff"/>`;
  }
  return '';
}
function pouchSVG(p, u, T = false) {   // T = texture mode: stand-alone SVG, no text (drawn on canvas instead)
  const c = POUCH[p.art];
  const name = p.name.toUpperCase(), sub = (p.sub || '').toUpperCase();
  const leaf = (x, y, s, col) => `<use href="#i-leaf" x="${x - 60 * s}" y="${y - 70 * s}" width="${120 * s}" height="${100 * s}" style="color:${col}"/>`;
  return `<svg ${T ? 'xmlns="http://www.w3.org/2000/svg" width="600" height="840"' : 'class="pouch"'} viewBox="0 0 300 420" role="img" aria-label="Sample COSMOS pouch: ${p.name} ${p.sub || ''}">
  <defs>${T ? LEAF_SYMBOL : ''}
    <linearGradient id="body${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.c2}"/><stop offset="1" stop-color="${c.c1}"/></linearGradient>
    <linearGradient id="gloss${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff" stop-opacity=".28"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
    <radialGradient id="win${u}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#2b1b6b"/><stop offset="1" stop-color="#0a0618"/></radialGradient>
    <linearGradient id="beam${u}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c.acc}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="moonG${u}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff6d6"/><stop offset=".5" stop-color="#f1c96b"/><stop offset="1" stop-color="#9b7322"/></radialGradient>
    <radialGradient id="planG${u}" cx=".35" cy=".3"><stop offset="0" stop-color="#efeaff"/><stop offset=".5" stop-color="#7b5cff"/><stop offset="1" stop-color="#1b1547"/></radialGradient>
    <linearGradient id="diskG${u}"><stop offset="0" stop-color="#6a2070"/><stop offset=".3" stop-color="#ff6a3d"/><stop offset=".5" stop-color="#fff3d0"/><stop offset=".7" stop-color="#ffb347"/><stop offset="1" stop-color="#6a2070"/></linearGradient>
    <radialGradient id="singG${u}"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#d9ffa0" stop-opacity=".8"/><stop offset=".6" stop-color="#7b5cff" stop-opacity=".35"/><stop offset="1" stop-color="#7b5cff" stop-opacity="0"/></radialGradient>
    <clipPath id="clipW${u}"><circle cx="150" cy="205" r="88"/></clipPath>
    <clipPath id="clipP${u}"><path d="M20 14 H280 L284 44 Q291 220 287 378 Q285 410 255 412 H45 Q15 410 13 378 Q9 220 16 44 Z"/></clipPath>
  </defs>
  ${T ? '' : '<ellipse cx="150" cy="414" rx="120" ry="7" fill="#000" opacity=".35"/>'}
  <g clip-path="url(#clipP${u})">
    <rect width="300" height="420" fill="url(#body${u})"/>
    ${leaf(58, 330, .55, c.ink + '22')}${leaf(250, 120, .7, c.ink + '1a')}
    <rect x="0" y="14" width="300" height="20" fill="#000" opacity=".12"/>
    <path d="M0 34 ${Array.from({ length: 38 }, (_, k) => `L${k * 8 + 4} ${k % 2 ? 34 : 30}`).join(' ')} L300 34" fill="none" stroke="#000" stroke-opacity=".18"/>
    ${T ? '' : `<text x="150" y="70" text-anchor="middle" font-family="Montserrat" font-size="25" letter-spacing="3" fill="${c.ink}">C<tspan fill="transparent">O</tspan>SMOS</text>`}
    ${leaf(129.5, 66, .19, c.acc)}
    <g clip-path="url(#clipW${u})"><rect x="60" y="115" width="180" height="180" fill="url(#win${u})"/>
      ${STARS.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k % 3 ? 1.2 : 1.8}" fill="#fff" opacity=".8"/>`).join('')}
      ${glyph(p.art, c, u)}</g>
    <circle cx="150" cy="205" r="88" fill="none" stroke="${c.acc}" stroke-width="2.5"/>
    ${T ? '' : `<text x="150" y="324" text-anchor="middle" font-family="Unbounded" font-weight="800" font-size="${name.length > 12 ? 19 : 22}" fill="${c.ink}">${name}</text>
    ${sub ? `<text x="150" y="346" text-anchor="middle" font-family="Unbounded" font-weight="700" font-size="13" fill="${c.ink}" opacity=".85">${sub}</text>` : ''}
    <text x="150" y="${sub ? 368 : 352}" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="10" letter-spacing="1.5" fill="${c.ink}" opacity=".75">${c.line.toUpperCase()}</text>
    <circle cx="252" cy="384" r="17" fill="${c.ink}"/><text x="252" y="388.5" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="12" fill="${c.c1}">21+</text>
    <text x="34" y="390" font-family="Space Grotesk" font-weight="700" font-size="8.5" letter-spacing="1.3" fill="${c.ink}" opacity=".6">SAMPLE PACKAGING</text>`}
    ${T ? '' : `<rect width="300" height="420" fill="url(#gloss${u})"/>`}
  </g>
  <path d="M20 14 H280 L284 44 Q291 220 287 378 Q285 410 255 412 H45 Q15 410 13 378 Q9 220 16 44 Z" fill="none" stroke="#fff" stroke-opacity=".25"/>
  <path d="M10 46 L18 50 L10 54" fill="none" stroke="#000" stroke-opacity=".3"/>
</svg>`;
}

/* --- pouch artwork → canvas textures for the 3D pouch (front + back) --- */
const LEAF_SYMBOL = '<symbol id="i-leaf" viewBox="-60 -70 120 100"><g fill="currentColor"><path d="M0,0 Q4,-34 0,-68 Q-4,-34 0,0Z"/><path transform="rotate(47)" d="M0,0 Q3.5,-30 0,-60 Q-3.5,-30 0,0Z"/><path transform="rotate(-47)" d="M0,0 Q3.5,-30 0,-60 Q-3.5,-30 0,0Z"/><path transform="rotate(100)" d="M0,0 Q3,-24 0,-48 Q-3,-24 0,0Z"/><path transform="rotate(-100)" d="M0,0 Q3,-24 0,-48 Q-3,-24 0,0Z"/><path transform="rotate(135)" d="M0,0 Q2.4,-16 0,-32 Q-2.4,-16 0,0Z"/><path transform="rotate(-135)" d="M0,0 Q2.4,-16 0,-32 Q-2.4,-16 0,0Z"/></g></symbol>';
const POUCH_PATH = 'M20 14 H280 L284 44 Q291 220 287 378 Q285 410 255 412 H45 Q15 410 13 378 Q9 220 16 44 Z';
async function pouchTextures(p, u) {
  const c = POUCH[p.art];
  await Promise.all(['800 22px Unbounded', '700 13px Unbounded', '700 10px "Space Grotesk"', '500 10px "Space Grotesk"', '400 25px Montserrat']
    .map(f => document.fonts.load(f).catch(() => null)));
  // front: the SVG artwork (without text) rasterised, then the text drawn in the page's web fonts
  const url = URL.createObjectURL(new Blob([pouchSVG(p, u, true)], { type: 'image/svg+xml' }));
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const front = document.createElement('canvas'); front.width = 600; front.height = 840;
  const g = front.getContext('2d');
  g.drawImage(img, 0, 0, 600, 840); URL.revokeObjectURL(url);
  g.scale(2, 2); g.fillStyle = c.ink; g.textBaseline = 'alphabetic';
  const txt = (s, x, y, font, { a = 1, ls = 0, align = 'center', col = c.ink } = {}) => {
    g.save(); g.font = font; g.globalAlpha = a; g.letterSpacing = ls + 'px'; g.textAlign = align; g.fillStyle = col; g.fillText(s, x, y); g.restore();
  };
  g.font = '400 25px Montserrat'; g.letterSpacing = '3px';
  const w = g.measureText('COSMOS').width, x0 = 150 - w / 2, wCO = g.measureText('CO').width;
  txt('C', x0, 70, '400 25px Montserrat', { ls: 3, align: 'left' });
  txt('SMOS', x0 + wCO, 70, '400 25px Montserrat', { ls: 3, align: 'left' });
  const name = p.name.toUpperCase(), sub = (p.sub || '').toUpperCase();
  txt(name, 150, 324, `800 ${name.length > 12 ? 19 : 22}px Unbounded`);
  if (sub) txt(sub, 150, 346, '700 13px Unbounded', { a: .85 });
  txt(c.line.toUpperCase(), 150, sub ? 368 : 352, '700 10px "Space Grotesk"', { a: .75, ls: 1.5 });
  txt('21+', 252, 388.5, '700 12px "Space Grotesk"', { col: c.c1 });
  txt('SAMPLE PACKAGING', 34, 390, '700 8.5px "Space Grotesk"', { a: .6, ls: 1.3, align: 'left' });

  // back: brand panel, info box, barcode
  const back = document.createElement('canvas'); back.width = 600; back.height = 840;
  const b = back.getContext('2d'); b.scale(2, 2);
  b.save(); b.clip(new Path2D(POUCH_PATH));
  const gr = b.createLinearGradient(300, 0, 0, 420); gr.addColorStop(0, c.c2); gr.addColorStop(1, c.c1);
  b.fillStyle = gr; b.fillRect(0, 0, 300, 420);
  b.fillStyle = 'rgba(0,0,0,.14)'; b.fillRect(0, 0, 300, 420); b.fillRect(0, 14, 300, 20);
  const bt = (s, x, y, font, o = {}) => { b.save(); b.font = font; b.globalAlpha = o.a ?? 1; b.letterSpacing = (o.ls || 0) + 'px'; b.textAlign = o.align || 'left'; b.fillStyle = o.col || c.ink; b.fillText(s, x, y); b.restore(); };
  bt('COSMOS', 150, 78, '400 22px Montserrat', { ls: 4, align: 'center' });
  bt('LIFE BEYOND THIS ORBIT', 150, 96, '700 8px "Space Grotesk"', { ls: 2, align: 'center', a: .7 });
  b.fillStyle = 'rgba(255,255,255,.1)'; b.strokeStyle = c.acc; b.lineWidth = 1;
  b.beginPath(); b.roundRect(30, 116, 240, 168, 12); b.fill(); b.globalAlpha = .6; b.stroke(); b.globalAlpha = 1;
  bt('ABOUT THIS POUCH', 46, 140, '700 8.5px "Space Grotesk"', { ls: 1.4, col: c.acc });
  bt(p.name.toUpperCase(), 46, 162, '700 12px Unbounded');
  if (p.sub) bt(p.sub.toUpperCase(), 46, 178, '700 9px Unbounded', { a: .85 });
  ['Sample packaging for review.', 'Ingredients, dose and batch', 'details to follow on the final print.'].forEach((l, i) => bt(l, 46, 204 + i * 15, '500 10px "Space Grotesk"', { a: .85 }));
  bt('FOR ADULTS 21+ ONLY · KEEP AWAY FROM CHILDREN', 46, 268, '700 7px "Space Grotesk"', { ls: .8, a: .75 });
  // barcode
  b.fillStyle = '#fff'; b.beginPath(); b.roundRect(36, 310, 120, 62, 6); b.fill();
  b.fillStyle = '#111'; let bx = 44, sd = 7;
  while (bx < 146) { sd = (sd * 9301 + 49297) % 233280; const bw = 1 + (sd % 3); b.fillRect(bx, 318, bw, 40); bx += bw + 1 + ((sd >> 3) % 2); }
  b.font = '600 7px "Space Grotesk"'; b.fillText('8 901234 567890', 54, 367);
  bt('info@cosmoscannabis.in', 264, 372, '600 8px "Space Grotesk"', { align: 'right', a: .8 });
  b.restore();
  return { front, back };
}

$('#collection').innerHTML = PRODUCTS.map((p, i) => `
  <section class="scene product" id="p${i + 1}" data-pose="${p.pose}" data-look="${p.key}" data-name="${(p.name + (p.sub ? ' ' + p.sub : '')).toUpperCase()}">
    <div class="product__inner">
      <div class="product__txt">
        <p class="mono product__idx fade"><span>THE COLLECTION</span><span><b>0${i + 1}</b> / 05</span></p>
        <h2 class="product__name fade">${p.name}${p.sub ? `<small>${p.sub}</small>` : ''}</h2>
        <p class="product__tag fade">${p.tag}</p>
        <p class="product__copy fade">${p.copy}</p>
        <ul class="specs mono fade">${p.specs.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>
        <a class="btn fade" href="mailto:info@cosmoscannabis.in?subject=${encodeURIComponent('Enquiry: ' + p.name + (p.sub ? ' – ' + p.sub : ''))}"><span class="roll">Enquire now</span> <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </section>`).join('');

/* ---------------------------------------------------------
   PACKAGING SHELF + PACKS (sample pouches and bundle packs)
   --------------------------------------------------------- */
const ART = { elevator: 'elev', moon: 'moon', belt: 'belt', hole: 'hole', sing: 'sing' };
const POUCHES = PRODUCTS.map(p => ({ ...p, art: ART[p.key] }));
const fullName = p => p.name + (p.sub ? ' – ' + p.sub : '');

$('#shelf').innerHTML = POUCHES.map((p, i) => `
  <figure class="shelf__item">
    <div class="shelf__pouch">${pouchSVG(p, 's' + i)}</div>
    <figcaption class="mono"><b>0${i + 1}</b> ${fullName(p)}</figcaption>
  </figure>`).join('');

// sample prices only — final pricing to come from the client
const SINGLE = 1399;
const PACKS = [
  { name: 'Single Orbit', line: 'One pouch of your choice', items: ['Any 1 of the 5 products'], picks: [0], price: SINGLE },
  { name: 'Discovery Trio', line: 'Three worlds to start with', badge: 'Best to start', items: [fullName(POUCHES[0]), fullName(POUCHES[1]), fullName(POUCHES[3])], picks: [0, 1, 3], price: 3799 },
  { name: 'Full Cosmos', line: 'The whole collection', items: ['All 5 products, one of each'], picks: [0, 1, 2, 3, 4], price: 5999 },
];
const inr = n => '₹' + n.toLocaleString('en-IN');
$('#packGrid').innerHTML = PACKS.map((k, i) => {
  const save = SINGLE * k.picks.length - k.price;
  return `
  <article class="pack${k.badge ? ' pack--hot' : ''}">
    ${k.badge ? `<span class="pack__badge mono">${k.badge}</span>` : ''}
    <div class="pack__fan" style="--n:${k.picks.length}">
      ${k.picks.map((pi, j) => `<div class="pack__p" style="--j:${j - (k.picks.length - 1) / 2}">${pouchSVG(POUCHES[pi], `k${i}_${j}`)}</div>`).join('')}
    </div>
    <p class="mono pack__idx">PACK 0${i + 1} · ${k.picks.length} ${k.picks.length > 1 ? 'POUCHES' : 'POUCH'}</p>
    <h3 class="pack__name">${k.name}</h3>
    <p class="pack__line">${k.line}</p>
    <ul class="pack__items mono">${k.items.map(t => `<li>${t}</li>`).join('')}</ul>
    <div class="pack__price"><span class="pack__amt">${inr(k.price)}</span><span class="mono">${save > 0 ? `SAVE ${inr(save)} · ` : ''}SAMPLE PRICE</span></div>
    <a class="btn" href="mailto:info@cosmoscannabis.in?subject=${encodeURIComponent('Pack enquiry: ' + k.name)}"><span class="roll">Enquire about this pack</span> <span aria-hidden="true">→</span></a>
  </article>`;
}).join('');

/* ---------------------------------------------------------
   SMALL DOM SETUP: eclipse marks, letter-roll links, chart ticks
   --------------------------------------------------------- */
const sym = $('#leaf-o');
$$('svg.wm-o').forEach(s => { s.innerHTML = sym.innerHTML; });

$$('.roll').forEach(el => {
  const t = el.textContent;
  el.setAttribute('aria-label', t);
  el.innerHTML = [...t].map((c, i) => `<span class="ch" style="--i:${i}" aria-hidden="true"><span>${c}</span><span>${c}</span></span>`).join('');
});


$('#yr').textContent = new Date().getFullYear();

/* ---------------------------------------------------------
   STARFIELD (2D canvas) — doubles as the warp drive
   --------------------------------------------------------- */
const Space = (() => {
  const cv = $('#space'), ctx = cv.getContext('2d');
  const BASE = 0.00035;
  let W, H, F, stars = [], speed = BASE, target = BASE, mx = 0, my = 0, tmx = 0, tmy = 0;
  const tints = ['255,248,236', '255,248,236', '255,248,236', '214,236,160', '255,226,190'];
  const N = innerWidth < 700 ? 380 : 800;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; F = Math.max(W, H) * .55;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spawn(s, far) {
    s.x = (Math.random() - .5) * 2.2; s.y = (Math.random() - .5) * 2.2;
    s.z = far ? 1 : Math.random() * .98 + .02; s.pz = s.z;
    s.t = tints[(Math.random() * tints.length) | 0]; s.tw = Math.random() * 6.28;
    return s;
  }
  for (let i = 0; i < N; i++) stars.push(spawn({}));
  let last = performance.now(), lastY = scrollY, sv = 0;
  function frame(now) {
    const dt = Math.min(48, now - last) / 16.67; last = now;
    speed += (target - speed) * .06 * dt;
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    sv += (Math.abs(scrollY - lastY) * .000025 - sv) * .15; lastY = scrollY;
    const v = (speed + sv) * dt;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2 + mx * 30, cy = H / 2 + my * 30, streak = speed > .003;
    for (const s of stars) {
      s.pz = s.z; s.z -= v;
      if (s.z <= .01) { spawn(s, true); continue; }
      const sx = cx + (s.x / s.z) * F, sy = cy + (s.y / s.z) * F;
      if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) { spawn(s, true); continue; }
      const depth = 1 - s.z;
      const a = Math.min(1, depth * 1.3) * (streak ? 1 : (.6 + .4 * Math.sin(now * .002 + s.tw)));
      if (streak) {
        const px = cx + (s.x / (s.pz + v * 6)) * F, py = cy + (s.y / (s.pz + v * 6)) * F;
        ctx.strokeStyle = `rgba(${s.t},${a})`; ctx.lineWidth = Math.max(.6, depth * 2.2);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${s.t},${a})`;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(.35, depth * 1.5), 0, 6.283); ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  addEventListener('pointermove', e => { tmx = e.clientX / W - .5; tmy = e.clientY / H - .5; });
  resize(); requestAnimationFrame(frame);
  return { warp(l) { target = BASE + l * (reduce ? 0 : .055); }, calm() { target = BASE; } };
})();

/* ---------------------------------------------------------
   CURSOR
   --------------------------------------------------------- */
{
  const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring');
  let cx = -100, cy = -100, rx = -100, ry = -100;
  addEventListener('pointermove', e => { cx = e.clientX; cy = e.clientY; });
  (function loop() {
    rx += (cx - rx) * .18; ry += (cy - ry) * .18;
    dot.style.transform = `translate(${cx}px,${cy}px)`; ring.style.transform = `translate(${rx}px,${ry}px)`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener('pointerover', e => cur.classList.toggle('is-hover', !!e.target.closest('a,button')));
}

/* ---------------------------------------------------------
   THREE.JS ORB — loaded lazily; site still works without WebGL
   --------------------------------------------------------- */
let Orb = null;
import('./orb.js').then(m => {
  Orb = window.__cosmosOrb = m.createOrb($('#orb'));
  // draw every sample pouch into textures for the 3D pouch shown in the Collection
  Promise.all(POUCHES.map((p, i) => pouchTextures(p, 't' + i)))
    .then(list => { Orb.setPouchTextures(list); onScroll(); })
    .catch(err => console.warn('Pouch textures failed:', err));
}).catch(err => console.warn('Orb unavailable:', err));

/* ---------------------------------------------------------
   1. AGE GATE — shown on every visit: "Are you 21 or older?" YES → site opens, NO → message
   --------------------------------------------------------- */
const gate = $('#gate'), yes = $('#ageYes'), no = $('#ageNo');
let done = false;
yes.addEventListener('pointerenter', () => !done && Space.warp(.12));   // stars lean forward when you hover YES
yes.addEventListener('pointerleave', () => !done && Space.calm());
yes.addEventListener('click', () => { if (done) return; done = true; enter(); });
no.addEventListener('click', () => {
  if (done) return;
  Space.calm();
  $('#ageChoice').hidden = true; $('.gate__sub').hidden = true; $('#denied').hidden = false;
});

async function enter() {
  Space.warp(1);
  gate.classList.add('is-gone');
  await wait(1100);
  Space.calm();
  await wait(450);
  revealLogo();
}

/* ---------------------------------------------------------
   2. LEAF LOGO REVEAL → lands as the giant brand mark
   --------------------------------------------------------- */
const rv = $('#reveal'), mark = $('#revealMark'), brand = $('#brand');
$$('.wm-l', mark).forEach((l, i) => { l.style.setProperty('--from', i ? '.7em' : '-.7em'); l.style.setProperty('--d', i); });

async function revealLogo() {
  await document.fonts.ready;
  scrollTo(0, 0);
  const o = $('.wm-o', mark);
  mark.style.transition = 'none'; mark.style.transform = 'none';
  const mr = mark.getBoundingClientRect(), or = o.getBoundingClientRect();
  const ox = or.left + or.width / 2 - mr.left, oy = or.top + or.height * (100 / 135) - mr.top;   // leaf's centre point
  const S = Math.min(2.6, (Math.min(innerWidth, innerHeight) * .5) / or.height);
  mark.style.transformOrigin = `${ox}px ${oy}px`;
  mark.style.transform = `translate(${innerWidth / 2 - (mr.left + ox)}px, ${innerHeight / 2 - (mr.top + oy)}px) scale(${S})`;
  rv.classList.add('is-on');
  void mark.offsetWidth; mark.style.transition = '';

  await wait(120);  rv.classList.add('s1');   // a star ignites
  await wait(700);  rv.classList.add('s2');   // the seven leaf blades grow out of it
  await wait(2000); rv.classList.add('s3');   // leaf complete → wordmark assembles
  mark.style.transform = 'none';
  await wait(2000);

  // fly into the giant top-left brand mark (Oryzo-style hero logo)
  const tag = $('.reveal__tag'); tag.style.transition = 'opacity .4s'; tag.style.opacity = 0;
  const a = mark.getBoundingClientRect(), b = brand.getBoundingClientRect();
  mark.style.transformOrigin = '0 0';
  mark.style.transition = 'transform 1.2s cubic-bezier(.76,0,.24,1)';
  mark.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})`;
  await wait(1150);
  document.body.classList.add('is-in');
  document.body.classList.remove('is-locked');
  rv.classList.add('is-out');
  Orb && Orb.intro();
  await wait(700);
  rv.remove();
}

if (location.search.includes('skip')) {      // dev shortcut only: ?skip jumps straight into the site
  gate.remove(); rv.remove();
  document.body.classList.add('is-in'); document.body.classList.remove('is-locked');
  const t = setInterval(() => { if (Orb) { Orb.intro(); clearInterval(t); } }, 50);
}

/* ---------------------------------------------------------
   3. SCROLL ENGINE — scene poses, brand shrink, nav state
   --------------------------------------------------------- */
const scenes = $$('.scene').map(el => {
  const [x, y, s, ry, rx, z = 0] = el.dataset.pose.split(',').map(Number);
  const hold = el.dataset.hold !== undefined ? +el.dataset.hold : .55;   // 0 = fully scroll-scrubbed keyframe
  return { el, pose: { x, y, s, ry, rx, z }, hold, look: el.dataset.look, name: el.dataset.name };
});
const prodScenes = scenes.filter(s => /^p\d/.test(s.el.id));
const sideName = $('#sideName'), sideBar = $('#sideBar'), navLinks = $$('.nav a');
let brandBase = 0;
const s2 = $('#s2'), s2lines = $$('.s2__big .ln');

function poseFor(p) {
  if (!isMobile()) return p;
  // phones: once the leaf has lifted off the desk, move it into the upper half so text fits below
  const lift = smooth(clamp(scrollY / (innerHeight * .95)));
  if (p.y > 1.5) return { ...p, x: 0, y: p.y + .6 };    // "off-screen" poses stay fully off-screen on phones
  return { ...p, x: p.x * .12, y: p.y * .4 + .3 * lift, s: p.s * lerp(1, .78, lift) };
}

function onScroll() {
  const vh = innerHeight, y = scrollY;
  // brand: giant → header size
  if (!brandBase) brandBase = parseFloat(getComputedStyle(brand).fontSize);
  const k = smooth(clamp(y / (vh * .55)));
  const sc = lerp(1, (isMobile() ? 24 : 30) / brandBase, k);
  brand.style.transform = `translateY(${lerp(0, -10, k)}px) scale(${sc})`;
  document.body.classList.toggle('is-scrolled', y > 30);

  // which scene is under the viewport centre
  const c = y + vh / 2;
  let i = scenes.findIndex(s => { const t = s.el.offsetTop; return c >= t && c < t + s.el.offsetHeight; });
  if (i < 0) i = c < scenes[0].el.offsetTop ? 0 : scenes.length - 1;
  const cur = scenes[i], next = scenes[Math.min(i + 1, scenes.length - 1)];
  const t = clamp((c - cur.el.offsetTop) / cur.el.offsetHeight);
  const m = cur.hold ? smooth(clamp((t - cur.hold) / (1 - cur.hold))) : smooth(t);   // hold, then travel to the next pose
  const A = poseFor(cur.pose), B = poseFor(next.pose);
  const pose = { x: lerp(A.x, B.x, m), y: lerp(A.y, B.y, m), s: lerp(A.s, B.s, m), ry: lerp(A.ry, B.ry, m), rx: lerp(A.rx, B.rx, m), z: lerp(A.z, B.z, m) };
  Orb && Orb.setTarget(pose, cur.look, next.look, m);

  // 3D product pouch: rises in with the Collection, holds facing you, then spins a full turn into the
  // next product (the artwork swaps while its back is turned) — the same scroll motion as the leaf
  if (Orb && Orb.setPouch) {
    const cr = $('#collection').getBoundingClientRect();
    const vis = clamp(Math.min((vh * .95 - cr.top) / (vh * .55), (cr.bottom - vh * .3) / (vh * .45)));
    let k = prodScenes.findIndex(s => { const r = s.el.getBoundingClientRect(); return vh / 2 >= r.top && vh / 2 < r.bottom; });
    let tt = 0;
    if (k < 0) k = cr.top > 0 ? 0 : prodScenes.length - 1;
    else { const r = prodScenes[k].el.getBoundingClientRect(); tt = clamp((vh / 2 - r.top) / r.height); }
    const spin = k < prodScenes.length - 1 ? smooth(clamp((tt - .5) / .5)) : 0;
    const mob = isMobile();
    Orb.setPouch({
      vis, idx: Math.min(prodScenes.length - 1, k + (spin > .5 ? 1 : 0)),
      x: mob ? 0 : -.32, y: mob ? .3 : -.02, s: mob ? .78 : 1.05,
      ry: Math.PI * 2 * (k + spin) - .35, rx: .06,
    });
  }

  // hero desk fades away as the leaf lifts off the mat
  Orb && Orb.setDesk && Orb.setDesk(1 - smooth(clamp(y / (vh * .95))));

  // section 2 text: lines light up as the leaf rises, then everything fades before the next chapter
  const s2r = s2.getBoundingClientRect(), s2p = clamp(-s2r.top / (s2r.height - vh));
  const inK = clamp((vh - s2r.top) / (vh * .9)), outK = clamp((s2r.bottom - vh) / (vh * .5));
  s2.style.setProperty('--s2o', Math.min(inK, outK).toFixed(3));
  s2lines.forEach((ln, i) => ln.style.setProperty('--o', (.15 + .85 * clamp(s2p * 5 - i * .9)).toFixed(3)));
  s2.style.setProperty('--so', clamp(s2p * 5 - 1.6).toFixed(3));

  // side tab + nav
  sideName.textContent = cur.name || (cur.look === 'base' ? 'THE LEAF' : '');
  sideBar.style.height = (clamp(y / (document.documentElement.scrollHeight - vh)) * 100) + '%';
  const id = cur.el.id || '';
  navLinks.forEach(a => {
    const h = a.getAttribute('href').slice(1);
    a.classList.toggle('is-active',
      (h === 'top' && i === 0) || (h === 'features' && id === 'features') || (h === 'p1' && /^p\d/.test(id)) || (h === 'packs' && (id === 'packs' || id === 'packaging')) || (h === 'contact' && id === 'contact'));
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { brandBase = 0; onScroll(); drawCallouts(); });
(function tick() { if (Orb && !Orb.hasTarget) onScroll(); else if (!Orb) requestAnimationFrame(tick); })();
onScroll();

/* ---------------------------------------------------------
   4. FEATURE CALLOUTS — lines that track the real 3D blade tips
   --------------------------------------------------------- */
const callouts = $('#callouts'), svgLines = $('#calloutLines');
const cos = $$('.co', callouts);
svgLines.innerHTML = cos.map(() => '<line/><line/><circle r="3.5"/><circle class="ring" r="9"/>').join('');
const parts = cos.map((_, i) => [...svgLines.children].slice(i * 4, i * 4 + 4));
const set = (el, o) => { for (const k in o) el.setAttribute(k, o[k].toFixed ? o[k].toFixed(1) : o[k]); };
let boxes = [];

function drawCallouts() {                                   // lay out the text boxes (on load / resize)
  if (isMobile()) return;                                   // mobile: callouts stack under the leaf (CSS)
  const p = poseFor(scenes.find(s => s.el.id === 'features').pose);
  const halfH = Math.tan(15 * Math.PI / 180) * 10;         // must match orb.js camera
  const r = p.s * (innerHeight / 2 / halfH);
  const cx = innerWidth / 2 + p.x * innerWidth / 2, cy = innerHeight / 2 - p.y * innerHeight / 2;
  const boxW = 230;
  boxes = cos.map(co => {
    const ax = +co.dataset.ax, ay = +co.dataset.ay;
    const bx = ax < 0 ? Math.max(16, cx - r * 1.25 - boxW) : Math.min(innerWidth - boxW - 46, cx + r * 1.25);
    const by = clamp(cy + ay * r - 40, 80, innerHeight - 170);
    co.style.left = bx + 'px'; co.style.top = by + 'px'; co.style.width = boxW + 'px';
    const lx = ax < 0 ? bx + boxW + 10 : bx - 10, ly = by + 8;
    return { lx, ly, elbow: ax < 0 ? lx + 26 : lx - 26, tip: +co.dataset.tip };
  });
}
function trackCallouts() {                                  // every frame while visible: aim lines at the blade tips
  if (!isMobile() && Orb && Orb.tips && callouts.classList.contains('is-visible') && boxes.length) {
    const tips = Orb.tips(), cr = callouts.getBoundingClientRect();
    boxes.forEach((b, i) => {
      const [h, d, dot, ring] = parts[i], tx = tips[b.tip][0] - cr.left, ty = tips[b.tip][1] - cr.top;
      set(h, { x1: b.lx, y1: b.ly, x2: b.elbow, y2: b.ly });
      set(d, { x1: b.elbow, y1: b.ly, x2: tx, y2: ty });
      set(dot, { cx: tx, cy: ty }); set(ring, { cx: tx, cy: ty });
    });
  }
  requestAnimationFrame(trackCallouts);
}
drawCallouts(); trackCallouts();

/* ---------------------------------------------------------
   5. IN-VIEW FADES
   --------------------------------------------------------- */
const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-visible', e.isIntersecting)), { threshold: .3 });
$$('.statement, .deep, .product__txt, .contact, .features__k, .callouts').forEach(el => io.observe(el));