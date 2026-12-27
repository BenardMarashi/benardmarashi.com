import { sq, t as tt } from '../lang.js';
const NS = 'http://www.w3.org/2000/svg', INK = '#12191c', TODAY = 31;
const MONTHS = sq ? ['Mar', 'Pri', 'Maj', 'Qer', 'Korr', 'Gush', 'Sht', 'Tet', 'Nën', 'Dhj', 'Jan', 'Shk', 'Mar', 'Pri', 'Maj', 'Qer', 'Korr', 'Gush'] : ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
const TASKS = [[tt('Permits and buyout', 'Lejet dhe kontratat'), 0, 9, 'd'], [tt('Excavation and footings', 'Gërmimi dhe themelet'), 7, 16, 'd'], [tt('Steel fabrication', 'Prodhimi i çelikut'), 4, 18, 'd'], [tt('Steel erection', 'Montimi i çelikut'), 18, 26, 'd'], [tt('Slabs on deck', 'Soletat'), 22, 33, 'c'], [tt('Curtain wall', 'Fasada prej xhami'), 29, 42, 'c'], [tt('Set rooftop air handlers', 'Klimat e çatisë'), 34, 36, 'c'], [tt('Roofing', 'Mbulimi i çatisë'), 33, 42, 'c'], [tt('Ductwork and piping', 'Kanalet dhe tubat'), 28, 46, 's'], [tt('Drywall and ceilings', 'Muret dhe tavanet'), 38, 54, 's'], [tt('Finishes and casework', 'Punimet e fundit'), 48, 62, 'c'], [tt('Commissioning, handover', 'Kolaudimi, dorëzimi'), 60, 68, 'c']];
// What a late delivery does. With the plan, the east roof closes first and drywall starts on level 2, which absorbs four weeks.
export function effect(late, plan) {
  const slip = plan ? Math.max(0, late - 4) : late;
  return { slip, rows: TASKS.map(([n, a, b, k], i) => i === 6 ? [n, a + late, b + late, k] : i === 7 ? [n, a, b + (plan ? slip : late), k] : i === 9 ? [n, a + slip, b + slip, k] : i >= 10 ? [n, a + slip, b + slip, k] : [n, a, b, k]) };
}
export function gantt(svg) {
  let W = 0, wide = true, L = 0, pw = 1, top = 46, rh = 38, now = TODAY, state = effect(2, true).rows.map((r) => [...r]), late = 2, goal = state, raf = 0;
  const X = (w) => L + w * pw;
  const e = (t, a, s) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (s != null) n.textContent = s; svg.append(n); return n; };
  let bars = [], line, tag, ghost, note, shade;
  function lay() {
    W = svg.clientWidth || 1000; wide = W > 620; rh = wide ? 38 : 50; L = wide ? 214 : 14; pw = (W - L - (wide ? 10 : 14)) / 76; const Hh = top + rh * 12 + 6;
    svg.innerHTML = ''; svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`); svg.style.height = Hh + 'px';
    shade = e('rect', { x: L, y: 0, height: Hh, fill: '#e8ecea' });
    MONTHS.forEach((m, i) => { const x = X(i * 4.33); if (x > W - 20) return; e('path', { d: `M${x} 0V${Hh}`, stroke: '#12191c1c' }); if (wide || i % 3 === 0) e('text', { x: x + (wide ? 7 : 5), y: 28, 'font-size': 14, fill: '#51626a' }, m); });
    e('path', { d: `M0 ${top}H${W}`, stroke: '#12191c33' }); e('rect', { x: 0, y: top + 6 * rh, width: W, height: rh, fill: '#e8451c22' });
    bars = TASKS.map(([t], i) => {
      const y = top + i * rh; e('path', { d: `M0 ${y + rh}H${W}`, stroke: '#12191c14' });
      const by = wide ? y + 11 : y + 27, name = { x: wide ? 24 : 14, y: wide ? y + 24 : y + 19, 'font-size': wide ? 15 : 14.5, 'font-weight': i === 6 ? 750 : 500, fill: INK, ...(wide ? {} : { 'paint-order': 'stroke', stroke: i === 6 ? '#f5dcd5' : '#f1f4f3', 'stroke-width': 4 }) };
      const plan = e('rect', { y: by, height: 16 }), done = e('rect', { y: by, height: 16, fill: INK }); return { plan, done, by, name, t };
    });
    ghost = e('rect', { y: bars[6].by, height: 16, width: 2 * pw, x: X(34), fill: 'none', stroke: INK, 'stroke-dasharray': '3 3' });
    note = e('text', { y: bars[6].by + 13, 'font-size': 14, 'font-weight': 650, fill: INK });
    line = e('path', { stroke: INK, 'stroke-width': 2 });
    tag = e('g', {}); const r = e('rect', { x: -31, y: 0, width: 62, height: 25, fill: INK }), t = e('text', { x: 0, y: 17, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 650, fill: '#fff' }, tt('Today', 'Sot')); tag.append(r, t);
    if (wide) svg.append(line, tag); else svg.insertBefore(line, svg.children[1]); bars.forEach((b) => e('text', b.name, b.t)); svg.append(tag);
    draw();
  }
  function draw() {
    const Hh = top + rh * 12 + 6;
    state.forEach(([, a, b, k], i) => { const { plan, done } = bars[i], d = Math.min(b, Math.max(a, now)); plan.setAttribute('x', X(a)); plan.setAttribute('width', (b - a) * pw); plan.setAttribute('fill', k === 's' ? '#a9bcc2' : k === 'd' ? '#c9603f' : '#e8451c'); done.setAttribute('x', X(a)); done.setAttribute('width', Math.max(0, d - a) * pw); });
    shade.setAttribute('width', now * pw); line.setAttribute('d', `M${X(now)} ${top}V${Hh}`); tag.setAttribute('transform', `translate(${X(now)} ${wide ? top + 11.18 * rh : 12})`);
    ghost.style.opacity = late ? 1 : 0; note.textContent = late ? tt(`${late} week${late > 1 ? 's' : ''} late`, `${late} javë vonesë`) : tt('On time', 'Në kohë');
    note.setAttribute('x', X(state[6][2]) + 10);
  }
  function step() {
    raf = 0; let more = false; state.forEach((r, i) => { for (const j of [1, 2]) { const d = goal[i][j] - r[j]; r[j] += d * .2; if (Math.abs(d) > .02) more = true; else r[j] = goal[i][j]; } }); draw(); if (more) raf = requestAnimationFrame(step);
  }
  new ResizeObserver(() => { if (svg.clientWidth !== W) lay(); }).observe(svg); lay();
  return { set(l, plan, instant) { late = l; const r = effect(l, plan); goal = r.rows; if (instant) { state = goal.map((x) => [...x]); draw(); } else if (!raf) raf = requestAnimationFrame(step); return r; }, week(w) { now = w; draw(); } };
}
