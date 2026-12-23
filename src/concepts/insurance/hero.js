import gsap from 'gsap';
import { HOME, aim, frame, land, rest, spots, wide } from './pose.js';
import { createPhoto } from './photo.js';
import { createRain } from './rain.js';

const NS = 'http://www.w3.org/2000/svg', reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Desktop resting places for the callouts, as fractions of the hero; the leaders follow the house.
const seats = [[0.856, 0.155], [0.856, 0.31], [0.856, 0.465], [0.362, 0.866], [0.856, 0.805]];
// the closer exposures: left, top, right, bottom on the main picture
const CLOSE = [[0.32, 0.02, 0.79, 0.62], [0.37, 0.23, 0.74, 0.7], [0.39, 0.35, 0.74, 0.8], [0.15, 0.4, 0.57, 0.93], [0.48, 0.36, 0.99, 1]];
const POINTS = [[1.5, 1.5, 1.8, 1.9, 2.2], [0.35, 0.7, 1.05, 1.4, 1.75]];

export async function hero() {
  const model = document.getElementById('model'), canvas = document.getElementById('house'), leads = document.getElementById('leads'), shot = document.getElementById('photo');
  const btns = [...document.querySelectorAll('#spots button')];
  const lines = btns.map(() => { const g = document.createElementNS(NS, 'g'); g.innerHTML = '<path/><circle r="6"/>'; leads.append(g); return { g, p: g.firstChild, c: g.lastChild }; });
  gsap.set([...btns, ...lines.map((l) => l.g)], { autoAlpha: 0 });
  let picked = -1, boxes = [], W = 1, H = 1, house = null, asked = null, dirty = true, raf = 0, seen = true, last = 0, idle = 0;
  const cam = { ...rest(innerWidth), az: 0 }, drag = { on: false, v: 0 }, live = { on: false, k: 0 };
  const size = () => {
    W = model.clientWidth; H = shot.clientHeight;
    btns.forEach((b, i) => { b.style.left = wide(innerWidth) ? `${seats[i][0] * 100}%` : ''; b.style.top = wide(innerWidth) ? `${seats[i][1] * 100}%` : ''; });
    boxes = btns.map((b) => [b.offsetLeft, b.offsetTop, b.offsetWidth]);
    if (!gsap.isTweening(cam)) Object.assign(cam, picked < 0 ? rest(W) : aim(picked, W));
    wake();
  };
  let photo;
  try { photo = await createPhoto(shot, { few: innerWidth * Math.min(devicePixelRatio, 3) < 1500 }); } catch (e) { // no WebGL: the same picture as a plain image
    console.info('still picture', e); const img = Object.assign(new Image(), { src: '/work/insurance-tex-still.webp', alt: canvas.getAttribute('aria-label'), className: 'still' });
    shot.remove(); canvas.replaceWith(img); leads.remove(); gsap.set(btns, { autoAlpha: 1 }); btns.forEach((b) => { b.disabled = true; });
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
    raf = 0; const t = now / 1000, dt = Math.min(0.05, t - last || 0.016); last = t;
    const f = frame(W, H, cam), dpr = Math.min(devicePixelRatio, 2);
    if (live.k < 1) { photo.draw(f, W, H, dpr, reduced ? 1.3 : t); rain.draw(f, W, H, dpr, reduced ? 3.1 : t, photo.amount); callouts(f); }
    dirty = false; if (!reduced && live.k < 1) wake();
  }
  function wake() { dirty = true; if (seen && !raf && !document.hidden) raf = requestAnimationFrame(tick); }

  // ---- turning: the live model takes over while the house is turned and hands back when it stands still again
  const pose = (dt, w, h) => {
    if (!drag.on && live.on) {
      cam.az = gsap.utils.clamp(-34, 32, cam.az + drag.v * dt); drag.v *= Math.exp(-dt * 4);
      if (Math.abs(drag.v) < 1) idle += dt; if (idle > 2.2 && !gsap.isTweening(cam)) back();
    }
    const az = HOME.az + cam.az; return { az, el: HOME.el, frame: frame(w, h, cam, az) };
  };
  const ask = () => asked ??= import('./house.js').then((m) => m.createHouse(canvas, { pose, onDraw: () => { if (live.on) callouts(frame(W, H, cam, HOME.az + cam.az), HOME.az + cam.az); } }))
    .then((h) => { house = h; h.wake(live.on); if (drag.on) turn(); }).catch((e) => { console.info('live model unavailable', e); });
  function turn() {
    if (!house) { ask(); return; }
    idle = 0; if (live.on) return; live.on = true; house.wake(true); gsap.killTweensOf(live);
    canvas.style.visibility = 'visible';
    gsap.to(live, { k: 1, duration: reduced ? 0 : 0.28, ease: 'none', onUpdate: mix, onComplete: mix });
  }
  function mix() { canvas.style.opacity = Math.min(1, live.k * 2); model.style.setProperty('--shot', live.k < 0.5 ? 1 : 2 - live.k * 2); if (live.k < 1) wake(); }
  function back(then) {
    drag.v = 0; idle = 0;
    const done = () => { cam.az = 0; wake(); gsap.to(live, { k: 0, duration: reduced ? 0 : 0.45, ease: 'none', onUpdate: mix, onComplete() { mix(); live.on = false; house?.wake(false); canvas.style.visibility = 'hidden'; } }); };
    if (reduced) done(); else gsap.to(cam, { az: 0, duration: 0.3 + Math.abs(cam.az) * 0.03, ease: 'power2.inOut', onComplete: done });
  }
  let px = 0, pt = 0;
  canvas.addEventListener('pointerdown', (e) => { drag.on = true; px = e.clientX; pt = e.timeStamp; drag.v = 0; gsap.killTweensOf(cam, 'az'); canvas.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') ask(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag.on) return; const d = (px - e.clientX) * 0.16; if (!house) { if (Math.abs(e.clientX - px) > 6) { ask(); px = e.clientX; } return; } if (!d) return;
    turn(); cam.az = gsap.utils.clamp(-34, 32, cam.az + d); drag.v = (d / Math.max(8, e.timeStamp - pt)) * 500; px = e.clientX; pt = e.timeStamp; house.invalidate();
  });
  const end = () => { if (!drag.on) return; drag.on = false; idle = 0; if (reduced && live.on) { drag.v = 0; setTimeout(() => { if (!drag.on) back(); }, 2200); } };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  let rested = 0; canvas.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') rested = setTimeout(ask, 700); }); canvas.addEventListener('pointerleave', () => clearTimeout(rested));

  // ---- moving in on one leak
  function pick(i) {
    picked = picked === i ? -1 : i; const on = picked;
    btns.forEach((q, j) => { q.setAttribute('aria-pressed', j === on); q.classList.toggle('on', j === on); lines[j].g.classList.toggle('dim', on >= 0 && j !== on); });
    model.classList.toggle('near', on >= 0); if (live.on) back();
    const go = on < 0 ? rest(W) : aim(on, W), st = photo.state; gsap.killTweensOf(st);
    if (reduced) { Object.assign(cam, go); st.near = 0; wake(); if (on >= 0) photo.close(on, CLOSE[on]).then(() => { if (picked === on) { st.near = 1; wake(); } }).catch(() => {}); return; }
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
