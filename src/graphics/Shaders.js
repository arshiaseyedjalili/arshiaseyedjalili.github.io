import * as THREE from 'three';

/**
 * Shared real-time uniforms driving the Obsidian Neural Pulse Ground Shader
 * across all 5 architectural biomes.
 */
export function createNeuralPulseUniforms() {
  return {
    uTime: { value: 0 },
    uPlayerPos: { value: new THREE.Vector3(1.55, 0, 30.8) },
    uPlayerSpeed: { value: 0 },
    uPulseOrigin: { value: new THREE.Vector3(0, 0, 27.5) },
    uPulseTime: { value: -20.0 },
    uPulseColor: { value: new THREE.Color(0x00f0ff) },
    uGridIntensity: { value: 1.0 }
  };
}

/**
 * Injects world-space recessed neural circuit lines, player-proximity floor reveal,
 * and expanding POI data pulse waves into any MeshStandardMaterial / MeshPhysicalMaterial.
 * Supports both regular Mesh and InstancedMesh seamlessly.
 */
export function injectNeuralPulseShader(material, uniforms, options = {}) {
  const {
    gridScale = 2.0,
    accentColor = 0x00f0ff,
    secondaryColor = 0x7b61ff,
    intensity = 1.0,
    cacheKey = 'atelier-neural-pulse-v4'
  } = options;

  const uGridScale = { value: gridScale };
  const uGridAccent = { value: new THREE.Color(accentColor) };
  const uGridSecondary = { value: new THREE.Color(secondaryColor) };
  const uPulseStrength = { value: intensity };

  material.customProgramCacheKey = () => `${cacheKey}-${gridScale.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uPlayerPos = uniforms.uPlayerPos;
    shader.uniforms.uPlayerSpeed = uniforms.uPlayerSpeed;
    shader.uniforms.uPulseOrigin = uniforms.uPulseOrigin;
    shader.uniforms.uPulseTime = uniforms.uPulseTime;
    shader.uniforms.uPulseColor = uniforms.uPulseColor;
    shader.uniforms.uGridIntensity = uniforms.uGridIntensity;
    shader.uniforms.uGridScale = uGridScale;
    shader.uniforms.uGridAccent = uGridAccent;
    shader.uniforms.uGridSecondary = uGridSecondary;
    shader.uniforms.uPulseStrength = uPulseStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vAtelierWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 atelierWp = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          atelierWp = instanceMatrix * atelierWp;
        #endif
        atelierWp = modelMatrix * atelierWp;
        vAtelierWorldPos = atelierWp.xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uPlayerPos;
        uniform float uPlayerSpeed;
        uniform vec3 uPulseOrigin;
        uniform float uPulseTime;
        uniform vec3 uPulseColor;
        uniform float uGridIntensity;
        uniform float uGridScale;
        uniform vec3 uGridAccent;
        uniform vec3 uGridSecondary;
        uniform float uPulseStrength;
        varying vec3 vAtelierWorldPos;

        float atelierGridMask(vec2 coord, float thickness) {
          vec2 cell = abs(fract(coord - 0.5) - 0.5);
          vec2 fw = max(fwidth(coord), vec2(0.002));
          vec2 line = 1.0 - smoothstep(fw * 0.35, fw * thickness + 0.012, cell);
          return max(line.x, line.y);
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec2 wpXZ = vAtelierWorldPos.xz;
        float minorGrid = atelierGridMask(wpXZ / uGridScale, 1.35);
        float majorGrid = atelierGridMask(wpXZ / (uGridScale * 3.0), 1.85);

        // Micro circuit intersection nodes at major intersections
        vec2 majorFrac = abs(fract(wpXZ / (uGridScale * 3.0) - 0.5) - 0.5);
        float nodeDot = 1.0 - smoothstep(0.012, 0.048, length(majorFrac));

        // Player proximity interactive light reveal
        float pDist = length(wpXZ - uPlayerPos.xz);
        float playerReveal = exp(-pDist * pDist * 0.028) * (0.72 + clamp(uPlayerSpeed * 0.08, 0.0, 0.45));
        float playerRing = (1.0 - smoothstep(0.0, 0.32, abs(pDist - (1.45 + sin(uTime * 2.2) * 0.14)))) * 0.45;

        // Ambient traveling neural data waves down the atelier axis
        float waveA = pow(max(0.0001, 0.5 + 0.5 * sin(wpXZ.y * 0.22 - uTime * 1.15 + wpXZ.x * 0.06)), 7.0);
        float waveB = pow(max(0.0001, 0.5 + 0.5 * sin(wpXZ.x * 0.28 + wpXZ.y * 0.14 + uTime * 0.85)), 9.0);
        float ambientTrace = 0.055 + waveA * 0.26 + waveB * 0.14;

        // Triggered radial shockwave wave from activated POI / teleport origin
        float pulseAge = max(0.0, uTime - uPulseTime);
        float pulseFade = exp(-pulseAge * 1.35) * step(0.001, pulseAge) * step(pulseAge, 4.0);
        float pulseRadius = pulseAge * 12.5;
        float distToPulse = length(wpXZ - uPulseOrigin.xz);
        float pulseBand = exp(-pow((distToPulse - pulseRadius) * 0.72, 2.0)) * pulseFade;

        vec3 baseTone = mix(uGridAccent, uGridSecondary, 0.35 + 0.35 * sin(wpXZ.y * 0.045 + uTime * 0.35));
        float lineEnergy = minorGrid * (ambientTrace * 0.65 + playerReveal * 0.85)
                         + majorGrid * (ambientTrace * 1.15 + playerReveal * 1.25)
                         + nodeDot * (0.18 + playerReveal * 1.35);

        vec3 neuralGlow = baseTone * lineEnergy;
        neuralGlow += uGridAccent * playerRing * 0.55;
        neuralGlow += uPulseColor * pulseBand * (0.32 + minorGrid * 1.65 + majorGrid * 2.2 + nodeDot * 2.0);

        // Soft distance horizon attenuation so far fog blends cleanly
        float horizAtten = clamp(1.0 - pDist * 0.011, 0.18, 1.0);
        totalEmissiveRadiance += neuralGlow * uGridIntensity * uPulseStrength * horizAtten;`
      );
  };

  material.needsUpdate = true;
  return material;
}

