// Below the explorer: the baking plan on the same clock, the folding of the dough, and when we are open.
import gsap from 'gsap';
import { reduced } from '../stage3d.js';
import { clock, items, ovenPlan } from './data.js';
import { sq, t as tt } from '../lang.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
{ // ---- baking plan
  const A = 3.5, Z = 13, X = (h) => (h - A) / (Z - A) * 100, el = $('#chart'), name = (id) => items.find((i) => i.id === id).name;
  el.innerHTML = `<div class="hours" aria-hidden="true">${[4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((h) => `<span style="left:${X(h)}%">${clock(h, 1)}</span>`).join('')}</div>` + items.map((it) => `<div class="row"><b>${name(it.id)}</b><div class="lane">${ovenPlan.filter((o) => o[3] === it.id).map((o) => `<button type="button" data-in="${o[1]}" data-out="${o[2]}" style="left:${X(o[1])}%;width:${X(o[2]) - X(o[1])}%" aria-label="${o[0]}, ${tt('in at', 'hyn në')} ${clock(o[1])}, ${tt('out at', 'del në')} ${clock(o[2])}. ${tt('Set the clock', 'Vendoseni orën')}"><span>${clock(o[2], 1)}</span></button>`).join('')}${it.id === 'cruller' ? it.bakes.map(([h]) => `<button type="button" class="fry" data-in="${h - .2}" data-out="${h}" style="left:${X(h - .2)}%;width:${X(h) - X(h - .2)}%" aria-label="${tt('Crullers, fried, ready at', 'Cruller, të skuqur, gati në')} ${clock(h)}. ${tt('Set the clock', 'Vendoseni orën')}"><span>${clock(h, 1)}</span></button>`).join('') : ''}</div></div>`).join('') + '<div class="head" id="head"><i></i></div>';
  const all = [...ovenPlan.map((o) => [o[2], o[0]]), [4.75, tt('Crullers', 'Cruller-ët')], [7, tt('Crullers', 'Cruller-ët')]].sort((a, b) => a[0] - b[0]), bars = $$('button', el);
  addEventListener('bakery:time', ({ detail: t }) => { $('#head').style.setProperty('--x', Math.min(1, Math.max(0, X(t) / 100))); for (const b of bars) b.dataset.s = t >= +b.dataset.out ? 'done' : t >= +b.dataset.in ? 'in' : ''; const n = all.find((a) => a[0] > t); $('#nextout').textContent = n ? tt(`It is ${clock(Math.round(t * 12) / 12)} in the bakery. Next out: ${n[1].toLowerCase()} at ${clock(n[0], 1)}.`, `Në furrë është ora ${clock(Math.round(t * 12) / 12)}. Më pas dalin: ${n[1].toLowerCase()}, në ${clock(n[0], 1)}.`) : tt(`It is ${clock(Math.round(t * 12) / 12)} in the bakery. Baking is done for the day.`, `Në furrë është ora ${clock(Math.round(t * 12) / 12)}. Pjekja për sot mbaroi.`); });
  el.onclick = (e) => { const b = e.target.closest('button'); if (b) dispatchEvent(new CustomEvent('bakery:goto', { detail: +b.dataset.out + .02 })); };
}
{ // ---- laminating: the sheet is rolled long, then folded in three
  const svg = $('#lam'), btn = $('#foldit'), out = $('#count'), L = 60, Rr = 580, base = 330, s = { n: 0, roll: 0, fold: 0 }; const N = [1, 3, 9, 27]; let busy = false;
  function layers(x, y, w, h, n) { let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(9, h / 2)}" fill="#f6e3b8"/>`; const k = h / (n * 2 + 1); for (let i = 0; i < n; i++) o += `<rect x="${x + 5}" y="${(y + k * (i * 2 + 1)).toFixed(2)}" width="${w - 10}" height="${(k * (n > 9 ? .95 : 1)).toFixed(2)}" fill="#f4c21f"/>`; return o; }
  function paint() {
    const n = N[s.n], h0 = 118, thin = h0 / 3, h = h0 + (thin - h0) * s.roll, w0 = 250, w1 = 580 * .92, w = w0 + (w1 - w0) * s.roll, x = 320 - w / 2; let o = '<rect x="20" y="330" width="600" height="16" rx="3" fill="#16314a"/>';
    if (s.fold <= 0) o += layers(x, base - h, w, h, n);
    else { const t = w / 3, y = base - h, a = Math.min(1, s.fold * 2) * 180, b = Math.max(0, s.fold * 2 - 1) * 180; const mid = layers(x + t, y, t, h, n); o += mid; o += `<g transform="translate(0 ${-h * Math.min(1, s.fold * 2) * 0}) rotate(${a} ${x + t} ${y})">${layers(x, y, t, h, n)}</g>`; o += b > 0 ? `<g transform="rotate(${-b} ${x + 2 * t} ${y - h * (b / 180) * .5})">${layers(x + 2 * t, y, t, h, n)}</g>` : layers(x + 2 * t, y, t, h, n); }
    if (s.roll > 0 && s.roll < 1 && s.fold === 0) { const px = 320 + Math.sin(s.roll * 9) * w * .36; o += `<circle cx="${px}" cy="${base - h - 34}" r="34" fill="#b3132f"/><circle cx="${px}" cy="${base - h - 34}" r="9" fill="#fff"/>`; }
    svg.innerHTML = o;
  }
  const say = () => { out.innerHTML = `<b>${N[s.n]}</b> ${tt(s.n ? 'butter layers' : 'butter layer', s.n ? 'shtresa gjalpi' : 'shtresë gjalpi')}`; btn.textContent = s.n === 3 ? tt('Start again', 'Nisni nga fillimi') : tt('Roll and fold', 'Hapeni dhe paloseni'); };
  btn.onclick = () => { if (busy) return; if (s.n === 3) { s.n = 0; paint(); say(); return; } if (reduced) { s.n++; paint(); say(); return; } busy = true; gsap.timeline({ onUpdate: paint, onComplete() { busy = false; } }).to(s, { roll: 1, duration: .95, ease: 'power1.inOut' }).to(s, { fold: 1, duration: 1.15, ease: 'power2.inOut' }).call(() => { s.n++; s.roll = s.fold = 0; say(); paint(); if (!reduced) gsap.fromTo(svg, { scaleY: 1.03 }, { scaleY: 1, transformOrigin: '50% 80%', duration: .35 }); }); };
  if (reduced) s.n = 3; paint(); say();
}
{ // ---- hours, in Milwaukee time
  const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((q) => [q.type, q.value])), i = D.indexOf(p.weekday), h = +p.hour + p.minute / 60, open = i !== 1 && h >= 5.5 && h < 15;
  $('#hrs tbody').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => `<tr${d === i ? ' class="today"' : ''}><th scope="row">${sq ? ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'][d] : D[d]}</th><td>${d === 1 ? tt('Closed', 'Mbyllur') : tt('5:30 am to 3 pm', '5:30–15:00')}</td></tr>`).join(''); const nx = i === 1 || (i === 0 && h >= 15) ? tt('Tuesday', 'të martën') : h < 5.5 ? tt('today', 'sot') : tt('tomorrow', 'nesër'); $('#opennow').innerHTML = open ? `<i class="lit"></i>${tt('Open right now, until 3 pm', 'Hapur tani, deri në 15:00')}` : `<i></i>${tt(`Closed right now. Open ${i === 1 ? 'tomorrow' : nx} at 5:30 am`, `Mbyllur tani. Hapet ${i === 1 ? 'nesër' : nx} në 5:30`)}`;
}
