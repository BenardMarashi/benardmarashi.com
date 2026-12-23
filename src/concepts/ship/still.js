// The opening picture: the ship at sea, rendered in advance from exactly the resting camera. It lies over the live 3D scene,
// steps aside the moment somebody turns her, and comes back when she is at rest again. The decks light up on it through masks.
import { DECKS } from './data.js';
const tallQ = matchMedia('(max-aspect-ratio: 1/1)');
export const isTall = () => tallQ.matches;
// one focal length for picture and camera, in pixels (the same numbers are in style.css under .still)
export const focal = (w, h) => (isTall() ? w * 3.358 : Math.min(h, w / 1.5) * 1.6354);

export function makeStill(stage, reduced) {
  const img = stage.querySelector('.still'), glows = {}; let up = true, at = 0;
  const ok = () => img.complete && img.naturalWidth > 0;
  function lights() {
    if (glows[4]) return;
    for (const n of Object.keys(DECKS)) { const g = document.createElement('i'); g.className = 'glowing'; g.style.setProperty('--w', `url(/work/ship-photo-mask-${n}.webp)`); g.style.setProperty('--t', `url(/work/ship-photo-mask-${n}-m.webp)`); img.parentNode.after(g); glows[n] = g; }
  }
  return {
    lights,
    // true once nothing of the live scene can be seen through the picture
    get covers() { return up && ok() && performance.now() - at > (reduced ? 0 : 1000); },
    show(want) { const on = want && ok(); if (on === up) return; up = on; at = performance.now(); stage.classList.toggle('turning', !on); },
    hot(n) { for (const k in glows) glows[k].classList.toggle('on', +k === n); },
  };
}
