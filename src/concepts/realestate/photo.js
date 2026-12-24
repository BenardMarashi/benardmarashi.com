// The street as rendered pictures: evening with the lamps on, the same without them, and separate layers for the sign, the boxes and the van.
// Everything was taken from one camera 116 m away, so moving a layer in metres looks right. One shader puts them together.
import gsap from 'gsap';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PX = 28.8, EL = (8 * Math.PI) / 180, DIST = 14.4 / Math.tan((7 * Math.PI) / 180), C = Math.cos(EL), S = Math.sin(EL);
// metres in the picture round the aim point, from a place in the street: x along it, y away from us, z up
const at = (x, y, z) => { const h = z - 11.4336, k = DIST / (DIST + y * C - h * S); return [x * k, (h * C + y * S) * k]; };
// left, bottom, right, top of every picture
const BOX = { lit: [-33.3, -14.4, 33.3, 5], unlit: [-33.3, -14.4, 33.3, 5], raw: [-6.6, -14.4, -1.2, 5], sign: [-18.6, -13.4, -12.5, -6.4], boxes: [11, -13.4, 17, -8.4], van: [12.2, -14.4, 27.5, -6.4] };
const FAR = [[46, [[-8, 0], [-8, 16], [-4, 16], [-4, 17.5], [-1.6, 17.5], [-1.6, 19], [0.2, 19], [0.2, 21], [0.9, 21.6], [2.42, 28], [2.42, 29.4], [1.9, 29.4], [1.9, 29.56], [2.42, 29.56], [2.42, 30.4], [2.58, 30.4], [2.58, 29.56], [3.1, 29.56], [3.1, 29.4], [2.58, 29.4], [2.58, 28], [4.1, 21.6], [4.8, 21], [4.8, 19], [6.6, 19], [6.6, 16.6], [9.2, 16.6], [9.2, 22], [10, 22], [10, 16.6], [11, 16.6], [11, 18], [14, 18], [14, 0]]],
  [52, [[-60, 0], [-60, 17], [-44, 17], [-44, 20], [-40, 20], [-40, 15], [-30, 15], [-30, 19.5], [-28.8, 19.5], [-28.8, 15], [-18, 15], [-18, 18.6], [-13, 18.6], [-13, 16], [22, 17], [22, 20.4], [27, 20.4], [27, 16], [36, 16], [36, 22], [37.2, 22], [37.2, 16], [60, 16], [60, 0]]]];
const LAMPS = [-27, -10.9, 5.35, 21.6].map((x) => at(x, -3.7, 4.3)), WHEELS = [14.6, 19.75].map((x) => at(x, -7.67, 0.33));

