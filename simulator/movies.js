// The original video remains untouched. Only the optional compositing preview
// estimates transparency from the neutral backdrop of these three clips.
const keys = ['betta', 'goldfish', 'shark']
const source = document.createElement('video')
source.loop = true
source.muted = true
source.playsInline = true
const scratch = document.createElement('canvas')
scratch.width = 600
scratch.height = 1024
const tmp = scratch.getContext('2d', { willReadFrequently: true })
let selected = -1
export function playClip(index, playing, update) {
  if (index !== selected) {
    source.pause()
    selected = index
    if (keys[index]) {
      source.src = '/chamber-video/' + keys[index] + '.webm'
      source.onloadeddata = update
      source.load()
    }
  }
  if (!playing || !keys[index]) source.pause()
  else if (source.paused) source.play().catch(() => {})
}
export function frame(c, s) {
  if (source.readyState < 2 || selected !== s.scene - 3) return
  if (!s.cutout) {
    c.drawImage(source, 0, 0, 600, 1024)
    return
  }
  tmp.drawImage(source, 0, 0, 600, 1024)
  const raster = tmp.getImageData(0, 0, 600, 1024)
  const p = raster.data
  for (let y = 0; y < 1024; y++) {
    const left = y * 2400,
      right = left + 2396
    // Sample the empty top border instead of left/right pixels when the shark leaves the frame.
    const bg = Math.abs(p[left] - p[right]) < 6 ? (p[left] + p[right]) / 2 : p[0]
    for (let j = left; j <= right; j += 4) {
      const delta = Math.max(Math.abs(p[j] - bg), Math.abs(p[j + 1] - bg), Math.abs(p[j + 2] - bg))
      p[j + 3] = (delta - 4) * 16
    }
  }
  tmp.putImageData(raster, 0, 0)
  c.drawImage(scratch, 0, 0)
}
