// What is baked, when it comes out, and where everything stands. Hours are decimals on a 24 h clock; metres in the building (x right, y in, z up).
import { sq, t as tt } from '../lang.js';
export const OPEN = 5.5, CLOSE = 15, FIRST = 2.5, LAST = 17;
export const items = [
  { id: 'croissant', name: 'Butter croissant', price: 3.75, cells: [2, 1], bakes: [[5, 20], [7.5, 12], [10.25, 10]], slots: 20, sold: 38, note: 'Three folds, 27 layers' },
  { id: 'bun', name: 'Morning bun', price: 4.25, cells: [1, 1], bakes: [[5.5, 24], [8.25, 16]], slots: 24, sold: 40, note: 'Cinnamon and orange sugar' },
  { id: 'kringle', name: 'Cherry kringle', price: 4.5, cells: [1, 1], bakes: [[6, 15], [9.5, 10]], slots: 15, sold: 22, note: 'Door County cherries' },
  { id: 'cruller', name: 'French cruller', price: 3.25, cells: [1, 1], bakes: [[4.75, 15], [7, 15]], slots: 15, sold: 30, note: 'Fried at a quarter to five' },
  { id: 'cookie', name: 'Brown butter cookie', price: 2.75, cells: [1, 1], bakes: [[6.75, 20], [12.5, 18]], slots: 20, sold: 34, note: 'Chocolate, flake salt' },
  { id: 'pie', name: 'Cherry hand pie', price: 4.75, cells: [2, 1], bakes: [[7, 12], [11.5, 8]], slots: 12, sold: 18, note: 'Best while still too hot' },
  { id: 'roll', name: 'Hard roll', price: 1.1, cells: [1, 1], bakes: [[4.25, 28], [6.5, 28], [10.75, 20]], slots: 28, sold: 70, note: 'Made for ham sandwiches' },
  { id: 'loaf', name: 'Country loaf', price: 9.5, bag: true, bakes: [[5.25, 18], [9.75, 9]], slots: 18, sold: 17, note: 'Two pounds, 20 hours of rising' },
];
// the printed signs in the 3D room match the rendered pictures, which are in English: they use en
const SQ = { croissant: ['Croissant me gjalpë', 'Tri palosje, 27 shtresa'], bun: ['Rrotull mëngjesi', 'Kanellë dhe sheqer portokalli'], kringle: ['Kringle me vishnje', 'Vishnje nga Door County'], cruller: ['Cruller francez', 'Skuqet në pesë pa një çerek'], cookie: ['Biskotë me gjalpë të karamelizuar', 'Çokollatë, kripë në flokë'], pie: ['Pite dore me vishnje', 'Më e mira kur ende përvëlon'], roll: ['Simite e fortë', 'E bërë për sanduiç me proshutë'], loaf: ['Bukë fshati', 'Dy paund, 20 orë ardhje'] };
for (const i of items) { i.en = i.name; if (sq) [i.name, i.note] = SQ[i.id]; }
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * (1.55 - .55 * x));
/** How many are on the shelf at time t: everything baked so far, minus what has been sold since opening. */
export function stock(it, t) {
  if (t < FIRST + 1) return 0;
  let made = 0; for (const [h, n] of it.bakes) if (t >= h) made += n;
  const sold = Math.min(made, it.sold * ease((t - OPEN) / (CLOSE - OPEN)));
  return t > CLOSE + .75 ? 0 : Math.max(0, Math.min(it.slots, Math.round(made - sold)));
}
export const nextBake = (it, t) => it.bakes.find(([h]) => h > t)?.[0];
/** What the deck ovens do: [name, in, out, item]. */
export const ovenPlan = [
  ['Hard rolls', 3.92, 4.25, 'roll', 0], ['Croissants', 4.67, 5, 'croissant', 1], ['Morning buns', 5.08, 5.5, 'bun', 2], ['Country loaves', 4.5, 5.25, 'loaf', 0], ['Kringle', 5.58, 6, 'kringle', 1], ['Hard rolls', 6.17, 6.5, 'roll', 2],
  ['Croissants', 7.17, 7.5, 'croissant', 1], ['Morning buns', 7.83, 8.25, 'bun', 2], ['Cookies', 6.55, 6.75, 'cookie', 1], ['Hand pies', 6.55, 7, 'pie', 2], ['Country loaves', 9, 9.75, 'loaf', 0], ['Kringle', 9.08, 9.5, 'kringle', 1], ['Croissants', 9.92, 10.25, 'croissant', 1], ['Hard rolls', 10.42, 10.75, 'roll', 2], ['Hand pies', 11.05, 11.5, 'pie', 1], ['Cookies', 12.3, 12.5, 'cookie', 1],
];
if (sq) { const P = { roll: 'Simitet e forta', croissant: 'Croissant-ët', bun: 'Rrotullat e mëngjesit', loaf: 'Bukët e fshatit', kringle: 'Kringle', cookie: 'Biskotat', pie: 'Pitet e dorës' }; for (const o of ovenPlan) o[0] = P[o[3]]; }
export const rooms = [
  { id: 'street', name: tt('The street', 'Rruga'), at: [4.75, -2.25, 1.3], text: tt('Awning out by nine, chalkboard by the door.', 'Tenda hapet deri në nëntë, dërrasa te dera.') },
  { id: 'shop', name: tt('Shop counter', 'Banaku'), at: [7.5, 2.2, 1.55], text: tt('The case, the bread wall, and whoever is on the register.', 'Vitrina, muri i bukës dhe kush është në arkë.') },
  { id: 'case', name: tt('Pastry case', 'Vitrina'), at: [7.05, 2.7, 1.5], text: tt('Pick a pastry and it goes in your box.', 'Zgjidhni një ëmbëlsirë dhe futet në kutinë tuaj.'), order: true, hide: true },
  { id: 'seating', name: tt('Window tables', 'Tavolinat'), at: [2.0, 2.2, 1.2], text: tt('Eleven seats. Nobody will ask you to leave.', 'Njëmbëdhjetë vende. Askush s’do t’ju thotë të ikni.') },
  { id: 'ovens', name: tt('Deck ovens', 'Furrat'), at: [4.4, 8.1, 2.3], text: tt('Three stone decks at 460 degrees. Turn them on and a batch goes in.', 'Tri kate guri në 460 °F. Ndizini dhe futet një furrë me brumë.') },
  { id: 'bench', name: tt('Pastry bench', 'Banku i brumit'), at: [7.4, 6.2, 1.15], text: tt('Marble for butter, maple for bread.', 'Mermer për gjalpin, panjë për bukën.') },
  { id: 'proof', name: tt('Proofing room', 'Dhoma e ardhjes'), at: [11.1, 7.4, 1.9], text: tt('Kept at 78 degrees and damp, so dough can take its time.', 'Mbahet në 78 °F dhe me lagështi, që brumi të vijë me nge.') },
  { id: 'flour', name: tt('Flour store', 'Mielli'), at: [11.1, 2.0, 1.4], text: tt('Wisconsin wheat, and a stone mill for the rye.', 'Grurë nga Wisconsin dhe një mulli guri për thekrën.') },
];
// where you stand, what you look at, and the lens (vertical degrees)
export const views = {
  street: { p: [3.4, -4.7, 1.55], l: [5.55, 1.4, 1.5], f: 50 }, shop: { p: [5.0, .75, 1.55], l: [7.75, 4.1, 1.08], f: 50 }, case: { p: [8.14, .98, 1.78], l: [8.14, 3.0, .84], f: 50 },
  seating: { p: [5.35, 3.75, 1.52], l: [1.3, 1.35, .82], f: 50 }, ovens: { p: [6.05, 5.45, 1.55], l: [3.95, 8.4, 1.05], f: 50 }, bench: { p: [5.3, 7.55, 1.6], l: [7.75, 5.9, .82], f: 46 },
  proof: { p: [9.85, 6.05, 1.55], l: [11.75, 8.8, 1.05], f: 54 }, flour: { p: [9.95, 3.72, 1.58], l: [11.75, 1.35, .72], f: 58 },
};
// doorways and clear floor between them, so a walk never crosses a wall or a bench
export const nodes = { street: [3.4, -4.7], pave: [5.55, -1.2], door: [5.55, .4], shop: [5.0, .75], case: [8.14, 1.0], floor: [5.35, 1.7], seating: [5.35, 3.75], gate: [5.05, 4.7], back: [5.35, 5.3], ovens: [6.05, 5.45], aisle: [5.55, 7.25], bench: [5.3, 7.55], cross: [8.6, 7.1], pdoor: [9.3, 6.9], proof: [9.85, 6.05], inner: [11.6, 5.4], fdoor: [11.9, 4.1], flour: [9.95, 3.72], fin: [11.3, 3.7] };
export const links = [['street', 'pave'], ['pave', 'door'], ['door', 'shop'], ['door', 'floor'], ['shop', 'floor'], ['shop', 'case'], ['floor', 'case'], ['floor', 'seating'], ['seating', 'gate'], ['gate', 'back'], ['back', 'ovens'], ['ovens', 'aisle'], ['back', 'aisle'], ['aisle', 'bench'], ['aisle', 'cross'], ['cross', 'pdoor'], ['pdoor', 'proof'], ['proof', 'inner'], ['inner', 'fdoor'], ['fdoor', 'fin'], ['fin', 'flour']];
export const clock = (t, short) => { const m = Math.round(t * 60), h = Math.floor(m / 60) % 24, q = m % 60; if (sq) return `${h}:${String(q).padStart(2, '0')}`; return `${(h + 11) % 12 + 1}${short && !q ? '' : ':' + String(q).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const usd = (n) => '$' + (sq ? n.toFixed(2).replace('.', ',') : n.toFixed(2));
