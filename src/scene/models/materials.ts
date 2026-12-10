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

export function paint<M extends T.MeshLambertMaterial>(mat: M, { strength = 0.85, extend, key = '' }: PaintOptions = {}): M {
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
      {
        vec3 paintBase = max(diffuseColor.rgb, vec3(0.06));
        float paintLight = dot(outgoingLight / paintBase, vec3(0.3333));
        float paintX = clamp((paintLight - 0.28) / 0.78, 0.0, 0.999);
        float paintBand = paintX * 3.0;
        float paintStep = (floor(paintBand) + smoothstep(0.34, 0.66, fract(paintBand))) / 3.0;
        paintStep = mix(paintX, paintStep, ${strength.toFixed(2)});
        vec3 paintTint = mix(vec3(0.84, 0.80, 0.94), vec3(1.05, 1.0, 0.91), paintStep);
        outgoingLight = paintBase * paintTint * (0.60 + 0.44 * paintStep);
      }
      #include <opaque_fragment>`)
    extend?.(shader)
  }
  mat.customProgramCacheKey = () => `paint${strength}${key}`
  return mat
}

const lambert = (extra: T.MeshLambertMaterialParameters = {}) =>
  paint(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...extra }))

// Every model colour lives in the vertex colours, so a handful of shared materials is enough.
export const surfaces = {
  matte: lambert(),
  stone: lambert(),
  glaze: lambert(),
  cloth: lambert({ side: T.DoubleSide }),
}
export type Surface = keyof typeof surfaces

export const shadowMaterial = new T.MeshBasicMaterial({ color: 0x3a2e1a, opacity: 0.2, transparent: true, depthWrite: false })
export const shadowGeometry = new T.CircleGeometry(1, 14)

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
