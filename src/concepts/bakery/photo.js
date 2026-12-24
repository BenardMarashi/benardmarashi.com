// Photo-quality pictures laid exactly over the live model: one flat picture of the whole bakery from the resting camera, and wide ones hung around
// the visitor's head in some rooms. Each is fetched when it is about to be needed, and only ever shown for a state it was rendered in.
import { makeTurn } from './turn.js';
import { BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector3, Vector4 } from 'three';
const R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DIST = 35.2847, HIGH = 2 * DIST * Math.tan(12 * R) * 1.26, WIDE = 184, TALL = 104;
// view: [light states rendered: '' all on, l lights off, o ovens off, lo both], has: part of the picture again with the shelves empty (left, bottom, right, top)
export const PHOTOS = {
  overview: { v: ['', 'l', 'o', 'lo'] },
  case: { v: ['', 'l', 'o', 'lo'], bare: [.20479, .10577, .5793, .53103] },
  ovens: { v: ['', 'l', 'o', 'lo'] },
  seating: { v: ['', 'l', 'o', 'lo'] },
  street: { v: ['', 'l'] }, bench: { v: ['', 'l'] }, proof: { v: ['', 'l'] }, flour: { v: ['', 'l'] },
  shop: { v: ['', 'l', 'o', 'lo'], bare: [.3461, .21635, .62179, .56294] },
};
const EYE = [-5.126097, -18.663623, 25.315021], AIM = [6.9, 3.35, .5];

