// The drawing draws itself; the report reads out any piece in the batch; picking a measurement points to it on the drawing.
import { reduced } from '../stage3d.js';
import { sq, t as tt } from '../lang.js';
const INK = '#15302a', comma = (s) => (sq ? s.replace(/(\d)\.(\d)/g, '$1,$2') : s);

function sheet(phone) {
  const X = phone ? (z) => 24 + z * 1.05 : (z) => 108 + z * 2.02, k = phone ? 1.12 : 2, cy = phone ? 160 : 262, w = phone ? 1.6 : 2.4, end = phone ? 340 : 752;
  let s = `<defs><marker id="a" viewBox="0 0 10 6" refX="10" refY="3" markerWidth="${phone ? 8 : 11}" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 3L0 6z" fill="context-stroke"/></marker><pattern id="hx" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="${INK}"/></pattern></defs>`;
  const b = (z0, z1, r) => `<rect class="ln" x="${X(z0)}" y="${cy - r * k}" width="${X(z1) - X(z0)}" height="${2 * r * k}" fill="#fff" stroke="${INK}" stroke-width="${w}"/>`;
  s += b(3, 64, 17) + b(64, 120, 22) + b(120, 126, 19) + b(126, 196, 22) + b(196, 212, 35) + b(212, 230, 24) + b(230, 296, 38);
  s += `<path class="ln" d="M${X(3)} ${cy - 17 * k}L${X(0)} ${cy - 14 * k}V${cy + 14 * k}L${X(3)} ${cy + 17 * k}" fill="#fff" stroke="${INK}" stroke-width="${w}"/><g stroke="${INK}" stroke-width="${phone ? 0.8 : 1.2}">`;
  for (let i = -2; i <= 2; i++) s += `<path class="ln" d="M${X(3)} ${cy + i * 6.25 * k}H${X(64)}"/>`;
  for (const y of [-33, -29, -21, -17, -7, -3, 7, 11, 21, 25, 33]) s += `<path class="ln" d="M${X(230)} ${cy + y * k}H${X(296)}"/>`;
  s += `</g><path d="M${phone ? 8 : 70} ${cy}H${end}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="26 5 5 5"/>`;
  const dim = (a, z, y, t, y0) => { const x0 = X(a), x1 = X(z), q = t.length * 8.2 + 12, m = (x0 + x1) / 2; return `<path class="ln" d="M${x0} ${y0}V${y + 7}M${x1} ${y0}V${y + 7}" stroke="currentColor"/><path class="ln" d="M${x0} ${y}H${x1}" stroke="currentColor" stroke-width="1.2" marker-start="url(#a)" marker-end="url(#a)"/><rect x="${m - q / 2}" y="${y - 10}" width="${q}" height="20" fill="#f3f6f3"/><text x="${m}" y="${y + 5}" text-anchor="middle">${t}</text>`; };
  const ld = (x, y, x2, y2, x3, l1, l2) => `<path class="ln" d="M${x2} ${y2}L${x} ${y}" stroke="currentColor" stroke-width="1.2" marker-end="url(#a)" fill="none"/><path class="ln" d="M${x2} ${y2}H${x3}" stroke="currentColor" stroke-width="1.2"/><text x="${Math.min(x2, x3) + 4}" y="${y2 - 8}" font-weight="600">${l1}</text>${l2 ? `<text x="${Math.min(x2, x3) + 4}" y="${y2 + 18}">${l2}</text>` : ''}`;
  const fx = (x, y, c) => { let q = x, o = ''; for (const [v, t] of c) { o += `<rect x="${q}" y="${y}" width="${v}" height="26" fill="#fff" stroke="currentColor" stroke-width="1.4"/>` + (t == 'ro' ? `<path d="M${q + 9} ${y + 20}L${q + 21} ${y + 6}M${q + 14} ${y + 6.5}L${q + 21} ${y + 6}L${q + 20} ${y + 13}" stroke="currentColor" stroke-width="1.6" fill="none"/>` : `<text x="${q + v / 2}" y="${y + 18.5}" text-anchor="middle" font-weight="600">${t}</text>`); q += v; } return o; };
  const g = (n, x) => `<g data-k="${n}">${x}</g>`;
  if (phone) return s
    + g(0, ld(X(92), cy - 22 * k, 60, 46, 198, 'Ø 0.8800 ± 0.0002', '')) + g(1, fx(60, 56, [[30, 'ro'], [66, '0.0003'], [26, 'A']]))
    + g(2, ld(X(204), cy - 35 * k, 216, 96, 340, 'Ø 1.400 ± 0.001', '')) + g(3, dim(0, 296, 250, '5.920 ± 0.003', cy + 46))
    + g(4, `<path d="M${X(158)} ${cy + 22 * k + 14}v14" stroke="currentColor"/><path d="M${X(158) - 6} ${cy + 22 * k + 14}h12l-6 -12z" fill="currentColor"/>${fx(X(158) - 13, cy + 22 * k + 22, [[26, 'A']])}<text x="24" y="286">${tt('Finish 16 Ra on A', 'Ashpërsia 16 Ra, A')}</text><text x="${sq ? 184 : 176}" y="286">${tt('8620 steel, inches', 'Çelik 8620, inç')}</text>`);
  s += dim(0, 64, 388, '1.280', cy + 43) + dim(64, 196, 388, '2.640', cy + 53) + dim(196, 230, 388, '0.680', cy + 79) + dim(230, 296, 388, '1.320', cy + 85) + g(3, dim(0, 296, 432, '5.920 ± 0.003', cy + 43));
  s += ld(X(30), cy - 34, 136, 150, 62, tt('Spline, 12 teeth', 'Kanale, 12 dhëmbë'), '') + g(0, ld(X(88), cy - 44, 284, 96, 440, 'Ø 0.8800 ± 0.0002', tt('Bearing journal, ground', 'Qafa, e rektifikuar'))) + ld(X(272), cy - 76, 690, 130, 804, tt('18 teeth, hobbed', '18 dhëmbë'), '') + g(2, ld(X(204), cy - 70, 520, 150, 630, 'Ø 1.400 ± 0.001', ''));
  s += g(1, fx(284, 126, [[30, 'ro'], [72, '0.0003'], [28, 'A']]));
  s += g(4, fx(X(158) - 14, cy + 80, [[28, 'A']]) + `<path d="M${X(158)} ${cy + 80}V${cy + 56}" stroke="currentColor" stroke-width="1.2"/><path d="M${X(158) - 8} ${cy + 58}h16l-8 -14z" fill="currentColor"/><text x="496" y="618">${tt('Finish: 16 Ra on A', 'Ashpërsia: 16 Ra, A')}</text>`);
  s += `<g transform="translate(150 540)"><circle class="ln" r="54" fill="url(#hx)" stroke="${INK}" stroke-width="2.2"/><path d="M-70 0H70M0 -70V70" stroke="${INK}" stroke-dasharray="20 4 4 4"/><text x="84" y="-14" font-weight="600">${tt('Section through journal', 'Prerje nëpër qafë')}</text><text x="84" y="8">${tt('Case depth 0.030 to 0.040', 'Shtresa e kalitur 0.030–0.040')}</text><text x="84" y="30">${tt('Hardness 58 to 60 HRC', 'Fortësia 58–60 HRC')}</text></g>`;
  return s + `<path class="ln" d="M480 474H836M480 474V640M480 530H836M480 585H836M664 530V640" stroke="${INK}" stroke-width="1.4" fill="none"/><text x="496" y="509" font-family="Besley Variable" font-weight="700" font-size="20">${tt('Sun shaft, part 3', 'Boshti diellor, pjesa 3')}</text><text x="496" y="563">${tt('Material: 8620 steel', 'Materiali: çelik 8620')}</text><text x="680" y="563">${tt('Scale: 2 to 1', 'Shkalla: 2 me 1')}</text><text x="680" y="618">${tt('Units: inches', 'Njësia: inç')}</text>`;
}

