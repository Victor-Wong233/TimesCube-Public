import { menu, menuGeometry, wrap } from './geometry.js'

// Keep animation separate from the selected index. Fast input confirms the
// target immediately, while taps always follow the last painted positions.
export function createMenuMotion(refresh) {
  let cursor = 0,
    target = 0,
    index,
    start,
    from,
    frame,
    hintTimer
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function tick(time) {
    const t = Math.max(0, Math.min(1, (time - start) / menuGeometry.duration))
    cursor = from + ((target - from) * (1 - Math.cos(t * Math.PI))) / 2
    if (t < 1) frame = requestAnimationFrame(tick)
    else {
      cursor = target = index
      frame = undefined
    }
    refresh()
  }
  return {
    get cursor() {
      return cursor
    },
    get showHint() {
      return hintTimer !== undefined
    },
    get settled() {
      return frame === undefined
    },
    update(s) {
      const next = s.on && s.page === 'menu' ? s.cursor : undefined
      if (next === index) return
      clearTimeout(hintTimer)
      hintTimer = undefined
      if (next !== undefined)
        hintTimer = setTimeout(() => {
          hintTimer = undefined
          refresh()
        }, 2500)
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      if (next === undefined || index === undefined || reduced.matches) {
        target = cursor = s.cursor
      } else {
        const n = menu.length
        target += wrap(next - index + n / 2, n) - n / 2
        from = cursor
        start = performance.now()
        frame = requestAnimationFrame(tick)
      }
      index = next
    },
  }
}
