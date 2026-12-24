// The clinic from the side: photo-quality pictures taken every eight degrees, fetched when a mouse first moves over the building. Beside each goes a map
// that says how far back every spot lies. With it one picture can be redrawn for the angles between two, the light switches keep working room by room
// (the rest pictures say how dark each spot gets), and the lift car rides in its shaft. Rendered by models-src/photo/clinic_shot.py (turn, map).
import { BufferAttribute, BufferGeometry, CustomBlending, LinearFilter, Mesh, NearestFilter, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector2, Vector3, Vector4 } from 'three';

export const STEPS = 3, STEP = .14, MAX = STEPS * STEP;
const f = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };

export function makeTurn({ scene, renderer, small, rest, rooms, pitch, DIST, YAW, PITCH_, AIM, WM, HM }) {
  const v3 = () => ({ value: new Vector3() }), W2 = small ? 31 : 42, H2 = 13.86, BOX = new Vector4(-W2 / 2, -H2 / 2, W2 / 2, H2 / 2);
  const rects = rooms.map(([, , fl, x, w]) => new Vector4(x, fl * pitch - .05, x + w, (fl + 1) * pitch - .35));
  const u = { la: { value: null }, lb: { value: null }, ma: { value: null }, mb: { value: null }, ts: { value: new Vector2(1, 1) }, mixT: { value: 0 }, op: { value: 0 }, box: { value: BOX }, view: { value: new Vector4(0, 0, 1, 1) }, rects: { value: rects },
    E: v3(), X: v3(), Y: v3(), ax: v3(), ay: v3(), az: v3(), bx: v3(), by: v3(), bz: v3(), rx: v3(), ry: v3(), rz: v3(), lit: rest.lit, dark: rest.dark, car: rest.car, on: rest.on, hot: rest.hot, all: rest.all, carOn: rest.carOn, carUp: rest.carUp, span: rest.span, cab: rest.cab };
  const m = new ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 m; uniform vec4 view; void main(){ m = view.xy + position.xy * view.zw; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */`varying vec2 m; uniform sampler2D la, lb, ma, mb, lit, dark, car; uniform vec2 ts; uniform vec4 box, rects[6], cab; uniform float mixT, op, on[6], hot[6], all, carOn, carUp, span; uniform vec3 E, X, Y, ax, ay, az, bx, by, bz, rx, ry, rz;
vec3 ray; // walked from the street towards the back
vec3 spot(float z){ return E + ray * (z - ${f(AIM[2])} - E.z); }
vec2 seen(vec3 P, vec3 x, vec3 y, vec3 z){ return vec2(dot(P, x), dot(P, y)) * (${f(DIST)} / (${f(DIST)} - dot(P, z))); }
vec2 put(vec2 q){ return (q - box.xy) / (box.zw - box.xy); }
float near(sampler2D k, vec2 t){ float g = textureLod(k, (floor(clamp(t, .001, .999) * ts) + .5) / ts, 0.).r * 255.; return g < .5 ? -99. : (g - 1.) / 254. * 20. - 13.; }
vec4 taken(sampler2D l, sampler2D k, vec3 x, vec3 y, vec3 z, out float at, out float rim){
  float was = 7.1, h = 7.1, g = .42; at = -99.;
  for (int n = 0; n < 56; n++) { g = h > .7 ? .42 : h > -3.9 ? .17 : g * 1.25; h -= g; float d = near(k, put(seen(spot(h), x, y, z))); if (d >= h && d <= was + .16) { at = d; break; } was = h; if (h < -13.) break; }
  float zz = at < -98. ? -9. : at; for (int n = 0; n < 3; n++) { float d = near(k, put(seen(spot(zz), x, y, z))); if (abs(d - zz) < .45) zz = d; } if (at > -98.) at = zz;
  vec2 t = put(seen(spot(zz), x, y, z)), o = 1.6 / ts; if (min(t.x, t.y) < .002 || max(t.x, t.y) > .998) { rim = 1.; return vec4(0.); }
  float e = max(max(near(k, t + vec2(o.x, 0.)), near(k, t - vec2(o.x, 0.))), max(near(k, t + vec2(0., o.y)), near(k, t - vec2(0., o.y)))); rim = step(zz + .4, e); return texture2D(l, t);
}
void main(){
  vec3 Q = m.x * X + m.y * Y; ray = (Q - E) / (Q.z - E.z); float za, zb, ra, rb, h; vec4 c = taken(la, ma, ax, ay, az, za, ra); h = za;
  if (mixT > 0.) {
    vec4 b = taken(lb, mb, bx, by, bz, zb, rb); bool no = za < -98., nb = zb < -98.;
    if (no != nb) { if (no) { c = b; h = zb; } }
    else if (!no && abs(za - zb) > .3) { if (zb > za) { c = b; h = zb; } } // one of them has it hidden: the nearer one is right
    else if (ra != rb) { if (ra > .5) c = b; } // a mixed edge colour on one side
    else c = mix(c, b, mixT);
  }
  if (c.a < .004) discard;
  // the switches: how bright this spot is in the rest picture as things stand, against all lamps on
  vec3 P = spot(h < -98. ? -9. : h), G = P + vec3(${AIM.map(f).join(', ')}); float v = all, hi = 0.;
  if (G.z < .12) for (int i = 0; i < 6; i++) if (G.x > rects[i].x && G.x < rects[i].z && G.y > rects[i].y && G.y < rects[i].w) { v = on[i]; hi = hot[i]; }
  if (abs(v - 1.) > .002) { vec2 q = seen(P, rx, ry, rz) / vec2(${f(WM)}, ${f(HM)}); vec2 t = vec2(q.x / span, q.y) + .5; vec3 a = textureLod(lit, t, 2.).rgb, b = textureLod(dark, t, 2.).rgb; c.rgb *= (sqrt(max(mix(b * b, a * a, v), 0.)) + .004) / (a + .004); }
  c.rgb *= 1. + .09 * hi;
  if (G.x > 11.38 && G.x < 12.45 && G.z < -.02 && G.y < ${f(pitch * 3 - .35)}) { vec2 q = seen(spot(-.35), rx, ry, rz) / vec2(${f(WM)}, ${f(HM)}) + .5, p = (vec2(q.x, q.y - carUp) - cab.xy) / (cab.zw - cab.xy); if (p.x > 0. && p.y > 0. && p.x < 1. && p.y < 1.) { vec4 k = texture2D(car, p); k.rgb *= .12 + .88 * carOn; c = k + c * (1. - k.a); } }
  float edge = smoothstep(0., 1.6, min(m.x - box.x, box.z - m.x)); gl_FragColor = min(c, vec4(c.a)) * op * edge; }`,
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1000; mesh.visible = false; scene.add(mesh);
  const cp = Math.cos(PITCH_), sp = Math.sin(PITCH_), basis = (t, x, y, z) => { const s = Math.sin(YAW + t), c = Math.cos(YAW + t); x.value.set(c, 0, -s); y.value.set(-s * sp, cp, -c * sp); z.value.set(s * cp, sp, c * cp); };
  basis(0, u.rx, u.ry, u.rz);
  const set = []; let failed = false, asked = null, lo = 0, hi = 0; const has = (i) => set[i + STEPS];
  const load = async (n, map) => { const r = await fetch(`/work/clinic-photo-${n}${small ? '-s' : ''}.webp`); if (!r.ok) throw new Error(n); const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: map ? 'none' : 'premultiply', colorSpaceConversion: map ? 'none' : 'default' }), t = new Texture(im); t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = map ? NearestFilter : LinearFilter; t.needsUpdate = true; renderer.initTexture(t); if (map) u.ts.value.set(im.width, im.height); im.close(); return t; };
  return {
    mesh,
    /** Fetches the turned pictures, nearest first. `on` runs whenever the building may turn further. */
    reach(ready) {
      return asked ??= (async () => {
        const get = async (i) => { try { set[i + STEPS] = await Promise.all([load(`turn-${i + STEPS}`), load(`turnmap-${i + STEPS}`, true)]); } catch { return; } while (has(hi + 1)) hi++; while (has(lo - 1)) lo--; if (has(0)) ready(); };
        await get(0); const order = []; for (let i = 1; i <= STEPS; i++) order.push(i, -i); await Promise.all([0, 1, 2].map(async () => { while (order.length) await get(order.shift()); })); if (lo > -STEPS || hi < STEPS) { failed = true; ready(); } // one is missing: the live model turns instead
      })();
    },
    get failed() { return failed; },
    get range() { return has(0) && !failed ? [lo * STEP, hi * STEP] : [0, 0]; },
    /** t: how far it is turned. x, y: the aim point on screen, px: pixels a metre is. Gives how much of the rest picture is covered */
    show(t, op, x, y, px, W, H) {
      if (!has(0) || failed || op <= .002 || Math.abs(t) < 1e-4) { mesh.visible = false; return 0; } const near = Math.min(1, Math.abs(t) / .02);
      let k = Math.max(lo, Math.min(hi, t / STEP)); if (Math.abs(k - Math.round(k)) < .004) k = Math.round(k); const i = Math.floor(k), a = has(i), b = has(i + 1) ?? a;
      u.la.value = a[0]; u.ma.value = a[1]; u.lb.value = b[0]; u.mb.value = b[1]; u.mixT.value = k - i; basis(i * STEP, u.ax, u.ay, u.az); basis((i + 1) * STEP, u.bx, u.by, u.bz); basis(t, u.X, u.Y, u.E); u.E.value.multiplyScalar(DIST);
      const w = W / 2 / px, h = H / 2 / px; u.view.value.set((W / 2 - x) / px, (y - H / 2) / px, w, h); u.op.value = op * near; mesh.visible = true; return near;
    },
  };
}
