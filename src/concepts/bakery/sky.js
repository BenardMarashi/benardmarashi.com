// What the sky and the switches do to every light. Clock in, colours out.
import { Color } from 'three';
const lerpKeys = (keys, t) => { let i = keys.findIndex((k) => k[0] > t); if (i < 0) return keys.at(-1)[1]; if (!i) return keys[0][1]; const [a, x] = keys[i - 1], [b, y] = keys[i], f = (t - a) / (b - a), s = f * f * (3 - 2 * f); return Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * s) : x + (y - x) * s; };
const c = (h, k = 1) => { const q = new Color(h); return [q.r * k, q.g * k, q.b * k]; };
const PI = Math.PI;
const SKY = [[2.5, c('#3f5fae', .10)], [4.4, c('#4a63b4', .13)], [5.3, c('#8d8fd6', .30)], [6.2, c('#c3cfee', .72)], [8, c('#c5ddf6', .86)], [12, c('#d6e8fa', 1.0)], [15, c('#d8e4f2', 1.12)], [16.4, c('#e9cfc4', .8)], [17, c('#d3b3c4', .58)]];
const AM = [[5.5, c('#ff8a50', 0)], [6.3, c('#ffa468', .7)], [7.3, c('#ffd0a0', 1.32)], [9, c('#ffe6c6', 1.3)], [11.2, c('#fff0d8', 0)]];
const NOON = [[8.6, c('#ffe6c4', 0)], [11, c('#fff3e0', 1.3)], [12.6, c('#fff6ea', 1.4)], [14.2, c('#fff0d8', 1.2)], [15.8, c('#ffe0b0', 0)]];
const PM = [[13.2, c('#ffe6c0', 0)], [15, c('#ffd49a', 1.5)], [16.3, c('#ffb266', 1.5)], [17, c('#ff9148', 1.05)]];
export const GROUND = [[2.5, ['#131f3d', '#22345f']], [4.4, ['#1a2850', '#3a477f']], [5.35, ['#4e5a9c', '#d99aa6']], [6.3, ['#92b8df', '#f6cdb3']], [7.4, ['#a4d0ea', '#d8ebf2']], [12, ['#a9d7ef', '#cfe9f3']], [14.6, ['#abd2ea', '#e4e6e0']], [16.2, ['#a9bfdf', '#f5cfa8']], [17, ['#7f8fc4', '#f2b08e']]].map(([t, [a, b]]) => [t, [...c(a), ...c(b)]]);
export const ground = (t) => { const v = lerpKeys(GROUND, t), h = (i) => '#' + new Color(v[i], v[i + 1], v[i + 2]).getHexString(); return [h(0), h(3)]; };
export const day = (t) => lerpKeys([[2.5, 0], [4.8, .06], [5.6, .35], [6.6, .85], [8, 1], [15.5, 1], [17, .75]], t);
/** s: { t, lights, ovens, awning, sign } where each switch is 0..1 */
export function tints(s) {
  const d = day(s.t), k = (v, f) => v.map((x) => x * f * PI), up = 1 - s.awning, warm = [1, .80, .57], lamp = s.lights * (1.0 - .30 * d);
  const am = lerpKeys(AM, s.t), no = lerpKeys(NOON, s.t), pm = lerpKeys(PM, s.t);
  return { sky: k(lerpKeys(SKY, s.t), 1.0), am: k(am, 1), noon: k(no, 1), pm: k(pm, 1), amU: k(am, up), noonU: k(no, up), pmU: k(pm, up), shop: k(warm, 3.3 * lamp), back: k([1, .88, .70], 2.0 * lamp), oven: k([1, .40, .10], .75 * s.ovens), case: k([1, .86, .66], 1.5 * s.lights), sign: k([1, .52, .28], 5 * s.sign * (1.1 - .8 * d)) };
}
