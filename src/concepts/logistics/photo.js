// The yard as photographs, laid over the live models from the eye they were taken with: every truck carries its own picture and shadow with it,
// so trucks can drive and the view can lean without a seam between picture and model. Rendered by models-src/photo/logi_build.py and logi_render.py.
import { InstancedBufferAttribute, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, ShaderMaterial, NoColorSpace, Texture, Vector4 } from 'three';

const WIDE = 58, TALL = 24, BAND = '.12, .92'; // metres the pictures cover at the point looked at; the trucks' pictures only keep this part of the height
const EL = 55 * Math.PI / 180, DIST = 664 * (40.6 / 1440) / 2 / Math.tan(4.5 * Math.PI / 180);

export async function loadPictures(renderer, small) {
  const max = renderer.capabilities.getMaxAnisotropy();
  const load = async (n) => {
    const r = await fetch(`/work/logistics-photo-${n}.webp`); if (!r.ok) throw new Error(`picture ${n}`);
    const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY' }), t = new Texture(im); t.flipY = false; t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = Math.min(8, max); t.needsUpdate = true; return t;
  };
  const s = small ? '-s' : '', [yard, a, b, shade] = await Promise.all([load('yard' + s), load('a' + s), load('b' + s), load('shade')]);
  const cam = new PerspectiveCamera(2 * Math.atan(TALL / 2 / DIST) * 180 / Math.PI, WIDE / TALL, 20, 400); cam.position.set(0, 3 + DIST * Math.sin(EL), 6.85 + DIST * Math.cos(EL)); cam.lookAt(0, 3, 6.85); cam.updateMatrixWorld();
  const u = { yard: { value: yard }, a: { value: a }, b: { value: b }, shade: { value: shade }, eye: { value: new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) }, at: { value: Array.from({ length: 10 }, () => new Vector4(0, 0, 1, 0)) }, cab: { value: new Array(10).fill(0) } };

  const vs = /* glsl */`uniform mat4 eye, rest; varying vec4 seen; varying vec3 w; varying float odd;
#ifdef TRUCK
#ifdef USE_INSTANCING
attribute vec4 r0, r1, r2, r3; attribute float side;
#else
uniform float side;
#endif
#endif
void main(){ vec4 p = vec4(position, 1.), home; odd = 0.;
#ifdef USE_INSTANCING
  vec4 now = modelMatrix * instanceMatrix * p;
#else
  vec4 now = modelMatrix * p;
#endif
  home = now;
#ifdef TRUCK
  odd = side;
#ifdef USE_INSTANCING
  home = mat4(r0, r1, r2, r3) * p;
#else
  home = rest * p;
#endif
#endif
  seen = eye * home; w = now.xyz; gl_Position = projectionMatrix * viewMatrix * now; }`;
  const fs = /* glsl */`varying vec4 seen; varying vec3 w; varying float odd; uniform sampler2D yard, a, b, shade; uniform vec4 at[10]; uniform float cab[10];
void main(){ vec2 q = .5 + .5 * seen.xy / seen.w;
#ifdef TRUCK
  const vec2 band = vec2(${BAND}); q.y = 1. - (1. - q.y - band.x) / (band.y - band.x); vec3 c = odd > .5 ? texture2D(b, q).rgb : texture2D(a, q).rgb;
#else
  vec3 c = texture2D(yard, q).rgb;
#ifdef GROUND
  vec3 k = vec3(1.);
  for (int i = 0; i < 10; i++) { vec2 d = w.xz - at[i].xy; d = vec2(d.x * at[i].z - d.y * at[i].w, d.x * at[i].w + d.y * at[i].z); vec2 t = vec2((d.x + 5.) / 14., 1. - (d.y + 3.32) / 24.);
    vec2 e = step(.004, t) * step(t, vec2(.996)); k = min(k, mix(vec3(1.), textureLod(shade, vec2((t.x + 1. - cab[i]) * .5, t.y), 0.).rgb, e.x * e.y)); }
  c *= k;
#endif
#endif
  gl_FragColor = vec4(c, 1.); }`;
  const make = (defines, rest, side) => new ShaderMaterial({ defines, vertexShader: vs, fragmentShader: fs, uniforms: { ...u, rest: { value: rest ?? new Matrix4() }, side: { value: side ?? 0 } }, toneMapped: false });
  const still = make({}), moving = make({ TRUCK: 1 });

  return {
    maps: [yard, a, b, shade], ground: make({ GROUND: 1 }),
    /** things that stay put */ still: (list) => { for (const { im } of list) im.material = still; },
    /** instanced trucks; ids says which trailer each one belongs to. Call while everything is parked. */
    trucks: (list, ids) => { for (const { im } of list) { const n = im.count, m = im.instanceMatrix.array, g = im.geometry = im.geometry.clone(); for (let c = 0; c < 4; c++) { const q = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) q[i * 4 + k] = m[i * 16 + c * 4 + k]; g.setAttribute('r' + c, new InstancedBufferAttribute(q, 4)); } g.setAttribute('side', new InstancedBufferAttribute(Float32Array.from(ids, (i) => i % 2), 1)); im.material = moving; } },
    roof: (o, i) => { o.material = make({ TRUCK: 1 }, o.matrix.clone(), i % 2); },
    /** where trailer i stands now, for its shadow */ moved: (i, x, z, turn) => u.at.value[i].set(x, z, Math.cos(turn), Math.sin(turn)), cab: (i) => { u.cab.value[i] = 1; },
  };
}
