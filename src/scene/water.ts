import { finish } from './models/materials'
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
  uniform float uNight, uWet;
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
    vec2 wg = waveGradient(p, uTime) * (1. + uWet * .48);
    vec3 N = normalize(vec3(-wg.x, 1.0, -wg.y));
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 L = normalize(uSun);
    float depth = clamp(vDepth, 0.0, 3.0);
    // Gouache wash: shallow to deep in a few soft steps, never a gradient you could mistake for a render.
    float d = smoothstep(0.05, 1.5, depth) * 3.0;
    float wash = (floor(d) + smoothstep(0.3, 0.7, fract(d))) / 3.0;
    vec3 col = mix(uShallow, uDeep, wash);
    float flow = sin(p.y * 0.55 - uTime * 0.5 + sin(p.x * 0.9) * 1.4) * 0.5 + 0.5;
    col *= 0.95 + 0.07 * flow;
    // Pale brush strokes drifting downstream.
    float stroke = sin(p.y * 0.8 - uTime * 0.35 + sin(p.x * 1.6) * 1.4) * sin(p.x * 2.4 + sin(p.y * 0.45) * 2.2 + uTime * 0.1);
    col = mix(col, uSky, smoothstep(0.62, 0.9, stroke) * 0.17 * (1.0 - smoothstep(0.5, 1.5, depth)));
    // Sky reflection (soft) and a warm, broad glint instead of a hard sparkle.
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    col = mix(col, uSky, clamp(fres * 0.5 + 0.04, 0.0, 0.5));
    vec3 H = normalize(L + V);
    float nh = clamp(dot(N, H), 0.0, 1.0);
    float blur = min(.030,fwidth(nh)*.45);
    col += vec3(1.0, 0.86, 0.55) * (smoothstep(0.95-blur, 0.998+blur, nh) * 0.29 + pow(nh, 18.0) * 0.08);
    // Cream foam along the banks.
    float edge = depth + .08*wg.y + (sin(p.x * 3.1 + p.y * 2.3 + uTime * 0.9) * 0.5 + 0.5) * 0.10;
    float softEdge = min(.18,fwidth(edge)*.38);
    float foam = 1. - smoothstep(.08-softEdge,.34+softEdge,edge);
    foam *= 0.7 + 0.3 * sin(depth * 18.0 - uTime * 1.4);
    foam += (1. - smoothstep(.38,.6,edge)) * 0.14 * flow;
    col = mix(col, uFoam, clamp(foam, 0.0, 0.8));
    float ripples = sin(p.y*9. + wg.x*4. - uTime*2.7 + sin(p.x*3.));
    float flecks = smoothstep(.85,1., ripples) * smoothstep(.04,.21,wg.y);
    col *= mix(vec3(1.),vec3(.11,.23,.48),uNight);
    col += vec3(.66,.83,.97) * flecks * (.24 + uNight*.22) * (1.-abs(vSide));
    float alpha = mix(0.6, 1.0, smoothstep(0.0, 0.5, depth));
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
    uShallow: { value: new T.Color(0x62baa8) },
    uDeep: { value: new T.Color(0x246e88) },
    uSky: { value: new T.Color(0xd9e6e2) },
    uFoam: { value: new T.Color(0xf6efd8) },
  }])
  Object.assign(uniforms, finish)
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
