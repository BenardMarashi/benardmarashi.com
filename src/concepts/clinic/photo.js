// The clinic is a photo-quality picture, at rest and while someone turns it (turn.js). The live model is only for browsers where the pictures fail.
// Two pictures (every room lit, every room dark) are mixed room by room, so any set of light switches is true. The lift car is a third, small one.
// Rendered by models-src/photo/clinic.py and clinic_shot.py with the same eye as main.js.
import { makeTurn } from './turn.js';
import { BufferAttribute, BufferGeometry, CustomBlending, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector2, Vector4 } from 'three';

export const DIST = 42, YAW = -.085, PITCH_ = .085, AIM = [9.2, 4.4, -.4];
export const WM = 40, HM = 13.2, SMALL = 31, CAB = [.543, .37, .597, .66]; // picture size in metres; part kept for phones; where the car is (left, bottom, right, top)
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH_), sp = Math.sin(PITCH_);
/** building metres (x right, y up, z towards the viewer) to picture coordinates 0..1 */
export function place(x, y, z) {
  const a = x - AIM[0], b = y - AIM[1], c = z - AIM[2], fwd = DIST - (a * sy * cp + b * sp + c * cy * cp), k = DIST / fwd;
  return [.5 + (a * cy - c * sy) * k / WM, .5 + (b * cp - (a * sy + c * cy) * sp) * k / HM];
}
// the opening of a floor between two walls, as four lines: left, right, bottom, top
function opening(x0, x1, f, P) {
  const line = (p, q) => { let nx = -(q[1] - p[1]) * HM, ny = (q[0] - p[0]) * WM; const l = Math.hypot(nx, ny); nx /= l; ny /= l; return new Vector4(nx * WM, ny * HM, -(nx * WM * p[0] + ny * HM * p[1]), 0); };
  const z0 = f * P, z1 = (f + 1) * P - .4, b = z0 - .03, fr = f ? .08 : .12;
  return [line(place(x0, z1, .03), place(x0, b, .03)), line(place(x1, b, .03), place(x1, z1, .03)), line(place(x0, b, fr), place(x1, b, fr)), line(place(x1, z1, .08), place(x0, z1, .08))];
}

export async function makePicture({ scene, renderer, rooms, pitch, small, invalidate }) {
  const load = async (n) => {
    const r = await fetch(`/work/clinic-photo-${n}${small ? '-s' : ''}.webp`); if (!r.ok) throw new Error(n);
    const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' }), t = new Texture(im);
    t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.needsUpdate = true; renderer.initTexture(t); im.close(); return t;
  };
  const [lit, dark, car] = await Promise.all(['lit', 'dark', 'lift'].map(load));
  const edges = [...rooms.map(([, , f, x, w]) => opening(x, x + w, f, pitch)), ...[0, 1, 2].map((f) => opening(11.41, 12.42, f, pitch))].flat();
  const u = {
    lit: { value: lit }, dark: { value: dark }, car: { value: car }, edges: { value: edges }, on: { value: rooms.map(() => 1) }, hot: { value: rooms.map(() => 0) }, all: { value: 1 }, carOn: { value: 1 }, carUp: { value: 0 },
    mid: { value: new Vector2() }, size: { value: new Vector2(1, 1) }, op: { value: 1 }, span: { value: small ? SMALL / WM : 1 }, soft: { value: .01 }, cab: { value: new Vector4(...CAB) },
  };
  const m = new ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 q; uniform vec2 mid, size; void main(){ q = position.xy + .5; gl_Position = vec4(mid + position.xy * size, 0., 1.); }',
    fragmentShader: `varying vec2 q; uniform sampler2D lit, dark, car; uniform vec4 edges[36], cab; uniform float on[6], hot[6], all, carOn, carUp, op, span, soft;
      float inside(int i){ float d = 1e3; for (int k = 0; k < 4; k++) { vec4 e = edges[i * 4 + k]; d = min(d, e.x * q.x + e.y * q.y + e.z); } return smoothstep(-soft, soft, d); }
      void main(){
        float x = (q.x - .5) / span + .5; if (abs(x - .5) > .5) discard; float edge = smoothstep(0., .04, .5 - abs(q.x - .5)); vec2 t = vec2(x, q.y);
        float v = all, h = 0.; for (int i = 0; i < 6; i++) { float k = inside(i); v = mix(v, on[i], k); h += k * hot[i]; }
        vec4 a = texture2D(lit, t, -.4), b = texture2D(dark, t, -.4); vec4 c = vec4(sqrt(max(mix(b.rgb * b.rgb, a.rgb * a.rgb, v), 0.)) * (1. + .09 * h), a.a);
        float s = max(max(inside(6), inside(7)), inside(8));
        if (s > 0.) { vec2 p = (vec2(q.x, q.y - carUp) - cab.xy) / (cab.zw - cab.xy); if (p.x > 0. && p.y > 0. && p.x < 1. && p.y < 1.) { vec4 k = texture2D(car, p, -.4) * s; k.rgb *= .12 + .88 * carOn; c = k + c * (1. - k.a); } }
        gl_FragColor = min(c, vec4(c.a)) * op * edge; }`,
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 999; scene.add(mesh); invalidate();
  const turn = makeTurn({ scene, renderer, small, rest: u, rooms, pitch, DIST, YAW, PITCH_, AIM, WM, HM }); let mid = [0, 0, 60, 1, 1];
  return {
    mesh, turn, /** turned by t: the turned pictures lie over the rest picture */ turned(t) { mesh.visible = turn.show(t, 1, ...mid) < 1; }, get opacity() { return u.op.value; }, set opacity(v) { u.op.value = v; mesh.visible = v > .002; },
    /** where the aim point is on screen, in pixels, and how many pixels a metre is */
    put(x, y, px, W, H) { mid = [x, y, px, W, H]; u.mid.value.set(x / W * 2 - 1, 1 - y / H * 2); u.size.value.set(WM * px / W * 2, HM * px / H * 2); u.soft.value = .7 / px; },
    set(v, hot, all, carOn, carY) { u.on.value = v; u.hot.value = hot; u.all.value = all; u.carOn.value = carOn; u.carUp.value = (carY - pitch) * cp / HM; },
  };
}
