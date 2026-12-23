// Sky and sea: one analytic sky shared by the dome, the water's reflection and the light on the ship.
import { BackSide, BufferAttribute, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, BufferGeometry, Color, HalfFloatType, Matrix4, Mesh, PerspectiveCamera, Plane, PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Vector3, Vector4, WebGLRenderTarget } from 'three';

const C = (h) => new Color(h);
const dir = (x, y, z) => new Vector3(x, y, z).normalize();
// amb: colour of the sky light that was baked, lamp: how far the lamps are up, win: how many windows are lit
export const PLACES = {
  sea: { name: 'Open sea, noon', tone: 'light', top: C('#2C7DB4'), mid: C('#7DBEDC'), hor: C('#D9EEF0'), sunC: C('#FFF3D6'), sunD: dir(0.42, 0.72, 0.56), key: 3.3, keyC: C('#FFF0D8'), amb: C('#CFE6F2').multiplyScalar(2.5), lamp: 0.0, win: 0, deep: C('#04384C'), shoal: C('#0F7F8E'), ridge: 0, city: 0, cloud: 0.75, star: 0, r1: C('#9CC4D4'), r2: C('#6FA3B8'), speed: 1, chop: 1, env: 0.9, room: C('#F1F3EF').multiplyScalar(12.5), rlamp: 1.5 },
  fjord: { name: 'Fjord, evening', tone: 'dark', top: C('#2A3F6E'), mid: C('#C98F8C'), hor: C('#FFC08A'), sunC: C('#FFA25C'), sunD: dir(-0.52, 0.085, -0.85), key: 1.7, keyC: C('#FFB27A'), amb: C('#A9A0C4').multiplyScalar(1.55), lamp: 1.5, win: 0.6, deep: C('#0A2233'), shoal: C('#1F4A58'), ridge: 1, city: 0, cloud: 0.9, star: 0, r1: C('#8A7391'), r2: C('#2C3550'), speed: 0.45, chop: 0.35, env: 0.75, room: C('#E2C3BC').multiplyScalar(4), rlamp: 1.7 },
  harbour: { name: 'Harbour, night', tone: 'dark', top: C('#050B1C'), mid: C('#0F2140'), hor: C('#2B3D63'), sunC: C('#9DB4E0').multiplyScalar(0.25), sunD: dir(-0.5, 0.55, 0.66), key: 0.8, keyC: C('#9DB8F0'), amb: C('#6C86BC').multiplyScalar(1.15), lamp: 3.4, win: 0.72, deep: C('#030A14'), shoal: C('#0B2030'), ridge: 0.28, city: 1, cloud: 0.2, star: 1, r1: C('#16233F'), r2: C('#0B1428'), speed: 0, chop: 0.28, env: 0.5, room: C('#6A80B4').multiplyScalar(1.5), rlamp: 2.3 },
};
const KEYS = ['top', 'mid', 'hor', 'sunC', 'sunD', 'deep', 'shoal', 'ridge', 'city', 'cloud', 'star', 'r1', 'r2', 'speed', 'chop'];
export const u = { uTime: { value: 0 }, uFlow: { value: 0 }, tRef: { value: null }, tDome: { value: null }, tNoise: { value: null }, uRefM: { value: new Matrix4() }, uRefOn: { value: 1 }, uTilt: { value: 0 } };
for (const k of KEYS) { const v = PLACES.sea[k]; u['u_' + k] = { value: typeof v === 'number' ? v : v.clone() }; }
export const mixAny = (a, b, t) => (typeof a === 'number' ? a + (b - a) * t : a.clone().lerp(b, t));
export function mixSky(a, b, t) { for (const k of KEYS) { const w = u['u_' + k]; if (typeof w.value === 'number') w.value = a[k] + (b[k] - a[k]) * t; else w.value.copy(a[k]).lerp(b[k], t); } u.u_sunD.value.normalize(); }

