import { HOMES, LAST, LOW, TYPES, FINISHES, WORD, bestOn, byId, code, money, onFloor, sqft } from './data.js';
import { t as tt } from '../lang.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const glide = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const root = $('.q'), ex = $('.ex');

// ---------------------------------------------------------------- shared state
const first = HOMES.find((h) => h.floor >= 27 && h.i === 0 && h.status === 'available');
export const S = { state: 'tower', floor: first.floor, home: first, room: null, eve: true };
const listeners = [];
export const bus = { on: (f) => listeners.push(f), emit: (k, v) => listeners.forEach((f) => f(k, v)) };
let plan = null;

function card() {
  const h = S.home, t = TYPES[h.type];
  $('[data-num]').textContent = h.floor; $('[data-letter]').textContent = h.id.replace(/\d+/, '').toUpperCase();
  const room = S.room && plan?.rooms.find((r) => r.id === S.room);
  $('[data-title]').textContent = room ? room.label : t.title;
  $('[data-sub]').textContent = room ? room.m2 ? sqft(room.m2) + tt(' sq ft', ' këmbë katrore') : tt(`${sqft(t.outside)} sq ft outside`, `${sqft(t.outside)} këmbë katrore jashtë`) : tt(`${sqft(t.inside)} sq ft, ${h.face.toLowerCase()}`, `${sqft(t.inside)} këmbë katrore, ${h.face.toLowerCase()}`);
  const st = $('[data-status]'); st.dataset.s = h.status; st.textContent = WORD[h.status] + (h.status === 'available' ? `, ${money(h.price)}` : '');
  $('[data-open-label]').textContent = tt(`Open ${code(h)}`, `Hapni ${code(h)}`);
  $('[data-back]').textContent = S.state === 'room' ? tt('Whole home', 'E gjithë shtëpia') : tt('Back to the tower', 'Kthehuni te kulla');
  $('[data-up]').disabled = h.floor >= LAST; $('[data-down]').disabled = h.floor <= LOW;
  const s = $('[data-sides]'), l = onFloor(h.floor); s.replaceChildren(...(l.length < 2 ? [] : l.map((o) => Object.assign(document.createElement('button'), { type: 'button', textContent: code(o), onclick: () => pick(o) })))); $$('button', s).forEach((b, i) => { b.setAttribute('aria-pressed', l[i] === h); b.dataset.s = l[i].status; b.setAttribute('aria-label', `${code(l[i])}, ${l[i].face}, ${WORD[l[i].status]}`); });
  $$('.ruler li').forEach((li) => { const n = +li.dataset.n; li.classList.toggle('on', n === h.floor); li.classList.toggle('near', Math.abs(n - h.floor) < 2); });
  const r = $('[data-ruler]'); r.setAttribute('aria-valuenow', h.floor); r.setAttribute('aria-valuetext', tt(`Floor ${h.floor}, ${t.title}, ${l.filter((o) => o.status === 'available').length || 'none'} available`, `Kati ${h.floor}, ${t.title}, ${l.filter((o) => o.status === 'available').length || 'asnjë'} e lirë`));
}
export function pick(h, quiet) { if (S.state === 'tower') { S.home = h; S.floor = h.floor; card(); bus.emit('hover', h); } else if (h !== S.home) go(h.id + (S.room && byId[h.id].type === S.home.type ? '/' + S.room : '')); }
function floorTo(n) { n = Math.max(LOW, Math.min(LAST, n)); const same = onFloor(n)[S.home.i]; pick(same || bestOn(n)); }

// ---------------------------------------------------------------- the address decides what is open
export function go(hash) { if (location.hash.slice(1) === hash) return route(); if (hash) location.hash = hash; else { history.pushState(null, '', location.pathname + location.search); route(); } }
async function route() {
  const [id, room] = location.hash.slice(1).toLowerCase().split('/'); if (id && !byId[id]) return;
  const was = { ...S }; S.home = byId[id] || S.home; S.floor = S.home.floor; S.room = room || null; S.state = !id ? 'tower' : room ? 'room' : 'home'; root.dataset.state = S.state;
  if (id) { const { getPlan } = await homeMod(); plan = await getPlan(S.home.type); if (room && !plan.rooms.some((r) => r.id === room)) { S.room = null; S.state = root.dataset.state = 'home'; } drawPlan(); }
  $('[data-plan]').hidden = $('[data-rooms]').hidden = !id; card(); fillPick(); bus.emit('route', was);
}
const homeMod = () => import('./home.js');
addEventListener('hashchange', route);

