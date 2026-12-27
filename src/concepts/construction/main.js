import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { hero } from './hero.js';
import { elevation, slabEdge } from './draw.js';
import { gantt } from './gantt.js';
import { t as tt } from '../lang.js';
gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- hero model
const root = $('.hero');
hero(root).catch((e) => { console.info('3D not available', e); root.querySelector('.stage').classList.add('flat'); });

// ---------- the five buildings go up from one ground line, taller ones taking longer
const { BOX, G } = elevation($('#elev'));
$$('.tl [data-type]').forEach((el, i) => {
  const [x, w, h] = BOX[i], vw = 300, x0 = i === 4 ? 1060 : x + w / 2 - vw / 2;
  el.insertAdjacentHTML('afterbegin', `<svg viewBox="${x0} ${G - h - 4} ${vw} ${h + 22}" aria-hidden="true"><use href="#elevAll"/></svg>`);
  const on = (v) => { $('#elev').classList.toggle('pick', v); $(`#elev [data-b="${i}"]`).classList.toggle('on', v); };
  el.addEventListener('pointerenter', () => on(true)); el.addEventListener('pointerleave', () => on(false));
  const b = $(`#elev [data-b="${i}"]`); b.addEventListener('pointerenter', () => on(true)); b.addEventListener('pointerleave', () => on(false));
});
if (!still) {
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.types', start: 'top 62%' } });
  $$('.ecr').forEach((r, i) => { const h = BOX[i][2]; tl.fromTo(r, { attr: { y: G, height: 0 } }, { attr: { y: G - h, height: h }, duration: .5 + h / 260, ease: 'power2.out' }, i * .12); });
}

// ---------- slab edge: draw it, then let the reader move it
slabEdge($('#det'), $('#parts'));
const det = $('#det'), narrow = matchMedia('(max-width: 900px)');
const frameDet = () => det.setAttribute('viewBox', narrow.matches ? '556 70 530 760' : '0 0 1440 900'); frameDet(); narrow.addEventListener('change', frameDet);
const tol = $('#tol'), slab = det.querySelector('.slab'), anchor = det.querySelector('.anchor'), fire = det.querySelector('.fire');
function tolerance() {
  const v = +tol.value, px = v * 11, a = Math.abs(v), f = (n) => { const w = Math.floor(n), r = Math.round((n - w) * 8), F = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞']; return `${w || (r ? '' : 0)}${F[r]} ${tt('in.', 'inç')}`; };
  slab.setAttribute('transform', `translate(${px} 0)`); anchor.setAttribute('transform', `translate(${px} 0)`); fire.setAttribute('width', 17 + px);
  fire.style.opacity = a > .5 ? .35 : 1;
  $('#tolv').textContent = v === 0 ? tt('On the line', 'Mbi vijë') : `${f(a)} ${v < 0 ? tt('too far out', 'jashtë vijës') : tt('short', 'mangët')}`;
  $('#tolmsg').textContent = a <= .5 ? tt('Within half an inch. The anchor lines up, the glass hangs and the firestop seals.', 'Brenda gjysmë inçi. Ankora bie në vijë, xhami varet dhe izolimi kundër zjarrit mbyll.') : v < 0 ? tt('Too far out. The slab crowds the frame, there is no room for firestop, and the glazier stops.', 'Shumë jashtë. Soleta e ngushton kornizën, s’ka vend për izolimin kundër zjarrit dhe xhamtari ndalet.') : tt('Too short. The anchor misses the frame and the gap is wider than the firestop was tested for.', 'Shumë e shkurtër. Ankora nuk e kap kornizën dhe boshllëku është më i gjerë se ai për të cilin është provuar izolimi.');
  tol.style.setProperty('--p', `${(v + 1.5) / 3 * 100}%`);
}
tol.addEventListener('input', tolerance); tolerance();
if (!still) {
  const st = { trigger: '#det', start: 'top 55%' };
  if (!narrow.matches) gsap.timeline({ scrollTrigger: st }).fromTo('#det .lead', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .7, stagger: .09, ease: 'power2.inOut' });
  // the slab is poured a little proud, then trued up to the line
  const o = { v: -1.5 }; gsap.to(o, { v: 0, duration: 1.3, ease: 'power3.out', scrollTrigger: st, onUpdate: () => { if (!tol.dataset.touched) { tol.value = o.v; tolerance(); } } });
  tol.addEventListener('pointerdown', () => { tol.dataset.touched = 1; });
}

// ---------- the three frames: fetched when near, drawn only while visible
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); import('./frames.js').then((m) => m.frames($$('.cmp canvas'))).catch((x) => console.info('3D not available', x)); } }, { rootMargin: '700px' }).observe($('.cmp'));

// ---------- schedule
const chart = gantt($('#gantt')); let plan = true; const late = $('#late');
function sched(instant) {
  const n = +late.value, { slip } = chart.set(n, plan, instant); late.style.setProperty('--p', `${n / 8 * 100}%`); $('#latev').textContent = n;
  $('#o1').textContent = `${tt('Week', 'Java')} ${34 + n}`; $('#o2').textContent = `${tt('Week', 'Java')} ${42 + (plan ? slip : n)}`; $('#o3').textContent = slip ? tt(`Week ${68 + slip}, ${slip} week${slip > 1 ? 's' : ''} later`, `Java ${68 + slip}, ${slip} javë më vonë`) : tt('Week 68, no change', 'Java 68, pa ndryshim');
  $('#o4').innerHTML = !n ? tt('The units arrive when planned. Nothing moves.', 'Klimat vijnë sipas planit. Asgjë nuk lëviz.') : plan ? tt(`<b>Our plan.</b> Roof the east half first, leave the curbs tented, and start drywall on level 2 instead of level 4.${slip ? ' That covers four weeks. Past that, the opening moves.' : ''}`, `<b>Plani ynë.</b> Mbulojmë së pari gjysmën lindore të çatisë, i lëmë bazat e klimave nën tendë dhe muret e brendshme i nisim nga kati 2, jo nga kati 4.${slip ? ' Kjo mbulon katër javë. Përtej tyre zhvendoset hapja.' : ''}`) : tt('<b>Waiting.</b> The roof stays open until the units land, drywall waits for a dry building, and every week late is a week off the opening.', '<b>Presim.</b> Çatia rri hapur derisa të vijnë klimat, muret e brendshme presin një ndërtesë të thatë dhe çdo javë vonesë e shtyn hapjen me një javë.');
}
late.addEventListener('input', () => sched());
$$('.pick button').forEach((b) => b.addEventListener('click', () => { plan = b.dataset.plan === '1'; $$('.pick button').forEach((x) => x.setAttribute('aria-pressed', x === b)); sched(); }));
sched(true);
if (!still) { const o = { w: 0 }; chart.week(0); gsap.to(o, { w: 31, duration: 2, ease: 'power1.inOut', scrollTrigger: { trigger: '.panel', start: 'top 70%' }, onUpdate: () => chart.week(o.w) }); }

// ---------- contact
$('#files').addEventListener('change', (e) => { const f = [...e.target.files]; $('#filemsg').textContent = f.length ? tt(`${f.length === 1 ? f[0].name : `${f.length} files`} chosen. This is a concept page, so nothing is sent.`, `U zgjodh: ${f.length === 1 ? f[0].name : `${f.length} file`}. Ky është një website koncept, ndaj nuk dërgohet asgjë.`) : ''; });
document.fonts.ready.then(() => ScrollTrigger.refresh());
