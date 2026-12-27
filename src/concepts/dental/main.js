import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { openArch, project, teeth, ring, MAX, STEP } from './arch.js';
import { chart } from './chart.js';
import './sections.js';
import { t as tt } from '../lang.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const mouth = $('#mouth'), canvas = $('#arch'), note = $('#note'), nums = $('#nums'), ll = $('#ll'), lc = $('#lc');
const state = { on: 14, hot: 0, line: 0 };

/* number buttons exist before the model does, so the chart always works */
const tags = [];
for (let n = 1; n <= 16; n++) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = n; b.setAttribute('aria-label', `${tt('Tooth', 'Dhëmbi')} ${n}, ${chart[n].name}`);
  b.style.opacity = 0;
  b.onclick = () => pick(n);
  b.onpointerenter = (e) => { if (e.pointerType === 'mouse') hover(n); };
  b.onpointerleave = () => hover(0);
  nums.append(b); tags[n] = b;
}
let wake = () => {};
function hover(n) {
  if (n === state.hot) return;
  tags[state.hot]?.classList.remove('hot'); tags[n]?.classList.add('hot');
  state.hot = n; canvas.classList.toggle('on', !!n); wake();
}
function pick(n, quiet) {
  tags[state.on].classList.remove('on'); tags[state.on].removeAttribute('aria-current');
  state.on = n; tags[n].classList.add('on'); tags[n].setAttribute('aria-current', 'true');
  const t = chart[n];
  $('h3', note).textContent = t.title; $('p', note).textContent = t.text; $('.step span', note).textContent = t.name;
  $('dl', note).innerHTML = t.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  if (!quiet && !reduced) { gsap.fromTo(state, { line: 0 }, { line: 1, duration: .45, ease: 'power2.out', onUpdate: wake }); gsap.fromTo(note, { y: 8 }, { y: 0, duration: .4, ease: 'power3.out' }); }
  wake();
}
note.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) pick((state.on - 1 + +b.dataset.d + 16) % 16 + 1); });
pick(14, true);

const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