/**
 * Standalone additive Pulse Grid Overlay for holographic bridges & architectural floor accents.
 */
export function createPulseGridOverlayMaterial(uniforms, colorHex = 0x00f0ff) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uPlayerPos: uniforms.uPlayerPos,
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.42 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uPlayerPos;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vec2 g = abs(fract(vWorldPos.xz * 0.5 - 0.5) - 0.5);
        float line = max(1.0 - smoothstep(0.01, 0.045, g.x), 1.0 - smoothstep(0.01, 0.045, g.y));
        float pDist = length(vWorldPos.xz - uPlayerPos.xz);
        float prox = exp(-pDist * 0.12);
        float wave = 0.5 + 0.5 * sin(vWorldPos.z * 0.5 - uTime * 2.2);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x))
                       * smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.86, 1.0, vUv.y));
        float alpha = line * (0.28 + wave * 0.35 + prox * 0.65) * uOpacity * edgeFade;
        gl_FragColor = vec4(uColor * (1.1 + prox * 0.8), alpha);
      }
    `
  });
}

/**
 * Holographic Energy & Fresnel Shader with animated scanlines, chromatic edge shimmer,
 * and proximity-driven highlight boost (uHighlight 0..1).
 */
export function createHologramMaterial({
  color = 0x00f0ff,
  secondaryColor = 0x7b61ff,
  opacity = 0.78,
  scanlineDensity = 42.0,
  fresnelPower = 2.4,
  pulseSpeed = 2.2
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uSecondaryColor: { value: new THREE.Color(secondaryColor) },
      uOpacity: { value: opacity },
      uScanlineDensity: { value: scanlineDensity },
      uFresnelPower: { value: fresnelPower },
      uPulseSpeed: { value: pulseSpeed },
      uHighlight: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        vWorldPos = wp.xyz;
        mat3 normMat = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          normMat = normMat * mat3(instanceMatrix);
        #endif
        vNormalW = normalize(normMat * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uSecondaryColor;
      uniform float uOpacity;
      uniform float uScanlineDensity;
      uniform float uFresnelPower;
      uniform float uPulseSpeed;
      uniform float uHighlight;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        float ndotv = abs(dot(N, V));
        float fresnel = pow(max(0.0001, 1.0 - ndotv), uFresnelPower);

        float scan = 0.72 + 0.28 * sin(vWorldPos.y * uScanlineDensity - uTime * uPulseSpeed * 3.0);
        float sweep = pow(max(0.0001, 0.5 + 0.5 * sin(vWorldPos.y * 2.2 - uTime * uPulseSpeed)), 5.0);
        float chromaMix = clamp(fresnel * 0.7 + 0.25 * sin(uTime * 1.4 + vWorldPos.y * 1.8), 0.0, 1.0);

        vec3 col = mix(uColor, uSecondaryColor, chromaMix * 0.55);
        col += vec3(0.18, 0.24, 0.35) * fresnel * fresnel;

        float energy = (0.24 + fresnel * 1.15 + sweep * 0.38) * scan;
        float boost = 1.0 + uHighlight * 0.85;
        float alpha = clamp(energy * uOpacity * (0.85 + uHighlight * 0.35), 0.0, 0.96);

        gl_FragColor = vec4(col * energy * boost * 1.15, alpha);
      }
    `
  });
}

/**
 * Animated Volumetric Light Shaft Shader with Fresnel edge feathering & subtle light curtain shimmer.
 */
