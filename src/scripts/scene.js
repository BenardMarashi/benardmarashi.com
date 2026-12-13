// The marble bust. Loaded lazily after first paint (see main.js).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, ShaderMaterial,
  BufferGeometry, BufferAttribute, CanvasTexture, LinearFilter, DoubleSide,
  Vector2, Vector3, Matrix3, MathUtils,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { stage } from './stage.js';
import { marbleMatcap, goldMatcap } from './matcaps.js';

const MODEL_URL = '/models/head.glb';
const FOV = 30;

const vertexShader = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vObj;
  void main() {
    vObj = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vV = -mv.xyz;
    vN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMarble;
  uniform sampler2D uGold;
  uniform sampler2D uTrail;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uIntro;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vObj;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; }
    return s;
  }

  void main() {
    // Intro: the bust materialises out of noise with a glowing gold edge.
    // Skipped entirely once the intro has finished.
    float edge = 0.0;
    if (uIntro < 1.0) {
      float d = fbm(vObj * 2.2 + 3.1) - (uIntro * 1.25 - 0.12);
      if (d > 0.0) discard;
      edge = smoothstep(-0.05, 0.0, d);
    }

    vec3 n = normalize(vN);
    n = gl_FrontFacing ? n : -n;
    vec3 v = normalize(vV);
    vec3 x = normalize(vec3(v.z, 0.0, -v.x));
    vec3 y = cross(v, x);
    vec2 muv = vec2(dot(x, n), dot(y, n)) * 0.495 + 0.5;

    // Marble with veins fixed to the surface.
    vec3 marble = texture2D(uMarble, muv).rgb;
    float f = fbm(vObj * 1.3);
    float vv = abs(sin(vObj.x * 1.4 + vObj.y * 2.2 + vObj.z * 0.7 + f * 9.0));
    float breakUp = smoothstep(0.35, 0.65, fbm(vObj * 2.6 + 7.0));   // veins fade in and out
    float vein = (1.0 - smoothstep(0.0, 0.035, vv)) * breakUp;
    float halo = (1.0 - smoothstep(0.0, 0.35, vv)) * breakUp;
    float cloud = fbm(vObj * 3.5 + 1.7);                              // soft clouding
    marble = mix(marble, marble * vec3(0.66, 0.67, 0.7), vein * 0.4 + halo * 0.1);
    marble *= 0.93 + 0.1 * cloud + 0.03 * noise(vObj * 22.0);

    // Cursor trail (screen space) chips the marble away to reveal gold.
    // The noise and the gold are only computed where the trail actually is.
    vec3 col = marble;
    float t = texture2D(uTrail, gl_FragCoord.xy / uRes).r;
    if (t > 0.02) {
      float k = t + (fbm(vObj * 3.2 + vec3(0.0, uTime * 0.12, 0.0)) - 0.5) * 0.7;
      if (k > 0.28) {
        vec3 gold = texture2D(uGold, muv).rgb * (0.88 + 0.24 * fbm(vObj * 7.0));
        float m = smoothstep(0.40, 0.46, k);
        float chip = smoothstep(0.28, 0.40, k) * (1.0 - m);
        col = mix(marble, gold, m);
        col *= 1.0 - chip * 0.75;
        col += vec3(1.0, 0.78, 0.42) * smoothstep(0.36, 0.40, k) * (1.0 - m) * 0.6;
      }
    }

    col = mix(col, vec3(1.0, 0.82, 0.5) * 1.4, edge);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Bake the glTF node transform (incl. meshopt dequantisation) into a plain
// float geometry, centred and scaled to a known size.
function bakeGeometry(mesh) {
  const src = mesh.geometry;
  const pos = src.attributes.position;
  const nor = src.attributes.normal;
  const p = new Float32Array(pos.count * 3);
  const n = new Float32Array(pos.count * 3);
  const v = new Vector3();
  const normalMatrix = new Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).toArray(p, i * 3);
    if (nor) v.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize().toArray(n, i * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p, 3));
  if (nor) g.setAttribute('normal', new BufferAttribute(n, 3));
  if (src.index) g.setIndex(src.index);
  if (!nor) g.computeVertexNormals();

  g.computeBoundingBox();
  const size = g.boundingBox.getSize(new Vector3());
  g.center();
  // Size by height: a bust is wider than it is tall, so width would shrink the head.
  const s = 2.35 / size.y;
  g.scale(s, s, s);
  return g;
}

