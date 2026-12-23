// The five leaks. Each has an amount 0..1 that the hero sequence and the callouts drive. Model units; y is up, z = -depth.
import {
  BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh,
  MeshPhysicalMaterial, Quaternion, SphereGeometry, TubeGeometry, Vector3,
} from 'three';

const time = { value: 0 };
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const V = (x, depth, z) => new Vector3(x, z, -depth); // Blender order in, three out

function wet({ ripple = 0, rings = null, wave = 0, flow = 0, opacity = 0.93, color = '#0C45FA' } = {}) {
  const m = new MeshPhysicalMaterial({ color, roughness: 0.07, metalness: 0, ior: 1.33, envMapIntensity: 1.15, transparent: opacity < 1, opacity, specularIntensity: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uT;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${wave ? `if ( normal.y > .5 || position.y > .5 ) transformed.y += ${wave.toFixed(3)} * ( sin( position.x * 1.7 - uT * 1.5 ) + .6 * sin( position.z * 2.3 + position.x * .6 + uT * 1.9 ) );` : ''}
        vW = ( modelMatrix * vec4( transformed, 1. ) ).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform float uT;
        float hh( vec2 p ){ return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5 ); }
        vec2 drops( vec2 p ){ vec2 g = vec2( 0. ); for ( int i = 0; i < 2; i ++ ) { vec2 c = floor( p ), f = fract( p ) - .5; float k = hh( c + float( i ) * 7.1 ), t = fract( uT * 1.1 + k * 9. ); vec2 o = ( vec2( hh( c + 3. ), hh( c + 5. ) ) - .5 ) * .5; vec2 d = f - o; float r = length( d ) + 1e-4; float w = sin( ( r - t * .5 ) * 46. ) * exp( - pow( ( r - t * .5 ) * 13., 2. ) ) * ( 1. - t ); g += d / r * w; p = p * 1.31 + 11.7; } return g; }`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance *= 0.22;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 g = vec2( 0. );
          ${ripple ? `vec2 q = vW.xz * 2.6 - vec2( uT * ${flow.toFixed(2)}, 0. ); g += ${ripple.toFixed(3)} * vec2( cos( q.x * 1.9 + uT * 1.3 + sin( q.y * 1.7 ) ) + .6 * cos( q.x * 3.7 - q.y * 2.1 + uT * 2.1 ), cos( q.y * 2.3 - uT * 1.1 + sin( q.x * 1.3 ) ) + .6 * cos( q.y * 4.1 + q.x * 1.7 - uT * 1.7 ) );` : ''}
          ${rings === 'rain' ? 'g += .55 * drops( vW.xz * 2.4 );' : ''}
          ${Array.isArray(rings) ? `{ vec2 d = vW.xz - vec2( ${rings[0].toFixed(2)}, ${rings[1].toFixed(2)} ); float r = length( d ) + 1e-3; g += d / r * .3 * sin( r * ${rings[2].toFixed(1)} - uT * ${rings[3].toFixed(1)} ) * exp( - r * 1.7 ); }` : ''}
          float up = smoothstep( .3, .9, normalize( ( vec4( normal, 0. ) * viewMatrix ).xyz ).y );
          normal = normalize( normal + ( viewMatrix * vec4( g.x, 0., g.y, 0. ) ).xyz * up ); }`);
  };
  m.customProgramCacheKey = () => JSON.stringify([ripple, rings, wave, flow]);
  return m;
}