export function createVolumetricShaftMaterial(colorHex = 0x00f0ff, initialOpacity = 0.18) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: initialOpacity }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(max(0.0001, abs(dot(normalize(vNormalW), normalize(vViewDir)))), 2.25);
        float vert = smoothstep(0.0, 0.24, vUv.y) * (1.0 - smoothstep(0.58, 1.0, vUv.y));
        float curtain = 0.82 + 0.18 * sin(vUv.x * 18.8495 + uTime * 0.85) * cos(vUv.y * 6.0 - uTime * 1.15);
        float alpha = edge * vert * curtain * uOpacity;
        gl_FragColor = vec4(uColor * 1.18, alpha);
      }
    `
  });
}

/**
 * Upgraded Holographic Neural Plasma Energy Flame Shader (replaces flat orange legacy fire).
 */
export function createPlasmaFireMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 1.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = clamp(uv.y, 0.0, 1.0);
        float swayX = sin(uTime * 6.8 + h * 5.2) * 0.12 + cos(uTime * 11.4 + h * 8.0) * 0.035;
        float swayZ = cos(uTime * 5.9 + h * 4.7) * 0.11;
        p.x += swayX * h * uPower;
        p.z += swayZ * h * uPower;
        p.y *= (0.88 + 0.26 * uPower);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vUv;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float n1 = vnoise(vec2(vUv.x * 4.5, vUv.y * 5.2 - uTime * 3.9));
        float n2 = vnoise(vec2(vUv.x * 9.5 + 2.1, vUv.y * 10.5 - uTime * 6.8));
        float center = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float taper = pow(max(0.0001, clamp(1.05 - vUv.y, 0.0, 1.0)), 0.92);
        float field = center * taper + (n1 * 0.44 + n2 * 0.24) - 0.16;

        float alpha = smoothstep(0.16, 0.82, field);
        alpha *= (1.0 - smoothstep(0.74, 1.0, vUv.y));
        alpha *= smoothstep(0.0, 0.08, vUv.y);

        // Obsidian Neural Plasma palette: electric cyan outer rim -> golden-amber body -> hot white core
        vec3 outerCyan = vec3(0.0, 0.85, 1.0);
        vec3 midAmber = vec3(1.0, 0.66, 0.22);
        vec3 hotCore = vec3(1.0, 0.96, 0.84);

        vec3 col = mix(outerCyan, midAmber, smoothstep(0.15, 0.56, field));
        col = mix(col, hotCore, smoothstep(0.58, 0.90, field));

        gl_FragColor = vec4(col * (1.28 + 0.42 * uPower), alpha * 0.94);
      }
    `
  });
}

/**
 * Expanding Fresnel Shockwave Ripple Ring triggered when player discovers/activates a station or teleports.
 */
export function createShockwaveRing(colorHex = 0x00f0ff, maxRadius = 6.5) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 1.0 },
      uColor: { value: new THREE.Color(colorHex) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);

        float lead = 0.08 + uProgress * 0.88;
        float ring1 = exp(-pow((r - lead) * 18.0, 2.0));
        float ring2 = exp(-pow((r - lead * 0.76) * 24.0, 2.0)) * 0.55;
        float ticks = 0.78 + 0.22 * sin(ang * 24.0 + uProgress * 8.0);

        float fade = (1.0 - smoothstep(0.55, 1.0, uProgress)) * smoothstep(0.0, 0.06, uProgress);
        float mask = (ring1 + ring2) * ticks * step(r, 1.0) * fade;
        vec3 col = mix(uColor, vec3(1.0), ring1 * 0.45);
        gl_FragColor = vec4(col * 1.65, mask * 0.92);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(maxRadius * 2, maxRadius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  mesh.renderOrder = 8;

  let progress = 1.0;
  let active = false;
  const duration = 1.15;

  return {
    mesh,
    get isActive() {
      return active;
    },
    trigger(x, y, z, newColorHex) {
      mesh.position.set(x, y + 0.08, z);
      if (newColorHex !== undefined) {
        mat.uniforms.uColor.value.set(newColorHex);
      }
      progress = 0.0;
      active = true;
      mat.uniforms.uProgress.value = 0.0;
      mesh.visible = true;
    },
    update(dt) {
      if (!active) return;
      progress += dt / duration;
      if (progress >= 1.0) {
        progress = 1.0;
        active = false;
        mesh.visible = false;
      }
      // Cubic ease-out expansion curve
      const eased = 1.0 - Math.pow(1.0 - progress, 3.0);
      mat.uniforms.uProgress.value = eased;
    },
    dispose() {
      mesh.geometry.dispose();
      mat.dispose();
    }
  };
}

/**
 * Towering vertical holographic light spire beacon + rising Fresnel telemetry rings
 * for landmark stage monuments.
 */
