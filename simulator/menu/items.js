import { albums } from './gallery.js'
import { languages } from '../locale/catalog.js'

export const languageCodes = Object.keys(languages)
export const menu = ['我的表盘', '相簿管理', '灯光控制', '实用工具', '设备设置']
export const profiles = ['星环', '深潜', '分秒', '暮峰', '弦波', '日晷']
export const scenes = ['透明陈列', '赛博鱼缸', '浮空生态']
const legacyFaces = ['极光', '蓝调', '晨光', '墨色', '流沙', '霓虹']
export const faceNames = [...profiles, ...legacyFaces, '光影时钟', '方寸时光', '日光手记', '宽景时钟', '横幅拾光', '长幅印象','海岸假日']
export const photoFaceIds = [13,12,14,15,16,17,18]
export const isPhotoFace = id => photoFaceIds.includes(id)
export const filters = ['全部', '最近', '收藏']
export const colors = ['琥珀', '暖白', '冷白', '薄荷', '冰蓝', '薰衣草', '樱粉']
export const lightModes = ['静态灯光', '动态灯效']
export const effects = ['呼吸', '渐变', '流光', '彩虹', '追光', '潮汐', '星闪', '极光']
export const staticColors = ['青紫', ...colors]
export const effectIndex = (s) => (s.baseMode ? s.dynamicIndex : s.staticIndex)
export const effectNames = (s) => (s.baseMode ? effects : staticColors)
export const effectName = (s) => effectNames(s)[effectIndex(s)]
const albumIntervals = [0, 5, 15, 60]
export const intervals = s => albumIntervals.includes(s.interval)
  ? albumIntervals : [...albumIntervals, s.interval].sort((a, b) => a - b)
export const backgroundOrder = [0, 1]
// Display order is independent of the stored TimesVibe format ID.
export const DATE_FORMAT_PATTERNS = [
  'yyyy-mm-dd', 'dd/mm/yyyy', 'mm/dd/yyyy', 'dd-mm-yyyy', 'mm-dd-yyyy',
  'yyyy.mm.dd', 'dd.mm.yyyy', 'mm.dd.yyyy', 'yyyy/mm/dd',
]
export const DATE_FORMAT_ORDER = [0, 3, 4, 5, 6, 7, 8, 1, 2]
export const optionPages = ['windUnit', 'tempUnit', 'dateFormat', 'crop', 'interval', 'frameBackground', 'photoOrder']
export const selectedOption = s => {
  if (s.page === 'dateFormat') return DATE_FORMAT_ORDER.indexOf(s.dateFormat)
  if (s.page === 'crop') return +(s.crop === 'contain')
  if (s.page === 'interval') return intervals(s).indexOf(s.interval)
  if (s.page === 'frameBackground') return backgroundOrder.indexOf(s.frameBackground)
  return s[s.page]
}
export const slideshow = [
  ['播放速度', 'slideshowSeconds'],
  ['相框背景', 'frameBackground'],
  ['照片显示顺序', 'photoOrder'],
  ['倒转显示顺序', 'reverseOrder'],
  ['显示标题', 'showTitle'],
  ['显示时钟', 'stamp'],
  ['显示天气和温度', 'showWeather'],
]
// Slideshow controls live in device settings.
export const storageBytes = 500_000_000
export const deviceVersion = '500011'
export function freeSpace(s) {
  const bytes = Math.max(0, storageBytes - (s.importBytes || 0))
  return Number((bytes / 1_000_000).toFixed(2)) + ' MB'
}
export const settings = [
  ['显示', [
    ['屏幕亮度', 'screenBrightness'],
    ['幻灯片设置', 'slideshow'],
    ['夜间模式', 'night'],
  ]],
  ['连接', [['Wi-Fi', 'wifi'], ['APP配网', 'appWifi']]],
  ['偏好', [
    ['日期格式', 'dateTime'],
    ['风速单位', 'windUnit'],
    ['温度', 'tempUnit'],
    ['设备语言', 'language'],
    ['PC端表盘创作&MCP', 'pcStudio'],
    ['像素网格 · 16 / 32', 'pixelGrid'],
  ]],
  ['系统管理', [
    ['关于', 'about'],
    ['设备绑定码', 'bindingCode'],
    ['重置设置和网络', 'resetSettings'],
    ['清除内置存储数据', 'clearStorage'],
  ]],
]
export const confirmations = {
  resetSettings: '保留照片和表盘，重新设置设备。',
  clearStorage: '移除导入的照片和下载的表盘，保留设置。',
}
export const units = { windUnit: ['m/s', 'km/h', 'mph', 'kt'], tempUnit: ['摄氏度', '华氏度'] }
export const groups = [
  [...profiles.map((name) => [name, 'face']), ['分类', 'faceFilter']],
  albums.map(([name,key])=>[name,key]),
  [
    ['亮度', 'screenBrightness'],
    ['颜色', 'screenColor'],
    ['开关', 'baseLight'],
    ['灯光选择', 'baseMode'],
    ['静态灯光', 'baseEffect'],
    ['亮度', 'baseBrightness'],
  ],
  [
    ['番茄钟', 'pomodoro'],
    ['秒表', 'stopwatch'],
    ['倒计时', 'countdown'],
    ['计分板', 'scoreboard'],
    ['日历', 'calendar'],
  ],
  settings.flatMap(([, items]) => items),
]
export const installed = (s) =>
  [...photoFaceIds, ...profiles.keys(), ...legacyFaces.map((_,i)=>i+6).filter(i=>s.downloads & (1 << i))]
