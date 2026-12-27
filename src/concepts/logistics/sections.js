import { reduced } from '../stage3d.js';
import { CITIES, DAYS, LIMITS, OUTLINE, dayOf, find, miles, round } from './lanes.js';
import { sq, t as tt } from '../lang.js';

const $ = (i) => document.getElementById(i), INK = '#161d33', BLUE = '#1f45c9', RED = '#d93a1f', YEL = '#f9c31f', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const seen = (el, go, threshold = 0.3) => { if (reduced) return go(true); const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); go(false); } }, { threshold }); o.observe(el); };
const run = (ms, f, done) => { const t0 = performance.now(), k = (t) => { const u = Math.min(1, (t - t0) / ms); f(u); u < 1 ? requestAnimationFrame(k) : done?.(); }; requestAnimationFrame(k); };
const phone = matchMedia('(max-width: 760px)');

/* ---- trailer floors: freight rolls in from the doors, and the first trailer is yours to load ---- */
export function floors(onCount) {
  const pal = (x, y, mine, i) => { const c = mine ? BLUE : '#cbd3e2', d = mine ? '#6b88f0' : '#aeb9ce'; return `<g class="pal" style="--i:${i}"><rect x="${x}" y="${y}" width="66" height="54" rx="2" fill="${c}"/><path d="M${x + 33} ${y}v54M${x} ${y + 27}h66" stroke="${d}" stroke-width="1.6"/><rect x="${x + 1}" y="${y + 1}" width="64" height="52" rx="2" fill="none" stroke="${d}" stroke-width="2"/></g>`; };
  const plan = (n, total) => { let s = `<path d="M927 5V3Q927 2 926 2H4Q1 2 1 5V133Q1 136 4 136H926Q927 136 927 135V133" fill="none" stroke="${INK}" stroke-width="5"/><path d="M928 4L978 -8M928 134L978 146" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    for (let i = 0; i < 26; i++) { const x = 14 + Math.floor(i / 2) * 70, y = 12 + (i % 2) * 60, mine = 25 - i < n, other = !mine && i < total - n; s += `<rect x="${x + 1}" y="${y + 1}" width="64" height="52" rx="2" fill="none" stroke="#c3ccdd" stroke-width="1.5" stroke-dasharray="5 5"/>` + (mine || other ? pal(x, y, mine, i) : ''); } return s; };
  const svgs = document.querySelectorAll('#rows svg'), title = $('n-title'), text = $('n-text'), range = $('n-range'), W = sq ? ['', 'Një paletë', 'Dy paleta', 'Tri paleta', 'Katër paleta', 'Pesë paleta', 'Gjashtë paleta', 'Shtatë paleta', 'Tetë paleta', 'Nëntë paleta', 'Dhjetë paleta'] : ['', 'One pallet', 'Two pallets', 'Three pallets', 'Four pallets', 'Five pallets', 'Six pallets', 'Seven pallets', 'Eight pallets', 'Nine pallets', 'Ten pallets'];
  const mine = (n, tell) => { svgs[0].innerHTML = plan(n, n > 20 ? n : Math.max(18, n + 4)); title.textContent = n == 26 ? tt('Every spot', 'Çdo vend') : W[n] || `${n} ${tt('pallets', 'paleta')}`; text.textContent = n < 11 ? tt('Rides with other freight. Goes out the night we pick it up.', 'Udhëton me mallra të tjera. Niset po atë natë që e marrim.') : n < 21 ? tt('Stays on one trailer the whole way, so nobody rehandles it.', 'Rri në një rimorkio gjatë gjithë rrugës, ndaj nuk e prek askush.') : tt('Enough to book the whole trailer. Your doors to theirs.', 'Mjafton për gjithë rimorkion. Nga porta juaj te e tyrja.'); range.value = n; range.style.setProperty('--f', (n - 1) / 25); if (tell) onCount(n); };
  mine(2); svgs[1].innerHTML = plan(12, 22); svgs[2].innerHTML = plan(26, 26);
  range.addEventListener('input', () => mine(+range.value, true));
  document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => mine(clamp(+range.value + +b.dataset.step, 1, 26), true)));
  svgs.forEach((s) => seen(s, () => s.classList.add('in'), 0.5));
  return { set: (n) => mine(clamp(n, 1, 26)) };
}

/* ---- the map: distance spreads out from the terminal a day at a time ---- */
export function map(onPick) {
  const d = Math.PI / 180, p1 = 29.5 * d, p2 = 45.5 * d, n = (Math.sin(p1) + Math.sin(p2)) / 2, C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1), r0 = Math.sqrt(C - 2 * n * Math.sin(38 * d)) / n, K = 1400, OX = 880, OY = 462;
  const pr = ([lo, la]) => { const r = Math.sqrt(C - 2 * n * Math.sin(la * d)) / n, t = n * (lo + 96) * d; return [OX + K * r * Math.sin(t), OY - K * (r0 - r * Math.cos(t))]; };
  const inv = (x, y) => { const X = (x - OX) / K, Y = r0 - (OY - y) / K, r = Math.hypot(X, Y), t = Math.atan2(X, Y); return [-96 + t / n / d, Math.asin((C - (r * n) ** 2) / (2 * n)) / d]; };
  const Q = OUTLINE.map(pr), ins = (x, y) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [a, b] = Q[i], [e, f] = Q[j]; if (b > y != f > y && x < (e - a) * (y - b) / (f - b) + a) c = !c; } return c; };
  const box = $('usa'), cv = box.querySelector('canvas'), g = cv.getContext('2d'), hop = $('hop'), keys = [...document.querySelectorAll('.key button')], from = [...document.querySelectorAll('[data-from]')], pickBox = $('city');
  const G = 12.6, dots = []; let k = 0; for (let y = 60; y < 840; y += G * 0.866, k++) for (let x = (k % 2) * G / 2 + 240; x < 1420; x += G) if (ins(x, y)) dots.push({ x, y, at: inv(x, y), m: 0 });
  const COL = [YEL, '#ffffff', '#8fa9ff', '#4a6be3'], OFF = '#2b50d2';
  let home = 'Terre Haute, IN', reach = 0, only = -1, dest = null, trip = 1, view, scale = 1, token = 0;
  const measure = () => { const h = CITIES[home]; for (const o of dots) { o.m = miles(h, o.at); o.d = dayOf(o.m); } };
  const names = [['Chicago, IL', 'l'], ['St. Louis, MO', 'l'], ['Atlanta, GA', 'r'], ['Dallas, TX', 'l'], ['New York, NY', 't'], ['Denver, CO', 'l'], ['Minneapolis, MN', 'l'], ['Los Angeles, CA', 'r'], ['Seattle, WA', 'r'], ['Miami, FL', 'l'], ['Houston, TX', 'l'], ['Pittsburgh, PA', 'r'], ['Phoenix, AZ', 'r'], ['Knoxville, TN', 'r'], ['Terre Haute, IN', 'r']];
  const tags = names.map(([c, side]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tag ' + side + (/Pitts|New Y|St\. L|Houston|Los/.test(c) ? ' wideonly' : ''); b.textContent = c.split(',')[0]; b.addEventListener('click', () => go(c)); box.append(b); return { c, b }; });
  const layout = () => {
    view = phone.matches ? [352, 150, 1034, 690] : [0, 0, 1440, 860]; const w = box.clientWidth; scale = w / view[2]; const h = view[3] * scale, r = Math.min(2, devicePixelRatio * (phone.matches ? 1 : 1.25)); cv.width = w * r; cv.height = h * r; cv.style.height = h + 'px'; g.setTransform(scale * r, 0, 0, scale * r, -view[0] * scale * r, -view[1] * scale * r);
    tags.forEach(({ c, b }) => { const [x, y] = pr(CITIES[c]); b.style.left = (x - view[0]) * scale + 'px'; b.style.top = (y - view[1]) * scale + 'px'; b.classList.toggle('home', c == home); b.classList.toggle('base', c != home && /Terre|Knox/.test(c)); b.classList.toggle('dest', c == dest?.name); }); paint();
  };
  const paint = () => {
    g.clearRect(0, 0, 1440, 860);
    for (const o of dots) { const on = o.m < reach && (only < 0 || only == o.d), edge = clamp((reach - o.m) / 130, 0, 1); g.fillStyle = on ? COL[o.d] : OFF; const r = on ? 4.5 + 2.6 * Math.sin(edge * Math.PI) * (edge < 1) : 3.6; g.beginPath(); g.arc(o.x, o.y, r, 0, 7); g.fill(); }
    if (dest) { const a = pr(CITIES[home]), b = dest.xy, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.16], q = (t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * m[i] + t * t * b[i]); const f = phone.matches ? 2 : 1;
      for (const [w, c] of [[9 * f, INK], [4 * f, RED]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const p = q(trip * i / 40); i ? g.lineTo(...p) : g.moveTo(...p); } g.stroke(); }
      const p = q(trip); g.fillStyle = INK; g.beginPath(); g.arc(...p, 11 * f, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(...p, 5.5 * f, 0, 7); g.fill(); }
  };
  const wave = (now) => { const t = ++token; if (now) { reach = 9999; paint(); return; } run(2300, (u) => { if (t != token) return; const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; reach = 3100 * e; keys.forEach((b, i) => b.classList.toggle('lit', reach > (LIMITS[i - 1] || 1))); paint(); }, () => { if (t == token) { reach = 9999; paint(); } }); };
  const show = (name, ll) => { dest = { name, xy: pr(ll) }; const mi = miles(CITIES[home], ll), o = home.split(',')[0], label = name || tt('That spot', 'Kjo pikë'); hop.innerHTML = ''; const b = document.createElement('b'); b.textContent = `${label.split(',')[0]}, ${DAYS[dayOf(mi)]}`; hop.append(b, tt(`About ${round(mi)} road miles from ${o}`, `Rreth ${round(mi)} milje rrugë nga ${o}`)); if (pickBox) pickBox.value = name && [...pickBox.options].some((x) => x.value == name) ? name : ''; if (reduced) trip = 1; else run(900, (u) => { trip = 1 - (1 - u) ** 3; paint(); }); layout(); };
  function go(c, quiet) { if (c == home) return; show(c, CITIES[c]); if (!quiet) onPick(c); }
  cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / scale + view[0], y = (e.clientY - r.top) / scale + view[1]; if (ins(x, y)) show('', inv(x, y)); });
  keys.forEach((b, i) => { const set = (v) => { only = v; keys.forEach((q, j) => q.setAttribute('aria-pressed', j == v)); paint(); }; b.addEventListener('click', () => set(only == i ? -1 : i)); });
  from.forEach((b) => b.addEventListener('click', () => { home = b.dataset.from; from.forEach((q) => q.setAttribute('aria-pressed', q == b)); dest = null; hop.innerHTML = tt('<b>Pick a city</b>or press anywhere on the map', '<b>Zgjidhni një qytet</b>ose shtypni kudo në hartë'); measure(); layout(); wave(reduced); }));
  Object.keys(CITIES).sort().forEach((c) => { const o = document.createElement('option'); o.textContent = o.value = c; pickBox.append(o); }); pickBox.addEventListener('change', () => pickBox.value && go(pickBox.value));
  measure(); layout(); new ResizeObserver(layout).observe(box); seen(box, wave, 0.35);
  return { go: (c) => go(c, true) };
}

/* ---- one shipment, played on a clock you can drag ---- */
export function night() {
  const svg = $('gantt'), range = $('clock'), h2 = $('when'), A = 14, Z = 34;
  const LEGS = sq ? [['Kamion lokal', 14.5, 18.5, 'Marrja në Evansville', '14:30, katër paleta'], ['Depoja Terre Haute', 18.5, 21.75, 'Ndarja', 'Peshim, etiketim'], ['Kamioni i natës', 21.75, 28.25, 'Në rrugë', 'U nis në 21:45'], ['Depoja Knoxville', 28.25, 31, 'Shkarkuar', '4:15, porta 6'], ['Kamion lokal', 31, 33.75, 'Dorëzuar', 'Firmosur, 9:45']] : [['Local truck', 14.5, 18.5, 'Evansville pickup', '2:30 pm, four pallets'], ['Terre Haute dock', 18.5, 21.75, 'Sorted by door', 'Weighed, relabeled'], ['Overnight truck', 21.75, 28.25, 'On the road', 'Left at 9:45 pm'], ['Knoxville dock', 28.25, 31, 'Unloaded', '4:15 am, door 6'], ['Local truck', 31, 33.75, 'Delivered', 'Signed, 9:45 am']];
  const WHERE = sq ? [[14.5, 'Ende te rampa e klientit', 'Presin marrjen tonë në 14:30'], [15.5, 'Po ngarkohen në Evansville', 'Katër paleta, të numëruara te porta'], [18.5, 'Në US 41, drejt veriut', 'Rrugës për terminalin Terre Haute'], [21.75, 'Në depon e Terre Haute', 'Kalojnë te rimorkioja për Knoxville'], [23.5, 'Po dalin nga Indiana', 'Shoferi i linjës u nis në 21:45'], [25.4, 'Pranë Louisville, Kentucky', 'Drejt lindjes në I-64'], [26.7, 'Pranë Lexington, Kentucky', 'Dy të tretat e rrugës, hyjnë në I-75'], [27.6, 'Në jug të London, Kentucky', 'I-75, një orë nga kufiri i shtetit'], [28.25, 'Po hyjnë në Knoxville', 'Porta 6 është hapur dhe pret'], [31, 'Në depon e Knoxville', 'Kalojnë te një kamion lokal'], [33.75, 'Në dorëzim', 'Knoxville, ndalesa e parë e mëngjesit'], [99, 'Dorëzuar dhe firmosur', 'Dokumentet janë në emailin tuaj']] : [[14.5, 'Still at the customer’s dock', 'Waiting for our 2:30 pickup'], [15.5, 'Being loaded in Evansville', 'Four pallets, counted at the door'], [18.5, 'On US 41, northbound', 'Heading for the Terre Haute terminal'], [21.75, 'On the dock in Terre Haute', 'Sorted onto the Knoxville trailer'], [23.5, 'Leaving Indiana', 'Linehaul driver left at 9:45 pm'], [25.4, 'Near Louisville, Kentucky', 'Eastbound on I-64'], [26.7, 'Near Lexington, Kentucky', 'About two thirds there, picking up I-75'], [27.6, 'South of London, Kentucky', 'I-75, an hour from the state line'], [28.25, 'Coming into Knoxville', 'Door 6 is open and waiting'], [31, 'On the dock in Knoxville', 'Moving to a local truck'], [33.75, 'Out for delivery', 'Knoxville, first stop of the morning'], [99, 'Delivered and signed for', 'The paperwork is in your inbox']];
  const clock = (h) => { const m = Math.round((h % 1) * 60), t = Math.floor(h) % 24, q = t % 12 || 12; if (sq) return `${t}:${String(m).padStart(2, '0')}`; return `${q}${m ? ':' + String(m).padStart(2, '0') : ''} ${t < 12 ? 'am' : 'pm'}`; };
  const words = (h) => { const t = Math.round(h) % 24, q = t % 12 || 12; if (sq) return t == 0 ? 'në mesnatë' : t == 12 ? 'në mesditë' : `në orën ${q} ${t < 5 ? 'të natës' : t < 12 ? 'të mëngjesit' : t < 18 ? 'pasdite' : t < 21 ? 'të mbrëmjes' : 'të natës'}`; return t == 0 ? 'at midnight' : t < 12 ? `at ${q} in the morning` : t < 18 ? `at ${q} in the afternoon` : t < 21 ? `at ${q} in the evening` : `at ${q} at night`; };
  let el, now = 26, tall;
  const build = () => {
    tall = phone.matches; let s = '';
    if (!tall) {
      const X = (h) => 190 + (h - 13) * (1086 / 21); svg.setAttribute('viewBox', '0 0 1320 530');
      s += `<rect x="${X(20)}" y="44" width="${X(30) - X(20)}" height="420" fill="#d3dcec"/><text x="${X(20) + 14}" y="488" font-size="16.5" font-weight="600" fill="#525c78" class="nite">${tt('Night, 8 pm to 6 am', 'Natë, 20:00–6:00')}</text>`;
      for (let h = 14; h <= 34; h += 2) s += `<text x="${X(h)}" y="28" text-anchor="middle" font-size="16.5" font-weight="700" fill="${INK}" class="tick" data-h="${h}">${h == 24 ? tt('Midnight', 'Mesnatë') : clock(h)}</text><path d="M${X(h)} 44V464" stroke="#b7c3d9" stroke-width="1.5"/>`;
      LEGS.forEach(([r, a, z, t, sub], i) => { const x = X(a), w = X(z) - x, y = 64 + i * 80; s += `<text x="0" y="${y + 36}" font-size="19" font-weight="800" fill="${INK}">${r}</text>` + (i ? `<path d="M${x} ${y - 30}V${y + 8}" stroke="${INK}" stroke-width="5" class="join"/>` : '') + block(i, x, y, w, 58, t, sub, w); });
      s += `<g id="now"><path d="M0 44V466" stroke="${RED}" stroke-width="4"/><rect x="-47" y="6" width="94" height="34" rx="6" fill="${RED}"/><text id="nt" y="29.5" text-anchor="middle" font-size="18" font-weight="800" fill="#fff"></text><g id="flag"><rect y="466" x="-2" width="330" height="58" rx="6" fill="${RED}"/><text id="n1" x="14" y="493" font-size="18" font-weight="800" fill="#fff"></text><text id="n2" x="14" y="513" font-size="15.5" font-weight="600" fill="#fff"></text></g></g>`;
      el = { at: (h) => `translate(${X(h)} 0)`, flag: (h) => `translate(${X(h) > 960 ? -326 : 0} 0)`, inv: (x) => 13 + (x - 190) / (1086 / 21) };
    } else {
      const Y = (h) => 20 + (h - 14) * 31; svg.setAttribute('viewBox', '0 0 342 690'); s += `<rect x="66" y="${Y(20)}" width="276" height="${Y(30) - Y(20)}" fill="#d3dcec"/>`;
      for (let h = 14; h <= 34; h += 2) s += `<text x="0" y="${Y(h) + 5}" font-size="14.5" font-weight="700" fill="${INK}">${h == 24 ? tt('Midnight', 'Mesnatë') : clock(h)}</text><path d="M66 ${Y(h)}H342" stroke="#b7c3d9" stroke-width="1.2"/>`;
      LEGS.forEach(([r, a, z, t, sub], i) => { s += block(i, 78, Y(a) + 2, 252, Y(z) - Y(a) - 4, t, i == 1 ? tt('relabeled', 'etiketim') : sub, 252, r); });
      s += `<g id="now"><path d="M60 0H342" stroke="${RED}" stroke-width="3.5"/><circle cx="66" r="7" fill="${RED}"/></g>`; el = { at: (h) => `translate(0 ${Y(h)})` };
    }
    svg.innerHTML = s; set(now);
  };
  const block = (i, x, y, w, h, t, sub, _, lane) => `<clipPath id="cp${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="5" fill="#fff" stroke="${INK}" stroke-width="2"/>${txt(x, y, t, sub, INK, lane)}<g clip-path="url(#cp${i})"><g class="done" data-i="${i}" clip-path="url(#dn${i})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${i == 2 ? BLUE : INK}"/>${txt(x, y, t, sub, '#fff', lane)}</g></g><clipPath id="dn${i}"><rect id="dr${i}" x="${x}" y="${y}" width="${w}" height="${h}" data-w="${w}" data-h="${h}"/></clipPath>`;
  const txt = (x, y, t, sub, c, lane) => `<text x="${x + 16}" y="${y + 27}" font-size="18" font-weight="800" fill="${c}">${t}</text><text x="${x + 16}" y="${y + 47}" font-size="15.5" font-weight="500" fill="${c}">${lane ? lane + ', ' + sub.charAt(0).toLowerCase() + sub.slice(1) : sub}</text>`;
  const set = (h) => {
    now = h; $('now').setAttribute('transform', el.at(h)); const w = WHERE.find((q) => h < q[0]) || WHERE.at(-1); $('w1').textContent = w[1]; $('w2').textContent = w[2]; $('wt').textContent = clock(h);
    svg.querySelectorAll('.tick').forEach((t) => { t.style.opacity = Math.abs(t.dataset.h - h) < 1.6 ? 0 : 1; });
    if (!tall) { $('nt').textContent = clock(h); $('n1').textContent = w[1]; $('n2').textContent = w[2]; $('flag').setAttribute('transform', el.flag(h)); svg.querySelector('.nite').style.opacity = h > 14 && h < 23.2 && h > 13.8 && 190 + (h - 13) * 51.7 + 330 > 552 ? 0 : 1; }
    LEGS.forEach(([, a, z], i) => { const r = $('dr' + i), f = clamp((h - a) / (z - a), 0, 1); r.setAttribute(tall ? 'height' : 'width', (tall ? r.dataset.h : r.dataset.w) * f); });
    range.value = h; range.style.setProperty('--f', (h - A) / (Z - A)); range.setAttribute('aria-valuetext', `${clock(h)}, ${w[1]}`); const t = words(h); if (h2.textContent != t) h2.textContent = t;
  };
  let touched = false; const take = (h) => { touched = true; set(clamp(Math.round(h * 4) / 4, A, Z)); };
  range.addEventListener('input', () => take(+range.value));
  let drag = false; const move = (e) => { if (tall) return; const r = svg.getBoundingClientRect(); take(el.inv((e.clientX - r.left) / r.width * 1320)); };
  svg.addEventListener('pointerdown', (e) => { if (tall) return; drag = true; svg.setPointerCapture(e.pointerId); move(e); }); svg.addEventListener('pointermove', (e) => drag && move(e)); for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { drag = false; });
  build(); phone.addEventListener('change', build);
  if (!reduced) seen(svg, () => run(3000, (u) => { if (!touched) set(14 + 12 * (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2)); }), 0.45);
}