export function createTowerBeacon(colorHex = 0x00f0ff, height = 14.0, radius = 0.55) {
  const group = new THREE.Group();

  const shaftMat = createVolumetricShaftMaterial(colorHex, 0.16);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.45, radius * 1.35, height, 18, 1, true),
    shaftMat
  );
  shaft.position.y = height * 0.5;
  group.add(shaft);

  const filamentMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex).multiplyScalar(1.45),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const filament = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.055, radius * 0.075, height * 0.92, 8, 1, true),
    filamentMat
  );
  filament.position.y = height * 0.46;
  group.add(filament);

  const ringMat = createHologramMaterial({
    color: colorHex,
    secondaryColor: 0xffffff,
    opacity: 0.72,
    scanlineDensity: 20.0,
    fresnelPower: 1.8,
    pulseSpeed: 2.8
  });
  const ringGeo = new THREE.TorusGeometry(radius * 1.15, radius * 0.055, 8, 28);
  const rings = [0, 1].map((idx) => {
    const r = new THREE.Mesh(ringGeo, ringMat);
    r.rotation.x = Math.PI / 2;
    r.position.y = idx * (height * 0.45);
    group.add(r);
    return r;
  });

  let wake = 0.25;

  return {
    group,
    setWake(amount) {
      wake = THREE.MathUtils.clamp(amount, 0, 1);
      shaftMat.uniforms.uOpacity.value = 0.11 + wake * 0.18;
      filamentMat.opacity = 0.35 + wake * 0.45;
      ringMat.uniforms.uHighlight.value = wake;
    },
    update(time) {
      shaftMat.uniforms.uTime.value = time;
      ringMat.uniforms.uTime.value = time;
      rings.forEach((r, idx) => {
        const phase = ((time * (0.22 + wake * 0.18) + idx * 0.5) % 1.0);
        r.position.y = 0.4 + phase * (height * 0.78);
        const sc = 1.0 - phase * 0.48;
        r.scale.set(sc, sc, 1.0);
      });
    },
    dispose() {
      shaft.geometry.dispose();
      shaftMat.dispose();
      filament.geometry.dispose();
      filamentMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
    }
  };
}

/**
 * GPU-driven Curl-Noise Floating Data Motes (`THREE.Points`) that drift organically
 * around `anchorPos` across all 5 biomes with zero CPU per-frame loop!
 */
export function createAmbientDataMotes(count = 260, area = { x: 44, y: 14, z: 48 }) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const colorMix = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * area.x;
    positions[i * 3 + 1] = Math.random() * area.y;
    positions[i * 3 + 2] = (Math.random() - 0.5) * area.z;

    seeds[i * 3] = Math.random() * 6.28318;
    seeds[i * 3 + 1] = 0.35 + Math.random() * 0.95;
    seeds[i * 3 + 2] = Math.random();

    sizes[i] = 1.8 + Math.random() * 3.4;
    colorMix[i] = Math.random();
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAnchorPos: { value: new THREE.Vector3(0, 0, 22) },
      uArea: { value: new THREE.Vector3(area.x, area.y, area.z) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aSeed;
      attribute float aSize;
      attribute float aColorMix;
      uniform float uTime;
      uniform vec3 uAnchorPos;
      uniform vec3 uArea;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vColorMix;

      void main() {
        vColorMix = aColorMix;
        float t = uTime * 0.35 * aSeed.y + aSeed.x;

        // Smooth divergence-free trigonometric curl drift
        vec3 drift = vec3(
          sin(t * 1.15 + position.y * 0.45) * 1.45 + cos(t * 0.6 + position.z * 0.25) * 0.75,
          uTime * (0.28 + aSeed.z * 0.38) + sin(t * 0.9 + position.x * 0.35) * 0.55,
          cos(t * 1.05 + position.x * 0.4) * 1.45
        );

        // Wrap smoothly inside active bounding volume around player/sector anchor
        vec3 rel = position + drift - uAnchorPos;
        vec3 halfA = uArea * 0.5;
        vec3 wrapped = mod(rel + halfA, uArea) - halfA;
        vec3 worldPos = vec3(
          uAnchorPos.x + wrapped.x,
          uAnchorPos.y + mod(position.y + drift.y, uArea.y) + 0.35,
          uAnchorPos.z + wrapped.z
        );

        // Soft edge fade near volume borders so motes never pop in/out
        vec2 edge = 1.0 - smoothstep(halfA.xz * 0.72, halfA.xz, abs(wrapped.xz));
        float hNorm = clamp((worldPos.y - uAnchorPos.y) / uArea.y, 0.0, 1.0);
        float vFade = smoothstep(0.0, 0.14, hNorm) * (1.0 - smoothstep(0.80, 1.0, hNorm));
        float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + aSeed.y * 2.0) + aSeed.x * 4.0);
        vAlpha = edge.x * edge.y * vFade * twinkle;

        vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(1.0, -mvPos.z)), 1.5, 14.0);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying float vColorMix;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float r = length(c);
        if (r > 1.0) discard;
        float core = exp(-r * r * 4.2);

        vec3 cyan = vec3(0.0, 0.94, 1.0);
        vec3 violet = vec3(0.48, 0.38, 1.0);
        vec3 amber = vec3(1.0, 0.72, 0.30);

        vec3 col = vColorMix < 0.58
          ? mix(cyan, violet, vColorMix / 0.58)
          : mix(violet, amber, (vColorMix - 0.58) / 0.42);

        gl_FragColor = vec4(col * (1.25 + core * 0.6), core * vAlpha * 0.78);
      }
    `
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;

  return {
    points,
    setDensity(ratio) {
      const drawCount = Math.max(24, Math.min(count, Math.floor(count * ratio)));
      geo.setDrawRange(0, drawCount);
    },
    update(time, anchorPos) {
      mat.uniforms.uTime.value = time;
      if (anchorPos) {
        mat.uniforms.uAnchorPos.value.copy(anchorPos);
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    }
  };
}

/**
 * Custom Post-Processing Film Polish Shader (runs in linear HDR right before OutputPass):
 * subtle velocity-driven edge chromatic aberration, calibrated obsidian depth grading,
 * smooth vignette, and ultra-fine anti-banding dither grain.
 */
export const AtelierFilmShader = {
  name: 'AtelierFilmShader',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uChromatic: { value: 0.0006 },
    uVignette: { value: 0.26 },
    uGrain: { value: 0.008 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uChromatic;
    uniform float uVignette;
    uniform float uGrain;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    float sanitizeChannel(float x) {
      return (x >= 0.0 && x < 65000.0) ? min(x, 16.0) : 0.0;
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);
      vec2 offset = centered * r2 * uChromatic * 2.4;

      float r = sanitizeChannel(texture2D(tDiffuse, vUv + offset).r);
      float g = sanitizeChannel(texture2D(tDiffuse, vUv).g);
      float b = sanitizeChannel(texture2D(tDiffuse, vUv - offset).b);
      vec3 col = vec3(r, g, b);

      // Subtle Obsidian Atelier cool-shadow / crisp-highlight balance
      vec3 shadowTint = vec3(0.97, 0.99, 1.03);
      vec3 highTint = vec3(1.015, 1.005, 0.995);
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col *= mix(shadowTint, highTint, smoothstep(0.08, 0.65, lum));

      // Calibrated cinematic vignette
      float vig = clamp(1.0 - r2 * uVignette * 2.2, 0.62, 1.0);
      col *= vig;

      // Ultra-subtle film dither to prevent dark-obsidian 8-bit color banding
      float n = (rand(vUv * 512.0 + fract(uTime) * 17.0) - 0.5) * uGrain;
      col = max(vec3(0.0), col + n * (0.35 + 0.65 * smoothstep(0.0, 0.25, lum)));

      gl_FragColor = vec4(col, 1.0);
    }
  `
};

