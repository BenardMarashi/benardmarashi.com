// The house at rest is a photo-quality picture; the live model only takes over while someone turns it.
// Two pictures (every lamp on, every lamp off) are mixed room by room as the heat arrives. A third file is a map, not a picture: for every spot it says
// which system it belongs to, which room, and how far along the run it sits. With it the picture shows exactly what the model would:
// ducts colouring as warm air gets there, water moving, and one system picked out in the legend.
// Rendered by models-src/photo/hvac_house.py and hvac_shot.py with the same eye as hero.js.
import { BufferAttribute, BufferGeometry, CustomBlending, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector2, Vector4 } from 'three';

export const DIST = 47;
const BOX = [-26, 15, 8.8], SMALL = [-9.5, 9.5, 8.8]; // metres left, right and up/down from the aim point

export async function makePicture({ scene, renderer, U, small }) {
  const load = async (n, map) => {
    const r = await fetch(`/work/hvac-photo-${n}${small ? '-s' : ''}.webp`); if (!r.ok) throw new Error(n);
    const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: map ? 'none' : 'premultiply', colorSpaceConversion: map ? 'none' : 'default' }), t = new Texture(im);
    t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = !map; t.minFilter = map ? NearestFilter : LinearMipmapLinearFilter; t.magFilter = map ? NearestFilter : LinearFilter; if (!map) t.anisotropy = 4;
    t.needsUpdate = true; renderer.initTexture(t); const size = new Vector2(im.width, im.height); im.close(); return [t, size];
  };
  const [[lit], [dark], [map, size]] = await Promise.all([load('lit'), load('off'), load('map', true)]), B = small ? SMALL : BOX;
  const u = { ...U, lit: { value: lit }, dark: { value: dark }, map: { value: map }, ms: { value: size }, mid: { value: new Vector2() }, px: { value: new Vector2(1, 1) }, box: { value: new Vector4(B[0], -B[2], B[1], B[2]) }, op: { value: 1 } };
  const m = new ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    // the plane reaches 8 m below the picture: deep soil, for tall windows
    vertexShader: 'varying vec2 m; uniform vec2 mid, px; uniform vec4 box; void main(){ m = vec2(mix(box.x, box.z, position.x), mix(box.y - 8., box.w, position.y)); gl_Position = vec4(mid + m * px, 0., 1.); }',
    fragmentShader: /* glsl */`varying vec2 m; uniform sampler2D lit, dark, map; uniform vec2 ms; uniform vec4 box; uniform float op, uTime, uWarm, uFire, uIso, uSel, uFlow, uRoom[8];
float h1(vec2 p){ p = fract(p * .3183 + .1) * 17.; return fract(p.x * p.y * (p.x + p.y)); }
float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
vec3 state(vec2 texel, vec3 on, vec3 no){
  vec3 d = floor(texture2D(map, (texel + .5) / ms).rgb * 255. + .5); float id = floor(d.r / 4. + .5), room = floor(id / 8.), sys = id - room * 8., run = (d.g + floor(d.b / 16. + .5) / 16.) / 255.;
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
void main(){
  vec2 q = (m - box.xy) / (box.zw - box.xy); float edge = smoothstep(0., 1.5, min(m.x - box.x, box.z - m.x)), deep = smoothstep(2.6, .2, m.y - box.y); vec2 t = vec2(q.x, max(q.y, .002));
  vec4 a = texture2D(lit, t, -.4), b = texture2D(dark, t, -.4); float al = max(a.a, .001); if (a.a < .004) discard;
  vec3 on = a.rgb / al, no = b.rgb / max(b.a, .001); on *= on; no *= no;
  vec2 p = t * ms - .5, i = floor(p), f = p - i;
  vec3 c = mix(mix(state(i, on, no), state(i + vec2(1, 0), on, no), f.x), mix(state(i + vec2(0, 1), on, no), state(i + vec2(1, 1), on, no), f.x), f.y);
  c = mix(sqrt(clamp(c, 0., 1.)), vec3(.105, .066, .050), deep);
  gl_FragColor = vec4(c, 1.) * a.a * op * edge; }`,
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; scene.add(mesh); // over the model, under the breath and the snow
  return {
    get opacity() { return u.op.value; }, set opacity(v) { u.op.value = v; mesh.visible = v > .002; },
    /** where the aim point is on screen, in pixels, and how many pixels a metre is */
    put(x, y, ppm, W, H) { u.mid.value.set(x / W * 2 - 1, 1 - y / H * 2); u.px.value.set(ppm / W * 2, ppm / H * 2); },
  };
}
