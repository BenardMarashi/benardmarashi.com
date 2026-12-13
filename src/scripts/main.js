import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { stage } from './stage.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
// The phone toolbar changing height must not re-run every scroll trigger.
ScrollTrigger.config({ ignoreMobileResize: true });

// ── Smooth scroll ──────────────────────────────────────
// Smooth wheel scrolling on desktop only; touch screens keep native scrolling.
let lenis = null;
if (!reduced && !touch) {
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = a.getAttribute('href');
    if (!lenis || target.length < 2) return;
    e.preventDefault();
    lenis.scrollTo(target, { duration: 1.6 });
  });
});

// ── Intro ──────────────────────────────────────────────
if (reduced) {
  gsap.set('[data-intro], [data-reveal]', { opacity: 1 });
} else {
  document.fonts.ready.then(() => {
    const split = SplitText.create('[data-split]', { type: 'chars', mask: 'chars' });
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from(split.chars, { yPercent: 110, duration: 1.6, stagger: { each: 0.035, from: 'center' } })
      .fromTo('[data-intro]', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.7);
  });

  // Labels and wall text come up like gallery lights warming.
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) =>
      gsap.fromTo(
        els,
        { opacity: 0, y: 28 },
        { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, clearProps: 'transform' },
      ),
  });
}

// ── Rooms: each section repaints the walls ─────────────
const ROOMS = JSON.parse(document.getElementById('rooms-data').textContent);
const themeMeta = document.querySelector('meta[name="theme-color"]');
const signNum = document.querySelector('[data-sign-num]');
const signName = document.querySelector('[data-sign-name]');
const roomLinks = document.querySelectorAll('[data-room-link]');
const sign = document.querySelector('.room-sign');
const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140;
};
let currentRoom = 0;
root.classList.add('at-entrance');

function enterRoom(i) {
  if (i === currentRoom) return;
  currentRoom = i;
  const room = ROOMS[i];
  const light = !isLight(room.ink); // dark lettering means a light wall
  const dur = reduced ? 0 : 1.1;

  gsap.to(root, { '--wall': room.wall, '--ink': room.ink, '--vig': light ? 0.1 : 0.38, duration: dur, ease: 'power2.inOut', overwrite: 'auto' });
  root.style.colorScheme = light ? 'light' : 'dark';
  root.classList.toggle('at-entrance', i === 0);
  themeMeta.setAttribute('content', room.wall);
  roomLinks.forEach((a) => a.setAttribute('aria-current', String(a.dataset.roomLink === room.id)));

  const swap = () => {
    signNum.textContent = room.numeral;
    signName.textContent = room.name;
  };
  if (reduced) return swap();
  gsap.timeline({ overwrite: true })
    .to(sign, { opacity: 0, y: 8, duration: 0.35, ease: 'power2.in' })
    .add(swap)
    .to(sign, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' });
}

ROOMS.forEach((room, i) => {
  if (i === 0) return;
  ScrollTrigger.create({
    trigger: `[data-room="${room.id}"]`,
    start: 'top 55%',
    onEnter: () => enterRoom(i),
    onLeaveBack: () => enterRoom(i - 1),
  });
});

// ── Bust choreography: each section has a pose ─────────
const POSES = {
  // The bust alternates sides: centre, right, left, right.
  desktop: {
    hero: { x: 0, y: -0.05, rotY: 0, rotX: 0, scale: 1 },
    about: { x: 0.36, y: 0, rotY: -0.6, rotX: 0.05, scale: 0.95 },
    works: { x: -0.4, y: -0.05, rotY: 0.65, rotX: -0.04, scale: 0.88 },
    contact: { x: 0.46, y: -0.05, rotY: -0.5, rotX: -0.06, scale: 0.88 },
  },
  // Phones: the bust stays at the top of the screen; labels slide over it.
  mobile: {
    hero: { x: 0, y: -0.35, rotY: 0, rotX: 0, scale: 0.95 },
    about: { x: 0, y: 1.5, rotY: -0.5, rotX: 0, scale: 0.74 },
    works: { x: 0, y: 1.5, rotY: 0.5, rotX: 0, scale: 0.74 },
    contact: { x: 0, y: 1.5, rotY: 0, rotX: 0, scale: 0.74 },
  },
};
const ORDER = ['hero', 'about', 'works', 'contact'];

gsap.matchMedia().add({ desktop: '(min-width: 900px)', mobile: '(max-width: 899px)' }, (ctx) => {
  const poses = ctx.conditions.desktop ? POSES.desktop : POSES.mobile;
  const go = (name) => {
    stage.room = name;
    return gsap.to(stage, { ...poses[name], duration: reduced ? 0.01 : 1.6, ease: 'power3.inOut', overwrite: 'auto' });
  };

  gsap.set(stage, poses.hero);
  ORDER.slice(1).forEach((name, i) => {
    ScrollTrigger.create({
      trigger: `[data-room="${name}"]`,
      start: 'top 55%',
      onEnter: () => go(name),
      onLeaveBack: () => go(ORDER[i]),
    });
  });
});

// ── Spotlight: the light pool on the wall follows the bust ──
// Moved by transform only, and only when it actually moves.
{
  const spot = document.querySelector('.spot');
  const tan = Math.tan((15 * Math.PI) / 180); // half of the scene's 30° FOV
  const light = { x: stage.x, y: stage.y, s: stage.scale };
  let last = '';
  let sw = spot.offsetWidth, sh = spot.offsetHeight;
  window.addEventListener('resize', () => { sw = spot.offsetWidth; sh = spot.offsetHeight; }, { passive: true });
  gsap.ticker.add(() => {
    const k = reduced ? 1 : 0.06;
    light.x += (stage.x - light.x) * k;
    light.y += (stage.y - light.y) * k;
    light.s += (stage.scale - light.s) * k;
    const w = innerWidth, h = innerHeight;
    const halfH = tan * Math.max(7, 3.1 / (2 * tan * (w / h)));
    const cx = w * (0.5 + light.x * 0.5);
    const cy = h * (0.46 - (light.y / halfH) * 0.5);
    const t = `translate3d(${(cx - sw / 2).toFixed(0)}px,${(cy - sh / 2).toFixed(0)}px,0) scale(${light.s.toFixed(2)})`;
    if (t !== last) { spot.style.transform = t; last = t; }
  });
}

// ── Custom cursor (mouse only) ─────────────────────────
if (matchMedia('(pointer: fine)').matches) {
  const cursor = document.querySelector('.cursor');
  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
  window.addEventListener(
    'pointermove',
    (e) => {
      cursor.classList.add('is-active');
      xTo(e.clientX);
      yTo(e.clientY);
    },
    { passive: true },
  );
  document.addEventListener('pointerover', (e) => {
    cursor.classList.toggle('is-link', !!e.target.closest('a'));
  });
}

// ── 3D: loaded after first paint, never blocks content ──
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function startScene() {
  import('./scene.js')
    .then((m) => m.initScene(document.getElementById('stage'), { reducedMotion: reduced }))
    .then(() => root.classList.add('is-3d-ready'))
    .catch((err) => {
      console.warn('3D disabled:', err);
      root.classList.add('no-webgl');
    });
}

if (!hasWebGL()) {
  root.classList.add('no-webgl');
} else if ('requestIdleCallback' in window) {
  requestIdleCallback(startScene, { timeout: 1200 });
} else {
  setTimeout(startScene, 200);
}