/**
 * Fused Film Polish + Native Tone Mapping (AgX/ACES) + sRGB Output Shader.
 * Replaces the separate Film ShaderPass + OutputPass with a single full-screen pass
 * while preserving exact calibrated AgX tone mapping and Obsidian Atelier grading.
 */
export const AtelierFilmOutputShader = {
  name: 'AtelierFilmOutputShader',
  uniforms: {
    tDiffuse: { value: null },
    toneMappingExposure: { value: 1.08 },
    uTime: { value: 0 },
    uChromatic: { value: 0.0006 },
    uVignette: { value: 0.26 },
    uGrain: { value: 0.008 },
    uFilmEnabled: { value: 1.0 }
  },
  vertexShader: /* glsl */ `
    precision highp float;
    uniform mat4 modelViewMatrix;
    uniform mat4 projectionMatrix;
    attribute vec3 position;
    attribute vec2 uv;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uChromatic;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uFilmEnabled;

    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>

    varying vec2 vUv;

    float randFilm(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    float sanitizeCh(float x) {
      return (x >= 0.0 && x < 65000.0) ? min(x, 16.0) : 0.0;
    }

    void main() {
      vec3 col;
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);

      if (uFilmEnabled > 0.5) {
        vec2 offset = centered * r2 * uChromatic * 2.4;
        float r = sanitizeCh(texture2D(tDiffuse, vUv + offset).r);
        float g = sanitizeCh(texture2D(tDiffuse, vUv).g);
        float b = sanitizeCh(texture2D(tDiffuse, vUv - offset).b);
        col = vec3(r, g, b);

        // Subtle Obsidian Atelier cool-shadow / crisp-highlight balance
        vec3 shadowTint = vec3(0.97, 0.99, 1.03);
        vec3 highTint = vec3(1.015, 1.005, 0.995);
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col *= mix(shadowTint, highTint, smoothstep(0.08, 0.65, lum));

        // Calibrated cinematic vignette
        float vig = clamp(1.0 - r2 * uVignette * 2.2, 0.62, 1.0);
        col *= vig;
      } else {
        vec4 s = texture2D(tDiffuse, vUv);
        col = vec3(sanitizeCh(s.r), sanitizeCh(s.g), sanitizeCh(s.b));
      }

      // Native Three.js HDR Tone Mapping
      #ifdef LINEAR_TONE_MAPPING
        col = LinearToneMapping(col);
      #elif defined(REINHARD_TONE_MAPPING)
        col = ReinhardToneMapping(col);
      #elif defined(CINEON_TONE_MAPPING)
        col = CineonToneMapping(col);
      #elif defined(ACES_FILMIC_TONE_MAPPING)
        col = ACESFilmicToneMapping(col);
      #elif defined(AGX_TONE_MAPPING)
        col = AgXToneMapping(col);
      #elif defined(NEUTRAL_TONE_MAPPING)
        col = NeutralToneMapping(col);
      #endif

      vec4 outColor = vec4(col, 1.0);

      // Display Color Space Transfer (Linear -> sRGB)
      #ifdef SRGB_TRANSFER
        outColor = sRGBTransferOETF(outColor);
      #endif

      // Ultra-subtle display-space anti-banding dither grain
      if (uFilmEnabled > 0.5) {
        float lumDisp = dot(outColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float n = (randFilm(vUv * 512.0 + fract(uTime) * 17.0) - 0.5) * uGrain;
        outColor.rgb = clamp(outColor.rgb + n * (0.35 + 0.65 * smoothstep(0.0, 0.25, lumDisp)), 0.0, 1.0);
      }

      gl_FragColor = outColor;
    }
  `
};

