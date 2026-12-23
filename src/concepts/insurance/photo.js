// The photograph of the house. Two exposures, dry and flooded, are joined leak by leak; the water keeps a slight shimmer. Plain WebGL, no 3D library.
import { HALF, film } from './pose.js';

const W = 34 / 26, U = '/work/insurance-photo-';
const uv = (x, d, z) => { const q = film(x, d, z); return [0.5 + q[0] / HALF / W / 2, 0.5 - q[1] / HALF / 2]; };
// how each leak spreads: from a point, over an ellipse (in units of the picture's width), and where it may show at all
const SPREAD = [
  [[9.6, 2.1, 6.5], 0.1, 0.06], [[8.78, 1.17, 4.9], 0.15, 0.12], [[10.45, 4.3, 0.1], 0.06, 0.05], [[3, 1.6, -3], 0.16, 0.09], [[18.6, 2, -1.1], 0.24, 0.18],
].map(([p, rx, ry]) => [...uv(...p), rx, ry]);
const PIPE = [uv(-5.1, 0, -4.12), uv(3, 0, -4.12)];

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform vec2 size,at;uniform vec4 zone[5],pipe,box;uniform float k,t,on[5],near;uniform sampler2D wet,dry,close;
float S(float a,float b,float x){return smoothstep(a,b,x);}
void main(){
  vec2 px=vec2(v.x,1.-v.y)*size,u=.5+(px-at)/k*vec2(1.,${W.toFixed(5)});
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)discard;
  float w=0.;
  for(int i=0;i<4;i++){vec2 d=(u-zone[i].xy)*vec2(1.,${(1 / W).toFixed(5)})/zone[i].zw;float r=length(d);w=max(w,S(0.,.35,on[i])*(1.-S(on[i]*1.25-.25,on[i]*1.25,r)));}
  float run=clamp(on[3]*2.2,0.,1.);
  if(abs(u.y-mix(pipe.y,pipe.w,(u.x-pipe.x)/(pipe.z-pipe.x)))<.014&&u.x<pipe.z+.01)w=max(w,1.-S(run-.05,run,(u.x-pipe.x)/(pipe.z-pipe.x)));
  if(u.x>.62&&u.y>.5)w=max(w,S(.62,.66,u.x)*S(0.,.12,on[4])*S(1.-on[4]*1.1,1.12-on[4]*1.1,(u.y-.5)/.42));
  vec4 a=texture2D(wet,u);
  float blue=S(.22,.5,a.b-a.r*1.15)*w;
  vec2 q=u;
  if(blue>0.){vec2 g=u*vec2(560.,900.);q+=blue*vec2(sin(g.y+t*2.1+sin(g.x*.7+t)),.5*sin(g.x*.8-t*1.7+g.y*.6))*.00042;a=texture2D(wet,q);}
  vec4 c=mix(texture2D(dry,u),a,w);
  if(near>0.){vec2 n=(q-box.xy)/(box.zw-box.xy);vec2 e=min(n,1.-n);float m=near*S(0.,.05,min(e.x,e.y));if(m>0.){vec4 d=texture2D(close,n);c=mix(c,d,m);}}
  gl_FragColor=c;
}`;

const fetchPic = async (url) => createImageBitmap(await (await fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r; })).blob(), { premultiplyAlpha: 'premultiply' });

export async function createPhoto(canvas, { few }) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL');
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE), pics = Promise.all([fetchPic(`${U}wet${few || max < 4096 ? '-s' : ''}.webp`), fetchPic(`${U}dry.webp`)]);
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(pr, n), L = Object.fromEntries(['size', 'at', 'k', 't', 'on', 'near', 'box', 'zone', 'pipe', 'wet', 'dry', 'close'].map((n) => [n, u(n)]));
  const tex = (unit, img) => {
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    if (!img) return x;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    const g2 = gl.getExtension('EXT_texture_filter_anisotropic'); if (g2) gl.texParameterf(gl.TEXTURE_2D, g2.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    img.close?.(); return x;
  };
  const [wet, dry] = await pics; tex(0, wet); tex(1, dry);
  gl.uniform1i(L.wet, 0); gl.uniform1i(L.dry, 1); gl.uniform1i(L.close, 2);
  gl.uniform4fv(L.zone, SPREAD.flat()); gl.uniform4f(L.pipe, ...PIPE[0], ...PIPE[1]);
  const amount = [0, 0, 0, 0, 0], state = { near: 0 }; let shown = -1, old = null;
  return {
    amount, state,
    // a sharper exposure of one leak, fetched when it is asked for
    async close(i, box) { if (shown === i) return true; const img = await fetchPic(`${U}${i + 1}.webp`); if (old) gl.deleteTexture(old); old = tex(2, img); shown = i; gl.uniform4f(L.box, ...box); return true; },
    draw(f, w, h, dpr, t) {
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(L.size, w, h); gl.uniform2f(L.at, f.x, f.y); gl.uniform1f(L.k, f.k * HALF * W * 2); gl.uniform1f(L.t, t); gl.uniform1fv(L.on, amount); gl.uniform1f(L.near, state.near);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
