import { realpathSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { interfaces, serve, snapshot } from './lan/session.mjs'

const addresses = interfaces().map((i) => i.host)
const host = process.argv[2] || (addresses.length === 1 && addresses[0])
if (host !== '127.0.0.1' && !addresses.includes(host)) {
  console.error('请指定与手机同网的本机 IPv4 地址。可选地址为 ' + [...addresses, '127.0.0.1'].join('、'))
  console.error('用法  node simulator/phone.mjs <IP>')
  process.exit(1)
}
const dir = join(realpathSync(fileURLToPath(new URL('.', import.meta.url))), 'dist')
let files
try {
  files = snapshot(dir)
} catch {
  console.error('未找到完整的模拟器构建。请先执行 npm run build。')
  process.exit(1)
}
const session = await serve(host, files)
console.log(session.status().url)
console.log('在手机浏览器中打开一次性链接。保持此终端运行，结束时按 Ctrl+C。服务 8 小时后自动关闭。')
