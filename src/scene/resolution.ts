/** El bucle en reposo apunta a 24 Hz. Una pausa aislada no debe bajar la calidad. */
export function adaptiveResolution() {
  let reduced = false, slow = 0, fast = 0
  return {
    reset() { reduced = false; slow = fast = 0 },
    sample(ms: number, native: number, high = false) {
      if (ms <= 0 || ms >= 500) slow = fast = 0
      else if (!reduced) {
        slow = Math.max(0, slow + (ms > 78 ? 1 : -2))
        if (slow >= 12) { reduced = true; slow = 0 }
      } else {
        fast = Math.max(0, fast + (ms <= 55 ? 1 : -4))
        if (fast >= 96) { reduced = false; fast = 0 }
      }
      return reduced ? Math.min(native, high ? 2.15 : 1.28) : native
    },
  }
}
