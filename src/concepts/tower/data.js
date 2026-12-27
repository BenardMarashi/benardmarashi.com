// The building: 42 levels, 99 homes on levels 4 to 42.
import { sq, num, t as tt } from '../lang.js';
export const PLATE = [24, 16], CORE = [6, 5.4];
export const PITCH = 3.5, PENT_PITCH = 4;
export const LOW = 4, MID = 16, TOP = 40, LAST = 42;
export const baseY = (n) => (n <= 1 ? 0.4 : n === 2 ? 7.4 : n < TOP ? 11.2 + (n - 3) * PITCH : 11.2 + (TOP - 3) * PITCH + (n - TOP) * PENT_PITCH);
export const ROOF = baseY(LAST + 1);

const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const TYPES = {
  one: { beds: 1, title: tt('One bedroom', 'Një dhomë gjumi'), plural: tt('One bedroom', 'Një dhomë gjumi'), baths: 1, inside: 78, outside: 12 },
  three: { beds: 3, title: tt('Three bedrooms', 'Tri dhoma gjumi'), plural: tt('Three bedrooms', 'Tri dhoma gjumi'), baths: 2, inside: 158, outside: 14 },
  pent: { beds: 2, title: 'Penthouse', plural: 'Penthouse', baths: 2, inside: 203, outside: 174 },
};
export const FINISHES = [
  { id: 'river', name: tt('River', 'Lumi'), note: tt('oiled oak, deep green joinery', 'lis i vajosur, mobilie jeshile e thellë'), set: {} },
  { id: 'foundry', name: tt('Foundry', 'Fonderia'), note: tt('smoked floors, walnut, charcoal joinery', 'dysheme e tymosur, arrë, mobilie gri e errët'), set: { floor: '#b8a08c', oak: '#a07a5c', lacquer: '#55575a', sofa: '#c9bfb0', accent: '#8a3f35', accent2: '#5c6b4e', front: '#d8d2c8', leather: '#6b4530', rug: '#d9cfc0' } },
  { id: 'chalk', name: tt('Chalk', 'Shkumësi'), note: tt('pale ash floors, white joinery, blue cloth', 'dysheme frashëri e çelët, mobilie e bardhë, pëlhurë blu'), set: { floor: '#fff3e2', walnut: '#ffd2a4', lacquer: '#dfe3df', sofa: '#e7e4dd', accent: '#5b7f9c', accent2: '#c08a3e', throw: '#7f9bab', leather: '#c08a5c', clay: '#cfc4b4' } },
];
const FACE4 = sq ? ['Juglindje', 'Jugperëndim', 'Veriperëndim', 'Verilindje'] : ['South-east', 'South-west', 'North-west', 'North-east'], FACE2 = sq ? ['Lindje, jug dhe veri', 'Perëndim, jug dhe veri'] : ['East, south and north', 'West, south and north'];
export const HOMES = [];
for (let n = LOW; n <= LAST; n++) {
  const type = n < MID ? 'one' : n < TOP ? 'three' : 'pent', count = type === 'one' ? 4 : type === 'three' ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const h = hash(n * 7 + i * 3.3), open = type === 'pent' ? n !== 41 : h > 0.72, held = !open && h > 0.6 && type !== 'pent';
    const base = type === 'one' ? 415000 + (n - LOW) * 7500 : type === 'three' ? 1085000 + (n - MID) * 21500 : 3150000 + (n - TOP) * 240000;
    HOMES.push({
      id: `${n}${count > 1 ? 'abcd'[i] : ''}`, floor: n, i, type,
      // mirrored about the core so that every corner gets its own version of the plan
      mx: type === 'pent' ? 1 : type === 'one' ? [1, -1, -1, 1][i] : [1, -1][i], mz: type === 'one' ? [1, 1, -1, -1][i] : 1,
      face: type === 'pent' ? tt('All four sides', 'Të katër anët') : type === 'one' ? FACE4[i] : FACE2[i],
      status: open ? 'available' : held ? 'reserved' : 'sold', price: base + (type === 'one' && i < 2 ? 22000 : 0),
      finish: type === 'pent' ? 2 : (n + i) % 3,
    });
  }
}
export const byId = Object.fromEntries(HOMES.map((h) => [h.id, h]));
export const onFloor = (n) => HOMES.filter((h) => h.floor === n);
export const bestOn = (n) => onFloor(n).find((h) => h.status === 'available') || onFloor(n)[0];
export const code = (h) => h.id.toUpperCase();
export const sqft = (m2) => num(Math.round((m2 * 10.7639) / 5) * 5);
export const money = (v) => '$' + num(v);
export const WORD = sq ? { available: 'E lirë', reserved: 'E rezervuar', sold: 'E shitur' } : { available: 'Available', reserved: 'Reserved', sold: 'Sold' };