/* ---- the rack: order a pallet and watch it leave ---- */
export function racks() {
  const svg = $('racks'); let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; let s = `<rect width="690" height="664" fill="${YEL}"/>`;
  const bays = 3, bw = 214, x0 = 24, lv = 5, lh = 120, mine = { '0-1-0': 0, '0-1-1': 0, '1-1-0': 0, '1-1-1': 0, '0-2-1': 1, '1-2-0': 1, '1-2-1': 1 };
  const load = (x, y, k) => { const m = k !== undefined, w = 88, h = m ? 78 : [52, 64, 78, 78][Math.floor(rnd() * 4)], c = m ? BLUE : ['#fff', '#fff', '#eef2f8', '#e8472b'][Math.floor(rnd() * 3.35)], e = m ? '#6d8af2' : c == '#e8472b' ? '#b93219' : '#b4bed2', n = h > 60 ? 3 : 2, ph = h / n; let q = '';
    for (let r = 0; r < n; r++) for (let j = 0; j < 3; j++) { const off = r % 2 ? [0, 0.36, 0.68, 1] : [0, 0.32, 0.64, 1]; q += `<rect x="${x + off[j] * w}" y="${y - 14 - h + r * ph}" width="${(off[j + 1] - off[j]) * w}" height="${ph}" fill="${c}" stroke="${e}" stroke-width="1.8"/>`; if (j == 1) q += `<rect x="${x + off[j] * w + 6}" y="${y - 14 - h + r * ph + ph - 11}" width="13" height="6" fill="${e}"/>`; }
    q += `<path d="M${x - 2} ${y - 12}h${w + 4}M${x - 2} ${y - 3}h${w + 4}" stroke="#8a5a1c" stroke-width="4"/><g fill="#8a5a1c"><rect x="${x - 2}" y="${y - 12}" width="10" height="11"/><rect x="${x + w / 2 - 5}" y="${y - 12}" width="10" height="11"/><rect x="${x + w - 8}" y="${y - 12}" width="10" height="11"/></g>`; return m ? `<rect x="${x + 1}" y="${y - 90}" width="86" height="88" rx="4" fill="none" stroke="${BLUE}" stroke-width="2" stroke-dasharray="6 6"/><g class="own" data-sku="${k}" role="button" tabindex="0" aria-label="${tt('Order this pallet', 'Porositeni këtë paletë')}">${q}</g>` : q; };
  for (let b = 0; b < bays; b++) for (let l = 0; l < lv; l++) for (let p = 0; p < 2; p++) { const x = x0 + b * bw + 15 + p * 98, y = 664 - l * lh, k = `${b}-${l}-${p}`; if (!(k in mine) && rnd() < 0.13) continue; s += load(x, y, mine[k]); }
  for (let l = 1; l < lv; l++) { s += `<rect x="${x0}" y="${664 - l * lh}" width="${bays * bw}" height="13" fill="${RED}"/>`; for (let b = 0; b < bays; b++) for (let p = 0; p < 2; p++) s += `<rect x="${x0 + b * bw + 40 + p * 98}" y="${664 - l * lh + 1.5}" width="42" height="10" fill="#fff"/><text x="${x0 + b * bw + 61 + p * 98}" y="${664 - l * lh + 10}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${INK}">${'ABC'[b]}${l + 1}-${p + 1}</text>`; }
  for (let b = 0; b <= bays; b++) { s += `<rect x="${x0 + b * bw - 7}" y="34" width="14" height="630" fill="${BLUE}"/>`; for (let y = 46; y < 655; y += 16) s += `<rect x="${x0 + b * bw - 2}" y="${y}" width="4" height="7" fill="${INK}"/>`; s += `<rect x="${x0 + b * bw - 13}" y="654" width="26" height="10" fill="${INK}"/>`; }
  svg.innerHTML = s;
  const own = [...svg.querySelectorAll('.own')], count = [$('s0'), $('s1')], said = $('ship'), again = $('restock');
  const tally = () => { const left = [0, 1].map((k) => own.filter((o) => o.dataset.sku == k && !o.classList.contains('gone')).length); left.forEach((n, k) => { count[k].textContent = n ? tt(`${n} pallet${n > 1 ? 's' : ''}`, `${n} palet${n > 1 ? 'a' : 'ë'}`) : tt('None left', 'S’ka mbetur'); }); const out = own.length - left[0] - left[1]; said.textContent = out ? tt(`${out} pallet${out > 1 ? 's' : ''} on tonight’s trailer, door 4`, `${out} palet${out > 1 ? 'a' : 'ë'} në rimorkion e sotme, porta 4`) : tt('Press a blue pallet to order it', 'Shtypni një paletë blu për ta porositur'); again.hidden = !out; };
  own.forEach((o) => { const take = () => { o.classList.toggle('gone'); tally(); }; o.addEventListener('click', take); o.addEventListener('keydown', (e) => { if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); take(); } }); });
  again.addEventListener('click', () => { own.forEach((o) => o.classList.remove('gone')); tally(); }); tally();
}

