// Surfaces for the street: baked sky light under a real-time sun, with brick courses, clapboards and evening light done in the shader.
import { MeshBasicMaterial, MeshPhysicalMaterial, NoColorSpace, TextureLoader } from 'three';

export const u = { sky: { value: 1.75 }, lit: { value: 0 }, paint: { value: 0 } };
const loader = new TextureLoader();
export const lightTexture = (url) => loader.loadAsync(url).then((t) => { t.flipY = false; t.colorSpace = NoColorSpace; t.anisotropy = 8; return t; });

const BRICK = `
  float bh( vec2 p ){ return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  // returns xy: tilt for the normal, z: mortar amount, w: per brick value
  vec4 bricks( vec2 p ){ vec2 s = vec2( .30, .105 ); vec2 g = p / s; g.x += .5 * mod( floor( g.y ), 2. ); vec2 id = floor( g ), f = fract( g ); vec2 w = fwidth( p / s ); vec2 m = vec2( .035, .10 );
    vec2 e = smoothstep( vec2( 0. ), m + w, f ) * smoothstep( vec2( 0. ), m + w, 1. - f ); float far = clamp( 1.3 - 2.2 * max( w.x, w.y ), 0., 1. );
    vec2 t = ( smoothstep( m + w, vec2( 0. ), f ) - smoothstep( m + w, vec2( 0. ), 1. - f ) ) * far; return vec4( -t, ( 1. - e.x * e.y ) * far, bh( id ) ); }`;

export function applySurface(mat, map) {
  const n = mat.name, brick = /^(brick|chim)/.test(n), clap = /^clap/.test(n), paint = n === 'brickE', cloth = n === 'cloth', inside = cloth || n === 'blind';
  mat.vertexColors = !map; if (map) mat.defines = { ...mat.defines, USE_UV: '' };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uSky = u.sky; s.uniforms.uLit = u.lit; s.uniforms.uPaint = u.paint; if (map) s.uniforms.tLight = { value: map };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uSky, uLit, uPaint; varying vec3 vW; vec4 bk = vec4( 0. );\n${map ? 'uniform sampler2D tLight;' : ''}${brick ? BRICK : ''}`)
      .replace('#include <color_fragment>', `
        ${brick ? `bk = bricks( vW.xy ); vec3 raw = diffuseColor.rgb;
          diffuseColor.rgb *= .80 + .42 * bk.w; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .62, .58, .66 ), step( .93, bk.w ) * .8 );
          diffuseColor.rgb = mix( diffuseColor.rgb, raw * .62 + .10, bk.z * .75 );` : ''}
        ${paint ? `{ float edge = 11.6 - uPaint * ( 5.6 + .5 * sin( vW.x * 2.1 ) + .22 * sin( vW.x * 9. ) + .12 * sin( vW.x * 23. + vW.y * 3. ) ); float k = smoothstep( edge - .05, edge + .05, vW.y ) * step( .001, uPaint ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .045, .16, .122 ) * ( .92 + .16 * bk.w ) * ( 1. - .28 * bk.z ), k ); }` : ''}
        ${clap ? 'float cl = fract( vW.y / .17 ); float cw = fwidth( vW.y / .17 ); float cf = clamp( 1.4 - 2. * cw, 0., 1. ); diffuseColor.rgb *= 1. - .5 * cf * smoothstep( .86 - cw, 1., cl );' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${brick ? 'normal = normalize( normal + ( viewMatrix * vec4( bk.x * .55 + ( bk.w - .5 ) * .10, bk.y * .55 + ( fract( bk.w * 7. ) - .5 ) * .10, 0., 0. ) ).xyz );' : ''}
        ${clap ? 'normal = normalize( normal + ( viewMatrix * vec4( 0., .16 * cf, 0., 0. ) ).xyz );' : ''}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        vec3 baked = ${map ? 'texture2D( tLight, vUv ).rgb' : 'vColor.rgb'}; baked *= baked * 1.25;${inside ? 'baked = max( baked, vec3( .30, .26, .27 ) );' : ''}
        irradiance += baked * uSky; iblIrradiance *= 0.0; radiance *= mix( .25, 1., smoothstep( 0., .5, dot( baked, vec3( .333 ) ) ) );`)
      .replace('#include <emissivemap_fragment>', cloth ? '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3( 1., .43, .10 ) * .62 * smoothstep( 0., .05, uLit * 1.08 - ( vW.x + 30. ) / 60. );' : '#include <emissivemap_fragment>');
  };
  mat.customProgramCacheKey = () => [inside, !!map, brick, clap, paint, cloth].join();
}

// The room behind each window. uv.x holds when its light comes on (0 = nobody home).
export function glowMaterial() {
  const m = new MeshBasicMaterial({ toneMapped: false }); m.defines = { USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.uLit = u.lit;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit;')
      .replace('#include <map_fragment>', `float on = step( .001, vUv.x ) * smoothstep( vUv.x, vUv.x + .02, uLit * 1.03 );
        vec3 warm = mix( vec3( 1., .47, .09 ), vec3( 1., .66, .21 ), smoothstep( 0., .9, vUv.y ) ); diffuseColor.rgb = mix( vec3( .022, .016, .026 ) + .02 * vUv.y, warm, on );`);
  };
  return m;
}

// Old glass: thin, slightly wavy, catching the sky.
export function glassMaterial() {
  const m = new MeshPhysicalMaterial({ color: '#2A1B28', roughness: 0.04, transparent: true, opacity: 0.11, envMapIntensity: 1.1, specularIntensity: 1, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize( normal + .05 * vec3( sin( vW.x * 5.1 + sin( vW.y * 3.7 ) * 1.4 ), sin( vW.y * 4.3 + sin( vW.x * 2.9 ) ), 0. ) + .10 * vec3( sin( floor( vW.x * .9 ) * 3.1 ), cos( floor( vW.y * .8 ) * 5.3 ), 0. ) );');
  };
  return m;
}
