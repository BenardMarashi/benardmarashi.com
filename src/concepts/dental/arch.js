// The dental arch as an object: 8 crowns and their mirror images on one gum, with per-tooth state.
import { Color, Group, MeshPhysicalMaterial, Vector3 } from 'three';

// Width along the arch and depth towards the cheek, in model units (1 = 10 mm). Index 0 = tooth 9.
const SIZE = [[.86, .74], [.67, .65], [.78, .82], [.71, .92], [.69, .93], [1.05, 1.15], [1, 1.15], [.88, 1.06]];

function porcelain(uniforms, env) {
  const m = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.055, ior: 1.6, specularIntensity: 1, envMap: env, envMapIntensity: 0.92 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vL; uniform float uInk, uPit, uHot;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float onTop = smoothstep(.30, .46, vL.z);
      vec2 q = vL.xy - vec2(-.045, .035);
      float wob = ns(vL.xy * 9.) - .5;
      float pit = uPit * onTop * smoothstep(.135, .045, length(q * vec2(.85, 1.15)) + wob * .07);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.032, .010, .005), pit);
      float ang = (atan(q.x, q.y) + PI) / (2. * PI);
      float ring = 1. - smoothstep(.026, .036, abs(length(q) - .285 - wob * .025));
      float ink = onTop * ring * step(ang, uInk) * step(.001, uInk);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .035, .68), ink);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .8, pit);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // enamel lets a little light through where it is thin and turned away
      float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.6);
      totalEmissiveRadiance += diffuseColor.rgb * (vec3(.17, .10, .085) * (1. - ink) + rim * vec3(.16, .085, .08));
      totalEmissiveRadiance += uHot * vec3(.03, .05, .55) * (rim * 1.3 + .06);`);
  };
  m.customProgramCacheKey = () => 'porcelain';
  return m;
}

export function buildArch(gltf, { gum = '#ffffff', gumRough = 0.42, env = null } = {}) {
  const pivot = new Group(), model = new Group(), left = new Group(), right = new Group();
  model.position.set(0, 2.55, 0); // turn about the middle of the arch
  right.scale.x = -1;
  model.add(left, right); pivot.add(model);
  const teeth = [];
  const src = gltf.scene;
  src.updateMatrixWorld(true);
  const gm = src.getObjectByName('Gum').clone();
  gm.material = new MeshPhysicalMaterial({ vertexColors: true, color: new Color(gum), roughness: gumRough, clearcoat: 0.8, clearcoatRoughness: 0.2, envMap: env, envMapIntensity: 0.8, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new Color('#ff9db0') });
  gm.castShadow = gm.receiveShadow = true;
  model.add(gm);
  for (let i = 0; i < 8; i++) for (const side of [1, -1]) {
    const mesh = src.getObjectByName(`T${9 + i}`).clone();
    const u = { uInk: { value: 0 }, uPit: { value: 0 }, uHot: { value: 0 } };
    mesh.material = porcelain(u, env);
    mesh.castShadow = mesh.receiveShadow = true;
    (side > 0 ? left : right).add(mesh);
    const no = side > 0 ? 9 + i : 8 - i, [w, d] = SIZE[i];
    if (no === 14) u.uPit.value = 1;
    const out = new Vector3(0, 1, 0).applyQuaternion(mesh.quaternion).multiply(new Vector3(side, 1, 1));
    const at = mesh.position.clone(); at.x *= side;
    teeth[no] = { no, mesh, u, w, d, out, at, z: mesh.position.z, hot: 0, want: 0 };
  }
  return { pivot, model, teeth };
}
