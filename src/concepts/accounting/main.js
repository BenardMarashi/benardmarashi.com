import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { OPENING, CLOSING, GROUPS, money } from './tape.js';
import { sq, num, t as tt } from '../lang.js';
gsap.registerPlugin(ScrollTrigger);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
$('.menu').addEventListener('click', (e) => { if (e.target.closest('a')) e.currentTarget.open = false; });

/* ---------- hero: the machine prints October, then it is stamped ---------- */
(async () => {
  const canvas = $('#tape'), hero = $('.hero'), again = $('.again'); let s;
  try { const { machine } = await import('./machine.js'); s = await machine(canvas); } catch (e) { console.info('3D model unavailable, showing the still.', e?.message); hero.classList.add('still'); return; }
  await s.start(); if (still) return;
  const { S, LEN, lines } = s; let n = 0, tl, busy = false;
  function print() {
    tl?.kill(); busy = true; again.hidden = true; n = 0; Object.assign(S, { feed: .45, stamp: 0, ink: 0, kick: 0 }); s.display(money(0));
    // the feed advances line by line: quick at first, easing into the total
    const p = { i: 0 }, stops = [.45, ...lines.map((l) => l.at), LEN]; let sway = 0;
    const feed = () => { const i = Math.min(Math.floor(p.i), stops.length - 2), f = p.i - i, e = f * f * (3 - 2 * f); S.feed = stops[i] + (stops[i + 1] - stops[i]) * (.35 * f + .65 * e);
      while (n < i) { const l = lines[n++]; if (!l) break; s.display(money(l.v)); s.press(l.rule ? (n === lines.length ? 'total' : 'sub') : l.v < 0 ? 'minus' : 'plus'); if (!l.bold) for (const c of new Set(money(l.v).replace(/\D/g, '').slice(0, 2))) s.press(c); S.sway = sway = -sway || .25; } };
    tl = gsap.timeline({ onComplete: () => { busy = false; again.hidden = false; } });
    tl.to(p, { i: stops.length - 1, duration: 1.75, ease: 'sine.out', onUpdate: feed }, .15).to(S, { sway: 0, duration: .5 }, 1.75)
      .to(S, { stamp: 1, duration: .42, ease: 'power2.in' }, 1.72).set(S, { ink: 1 }, 2.14).fromTo(S, { kick: 1 }, { kick: 0, duration: .5, ease: 'elastic.out(1.1,.35)', immediateRender: false }, 2.14).to(S, { sway: .5, duration: .09, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 2.14)
      .to(S, { stamp: 2, duration: .75, ease: 'power2.inOut' }, 2.24);
  }
  setTimeout(print, 480); again.addEventListener('click', print); // the machine is there first, then it starts
  const pt = { x: 0, y: 0 }, now = { x: 0, y: 0, t: 0, s: 0 }; let turn = 0, drag = null, sc = 0, entry = '';
  hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pt.x = e.clientX / innerWidth - .5; pt.y = e.clientY / innerHeight - .5; } if (drag) { turn = clamp(drag.t - (e.clientX - drag.x) / innerWidth * 3, -.22, .28); } });
  canvas.addEventListener('pointermove', (e) => { if (!drag && e.pointerType === 'mouse') canvas.classList.toggle('key', !!s.keyAt(e.offsetX, e.offsetY)); });
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, t: turn }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', (e) => { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6 && !busy) { // the keys work
    const k = s.keyAt(e.offsetX, e.offsetY); if (k) { s.press(k); if (k === 'total') return void setTimeout(print, 120); if (/^\d+$/.test(k)) entry = (entry + k).slice(-9); else entry = k === 'clear' ? '' : entry; s.display(k === 'sub' ? money(CLOSING) : money(+(entry || 0) / 100)); } } });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, () => { drag = null; });
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom top', onUpdate: (t) => { sc = t.progress; } });
  s.onFrame((dt) => { const k = 1 - Math.exp(-dt * 5), q = 1 - Math.exp(-dt * 11); now.x += (pt.x - now.x) * k; now.y += (pt.y - now.y) * k; now.t += (turn - now.t) * q; now.s += (sc - now.s) * q; S.yaw = now.t - now.x * .16; S.tilt = now.y * .06 + now.s * .32; return true; });
})();

