// The year: temperature band, freezing line and the five checks. Laid out again for narrow screens, not shrunk.
const HI = [26, 31, 43, 57, 69, 78, 82, 80, 72, 59, 44, 31], LO = [11, 15, 25, 36, 47, 57, 61, 59, 51, 40, 28, 17];
const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const JOBS = [[2, 'Sump pump test', 'Before the thaw', 610], [3.6, 'Cooling check', 'Clean coil, test charge', 470], [6.5, 'Drain lines', 'Clear the condensate', 560], [8, 'Furnace check', 'Burners, filter, flue', 470], [9.6, 'Shut off outdoor taps', 'Drain them before frost', 610]];
const WHEN = ['March', 'April', 'July', 'September', 'October'], N = '#10284a';
const smooth = (q) => q.slice(0, -1).reduce((d, a, i) => { const z = q[i - 1] || a, b = q[i + 1], c = q[i + 2] || b; return `${d}C${a[0] + (b[0] - z[0]) / 6} ${a[1] + (b[1] - z[1]) / 6} ${b[0] - (c[0] - a[0]) / 6} ${b[1] - (c[1] - a[1]) / 6} ${b}`; }, `M${q[0]}`);
export function year(svg, list) {
  const narrow = matchMedia('(max-width: 900px)');
  function draw() {
    const s = narrow.matches, W = s ? 390 : 1440, H = s ? 400 : 830, k = W / 12, X = (i) => k / 2 + i * k, base = s ? 352 : 722, Y = s ? (v) => 326 - (v - 10) * 3.9 : (v) => 640 - (v - 10) * 5.3;
    const ext = (a) => [[-k / 2, Y(a[0] + a[11]) / 1 || 0].map((v, i) => i ? Y((a[0] + a[11]) / 2) : v), ...a.map((v, i) => [X(i), Y(v)]), [W + k / 2, Y((a[0] + a[11]) / 2)]];
    const hi = ext(HI), lo = ext(LO), t = (x, y, w, z = 15, b = 600, e = '') => `<text x="${x}" y="${y}" font-size="${z}" font-weight="${b}" fill="${N}" ${e}>${w}</text>`, mid = 'text-anchor="middle"';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<defs><linearGradient id="yg" gradientUnits="userSpaceOnUse" x1="0" y1="${Y(82)}" x2="0" y2="${Y(10)}"><stop offset="0" stop-color="#f0532d"/><stop offset=".45" stop-color="#f78e5e"/><stop offset=".72" stop-color="#8ccbe6"/><stop offset="1" stop-color="#2563c9"/></linearGradient><clipPath id="yc"><rect class="wipe" width="${W}" height="${H}"/></clipPath></defs>
<path d="${smooth(lo)}V${H}H${-k}z" fill="#ffdc87"/><g clip-path="url(#yc)"><path d="${smooth(hi)}L${smooth([...lo].reverse()).slice(1)}z" fill="url(#yg)"/></g>
<g class="marks"><path d="M0 ${Y(32)}H${W}" stroke="${N}" stroke-width="1.5" stroke-dasharray="3 6"/>${s ? t(195, Y(32) - 8, 'Freezing, 32°F', 14, 700, mid) : t(740, Y(32) - 9, 'Freezing, 32°F')}
${t(X(6), Y(82) - 12, s ? '82° high' : 'July: 82° high', s ? 14 : 16, 700, mid)}${t(X(6), Y(61) + (s ? 20 : 26), '61° low', s ? 14 : 16, 600, mid)}</g>
<path d="M0 ${base}H${W}" stroke="${N}" stroke-width="2"/>${M.map((m, i) => `<path d="M${i * k} ${base}v${s ? 6 : 10}" stroke="${N}" stroke-width="2"/>${t(X(i), base + (s ? 22 : 24), s ? m[0] : m, s ? 14 : 15, 600, mid)}`).join('')}
${JOBS.map(([i, a, b, y], n) => { if (s) return `<g class="pin"><circle cx="${X(i)}" cy="${base}" r="11" fill="${N}"/><text x="${X(i)}" y="${base + 5}" ${mid} font-size="13" font-weight="800" fill="#fff">${n + 1}</text></g>`; const w = Math.max(a.length * 9, b.length * 7.6) + 34, x = Math.min(X(i) - 24, 1424 - w); return `<g class="pin"><path d="M${X(i)} ${y + 30}V${base}" stroke="${N}" stroke-width="2"/><circle cx="${X(i)}" cy="${base}" r="6" fill="${N}"/><rect x="${x}" y="${y}" width="${w}" height="58" rx="14" fill="${N}"/><text x="${x + 17}" y="${y + 25}" fill="#fff" font-size="17" font-weight="700">${a}</text><text x="${x + 17}" y="${y + 45}" fill="#cfe0ee" font-size="14.5" font-weight="500">${b}</text></g>`; }).join('')}
<g class="probe" style="opacity:0"><path d="M0 ${s ? 20 : 170}V${base}" stroke="${N}" stroke-width="2"/><circle r="7" fill="#fff" stroke="${N}" stroke-width="3" class="ph1"/><circle r="7" fill="#fff" stroke="${N}" stroke-width="3" class="pl1"/><g class="pt"><rect x="-76" y="${s ? 0 : 128}" width="152" height="48" rx="12" fill="#fff"/><text y="${s ? 20 : 148}" ${mid} font-size="15" font-weight="700" fill="${N}" class="m"></text><text y="${s ? 38 : 166}" ${mid} font-size="14" font-weight="500" fill="${N}" class="v"></text></g></g>
${s ? '' : t(64, 798, 'Approximate average daily high and low in Madison. Move along the chart to read a month.', 15, 500)}`;
    const p = svg.querySelector('.probe'), q = (c) => p.querySelector(c);
    svg.onpointermove = (e) => { const r = svg.getBoundingClientRect(), i = Math.min(11, Math.max(0, Math.floor((e.clientX - r.left) / r.width * 12))); p.style.opacity = 1; p.setAttribute('transform', `translate(${X(i)} 0)`); q('.ph1').setAttribute('cy', Y(HI[i])); q('.pl1').setAttribute('cy', Y(LO[i])); q('.m').textContent = M[i]; q('.v').textContent = `High ${HI[i]}°, low ${LO[i]}°`; q('.pt').setAttribute('transform', `translate(${Math.min(W - 84 - X(i), Math.max(84 - X(i), 0))} 0)`); };
    svg.onpointerleave = () => { p.style.opacity = 0; };
  }
  draw(); narrow.addEventListener('change', draw);
  list.innerHTML = JOBS.map(([, a, b], i) => `<li><i>${i + 1}</i><b>${a}</b><span>${WHEN[i]}. ${b}</span></li>`).join('');
}
