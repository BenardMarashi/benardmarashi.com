// Metal as a photographer would light it: real tool marks, stretched reflections, long softboxes.
import {
  BackSide, BoxGeometry, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  PMREMGenerator, RedFormat, RepeatWrapping, Scene, SphereGeometry, UnsignedByteType,
} from 'three';

let grain;
function grainTexture() {
  if (grain) return grain;
  const W = 1024, H = 64, d = new Uint8Array(W * H); let seed = 9;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, line = Array.from({ length: W }, rnd);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = 255 * (0.86 * (0.6 * line[x] + 0.4 * line[(x + 1) % W]) + 0.14 * rnd());
  grain = new DataTexture(d, W, H, RedFormat, UnsignedByteType);
  grain.wrapS = grain.wrapT = RepeatWrapping; grain.minFilter = LinearMipmapLinearFilter; grain.magFilter = LinearFilter; grain.generateMipmaps = true; grain.anisotropy = 8; grain.needsUpdate = true;
  return grain;
}

const LAY = { turned: 0, milled: 1, ground: 0 };
/** lay: turned (rings on faces, circumferential on diameters) or milled (straight passes on faces). */
export function metal(color, { roughness = 0.26, lay = 'turned', marks = 0.05, stretch = 0.62, pitch = 1, metalness = 1, ...rest } = {}) {
  const m = new MeshPhysicalMaterial({ color, roughness, metalness, vertexColors: true, anisotropy: stretch, ...rest });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrain = { value: grainTexture() }; s.uniforms.uMarks = { value: marks }; s.uniforms.uPitch = { value: pitch };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vON = normal;\n#ifdef USE_INSTANCING\nvON = mat3(instanceMatrix) * normal;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON; uniform sampler2D uGrain; uniform float uMarks, uPitch; uniform mat3 normalMatrix; float gMark = .5;')
      .replace('#include <normal_fragment_begin>', `
        vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;
        float face = smoothstep(.55, .85, abs(vON.z)); float rad = max(length(vO.xy), .001);
        vec3 tFace = ${LAY[lay] ? 'vec3(.7071, .7071, 0.)' : 'vec3(vO.xy / rad, 0.)'};
        vec3 tO = normalize(mix(vec3(0., 0., 1.), tFace, face) + vec3(1e-4));
        vec3 T = normalMatrix * tO; T = normalize(T - normal * dot(T, normal) + 1e-5);
        float pass = dot(vO.xy, vec2(-.7071, .7071)) / 38. + .5, inPass = fract(pass) - .5, tilt = fract(sin(floor(pass) * 12.99) * 437.5) - .5;
        float along = ${LAY[lay] ? 'mix(vO.z, dot(vO.xy, vec2(.7071)) + sqrt(1400. - pow(inPass * 38., 2.)) + tilt * 90., face)' : 'mix(vO.z, rad, face)'};
        float across = ${LAY[lay] ? 'dot(vO.xy, vec2(-.7071, .7071)) * .004' : 'atan(vO.y, vO.x) * .3183'};
        gMark = texture2D(uGrain, vec2(along * .0085 * uPitch, across)).r * .7 + texture2D(uGrain, vec2(along * .0013 * uPitch + .37, across * .5)).r * .3;
        normal = normalize(normal + T * (gMark - .5) * uMarks);
        ${LAY[lay] ? 'normal = normalize(normal + face * (T * (tilt * .09 + .09 * sin(dot(vO.xy, vec2(.009, .013)) + .5)) + normalize(cross(normal, T)) * inPass * .08));' : ''}
        #ifdef USE_ANISOTROPY
          mat3 tbn = mat3(T, normalize(cross(normal, T)), normal);
        #endif`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>')
      .replace('#include <lights_physical_fragment>', 'roughnessFactor = clamp(roughnessFactor * (.82 + .36 * gMark), .04, 1.);\n#include <lights_physical_fragment>');
  };
  m.customProgramCacheKey = () => 'metal' + LAY[lay];
  return m;
}

export const finishes = () => ({
  alu: metal('#dfe3e3', { roughness: 0.3, lay: 'milled', marks: 0.16, stretch: 0.5 }),
  aluTurned: metal('#dfe3e3', { roughness: 0.27, marks: 0.07, stretch: 0.6 }),
  steel: metal('#c3c8ca', { roughness: 0.25, marks: 0.05, stretch: 0.6 }),
  ground: metal('#d3d7d9', { roughness: 0.13, marks: 0.02, stretch: 0.42 }),
  gear: metal('#8e979b', { roughness: 0.3, marks: 0.05, stretch: 0.4 }),
  chrome: metal('#e4e7e8', { roughness: 0.06, marks: 0, stretch: 0 }),
  brass: metal('#cda35a', { roughness: 0.28, marks: 0.03, stretch: 0.3 }),
  red: metal('#c92612', { roughness: 0.27, marks: 0.03, stretch: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.22, metalness: 0.75 }),
  rubber: metal('#c4220f', { roughness: 0.42, marks: 0, stretch: 0, metalness: 0, sheen: 0.2 }),
  scale: metal('#6d655d', { roughness: 0.62, marks: 0.16, stretch: 0.2, pitch: 0.35, metalness: 0.85 }),
});

/** A small product-photography studio, seen only in the reflections. */
export function studio(renderer, scene, { room = '#7d9186', lift = 1, front = 0 } = {}) {
  const s = new Scene(), dome = new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: new Color(room).multiplyScalar(0.55 * lift), side: BackSide }));
  s.add(dome);
  const box = (x, y, z, w, h, d, power, tint = '#ffffff', ry = 0, rz = 0) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) })); m.position.set(x, y, z); m.rotation.set(0, ry, rz); s.add(m); };
  const a = 40 * Math.PI / 180;               // softboxes run parallel to the gearhead
  box(1, 12, -5, 26, 0.3, 3.4, 9, '#fffdf8', a);      // long overhead bank
  box(-2, 9, 9, 22, 0.3, 1.5, 6, '#ffffff', a);       // second, nearer the lens
  box(-15, 3, 3, 0.3, 9, 5, 4.2, '#f4fbff', -0.5);   // tall window, left
  box(13, 2, -13, 7, 10, 0.3, 3.2, '#ffffff', -0.7);  // rim, back right
  box(-10, -7, -2.5, 5, 0.3, 3, 1.5, '#f2f7f3', a);     // bounce card on the floor, lights the front faces
  box(3, -9, 6, 20, 0.3, 9, 0.75, '#cfe0d5', a);
  box(2, 4.5, 14, 30, 2.2, 0.3, 0.02, '#000000', a);  // black flags: the dark lines that make metal read as metal
  box(0, 7.5, -13, 34, 2, 0.3, 0.02, '#000000', a);
  if (front) { box(-5, 3, 12.5, 2.6, 13, 0.3, 3, '#fffaf2', 0, 0.35); box(6, -1, 12.5, 1.6, 13, 0.3, 1.6, '#f2f8ff', 0, 0.35); box(1, 9, 11, 12, 1.4, 0.3, 4); }
  const p = new PMREMGenerator(renderer);
  scene.environment = p.fromScene(s, 0.012, 0.1, 100, { size: 512 }).texture;
  p.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
}
