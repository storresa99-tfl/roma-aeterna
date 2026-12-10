import * as T from 'three'

// Every model colour lives in the vertex colours, so a handful of shared
// materials is enough. They differ only in roughness / sidedness.
const standard = (roughness: number, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, flatShading: true, ...extra })

export const surfaces = {
  matte: standard(0.95),
  stone: standard(0.8),
  glaze: standard(0.5),
  cloth: standard(1, { side: T.DoubleSide }),
}
export type Surface = keyof typeof surfaces

export const shadowMaterial = new T.MeshBasicMaterial({ color: 0x272d18, opacity: 0.22, transparent: true, depthWrite: false })
export const shadowGeometry = new T.CircleGeometry(1, 14)
