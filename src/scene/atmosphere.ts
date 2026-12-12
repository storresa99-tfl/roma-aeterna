import { finish } from './models/materials'
import * as T from 'three'
import { localRandom } from './terrain'
import type { CityWeather } from './signals'

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`
const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uTime;
  varying vec3 vDir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.2, h));
    col = mix(col, uTop, smoothstep(0.16, 0.8, h));
    float sd = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSunColor * (smoothstep(0.9985, 0.9995, sd) * 0.9 + pow(sd, 18.0) * 0.30 + pow(sd, 3.0) * 0.12);
    vec2 cp = d.xz / (h + 0.25) * 1.5 + vec2(uTime * 0.012, uTime * 0.005);
    float cl = vnoise(cp) * 0.55 + vnoise(cp * 2.1 + 5.0) * 0.30 + vnoise(cp * 4.3 + 9.0) * 0.15;
    cl = smoothstep(0.54, 0.7, cl) * smoothstep(0.02, 0.22, h);
    vec3 cloudCol = mix(vec3(1.0, 0.96, 0.88), uHorizon, 0.25) + uSunColor * pow(sd, 6.0) * 0.18;
    col = mix(col, cloudCol, cl * 0.72);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const seasons = [
  { sun: 0xffdfb0, sunK: 1.0, hemiK: 1.0 }, // spring
  { sun: 0xffd49a, sunK: 1.08, hemiK: 1.02 }, // summer
  { sun: 0xffc98e, sunK: 0.96, hemiK: 0.96 }, // autumn
  { sun: 0xf3e0c8, sunK: 0.84, hemiK: 0.92 }, // winter
]

export function createAtmosphere(scene: T.Scene, renderer: T.WebGLRenderer) {
  // No tone mapping: the paintings are flat, light and low contrast, so the palette goes to the screen as it is.
  renderer.toneMapping = T.NoToneMapping
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.shadowMap.enabled = true
  // PCFSoftShadowMap is deprecated in r183: PCFShadowMap is already filtered and honours shadow.radius.
  renderer.shadowMap.type = T.PCFShadowMap

  const fog = new T.Fog(0xecdcb0, 72, 270)
  const fogColor = fog.color
  scene.fog = fog
  scene.background = fogColor

  // Warm golden-hour key light with a soft sky/ground fill.
  // (Intensities are tuned for the `paint()` ramp in models/materials.ts: a lit top face lands near 1.0.)
  const hemi = new T.HemisphereLight(0xfff1d6, 0xc2ae72, 1.95)
  const sun = new T.DirectionalLight(0xffd29a, 2.2)
  const sunDir = new T.Vector3(-0.66, 0.65, 0.29).normalize()
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.035
  sun.shadow.radius = 1.85
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  sun.shadow.camera.near = 10
  sun.shadow.camera.far = 220
  scene.add(hemi, sun, sun.target)

  const sky = new T.Mesh(new T.SphereGeometry(100, 32, 16), new T.ShaderMaterial({
    uniforms: {
      uTop: { value: new T.Color(0x86b4d2) },
      uMid: { value: new T.Color(0xc4d8d6) },
      uHorizon: { value: fogColor.clone() },
      uSunDir: { value: sunDir },
      uSunColor: { value: new T.Color(0xffcf94) },
      uTime: { value: 0 },
    },
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
  }))
  sky.frustumCulled = false
  sky.renderOrder = 100
  scene.add(sky)
  const skyUniforms = (sky.material as T.ShaderMaterial).uniforms

  // Low-poly cloud puffs that drift past the edges of the view (hidden near the city so they never block it).
  const random = localRandom(2024)
  const puffsPer = 5
  const cloudCount = 12
  const puffMaterial = new T.MeshLambertMaterial({ color: 0xfff1dc, emissive: 0x8a7e66, transparent: true, opacity: 0.8 })
  const puffs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), puffMaterial, cloudCount * puffsPer)
  puffs.frustumCulled = false
  puffs.castShadow = false
  scene.add(puffs)
  const clouds = Array.from({ length: cloudCount }, (_, i) => ({
    x: random() * 250 - 140, z: random() * 220 - 120, y: 16 + random() * 8, speed: 0.9 + random() * 0.9, size: 3 + random() * 2.4, seed: i,
    puffs: Array.from({ length: puffsPer }, (_, k) => ({ dx: (k - 2) * 2.6 + random() * 1.4, dy: random() * 0.8, dz: (random() - 0.5) * 2.6, s: 0.7 + random() * 0.6 - Math.abs(k - 2) * 0.12 })),
  }))
  const dummy = new T.Object3D()
  const tmpColor = new T.Color()
  let baseSun = 2.2
  let baseHemi = 1.95
  let ambientOn = true
  let cloudsStatic = false
  let night = false
  let displayedYear = -753
  let weather: CityWeather = 'clear'

  // Last pass: warm paper (cream wash, mottling, fine grain) plus an uneven sepia vignette like the edge of a gouache sheet.
  const vignetteScene = new T.Scene()
  const vignetteCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const paperUniforms = { uPR: { value: 1 } }
  const vignette = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: paperUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform float uPR;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 px = gl_FragCoord.xy / uPR;
        float grain = hash(floor(px / 1.3)) - 0.5;
        float fibre = vnoise(px * vec2(0.81, 0.13)) - 0.5;
        float mottle = vnoise(px / 37.0) - 0.5;
        vec2 q = (vUv - 0.5) * vec2(0.9, 1.0);
        float ragged = length(q) + mottle * 0.065;
        float v = smoothstep(0.34, 0.8, ragged);
        vec3 paper = vec3(0.99, 0.94, 0.82);
        vec3 edge = vec3(0.50, 0.33, 0.16);
        float wash = 0.009 + mottle * 0.035 + grain * 0.032 + fibre * 0.03;
        float a = clamp(wash + v * 0.16, 0.0, 0.7);
        gl_FragColor = vec4(mix(paper, edge, clamp(v * 1.5, 0.0, 1.0)), a);
      }`,
  }))
  vignette.frustumCulled = false
  vignetteScene.add(vignette)

  const api = {
    sun,
    hemi,
    sunDir,
    skyUniforms,
    fogColor,
    setAmbient(on: boolean) { ambientOn = on },
    invalidateShadows() { sun.shadow.needsUpdate = true },
    setNight(on: boolean) {
      night = on
      api.setYear(displayedYear)
    },
    /** Season is purely cosmetic (4-year cycle); the last era mutes colours a little. */
    setYear(year: number, currentWeather: CityWeather = weather) {
      displayedYear = year
      weather = currentWeather
      finish.uNight.value = Number(night)
      finish.uSnow.value = Number(weather === 'snow')
      finish.uWet.value = Number(weather === 'rain')
      finish.uPaved.value = T.MathUtils.smoothstep(year, -510, -130)
      hemi.color.setHex(night ? 0x9db6ed : 0xfff1d6)
      hemi.groundColor.setHex(night ? 0x747287 : 0xcbb47f)
      ;(skyUniforms.uTop.value as T.Color).setHex(night ? 0x242e50 : 0x92b7cc)
      ;(skyUniforms.uMid.value as T.Color).setHex(night ? 0x4c5c8a : 0xc4d8d6)
      ;(skyUniforms.uSunColor.value as T.Color).setHex(night ? 0xbfcdfb : 0xffcf94)
      puffMaterial.opacity = night ? 0.2 : 0.8
      const season = weather === 'snow' ? 3 : weather === 'rain' ? 2 : ((Math.floor(year) % 4) + 4) % 4
      const s = seasons[season]
      const muted = smooth(235, 476, year) * 0.35
      sun.color.setHex(s.sun).lerp(tmpColor.setHex(0xe2dccf), muted)
      baseSun = 3.04 * s.sunK * (1 - muted * 0.25)
      baseHemi = 1.87 * s.hemiK
      sun.intensity = baseSun
      hemi.intensity = baseHemi
      fogColor.setHex(0xecdcb0).lerp(tmpColor.setHex(0xd6cfbc), muted)
      if (weather !== 'clear') {
        sun.intensity *= weather === 'rain' ? 0.61 : 0.74
        ;(skyUniforms.uTop.value as T.Color).setHex(night ? 0x253052 : 0x879aab)
        fogColor.setHex(0xd0d5d3)
      }
      if (night) {
        sun.color.setHex(0xb7c9f8)
        sun.intensity = baseSun * 0.37
        hemi.intensity = baseHemi * 0.59
        fogColor.setHex(0x44486a)
      }
      ;(skyUniforms.uHorizon.value as T.Color).copy(fogColor)
    },
    /** Called every rendered frame: moves the shadow frustum with the view and drifts the clouds. */
    update(time: number, target: T.Vector3, radius: number, eye: T.Vector3) {
      skyUniforms.uTime.value = time
      const texel = radius * 2 / 2048
      const snapX = Math.round(target.x / texel) * texel
      const snapZ = Math.round(target.z / texel) * texel
      const cam = sun.shadow.camera
      // Keep the map stable while panning inside its margin. Moving the light by a
      // texel every frame costs a full depth pass even on an otherwise static city.
      const centre = sun.target.position
      const changed = cam.right !== radius || Math.abs(target.y - centre.y) > .5 ||
        Math.hypot(snapX - centre.x, snapZ - centre.z) > radius * .12
      if (changed) {
        sun.target.position.set(snapX, target.y, snapZ)
        sun.position.copy(sun.target.position).addScaledVector(sunDir, 90)
        if (cam.right !== radius) {
          cam.left = -radius
          cam.right = radius
          cam.top = radius
          cam.bottom = -radius
          cam.updateProjectionMatrix()
        }
        sun.target.updateMatrixWorld()
        sun.shadow.needsUpdate = true
      }
      if (!ambientOn && !changed && cloudsStatic) return
      cloudsStatic = !ambientOn
      let n = 0
      for (const cloud of clouds) {
        const x = ((cloud.x + (ambientOn ? time : 0) * cloud.speed + 140) % 250 + 250) % 250 - 140
        const vis = smooth(70, 100, Math.hypot(x - eye.x, cloud.z - eye.z)) * smooth(18, 34, Math.hypot(x - target.x, cloud.z - target.z))
        for (const p of cloud.puffs) {
          dummy.position.set(x + p.dx * cloud.size * 0.5, cloud.y + p.dy * cloud.size * 0.5, cloud.z + p.dz * cloud.size * 0.5)
          dummy.scale.set(cloud.size * p.s * 1.5, cloud.size * p.s * 0.8, cloud.size * p.s * 1.2).multiplyScalar(vis)
          dummy.rotation.set(0, cloud.seed, 0)
          dummy.updateMatrix()
          puffs.setMatrixAt(n++, dummy.matrix)
        }
      }
      puffs.instanceMatrix.needsUpdate = true
    },
    followCamera(camera: T.Camera) { sky.position.copy(camera.position) },
    render(camera: T.Camera) {
      renderer.autoClear = false
      renderer.clear()
      renderer.render(scene, camera)
      paperUniforms.uPR.value = renderer.getPixelRatio()
      renderer.render(vignetteScene, vignetteCamera)
    },
  }
  api.setYear(-753)
  return api
}
