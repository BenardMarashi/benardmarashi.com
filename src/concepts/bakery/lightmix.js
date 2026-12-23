// The building's light is baked once per lamp, oven and sun position. Here those grey layers are tinted and added up on the GPU into one lightmap,
// again each time a switch or the clock changes. Two atlases: the building (Struct) and what is in it (Stuff).
import { Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, Texture, UnsignedByteType, Vector3, WebGLRenderTarget } from 'three';
import { layers, probes, scales } from './light.js';

const N = layers.length, SETS = ['Struct', 'Stuff'];
async function image(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
const texture = (img) => { const t = new Texture(img); t.format = RedFormat; t.type = UnsignedByteType; t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t; };

export function createLight(renderer, size = 2048) {
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1), tint = layers.map(() => new Vector3()), sets = {};
  for (const s of SETS) {
    const target = new WebGLRenderTarget(512, 512, { type: HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); target.texture.channel = 1; target.texture.flipY = false; target.texture.anisotropy = 4;
    const mat = new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tint: { value: tint }, scale: { value: layers.map((n) => scales[s][n]) }, sheet: { value: null }, hi: { value: layers.map(() => 0) }, ...Object.fromEntries(layers.map((n, i) => ['t' + i, { value: null }])) },
      vertexShader: 'varying vec2 u; void main(){ u = vec2(uv.x, uv.y); gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform vec3 tint[${N}]; uniform float scale[${N}], hi[${N}]; uniform sampler2D sheet, ${layers.map((_, i) => 't' + i).join(', ')};
        float cell(float i){ vec2 c = vec2(mod(i, 4.), floor(i / 4.)); return texture2D(sheet, (c + clamp(u, .001, .999)) / vec2(4., 3.)).r; }
        void main(){ vec3 s = vec3(0.); float v; ${layers.map((_, i) => `v = hi[${i}] > .5 ? texture2D(t${i}, u).r : cell(${i}.); v = pow(v, 2.2) * scale[${i}]; s += v * tint[${i}];`).join('\n')}
        // light that has bounced a few times is weaker and picks up the warm floor and the red trim
        float l = dot(s, vec3(.3, .6, .1)); s *= mix(vec3(1.07, .99, .93), vec3(1.), smoothstep(0., .8, l)); gl_FragColor = vec4(s, 1.); }` });
    const scene = new Scene(); scene.add(new Mesh(new PlaneGeometry(2, 2), mat)); sets[s] = { target, mat, scene, ready: false };
  }
  let dirty = false; const zone = Object.fromEntries(Object.keys(probes).map((k) => [k, new Color()])); const hiTask = []; let hiOn = false;
  const api = {
    zone, texture: (s) => sets[s].target.texture,
    async low(...which) { await Promise.all(which.map(async (s) => { const t = texture(await image(`/work/bakery-tex-l-${s}.webp`)); sets[s].mat.uniforms.sheet.value = t; sets[s].ready = true; })); dirty = true; },
    /** full resolution for the layers that are lit right now; the others follow when a switch or the clock needs them, and use the small sheet until then */
    high() { hiOn = true; return Promise.all(layers.map((n, i) => { if (tint[i].x + tint[i].y + tint[i].z < .004) return; return hiTask[i] ??= (async () => {
      const ims = await Promise.all(SETS.map((s) => image(`/work/bakery-tex-l-${s}-${n}.webp`)));
      for (const [k, im] of ims.entries()) { const { mat, target } = sets[SETS[k]], t = texture(im), q = Math.min(size, im.width); renderer.initTexture(t); mat.uniforms['t' + i].value = t; mat.uniforms.hi.value[i] = 1; if (target.width !== q) target.setSize(q, q); await new Promise(requestAnimationFrame); }
      dirty = true; api.onchange?.(); })().catch((e) => { hiTask[i] = null; throw e; }); })); },
    /** t: { layer: [r, g, b] } */
    set(t) { layers.forEach((n, i) => { tint[i].fromArray(t[n] ?? [0, 0, 0]); }); for (const k in probes) { let r = 0, g = 0, b = 0; probes[k].forEach((v, i) => { r += v * tint[i].x; g += v * tint[i].y; b += v * tint[i].z; }); zone[k].setRGB(r, g, b); } dirty = true; if (hiOn) api.high().catch(() => {}); },
    mix() { if (!dirty) return false; dirty = false; const was = renderer.getRenderTarget(), tm = renderer.toneMapping; for (const s of SETS) if (sets[s].ready) { renderer.setRenderTarget(sets[s].target); renderer.render(sets[s].scene, cam); } renderer.setRenderTarget(was); return true; },
  };
  return api;
}
