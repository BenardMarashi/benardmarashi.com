import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
import { drawStreet } from './street.js';
import { sq as al, num, t as tt } from '../lang.js';
gsap.registerPlugin(ScrollTrigger);
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const usd = (n) => '$' + num(Math.round(n));

// The highlighter runs over each clause, then its arrow is drawn.
function policy() {
  const marks = $$('.sheet mark');
  marks.forEach((m) => { m.innerHTML = m.textContent.split(/(?<= )/).map((w) => `<span class="w">${w}</span>`).join(''); });
  // on narrow screens each note sits under the clause it belongs to
  const notes = $$('.note'), sheet = $('.sheet'), ps = $$('.sheet p');
  const lay = () => notes.forEach((n, i) => (innerWidth <= 1100 ? ps[i].after(n) : sheet.append(n))); lay(); let was = innerWidth <= 1100;
  addEventListener('resize', () => { const k = innerWidth <= 1100; if (k !== was) { was = k; lay(); } });
  if (reduced) return;
  marks.forEach((m, i) => {
    const w = [...m.children], path = notes[i].querySelector('path');
    gsap.set(w, { '--k': 0 }); gsap.set(path, { strokeDashoffset: 90 });
    ScrollTrigger.create({ trigger: m, start: 'top 78%', once: true, onEnter() {
      const tl = gsap.timeline(); w.forEach((e) => { tl.to(e, { '--k': 1, duration: 0.02 + e.textContent.length * 0.016, ease: 'none' }); });
      tl.to(path, { strokeDashoffset: 0, duration: 0.35, ease: 'power1.inOut' }, '-=0.05');
    } });
  });
}

// What an old roof is worth, and so what quote A leaves you with.
function compare() {
  const age = $('#age'), bar = $('#barA'), state = { you: 13400 }, ROOF = 14000, DED = 6400, LIFE = 24;
  const words = (f) => (f > 0.97 ? tt('nearly all of it', 'pothuajse të gjithën') : Math.abs(f - 0.5) < 0.03 ? tt('about half', 'rreth gjysmën') : f < 0.03 ? tt('nothing', 'asgjë') : `${tt('about', 'rreth')} ${Math.round(f * 20) * 5}%`);
  const paint = () => { $('#youPay').textContent = usd(state.you); bar.style.transform = `scaleX(${state.you / ROOF})`; };
  const set = (animate) => {
    const y = +age.value, f = 1 - y / LIFE, you = ROOF - Math.max(0, ROOF * f - DED), years = Math.floor((you - 1000) / 252);
    $('#ageOut').textContent = y === 1 ? tt('1 year', '1 vit') : y === 0 ? tt('New', 'E re') : `${y} ${tt('years', 'vjet')}`; age.setAttribute('aria-valuetext', $('#ageOut').textContent);
    $('#pays').textContent = tt('Its value today, ', 'Vlerën e sotme, ') + words(f);
    $('#verdict').textContent = tt(`Quote A saves $252 a year. It would take ${years} years without a hailstorm to come out ahead.`, `Oferta A kursen $252 në vit. Do të duheshin ${years} vjet pa breshër që të dilni me fitim.`);
    if (animate && !reduced) gsap.to(state, { you, duration: 0.35, ease: 'power2.out', overwrite: true, onUpdate: paint }); else { state.you = you; paint(); }
  };
  age.addEventListener('input', () => set(true)); set(false);
  if (!reduced) ScrollTrigger.create({ trigger: bar, start: 'top 88%', once: true, onEnter: () => gsap.from('.cmp .bar', { scaleX: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }) });
}

