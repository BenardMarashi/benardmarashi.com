import gsap from 'gsap';
import { reduced } from '../stage3d.js';

const NS = 'http://www.w3.org/2000/svg';
// Desktop resting places for the callouts, as fractions of the hero; the leaders follow the model.
const seats = [[0.856, 0.155], [0.856, 0.31], [0.856, 0.465], [0.362, 0.866], [0.856, 0.805]];

export async function hero() {
  const model = document.getElementById('model'), canvas = document.getElementById('house'), leads = document.getElementById('leads');
  const btns = [...document.querySelectorAll('#spots button')], heroEl = document.querySelector('.hero');
  const lines = btns.map(() => { const g = document.createElementNS(NS, 'g'); g.innerHTML = '<path/><circle r="6"/>'; leads.append(g); return { g, p: g.firstChild, c: g.lastChild }; });
  gsap.set([...btns, ...lines.map((l) => l.g)], { autoAlpha: 0 });
  let picked = -1, boxes = [];
  const wide = () => innerWidth > 1100;
  const seat = () => {
    btns.forEach((b, i) => { b.style.left = wide() ? `${seats[i][0] * 100}%` : ''; b.style.top = wide() ? `${seats[i][1] * 100}%` : ''; });
    boxes = btns.map((b) => [b.offsetLeft, b.offsetTop, b.offsetWidth]);
  };
  seat(); addEventListener('resize', seat);
  let house;
  try { house = await build(); } catch { // no WebGL: a still of the same model
    const img = Object.assign(new Image(), { src: '/work/insurance-tex-still.webp', alt: canvas.getAttribute('aria-label'), className: 'still' });
    canvas.replaceWith(img); leads.remove(); gsap.set(btns, { autoAlpha: 1 }); return;
  }
  async function build() { return (await import('./house.js')).createHouse(canvas, {
    onProject(pts) {
      pts.forEach((p, i) => {
        const l = lines[i]; l.c.setAttribute('cx', p.x.toFixed(1)); l.c.setAttribute('cy', p.y.toFixed(1));
        if (!wide()) { l.p.setAttribute('d', ''); return; }
        const [x, y, w] = boxes[i], below = i === 3, tx = below ? x + 60 : x - 10, ty = below ? y : y + 22;
        l.p.setAttribute('d', `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${tx} ${ty}`);
      });
    },
  }); }
  const show = (i) => {
    if (reduced) { gsap.set([btns[i], lines[i].g], { autoAlpha: 1 }); return; }
    const p = lines[i].p; gsap.to(lines[i].g, { autoAlpha: 1, duration: 0.2 });
    gsap.fromTo(p, { strokeDasharray: 700, strokeDashoffset: 700 }, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out', onComplete: () => gsap.set(p, { clearProps: 'strokeDasharray,strokeDashoffset' }) });
    gsap.fromTo(btns[i], { autoAlpha: 0, x: wide() ? 14 : 0 }, { autoAlpha: 1, x: 0, duration: 0.45, delay: 0.12, ease: 'power2.out' });
  };
  if (reduced) canvas.style.opacity = 1;
  house.intro(show);
  btns.forEach((b, i) => b.addEventListener('click', () => {
    picked = picked === i ? -1 : i; btns.forEach((q, j) => { q.setAttribute('aria-pressed', j === picked); q.classList.toggle('on', j === picked); lines[j].g.classList.toggle('dim', picked >= 0 && j !== picked); });
    model.classList.toggle('near', picked >= 0); house.focus(picked);
  }));
  if (!reduced && matchMedia('(hover:hover)').matches) heroEl.addEventListener('pointermove', (e) => house.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1));
  if (!reduced) addEventListener('scroll', () => { if (scrollY < innerHeight * 1.2) house.scroll(Math.min(1, scrollY / innerHeight)); }, { passive: true });
}
