import gsap from 'gsap';
import { reduced } from '../stage3d.js';
import { CLOSE, FIRST, LAST, OPEN, clock, items, nextBake, ovenPlan, rooms, stock, usd } from './data.js';
import { day, ground } from './sky.js';
import './sections.js';
import { sq, t as tt } from '../lang.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], ex = $('.ex'), canvas = $('#view');
const S = { t: 7 + 1 / 3, lights: 1, ovens: 1, mixer: 0, awning: 0, sign: 1, door: 0, steam: 0, od0: 0, od1: 0, od2: 0 };
let B = null, ready = false;
// ---------------------------------------------------------------- switches: they follow the clock until you touch them
const SW = [['lights', tt('Lights', 'Dritat'), (t) => t > 2.75 && t < 16.2], ['ovens', tt('Ovens', 'Furrat'), (t) => t > 3 && t < 13], ['mixer', tt('Mixer', 'Mikseri'), (t) => t < 5.2], ['awning', tt('Awning', 'Tenda'), (t) => t > 9 && t < 15.4], ['door', tt('Door', 'Dera'), () => false], ['sign', tt('Open sign', 'Tabela'), (t) => t >= OPEN && t < CLOSE]];
const want = Object.fromEntries(SW.map(([k, , f]) => [k, f(S.t)])), mine = new Set(); for (const [k] of SW) S[k] = +want[k];
$('#sw').innerHTML = SW.map(([k, n]) => `<button type="button" role="switch" data-k="${k}" aria-checked="${want[k]}"><i></i>${n}</button>`).join('');
const heavy = () => { B?.relight(); };
function flip(k, v, by) {
  if (by) mine.add(k); if (want[k] === v) return; want[k] = v; $(`#sw [data-k=${k}]`).setAttribute('aria-checked', v); const d = reduced ? 0 : { lights: .5, ovens: 1.4, awning: 1.3, mixer: .8, door: .9, sign: .25 }[k];
  gsap.to(S, { [k]: +v, duration: d, ease: k === 'sign' ? 'steps(3)' : 'power2.inOut', overwrite: false, onUpdate: k === 'mixer' || k === 'door' ? () => B?.invalidate() : heavy, onComplete: () => { heavy(); if (k === 'ovens') B?.bakeDecks(); } });
  if (k === 'ovens' && by) v ? batch() : B && (B.batch.on = false, setTimeout(() => B.bakeDecks(), 60));
}
/** A visitor turned the ovens on: raw dough goes in, rises, browns, and the doors let the steam out. */
function batch() {
  if (!B) return; const b = B.batch; gsap.killTweensOf(b); b.on = true; b.p = 0; S.ovens = Math.max(S.ovens, .51); B.bakeDecks(); if (reduced) { b.p = 1; B.bakeDecks(); return; }
  gsap.timeline().to(b, { p: 1, duration: 9, ease: 'none', onUpdate: B.bakeDecks }).to(S, { od0: 1, od1: 1, od2: 1, steam: 1, duration: .9, stagger: .12, ease: 'power2.out', onUpdate: B.invalidate }).to(S, { od0: 0, od1: 0, od2: 0, steam: 0, duration: 1.1, delay: 2.6, onUpdate: B.invalidate });
  say(tt('A batch went in. It takes nine seconds here and forty-five minutes on Lantern Street.', 'U fut një furrë. Këtu zgjat nëntë sekonda, në Lantern Street dyzet e pesë minuta.'));
}
for (const e of ['pointerover', 'focusin', 'pointerdown']) $('#sw').addEventListener(e, () => B?.wantLights(), { passive: true });
$('#sw').onclick = (e) => { const b = e.target.closest('button'); if (b) flip(b.dataset.k, !want[b.dataset.k], true); };
// ---------------------------------------------------------------- the clock
const slider = $('#t'); let lastStock = '';
$('#ticks').innerHTML = [3, 5.5, 9, 12, 15].map((h) => `<span style="left:${(h - FIRST) / (LAST - FIRST) * 100}%">${h === 5.5 ? tt('Open', 'Hapja') : h === 15 ? tt('Close', 'Mbyllja') : clock(h, 1)}</span>`).join('') + ovenPlan.map(([n, , o]) => `<i style="left:${(o - FIRST) / (LAST - FIRST) * 100}%"></i>`).join('');
const STATUS = sq ? [[2.5, 'Po formohen simitet'], [3.9, 'Simitet e para janë në furrë'], [5, 'Croissant-ët në raft pas një minute'], [5.5, 'Dyert sapo u hapën'], [7, 'Ora më e ngarkuar e ditës'], [9.25, 'Bukët e dyta po ftohen'], [11.5, 'Dolën pitet e dorës'], [13.4, 'Raftet po zbrazen'], [14.5, 'Porositë e fundit'], [15, 'Mbyllur. Po fshihet'], [16, 'Dritat fiken së shpejti. Brumi mëmë u ushqye']] : [[2.5, 'Rolls are being shaped'], [3.9, 'First rolls are in the oven'], [5, 'Croissants on the shelf in a minute'], [5.5, 'Doors just opened'], [7, 'Busiest hour of the day'], [9.25, 'Second loaves are cooling'], [11.5, 'Hand pies are out'], [13.4, 'Shelves are thinning'], [14.5, 'Last call'], [15, 'Closed. Sweeping up'], [16, 'Lights out soon. Levain is fed']];
function setTime(t, from) {
  S.t = Math.min(LAST, Math.max(FIRST, t)); if (from !== 'slider') slider.value = S.t; const label = clock(Math.round(S.t * 12) / 12); $('#clock').textContent = label; slider.setAttribute('aria-valuetext', label); slider.style.setProperty('--p', (S.t - FIRST) / (LAST - FIRST)); $('#status').textContent = STATUS.findLast((s) => S.t >= s[0])[1];
  const [a, b] = ground(S.t), dark = day(S.t) < .42; ex.style.setProperty('--a', a); ex.style.setProperty('--b', b); ex.dataset.dark = dark; for (const [k, , f] of SW) if (!mine.has(k)) flip(k, f(S.t)); dispatchEvent(new CustomEvent('bakery:time', { detail: S.t }));
  const key = items.map((i) => stock(i, S.t)).join(); if (key !== lastStock) { lastStock = key; B?.restock(); renderOrder(); } B?.relight(); B?.bakeDecks();
}
slider.oninput = () => { stopDay(); setTime(+slider.value, 'slider'); };
addEventListener('bakery:goto', (e) => { stopDay(); const o = { t: S.t }; if (reduced) setTime(e.detail); else gsap.to(o, { t: e.detail, duration: 1.1, ease: 'power2.inOut', onUpdate: () => setTime(o.t) }); });
let run = null; const icon = (p) => { $('#pp').setAttribute('d', p ? 'M6 4H10V20H6ZM14 4H18V20H14Z' : 'M7 4L20 12L7 20Z'); $('#play').setAttribute('aria-label', p ? tt('Pause', 'Ndalni') : tt('Play the day', 'Luani ditën')); };
function stopDay() { run?.kill(); run = null; icon(false); }
$('#play').onclick = () => { if (run) return stopDay(); mine.clear(); const o = { t: S.t > 16.4 ? FIRST : S.t }; icon(true); run = gsap.to(o, { t: LAST, duration: (LAST - o.t) * 1.5, ease: 'none', onUpdate: () => setTime(o.t), onComplete: stopDay }); };
// ---------------------------------------------------------------- views
let at = 'shop', view = 'overview'; const walkable = rooms;
$('#rooms').innerHTML = walkable.map((r) => `<button type="button" data-r="${r.id}">${r.name}</button>`).join('');
$('#pins').innerHTML = rooms.map((r) => `<button type="button" class="pin" data-r="${r.id}"><span><b>${r.name}</b></span></button>`).join('');
const pins = $$('.pin').map((el, i) => ({ el, r: rooms[i] }));
function open(v, r, push = true) {
  view = v; if (r) at = r; ex.dataset.view = v; ex.dataset.at = v === 'walk' ? at : ''; for (const b of $$('.seg button')) b.setAttribute('aria-pressed', b.dataset.view === v); for (const b of $$('#rooms button')) b.setAttribute('aria-current', v === 'walk' && b.dataset.r === at);
  const h = v === 'overview' ? '' : v === 'plan' ? '#plan' : `#walk/${at}`; if (push && location.hash !== h) history.pushState(null, '', h || location.pathname + location.search); const room = rooms.find((q) => q.id === at); $('#where').innerHTML = v === 'walk' ? `<b>${room.name}</b><span>${room.text}</span>` : ''; order(v === 'walk' && at === 'case');
  $(`#rooms [data-r=${at}]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' }); if (B) { B.resetLook(); B.go(v, at); }
}
const fromHash = (push) => { const m = location.hash.match(/^#(plan|walk)(?:\/(\w+))?/); if (!m) return location.hash && location.hash !== '#top' ? null : open('overview', null, push); open(m[1], rooms.some((r) => r.id === m[2]) ? m[2] : at, push); };
addEventListener('popstate', () => fromHash(false));
$('.seg').onclick = (e) => { const b = e.target.closest('button'); if (b) open(b.dataset.view, b.dataset.view === 'walk' ? at : null); };
for (const s of ['#rooms', '#pins']) { $(s).onclick = (e) => { const b = e.target.closest('button'); if (b) open('walk', b.dataset.r); }; $(s).addEventListener('pointerover', () => B?.near().catch(() => {}), { once: true }); }
$('.logo').onclick = (e) => { e.preventDefault(); open('overview'); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); };
const step = (d) => open('walk', walkable[(walkable.findIndex((r) => r.id === at) + d + walkable.length) % walkable.length].id);
ex.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && view !== 'overview') { open('overview'); canvas.focus({ preventScroll: true }); return; } if (e.target !== canvas) return; const k = { ArrowLeft: () => B?.turn(-1), ArrowRight: () => B?.turn(1), ArrowUp: () => (view === 'walk' ? step(1) : open('walk', at)), ArrowDown: () => (view === 'walk' ? step(-1) : null), Enter: () => (view === 'walk' ? order(true) || open('walk', 'case') : open('walk', at)) }[e.key]; if (k) { e.preventDefault(); k(); }
});
// ---------------------------------------------------------------- the order
const panel = $('#order'), count = () => B?.box.list.length ?? 0, total = () => (B?.box.list ?? []).reduce((a, e) => a + e.it.price, 0); let review = false, held = ''; const thumb = Object.fromEntries(items.map((i) => [i.id, `/work/bakery-photo-item-${i.id}.webp`]));
function say(s) { const el = $('#toast'); el.textContent = s; clearTimeout(say.t); el.classList.add('on'); say.t = setTimeout(() => el.classList.remove('on'), 4200); }
function order(on) { panel.hidden = !on; if (on) renderOrder(); return false; }
function renderOrder() {
  $('#n').textContent = count(); if (panel.hidden) return; const n = Object.fromEntries(items.map((i) => [i.id, (B?.box.list ?? []).filter((e) => e.it.id === i.id).length]));
  const keep = document.activeElement?.closest?.('#order') ? [document.activeElement.dataset.a, document.activeElement.dataset.id] : null;
  if (!review) panel.innerHTML = `<div class="oh"><h2>${tt('Fill a box', 'Mbushni një kuti')}</h2><p>${ready ? tt('Take pieces from the case, or use the list.', 'Merrni nga vitrina ose përdorni listën.') : tt('Bringing out the good trays.', 'Po nxjerrim tabakatë e mira.')}</p></div><ul>${items.map((it) => { const left = stock(it, S.t) - n[it.id], nx = nextBake(it, S.t); return `<li class="${left <= 0 && !n[it.id] ? 'out' : ''}"><i data-t="${it.id}" style="${thumb[it.id] ? `background-image:url(${thumb[it.id]})` : ''}"></i><div><b>${it.name}<em>${usd(it.price)}</em></b><span>${left > 0 ? it.note : n[it.id] ? tt('That was the last one', 'Kjo ishte e fundit') : nx ? `${tt('Out at', 'Del në')} ${clock(nx, 1)}` : tt('Sold out today', 'U shit për sot')}</span></div><div class="st"><button type="button" data-a="-" data-id="${it.id}" aria-label="${tt('Take out one', 'Hiqni një:')} ${it.name}" ${n[it.id] ? '' : 'disabled'}>&minus;</button><output>${n[it.id]}</output><button type="button" data-a="+" data-id="${it.id}" aria-label="${tt('Add one', 'Shtoni një:')} ${it.name}" ${left > 0 ? '' : 'disabled'}>+</button></div></li>`; }).join('')}</ul><div class="of"><div class="fill"><i style="--f:${B ? B.box.used() / B.box.cells : 0}"></i><span>${B?.box.used() ? tt(`Box ${Math.round(B.box.used() / B.box.cells * 100)}% full`, `Kutia ${Math.round(B.box.used() / B.box.cells * 100)}% plot`) : tt('Room for twenty small things', 'Vend për njëzet gjëra të vogla')}</span></div><button type="button" class="btn" data-a="review" ${count() ? '' : 'disabled'}><span>${tt('Review order', 'Shihni porosinë')}</span><b>${usd(total())}</b></button></div>`;
  else { const slots = []; for (let h = Math.max(OPEN, Math.ceil((S.t + .25) * 4) / 4); h < CLOSE && slots.length < 8; h += .25) slots.push(h); const tomorrow = !slots.length; if (tomorrow) for (let h = OPEN; slots.length < 8; h += .25) slots.push(h);
    panel.innerHTML = `<div class="oh"><h2>${held ? tt('Your box is set aside', 'Kutia juaj u la mënjanë') : tt('Your order', 'Porosia juaj')}</h2><p>${held || tt('Check it over and choose when to pick it up.', 'Kontrollojeni dhe zgjidhni kur do ta merrni.')}</p></div><ul class="rv">${items.filter((i) => n[i.id]).map((it) => `<li><div><b>${n[it.id]} &times; ${it.name}</b></div><em>${usd(n[it.id] * it.price)}</em>${held ? '' : `<button type="button" class="x" data-a="-" data-id="${it.id}" aria-label="${tt('Take out one', 'Hiqni një:')} ${it.name}">${tt('Take one out', 'Hiqni një')}</button>`}</li>`).join('')}</ul><div class="of"><div class="tt"><b>${tt('Total, pay at the counter', 'Totali, paguhet në banak')}</b><b>${usd(total())}</b></div>${held ? '' : `<label>${tt('Pick up', 'E merrni')} ${tomorrow ? tt('tomorrow', 'nesër') : tt('today', 'sot')}<select id="when">${slots.map((h) => `<option>${clock(h)}</option>`).join('')}</select></label><button type="button" class="btn" data-a="hold"><span>${tt('Set it aside', 'Lëreni mënjanë')}</span></button>`}<button type="button" class="ln" data-a="back">${held ? tt('Change something', 'Ndryshoni diçka') : tt('Back to the case', 'Kthehuni te vitrina')}</button></div>`; if (!n || !count()) { review = false; held = ''; return renderOrder(); } }
  if (keep) panel.querySelector(`[data-a="${CSS.escape(keep[0] ?? '')}"][data-id="${keep[1] ?? ''}"]:not(:disabled)`)?.focus({ preventScroll: true });
}
async function add(id, slot) { if (!B) return; const it = items.find((i) => i.id === id); held = ''; if (B.box.full(it)) return say(it.bag ? tt('Two loaves fit the bag. Take one out to swap.', 'Në qese hyjnë dy bukë. Hiqni një për ta ndërruar.') : tt('This box is full. Take something out to make room.', 'Kutia është plot. Hiqni diçka që të bëhet vend.')); const p = B.box.add(id, slot); renderOrder(); const e = await p; renderOrder(); if (!e) return say(tt(`No ${it.name.toLowerCase()} left right now.`, `Për momentin s’ka më: ${it.name.toLowerCase()}.`)); say(tt(`${it.name} added. ${count()} in the box, ${usd(total())}.`, `U shtua: ${it.name}. ${count()} në kuti, ${usd(total())}.`)); if (!reduced) gsap.fromTo('#tote b', { scale: 1.35 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); }
function take(uid) { held = ''; const e = B.box.list.find((q) => q.uid === uid); B.box.remove(uid); renderOrder(); if (e) say(tt(`${e.it.name} is back in the case.`, `U kthye në vitrinë: ${e.it.name}.`)); }
panel.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const { a, id } = b.dataset; if (a === '+') add(id); else if (a === '-') take(B.box.list.findLast((q) => q.it.id === id)?.uid); else { if (a === 'hold') { held = tt(`Ready at ${$('#when').value}. This is a sample site, so nothing was sent and no one is boxing it.`, `Gati në ${$('#when').value}. Ky është një website koncept, ndaj nuk u dërgua asgjë dhe askush nuk po e mbush.`); } else { review = a === 'review'; held = ''; } renderOrder(); panel.scrollTop = 0; } };
$('#tote').onclick = () => { review = count() > 0 && view === 'walk' && at === 'case' ? !review : false; if (view === 'walk' && at === 'case') renderOrder(); else open('walk', 'case'); };
// ---------------------------------------------------------------- go
const on = {
  frame() { if (!B) return; const w = view === 'walk'; const put = [], tight = innerWidth <= 760; for (const pin of pins) { const { el, r } = pin, show = !w && !(r.hide); if (el.hidden !== !show) el.hidden = !show; if (!show) continue; const p = B.project(...r.at); if (tight) { const h = (pin.w ??= el.firstChild.offsetWidth / 2); for (const q of put) if (Math.abs(q.x - p.x) < q.h + h - 4 && Math.abs(q.y - p.y) < 30) p.y = q.y + (p.y < q.y - 12 ? -30 : 30); put.push({ x: p.x, y: p.y, h }); } el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; } },
  move(m) { ex.toggleAttribute('data-moving', m); }, step(s) { ex.dataset.step = s; if (s === 'ready' || s === 'shop') { ready = true; } if (s === 'ready') { pinsIn(); if (view === 'walk') B.go('walk', at, { instant: true }); renderOrder(); } },
  near() { ex.dataset.near = ''; renderOrder(); }, pick(h) { if (h.box) take(h.box); else add(h.id, h.slot); }, hover(h) { const it = h?.id && items.find((i) => i.id === h.id); canvas.title = it ? `${it.name}, ${usd(it.price)}` : h?.box ? tt('Take it back out', 'Nxirreni sërish') : ''; },
};
function pinsIn() { if (!reduced) gsap.fromTo('.pin', { opacity: 0 }, { opacity: 1, duration: .3, stagger: .06 }); }
setTime(S.t); fromHash(false);
(async () => { await Promise.all(['400 20px "Bowlby One"', '600 20px "Onest Variable"'].map((f) => document.fonts.load(f))); const { createBakery } = await import('./stage.js'); B = await createBakery(canvas, S, on); if (view === 'plan') B.go('plan', null, { instant: true }); await B.build(); if (import.meta.env.DEV) window.__bakery = { B, S, add, take, setTime, flip, open }; })().catch((e) => { console.info('3D unavailable', e); ex.dataset.step = 'none'; const s = $('#still'); s.src = '/work/bakery-tex-still.webp'; s.hidden = false; canvas.hidden = true; });
