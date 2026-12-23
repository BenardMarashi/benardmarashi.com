import { floors, map, night, quote, racks } from './sections.js';

const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const drawn = () => import('./drawn.js').then((m) => m.default());
if (gl) import('./yard.js').then((m) => m.default()).catch((e) => { console.error(e); return drawn(); }); else drawn();

// The trailer, the map and the quote sentence all describe the same load.
const q = quote((c) => m.go(c), (n) => f.set(n));
const f = floors((n) => q.count(n)), m = map((c) => q.to(c));
night(); racks();
