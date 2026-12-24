// The survey model as photographs. The ground is nearly flat, so a photograph can be leaned a few degrees by re-projecting
// the ground plane (one CSS matrix), and two photographs taken 4 degrees apart agree all the way between them.
// Units: 1 = 100 map px (400 ft), x right, y up, z towards the reader. Camera and frame are those of models-src/photo/law.py.
const FR = { l: 16.2, r: 5.8, u: 6.2, d: 4.6 }, D = 16.6, YAW = -.12, PITCH = .75, T = [.15, .15, .1], TAN = 2 * Math.tan(13 * Math.PI / 180);
const FW = FR.l + FR.r, FH = FR.u + FR.d;
export const STEP = .07, SIDE = 4;            // turned photographs: this far apart, this many each way
const V = '?v=1';
const A = {"deed": [-0.173, 0.31, -1.49], "fence": [0.509, 0.447, 1.147], "strip": [0.195, 0.367, 0.026]};
const PATCH = [[0.70312, 0.40356, 0.09187, 0.317], [0.70875, 0.39975, 0.09656, 0.30808]];                        // what is laid over the finished picture during the opening: x, y, width, height in the frame, 0..1

const mul = (a, b) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]));
const inv = ([[a, b, c], [d, e, f], [g, h, i]]) => { const A1 = e * i - f * h, B = f * g - d * i, C = d * h - e * g, q = 1 / (a * A1 + b * B + c * C); return [[A1 * q, (c * h - b * i) * q, (b * f - c * e) * q], [B * q, (a * i - c * g) * q, (c * d - a * f) * q], [C * q, (b * g - a * h) * q, (a * e - b * d) * q]]; };
/** Rows that take a point (x, y, z, 1) to the picture, for a camera at this yaw and pitch with its axis at cx, cy. */
function lens(yaw, pitch, f, cx, cy) {
  const sy = Math.sin(yaw), ny = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const fwd = [-sy * cp, -sp, -ny * cp], right = [ny, 0, -sy], up = [-sy * sp, cp, -ny * sp], eye = [T[0] - fwd[0] * D, T[1] - fwd[1] * D, T[2] - fwd[2] * D];
  const row = (k) => { const v = fwd.map((q, i) => k(q, right[i], up[i])); return [...v, -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2])]; };
  return [row((a, b) => cx * a + f * b), row((a, b, c) => cy * a - f * c), row((a) => a)];
}
const flat = (m) => m.map((r) => [r[0], r[2], r[3] + r[1] * T[1]]);   // only the ground plane

export async function relief(box, opening) {
  const main = box.querySelector('picture'), small = matchMedia('(max-width:760px)').matches ? '-s' : '';
  const patch = opening ? PATCH.map((r, i) => { const el = new Image(); el.alt = ''; el.draggable = false; el.src = `/work/law-lay-${i}${small}.webp${V}`; Object.assign(el.style, { left: r[0] * 100 + '%', top: r[1] * 100 + '%', width: r[2] * 100 + '%', height: r[3] * 100 + '%' }); return el; }) : [];
  const plate = document.createElement('div'); plate.className = 'plate'; box.prepend(plate); plate.append(main);
  await Promise.all([main.querySelector('img').decode(), ...patch.map((p) => p.decode())]).catch((e) => console.info('A picture is missing', e?.message));
  patch.reverse().forEach((p) => { if (p.naturalWidth) plate.append(p); });
  const slots = { 0: plate }, inverse = {}; let w = 1, h = 1, ppu = 1, cx = 0, cy = 0, cam, asked = false, lo = 0, hi = 0;
  const lay = (el, i, to) => { const m = mul(to, inverse[i]), k = 1 / m[2][2], q = (a, b) => (m[a][b] * k).toFixed(9); el.style.transform = `matrix3d(${q(0, 0)},${q(1, 0)},0,${q(2, 0)},${q(0, 1)},${q(1, 1)},0,${q(2, 1)},0,0,1,0,${q(0, 2)},${q(1, 2)},0,1)`; };
  const dress = (el) => { el.style.width = FW * ppu + 'px'; el.style.height = FH * ppu + 'px'; };
  return {
    resize() {
      w = box.clientWidth; h = box.clientHeight; const a = w / h; let dist, x, y;
      if (w <= 1020) { dist = Math.max(w < 760 ? 15 : 13, 6.4 / a / .4617 * 1.02); x = w < 760 ? .43 : .54; y = .5; }
      else { dist = a > 1.6 ? Math.min(19.2, 45.2 / a) : 17 * Math.min(1.35, 1.76 / a); x = a > 1.6 ? .775 : .72; y = a > 1.6 ? .5 : .58; }
      ppu = h / TAN / dist; cx = x * w; cy = y * h;
      for (let i = -SIDE; i <= SIDE; i++) inverse[i] = inv(flat(lens(YAW + i * STEP, PITCH, ppu * D, FR.l * ppu, FR.u * ppu)));
      Object.values(slots).forEach(dress);
    },
    /** turn: which photograph; lean and tilt: how far the ground plane is moved from it. */
    place(turn, lean, tilt) {
      cam = lens(YAW + turn + lean, Math.min(1.4, PITCH + tilt), ppu * D, cx, cy);
      const f = Math.max(lo, Math.min(hi, turn / STEP)), i = Math.floor(f + 1e-4), t = Math.max(0, f - i), to = flat(cam);
      for (const k in slots) { const n = +k, on = n === i || (n === i + 1 && t > .002), el = slots[k]; el.style.visibility = on ? 'visible' : 'hidden'; if (on) { lay(el, n, to); el.style.zIndex = n === i ? 0 : 1; el.style.opacity = n === i ? 1 : t; } }
    },
    where(k) { const p = [...A[k], 1], [x, y, d] = cam.map((r) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + r[3]); return [x / d, y / d]; },
    /** The nearest turn at which there is a real photograph. */
    near: (v) => Math.max(lo, Math.min(hi, Math.round(v / STEP))) * STEP,
    /** Uncovers the deed line, then the fence and the strip, from the far end to the near one. */
    reveal(deed, fence) {
      [deed, fence].forEach((v, i) => { const p = patch.find((q) => q.src.includes(`lay-${i}`)); if (!p) return; if (v >= 1) { p.remove(); return; } const e = v * 125 - 12; p.style.maskImage = p.style.webkitMaskImage = `linear-gradient(170deg,transparent ${e - 12}%,#000 ${e}%)`; });
    },
    /** Fetches the turned photographs, nearest first. */
    async reach(on) {
      if (asked) return; asked = true;
      const get = async (i) => {
        const el = new Image(); el.alt = ''; el.draggable = false; el.className = 'plate'; el.src = `/work/law-turn-${i + SIDE}${small}.webp${V}`;
        try { await el.decode(); } catch { return; }
        const holder = document.createElement('div'); holder.className = 'plate'; holder.append(el); dress(holder); holder.style.visibility = 'hidden'; box.append(holder); slots[i] = holder;
        while (slots[hi + 1]) hi++; while (slots[lo - 1]) lo--; on();
      };
      for (let i = 1; i <= SIDE; i++) await Promise.all([get(i), get(-i)]);
    },
  };
}
