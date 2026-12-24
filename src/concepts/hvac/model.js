// What moves in front of the picture of the house: warm breath from the registers and falling snow, with the state both share.
import * as THREE from 'three';

export function uniforms() {
  return { uTime: { value: 0 }, uWarm: { value: 0 }, uFire: { value: 0 }, uIso: { value: 0 }, uSel: { value: 0 }, uFlow: { value: 1 }, uTurn: { value: 0 }, uRoom: { value: new Float32Array(8).fill(1) } };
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
    vertexShader: /* glsl */`attribute vec3 aO; attribute vec4 aD; uniform float uTime,uWarm,uTurn; varying vec2 v; varying float a;
void main(){float t=position.y,on=smoothstep(.0,.12,uWarm-aD.y); v=vec2(position.x,t);
float w=.034*(1.-.45*t),sw=.085*sin(t*8.5-uTime*2.1+aD.w)*(.25+t); vec3 p=aO;
if(aD.x==0.){p.x+=aD.z*.11+sw+position.x*w;p.y+=t*(.72+.12*sin(aD.w))*on;p.z+=.05*aD.z;}
else{p.x+=aD.x*t*.7*on;p.y+=aD.z*.075+sw*.6+position.x*w+t*t*.22;}
a=on*smoothstep(0.,.12,t)*smoothstep(1.,.45,t)*(.62+.38*sin(t*7.-uTime*2.6+aD.w));
if(aO.x<1.)a*=smoothstep(-.17,-.07,uTurn); if(aO.x>10.)a*=1.-smoothstep(.22,.32,uTurn); // a wall comes in front of these two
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
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
