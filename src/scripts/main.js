import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { stage } from './stage.js';
// Parked with the temple-full story (see parked/README.md):
// import { playOpening } from './opening.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
// The phone toolbar changing height must not re-run every scroll trigger.
ScrollTrigger.config({ ignoreMobileResize: true });

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
const webgl = hasWebGL();
// The prologue is a still when motion is unwelcome or 3D is unavailable.
// The temple prologue is switched off: always the still path, no temple is loaded.
// (Was: let staticIntro = reduced || !webgl;)
let staticIntro = true;
if (!webgl) root.classList.add('no-webgl');
if (staticIntro) root.classList.add('static-intro');
stage.staticIntro = staticIntro;

// ── Smooth scroll ──────────────────────────────────────
// Smooth wheel scrolling on desktop only; touch screens keep native scrolling.
let lenis = null;
if (!reduced && !touch) {
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
// ── Opening frame ──────────────────────────────────────
// Plays over the loading temple; scrolling waits until the line has burned away.
// Parked for now; restore together with the .opening element in index.astro.
// if (scrollY < 10) {
//   lenis?.stop();
//   playOpening({ reduced }).then(() => lenis?.start());
// } else {
//   document.querySelector('.opening')?.remove();
// }

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = a.getAttribute('href');
    if (!lenis || target.length < 2) return;
    e.preventDefault();
    // Jumping across the prologue is a cut, not a ten-screen fly-through.
    const far = Math.abs(document.querySelector(target).getBoundingClientRect().top) > innerHeight * 3;
    lenis.scrollTo(target, far ? { immediate: true } : { duration: 1.6 });
  });
});

// ── Reveals in the sections ────────────────────────────
if (reduced) {
  gsap.set('[data-reveal]', { opacity: 1 });
} else {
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

// ── The prologue ───────────────────────────────────────
// One scroll-scrubbed timeline. The 3D scene reads the same progress (stage.p),
// so text and architecture can never drift apart, forwards or backwards.
const prologue = document.querySelector('.prologue');
const beats = gsap.utils.toArray('[data-beat]');
let introTimeline = null;

function buildPrologue(desktop) {
  introTimeline?.scrollTrigger?.kill();
  introTimeline?.kill();
  const split = SplitText.create('[data-split]', { type: 'chars', mask: 'chars' });
  // Statements beside the bust (desktop) or beneath it (phones).
  gsap.set(stage, desktop ? { introX: 0.36, introY: 0 } : { introX: 0, introY: 0.95 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: prologue,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate: (self) => {
        stage.p = self.progress;
        root.classList.toggle('in-prologue', self.progress < 0.93);
      },
    },
  });
  tl.set({}, {}, 1); // the timeline spans exactly 0..1 of the prologue
  tl.to('[data-cue]', { opacity: 0, duration: 0.03 }, 0);

  // VII · three statements, one at a time
  const at = [0.78, 0.83, 0.88];
  beats.forEach((b, i) => {
    tl.fromTo(b, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.02, ease: 'power2.out' }, at[i]);
    tl.to(b, { opacity: 0, y: -40, duration: 0.015, ease: 'power2.in' }, at[i] + 0.045);
  });
  tl.fromTo('[data-motto]', { opacity: 0, letterSpacing: '0.5em' }, { opacity: 1, letterSpacing: '0.22em', duration: 0.018, ease: 'power2.out' }, 0.94);
  tl.to('[data-motto]', { opacity: 0, duration: 0.008 }, 0.958);
  // The bust returns to centre for the name.
  tl.to(stage, { introX: 0, introY: 0, duration: 0.04, ease: 'power2.inOut' }, 0.95);
  tl.fromTo(split.chars, { yPercent: 110 }, { yPercent: 0, duration: 0.03, stagger: { each: 0.0012, from: 'center' }, ease: 'expo.out' }, 0.968);
  tl.fromTo('[data-ident-meta] span', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.015, stagger: 0.006 }, 0.982);
  introTimeline = tl;
  return () => split.revert();
}

if (!staticIntro) {
  root.classList.add('in-prologue');
  gsap.matchMedia().add({ desktop: '(min-width: 900px)', mobile: '(max-width: 899px)' }, (ctx) => buildPrologue(ctx.conditions.desktop));
} else {
  // No prologue: the bust is in the room from the start.
  stage.p = 1;
  stage.bustOn = 1;
  root.classList.add('bust-on');
}

// ── Sections: each repaints the walls ──────────────────
const ROOMS = JSON.parse(document.getElementById('rooms-data').textContent);
const themeMeta = document.querySelector('meta[name="theme-color"]');
const signNum = document.querySelector('[data-sign-num]');
const signName = document.querySelector('[data-sign-name]');
const roomLinks = document.querySelectorAll('[data-room-link]');
const sign = document.querySelector('.room-sign');
let currentRoom = 0;

