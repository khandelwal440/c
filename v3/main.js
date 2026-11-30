/* =========================================================
   COSMOS v3 — age gate → leaf logo reveal → galaxy site
   with the 3D fan leaf tumbling through the page (orb.js).
   ========================================================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 150) : ms));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const isMobile = () => innerWidth < 900;

/* ---------------------------------------------------------
   PRODUCTS (cards in "Pick your destination")
   --------------------------------------------------------- */
const PRODUCTS = [
  { art: 'elev', name: 'Space Elevator', sub: 'Nirvana', tags: ['Ascent', 'Evening'],
    copy: 'A gentle, steady rise above the noise. Take the long way up.', art_html: '<span class="hz"></span><span class="bm"></span><span class="pd"></span>' },
  { art: 'moon', name: "Goldilocks'", sub: 'Moonwalk Bytes', tags: ['Light', 'Anytime'],
    copy: 'Not too much, not too little. Small, measured bites for an easy moonwalk.', art_html: '<i></i>' },
  { art: 'belt', name: 'Asteroid Belt', sub: '', tags: ['Grounded', 'Daytime'],
    copy: 'A thousand scattered thoughts, gathered back into one steady ring.', art_html: '<b></b><i></i>' },
  { art: 'hole', name: 'Event Horizon', sub: '', tags: ['Deep', 'Night'],
    copy: 'Deep, enveloping and still. Where the outside world stops pulling.', art_html: '<b></b><i></i>' },
  { art: 'sing', name: 'Singularity', sub: '', tags: ['Focused', 'Experienced'],
    copy: 'Our most concentrated expression. One point of focus, infinite depth.', art_html: '<b></b><b></b><i></i>' },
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
function pouchSVG(p, u) {
  const c = POUCH[p.art];
  const name = p.name.toUpperCase(), sub = (p.sub || '').toUpperCase();
  const leaf = (x, y, s, col) => `<use href="#i-leaf" x="${x - 60 * s}" y="${y - 70 * s}" width="${120 * s}" height="${100 * s}" style="color:${col}"/>`;
  return `<svg class="pouch" viewBox="0 0 300 420" role="img" aria-label="Sample COSMOS pouch: ${p.name} ${p.sub || ''}">
  <defs>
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
  <ellipse cx="150" cy="414" rx="120" ry="7" fill="#000" opacity=".35"/>
  <g clip-path="url(#clipP${u})">
    <rect width="300" height="420" fill="url(#body${u})"/>
    ${leaf(58, 330, .55, c.ink + '22')}${leaf(250, 120, .7, c.ink + '1a')}
    <rect x="0" y="14" width="300" height="20" fill="#000" opacity=".12"/>
    <path d="M0 34 ${Array.from({ length: 38 }, (_, k) => `L${k * 8 + 4} ${k % 2 ? 34 : 30}`).join(' ')} L300 34" fill="none" stroke="#000" stroke-opacity=".18"/>
    <text x="150" y="70" text-anchor="middle" font-family="Montserrat" font-size="25" letter-spacing="3" fill="${c.ink}">C<tspan fill="transparent">O</tspan>SMOS</text>
    ${leaf(129.5, 66, .19, c.acc)}
    <g clip-path="url(#clipW${u})"><rect x="60" y="115" width="180" height="180" fill="url(#win${u})"/>
      ${STARS.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k % 3 ? 1.2 : 1.8}" fill="#fff" opacity=".8"/>`).join('')}
      ${glyph(p.art, c, u)}</g>
    <circle cx="150" cy="205" r="88" fill="none" stroke="${c.acc}" stroke-width="2.5"/>
    <text x="150" y="324" text-anchor="middle" font-family="Unbounded" font-weight="800" font-size="${name.length > 12 ? 19 : 22}" fill="${c.ink}">${name}</text>
    ${sub ? `<text x="150" y="346" text-anchor="middle" font-family="Unbounded" font-weight="700" font-size="13" fill="${c.ink}" opacity=".85">${sub}</text>` : ''}
    <text x="150" y="${sub ? 368 : 352}" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="10" letter-spacing="1.5" fill="${c.ink}" opacity=".75">${c.line.toUpperCase()}</text>
    <circle cx="252" cy="384" r="17" fill="${c.ink}"/><text x="252" y="388.5" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="12" fill="${c.c1}">21+</text>
    <text x="34" y="390" font-family="Space Grotesk" font-weight="700" font-size="8.5" letter-spacing="1.3" fill="${c.ink}" opacity=".6">SAMPLE PACKAGING</text>
    <rect width="300" height="420" fill="url(#gloss${u})"/>
  </g>
  <path d="M20 14 H280 L284 44 Q291 220 287 378 Q285 410 255 412 H45 Q15 410 13 378 Q9 220 16 44 Z" fill="none" stroke="#fff" stroke-opacity=".25"/>
  <path d="M10 46 L18 50 L10 54" fill="none" stroke="#000" stroke-opacity=".3"/>
