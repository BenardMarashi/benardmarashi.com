// One carrier, four machines. Scrolling drives the work: the saw drops, the lathe tool travels, the cutter indexes round, the pins go home.
import { DirectionalLight, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, PlaneGeometry, ShadowMaterial, Vector3, BoxGeometry, Color } from 'three';
import { createStage, reduced } from '../stage3d.js';
import { finishes, metal, studio } from './metal.js';
import { circle, hole, lathe, merge, prism } from './geo.js';
import { carrierBody, pin, PINS, WINDOWS } from './parts.js';

const { clamp, lerp, degToRad } = MathUtils, ease = (x) => x * x * (3 - 2 * x), at = (q, a, b) => clamp((q - a) / (b - a), 0, 1);
const GAP = 3.28, AXIS = degToRad(130), Q = Math.PI / 2, RAW = 96;
const mesh = (g, m) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

export default async function stages() {
  const canvas = document.getElementById('st'), section = document.getElementById('how'), items = [...document.querySelectorAll('#ops li')];
  const s = await createStage(canvas, { fov: 7, near: 20, far: 200, exposure: 0.9, environment: 1 });
  studio(s.renderer, s.scene, { room: '#4d675c', lift: 0.8 });
  s.renderer.localClippingEnabled = true;
  const m = finishes(), sawn = metal('#ddd7cd', { roughness: 0.38, marks: 0.34, stretch: 0.55, lay: 'milled', pitch: 0.5 });
  const st = [0, 1, 2, 3].map((i) => { const pos = new Group(), g = new Group(); pos.position.x = i * GAP; pos.scale.setScalar(0.01); g.rotation.y = AXIS; pos.add(g); s.scene.add(pos); const c = new Group(); c.position.z = -140; g.add(c); return { pos, g, c }; });

  // 1 saw
  const bar = (z0, z1, face0 = sawn) => { const b = new Group(); b.add(mesh(lathe([[z0, RAW, 0], [z1, RAW, 0]], { seg: 160 }), m.scale), mesh(merge([lathe([[z0, 0.01], [z0, RAW]], { seg: 160 }), lathe([[z1, RAW], [z1, 0.01]], { seg: 160 })]), face0)); return b; };
  st[0].c.add(bar(66, 206), bar(213, 252));
  const blade = new Group(), teeth = []; for (let i = 0; i < 46; i++) teeth.push([-138 + i * 6, -16], [-136.6 + i * 6, -10.5]); teeth.push([138, -16], [138, 14], [-138, 14]);
  blade.add(mesh(prism([teeth], 207.6, 211.4, { b0: 0.3, b1: 0.3 }), m.steel)); st[0].c.add(blade);

  // 2 lathe
  const turn = new Group(); st[1].c.add(turn);
  const done = carrierBody(m, 2), raw = bar(74, 226), cut = mesh(lathe([[0, 0.01], [0, RAW]], { seg: 128 }), m.steel); turn.add(done, raw, cut);
  const keep = new Plane(), rest = new Plane(), clip = (o, p) => o.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); q.material.onBeforeCompile = m.steel.onBeforeCompile; q.material.customProgramCacheKey = m.steel.customProgramCacheKey; q.material.clippingPlanes = [p]; q.material.clipShadows = true; } });
  clip(done, keep); clip(raw, rest);
  const tool = new Group(); tool.add(
    mesh(new BoxGeometry(120, 20, 20).translate(72, -11, 0), new MeshStandardMaterial({ color: '#1b1f20', roughness: 0.42, metalness: 0.7 })),
    mesh(prism([[[0, 0], [18, -7], [25, 11], [7, 18]].map(([x, y]) => [x, y - 4])], -4.5, 0.5, { b0: 0.8, b1: 0.8 }).rotateX(-Q), metal('#d9a53a', { roughness: 0.3, marks: 0, stretch: 0 })),
  ); st[1].c.add(tool); // it works from the near side, facing in
  const profile = (z) => (z < 78 ? lerp(RAW + 2, 88, at(z, 74, 78)) : z < 100 ? 88 : z < 108 ? 43 : z < 139 ? 35 : 28);

  // 3 mill
  const indexer = new Group(); st[2].c.add(indexer); indexer.add(carrierBody(m, 3));
  const plug = (r, [x, y]) => { const p = new Group(); p.add(mesh(lathe([[77.02, 0.01], [77.02, r + 1.8], [79, r]], { seg: 48 }).translate(x, y, 0), m.steel)); indexer.add(p); return p; };
  const jobs = [0, 1, 2, 3, 4, 5].map((k) => { const w = k % 2, h = (w ? WINDOWS : PINS)[k >> 1]; return { w, a: Q + k * Math.PI / 3, plug: plug(w ? 19 : 11.4, h) }; });
  const flute = []; for (let k = 0; k < 4; k++) for (const [r, t] of [[11.2, 0], [11.2, 0.22], [9.6, 0.42], [5.6, 0.62], [5, 0.9], [6.4, 1.2], [9.4, 1.44]]) { const a = k * Q + t; flute.push([r * Math.cos(a), r * Math.sin(a)]); }
  const mill = new Group(); mill.add(mesh(merge([prism([flute], -50, 0, { b0: 0.3, b1: 0.4, twist: 0.045, steps: 40, crease: 0.75 }), lathe([[-50, 0.01], [-50, 11.2, 0.6], [-88, 11.2]].slice(0, 2).concat([[-50, 11.2]]), {}), lathe([[-92, 11.2], [-50, 11.2, 0.6], [-50, 4]], {})]), m.steel),
    mesh(lathe([[-150, 0.01], [-150, 27, 2], [-104, 27, 2], [-90, 18, 1.5], [-90, 10]], {}), metal('#4a5254', { roughness: 0.32, marks: 0.04 })));
  st[2].c.add(mill);

  // 4 press
  const table = new Group(); st[3].c.add(table); table.add(carrierBody(m, 4)); const pins = PINS.map(([x, y]) => { const p = pin(m); p.position.set(x, y, 0); table.add(p); return p; });

  const key = new DirectionalLight('#fff4e4', 2.4); key.castShadow = true; key.shadow.mapSize.set(4096, 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  key.target.position.set(1.5 * GAP, 0, 0); key.position.set(1.5 * GAP - 4, 14, 6); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 3.2, bottom: -3.2, near: 4, far: 26 }); s.scene.add(key, key.target);
  const floor = new Mesh(new PlaneGeometry(60, 30), new ShadowMaterial({ color: '#04100c', opacity: 0.5 })); floor.rotation.x = -Q; floor.position.y = -1; floor.receiveShadow = true; s.scene.add(floor);

  let W = 1, H = 1, phone = false, P = reduced ? 1 : 0, want = P, yaw = 0, wantYaw = 0, spin = 0, focus = 0, wantFocus = 0, was = -1; const n = new Vector3(), v = new Vector3();
  s.onResize((w, h) => { W = w; H = h; phone = w < 760; read(); });
  function read() {
    if (reduced && !phone) return;
    if (phone) {
      const line = innerHeight * 0.62, r = items.map((l) => l.getBoundingClientRect()); let f = 0;
      for (let i = 1; i < 4; i++) f += clamp((line + 60 - r[i].top) / 120, 0, 1);
      wantFocus = f; want = reduced ? 1 : clamp((line - r[0].top) / (r[3].bottom - r[0].top - 60), 0, 1);
    } else { const r = canvas.getBoundingClientRect(); want = clamp((innerHeight * 0.92 - r.top) / (innerHeight * 0.78), 0, 1); }
    s.invalidate();
  }
  function pose() {
    const q = phone ? [0, 1, 2, 3].map((i) => (reduced ? 1 : at(P, i * 0.25, i * 0.25 + 0.23))) : [at(P, 0.02, 0.3), at(P, 0.18, 0.62), at(P, 0.4, 0.86), at(P, 0.66, 1)];
    st.forEach((o) => { o.g.rotation.y = AXIS + yaw; });
    blade.position.y = lerp(150, -128, ease(q[0])); blade.position.x = Math.sin(P * 160) * 5; blade.visible = q[0] < 1 && q[0] > 0.0;
    // lathe
    const z = lerp(70, 224, at(q[1], 0.06, 0.9)), gone = at(q[1], 0.9, 1); turn.rotation.z = spin; cut.position.z = z; cut.visible = raw.visible = q[1] < 0.9;
    tool.visible = gone < 1; { const k = 1 - at(gone, 0.5, 1); tool.position.set(-(profile(z) + gone * 150 + at(1 - q[1], 0.94, 1) * 60), 0, z); tool.scale.set(-k, k, k); }
    st[1].g.updateWorldMatrix(true, true); n.set(0, 0, 1).transformDirection(turn.matrixWorld); v.set(0, 0, z + 0.05).applyMatrix4(turn.matrixWorld);
    rest.setFromNormalAndCoplanarPoint(n, v); keep.setFromNormalAndCoplanarPoint(n.negate(), v);
    // mill
    const u = at(q[2], 0, 0.93) * 6, k = Math.min(5, Math.floor(u)), f = u - k, off = at(q[2], 0.93, 1), J = jobs[k], turnTo = (i) => -i * Math.PI / 3;
    indexer.rotation.z = lerp(turnTo(k), turnTo(Math.min(5, k + 1)), k == 5 ? 0 : ease(at(f, 0.82, 1)));
    const down = q[2] <= 0 ? 0 : ease(at(f, 0.02, 0.3)) * (1 - ease(at(f, 0.62, 0.82))), orb = J.w ? 7.6 * at(f, 0.3, 0.36) * (1 - at(f, 0.56, 0.62)) : 0, oa = f * 24;
    jobs.forEach((j, i) => { j.plug.visible = q[2] < 1 && (i > k || (i == k && f < 0.29)); });
    mill.position.set(Math.cos(oa) * orb, (J.w ? 61 : 63) + Math.sin(oa) * orb, lerp(46, 101, down) - off * 130); mill.rotation.z = -spin * 1.7; mill.visible = off < 1 && q[2] > 0; mill.scale.setScalar(1 - at(off, 0.4, 1));
    // press
    pins.forEach((p, i) => { const e = ease(at(q[3], 0.08 + i * 0.26, 0.4 + i * 0.26)); p.position.z = lerp(-150, 0, e); p.visible = e > 0; p.scale.setScalar(1); });
    // camera
    const e = degToRad(35.5), px = phone ? Math.min(W / 330, H / 300) : Math.min(1.04, W / 1312 * 1.04), cx = phone ? focus * GAP : 1.5 * GAP, dist = H / (px * 100) / 2 / Math.tan(degToRad(3.5));
    s.camera.position.set(cx, Math.sin(e) * dist, Math.cos(e) * dist); s.camera.near = dist * 0.6; s.camera.far = dist * 1.6; s.camera.lookAt(cx, 0, 0);
    s.camera.setViewOffset(W, H, 0, phone ? 8 : 4, W, H);
    const stage = phone ? Math.round(focus) : -1; if (stage != was) { was = stage; items.forEach((l, i) => l.classList.toggle('now', phone && i == stage)); }
  }
  s.onFrame((dt) => {
    const a = want - P, b = wantYaw - yaw, c = wantFocus - focus; P = Math.abs(a) < 0.0006 ? want : P + a * Math.min(1, dt * 5.5); yaw += b * Math.min(1, dt * 5); focus = Math.abs(c) < 0.001 ? wantFocus : focus + c * Math.min(1, dt * 8);
    const cutting = !reduced && P > 0.02 && P < 0.98; if (cutting) spin += dt * 9; if (reduced) { P = want; focus = wantFocus; }
    pose(); return cutting || Math.abs(a) > 0.0006 || Math.abs(b) > 0.001 || Math.abs(c) > 0.001;
  });
  addEventListener('scroll', read, { passive: true });
  if (!reduced) { canvas.addEventListener('pointermove', (e) => { if (e.pointerType == 'touch') return; const r = canvas.getBoundingClientRect(); wantYaw = ((e.clientX - r.left) / r.width - 0.5) * 0.7; s.invalidate(); }); canvas.addEventListener('pointerleave', () => { wantYaw = 0; s.invalidate(); }); }
  read(); P = want; focus = wantFocus; await s.start();
}
