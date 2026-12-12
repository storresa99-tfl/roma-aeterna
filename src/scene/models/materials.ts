import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Gouache look shared by the whole 3D scene (models, terrain, props):
//  - `paint()` turns a Lambert material into a soft cel-shaded one: the light is quantised into a few
//    watercolour washes, shadows lean cool/violet, lights lean warm, and nothing ever goes black.
//  - `makeOutline()` / `smoothHull()` build the hand-drawn ink line (inverted hull pushed out in screen
//    space, so the line keeps a constant, slightly wobbly width in pixels).
export const ink = 0x4a3524

/** Screen-space size of the ink line: uRes in CSS pixels, uWidth in CSS pixels. */
export const outlineUniforms = {
  uRes: { value: new T.Vector2(375, 812) },
  uWidth: { value: 1.4 },
}

type PaintOptions = { strength?: number; extend?: (shader: T.WebGLProgramParametersWithUniforms) => void; key?: string }

// References are shared by all batches. A weather change never recompiles a material.
export const finish = {
  uNight: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 }, uPaved: { value: 0 },
}

export function paint<M extends T.MeshLambertMaterial>(mat: M, { strength = 0.85, extend, key = '' }: PaintOptions = {}): M {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, finish)
    const detail = key === 'stone' || key === 'tile' || key === 'straw'
    if (detail) {
      shader.vertexShader = 'varying vec3 vMasonry;\n' + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vec4 course = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          course = instanceMatrix * course;
        #endif
        vMasonry = (modelMatrix * course).xyz;`)
    }
    const relief = key === 'stone' ? `
      vec2 brick = vec2(vMasonry.x + vMasonry.z, vMasonry.y) * vec2(1.6,3.8);
      vec2 aa = fwidth(brick);
      brick.x += mod(floor(brick.y),2.0) * .5;
      vec2 joint = smoothstep(vec2(0.), .034 + aa * .55, abs(fract(brick + .5)-.5));
      float side = 1. - smoothstep(.06,.32,abs(up));
      pigment *= 1. - .24 * side * (1.-joint.x*joint.y) * (1.-smoothstep(.26,.8,aa.y));`
      : detail ? `
      vec2 along = normalize(vec2(worldN.z,-worldN.x) + vec2(.0001));
      float flute = dot(vMasonry.xz,along) * ${key === 'tile' ? '33.' : '63.'};
      float ridge = cos(flute);
      ${key === 'tile' ? `
      float courseY = vMasonry.y * 5.;
      float rowAA = fwidth(courseY);
      float lip = 1. - smoothstep(.015,.09+rowAA*.5,abs(fract(courseY+.5)-.5));
      pigment *= 1. - .18 * lip * (1.-smoothstep(.20,.64,rowAA)) * smoothstep(.08,.38,1.-abs(up));` : ''}
      pigment *= 1. + (.19 * ridge - .07 * cos(2.*flute)) * (1. - smoothstep(1.6,3.6,fwidth(flute)));` : ''
    shader.fragmentShader = `
      uniform float uNight, uSnow, uWet, uPaved;
      ${detail ? 'varying vec3 vMasonry;' : ''}
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
      {
        vec3 worldN = inverseTransformDirection(normal, viewMatrix);
        float up = worldN.y;
        vec3 pigment = max(diffuseColor.rgb, vec3(.009));
        float energy = dot(outgoingLight / max(diffuseColor.rgb, vec3(.002)), vec3(.30,.56,.14));
        float tone = clamp((energy - .24) / .86, 0., 1.);
        float band = tone * 5.;
        float feather = .24 + min(.24,fwidth(band)*.4);
        tone = mix(tone, (floor(band) + smoothstep(.5-feather,.5+feather,fract(band))) / 5., ${(strength * .62).toFixed(2)});
        ${relief}
        float crown = smoothstep(.32,.92,up);
        pigment = mix(pigment, vec3(.94,.97,1.), uSnow * crown * ${key === 'lane' ? '.38' : '.79'});
        vec3 sun = mix(vec3(.32,.39,.52),vec3(1.32,1.22,1.06),tone);
        vec3 moon = vec3(.135,.236,.53) * (.54 + 1.42*energy + .24*crown);
        outgoingLight = pigment * mix(sun, moon, uNight);
        float shine = uWet*.19 + ${key === 'glaze' ? '.32' : '0.'};
        if (shine > 0.) {
          float sheen = pow(max(dot(normal,normalize(normalize(vViewPosition)+vec3(-.4,.75,.45))),0.),14.);
          outgoingLight *= 1.-.19*uWet;
          outgoingLight += vec3(.8,.9,1.) * sheen * shine;
        }
        ${key === 'window' ? 'outgoingLight = mix(outgoingLight,vec3(1.7,.67,.13),uNight);' : ''}
      }
      #include <opaque_fragment>`)
    extend?.(shader)
  }
  mat.customProgramCacheKey = () => `paint${strength}${key}`
  return mat
}

