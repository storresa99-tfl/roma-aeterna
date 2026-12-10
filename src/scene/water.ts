import * as T from 'three'
import { elevation, riverZ, waterLevel } from './terrain'

const vertexShader = /* glsl */ `
  attribute float aDepth;
  attribute float aSide;
  uniform float uTime;
  varying vec3 vWorld;
  varying float vDepth;
  varying float vSide;
  #include <fog_pars_vertex>
  void main() {
    vec3 p = position;
    p.y += sin(p.x * 0.9 + p.z * 0.35 + uTime * 1.1) * 0.022 + sin(p.z * 0.6 - uTime * 0.8) * 0.018;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
    vDepth = aDepth;
    vSide = aSide;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSun;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uSky;
  uniform vec3 uFoam;
  varying vec3 vWorld;
  varying float vDepth;
  varying float vSide;
  #include <fog_pars_fragment>

  vec2 waveGradient(vec2 p, float t) {
    vec2 g = vec2(0.0);
    g += vec2(0.20, 0.97) * 0.060 * 2.3 * cos(dot(p, vec2(0.20, 0.97)) * 2.3 - t * 1.6);
    g += vec2(-0.55, 0.83) * 0.045 * 3.7 * cos(dot(p, vec2(-0.55, 0.83)) * 3.7 - t * 2.1);
    g += vec2(0.85, 0.52) * 0.014 * 6.1 * cos(dot(p, vec2(0.85, 0.52)) * 6.1 - t * 2.9);
    g += vec2(-0.30, -0.95) * 0.008 * 9.3 * cos(dot(p, vec2(-0.30, -0.95)) * 9.3 - t * 3.3);
    return g;
  }

  void main() {
    vec2 p = vWorld.xz;
    vec3 N = normalize(vec3(-waveGradient(p, uTime).x, 1.0, -waveGradient(p, uTime).y));
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 L = normalize(uSun);
    float depth = clamp(vDepth, 0.0, 3.0);
    vec3 col = mix(uShallow, uDeep, smoothstep(0.05, 1.5, depth));
    // Lazy bands that drift downstream and soft light caustics.
    float flow = sin(p.y * 0.55 - uTime * 0.5 + sin(p.x * 0.9) * 1.4) * 0.5 + 0.5;
    col *= 0.94 + 0.08 * flow;
    float c = sin(p.x * 1.7 + uTime * 0.45 + sin(p.y * 1.3)) * sin(p.y * 2.1 - uTime * 0.7 + sin(p.x * 1.1));
    col += vec3(0.05, 0.07, 0.06) * smoothstep(0.55, 1.0, c) * (1.0 - smoothstep(0.4, 1.4, depth));
    // Sky reflection (fresnel) and sun sparkle.
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    col = mix(col, uSky, clamp(fres * 0.75 + 0.06, 0.0, 0.8));
    vec3 H = normalize(L + V);
    float nh = max(dot(N, H), 0.0);
    col += vec3(1.0, 0.9, 0.65) * (pow(nh, 220.0) * 0.9 + pow(nh, 30.0) * 0.10);
    // Foam where the water meets the bank, pulsing gently.
    float edge = depth + (sin(p.x * 3.1 + p.y * 2.3 + uTime * 0.9) * 0.5 + 0.5) * 0.10;
    float foam = smoothstep(0.34, 0.06, edge);
    foam *= 0.65 + 0.35 * sin(depth * 22.0 - uTime * 1.6);
    foam += smoothstep(0.62, 0.40, edge) * 0.14 * flow;
    col = mix(col, uFoam, clamp(foam, 0.0, 0.85));
    float alpha = mix(0.62, 1.0, smoothstep(0.0, 0.5, depth));
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function makeWater() {
  const columns = 30
  const half = 10
  const positions: number[] = []
  const depths: number[] = []
  const sides: number[] = []
  const indices: number[] = []
  let row = 0
  for (let z = -102; z <= 94; z += 1.2, row++) {
    const centre = riverZ(z)
    for (let i = 0; i <= columns; i++) {
      const u = i / columns * 2 - 1
      const x = centre + u * half
      positions.push(x, waterLevel, z)
      depths.push(waterLevel - elevation(x, z))
      sides.push(u)
      if (row && i) {
        const a = (row - 1) * (columns + 1) + i - 1
        const b = a + 1
        const c = row * (columns + 1) + i - 1
        indices.push(a, c, b, b, c, c + 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aDepth', new T.Float32BufferAttribute(depths, 1))
  geometry.setAttribute('aSide', new T.Float32BufferAttribute(sides, 1))
  geometry.setIndex(indices)
  const uniforms = T.UniformsUtils.merge([T.UniformsLib.fog, {
    uTime: { value: 0 },
    uSun: { value: new T.Vector3(-0.6, 0.6, 0.3) },
    uShallow: { value: new T.Color(0x6fb3a8) },
    uDeep: { value: new T.Color(0x2f6f86) },
    uSky: { value: new T.Color(0xcfe0e6) },
    uFoam: { value: new T.Color(0xf3f1e2) },
  }])
  const material = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, fog: true, transparent: true, depthWrite: false })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return {
    mesh,
    uniforms,
    /** Moves the animation forward; pass the sun direction (towards the sun) to aim sparkles. */
    update(time: number, sun?: T.Vector3) {
      uniforms.uTime.value = time
      if (sun) uniforms.uSun.value.copy(sun)
    },
  }
}
