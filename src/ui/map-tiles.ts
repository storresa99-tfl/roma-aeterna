/**
 * Lógica pura de la pintura del mapa por teselas (sin DOM, con tests en map-tiles.test.ts).
 * Pipeline: scripts/map-tiles.mjs corta `world-hi-src` en `public/art/map/world-hi/` (manifest.json + t<col>-<fila>.<ext>);
 * map-view.ts lee el manifest, coloca una <image> por tesela y solo descarga las visibles cuando la base (world.webp) se queda corta.
 */
export type Inset = { file:string; box:[number,number,number,number]; w:number; h:number; minScale:number }
export type Tiles = { baseOnly?:boolean; insets?:Inset[]; w: number; h: number; cols: number; rows: number; ext: string }
export type TileRect = { c: number; r: number; x0: number; y0: number; x1: number; y1: number }

/** Valida el manifest (JSON de fuera): devuelve null si le falta algo o trae una extensión rara. */
export function parseTiles(m: unknown): Tiles | null {
  if (!m || typeof m !== 'object') return null
  const t = m as Partial<Tiles>
  const ok = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0
  if (!ok(t.w) || !ok(t.h) || !ok(t.cols) || !ok(t.rows) || typeof t.ext !== 'string' || !/^\w+$/.test(t.ext)) return null
  if (t.cols > 16 || t.rows > 16 || t.w > 16384 || t.h > 16384) return null
  const insets = Array.isArray(t.insets) ? t.insets.slice(0,100).filter(a => {
    if (!a || typeof a.file !== 'string' || !/^[a-z0-9_-]+\.(webp|png|jpg)$/i.test(a.file) ||
      !ok(a.w) || !ok(a.h) || a.w>8192 || a.h>8192 || !Number.isFinite(a.minScale) || a.minScale<0 ||
      !Array.isArray(a.box) || a.box.length!==4 || !a.box.every(Number.isInteger)) return false
    const [x,y,X,Y] = a.box
    return x>=0 && y>=0 && X<=2048 && Y<=1438 && x<X && y<Y && Math.abs(a.w/a.h-(X-x)/(Y-y))<.01
  }) : []
  return { ...(t.baseOnly===true ? {baseOnly:true} : {}), ...(insets.length ? {insets} : {}), w: t.w, h: t.h, cols: t.cols, rows: t.rows, ext: t.ext }
}

/** Caja de cada tesela en unidades del lienzo (mapW×mapH); la última columna/fila absorbe el resto, igual que map-tiles.mjs. */
export function tileRects(m: Tiles, mapW: number, mapH: number): TileRect[] {
  if (m.baseOnly) return []
  const tw = Math.floor(m.w / m.cols), th = Math.floor(m.h / m.rows)
  const out: TileRect[] = []
  for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) {
    const cw = c === m.cols - 1 ? m.w - tw * c : tw, ch = r === m.rows - 1 ? m.h - th * r : th
    out.push({ c, r, x0: tw * c / m.w * mapW, y0: th * r / m.h * mapH, x1: (tw * c + cw) / m.w * mapW, y1: (th * r + ch) / m.h * mapH })
  }
  return out
}

/** Píxeles de la pintura por píxel de pantalla: <1 = la imagen se amplía (borrosa); ≥1 = nítida. `s` = píxeles CSS por unidad del lienzo. */
export const detailRatio = (artPx: number, mapW: number, s: number, dpr: number) => artPx / mapW / (s * Math.max(1, dpr))

/** ¿Merece la pena pedir teselas? Solo cuando la base se amplía más de ~1,28× (umbral histórico: 1,6 px de pantalla por unidad con 2048 px). */
export const wantsTiles = (baseArtPx: number, mapW: number, s: number, dpr: number) => detailRatio(baseArtPx, mapW, s, dpr) < 1 / 0.78

// Preservamos el tamaño de las etiquetas y moderamos el zoom en pantallas densas.
export const maxZoom = (artPx: number, mapW: number, minS: number, dpr=1) =>
  Math.max(minS * 1.5, (2 * artPx) / mapW / Math.max(1,dpr)**.35)

export function insetRects(m:Tiles, width:number, height:number) {
  return (m.insets ?? []).map(({file,box:[x,y,X,Y],w,h,minScale},i)=>({
    c:i,r:-1,file,minScale, x0:x*width/2048, y0:y*height/1438, x1:X*width/2048, y1:Y*height/1438,
    resolution: Math.min(w*2048/(X-x),h*2048/(Y-y))
  })).sort((a,b)=>a.resolution-b.resolution)
}

/** ¿La tesela toca el rectángulo visible (en unidades del lienzo)? */
export const tileVisible = (t: TileRect, x0: number, y0: number, x1: number, y1: number) => !(t.x1 < x0 || t.x0 > x1 || t.y1 < y0 || t.y0 > y1)
