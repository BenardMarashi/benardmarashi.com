// PARKED — not imported anywhere. This is the temple-full version of scene.js
// (opening line, longer mirrored temple, column -> capital sequence). To bring it
// back: copy over src/scripts/scene.js, move parked/temple-full.glb to
// public/models/temple.glb and parked/temple-*.webp to public/models/, and
// un-comment the opening in main.js and index.astro.

// The 3D stage: the temple prologue and the marble bust.
// Loaded lazily after first paint (see main.js).
//
// Two passes share one canvas:
//   1. the temple — lit marble, real shadows, atmosphere and dust;
//   2. the bust — the same white marble, revealed out of that atmosphere.
// Everything in the prologue is a pure function of the scroll progress
// `stage.p` (0..1), so scrolling back replays the sequence exactly in reverse.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, ShaderMaterial, MeshStandardMaterial,
  BufferGeometry, BufferAttribute, DoubleSide, Vector3, Matrix3, MathUtils, Color,
  DirectionalLight, HemisphereLight, FogExp2, ACESFilmicToneMapping,
  PCFShadowMap, Points, AdditiveBlending, WebGLRenderTarget, InstancedMesh, Object3D,
  TextureLoader, SRGBColorSpace,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { stage } from './stage.js';
import { marbleMatcap } from './matcaps.js';

const BUST_URL = '/models/head.glb';
const TEMPLE_URL = '/models/temple.glb';
const TEX_URL = (rich) => (rich ? '/models/temple-4k.webp' : '/models/temple-2k.webp');
const S = 8.5; // model units to world
const FOV = 30;
const WALL = new Color('#4a1512'); // the burgundy wall behind the canvas
const KEY = 8; // key light (three.js divides diffuse by π, hence the large number)

const clamp01 = (x) => Math.min(1, Math.max(0, x));
// Eased progress of `p` through the window [a, b].
const seg = (p, a, b) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10); // smootherstep: no velocity jump at either end
};

// ── Shared GLSL noise ───────────────────────────────────
const NOISE = /* glsl */ `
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
`;

// ── The bust: matcap marble (unchanged look), no gold ───
const bustVertex = /* glsl */ `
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

const bustFragment = /* glsl */ `
  uniform sampler2D uMarble;
  uniform vec3 uAir;     // colour of the atmosphere the bust emerges from
  uniform float uLight;  // 0 = lost in the atmosphere, 1 = fully lit
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vObj;
  ${NOISE}
  void main() {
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
    float breakUp = smoothstep(0.35, 0.65, fbm(vObj * 2.6 + 7.0));
    float vein = (1.0 - smoothstep(0.0, 0.035, vv)) * breakUp;
    float halo = (1.0 - smoothstep(0.0, 0.35, vv)) * breakUp;
    float cloud = fbm(vObj * 3.5 + 1.7);
    marble = mix(marble, marble * vec3(0.66, 0.67, 0.7), vein * 0.4 + halo * 0.1);
    marble *= 0.93 + 0.1 * cloud + 0.03 * noise(vObj * 22.0);

    // Emerging from the atmosphere: lower parts clear last, like light rising.
    float k = clamp(uLight * 1.6 - (0.6 - vObj.y * 0.25) * 0.6, 0.0, 1.0);
    // Fades up out of the wall rather than starting as a dark silhouette.
    gl_FragColor = vec4(mix(uAir, marble, k), smoothstep(0.0, 0.35, uLight));
  }