// A small offscreen canvas that records where the pointer has been.
function createTrail() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  let last = null;

  return {
    texture,
    resize(aspect) {
      canvas.width = 160;
      canvas.height = Math.round(MathUtils.clamp(160 / aspect, 60, 360));
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      last = null;
    },
    energy: 0,
    fade(dt) {
      ctx.globalCompositeOperation = 'source-over';
      this.energy *= Math.pow(0.965, dt * 60);
      ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.965, dt * 60)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    },
    // u, v in 0..1 screen space
    stroke(u, v, strength = 1) {
      const x = u * canvas.width;
      const y = v * canvas.height;
      const r = canvas.width * 0.085;
      this.energy = 1;
      ctx.globalCompositeOperation = 'lighter';
      const from = last || { x, y };
      const dist = Math.hypot(x - from.x, y - from.y);
      const steps = Math.max(1, Math.ceil(dist / (r * 0.35)));
      for (let s = 1; s <= steps; s++) {
        const px = from.x + ((x - from.x) * s) / steps;
        const py = from.y + ((y - from.y) * s) / steps;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(255,255,255,${0.22 * strength})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      }
      last = { x, y };
    },
    lift() { last = null; },
    commit() { texture.needsUpdate = true; },
    // Once a trail has fully faded the texture stays black: nothing to upload.
    get idle() { return this.energy < 0.004; },
  };
}

