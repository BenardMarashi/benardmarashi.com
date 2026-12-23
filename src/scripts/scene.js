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
  BufferGeometry, BufferAttribute, DoubleSide, FrontSide, Vector3, Matrix3, MathUtils, Color,
  DirectionalLight, HemisphereLight, FogExp2, ACESFilmicToneMapping,
  PCFShadowMap, Points, AdditiveBlending,
  PMREMGenerator, Box3, AnimationMixer, LoopOnce,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { stage } from './stage.js';
import { marbleMatcap } from './matcaps.js';

const BUST_URL = '/models/head.glb';
// Room I shows the king and queen, room II the board with the mating move,
// rooms III and IV the bust. Each model loads when its room comes near.
const PAIR_URL = '/models/king-queen.glb';
const BOARD_URL = '/models/chess.glb';
const TEMPLE_URL = '/models/temple.glb';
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
  // Two octaves: enough for broad masks and warps, at half the cost.
  float fbm2(vec3 p) { return 0.56 * noise(p) + 0.28 * noise(p * 2.03) + 0.08; }
`;

// ── The bust: matcap marble (unchanged look), no gold ───
const bustVertex = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vObj;
  varying vec3 vNoise;
  ${NOISE}
  void main() {
    vObj = position;
    // The broad marble noise changes slowly over the dense mesh, so it is worked out
    // per vertex; the thin veins cut from it are still drawn per pixel.
    vNoise = vec3(fbm(position * 1.3), fbm(position * 2.6 + 7.0), fbm(position * 3.5 + 1.7));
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
  varying vec3 vNoise;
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
    float vv = abs(sin(vObj.x * 1.4 + vObj.y * 2.2 + vObj.z * 0.7 + vNoise.x * 9.0));
    float breakUp = smoothstep(0.35, 0.65, vNoise.y);
    float vein = (1.0 - smoothstep(0.0, 0.035, vv)) * breakUp;
    float halo = (1.0 - smoothstep(0.0, 0.35, vv)) * breakUp;
    float cloud = vNoise.z;
    marble = mix(marble, marble * vec3(0.66, 0.67, 0.7), vein * 0.4 + halo * 0.1);
    marble *= 0.93 + 0.1 * cloud + 0.03 * noise(vObj * 22.0);

    // Emerging from the atmosphere: lower parts clear last, like light rising.
    float k = clamp(uLight * 1.6 - (0.6 - vObj.y * 0.25) * 0.6, 0.0, 1.0);
    gl_FragColor = vec4(mix(uAir, marble, k), 1.0);
  }
`;

