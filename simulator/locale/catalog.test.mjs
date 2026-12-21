import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendar, languages, lcd, lcdLanguage, selectLanguage, translate, ui, uiLanguage } from './catalog.js'
import messages from './messages.json' with { type: 'json' }
import { clips, menu, profiles, scenes } from '../model.js'

test('Codes and translation columns follow the BarToo order', () => {
  const codes = 'en zh-Hans zh-Hant ja de th ru ko vi fr tr es pt id it uk sv da pl'.split(' ')
  assert.deepEqual(Object.keys(languages), codes)
  for (const [label, row] of Object.entries(messages)) {
    assert.equal(row.length, codes.length - 1, label)
    assert.ok(row.every((value) => typeof value === 'string' && value.trim()), label)
    assert.equal(translate(label, 'zh-Hans'), label)
  }
  for (const key of [...menu, ...profiles, ...scenes, ...clips, '返回', '确认', '按键', '走查', '手机预览']) {
    assert.ok(Object.hasOwn(messages, key), key)
  }
  for (const code of codes) {
    if (!['ja', 'zh-Hans', 'zh-Hant'].includes(code)) {
      for (const key of Object.keys(messages)) assert.doesNotMatch(translate(key, code), /\p{Script=Han}/u)
    }
    const leap = calendar(new Date(2028, 1, 29, 23, 59), code)
    assert.ok(leap.day.length && leap.date.includes('29'), code)
    assert.notDeepEqual(leap, calendar(new Date(2028, 2, 1), code))
  }
})

test('Changing one language does not change the other or allow an invalid locale', () => {
  assert.equal(uiLanguage(), 'zh-Hans')
  assert.equal(lcdLanguage(), 'zh-Hans')
  selectLanguage('ui', 'fr')
  assert.equal(ui('表盘'), 'Cadrans')
  assert.equal(lcd('表盘'), '表盘')
  selectLanguage('lcd', 'de')
  selectLanguage('lcd', '__proto__')
  selectLanguage('ui', 'not-a-locale')
  assert.equal(lcd('表盘'), 'Uhren')
  assert.equal(ui('表盘'), 'Cadrans')
  assert.equal(ui('123.45%'), '123.45%')
  assert.equal(translate('表盘', null), '表盘')
})