</svg>`;
}

$('#rangeGrid').innerHTML = PRODUCTS.map((p, i) => `
  <article class="prod">
    <div class="prod__art prod__art--pouch" aria-hidden="true">${pouchSVG(p, 'c' + i)}</div>
    <div class="prod__tags"><span class="tag tag--solid">Destination 0${i + 1}</span>${p.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
    <h3>${p.name}${p.sub ? `<small>${p.sub}</small>` : ''}</h3>
    <p>${p.copy}</p>
    <a class="prod__cta" href="mailto:info@cosmoscannabis.in?subject=${encodeURIComponent('Enquiry: ' + p.name + (p.sub ? ' – ' + p.sub : ''))}">Enquire →</a>
  </article>`).join('');

/* ---------------------------------------------------------
   DOM SETUP
   --------------------------------------------------------- */
const sym = $('#leaf-o');
$$('svg.wm-o').forEach(s => { s.innerHTML = sym.innerHTML; });
$('#yr').textContent = new Date().getFullYear();

// mobile menu
const hdr = $('#hdr'), menuBtn = $('#menuBtn');
menuBtn.addEventListener('click', () => { const o = hdr.classList.toggle('is-open'); menuBtn.setAttribute('aria-expanded', o); });
$$('#nav a').forEach(a => a.addEventListener('click', () => { hdr.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }));

// join form → opens the visitor's email app (no backend yet)
$('#joinForm').addEventListener('submit', e => {
  e.preventDefault();
  const em = $('#joinEmail').value.trim();
  location.href = `mailto:info@cosmoscannabis.in?subject=${encodeURIComponent('Join the mission')}&body=${encodeURIComponent('Please add me to COSMOS launch updates: ' + em)}`;
});

/* ---------------------------------------------------------
   STARFIELD (2D canvas) — doubles as the warp drive
   --------------------------------------------------------- */
const Space = (() => {
  const cv = $('#space'), ctx = cv.getContext('2d');
  const BASE = 0.00035;
  let W, H, F, stars = [], speed = BASE, target = BASE;
  const tints = ['255,255,255', '255,255,255', '226,240,190', '255,200,235', '210,200,255'];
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
    sv += (Math.abs(scrollY - lastY) * .000025 - sv) * .15; lastY = scrollY;
    const v = (speed + sv) * dt;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, streak = speed > .003;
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
  resize(); requestAnimationFrame(frame);
  return { warp(l) { target = BASE + l * (reduce ? 0 : .055); }, calm() { target = BASE; } };
})();

/* ---------------------------------------------------------
   THE 3D FAN LEAF (orb.js) — loaded lazily; site works without WebGL
   --------------------------------------------------------- */
let Orb = null;
import('./orb.js').then(m => { Orb = window.__cosmosOrb = m.createOrb($('#orb')); Orb.setDesk(0); onScroll(); })
  .catch(err => console.warn('3D leaf unavailable:', err));

/* ---------------------------------------------------------
   1. AGE GATE — every visit: date of birth → must be 21+ → site opens
   --------------------------------------------------------- */
// two buttons: YES (21+) opens the site, NO shows the "come back later" message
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
   2. LEAF LOGO REVEAL → lands in the header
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
  await wait(1800);

  const tag = $('.reveal__tag'); tag.style.transition = 'opacity .4s'; tag.style.opacity = 0;
  const a = mark.getBoundingClientRect(), b = $('.wm-l', brand).parentElement.getBoundingClientRect();
  const bw = brand.getBoundingClientRect(), padL = parseFloat(getComputedStyle(brand).paddingLeft), padT = parseFloat(getComputedStyle(brand).paddingTop);
  const tw = bw.width - padL * 2;
  mark.style.transformOrigin = '0 0';
  mark.style.transition = 'transform 1.1s cubic-bezier(.76,0,.24,1)';
  mark.style.transform = `translate(${bw.left + padL - a.left}px, ${bw.top + padT - a.top}px) scale(${tw / a.width})`;
  await wait(1000);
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
   3. SCROLL ENGINE — leaf poses per scene, hero statements, card parallax
   --------------------------------------------------------- */
const scenes = $$('.scene').map(el => {
  const [x, y, s, ry, rx, z = 0] = el.dataset.pose.split(',').map(Number);
  const hold = el.dataset.hold !== undefined ? +el.dataset.hold : .5;
  return { el, pose: { x, y, s, ry, rx, z }, hold, look: el.dataset.look };
});
const originEl = $('#origin');
const hero = $('#hero'), stages = $$('.stage', hero), cards = $$('.card');

function poseFor(p) {
  if (!isMobile()) return p;
  // phones: keep the leaf centred and a little smaller; in the split section it sits in the lower (pink) panel
  return { ...p, x: p.x * .15, y: p.y, s: p.s * .72 };
}

function onScroll() {
  const vh = innerHeight, y = scrollY;
  const c = y + vh / 2;
  let i = scenes.findIndex(s => { const r = s.el.getBoundingClientRect(), t = r.top + y; return c >= t && c < t + r.height; });
  if (i < 0) i = c < scenes[0].el.getBoundingClientRect().top + y ? 0 : scenes.length - 1;
  const cur = scenes[i], next = scenes[Math.min(i + 1, scenes.length - 1)];
  const r = cur.el.getBoundingClientRect();
  const t = clamp((c - (r.top + y)) / r.height);
  const m = cur.hold ? smooth(clamp((t - cur.hold) / (1 - cur.hold))) : smooth(t);
  const A = poseFor(cur.pose), B = poseFor(next.pose);
  const pose = {}; for (const k in A) pose[k] = lerp(A[k], B[k], m);
  Orb && Orb.setTarget(pose, cur.look, next.look, m);

  // hero statements: each one owns a slice of the pinned hero
  const hr = hero.getBoundingClientRect();
  const hp = clamp(-hr.top / (hr.height - vh));        // 0..1 through the pinned hero
  const seg = hp * (stages.length - 1) * 1.08;          // stage k is fully shown at seg = k
  const out = clamp((hr.bottom - vh * .35) / (vh * .4));  // everything fades as the hero scrolls away
  const last = stages.length - 1;
  stages.forEach((st, k) => {
    const d = seg - k;
    let o = clamp(1 - Math.abs(d) * 2.6);                // one statement at a time, quick crossfade
    if (k === last && d > 0) o = 1;
    if (k === 0 && d < 0) o = 1;
    o *= out;
    st.style.setProperty('--o', o.toFixed(3));
    st.classList.toggle('is-active', o > .5);
  });

  // header/floating pills turn dark while the lime section is behind them
  const orr = originEl.getBoundingClientRect();
  document.body.classList.toggle('on-lime', orr.top < 70 && orr.bottom > 70);

  // tilted cards drift at their own speeds
  cards.forEach(cd => {
    const rr = cd.getBoundingClientRect();
    cd.style.setProperty('--py', ((rr.top + rr.height / 2 - vh / 2) * -(+cd.dataset.speed)).toFixed(1) + 'px');
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();
