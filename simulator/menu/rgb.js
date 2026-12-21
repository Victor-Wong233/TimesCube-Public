import { presets, rgbZones } from '../model.js'

// Renderer order is front, rear, left, right. Travel clockwise around the case.
const phase = [0, 0.5, 0.75, 0.25]
const wave = (step) => 0.5 + 0.5 * Math.cos(step * Math.PI * 2)
const hex = (channels) => '#' + channels.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')
function spectrum(h, gain = 1) {
  const value = (x) => 255 * gain * (1 - 0.86 * Math.max(0, Math.min(1, x, 4 - x)))
  return hex([5, 3, 1].map((n) => value((n + h * 6) % 6)))
}
export function rgbFrame(s, ms) {
  if (!s.baseMode)
    return s.staticIndex ? Array(4).fill(presets[s.staticIndex - 1]) : rgbZones.map((k) => s[k])
  const t = ms / 1000
  return phase.map((p, i) => {
    switch (s.dynamicIndex) {
      case 0: {
        // Breathing, all four in phase.
        const k = 0.15 + 0.85 * wave(t / 4)
        return hex((i < 2 ? [17, 225, 255] : [238, 104, 255]).map((v) => v * k))
      }
      case 1:
        return spectrum(t / 12) // slow, uniform colour fade
      case 2: {
        const k = wave(t / 3 - p)
        return hex([30 + 200 * k, 205 - 140 * k, 255])
      }
      case 3:
        return spectrum(t / 8 + 1 - p)
      case 4:
        return spectrum(0.085, 0.09 + 0.91 * wave(t / 2 - p) ** 5)
      case 5: {
        const k = wave(t / 5 - 0.32 * Math.cos(p * Math.PI * 2))
        return hex([25 + 95 * k, 60 + 185 * k, 135 + 120 * k])
      }
      case 6: {
        // Staggered soft pulses, no random jumps between frames.
        const k = wave(t / (2.1 + p) + 2 * p) ** 8
        return hex([55 + 200 * k, 40 + 215 * k, 115 + 140 * k])
      }
      case 7: {
        const k = wave(t / 9 + p + 0.24 * wave(t / 4 - p))
        return hex([28 + 110 * k, 220 - 150 * k, 155 + 99 * wave(t / 6 + p)])
      }
    }
  })
}
