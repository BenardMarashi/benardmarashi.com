import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { draw } from './drawings.js';
import { sq, num, t as tt } from '../lang.js';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.registerPlugin(ScrollTrigger);
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const usd = (n, c = 0) => '$' + num(n, { minimumFractionDigits: c, maximumFractionDigits: c });

draw();
// small screens see a closer crop of the wide drawings
const crop = () => { const s = innerWidth <= 900; $('#mp').setAttribute('viewBox', s ? '640 190 620 620' : '0 80 1440 710'); $('#dr').setAttribute('viewBox', s ? '20 60 560 600' : '0 0 1440 716'); };
crop(); addEventListener('resize', crop);
hero(); plans(); listings(); month(); lots(); door();
document.fonts?.ready.then(() => ScrollTrigger.refresh());

async function hero() {
  const canvas = $('#street'); let street;
  try { street = await (await import('./photo.js')).createStreet(canvas); } catch (e) {
    canvas.replaceWith(Object.assign(new Image(), { src: '/work/realestate-tex-still.webp', alt: canvas.getAttribute('aria-label'), className: 'still' })); return;
  }
  if (reduced) canvas.style.opacity = 1; street.intro();
  if (reduced) return;
  if (matchMedia('(hover:hover)').matches) $('.hero').addEventListener('pointermove', (e) => street.pointer((e.clientX / innerWidth) * 2 - 1));
  addEventListener('scroll', () => { if (scrollY < innerHeight * 1.2) street.scroll(Math.min(1, scrollY / innerHeight)); }, { passive: true });
}

function plans() {
  const R = sq ? {
    living: ['Dhoma e ndenjes', 1, '12 × 15 ft. Dy dritare nga rruga dhe dyshemeja origjinale prej pishe.'], dining: ['Dhoma e ngrënies', 1, '11 × 9 ft. Vend për gjashtë veta rreth tryezës.'], stair: ['Shkalla', 1, 'Shkallët dhe parmaku origjinal. Shkallarja e tretë kërcet.'], kitchen: ['Kuzhina', 1, '12 × 14 ft. E zhvendosur në fund më 2019, me derë nga kopshti.'],
    bed1: ['Dhoma e gjumit 1', 2, '12 × 13 ft, nga ana e rrugës.'], bath: ['Banja', 2, 'Vaskë, lavaman dhe një sifon i ri poshtë tij. Tualeti i vogël është te sheshpushimi.'], closet: ['Lavanderia', 2, 'Lavatriçe dhe tharëse pas një dere, ngjitur me banjën.'], bed2: ['Dhoma e gjumit 2', 2, '12 × 13 ft, me pamje nga kopshti.'],
    bed3: ['Dhoma e gjumit 3', 3, '12 × 13 ft nën çati, më e qeta nga të gjitha.'], landing: ['Studioja', 3, 'Këtu hyn një tavolinë pune, me dritën e derës së tarracës.'], deck: ['Tarraca në çati', 3, '12 × 13 ft. E ndërtuar me leje, dhe lejen e kemi.'],
  } : {
    living: ['Living room', 1, '12 × 15 ft. Two windows on the street and the original pine floor.'], dining: ['Dining room', 1, '11 × 9 ft. Room for six around the table.'], stair: ['Stair', 1, 'Original treads and rail. The third step creaks.'], kitchen: ['Kitchen', 1, '12 × 14 ft. Moved to the back in 2019, with a door to the garden.'],
    bed1: ['Bedroom 1', 2, '12 × 13 ft, on the street side.'], bath: ['Bathroom', 2, 'Tub, basin and a new trap under it. The half bath is off the landing.'], closet: ['Laundry', 2, 'Washer and dryer behind a door, next to the bath.'], bed2: ['Bedroom 2', 2, '12 × 13 ft, looking over the garden.'],
    bed3: ['Bedroom 3', 3, '12 × 13 ft under the roof, the quietest one.'], landing: ['Study', 3, 'A desk fits here, with light from the deck door.'], deck: ['Roof deck', 3, '12 × 13 ft. Built with a permit, and we have it.'],
  };
  const pl = $('#pl'), rooms = $('#rooms'), tri = $('#tri'), storeys = $$('#el .storey');
  // phones: the three floors stand side by side, turned so the street is at the bottom
  const box = [[10, 20, 848.4, 282.8], [10, 346, 411.6, 137.2], [446, 346, 411.6, 137.2]];
  tri.innerHTML = [...pl.querySelectorAll('.floor')].map((g, i) => { const [x, y, w, h] = box[i]; return `<figure><svg viewBox="0 0 ${h} ${w}"><g transform="translate(${-y} ${x + w}) rotate(-90)" >${g.innerHTML.replace(/<text[\s\S]*?<\/text>/g, '')}</g></svg><figcaption>${(sq ? ['I pari', 'I dyti', 'I treti'] : ['First', 'Second', 'Third'])[i]}</figcaption></figure>`; }).join('');
  rooms.innerHTML = Object.entries(R).map(([id, r]) => `<button type="button" data-room="${id}" aria-pressed="false">${r[0]}</button>`).join('');
  const hits = $$('[data-room]'), pick = (id) => {
    hits.forEach((h) => { h.classList.toggle('on', h.dataset.room === id); if (h.tagName === 'BUTTON') h.setAttribute('aria-pressed', h.dataset.room === id); });
    $('#room').innerHTML = `<b>${R[id][0]}</b> ${R[id][2]}`;
    storeys.forEach((g) => g.classList.toggle('away', +g.dataset.floor !== R[id][1]));
  };
  hits.forEach((h) => { h.addEventListener('click', () => pick(h.dataset.room)); if (h.tagName !== 'BUTTON') h.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(h.dataset.room); }); });
  if (reduced) return;
  // walls go up as the plan scrolls in
  pl.querySelectorAll('.floor').forEach((g, i) => {
    const sh = g.querySelector('.shell'), rest = [...g.children].filter((e) => e !== sh && !e.matches('.hit,text'));
    const tl = gsap.timeline({ scrollTrigger: { trigger: pl, start: i ? 'top 45%' : 'top 78%', once: true } });
    tl.from(rest, { opacity: 0, duration: 0.25, stagger: { amount: 0.75 } }).fromTo(sh, { fill: 'rgba(107,26,38,0)', stroke: '#6B1A26', strokeWidth: 1.5, strokeDasharray: 2600, strokeDashoffset: 2600 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power1.inOut' }, 0).to(sh, { fill: 'rgba(107,26,38,1)', duration: 0.3 }, 0.7);
  });
}

function listings() {
  const rows = $$('.rows a'), btns = $$('#filter button'), word = sq ? { sale: 'shitje', rent: 'qira' } : { sale: 'sale', rent: 'rent' };
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((q) => q.setAttribute('aria-pressed', q === b));
    rows.forEach((r) => { const show = !b.dataset.f || r.querySelector('.st').textContent.toLowerCase().includes(word[b.dataset.f]); if (show && r.hidden && !reduced) gsap.fromTo(r, { opacity: 0 }, { opacity: 1, duration: 0.3 }); r.hidden = !show; });
    ScrollTrigger.refresh();
  }));
}

