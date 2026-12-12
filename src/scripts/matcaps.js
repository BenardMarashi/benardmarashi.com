// Procedurally painted matcaps (a lit sphere stored in a texture).
// Generated on the client in a few ms, so there are zero image downloads.
import { CanvasTexture } from 'three';

const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sat = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function paint(size, shade) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let nx = ((i + 0.5) / size) * 2 - 1;
      let ny = -(((j + 0.5) / size) * 2 - 1);
      let r2 = nx * nx + ny * ny;
      if (r2 > 1) {
        const r = Math.sqrt(r2);
        nx /= r; ny /= r; r2 = 1;
      }
      const n = [nx, ny, Math.sqrt(1 - r2)];
      const c = shade(n);
      const k = (j * size + i) * 4;
      img.data[k] = 255 * Math.pow(sat(c[0]), 1 / 2.2);
      img.data[k + 1] = 255 * Math.pow(sat(c[1]), 1 / 2.2);
      img.data[k + 2] = 255 * Math.pow(sat(c[2]), 1 / 2.2);
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return new CanvasTexture(canvas);
}

const KEY = norm([-0.45, 0.6, 0.66]);
const FILL = norm([0.6, -0.35, 0.5]);
const HALF = norm([KEY[0], KEY[1], KEY[2] + 1]);

// Polished white marble: soft key light, warm bounce, cool rim, gentle sheen.
export function marbleMatcap(size = 256) {
  return paint(size, (n) => {
    const diff = Math.max(dot(n, KEY), 0);
    const wrap = sat((dot(n, KEY) + 0.35) / 1.35); // fake subsurface scattering
    const fill = Math.max(dot(n, FILL), 0);
    const spec = Math.pow(Math.max(dot(n, HALF), 0), 28);
    const rim = Math.pow(1 - n[2], 3);
    const base = [0.86, 0.83, 0.78];
    return [
      base[0] * (0.05 + 0.55 * wrap + 0.45 * diff) + 0.10 * fill + 0.22 * spec + 0.10 * rim,
      base[1] * (0.05 + 0.55 * wrap + 0.45 * diff) + 0.08 * fill + 0.22 * spec + 0.12 * rim,
      base[2] * (0.06 + 0.55 * wrap + 0.45 * diff) + 0.06 * fill + 0.21 * spec + 0.16 * rim,
    ];
  });
}

// Burnished gold leaf: dark body, horizon-style reflections, hot highlights.
export function goldMatcap(size = 256) {
  return paint(size, (n) => {
    const diff = Math.max(dot(n, KEY), 0);
    const spec = Math.pow(Math.max(dot(n, HALF), 0), 60);
    const ry = 2 * n[2] * n[1]; // reflected ray's height → studio horizon
    const env = smooth(-0.05, 0.35, ry) * 0.55 + smooth(0.75, 0.95, ry) * 0.5;
    const rim = Math.pow(1 - n[2], 2.5);
    const base = [1.0, 0.68, 0.26];
    const k = 0.04 + 0.5 * Math.pow(diff, 1.6) + env;
    return [
      base[0] * k + 1.0 * spec + 0.45 * rim,
      base[1] * k + 0.85 * spec + 0.26 * rim,
      base[2] * k + 0.55 * spec + 0.08 * rim,
    ];
  });
}
