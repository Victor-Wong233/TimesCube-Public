// Generate the machine-readable handoff and the printable case list from the live rules.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { features, groups, version, startView } from './catalog.js'
import { controlRules, standardGroups } from './standards.js'
import { dimensions, rotary, menuGeometry } from '../model.js'
import { languages } from '../locale/catalog.js'
const root = fileURLToPath(new URL('../../', import.meta.url))
const verify = process.argv.includes('--check')
function put(file, content) {
  const path = resolve(root, file)
  if (verify)
    assert.equal(
      readFileSync(path, 'utf8').replaceAll('\r\n', '\n') === content,
      true,
      'Regenerate with node simulator/studio/document.mjs · ' + file,
    )
  else {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content)
  }
}
const list = features.map((f) => ({
  id: f.id,
  scope: f.scope,
  start: f.start,
  view: startView(f),
  ...Object.fromEntries(
    ['cn', 'en'].map((lang) => [
      lang === 'cn' ? 'zh-Hans' : 'en',
      Object.fromEntries(
        ['name', 'entry', 'action', 'expect', 'exit'].map((field, i) => [field, f[lang][i]]),
      ),
    ]),
  ),
}))
put(
  'simulator/public/spec/features.json',
  JSON.stringify(
    {
      version,
      model: '03B',
      dimensions,
      storage: '4 Gb',
      rotary,
      menuGeometry,
      languages,
      groups,
      features: list,
      controlRules,
      standardGroups,
      sources: [
        'hardware/README.md',
        'docs/product.md',
        'docs/display.md',
        'docs/languages.md',
        'docs/review/README.md',
        'integrations/blender/README.md',
      ],
    },
    null,
    2,
  ) + '\n',
)
const file = [
  '# TimesCube 03B · 功能清单 ' + version,
  '',
  '由模拟器的功能定义生成。请改源文件后执行 `node simulator/studio/document.mjs` 同步。编号链接打开本机默认端口。',
  '',
  '## 操作映射',
  '',
  '| 操作 | 键盘 | 反馈与边界 |',
  '| --- | --- | --- |',
  ...controlRules.map(([name, , kbd, logic]) => '| ' + name + ' | ' + kbd + ' | ' + logic + ' |'),
]
for (const [id, group] of groups) {
  file.push('', '## ' + group, '', '| 功能 | 入口 | 操作 | 预期 | 返回 |', '| --- | --- | --- | --- | --- |')
  for (const f of features.filter((f) => f.group === id))
    file.push(
      '| [' + f.id + '](http://127.0.0.1:4820/?review=map&feature=' + f.id + ') ' + f.cn.join(' | ') + ' |',
    )
}
put('docs/review/paths.md', file.join('\n') + '\n')
console.log(
  'TimesCube',
  version,
  '·',
  features.length,
  'paths ·',
  Object.keys(languages).length,
  'languages',
  verify ? 'verified' : 'generated',
)
