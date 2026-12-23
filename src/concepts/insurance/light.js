// Baked sky light with colour bounce (texture for big surfaces, vertex colours for small parts) under a real-time sun.
import { NoColorSpace, TextureLoader } from 'three';

export const sky = { value: 2.5 };
const loader = new TextureLoader();
export const lightTexture = (url) => loader.loadAsync(url).then((t) => { t.flipY = false; t.colorSpace = NoColorSpace; t.anisotropy = 8; return t; });

export function applyBaked(mat, map) {
  mat.vertexColors = !map;
  if (map) mat.defines = { ...mat.defines, USE_UV: '' };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uSky = sky;
    if (map) s.uniforms.tLight = { value: map };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uSky;\n${map ? 'uniform sampler2D tLight;' : ''}`)
      .replace('#include <color_fragment>', '')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        vec3 baked = ${map ? 'texture2D( tLight, vUv ).rgb' : 'vColor.rgb'};
        baked *= baked * 1.25;
        irradiance += baked * uSky;
        iblIrradiance *= 0.0;
        radiance *= mix( 0.3, 1.0, smoothstep( 0.0, 0.5, dot( baked, vec3( 0.333 ) ) ) );`);
  };
  mat.customProgramCacheKey = () => (map ? 'baked-map' : 'baked-vertex');
}
