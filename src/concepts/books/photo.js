// The shelf at rest is a photograph, laid over the live model: every point of a book takes its colour from where it stood in the picture, so the
// picture turns, leans and slides with the books and two pictures melt into each other while they move. Whatever the camera of the picture could
// not see (found with a depth map drawn here) keeps the live shading, and so does everything when a picture is missing. The joinery has a picture of
// its own to each, with the shade of the books but without the books. Pictures: models-src/photo/books.py
import { DepthTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, NoColorSpace, PerspectiveCamera, Texture, UnsignedIntType, Vector4, WebGLRenderTarget } from 'three';

const N = 60, F = 420;
/** The four cameras of the photographer: where it looks (cm), how far above it stands, and the size of the frame there. */
export const VIEW = { shot: { y: 8.06, up: 23, w: 92, h: 52 }, shelf: { x: 0, y: 14, up: 17.06, w: 170, h: 104 }, counter: { x: 18, y: -79.6, up: 28, w: 150, h: 90 } }, DIST = 161, CROP = 0.46;
export function lens(v, x = v.x) {
  const c = new PerspectiveCamera(2 * Math.atan(v.h / 2 / Math.hypot(DIST, v.up)) * 180 / Math.PI, v.w / v.h, N, F); c.position.set(x, v.y + v.up, DIST); c.lookAt(x, v.y, 0); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c;
}
const vp = (c) => new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
const G = { pA: { value: null }, pB: { value: null }, wA: { value: null }, wB: { value: null }, dA: { value: null }, dB: { value: null }, rA: { value: new Vector4(0, 0, 1, 1) }, rB: { value: new Vector4(0, 0, 1, 1) }, pMix: { value: 0 }, pOnA: { value: 0 }, pOnB: { value: 0 }, pWall: { value: 1 }, pDen: { value: 1 }, pE: { value: null }, pC: { value: null }, pOnE: { value: 0 }, pOnC: { value: 0 }, vE: { value: vp(lens(VIEW.shelf)) }, vC: { value: vp(lens(VIEW.counter)) } };

