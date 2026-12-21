import { dimensions } from '../model.js'

const { width, height, panelWidth, panelHeight } = dimensions
const pitch = (7 * 25.4) / Math.hypot(width, height)

// The dimensions exported by the drawing parser are provisional (see hardware/README.md).
export const square = { width: width * pitch, height: height * pitch }
export const drawing = { width: panelWidth, height: panelHeight }
export const factors = ['1', '2', '3', '4']
export const reference = 50
export const minimum = 52
export const maximum = 1024

export function validLength(px) {
  return Number.isInteger(px) && px >= minimum && px <= maximum
}

export function lineSize(px, available) {
  const mm = [reference, 25, 10, 5, 2].find((n) => (px * n) / reference <= available) ?? 1
  return { mm, width: (px * mm) / reference }
}

export function projection(mode, physical, length, dpr) {
  const integer = factors.includes(mode)
  const panel = !integer && physical
  const mm = panel ? drawing : square
  const result = { physical: panel, zoom: null, mm }
  // A 2× loupe maps one source pixel to two output pixels, regardless of the CSS pixel ratio.
  if (integer) result.zoom = Number(mode) / dpr
  if (mode === 'actual' && validLength(length)) result.zoom = (mm.height * length) / (reference * height)
  return result
}

export function screenKey({ width, height }, ratio, mobile) {
  const [short, long] = [width, height].sort((a, b) => a - b)
  return ['timescube:ruler:v1', mobile ? 'touch' : 'desk', short, long, ratio].join(':')
}