const M = [[tt('Bearing journal', 'Qafa e kushinetës'), 0.8798, 0.8802, 4, 0.75], [tt('Runout to A', 'Rrahja ndaj A'), 0, 0.0003, 4, 0.34], [tt('Shoulder diameter', 'Diametri i supit'), 1.399, 1.401, 4, 0.3], [tt('Overall length', 'Gjatësia e plotë'), 5.917, 5.923, 4, 0.7], [tt('Journal finish, Ra', 'Ashpërsia e qafës, Ra'), 0, 16, 0, 0.69]];
const rnd = (a) => { const x = Math.sin(a * 127.1) * 43758.5; return x - Math.floor(x); };
const spot = (n, k) => (n == 12 ? M[k][4] : Math.min(0.94, Math.max(0.06, (k == 1 ? 0.36 : k == 4 ? 0.6 : 0.5) + (rnd(n * 3 + k * 17) + rnd(n * 7 + k * 31) + rnd(n * 11 + k * 5) - 1.5) * 0.42)));
const show = (v, d) => (v == 0 ? '0' : comma(v.toFixed(d)));

export default function inspect() {
  const svg = document.getElementById('dwg'), list = document.getElementById('ms'), range = document.getElementById('piece'), title = document.getElementById('pt'), mq = matchMedia('(max-width: 640px)');
  const draw = () => { svg.setAttribute('viewBox', mq.matches ? '0 0 350 302' : '0 0 836 640'); svg.innerHTML = sheet(mq.matches); if (sq) svg.querySelectorAll('text').forEach((e) => { e.textContent = comma(e.textContent); }); svg.querySelectorAll('.ln').forEach((l, i) => { l.setAttribute('pathLength', 1); l.style.setProperty('--d', `${Math.min(i * 22, 900)}ms`); }); };
  draw(); mq.addEventListener('change', () => { draw(); svg.classList.add('go', 'end'); });
  list.innerHTML = M.map((m, k) => `<button type="button" class="m" data-k="${k}"><span class="r"><b>${m[0]}</b><span class="v"></span></span><span class="bar"><i></i></span><span class="lim"><span>${show(m[1], m[3])}</span><span>${show(m[2], m[3])}</span></span></button>`).join('');
  const rows = [...list.children], fill = () => { const n = +range.value; title.textContent = tt(`Sun shaft, piece ${n} of 200`, `Boshti diellor, copa ${n} nga 200`); range.style.setProperty('--f', (n - 1) / 199); rows.forEach((r, k) => { const [, lo, hi, d] = M[k], f = spot(n, k); r.querySelector('.v').textContent = show(lo + (hi - lo) * f, d); r.querySelector('i').style.transform = `translateX(${f * 100}%)`; }); };
  range.addEventListener('input', fill); fill();
  let pinned = -1; const mark = (k) => { rows.forEach((r, i) => r.classList.toggle('on', i == k)); svg.querySelectorAll('[data-k]').forEach((g) => g.classList.toggle('on', +g.dataset.k == k)); };
  rows.forEach((r, k) => { r.addEventListener('pointerenter', (e) => e.pointerType != 'touch' && mark(k)); r.addEventListener('pointerleave', () => mark(pinned)); r.addEventListener('focus', () => mark(k)); r.addEventListener('blur', () => mark(pinned)); r.addEventListener('click', () => { pinned = pinned == k ? -1 : k; mark(pinned == -1 ? -1 : k); }); });
  if (reduced) { svg.classList.add('go', 'end'); return; }
  const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); svg.classList.add('go'); setTimeout(() => svg.classList.add('end'), 2000); }, { threshold: 0.25 }); o.observe(svg);
}