/** Teach a material to wear the pictures. wall: joinery, which may also use the picture of the empty shelf, darkened by the live shadows. */
export function wear(m, wall = false) {
  const u = { mA: { value: new Matrix4() }, mB: { value: new Matrix4() }, pOwn: { value: 1 } }, was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.userData.p = u;
  m.customProgramCacheKey = () => key + (wall ? 'wearW' : 'wear');
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); Object.assign(s.uniforms, G, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 home; varying vec4 vPA, vPB; uniform mat4 mA, mB; ${wall ? 'varying vec4 vPE, vPC; varying float vHy; uniform mat4 vE, vC;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n vec4 hm = vec4(home, 1.); vPA = mA * hm; vPB = mB * hm; ${wall ? 'vPE = vE * hm; vPC = vC * hm; vHy = home.y;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vPA, vPB; uniform sampler2D ${wall ? 'wA, wB, pE, pC' : 'pA, pB, dA, dB'}; uniform vec4 rA, rB; uniform float pMix, pOnA, pOnB, pOwn, pWall, pDen; ${wall ? 'varying vec4 vPE, vPC; varying float vHy; uniform float pOnE, pOnC;' : ''}
      float inside(vec2 t, float f){ vec2 b = min(t, 1. - t); return smoothstep(0., f, min(b.x, b.y)); }
      vec2 at(vec4 p, vec4 r){ return (p.xy / p.w * .5 + .5 - r.xy) / r.zw; }
      // seen: 0 where the photographer could not see this point, or saw it so aslant that the picture would smear
      float seen(sampler2D s, sampler2D d, vec4 p, vec4 r, out vec2 t){ vec2 q = p.xy / p.w * .5 + .5; t = (q - r.xy) / r.zw; vec2 o = 1.3 / vec2(textureSize(d, 0)); float z = max(texture2D(d, q).r, max(max(texture2D(d, q + vec2(o.x, 0.)).r, texture2D(d, q - vec2(o.x, 0.)).r), max(texture2D(d, q + vec2(0., o.y)).r, texture2D(d, q - vec2(0., o.y)).r))), e = ${(2 * N * F).toFixed(1)} / (${(F + N).toFixed(1)} - (2. * z - 1.) * ${(F - N).toFixed(1)}); vec2 n = vec2(textureSize(s, 0)), x = dFdx(t) * n, y = dFdy(t) * n; return inside(t, .035) * smoothstep(.5, .85, sqrt(abs(x.x * y.y - x.y * y.x)) / pDen) * (1. - smoothstep(.5, 1.1, p.w - e)); }`)
      .replace('void main() {', `${wall ? '#include <shadowmask_pars_fragment>\n' : ''}void main() {`)
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
      { vec3 c = gl_FragColor.rgb; vec2 t;
        ${wall ? `if (pOnE + pOnC > 0.) { vec3 dim = mix(vec3(.60, .57, .70), vec3(1.), vHy < -2.9 && vHy > -60. ? 1. : getShadowMask()); // the shelf keeps the shade of its books to itself
          vec2 e = vPE.xy / vPE.w * .5 + .5; c = mix(c, texture2D(pE, e).rgb * dim, pOnE * inside(e, .04)); e = vPC.xy / vPC.w * .5 + .5; c = mix(c, texture2D(pC, e).rgb * dim, pOnC * inside(e, .18)); }
        t = at(vPA, rA); float a = pOnA * inside(t, .035) * (1. - pMix); vec3 A = texture2D(wA, t, -.5).rgb; t = at(vPB, rB); float b = pOnB * inside(t, .035) * pMix; vec3 B = texture2D(wB, t, -.5).rgb;
        c = mix(c, (A * a + B * b) / max(a + b, 1e-4), (a + b) * pWall);` : `if (pOwn > 0.) { float a = seen(pA, dA, vPA, rA, t) * pOnA; vec3 A = texture2D(pA, t, -.5).rgb; float b = seen(pB, dB, vPB, rB, t) * pOnB; vec3 B = texture2D(pB, t, -.5).rgb;
          float k = max(a * (1. - smoothstep(.65, 1., pMix)), b * smoothstep(0., .35, pMix)); a *= 1. - pMix; b *= pMix; c = mix(c, (A * a + B * b) / max(a + b, 1e-4), k * pOwn); }`}
        gl_FragColor.rgb = c; }`);
  };
  return m;
}

/** rest(i) answers how everything stands when book i is in front: { x, books: Matrix4[], ends: Matrix4[], face: 0..1 across the frame }.
 *  pose(rest) puts it there, draw(camera, target) draws it plainly; both leave the scene as they found it. */