const HASH = /* glsl */`float h1( vec2 p ){ p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float vn( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fb( vec2 p ){ float s = 0., a = .5; for( int i = 0; i < 4; i ++ ){ s += a * vn( p ); p = p * 2.03 + 17.1; a *= .5; } return s; }
`;
const SKY = /* glsl */`
uniform vec3 u_top, u_mid, u_hor, u_sunC, u_sunD, u_r1, u_r2; uniform float u_ridge, u_city, u_cloud, u_star, uTime;
${HASH}
float ridge( vec2 c, float k, float s ){ float r = 0., a = .5; vec2 p = c * k + s; for( int i = 0; i < 5; i ++ ){ r += a * ( 1. - abs( 2. * vn( p ) - 1. ) ); p = p * 2.1 + 9.7; a *= .56; } return r * .9; }
vec3 skyCol( vec3 d, float detail ){
  float h = max( d.y, 0. ); vec3 c = mix( u_hor, u_mid, smoothstep( 0., .24, h ) ); c = mix( c, u_top, smoothstep( .10, .80, h ) );
  float s = max( dot( d, u_sunD ), 0. ); c += u_sunC * ( pow( s, 6. ) * .13 + pow( s, 48. ) * .28 + smoothstep( .99980, .99992, s ) * 9. * detail );
  vec2 q = d.xz / ( h + .16 ); float cl = smoothstep( .50, .82, fb( q * vec2( .62, 1.25 ) + vec2( uTime * .004, 3.1 ) ) ) * smoothstep( .015, .16, h ) * u_cloud;
  c = mix( c, mix( u_hor * 1.12, u_sunC * .55 + u_hor * .6, pow( s, 3. ) ), cl * .62 );
  if( u_star > 0. ){ vec2 g = vec2( atan( d.z, d.x ) * 60., d.y * 90. ); vec2 id = floor( g ); float r = h1( id ); float st = step( .972, r ) * smoothstep( .16, .0, length( fract( g ) - .5 - .3 * ( vec2( h1( id + 3. ), h1( id + 7. ) ) - .5 ) ) ); c += st * u_star * detail * smoothstep( .10, .4, h ) * vec3( .8, .88, 1. ) * ( .5 + r ); }
  if( u_ridge > 0. ){ vec2 a = normalize( d.xz + 1e-5 ); float open = smoothstep( .80, .985, dot( a, normalize( u_sunD.xz ) ) ); float e = d.y / max( length( d.xz ), 1e-3 );
    float far = ( .012 + .20 * ridge( a, 2.0, 4. ) ) * u_ridge * ( 1. - .62 * open * ( 1. - u_city ) ); float near = ( -.05 + .25 * ridge( a, 1.3, 21. ) ) * u_ridge * ( 1. - 1.15 * open * ( 1. - u_city ) );
    float w = fwidth( e ) + .0008; float sn = fb( a * 34. + vec2( e * 24., 0. ) );
    vec3 fc = mix( u_r1, vec3( .93, .80, .82 ), smoothstep( .07, .13, e ) * smoothstep( .42, .60, sn ) * .55 * ( 1. - u_city ) ); fc = mix( fc, u_hor * .82, ( 1. - u_city ) * smoothstep( .15, 0., e ) * .55 );
    c = mix( c, fc, smoothstep( far + w, far - w, e ) );
    vec3 nc = u_r2 * ( .75 + .7 * fb( a * 60. + vec2( e * 50., e * 9. ) ) ); nc = mix( nc, u_hor * .5, ( 1. - u_city ) * smoothstep( .09, 0., e ) * .35 );
    c = mix( c, nc, smoothstep( near + w, near - w, e ) );
    if( u_city > 0. ){ float az = atan( d.z, d.x ); float town = smoothstep( .25, .6, vn( a * 2.2 + 5. ) ); float left_ = .22 + .78 * smoothstep( -.30, .22, dot( a, vec2( .64, -.77 ) ) );
      for( int i = 0; i < 2; i ++ ){ float k = i == 0 ? 150. : 95.; float x = az * k; float id = floor( x ); float hh = ( i == 0 ? .026 : .017 ) * ( .35 + h1( vec2( id, 3. + float( i ) ) ) ) * ( .5 + town ) * left_; float in_ = smoothstep( hh + w, hh - w, e );
        c = mix( c, i == 0 ? vec3( .030, .045, .085 ) : vec3( .014, .022, .042 ), in_ * u_city ); vec2 g = vec2( fract( x ) * 5., e * ( i == 0 ? 640. : 560. ) ); vec2 gi = floor( g ); float r = h1( vec2( id * 7. + gi.x, gi.y + 31. * float( i ) ) ); vec2 gf = abs( fract( g ) - .5 );
        float lit = step( .72, r ) * mix( .22, 1., detail ) * in_ * smoothstep( .5, .2, gf.x ) * smoothstep( .5, .2, gf.y ); c += lit * u_city * mix( vec3( 1., .58, .22 ), vec3( 1., .86, .62 ), h1( vec2( r, 1. ) ) ) * ( .5 + r ) * 1.1; }
      vec2 g = vec2( az * 120., 1. ); float r = h1( floor( g ) ); c += u_city * vec3( 1., .62, .26 ) * 2.2 * smoothstep( .0028, 0., abs( e - .0045 ) ) * smoothstep( .32, .05, abs( fract( g.x ) - .5 ) ) * step( .25, r ); } }
  return c; }`;