export function makePhotos({ scene, renderer, invalidate, V, views, small, keep }) {
  const cache = new Map(), blank = new Texture(), maskC = document.createElement('canvas'); maskC.width = 1024; maskC.height = 580; const mg = maskC.getContext('2d'), mask = new CanvasTexture(maskC); mask.colorSpace = NoColorSpace; mask.flipY = true;
  const u = { t0: { value: blank }, t1: { value: blank }, t2: { value: blank }, t3: { value: blank }, bare: { value: blank }, full: { value: blank }, dim: { value: 0 }, mask: { value: mask }, w: { value: new Vector4(1, 0, 0, 0) }, rect: { value: new Vector4(0, 0, 1, 1) }, sold: { value: 0 }, op: { value: 0 } };
  const mat = new ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform sampler2D t0, t1, t2, t3, bare, full, mask; uniform vec4 w, rect; uniform float sold, op, dim;
      void main(){ vec4 c = vec4(0.); if (w.x > 0.) c += w.x * texture2D(t0, q, -.45); if (w.y > 0.) c += w.y * texture2D(t1, q, -.45); if (w.z > 0.) c += w.z * texture2D(t2, q, -.45); if (w.w > 0.) c += w.w * texture2D(t3, q, -.45);
        if (sold > 0.) { vec2 e = (q - rect.xy) / (rect.zw - rect.xy); if (e.x > 0. && e.y > 0. && e.x < 1. && e.y < 1.) {
          vec4 b = texture2D(bare, e, -.45); if (dim > .002) { vec3 n = vec3(0.); if (w.x > 0.) n += w.x * textureLod(t0, q, 4.5).rgb; if (w.y > 0.) n += w.y * textureLod(t1, q, 4.5).rgb; if (w.z > 0.) n += w.z * textureLod(t2, q, 4.5).rgb; if (w.w > 0.) n += w.w * textureLod(t3, q, 4.5).rgb; b.rgb *= (n + .003) / (textureLod(full, q, 4.5).rgb + .003); } // lamps off: the empty shelf is as dark as what stood there
          c = mix(c, b, smoothstep(.15, .7, texture2D(mask, q).r)); } } gl_FragColor = c * op; }` });
  const mesh = new Mesh(new BufferGeometry(), mat); mesh.renderOrder = 999; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  const vars = ['', 'l', 'o', 'lo'], file = (n, v) => `bakery-photo-${n}${v ? `-${v}` : ''}${small ? '-s' : ''}.webp`;
  function load(f) {
    let c = cache.get(f); if (c) { cache.delete(f); cache.set(f, c); return c.tex; } c = { tex: null }; cache.set(f, c);
    for (const [o, old] of cache) { if (cache.size <= (small ? 6 : 10)) break; if (o !== f && !(shown && o.includes(`-${shown}`))) { old.tex?.dispose(); old.gone = true; cache.delete(o); } }
    fetch(`/work/${f}`).then((r) => { if (!r.ok) throw new Error(f); return r.blob(); }).then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' })).then((im) => {
      const t = new Texture(im); t.colorSpace = NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.needsUpdate = true; renderer.initTexture(t); im.close(); if (c.gone) { t.dispose(); return; } c.tex = t; invalidate();
    }).catch(() => { c.bad = true; }); return null;
  }
  const turn = makeTurn({ scene, renderer, invalidate, small, rest: u });
  let shown = '', yaw0 = 0, solo = false, hidden = [], soldKey = '';
  const flat = (() => { // the picture stands upright to the resting camera, through the middle of the building
    const e = V(...EYE), a = V(...AIM), m = new Matrix4().lookAt(e, a, new Vector3(0, 1, 0)), x = new Vector3(), y = new Vector3(), z = new Vector3(); m.extractBasis(x, y, z); const c = a.clone().addScaledVector(x, .0827 * HIGH).addScaledVector(y, -.1285 * HIGH), g = new BufferGeometry(), p = [];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(...c.clone().addScaledVector(x, i * HIGH * 1.36 / 2).addScaledVector(y, j * HIGH / 2)); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g;
  })(), round = {};
  function sphere(n) {
    if (round[n]) return round[n]; const e = V(...views[n].p), l = V(...views[n].l), yaw = Math.atan2(l.x - e.x, l.z - e.z), nx = 96, ny = 56, pos = [], uv = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = yaw - (i / nx - .5) * WIDE * R, b = (j / ny - .5) * TALL * R; pos.push(e.x + Math.sin(a) * Math.cos(b) * 2, e.y + Math.sin(b) * 2, e.z + Math.cos(a) * Math.cos(b) * 2); uv.push(i / nx, j / ny); if (i < nx && j < ny) { const q = j * (nx + 1) + i; ix.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.userData = { e, yaw }; return (round[n] = g);
  }
  const at = (n, p) => { const { e, yaw } = sphere(n).userData, d = p.clone().sub(e), r = d.length(); let a = yaw - Math.atan2(d.x, d.z); a = Math.atan2(Math.sin(a), Math.cos(a)); return [.5 + a / (WIDE * R), .5 + Math.asin(d.y / r) / (TALL * R), r]; };
  /** pieces the visitor took: paint their places with the empty shelf */
  function sell(n, gone) {
    const key = n + gone.map(([id, s]) => id + s.i).join(); if (key === soldKey) return; soldKey = key; const W = maskC.width, H = maskC.height; mg.globalCompositeOperation = 'source-over'; mg.fillStyle = '#000'; mg.fillRect(0, 0, W, H); mg.globalCompositeOperation = 'lighter';
    for (const [id, s] of gone) { const c = s.p.clone(); c.y += id === 'loaf' ? .06 : .026; const [x, y, r] = at(n, c), k = id === 'loaf' ? .17 : id === 'croissant' ? .115 : .092, rx = k / r / (WIDE * R) * W, ry = k * (id === 'loaf' ? .7 : .62) / r / (TALL * R) * H; mg.save(); mg.translate(x * W, (1 - y) * H); mg.scale(rx, ry); const g = mg.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#fff'); g.addColorStop(.72, '#fff'); g.addColorStop(1, '#000'); mg.fillStyle = g; mg.beginPath(); mg.arc(0, 0, 1, 0, 7); mg.fill(); mg.restore(); }
    mask.needsUpdate = true;
  }
  return {
    mesh, turn, has: (n) => !!PHOTOS[n], want(n, all) { const p = PHOTOS[n]; if (!p) return; load(file(n, '')); if (p.bare) load(`bakery-photo-${n}-bare${small ? '-s' : ''}.webp`); if (all) for (const v of p.v) load(file(n, v)); },
    /** n: the picture that fits this moment, or ''. L, O: lights and ovens, 0 to 1. gone: pieces taken from the shelves */
    step(dt, n, L, O, gone, instant, yaw, orb, W, H) {
      const p = PHOTOS[n]; let ok = !!p; const w = [L * O, (1 - L) * O, L * (1 - O), (1 - L) * (1 - O)], tex = [];
      if (ok) for (let i = 0; i < 4; i++) if (w[i] > .002) { let v = vars[i]; if (!p.v.includes(v)) v = v.replace('o', ''); /* the ovens do not reach this room */ if (!p.v.includes(v)) ok = false; else if (!(tex[i] = load(file(n, v)))) ok = false; }
      let bare = null; if (ok && gone.length && p.bare) { bare = load(`bakery-photo-${n}-bare${O < .5 ? '-o' : ''}${small ? '-s' : ''}.webp`); if (!bare) ok = false; if (L < .998) { const f = load(file(n, O < .5 && p.v.includes('o') ? 'o' : '')); if (f) u.full.value = f; else ok = false; } }
      const was = u.op.value; let to = ok ? 1 : 0; if (ok && shown !== n) { if (was < .02) { shown = n; mesh.geometry = n === 'overview' ? flat : sphere(n); yaw0 = n === 'overview' ? 0 : 1; } else to = 0; }
      if (ok && shown === n) { for (let i = 0; i < 4; i++) if (tex[i]) u['t' + i].value = tex[i]; u.w.value.set(...w.map((x) => (x > .002 ? x : 0))); u.sold.value = bare ? 1 : 0; u.dim.value = 1 - L; if (bare) { u.bare.value = bare; u.rect.value.set(...p.bare); sell(n, gone); } }
      u.op.value = instant || to === was ? to : to > was ? Math.min(1, was + dt / .55) : Math.max(0, was - dt / .26); mesh.visible = u.op.value > .002; if (turn.show(yaw, shown === 'overview' ? u.op.value : 0, orb, W, H) === 1) mesh.visible = false; const full = u.op.value === 1;
      if (full !== solo) { solo = full; if (full) { hidden = scene.children.filter((o) => o !== mesh && o !== turn.mesh && o.visible && !o.isLight && !keep.includes(o)); for (const o of hidden) o.visible = false; } else { for (const o of hidden) o.visible = true; hidden = []; } }
      return u.op.value !== was || (to === 1 && was < 1);
    },
    limit(look, fov, aspect, side = 0, up = 0, dip = 0) { if (!mesh.visible || !yaw0) return; const t = Math.tan(fov * R / 2), h = Math.atan2(t * aspect * (1 + 2 * side), Math.max(.2, Math.cos(dip) - t * Math.sin(dip))), y = Math.max(.05, WIDE * R / 2 - h - .1), v = Math.max(.02, TALL * R / 2 - Math.atan(t * (1 + 2 * up)) - .1); look.y = clamp(look.y, -y, y); look.p = clamp(look.p, -v, v); },
    get opacity() { return u.op.value; }, get solo() { return solo; },
  };
}
