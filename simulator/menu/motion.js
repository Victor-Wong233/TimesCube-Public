import { faceList, choices, menu, menuGeometry, wrap } from './geometry.js'

// Keep animation separate from the selected index. Fast input confirms the
// target immediately, while taps always follow the last painted positions.
export function createMenuMotion(refresh) {
  let cursor = 0,
    target = 0,
    stack,
    index,
    start,
    from,
    frame,
    hintTimer
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function sample(time) {
    const t = Math.max(0, Math.min(1, (time - start) / menuGeometry.duration))
    cursor = from + ((target - from) * (1 - Math.cos(t * Math.PI))) / 2
    return t
  }
  function tick(time) {
    if (sample(time) < 1) frame = requestAnimationFrame(tick)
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
    update(s, delta) {
      const faces = s.on && s.page === 'group' && s.cursor === 0 ? faceList(s) : null
      const mode = !s.on ? undefined : s.page === 'menu' ? 'menu'
        : faces?.length ? 'faces:' + s.filter + ':' + faces.join(',')
        : s.page === 'group' && s.cursor === 1 ? 'albums' : undefined
      const next = mode === 'menu' ? s.cursor : mode ? s.choice : undefined
      if (stack === mode && next === index) return
      const changedStack = stack !== mode
      stack = mode
      clearTimeout(hintTimer)
      hintTimer = undefined
      if (mode === 'menu')
        hintTimer = setTimeout(() => {
          hintTimer = undefined
          refresh()
        }, 2500)
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      if (changedStack || next === undefined || reduced.matches) {
        target = cursor = next ?? s.cursor
      } else {
        const n = faces?.length ?? (mode === 'albums' ? choices(s).length : menu.length)
        const now = performance.now()
        if (start !== undefined && cursor !== target) sample(now)
        const step = wrap(next - index + n / 2, n) - n / 2
        target += delta > 0 && step === -n / 2 ? -step : step
        from = cursor
        start = now
        frame = requestAnimationFrame(tick)
      }
      index = next
    },
  }
}
