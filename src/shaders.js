import * as THREE from 'three';
import {
  createNeuralPulseUniforms,
  injectNeuralPulseShader,
  createPulseGridOverlayMaterial,
  createHologramMaterial,
  createVolumetricShaftMaterial,
  createPlasmaFireMaterial,
  createShockwaveRing,
  createTowerBeacon,
  createAmbientDataMotes,
  AtelierFilmShader
} from './graphics/Shaders.js?v=4.0';

export {
  createNeuralPulseUniforms,
  injectNeuralPulseShader,
  createPulseGridOverlayMaterial,
  createHologramMaterial,
  createVolumetricShaftMaterial,
  createPlasmaFireMaterial,
  createShockwaveRing,
  createTowerBeacon,
  createAmbientDataMotes,
  AtelierFilmShader
};

export function createFireShaderMaterial() {
  return createPlasmaFireMaterial();
}

export function createVolumetricBeamMaterial(colorHex, initialOpacity = 0.22) {
  return createVolumetricShaftMaterial(colorHex, initialOpacity);
}

/**
 * Upgraded Obsidian Mirror Persian Reflecting Pool & Luminous Waterfall Shader
 */
export function createPersianWaterMaterial(isWaterfall = false) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWaterfall: { value: isWaterfall ? 1.0 : 0.0 }
    },
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      uniform float uWaterfall;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vec3 p = position;
        if (uWaterfall < 0.5) {
          p.y += sin(p.x * 2.4 + uTime * 2.1) * 0.012 + cos(p.z * 2.4 - uTime * 1.8) * 0.012;
        }
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWaterfall;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float speed = uWaterfall > 0.5 ? 2.5 : 0.42;
        vec2 uv1 = vUv * vec2(5.0, 9.0) + vec2(0.0, uTime * speed);
        vec2 uv2 = vUv * vec2(8.5, 13.0) - vec2(uTime * 0.16, -uTime * speed * 1.25);
        float w1 = noise(uv1);
        float w2 = noise(uv2);
        float w = w1 * 0.58 + w2 * 0.42;

        // Sharp bioluminescent caustic lattice on dark obsidian mirror water
        float caustic = pow(clamp(1.0 - abs(w1 - w2) * 2.0, 0.0001, 1.0), 4.0);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(max(0.0001, 1.0 - abs(dot(normalize(vNormalW), viewDir))), 2.5);

        vec3 deepObsidian = vec3(0.025, 0.08, 0.13);
        vec3 cyanShallow = vec3(0.05, 0.48, 0.58);
        vec3 col = mix(deepObsidian, cyanShallow, smoothstep(0.28, 0.80, w));

        col += vec3(0.0, 0.94, 1.0) * caustic * (uWaterfall > 0.5 ? 0.55 : 0.36);
        col += vec3(0.75, 0.92, 1.0) * fresnel * 0.42;

        float sparkle = smoothstep(0.78, 0.95, w);
        col += vec3(1.0, 0.86, 0.56) * sparkle * (uWaterfall > 0.5 ? 0.72 : 0.32);

        gl_FragColor = vec4(col, uWaterfall > 0.5 ? 0.86 : 0.90);
      }
    `
  });
}

/**
 * Upgraded Nocturnal Cyber-Garden Wind Foliage Material (supports InstancedMesh + subtle bioluminescent tip glow)
 */
export function createWindFoliageMaterial(colorHex, timeUniform) {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.46,
    metalness: 0.22,
    flatShading: true
  });
  mat.customProgramCacheKey = () => `atelier-wind-foliage-${colorHex}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = 'uniform float uTime;\nvarying float vTipHeight;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vTipHeight = clamp(position.y * 0.55 + 0.5, 0.0, 1.0);
      vec4 instW = vec4(0.0, 0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        instW = instanceMatrix * instW;
      #endif
      float phase = instW.x * 0.35 + instW.z * 0.35;
      float sway = sin(uTime * 1.75 + position.y * 0.85 + phase) * 0.075 * max(0.0, position.y + 0.4);
      transformed.x += sway;
      transformed.z += cos(uTime * 1.35 + position.z * 0.75 + phase) * 0.048 * max(0.0, position.y + 0.4);
      `
    );
    shader.fragmentShader = 'varying float vTipHeight;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(0.0, 0.24, 0.28) * pow(max(0.0001, vTipHeight), 2.2);
      `
    );
  };
  return mat;
}
