// The bakery from the side: photo-quality pictures taken every eight degrees, fetched when a mouse first moves over the building. Beside each goes a map
// that says how high every spot lies. With it one picture can be redrawn for the angles between two, and the light switches keep working: the rest
// pictures say how much darker each spot gets. Rendered by models-src/photo/bakery_shot.py (TURN, MAP) with the same eye as the resting camera.
import { BufferAttribute, BufferGeometry, CustomBlending, LinearFilter, Mesh, NearestFilter, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector2, Vector3, Vector4 } from 'three';

export const STEPS = 5, STEP = .14, MAX = STEPS * STEP;
const DIST = 35.2847, YAW = -.5, PITCH = .78, AIM_Y = .5, FRAME = 2 * DIST * Math.tan(Math.PI / 15),  LOW = -.4, TOP = 4.7;
const area = (k, sx) => new Vector4(...[sx - .68, -.6285, sx + .68, .3715].map((v) => v * FRAME * k)), BOX = area(1.32, .05), REST = area(1.26, .0827); // pictures in metres round the aim point: left, bottom, right, top

export function makeTurn({ scene, renderer, invalidate, small, rest }) {
  const v3 = () => ({ value: new Vector3() }), u = { la: { value: null }, lb: { value: null }, ma: { value: null }, mb: { value: null }, ts: { value: new Vector2(1, 1) }, mixT: { value: 0 }, op: { value: 0 }, box: { value: BOX }, home: { value: REST }, view: { value: new Vector4(0, 0, 1, 1) },
    E: v3(), X: v3(), Y: v3(), ax: v3(), ay: v3(), az: v3(), bx: v3(), by: v3(), bz: v3(), rx: v3(), ry: v3(), rz: v3(), t0: rest.t0, t1: rest.t1, t2: rest.t2, t3: rest.t3, w: rest.w };
  const m = new ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 m; uniform vec4 view; void main(){ m = view.xy + position.xy * view.zw; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */`varying vec2 m; uniform sampler2D la, lb, ma, mb, t0, t1, t2, t3; uniform vec2 ts; uniform vec4 box, home, w; uniform float mixT, op; uniform vec3 E, X, Y, ax, ay, az, bx, by, bz, rx, ry, rz;
vec3 ray; // walked by height, from above the roofs down to the street
vec3 spot(float h){ return E + ray * (h - ${AIM_Y} - E.y); }
vec2 seen(vec3 P, vec3 x, vec3 y, vec3 z){ vec2 q = vec2(dot(P, x), dot(P, y)) * (${DIST} / (${DIST} - dot(P, z))); return q; }
vec2 on(vec2 q){ return (q - box.xy) / (box.zw - box.xy); }
float high(sampler2D k, vec2 t){ float g = textureLod(k, (floor(clamp(t, .001, .999) * ts) + .5) / ts, 0.).r * 255.; return g < .5 ? -9. : ${LOW} + (g - 1.) / 254. * ${(TOP - LOW).toFixed(2)}; }
// go down the line of sight until it dips under the height that picture recorded. Passing behind something nearer: carry on, that spot is hidden there
vec4 taken(sampler2D l, sampler2D k, vec3 x, vec3 y, vec3 z, out float at, out float rim){
  float was = ${TOP}, h = ${TOP}; at = -99.;
  for (int n = 0; n < 44; n++) { h -= .12; float d = high(k, on(seen(spot(h), x, y, z))); if (d >= h && d <= was + .1) { at = d; break; } was = h; }
  float zz = at < -98. ? 0. : at; for (int n = 0; n < 3; n++) { float d = high(k, on(seen(spot(zz), x, y, z))); if (abs(d - zz) < .3) zz = d; } if (at > -98.) at = zz;
  vec2 t = on(seen(spot(zz), x, y, z)), o = 1.6 / ts; if (min(t.x, t.y) < .002 || max(t.x, t.y) > .998) { rim = 1.; return vec4(0.); }
  float e = max(max(high(k, t + vec2(o.x, 0.)), high(k, t - vec2(o.x, 0.))), max(high(k, t + vec2(0., o.y)), high(k, t - vec2(0., o.y)))); rim = step(zz + .22, e); return texture2D(l, t);
}
void main(){
  vec3 Q = m.x * X + m.y * Y; ray = (Q - E) / (Q.y - E.y); float za, zb, ra, rb, h; vec4 c = taken(la, ma, ax, ay, az, za, ra); h = za;
  if (mixT > 0.) {
    vec4 b = taken(lb, mb, bx, by, bz, zb, rb); bool no = za < -98., nb = zb < -98.;
    if (no != nb) { if (no) { c = b; h = zb; } }
    else if (!no && abs(za - zb) > .16) { if (zb > za) { c = b; h = zb; } } // one of them has it hidden: the nearer one is right
    else if (ra != rb) { if (ra > .5) c = b; } // a mixed edge colour on one side
    else c = mix(c, b, mixT);
  }
  if (c.a < .004) discard;
  if (w.x < .999) { vec2 t = (seen(spot(max(h, 0.)), rx, ry, rz) - home.xy) / (home.zw - home.xy); vec3 lit = textureLod(t0, t, 2.5).rgb, now = lit * w.x; if (w.y > 0.) now += textureLod(t1, t, 2.5).rgb * w.y; if (w.z > 0.) now += textureLod(t2, t, 2.5).rgb * w.z; if (w.w > 0.) now += textureLod(t3, t, 2.5).rgb * w.w; c.rgb = min(c.rgb * (now + .004) / (lit + .004), c.a); }
  gl_FragColor = c * op; }`,
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1000; mesh.visible = false; scene.add(mesh);
  const cp = Math.cos(PITCH), sp = Math.sin(PITCH), basis = (t, x, y, z) => { const s = Math.sin(YAW + t), c = Math.cos(YAW + t); x.value.set(c, 0, -s); y.value.set(-s * sp, cp, -c * sp); z?.value.set(s * cp, sp, c * cp); };
  basis(0, u.rx, u.ry, u.rz);
  const set = []; let failed = false, asked = null, lo = 0, hi = 0; const has = (i) => set[i + STEPS];
  const load = async (n, map) => { const r = await fetch(`/work/bakery-photo-${n}${small ? '-s' : ''}.webp`); if (!r.ok) throw new Error(n); const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: map ? 'none' : 'premultiply', colorSpaceConversion: map ? 'none' : 'default' }), t = new Texture(im); t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = map ? NearestFilter : LinearFilter; t.needsUpdate = true; renderer.initTexture(t); if (map) u.ts.value.set(im.width, im.height); im.close(); return t; };
  return {
    mesh,
    /** Fetches the turned pictures, nearest first. `on` runs whenever the building may turn further. */
    reach(on) {
      return asked ??= (async () => {
        const get = async (i) => { try { set[i + STEPS] = await Promise.all([load(`turn-${i + STEPS}`), load(`turnmap-${i + STEPS}`, true)]); } catch { return; } while (has(hi + 1)) hi++; while (has(lo - 1)) lo--; if (has(0)) on(); };
        await get(0); const order = []; for (let i = 1; i <= STEPS; i++) order.push(i, -i); await Promise.all([0, 1, 2].map(async () => { while (order.length) await get(order.shift()); })); if (lo > -STEPS || hi < STEPS) { failed = true; on(); } // one is missing: the live model turns instead
      })();
    },
    get failed() { return failed; },
    get range() { return has(0) && !failed ? [lo * STEP, hi * STEP] : [0, 0]; },
    /** v: how far it is turned. op: how much of the picture shows. orb: the lens, so the picture sits where the model would */
    show(v, op, orb, W, H) {
      if (!has(0) || op <= .002 || Math.abs(v) < 1e-4) { mesh.visible = false; return 0; } const near = Math.min(1, Math.abs(v) / .02);
      let f = Math.max(lo, Math.min(hi, v / STEP)); if (Math.abs(f - Math.round(f)) < .004) f = Math.round(f); const i = Math.floor(f), a = has(i), b = has(i + 1) ?? a, t = f - i; // on a rendered angle only that picture shows
      u.la.value = a[0]; u.ma.value = a[1]; u.lb.value = b[0]; u.mb.value = b[1]; u.mixT.value = t; basis(i * STEP, u.ax, u.ay, u.az); basis((i + 1) * STEP, u.bx, u.by, u.bz); basis(v, u.X, u.Y, u.E); u.E.value.multiplyScalar(DIST);
      const h = orb.tall / 2, w = h * W / H; u.view.value.set(-orb.sx * 2 * w, orb.sy * 2 * h, w, h); u.op.value = op * near; mesh.visible = true; return near;
    },
  };
}