function street() {
  const seats = drawStreet(), svg = $('#row'), btns = $$('#things button'), groups = $$('#row [data-thing]'), brace = $('#brace'), need = $('#need'), first = need.textContent;
  const crops = [[40, 145, 300, 270], [350, 320, 240, 150], [600, 220, 310, 250], [900, 150, 280, 345], [1155, 385, 260, 130]];
  btns.forEach((b, i) => {
    const [x, y] = seats[i]; b.style.left = `${x - 2}px`; b.style.top = `${y + 62}px`;
    const s = b.querySelector('svg'); s.setAttribute('viewBox', crops[i].join(' ')); s.innerHTML = groups[i].innerHTML.replace(/id="[^"]*"/g, '');
  });
  const ask = al ? [['shtëpinë', 'vitin e çatisë'], ['makinat', 'kush i nget dhe numrat VIN'], ['biznesin', 'shitjet vjetore dhe një listë të pajisjeve'], ['ndërtesën me qira', 'kontratën e qirasë dhe numrin e njësive'], ['varkën', 'gjatësinë e varkës dhe fuqinë e motorit']] : [['home', 'the year of the roof'], ['cars', 'who drives and the VINs'], ['business', 'yearly sales and a list of equipment'], ['rentals', 'the lease and the number of units'], ['boat', 'the boat’s length and engine size']];
  const span = [[66, 332], [352, 588], [612, 892], [914, 1166], [1168, 1396]], w = { a: 73, b: 1367 };
  const join = (a) => (a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + tt(' and ', ' dhe ') + a.at(-1));
  const draw = () => brace.setAttribute('d', `M${w.a} 60v-14H${w.b}v14`); draw();
  const on = new Set();
  btns.forEach((b, i) => b.addEventListener('click', () => {
    if (on.has(i)) on.delete(i); else on.add(i);
    const p = [...on].sort(); b.setAttribute('aria-pressed', on.has(i)); svg.classList.toggle('picking', p.length > 0); groups.forEach((g, j) => g.classList.toggle('on', on.has(j)));
    need.textContent = p.length ? tt(`To quote your ${join(p.map((j) => ask[j][0]))}, have this ready: ${join(p.map((j) => ask[j][1]))}. ${p.length > 1 ? 'Extra liability can sit on top.' : ''}`, `Për ofertën për ${join(p.map((j) => ask[j][0]))}, bëni gati: ${join(p.map((j) => ask[j][1]))}. ${p.length > 1 ? 'Sipër mund të shtohet përgjegjësia shtesë.' : ''}`) : first;
    gsap.to(w, { a: p.length ? span[p[0]][0] : 73, b: p.length ? span[p.at(-1)][1] : 1367, duration: reduced ? 0 : 0.5, ease: 'power3.out', overwrite: true, onUpdate: draw });
  }));
  if (reduced) return;
  // the pickup comes home as the street scrolls in
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.stage', start: 'top 80%', end: 'top 16%', scrub: 0.6 } })
    .fromTo('#truck', { x: -640, y: -640 * 0.0853 + 60 }, { x: -70, y: -70 * 0.0853 + 60, duration: 3 }).to('#truck', { x: 0, y: 0, duration: 0.8, ease: 'power1.out' });
  gsap.from(groups[4], { x: 190, y: 190 * 0.0853, ease: 'none', scrollTrigger: { trigger: '.stage', start: 'top 80%', end: 'top 15%', scrub: 0.9 } });
}

function claim() {
  const n = '#10233F', y = 120; let h = `<defs><clipPath id="bore"><rect x="-10" y="${y - 21}" width="1460" height="42"/></clipPath></defs>`;
  h += `<path d="M-10 ${y}H1450" stroke="${n}" stroke-width="48"/><path d="M-10 ${y}H1450" stroke="#fff" stroke-width="43"/><path d="M-10 ${y + 12}H1450" stroke="#D3DCE6" stroke-width="13"/><path d="M-10 ${y - 11}H1450" stroke="#FFF1C2" stroke-width="5"/>`;
  h += `<g clip-path="url(#bore)"><rect id="done" x="248" y="${y - 21}" width="1202" height="42" fill="#F9BC15" opacity=".95" /></g>`;
  h += [338, 604, 870, 1136].map((x) => `<g class="joint"><rect x="${x}" y="${y - 33}" width="52" height="66" rx="4" fill="#F9BC15" stroke="${n}" stroke-width="2.500"/><path d="M${x + 13} ${y - 33}v66M${x + 39} ${y - 33}v66" stroke="${n}" stroke-width="2"/></g>`).join('');
  const bx = 112, arcs = [[-60, -70], [-34, -104], [-6, -118], [26, -108], [58, -84], [86, -46]];
  h += `<g class="squirt" id="squirt">${arcs.map(([a, b], i) => `<path d="M${bx} ${y - 16}q${a * 0.4} ${b} ${a} ${b * 0.8}" stroke="#fff" stroke-width="${7 - (i % 3)}" fill="none" stroke-linecap="round" stroke-dasharray="${i % 2 ? '20 11' : '34 9 10 9'}"/>`).join('')}</g>`;
  h += `<path d="M${bx - 31} ${y - 22}l12 13-6 11 17-5 7 13 6-15 16 4-7-12 10-10-16 1-7-9-7 10z" fill="${n}"/>`;
  h += `<g transform="translate(222 ${y})"><rect x="-26" y="-33" width="52" height="66" rx="4" fill="${n}"/><path d="M0-33v-26" stroke="${n}" stroke-width="10"/><g id="handle"><path d="M-36-62h72" stroke="#F9BC15" stroke-width="13" stroke-linecap="round"/><circle cy="-62" r="4" fill="${n}"/></g></g>`;
  $('#pipe').innerHTML = h;
  const v = $('#valve'), joints = $$('.joint'); let off = false;
  gsap.set('#handle', { transformOrigin: '50% 50%' }); gsap.set('#done', { svgOrigin: '248 0', scaleX: 0 });
  const turn = (to) => {
    off = to; v.setAttribute('aria-pressed', off); v.textContent = off ? tt('Off. Open it again', 'U mbyll. Hapeni sërish') : tt('Turn off the valve', 'Mbyllni valvulën');
    const k = reduced ? 0.001 : 1, tl = gsap.timeline({ defaults: { overwrite: true } });
    tl.to('#handle', { scaleX: off ? 0.24 : 1, duration: 0.5 * k, ease: 'power2.inOut' }, 0).to('#squirt', { scaleY: off ? 0 : 1, opacity: off ? 0 : 1, transformOrigin: '50% 100%', duration: 0.45 * k, ease: 'power2.in' }, 0.15 * k).to('#done', { scaleX: off ? 1 : 0, duration: 1.5 * k, ease: 'power1.inOut' }, 0.4 * k);
    if (off && !reduced) joints.forEach((j, i) => tl.fromTo(j, { y: 0 }, { y: -7, duration: 0.14, yoyo: true, repeat: 1, ease: 'power1.out' }, 0.55 + i * 0.31));
  };
  v.addEventListener('click', () => turn(!off));
  const sq = $('#squirt'); new IntersectionObserver(([e]) => sq.classList.toggle('squirt', e.isIntersecting)).observe($('.claim'));
}

