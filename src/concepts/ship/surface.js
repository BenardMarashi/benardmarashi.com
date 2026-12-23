// Materials: two baked lights (sky and lamps) under a real sun, with planks, grain, weave, stone and tile drawn in the shader.
import { MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, TextureLoader } from 'three';

const loader = new TextureLoader();
export const lightTexture = (url) => loader.loadAsync(url).then((t) => { t.flipY = false; t.colorSpace = NoColorSpace; t.anisotropy = 8; return t; });
export const uSpeed = { value: 0 };
// one set of these per group that fades, lights up or builds itself
export const makeUniforms = (sky, lamp) => ({ uSkyC: sky, uLamp: lamp, uGone: { value: 0 }, uHot: { value: 0 }, uRise: { value: 9 }, uFloor: { value: 0 }, uGrow: { value: 99 }, uFrom: { value: [0, 0] }, uFlat: { value: 0 } });

const NOISE = /* glsl */`
float hh( vec3 p ){ p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float n3( vec3 x ){ vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( hh( i ), hh( i + vec3( 1, 0, 0 ) ), f.x ), mix( hh( i + vec3( 0, 1, 0 ) ), hh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( hh( i + vec3( 0, 0, 1 ) ), hh( i + vec3( 1, 0, 1 ) ), f.x ), mix( hh( i + vec3( 0, 1, 1 ) ), hh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float groove( float x, float w ){ float f = fwidth( x ); float d = abs( fract( x ) - .5 ); return smoothstep( .5 - w - f, .5 - w * .3, d ) * clamp( 1.5 - 3. * f, 0., 1. ); }`;
const P = {
  planks: `float pz = vW.z / uPlank; float id = floor( pz ); float bx = vW.x / 2.4 + hh( vec3( id, 3., 1. ) ) * 7.; float id2 = floor( bx ); float tone = hh( vec3( id, id2, 5. ) ); float gr = n3( vec3( vW.x * 2.2 + id * 9., 1., vW.z * 46. ) ) * .6 + n3( vec3( vW.x * 9., 2., vW.z * 120. ) ) * .4;
    diffuseColor.rgb *= ( .80 + .26 * tone ) * ( .86 + .26 * gr ); gv = max( groove( pz, .035 ), groove( bx, .0016 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * uCaulk, gv );`,
  grain: `vec3 gp = abs( vNw.y ) > .6 ? vec3( vW.x * 1.4, 3., vW.z * 22. ) : vec3( vW.x * 20., vW.y * 1.3, vW.z * 20. ); float gr = n3( gp + 2.4 * n3( gp * .18 ) ) * .62 + n3( gp * 3.1 ) * .38; diffuseColor.rgb *= .72 + .56 * gr;`,
  groove: `if( abs( vNw.y ) < .5 ){ float gu = abs( vNw.x ) > abs( vNw.z ) ? vW.z : vW.x; gv = groove( gu / .16, .045 ); diffuseColor.rgb *= 1. - .30 * gv; }`,
  weave: `float we = n3( vW * 230. ) * .5 + n3( vW * 60. ) * .5; diffuseColor.rgb *= .86 + .26 * we; fuzz = 1.;`,
  rug: `vec2 rp = vW.xz; float st = groove( rp.x / .62, .035 ) + groove( rp.x / .62 + .12, .02 ); float di = abs( fract( rp.x / .62 ) - .5 ) + abs( fract( rp.y / .5 ) - .5 ); float mo = smoothstep( .30 + fwidth( di ), .30, di ) - smoothstep( .20 + fwidth( di ), .20, di ); float we = n3( vec3( vW.x * 90., 1., vW.z * 220. ) ); diffuseColor.rgb = mix( diffuseColor.rgb, uRug, clamp( mo * .75 + st * .55, 0., .8 ) ); diffuseColor.rgb *= .80 + .34 * we;`,
  stone: `float ve = n3( vW * 2.1 + 2.2 * n3( vW * 3.7 ) ); float li = smoothstep( .055, .0, abs( ve - .5 ) ); diffuseColor.rgb *= 1. + ( uVein - 1. ) * li * .7; diffuseColor.rgb *= .94 + .1 * n3( vW * 9. );`,
  tile: `vec2 tu = abs( vNw.y ) > .6 ? vW.xz : ( abs( vNw.x ) > abs( vNw.z ) ? vW.zy : vW.xy ); vec2 tq = tu / vec2( .16, abs( vNw.y ) > .6 ? .16 : .08 ); tq.x += .5 * mod( floor( tq.y ), 2. ) * step( abs( vNw.y ), .6 ); float tn = hh( vec3( floor( tq ), 2. ) ); diffuseColor.rgb *= .80 + .34 * tn; gv = max( groove( tq.x, .03 ), groove( tq.y, .045 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .80, .77, .70 ), gv * .8 );`,
  paint: `diffuseColor.rgb *= .97 + .05 * n3( vW * 3. );`,
};
const KIND = { teakf: 'planks', teak: 'planks', oak: 'grain', walnut: 'grain', teak2: 'grain', lacq: 'groove', green: 'groove', ceil: 'paint', stone: 'stone', stone2: 'stone', tilew: 'tile', tilef: 'tile', tile: 'tile', rug1: 'rug', rug2: 'rug', rug3: 'rug', linen: 'weave', sand: 'weave', rust: 'weave', sea: 'weave', moss: 'weave', wine: 'weave', mustard: 'weave', white: 'weave', cloth: 'weave', cloth2: 'weave' };
const TWO = /^(linen|sand|leaf|leaf2|rust|walnut|cloth|teak2|white|green|sea|moss|mustard)$/;

