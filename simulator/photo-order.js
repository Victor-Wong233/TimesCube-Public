// Files stay in the current browser tab. Read only the capture timestamp, never location tags.
export async function captureTime(file) {
  if (file.type !== 'image/jpeg') return file.lastModified
  try {
    const data = new DataView(await file.slice(0, 262144).arrayBuffer())
    for (let pos = 2; pos + 12 < data.byteLength && data.getUint8(pos) === 255;) {
      const size = data.getUint16(pos + 2)
      if (size < 2) break
      if (data.getUint16(pos) === 0xffe1 && data.getUint32(pos + 4) === 0x45786966) {
        const base = pos + 10
        const little = data.getUint16(base) === 0x4949
        const u16 = i => data.getUint16(i, little)
        const u32 = i => data.getUint32(i, little)
        const tag = (dir, id) => {
          const count = u16(dir)
          for (let n = 0; n < count; n++) {
            const entry = dir + 2 + n * 12
            if (u16(entry) === id) return base + u32(entry + 8)
          }
        }
        const exif = tag(base + u32(base + 4), 0x8769)
        const offset = exif && tag(exif, 0x9003)
        if (!offset) break
        const stamp = new TextDecoder().decode(new Uint8Array(data.buffer, offset, 19))
        const value = Date.parse(stamp.slice(0,10).replaceAll(':','-') + 'T' + stamp.slice(11))
        if (Number.isFinite(value)) return value
        break
      }
      pos += size + 2
    }
  } catch { /* Missing or truncated camera metadata must not reject a valid picture. */ }
  return file.lastModified
}

export function orderPhotos(list, state) {
  const key = ['received', 'captured', 'shuffle'][state.photoOrder]
  const direction = state.reverseOrder && key !== 'shuffle' ? -1 : 1
  list.sort((a,b) => direction * ((a[key] - b[key]) || a.received - b.received))
}
