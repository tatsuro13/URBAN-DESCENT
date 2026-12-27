// Keys, thumb buttons and a dragging finger become one set of wishes for the bike.
const keys = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'pedal',
  KeyW: 'pedal',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'brake',
}

// `riding` tells whether the bike listens at the moment. The page brings one
// element to drag on and a button per wish, marked with `data-hold`.
export function controls(riding) {
  const control = {}
  const held = new Set(),
    touches = new Map()
  let finger = null
  const gather = () => {
    for (const wish of Object.values(keys)) control[wish] = false
    for (const key of held) control[keys[key]] = true
    for (const el of touches.values()) control[el.dataset.hold] = true
  }
  const zone = document.getElementById('dragZone')
  zone.onpointerdown = (e) => {
    if (!riding() || e.button !== 0 || finger) return
    zone.setPointerCapture(e.pointerId)
    finger = { id: e.pointerId, x: e.clientX, at: e.clientX }
  }
  zone.onpointermove = (e) => {
    if (finger?.id !== e.pointerId) return
    finger.at = e.clientX
    control.drag = Math.max(-1, Math.min(1, (finger.at - finger.x) / 60))
  }
  zone.onlostpointercapture = (e) => {
    if (finger?.id !== e.pointerId) return
    control.drag = 0
    finger = null
  }
  for (const el of document.querySelectorAll('[data-hold]')) {
    el.onpointerdown = (e) => {
      if (!riding()) return
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      touches.set(e.pointerId, el)
      el.classList.add('down')
      gather()
    }
    el.onlostpointercapture = (e) => {
      touches.delete(e.pointerId)
      el.classList.remove('down')
      gather()
    }
    el.oncontextmenu = (e) => e.preventDefault()
  }
  return {
    control,
    // Tells whether the key means something to the bike.
    press(code) {
      if (!keys[code]) return false
      held.add(code)
      gather()
      return true
    },
    lift(code) {
      held.delete(code)
      gather()
    },
    release() {
      control.drag = 0
      finger = null
      held.clear()
      touches.forEach((el) => el.classList.remove('down'))
      touches.clear()
      gather()
    },
    // After a fall the thumb steers from wherever it rests now.
    centre() {
      if (finger) finger.x = finger.at
      control.drag = 0
    },
  }
}
