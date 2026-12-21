import './panel.css'

export function initPhone({ getLang }) {
  let root, lang, timer, active, pending, last, copied
  const copy = (cn, en) => (lang === 'zh-Hans' ? cn : en)
  const el = (id) => root.querySelector('#lan' + id)
  function mount() {
    if (!import.meta.env.DEV) {
      root.textContent = copy(
        '请在电脑本机开发服务中启动手机预览。',
        'Start phone preview on the local desktop server.',
      )
      return
    }
    root.innerHTML = `
      <div class="lan-status">
        <strong id="lanState" role="status"></strong>
        <small id="lanTime"></small>
      </div>
      <div id="lanSetup" hidden>
        <label for="lanHost">${copy('与手机同网的 IPv4 地址', 'IPv4 address on the phone’s network')}</label>
        <select id="lanHost"></select>
        <button id="lanStart" type="button">${copy('启动手机预览', 'Start phone preview')}</button>
      </div>
      <div id="lanSession" hidden>
        <div id="lanInvite">
          <img alt="${copy('手机预览一次性二维码', 'Single-use phone QR code')}" id="lanCode" />
          <p>${copy('手机连接同一网络，用相机扫码后在浏览器中打开。', 'Connect to this network, then scan with your camera to open the preview.')}</p>
          <div class="lan-share">
            <input readonly id="lanLink" aria-label="${copy('一次性链接', 'Single-use link')}" />
            <button id="lanCopy" type="button"></button>
          </div>
        </div>
        <p id="lanJoined" hidden>${copy('二维码已使用。在原浏览器刷新可继续查看。更换手机会让旧会话失效。', 'QR code redeemed. Refresh in the same browser. Changing phones ends the previous session.')}</p>
        <div class="lan-actions">
          <button id="lanUpdate" type="button">${copy('更新版本', 'Update build')}</button>
          <button id="lanRenew" type="button"></button>
          <button id="lanStop" type="button">${copy('停止预览', 'Stop')}</button>
        </div>
      </div>
      <p id="lanMessage" role="status"></p>
      <p class="lan-policy">${copy(
        '仅用于可信局域网。HTTP 未加密，服务运行 8 小时。手机只接收模拟器静态包，不含电脑导入的照片和本机视频。',
        'Trusted LAN only. HTTP is unencrypted. Access lasts 8 hours. The static preview excludes desktop photo imports and local videos.',
      )}</p>`
    for (const action of ['start', 'update', 'renew', 'stop']) {
      el(action[0].toUpperCase() + action.slice(1)).onclick = () => request(action)
    }
    el('Copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(el('Link').value)
        copied = true
        el('Copy').textContent = copy('已复制', 'Copied')
      } catch {
        el('Link').select()
        message(copy('请手动复制选中的链接。', 'Copy the selected link manually.'))
      }
    }
    el('Link').onclick = (e) => e.currentTarget.select()
  }

  function message(text, invalid = false) {
    el('Message').textContent = text
    el('Message').hidden = !text
    el('Message').classList.toggle('invalid', invalid)
  }

  function show({ choices, session, expired, busy }) {
    const host = el('Host')
    const state = el('State')
    const previous = host.value
    if (JSON.stringify(choices) !== host.dataset.choices) {
      host.replaceChildren(...choices.map((i) => new Option(i.host + ' · ' + i.name, i.host)))
      host.dataset.choices = JSON.stringify(choices)
      if (choices.some((i) => i.host === previous)) host.value = previous
    }
    el('Setup').hidden = !!session || !choices.length
    el('Session').hidden = !session
    el('Time').textContent = ''
    state.dataset.active = !!session
    el('Invite').hidden = !session?.url
    el('Joined').hidden = !session?.used
    if (el('Link').value !== (session?.url || '')) {
      el('Link').value = session?.url || ''
      if (session?.qr) el('Code').src = session.qr
      else el('Code').removeAttribute('src')
      copied = false
    }
    el('Copy').textContent = copied ? copy('已复制', 'Copied') : copy('复制链接', 'Copy link')
    if (session) {
      const expires = new Date(session.expires)
      const clock = expires.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      const day = expires.toDateString() === new Date().toDateString() ? '' : copy('明日 ', 'Tomorrow ')
      el('Time').textContent = copy(day + clock + ' 到期', 'Until ' + day + clock)
      state.textContent =
        session.address +
        ' · ' +
        (session.used ? copy('已扫码', 'Redeemed') : copy('待扫码', 'Ready to scan'))
      el('Renew').textContent = session.used ? copy('更换手机', 'New phone') : copy('换新码', 'New QR')
    } else if (!choices.length) {
      state.textContent = copy(
        '未找到局域网，请连接有线网络或 Wi-Fi。',
        'No LAN found. Connect to Ethernet or Wi-Fi.',
      )
    } else {
      state.textContent = expired
        ? copy('上次预览已到期', 'Session expired')
        : copy('预览未启动', 'Preview off')
    }
    if (busy) state.textContent = copy('正在构建手机预览…', 'Building phone preview…')
    disable(busy)
  }

  function disable(value) {
    for (const button of root.querySelectorAll('button, select')) button.disabled = !!value
  }
  async function request(action) {
    if (pending) return
    pending = action
    clearTimeout(timer)
    const updating = action !== 'status'
    if (updating) {
      disable(true)
      message(copy('正在处理…', 'Working…'))
    }
    try {
      const headers = { 'x-timescube-control': 'phone' }
      if (action === 'start') headers['x-timescube-address'] = el('Host').value
      const response = await fetch('/__timescube/phone/' + action, {
        method: 'POST',
        headers,
        cache: 'no-store',
        redirect: 'error',
      })
      if (!response.ok) throw Error(String(response.status))
      const next = await response.json()
      if (
        !last ||
        last.session?.url !== next.session?.url ||
        updating ||
        el('Message').classList.contains('invalid')
      ) {
        message(
          action === 'update' ? copy('已更新。请在手机浏览器刷新。', 'Updated. Refresh on the phone.') : '',
        )
      }
      last = next
      show(last)
    } catch (e) {
      if (last) show(last)
      const text = {
        400: copy(
          '网络地址已变更，请停止旧会话并重新选择。',
          'Network changed. Stop the old session and choose again.',
        ),
        403: copy('请从电脑本机地址打开。', 'Open the simulator on localhost.'),
        409: copy('服务状态已变化，请稍后重试。', 'Session changed. Please retry.'),
        500: copy(
          '构建或启动失败，请检查依赖和网络。',
          'Build or start failed. Check dependencies and network.',
        ),
      }
      message(
        text[e.message] || copy('暂时无法访问本机服务，正在重试。', 'Desktop server unavailable. Retrying…'),
        true,
      )
    } finally {
      pending = null
      if (active)
        timer = setTimeout(() => {
          if (root.isConnected && root.getClientRects().length) request('status')
        }, 4000)
    }
  }
  function pause() {
    active = false
    clearTimeout(timer)
  }
  function refresh() {
    const panel = document.getElementById('phonePanel')
    if (!panel) return pause()
    if (panel !== root || lang !== getLang() || !el('State')) {
      root = panel
      lang = getLang()
      mount()
    }
    if (!import.meta.env.DEV) return
    active = true
    if (last) show(last)
    request('status')
  }
  return { refresh, pause }
}