function month() {
  const EV = sq ? {
    1: ['on', 'Vjen qiraja', '1 mars. Qiramarrësi paguan online. Njoftimin e merrni po atë mëngjes.'], 5: ['on', 'Ndërrohet filtri i kaldajës', '5 mars. E ndërrojmë katër herë në vit dhe nuk ju kushton asgjë.'],
    13: ['leak', '20:40: rrjedhje në banjë', '13 mars, ora 20:40. Qiramarrësi telefonon linjën tonë të riparimeve. E udhëzojmë si ta mbyllë valvulën.'], 14: ['leak', '9:15: hidrauliku e rregulloi', '14 mars, ora 9:15. Sifon i ri nën lavamanin e banjës. $185, nën kufirin prej $300, ndaj e miratojmë dhe jua themi.'],
    20: ['on', 'Pastrohen ulluqet', '20 mars. Gjethet hiqen para shirave të prillit.'], 31: ['on', 'Dërgohen pasqyra dhe paratë', '31 mars. Pasqyra në këtë faqe, me faturën dhe fotot pas saj.'],
  } : {
    1: ['on', 'Rent arrives', 'March 1. The tenant pays online. You get a note the same morning.'], 5: ['on', 'Furnace filter changed', 'March 5. We change it four times a year and it costs you nothing.'],
    13: ['leak', '8:40 pm: tenant reports a leak', 'March 13, 8:40 pm. The tenant calls our repairs line. We talk them through closing the valve.'], 14: ['leak', '9:15 am: plumber there. Fixed', 'March 14, 9:15 am. New trap under the bathroom basin. $185, under the $300 limit, so we approve it and tell you.'],
    20: ['on', 'Gutters cleared', 'March 20. Leaves out before the April rain.'], 31: ['on', 'Statement and money sent', 'March 31. The statement on this page, with the invoice and photos behind it.'],
  };
  const cal = $('#cal'); let h = '';
  for (let i = 0; i < 35; i++) { const d = i - 2, e = EV[d]; h += d < 1 || d > 31 ? '<div class="off"></div>' : e ? `<button type="button" class="${e[0]}" data-d="${d}" aria-pressed="false"><i>${d}</i><span>${e[1]}</span></button>` : `<div><i>${d}</i></div>`; }
  cal.innerHTML = h;
  const btns = $$('#cal button'), lines = $$('.slip [data-e]'), day = $('#day');
  const pick = (d) => { btns.forEach((b) => b.setAttribute('aria-pressed', +b.dataset.d === d)); lines.forEach((l) => l.classList.toggle('hot', +l.dataset.e === d || (d === 13 && l.dataset.e === '14'))); day.textContent = EV[d][2]; };
  let touched = false; btns.forEach((b) => b.addEventListener('click', () => { touched = true; pick(+b.dataset.d); }));
  if (reduced) pick(14); else {
    // the month runs once: each day that needs somebody lights up in turn
    pick(1); gsap.set(btns, { '--k': 0 });
    ScrollTrigger.create({ trigger: cal, start: 'top 72%', once: true, onEnter() { const tl = gsap.timeline(); btns.forEach((b, i) => tl.to(b, { '--k': 1, duration: 0.35, ease: 'power2.out' }, i * 0.42).call(() => { if (!touched) pick(+b.dataset.d); }, null, i * 0.42)); tl.call(() => { if (!touched) pick(14); }, null, '+=0.5'); } });
  }
  const rent = $('#rent'), st = { v: 2150 };
  const paint = () => { const v = Math.round(st.v), fee = v * 0.08; $('#d1').textContent = usd(v, 2); $('#d2').textContent = '−' + usd(fee, 2); $('#net').textContent = usd(Math.round(v - fee - 185)); };
  rent.addEventListener('input', () => {
    const v = +rent.value; $('#rentOut').textContent = usd(v); rent.setAttribute('aria-valuetext', usd(v)); $('#eg2').textContent = tt(`At ${usd(v)} a month that is ${usd(v)}, once.`, `Me ${usd(v)} në muaj janë ${usd(v)}, vetëm një herë.`); $('#eg3').textContent = tt(`At ${usd(v)} a month that is ${usd(Math.round(v * 0.08))}.`, `Me ${usd(v)} në muaj janë ${usd(Math.round(v * 0.08))}.`);
    gsap.to(st, { v, duration: reduced ? 0 : 0.3, ease: 'power2.out', overwrite: true, onUpdate: paint, onComplete: paint });
  });
}

