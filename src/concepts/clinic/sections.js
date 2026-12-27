// Hours finder, blood pressure chart, messages, the hallway of doors, the walk on the map, the town going dark.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduced } from '../stage3d.js';
import { sq, t as tt } from '../lang.js';
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const once = (trigger, start, onEnter) => ScrollTrigger.create({ trigger, start, once: true, onEnter });

/* ---- opening hours, and what is left after your shift */
{
  const DAYS = [['Monday', 10, 20], ['Tuesday', 10, 20], ['Wednesday', 8, 16], ['Thursday', 10, 20], ['Friday', 8, 16], ['Saturday', 9, 13], ['Sunday', 0, 0]];
  const AL = { Monday: 'Hënë', Tuesday: 'Martë', Wednesday: 'Mërkurë', Thursday: 'Enjte', Friday: 'Premte', Saturday: 'Shtunë', Sunday: 'Diel' }, day = (d) => (sq ? AL[d] : d);
  const OPEN = { Monday: [17.25, 18, 18.75, 19.5], Tuesday: [16.5, 17.75, 18.5, 19.25], Thursday: [17, 17.5, 18.25, 19.5], Saturday: [9.25, 10.5, 12] };
  const X = (h) => (h - 8) / 12 * 100;
  const hr = (h) => { const m = Math.round((h % 1) * 60), k = Math.floor(h); if (sq) return `${k}:${String(m).padStart(2, '0')}`; return `${k > 12 ? k - 12 : k}${m ? ':' + String(m).padStart(2, '0') : ''}`; };
  const clock = (h) => (h % 1 || sq ? hr(h) : hr(h) + ':00');
  const ap = (h) => (sq ? hr(h) : `${hr(h)} ${h < 12 ? 'am' : 'pm'}`);
  let o = '<div class="grid" aria-hidden="true">';
  for (let h = 8; h <= 20; h += 2) o += `<i style="left:${X(h)}%"></i><span class="${h === 8 ? 'a' : h === 20 ? 'z' : h % 4 ? 'odd' : h === 16 ? 'four' : ''}" style="left:${X(h)}%">${sq ? h : h === 12 ? 'Noon' : ap(h)}</span>`;
  o += '</div>';
  for (const [d, a, b] of DAYS) {
    o += `<div class="d"><b>${day(d).slice(0, 3)}<i>${day(d).slice(3)}</i></b><div class="t">`;
    if (!a) o += `<p>${tt('Closed. A nurse still answers urgent calls.', 'Mbyllur. Për urgjenca përgjigjet një infermiere.')}</p>`;
    else {
      const e = Math.min(b, 17);
      o += `<div class="b ${d === 'Saturday' ? 'eve' : 'day'}" style="left:${X(a)}%;width:${X(e) - X(a)}%"><span>${ap(a)}${tt(' to ', '–')}${ap(b)}</span></div>`;
      if (b > 17) o += `<div class="b eve" style="left:${X(17)}%;width:${X(b) - X(17)}%"><span>${tt('Late<i> visits until 8</i>', 'Vonë<i>, deri në 20:00</i>')}</span></div>`;
    }
    o += '</div></div>';
  }
  o += '<div class="line" id="line"><b></b></div>';
  $('#wk').innerHTML = o;
  const off = $('#off'), slots = $('#slots'), held = $('#held');
  const show = () => {
    const t = +off.value; $('#offt').textContent = ap(t); off.setAttribute('aria-valuetext', ap(t));
    const line = $('#line'); line.style.setProperty('--x', X(t) / 100); $('b', line).textContent = clock(t);
    slots.innerHTML = Object.entries(OPEN).map(([d, l]) => {
      const ok = l.filter((h) => h < 13 || h >= t + .25);
      return `<div><b>${day(d)}</b>${ok.length ? ok.map((h) => `<button type="button" data-d="${d}" data-t="${ap(h)}">${clock(h)}</button>`).join('') : `<span>${tt('Too tight. Try Saturday.', 'S’ka kohë. Provoni të shtunën.')}</span>`}</div>`;
    }).join('');
  };
  off.oninput = () => { show(); held.textContent = ''; };
  slots.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', slots).forEach((q) => q.setAttribute('aria-pressed', q === b)); held.textContent = tt(`${b.dataset.d} at ${b.dataset.t} is yours to confirm: call (828) 555-0117.`, `E ${day(b.dataset.d).toLowerCase()}, ora ${b.dataset.t}. Për ta konfirmuar telefononi (828) 555-0117.`); if (!reduced) gsap.fromTo(b, { scale: .9 }, { scale: 1, duration: .45, ease: 'back.out(3)' }); };
  show();
  if (!reduced) {
    // the days open left to right, then the late blocks come on like the windows upstairs
    gsap.set('#wk .day', { scaleX: 0, transformOrigin: '0 50%' }); gsap.set('#wk .b.eve', { opacity: .12 });
    once('#wk', 'top 78%', () => gsap.timeline().to('#wk .day', { scaleX: 1, duration: .8, stagger: .07, ease: 'power3.out' }).to('#wk .b.eve', { keyframes: { opacity: [.12, .9, .4, 1] }, duration: .4, stagger: .16, ease: 'none' }, .55).fromTo('#line', { opacity: 0 }, { opacity: 1, duration: .3 }, .5));
  }
}