function enterRoom(i) {
  if (i === currentRoom) return;
  currentRoom = i;
  const room = ROOMS[i];
  const dur = reduced ? 0 : 1.1;
  gsap.to(root, { '--wall': room.wall, '--ink': room.ink, duration: dur, ease: 'power2.inOut', overwrite: 'auto' });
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
  // The bust alternates sides, opposite the text.
  desktop: {
    hero: { x: 0, y: -0.05, rotY: 0, rotX: 0, scale: 1 },
    philosophy: { x: 0.38, y: 0, rotY: -0.6, rotX: 0.05, scale: 0.95 },
    services: { x: -0.4, y: -0.05, rotY: 0.65, rotX: -0.04, scale: 0.88 },
    work: { x: 0.42, y: -0.05, rotY: -0.45, rotX: -0.02, scale: 0.9 },
    contact: { x: 0.46, y: -0.05, rotY: -0.5, rotX: -0.06, scale: 0.88 },
  },
  // Phones: the bust stands in its alcove at the top (nichePose sets y and scale);
  // only the turn of the head changes from room to room.
  mobile: {
    hero: { x: 0, y: -0.35, rotY: 0, rotX: 0, scale: 0.95 },
    philosophy: { x: 0, rotY: -0.5, rotX: 0 },
    services: { x: 0, rotY: 0.5, rotX: 0 },
    work: { x: 0, rotY: -0.3, rotX: 0 },
    contact: { x: 0, rotY: 0, rotX: 0 },
  },
};
// The page opens on Philosophy (the hero pose belonged to the prologue).
const ORDER = ['philosophy', 'services', 'work', 'contact'];

// Where the bust lands on screen, measured from the renders: its silhouette is
// BUST_W × viewport height × scale wide, centred at x × BUST_X in NDC.
const BUST_W = 0.795, BUST_X = 1.17;

// Desktop: keep the bust clear of the room's text column. Slide it away from the
// text first; only if the window is too narrow, make it smaller.
function clearPose(name, pose) {
  const body = document.querySelector(`[data-room="${name}"] .room-body`);
  if (!body) return pose;
  const r = body.getBoundingClientRect();
  const w = innerWidth, h = innerHeight, gap = Math.max(28, w * 0.03), edge = w * 0.015;
  const right = pose.x >= 0; // the bust stands on the side opposite the text
  let scale = pose.scale;
  let half = (BUST_W * h * scale) / 2;
  let c = w * (0.5 + 0.5 * BUST_X * pose.x);
  const near = right ? r.right + gap : r.left - gap; // the text's edge, plus air
  const far = right ? w - edge : edge;                // the window's edge
  const room = Math.abs(far - near);
  if (BUST_W * h * scale > room) { scale = Math.max(0.45, room / (BUST_W * h)); half = (BUST_W * h * scale) / 2; }
  c = right ? Math.min(Math.max(c, near + half), far - half) : Math.max(Math.min(c, near - half), far + half);
  return { ...pose, x: (c / w - 0.5) * 2 / BUST_X, scale };
}

// Phones: fit the bust into its alcove, between the nav and the ledge. Measured
// at 390×844: scale 0.74 gives a silhouette 27 % of the canvas height tall and
// 31 % wide, centred on the pivot; both shrink as the camera's half-height grows.
const BUST_H = 1.224, BUST_WM = 1.42;
const stageEl = document.querySelector('.stage');
const nicheEl = document.querySelector('.niche');
const navEl = document.querySelector('.nav');
function nichePose(pose) {
  const w = innerWidth, h = stageEl.clientHeight || innerHeight;
  const tan = Math.tan((15 * Math.PI) / 180);
  const halfH = tan * Math.max(7, 3.1 / (2 * tan * (w / h)));
  const top = navEl.offsetHeight + h * 0.01;
  const bottom = nicheEl.offsetHeight - h * 0.035;
  let scale = ((bottom - top) / h) * halfH / BUST_H;
  scale = Math.min(scale, (0.66 * w / h) * halfH / BUST_WM); // shoulders keep clear of the screen edges
  const centre = (top + bottom) / 2 / h;
  return { ...pose, y: (0.5 - centre) * 2 * halfH, scale };
}

gsap.matchMedia().add({ desktop: '(min-width: 900px)', mobile: '(max-width: 899px)' }, (ctx) => {
  const desktop = ctx.conditions.desktop;
  const poses = desktop ? POSES.desktop : POSES.mobile;
  const pose = (name) => (desktop ? clearPose(name, poses[name]) : nichePose(poses[name]));
  const go = (name) => {
    stage.room = name;
    return gsap.to(stage, { ...pose(name), duration: reduced ? 0.01 : 1.6, ease: 'power3.inOut', overwrite: 'auto' });
  };
  stage.room = ORDER[0];
  gsap.set(stage, pose(ORDER[0]));
  const refit = () => gsap.set(stage, pose(stage.room));
  window.addEventListener('resize', refit, { passive: true });
  ORDER.slice(1).forEach((name, i) => {
    ScrollTrigger.create({
      trigger: `[data-room="${name}"]`,
      start: 'top 55%',
      onEnter: () => go(name),
      onLeaveBack: () => go(ORDER[i]),
    });
  });
  return () => window.removeEventListener('resize', refit);
});

