// Everything below the hero: the filling, the sound of a visit, booking, the fee adder, the brush.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduced } from '../stage3d.js';
import { sq, num, date, cap, t as tt } from '../lang.js';
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const usd = (n) => '$' + num(Math.round(n));

/* ---- the filling, one step per panel */
const steps = {
  s1: () => gsap.timeline().fromTo('#s1 .decay', { scaleX: .35, scaleY: .12, svgOrigin: '123 50' }, { scaleX: .5, scaleY: .5, duration: .7, ease: 'power1.in' }).to('#s1 .decay', { scaleX: 1, scaleY: 1, duration: 1, ease: 'power2.out' }),
  s2: () => gsap.timeline()
    .set('#s2 .decay', { opacity: 1 }).set('#cutr', { attr: { height: 0 } }).set('#chips circle', { opacity: 0, x: 0, y: 0 })
    .fromTo('#bur', { y: -110 }, { y: -34, duration: .5, ease: 'power2.out' })
    .fromTo('#flute', { y: 0 }, { y: 7, duration: .09, repeat: 24, ease: 'none' }, .3)
    .to('#bur', { y: 0, duration: 1.5, ease: 'power1.inOut' }, .6)
    .to('#cutr', { attr: { height: 104 }, duration: 1.5, ease: 'power1.inOut' }, .6)
    .to('#bur', { x: 7, duration: .22, yoyo: true, repeat: 5, ease: 'sine.inOut' }, .8)
    .to('#s2 .decay', { opacity: 0, duration: .5 }, 1.7)
    .fromTo('#chips circle', { opacity: 1, x: (i) => [16, -18, 26, -28, 10][i], y: 34 }, { x: (i) => [-14, 16, -30, 30, -8][i], y: -26, opacity: 0, duration: .7, stagger: .2, ease: 'power2.out' }, .8),
  s3: () => {
    const t = gsap.timeline().set('#lay path', { opacity: 0 }).set('#beam', { opacity: 0 }).fromTo('#lamp', { y: -70 }, { y: 0, duration: .5, ease: 'power3.out' });
    $$('#lay path').forEach((p, i) => t.fromTo(p, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: .25, ease: 'power2.in' }).to('#beam', { opacity: .5, duration: .07 }).to('#beam', { opacity: i < 2 ? 0 : .2, duration: .3 }, '+=.12'));
    return t;
  },
  s4: () => gsap.timeline().set('#marks', { opacity: 0 }).fromTo('#paper', { y: -60 }, { y: 24, duration: .5, ease: 'power2.in' }).to('#marks', { opacity: .8, duration: .08 }).to('#paper', { y: 16, duration: .1, yoyo: true, repeat: 1 }).to('#paper', { y: 0, duration: .5, ease: 'power2.out' }, '+=.1'),
};
if (reduced) gsap.set(['#s2 .decay', '#chips'], { opacity: 0 });
else {
  const run = {};
  const play = (k) => { if (run[k]?.isActive()) return; run[k]?.kill(); run[k] = steps[k](); };
  gsap.set('#chips circle', { opacity: 0 });
  if (innerWidth > 760) {
    for (const k in steps) steps[k]().pause(.001);
    ScrollTrigger.create({ trigger: '.stages', start: 'top 62%', once: true, onEnter: () => ['s1', 's2', 's3', 's4'].forEach((k, i) => gsap.delayedCall([0, 1.2, 3.2, 5][i], () => play(k))) });
  } else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) play(e.target.id); }), { threshold: .7 });
    $$('.stage').forEach((e) => io.observe(e));
  }
  $$('.stage').forEach((e) => { e.addEventListener('click', () => play(e.id)); e.addEventListener('pointerenter', (v) => { if (v.pointerType === 'mouse' && run[e.id]) play(e.id); }); });
}

