// The arch as photographs: one sharp picture at rest, a short run of turned ones that is fetched on the first touch,
// and the same lens in numbers, so labels, the pen ring and the pointer stay on the right tooth at every angle.
import geo from './geo.json';

const [FW, FH, DIST] = geo.frame;
const TILT = .2, CT = Math.cos(TILT), ST = Math.sin(TILT);
export const MAX = .7;
const STEPS = 14, Z = .55; // turned pictures each way, and the height at which two neighbours are lined up (the chewing surfaces)
export const STEP = MAX / STEPS;
const V = '?v=2';

/** Model point to units on the picture plane, x right and y up from the middle. */
export function project([x, y, z], turn) {
  const c = Math.cos(turn), s = Math.sin(turn), a = x * c + z * s, b = z * c - x * s;
  const k = DIST / (DIST - (y * ST + b * CT));
  return [a * k, (y * CT - b * ST) * k];
}
export const teeth = geo.teeth;
export const ring = geo.ring;

const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

export async function openArch(cssWidth) {
  const sharp = await load(`/work/dental-photo${cssWidth * devicePixelRatio > 1240 ? '' : '-s'}.webp${V}`);
  const set = []; // set[i + STEPS]
  let asked = false, lo = 0, hi = 0;
  const has = (i) => set[i + STEPS];
  return {
    /** Fetches the turned pictures, nearest first. `on` runs whenever the arch may turn further. */
    async reach(on) {
      if (asked) return; asked = true;
      const get = async (i) => {
        try { set[i + STEPS] = await load(`/work/dental-turn-${String(i + STEPS).padStart(2, '0')}.webp${V}`); } catch { return; }
        while (has(hi + 1)) hi++; while (has(lo - 1)) lo--;
        if (has(0)) on();
      };
      await get(0);
      const order = []; for (let i = 1; i <= STEPS; i++) order.push(i, -i);
      await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (order.length) await get(order.shift()); }));
    },
    get range() { return has(0) ? [lo / STEPS * MAX, hi / STEPS * MAX] : [0, 0]; },
    /** Draws the arch around the origin at `px` pixels per unit. */
    draw(g, turn, px) {
      if (Math.abs(turn) < 5e-4 || !has(0)) { g.drawImage(sharp, -FW / 2 * px, -FH / 2 * px, FW * px, FH * px); return; }
      const f = Math.max(lo, Math.min(hi, turn / MAX * STEPS)), i = Math.floor(f), t = f - i, a = g.globalAlpha;
      const one = (n, w) => {
        const at = n / STEPS * MAX, k = Math.cos(turn) / Math.cos(at), dx = Z * (Math.sin(turn) - Math.sin(at) * k) * px;
        g.globalAlpha = a * w; g.drawImage(has(n), -FW / 2 * px * k + dx, -FH / 2 * px, FW * px * k, FH * px);
      };
      // adding two weighted pictures keeps the solid parts solid; the canvas is empty behind them
      if (t < .004 || !has(i + 1)) one(i, 1); else { one(i, 1 - t); g.globalCompositeOperation = 'lighter'; one(i + 1, t); g.globalCompositeOperation = 'source-over'; }
      g.globalAlpha = a;
    },
    sharp,
  };
}