/**
 * Patches any MeshStandardMaterial / MeshPhysicalMaterial to simulate billowing cloth wind
 * + exact analytic surface normal `normalize(cross(dPdu, dPdv))` 100% on the GPU (0 CPU cost!).
 * Assumes banner PlaneGeometry translated so pole edge sits at local x = 0..flagW, y = -flagH/2..+flagH/2.
 *
 * @param {THREE.Material} material
 * @param {object} [options]
 * @param {number} [options.flagW=2.42]
 * @param {number} [options.flagH=1.38]
 * @param {{ value: number }} [options.uTime] - Shared time uniform (e.g. shared.neuralPulseUniforms.uTime).
 * @param {number} [options.windAmp=1.0]
 * @returns {THREE.Material}
 */
export function patchFlagWindShader(material, {
  flagW = 2.42,
  flagH = 1.38,
  uTime = null,
  windAmp = 1.0
} = {}) {
  const timeUniform = (uTime && typeof uTime === 'object' && 'value' in uTime)
    ? uTime
    : { value: 0 };
  const uFlagSize = { value: new THREE.Vector2(Math.max(0.01, flagW), Math.max(0.01, flagH)) };
  const uWindAmp = { value: windAmp };

  material.userData.uFlagTime = timeUniform;
  material.userData.flagWindUniforms = { uFlagTime: timeUniform, uFlagSize, uWindAmp };
  material.customProgramCacheKey = () => `atelier-flag-wind-v1-${flagW.toFixed(2)}-${flagH.toFixed(2)}`;

  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile(shader, renderer);

    shader.uniforms.uFlagTime = timeUniform;
    shader.uniforms.uFlagSize = uFlagSize;
    shader.uniforms.uWindAmp = uWindAmp;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uFlagTime;
      uniform vec2 uFlagSize;
      uniform float uWindAmp;

      void atelierComputeFlag(vec3 p, out vec3 outPos, out vec3 outNorm) {
        float u = clamp(p.x / uFlagSize.x, 0.0, 1.0);
        float v = clamp((p.y + uFlagSize.y * 0.5) / uFlagSize.y, 0.0, 1.0);
        float uSafe = max(u, 0.0005);
        float pinMask = step(0.0001, u);
        float env = pow(uSafe, 1.22) * pinMask;
        float dEnvDu = 1.22 * pow(uSafe, 0.22) * pinMask;

        float ph1 = u * 5.4 - uFlagTime * 3.3;
        float ph2 = u * 10.2 - uFlagTime * 5.8 + v * 2.4;
        float ph3 = u * 4.2 - uFlagTime * 2.5;

        float w1 = sin(ph1) * 0.22;
        float w2 = sin(ph2) * 0.068;
        float waveZ = (w1 + w2) * env * uWindAmp;
        float drapeY = (-pow(uSafe, 1.55) * 0.14 * pinMask + cos(ph3) * 0.042 * env) * uWindAmp;

        outPos = vec3(max(0.0, p.x), p.y + drapeY, p.z + waveZ);

        float dWaveZDu = ((cos(ph1) * 5.4 * 0.22 + cos(ph2) * 10.2 * 0.068) * env + (w1 + w2) * dEnvDu) * uWindAmp;
        float dWaveZDv = (cos(ph2) * 2.4 * 0.068 * env) * uWindAmp;
        float dDrapeYDu = (-1.55 * pow(uSafe, 0.55) * 0.14 * pinMask
                          - sin(ph3) * 4.2 * 0.042 * env
                          + cos(ph3) * 0.042 * dEnvDu) * uWindAmp;

        vec3 dPdu = vec3(uFlagSize.x, dDrapeYDu, dWaveZDu);
        vec3 dPdv = vec3(0.0, uFlagSize.y, dWaveZDv);
        outNorm = normalize(cross(dPdu, dPdv));
      }`
    );

    if (shader.vertexShader.includes('#include <beginnormal_vertex>')) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vec3 _atelierFlagPosN;
        vec3 _atelierFlagNorm;
        atelierComputeFlag(position, _atelierFlagPosN, _atelierFlagNorm);
        objectNormal = _atelierFlagNorm;`
      );
    }

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 _atelierFlagPosV;
      vec3 _atelierFlagNormV;
      atelierComputeFlag(position, _atelierFlagPosV, _atelierFlagNormV);
      transformed = _atelierFlagPosV;`
    );
  };

  material.needsUpdate = true;
  return material;
}

/**
 * Patches architectural frosted MeshPhysicalMaterial with crisp zero-prepass Fresnel rim sheen
 * and grazing-angle opacity thickening (replaces expensive full-scene transmission pre-pass!).
 */
export function patchFrostedGlassFresnel(material, {
  rimColor = 0x5be8ff,
  rimIntensity = 0.42,
  fresnelPower = 2.5,
  edgeOpacityBoost = 0.24,
  cacheKey = 'atelier-frosted-fresnel-v1'
} = {}) {
  const uGlassRimColor = { value: new THREE.Color(rimColor) };
  const uGlassRimIntensity = { value: rimIntensity };
  const uGlassFresnelPower = { value: fresnelPower };
  const uGlassEdgeOpacity = { value: edgeOpacityBoost };

  material.userData.frostedUniforms = {
    uGlassRimColor,
    uGlassRimIntensity,
    uGlassFresnelPower,
    uGlassEdgeOpacity
  };
  material.customProgramCacheKey = () => cacheKey;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlassRimColor = uGlassRimColor;
    shader.uniforms.uGlassRimIntensity = uGlassRimIntensity;
    shader.uniforms.uGlassFresnelPower = uGlassFresnelPower;
    shader.uniforms.uGlassEdgeOpacity = uGlassEdgeOpacity;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uGlassRimColor;
        uniform float uGlassRimIntensity;
        uniform float uGlassFresnelPower;
        uniform float uGlassEdgeOpacity;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 _fgV = normalize(vViewPosition);
        float _fgNdotV = clamp(abs(dot(normalize(normal), _fgV)), 0.0, 1.0);
        float _fgF = pow(max(0.0001, 1.0 - _fgNdotV), uGlassFresnelPower);
        totalEmissiveRadiance += uGlassRimColor * (_fgF * uGlassRimIntensity);
        diffuseColor.a = clamp(diffuseColor.a + _fgF * uGlassEdgeOpacity, 0.0, 0.90);`
      );
  };

  material.needsUpdate = true;
  return material;
}