/* ---------- November ---------- */
{ const c = $('#cal'), P = { pink: ['var(--pink)', 'var(--wine)'], canary: ['var(--canary)', 'var(--wine)'], wine: ['var(--wine)', '#fff'], carbon: ['var(--carbon)', '#fff'], wash: ['var(--wash)', 'var(--wine)'] };
  const B = [[0, 0, 3, 'pink', tt('We pull bank, card and till records', 'Mbledhim bankën, kartat dhe arkën'), tt('1 to 3', '1 deri në 3')], [3, 0, 2, 'canary', tt('You answer our questions', 'Ju na përgjigjeni'), tt('4 and 5', '4 dhe 5')], [5, 0, 2, 'wine', tt('We reconcile every account', 'Rakordojmë llogaritë'), tt('6 and 7', '6 dhe 7')], [0, 1, 2, 'wine', tt('A CPA reviews it', 'E rishikon kontabli'), tt('8 and 9', '8 dhe 9')], [2, 1, 1, 'carbon', tt('Books closed', 'Mbyllja'), tt('the 10th', 'më 10')], [3, 1, 4, 'wash', tt('You run your business', 'Ju drejtoni biznesin tuaj'), tt('11 to 30', '11 deri në 30')], [0, 2, 7, 'wash', ''], [0, 3, 7, 'wash', ''], [0, 4, 2, 'wash', '']];
  let h = ''; for (let i = 1; i <= 30; i++) h += `<div class="d">${i}</div>`;
  h += B.map(([x, y, w, k, t]) => `<div class="bar" style="left:${x / 7 * 100}%;top:calc(${y * 20}% + ${y * 0}px + var(--by));width:calc(${w / 7 * 100}% - 2px);background:${P[k][0]};color:${P[k][1]}"><span>${t}</span></div>`).join('') + `<div class="rest" style="left:calc(${200 / 7}% + 1.5vw);top:calc(80% + 1.3vw)">${tt('Same again in December.', 'Njësoj në dhjetor.')}</div><div class="pin"></div>`; c.innerHTML = h;
  const by = () => c.style.setProperty('--by', innerWidth <= 760 ? '31px' : '45px'); by(); addEventListener('resize', by);
  $('#steps').innerHTML = B.filter((b) => b[4]).map((b) => `<li style="--c:${P[b[3]][0]}"><b>${b[5][0].toUpperCase() + b[5].slice(1)}</b>${b[4]}</li>`).join('');
  const bars = $$('.bar', c), pin = $('.pin', c), rest = $('.rest', c);
  if (still) pin.remove(); else {
    // scrolling passes the days; each job fills in as its days go by
    const go = (p) => { const day = p * 30; let at = 0; bars.forEach((b, i) => { const w = B[i][2], k = clamp((day - at) / w); b.style.clipPath = `inset(0 ${(1 - k) * 100}% 0 0)`; at += w; }); const d = Math.min(day, 29.999), row = Math.floor(d / 7); pin.style.left = (d % 7) / 7 * 100 + '%'; pin.style.top = `calc(${row * 20}% + var(--by) + ${innerWidth <= 760 ? 11 : 27}px)`; pin.style.opacity = p > .995 || p < .002 ? 0 : 1; rest.style.opacity = p > .97 ? 1 : 0; };
    go(0); const o = { p: 0 }; ScrollTrigger.create({ trigger: c, start: 'top 72%', end: () => 'top ' + (innerWidth <= 760 ? '25%' : '12%'), onUpdate: (t) => { if (t.progress > o.m || !o.m) { o.m = t.progress; gsap.to(o, { p: o.m, duration: .45, ease: 'power2.out', overwrite: true, onUpdate: () => go(o.p) }); } } }); } }