// the same finishes a little lighter than they were baked: rooms at sea are bright
const PAINT = { green: '#4A6A62', walnut: '#7C5A40', teakf: '#C9AB8A', moss: '#68724C', cap: '#A89F8D', capl: '#7C7566', stone2: '#446B63' };

export function surface(src, U, { map, env, shell, grow } = {}) {
  const n = src.name, kind = KIND[n], m = new MeshStandardMaterial({ name: n, color: (env && PAINT[n]) || src.color, roughness: src.roughness, metalness: src.metalness }); if (TWO.test(n) && !shell) m.side = 2;
  if (env) { m.envMap = env; m.envMapIntensity = src.metalness > 0.5 ? 1.15 : 0.55; }
  if (map) m.defines = { ...m.defines, USE_UV: '' }; else m.vertexColors = true;
  const inside = !!env;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); if (map) { s.uniforms.tSky = map.sky; s.uniforms.tLamp = map.lamp; }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n#define USE_COLOR_ALPHA_\nvarying vec3 vW, vNw; ${map ? '' : 'varying float vLamp;'} uniform float uRise, uFloor, uGrow; uniform vec2 uFrom; varying float vShow;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${map ? '' : '#ifdef USE_COLOR_ALPHA\n vLamp = color.a;\n#else\n vLamp = 0.;\n#endif\n'} vNw = normalize( mat3( modelMatrix ) * objectNormal ); vShow = 1.;`)
      .replace('#include <project_vertex>', `vec4 wP = modelMatrix * vec4( transformed, 1. ); vW = wP.xyz; ${shell ? 'wP.y = min( wP.y, uFloor + uRise );' : ''} ${grow ? 'float gd = uGrow - distance( wP.xz, uFrom ); vShow = clamp( gd / 3.2, 0., 1. ); float gk = 1. - vShow; wP.y += gk * gk * 1.3;' : ''} vec4 mvPosition = viewMatrix * wP; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW, vNw; varying float vShow; ${map ? 'uniform sampler2D tSky, tLamp; uniform float uFlat;' : 'varying float vLamp;'} uniform vec3 uSkyC; uniform float uLamp, uGone, uHot; const float uPlank = ${n === 'teak' ? '.17' : '.145'}; const vec3 uCaulk = vec3( ${n === 'teak' ? '.34, .32, .32' : '.45, .40, .36'} ); const vec3 uRug = vec3( ${{ rug1: '.34, .24, .16', rug2: '.72, .70, .60', rug3: '.83, .62, .40' }[n] || '1.'} ); const float uVein = ${n === 'stone2' ? '2.1' : '.70'}; float gv = 0., fuzz = 0.;\n${NOISE}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n float ign = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); if( ign < uGone || ign > vShow + .001 ) discard;`)
      .replace('#include <color_fragment>', kind ? `{ ${P[kind]} }` : '')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, .9, gv * .8 );`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        ${map ? 'vec3 bs = texture2D( tSky, vUv ).rgb, bl = texture2D( tLamp, vUv ).rgb; bs = mix( bs, vec3( .5 ), uFlat ); bl = mix( bl, vec3( .35 ), uFlat );' : 'vec3 bs = vColor.rgb, bl = vec3( vLamp ) * vec3( 1., .87, .70 );'}
        bs *= bs * 1.25; bl *= bl * 1.25; irradiance += bs * uSkyC + bl * uLamp * vec3( 1., .84, .66 ) * 3.14; ${inside ? 'irradiance += uSkyC * .06;' : ''} iblIrradiance *= 0.;
        float occ = smoothstep( 0., .45, dot( bs + bl * uLamp * .4, vec3( .333 ) ) ); ${n === 'mirror' ? '' : `radiance *= mix( ${inside ? '.18' : '.25'}, 1., occ );`}
        if( fuzz > .5 ){ float rim = pow( 1. - abs( dot( normal, normalize( vViewPosition ) ) ), 2.5 ); irradiance *= 1. + .55 * rim; radiance *= .2; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += uHot * ( diffuseColor.rgb * .30 + vec3( .10, .045, .012 ) );`);
  };
  m.customProgramCacheKey = () => ['s', n, !!map, inside, !!shell, !!grow].join();
  return m;
}
// Lampshades and hidden cove strips
export function glow(U) {
  const m = new MeshStandardMaterial({ color: '#2a2118', roughness: 1 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNw = normalize( mat3( modelMatrix ) * objectNormal );'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamp, uGone; varying vec3 vNw;').replace('#include <clipping_planes_fragment>', 'if( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) < uGone ) discard;').replace('#include <emissivemap_fragment>', 'float gf = .62 + .38 * abs( dot( normalize( vViewPosition ), normal ) ); totalEmissiveRadiance += vec3( 1., .70, .38 ) * gf * ( .34 + .62 * min( uLamp, 1.6 ) );'); };
  m.customProgramCacheKey = () => 'glow'; return m;
}
// Windows from outside: dark glass that mirrors the sky, with rooms behind it lit bay by bay
export function windows(U, uWin) {
  const m = new MeshPhysicalMaterial({ color: '#0B1A20', roughness: 0.05, metalness: 0, specularIntensity: 1, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.03 }); m.defines = { ...m.defines, USE_UV: '' };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uWin }); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uWin, uHot, uGone; ${NOISE}`).replace('#include <clipping_planes_fragment>', 'if( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) < uGone ) discard;').replace('#include <emissivemap_fragment>', `
    vec2 g = vec2( vUv.x * 128., vUv.y * 32. ); float room = floor( g.x / 2. ); float r = hh( vec3( room, floor( vUv.y * 8. ), 1. ) ); float on = max( step( r, uWin ), smoothstep( r * .7, r * .7 + .3, uHot ) ); float v = fract( g.y ); float x = fract( g.x );
    float cur = smoothstep( .10 + .16 * hh( vec3( floor( g.x ), 2., r ) ), .09, min( x, 1. - x ) ) * step( .35, hh( vec3( floor( g.x ), 7., 1. ) ) ); vec3 w = mix( vec3( 1., .50, .16 ), vec3( 1., .74, .42 ), smoothstep( .1, 1., v ) ) * ( .28 + .85 * v * v ); w *= mix( 1., .62, cur ); w *= .72 + .5 * hh( vec3( room, 9., 4. ) ); totalEmissiveRadiance += w * on * ( .55 + .35 * uHot );`); };
  m.customProgramCacheKey = () => 'win'; return m;
}
// Clear glass for the deck that is open, and for the balustrades
export function clear(U, tint = '#DDF1F0', opacity = 0.1) {
  const m = new MeshPhysicalMaterial({ color: tint, roughness: 0.04, transparent: true, opacity, envMapIntensity: 1.2, depthWrite: false, side: 2 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGone, uHot;').replace('#include <opaque_fragment>', 'diffuseColor.a = min( .85, diffuseColor.a + .5 * dot( radiance, vec3( .333 ) ) * .35 ) * ( 1. - uGone ); outgoingLight += uHot * vec3( .30, .16, .06 );\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'clear'; return m;
}
// Pool water: tiles seen through a moving surface
export function pool(U, uTime, indoor) {
  const m = new MeshStandardMaterial({ color: '#1C7F8C', roughness: 0.05, envMapIntensity: indoor ? 0.5 : 0.9 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uTime }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime, uGone, uLamp; uniform vec3 uSkyC; varying vec3 vW; ${NOISE}`)
      .replace('#include <clipping_planes_fragment>', 'if( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) < uGone ) discard;')
      .replace('#include <color_fragment>', `vec3 V0 = normalize( cameraPosition - vW ); vec2 wv = vec2( n3( vec3( vW.xz * 1.6, uTime * .5 ) ), n3( vec3( vW.zx * 1.6 + 9., uTime * .5 ) ) ) - .5; vec2 fl = vW.xz - V0.xz / max( V0.y, .25 ) * .95 + wv * .30; vec2 tg = fl / .30; float gr = max( groove( tg.x, .04 ), groove( tg.y, .04 ) ); float tn = hh( vec3( floor( tg ), 1. ) );
        vec3 q = vec3( fl * 1.7 + wv, uTime * .35 ); float ca = pow( 1. - abs( 2. * n3( q ) - 1. ), 7. ) + .7 * pow( 1. - abs( 2. * n3( q * 1.8 + 5. ) - 1. ), 7. ); diffuseColor.rgb = mix( vec3( .10, .46, .52 ), vec3( .20, .64, .66 ), tn ) * ( 1. - .25 * gr ) * ( .82 + .75 * ca );`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize( normal + ( viewMatrix * vec4( wv.x * .10, 0., wv.y * .10, 0. ) ).xyz );')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n irradiance += uSkyC * ${indoor ? '.34' : '.8'} + vec3( .45, .95, 1. ) * uLamp * ${indoor ? '1.5' : '.55'}; iblIrradiance *= 0.;`); };
  m.customProgramCacheKey = () => 'pool' + indoor; return m;
}
