// The house is a photo-quality picture from every side: one sharp picture at rest, and a run of turned ones that is fetched on the first touch.
// Two pictures (every lamp on, every lamp off) are mixed room by room as the heat arrives. Beside each goes a map, not a picture: for every spot it says
// which system it belongs to, which room, how far along the run it sits, or how deep it lies. With it the picture can do what a model would:
// ducts colouring as warm air gets there, water moving, one system picked out in the legend, and every angle between two turned pictures.
// Rendered by models-src/photo/hvac_house.py and hvac_shot.py with the same eye as hero.js.
import { BufferAttribute, BufferGeometry, CustomBlending, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector2, Vector4 } from 'three';

export const DIST = 47, YAW = -.2, PITCH = .1, AIM_Z = 2.6;
const STEPS = 5; export const STEP = .08; // turned pictures each way, and the angle between two
export const MAX = STEPS * STEP;
const BOX = [-26, 15, 8.8], SMALL = [-9.5, 9.5, 8.8]; // metres left, right and up/down from the aim point

export async function makePicture({ scene, renderer, U, small }) {
  const load = async (n, map, keep) => {
    const r = await fetch(`/work/hvac-photo-${n}${small ? '-s' : ''}.webp`); if (!r.ok) throw new Error(n);
    const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: map ? 'none' : 'premultiply', colorSpaceConversion: map ? 'none' : 'default' }), t = new Texture(im);
    t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = !map && !keep; t.minFilter = map ? NearestFilter : keep ? LinearFilter : LinearMipmapLinearFilter; t.magFilter = map ? NearestFilter : LinearFilter; if (!map) t.anisotropy = 4;
    t.needsUpdate = true; renderer.initTexture(t); const size = new Vector2(im.width, im.height); im.close(); return [t, size];
  };
  const [[lit], [dark], [map, size]] = await Promise.all([load('lit'), load('off'), load('map', true)]), B = small ? SMALL : BOX;
  const u = { ...U, lit: { value: lit }, dark: { value: dark }, map: { value: map }, ms: { value: size }, far: { value: 0 }, turn: { value: 0 }, mixT: { value: 0 }, la: { value: null }, lb: { value: null }, ma: { value: null }, mb: { value: null }, ts: { value: new Vector2(1, 1) }, at: { value: new Vector2() }, mid: { value: new Vector2() }, px: { value: new Vector2(1, 1) }, box: { value: new Vector4(B[0], -B[2], B[1], B[2]) }, op: { value: 1 } };
  const m = new ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    // the plane reaches 8 m below the picture: deep soil, for tall windows
    vertexShader: 'varying vec2 m; uniform vec2 mid, px; uniform vec4 box; void main(){ m = vec2(mix(box.x, box.z, position.x), mix(box.y - 8., box.w, position.y)); gl_Position = vec4(mid + m * px, 0., 1.); }',
    fragmentShader: /* glsl */`varying vec2 m; uniform sampler2D lit, dark, map, la, lb, ma, mb; uniform vec2 ms, ts, at; uniform float far, turn, mixT; uniform vec4 box; uniform float op, uTime, uWarm, uFire, uIso, uSel, uFlow, uRoom[8];
float h1(vec2 p){ p = fract(p * .3183 + .1) * 17.; return fract(p.x * p.y * (p.x + p.y)); }
float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
vec3 state(vec3 d, vec3 on, vec3 no){
  float id = floor(d.r / 4. + .5), room = floor(id / 8.), sys = id - room * 8., run = (d.g + floor(d.b / 16. + .01) / 16.) / 255.;
  float lvl = uRoom[int(room)], isSys = step(.5, sys) * step(sys, 5.5), mine = 1. - min(1., abs(sys - uSel)), off = uIso * (1. - mine * isSys);
  vec3 c = mix(no, on, clamp(lvl, 0., 1.)); float g = dot(c, vec3(.3, .55, .15));
  if (sys == 6.) c = c * uFire * (.72 + .5 * n2(vec2(m.x * 9., m.y * 7. - uTime * 5.))) + vec3(.004, .008, .02);
  float front = 1.; if (sys == 1.) { front = smoothstep(0., .03, uWarm - run); c = mix(g * vec3(.78, 1.08, 1.5), c, front); }
  c = mix(c, g * vec3(.40, .56, .84) * .62, off * .88);
  if (isSys > .5) {
    float rate = sys < 2.5 ? .42 : sys == 5. ? .3 : .7, wl = sys < 2.5 ? 1.5 : .95, ph = fract(run * 24. / wl - uTime * rate), pulse = smoothstep(0., .55, ph) * smoothstep(1., .72, ph) * uFlow * front;
    vec3 tint = sys == 1. ? vec3(.85, .16, .05) : sys == 2. ? vec3(.20, .52, .74) : sys == 3. ? vec3(.06, .22, .72) : sys == 4. ? vec3(.80, .13, .06) : vec3(.30, .38, .34);
    c += (tint * .35 + c * .5) * (pulse * mix(.26, .75, uIso * mine) + uIso * mine * .30) * (1. - off);
    if (sys == 1.) c += vec3(1., .42, .12) * exp(-pow((uWarm - run - .02) * 30., 2.)) * .8 * step(uWarm, .98);
  }
  return c;
}
#define D(t, s, p) floor(textureLod(t, (p + .5) / s, 0.).rgb * 255. + .5)
#define FOUR(t, s, on, no) mix(mix(state(D(t, s, i), on, no), state(D(t, s, i + vec2(1, 0)), on, no), f.x), mix(state(D(t, s, i + vec2(0, 1)), on, no), state(D(t, s, i + vec2(1, 1)), on, no), f.x), f.y)
// where a spot seen at this turn lies in a picture taken from another angle: guess a depth, look it up there, correct, repeat
const float cp = ${Math.cos(PITCH)}, sp = ${Math.sin(PITCH)};
vec2 seen(vec2 p, float z, float a0, float a1){
  float s = sin(a0), c = cos(a0); vec3 E = ${DIST.toFixed(1)} * vec3(s * cp, sp, c * cp), Q = p.x * vec3(c, 0., -s) + p.y * vec3(-s * sp, cp, -c * sp), P = E + (Q - E) * (z - ${AIM_Z} - E.z) / (Q.z - E.z);
  s = sin(a1); c = cos(a1); float w = ${DIST.toFixed(1)} - (P.x * s * cp + P.y * sp + P.z * c * cp); return vec2(P.x * c - P.z * s, P.y * cp - (P.x * s + P.z * c) * sp) * ${DIST.toFixed(1)} / w;
}
float depth(vec3 d){ float id = floor(d.r / 4. + .5), sys = mod(id, 8.); return sys > .5 && sys < 5.5 ? mod(d.b, 16.) / 2.5 : d.g / 255. * 40. - 34.; }
// walk along the line of sight until it dips under the depth that picture recorded. Where it passes behind something nearer, carry on:
// that spot is hidden there, and if nothing is met the other picture has to say. Gives the colour and leaves the depth in z (-99 = not seen).
vec4 taken(sampler2D l, sampler2D k, float a, out float z, out float rim){
  float b = ${YAW} + turn, was = 7., g = .42, at_ = 6.3; z = -99.;
  for (int n = 0; n < 30; n++) {
    vec2 q = seen(m, at_, b, ${YAW} + a), t = clamp((q - box.xy) / (box.zw - box.xy), .001, .999); float d = depth(D(k, ts, floor(t * ts)));
    if (d >= at_ && d <= was + .4) { z = d; break; }
    was = at_; if (at_ <= -34.) break; if (at_ < -.8) g *= 1.32; at_ = max(at_ - g, -34.);
  }
  float zz = z < -98. ? -34. : z; vec2 q;
  for (int n = 0; n < 2; n++) { q = seen(m, zz, b, ${YAW} + a); vec2 t = clamp((q - box.xy) / (box.zw - box.xy), .001, .999); float d = depth(D(k, ts, floor(t * ts))); if (abs(d - zz) < .6) zz = d; }
  q = seen(m, zz, b, ${YAW} + a); vec2 t = (q - box.xy) / (box.zw - box.xy); t.y = max(t.y, .002);
  vec2 o = floor(t * ts); float e = max(max(depth(D(k, ts, o + vec2(2, 0))), depth(D(k, ts, o - vec2(2, 0)))), max(depth(D(k, ts, o + vec2(0, 2))), depth(D(k, ts, o - vec2(0, 2)))));
  e = max(e, max(max(depth(D(k, ts, o + vec2(1, 1))), depth(D(k, ts, o - vec2(1, 1)))), max(depth(D(k, ts, o + vec2(1, -1))), depth(D(k, ts, o + vec2(-1, 1)))))); rim = step(zz + .9, e); vec4 c = texture2D(l, t); if (c.a < .004) return vec4(0.);
  vec3 on = c.rgb / c.a; on *= on; vec2 p = t * ts - .5, i = floor(p), f = p - i; return vec4(sqrt(clamp(FOUR(k, ts, on, on), 0., 1.)) * c.a, c.a);
}
vec4 turned(){
  float za, zb, ra, rb; if (mixT <= 0.) { vec4 A = taken(la, ma, at.x, za, ra); if (za > -98.) return A; return taken(lb, mb, at.y, zb, rb); }
  vec4 A = taken(la, ma, at.x, za, ra), B = taken(lb, mb, at.y, zb, rb);
  if (ra != rb && za > -98. && zb > -98.) return ra > .5 ? B : A; // a mixed edge colour on one side
  if (abs(za - zb) < .9 || (za < -98. && zb < -98.)) return mix(A, B, mixT); // both see the same thing
  return za > zb ? A : B; // one of them has it hidden: the nearer one is right
}
vec4 rest(vec2 t){
  vec4 a = texture2D(lit, t, -.4), b = texture2D(dark, t, -.4); if (a.a < .004) return vec4(0.);
  vec3 on = a.rgb / a.a, no = b.rgb / max(b.a, .001); on *= on; no *= no;
  vec2 p = t * ms - .5, i = floor(p), f = p - i; return vec4(sqrt(clamp(FOUR(map, ms, on, no), 0., 1.)) * a.a, a.a);
}
void main(){
  vec2 q = (m - box.xy) / (box.zw - box.xy); float edge = smoothstep(0., 1.5, min(m.x - box.x, box.z - m.x)), deep = smoothstep(2.6, .2, m.y - box.y); vec2 t = vec2(q.x, max(q.y, .002));
  vec4 c = vec4(0.);
  if (far < 1.) c = rest(t) * (1. - far);
  if (far > 0.) c += far * turned();
  if (c.a < .004) discard; c.rgb = mix(c.rgb, vec3(.105, .066, .050) * c.a, deep);
  gl_FragColor = c * op * edge; }`,
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; scene.add(mesh); // over the model, under the breath and the snow
  // the turned pictures: set[i + STEPS] = [picture, map]
  const set = []; let asked = null, lo = 0, hi = 0; const has = (i) => set[i + STEPS];
  return {
    /** Fetches the turned pictures, nearest first. `on` runs whenever the house may turn further. */
    reach(on) {
      return asked ??= (async () => {
        const get = async (i) => { try { const [[l], [k, s]] = await Promise.all([load(`turn-${i + STEPS}`, false, true), load(`turnmap-${i + STEPS}`, true)]); u.ts.value = s; set[i + STEPS] = [l, k]; } catch { return; } while (has(hi + 1)) hi++; while (has(lo - 1)) lo--; if (has(0)) on(); };
        await get(0); const order = []; for (let i = 1; i <= STEPS; i++) order.push(i, -i);
        await Promise.all([0, 1, 2].map(async () => { while (order.length) await get(order.shift()); })); if (!has(0)) asked = null;
      })();
    },
    get range() { return has(0) ? [lo * STEP, hi * STEP] : [0, 0]; },
    /** how far the house is turned; 0 is the sharp picture */
    set turn(v) {
      if (!has(0)) v = 0; U.uTurn.value = u.turn.value = v; u.far.value = Math.min(1, Math.abs(v) / .012); if (!v) return;
      let f = Math.max(lo, Math.min(hi, v / STEP)); if (Math.abs(f - Math.round(f)) < .004) f = Math.round(f); const i = Math.floor(f), j = has(i + 1) ? i + 1 : i - 1, a = has(i), b = has(j) ?? a, t = f - i; // on a rendered angle t is 0 and only that picture shows
      u.la.value = a[0]; u.ma.value = a[1]; u.lb.value = b[0]; u.mb.value = b[1]; u.at.value.set(i * STEP, (has(j) ? j : i) * STEP); u.mixT.value = t;
    },
    /** where the aim point is on screen, in pixels, and how many pixels a metre is */
    put(x, y, ppm, W, H) { u.mid.value.set(x / W * 2 - 1, 1 - y / H * 2); u.px.value.set(ppm / W * 2, ppm / H * 2); },
  };
}