/* ---- the sentence that is a form ---- */
export function quote(onCity, onCount) {
  const [n, a, b, day] = ['q-n', 'q-a', 'q-b', 'q-d'].map($), out = $('answer'), form = n.form, g = document.createElement('canvas').getContext('2d'), DAYN = sq ? ['të hënën', 'të martën', 'të mërkurën', 'të enjten', 'të premten'] : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const size = () => [n, a, b, day].forEach((i) => { const c = getComputedStyle(i), f = parseFloat(c.fontSize); g.font = `900 ${f}px "Overpass Variable"`; i.style.width = Math.max(f * 1.05, g.measureText(i.value).width - i.value.length * f * 0.04 + f * 0.68) + 'px'; if (i == day) i.style.width = parseFloat(i.style.width) + f * 0.55 + 'px'; });
  const list = $('cities'); Object.keys(CITIES).sort().forEach((c) => { const o = document.createElement('option'); o.value = c; list.append(o); });
  const read = () => {
    size(); const q = parseInt(n.value, 10), A = find(a.value), B = find(b.value), how = !q || q < 1 ? '' : sq ? (q < 11 ? `${q == 1 ? 'Një paletë e ndan' : q + ' paleta e ndajnë'} rimorkion me mallra të tjera.` : q < 21 ? `${q} paleta rrinë në një rimorkio gjatë gjithë rrugës.` : q <= 26 ? `${q} paleta zënë gjithë rimorkion.` : `${q} paleta duan ${Math.ceil(q / 26)} rimorkio.`) : q < 11 ? `${q == 1 ? 'One pallet shares' : q + ' pallets share'} a trailer.` : q < 21 ? `${q} pallets stay on one trailer the whole way.` : q <= 26 ? `${q} pallets take the whole trailer.` : `${q} pallets need ${Math.ceil(q / 26)} trailers.`;
    let lane = ''; if (A && B && A[0] != B[0]) { const mi = miles(A[1], B[1]), k = dayOf(mi), i = day.selectedIndex; lane = `About ${round(mi)} road miles, `; if (sq) { lane = `Rreth ${round(mi)} milje rrugë, ${k == 3 ? 'katër ose pesë ditë udhëtim.' : i + k + 1 < 5 ? `dorëzim ${DAYN[i + k + 1]}.` : `dorëzim ${DAYN[(i + k + 1) % 5]} e javës tjetër.`}`; } else lane += k == 3 ? 'four or five days on the road.' : i + k + 1 < 5 ? `delivered ${DAYN[i + k + 1]}.` : `delivered the following ${DAYN[(i + k + 1) % 5]}.`; } else if (a.value && b.value) lane = A && B ? tt('That is the same city twice.', 'Është i njëjti qytet dy herë.') : tt('A dispatcher will check the miles for that one.', 'Për këtë, miljet i kontrollon një dispeçer.');
    out.textContent = [how, lane].filter(Boolean).join(' '); $('sent').textContent = '';
  };
  n.addEventListener('input', () => { n.value = n.value.replace(/\D/g, '').slice(0, 3); read(); const q = +n.value; if (q) onCount(q); }); for (const i of [a, b]) { i.addEventListener('input', read); i.addEventListener('focus', () => i.select()); } b.addEventListener('change', () => { const c = find(b.value); if (c) onCity(c[0]); }); day.addEventListener('change', read);
  form.addEventListener('submit', (e) => { e.preventDefault(); $('sent').textContent = tt('This is a concept design, so nothing was sent.', 'Ky është një website koncept, ndaj nuk u dërgua asgjë.'); });
  read(); document.fonts.ready.then(size); addEventListener('resize', size);
  return { to: (c) => { b.value = c; read(); }, count: (q) => { n.value = q; read(); } };
}