export async function initScene(canvas, { reducedMotion = false } = {}) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    // Smooth edges on every screen; multisampling is cheap on phone GPUs.
    antialias: true,
    powerPreference: 'high-performance',
  });
  // Sharp by default (up to 2x), never below 1.5x on high-density screens.
  const dprMax = Math.min(window.devicePixelRatio, 2);
  const dprMin = Math.min(dprMax, window.devicePixelRatio >= 2 ? 1.5 : 1);
  let dpr = dprMax;
  let slow = 0, fast = 0;
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  // If the browser drops the GL context (iOS does under memory pressure),
  // show the still of the bust instead of an empty wall.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    document.documentElement.classList.add('no-webgl');
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  const pivot = new Group();
  scene.add(pivot);

  const trail = createTrail();
  const uniforms = {
    uMarble: { value: marbleMatcap() },
    uGold: { value: goldMatcap() },
    uTrail: { value: trail.texture },
    uRes: { value: new Vector2() },
    uTime: { value: 0 },
    uIntro: { value: reducedMotion ? 1 : 0 },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: DoubleSide });

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(MODEL_URL);
  gltf.scene.updateMatrixWorld(true);
  let source = null;
  gltf.scene.traverse((o) => { if (o.isMesh && !source) source = o; });
  if (!source) throw new Error('No mesh in model');
  const mesh = new Mesh(bakeGeometry(source), material);
  pivot.add(mesh);

  // ── Sizing ────────────────────────────────────────────
  let halfW = 1;
  // Size from the canvas's real on-screen box, not window.innerWidth/innerHeight:
  // on phones the address bar changes innerHeight without resizing the fixed
  // canvas, and the mismatch stretched the bust vertically.
  let boxW = 0, boxH = 0;
  function resize(force) {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    if (!force && w === boxW && h === boxH) return;
    boxW = w; boxH = h;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    // Keep the bust comfortably inside narrow (portrait) screens.
    const tanHalf = Math.tan(MathUtils.degToRad(FOV / 2));
    camera.position.z = Math.max(7, 3.1 / (2 * tanHalf * aspect));
    camera.updateProjectionMatrix();
    halfW = tanHalf * camera.position.z * aspect;
    renderer.getDrawingBufferSize(uniforms.uRes.value);
    trail.resize(aspect);
  }
  resize(true);
  new ResizeObserver(() => resize()).observe(canvas);

  // ── Pointer ───────────────────────────────────────────
  let lastMove = -Infinity;
  let pending = null;
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pending = { u: (e.clientX - r.left) / r.width, v: (e.clientY - r.top) / r.height };
    stage.pointer.x = pending.u * 2 - 1;
    stage.pointer.y = pending.v * 2 - 1;
    lastMove = performance.now();
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  window.addEventListener('pointerup', () => trail.lift(), { passive: true });

  // ── Turning the bust by hand (last room only) ─────────
  // Horizontal drags spin it around its vertical axis; it keeps turning a
  // little after release, and nothing else (height, tilt) responds.
  const spin = { angle: 0, vel: 0, drag: null };
  const cursorEl = document.querySelector('.cursor');
  const headPx = new Vector3();
  const overBust = (x, y) => {
    if (stage.room !== 'contact') return false;
    const r = canvas.getBoundingClientRect();
    headPx.setFromMatrixPosition(pivot.matrixWorld).project(camera);
    const cx = r.left + (headPx.x * 0.5 + 0.5) * r.width;
    const cy = r.top + (0.5 - headPx.y * 0.5) * r.height;
    const unit = r.height / (2 * Math.tan(MathUtils.degToRad(FOV / 2)) * camera.position.z);
    const rx = 1.25 * cur.scale * unit, ry = 1.45 * cur.scale * unit;
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  };
  window.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.target.closest('a, button, input, textarea') || !overBust(e.clientX, e.clientY)) return;
    spin.drag = { id: e.pointerId, x: e.clientX, t: performance.now() };
    spin.vel = 0;
    document.documentElement.classList.add('is-spinning');
  });
  window.addEventListener('pointermove', (e) => {
    if (!spin.drag) {
      const hover = e.pointerType === 'mouse' && overBust(e.clientX, e.clientY);
      if (hover !== stage.spinHover) { stage.spinHover = hover; cursorEl?.classList.toggle('is-grab', hover); }
      return;
    }
    if (e.pointerId !== spin.drag.id) return;
    const now = performance.now();
    const d = ((e.clientX - spin.drag.x) / Math.min(window.innerWidth, 900)) * Math.PI * 1.6;
    spin.angle += d;
    spin.vel = d / Math.max((now - spin.drag.t) / 1000, 1 / 120);
    spin.drag.x = e.clientX;
    spin.drag.t = now;
  }, { passive: true });
  const release = (e) => {
    if (!spin.drag || e.pointerId !== spin.drag.id) return;
    if (performance.now() - spin.drag.t > 80) spin.vel = 0; // held still before letting go
    spin.drag = null;
    document.documentElement.classList.remove('is-spinning');
  };
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => trail.lift());

  // ── Loop ──────────────────────────────────────────────
  const cur = { x: stage.x, y: stage.y, rotY: stage.rotY, rotX: stage.rotX, scale: stage.scale, px: 0, py: 0, float: 1 };
  const headNdc = new Vector3();
  let prev = performance.now();
  let time = 0;
  let wanderWasActive = false;
  let perfFrames = 0;
  let perfTime = 0;

  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min((now - prev) / 1000, 0.1);
    prev = now;
    time += dt;
    uniforms.uTime.value = time;

    if (uniforms.uIntro.value < 1) {
      uniforms.uIntro.value = Math.min(1, uniforms.uIntro.value + dt / 2.4);
    }

    // Ease toward the scroll-driven targets, plus subtle pointer parallax.
    const ease = 1 - Math.pow(0.001, dt);
    const pe = 1 - Math.pow(0.02, dt);
    cur.x += (stage.x - cur.x) * ease;
    cur.y += (stage.y - cur.y) * ease;
    cur.rotY += (stage.rotY - cur.rotY) * ease;
    cur.rotX += (stage.rotX - cur.rotX) * ease;
    cur.scale += (stage.scale - cur.scale) * ease;
    // In the last room the bust only turns: no pointer parallax, no bobbing.
    const still = stage.room === 'contact';
    cur.px += ((still ? 0 : stage.pointer.x) - cur.px) * pe;
    cur.py += ((still ? 0 : stage.pointer.y) - cur.py) * pe;
    cur.float += ((still || reducedMotion ? 0 : 1) - cur.float) * pe;

    if (!spin.drag) {
      if (still) {
        spin.vel *= Math.pow(0.04, dt); // inertia after a flick
        spin.angle += spin.vel * dt;
      } else {
        // Leaving the room: settle back to the nearest full turn.
        spin.vel = 0;
        spin.angle = Math.atan2(Math.sin(spin.angle), Math.cos(spin.angle)) * Math.pow(0.02, dt);
      }
    }

    const idleFloat = Math.sin(time * 0.8) * 0.03 * cur.float;
    pivot.position.set(cur.x * halfW, cur.y + idleFloat, 0);
    // Pitch the bust toward the camera by the angle it is seen from, so it always
    // reads at eye level: high on a phone screen the camera would otherwise look
    // up at the flat underside, which showed as a stretched grey disc.
    const eyeLevel = Math.atan2(pivot.position.y, camera.position.z);
    pivot.rotation.set(cur.rotX + eyeLevel + cur.py * 0.12, cur.rotY + cur.px * 0.3 + spin.angle, 0);
    pivot.scale.setScalar(cur.scale);

    // Trail: real pointer, or a slow "ghost hand" while the entrance is on
    // screen (always on touch screens, where nobody hovers).
    const ghost = !reducedMotion && now - lastMove > 2500 && uniforms.uIntro.value > 0.85 && window.scrollY < window.innerHeight * 0.7;
    if (pending || ghost || !trail.idle) {
      trail.fade(dt);
      if (pending) {
        trail.stroke(pending.u, pending.v);
        pending = null;
        wanderWasActive = false;
      } else if (ghost) {
        headNdc.setFromMatrixPosition(pivot.matrixWorld).project(camera);
        const cx = headNdc.x * 0.5 + 0.5;
        const cy = 0.5 - headNdc.y * 0.5;
        const rx = 0.16 / Math.max(camera.aspect, 0.6);
        if (!wanderWasActive) trail.lift();
        trail.stroke(cx + Math.sin(time * 0.9) * rx, cy + Math.sin(time * 1.3 + 1.0) * 0.16 - 0.02, 0.8);
        wanderWasActive = true;
      } else {
        wanderWasActive = false;
      }
      trail.commit();
    }

    renderer.render(scene, camera);

    // Adaptive quality: after two slow seconds in a row (under ~45 fps) step the
    // resolution down a little; after five smooth seconds step it back up. A
    // single hitch (tab switch, room change) never costs sharpness for good.
    perfFrames++;
    perfTime += dt;
    if (perfTime >= 1) {
      const avg = perfTime / perfFrames;
      if (uniforms.uIntro.value >= 1 && !document.hidden) {
        slow = avg > 1 / 45 ? slow + 1 : 0;
        fast = avg < 1 / 57 ? fast + 1 : 0;
        let next = dpr;
        if (slow >= 2 && dpr > dprMin) { next = Math.max(dprMin, dpr - 0.25); slow = 0; }
        else if (fast >= 5 && dpr < dprMax) { next = Math.min(dprMax, dpr + 0.25); fast = 0; }
        if (next !== dpr) { dpr = next; renderer.setPixelRatio(dpr); resize(true); }
      }
      perfFrames = 0;
      perfTime = 0;
    }
  });

  return { renderer };
}
