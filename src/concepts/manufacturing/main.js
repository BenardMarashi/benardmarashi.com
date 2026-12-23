import inspect from './inspect.js';
import quote from './quote.js';

const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const drawn = (name) => import('./drawn.js').then((m) => m[name]());
const start = (load, name) => (gl ? load().then((m) => m.default()).catch((e) => { console.error(e); return drawn(name); }) : drawn(name));
// Everything below the fold is fetched and built only when it is about to be seen.
const near = (id, go) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); go(); } }, { rootMargin: '600px' }); o.observe(document.getElementById(id)); };

start(() => import('./hero.js'), 'hero');
near('st', () => start(() => import('./stages.js'), 'stages'));
near('rk', () => start(() => import('./rack.js'), 'rack'));
inspect(); quote();
