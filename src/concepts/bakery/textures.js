// Surfaces are drawn here instead of downloaded: wood, tile, brick, checked floor, paving, cloth, and one sheet with everything printed (menu, posters, price cards).
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { items, usd } from './data.js';
let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const make = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
function tex(c, rx = 1, ry = rx, srgb = true) { const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = SRGBColorSpace; return t; }
function normalFrom(c, k = 2, rx = 1, ry = rx) {
  const [w, h] = [c.width, c.height], a = c.getContext('2d').getImageData(0, 0, w, h).data, [o, g] = make(w, h), d = g.createImageData(w, h), v = (x, y) => a[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, nx = (v(x - 1, y) - v(x + 1, y)) * k, ny = (v(x, y + 1) - v(x, y - 1)) * k, l = 1 / Math.hypot(nx, ny, 1); d.data[i] = (nx * l * .5 + .5) * 255; d.data[i + 1] = (ny * l * .5 + .5) * 255; d.data[i + 2] = (l * .5 + .5) * 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return tex(o, rx, ry, false);
}
export function wood() { // 1 m of planks, grain along u
  const [c, g] = make(1024, 512); g.fillStyle = '#efe6da'; g.fillRect(0, 0, 1024, 512);
  for (let p = 0; p < 6; p++) { const y = p * 512 / 6; g.fillStyle = `rgba(${rnd() < .5 ? '120,80,40' : '255,250,240'},${.05 + rnd() * .12})`; g.fillRect(0, y, 1024, 512 / 6);
    for (let i = 0; i < 46; i++) { const yy = y + rnd() * 85, a = rnd() * 5, f = 1 + Math.floor(rnd() * 3), q = rnd() * 6; g.strokeStyle = `rgba(110,66,28,${.04 + rnd() * .16})`; g.lineWidth = .5 + rnd() * 1.9; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, Math.min(y + 85, Math.max(y, yy + Math.sin(x / 1024 * 6.283 * f + q) * a))); g.stroke(); }
    g.fillStyle = 'rgba(70,40,18,.34)'; g.fillRect(0, y, 1024, 1.4); }
  return { map: tex(c, 1, 1) };
}
export function tile() { // glazed 15 x 7.5 cm, laid like brick; the sheet is 60 cm
  const [c, g] = make(512), [b, h] = make(512); g.fillStyle = '#d4d0c6'; g.fillRect(0, 0, 512, 512); h.fillStyle = '#000'; h.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { const x = k * 128 + (r % 2) * 64, y = r * 64, v = 236 + rnd() * 19; for (const q of [0, 512]) { g.fillStyle = `rgb(${v},${v},${v - 1})`; g.fillRect(x + 2.5 + q, y + 2.5, 123, 59); for (let i = 0; i < 4; i++) { h.fillStyle = `rgba(255,255,255,${.35 + i * .13})`; h.fillRect(x + 2.5 + i * 1.6 + q, y + 2.5 + i * 1.6, 123 - i * 3.2, 59 - i * 3.2); } } }
  return { map: tex(c, 1 / .6), normalMap: normalFrom(b, 1.2, 1 / .6) };
}
export function check() { // white and blue linoleum, 30 cm squares, worn a little
  const [c, g] = make(512); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#5f9cc4' : '#f1f0ea'; g.fillRect(x * 256, y * 256, 256, 256); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '20,40,70' : '255,255,255'},${rnd() * .09})`; const w = 2 + rnd() * 26; g.fillRect(rnd() * 512, rnd() * 512, w, 1 + rnd() * 2.4); }
  g.strokeStyle = 'rgba(30,50,80,.35)'; g.lineWidth = 1.2; g.strokeRect(0, 0, 256, 256); g.strokeRect(256, 256, 256, 256); return { map: tex(c, 1 / .6) };
}
export function brick() { // painted brick
  const [c, g] = make(512), [b, h] = make(512); g.fillStyle = '#c9cdca'; g.fillRect(0, 0, 512, 512); h.fillStyle = '#222'; h.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 12; r++) for (let k = -1; k < 4; k++) { const hh = 512 / 12, x = k * 128 + (r % 2) * 64, y = r * hh, v = 222 + rnd() * 33; for (const q of [0, 512]) { g.fillStyle = `rgb(${v},${v + 1},${v})`; g.fillRect(x + 3 + q, y + 3, 122, hh - 6); h.fillStyle = `rgb(${170 + rnd() * 80 | 0},0,0)`; h.fillRect(x + 3 + q, y + 3, 122, hh - 6); } }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(60,70,70,${rnd() * .07})`; h.fillStyle = `rgba(0,0,0,${rnd() * .22})`; const x = rnd() * 512, y = rnd() * 512, w = 1 + rnd() * 5; g.fillRect(x, y, w, w * .7); h.fillRect(x, y, w, w * .7); }
  return { map: tex(c, 1 / .92), normalMap: normalFrom(b, 2, 1 / .92) };
}
export function paving() {
  const [c, g] = make(512), im = () => {}; g.fillStyle = '#ecebe6'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() < .6 ? '70,70,66' : '255,255,255'},${rnd() * .13})`; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
  g.fillStyle = 'rgba(70,70,64,.5)'; g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 512); return { map: tex(c, 1 / 1.35) };
}
export function cloth() { const [c, g] = make(256); g.fillStyle = '#eeeeee'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { const v = 200 + rnd() * 55; g.fillStyle = `rgba(${v},${v},${v},.8)`; (x / 4 + y / 4) % 2 ? g.fillRect(x, y + 1, 4, 2) : g.fillRect(x + 1, y, 2, 4); } return { map: tex(c, 6), normalMap: normalFrom(c, .8, 6) }; }
/** A row of neighbours across the road: flat colours, a little haze */
export function street() {
  const [c, g] = make(4096, 512); g.clearRect(0, 0, 4096, 512); let x = 0; const wall = ['#c98f7c', '#dcc9a8', '#9db4bd', '#b77a6b', '#e3d6bf', '#8fa7a0', '#c7a98c', '#d3dbdc'];
  for (let i = 0; x < 4096; i++) { const w = 150 + rnd() * 190, h = 190 + rnd() * 150, y = 470 - h, col = wall[i % wall.length]; g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 3, y - 8, w + 6, 12); g.fillStyle = 'rgba(40,50,70,.10)'; g.fillRect(x + w - 8, y, 8, h);
    const n = Math.max(2, Math.round(w / 62)), rows = Math.floor((h - 100) / 72); for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) { const wx = x + (k + .5) * w / n - 15, wy = y + 26 + r * 72; g.fillStyle = '#f3efe6'; g.fillRect(wx - 4, wy - 4, 38, 52); g.fillStyle = rnd() < .2 ? '#f0d9a0' : '#6d8798'; g.fillRect(wx, wy, 30, 44); g.fillStyle = '#f3efe6'; g.fillRect(wx, wy + 20, 30, 3); }
    g.fillStyle = '#4e6675'; g.fillRect(x + 14, 404, w * .55, 58); g.fillStyle = ['#2f6ea3', '#d8a82a', '#47695a', '#8a3b3b'][i % 4]; g.fillRect(x + 8, 388, w * .55 + 12, 18); g.fillStyle = '#54433b'; g.fillRect(x + w * .72, 402, 32, 68); x += w + (rnd() < .2 ? 46 : 0); }
  g.fillStyle = 'rgba(205,226,238,.40)'; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, 4096, 512); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#c9c8c0'; g.fillRect(0, 466, 4096, 14); g.fillStyle = '#4a4a4e'; g.fillRect(0, 480, 4096, 32); return tex(c);
}
/** Everything printed, on an 8 x 8 grid. */
export function print(size = 2048) {
  const [c, g] = make(size), u = size / 8, D = '"Bowlby One"', B = '"Onest Variable", sans-serif', at = (x, y, w, h, bg, f) => { g.save(); g.translate(x * u, y * u); g.beginPath(); g.rect(0, 0, w * u, h * u); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, w * u, h * u); f(w * u, h * u); g.restore(); };
  const T = (s, x, y, px, font = B, col = '#fff', al = 'left', w = 600) => { g.font = `${font === D ? 400 : w} ${px}px ${font}`; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); const k = u / 256;
  at(0, 0, 4, 2.24, '#16314a', (w) => { T('TODAY', 44 * k, 92 * k, 66 * k, D, '#f6cf3a'); g.fillStyle = '#f6cf3a'; g.fillRect(44 * k, 114 * k, w - 88 * k, 4 * k); items.forEach((it, i) => { const x = (i % 2 ? 540 : 44) * k, y = (188 + Math.floor(i / 2) * 78) * k; T(it.en, x, y, 38 * k); T(it.price.toFixed(2), x + 440 * k, y, 38 * k, B, '#f6cf3a', 'right', 700); }); T('Coffee 2.50, refills on us until ten', 44 * k, 520 * k, 32 * k, B, '#bcdcee'); });
  at(4, 0, 1.75, 2.24, '#f4c21f', (w, h) => { g.fillStyle = '#b3132f'; g.beginPath(); g.arc(w / 2, h * .40, w * .33, 0, 7); g.fill(); T('5:30', w / 2, h * .45, 86 * k, D, '#fff', 'center'); T('AND ALREADY', w / 2, h * .76, 40 * k, D, '#b3132f', 'center'); T('WARM', w / 2, h * .90, 78 * k, D, '#b3132f', 'center'); });
  at(0, 2.4, 1.6, 2.7, '#1d2b36', (w, h) => { T('HOT', w / 2, 120 * k, 104 * k, D, '#fff', 'center'); T('NOW', w / 2, 226 * k, 104 * k, D, '#f6cf3a', 'center'); ['Morning buns', 'Hard rolls', 'Coffee'].forEach((s, i) => T(s, w / 2, (330 + i * 62) * k, 42 * k, B, '#fff', 'center')); T('Come in', w / 2, h - 70 * k, 46 * k, B, '#9cc8e3', 'center', 700); });
  at(4, 5, 2, 1.4, '#f3efe4', (w, h) => { T('Harbor Ledger', w / 2, 62 * k, 50 * k, D, '#222', 'center'); g.fillStyle = '#999'; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) g.fillRect((24 + j * 158) * k, (92 + i * 28) * k, (j === 2 && i > 5 ? 90 : 142) * k, 8 * k); g.fillStyle = '#8fb3c9'; g.fillRect(182 * k, 92 * k, 142 * k, 110 * k); });
  at(6, 6, 2, 1, '#e8f3f8', (w, h) => { T('Order 214', 24 * k, 60 * k, 40 * k, B, '#1d3557', 'left', 700); g.fillStyle = '#b3132f'; g.fillRect(24 * k, 170 * k, 210 * k, 60 * k); T('Charge', 130 * k, 212 * k, 32 * k, B, '#fff', 'center'); g.fillStyle = '#b9d4e3'; for (let i = 0; i < 6; i++) g.fillRect((270 + i % 3 * 78) * k, (24 + (i / 3 | 0) * 108) * k, 68 * k, 96 * k); });
  at(6, 5, 2, 1, '#0a0d10', () => { T('460', 60 * k, 150 * k, 120 * k, B, '#ff8a3c', 'left', 700); T('°F', 270 * k, 150 * k, 52 * k, B, '#ff8a3c'); T('deck 1 2 3', 60 * k, 214 * k, 40 * k, B, '#79b8d8'); });
  at(6, 4, 2, .43, '#0a0d10', () => T('78 °F   80 %', 40 * k, 74 * k, 58 * k, B, '#7fd0a0', 'left', 700));
  ['croissant', 'bun', 'kringle', 'cruller', 'cookie', 'pie'].forEach((id, i) => { const it = items.find((q) => q.id === id); at(i, 7, 1, .33, '#fffdf6', (w, h) => { T(it.en, 12 * k, 34 * k, 25 * k, B, '#1d3557', 'left', 700); T('$' + it.price.toFixed(2), 12 * k, 70 * k, 28 * k, B, '#b3132f', 'left', 700); }); });
  const t = tex(c); t.flipY = false; return { map: t };
}