/**
 * Zero-CPU GPU Point Particle System for biome embers, dust motes, steam plumes, mist & fireflies.
 * Runs 100% in vertex/fragment shader driven solely by shared `uTime` uniform (zero CPU per-frame loop!).
 *
 * Modes:
 * - 'float': organic 3D bobbing & gentle twinkle around each particle's base position (motes, dust, fireflies)
 * - 'rise':  continuous vertical rising stream looping smoothly across [yMin, yMax] with sine drift (steam, mist)
 * - 'swirl': rising spiral vortex around `center` across [yMin, yMax] using `aSeed.z` as orbital radius (reactor embers)
 *
 * @param {object} options
 * @param {Float32Array} options.positions - Base xyz array (count * 3)
 * @param {Float32Array} [options.seeds] - Per-particle [phase, speed, extra] (count * 3)
 * @param {Float32Array} [options.sizes] - Per-particle size multiplier (count)
 * @param {Float32Array} [options.colors] - Optional per-particle RGB (count * 3)
 * @param {'float'|'rise'|'swirl'} [options.mode='float']
 * @param {number} [options.color=0x00f0ff]
 * @param {number|null} [options.secondaryColor=null]
 * @param {number} [options.opacity=0.82]
 * @param {number} [options.baseSize=16.0]
 * @param {number} [options.sway=0.45]
 * @param {number} [options.swayY=0.42]
 * @param {number} [options.yMin=0.0]
 * @param {number} [options.yMax=5.0]
 * @param {{x:number,y:number,z:number}|THREE.Vector3} [options.center]
 * @param {number} [options.swirlSpeed=0.9]
 * @param {number} [options.softness=3.8] - Radial Gaussian falloff (higher = tighter spark, lower = softer steam/mist)
 * @param {number} [options.blending=THREE.AdditiveBlending]
 * @param {{ value: number }} [options.uTime] - Pass shared.neuralPulseUniforms.uTime for 0-CPU auto-tick!
 * @returns {{ points: THREE.Points, geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, uTime: {value:number}, update(time:number): void, dispose(): void }}
 */
