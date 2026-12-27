// The photograph of the house. Two exposures, dry and flooded, are joined leak by leak; the water keeps a slight shimmer.
// Turning uses eleven more photographs with a depth map each: every spot is looked up in the two nearest ones. Plain WebGL, no 3D library.
// Rendered by models-src/photo/insurance_photo.py with the same eye as pose.js.
import { DIST, HALF, HOME, STEP, film } from './pose.js';

const W = 34 / 26, U = '/work/insurance-photo-', R = Math.PI / 180, STEPS = 5, BOX = [-18, -15.5, 18, 12.3];
const uv = (x, d, z) => { const q = film(x, d, z); return [0.5 + q[0] / HALF / W / 2, 0.5 - q[1] / HALF / 2]; };
// how each leak spreads: from a point, over an ellipse (in units of the picture's width), and where it may show at all
const SPREAD = [
  [[9.6, 2.1, 6.5], 0.1, 0.06], [[8.78, 1.17, 4.9], 0.15, 0.12], [[10.45, 4.3, 0.1], 0.06, 0.05], [[3, 1.6, -3], 0.16, 0.09], [[18.6, 2, -1.1], 0.24, 0.18],
].map(([p, rx, ry]) => [...uv(...p), rx, ry]);
const PIPE = [uv(-5.1, 0, -4.12), uv(3, 0, -4.12)], n = (v) => v.toFixed(5);

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform vec2 size,at,ts;uniform vec4 zone[5],pipe,box;uniform float k,t,on[5],near,far,turn,mixT,aa,ab;uniform sampler2D wet,dry,close,la,lb,ma,mb;
const float ce=${n(Math.cos(HOME.el * R))},se=${n(Math.sin(HOME.el * R))},L=${n(DIST)},A0=${n(HOME.az * R)};
const vec4 bx=vec4(${BOX.map((q) => q.toFixed(1)).join(',')});
float S(float a,float b,float x){return smoothstep(a,b,x);}
float cobalt(vec3 c){return S(.36,.62,c.b-c.r*1.1);}
vec2 sway(vec2 g){return vec2(sin(g.y+t*2.1+sin(g.x*.7+t)),.5*sin(g.x*.8-t*1.7+g.y*.6));}
vec4 rest(vec2 px){
  vec2 u=.5+(px-at)/k*vec2(1.,${n(W)});
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);
  float w=0.;
  for(int i=0;i<4;i++){vec2 d=(u-zone[i].xy)*vec2(1.,${n(1 / W)})/zone[i].zw;float r=length(d);w=max(w,S(0.,.35,on[i])*(1.-S(on[i]*1.25-.25,on[i]*1.25,r)));}
  float run=clamp(on[3]*2.2,0.,1.);
  if(abs(u.y-mix(pipe.y,pipe.w,(u.x-pipe.x)/(pipe.z-pipe.x)))<.014&&u.x<pipe.z+.01)w=max(w,1.-S(run-.05,run,(u.x-pipe.x)/(pipe.z-pipe.x)));
  if(u.x>.62&&u.y>.5)w=max(w,S(.62,.66,u.x)*S(0.,.12,on[4])*S(1.-on[4]*1.1,1.12-on[4]*1.1,(u.y-.5)/.42));
  vec4 a=texture2D(wet,u);
  float blue=cobalt(a.rgb)*w;vec2 q=u;
  if(blue>0.){q+=blue*sway(u*vec2(560.,428.))*.00042;a=texture2D(wet,q);}
  vec4 c=w<1.?mix(texture2D(dry,u),a,w):a;
  if(near>0.){vec2 g=(q-box.xy)/(box.zw-box.xy);vec2 e=min(g,1.-g);float m=near*S(0.,.05,min(e.x,e.y));if(m>0.)c=mix(c,texture2D(close,g),m);}
  return c;
}
float depth(sampler2D m,vec2 u){return 60.+34.*texture2D(m,(floor(u*ts)+.5)/ts).r;}
vec3 eye(float a){return vec3(sin(a)*ce,-cos(a)*ce,se);}
vec2 look(vec3 P,float a,out float w){float s=sin(a),c=cos(a);w=L-dot(P,vec3(s*ce,-c*ce,se));vec2 q=vec2(P.x*c+P.y*s,dot(P,vec3(-s*se,c*se,ce)))*L/w;q=(q-bx.xy)/(bx.zw-bx.xy);return vec2(q.x,1.-q.y);}
// Walk along the line of sight until it meets the surface that picture recorded. Where it passes behind something nearer, carry on: that spot is
// hidden there, and the other picture has to say. z is the depth found (0 = not seen), rim marks colour mixed with a nearer edge.
vec4 taken(sampler2D l,sampler2D m,float a,vec3 E,vec3 d,out float z,out float rim){
  float w=61.,ws,dS;vec2 q;z=0.;rim=0.;
  for(int i=0;i<44;i++){q=look(E+d*w,a,ws);dS=depth(m,q);if(ws>=dS&&ws-dS<1.15){z=w;break;}w+=.78;}
  if(z<=0.)return vec4(0.);
  for(int i=0;i<4;i++){float o=ws-dS;if(abs(o)>1.6)break;w-=o;q=look(E+d*w,a,ws);dS=depth(m,q);}
  z=w;vec2 e=1.5/ts;float nr=min(min(depth(m,q+vec2(e.x,0.)),depth(m,q-vec2(e.x,0.))),min(depth(m,q+vec2(0.,e.y)),depth(m,q-vec2(0.,e.y))));rim=step(.8,dS-nr);
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec4(0.);
  vec4 c=texture2D(l,q);float b=cobalt(c.rgb);if(b>0.)c=texture2D(l,q+b*sway(q*vec2(590.,455.))*.0004);return c;
}
vec4 turned(vec2 px){
  vec2 m=(px-at)*${n(34)}/k*vec2(1.,-1.);float b=A0+turn,s=sin(b),c=cos(b);vec3 D=eye(b),d=(-D*L+vec3(c,s,0.)*m.x+vec3(-s*se,c*se,ce)*m.y)/L,E=D*L;float za,zb,ra,rb;
  if(mixT<=0.){vec2 q=(m-bx.xy)/(bx.zw-bx.xy);q.y=1.-q.y;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec4(0.);vec4 o=texture2D(la,q);float u=cobalt(o.rgb);return u>0.?texture2D(la,q+u*sway(q*vec2(590.,455.))*.0004):o;}
  vec4 A=taken(la,ma,aa,E,d,za,ra),B=taken(lb,mb,ab,E,d,zb,rb);
  if(za<=0.)return B;if(zb<=0.)return A;
  if(ra!=rb)return ra>.5?B:A;
  if(abs(za-zb)<1.)return mix(A,B,mixT);
  return za<zb?A:B;
}
void main(){
  vec2 px=vec2(v.x,1.-v.y)*size;vec4 c=vec4(0.);
  if(far<1.)c=rest(px)*(1.-far);
  if(far>0.)c+=turned(px)*far;
  gl_FragColor=c;
}`;

const fetchPic = async (name, map) => { const r = await fetch(`${U}${name}.webp`); if (!r.ok) throw new Error(name); return createImageBitmap(await r.blob(), { premultiplyAlpha: map ? 'none' : 'premultiply', colorSpaceConversion: map ? 'none' : 'default' }); };

export async function createPhoto(canvas, { few }) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL');
  const s = few || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 ? '-s' : '', pics = Promise.all([fetchPic(`wet${s}`), fetchPic('dry')]);
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const L = {}; for (const q of ['size', 'at', 'ts', 'k', 't', 'on', 'near', 'far', 'turn', 'mixT', 'aa', 'ab', 'box', 'zone', 'pipe', 'wet', 'dry', 'close', 'la', 'lb', 'ma', 'mb']) L[q] = gl.getUniformLocation(pr, q);
  const bind = (unit, x) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); };
  const tex = (img, map) => {
    const x = gl.createTexture(), f = map ? gl.NEAREST : gl.LINEAR; bind(7, x);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !map); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, map ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
    if (map) gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    img.close?.(); return x;
  };
  const [wet, dry] = await pics; bind(0, tex(wet)); bind(1, tex(dry)); bind(2, null);
  ['wet', 'dry', 'close', 'la', 'lb', 'ma', 'mb'].forEach((q, i) => gl.uniform1i(L[q], i));
  gl.uniform4fv(L.zone, SPREAD.flat()); gl.uniform4f(L.pipe, ...PIPE[0], ...PIPE[1]);
  const amount = [0, 0, 0, 0, 0], state = { near: 0 }; let shown = -1, old = null;
  const set = []; let asked = null, lo = 0, hi = 0; const has = (i) => set[i + STEPS];
  return {
    amount, state,
    // a sharper exposure of one leak, fetched when it is asked for
    async close(i, box) { if (shown === i) return true; if (i !== 2 && i !== 3) return false; /* only these two have a close-up */ const img = await fetchPic(`${i + 1}`); if (old) gl.deleteTexture(old); bind(2, old = tex(img)); shown = i; gl.uniform4f(L.box, ...box); return true; },
    /** Fetches the turned pictures, nearest first; `on` runs whenever the house may turn further. */
    reach(on) {
      return asked ??= (async () => {
        const get = async (i) => {
          try { const [a, b] = await Promise.all([fetchPic(`turn-${i + STEPS}${s}`), fetchPic(`depth-${i + STEPS}`, true)]); gl.uniform2f(L.ts, b.width, b.height); set[i + STEPS] = [tex(a), tex(b, true)]; } catch { return; }
          while (has(hi + 1)) hi++; while (has(lo - 1)) lo--; if (has(0)) on();
        };
        await get(0); const order = []; for (let i = 1; i <= STEPS; i++) order.push(i, -i);
        await Promise.all([0, 1, 2].map(async () => { while (order.length) await get(order.shift()); })); if (!has(0)) asked = null;
      })();
    },
    get range() { return has(0) ? [lo * STEP, hi * STEP] : [0, 0]; },
    draw(f, w, h, dpr, t, turn) {
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const far = has(0) ? Math.min(1, Math.abs(turn) / 0.012) : 0; gl.uniform1f(L.far, far);
      if (far) {
        let q = Math.max(lo, Math.min(hi, turn / STEP)); if (Math.abs(q - Math.round(q)) < 0.004) q = Math.round(q);
        const i = Math.floor(q), j = has(i + 1) ? i + 1 : i, a = has(i), b = has(j); // on a photographed angle only that picture shows
        bind(3, a[0]); bind(4, b[0]); bind(5, a[1]); bind(6, b[1]); gl.uniform1f(L.turn, turn); gl.uniform1f(L.mixT, q - i); gl.uniform1f(L.aa, HOME.az * R + i * STEP); gl.uniform1f(L.ab, HOME.az * R + j * STEP);
      }
      gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(L.size, w, h); gl.uniform2f(L.at, f.x, f.y); gl.uniform1f(L.k, f.k * HALF * W * 2); gl.uniform1f(L.t, t); gl.uniform1fv(L.on, amount); gl.uniform1f(L.near, state.near);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