// Flat pool with a rounded meniscus edge.
function pool(cx, cd, z, rx, rd, seed, mat, H = 0.06) {
  const R = 16, N = 88, p = [], idx = [];
  const rad = (t) => 1 + 0.13 * Math.sin(3 * t + seed) + 0.08 * Math.cos(5 * t + seed * 2) + 0.05 * Math.sin(8 * t + seed * 3);
  p.push(0, H, 0);
  for (let i = 1; i <= R; i++) for (let j = 0; j < N; j++) {
    const u = 1 - (1 - i / R) ** 1.9, t = (j / N) * Math.PI * 2, r = rad(t) * u;
    p.push(Math.cos(t) * r * rx, H * Math.sqrt(Math.max(0, 1 - u ** 16)), Math.sin(t) * r * rd);
  }
  for (let j = 0; j < N; j++) idx.push(0, 1 + ((j + 1) % N), 1 + j);
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < N; j++) { const a = 1 + i * N + j, b = 1 + i * N + ((j + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new Mesh(g, mat); m.position.copy(V(cx, cd, z)); m.receiveShadow = true;
  m.grow = (k) => { const s = Math.sqrt(Math.max(k, 0)); m.visible = k > 0.002; m.scale.set(s, Math.min(1, 0.35 + s), s); };
  return m;
}

const M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), P = new Vector3(), UP = new Vector3(0, 1, 0), D = new Vector3();
function particles(n, mat, long = false) {
  const m = new InstancedMesh(long ? new CapsuleGeometry(0.5, 2, 3, 7) : new SphereGeometry(1, 10, 8), mat, n);
  m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false;
  m.put = (i, x, y, z, vx, vy, vz, r, l) => { D.set(vx, vy, vz).normalize(); Q.setFromUnitVectors(UP, D); m.setMatrixAt(i, M.compose(P.set(x, y, z), Q, S.set(r, l, r))); };
  m.hide = (i) => m.setMatrixAt(i, M.makeScale(0, 0, 0));
  return m;
}

export function createWater({ X1, few }) {
  const root = new Group(), amount = [0, 0, 0, 0, 0], parts = [];
  const solid = wet({ opacity: 1 });

  // 1 rain through the roof ------------------------------------------------------
  const CX = 6.75, RH = 10.75, tan = 4.35 / 7.45, SL = Math.hypot(7.45, 4.35), cos = 7.45 / SL, sin = 4.35 / SL, slant = 0.26;
  const hole = (d, s) => ((d - 2.15) / 1.12) ** 2 + ((s - 3.2) / 1.2) ** 2 < 1;
  const N = few ? 110 : 190, rain = particles(N, solid, true), drop = [];
  for (let i = 0; i < N; i++) {
    const aim = i % 3 === 0; // a third are aimed at the hole so the leak reads
    const x = aim ? 11.9 + (rnd() - 0.5) * 1.5 : 9.2 + rnd() * 5.6, d = aim ? 2.15 + (rnd() - 0.5) * 1.7 : 0.5 + rnd() * 3.8, top = 12.6;
    const k = (RH + 0.42 - tan * (x - CX - slant * top) - 0) / (1 + tan * slant); // height where the slanted path meets the tiles
    const xr = x - slant * (top - k), s = (xr - CX) / cos;
    let end = xr > CX ? k : RH; if (hole(d, s)) end = 6.5; else if (s > SL + 0.1) end = 0;
    drop.push({ x, d, top, end, o: rnd() * 8, v: 9 + rnd() * 3, l: 0.13 + rnd() * 0.09 });
  }
  const attic = pool(9.0, 1.95, 6.462, 1.75, 1.15, 1, wet({ ripple: 0.03, rings: 'rain' }));
  parts.push((a, t) => {
    attic.grow(a * a);
    drop.forEach((q, i) => {
      const L = q.top - q.end + 1.2, f = (t * q.v + q.o * 3) % L, y = q.top - f;
      if (i / N > a || y < q.end + q.l) rain.hide(i); else rain.put(i, q.x - slant * f, y, -q.d, slant, 1, 0, 0.032, q.l);
    });
    rain.instanceMatrix.needsUpdate = true;
  });
  root.add(rain, attic);

  // 2 burst pipe -----------------------------------------------------------------
  const bx = 8.78, bd = 1.17, bz = 4.95, floor = 3.375, g = 9.8;
  const jets = new Group(); const jm = wet({ opacity: 1, ripple: 0.12, flow: 6 });
  const path = (vx, vd, vz, T, n = 22) => new CatmullRomCurve3(Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * T; return V(bx + vx * t, bd + vd * t, bz + vz * t - 0.5 * g * t * t); }));
  const fall = (vz) => (vz + Math.sqrt(vz * vz + 2 * g * (bz - floor))) / g;
  const arcs = [[2.5, 0.35, 2.1, 0.05], [3.6, 0.1, 1.2, 0.042], [1.5, 0.75, 2.9, 0.038], [3.0, 0.9, 0.2, 0.034]];
  for (const [vx, vd, vz, r] of arcs) {
    const T = fall(vz), geo = new TubeGeometry(path(vx, vd, vz, T), 40, r, 9), pos = geo.attributes.position, c = new Vector3(), curve = path(vx, vd, vz, T);
    for (let i = 0; i <= 40; i++) { curve.getPointAt(i / 40, c); const k = 0.62 + 0.75 * (i / 40) + 0.28 * Math.sin(i * 1.7) * (i / 40); for (let j = 0; j <= 9; j++) { const q = i * 10 + j; P.fromBufferAttribute(pos, q).sub(c).multiplyScalar(k).add(c); pos.setXYZ(q, P.x, P.y, P.z); } }
    geo.computeVertexNormals(); jets.add(new Mesh(geo, jm));
  }
  const NB = few ? 90 : 170, spray = particles(NB, solid), sp = Array.from({ length: NB }, () => { const a = rnd() * 1.5 - 0.35, v = 2 + rnd() * 2.6; return { vx: v * Math.cos(a) * (0.55 + rnd() * 0.45), vd: rnd() * 1.6 - 0.45, vz: v * Math.sin(a) + 0.5, o: rnd() * 3, r: 0.018 + rnd() ** 2 * 0.034 }; });
  const bath = pool(10.05, 1.55, 3.372, 1.62, 1.02, 2.3, wet({ ripple: 0.05, rings: [11.0, -1.6, 17, 15] }));
  parts.push((a, t) => {
    bath.grow(a); jets.visible = a > 0.02; jets.children.forEach((m, i) => m.geometry.setDrawRange(0, Math.floor(40 * Math.min(1, a * 2.4 - i * 0.12)) * 54));
    sp.forEach((q, i) => {
      const T = fall(q.vz) + 0.12, u = (t + q.o) % T, x = bx + q.vx * u, d = bd + q.vd * u; let z = bz + q.vz * u - 0.5 * g * u * u, vy = q.vz - g * u;
      if (i / NB > a || d < 0.06 || x > 13.1) return spray.hide(i);
      const down = z < floor + 0.03; if (down) z = floor + 0.04 + (T - u) * 0.8;
      spray.put(i, x, z, -d, q.vx, vy, -q.vd, q.r, q.r * (down ? 0.7 : 1 + Math.min(1.4, Math.abs(vy) * 0.28)));
    });
    spray.instanceMatrix.needsUpdate = true;
  });
  root.add(jets, spray, bath);

  // 3 the slow drip under the sink -------------------------------------------------
  const drips = particles(3, solid), kitchen = pool(10.5, 4.0, 0.072, 0.86, 0.66, 4.1, wet({ ripple: 0.012, rings: [10.5, -4.05, 26, 7] }), 0.045), under = pool(10.5, 4.72, 0.172, 0.36, 0.2, 5, solid, 0.03);
  parts.push((a, t) => {
    kitchen.grow(a); under.grow(a);
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.8 + i / 3) % 1, top = 0.36 - i * 0; let z = top, r = 0.052;
      if (u < 0.55) r *= u / 0.55; else z = top - 0.5 * g * ((u - 0.55) * 1.25) ** 2 * 1.0;
      if (a < 0.05 || z < 0.2) drips.hide(i); else drips.put(i, 10.45 + (i - 1) * 0.07, z, -4.81, 0, 1, 0, r, r * 1.35);
    }
    drips.instanceMatrix.needsUpdate = true;
  });
  root.add(drips, kitchen, under);

  // 4 the sewer comes back up --------------------------------------------------------
  const sx = 3.0, sd = 1.6, sz = -3.1, len = 7.7;
  const pipeGeo = new CylinderGeometry(0.192, 0.192, 1, 24, 40); pipeGeo.rotateZ(-Math.PI / 2); pipeGeo.translate(0.5, 0, 0);
  const pipe = new Mesh(pipeGeo, wet({ opacity: 1, ripple: 0.16, flow: 5 })); pipe.position.set(-4.95, -4.12, 0);
  const domeGeo = new SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), dome = new Mesh(domeGeo, wet({ opacity: 1, ripple: 0.3, flow: 0 })); dome.position.copy(V(sx, sd, sz + 0.02));
  const NS = few ? 40 : 80, bub = particles(NS, solid), bb = Array.from({ length: NS }, () => { const a = rnd() * 6.28, v = 0.35 + rnd() * 0.9; return { x: Math.cos(a) * v, d: Math.sin(a) * v, z: 2.2 + rnd() * 1.9, o: rnd() * 3, r: 0.022 + rnd() ** 2 * 0.05 }; });
  const cellar = pool(3.55, 1.95, sz + 0.004, 2.85, 1.5, 0.4, wet({ ripple: 0.045, rings: [sx, -sd, 13, 11] }), 0.08);
  parts.push((a, t) => {
    const p = Math.min(1, a * 2.2), b = Math.max(0, a * 1.7 - 0.7); pipe.visible = p > 0.01; pipe.scale.x = Math.max(0.01, p * len);
    cellar.grow(b); dome.visible = b > 0.01; const h = (0.34 + 0.06 * Math.sin(t * 7) + 0.04 * Math.sin(t * 12.3)) * Math.min(1, b * 1.6); dome.scale.set(0.27 + 0.02 * Math.sin(t * 5), Math.max(h, 0.01), 0.27 + 0.02 * Math.cos(t * 6));
    bb.forEach((q, i) => { const T = (2 * q.z) / g + 0.03, u = (t + q.o) % T; if (i / NS > b) return bub.hide(i); bub.put(i, sx + q.x * u, sz + 0.12 + q.z * u - 0.5 * g * u * u, -sd - q.d * u, q.x, q.z - g * u, -q.d, q.r, q.r * 1.35); });
    bub.instanceMatrix.needsUpdate = true;
  });
  root.add(pipe, dome, bub, cellar);

  // 5 the creek --------------------------------------------------------------------------
  const bed = (x) => { const t = Math.min(1, Math.max(0, (x - 14.8) / 3)); return -0.04 - 2.05 * t * t * (3 - 2 * t); };
  const x0 = 13.7, d0 = 0.0, d1 = 8.18, nx = 72, nd = 40, xe = X1 - 0.03, pos = [], nor = [], idx = [];
  for (let j = 0; j <= nd; j++) for (let i = 0; i <= nx; i++) { pos.push(x0 + ((xe - x0) * i) / nx, 0, -(d0 + ((d1 - d0) * j) / nd)); nor.push(0, 1, 0); }
  for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  const wall = (pts, n) => { const b = pos.length / 3; for (const [x, d] of pts) { pos.push(x, 0, -d, x, -1, -d); nor.push(...n, ...n); } for (let i = 0; i < pts.length - 1; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  wall(Array.from({ length: nx + 1 }, (_, i) => [x0 + ((xe - x0) * i) / nx, d0]), [0, 0, 1]);
  wall(Array.from({ length: nd + 1 }, (_, i) => [xe, d0 + ((d1 - d0) * i) / nd]), [1, 0, 0]);
  const top = (nx + 1) * (nd + 1), base = new Float32Array(pos), cg = new BufferGeometry();
  cg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); cg.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); cg.setIndex(idx); cg.boundingSphere = null;
  const cm = wet({ ripple: 0.07, flow: 0.9, opacity: 0.93 }), creek = new Mesh(cg, cm); creek.receiveShadow = true; creek.frustumCulled = false;
  parts.push((a, t) => {
    const L = -1.02 + 0.93 * a, w = 0.022 + 0.03 * a, A = cg.attributes.position.array;
    for (let i = 0; i < base.length; i += 3) {
      const x = base[i], z = base[i + 2], v = i / 3;
      if (v >= top && base[i + 1] < -0.5) { A[i + 1] = Math.min(bed(x) - 0.12, L - 0.02); continue; }
      A[i + 1] = L + w * (Math.sin(x * 1.7 - t * 1.6) + 0.6 * Math.sin(z * 2.1 + x * 0.6 + t * 1.9) + 0.5 * Math.sin(x * 3.1 + z * 1.3 - t * 2.4));
    }
    cg.attributes.position.needsUpdate = true;
  });
  root.add(creek);

  return { root, amount, update(t) { time.value = t; parts.forEach((f, i) => f(amount[i], t)); } };
}
