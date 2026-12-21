// A single press can produce exactly one action. Pointer cancellation, dragging,
// losing capture, a second touch and leaving the window never produce a tap.
export const holdMs = 800
export function lightPress(send) {
  let current
  function cancel() {
    if (!current) return
    clearTimeout(current.timer)
    current = null
  }
  return {
    start(id) {
      if (current) return
      const event = { id, held: false, at: performance.now() }
      current = event
      event.timer = setTimeout(() => {
        if (current !== event) return
        event.held = true
        send('lampHold')
      }, holdMs)
    },
    end(id) {
      if (current?.id !== id) return
      const { held, at } = current
      cancel()
      if (!held) send(performance.now() - at >= holdMs ? 'lampHold' : 'lamp')
    },
    cancel,
  }
}
export function lightButton(button, send) {
  const press = lightPress((action) => {
    if (button.isConnected) send(action)
  })
  let down
  button.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) {
      press.cancel()
      return
    }
    button.setPointerCapture(e.pointerId)
    down = e
    press.start(e.pointerId)
  }
  button.onpointermove = (e) => {
    if (
      down?.pointerId === e.pointerId &&
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 12
    )
      press.cancel()
  }
  button.onpointerup = (e) => {
    down = null
    press.end(e.pointerId)
  }
  button.onpointercancel = button.onlostpointercapture = () => {
    down = null
    press.cancel()
  }
  button.oncontextmenu = (e) => e.preventDefault()
  button.onclick = (e) => {
    if (e.detail === 0) send('lamp')
  }
}
export function lightKeyboard(root, send) {
  const press = lightPress(send)
  window.addEventListener('blur', press.cancel)
  root.addEventListener('close', press.cancel)
  window.addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() === 'l') press.end('l')
  })
  return (e) => {
    if (!e.repeat) press.start('l')
  }
}