function send() {
  const W = [300, 250, 320, 280, 310, 190, 300, 260];
  const page = (x, y, r, top) => `<g class="pg" transform="translate(${x} ${y}) rotate(${r})"><rect width="390" height="420" fill="${top ? '#fff' : '#FFF1C2'}" stroke="#10233F" stroke-width="2"/>${W.map((w, i) => { const t = 52 + i * 22; return `${top && i === 1 ? `<rect class="hl" x="34" y="${t - 9}" width="230" height="18" fill="#FFD75E"/>` : top && i === 4 ? `<rect class="hl" x="90" y="${t - 9}" width="190" height="18" fill="#FFD75E"/>` : ''}<path d="M34 ${t}h${w}" stroke="#10233F" stroke-width="3.5" opacity="${top ? 1 : 0.45}"/>`; }).join('')}</g>`;
  $('#pages').innerHTML = page(70, 54, -7) + page(120, 20, 4) + page(96, 30, -1.5, true) + '<g id="pen"><g transform="translate(470 96) rotate(38)"><rect x="-15" y="-60" width="30" height="150" rx="4" fill="#10233F"/><path d="M-11 90h22l-4 22h-14z" fill="#fff" stroke="#10233F" stroke-width="2"/><path d="M-7 112h14v9l-14 7z" fill="#FFD75E" stroke="#10233F" stroke-width="2"/><rect x="-15" y="-10" width="30" height="16" fill="#FFD75E"/></g></g>';
  if (!reduced) {
    const [a, b] = $$('.hl'); gsap.set([a, b], { transformOrigin: '0 50%' });
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#pages', start: 'top 92%', end: 'top 45%', scrub: 0.5 } })
      .fromTo('#pen', { x: -268, y: -108 }, { x: -38, y: -114, duration: 3 }).fromTo(a, { scaleX: 0 }, { scaleX: 1, duration: 3 }, 0)
      .to('#pen', { x: -208, y: -44, duration: 1.4 }).to('#pen', { x: -18, y: -49, duration: 3 }).fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 3 }, '<').to('#pen', { x: 0, y: 0, duration: 1.2 });
  }
  $('#file').addEventListener('change', (e) => { const f = [...e.target.files]; if (!f.length) return; $('#fileName').textContent = f.length > 1 ? tt(`${f.length} files added`, `U shtuan ${f.length} file`) : f[0].name; $('#fileNote').textContent = tt('Added. Choose again to replace it.', 'U shtua. Zgjidhni sërish për ta zëvendësuar.'); if (!reduced) gsap.fromTo('.pg:nth-child(3)', { y: '-=60', rotation: -9 }, { y: '+=60', rotation: 0, duration: 0.7, ease: 'power3.out' }); });
  $('#sendForm').addEventListener('submit', (e) => {
    e.preventDefault(); const need = [...e.target.querySelectorAll('[required]')], bad = need.filter((i) => !i.value.trim());
    need.forEach((i) => i.classList.toggle('bad', bad.includes(i)));
    if (bad.length) { $('#said').textContent = bad.length > 1 ? tt('Add your name and phone so we can reach you.', 'Shkruani emrin dhe telefonin, që t’ju gjejmë.') : tt(`Add your ${bad[0].name} so we can reach you.`, `Shkruani ${bad[0].name === 'name' ? 'emrin' : 'telefonin'}, që t’ju gjejmë.`); bad[0].focus(); return; }
    $('#said').textContent = tt('That works. This is a concept page, so nothing was sent.', 'Në rregull. Ky është një website koncept, ndaj nuk u dërgua asgjë.');
  });
}

export function sections() { policy(); compare(); street(); claim(); send(); document.fonts?.ready.then(() => ScrollTrigger.refresh()); }