`;

// ── The temple: lit stone. Textured where the model is carved and painted,
// procedural veined marble where it was left red. Every piece can burn away:
// `uDissolve` 0..1 eats it from the back forward with a gold edge (the royal vanish).
function templeStone({ map = null, seed = 0, flat = false, veins = false, double = false, dissolve }) {
  const m = new MeshStandardMaterial({
    color: map ? 0xffffff : 0xd9d0c2, map, roughness: 0.55, metalness: 0, flatShading: flat,
    side: double ? DoubleSide : 0,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSeed = { value: seed };
    s.uniforms.uDissolve = dissolve;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj;\nvarying vec3 vWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wq = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
        #endif
        vWorld = (modelMatrix * wq).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj;\nvarying vec3 vWorld;\nuniform float uSeed;\nuniform float uDissolve;\n${NOISE}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        // burn order: from the back of the building toward the viewer, broken by noise
        float burn = clamp((-vWorld.z + 1.2) / 7.5, 0.0, 1.0) * 0.55 + fbm(vWorld * 2.2) * 0.6 + noise(vWorld * 14.0) * 0.08;
        float edge = burn - (1.0 - uDissolve * 1.25);
        if (uDissolve > 0.0 && edge > 0.0) discard;
        float glow = uDissolve > 0.0 ? smoothstep(-0.07, 0.0, edge) : 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${veins ? `
        vec3 q = vObj + uSeed;
        float f = fbm(q * 1.3);
        float vv = abs(sin(q.x * 1.4 + q.y * 2.2 + q.z * 0.7 + f * 9.0));
        float breakUp = smoothstep(0.35, 0.65, fbm(q * 2.6 + 7.0));
        float vein = (1.0 - smoothstep(0.0, 0.035, vv)) * breakUp;
        float halo = (1.0 - smoothstep(0.0, 0.35, vv)) * breakUp;
        float cloud = fbm(q * 3.5 + 1.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.69, 0.71), vein * 0.4 + halo * 0.1);
        diffuseColor.rgb *= 0.92 + 0.1 * cloud + 0.03 * noise(q * 22.0);` : ''}
        if (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.8, 0.76, 0.71); // the inside of broken stone`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.52, 0.14) * glow * 1.7;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.83, 0.62, 0.3), glow);`);
  };
  m.customProgramCacheKey = () => `stone${map ? 'M' : ''}${flat ? 'F' : ''}${veins ? 'V' : ''}${double ? 'D' : ''}`;
  return m;
}

// Bake a glTF mesh's node transform (incl. meshopt dequantisation) into plain
// float geometry. Returns the geometry centred on its own bounds plus that centre,
// so each piece turns about its own middle.
function bake(mesh, scale) {
  const src = mesh.geometry;
  const pos = src.attributes.position;
  const nor = src.attributes.normal;
  const p = new Float32Array(pos.count * 3);
  const n = new Float32Array(pos.count * 3);
  const v = new Vector3();
  const nm = new Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).multiplyScalar(scale).toArray(p, i * 3);
    if (nor) v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize().toArray(n, i * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p, 3));
  if (nor) g.setAttribute('normal', new BufferAttribute(n, 3));
  if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv);
  if (src.index) g.setIndex(src.index);
  if (!nor) g.computeVertexNormals();
  g.computeBoundingBox();
  const centre = g.boundingBox.getCenter(new Vector3());
  g.translate(-centre.x, -centre.y, -centre.z);
  g.computeBoundingSphere();
  return { geometry: g, centre };
}

function bakeBust(mesh) {
  const { geometry } = bake(mesh, 1);
  const size = geometry.boundingBox.getSize(new Vector3());
  // Size by height: a bust is wider than it is tall, so width would shrink the head.
  const s = 2.35 / size.y;
  geometry.scale(s, s, s);
  return geometry;
}

// ── Camera path: monotone cubic splines (no overshoot) ──
function track(keys) {
  const xs = keys.map((k) => k[0]);
  const dims = keys[0].length - 1;
  const n = keys.length;
  const ch = [];
  for (let d = 0; d < dims; d++) {
    const ys = keys.map((k) => k[d + 1]);
    const del = [];
    const m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) del[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
    for (let i = 1; i < n - 1; i++) m[i] = del[i - 1] * del[i] <= 0 ? 0 : (del[i - 1] + del[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (del[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / del[i], b = m[i + 1] / del[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * del[i]; m[i + 1] = t * b * del[i]; }
    }
    ch.push({ ys, m });
  }
  const out = new Array(dims);
  return (p) => {
    p = Math.min(xs[n - 1], Math.max(xs[0], p));
    let i = 0;
    while (i < n - 2 && p > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (p - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    for (let d = 0; d < dims; d++) {
      const { ys, m } = ch[d];
      out[d] = (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    }
    return out;
  };
}

// World layout (model ×8.5: 4.1 wide, 6.3 deep, 3.1 tall; front faces +Z).
// The hero column is the second right of the front row. It is drawn straight
// out of the colonnade to HERO_OUT, where it stays while the building burns away.
const HERO_X = 0.326, HERO_Z = 0.496;
const HERO_OUT = 2.15;
const COL_Y = 1.27;            // middle of the column
const CAP_UP = 0.8;            // how far the capital rises when the column divides
const CAP_Y = 2.0 + CAP_UP;    // the capital, once lifted

// [p, targetX, targetY, targetZ, radius to frame, yaw, pitch]
const CAMERA = track([
  [0.00, 0, 1.25, -2.0, 3.75, 0.62, 0.14],            // I    the temple, whole
  [0.07, 0, 1.3, -1.2, 3.2, 0.72, 0.12],
  [0.15, HERO_X, 1.15, 1.2, 2.4, 0.72, 0.22],         // II   one column is drawn out (seen side-on)
  [0.25, 0.2, 1.35, 0.4, 3.3, 0.78, 0.13],            //      the building burns away behind it
  [0.34, HERO_X, COL_Y, HERO_OUT, 1.02, 0.3, 0.05],   // III  the column, alone
  [0.41, HERO_X, COL_Y, HERO_OUT, 0.96, -0.1, 0.04],
  [0.49, HERO_X, 1.62, HERO_OUT, 1.42, -0.26, 0.06],  // IV   it divides
  [0.56, HERO_X, CAP_Y, HERO_OUT, 0.3, 0.04, 0.16],   // V    the capital
  [0.64, HERO_X, CAP_Y, HERO_OUT, 0.34, 0.42, 0.2],   //      it breaks
  [0.76, HERO_X, CAP_Y, HERO_OUT + 0.9, 0.45, 0.55, 0.12], // VI into the dark
  [1.00, HERO_X, CAP_Y, HERO_OUT + 0.9, 0.45, 0.55, 0.12],
]);

const DIVIDE = { hero_base: [-0.38, 0.1], hero_drum_1: [-0.06, -0.08], hero_drum_2: [0.22, 0.12], hero_drum_3: [0.5, -0.15] };

// How each piece moves at progress p: returns [dx, dy, dz, rx, ry, rz].
function choreograph(part, p, out) {
  out.fill(0);
  const { name } = part;
  const add = (t, dx, dy, dz, rx = 0, ry = 0, rz = 0) => {
    out[0] += dx * t; out[1] += dy * t; out[2] += dz * t; out[3] += rx * t; out[4] += ry * t; out[5] += rz * t;
  };
  if (!name.startsWith('hero_')) {
    // II · the building swipes back into the dark as it burns
    add(seg(p, 0.2, 0.4), 0, -0.25, -2.4);
    return;
  }
  // II · drawn out of the colonnade: up off its seat, forward, down again
  const pull = seg(p, 0.08, 0.22);
  add(pull, 0, 0, HERO_OUT - HERO_Z);
  out[1] += Math.sin(Math.PI * pull) * 0.16;
  // IV · the column divides
  const t = seg(p, 0.42, 0.5);
  const isCap = name === 'hero_capital_core' || name.startsWith('hero_shard_');
  if (isCap) add(t, 0, CAP_UP, 0, 0, 0.35);
  else {
    const [dy, ry] = DIVIDE[name] || [0, 0];
    add(t, 0, dy, 0, 0, ry);
    add(seg(p, 0.5, 0.6), 0, -2.2, -2.6); // the rest falls away from the close-up
  }
  // V · the capital breaks while we look at it
  if (name.startsWith('hero_shard_')) {
    const b = seg(p, 0.565, 0.66);
    const tremor = seg(p, 0.54, 0.57) * (1 - b) * Math.sin(p * 900 + part.k * 3) * 0.0035;
    const [dx, dy, dz] = part.dir;
    add(b, dx * 0.19, dy * 0.12 - 0.05, dz * 0.19, part.spin[0], part.spin[1], part.spin[2]);
    out[0] += tremor; out[1] += tremor * 0.6;
  }
}

// ── Dust: slow motes in the light ───────────────────────
function makeDust(count) {
  const g = new BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 9;
    pos[i * 3 + 1] = Math.random() * 6;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 7 + 0.5;
    seed[i] = Math.random();
  }
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('seed', new BufferAttribute(seed, 1));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAmount: { value: 1 }, uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float seed;
      uniform float uTime;
      uniform float uScale;
      varying float vA;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.03 + seed * 0.05), 6.0);
        p.x += sin(uTime * 0.2 + seed * 40.0) * 0.25;
        p.z += cos(uTime * 0.17 + seed * 23.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uScale * (1.0 + seed * 2.0) / -mv.z;
        vA = 0.35 + 0.65 * sin(uTime * (0.5 + seed) + seed * 10.0) * 0.5 + 0.5;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAmount;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vA * uAmount * 0.5;
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.68) * a, a);
      }
    `,
  });
  const points = new Points(g, material);
  points.frustumCulled = false;
  return points;
}

