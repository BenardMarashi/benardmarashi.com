// The opening frame: "Locate your weakness." in gold Didot on a darker red,
// which then burns away from the edges inward with a gold ember fringe
// (the "royal vanish") and reveals the temple.
//
// Pure 2D canvas: no WebGL, no three.js, so it can play while the 3D loads.

const GOLD_STOPS = [
  [0, '#f7e7b4'],
  [0.38, '#d9b56a'],
  [0.55, '#a8813d'],
  [0.72, '#e6c983'],
  [1, '#b48c45'],
];

export function playOpening({ reduced = false } = {}) {
  const root = document.documentElement;
  const el = document.querySelector('.opening');
  if (!el) return Promise.resolve();
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const text = el.dataset.text || 'Locate your weakness.';

  root.classList.add('is-opening');
  let skip = false;
  const onSkip = () => { skip = true; };
  const opts = { passive: true };
  window.addEventListener('wheel', onSkip, opts);
  window.addEventListener('touchstart', onSkip, opts);
  window.addEventListener('keydown', onSkip);
  window.addEventListener('pointerdown', onSkip, opts);

  const finish = () => {
    window.removeEventListener('wheel', onSkip, opts);
    window.removeEventListener('touchstart', onSkip, opts);
    window.removeEventListener('keydown', onSkip);
    window.removeEventListener('pointerdown', onSkip, opts);
    root.classList.remove('is-opening');
    root.classList.add('opening-done');
    setTimeout(() => el.remove(), 1400);
  };

  return document.fonts.load('400 64px "GFS Didot"').catch(() => {}).then(() => new Promise((resolve) => {
    // ── Lay the line out at device resolution ─────────────
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = innerWidth;
    const size = Math.round(Math.min(vw * (vw < 700 ? 0.12 : 0.084), 132));
    const font = `400 ${size}px "GFS Didot", Didot, "Bodoni 72", serif`;
    const label = text.toUpperCase();
    ctx.font = font;
    const tracking = size * 0.06;
    // Phones: break into two lines so the type stays large.
    const lines = vw < 700 ? splitInTwo(label) : [label];
    const widths = lines.map((l) => measure(ctx, l, tracking));
    const w = Math.ceil(Math.max(...widths) + size * 1.2);
    const lineH = size * 1.12;
    const h = Math.ceil(lineH * lines.length + size * 1.6);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const W = canvas.width, H = canvas.height;

    // The gold line, painted once into an offscreen buffer.
    const src = document.createElement('canvas');
    src.width = W; src.height = H;
    const s = src.getContext('2d');
    s.scale(dpr, dpr);
    s.font = font;
    s.textBaseline = 'alphabetic';
    const top = (h - lineH * lines.length) / 2;
    const grad = s.createLinearGradient(0, top, 0, top + lineH * lines.length);
    lines.forEach((_, i) => GOLD_STOPS.forEach(([o, c]) => grad.addColorStop(Math.min(1, (i + o) / lines.length), c)));
    s.fillStyle = grad;
    s.shadowColor = 'rgba(255, 196, 110, 0.28)';
    s.shadowBlur = size * 0.18;
    lines.forEach((l, i) => drawTracked(s, l, (w - widths[i]) / 2, top + lineH * (i + 0.8), tracking));
    const base = s.getImageData(0, 0, W, H);
    const out = ctx.createImageData(W, H);

    // A burn order for every pixel: smooth noise, biased so the line burns
    // from its two ends toward the middle.
    const order = new Float32Array(W * H);
    const nz = makeNoise(7);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const u = x / W, v = y / H;
        const n = nz(u * 9, v * 9 * (H / W) * 3) * 0.6 + nz(u * 31, v * 31 * (H / W) * 3) * 0.25;
        order[y * W + x] = n * 0.62 + (1 - Math.abs(u - 0.5) * 2) * 0.38;
      }
    }

    // Embers: gold motes released where the burn front passes.
    const embers = [];
    for (let i = 0; i < 900; i++) {
      const x = (Math.random() * W) | 0, y = (Math.random() * H) | 0;
      const k = y * W + x;
      if (base.data[k * 4 + 3] < 120) continue;
      embers.push({ x, y, t: order[k], vx: (Math.random() - 0.5) * 18 * dpr, vy: -(14 + Math.random() * 40) * dpr, life: 0.9 + Math.random() * 1.2, age: -1 });
    }

    // ── Timeline (seconds) ─────────────────────────────────
    const T_IN = reduced ? 0.4 : 1.5;   // sheen sweeps the letters in
    const T_HOLD = reduced ? 1.0 : 1.3;
    const T_BURN = reduced ? 0 : 1.9;   // the royal vanish
    const start = performance.now();
    let burnStart = null;
    let prev = start;

    const frame = (now) => {
      const t = (now - start) / 1000;
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      if (skip && burnStart === null && t > 0.2) burnStart = now; // jump straight to the vanish
      if (burnStart === null && t > T_IN + T_HOLD) burnStart = now;

      const d = out.data, b = base.data;
      if (burnStart === null) {
        // Reveal: a soft diagonal sheen of light passes left to right.
        const p = Math.min(1, t / T_IN);
        const front = -0.25 + p * 1.6;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const k = (y * W + x) * 4;
            const a = b[k + 3];
            if (!a) { d[k + 3] = 0; continue; }
            const u = x / W - (y / H) * 0.12;
            const vis = clamp((front - u) / 0.22);
            const glint = Math.max(0, 1 - Math.abs(front - 0.1 - u) / 0.07) * vis;
            d[k] = Math.min(255, b[k] + glint * 120);
            d[k + 1] = Math.min(255, b[k + 1] + glint * 95);
            d[k + 2] = Math.min(255, b[k + 2] + glint * 60);
            d[k + 3] = a * vis;
          }
        }
        ctx.putImageData(out, 0, 0);
        requestAnimationFrame(frame);
        return;
      }

      if (reduced) {
        el.style.transition = 'opacity .6s ease';
        root.classList.add('opening-out');
        finish();
        return resolve();
      }

      // Royal vanish: pixels whose burn order the front has passed are gone;
      // a narrow band ahead of the front glows white-gold, then copper.
      const p = clamp((now - burnStart) / 1000 / T_BURN);
      const front = p * 1.12 - 0.04;
      const band = 0.06;
      for (let i = 0, k = 0; i < order.length; i++, k += 4) {
        const a = b[k + 3];
        if (!a) { d[k + 3] = 0; continue; }
        const o = order[i] - front;
        if (o < 0) { d[k + 3] = 0; continue; }
        if (o < band) {
          const e = 1 - o / band; // 1 at the front
          d[k] = 255;
          d[k + 1] = 200 + 50 * e;
          d[k + 2] = 120 + 110 * e * e;
          d[k + 3] = a * (0.55 + 0.45 * (1 - e * e));
        } else {
          d[k] = b[k]; d[k + 1] = b[k + 1]; d[k + 2] = b[k + 2]; d[k + 3] = a;
        }
      }
      ctx.putImageData(out, 0, 0);
      // Embers rise from the front and fade.
      ctx.globalCompositeOperation = 'lighter';
      for (const m of embers) {
        if (m.age < 0) { if (front > m.t) m.age = 0; else continue; }
        m.age += dt;
        if (m.age > m.life) continue;
        m.x += m.vx * dt; m.y += m.vy * dt; m.vy -= 6 * dpr * dt;
        const f = 1 - m.age / m.life;
        ctx.fillStyle = `rgba(255, ${190 + 50 * f | 0}, ${110 + 80 * f | 0}, ${0.85 * f})`;
        const r = (0.9 + f * 1.9) * dpr;
        ctx.fillRect(m.x - r, m.y - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';

      // The darker red lifts as the line burns away.
      if (p > 0.55) root.classList.add('opening-out');
      if (p < 1 || embers.some((m) => m.age >= 0 && m.age < m.life)) requestAnimationFrame(frame);
      else { finish(); resolve(); }
    };
    requestAnimationFrame(frame);
  }));
}

function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

function measure(ctx, line, tracking) {
  return ctx.measureText(line).width + tracking * (line.length - 1);
}

function drawTracked(ctx, line, x, y, tracking) {
  for (const ch of line) {
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + tracking;
  }
}

function splitInTwo(line) {
  const words = line.split(' ');
  if (words.length < 2) return [line];
  let best = 1, diff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
    if (d < diff) { diff = d; best = i; }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

// Small value noise (smooth, deterministic).
function makeNoise(seed) {
  const p = new Uint8Array(512);
  let s = seed;
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const h = (x, y) => p[p[x & 255] + (y & 255)] / 255;
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}
