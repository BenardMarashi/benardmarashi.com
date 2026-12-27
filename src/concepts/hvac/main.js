import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hero } from './hero.js';
import { tank, street } from './draw.js';
import { year } from './year.js';
import { num, date, cap, t as tt } from '../lang.js';
gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = matchMedia('(max-width: 900px)');

// ---------- the house
const root = $('.hero'); let house = null;
hero(root).then((h) => { house = h; }).catch((e) => { console.info('3D not available', e); root.classList.add('flat'); });
const SYS = { 'No heat': 1, 'A leak': 3, 'No hot water': 4 };
$$('.book [name=w]').forEach((r) => r.addEventListener('change', () => house?.show(SYS[r.value] || 0)));
$('.book').addEventListener('submit', (e) => {
  e.preventDefault(); const box = $('.slots'), d = new Date(), urgent = $('.book [name=w]:checked').value === 'No heat', o = [];
  for (let i = 1; o.length < 3; i++) { const t = new Date(d); t.setDate(d.getDate() + i); if (t.getDay()) o.push(`${cap(date(t, { weekday: 'short' }))}, ${tt(['8 to 10', '1 to 3', '10 to 12'], ['8:00–10:00', '13:00–15:00', '10:00–12:00'])[o.length]}`); }
  box.hidden = false; box.innerHTML = `<div>${o.map((s) => `<button type="button">${s}</button>`).join('')}</div><p aria-live="polite">${urgent ? tt('No heat right now? Call instead. We come at any hour.', 'S’keni ngrohje tani? Më mirë telefononi. Vijmë në çdo orë.') : tt('Sample times. Pick one.', 'Orare shembull. Zgjidhni një.')}</p>`;
  box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); box.querySelector('p').textContent = tt(`${b.textContent} picked. This is a concept page, so nothing is sent.`, `U zgjodh: ${b.textContent}. Ky është një website koncept, ndaj nuk dërgohet asgjë.`); }));
  if (!still) gsap.from(box.querySelectorAll('button'), { y: 14, scale: .92, duration: .35, stagger: .06, ease: 'back.out(2)' });
});

// ---------- symptoms and thermostat
const say = (set, now) => {
  $('#thmsg').textContent = set > now ? (set > 74 ? tt(`Set to ${set}. A higher number doesn't heat the house faster, it only runs the furnace for longer.`, `Vendosur në ${set}. Një numër më i lartë nuk e ngroh shtëpinë më shpejt, vetëm e mban kaldajën ndezur më gjatë.`) : tt(`It's ${now} inside, so the furnace runs until the house reaches ${set}.`, `Brenda janë ${now} gradë, ndaj kaldaja punon derisa shtëpia të arrijë ${set}.`))
    : set < now ? tt(`The furnace rests until the house drifts down to ${set}. That's worth doing overnight.`, `Kaldaja pushon derisa shtëpia të bjerë në ${set}. Ia vlen ta bëni gjatë natës.`) : tt(`${now} inside, and holding. If your own never gets here, start with the list.`, `${now} brenda, dhe mbahet. Nëse e juaja s’arrin kurrë deri këtu, niseni nga lista.`);
};
say(70, 61);
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); import('./thermo.js').then((m) => m.thermostat($('.dial'), say)).catch((x) => { console.info('3D not available', x); $('.dial').classList.add('flat'); }); } }, { rootMargin: '600px' }).observe($('.dial'));
$$('.acc details').forEach((d) => d.addEventListener('toggle', () => { if (d.open && !still) gsap.fromTo(d.querySelectorAll('li, p'), { x: -14 }, { x: 0, duration: .4, stagger: .05, ease: 'power3.out' }); ScrollTrigger.refresh(); }));

// ---------- the year fills in from January
year($('#Y'), $('.jobs'));
if (!still) {
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#Y', start: narrow.matches ? 'top 75%' : 'top 45%' } });
  tl.fromTo('#Y .wipe', { scaleX: .02, transformOrigin: '0 0' }, { scaleX: 1, duration: 1.7, ease: 'power1.inOut' });
  tl.fromTo('#Y .marks', { opacity: 0 }, { opacity: 1, duration: .5 }, 1);
  $$('#Y .pin').forEach((p, i) => tl.fromTo(p, { scale: 0, svgOrigin: `${(narrow.matches ? 32.5 : 120) * ([2, 3.6, 6.5, 8, 9.6][i] + .5)} ${narrow.matches ? 352 : 722}` }, { scale: 1, duration: .45, ease: 'back.out(1.6)' }, .3 + i * .27));
}