export function makeSky() {
  const m = new Mesh(new SphereGeometry(3000, 48, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4( position, 1. ); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; ${SKY} void main(){ vec3 d = normalize( vD ); gl_FragColor = vec4( skyCol( vec3( d.x, abs( d.y ), d.z ), 1. ), 1. ); #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }`.replace('); #include', ');\n #include'),
  }));
  m.frustumCulled = false; m.renderOrder = -2; return m;
}

// The sky as a strip of picture for the water to mirror: far cheaper there than working the whole sky out again for every wave.
export function makeDome(renderer) {
  const rt = new WebGLRenderTarget(1536, 320, { type: HalfFloatType, depthBuffer: false, wrapS: RepeatWrapping }); u.tDome.value = rt.texture;
  const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: `varying vec2 vQ; ${SKY} void main(){ float y = vQ.y * vQ.y, a = ( vQ.x - .5 ) * 6.2831853; float c = sqrt( max( 0., 1. - y * y ) ); gl_FragColor = vec4( skyCol( vec3( cos( a ) * c, y, sin( a ) * c ), 0. ), 1. ); }` })); m.frustumCulled = false; const sc = new Scene(); sc.add(m); const cam = new PerspectiveCamera();
  return () => { renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(null); };
}

// Tiling noise worked out once: height in r and g, slope in b and a
function noiseTexture(n = 256) {
  const rnd = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }; const fields = [7, 91].map((seed) => { const r = rnd(seed + 1000), f = new Float32Array(n * n); let amp = 0.5; for (let c = 8; c <= 128; c *= 2) { const g = Float32Array.from({ length: c * c }, r), k = c / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x * k, fy = y * k, ix = fx | 0, iy = fy | 0, u_ = fx - ix, v = fy - iy, a = u_ * u_ * (3 - 2 * u_), b = v * v * (3 - 2 * v), jx = (ix + 1) % c, jy = (iy + 1) % c; f[y * n + x] += amp * ((g[iy * c + ix] * (1 - a) + g[iy * c + jx] * a) * (1 - b) + (g[jy * c + ix] * (1 - a) + g[jy * c + jx] * a) * b); } amp *= 0.5; } return f; });
  const [f, h] = fields, d = new Uint8Array(n * n * 4), at = (x, y) => f[((y + n) % n) * n + ((x + n) % n)]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = f[y * n + x] * 255; d[i + 1] = h[y * n + x] * 255; d[i + 2] = Math.max(0, Math.min(255, 127.5 + (at(x + 1, y) - at(x - 1, y)) * 900)); d[i + 3] = Math.max(0, Math.min(255, 127.5 + (at(x, y + 1) - at(x, y - 1)) * 900)); }
  const t = new DataTexture(d, n, n, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function makeSea() {
  u.tNoise.value = noiseTexture();
  // rings that get wider with distance: enough points for a gentle swell near the ship
  const P = [], I = [], R = [0, ...Array.from({ length: 46 }, (_, i) => 6 * 1.145 ** i)], N = 72; R[R.length - 1] = 2900;
  R.forEach((r) => { for (let j = 0; j <= N; j++) P.push(r * Math.cos((j / N) * Math.PI * 2), 0, r * Math.sin((j / N) * Math.PI * 2)); });
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
  const m = new Mesh(g, new ShaderMaterial({
    uniforms: u,
    vertexShader: 'uniform mat4 uRefM; varying vec3 vW; varying vec4 vR; void main(){ vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; vR = uRefM * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 u_deep, u_shoal; uniform float u_speed, u_chop, uFlow, uRefOn; uniform sampler2D tRef; varying vec3 vW; varying vec4 vR; uniform sampler2D tDome, tNoise; uniform vec3 u_hor, u_sunC, u_sunD; uniform float uTime; ${HASH}
    vec3 skyAt( vec3 d ){ return texture2D( tDome, vec2( atan( d.z, d.x ) / 6.2831853 + .5, sqrt( clamp( d.y, 0., 1. ) ) ) ).rgb; }
    vec2 wave( vec2 p, vec2 d, float k, float a, float w ){ return d * k * a * cos( dot( p, d ) * k + uTime * w ); }
    float hullB( float x ){ float t = clamp( ( x - 6. ) / 54.5, 0., 1. ); return 10.7 * pow( max( 0., 1. - pow( t, 1.75 ) ), .86 ) * step( -66.5, x ) * step( x, 60.5 ); }
    void main(){
      vec2 p = vW.xz; vec2 q = p + vec2( uFlow, 0. ); float dist = length( cameraPosition - vW ); vec3 V = ( cameraPosition - vW ) / dist;
      float f1 = clamp( 1.25 - dist / 900., .34, 1. ), f2 = clamp( 1.2 - dist / 240., 0., 1. ), f3 = clamp( 1.15 - dist / 95., 0., 1. );
      vec2 g = f1 * ( wave( q, vec2( .92, .39 ), .11, .34, .95 ) + wave( q, vec2( .70, -.71 ), .19, .16, 1.3 ) + wave( q, vec2( .28, .96 ), .31, .085, 1.7 ) );
      vec4 t0 = texture2D( tNoise, q * .016 ), t1 = texture2D( tNoise, q * .052 + vec2( uTime * .021, uTime * .0096 ) ), t2 = texture2D( tNoise, q * .23 - vec2( uTime * .031, -uTime * .043 ) );
      g += f2 * ( wave( q + 3. * t0.r, vec2( .98, -.2 ), .74, .036, 2.6 ) + wave( q, vec2( .5, .86 ), 1.13, .022, 3.2 ) + wave( q + 2. * t0.g, vec2( .77, .64 ), 1.9, .012, 4.1 ) );
      g += f2 * .34 * ( t1.ba - .5 ) + f3 * .26 * ( t2.ba - .5 );
      g *= mix( .30, 1., u_chop ); vec3 N = normalize( vec3( -g.x, 1., -g.y ) );
      float hb = hullB( p.x ); float side = abs( p.y ) - hb;
      float fr = .02 + .98 * pow( 1. - max( dot( N, V ), .0 ), 5. ); fr = min( fr, .86 );
      vec3 r = reflect( -V, N ); r.y = abs( r.y ) + .004; r = normalize( r ); vec3 sky = skyAt( r );
      vec2 ruv = vR.xy / vR.w + g * vec2( .085, .16 ) * clamp( 60. / dist, .12, 1. ); vec4 rf = texture2D( tRef, ruv ); vec4 rf2 = texture2D( tRef, ruv + vec2( 0., .004 ) ); rf = ( rf + rf2 ) * .5; rf.a *= uRefOn * step( 0., vR.w );
      sky = sky * ( 1. - rf.a ) + rf.rgb;
      vec3 body = mix( u_deep, u_shoal, clamp( .16 + g.x * .9 + .5 * pow( max( dot( V, N ), 0. ), 2. ) * .7, 0., 1. ) ); body *= 1. - .45 * smoothstep( 7., 0., side ) * step( -66., p.x ) * step( p.x, 62. );
      vec3 c = mix( body, sky, fr );
      vec3 H = normalize( V + u_sunD ); float gl = pow( max( dot( N, H ), 0. ), mix( 260., 90., smoothstep( 40., 500., dist ) ) ); c += u_sunC * gl * 2.4 * ( 1. - rf.a );
      // foam: bow wave, along the side, and the wake
      if( u_speed > 0.02 ){ vec2 fq = vec2( p.x + uFlow, p.y ); float lace = texture2D( tNoise, fq * vec2( .055, .105 ) ).r * .52 + texture2D( tNoise, fq * .21 ).r * .43; float bow = 60.5 - p.x;
        float band = 1.1 + .115 * clamp( bow, 0., 60. ) * .55; float off = side - .035 * max( bow, 0. ) * smoothstep( 0., 50., bow ); float a = smoothstep( band, 0., abs( off ) ) * step( -.6, side ) * smoothstep( -1., 3., bow ) * step( -66., p.x ) * mix( 1., .34, smoothstep( 6., 80., bow ) );
        float back = -66. - p.x; float wW = 8.6 + back * .10; float wk = step( 0., back ) * exp( -back / 150. ) * ( .30 + .62 * smoothstep( .45 * wW, wW, abs( p.y ) ) ) * smoothstep( wW + 2.4, wW - .6, abs( p.y ) ); wk += step( 0., back ) * exp( -back / 26. ) * .55 * smoothstep( wW, wW - 3., abs( p.y ) );
        float arm = abs( abs( p.y ) - ( 3. + bow * .235 ) ); float vv = smoothstep( 1.6 + bow * .012, 0., arm ) * smoothstep( 6., 24., bow ) * exp( -bow / 120. ) * .5;
        float k = max( max( a, wk ), vv ) * mix( .5, 1., u_speed ); float fo = smoothstep( 1. - k * .86, 1.22 - k * .62, lace + .30 ) * smoothstep( 0., .12, k ); fo *= clamp( 1.3 - dist / 520., .25, 1. );
        c = mix( c, ( u_hor * .72 + u_sunC * .26 ) * ( .78 + .3 * lace ), clamp( fo, 0., .93 ) ); c += k * u_shoal * .16; }
      c = mix( c, skyAt( normalize( vec3( -V.x, .012, -V.z ) ) ), smoothstep( 300., 2600., dist ) * .72 );
      gl_FragColor = vec4( c, 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  m.frustumCulled = false; m.renderOrder = -1; return m;
}

// The ship mirrored in the sea. Only redrawn when the view or the light has changed.
export function makeMirror(renderer, scene, hidden) {
  const rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 0 }); u.tRef.value = rt.texture;
  const cam = new PerspectiveCamera(); const p = new Vector3(), t = new Vector3(), up = new Vector3(), pl = new Plane(), cp = new Vector4(), q = new Vector4(); const bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  return {
    size(w, h) { rt.setSize(Math.max(4, Math.round(w)), Math.max(4, Math.round(h))); },
    draw(camera) {
      camera.updateMatrixWorld(); p.setFromMatrixPosition(camera.matrixWorld); t.set(0, 0, -1).transformDirection(camera.matrixWorld).add(p); up.set(0, 1, 0).transformDirection(camera.matrixWorld);
      cam.position.set(p.x, -p.y, p.z); cam.up.set(up.x, -up.y, up.z).negate(); cam.up.set(-up.x, up.y, -up.z); cam.lookAt(t.x, -t.y, t.z); cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
      u.uRefM.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      pl.setFromNormalAndCoplanarPoint(up.set(0, 1, 0), t.set(0, 0.02, 0)).applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = cam.projectionMatrix.elements;
      q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
      const was = hidden().map((o) => { const v = o.visible; o.visible = false; return [o, v]; }); const a = renderer.getClearAlpha(), auto = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(rt); renderer.setClearAlpha(0); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.setClearAlpha(a); renderer.shadowMap.needsUpdate = auto; was.forEach(([o, v]) => { o.visible = v; });
    },
  };
}
