// One material for the whole site model. Every piece carries, per vertex: when it is built (birth), when it is
// taken away again (death), which way it arrives, its roughness and metalness, and baked ambient occlusion.
import * as THREE from 'three';

export function dress(mesh, { glass = false, S, rest = { value: 0 } }) {
  mesh.updateWorldMatrix(true, false); // compressed positions are stored scaled; arrival distances must match
  const u = { uS: S, uRest: rest, uK: { value: 1 / mesh.matrixWorld.getMaxScaleOnAxis() } };
  const g = mesh.geometry;
  g.setAttribute('aA', g.attributes.uv); g.setAttribute('aB', g.attributes.uv1);
  g.deleteAttribute('uv'); g.deleteAttribute('uv1');
  mesh.material = glass ? glassMat(u) : solidMat(u);
  mesh.customDepthMaterial = depthMat(u);
  mesh.frustumCulled = false;
  mesh.castShadow = !glass; mesh.receiveShadow = true;
}
const VERT_HEAD = /* glsl */`
attribute vec2 aA; attribute vec2 aB; uniform float uS, uRest, uK; varying float vFade; varying vec2 vRM; varying vec3 vW;
vec3 place(vec3 p){
  float b=aA.x*16., tg=floor(aB.x*64.), death=floor(tg*.5)*.5; int code=int(aB.y*8.);
  float k=b<=.001?1.:clamp((uS-b)/.42,0.,1.); if(uS>=b)k=mix(k,1.,uRest); float e=1.-pow(1.-k,3.);
  float out_=death>15.?0.:clamp((uS-death)/.4,0.,1.);
  vFade=min(k*2.5,1.)*(1.-out_); vRM=vec2(aA.y,mod(tg,2.));
  float d=((1.-e)+out_*out_*.6)*uK;
  if(code==0)p.y+=4.5*d; else if(code==1)p.x+=3.5*d; else if(code==2)p.x-=3.5*d; else if(code==3)p.z-=3.5*d; else if(code==4)p.z+=3.5*d; else if(code==5)p.y-=3.*d; else if(code==6)p.y+=.35*d;
  if(vFade<=0.)p=vec3(0.,-60.*uK,0.);
  return p;
}`;
const FADE = /* glsl */`
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const NOISE = /* glsl */`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function vertex(s, S) {
  Object.assign(s.uniforms, S);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
    .replace('#include <begin_vertex>', 'vec3 transformed=place(position); vW=(modelMatrix*vec4(transformed,1.)).xyz;');
}
function solidMat(S) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    vertex(s, S);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFade; varying vec2 vRM; varying vec3 vW;' + FADE + NOISE)
      .replace('#include <color_fragment>', /* glsl */`
        if(vFade<.999&&ign(gl_FragCoord.xy)>vFade)discard;
        float ao=vColor.a, rough_=vRM.x, grit=smoothstep(.55,.95,rough_);
        float px=length(fwidth(vW)), n1=n3(vW*.55)*.6+n3(vW*2.3)*.4, n2=mix(n3(vW*11.),.5,smoothstep(.03,.12,px));
        diffuseColor.rgb=vColor.rgb*(1.+((n1-.5)*.26+(n2-.5)*.22)*grit)*(1.+(n1-.5)*.07);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough_+(n1-.5)*.16,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRM.y*.85;')
      .replace('#include <emissivemap_fragment>', 'if(rough_>.985&&vRM.y<.5)totalEmissiveRadiance+=vColor.rgb*2.2;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=mix(ao,1.,.25);reflectedLight.directDiffuse*=mix(.62,1.,smoothstep(0.,.55,ao));');
  };
  return m;
}
function glassMat(S) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: false, color: 0x1d3a44, roughness: .06, metalness: 0, transparent: true, opacity: .74, envMapIntensity: 1.5, depthWrite: true });
  m.onBeforeCompile = (s) => {
    vertex(s, S);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFade; varying vec2 vRM; varying vec3 vW;' + FADE)
      .replace('#include <color_fragment>', 'if(vFade<.999&&ign(gl_FragCoord.xy)>vFade)discard;')
      // Fresnel: more reflection and less see-through at a glancing angle, plus a floor so it reads as coated glass
      .replace('#include <opaque_fragment>', `
        vec3 rv=reflect(-normalize(vViewPosition),normal); vec3 rw=inverseTransformDirection(rv,viewMatrix);
        float fr=.16+.84*pow(1.-saturate(dot(normalize(vViewPosition),normal)),4.);
        #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
        // seen from above, vertical glass would mirror only the ground; lift the ray so it carries sky and skyline
        outgoingLight+=textureCubeUV(envMap,normalize(vec3(rw.x,abs(rw.y)*.8+.06,rw.z)),.04).rgb*(fr+.3)*1.1;
        #endif
        diffuseColor.a=clamp(opacity+fr*.4,0.,1.);
        #include <opaque_fragment>`);
  };
  return m;
}
function depthMat(S) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    vertex(s, S);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('void main() {', 'void main() { if(vFade<.5)discard;');
  };
  return m;
}
// An overcast-bright sky with a warm horizon and a dark skyline, so glass and galvanised steel have something to reflect.
export function skyEnvironment(renderer) {
  const scene = new THREE.Scene();
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#8fb4c6'); g.addColorStop(.3, '#c3d7de'); g.addColorStop(.47, '#f6f3ea'); g.addColorStop(.5, '#d9d4c6'); g.addColorStop(.53, '#8d8b80'); g.addColorStop(1, '#6d6c64');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  let r = 5; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const cx = rnd() * 1024, cy = 60 + rnd() * 130, w = 60 + rnd() * 120; const q = x.createRadialGradient(cx, cy, 0, cx, cy, w); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.save(); x.translate(0, cy * .65); x.scale(1, .35); x.fillRect(cx - w, cy - w, w * 2, w * 2); x.restore(); }
  for (let i = 0; i < 70; i++) { x.fillStyle = ['#5c6f78', '#74868c', '#4a5b63', '#8b979a'][i % 4]; const w = 10 + rnd() * 26, h = 6 + rnd() ** 2 * 46; x.fillRect(rnd() * 1024, 258 - h, w, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
  const p = new THREE.PMREMGenerator(renderer), e = p.fromScene(scene, 0).texture; p.dispose(); t.dispose();
  return e;
}
export function groundShadow(w, d, opacity) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.filter = 'blur(22px)'; x.fillStyle = '#0d1a20'; x.fillRect(52, 52, 152, 152);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 256 / 152, d * 256 / 152), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -1; return m;
}
/** Models are shipped gzipped inside the .glb name; unpack and hand the loader a local address. */
export async function unpack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url);
  return URL.createObjectURL(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).blob());
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