function drawPlan() {
  const p = plan, s = $('.plan svg'), h = S.home, xs = [...p.outline, ...p.terr.flat()].map((q) => q[0]), ys = [...p.outline, ...p.terr.flat()].map((q) => q[1]), a = Math.min(...xs) - 0.2, b = Math.max(...xs) + 0.2, c = Math.min(...ys) - 0.2, d = Math.max(...ys) + 0.2;
  const vb = [h.mx > 0 ? a : -b, h.mz > 0 ? c : -d, b - a, d - c]; s.setAttribute('viewBox', vb.join(' '));
  const poly = (q) => 'M' + q.map((v) => v.join(' ')).join('L') + 'Z', box = (r) => `M${r[0]} ${r[1]}H${r[2]}V${r[3]}H${r[0]}Z`;
  s.innerHTML = `<g transform="scale(${h.mx} ${h.mz})">${p.terr.map((t) => `<path class="t" d="${poly(t)}"/>`).join('')}${p.rooms.map((r) => `<path class="r" data-r="${r.id}" d="${r.id === 'terrace' ? p.terr.map(poly).join('') : r.poly && !p.rooms.some((o) => !o.poly && o.id !== 'terrace' && r.id === 'living') ? poly(r.poly) : box(r.box)}"/>`).join('')}<path class="f" d="${p.foot.filter((f) => f.k !== 'rug').map((f) => poly(f.p)).join('')}"/>${p.solid.map((q) => `<path class="w" d="${box(q)}"/>`).join('')}${p.ops.map((o) => `<path class="o" ${o.k === 'door' || o.k === 'open' || o.k === 'lift' ? 'style="stroke:#10305c;stroke-width:.3"' : ''} d="${o.ax === 'x' ? `M${o.p} ${o.a}V${o.b}` : `M${o.a} ${o.p}H${o.b}`}"/>`).join('')}<g class="me" hidden><path class="cone" d="M0 0L-1.5 -2.6A3 3 0 0 1 1.5 -2.6Z"/><circle class="eye" r=".34"/></g></g>`;
  $$('.r', s).forEach((e) => { e.classList.toggle('on', e.dataset.r === S.room); e.onclick = () => go(`${S.home.id}/${e.dataset.r}`); });
  const ul = $('.rooms ul'); if (ul.dataset.t !== p.name) { ul.dataset.t = p.name; ul.replaceChildren(...p.rooms.map((r) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = r.label; b.dataset.r = r.id; b.onclick = () => go(`${S.home.id}/${r.id}`); li.append(b); return li; })); }
  $$('button', ul).forEach((b) => { const on = b.dataset.r === S.room; b.toggleAttribute('aria-current', on); if (on) { b.setAttribute('aria-current', 'true'); const u = ul; if (u.scrollWidth > u.clientWidth) u.scrollTo({ left: b.offsetLeft - 60, behavior: glide() }); } });
}
/** called by the explorer while looking around; x and y are home coordinates */
export function eye(x, y, dx, dy, show) { const m = $('.plan .me'); if (!m) return; m.toggleAttribute('hidden', !show); m.style.display = show ? '' : 'none'; if (show) m.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((Math.atan2(dx, -dy) * 180) / Math.PI).toFixed(1)})`); }
export const say = (t) => { const e = $('[data-step]'); e.textContent = t || ''; e.classList.toggle('on', !!t); };

// ---------------------------------------------------------------- controls
$('.ruler ol').innerHTML = Array.from({ length: LAST - LOW + 1 }, (_, i) => { const n = LOW + i; return `<li data-n="${n}" class="${onFloor(n).some((h) => h.status === 'available') ? 'free' : ''}"><span>${(n % 5 === 0 && n > 5) || n === LOW || n === LAST ? n : ''}</span></li>`; }).join('');
const ruler = $('[data-ruler]'), num = () => $$('.ruler li').forEach((li) => { const n = +li.dataset.n, on = n === S.floor; $('span', li).textContent = on || (n % 5 === 0 && n > 5) || n === LOW || n === LAST ? n : ''; });
bus.on((k) => { if (k === 'hover' || k === 'route') num(); });
const fromY = (e) => { const r = ruler.getBoundingClientRect(); floorTo(LOW + Math.floor((1 - (e.clientY - r.top) / r.height) * (LAST - LOW + 1))); };
ruler.addEventListener('pointerdown', (e) => { ruler.setPointerCapture(e.pointerId); fromY(e); }); ruler.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || ruler.hasPointerCapture(e.pointerId)) fromY(e); }); ruler.addEventListener('click', (e) => { if (e.pointerType === 'mouse') go(S.home.id); });
$('[data-open]').onclick = () => go(S.home.id); $('[data-up]').onclick = () => floorTo(S.floor + 1); $('[data-down]').onclick = () => floorTo(S.floor - 1);
const back = () => go(S.state === 'room' ? S.home.id : ''); $('[data-back]').onclick = back; $('[data-home]').onclick = (e) => { e.preventDefault(); go(''); scrollTo({ top: 0, behavior: glide() }); };
$$('.bar nav a, [data-ask]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); $(a.getAttribute('href')).scrollIntoView({ behavior: glide() }); }));
$$('[data-light-to]').forEach((b) => (b.onclick = () => setLight(b.dataset.lightTo === 'eve')));
function setLight(v) { S.eve = v; root.dataset.light = v ? 'eve' : 'day'; $$('[data-light-to]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.lightTo === 'eve') === v)); bus.emit('light', v); }
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !(ex.contains(e.target) || e.target === document.body) || scrollY > innerHeight * 0.6) return;
  const rooms = plan?.rooms.map((r) => r.id) || [], i = rooms.indexOf(S.room), k = e.key; let used = true;
  if (k === 'ArrowUp') floorTo(S.floor + 1); else if (k === 'ArrowDown') floorTo(S.floor - 1); else if (k === 'PageUp') floorTo(S.floor + 5); else if (k === 'PageDown') floorTo(S.floor - 5);
  else if (k === 'Escape' && S.state !== 'tower') back(); else if (k === 'Enter' && S.state === 'tower' && !e.target.closest('button,a')) go(S.home.id);
  else if ((k === 'ArrowRight' || k === 'ArrowLeft') && S.state === 'tower') { const l = onFloor(S.floor); pick(l[(S.home.i + (k === 'ArrowRight' ? 1 : l.length - 1)) % l.length]); }
  else if (k === 'ArrowRight' && e.shiftKey && S.room) bus.emit('turn', -1); else if (k === 'ArrowLeft' && e.shiftKey && S.room) bus.emit('turn', 1);
  else if (k === 'ArrowRight') go(`${S.home.id}/${rooms[(i + 1) % rooms.length]}`); else if (k === 'ArrowLeft') go(`${S.home.id}/${rooms[(i - 1 + rooms.length) % rooms.length]}`); else used = false;
  if (used) e.preventDefault();
});

// ---------------------------------------------------------------- list, building, form
const rows = $('[data-rows]'), filters = $('[data-filters]'); let all = false, minis = {};
function list() {
  const f = Object.fromEntries(new FormData(filters)); let l = HOMES.filter((h) => h.status === 'available' && (f.type === 'all' || h.type === f.type) && (f.face === 'all' || h.type !== 'one' || (f.face === 's' ? h.mz > 0 : h.mz < 0)));
  l.sort({ up: (a, b) => a.floor - b.floor, down: (a, b) => b.floor - a.floor, price: (a, b) => a.price - b.price }[f.sort]); const n = l.length, cut = all ? n : 8;
  $('[data-count]').textContent = n === 1 ? tt('1 home', '1 shtëpi') : `${n} ${tt('homes', 'shtëpi')}`; $('[data-more]').hidden = n <= cut; $('[data-more]').textContent = `${tt('Show the other', 'Shfaqni edhe')} ${n - cut}`;
  rows.replaceChildren(...l.slice(0, cut).map((h) => { const t = TYPES[h.type], tr = document.createElement('tr'); tr.innerHTML = `<td>${code(h)}</td><td>${minis[h.type] ? `<svg class="mini" viewBox="${minis[h.type].vb}" aria-hidden="true"><g transform="translate(${minis[h.type].cx} ${minis[h.type].cy}) scale(${h.mx} ${h.mz}) translate(${-minis[h.type].cx} ${-minis[h.type].cy})">${minis[h.type].d}</g></svg>` : ''}${t.title}</td><td>${sqft(t.inside)} ${tt('sq ft', 'këmbë²')}</td><td>${h.face}</td><td>${FINISHES[h.finish].name}</td><td>${money(h.price)}</td><td><button type="button" aria-label="${tt('Open', 'Hapni')} ${code(h)}">${tt('Open', 'Hapni')}</button></td>`; tr.onclick = () => { scrollTo({ top: 0, behavior: glide() }); go(h.id); ex.focus({ preventScroll: true }); }; return tr; }));
  if (!n) rows.innerHTML = `<tr><td class="none" colspan="7" style="font:inherit">${tt('Nothing free that matches. Try another size.', 'Asgjë e lirë që përputhet. Provoni një madhësi tjetër.')}</td></tr>`;
}
filters.addEventListener('change', list); filters.addEventListener('submit', (e) => e.preventDefault()); $('[data-more]').onclick = () => { all = true; list(); }; list();
$$('[data-show]').forEach((b) => (b.onclick = () => { if (S.state !== 'tower') go(''); pick(bestOn(+b.dataset.show)); scrollTo({ top: 0, behavior: glide() }); }));
const pk = $('[data-pick]'); pk.innerHTML = HOMES.filter((h) => h.status === 'available').map((h) => `<option value="${h.id}">${code(h)}, ${TYPES[h.type].title.toLowerCase()}, ${money(h.price)}</option>`).join('');
function fillPick() { if (S.home.status === 'available') pk.value = S.home.id; }
$('[data-visit]').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target, bad = [f.name, f.email].filter((i) => { const b = !i.value.trim() || !i.checkValidity(); i.setAttribute('aria-invalid', b); return b; }); if (bad.length) { bad[0].focus(); $('[data-say]').textContent = bad[0] === f.name ? tt('Please tell us your name.', 'Ju lutemi, na tregoni emrin.') : tt('That email address does not look complete.', 'Adresa e email-it nuk duket e plotë.'); return; } $('[data-say]').textContent = tt(`Thank you, ${f.name.value.trim().split(' ')[0]}. We would write back about ${pk.value.toUpperCase()} on ${new FormData(f).get('when')}. This is a sample site, so nothing was sent.`, `Faleminderit, ${f.name.value.trim().split(' ')[0]}. Do t’ju shkruanim për ${pk.value.toUpperCase()}, ${{ 'weekday mornings': 'mëngjeseve gjatë javës', 'after work': 'pas punës', Saturdays: 'të shtunave' }[new FormData(f).get('when')]}. Ky është një website koncept, ndaj nuk u dërgua asgjë.`); });
new IntersectionObserver(async ([e], o) => { if (!e.isIntersecting) return; o.disconnect(); const { getPlan } = await homeMod(); for (const t of Object.keys(TYPES)) { const p = await getPlan(t).catch(() => null); if (!p) continue; const q = [...p.outline, ...p.terr.flat()], x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y); minis[t] = { vb: [a - 0.2, c - 0.2, b - a + 0.4, d - c + 0.4].join(' '), cx: (a + b) / 2, cy: (c + d) / 2, d: `<path d="${p.solid.map((s) => `M${s[0]} ${s[1]}H${s[2]}V${s[3]}H${s[0]}Z`).join('')}"/>${p.terr.map((v) => `<path class="out" d="M${v.map((z) => z.join(' ')).join('L')}Z"/>`).join('')}` }; } list(); }, { rootMargin: '600px' }).observe($('#homes'));

card(); num();
const boot = route();
import('./explorer.js').then(async (m) => { await boot; return m.start({ S, bus, go, pick, eye, say }); }).catch((e) => { console.warn(e); ex.classList.add('flat'); say(''); const still = () => { ex.style.backgroundImage = `url(/work/tower-tex-still-${S.state === 'tower' ? 'tower' : S.home.type}-${S.eve ? 'eve' : 'day'}.webp)`; }; bus.on(still); still(); });