/* ---- the sound of a visit */
{
  const P = [[0, 6, tt('We look at the X‑ray together', 'Shohim bashkë radiografinë'), 'talk'], [6, 15, tt('Numbing gel, then the injection', 'Xhel mpirës, pastaj gjilpëra'), 'hush'], [15, 19, tt('The drill', 'Turjela'), 'drill'], [19, 23, tt('Slow brush', 'Furçë e ngadaltë'), 'low'], [23, 38, tt('Filling, layer by layer. The light beeps', 'Mbushja, shtresë pas shtrese. Drita bën bip'), 'beep'], [38, 43, tt('Polishing', 'Lustrimi'), 'pol'], [43, 50, tt('Your chart, updated', 'Kartela juaj e re'), 'talk']];
  const svg = $('#wave'), tags = $('#tags'), score = $('#score'), btn = $('#play'), clock = $('#clock');
  let bars = [], head, vertical, at = { m: 50 };
  function draw() {
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    vertical = innerWidth < 761;
    const W = score.clientWidth, len = vertical ? 640 : W, step = vertical ? 4 : Math.max(4, W / 328), n = Math.floor(len / step), mid = vertical ? 74 : 190, k = vertical ? .39 : 1;
    let o = '';
    for (let i = 0; i < n; i++) {
      const m = (i + .5) / n * 50, p = P.find((q) => m < q[1]); let h;
      switch (p[3]) { case 'talk': h = (12 + 26 * R()) * (Math.sin(i * .55) > -.45 ? 1 : .22); break; case 'hush': h = 3 + 5 * R(); break; case 'drill': h = 128 + 52 * R(); break; case 'low': h = 44 + 26 * R(); break; case 'beep': h = (i % 13 < 2) ? 46 + 8 * R() : 4 + 7 * R(); break; default: h = 52 + 30 * Math.abs(Math.sin(i * .7)) + 8 * R(); }
      h *= k; const a = i * step, w = step * .6;
      o += vertical ? `<rect x="${(mid - h).toFixed(1)}" y="${a.toFixed(1)}" width="${(h * 2).toFixed(1)}" height="${w}" rx="1.2" class="${p[3] === 'drill' ? 'dr' : 'past'}"/>` : `<rect x="${a.toFixed(1)}" y="${(mid - h).toFixed(1)}" width="${w.toFixed(1)}" height="${(h * 2).toFixed(1)}" rx="1.2" class="${p[3] === 'drill' ? 'dr' : 'past'}"/>`;
    }
    tags.innerHTML = '';
    P.forEach((p) => {
      const a = p[0] / 50 * len, w = (p[1] - p[0]) / 50 * len, d = document.createElement('div');
      if (p[3] === 'drill') d.className = 'dr';
      d.innerHTML = `<b>${p[1] - p[0]} min</b>${p[2]}`;
      if (vertical) { o += `<path d="M152 ${a + .8}H166" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>`; d.style.cssText = `left:176px;right:0;top:${a - 6}px`; }
      else { o += `<path d="M${a + .8} ${p[3] === 'drill' ? 376 : 300}V392" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>`; d.style.cssText = `left:${a + 10}px;top:384px;width:${Math.max(84, w - 14)}px`; }
      tags.append(d);
    });
    o += vertical ? `<path id="head" d="M-6 0H154" stroke="#fff" stroke-width="3" opacity="0"/>` : `<path id="head" d="M0 4V376" stroke="#fff" stroke-width="3" opacity="0"/>`;
    svg.setAttribute('height', vertical ? len : 460); svg.setAttribute('viewBox', `0 0 ${W} ${vertical ? len : 460}`);
    svg.innerHTML = o; bars = $$('rect', svg); head = $('#head', svg); head.len = len;
  }
  draw();
  document.fonts.ready.then(draw);
  let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; reset(); draw(); ScrollTrigger.refresh(); } });
  const paint = () => {
    const f = at.m / 50, n = bars.length * f;
    bars.forEach((b, i) => { b.style.opacity = i <= n ? 1 : .32; });
    head.setAttribute('opacity', 1); head.setAttribute('transform', vertical ? `translate(0 ${f * head.len})` : `translate(${f * head.len} 0)`);
    const i = P.findIndex((p) => at.m < p[1]); [...tags.children].forEach((d, k) => d.classList.toggle('now', k === i));
    const mi = Math.min(50, Math.floor(at.m) + 1); clock.textContent = tt(`Minute ${mi} of 50`, `Minuta ${mi} nga 50`);
  };
  let tw = null;
  function reset() { tw?.kill(); tw = null; at.m = 50; bars.forEach((b) => { b.style.opacity = ''; }); head?.setAttribute('opacity', 0); score.classList.remove('playing'); btn.textContent = tt('Play the visit', 'Dëgjoni vizitën'); btn.classList.remove('up'); clock.textContent = tt('50 minutes, start to finish', '50 minuta, nga fillimi në fund'); }
  btn.onclick = () => {
    if (tw && !tw.paused()) { tw.pause(); btn.textContent = tt('Carry on', 'Vazhdojmë'); btn.classList.remove('up'); clock.textContent = tt('We’ve stopped. Take as long as you like.', 'Ndaluam. Merrni sa kohë të doni.'); return; }
    btn.textContent = tt('Raise your hand', 'Ngrini dorën'); btn.classList.add('up'); score.classList.add('playing');
    if (tw) { tw.resume(); return; }
    at.m = 0; tw = gsap.to(at, { m: 50, duration: 16, ease: 'none', onUpdate: paint, onComplete: reset });
  };
  if (!reduced) ScrollTrigger.create({ trigger: '#score', start: 'top 80%', once: true, onEnter: () => {
    // the visit is drawn at the pace you would hear it
    gsap.fromTo(bars, vertical ? { scaleX: .02 } : { scaleY: .02 }, { scaleX: 1, scaleY: 1, transformOrigin: '50% 50%', duration: .5, ease: 'power3.out', stagger: { amount: 1.1 }, clearProps: 'transform' });
  } });
}

