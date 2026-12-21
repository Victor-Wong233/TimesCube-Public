import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Keep master files and browser proxies outside the published site and Git history.
const [src, dst] = process.argv.slice(2)
if (!src || !dst) throw Error('node simulator/prepare-clips.mjs <原片目录> <新输出目录>')
const previews = fileURLToPath(new URL('../.local/chamber-video/', import.meta.url))
for (const folder of [dst, previews]) mkdirSync(folder, { recursive: true })
for (const name of ['betta', 'goldfish', 'shark']) {
  const original = join(src, name + '-hy_light_800x1280_30fps_50s_v01.mp4')
  const adapted = join(dst, name + '-hy_light_600x1024_30fps_50s_v01.mp4')
  const proxy = join(previews, name + '.webm')
  if (existsSync(adapted) || existsSync(proxy)) throw Error('请保留已有输出，改用新目录或新克隆：' + name)
  const color = [
    '-colorspace',
    'bt709',
    '-color_trc',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_range',
    'tv',
    '-an',
  ]
  execFileSync(
    process.env.FFMPEG || 'ffmpeg',
    [
      '-nostdin',
      '-loglevel',
      'error',
      '-n',
      '-i',
      original,
      '-filter_complex',
      '[0:v]scale=600:960:flags=lanczos+accurate_rnd,pad=600:1024:0:32,fillborders=top=32:bottom=32:mode=smear,setsar=1,format=yuv420p,split=2[a][b]',
      '-map',
      '[a]',
      '-c:v',
      'libx265',
      '-preset',
      'medium',
      '-crf',
      '15',
      '-x265-params',
      'pools=4:frame-threads=2:log-level=error:keyint=60',
      '-tag:v',
      'hvc1',
      '-movflags',
      '+faststart',
      ...color,
      adapted,
      '-map',
      '[b]',
      '-c:v',
      'libvpx-vp9',
      '-threads',
      '4',
      '-row-mt',
      '1',
      '-tile-columns',
      '1',
      '-deadline',
      'good',
      '-cpu-used',
      '4',
      '-crf',
      '21',
      '-b:v',
      '0',
      '-g',
      '60',
      ...color,
      proxy,
    ],
    { windowsHide: true, stdio: 'inherit' },
  )
  console.log(adapted)
}
