/* =========================================================
   COSMOS — interactions
   Flow: age gate (hold) → warp → eclipse logo reveal → site
   ========================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 150) : ms));

  // Inline the Eclipse-O symbol everywhere so each instance can animate on its own.
  const sym = $('#eclipse-o');
  $$('svg.wm-o').forEach(s => { s.innerHTML = sym.innerHTML; });

  /* ---------------------------------------------------------
     STARFIELD (canvas) — speed doubles as the warp drive
     --------------------------------------------------------- */
  const Space = (() => {
    const cv = $('#space'), ctx = cv.getContext('2d');
    const BASE = 0.00045;
    let W, H, F, stars = [], speed = BASE, target = BASE, mx = 0, my = 0, tmx = 0, tmy = 0, scrollV = 0;
    const tints = ['255,255,255', '255,255,255', '255,255,255', '214,236,160', '196,188,255'];
    const N = innerWidth < 700 ? 420 : 900;

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight; F = Math.max(W, H) * .55;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function spawn(s, far) {
      s.x = (Math.random() - .5) * 2.2; s.y = (Math.random() - .5) * 2.2;
      s.z = far ? 1 : Math.random() * .98 + .02; s.pz = s.z;
      s.t = tints[(Math.random() * tints.length) | 0];
      s.tw = Math.random() * Math.PI * 2;
      return s;
    }
    for (let i = 0; i < N; i++) stars.push(spawn({}));

    let last = performance.now(), lastY = scrollY;
    function frame(now) {
      const dt = Math.min(48, now - last) / 16.67; last = now;
      speed += (target - speed) * .06 * dt;
      mx += (tmx - mx) * .05; my += (tmy - my) * .05;
      scrollV += ((scrollY - lastY) * .00004 - scrollV) * .2; lastY = scrollY;
      const v = (speed + Math.max(0, scrollV)) * dt;
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2 + mx * 30, cy = H / 2 + my * 30;
      const streak = speed > .003;
      for (const s of stars) {
        s.pz = s.z; s.z -= v;
        if (s.z <= .01) { spawn(s, true); continue; }
        const sx = cx + (s.x / s.z) * F, sy = cy + (s.y / s.z) * F;
        if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) { spawn(s, true); continue; }
        const depth = 1 - s.z;
        const a = Math.min(1, depth * 1.4) * (streak ? 1 : (.65 + .35 * Math.sin(now * .002 + s.tw)));
        if (streak) {
          const px = cx + (s.x / (s.pz + v * 6)) * F, py = cy + (s.y / (s.pz + v * 6)) * F;
          ctx.strokeStyle = `rgba(${s.t},${a})`;
          ctx.lineWidth = Math.max(.6, depth * 2.2);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${s.t},${a})`;
          const r = Math.max(.35, depth * 1.6);
          ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.283); ctx.fill();
        }
      }
      requestAnimationFrame(frame);
    }
    addEventListener('resize', resize);
    addEventListener('pointermove', e => { tmx = e.clientX / W - .5; tmy = e.clientY / H - .5; });
    resize(); requestAnimationFrame(frame);
    return {
      warp(level) { target = BASE + level * (reduce ? 0 : .055); }, // 0..1
      calm() { target = BASE; },
    };
  })();

  /* ---------------------------------------------------------
     CURSOR
     --------------------------------------------------------- */
  const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring');
  let cx = -100, cy = -100, rx = -100, ry = -100;
  addEventListener('pointermove', e => { cx = e.clientX; cy = e.clientY; });
  (function loop() {
    rx += (cx - rx) * .18; ry += (cy - ry) * .18;
    dot.style.transform = `translate(${cx}px,${cy}px)`;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener('pointerover', e => cur.classList.toggle('is-hover', !!e.target.closest('a,button')));

  /* ---------------------------------------------------------
     1. AGE GATE — press & hold; holding builds the warp
     --------------------------------------------------------- */
  const KEY = 'cosmos-age-ok';
  const store = {
    get() { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } },
    set() { try { sessionStorage.setItem(KEY, '1'); } catch {} },
  };
  const gate = $('#gate'), hold = $('#hold'), fill = $('#holdFill'), pct = $('#holdPct');
  const HOLD_MS = reduce ? 600 : 1700, CIRC = 339.3;
  let p = 0, holding = false, done = false, prevT = 0;

  function holdLoop(t) {
    if (done) return;
    const dt = prevT ? t - prevT : 16; prevT = t;
    p = holding ? Math.min(1, p + dt / HOLD_MS) : Math.max(0, p - dt / (HOLD_MS * .5));
    fill.style.strokeDashoffset = CIRC * (1 - p);
    pct.textContent = Math.round(p * 100) + '%';
    Space.warp(p * .35);
    if (p >= 1) { done = true; enter(); return; }
    if (holding || p > 0) requestAnimationFrame(holdLoop); else prevT = 0;
  }
  function start(e) { if (done) return; e && e.preventDefault(); holding = true; hold.classList.add('is-holding'); prevT = 0; requestAnimationFrame(holdLoop); }
  function stop() { holding = false; hold.classList.remove('is-holding'); }
  hold.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hold.addEventListener(ev, stop));
  hold.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
  hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });
  hold.addEventListener('contextmenu', e => e.preventDefault());

  $('#underage').addEventListener('click', () => {
    $('#denied').hidden = false;
    hold.disabled = true; hold.style.opacity = .25;
    $('#underage').hidden = true;
  });

  async function enter() {
    store.set();
    Space.warp(1);                 // full hyperspace jump
    gate.classList.add('is-gone');
    await wait(1100);
    Space.calm();                  // decelerate into the eclipse
    await wait(500);
    revealLogo();
  }

  /* ---------------------------------------------------------
     2. ECLIPSE LOGO REVEAL — one continuous timeline
     --------------------------------------------------------- */
  const rv = $('#reveal'), mark = $('#revealMark'), hdr = $('#hdr'), hdrMark = $('#hdrMark');
  $$('.wm-l', mark).forEach((l, i) => {
    if (i === 0) { l.style.setProperty('--from', '-.7em'); l.style.setProperty('--d', 0); }
    else { l.style.setProperty('--from', '.7em'); l.style.setProperty('--d', i); }
  });

  async function revealLogo() {
    await document.fonts.ready;
    const o = $('.wm-o', mark);
    // start: the eclipse O alone, large, dead-centre on screen
    mark.style.transition = 'none';
    mark.style.transform = 'none';
    const mr = mark.getBoundingClientRect(), or = o.getBoundingClientRect();
    const ox = or.left + or.width / 2 - mr.left, oy = or.top + or.height / 2 - mr.top;
    const S = Math.min(2.6, (Math.min(innerWidth, innerHeight) * .5) / or.height);
    mark.style.transformOrigin = `${ox}px ${oy}px`;
    mark.style.transform = `translate(${innerWidth / 2 - (mr.left + ox)}px, ${innerHeight / 2 - (mr.top + oy)}px) scale(${S})`;
    // keep the sun centred behind the O
    rv.classList.add('is-on');
    void mark.offsetWidth;
    mark.style.transition = '';

    await wait(120);  rv.classList.add('s1');   // light appears
    await wait(800);  rv.classList.add('s2');   // moon slides across, corona (leaf rays) blooms
    await wait(1700); rv.classList.add('s3');   // full eclipse → wordmark assembles
    mark.style.transform = 'none';
    await wait(2000);

    // fly the wordmark into the header slot
    const a = mark.getBoundingClientRect(), b = hdrMark.getBoundingClientRect();
    const tag = $('.reveal__tag');
    tag.style.transition = 'opacity .4s'; tag.style.opacity = 0;
    mark.style.transformOrigin = '0 0';
    mark.style.transition = 'transform 1.1s cubic-bezier(.76,0,.24,1)';
    mark.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})`;
    await wait(700);
    document.body.classList.add('is-in');
    document.body.classList.remove('is-locked');
    await wait(400);
    hdr.classList.add('is-on');
    rv.classList.add('is-out');
    await wait(800);
    rv.remove();
  }

  // Already verified this session? Skip the gate, go straight to the reveal.
  if (store.get() && !location.search.includes('gate')) {
    gate.classList.add('is-gone');
    Space.warp(.6);
    setTimeout(() => { Space.calm(); revealLogo(); }, reduce ? 0 : 700);
  }

  /* ---------------------------------------------------------
     3. HERO parallax
     --------------------------------------------------------- */
  const hero = $('#hero');
  addEventListener('scroll', () => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--hp', Math.max(0, Math.min(1, -r.top / r.height)).toFixed(3));
  }, { passive: true });

  /* ---------------------------------------------------------
     4. MANIFESTO — words light up with scroll
     --------------------------------------------------------- */
  const mt = $('#manifestoText');
  const HL = /^(build|enlighten|grow|universe|more\.?)[,.]?$/i;
  mt.innerHTML = mt.textContent.trim().split(/\s+/).map(w => `<span class="w${HL.test(w) ? ' hl' : ''}">${w}</span>`).join(' ');
  const words = $$('.w', mt);
  function lightWords() {
    const r = mt.getBoundingClientRect();
    const prog = (innerHeight * .85 - r.top) / (r.height + innerHeight * .35);
    const n = Math.round(Math.max(0, Math.min(1, prog)) * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  }
  addEventListener('scroll', lightWords, { passive: true }); lightWords();

  /* ---------------------------------------------------------
     5. COLLECTION — data + pinned horizontal scroll
     --------------------------------------------------------- */
  const PRODUCTS = [
    {
      name: 'Space Elevator', sub: 'Nirvana', vis: 'elevator',
      meta: 'Destination 01 · Altitude ∞',
      tag: 'Ascend, slowly.',
      copy: 'A gentle, steady rise above the noise. For the moments you want to leave the ground floor of your day behind and take the long way up.',
      specs: ['Ascent', 'Unhurried', 'Evening'],
    },
    {
      name: "Goldilocks'", sub: 'Moonwalk Bytes', vis: 'moon',
      meta: 'Destination 02 · Low gravity',
      tag: 'Not too much. Not too little. Just right.',
      copy: 'Small, measured bites for an easy walk across the lunar surface. Light steps, soft gravity, nothing to rush.',
      specs: ['Measured', 'Light', 'Anytime'],
    },
    {
      name: 'Asteroid Belt', sub: '', vis: 'belt',
      meta: 'Destination 03 · In orbit',
      tag: 'A thousand small worlds, held in one ring.',
      copy: 'For gathering scattered thoughts back into a steady orbit. Everything keeps moving, just in the same direction again.',
      specs: ['Grounding', 'Steady', 'Daytime'],
    },
    {
      name: 'Event Horizon', sub: '', vis: 'hole',
      meta: 'Destination 04 · Point of no return',
      tag: 'Where the outside world stops pulling.',
      copy: 'Deep, enveloping and still. Cross the line where the old noise can no longer follow you in.',
      specs: ['Deep', 'Still', 'Night'],
    },
    {
      name: 'Singularity', sub: '', vis: 'sing',
      meta: 'Destination 05 · Infinite density',
      tag: 'Everything, in a single point.',
      copy: 'Our most concentrated expression. One point of focus, infinite depth.',
      specs: ['Concentrated', 'Focused', 'Experienced'],
    },
  ];

  const VIS = {
    elevator: '<div class="horizon"></div><div class="halo"></div><div class="beam"></div><div class="pod"></div>',
    moon: '<div class="crumbs"><i style="left:84%;top:14%"></i><i style="left:90%;top:22%;animation-delay:-2s"></i><i style="left:78%;top:8%;animation-delay:-4.5s"></i></div><div class="moon"></div><div class="steps"><i></i><i></i><i></i><i></i><i></i></div>',
    belt: '<div class="planet"></div>',
    hole: '<div class="lens"></div><div class="disk-back"></div><div class="hole"></div><div class="disk-front"></div>',
    sing: '<div class="wave"></div><div class="wave"></div><div class="wave"></div><div class="spike"></div><div class="spike v"></div><div class="spike d1"></div><div class="spike d2"></div><div class="pt"></div>',
  };

  const track = $('#track');
  track.innerHTML = PRODUCTS.map((p, i) => `
    <article class="panel" aria-label="${p.name} ${p.sub}">
      <div class="panel__vis">
        <span class="panel__no" aria-hidden="true">0${i + 1}</span>
        <div class="cel v-${p.vis}">${VIS[p.vis]}</div>
      </div>
      <div class="panel__txt">
        <p class="mono panel__meta">[ ${p.meta} ]</p>
        <h3 class="display panel__name">${p.name}${p.sub ? `<small>${p.sub}</small>` : ''}</h3>
        <p class="panel__tag">${p.tag}</p>
        <p class="panel__copy">${p.copy}</p>
        <ul class="mono panel__specs">${p.specs.map(s => `<li>${s}</li>`).join('')}</ul>
        <a class="btn" href="mailto:info@cosmoscannabis.in?subject=${encodeURIComponent('Enquiry: ' + p.name + (p.sub ? ' – ' + p.sub : ''))}">Enquire <span aria-hidden="true">→</span></a>
      </div>
    </article>`).join('');

  // asteroid belt — tilted ring of rocks with depth sorting
  const belt = $('.v-belt');
  const rocks = Array.from({ length: 70 }, () => {
    const el = document.createElement('i'); el.className = 'rock';
    const s = 3 + Math.random() * 9;
    el.style.width = s + 'px'; el.style.height = s * (.6 + Math.random() * .5) + 'px';
    el.style.borderRadius = `${40 + Math.random() * 30}% ${30 + Math.random() * 40}% ${40 + Math.random() * 30}% ${30 + Math.random() * 40}%`;
    belt.appendChild(el);
    return { el, a: Math.random() * Math.PI * 2, r: .33 + Math.random() * .17, sp: .0016 + Math.random() * .0012, s };
  });
  let beltOn = false;
  new IntersectionObserver(([e]) => { beltOn = e.isIntersecting; }).observe(belt);
  (function beltLoop() {
    if (beltOn) {
      const R = belt.clientWidth;
      for (const k of rocks) {
        k.a += reduce ? 0 : k.sp;
        const x = Math.cos(k.a) * k.r * R, y = Math.sin(k.a) * k.r * R * .28 - R * .02;
        const front = Math.sin(k.a) > 0, sc = .7 + .3 * (Math.sin(k.a) + 1) / 2;
        k.el.style.transform = `translate(${x - k.s / 2}px, ${y}px) scale(${sc}) rotate(${k.a * 2}rad)`;
        k.el.style.zIndex = front ? 60 : 10;
        k.el.style.opacity = front ? 1 : .55;
      }
    }
    requestAnimationFrame(beltLoop);
  })();

  // pinned horizontal scroll
  const col = $('#collection'), bar = $('#pBar'), idx = $('#pIndex');
  const mq = matchMedia('(max-width: 860px)');
  function hScroll() {
    if (mq.matches) return;
    const r = col.getBoundingClientRect();
    const total = col.offsetHeight - innerHeight;
    const prog = Math.max(0, Math.min(1, -r.top / total));
    const max = track.scrollWidth - innerWidth;
    track.style.transform = `translate3d(${-prog * max}px,0,0)`;
    bar.style.width = (prog * 100) + '%';
    idx.textContent = '0' + Math.min(PRODUCTS.length, Math.round(prog * (PRODUCTS.length - 1)) + 1);
  }
  addEventListener('scroll', hScroll, { passive: true });
  addEventListener('resize', hScroll); hScroll();

  /* ---------------------------------------------------------
     in-view reveals
     --------------------------------------------------------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } }), { threshold: .25 });
  $$('.contact, .orbit-card').forEach(el => io.observe(el));

  $('#yr').textContent = new Date().getFullYear();
})();
