// The site is a photo-quality picture at every stage of the build, not a model: seven storeys in scanned steel, concrete and glass, far finer than a page could draw live.
// Beside each picture goes a map: when the piece you see at that spot was put up (red), how deep it lies (green) and when it goes away again (blue).
// So the slider moves between fourteen pictures with every beam arriving at its own moment, and the building can turn between rendered angles.
// Rendered by models-src/photo/construct.py with the same eye as hero.js, packed by construct_pack.py.
import { BufferAttribute, BufferGeometry, CustomBlending, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector2, Vector4 } from 'three';

export const DIST = 358, AZ = Math.PI / 4, EL = .56, STEP = .08;
const TURNS = 5, BOX = [-41, -43, 41, 34]; // metres round the aim point
export const STAGES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12.8];
const NOW = 8, GROUND = -21.62;

export async function makePicture({ scene, renderer, small }) {
  const load = async (n, map, s = small) => {
    const r = await fetch(`/work/construction-photo-${n}${s ? '-s' : ''}.webp`); if (!r.ok) throw new Error(n);
    const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: map ? 'none' : 'premultiply', colorSpaceConversion: map ? 'none' : 'default' }), t = new Texture(im);
    t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = !map; t.minFilter = map ? NearestFilter : LinearMipmapLinearFilter; t.magFilter = map ? NearestFilter : LinearFilter;
    t.needsUpdate = true; renderer.initTexture(t); t.size = new Vector2(im.width, im.height); im.close(); return t;
  };
  const pair = async (i, big, s) => { const [p, m] = await Promise.all([load(big ? 'now' : `s${i}`, false, s), load(`m${i}`, true, s)]); return { p, m, low: s && !small }; };
  const at8 = STAGES.indexOf(NOW), set = [], turns = [];
  [set[at8], set[1]] = await Promise.all([pair(at8, true), pair(1, false, true)]); // the picture you see and, small, the bare site it grows out of
  const u = {
    a: { value: set[1].p }, b: { value: set[at8].p }, ma: { value: set[1].m }, mb: { value: set[at8].m }, sa: { value: set[1].m.size }, sb: { value: set[at8].m.size },
    uS: { value: NOW }, rise: { value: 0 }, lod: { value: 0 }, s0: { value: 1 }, s1: { value: NOW }, far: { value: 0 }, turn: { value: 0 }, mixT: { value: 0 }, at: { value: new Vector2() }, la: { value: null }, lb: { value: null }, ka: { value: null }, kb: { value: null }, ts: { value: new Vector2(1, 1) },
    mid: { value: new Vector2() }, px: { value: new Vector2(1, 1) }, box: { value: new Vector4(...BOX) },
  };
  const f1 = (v) => v.toFixed(5);
  const m = new ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 m; uniform vec2 mid, px; uniform vec4 box; void main(){ m = mix(box.xy, box.zw, position.xy); gl_Position = vec4(mid + m * px, 0., 1.); }',
    fragmentShader: /* glsl */`varying vec2 m; uniform sampler2D a, b, ma, mb, la, lb, ka, kb; uniform vec2 sa, sb, ts, at; uniform float uS, s0, s1, rise, far, turn, mixT, lod; uniform vec4 box;
const float D = ${f1(DIST)}, cp = ${f1(Math.cos(EL))}, sp = ${f1(Math.sin(EL))};
#define T(t, s, p) (textureLod(t, (p + .5) / s, 0.).rgb * 255.)
// how much of the later picture shows at one map spot: a new piece fades in at its own moment, the light on old ones drifts across
float shown(vec2 i, vec2 q){
  if (rise > .5) { // from the bare site straight to today (the opening): it grows by height, storey on storey
    float g = T(mb, sb, i).g, z = (g - 128.) / 2.5, y = z * sp + (1. - z / D) * m.y * cp + 13., k = (uS - s0) / (s1 - s0);
    return g < .5 || y < .7 ? k : 1. - smoothstep(-.5, .5, y - k * 36.);
  }
  float born = T(mb, sb, i).r / 19., gone = T(ma, sa, clamp(floor(q * sa), vec2(0.), sa - 1.)).b / 19., k = (uS - s0) / (s1 - s0), w = k; bool one = false;
  if (born > s0 + .04) { w = smoothstep(born - .02, born + max(.12, .05 * (s1 - s0)), uS); one = true; }
  if (gone < s1 + .02 && gone > .02) { float g = smoothstep(gone - .1, gone + .12, uS); w = one ? max(w, g) : g; }
  return k >= .999 ? 1. : k <= .001 ? 0. : w;
}
vec4 stage(vec2 t){
  vec4 B = texture2D(b, t, -.4); if (uS >= s1) return B; vec4 A = texture2D(a, t, -.4);
  vec2 p = t * sb - .5, i = floor(p), f = p - i;
  float w = mix(mix(shown(i, t), shown(i + vec2(1, 0), t), f.x), mix(shown(i + vec2(0, 1), t), shown(i + vec2(1, 1), t), f.x), f.y);
  return mix(A, B, w);
}
// where a spot on this line of sight, d metres nearer than the aim point, lies in a picture taken from another angle; z = its depth there
vec3 seen(vec2 p, float d, float a0, float a1){
  float s = sin(a0), c = cos(a0), k = 1. - d / D; vec3 P = d * vec3(s * cp, sp, c * cp) + k * (p.x * vec3(c, 0., -s) + p.y * vec3(-s * sp, cp, -c * sp));
  s = sin(a1); c = cos(a1); float z = P.x * s * cp + P.y * sp + P.z * c * cp; return vec3(vec2(P.x * c - P.z * s, P.y * cp - (P.x * s + P.z * c) * sp) * D / (D - z), z);
}
vec2 uv(vec2 q){ return (q - box.xy) / (box.zw - box.xy); }
float deep(sampler2D k, vec2 i){ float g = floor(T(k, ts, clamp(i, vec2(0.), ts - 1.)).g + .5); return g < .5 ? -99. : (g - 128.) / 2.5; }
// walk along the line of sight from the front until it dips under what that picture recorded; where it runs into nothing it lands on the ground
vec4 taken(sampler2D l, sampler2D k, float a1, out float z, out float rim){
  float b0 = ${f1(AZ)} + turn, b1 = ${f1(AZ)} + a1, floor_ = (${f1(GROUND)} - m.y * cp) / (sp - m.y * cp / D), d = 40., was = 42., hit = -99.;
  for (int n = 0; n < 64; n++) {
    vec3 q = seen(m, d, b0, b1); float r = deep(k, floor(uv(q.xy) * ts));
    if (r >= q.z && r <= q.z + (was - d) + .5) { hit = d + (r - q.z); break; }
    was = d; d -= 1.35; if (d < max(floor_, -46.)) break;
  }
  bool ground = hit < -98.; float zz = ground ? floor_ : hit; vec3 q;
  if (!ground) for (int n = 0; n < 3; n++) { q = seen(m, zz, b0, b1); float r = deep(k, floor(uv(q.xy) * ts)); if (abs(r - q.z) < 1.2) zz += r - q.z; }
  q = seen(m, zz, b0, b1); vec2 t = uv(q.xy), o = floor(t * ts); z = zz; rim = 0.;
  for (int n = 0; n < 8; n++) { vec2 e = n < 4 ? vec2(n < 2 ? 1 : 0, n < 2 ? 0 : 1) * (n == 0 || n == 2 ? 2. : -2.) : vec2(n < 6 ? 1. : -1., n == 4 || n == 6 ? 1. : -1.); if (deep(k, o + e) > q.z + 1.2) rim = 1.; }
  if (t.x < 0. || t.y < 0. || t.x > 1. || t.y > 1.) return vec4(0.);
  // ground seen where that picture has the building in front: nothing to show from here
  if (ground && deep(k, o) > -98.) { rim = 2.; z = -98.; }
  return textureLod(l, t, lod);
}
vec4 turned(){
  if (mixT <= 0.) return textureLod(la, uv(m), lod); // on a rendered angle: that picture as it is
  float za, zb, ra, rb; vec4 A = taken(la, ka, at.x, za, ra);
  vec4 B = taken(lb, kb, at.y, zb, rb);
  if (ra > 1.5 && rb < 1.5) return B; if (rb > 1.5 && ra < 1.5) return A;
  if (abs(za - zb) < 1.) { if (ra != rb) return ra > .5 ? B : A; return mix(A, B, mixT); }
  return za > zb ? A : B;
}
void main(){
  vec4 c = vec4(0.);
  if (far < 1.) c = stage(uv(m)) * (1. - far);
  if (far > 0.) c += far * turned();
  vec2 e = min(m - box.xy, box.zw - m); c *= smoothstep(0., 2.5, min(e.x, e.y));
  if (c.a < .004) discard; gl_FragColor = c; }`,
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -5; scene.add(mesh); // the crane swings in front of it

  let stagesAsked = null, turnsAsked = null, lo = 0, hi = 0; const has = (i) => turns[i + TURNS];
  const near = (n, from) => [...Array(n).keys()].sort((p, q) => Math.abs(p - from) - Math.abs(q - from));
  const each = async (order, get) => { await Promise.all([0, 1, 2].map(async () => { while (order.length) await get(order.shift()); })); };
  return {
    /** Fetches the other stages, those next to `from` first. */
    build(from, on) {
      return stagesAsked ??= each(near(STAGES.length, STAGES.findIndex((s) => s >= from)).filter((i) => !set[i] || set[i].low), async (i) => { try { set[i] = await pair(i); on(); } catch { /* the neighbours stand in */ } });
    },
    /** Fetches the turned pictures, nearest first. `on` runs whenever the building may turn further. */
    reach(on) {
      return turnsAsked ??= (async () => {
        const get = async (i) => { try { const [p, k] = await Promise.all([load(`turn-${i + TURNS}`), load(`turnmap-${i + TURNS}`, true)]); u.ts.value = k.size; turns[i + TURNS] = [p, k]; } catch { return; } while (has(hi + 1)) hi++; while (has(lo - 1)) lo--; if (has(0)) on(); };
        await get(0); await each(near(TURNS * 2 + 1, TURNS).map((i) => i - TURNS).filter(Boolean), get); if (!has(0)) turnsAsked = null;
      })();
    },
    get range() { return has(0) ? [lo * STEP, hi * STEP] : [0, 0]; },
    /** the stage of the build, between the two nearest pictures that are here */
    set stage(s) {
      let i = 0, j = STAGES.length - 1; while (i < j && !set[i]) i++; while (j > i && !set[j]) j--;
      for (let k = 0; k < STAGES.length; k++) if (set[k]) { if (STAGES[k] <= s) i = k; else { j = k; break; } }
      if (j <= i) { j = i; while (i > 0 && !set[--i]); }
      const A = set[i], B = set[j]; u.a.value = A.p; u.ma.value = A.m; u.sa.value = A.m.size; u.b.value = B.p; u.mb.value = B.m; u.sb.value = B.m.size; u.s0.value = STAGES[i]; u.s1.value = STAGES[j]; u.uS.value = s; u.rise.value = j === at8 && i === 1 ? 1 : 0;
    },
    /** how far the building is turned; 0 is the sharp picture */
    set turn(v) {
      if (!has(0)) v = 0; u.turn.value = v; u.far.value = Math.min(1, Math.abs(v) / .012); if (!v) return;
      let f = Math.max(lo, Math.min(hi, v / STEP)); if (Math.abs(f - Math.round(f)) < .004) f = Math.round(f);
      const i = Math.floor(f), j = has(i + 1) ? i + 1 : i - 1, a = has(i), b = has(j) ?? a;
      u.la.value = a[0]; u.ka.value = a[1]; u.lb.value = b[0]; u.kb.value = b[1]; u.at.value.set(i * STEP, (has(j) ? j : i) * STEP); u.mixT.value = f - i;
    },
    /** where the aim point is on screen, in pixels, and how many pixels a metre is */
    put(x, y, ppm, W, H, dpr) { u.lod.value = Math.max(0, Math.log2((small ? 900 : 1400) / ((BOX[2] - BOX[0]) * ppm * dpr)) - .3); u.mid.value.set(x / W * 2 - 1, 1 - y / H * 2); u.px.value.set(ppm / W * 2, ppm / H * 2); },
  };
}
