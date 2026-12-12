/** La foto puede ganar resolución, sin agrandar el búfer permanente de la ciudad. */
export function photoRatio(width: number, height: number, current: number, limit: number, saver: boolean) {
  if (saver || width < 1 || height < 1) return current
  const side = Math.min(4096, limit) / Math.max(width, height)
  const area = Math.sqrt(4_000_000 / (width * height))
  return Math.max(current, Math.min(3, side, area))
}
