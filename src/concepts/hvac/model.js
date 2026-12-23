// The house is one mesh family with one material. Per vertex it carries roughness and metalness, which room it belongs to,
// which system (1 warm air, 2 return, 3 cold, 4 hot, 5 drain) and how far along that run it sits, baked occlusion,
// and the baked light of the lamps, so each room can be turned up on its own without any extra lights.
import * as THREE from 'three';

export function uniforms() {
  return { uTime: { value: 0 }, uWarm: { value: 0 }, uFire: { value: 0 }, uIso: { value: 0 }, uSel: { value: 0 }, uFlow: { value: 1 }, uRoom: { value: new Float32Array(8).fill(1) } };
}
export function dress(mesh, U, snow) {
  const g = mesh.geometry;
  g.setAttribute('aA', g.attributes.uv); g.setAttribute('aB', g.attributes.uv1); g.setAttribute('aL', g.attributes.color_1);
  for (const k of ['uv', 'uv1', 'color_1']) g.deleteAttribute(k);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', /* glsl */`#include <common>
attribute vec2 aA; attribute vec2 aB; attribute vec4 aL; uniform float uRoom[8];
varying vec3 vRM; varying vec2 vSys; varying vec3 vLit; varying vec3 vW; varying float vIn;`)
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
float tg=floor(aB.x*64.); int room=int(aB.y*8.); float lvl=uRoom[room];
vRM=vec3(aA.y,mod(tg,2.),lvl+(room==7?10.:0.)); vSys=vec2(floor(tg*.5),aA.x); vLit=aL.rgb*aL.rgb*4.; vIn=room==0?1.:room==7?.75:.42; vW=(modelMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
varying vec3 vRM; varying vec2 vSys; varying vec3 vLit; varying vec3 vW; varying float vIn; uniform float uTime,uWarm,uFire,uIso,uSel,uFlow;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', /* glsl */`
float ao=vColor.a, rough_=vRM.x, sys=floor(vSys.x+.5), base7=step(5.,vRM.z), lvl=vRM.z-10.*base7;
float isSys=step(sys,5.5)*step(.5,sys), mine=1.-min(1.,abs(sys-uSel)), off=uIso*(1.-mine*isSys);
float grit=smoothstep(.55,.95,rough_), px=length(fwidth(vW));
float n1=n3(vW*2.1), n2=.5; if(px<.05&&grit>.1)n2=mix(n3(vW*26.),.5,smoothstep(.015,.05,px));
vec3 alb=vColor.rgb*(1.+((n1-.5)*${snow ? '.05' : '.09'}+(n2-.5)*${snow ? '.05' : '.16'})*grit);
// warm air only colours the duct once it has got there
float front=1.; if(sys==1.){front=smoothstep(0.,.03,uWarm-vSys.y); alb=mix(vec3(.16,.21,.27),alb,front);}
alb=mix(alb,dot(alb,vec3(.3,.5,.2))*vec3(.36,.5,.74)*.7,off*.86);
diffuseColor.rgb=alb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough_+(n1-.5)*.1,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRM.y*.75;')
      .replace('#include <emissivemap_fragment>', /* glsl */`
vec3 L=vLit*mix(.7,1.,ao); float g_=dot(L,vec3(.3,.55,.15));
vec3 warmL=mix(g_*vec3(.34,.5,.8),L,smoothstep(.15,.8,lvl))*lvl*(1.-off*.62);
totalEmissiveRadiance+=alb*warmL*1.3*(1.-vRM.y*.55);
if(rough_>.985&&vRM.y<.5){
  float blue=step(vColor.r,vColor.b)*base7;
  float fl=uFire*(.82+.3*n3(vec3(vW.x*9.,vW.y*7.-uTime*5.,uTime*1.3)));
  totalEmissiveRadiance+=vColor.rgb*mix(1.5*lvl*(1.-off*.6),1.9*fl*(1.-off*.4),blue);
}
if(isSys>.5){
  float rate=sys==1.||sys==2.?.42:sys==5.?.3:.7, wl=sys<2.5?1.5:.95, ph=fract(vSys.y*24./wl-uTime*rate);
  float pulse=smoothstep(.0,.55,ph)*smoothstep(1.,.72,ph)*uFlow*front;
  totalEmissiveRadiance+=vColor.rgb*(pulse*mix(.26,.75,uIso*mine)+uIso*mine*.42)*(1.-off);
  if(sys==1.)totalEmissiveRadiance+=vec3(1.,.42,.12)*exp(-pow((uWarm-vSys.y-.02)*30.,2.))*1.3*step(uWarm,.98);
}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.5,1.,smoothstep(0.,.6,ao))*(1.-off*.35)*vIn;reflectedLight.indirectDiffuse*=mix(1.,vIn,.6);');
  };
  mesh.material = m; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
}
// a clear winter night: deep blue overhead, paler at the horizon, one soft bright patch for highlights on metal and glaze
export function nightEnvironment(renderer) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#2c4a7c'); g.addColorStop(.42, '#5f8cc0'); g.addColorStop(.52, '#9dbbd8'); g.addColorStop(.58, '#4a5b78'); g.addColorStop(1, '#26304a');
  x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  for (const [a, b, r, col] of [[130, 70, 60, '255,255,255'], [330, 100, 46, '255,214,150'], [420, 60, 50, '200,225,255']]) { const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(${col},.95)`); q.addColorStop(1, `rgba(${col},0)`); x.fillStyle = q; x.fillRect(0, 0, 512, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
  const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); return e;
}
// warm breath rising from each register: [x, y, z, direction (0 up, -1 left, 1 right), reach along the run]
export function breath(spots, U) {
  const n = 22, per = 4, P = [], I = [];
  for (let i = 0; i <= n; i++) P.push(-1, i / n, 0, 1, i / n, 0);
  for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const o = [], d = []; spots.forEach(([x, y, z, k, s], i) => { for (let j = 0; j < per; j++) { o.push(x, y, z); d.push(k, s, j - (per - 1) / 2, i * 1.7 + j * 2.1); } });
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(o), 3)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(d), 4)); g.instanceCount = spots.length * per;
  const m = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec3 aO; attribute vec4 aD; uniform float uTime,uWarm; varying vec2 v; varying float a;
