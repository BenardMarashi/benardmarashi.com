import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { relief } from './relief.js';
import { sq, num, t as tt } from '../lang.js';
gsap.registerPlugin(ScrollTrigger);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
document.documentElement.classList.add('js');
$('.menu')?.addEventListener('click', (e) => { if (e.target.closest('a')) e.currentTarget.open = false; });

/* ---------- hero: the survey model ---------- */
(async () => {
  const box = $('#relief'), map = $('.map'), svg = $('#lead'), paths = $$('path', svg), dot = $('circle', svg), tags = $$('.tag');
  const S = { turn: 0, lean: 0, tilt: 0 }, size = tags.map(() => [0, 0]); let top = 0, s;
  const moved = () => {
    s.place(S.turn, S.lean, S.tilt);
    const w = box.clientWidth, h = box.clientHeight, ph = w < 760;
    // where each label sits, relative to the point it names
    const off = ph ? [[-size[0][0] - 12, -74], [34, 58], [30, -size[2][1] / 2]] : [[-size[0][0] - 58, -150], [44, 74], [62, -size[2][1] / 2]];
    tags.forEach((t, i) => {
      const [x, y] = s.where(t.dataset.a), [tw, th] = size[i], lx = clamp(x + off[i][0], 10, w - tw - 10), ly = clamp(y + off[i][1], 8, h - th - 10);
      t.style.transform = `translate(${lx.toFixed(1)}px,${(ly + top).toFixed(1)}px)`;
      const cy = ly + th / 2, side = x < lx ? lx : x > lx + tw ? lx + tw : x, sy = side === x ? (y < ly ? ly : ly + th) : cy;
      paths[i].setAttribute('d', side === x ? `M${x} ${y}L${x} ${sy}` : i === 2 ? `M${x} ${y}L${side} ${sy}` : `M${x} ${y}V${cy}H${side}`);
      if (i === 2) { dot.setAttribute('cx', x); dot.setAttribute('cy', y); }
    });
  };
  const measure = () => { tags.forEach((t, i) => { size[i] = [t.offsetWidth, t.offsetHeight]; }); top = box.offsetTop; s.resize(); moved(); };
  s = await relief(box, !still); await document.fonts.ready; measure(); addEventListener('resize', measure); box.classList.add('on');
  const show = (i) => tags[i].classList.add('on');
  let done = still;
  if (still) { s.reveal(1, 1); svg.classList.add('on'); tags.forEach((_, i) => show(i)); }
  else {
    // The bare ground is laid down, then the deed line is drawn on it, then the fence and what lies between them.
    const L = { deed: 0, fence: 0 }, say = () => s.reveal(L.deed, L.fence); say();
    gsap.timeline({ onComplete: () => { done = true; } }).fromTo(S, { tilt: .2 }, { tilt: 0, duration: 1.3, ease: 'power3.out', onUpdate: moved }, 0)
      .to(L, { deed: 1, duration: .8, ease: 'power2.inOut', onUpdate: say }, .75).add(() => show(0), 1.3)
      .to(L, { fence: 1, duration: .9, ease: 'power2.inOut', onUpdate: say }, 1.35).add(() => show(1), 1.95).add(() => { show(2); svg.classList.add('on'); }, 2.2);
  }
  // the pointer leans the view, dragging turns it, scrolling tips it back toward the flat map
  const pt = { x: 0, y: 0 }; let want = 0, drag = null, sc = 0, raf = 0, prev = 0;
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function tick(now) {
    raf = 0; const dt = prev ? Math.min(.05, (now - prev) / 1000) : 1 / 60; prev = now;
    if (!done) { go(); return; }
    const to = { turn: s.near(want), lean: still || drag ? 0 : -pt.x * .06, tilt: still ? 0 : pt.y * .03 + sc * .22 }; let busy = !!drag;
    for (const k in to) { const d = to[k] - S[k]; if (Math.abs(d) < 2e-4 || still) S[k] = to[k]; else { S[k] += d * (1 - Math.exp(-dt * (k === 'lean' ? 5 : 12))); busy = true; } }
    moved(); if (busy) go(); else prev = 0;
  }
  map.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { pt.x = e.clientX / innerWidth - .5; pt.y = e.clientY / innerHeight - .5; }
    if (drag) want = clamp(drag.t - (e.clientX - drag.x) / Math.max(innerWidth, 700) * 1.2, -.28, .28);
    if (drag || !still) go();
  });
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !navigator.connection?.saveData) s.reach(go); }, { once: true }); // a mouse over the map may well drag it
  box.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, t: S.turn }; try { box.setPointerCapture(e.pointerId); } catch { /* the pointer has gone */ } s.reach(go); go(); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(k, () => { drag = null; });
  if (!still) ScrollTrigger.create({ trigger: map, start: 'top top', end: 'bottom top', onUpdate: (t) => { sc = t.progress; go(); } });
})();