function lots() {
  const L = $$('#mp .lot'), btns = $$('#key button'), walk = $('#walk');
  const apply = () => { const on = new Set(btns.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.k)); L.forEach((l) => l.classList.toggle('dim', l.dataset.k !== 'office' && !on.has(l.dataset.k))); };
  btns.forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); apply(); }));
  if (reduced) { gsap.set(walk, { attr: { r: 330 }, opacity: 0.6 }); return; }
  // a walk outward from the office: lots light up as the circle reaches them
  const s = { r: 42 }, lit = L.map((l) => ({ l, d: +l.dataset.d }));
  const step = () => { walk.setAttribute('r', s.r); walk.style.strokeOpacity = Math.max(0, Math.min(1, (470 - s.r) / 90)); lit.forEach((q) => { q.l.style.opacity = q.d < s.r * 1.02 || q.d < 60 ? '' : 0.0; }); };
  step(); gsap.to(s, { r: 760, ease: 'none', onUpdate: step, scrollTrigger: { trigger: '.map', start: 'top 70%', end: 'center 45%', scrub: 0.5 } }); gsap.fromTo(walk, { opacity: 0 }, { opacity: 0.7, duration: 0.4, scrollTrigger: { trigger: '.map', start: 'top 65%' } });
}

function door() {
  const num = $('#num'), addr = $('#addr'), said = $('#said'), form = $('#askForm');
  // the wall is fetched when it is a screen or so away, the door's movement when somebody turns to the form
  let asked = false; const frames = () => { if (asked) return; asked = true; $$('#leaf image').forEach((i) => i.setAttribute('href', i.dataset.src)); };
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); $('#wall').setAttribute('href', $('#wall').dataset.src); } }, { rootMargin: '1200px' }).observe($('.door'));
  form.addEventListener('focusin', frames, { once: true });
  addr.addEventListener('input', () => { const m = addr.value.match(/\d{1,5}/); num.textContent = m ? m[0] : '1407'; if (m && !reduced) gsap.fromTo(num, { opacity: 0.35 }, { opacity: 1, duration: 0.25 }); });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const need = [...form.querySelectorAll('[required]')], bad = need.filter((i) => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)));
    need.forEach((i) => i.classList.toggle('bad', bad.includes(i)));
    if (bad.length) { said.textContent = { address: tt('Add the address so we know which house.', 'Shkruani adresën, që të dimë cila shtëpi është.'), name: tt('Add your name.', 'Shkruani emrin tuaj.'), email: tt('Add an email address that works.', 'Shkruani një adresë email-i që funksionon.') }[bad[0].name]; bad[0].focus(); return; }
    said.textContent = tt('That works. This is a concept page, so nothing was sent.', 'Në rregull. Ky është një website koncept, ndaj nuk u dërgua asgjë.');
    // somebody opens: three pictures of the door on its way, each laid over the last
    frames(); const ims = $$('#leaf image'); if (reduced) { ims.forEach((i) => { i.style.opacity = 1; }); return; }
    gsap.timeline({ delay: 0.25 }).to(ims[0], { opacity: 1, duration: 0.2, ease: 'none' }).to(ims[1], { opacity: 1, duration: 0.2, ease: 'none' }, 0.2).to(ims[2], { opacity: 1, duration: 0.3, ease: 'none' }, 0.4);
  });
}