/* ---- the plan: readings draw as you scroll, the talk plays, thirty minutes pass */
if (!reduced) {
  const ln = $('#bp .ln'), len = ln.getTotalLength(), pts = $$('#bp .pt');
  gsap.set(ln, { strokeDasharray: len, strokeDashoffset: len }); gsap.set(pts, { scale: 0, transformOrigin: '50% 50%' });
  ScrollTrigger.create({ trigger: '#bp', start: 'top 88%', end: 'top 42%', scrub: true, onUpdate: (t) => { ln.style.strokeDashoffset = len * (1 - t.progress); pts.forEach((p, i) => { const on = t.progress * 13.2 >= i; if (on !== p.on) { p.on = on; gsap.to(p, { scale: on ? 1 : 0, duration: .25, ease: 'back.out(3)', overwrite: true }); } }); } });
  const talk = $$('.phone p');
  gsap.set(talk, { opacity: 0 });
  once('.phone', 'top 78%', () => talk.forEach((p, i) => gsap.fromTo(p, { opacity: 0, scale: .8, y: 14 }, { opacity: 1, scale: 1, y: 0, delay: i * .55, duration: .4, ease: 'back.out(1.6)', transformOrigin: p.className ? '100% 100%' : '0% 100%' })));
  gsap.fromTo('#hand', { left: '0%' }, { left: '100%', ease: 'none', scrollTrigger: { trigger: '#half', start: 'top 92%', end: 'bottom 45%', scrub: .3 } });
}

