// The year on the map, and the enquiry form.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduced } from '../stage3d.js';
import { t as tt } from '../lang.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const legs = $$('.leg'), ports = $$('.port'), stops = $$('.y-stops button'), boat = $('.boat'); const len = legs.map((l) => l.getTotalLength());
let at = 0; const pos = { v: 0 }; // v counts ports; 3.4 is on the way from the 4th to the 5th
legs.forEach((l, i) => { l.dataset.d = l.getAttribute('d'); });
function draw() {
  const v = pos.v, i = Math.min(11, Math.ceil(v)), t = i === 0 ? 1 : v - (i - 1), l = legs[i], n = len[i], p = l.getPointAtLength(n * Math.min(1, t)), q = l.getPointAtLength(Math.max(0, n * t - 2)), r = l.getPointAtLength(Math.min(n, n * t + 2)); let a = (Math.atan2(r.y - q.y, r.x - q.x) * 180) / Math.PI; const f = Math.abs(a) > 90 ? -1 : 1; if (f < 0) a -= 180;
  boat.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(${f} 1)`);
  legs.forEach((k, j) => { const on = j < i || j === i ? (j === i ? t : 1) : 0; k.style.strokeDasharray = ''; k.classList.toggle('done', j <= i && j > 0 && on > 0.98); });
  ports.forEach((c, j) => c.classList.toggle('now', j === Math.round(v)));
}
const LIGHT = { sea: tt('See the ship at sea at noon', 'Shiheni anijen në det, në mesditë'), fjord: tt('See the ship in the fjord', 'Shiheni anijen në fjord'), harbour: tt('See the ship in harbour at night', 'Shiheni anijen natën në port') };
function pick(i, instant) {
  at = i; const d = stops[i].dataset; stops.forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  $('.y-month').textContent = d.month; $('.y-town').textContent = d.town; $('.y-days').textContent = tt(`${d.days} days in ${d.land}`, `${d.days} ditë në ${d.land}`); $('.y-light').textContent = LIGHT[d.place]; $('.y-light').dataset.place = d.place;
  gsap.killTweensOf(pos); if (instant || reduced) { pos.v = i; draw(); } else { gsap.to(pos, { v: i, duration: Math.min(2.2, 0.7 + Math.abs(i - pos.v) * 0.28), ease: 'power2.inOut', onUpdate: draw }); gsap.fromTo(['.y-month', '.y-town', '.y-days'], { x: 14 }, { x: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04 }); }
}
stops.forEach((b, i) => { b.addEventListener('click', () => pick(i)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = (i + d + 12) % 12; stops[n].focus(); pick(n); } }); });
ports.forEach((c, i) => c.addEventListener('click', () => pick(i)));
$('.y-light').addEventListener('click', (e) => dispatchEvent(new CustomEvent('ship:place', { detail: e.currentTarget.dataset.place })));
pick(0, true);
// she sails from January to July the first time the map is seen
if (reduced) pick(6, true); else ScrollTrigger.create({ trigger: '.y-map', start: 'top 70%', once: true, onEnter: () => pick(6) });

const form = $('.enquire form'), note = $('.f-note');
form.addEventListener('submit', (e) => {
  e.preventDefault(); let bad = null; for (const i of form.querySelectorAll('input')) { const ok = i.checkValidity(); ok ? i.removeAttribute('aria-invalid') : i.setAttribute('aria-invalid', 'true'); if (!ok) bad ||= i; }
  if (bad) { note.textContent = bad.name === 'email' ? tt('We need an email address we can answer, such as name@post.example.', 'Na duhet një email ku t’ju përgjigjemi, p.sh. emri@post.example.') : tt('Please tell us your name.', 'Ju lutemi, na tregoni emrin.'); bad.focus(); return; }
  note.textContent = tt(`Thank you, ${form.name.value.trim().split(' ')[0]}. This is a sample site, so nothing was sent.`, `Faleminderit, ${form.name.value.trim().split(' ')[0]}. Ky është një website koncept, ndaj nuk u dërgua asgjë.`); form.querySelector('button').textContent = tt('Dates requested', 'Datat u kërkuan');
});
