import { createState, input, startSetup } from '../model.js'
import { entries } from '../menu/geometry.js'
import { startView } from './catalog.js'

// Entry points follow real menu routing, so starting a case also initializes
// focus, edit buffers, tool sessions and return destinations.
export function seed(f) {
  const key = f.start
  const view = startView(f)
  const mode = key === 'photos' ? 'photos' : ['chamber', 'reef'].includes(key) ? 'chamber' : 'faces'
  const state = createState({
    mode,
    welcomed: key !== 'setup',
    wifi: ['market', 'calendarBound'].includes(key) ? 'Studio' : '',
    bound: key === 'calendarBound',
    shell: view !== 'screen',
    face: key === 'sundial' ? 5 : 0,
    size: key === 'sundial' ? 65 : 90,
    scene: key === 'reef' ? 1 : 0,
  })
  if (key === 'setup') startSetup(state)
  else if (key === 'menu') input(state, 'enter')
  else if (view === 'screen' && !['screen', 'scale'].includes(key)) {
    input(state, 'enter')
    state.cursor = ['face', 'photo', 'light', 'utility', 'settings'].indexOf(f.group)
    input(state, 'enter')
    if (!['library', 'albums'].includes(key)) {
      const route = { split: 'screenBrightness', calendarBound: 'calendar', lcd: 'language' }[key] || key
      state.choice = entries(state).findIndex(([, id]) => route === id)
      if (state.choice < 0) throw Error('Missing LCD route for ' + f.id)
      input(state, 'enter')
    }
  }
  const panel = f.group === 'light' && f.id !== 'light.dimmer'
    ? 'lightPanel'
    : f.group === 'tool'
      ? 'debugPanel'
      : ['bay','photo','face'].includes(f.group)
        ? 'contentPanel'
        : 'keyPad'
  return { state, view, panel }
}