/* ---------- map symbols ---------- */
$$('.key svg').forEach((el, i) => {
  if (still) return;
  const bits = $$('path,rect,line', el), play = () => {
    if (i === 0) { gsap.fromTo(bits[1], { clipPath: 'inset(-10px 100% -10px 0)' }, { clipPath: 'inset(-10px 0% -10px 0)', duration: 1, ease: 'power2.inOut', overwrite: true }); gsap.fromTo(bits[0], { strokeDashoffset: 86 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.out', overwrite: true }); }
    if (i === 1) gsap.fromTo(bits[2], { rotation: 0, svgOrigin: '92 30' }, { rotation: 74, svgOrigin: '92 30', duration: .9, ease: 'power3.inOut', yoyo: true, repeat: 1, repeatDelay: .7, overwrite: true });
    if (i === 2) gsap.fromTo(bits[1], { strokeDashoffset: 45 }, { strokeDashoffset: 0, duration: 2.4, ease: 'none', overwrite: true });
    if (i === 3) { gsap.fromTo(bits[1], { strokeDasharray: 190, strokeDashoffset: 190 }, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', overwrite: true }); }
    if (i === 4) gsap.fromTo(bits[1], { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: .6, ease: 'power3.out', overwrite: true });
  };
  ScrollTrigger.create({ trigger: el, start: 'top 82%', once: true, onEnter: play }); el.parentElement.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') play(); });
});

/* ---------- the climb ---------- */
(() => {
  const svg = $('#profile'), btn = $$('.stations button'), out = $('.stop b'), pre = $('.stop span'), post = $('.stop i');
  const cost = [650, 2050, 2530, 2530, 2530], names = sq ? ['pas aktit', 'pas ecjes mbi vijë', 'pas letrës', 'te ndërmjetësimi', 'në majë'] : ['after the deed', 'after the walk', 'after the letter', 'at mediation', 'at the top'], more = sq ? ['me një mendim me shkrim në dorë', 'plus rilevimin', 'plus rilevimin', 'plus rilevimin dhe orët me $310', 'plus rilevimin dhe orët me $310'] : ['with a written opinion in hand', 'plus the survey', 'plus the survey', 'plus the survey, and hours at $310', 'plus the survey, and hours at $310'];
  const ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const nz = (x, s) => { const h = (n) => { const q = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); }, f = (t) => { const i = Math.floor(t), u = t - i, k = u * u * (3 - 2 * u); return h(i) * (1 - k) + h(i + 1) * k; }; return (f(x) - .5) + (f(x * 2.1 + 9) - .5) * .5 + (f(x * 4.3 + 3) - .5) * .24 + (f(x * 9 + 1) - .5) * .11; };
  let W, H, f, xs, at = still ? 4 : -1; const p = { t: still ? .975 : 0 }; let picked = false, trail, len, veil, dot, flags;
  function draw() {
    W = svg.clientWidth; H = svg.clientHeight; const wide = innerWidth > 1020, base = H - 24;
    xs = wide ? btn.map((b) => b.offsetLeft + 18) : [.08, .29, .5, .71, .92].map((v) => v * W);
    f = (x) => { const t = x / W; return base - 45 - ss(.02, .98, t) * (H * (wide ? .69 : .6)) - t ** 3 * H * .05 + nz(t * 7 + 3, 4) * H * (.11 + .17 * t); };
    const step = Math.max(2, W / 360), top = (o, k, s = 1) => { let d = ''; for (let x = 0; x <= W + step; x += step) d += (x ? 'L' : 'M') + x.toFixed(1) + ' ' + Math.min(f(x) + o + (k ? k * nz(x / W * 9 + o, 7) : 0), base).toFixed(1); return d; }, shut = `L${W} ${base}L0 ${base}Z`;
    let far = `M0 ${base}`; for (let x = 0; x <= W + step; x += step) far += `L${x.toFixed(1)} ${Math.min(f(x * .8 + W * .18) * .86 + H * .13 + nz(x / W * 14, 2) * H * .12, base).toFixed(1)}`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<clipPath id="cg"><path d="${top(0, 0)}${shut}"/></clipPath><path d="${far}L${W} ${base}Z" fill="#154a52"/><g clip-path="url(#cg)"><rect width="${W}" height="${H}" fill="#d3dfc6"/>${['#b4c8ac', '#8fae9a', '#5f8c84', '#3a6c6c', '#22525a'].map((c, i) => `<path d="${top(H * (.055 + i * .085 + i * i * .011), H * .13)}${shut}" fill="${c}"/>`).join('')}<rect class="veil" width="${W}" height="${H}" fill="#0e3a42" opacity=".62"/></g>
      <path d="${top(-2, 0)}" fill="none" stroke="#7fa7a3" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/><path class="trail" d="${top(-2, 0)}" fill="none" stroke="#ea4a1a" stroke-width="${wide ? 5 : 4}" stroke-linejoin="round"/>
      ${xs.map((x) => { const y = f(x) - 2; return `<g><path d="M${x} ${y}V${base}" stroke="#10292e" stroke-width="2" opacity=".8"/><path d="M${x} ${base}V${H}" stroke="#fff" stroke-width="2"/><path class="pole" d="M${x} ${y}v-50" stroke="#fff" stroke-width="3"/><path class="flag" d="M${x} ${y - 50}l30 10-30 11z" fill="#ea4a1a" style="transform-origin:${x}px ${y - 40}px"/><circle cx="${x}" cy="${y}" r="7" fill="#0e3a42" stroke="#fff" stroke-width="2.5"/></g>`; }).join('')}<circle class="dot" r="9" fill="#ea4a1a" stroke="#fff" stroke-width="3"/>`;
    trail = $('.trail', svg); len = trail.getTotalLength(); veil = $('.veil', svg); dot = $('.dot', svg); flags = $$('g:not([clip-path])', svg); trail.style.strokeDasharray = len;
    if (!still) flags.forEach((g) => gsap.set($('.flag', g), { scaleX: 0 })); at = still ? 4 : -1; update(); if (still) say(4);
  }
  // arc length at x, so the trail and the marker agree
  const arc = (x) => { let a = 0, b = len; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (trail.getPointAtLength(m).x < x) a = m; else b = m; } return a; };
  function say(i) { const v = { n: +out.textContent.replace(/\D/g, '') }; gsap.to(v, { n: cost[i], duration: still ? 0 : .5, onUpdate: () => { out.textContent = '$' + num(Math.round(v.n)); } }); pre.textContent = tt(`Stop ${names[i]} and you have spent`, `Nëse ndaleni ${names[i]}, keni shpenzuar`); post.textContent = more[i]; btn.forEach((b, k) => { b.setAttribute('aria-pressed', k === i); b.classList.toggle('past', k > i); }); }
  function update() {
    const x = p.t * W, l = arc(x), q = trail.getPointAtLength(l); trail.style.strokeDashoffset = len - l; veil.setAttribute('transform', `translate(${x} 0)`); dot.setAttribute('transform', `translate(${q.x} ${q.y})`);
    let k = -1; xs.forEach((v, i) => { if (x >= v - 2) k = i; });
    if (k !== at) { flags.forEach((g, i) => gsap.to($('.flag', g), { scaleX: i <= k ? 1 : 0, duration: .35, ease: 'back.out(2)' })); at = k; if (k >= 0) say(k); }
  }
  draw(); let was = innerWidth; addEventListener('resize', () => { if (innerWidth !== was) { was = innerWidth; draw(); } });
  if (!still) ScrollTrigger.create({ trigger: svg, start: 'top 60%', end: innerWidth > 1020 ? 'bottom 85%' : 'top 5%', onUpdate: (t) => { if (picked) return; gsap.to(p, { t: Math.max(p.t, .04 + t.progress * .935), duration: .5, ease: 'power2.out', overwrite: true, onUpdate: update }); } });
  btn.forEach((b, i) => b.addEventListener('click', () => { picked = true; gsap.to(p, { t: i === 4 ? Math.max(xs[4] / W, .001) : xs[i] / W, duration: still ? 0 : .9, ease: 'power2.inOut', overwrite: true, onUpdate: update, onComplete: update }); }));
})();

/* ---------- the old deed ---------- */
(() => {
  const sec = $('#deed'), svg = $('#leaders'), notes = $$('.note'), marks = $$('mark');
  const place = () => {
    if (innerWidth <= 1020) { notes.forEach((n) => { n.style.top = ''; }); return; }
    const D = sec.getBoundingClientRect(); let last = 0, s = ''; const col = D.width * .653, w = D.width;
    marks.forEach((m, i) => { const rs = m.getClientRects(), r = rs[rs.length - 1], y = r.bottom - D.top - 4, x = r.right - D.left, t = Math.max(y - 26, last); notes[i].style.top = t + 'px'; last = t + notes[i].offsetHeight + 30; const ny = t + 14, a = col - w * .069, b = col - w * .035;
      s += `<path pathLength="1" d="M${x} ${y}H${Math.max(a, x)}L${Math.max(b, x)} ${ny}H${col - 18}"/>`; });
    svg.innerHTML = s; sec.style.minHeight = last + 60 + 'px';
  };
  document.fonts.ready.then(place); addEventListener('resize', place);
  if (still) sec.classList.add('read'); else ScrollTrigger.create({ trigger: $('blockquote', sec), start: 'top 72%', once: true, onEnter: () => sec.classList.add('read') });
  const hot = (i) => { sec.classList.toggle('pick', i >= 0); [marks, notes, $$('path', svg)].forEach((g) => g.forEach((e, k) => e.classList.toggle('hot', k === i))); };
  marks.forEach((m, i) => { m.addEventListener('pointerenter', () => hot(i)); m.addEventListener('pointerleave', () => hot(-1)); });
  notes.forEach((m, i) => { m.addEventListener('pointerenter', () => hot(i)); m.addEventListener('pointerleave', () => hot(-1)); });
})();

/* ---------- the way to the office ---------- */
{ let s = ''; for (let r = -3; r < 5; r++) for (let q = -2; q < 5; q++) s += `<rect x="${q * 260 + 14}" y="${r * 150 - 2}" width="236" height="122"/>`;
  $('#blocks').innerHTML = s + '<g fill="#b9c9ad"><rect x="300" y="170" width="62" height="60"/><rect x="434" y="176" width="70" height="80"/><rect x="60" y="180" width="90" height="50"/><rect x="170" y="164" width="60" height="84"/><rect x="50" y="316" width="70" height="80"/><rect x="150" y="312" width="90" height="46"/><rect x="310" y="314" width="80" height="60"/><rect x="420" y="320" width="50" height="84"/><rect x="560" y="314" width="100" height="60"/><rect x="570" y="180" width="60" height="70"/></g><rect id="hq" x="372" y="190" width="46" height="66" fill="#ea4a1a"/>';
  if (!still) gsap.timeline({ scrollTrigger: { trigger: '.town', start: 'top 65%', once: true } }).fromTo('#walk', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }).fromTo('#hq', { scale: .5, transformOrigin: '50% 100%' }, { scale: 1, duration: .5, ease: 'back.out(2.4)' }, 1.15); }
document.fonts.ready.then(() => ScrollTrigger.refresh());