export function makePhotos({ renderer, books, ends, rest, draw, invalidate, reduced, phone }) {
  const got = new Map(), dir = '/work/books-photo-', small = innerWidth * devicePixelRatio < 1700 ? '-s' : ''; let A = null, B = null, next = null, wall = 1, shelf = 0, counter = 0, latest = -1;
  const load = (n) => fetch(`${dir}${n}.webp`).then((r) => { if (!r.ok) throw new Error(n); return r.blob(); }).then((b) => createImageBitmap(b, { imageOrientation: 'flipY' })).then((im) => {
    const x = new Texture(im); x.colorSpace = NoColorSpace; x.flipY = false; x.generateMipmaps = true; x.minFilter = LinearMipmapLinearFilter; x.magFilter = LinearFilter; x.anisotropy = 4; x.needsUpdate = true; x.userData.w = im.width; renderer.initTexture(x); im.close(); return x; });
  const get = (i) => { const id = books[i].id; if (!got.has(id)) got.set(id, Promise.all([load(id + (phone ? '-m' : small)), load(id + '-wall' + (phone ? '-m' : small))]).then(([tex, back]) => {
    const R = rest(i), cam = lens(VIEW.shot, R.x), V = vp(cam), t = new WebGLRenderTarget(1440, Math.round(1440 * VIEW.shot.h / VIEW.shot.w), { depthTexture: new DepthTexture(1440, Math.round(1440 * VIEW.shot.h / VIEW.shot.w), UnsignedIntType) });
    draw(R, cam, t); const u = Math.min(1 - CROP, Math.max(0, R.face - CROP / 2));
    return { i, tex, back, t, rect: phone ? [u, 0, CROP, 1] : [0, 0, 1, 1], M: R.books.map((m) => V.clone().multiply(m)), E: R.ends.map((m) => V.clone().multiply(m)), V };
  }).catch((e) => { got.set(id, Promise.resolve(null)); return null; })); return got.get(id); };
  const drop = () => { if (got.size < 6) return; for (const [id, p] of got) { if (got.size < 5) break; if ([A, B, next].some((q) => q && books[q.i].id == id) || books[latest]?.id == id) continue; got.delete(id); p.then((q) => { if (q && q != A && q != B && q != next) { q.tex.dispose(); q.back.dispose(); q.t.dispose(); } else if (q) got.set(id, p); }); } };
  const hang = (q, k) => { G['p' + k].value = q?.tex ?? null; G['w' + k].value = q?.back ?? null; G['d' + k].value = q?.t.depthTexture ?? null; if (!q) return; G['r' + k].value.set(...q.rect); books.forEach((b, i) => { for (const m of b.mats) m.userData.p['m' + k].value.copy(q.M[i]); }); ends.forEach((e, i) => e.userData.mat.userData.p['m' + k].value.copy(q.E[i])); for (const m of api.joinery) m.userData.p['m' + k].value.copy(q.V); };
  const api = {
    joinery: [], get on() { return G.pOnA.value * (1 - G.pMix.value) + G.pOnB.value * G.pMix.value; }, get wall() { return wall * api.on; }, get plain() { return Math.max(wall * api.on, shelf); },
    /** The picture for book i. Answers whether there is one. */
    async want(i) { latest = i; const q = await get(i); if (latest != i) return !!q; if (q && q != B) next = q; if (q && B == q) next = null; drop(); invalidate(); if (q && !G.pE.value && !api.asked) { api.asked = true; load('shelf' + (phone ? '-s' : '')).then((x) => { G.pE.value = x; invalidate(); }).catch(() => {}); } return !!q; },
    /** px: pixels of the canvas for a centimetre of shelf */
    set px(v) { if (B) G.pDen.value = B.tex.userData.w / (phone ? VIEW.shot.w * CROP : VIEW.shot.w) / v; },
    fetch: (i) => { if (books[i]) get(i); },
    counter() { if (api.askedC) return; api.askedC = true; load('counter' + (phone ? '-s' : '')).then((x) => { G.pC.value = x; invalidate(); }).catch(() => {}); },
    /** still: nothing is missing from the row, so the shadows in the picture are true. Answers whether something is fading. */
    step(dt, still) {
      let move = false; const run = (v, to, d) => { if (v == to) return v; move = true; return reduced ? to : v < to ? Math.min(to, v + dt / d) : Math.max(to, v - dt / d); };
      if (next && (!B || G.pMix.value >= 1 || !A)) { if (!B) { B = next; hang(B, 'B'); hang(null, 'A'); G.pMix.value = 1; G.pOnA.value = 0; G.pOnB.value = 0; } else if (G.pOnB.value >= 1 || !A) { A = B; B = next; hang(A, 'A'); hang(B, 'B'); G.pOnA.value = G.pOnB.value; G.pOnB.value = 1; G.pMix.value = 0; } next = B == next ? null : next; move = true; }
      if (B) { G.pOnB.value = run(G.pOnB.value, 1, 0.5); G.pMix.value = run(G.pMix.value, 1, next ? 0.16 : 0.5); }
      wall = G.pWall.value = run(wall, still ? 1 : 0, 0.3); shelf = G.pOnE.value = run(shelf, G.pE.value ? 1 : 0, 0.5); counter = G.pOnC.value = run(counter, G.pC.value ? 1 : 0, 0.5); return move;
    },
  };
  return api;
}