/* ---- booking */
{
  const N = {
    checkup: { fee: 185, pay: 185, what: tt('Checkup, X-rays and cleaning. Plan on an hour. You leave with your chart.', 'Check-up, radiografi dhe pastrim. Llogaritni një orë. Dilni me kartelën tuaj.') },
    filling: { fee: 210, pay: 168, what: tt('Filling on tooth 14. Plan on fifty minutes.', 'Mbushje te dhëmbi 14. Llogaritni pesëdhjetë minuta.'), numb: 200 },
    crown: { fee: 1340, pay: 670, what: tt('Crown, first of two visits. Plan on ninety minutes.', 'Këllëf, e para nga dy vizita. Llogaritni nëntëdhjetë minuta.'), numb: 240 },
    hurts: { fee: 95, pay: 76, what: tt('We find out what hurts and stop the pain first. Plan on forty minutes.', 'Gjejmë çfarë dhemb dhe së pari ndalojmë dhimbjen. Llogaritni dyzet minuta.') },
    child: { fee: 85, pay: 85, what: tt('A ride in the chair, a count of the teeth, no drilling. Plan on thirty minutes.', 'Një xhiro me karrigen, numërojmë dhëmbët, pa turjelë. Llogaritni tridhjetë minuta.') },
  };
  const D = [['x8:10', '9:40', 'x11:00', '1:30', '3:20'], ['x8:10', 'x9:40', '11:00', 'x1:30', '3:20'], ['8:10', '9:40', '11:00', '1:30', 'x3:20'], ['x10:10', '11:40', '2:00', 'x4:30', '6:00'], ['8:10', 'x9:40', 'x11:00', '12:20', 'x1:40']];
  const mon = new Date(); mon.setDate(mon.getDate() + ((8 - mon.getDay()) % 7 || 7));
  const days = D.map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
  const f = date;
  const clk = (s) => { const [h, m] = s.split(':'); return sq && +h < 8 ? `${+h + 12}:${m}` : s; }; // slot keys stay as they are, Albanian shows the 24-hour clock
  $('#days').innerHTML = D.map((s, i) => `<div class="day">${cap(f(days[i], { weekday: 'short' }))}<b>${days[i].getDate()}</b>${s.map((t) => `<button type="button" data-i="${i}" data-t="${t.replace('x', '')}" ${t[0] === 'x' ? 'disabled' : ''} aria-label="${f(days[i], { weekday: 'long' })} ${tt('at', 'ora')} ${clk(t.replace('x', ''))}">${clk(t.replace('x', ''))}</button>`).join('')}</div>`).join('');
  const sel = { k: 'filling', i: 2, t: '9:40' }, shown = { a: 0, b: 0, c: 0 };
  const hold = $('#hold');
  function show(jump) {
    const n = N[sel.k], ins = $('#ins').checked, pay = ins ? n.pay : 0;
    $$('#need button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === sel.k));
    $$('#days button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === sel.i && b.dataset.t === sel.t));
    $('#when').textContent = `${cap(f(days[sel.i], { weekday: 'long', month: 'long', day: 'numeric' }))}, ${tt('', 'ora ')}${clk(sel.t)}`;
    let w = n.what;
    if (n.numb) { let [h, m] = sel.t.split(':').map(Number); if (h < 8) h += 12; const e = Math.round((h * 60 + m + n.numb) / 30) * 30, eh = Math.floor(e / 60) % 12 || 12; w += tt(` Your lip will be numb until about ${eh}${e % 60 ? ':30' : ''}${e >= 720 ? ' pm' : ' am'}.`, ` Buza do t’ju rrijë e mpirë deri rreth orës ${Math.floor(e / 60)}:${e % 60 ? '30' : '00'}.`); }
    $('#what').textContent = w; $('#insrow').style.opacity = ins ? 1 : .45;
    hold.textContent = tt('Book this time', 'Rezervoni këtë orë'); hold.classList.remove('done');
    gsap.to(shown, { a: n.fee, b: pay, c: n.fee - pay, duration: jump || reduced ? 0 : .5, ease: 'power2.out', overwrite: true, onUpdate: put, onComplete: put });
  }
  const put = () => { $('#f1').textContent = usd(shown.a); $('#f2').textContent = usd(shown.b); $('#f3').textContent = usd(shown.c); };
  $('#need').onclick = (e) => { const b = e.target.closest('button'); if (b) { sel.k = b.dataset.k; show(); } };
  $('#days').onclick = (e) => { const b = e.target.closest('button'); if (b) { sel.i = +b.dataset.i; sel.t = b.dataset.t; show(); } };
  $('#ins').onchange = () => show();
  hold.onclick = () => { hold.textContent = tt(`Held for ${f(days[sel.i], { weekday: 'short' })} ${sel.t}`, `U mbajt: ${f(days[sel.i], { weekday: 'long' })}, ${clk(sel.t)}`); hold.classList.add('done'); if (!reduced) gsap.fromTo(hold, { scale: .94 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); };
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => { sel.k = a.dataset.pick; show(); }));
  show(true);
}

/* ---- fees */
{
  const box = $$('.row input'), v = { a: 0, b: 0 };
  const put = () => { $('#t1').textContent = usd(v.a); $('#t2').textContent = usd(v.b); };
  const add = (jump) => { let a = 0, b = 0; for (const c of box) if (c.checked) { a += +c.value; b += 'free' in c.dataset ? 0 : c.value * .85; } gsap.to(v, { a, b, duration: jump === true || reduced ? 0 : .45, ease: 'power2.out', overwrite: true, onUpdate: put, onComplete: put }); };
  box.forEach((c) => { c.onchange = add; }); add(true);
}

/* ---- toothbrush: brushes as you scroll past */
{
  let o = '<path d="M150 42C200 44 214 34 262 30L600 26V84L262 80C214 76 200 66 150 68Z" fill="#2438d8"/><path d="M286 44H600V66H286Q275 66 275 55Q275 44 286 44Z" fill="#f3a6b4"/><rect x="44" y="20" width="136" height="70" rx="34" fill="#2438d8"/><rect x="52" y="27" width="116" height="56" rx="27" fill="#1b2bb0"/>';
  for (let r = 0; r < 5; r++) { const n = [8, 9, 9, 9, 8][r]; for (let c = 0; c < n; c++) { const x = 110 + (c - (n - 1) / 2) * 11.6, y = 34 + r * 10.6; o += `<circle cx="${x}" cy="${y}" r="4.7" fill="${c < 2 || c > n - 3 ? '#f3a6b4' : '#fff'}"/><circle cx="${x - 1.2}" cy="${y - 1.2}" r="1.6" fill="#fff" opacity=".8"/>`; } }
  const b = $('#brush'); b.innerHTML = o;
  if (!reduced) gsap.timeline({ scrollTrigger: { trigger: '.plan', start: 'top 92%', end: 'top 12%', scrub: .5 } }).fromTo(b, { x: 60 }, { x: -14, duration: 1, ease: 'sine.inOut' }).to(b, { x: 34, duration: .7, ease: 'sine.inOut' }).to(b, { x: -14, duration: .7, ease: 'sine.inOut' }).to(b, { x: 26, duration: .7, ease: 'sine.inOut' }).to(b, { x: 0, duration: .7, ease: 'sine.inOut' });
}