// ---------- the tank: run the shower, let it recover, and let the sediment build
const T = $('#T'); tank(T, $('.notes'));
const crop = () => T.setAttribute('viewBox', narrow.matches ? '568 0 444 900' : '0 0 1440 980'); crop(); narrow.addEventListener('change', crop);
const stops = [...T.querySelectorAll('.gs')], BASE = [0, .42, .7], fire = T.querySelector('.fire'), sed = T.querySelector('.sed'), flush = $('#flush'), shower = $('#shower'), shmsg = $('#shmsg');
const tk = { hot: 1, burn: 1 }; let years = 2, run = null;
const level = () => stops.forEach((s, i) => s.setAttribute('offset', Math.max(0, BASE[i] * tk.hot + (i ? 0 : 0)).toFixed(3)));
const flames = [...fire.children]; flames.forEach((f) => gsap.set(f, { transformOrigin: '50% 100%' }));
const flicker = still ? null : gsap.to(flames, { scaleY: () => gsap.utils.random(.72, 1.22), duration: .16, repeat: -1, yoyo: true, repeatRefresh: true, stagger: { each: .013, from: 'random' }, paused: true });
if (flicker) ScrollTrigger.create({ trigger: T, onToggle: (s) => flicker.paused(!s.isActive) });
function layer() {
  years = +flush.value; $('#flv').textContent = years; flush.style.setProperty('--p', `${years * 10}%`); gsap.to(sed, { y: 24 - years * 11, duration: still ? 0 : .5, ease: 'power2.out' });
  if (!run) shmsg.textContent = years < 1 ? tt('Freshly flushed. The burner heats water and nothing else.', 'Sapo u shpëla. Djegësi ngroh vetëm ujin.') : years < 4 ? tt('A thin layer. The tank is full and hot.', 'Një shtresë e hollë. Bojleri është plot dhe i ngrohtë.') : years < 7 ? tt('Now it rumbles. Steam is pushing up through the sand.', 'Tani gjëmon. Avulli shtyn përmes rërës.') : tt('The burner has to heat the sand first, and there is less room for hot water.', 'Djegësi duhet të ngrohë më parë rërën, dhe për ujin e ngrohtë ka më pak vend.');
}
flush.addEventListener('input', layer); layer();
shower.addEventListener('click', () => {
  run?.kill(); const mins = Math.round(21 - years * 1.1), o = { m: 0 }; shower.disabled = true;
  run = gsap.timeline({ onComplete: () => { run = null; shower.disabled = false; shmsg.textContent = tt('Recovered. The tank is hot to the bottom again.', 'U ngroh. Bojleri është sërish i ngrohtë deri në fund.'); } });
  run.to(tk, { hot: .12, duration: still ? .01 : 4.2, ease: 'none', onUpdate: level }).to(o, { m: mins, duration: still ? .01 : 4.2, ease: 'none', onUpdate: () => { shmsg.textContent = tt(`Minute ${Math.max(1, Math.round(o.m))}. Cold water comes in at the bottom and pushes the hot layer up and out.`, `Minuta ${Math.max(1, Math.round(o.m))}. Uji i ftohtë hyn nga fundi dhe e shtyn të ngrohtin lart e jashtë.`); } }, 0)
    .call(() => { shmsg.textContent = tt(`In this example it turns lukewarm after about ${mins} minutes. The burner is catching up.`, `Në këtë shembull uji bëhet i vakët pas rreth ${mins} minutash. Djegësi po e ngroh sërish.`); }).to(tk, { hot: 1, duration: still ? .01 : 3.4, delay: still ? 0 : 1.6, ease: 'power1.inOut', onUpdate: level });
});

// ---------- the quote adds itself up
const boxes = $$('.li input'), out = $('#tot'), sum = { v: 2650 };
boxes.forEach((b) => b.addEventListener('change', () => { const v = boxes.reduce((n, x) => n + (x.checked ? +x.dataset.p : 0), 0); gsap.to(sum, { v, duration: still ? 0 : .45, ease: 'power2.out', overwrite: true, onUpdate: () => { out.textContent = `$${num(Math.round(sum.v))}`; } }); }));
if (!still) gsap.fromTo('.tick', { rotate: 3.5, y: 60 }, { rotate: -1.4, y: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.pr', start: 'top 65%' } });

// ---------- the van comes home
street($('#F'));
const road = matchMedia('(max-width: 560px)'), frame = () => $('#F').setAttribute('viewBox', road.matches ? '690 0 331 850' : '0 0 1440 850'); frame(); road.addEventListener('change', frame);
if (!still) gsap.fromTo('#F .van', { x: -900 }, { x: 0, duration: 2.4, ease: 'power3.out', scrollTrigger: { trigger: 'footer', start: 'top 45%' } });
document.fonts.ready.then(() => ScrollTrigger.refresh());
