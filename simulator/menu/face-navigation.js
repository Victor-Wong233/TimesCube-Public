import { choices, faceList, isPhotoFace, profiles, wrap } from './items.js'

export const faceTabs = [1, 2, 0]
const remember = (s, i) => {
  const ids = faceList(s)
  s.beforeFilter = Math.max(0, Math.min(i, ids.length - 1))
  s.facePositions ??= {}
  s.facePositions[s.filter] = { id: ids[s.beforeFilter], index: s.beforeFilter }
}
function selectTab(s, id) {
  s.page = 'faceFilter'
  s.filter = s.choice = id
  const ids = faceList(s)
  const saved = s.facePositions?.[id]
  const index = ids.indexOf(saved?.id ?? s.face)
  remember(s, index < 0 ? saved?.index ?? 0 : index)
}
function browse(s, index) {
  remember(s, index)
  if (!faceList(s).length) return selectTab(s, s.filter)
  s.page = 'group'
  s.choice = s.beforeFilter
}

// TimesVibe 41220003 · session-local row selection uses IDs so a removed
// favorite cannot silently retarget another tab's selection.
export function faceInput(s, action, delta, applyFace) {
  if (s.cursor !== 0) return false
  const back = action === 'back', turn = action === 'turn'
  if (!turn && !back && action !== 'enter') return false
  switch (s.page) {
    case 'menu':
      if (action !== 'enter') return false
      s.facePositions = {}
      s.filter = 0
      browse(s, faceList(s).indexOf(s.face))
      break
    case 'faceFilter':
      if (back) s.page = 'menu'
      else if (turn) selectTab(s, faceTabs[wrap(faceTabs.indexOf(s.filter) + delta, faceTabs.length)])
      else browse(s, s.beforeFilter ?? 0)
      break
    case 'group': {
      const ids = faceList(s)
      if (!ids.length) selectTab(s, s.filter)
      else if (back) {
        remember(s, s.choice)
        selectTab(s, s.filter)
      } else if (turn) s.choice = wrap(s.choice + delta, ids.length)
      else {
        remember(s, s.choice)
        s.pendingFace = ids[s.choice]
        s.page = 'faceActions'
        s.choice = 0
      }
      break
    }
    case 'faceActions': {
      const id = s.pendingFace
      if (back) browse(s, faceList(s).indexOf(id))
      else if (turn) s.choice = wrap(s.choice + delta, choices(s).length)
      else if (s.choice === 0) applyFace(s, id)
      else if (s.choice === 1) {
        s.favorites ^= 1 << id
        if (s.filter === 2) browse(s, s.beforeFilter)
      } else if (id >= profiles.length && !isPhotoFace(id)) {
        s.page = 'confirmFace'
        s.choice = 0
      }
      break
    }
    case 'confirmFace':
      if (turn) s.choice = wrap(s.choice + delta, 2)
      else if (back || !s.choice) {
        s.page = 'faceActions'
        s.choice = 2
      } else {
        const id = s.pendingFace
        if (id >= profiles.length && !isPhotoFace(id)) {
          s.downloads &= ~(1 << id)
          s.favorites &= ~(1 << id)
          s.recent = s.recent.split(',').filter(i => +i !== id).join(',')
          if (s.face === id) s.face = 0
        }
        browse(s, s.beforeFilter)
      }
      break
    default:
      return false
  }
  return true
}