/* ---------- where the cash went ---------- */
{ const svg = $('#wf'), R = [[tt('Opening', 'Hapja'), OPENING, 't'], ...GROUPS.map(([n, v]) => [sq ? { Sales: 'Shitje', Ingredients: 'Përbërës', Payroll: 'Paga', Rent: 'Qira', Loan: 'Hua', 'Sales tax': 'Tatim shitje' }[n] : n, v, v > 0 ? 'u' : '']), [tt('Closing', 'Mbyllja'), CLOSING, 't']], colour = { t: '#430b20', u: '#2f3fc4', '': '#f07a9b' }; let built = still;
  const label = (v) => num(Math.round(v)).replace('-', '−');
  const draw = () => { const W = svg.clientWidth, H = svg.clientHeight, ph = W < 560; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); let run = 0, s = '';
    if (!ph) { const y = (v) => H - 48 - v / 1000 * (H - 88) / 109.6, st = W / 8, w = st * .74; s += `<path d="M0 ${y(0)}H${W}" stroke="#430b20" stroke-width="2"/>`;
      R.forEach((r, i) => { const x = i * st + (st - w) / 2, a = r[2] === 't' ? 0 : run, b = r[2] === 't' ? r[1] : run + r[1]; run = b; const top = y(Math.max(a, b)), h = Math.abs(y(a) - y(b));
        s += `<g data-i="${i}"><rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${colour[r[2]]}" style="transform-origin:0 ${y(a)}px"/>${i < 7 ? `<path class="k" d="M${x + w} ${y(run)}H${x + st}" stroke="#430b20" stroke-width="1.5" stroke-dasharray="3 3"/>` : ''}<text x="${x + w / 2}" y="${top - 10}" text-anchor="middle" font-family="Martian Mono Variable" font-size="${Math.min(15, st / 7)}" font-weight="600" letter-spacing="-.8" fill="#430b20">${label(r[1])}</text><text x="${x + w / 2}" y="${H - 20}" text-anchor="middle" font-size="${Math.min(17, st / 6)}" font-weight="500" fill="#430b20">${r[0]}</text></g>`; });
    } else { const x = (v) => v / 1000 * W / 109.6, st = H / 8; // on its side: name and figure above each bar
      R.forEach((r, i) => { const y = i * st, a = r[2] === 't' ? 0 : run, b = r[2] === 't' ? r[1] : run + r[1]; run = b; const l = x(Math.min(a, b)), w = x(Math.abs(b - a));
        s += `<g data-i="${i}"><text x="0" y="${y + 18}" font-size="17" font-weight="600" fill="#430b20">${r[0]}</text><text x="${W}" y="${y + 18}" text-anchor="end" font-family="Martian Mono Variable" font-size="14" font-weight="600" fill="#430b20">${label(r[1])}</text><rect class="h" x="${l}" y="${y + 26}" width="${w}" height="${st - 38}" fill="${colour[r[2]]}" style="transform-origin:${x(a)}px 0"/></g>`; }); }
    svg.innerHTML = s;
    if (!built) { gsap.set($$('rect', svg), ph ? { scaleX: 0 } : { scaleY: 0 }); if (!ph) gsap.set($$('.k', svg), { opacity: 0 }); }
    $$('g', svg).forEach((g) => { g.addEventListener('pointerenter', () => hot([+g.dataset.i])); g.addEventListener('pointerleave', () => hot([])); }); };
  const hot = (l) => { svg.classList.toggle('pick', l.length > 0); $$('g', svg).forEach((g) => g.classList.toggle('hot', l.includes(+g.dataset.i))); };
  draw(); let was = innerWidth; addEventListener('resize', () => { if (innerWidth !== was) { was = innerWidth; draw(); } });
  $$('.says div').forEach((d) => { const l = d.dataset.b.split(',').map(Number); d.addEventListener('pointerenter', () => hot(l)); d.addEventListener('pointerleave', () => hot([])); });
  if (!still) ScrollTrigger.create({ trigger: svg, start: 'top 70%', once: true, onEnter: () => { built = true; $$('g', svg).forEach((g, i) => { const t = i * .15; gsap.to($('rect', g), { scaleX: 1, scaleY: 1, duration: .42, ease: 'power3.out', delay: t }); const k = $('.k', g); if (k) gsap.to(k, { opacity: 1, duration: .1, delay: t + .3 }); }); } }); }

