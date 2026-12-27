// The thermostat: a turned metal ring round a dark glass face. Drag it, scroll it into view, or use the arrow keys.
import * as THREE from 'three';
import { createStage, reduced } from '../stage3d.js';
import { nightEnvironment, clamp } from './model.js';
import { t as tt } from '../lang.js';
const A = (v) => (135 + (v - 50) * 9) * Math.PI / 180; // canvas angle for a temperature

export async function thermostat(el, say) {
  const canvas = el.querySelector('canvas');
  await document.fonts.load('80px Caprasimo');
  const st = await createStage(canvas, { fov: 20, near: 2, far: 30, exposure: 1.05, environment: 1.25, toneMapping: THREE.NeutralToneMapping });
  const { scene, camera, renderer } = st; scene.environment = nightEnvironment(renderer);
  const lathe = (p, m) => { const g = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 128); g.rotateX(Math.PI / 2); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const arc = (cx, cy, r, a, b, n = 8) => [...Array(n + 1).keys()].map((i) => { const t = a + (b - a) * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf6f3ea, roughness: .42, clearcoat: .4, clearcoatRoughness: .3 }), metal = new THREE.MeshStandardMaterial({ color: 0xd9dee2, metalness: 1, roughness: .26 }), brass = new THREE.MeshStandardMaterial({ color: 0xffc94d, roughness: .35, emissive: 0xffa820, emissiveIntensity: .35 });
  const dial = new THREE.Group(); scene.add(dial);
  dial.add(lathe([[0, 0], ...arc(1.2, .06, .06, -Math.PI / 2, 0), ...arc(1.2, .1, .06, 0, Math.PI / 2), [1.1, .16]], white));
  const ring = new THREE.Group(); dial.add(ring);
  ring.add(lathe([[1.1, .12], [1.13, .14], ...arc(1.09, .36, .05, 0, Math.PI / 2), [.99, .41], ...arc(.99, .38, .03, Math.PI / 2, Math.PI), [.955, .28]], metal));
  const ridge = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.017, .15, 4, 8).rotateX(Math.PI / 2), metal, 96), q = new THREE.Object3D();
  for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; q.position.set(Math.cos(a) * 1.134, Math.sin(a) * 1.134, .245); q.updateMatrix(); ridge.setMatrixAt(i, q.matrix); } ring.add(ridge);
  const notch = new THREE.Mesh(new THREE.CapsuleGeometry(.022, .06, 6, 14).rotateZ(Math.PI / 2), brass); notch.position.set(1.045, 0, .412); ring.add(notch);
  // face: everything printed on it is drawn once per change
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.CircleGeometry(.965, 96), new THREE.MeshPhysicalMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .75, roughness: .5, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .55 })); face.position.z = .3; dial.add(face);
  const S = { inside: 61, set: reduced ? 70 : 61, shown: reduced ? 70 : 61 };
  let last = '';
  function draw() {
    const set = Math.round(S.set), now = Math.round(S.inside), k = `${set}|${now}|${S.shown.toFixed(1)}`; if (k === last) return; last = k;
    x.fillStyle = '#10284a'; x.fillRect(0, 0, 1024, 1024); const g = x.createRadialGradient(512, 512, 80, 512, 512, 520); g.addColorStop(0, '#1c3f6e'); g.addColorStop(1, '#0b1d38'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
    x.save(); x.translate(512, 512); x.lineCap = 'round'; const lo = Math.min(now, S.shown), hi = Math.max(now, S.shown), hot = S.shown > now;
    for (let v = 50; v <= 80; v++) {
      const a = A(v), m = v % 5 === 0, on = v >= lo && v <= hi && lo !== hi; x.strokeStyle = on ? (hot ? '#ff6a3f' : '#8ccbe6') : '#7e9ac0'; x.lineWidth = on ? 13 : 7;
      x.beginPath(); x.moveTo(Math.cos(a) * (m ? 402 : 420), Math.sin(a) * (m ? 402 : 420)); x.lineTo(Math.cos(a) * 462, Math.sin(a) * 462); x.stroke();
      if (m) { x.fillStyle = '#c4d6ea'; x.font = '600 38px "Figtree Variable"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(v, Math.cos(a) * 354, Math.sin(a) * 354); }
    }
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.font = '330px Caprasimo'; x.fillText(now, 0, 96); x.font = '600 50px "Figtree Variable"'; x.fillStyle = '#ffc94d'; x.fillText(tt(`Set to ${set}`, `Vendosur ${set}`), 0, 184);
    if (hot) { x.fillStyle = '#ff6a3f'; x.translate(0, 226); x.scale(3.1, 3.1); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(2, 8, 13, 11, 13, 22); x.arc(0, 22, 13, 0, Math.PI); x.bezierCurveTo(-13, 14, -4, 12, 0, 0); x.fill(); }
    x.restore(); tex.needsUpdate = true;
    if (el.getAttribute('aria-valuenow') !== String(set)) el.setAttribute('aria-valuenow', set); el.setAttribute('aria-valuetext', tt(`Set to ${set} degrees, ${now} inside`, `Vendosur në ${set} gradë, ${now} brenda`)); say(set, now);
  }
  const back = document.createElement('canvas'); back.width = back.height = 256; { const b = back.getContext('2d'), g = b.createRadialGradient(128, 128, 88, 128, 128, 127); g.addColorStop(0, 'rgba(16,40,74,.5)'); g.addColorStop(1, 'rgba(16,40,74,0)'); b.fillStyle = g; b.fillRect(0, 0, 256, 256); }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(back), transparent: true, depthWrite: false })); sh.position.set(.03, -.09, -.02); scene.add(sh);
  const key = new THREE.DirectionalLight(0xfff1dc, 2.6); key.position.set(-2.5, 4, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = .01; Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 12 }); scene.add(key);
  st.onResize((w, h) => { const d = 1.5 / Math.tan(10 * Math.PI / 180) / Math.min(1, w / h); camera.position.set(0, 0, d); camera.lookAt(0, 0, 0); });
  let tilt = { x: -.12, y: .2, tx: -.12, ty: .2 }, held = null, idle = 0;
  const angle = (e) => { const r = canvas.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  function set(v) { S.set = clamp(v, 50, 80); idle = 0; st.invalidate(); }
  canvas.addEventListener('pointerdown', (e) => { held = angle(e); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (held !== null) { const a = angle(e); let d = a - held; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; held = a; set(S.set + d * 180 / Math.PI / 9); }
    else if (e.pointerType === 'mouse' && !reduced) { const r = canvas.getBoundingClientRect(); tilt.ty = ((e.clientX - r.left) / r.width - .5) * .5; tilt.tx = ((e.clientY - r.top) / r.height - .5) * .4; st.invalidate(); }
  });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { held = null; S.set = Math.round(S.set); st.invalidate(); });
  el.addEventListener('keydown', (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (d) { e.preventDefault(); set(Math.round(S.set) + d); } });
  if (!reduced) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); if (S.set === 61) setTimeout(() => set(70), 250); } }, { threshold: .6 }).observe(el);
  st.onFrame((dt) => {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7); S.shown += (S.set - S.shown) * k; if (Math.abs(S.set - S.shown) < .02) S.shown = S.set;
    tilt.x += (tilt.tx - tilt.x) * k * .7; tilt.y += (tilt.ty - tilt.y) * k * .7; dial.rotation.set(tilt.x, tilt.y, 0); ring.rotation.z = -A(S.shown); draw();
    // the house follows the dial, a degree every second or so
    const gap = S.set - S.inside; if (!reduced && held === null && Math.abs(gap) > .02) { idle += dt; if (idle > 1.2) S.inside += Math.sign(gap) * Math.min(Math.abs(gap), dt * .8); }
    return Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > .002 || S.shown !== S.set || held !== null || (!reduced && Math.abs(gap) > .02);
  });
  await st.start();
}