export function createGpuParticles({
  positions,
  seeds = null,
  sizes = null,
  colors = null,
  mode = 'float',
  color = 0x00f0ff,
  secondaryColor = null,
  opacity = 0.82,
  baseSize = 16.0,
  sway = 0.45,
  swayY = 0.42,
  yMin = 0.0,
  yMax = 5.0,
  center = null,
  swirlSpeed = 0.9,
  softness = 3.8,
  blending = THREE.AdditiveBlending,
  uTime = null
} = {}) {
  const posArr = positions instanceof Float32Array ? positions : new Float32Array(positions || 0);
  const count = Math.floor(posArr.length / 3);

  const seedArr = seeds instanceof Float32Array && seeds.length >= count * 3
    ? seeds
    : (() => {
        const s = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          s[i * 3] = Math.random() * 6.28318;
          s[i * 3 + 1] = 0.6 + Math.random() * 0.9;
          s[i * 3 + 2] = 0.25 + Math.random() * 0.75;
        }
        return s;
      })();

  const sizeArr = sizes instanceof Float32Array && sizes.length >= count
    ? sizes
    : (() => {
        const sz = new Float32Array(count);
        for (let i = 0; i < count; i++) sz[i] = 1.0;
        return sz;
      })();

  const hasPerColor = colors instanceof Float32Array && colors.length >= count * 3;
  const colorArr = hasPerColor
    ? colors
    : (() => {
        const c1 = new THREE.Color(color);
        const c2 = secondaryColor !== null ? new THREE.Color(secondaryColor) : c1;
        const arr = new Float32Array(count * 3);
        const tmp = new THREE.Color();
        for (let i = 0; i < count; i++) {
          const mixT = secondaryColor !== null ? (i * 0.6180339887) % 1.0 : 0.0;
          tmp.copy(c1).lerp(c2, mixT);
          arr[i * 3] = tmp.r;
          arr[i * 3 + 1] = tmp.g;
          arr[i * 3 + 2] = tmp.b;
        }
        return arr;
      })();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seedArr, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizeArr, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colorArr, 3));

  geo.computeBoundingSphere();
  if (geo.boundingSphere) {
    const pad = Math.max(Math.abs(yMax - yMin), Math.abs(sway), Math.abs(swayY)) + 3.0;
    geo.boundingSphere.radius += pad;
  }

  const modeInt = mode === 'swirl' ? 2 : (mode === 'rise' ? 1 : 0);
  const timeUniform = (uTime && typeof uTime === 'object' && 'value' in uTime)
    ? uTime
    : { value: 0 };

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeUniform,
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      uBaseSize: { value: baseSize },
      uOpacity: { value: opacity },
      uSway: { value: new THREE.Vector2(sway, swayY) },
      uYRange: { value: new THREE.Vector2(yMin, yMax) },
      uCenter: { value: center ? new THREE.Vector3(center.x || 0, center.y || 0, center.z || 0) : new THREE.Vector3() },
      uSwirlSpeed: { value: swirlSpeed },
      uSoftness: { value: softness },
      uMode: { value: modeInt }
    },
    transparent: true,
    depthWrite: false,
    blending,
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      attribute float aSize;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uBaseSize;
      uniform vec2 uSway;
      uniform vec2 uYRange;
      uniform vec3 uCenter;
      uniform float uSwirlSpeed;
      uniform int uMode;
      varying float vAlpha;
      varying vec3 vColor;

      void main() {
        vColor = aColor;
        float phase = aSeed.x;
        float speed = aSeed.y;
        float extra = aSeed.z;
        vec3 p = position;
        float lifeFade = 1.0;

        if (uMode == 0) {
          // Organic floating motes / dust / fireflies
          p.x += sin(uTime * speed + phase) * uSway.x;
          p.y += cos(uTime * speed * 0.85 + phase) * uSway.y;
          p.z += cos(uTime * speed * 0.65 + phase) * uSway.x * 0.85;
          lifeFade = 0.62 + 0.38 * sin(uTime * (1.8 + speed * 1.4) + phase * 2.0);
        } else if (uMode == 1) {
          // Rising steam plumes / waterfall mist
          float span = max(0.05, uYRange.y - uYRange.x);
          float frac = fract((position.y - uYRange.x + uTime * speed) / span);
          p.y = uYRange.x + frac * span;
          p.x += sin(uTime * 1.6 + phase) * uSway.x;
          p.z += cos(uTime * 1.25 + phase) * uSway.x * 0.5;
          lifeFade = smoothstep(0.0, 0.16, frac) * (1.0 - smoothstep(0.72, 1.0, frac));
        } else {
          // Swirling rising reactor embers
          float span = max(0.05, uYRange.y - uYRange.x);
          float frac = fract((position.y - uYRange.x + uTime * speed) / span);
          float ang = phase + uTime * uSwirlSpeed;
          float rad = extra;
          p.x = uCenter.x + cos(ang) * rad;
          p.y = uYRange.x + frac * span;
          p.z = uCenter.z + sin(ang) * rad;
          lifeFade = max(0.12, sin(frac * 3.14159265));
        }

        vAlpha = lifeFade;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float distScale = 18.0 / max(1.2, -mvPos.z);
        gl_PointSize = clamp(uBaseSize * aSize * uPixelRatio * distScale * (0.65 + 0.35 * lifeFade), 1.5, 42.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uSoftness;
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(c, c);
        if (r2 > 1.0) discard;
        float glow = exp(-r2 * uSoftness) * (1.0 - r2);
        gl_FragColor = vec4(vColor * (1.15 + glow * 0.45), glow * vAlpha * uOpacity);
      }
    `
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = true;
  points.renderOrder = 4;

  return {
    points,
    geometry: geo,
    material: mat,
    uTime: timeUniform,
    update(time) {
      timeUniform.value = time;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    }
  };
}

// Backward-friendly alias for biome particle creation
export const createDataMotes = createGpuParticles;
