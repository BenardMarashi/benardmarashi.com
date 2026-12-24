// The gearhead at rest is a photograph, apart and put together; the live model carries it from one to the other and turns under the hand.
// Same parts, same lens, same light (models-src/photo/manuf.py), so the change between them is only a soft fade. In the closed picture the driven
// shaft is left out: the live one turns in that gap.
import { BufferAttribute, BufferGeometry, CustomBlending, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector4 } from 'three';

export const DIST = 77.8, FRAME = { w: [16.4, 10.2], m: [14.4, 10.6], t: [9, 13.2], closed: [6.4, 5.6] };

export function makePhoto({ scene, renderer, invalidate, dense }) {
  const u = { map: { value: null }, rect: { value: new Vector4() }, op: { value: 0 } };
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new Mesh(g, new ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 t; uniform vec4 rect; void main(){ t = position.xy; gl_Position = vec4(mix(rect.xy, rect.zw, t), 0., 1.); }', fragmentShader: 'varying vec2 t; uniform sampler2D map; uniform float op; void main(){ gl_FragColor = texture2D(map, t, -.4) * op; }' }));
  mesh.frustumCulled = false; mesh.renderOrder = 999; mesh.visible = false; scene.add(mesh);
  const got = new Map(); let shown = '';
  function load(n) {
    if (got.has(n)) return got.get(n); got.set(n, null);
    fetch(`/work/manufacturing-photo-${n}${dense ? '' : '-s'}.webp`).then((r) => { if (!r.ok) throw new Error(n); return r.blob(); }).then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' })).then((im) => {
      const x = new Texture(im); x.colorSpace = NoColorSpace; x.flipY = false; x.minFilter = LinearMipmapLinearFilter; x.magFilter = LinearFilter; x.anisotropy = 4; x.needsUpdate = true; renderer.initTexture(x); im.close(); got.set(n, x); invalidate();
    }).catch(() => {}); return null;
  }
  return {
    load, get op() { return u.op.value; },
    /** n: the picture that fits this moment, or ''. x, y: where the middle sits on screen, px: pixels a unit is. Answers whether it is still fading */
    step(dt, n, x, y, px, W, H, cut) {
      const tex = n && load(n), ok = tex && (shown === n || u.op.value === 0); if (ok) { shown = n; u.map.value = tex; }
      const was = u.op.value; u.op.value = cut ? +!!ok : ok ? Math.min(1, was + dt / .35) : Math.max(0, was - dt / .14); mesh.visible = u.op.value > 0;
      if (mesh.visible) { const [a, b] = FRAME[shown[0] === 'c' ? 'closed' : shown.at(-1)], w = a * px / W, h = b * px / H, X = x / W * 2 - 1, Y = 1 - y / H * 2; u.rect.value.set(X - w, Y - h, X + w, Y + h); }
      return u.op.value !== was;
    },
  };
}