void main(){float t=position.y,on=smoothstep(.0,.12,uWarm-aD.y); v=vec2(position.x,t);
float w=.034*(1.-.45*t),sw=.085*sin(t*8.5-uTime*2.1+aD.w)*(.25+t); vec3 p=aO;
if(aD.x==0.){p.x+=aD.z*.11+sw+position.x*w;p.y+=t*(.72+.12*sin(aD.w))*on;p.z+=.05*aD.z;}
else{p.x+=aD.x*t*.7*on;p.y+=aD.z*.075+sw*.6+position.x*w+t*t*.22;}
a=on*smoothstep(0.,.12,t)*smoothstep(1.,.45,t)*(.62+.38*sin(t*7.-uTime*2.6+aD.w));
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: /* glsl */`varying vec2 v; varying float a; uniform float uIso,uSel; void main(){float k=a*smoothstep(1.,.35,abs(v.x))*(1.-uIso*step(.5,abs(uSel-1.))); if(k<.004)discard; gl_FragColor=vec4(mix(vec3(1.,.07,.015),vec3(1.,.30,.09),v.y),k*.95);
#include <colorspace_fragment>
}`,
  });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 3; return q;
}
export function snowfall(n, U, px) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n * 2);
  let q = 9; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { p[i * 3] = -22 + rnd() * 48; p[i * 3 + 1] = rnd() * 15; p[i * 3 + 2] = -12 + rnd() * 25; r[i * 2] = rnd(); r[i * 2 + 1] = rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uPx: px }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`attribute vec2 aR; uniform float uTime,uPx; varying float a;
void main(){vec3 p=position; p.y=mod(p.y-uTime*(.42+aR.x*.5),14.)+.15; p.x+=sin(uTime*(.3+aR.y*.5)+aR.x*40.)*.45; p.z+=cos(uTime*.4+aR.y*30.)*.25;
bool in_=p.x>-.5&&p.x<11.3&&p.z>-.6&&p.z<5.35&&p.y<9.2; bool behind=p.z<-.5&&p.y<9.&&p.x+.2*p.z>-.6&&p.x+.2*p.z<11.4; bool front=p.x>-.6&&p.x<11.4&&p.z>5.&&aR.y>.3;
a=(in_||front||behind)?0.:(.4+.55*aR.y)*smoothstep(.15,.8,p.y)*smoothstep(14.,12.5,p.y);
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize=(1.4+aR.x*aR.x*3.6)*uPx*30./gl_Position.w*1.; if(a==0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying float a; void main(){float d=length(gl_PointCoord-.5); gl_FragColor=vec4(.95,.98,1.,a*smoothstep(.5,.12,d));}`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; return o;
}
export async function unpack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url);
  return URL.createObjectURL(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).blob());
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