async function hero() {
  const g = canvas.getContext('2d');
  const arch = await openArch(Math.min(canvas.clientWidth, 889));
  let W = 1, H = 1, px = 1, cx = .5, cy = .5, narrow = false, dpr = 1;
  const pose = { a: 1, s: 1, dy: 0, tags: 1, ink: 1 };
  let spin = 0, spinTo = 0, want = 0, down = null, busy = false, raf = 0, prev = 0, seen = true;
  const lift = {}; for (let n = 1; n <= 16; n++) lift[n] = 0;
  const hits = [];
  const put = (p, t = spin) => { const [x, y] = project(p, t); return [cx * W + x * px * pose.s, cy * H - y * px * pose.s + pose.dy]; };

  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    dpr = Math.min(devicePixelRatio, 3); narrow = innerWidth < 761;
    const stacked = innerWidth <= 1100;
    cx = stacked ? .5 : .562; cy = stacked ? .47 : .468;
    px = stacked ? Math.min(W / 8.9, H / 7.6) : Math.min(101, W / 9.5);
    note.style.setProperty('--cx', cx);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    wake();
  }
  // the dentist's pen: one closed shape, a little thicker where the hand slows down
  function pen(k) {
    const n = Math.max(2, Math.round(ring.length * k)), p = ring.slice(0, n).map((q) => { const [x, y] = project(q, spin); return [x * px, -y * px]; });
    const l = [], r = [];
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = px * (.023 + .006 * Math.sin(i * .31 + 1)) * Math.min(1, .45 + i / 6, .4 + (ring.length - i) / 9), nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w;
      l.push([p[i][0] + nx, p[i][1] + ny]); r.push([p[i][0] - nx, p[i][1] - ny]);
    }
    g.beginPath(); for (const [x, y] of [...l, ...r.reverse()]) g.lineTo(x, y); g.closePath();
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#2b3fe4'; g.fill('nonzero'); g.globalCompositeOperation = 'source-over';
  }
  function outline(n) {
    const o = teeth[n].o, L = o.length; g.beginPath();
    for (let i = 0; i < L; i++) { const [x, y] = o[i], [u, v] = o[(i + 1) % L]; g[i ? 'quadraticCurveTo' : 'moveTo'](...(i ? [x * px, -y * px] : []), (x + u) / 2 * px, -(y + v) / 2 * px); }
    g.closePath();
  }
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.translate(cx * W, cy * H + pose.dy); g.scale(pose.s, pose.s); g.globalAlpha = pose.a;
    arch.draw(g, spin, px);
    if (pose.ink > .01) pen(pose.ink);
    // the tooth under the pointer comes forward out of the row
    for (let n = 1; n <= 16; n++) if (lift[n] > .004) {
      const k = lift[n], [x, y] = project(teeth[n].at, 0), s = 1 + .075 * k;
      g.save(); g.translate(x * px, -y * px); g.scale(s, s); g.translate(-x * px, y * px);
      outline(n); g.save(); g.shadowColor = `rgba(92,14,38,${.55 * k})`; g.shadowBlur = 16 * dpr * k; g.shadowOffsetX = 5 * dpr * k; g.shadowOffsetY = 7 * dpr * k; g.fillStyle = '#e9b9b6'; g.fill(); g.restore();
      g.clip(); arch.draw(g, 0, px); if (n === 14 && pose.ink > .01) pen(pose.ink);
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(255,255,255,${.3 * k})`; g.fill(); g.restore();
    }
  }
  function overlay() {
    const mr = mouth.getBoundingClientRect(), nr = note.getBoundingClientRect();
    for (let n = 1; n <= 16; n++) {
      const t = teeth[n], o = t.d / 2 + (narrow ? .42 : .5);
      const [x, y] = put(t.at.map((v, i) => v + t.out[i] * o));
      tags[n].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      tags[n].style.opacity = Math.max(0, Math.min(1, pose.tags * 18 - n));
      hits[n] = [...put([t.at[0], t.at[1], t.at[2] + .6]), (t.w + t.d) / 4 * px];
    }
    if (narrow) return;
    const t = teeth[state.on], x0 = nr.left - mr.left, y0 = nr.top - mr.top;
    const [ex, ey] = put([t.at[0] - t.out[0] * t.d * .36, t.at[1] - t.out[1] * t.d * .36, t.at[2] + .55]);
    // leave the card on the side that faces the tooth
    let sx, sy;
    if (ey > y0 + 20) { sx = ex > x0 + nr.width / 2 ? x0 + nr.width : x0; sy = Math.min(ey, y0 + nr.height - 30); } else { sx = Math.max(x0 + 34, Math.min(x0 + nr.width - 34, ex)); sy = y0; }
    const k = state.line;
    ll.setAttribute('d', k > .01 ? `M${sx.toFixed(1)} ${sy.toFixed(1)}L${(sx + (ex - sx) * k).toFixed(1)} ${(sy + (ey - sy) * k).toFixed(1)}` : '');
    lc.setAttribute('cx', ex.toFixed(1)); lc.setAttribute('cy', ey.toFixed(1)); lc.setAttribute('opacity', k > .96 ? 1 : 0);
  }
  function tick(now) {
    raf = 0; const dt = prev ? Math.min(.05, (now - prev) / 1000) : 1 / 60; prev = now;
    const [lo, hi] = arch.range; spinTo = Math.max(lo, Math.min(hi, Math.round(want / STEP) * STEP)); // always comes to rest on a real picture
    spin = reduced ? spinTo : ease(spin, spinTo, down ? 16 : 7, dt);
    let moving = busy || !!down?.moved;
    if (Math.abs(spin - spinTo) > .0008) moving = true; else spin = spinTo;
    for (let n = 1; n <= 16; n++) {
      const to = n === state.hot && !spin ? 1 : 0;
      if (Math.abs(lift[n] - to) > .004) { lift[n] = reduced ? to : ease(lift[n], to, 14, dt); moving = true; } else lift[n] = to;
    }
    draw(); overlay();
    // the card lies between the two rows, so it steps aside while the arch is turned
    if (!busy && !narrow) { const o = Math.max(0, Math.min(1, 1.6 - Math.abs(spin) * 6)); note.style.opacity = ll.parentNode.style.opacity = o; note.style.visibility = o ? 'visible' : 'hidden'; }
    else if (!busy) note.style.opacity = 1, note.style.visibility = 'visible';
    if (moving && seen) raf = requestAnimationFrame(tick); else prev = 0;
  }
  wake = () => { if (!raf && seen) raf = requestAnimationFrame(tick); };
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(canvas);

  if (!reduced) { Object.assign(pose, { a: 0, s: .93, dy: 46, tags: 0, ink: 0 }); state.line = 0; gsap.set(note, { autoAlpha: 0, y: 26 }); busy = true; } else state.line = 1;
  tick(performance.now()); canvas.dataset.ready = '';

  // the arch is laid on the page, counted from tooth 1 to 16, and the pen finds the bad one
  if (!reduced) gsap.timeline({ onComplete: () => { busy = false; wake(); }, delay: .1 })
    .to(pose, { a: 1, duration: .5, ease: 'none' }, 0)
    .to(pose, { s: 1, dy: 0, duration: 1.1, ease: 'expo.out' }, 0)
    .to(pose, { tags: 1, duration: .9, ease: 'none' }, .45)
    .to(pose, { ink: 1, duration: .6, ease: 'power2.inOut' }, 1.25)
    .to(note, { autoAlpha: 1, y: 0, duration: .5, ease: 'power3.out' }, 1.5)
    .to(state, { line: 1, duration: .4, ease: 'power2.out' }, 1.75);

  const near = (e) => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = 0, bd = 1e9; for (let n = 1; n <= 16; n++) { const h = hits[n]; if (!h) continue; const d = Math.hypot(x - h[0], y - h[1]); if (d < h[2] * 1.15 && d < bd) { bd = d; best = n; } } return best; };
  let back;
  canvas.addEventListener('pointermove', (e) => {
    if (!down) { if (e.pointerType === 'mouse') hover(near(e)); return; }
    const d = e.clientX - down.x;
    if (!down.moved && Math.abs(d) > 6) { down.moved = true; canvas.setPointerCapture(down.id); canvas.classList.add('drag'); hover(0); }
    if (down.moved) { want = Math.max(-MAX, Math.min(MAX, down.s + d / 300)); wake(); }
  });
  canvas.addEventListener('pointerleave', () => { if (!down) hover(0); });
  canvas.addEventListener('pointerdown', (e) => { back?.kill(); want = spinTo; down = { x: e.clientX, s: want, moved: false, id: e.pointerId }; arch.reach(wake); });
  const up = (e) => {
    if (!down) return;
    if (!down.moved && e.type === 'pointerup') { const n = near(e); if (n) pick(n); }
    back = gsap.delayedCall(1.1, () => { want = 0; wake(); });
    down = null; canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
}
hero().catch((e) => { console.info('Picture unavailable', e); nums.hidden = true; ll.parentNode.style.display = 'none'; gsap.set(note, { autoAlpha: 1, y: 0 }); });

// the footer's arch rises into the light of the lamp; tooth 14 has been filled by now
if (!reduced) gsap.fromTo('#foot', { y: 150, filter: 'brightness(.22)' }, { y: 0, filter: 'brightness(1)', ease: 'none', scrollTrigger: { trigger: 'footer', start: 'top 70%', end: 'bottom bottom', scrub: .4 } });
