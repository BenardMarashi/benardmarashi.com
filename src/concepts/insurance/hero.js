import gsap from 'gsap';
import { HOME, STEP, aim, frame, land, rest, spots, wide } from './pose.js';
import { createPhoto } from './photo.js';
import { createRain } from './rain.js';

const NS = 'http://www.w3.org/2000/svg', reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Desktop resting places for the callouts, as fractions of the hero; the leaders follow the house.
const seats = [[0.856, 0.155], [0.856, 0.31], [0.856, 0.465], [0.362, 0.866], [0.856, 0.805]];
// the closer exposures: left, top, right, bottom on the main picture
const CLOSE = [[0.32, 0.02, 0.79, 0.62], [0.37, 0.23, 0.74, 0.7], [0.39, 0.35, 0.74, 0.8], [0.15, 0.4, 0.57, 0.93], [0.48, 0.36, 0.99, 1]];
// when each leak begins and how long it takes to spread
const POINTS = [[1.5, 1.5, 1.8, 1.9, 2.2], [0.35, 0.7, 1.05, 1.4, 1.75]];

export async function hero() {
  const model = document.getElementById('model'), leads = document.getElementById('leads'), shot = document.getElementById('photo');
  const btns = [...document.querySelectorAll('#spots button')];
  const lines = btns.map(() => { const g = document.createElementNS(NS, 'g'); g.innerHTML = '<path/><circle r="6"/>'; leads.append(g); return { g, p: g.firstChild, c: g.lastChild }; });
  gsap.set([...btns, ...lines.map((l) => l.g)], { autoAlpha: 0 });
  let picked = -1, boxes = [], W = 1, H = 1, raf = 0, seen = true, last = 0, slow = 0, cap = 2;
  const cam = rest(innerWidth), clamp = gsap.utils.clamp; let drag = null, turn = 0, seenTurn = 0, still = 0; // turn: where the house should stand, in radians from the resting view
  const size = () => {
    W = model.clientWidth; H = shot.clientHeight;
    btns.forEach((b, i) => { b.style.left = wide(innerWidth) ? `${seats[i][0] * 100}%` : ''; b.style.top = wide(innerWidth) ? `${seats[i][1] * 100}%` : ''; });
    boxes = btns.map((b) => [b.offsetLeft, b.offsetTop, b.offsetWidth]);
    if (!gsap.isTweening(cam)) Object.assign(cam, picked < 0 ? rest(W) : aim(picked, W));
    wake();
  };
  let photo;
  try { photo = await createPhoto(shot, { few: innerWidth * Math.min(devicePixelRatio, 3) < 1500 }); } catch (e) { // no WebGL: the same picture as a plain image
    console.info('still picture', e); const img = Object.assign(new Image(), { src: '/work/insurance-tex-still.webp', alt: shot.getAttribute('aria-label'), className: 'still' });
    document.getElementById('rain').remove(); shot.replaceWith(img); leads.remove(); gsap.set(btns, { autoAlpha: 1 }); btns.forEach((b) => { b.disabled = true; });
    btns.forEach((b, i) => { b.style.left = wide(innerWidth) ? `${seats[i][0] * 100}%` : ''; b.style.top = wide(innerWidth) ? `${seats[i][1] * 100}%` : ''; }); return;
  }
  const rain = createRain(document.getElementById('rain'));

  function callouts(f, az) {
    spots.forEach((q, i) => {
      const p = land(f, q.at, az), l = lines[i]; l.c.setAttribute('cx', p.x.toFixed(1)); l.c.setAttribute('cy', p.y.toFixed(1));
      if (!wide(W)) { l.p.setAttribute('d', ''); return; }
      const [x, y] = boxes[i], below = i === 3;
      l.p.setAttribute('d', `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${below ? x + 60 : x - 10} ${below ? y : y + 22}`);
    });
  }
  function tick(now) {
    raf = 0; const t = now / 1000, gap = t - last, dt = Math.min(0.05, gap || 0.016); last = t;
    if (drag && (still += dt) > 0.18) settle();
    seenTurn = reduced ? turn : seenTurn + (turn - seenTurn) * (1 - Math.exp(-dt * 7)); if (Math.abs(turn - seenTurn) < 0.0005) seenTurn = turn;
    const moving = seenTurn !== turn || !!drag; if (moving && gap < 0.2) { slow = gap > 0.021 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 14 && cap > 1) { cap = Math.max(1, cap - 0.25); slow = 0; } } // a weak graphics card turns a slightly softer house
    const az = HOME.az + (seenTurn * 180) / Math.PI, f = frame(W, H, cam, az), full = Math.min(devicePixelRatio, 2), dpr = moving ? Math.min(full, cap) : full;
    photo.draw(f, W, H, dpr, reduced ? 1.3 : t, seenTurn); rain.draw(f, W, H, full, reduced ? 3.1 : t, photo.amount, az); callouts(f, az);
    if (!reduced || moving) wake();
  }
  function wake() { if (seen && !raf && !document.hidden) raf = requestAnimationFrame(tick); }

  // ---- turning: photographs from eleven angles, fetched when a mouse first comes over the house or a finger drags it
  const settle = () => { turn = clamp(...photo.range, Math.round(turn / STEP) * STEP); };
  const fetchTurns = () => photo.reach(() => { if (drag) turn = clamp(...photo.range, drag.want); wake(); });
  shot.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !navigator.connection?.saveData) fetchTurns(); }, { once: true });
  shot.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, d: turn, want: turn }; still = 0; shot.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') fetchTurns(); });
  shot.addEventListener('pointermove', (e) => { if (!drag) return; const dx = drag.x - e.clientX; if (Math.abs(dx) > 5) fetchTurns(); drag.want = drag.d + dx * (wide(W) ? 0.0024 : 0.0036); turn = clamp(...photo.range, drag.want); still = 0; wake(); });
  for (const k of ['pointerup', 'pointercancel']) shot.addEventListener(k, () => { if (!drag) return; drag = null; settle(); wake(); });

  // ---- moving in on one leak
  function pick(i) {
    picked = picked === i ? -1 : i; const on = picked;
    btns.forEach((q, j) => { q.setAttribute('aria-pressed', j === on); q.classList.toggle('on', j === on); lines[j].g.classList.toggle('dim', on >= 0 && j !== on); });
    model.classList.toggle('near', on >= 0); turn = 0;
    const go = on < 0 ? rest(W) : aim(on, W), st = photo.state; gsap.killTweensOf(st);
    if (reduced) { Object.assign(cam, go); st.near = 0; wake(); if (on >= 0) photo.close(on, CLOSE[on]).then((ok) => { if (ok && picked === on) { st.near = 1; wake(); } }).catch(() => {}); return; }
    gsap.to(cam, { x: go.x, d: go.d, z: go.z, zoom: go.zoom, duration: 1.15, ease: 'power3.inOut', onUpdate: wake });
    gsap.to(st, { near: 0, duration: 0.25 }); if (on < 0) return;
    gsap.killTweensOf(photo.amount); photo.amount.forEach((_, j) => { if (j !== on) photo.amount[j] = 1; });
    gsap.fromTo(photo.amount, { [on]: 0.12 }, { [on]: 1, duration: 1.8, delay: 0.45, ease: 'power1.out' });
    const ready = new Promise((r) => { setTimeout(r, 300); });
    ready.then(() => picked === on && photo.close(on, CLOSE[on])).then((ok) => { if (ok && picked === on) gsap.to(st, { near: 1, duration: 0.6, delay: 0.9 }); }).catch(() => {});
  }
  btns.forEach((b, i) => b.addEventListener('click', () => pick(i)));

  const show = (i) => {
    if (reduced) { gsap.set([btns[i], lines[i].g], { autoAlpha: 1 }); return; }
    const p = lines[i].p; gsap.to(lines[i].g, { autoAlpha: 1, duration: 0.2 });
    gsap.fromTo(p, { strokeDasharray: 700, strokeDashoffset: 700 }, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out', onComplete: () => gsap.set(p, { clearProps: 'strokeDasharray,strokeDashoffset' }) });
    gsap.fromTo(btns[i], { autoAlpha: 0, x: wide(innerWidth) ? 14 : 0 }, { autoAlpha: 1, x: 0, duration: 0.45, delay: 0.12, ease: 'power2.out' });
  };
  size(); new ResizeObserver(size).observe(shot);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { rootMargin: '5%' }).observe(shot); document.addEventListener('visibilitychange', wake);
  model.classList.add('ready');
  if (reduced) { photo.amount.fill(1); spots.forEach((_, i) => show(i)); wake(); return; }
  const tl = gsap.timeline(); tl.from(cam, { zoom: 0.9, z: '+=1.1', duration: 1.6, ease: 'power3.out' }, 0);
  spots.forEach((_, i) => tl.to(photo.amount, { [i]: 1, duration: POINTS[0][i], ease: 'power1.out' }, POINTS[1][i]).call(() => show(i), null, POINTS[1][i] + 0.12));
}