/* ---- the hallway: every door opens */
{
  const D = sq ? [
    ['Dr. Maren', 'Oyelaran', 'E hënë, e martë', 'Tensioni i lartë dhe shëndeti i zemrës', 'teal', ['Hën 18:00', 'Mar 17:45']],
    ['Dr. Tobias', 'Finch-Reyes', 'E martë', 'Fëmijë nga lindja, dhe prindërit', 'red', ['Mar 18:30', 'Mar 19:15']],
    ['Priya', 'Castellane NP', 'E hënë, e enjte', 'Shëndeti i gruas dhe kontracepsioni', 'night', ['Hën 18:45', 'Enj 17:30']],
    ['Dr. June', 'Halloran', 'E enjte', 'Diabeti, dhe mosha mbi 70 vjeç', 'amber', ['Enj 18:15', 'Enj 19:30']],
  ] : [
    ['Dr. Maren', 'Oyelaran', 'Monday, Tuesday', 'High blood pressure and heart health', 'teal', ['Mon 6:00', 'Tue 5:45']],
    ['Dr. Tobias', 'Finch-Reyes', 'Tuesday', 'Children from birth, and their parents', 'red', ['Tue 6:30', 'Tue 7:15']],
    ['Priya', 'Castellane NP', 'Monday, Thursday', 'Women’s health and birth control', 'night', ['Mon 6:45', 'Thu 5:30']],
    ['Dr. June', 'Halloran', 'Thursday', 'Diabetes, and anyone over seventy', 'amber', ['Thu 6:15', 'Thu 7:30']],
  ];
  const hall = $('#hall');
  const lamp = '<svg class="lamp" viewBox="0 0 90 320" aria-hidden="true"><defs><linearGradient id="dn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3cf" stop-opacity=".6"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></linearGradient><linearGradient id="upg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3cf" stop-opacity=".6"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></linearGradient></defs><path d="M30 96H60L89 300H1Z" fill="url(#dn)"/><path d="M35 70H55L75 0H15Z" fill="url(#upg)"/><path d="M30 96H60L55 70H35Z" fill="#fdf3dc"/><rect x="42" y="96" width="6" height="16" fill="#0e2a3b"/></svg>';
  const props = ['<svg class="prop" viewBox="0 0 70 60" aria-hidden="true"><rect x="1" y="14" width="68" height="8" fill="#5e2f1c"/><rect x="7" y="22" width="6" height="38" fill="#5e2f1c"/><rect x="57" y="22" width="6" height="38" fill="#5e2f1c"/><rect x="5" y="6" width="60" height="9" rx="4" fill="#25616a"/></svg>',
    `<svg class="prop" viewBox="0 0 110 130" style="width:104px" aria-hidden="true">${[-52, -28, -8, 14, 34, 54].map((a, k) => `<path d="M0 0Q20 -46 0 ${-92 + Math.abs(a) * .5}Q-20 -46 0 0Z" transform="translate(55 94) rotate(${a})" fill="${k % 2 ? '#1f5a4c' : '#2f7a5e'}"/>`).join('')}<path d="M35 92H75L69 130H41Z" fill="#fdf3dc"/></svg>`,
    '<svg class="prop" viewBox="0 0 70 100" aria-hidden="true"><rect x="11" y="4" width="48" height="66" rx="3" fill="#fff"/><path d="M21 20H49M21 31H41M21 42H46" stroke="#25616a" stroke-width="3.500" stroke-linecap="round"/><rect x="11" y="70" width="48" height="6" fill="#0e2a3b"/><rect x="17" y="76" width="4" height="24" fill="#0e2a3b"/><rect x="49" y="76" width="4" height="24" fill="#0e2a3b"/></svg>',
    `<svg class="clock" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#fdf3dc" stroke="#0e2a3b" stroke-width="6"/>${[...Array(12)].map((_, i) => `<path d="M50 13V20" stroke="#0e2a3b" stroke-width="3" transform="rotate(${i * 30} 50 50)"/>`).join('')}<path id="ch" d="M50 50V29" stroke="#0e2a3b" stroke-width="5" stroke-linecap="round"/><path id="cm" d="M50 50V20" stroke="#0e2a3b" stroke-width="3.500" stroke-linecap="round"/></svg>`];
  hall.innerHTML = D.map(([a, b, n, f, c, l], i) => {
    const full = `${a} ${b}`.replace(' NP', ''), short = a.startsWith('Dr') ? `Dr. ${b}` : a;
    return `<div class="bay"><div class="frame"><div class="inside" id="in${i}" inert><p>${tt('Next late openings with', 'Orët e ardhshme të vona me')} ${short}</p><b>${l[0]}${tt(' pm', '')}</b><b>${l[1]}${tt(' pm', '')}</b><button type="button" class="btn" data-who="${short}">${tt('Choose', 'Zgjidhni')} ${short}</button></div>
      <button type="button" class="leaf ${c}" aria-expanded="false" aria-controls="in${i}" aria-label="${full}. ${tt('Late nights', 'Mbrëmjet vonë')}: ${n}. ${f}. ${tt('Open the door', 'Hapni derën')}"><span class="glass"><span>${a}<br>${b}</span></span><span class="plate"><span>${tt('Late nights', 'Mbrëmjet vonë')}</span><b>${n}</b><span>${f}</span></span><span class="pan"></span><span class="pan"></span><span class="knob"></span></button></div></div><div class="gap">${i < 3 ? lamp : ''}${props[i]}</div>`;
  }).join('');
  const leaves = $$('.leaf', hall);
  const open = (leaf, yes) => {
    if ((leaf.getAttribute('aria-expanded') === 'true') === yes) return;
    leaf.setAttribute('aria-expanded', yes); leaf.previousElementSibling.inert = !yes;
    gsap.to(leaf, { rotationY: yes ? -104 : 0, duration: reduced ? 0 : yes ? .9 : .6, ease: yes ? 'power3.out' : 'power2.inOut', overwrite: true });
  };
  leaves.forEach((l) => { l.onclick = () => { const was = l.getAttribute('aria-expanded') === 'true'; leaves.forEach((q) => open(q, q === l && !was)); }; });
  hall.addEventListener('click', (e) => { const b = e.target.closest('[data-who]'); if (!b) return; $$('[data-who]', hall).forEach((q) => { q.textContent = `${tt('Choose', 'Zgjidhni')} ${q.dataset.who}`; }); b.textContent = tt('Chosen', 'U zgjodh'); });
  const now = () => { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; $('#ch').setAttribute('transform', `rotate(${h * 30} 50 50)`); $('#cm').setAttribute('transform', `rotate(${(h % 1) * 360} 50 50)`); };
  now(); setInterval(now, 20000);
  // one door swings open by itself, so it is clear they do
  if (!reduced) once('#hall', 'top 45%', () => gsap.delayedCall(.25, () => { if (!leaves.some((l) => l.getAttribute('aria-expanded') === 'true')) open(leaves[0], true); }));
}

/* ---- the walk from the bus station */
if (!reduced) {
  const st = $$('#steps circle'); gsap.set(st, { opacity: 0 });
  ScrollTrigger.create({ trigger: '#map', start: 'top 70%', end: 'top 12%', scrub: true, onUpdate: (t) => st.forEach((c, i) => { c.style.opacity = t.progress * st.length > i ? 1 : 0; }) });
}

/* ---- the rest of town goes to bed */
{
  const w = $$('#town .w');
  if (reduced) w.forEach((r) => r.setAttribute('fill', '#0b2331'));
  else once('footer', 'top 88%', () => gsap.to(gsap.utils.shuffle(w), { fill: '#0b2331', duration: .12, stagger: { amount: 2.6 }, delay: .4 }));
}