export async function initScene(canvas, { reducedMotion = false, rich = true, withTemple = true, onProgress } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  // Sharp by default (up to 2x), never below 1.5x on high-density screens.
  const dprMax = Math.min(window.devicePixelRatio, 2);
  const dprMin = Math.min(dprMax, window.devicePixelRatio >= 2 ? 1.5 : 1);
  let dpr = dprMax;
  let slow = 0, fast = 0;
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // If the browser drops the GL context (iOS does under memory pressure),
  // fall back to the stills instead of an empty wall.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    document.documentElement.classList.add('no-webgl');
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

  // ── Temple scene ──────────────────────────────────────
  const tScene = new Scene();
  const tCam = new PerspectiveCamera(32, 1, 0.05, 80);
  const fog = new FogExp2(WALL.clone().multiplyScalar(1.4), 0.03);
  tScene.fog = fog;

  const hemi = new HemisphereLight(0xfff6ec, 0x3a0c09, 1.25);
  const key = new DirectionalLight(0xfff0dc, KEY);
  key.position.set(-5, 7, 3.5);
  key.target.position.set(0, 1.2, -1.6);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(rich ? 2048 : 1024);
  key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  const rim = new DirectionalLight(0xc4d0ff, 1.5);
  rim.position.set(4.5, 3.5, -5);
  tScene.add(hemi, key, key.target, rim);

  const dust = makeDust(rich ? 520 : 260);
  tScene.add(dust);

  const temple = new Group();
  tScene.add(temple);
  const parts = [];
  const building = []; // everything but the hero column
  const dissolve = { value: 0 };
  const still = { value: 0 }; // the hero column burns only at the very end (VI)
  const [templeGltf, tex] = withTemple
    ? await Promise.all([
      loader.loadAsync(TEMPLE_URL, (e) => { if (onProgress && e.total) onProgress(e.loaded / e.total); }),
      new TextureLoader().loadAsync(TEX_URL(rich)),
    ])
    : [null, null];
  if (tex) {
    tex.flipY = false;
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  templeGltf?.scene.updateMatrixWorld(true);
  let seed = 0;
  templeGltf?.scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.name; // node names come straight from the Blender assembly
    const { geometry, centre } = bake(o, S);
    const hero = name.startsWith('hero_');
    // Built pieces (the lengthened middle, roof, copings, floor, cella) carry no UVs: veined marble.
    const plain = ['main_marble', 'back_marble', 'cella', 'floor', 'side_architrave', 'mid_podium', 'mid_upper', 'roof', 'coping_front', 'coping_back'];
    const textured = !plain.includes(name);
    const boxy = ['cella', 'floor', 'side_architrave', 'mid_podium', 'coping_front', 'coping_back'].includes(name);
    const mat = templeStone({
      map: textured ? tex : null, seed: (seed += 3.7), flat: boxy, veins: !textured,
      double: name.startsWith('hero_shard_') || name === 'hero_capital_core', dissolve: hero ? still : dissolve,
    });
    if (name === 'side_column') {
      // The colonnade down both long sides: one column, instanced.
      const ys = [];
      for (let k = 1; k <= 8; k++) ys.push(-0.0577 + k * 0.0728222); // eight bays between the porticoes
      const im = new InstancedMesh(geometry, mat, ys.length * 2);
      const d = new Object3D();
      let i = 0;
      for (const x of [-0.1732, 0.1732]) for (const y of ys) {
        d.position.set(x * S, centre.y, -y * S);
        d.updateMatrix();
        im.setMatrixAt(i++, d.matrix);
      }
      im.castShadow = im.receiveShadow = true;
      temple.add(im);
      building.push(im);
      parts.push({ name, mesh: im, rest: new Vector3(), instanced: true });
      return;
    }
    const mesh = new Mesh(geometry, mat);
    mesh.position.copy(centre);
    mesh.castShadow = mesh.receiveShadow = true;
    temple.add(mesh);
    const part = { name, mesh, rest: centre.clone() };
    if (!hero) building.push(mesh);
    parts.push(part);
  });
  if (withTemple && !parts.length) throw new Error('No temple parts');
  // Shards fly out from the middle of the capital, each with its own tumble.
  const capCentre = new Vector3();
  const shards = parts.filter((q) => q.name.startsWith('hero_shard_'));
  shards.forEach((q) => capCentre.add(q.rest));
  if (shards.length) capCentre.divideScalar(shards.length);
  shards.forEach((q, k) => {
    const d = q.rest.clone().sub(capCentre);
    d.y = Math.max(d.y, 0) * 2 + 0.25;
    d.normalize();
    q.k = k;
    q.dir = [d.x, d.y, d.z];
    const r = (n) => Math.sin(k * 12.9898 + n * 78.233) * 0.5;
    q.spin = [r(1) * 0.9, r(2) * 1.2, r(3) * 0.9];
  });

  // ── Bust scene ────────────────────────────────────────
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  const pivot = new Group();
  scene.add(pivot);
  const uniforms = {
    uMarble: { value: marbleMatcap() },
    // The bust shader writes raw (unmanaged) colour, so the wall is given in sRGB.
    uAir: { value: new Vector3(0x4a / 255, 0x15 / 255, 0x12 / 255) },
    uLight: { value: 0 },
  };
  const bustMaterial = new ShaderMaterial({ uniforms, vertexShader: bustVertex, fragmentShader: bustFragment, side: DoubleSide, transparent: true });
  let bustReady = false;
  // The bust is only needed from the second half of the prologue: load it after the temple.
  const idle = () => new Promise((r) => ('requestIdleCallback' in window ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 300)));
  const bustLoad = idle().then(() => loader.loadAsync(BUST_URL)).then((gltf) => {
    gltf.scene.updateMatrixWorld(true);
    let source = null;
    gltf.scene.traverse((o) => { if (o.isMesh && !source) source = o; });
    if (!source) throw new Error('No mesh in bust model');
    pivot.add(new Mesh(bakeBust(source), bustMaterial));
    // Compile the shader and upload the mesh now, offscreen, so its first
    // appearance mid-scroll does not stall a frame.
    const warm = new WebGLRenderTarget(1, 1);
    renderer.setRenderTarget(warm);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    warm.dispose();
    renderer.compile(scene, camera); // the on-screen variant too
    bustReady = true;
  });

  // ── Sizing ────────────────────────────────────────────
  let halfW = 1;
  let boxW = 0, boxH = 0;
  let fitSin = 0.27; // sin of half the narrower field of view (temple camera)
  function resize(force) {
    // Size from the canvas's real on-screen box: on phones the address bar
    // changes innerHeight without resizing the fixed canvas.
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    if (!force && w === boxW && h === boxH) return;
    boxW = w; boxH = h;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = tCam.aspect = aspect;
    const tanHalf = Math.tan(MathUtils.degToRad(FOV / 2));
    camera.position.z = Math.max(7, 3.1 / (2 * tanHalf * aspect));
    camera.updateProjectionMatrix();
    halfW = tanHalf * camera.position.z * aspect;
    const vHalf = MathUtils.degToRad(tCam.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    fitSin = Math.sin(Math.min(vHalf, hHalf));
    tCam.updateProjectionMatrix();
    dust.material.uniforms.uScale.value = h * renderer.getPixelRatio() * 0.012;
  }
  resize(true);
  new ResizeObserver(() => resize()).observe(canvas);

  // ── Pointer ───────────────────────────────────────────
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    stage.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    stage.pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });

  // ── Turning the bust by hand (last room only) ─────────
  // Horizontal drags spin it around its vertical axis; it keeps turning a
  // little after release, and nothing else (height, tilt) responds.
  const spin = { angle: 0, vel: 0, drag: null };
  const cursorEl = document.querySelector('.cursor');
  const headPx = new Vector3();
  const overBust = (x, y) => {
    if (stage.room !== 'contact' || !bustReady) return false;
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

  // ── Loop ──────────────────────────────────────────────
  const cur = { p: stage.p, x: stage.x, y: stage.y, rotY: stage.rotY, rotX: stage.rotX, scale: stage.scale, px: 0, py: 0, float: 1 };
  const off = new Array(6);
  const camTarget = new Vector3();
  let prev = performance.now();
  let time = 0;
  let perfFrames = 0;
  let perfTime = 0;

  function updateTemple(p) {
    for (const part of parts) {
      if (part.instanced) {
        choreograph(part, p, off);
        part.mesh.position.set(off[0], off[1], off[2]);
        continue;
      }
      choreograph(part, p, off);
      part.mesh.position.set(part.rest.x + off[0], part.rest.y + off[1], part.rest.z + off[2]);
      part.mesh.rotation.set(off[3], off[4], off[5]);
    }
    // II · the royal vanish: the building burns away in gold, back to front
    const burn = clamp01((p - 0.165) / 0.2); // linear: the burn front advances at an even pace
    dissolve.value = burn;
    // VI · the broken capital goes the same way, in gold, before the bust rises
    // (its burn values sit low, so the useful range of uDissolve is 0.42..0.74)
    still.value = p < 0.64 ? 0 : 0.42 + 0.32 * seg(p, 0.64, 0.71);
    for (const m of building) {
      m.visible = burn < 0.999;
      m.castShadow = burn < 0.35;
    }
    const [tx, ty, tz, r, yaw, pitch] = CAMERA(p);
    const dist = r / fitSin;
    camTarget.set(tx, ty, tz);
    tCam.position.set(tx + dist * Math.sin(yaw) * Math.cos(pitch), ty + dist * Math.sin(pitch), tz + dist * Math.cos(yaw) * Math.cos(pitch));
    tCam.lookAt(camTarget);
    // Thicker air for close-ups so the background recedes; then the column
    // withdraws into it entirely (VI).
    const close = seg(p, 0.28, 0.36) * 0.06 + seg(p, 0.52, 0.6) * 0.05;
    const away = seg(p, 0.64, 0.73);
    // Scaled by the framing distance so narrow (portrait) screens are not foggier.
    fog.density = (0.03 + close + away * away * 1.2) * (fitSin / 0.276);
    key.intensity = KEY * (1 - away * 0.7);
    // Gold motes thicken while the building burns.
    dust.material.uniforms.uAmount.value = (1 + Math.sin(Math.PI * burn) * 2.2) * (1 - away);
  }

  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min((now - prev) / 1000, 0.1);
    prev = now;
    time += dt;

    // Scroll progress, lightly smoothed so wheel steps never read as jumps.
    cur.p += (stage.p - cur.p) * (reducedMotion ? 1 : 1 - Math.pow(0.0025, dt));
    if (Math.abs(stage.p - cur.p) < 1e-5) cur.p = stage.p;
    const p = cur.p;

    // Ease toward the scroll-driven bust targets, plus subtle pointer parallax.
    const ease = reducedMotion ? 1 : 1 - Math.pow(0.001, dt);
    const pe = 1 - Math.pow(0.02, dt);
    cur.x += (stage.x + stage.introX - cur.x) * ease;
    cur.y += (stage.y + stage.introY - cur.y) * ease;
    cur.rotY += (stage.rotY - cur.rotY) * ease;
    cur.rotX += (stage.rotX - cur.rotX) * ease;
    cur.scale += (stage.scale - cur.scale) * ease;
    const still = stage.room === 'contact' || reducedMotion;
    cur.px += ((still ? 0 : stage.pointer.x) - cur.px) * pe;
    cur.py += ((still ? 0 : stage.pointer.y) - cur.py) * pe;
    cur.float += ((still ? 0 : 1) - cur.float) * pe;

    if (!spin.drag) {
      if (stage.room === 'contact') {
        spin.vel *= Math.pow(0.04, dt); // inertia after a flick
        spin.angle += spin.vel * dt;
      } else {
        spin.vel = 0;
        spin.angle = Math.atan2(Math.sin(spin.angle), Math.cos(spin.angle)) * Math.pow(0.02, dt);
      }
    }

    renderer.clear();

    // Temple: only while it can still be seen.
    const templeOn = withTemple && p < 0.745 && !stage.staticIntro;
    if (templeOn) {
      dust.material.uniforms.uTime.value = time;
      updateTemple(p);
      renderer.render(tScene, tCam);
    }

    // Bust: rises out of the atmosphere after the temple has gone.
    const reveal = stage.staticIntro ? stage.bustOn : seg(p, 0.71, 0.8);
    if (bustReady && reveal > 0.001) {
      uniforms.uLight.value = reveal;
      const idleFloat = Math.sin(time * 0.8) * 0.03 * cur.float;
      pivot.position.set(cur.x * halfW, cur.y + idleFloat - (1 - reveal) * 0.9, 0);
      const eyeLevel = Math.atan2(pivot.position.y, camera.position.z);
      pivot.rotation.set(cur.rotX + eyeLevel + cur.py * 0.12, cur.rotY + cur.px * 0.3 + spin.angle + (1 - reveal) * 0.9, 0);
      pivot.scale.setScalar(cur.scale * (0.94 + 0.06 * reveal));
      renderer.clearDepth();
      renderer.render(scene, camera);
    }

    // Adaptive quality: two slow seconds (under ~45 fps) step the resolution
    // down a little; five smooth seconds step it back up.
    perfFrames++;
    perfTime += dt;
    if (perfTime >= 1) {
      const avg = perfTime / perfFrames;
      if (!document.hidden) {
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

  bustLoad.catch((err) => console.warn('Bust unavailable:', err));
  return { renderer, bustLoad };
}
