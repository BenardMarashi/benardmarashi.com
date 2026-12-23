// Photo-quality rooms: a wide picture rendered in advance, hung around the visitor's head at the room's own viewpoint.
// It is fetched when somebody heads for the room, fades in once they stand there, and fades out as they leave.
import { BufferAttribute, BufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, SRGBColorSpace, Texture } from 'three';
const D2R = Math.PI / 180;
// what exists: deck/room, all of them at sea at noon; anywhere else the live room stays
const PHOTOS = Object.fromEntries(Object.entries({ '6/salon': 'salon', '6/bedroom': 'bedroom', '6/galley': 'galley', '5/living': 'living', '5/cabin': 'cabin', '5/charts': 'charts' }).map(([k, src]) => [k, { src, wide: 184, high: 104 }]));

export function makePhotos(scene, renderer, invalidate, small) {
  const cache = new Map(), mat = new MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false }), mesh = new Mesh(new BufferGeometry(), mat);
  mesh.renderOrder = 999; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); let shown = '', yaw0 = 0, solo = false, hidden = [];
  const key = (S) => (S.mode === 'room' && S.place === 'sea' ? `${S.deck}/${S.room}` : '');
  let cur = null; const keep = small ? 2 : 3;
  function load(k) {
    const p = PHOTOS[k]; if (!p) return null; let c = cache.get(k); if (c) { cache.delete(k); cache.set(k, c); return c; } c = { tex: null }; cache.set(k, c);
    for (const [o, old] of cache) { if (cache.size <= keep) break; if (o !== k && o !== cur) { old.tex?.dispose(); old.gone = true; cache.delete(o); } }
    fetch(`/work/ship-photo-${p.src}${small ? '-s' : ''}.webp`).then((r) => { if (!r.ok) throw new Error(p.src); return r.blob(); }).then((b) => createImageBitmap(b, { imageOrientation: 'flipY' })).then((im) => {
      const t = new Texture(im); t.colorSpace = SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; renderer.initTexture(t); im.close(); if (c.gone) { t.dispose(); return; } c.tex = t; invalidate();
    }).catch(() => { setTimeout(() => { if (cache.get(k) === c) cache.delete(k); }, 15000); }); return c;
  }
  function hang(k, yaw, id) {
    const p = PHOTOS[k], nx = 96, ny = 56, pos = new Float32Array((nx + 1) * (ny + 1) * 3), uv = new Float32Array((nx + 1) * (ny + 1) * 2), ix = []; let n = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = yaw + Math.PI - (i / nx - 0.5) * p.wide * D2R, b = (j / ny - 0.5) * p.high * D2R; pos.set([Math.sin(a) * Math.cos(b) * 2, Math.sin(b) * 2, Math.cos(a) * Math.cos(b) * 2], n * 3); uv.set([i / nx, j / ny], n * 2); n++; if (i < nx && j < ny) { const q = j * (nx + 1) + i; ix.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } }
    mesh.geometry.dispose(); const g = mesh.geometry = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(ix); mat.side = 2; mat.map = cache.get(k).tex; mat.needsUpdate = true; shown = id; cur = k; yaw0 = yaw;
  }
  return {
    want: (S) => { load(key(S)); },
    // still: the visitor has arrived and the camera is no longer travelling
    step(dt, S, still, at, homeYaw, instant) {
      const k = key(S), c = still ? load(k) : null, on = !!c?.tex, id = on ? k : ''; if (on && shown !== id) { if (mat.opacity < 0.02 || !shown) hang(k, homeYaw, id); else { mat.opacity = Math.max(0, mat.opacity - dt / 0.3); return true; } }
      const to = on && shown === id ? 1 : 0, was = mat.opacity; mat.opacity = instant || to === was ? to : to > was ? Math.min(1, was + dt / 0.9) : Math.max(0, was - dt / 0.28); mesh.visible = mat.opacity > 0.002; const full = mat.opacity === 1; if (full !== solo) { solo = full; if (full) { hidden = scene.children.filter((o) => o !== mesh && o.visible); hidden.forEach((o) => { o.visible = false; }); } else { hidden.forEach((o) => { o.visible = true; }); hidden = []; } } mesh.position.copy(at);
      return mat.opacity !== was;
    },
    // how far to either side the view may turn and still lie inside the picture
    reach(fov, aspect) { const p = PHOTOS[cur]; return mesh.visible && p ? Math.max(0.05, (p.wide * D2R) / 2 - Math.atan(Math.tan((fov * D2R) / 2) * aspect) - 0.02) : 1.6; },
    get opacity() { return mat.opacity; },
    drop() { for (const c of cache.values()) c.tex?.dispose(); cache.forEach((c) => { c.gone = true; }); cache.clear(); shown = ''; cur = null; mat.map = null; mat.opacity = 0; mesh.visible = false; if (solo) { hidden.forEach((o) => { o.visible = true; }); hidden = []; solo = false; } },
  };
}