const lambert = (key = '', extra: T.MeshLambertMaterialParameters = {}) =>
  paint(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...extra }), { key })

// Every model colour lives in the vertex colours, so a handful of shared materials is enough.
export const surfaces = {
  matte: lambert(),
  stone: lambert('stone'),
  tile: lambert('tile'),
  straw: lambert('straw'),
  window: lambert('window'),
  glaze: lambert('glaze'),
  cloth: lambert('cloth', { side: T.DoubleSide }),
}
export type Surface = keyof typeof surfaces

export const shadowMaterial = new T.MeshBasicMaterial({ color: 0x271e2a, vertexColors: true, opacity: 0.39, transparent: true, depthWrite: false })
export const shadowGeometry = new T.RingGeometry(0, 1, 16, 3)
const contact = shadowGeometry.getAttribute('position')
const penumbra = new T.BufferAttribute(new Float32Array(contact.count * 4), 4)
for (let i = 0; i < contact.count; i++) {
  const d = Math.hypot(contact.getX(i), contact.getY(i))
  penumbra.setXYZW(i, 1, 1, 1, 1 - T.MathUtils.smoothstep(d, .32, 1))
}
shadowGeometry.setAttribute('color', penumbra)

/** Ink line material (back faces pushed outwards in screen space). Works for plain and instanced meshes. */
export function makeOutline(color = ink, opacity = 0.82) {
  const mat = new T.MeshBasicMaterial({ color, side: T.BackSide, transparent: true, opacity, fog: true })
  mat.onBeforeCompile = shader => {
    shader.uniforms.uRes = outlineUniforms.uRes
    shader.uniforms.uWidth = outlineUniforms.uWidth
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uRes;\nuniform float uWidth;')
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
        {
          vec3 inkN = normal;
          #ifdef USE_INSTANCING
            inkN = mat3(instanceMatrix) * inkN;
          #endif
          vec2 inkDir = (projectionMatrix * vec4(normalMatrix * inkN, 0.0)).xy * uRes;
          float inkLen = length(inkDir);
          // Hand-drawn wobble: the line breathes a little along the surface.
          float inkWobble = 0.75 + 0.5 * (0.5 + 0.5 * sin(transformed.x * 5.3 + transformed.y * 7.1 + transformed.z * 4.7));
          if (inkLen > 1e-5) gl_Position.xy += inkDir / inkLen / uRes * 2.0 * uWidth * inkWobble * gl_Position.w;
        }`)
  }
  mat.customProgramCacheKey = () => 'ink'
  return mat
}

/** Position-only copy of a geometry with welded vertices and smooth normals, so the ink hull has no cracks. */
export function smoothHull(source: T.BufferGeometry) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', source.getAttribute('position').clone())
  if (source.index) geometry.setIndex(source.index.clone())
  const welded = mergeVertices(geometry, 1e-3)
  geometry.dispose()
  welded.computeVertexNormals()
  return welded
}