/* ---------- the form ---------- */
{ const I = sq ? [[1, 'Librat e muajit', 'Deri në tri llogari bankare ose karta, mbyllur më 10', 540], [1, 'Pagat', 'Deri në dymbëdhjetë veta, çdo dy javë, me deklarimet', 210], [1, 'Tatimi mbi shitjet', 'Shteti dhe qarku, i deklaruar dhe i paguar nga llogaria juaj', 95], [1, 'Deklarata e biznesit dhe personale', 'E shpërndarë gjatë vitit, që prilli të mos kushtojë më shumë', 240], [0, 'Plani i parave', 'Parashikim për trembëdhjetë javët në vijim, bashkë me librat', 180], [0, 'Muajt e prapambetur', 'Muaj të vjetër që nuk u mbyllën kurrë, me çmim për muaj', 320]] : [[1, 'Monthly books', 'Up to three bank or card accounts, closed by the 10th', 540], [1, 'Payroll', 'Up to twelve people, every two weeks, filings included', 210], [1, 'Sales tax', 'State and county, filed and paid from your account', 95], [1, 'Business and personal returns', 'Spread over the year, so April costs nothing extra', 240], [0, 'Cash plan', 'A rolling thirteen-week forecast, updated with the books', 180], [0, 'Catch-up work', 'Older months that were never closed, priced per month', 320]];
  const ck = ['M4 17c5 3 7 8 8 10C16 14 22 4 33-3', 'M3 15c4 2 7 7 9 11C17 13 24 5 31-2', 'M5 16c3 2 6 6 7 9C15 15 23 3 34-4', 'M3 17c5 2 7 6 9 9C16 15 21 6 32 0'], usd = (v) => '$' + num(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  $('#items').innerHTML = I.map((x, i) => `<label class="li"><input type="checkbox" ${x[0] ? 'checked' : ''} value="${x[3]}"><svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><rect x="2" y="2" width="24" height="24" stroke-width="2"/><path pathLength="1" d="${ck[i % 4]}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span><strong>${x[1]}</strong><small>${x[2]}</small></span><span class="num">${usd(x[3])}</span></label>`).join('');
  const box = $$('#items input'), out = $('#total'), pad = $('.pad3'), v = { n: 1085 }; let bump;
  const sum = (quick) => { const n = box.reduce((a, b) => a + (b.checked ? +b.value : 0), 0); gsap.to(v, { n, duration: still || quick ? 0 : .4, ease: 'power2.out', overwrite: true, onUpdate: () => { out.textContent = usd(Math.round(v.n)); }, onComplete: () => { out.textContent = usd(n); } }); };
  $('#order').addEventListener('change', () => { sum(); clearTimeout(bump); pad.classList.add('bump'); bump = setTimeout(() => pad.classList.remove('bump'), 130); });
  $('#order').addEventListener('submit', (e) => e.preventDefault());
  // sign it with a finger or a mouse
  const pen = $('.pen'), ink = $('#ink'), g = ink.getContext('2d'); let last = null;
  $('#resign').addEventListener('click', (e) => { const r = Math.min(devicePixelRatio, 2); ink.width = ink.clientWidth * r; ink.height = ink.clientHeight * r; g.scale(r, r); g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#2f3fc4'; pen.classList.add('on'); e.target.textContent = tt('Clear', 'Pastroni'); });
  const xy = (e) => { const k = ink.offsetWidth / ink.getBoundingClientRect().width; return [e.offsetX, e.offsetY, k]; };
  ink.addEventListener('pointerdown', (e) => { ink.setPointerCapture(e.pointerId); last = xy(e); g.beginPath(); g.arc(last[0], last[1], 1.3, 0, 7); g.fillStyle = '#2f3fc4'; g.fill(); });
  ink.addEventListener('pointermove', (e) => { if (!last) return; const p = xy(e); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; });
  for (const k of ['pointerup', 'pointercancel']) ink.addEventListener(k, () => { last = null; });
  if (!still) { // it fills itself in once, then it is yours
    box.forEach((b) => { b.checked = false; }); v.n = 0; out.textContent = usd(0); gsap.set('.pen svg path', { strokeDashoffset: 1 }); let mine = false; $('#order').addEventListener('pointerdown', () => { mine = true; }, { once: true });
    ScrollTrigger.create({ trigger: '#items', start: 'top 68%', once: true, onEnter: () => { I.forEach((x, i) => { if (x[0]) gsap.delayedCall(.1 + i * .26, () => { if (!mine) { box[i].checked = true; sum(); } }); }); gsap.to('.pen svg path', { strokeDashoffset: 0, duration: 1.1, delay: 1.3, ease: 'power1.inOut' }); } }); } }

/* ---------- days left, counted from today ---------- */
{ const now = new Date(); now.setHours(0, 0, 0, 0);
  $$('.dt').forEach((d) => { const n = Math.round((new Date(d.dataset.d) - now) / 864e5), i = $('i', d), say = (v) => { i.textContent = n < 0 ? tt('Filed and done', 'E dorëzuar') : n === 0 ? tt('Today', 'Sot') : tt(`In ${v} ${v === 1 ? 'day' : 'days'}`, `Edhe ${v} ditë`); }; say(n);
    if (still) return; d.style.setProperty('--on', 0); ScrollTrigger.create({ trigger: d, start: 'top 88%', once: true, onEnter: () => { d.style.setProperty('--on', 1); if (n > 0) { const o = { v: Math.min(n + 60, 365) }; gsap.to(o, { v: n, duration: .9, ease: 'power2.out', onUpdate: () => say(Math.round(o.v)) }); } } }); }); }
document.fonts.ready.then(() => ScrollTrigger.refresh());