export function faceList(s) {
  const all = installed(s)
  if (s.filter === 1)
    return s.recent
      .split(',')
      .filter(Boolean)
      .map(Number)
      .filter((i) => all.includes(i))
  if (s.filter === 2) return all.filter((i) => s.favorites & (1 << i))
  return all
}
export function groupRows(s) {
  if (s.cursor === 2)
    return groups[2].map((row) => (row[1] === 'baseEffect' ? [lightModes[s.baseMode], row[1]] : row))
  if (s.cursor !== 0) return groups[s.cursor]
  return [...faceList(s).map((i) => [faceNames[i], 'face']), ...groups[0].slice(-1)]
}
export function entries(s) {
  switch (s.page) {
    case 'group':
      return groupRows(s)
    case 'slideshow':
      return slideshow
    case 'about':
      return [['可用空间', 'available'], ['自动更新', 'autoUpdate']]
    case 'night':
      return [
        ['夜间模式', 'nightOn'],
        ...(s.nightOn
          ? [
              ['开始', 'nightStart'],
              ['结束', 'nightEnd'],
              ['亮度', 'nightLevel'],
            ]
          : []),
      ]
    case 'dateTime':
      return [
        ['24 小时制', 'hour24'],
        ['日期格式', 'dateFormat'],
      ]
    default:
      return []
  }
}
export function choices(s) {
  switch (s.page) {
    case 'language':
      return Object.values(languages)
    case 'crop':
      return ['填满屏幕', '完整显示']
    case 'interval':
      return intervals(s).map(value => value ? value + ' s' : '已关闭')
    case 'frameBackground':
      return ['黑底', '白底']
    case 'photoOrder':
      return ['接收时间', '拍照时间', '随机']
    case 'photoActions':
      return s.album === 'imported' ? ['应用', '移除当前照片'] : ['应用']
    case 'confirmRemove':
      return ['取消', '移除当前照片']
    case 'faceActions':
      return [
        '应用',
        s.favorites & (1 << s.pendingFace) ? '取消收藏' : '收藏',
        ...(s.pendingFace >= profiles.length && !isPhotoFace(s.pendingFace) ? ['移除'] : []),
      ]
    case 'confirmFace':
      return ['取消', '移除']
    case 'faceFilter':
      return filters
    case 'resetSettings':
    case 'clearStorage':
      return ['取消', '确认']
    case 'windUnit':
    case 'tempUnit':
      return units[s.page]
    case 'baseEffect':
      return effectNames(s)
    case 'baseMode':
      return lightModes
    case 'screenColor':
      return colors
    case 'dateFormat':
      return DATE_FORMAT_ORDER.map(id => DATE_FORMAT_PATTERNS[id])
    default:
      return entries(s).map(([name]) => name)
  }
}
const names = Object.fromEntries([...groups.flat(), ...slideshow].map(([label, route]) => [route, label]))
export function pageTitle(s) {
  if (s.page === 'setup') return s.setup?.step === 'language' ? '首次使用' : 'Wi-Fi'
  if (s.page === 'tool') return groups[3][s.choice]?.[0] || menu[3]
  if (s.page === 'baseEffect') return lightModes[s.baseMode]
  if (s.page === 'faceActions' || s.page === 'confirmFace') return faceNames[s.pendingFace]
  if (s.page === 'grid') return names[s.album]
  if (s.page === 'screenBrightness' && s.cursor === 4) return '屏幕亮度'
  return (
    names[s.page] ??
    {
      photoActions: '照片',
      confirmRemove: '移除当前照片',
      photoPreview: '照片',
      nightStart: '开始',
      nightEnd: '结束',
      nightLevel: '亮度',
      dateFormat: '日期格式',
    }[s.page] ??
    menu[s.cursor]
  )
}
export const albumCount = (s) => (s.album === 'imported' ? s.importCount : 3)
export const adjusters = ['screenBrightness', 'baseBrightness', 'nightStart', 'nightEnd', 'nightLevel']
export const wrap = (value, count) => ((value % count) + count) % count
