// The only thing in the picture that falls: rain between the cloud and the roof, and the drip under the sink. Drawn over the photograph.
import { land } from './pose.js';

const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const CX = 6.75, RH = 10.75, tan = 4.35 / 7.45, SL = Math.hypot(7.45, 4.35), cos = 7.45 / SL, slant = 0.26, N = 210;
const hole = (d, s) => ((d - 2.15) / 1.05) ** 2 + ((s - 3.2) / 1.1) ** 2 < 1;
const drops = Array.from({ length: N }, (_, i) => {
  const hit = i % 4 === 0, x = hit ? 11.9 + (rnd() - 0.5) * 1.3 : 9.2 + rnd() * 5.4, d = hit ? 2.15 + (rnd() - 0.5) * 1.5 : 0.5 + rnd() * 3.6, top = 12.75;
  const k = (RH + 0.42 - tan * (x - CX - slant * top)) / (1 + tan * slant), xr = x - slant * (top - k), s = (xr - CX) / cos;
  let end = xr > CX ? k : RH; if (hole(d, s)) end = 6.6; else if (s > SL + 0.1) end = 0;
  return { x, d, top, end, o: rnd() * 8, v: 11 + rnd() * 4, l: 0.32 + rnd() * 0.35, w: 0.6 + rnd() * 0.8, c: rnd() < 0.45 };
});

export function createRain(canvas) {
  const g = canvas.getContext('2d');
  return {
    draw(f, w, h, dpr, t, on, az) {
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = 'round'; const px = f.k / 73.7;
      drops.forEach((q, i) => {
        if (i / N >= on[0]) return;
        const len = q.top - q.end + 0.8, k = (t * q.v + q.o * 3) % len, z = q.top - k, z2 = Math.max(q.end, z - q.l); if (z <= q.end) {
          // a small splash where it lands
          const a = Math.min(1, (q.end - z) / 0.8), p = land(f, [q.x - slant * (q.top - q.end), q.d, q.end + 0.05], az); g.globalAlpha = 0.75 * (1 - a); g.strokeStyle = '#fff'; g.lineWidth = Math.max(0.6, px * 0.018);
          g.beginPath(); for (const e of [-1, -0.3, 0.5, 1.1]) { const x = p.x + e * a * px * 0.16, y = p.y - px * 0.2 * a * (1.4 - Math.abs(e)) + px * 0.16 * a * a; g.moveTo(x, y); g.lineTo(x + e * px * 0.02, y - px * 0.03); } g.stroke(); return;
        }
        const a = land(f, [q.x - slant * k, q.d, z], az), b = land(f, [q.x - slant * (q.top - z2), q.d, z2], az);
        g.globalAlpha = Math.min(1, k * 2) * (q.c ? 0.9 : 0.8); g.strokeStyle = q.c ? '#0C45FA' : '#EAF2FF'; g.lineWidth = Math.max(0.8, px * 0.034 * q.w); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      });
      g.globalAlpha = 1;
    },
  };
}