// ── Desktop: text never runs over the bust ─────────────
// While the last room's text passes as the bust changes sides, the bust steps
// back into the dark and returns once the text has gone by. Phones need none of
// this: there the bust has its own alcove that the text slides under.
{
  const texts = Array.from(document.querySelectorAll('[data-reveal], .footer'));
  const wide = matchMedia('(min-width: 900px)');
  let shown = 1, last = -1;
  gsap.ticker.add(() => {
    if (!wide.matches) {
      if (last !== '1') { stageEl.style.opacity = ''; last = '1'; shown = 1; }
      return;
    }
    const w = innerWidth, h = innerHeight;
    const cx = w * (0.5 + 0.5 * BUST_X * stage.x), cy = h * (0.51 - 0.52 * stage.y);
    const bw = BUST_W * h * stage.scale, bh = 0.68 * h * stage.scale;
    const bx0 = cx - bw * 0.44, bx1 = cx + bw * 0.44, by0 = cy - bh * 0.46, by1 = cy + bh * 0.5;
    let cover = 0;
    for (const el of texts) {
      const r = el.getBoundingClientRect();
      if (r.bottom < by0 || r.top > by1 || r.right < bx0 || r.left > bx1) continue;
      cover += (Math.min(r.right, bx1) - Math.max(r.left, bx0)) * (Math.min(r.bottom, by1) - Math.max(r.top, by0));
    }
    // Never half-visible behind text: the bust is either fully there or gone.
    const target = cover > (bx1 - bx0) * (by1 - by0) * 0.005 ? 0 : 1;
    shown += (target - shown) * (reduced ? 1 : 0.2);
    if (Math.abs(target - shown) < 0.01) shown = target;
    const o = shown.toFixed(3);
    if (o !== last) { stageEl.style.opacity = o; last = o; }
  });
}

// ── Spotlight: the light pool on the wall follows the bust ──
{
  const spot = document.querySelector('.spot');
  const tan = Math.tan((15 * Math.PI) / 180); // half of the bust camera's 30° FOV
  const light = { x: stage.x, y: stage.y, s: stage.scale };
  let last = '';
  let sw = spot.offsetWidth, sh = spot.offsetHeight;
  window.addEventListener('resize', () => { sw = spot.offsetWidth; sh = spot.offsetHeight; }, { passive: true });
  gsap.ticker.add(() => {
    const k = reduced ? 1 : 0.06;
    // During the temple scenes the pool stays centred on the architecture.
    const intro = staticIntro ? 0 : 1 - Math.min(1, Math.max(0, (stage.p - 0.7) / 0.1));
    const tx = (stage.x + stage.introX) * (1 - intro), ty = (stage.y + stage.introY) * (1 - intro);
    light.x += (tx - light.x) * k;
    light.y += (ty - light.y) * k;
    light.s += (stage.scale + intro * 0.5 - light.s) * k;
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
  window.addEventListener('pointermove', (e) => {
    cursor.classList.add('is-active');
    xTo(e.clientX);
    yTo(e.clientY);
  }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    cursor.classList.toggle('is-link', !!e.target.closest('a'));
  });
}

// ── 3D: loaded after first paint, never blocks content ──
const loadBar = document.querySelector('.loading');
function startScene() {
  if (!staticIntro) root.classList.add('is-loading');
  import('./scene.js')
    .then((m) =>
      m.initScene(document.getElementById('stage'), {
        reducedMotion: reduced,
        // Shadows and denser dust on large screens with a fine pointer.
        rich: !touch && innerWidth >= 900,
        withTemple: !staticIntro,
        onProgress: (f) => loadBar.style.setProperty('--load', f.toFixed(3)),
      }),
    )
    .then(() => {
      root.classList.remove('is-loading');
      root.classList.add('is-3d-ready');
      ScrollTrigger.refresh();
    })
    .catch((err) => {
      // Without the temple the prologue becomes a still; the page still works.
      console.warn('3D disabled:', err);
      root.classList.remove('is-loading', 'in-prologue');
      root.classList.add('no-webgl', 'static-intro');
      staticIntro = stage.staticIntro = true;
      introTimeline?.progress(1);
      ScrollTrigger.refresh();
    });
}

if (webgl) {
  if ('requestIdleCallback' in window) requestIdleCallback(startScene, { timeout: 600 });
  else setTimeout(startScene, 100);
}