// ── The temple: physically lit marble with the same veining ──
function templeMarble(seed, flat = false) {
  const m = new MeshStandardMaterial({ color: 0xf4efe7, roughness: 0.5, metalness: 0, flatShading: flat });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSeed = { value: seed };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj;\nuniform float uSeed;\n${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 q = vObj + uSeed;
        float f = fbm(q * 1.3);
        float vv = abs(sin(q.x * 1.4 + q.y * 2.2 + q.z * 0.7 + f * 9.0));
        float breakUp = smoothstep(0.35, 0.65, fbm(q * 2.6 + 7.0));
        float vein = (1.0 - smoothstep(0.0, 0.035, vv)) * breakUp;
        float halo = (1.0 - smoothstep(0.0, 0.35, vv)) * breakUp;
        float cloud = fbm(q * 3.5 + 1.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.66, 0.69), vein * 0.42 + halo * 0.1);
        diffuseColor.rgb *= 0.92 + 0.1 * cloud + 0.03 * noise(q * 22.0);`,
      );
  };
  m.customProgramCacheKey = () => (flat ? 'templeMarbleFlat' : 'templeMarble');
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

// World layout (temple scaled ×10: 4.1 wide, 3.8 tall, front facing +Z).
// The hero column stands at x 0, z 0.88. The damaged stone is in the cella
// wall right behind it. Where the stone comes to rest for inspection:
const STONE_AT = new Vector3(1.15, 1.5, 1.7);

// [p, targetX, targetY, targetZ, radius to frame, yaw, pitch]
const CAMERA = track([
  [0.00, 0, 1.85, 0, 2.55, 0.45, 0.03],  // I    the temple, whole
  [0.05, 0, 1.85, 0, 2.45, 0.32, 0.05],
  [0.16, 0, 2.5, 0, 3.6, 0.5, 0.2],      // II   layers lift away
  [0.30, 0, 2.1, -0.2, 4.6, 0.62, 0.26], //      the exploded structure
  [0.36, 0, 1.55, 0.88, 1.35, 0.38, 0.07], // III the column
  [0.40, 0, 2.22, 0.88, 0.42, 0.18, 0.1],  //     capital and acanthus
  [0.43, 0, 1.35, 0.88, 0.5, -0.1, 0.02],  //     fluting
  [0.455, 0, 0.82, 0.88, 0.48, -0.22, 0.14], //   base
  [0.52, 0, 1.62, 0.88, 1.75, -0.08, 0.05],  // IV the column, separated
  [0.60, STONE_AT.x, STONE_AT.y, STONE_AT.z, 0.72, 0.3, 0.08], // V the damaged stone
  [0.66, STONE_AT.x, STONE_AT.y, STONE_AT.z, 0.5, 0.48, 0.12],
  [0.76, STONE_AT.x, STONE_AT.y, STONE_AT.z + 0.9, 0.45, 0.55, 0.1], // VI into the dark
  [1.00, STONE_AT.x, STONE_AT.y, STONE_AT.z + 0.9, 0.45, 0.55, 0.1],
]);

// How each piece moves at progress p: returns [dx, dy, dz, rx, ry, rz].
function choreograph(part, p, out) {
  out.fill(0);
  const { name, rest } = part;
  const add = (t, dx, dy, dz, rx = 0, ry = 0, rz = 0) => {
    out[0] += dx * t; out[1] += dy * t; out[2] += dz * t; out[3] += rx * t; out[4] += ry * t; out[5] += rz * t;
  };
  const sx = Math.sign(rest.x) || 1;

  // II · controlled deconstruction, top to bottom
  if (name === 'roof') add(seg(p, 0.05, 0.12), 0, 2.6, -0.6, -0.12);
  else if (name === 'cornice') add(seg(p, 0.08, 0.15), 0, 1.9, 0.5);
  else if (name === 'entablature') add(seg(p, 0.1, 0.18), 0, 1.2, 0);
  else if (name.startsWith('column_f')) {
    const d = Math.abs(rest.x) > 1 ? 0.012 : 0;
    add(seg(p, 0.15 + d, 0.24 + d), sx * (1.1 + Math.abs(rest.x) * 1.1), 0.1, 0.2, 0, sx * 0.25);
  } else if (name.startsWith('column_b')) add(seg(p, 0.17, 0.26), rest.x * 0.7, 0.1, -1.4);
  else if (name.startsWith('wall_') || name === 'damaged_stone') {
    const [r, k] = part.cell;
    const d = (r * 3 + k) * 0.007;
    add(seg(p, 0.2 + d, 0.29 + d), (k - 1) * 0.7, (r - 1.5) * 0.4, -1.9);
  } else if (name === 'podium') add(seg(p, 0.24, 0.32), 0, -1.3, -0.3);
  if (name === 'podium') add(seg(p, 0.5, 0.6), 0, -2, 0); // out of the close-ups

  // IV · the column comes apart: capital, shaft drums, base
  if (name.startsWith('hero_')) {
    const t = seg(p, 0.44, 0.51);
    if (name === 'hero_capital') add(t, 0, 0.75, 0, 0, 0.3);
    else if (name === 'hero_drum_3') add(t, 0, 0.45, 0, 0, -0.2);
    else if (name === 'hero_drum_2') add(t, 0, 0.2, 0, 0, 0.15);
    else if (name === 'hero_drum_1') add(t, 0, -0.02, 0, 0, -0.08);
    else if (name === 'hero_base') add(t, 0, -0.35, 0, 0, -0.1);
  }

  // V · the damaged stone is drawn out; everything else recedes
  if (name === 'damaged_stone') {
    const t = seg(p, 0.52, 0.62);
    // from its exploded slot to the inspection point, along a gentle arc
    const fx = rest.x + out[0], fy = rest.y + out[1], fz = rest.z + out[2];
    out[0] += (STONE_AT.x - fx) * t;
    out[1] += (STONE_AT.y - fy) * t + Math.sin(Math.PI * t) * 0.25;
    out[2] += (STONE_AT.z - fz) * t;
    add(t, 0, 0, 0, 0.1, -0.75, 0.04);
  } else {
    add(seg(p, 0.52, 0.64), -0.8, -0.2, -3.2);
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
  // Drawn finer than the screen itself on ordinary displays (up to 2x), so edges and veins
  // stay crisp; steps down if the device cannot keep up, never below 1.5x on high-density screens.
  const dprMax = Math.min(rich ? window.devicePixelRatio * 1.5 : window.devicePixelRatio, 2);
  const dprMin = Math.min(dprMax, window.devicePixelRatio >= 2 ? 1.5 : 1);
  let dpr = dprMax, dprCeiling = dprMax;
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

  // Compile an exhibit's shaders in the background and send its mesh and textures to the GPU
  // before its room arrives, so its first appearance does not stall a frame.
  async function warmUp(target, group) {
    group.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.map) renderer.initTexture(m.map); });
    await renderer.compileAsync(target, camera);
    const was = group.visible;
    group.visible = true;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    renderer.render(target, camera);
    renderer.setScissorTest(false);
    group.visible = was;
    drawn = ''; // redraw the real picture
  }
  let drawn = '';

  // ── Temple scene ──────────────────────────────────────
  const tScene = new Scene();
  const tCam = new PerspectiveCamera(32, 1, 0.05, 80);
  const fog = new FogExp2(WALL.clone().multiplyScalar(1.4), 0.03);
  tScene.fog = fog;

  const hemi = new HemisphereLight(0xfff6ec, 0x3a0c09, 1.25);
  const key = new DirectionalLight(0xfff0dc, KEY);
  key.position.set(-4.5, 6, 4);
  key.target.position.set(0, 1.6, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(rich ? 2048 : 1024);
  key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 22 });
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
  const templeGltf = withTemple
    ? await loader.loadAsync(TEMPLE_URL, (e) => { if (onProgress && e.total) onProgress(e.loaded / e.total); })
    : null;
  templeGltf?.scene.updateMatrixWorld(true);
  let seed = 0;
  templeGltf?.scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.name; // node names come straight from the Blender assembly
    const { geometry, centre } = bake(o, 10);
    // The source roof floats 3.3 mm (model units) above the entablature; seat it.
    if (name === 'roof') centre.y -= 0.0033 * 10;
    // Boxy pieces read cleaner with flat facets than with decimated smooth normals.
    const flat = name === 'podium' || name === 'roof' || name.startsWith('wall_');
    const mesh = new Mesh(geometry, templeMarble((seed += 3.7), flat));
    mesh.position.copy(centre);
    mesh.castShadow = mesh.receiveShadow = true;
    temple.add(mesh);
    const part = { name, mesh, rest: centre.clone() };
    const m = /^wall_(\d)(\d)$/.exec(name);
    if (m) part.cell = [+m[1], +m[2]];
    if (name === 'damaged_stone') part.cell = [1, 1];
    parts.push(part);
  });
  if (withTemple && !parts.length) throw new Error('No temple parts');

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
  const bustMaterial = new ShaderMaterial({ uniforms, vertexShader: bustVertex, fragmentShader: bustFragment, side: DoubleSide });
  let bustReady = false;
  // The bust is only needed from room III: it loads when that room comes near.
  let wantBust;
  const bustWanted = new Promise((r) => { wantBust = r; });
  const bustLoad = bustWanted.then(() => loader.loadAsync(BUST_URL)).then((gltf) => {
    gltf.scene.updateMatrixWorld(true);
    let source = null;
    gltf.scene.traverse((o) => { if (o.isMesh && !source) source = o; });
    if (!source) throw new Error('No mesh in bust model');
    pivot.add(new Mesh(bakeBust(source), bustMaterial));
    return warmUp(scene, pivot);
  }).then(() => { bustReady = true; });

  // ── Chess exhibits: lit marble, same camera as the bust ──
  const cScene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  cScene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cScene.environmentIntensity = 0.55;
  pmrem.dispose();
  const cKey = new DirectionalLight(0xffe9d2, 2.6);
  cKey.castShadow = rich;
  cKey.shadow.mapSize.setScalar(rich ? 2048 : 1024);
  Object.assign(cKey.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 20 });
  cKey.shadow.bias = -0.0004;
  cKey.shadow.normalBias = 0.02;
  cScene.add(cKey, cKey.target);

  // The king and queen are shown large, larger than their texture's detail allows:
  // its marble stays as the base colour, and the veins are drawn in the shader at
  // screen resolution, fixed to the pieces so they turn with them.
  function crispMarble(m, group) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uToLocal = { value: group.matrixWorld.clone().invert() };
      group.userData.toLocal = sh.uniforms.uToLocal;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uToLocal;\nvarying vec3 vLoc;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLoc = (uToLocal * modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vLoc;\n${NOISE}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 q = vLoc * 1.15;
          // the scan's own colour, softened, so its blur reads as depth not smear
          diffuseColor.rgb = mix(vec3(0.93, 0.9, 0.86), diffuseColor.rgb, 0.4);
          float f = fbm(q * 1.3);
          float vv = abs(sin(q.x * 1.4 + q.y * 2.2 + q.z * 0.7 + f * 9.0));
          float breakUp = smoothstep(0.3, 0.6, fbm2(q * 2.6 + 7.0));
          float aa = fwidth(vv) * 1.2;
          float vein = (1.0 - smoothstep(0.0, 0.03 + aa, vv)) * breakUp;
          float halo = (1.0 - smoothstep(0.0, 0.28, vv)) * breakUp;
          float v2 = abs(sin(q.y * 3.1 - q.x * 1.7 + q.z * 1.3 + fbm2(q * 2.1 + 3.0) * 7.0));
          float fine = (1.0 - smoothstep(0.0, 0.018 + fwidth(v2), v2)) * smoothstep(0.45, 0.7, fbm2(q * 3.3 + 11.0));
          vec3 veinCol = vec3(0.46, 0.36, 0.31);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.88, 0.85, 0.82), halo * 0.35);
          diffuseColor.rgb = mix(diffuseColor.rgb, veinCol, vein * 0.75 + fine * 0.45);
          diffuseColor.rgb *= 0.95 + 0.07 * fbm2(q * 5.0 + 1.7) + 0.025 * noise(q * 40.0);
        }`);
    };
    m.customProgramCacheKey = () => 'crispMarble';
    m.needsUpdate = true;
  }

  // Each exhibit: an outer group placed like the bust, an inner model centred on it.
  // `side` is where it stands and where it glides in from and out to: +1 right, -1 left.
  const exhibits = {
    pair: { url: PAIR_URL, size: 2.5, by: 'height', group: new Group(), ready: false, side: 1 },
    board: { url: BOARD_URL, size: 3.3, by: 'width', group: new Group(), ready: false, side: -1, tilt: 0.62 },
  };
  let mixer = null, mate = null, matePlayed = false, mateDelay = 0;
  function loadExhibit(name) {
    const ex = exhibits[name];
    if (ex.loading) return ex.loading;
    ex.loading = loader.loadAsync(ex.url).then(async (gltf) => {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const box = new Box3().setFromObject(model);
      const size = box.getSize(new Vector3());
      const centre = box.getCenter(new Vector3());
      const k = ex.size / (ex.by === 'width' ? Math.max(size.x, size.z) : size.y);
      ex.group.visible = false;
      // The king and queen are the board's own pieces, in the board's carved marble.
      {
        const inner = new Group();
        inner.scale.setScalar(k);
        model.position.sub(centre);
        inner.add(model);
        ex.group.add(inner);
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = rich && [].concat(o.material)[0].name.startsWith('P'); // the pieces, not the board
          o.receiveShadow = rich;
          // Keep the carving crisp where the surface turns away from the camera.
          for (const m of [].concat(o.material)) {
            if (m.map) m.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
            if (name === 'pair') { crispMarble(m, ex.group); m.side = FrontSide; } // closed solids: no hidden insides to shade
          }
        });
      }
      cScene.add(ex.group);
      if (name === 'board' && gltf.animations[0]) {
        mixer = new AnimationMixer(model);
        mate = mixer.clipAction(gltf.animations[0]);
        mate.setLoop(LoopOnce, 1);
        mate.clampWhenFinished = true;
      }
      await warmUp(cScene, ex.group);
      ex.ready = true;
    });
    ex.loading.catch((err) => console.warn(`${name} unavailable:`, err));
    return ex.loading;
  }
  // Room I's pair first; it is small and the page opens on it.
  loadExhibit('pair');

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

  // ── Turning the bust by hand (every room) ─────────────
  // Horizontal drags spin it around its vertical axis; it keeps turning a
  // little after release, and nothing else (height, tilt) responds.
  const spin = { angle: 0, vel: 0, drag: null };
  const cursorEl = document.querySelector('.cursor');
  const headPx = new Vector3();
  const overBust = (x, y) => {
    if (!bustReady || stage.show !== 'bust' || parseFloat((canvas.closest('.stage') || canvas).style.opacity || '1') < 0.5) return false; // hidden while text passes
    const r = canvas.getBoundingClientRect();
    headPx.setFromMatrixPosition(pivot.matrixWorld).project(camera);
    const cx = r.left + (headPx.x * 0.5 + 0.5) * r.width;
    const cy = r.top + (0.5 - headPx.y * 0.5) * r.height;
    const unit = r.height / (2 * Math.tan(MathUtils.degToRad(FOV / 2)) * camera.position.z);
    const rx = 1.25 * cur.scale * unit, ry = 1.45 * cur.scale * unit;
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  };
  window.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.target.closest('a, button, input, textarea, h1, h2, h3, p, li, .placard') || !overBust(e.clientX, e.clientY)) return;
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
  let lastShow = stage.show;
  const slot = (name, side, ready) => ({ name, side, ready, t: 0, w: 0, home: { x: stage.x, y: stage.y, rotX: 0, rotY: 0, scale: stage.scale } });
  const slots = {
    pair: slot('pair', 1, () => exhibits.pair.ready),
    board: slot('board', -1, () => exhibits.board.ready),
    bust: slot('bust', 1, () => bustReady),
  };
  const cur = { p: stage.p, x: stage.x, y: stage.y, rotY: stage.rotY, rotX: stage.rotX, scale: stage.scale, px: 0, py: 0, float: 1 };
  const off = new Array(6);
  const camTarget = new Vector3();
  let prev = performance.now();
  let time = 0;
  let perfFrames = 0;
  let perfTime = 0;

  function updateTemple(p) {
    for (const part of parts) {
      choreograph(part, p, off);
      part.mesh.position.set(part.rest.x + off[0], part.rest.y + off[1], part.rest.z + off[2]);
      part.mesh.rotation.set(off[3], off[4], off[5]);
    }
    const [tx, ty, tz, r, yaw, pitch] = CAMERA(p);
    const dist = r / fitSin;
    camTarget.set(tx, ty, tz);
    tCam.position.set(tx + dist * Math.sin(yaw) * Math.cos(pitch), ty + dist * Math.sin(pitch), tz + dist * Math.cos(yaw) * Math.cos(pitch));
    tCam.lookAt(camTarget);
    // VI · the temple withdraws into the atmosphere; the light goes with it.
    // Thicker air for close-ups so the background recedes; then the temple
    // withdraws into it entirely (VI).
    const close = seg(p, 0.3, 0.38) * 0.07 + seg(p, 0.52, 0.6) * 0.06;
    const away = seg(p, 0.64, 0.73);
    // Scaled by the framing distance so narrow (portrait) screens are not foggier.
    fog.density = (0.035 + close + away * away * 1.2) * (fitSin / 0.276);
    key.intensity = KEY * (1 - away * 0.7);
    dust.material.uniforms.uAmount.value = 1 - away;
  }

  function draw(templeOn, bustOn, chessOn) {
    if (!templeOn) renderer.clear();
    if (bustOn) { renderer.clearDepth(); renderer.render(scene, camera); }
    if (chessOn) { renderer.clearDepth(); renderer.render(cScene, camera); }
  }
  // Development only: milliseconds of real GPU work per frame for what is on screen.
  if (import.meta.env.DEV) {
    window.__bench = (n = 20) => {
      const gl = renderer.getContext(), px = new Uint8Array(4);
      const run = () => { draw(false, bustReady && slots.bust.t > 0, exhibits.pair.group.visible || exhibits.board.group.visible); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      run();
      const t = performance.now();
      for (let i = 0; i < n; i++) run();
      return { ms: +((performance.now() - t) / n).toFixed(1), dpr: renderer.getPixelRatio(), triangles: renderer.info.render.triangles };
    };
    window.__dpr = (v) => { dpr = v; renderer.setPixelRatio(v); resize(true); };
  }

  renderer.setAnimationLoop(() => {
    const now = performance.now();
    // A covered window is held to one frame a second by the browser; that is not a slow device.
    if (now - prev > 500) perfFrames = perfTime = slow = 0;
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
    const still = stage.room === 'contact' || reducedMotion || !!spin.drag;
    cur.px += ((still ? 0 : stage.pointer.x) - cur.px) * pe;
    cur.py += ((still ? 0 : stage.pointer.y) - cur.py) * pe;
    cur.float += ((still ? 0 : 1) - cur.float) * pe;

    if (!spin.drag) {
      // The visitor's turn stays where they left it, in every room.
      spin.vel *= Math.pow(0.04, dt); // inertia after a flick
      spin.angle += spin.vel * dt;
    }

    // Temple: only while it can still be seen.
    const templeOn = withTemple && p < 0.745 && !stage.staticIntro;
    if (templeOn) {
      renderer.clear();
      dust.material.uniforms.uTime.value = time;
      updateTemple(p);
      renderer.render(tScene, tCam);
    }

    // Lazy loading, one room ahead: the board as room II nears, the bust as room III nears.
    if (stage.want.board || stage.show === 'board') loadExhibit('board');
    if (stage.want.bust || stage.show === 'bust') wantBust();

    // Room changes: the outgoing exhibit glides off to its side of the screen,
    // then the next one glides in from its own side and settles. No fading.
    if (stage.show !== lastShow) {
      // The new exhibit starts from its room's pose; it does not drift across.
      cur.x = stage.x + stage.introX; cur.y = stage.y + stage.introY;
      cur.rotX = stage.rotX; cur.rotY = stage.rotY; cur.scale = stage.scale;
      lastShow = stage.show;
    }
    const outgoing = Object.values(slots).some((sl) => sl.name !== stage.show && sl.t > 0.42);
    for (const sl of Object.values(slots)) {
      const shown = sl.name === stage.show && sl.ready();
      if (shown) {
        if (!outgoing) sl.t = Math.min(1, sl.t + dt / (reducedMotion ? 0.01 : 1.15));
        Object.assign(sl.home, { x: cur.x, y: cur.y, rotX: cur.rotX, rotY: cur.rotY, scale: cur.scale });
      } else {
        sl.t = Math.max(0, sl.t - dt / (reducedMotion ? 0.01 : 0.8));
      }
      sl.w = 1 - Math.pow(1 - sl.t, 3); // eases out on arrival, eases in on departure
    }
    const slide = (sl) => sl.side * (1 - sl.w) * (halfW * 1.25 + 2.2);

    // Bust (rooms III and IV).
    const bs = slots.bust;
    if (bustReady && bs.t > 0) {
      uniforms.uLight.value = 1;
      const h = bs.home;
      const idleFloat = Math.sin(time * 0.8) * 0.03 * cur.float;
      pivot.position.set(h.x * halfW + slide(bs), h.y + idleFloat, 0);
      const eyeLevel = Math.atan2(pivot.position.y, camera.position.z);
      pivot.rotation.set(h.rotX + eyeLevel + cur.py * 0.12, h.rotY + cur.px * 0.3 + spin.angle + bs.side * (1 - bs.w) * 0.7, 0);
      pivot.scale.setScalar(h.scale);
    }

    // King and queen (room I), the board and its mating move (room II).
    let chessOn = false;
    for (const name in exhibits) {
      const ex = exhibits[name];
      const sl = slots[name];
      ex.group.visible = ex.ready && sl.t > 0;
      if (!ex.group.visible) continue;
      chessOn = true;
      const h = sl.home;
      const idleFloat = name === 'pair' ? Math.sin(time * 0.8) * 0.03 * cur.float : 0;
      ex.group.position.set(h.x * halfW + slide(sl), h.y + idleFloat, 0);
      ex.group.scale.setScalar(h.scale);
      const turn = sl.side * (1 - sl.w) * 0.7;
      if (name === 'board') ex.group.rotation.set(ex.tilt + cur.py * 0.04, cur.px * 0.1 + 0.12 + turn, 0);
      else ex.group.rotation.set(h.rotX + cur.py * 0.08, h.rotY * 0.5 + cur.px * 0.25 + turn, 0);
      if (ex.group.userData.toLocal) { ex.group.updateMatrixWorld(); ex.group.userData.toLocal.value.copy(ex.group.matrixWorld).invert(); }
    }
    let mateOn = false;
    // The mate plays once the board has settled in room II; it resets after the board has left.
    if (mate) {
      const sl = slots.board;
      if (stage.show === 'board' && sl.t >= 1 && !matePlayed) {
        mateDelay += dt;
        if (reducedMotion) { mate.reset().play(); mixer.setTime(mate.getClip().duration); matePlayed = true; }
        else if (mateDelay > 0.3) { mate.reset().play(); matePlayed = true; }
      }
      if (stage.show !== 'board' && sl.t === 0 && matePlayed) { mate.stop(); mixer.update(0); matePlayed = false; mateDelay = 0; }
      if (!reducedMotion && exhibits.board.group.visible) mixer.update(dt);
      mateOn = exhibits.board.group.visible;
    }
    if (chessOn) {
      const g = (exhibits.board.group.visible ? exhibits.board : exhibits.pair).group;
      cKey.position.set(g.position.x - 3.5, g.position.y + 5.5, 4.5);
      cKey.target.position.copy(g.position);
      // The large pieces want deeper shadow to show their turning; the board wants even light.
      const solo = g === exhibits.pair.group;
      cScene.environmentIntensity = solo ? 0.3 : 0.55;
      cKey.intensity = solo ? 3.1 : 2.6;
    }
    // Draw only when something has moved: a settled board or a still bust costs nothing.
    const bustOn = bustReady && bs.t > 0;
    let now3d = `${boxW},${boxH},${dpr},${mateOn ? mate.time : ''}`;
    for (const g of [bustOn && pivot, exhibits.pair.group.visible && exhibits.pair.group, exhibits.board.group.visible && exhibits.board.group]) {
      now3d += g ? `|${[g.position.x, g.position.y, g.rotation.x, g.rotation.y, g.scale.x].map((v) => v.toFixed(4))}` : '|';
    }
    if (templeOn || now3d !== drawn) {
      drawn = now3d;
      draw(templeOn, bustOn, chessOn);
    }

    // Adaptive quality: two slow seconds (under ~45 fps) step the resolution
    // down a little; five smooth seconds step it part of the way back, never to a
    // level that has already proved too slow, so it settles instead of see-sawing.
    perfFrames++;
    perfTime += dt;
    if (perfTime >= 1) {
      const avg = perfTime / perfFrames;
      if (!document.hidden) {
        slow = avg > 1 / 45 ? slow + 1 : 0;
        fast = avg < 1 / 57 ? fast + 1 : 0;
        let next = dpr;
        if (slow >= 2 && dpr > dprMin) { next = Math.max(dprMin, dpr - 0.25); slow = 0; dprCeiling = next + (dpr - next) / 2; }
        else if (fast >= 5 && dpr < dprCeiling) { next = Math.min(dprCeiling, dpr + 0.25); fast = 0; }
        if (next !== dpr) { dpr = next; renderer.setPixelRatio(dpr); resize(true); }
      }
      perfFrames = 0;
      perfTime = 0;
    }
  });

  bustLoad.catch((err) => console.warn('Bust unavailable:', err));
  return { renderer, bustLoad };
}
