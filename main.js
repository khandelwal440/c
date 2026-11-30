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
$('#rangeGrid').innerHTML = PRODUCTS.map((p, i) => `
  <article class="prod">
    <div class="prod__art c-${p.art}" aria-hidden="true">${p.art_html}</div>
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
const MIN_AGE = 21;
const gate = $('#gate'), form = $('#ageForm'), err = $('#ageErr');
const dD = $('#dobD'), dM = $('#dobM'), dY = $('#dobY');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
for (let d = 1; d <= 31; d++) dD.add(new Option(String(d).padStart(2, '0'), d));
MONTHS.forEach((m, i) => dM.add(new Option(m, i + 1)));
const thisYear = new Date().getFullYear();
for (let y = thisYear; y >= thisYear - 100; y--) dY.add(new Option(y, y));
let done = false;
[dD, dM, dY].forEach(s => s.addEventListener('change', () => {
  err.textContent = '';
  Space.warp([dD, dM, dY].filter(x => x.value).length * .06);
}));
form.addEventListener('submit', e => {
  e.preventDefault();
  if (done) return;
  if (!dD.value || !dM.value || !dY.value) { err.textContent = 'Please select your full date of birth.'; return; }
  const y = +dY.value, m = +dM.value, d = +dD.value;
  if (new Date(y, m - 1, d).getMonth() !== m - 1) { err.textContent = 'That date does not exist. Please check the day.'; return; }
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age--;
  if (age < MIN_AGE) {
    Space.calm(); form.hidden = true; err.textContent = ''; $('.gate__sub').hidden = true; $('#denied').hidden = false;
    return;
  }
  done = true;
  enter();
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