const FRAG = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform sampler2D tLit, tUnlit, tRaw, tSign, tBoxes, tVan, tFar; uniform vec4 bLit, bRaw, bSign, bBoxes, bVan, bFar; uniform vec2 far; uniform float lit, paint, halo, signUp, box, van, bob, shift; uniform vec2 lamps[4], wheels[2]; uniform bool still;
float px;
vec4 over( vec4 a, vec4 b ){ return b + a * ( 1. - b.a ); }
vec2 uvOf( vec4 b, vec2 q ){ vec2 u = ( q - b.xy ) / ( b.zw - b.xy ); return vec2( u.x, 1. - u.y ); }
vec4 tex( sampler2D t, vec4 b, vec2 q ){ vec2 u = uvOf( b, q ), e = step( vec2( 0. ), u ) * step( u, vec2( 1. ) ); return textureLod( t, u, max( 0., log2( px / ( b.z - b.x ) * float( textureSize( t, 0 ).x ) ) - .35 ) ) * e.x * e.y; }
void main(){
  px = length( dFdx( p ) );
  vec4 c = tex( tFar, bFar, p - far ), s = tex( tLit, bLit, p );
  if( !still ){
    float edge = lit * 70. - 35., on = smoothstep( 1.6, -1.6, p.x - edge ); if( on < 1. ) s = mix( tex( tUnlit, bLit, p ), s, on );
    // the painters work their way down; below their brush the brick is still bare
    if( paint < 1. && p.x > bRaw.x && p.x < bRaw.z ){ float y = mix( .3, -5.2, paint ) + .16 * sin( p.x * 2.1 ) + .09 * sin( p.x * 9. ) + .05 * sin( p.x * 23. + p.y * 3. ); vec4 l = tex( tLit, bLit, p ), r = tex( tRaw, bRaw, p ); s.rgb = mix( s.rgb * clamp( ( r.rgb + .004 ) / ( l.rgb + .004 ), 0., 4. ), s.rgb, smoothstep( y - .04, y + .04, p.y ) ); }
  }
  c = over( c, s );
  float ground = ${at(-17.35, -2.6, 0)[1].toFixed(3)}; vec4 g = tex( tSign, bSign, p + vec2( 0., 4. * ( 1. - signUp ) ) ); c = over( c, signUp >= 1. ? g : g * step( ground, p.y ) * smoothstep( 0., .1, signUp ) );
  c = over( c, tex( tBoxes, bBoxes, p - vec2( 0., 1.5 * ( 1. - box ) ) ) * smoothstep( 0., .25, box ) );
  vec2 q = p - vec2( van + shift, 0. ), w = q; float inW = 0.;
  for( int i = 0; i < 2; i++ ){ vec2 d = q - wheels[ i ]; float k = 1. - smoothstep( .49, .53, length( d ) ); if( k > 0. && abs( van ) > .001 ){ float a = van / .53, x = cos( a ), y = sin( a ); w = wheels[ i ] + mat2( x, y, -y, x ) * d; inW = k; } }
  vec4 v = tex( tVan, bVan, q - vec2( 0., q.y > -11.9 ? bob : 0. ) ); if( inW > 0. ) v = mix( v, tex( tVan, bVan, w ), inW ); c = over( c, v );
  for( int i = 0; i < 4; i++ ){ float d = length( p - lamps[ i ] ); c.rgb += vec3( 1., .74, .42 ) * halo * ( .34 * exp( -d * d * 3.2 ) + .10 * exp( -d * d * .7 ) ) * ( 1. - c.rgb ); }
  o = c;
}`;

export async function createStreet(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, '#version 300 es\nuniform vec4 view; out vec2 p; void main(){ vec2 q = vec2( ( gl_VertexID << 1 ) & 2, gl_VertexID & 2 ) * 2. - 1.; p = view.xy + q * view.zw; gl_Position = vec4( q, 0., 1. ); }')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const loc = {}, u = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(pr, n))), names = ['lit', 'unlit', 'raw', 'sign', 'boxes', 'van', 'far'], cap = (n) => n[0].toUpperCase() + n.slice(1);
  let W = 1, H = 1, high = PX, cx = 0, dpr = 1; const measure = () => { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || 1; const phone = W <= 900; high = phone ? Math.max(17.2, (15.5 * H) / W) : Math.min(PX, (64 * H) / W); cx = phone ? 14 : 0; dpr = Math.min(devicePixelRatio || 1, phone ? 2.5 : 2); }; measure();
  const small = (H * dpr) / high < 26 && gl.getParameter(gl.MAX_TEXTURE_SIZE) > 0;
  const set = (n, im) => { const i = names.indexOf(n); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((w) => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)); gl.uniform1i(u('t' + cap(n)), i); };
  const load = async (n) => { const r = await fetch(`/work/realestate-photo-${n}${small ? '-s' : ''}.webp`); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply' }); };
  const need = reduced ? ['lit', 'sign', 'boxes', 'van'] : ['lit', 'sign', 'boxes', 'van', 'unlit', 'raw'], got = await Promise.all(need.map(load)); need.forEach((n, i) => { set(n, got[i]); got[i].close(); });
  // the skyline, a tone darker than the air
  const bf = [-48, -4.6, 48, 16], fc = document.createElement('canvas'); fc.width = 2048; fc.height = 440; const g = fc.getContext('2d'); g.fillStyle = '#E8ADA1'; for (const [y, P] of FAR.slice().reverse()) { g.beginPath(); P.forEach(([x, z]) => { const [a, b] = at(x, y, z); g.lineTo(((a - bf[0]) / (bf[2] - bf[0])) * 2048, (1 - (b - bf[1]) / (bf[3] - bf[1])) * 440); }); g.fill(); } set('far', fc);
  for (const n of names) if (n === 'far') gl.uniform4f(u('bFar'), ...bf); else if (n !== 'unlit') gl.uniform4f(u('b' + cap(n)), ...BOX[n]);
  gl.uniform2fv(u('lamps'), LAMPS.flat()); gl.uniform2fv(u('wheels'), WHEELS.flat()); if (reduced) gl.uniform1i(u('still'), 1);

  const st = { van: 0, bob: 0, sign: 1, box: 1, x: 0, zoom: 1, lit: 1, paint: 1, halo: 1 }, ptr = { x: 0, sx: 0 }, pan = { x: 0, v: 0, on: false }; let scroll = 0, raf = 0, last = 0, seen = true, moving = false, ready = false;
  function draw() {
    const w = Math.round(W * dpr), h = Math.round(H * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const hh = high / st.zoom / 2, X = cx + st.x + pan.x; gl.uniform4f(u('view'), X, (high * (W <= 900 ? 0.385 : 0.397) / st.zoom - 11.4336) * C, (hh * W) / H, hh);
    gl.uniform2f(u('far'), X * 0.28 - ptr.sx * 1.5, -scroll * 1.6); gl.uniform1f(u('shift'), ptr.sx * 0.28);
    for (const [n, v] of [['lit', st.lit], ['paint', st.paint], ['halo', st.halo], ['signUp', st.sign], ['box', st.box], ['van', st.van * 1.069], ['bob', st.bob]]) gl.uniform1f(u(n), v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(t) {
    raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 4); if (!pan.on) { pan.x = clamp(pan.x + pan.v * dt, -lim() - cx, right()); pan.v *= Math.exp(-dt * 4.5); }
    draw(); if (moving || pan.on || Math.abs(ptr.x - ptr.sx) > 0.002 || Math.abs(pan.v) > 0.02) wake(); else last = 0;
  }
  const wake = () => { if (!raf && seen && ready) raf = requestAnimationFrame(tick); };
  const lim = () => Math.max(0, 33 - ((high * W) / H) / 2);
  // on wide screens the tall house stops before it reaches the headline
  const right = () => (W <= 900 ? lim() - cx : Math.min(lim(), 5.2));
  new ResizeObserver(() => { measure(); wake(); }).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => { const im = Object.assign(new Image(), { src: '/work/realestate-tex-still.webp', alt: canvas.getAttribute('aria-label') || '', className: 'still' }); canvas.replaceWith(im); });
  // drag along the street; vertical scrolling is left to the page
  let px = 0, pt = 0;
  canvas.addEventListener('pointerdown', (e) => { pan.on = true; pan.v = 0; px = e.clientX; pt = e.timeStamp; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!pan.on) return; const d = ((px - e.clientX) / H) * high; pan.x = clamp(pan.x + d, -lim() - cx, right()); pan.v = (d / Math.max(8, e.timeStamp - pt)) * 600; px = e.clientX; pt = e.timeStamp; wake(); });
  const up = (e) => { if (reduced || e.timeStamp - pt > 90) pan.v = 0; pan.on = false; wake(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  ready = true;
  return {
    pointer(x) { ptr.x = x; wake(); }, scroll(k) { scroll = k; wake(); },
    intro() {
      if (reduced) { draw(); return; }
      const T = 2.5; Object.assign(st, { van: -56, sign: 0, box: 0, lit: 0, paint: 0, halo: 0 }); moving = true; draw(); wake();
      const tl = gsap.timeline({ onComplete() { moving = false; Object.assign(st, { van: 0, bob: 0, sign: 1, box: 1, lit: 1, paint: 1, halo: 1, zoom: 1, x: 0 }); gl.uniform1i(u('still'), 1); wake(); } });
      tl.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'none' }, 0).fromTo(st, { zoom: 1.05 }, { zoom: 1, duration: T, ease: 'power2.out' }, 0)
        .fromTo(st, { van: -56 }, { van: 0, duration: T, ease: 'power2.out', onUpdate() { st.lit = Math.max(st.lit, Math.min(1, (st.van + 14.6 + 7 + 35) / 70)); } }, 0.1).to(st, { lit: 1, duration: 0.5 }, T)
        .fromTo(st, { sign: 0 }, { sign: 1, duration: 0.6, ease: 'back.out(1.3)' }, 0.62).to(st, { halo: 1, duration: 0.7 }, 1)
        .to(st, { bob: -0.05, duration: 0.12, ease: 'power1.out' }, T - 0.25).to(st, { bob: 0, duration: 0.45, ease: 'elastic.out(1,.4)' }, T - 0.1)
        .fromTo(st, { box: 0 }, { box: 1, duration: 0.5, ease: 'bounce.out' }, T - 0.1).fromTo(st, { paint: 0 }, { paint: 1, duration: 2.2, ease: 'power1.inOut' }, 0.9);
      if (W <= 900) tl.fromTo(st, { x: -29 }, { x: 0, duration: T, ease: 'power2.inOut' }, 0);
    },
  };
}
