import { createElement, Expand, Ruler, Shrink, X } from 'lucide'
import {
  factors,
  lineSize,
  maximum,
  minimum,
  projection,
  reference,
  screenKey,
  validLength,
} from './metrics.js'
import { controls, dims, testCard } from './view.js'
import './ruler.css'

const $ = (id) => document.getElementById(id)
const icon = (node) => createElement(node, { 'aria-hidden': 'true' })
const ratio = () => window.devicePixelRatio || 1
const pinched = () => Math.abs((window.visualViewport?.scale ?? 1) - 1) > 0.01
const mobile = () => matchMedia('(pointer: coarse)').matches
const display = () => screenKey(window.screen, ratio(), mobile())

function readProfile(key) {
  const data = { slot: '1', lengths: {} }
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    for (const slot of ['1', '2', '3']) {
      const px = saved?.lengths?.[slot]
      if (validLength(px)) data.lengths[slot] = px
      if (saved?.slot === slot) data.slot = slot
    }
  } catch {}
  return data
}

// A browser may drop the synthetic click immediately after a touch-pan.
function action(button, activate) {
  let start
  button.ontouchstart = ({ touches }) => {
    start = touches.length === 1 ? touches[0] : null
  }
  button.ontouchcancel = () => {
    start = null
  }
  button.addEventListener(
    'touchend',
    (event) => {
      const end = event.changedTouches[0]
      if (!start || !end || end.identifier !== start.identifier) return
      const distance = Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY)
      start = null
      if (distance >= 9 || !button.contains(document.elementFromPoint(end.clientX, end.clientY))) return
      event.preventDefault()
      activate()
    },
    { passive: false },
  )
  button.onclick = activate
}

export function initRuler({ getLang, getPhysical, apply }) {
  const t = (zh, en) => (getLang() === 'zh-Hans' ? zh : en)
  const stage = $('stage')
  const dialog = document.createElement('dialog')
  dialog.id = 'rulerDialog'
  dialog.setAttribute('aria-labelledby', 'rulerTitle')
  document.body.append(dialog)
  $('display').insertAdjacentHTML('beforeend', testCard)
  const card = $('rulerCard')
  const quick = document.createElement('button')
  quick.id = 'rulerQuick'
  quick.setAttribute('aria-haspopup', 'dialog')
  const caption = document.createElement('span')
  quick.append(icon(Ruler), caption)
  action(quick, open)
  const expand = document.createElement('button')
  expand.id = 'rulerExpand'
  action(expand, () => stretch(!stage.classList.contains('ruler-expanded')))
  stage.querySelector('.zoom').append(quick, expand)
  const label = (el, text) => {
    el.title = text
    el.setAttribute('aria-label', text)
  }

  let key,
    prefs,
    mode,
    physical,
    active = null,
    now = {},
    cardVisible = false
  let rememberedScroll = 0
  let alignment = 0

  function snapOrigin() {
    alignment = 0
    const pane = $('display')
    pane.style.removeProperty('translate')
    if (!factors.includes(active?.mode)) return
    // Centering the canvas in an odd-width viewport can place its edge between device pixels.
    const rect = pane.getBoundingClientRect()
    const correction = (v) => (Math.round(v * ratio()) / ratio() - v) / active.zoom
    pane.style.translate = correction(rect.left) + 'px ' + correction(rect.top) + 'px'
  }

  function stretch(on) {
    const was = stage.classList.contains('ruler-expanded')
    if (on && !was) rememberedScroll = window.scrollY
    stage.classList.toggle('ruler-expanded', on)
    document.body.classList.toggle('ruler-measuring', on)
    expand.setAttribute('aria-pressed', on)
    expand.replaceChildren(icon(on ? Shrink : Expand))
    if (was && !on) window.scrollTo(0, rememberedScroll)
    updateCaption()
  }
  document.addEventListener(
    'keydown',
    (event) => {
      if (
        event.key === 'Escape' &&
        !document.querySelector('dialog[open]') &&
        stage.classList.contains('ruler-expanded')
      ) {
        event.preventDefault()
        event.stopPropagation()
        stretch(false)
        expand.focus({ preventScroll: true })
      }
    },
    true,
  )
  function updateCaption() {
    const enlarged = stage.classList.contains('ruler-expanded')
    const cropped = stage.classList.contains('large')
    const size =
      active?.mode === 'actual'
        ? pinched()
          ? t('缩放中', 'Pinch zoom')
          : t('原大', 'Life size')
        : factors.includes(active?.mode)
          ? active.mode + '×'
          : ''
    const text = cropped ? t('局部', 'Crop') : t('整屏', 'Full')
    const captionText = size ? size + ' · ' + text : text
    if (caption.textContent !== captionText) caption.textContent = captionText
    label(
      quick,
      t('屏幕比例尺', 'LCD scale') +
        ' · ' +
        captionText +
        (cropped ? t(' · 拖动查看', ' · Drag to pan') : ''),
    )
    label(expand, enlarged ? t('退出满窗测量', 'Exit full window') : t('满窗测量', 'Use full window'))
  }
  stretch(false)

  function refresh(state) {
    now = state
    if (!state.screen || state.zoom !== active?.zoom || state.physical !== active?.physical) active = null
    if (!state.screen) {
      cardVisible = false
      if (stage.classList.contains('ruler-expanded')) stretch(false)
    }
    quick.hidden = expand.hidden = !state.screen
    card.toggleAttribute('hidden', !cardVisible)
    stage.classList.toggle('ruler-screen', state.screen)
    stage.classList.toggle('ruler-scaled', state.screen && state.zoom != null)
    stage.classList.toggle('ruler-integer', factors.includes(active?.mode))
    if (!alignment && (factors.includes(active?.mode) || $('display').style.translate))
      alignment = requestAnimationFrame(snapOrigin)
    if (state.screen) updateCaption()
  }

  // Pixel density, browser zoom or screen changes may invalidate a physical measurement.
  function recheck() {
    const changed = key !== display()
    if (changed && active && now.screen && active.mode !== 'fit') {
      active = null
      apply({ physical: getPhysical(), zoom: null })
    }
    if (changed && dialog.open) loadDraft()
    if (dialog.open) render()
    if (now.screen) updateCaption()
  }
  const resolutionWatch = () => {
    matchMedia('(resolution: ' + ratio() + 'dppx)').addEventListener(
      'change',
      () => {
        resolutionWatch()
        recheck()
      },
      { once: true },
    )
  }
  resolutionWatch()
  window.addEventListener('resize', recheck)
  window.addEventListener(
    'scroll',
    () => {
      if (!alignment && factors.includes(active?.mode)) alignment = requestAnimationFrame(snapOrigin)
    },
    { passive: true },
  )
  window.screen.addEventListener?.('change', recheck)
  window.visualViewport?.addEventListener('resize', recheck)

  function loadDraft() {
    key = display()
    prefs = readProfile(key)
    $('rulerProfile').value = prefs.slot
    changeSlot()
  }
  function changeSlot() {
    const length = prefs.lengths[$('rulerProfile').value]
    $('rulerLength').value = length ?? Math.round((96 * reference) / 25.4)
    $('rulerSlider').max = Math.max(length || 0, 520)
    $('rulerConfirmed').checked = !!length
  }

  function render() {
    const input = $('rulerLength')
    const px = input.valueAsNumber
    const valid = validLength(px)
    const actual = mode === 'actual'
    const projector = projection(mode, physical, px, ratio())
    const mm = projector.mm
    const snapshot = $('rulerProfile').value
    const saved = prefs.lengths[snapshot]
    for (const button of dialog.querySelectorAll('[data-mode]'))
      button.setAttribute('aria-pressed', button.dataset.mode === mode)
    for (const button of dialog.querySelectorAll('[data-aspect]'))
      button.setAttribute(
        'aria-pressed',
        button.dataset.aspect === (projector.physical ? 'drawing' : 'square'),
      )
    $('rulerHint').textContent = actual
      ? t(
          '请将浏览器缩放恢复到 100%。切换显示器或修改缩放后，请重新核对。',
          'Use 100% browser zoom. Recheck after switching screens or changing zoom.',
        )
      : mode === 'fit'
        ? t(
            '按可用空间等比缩放。图纸比例横向收窄约 4.9%，可用测试卡检查圆形。',
            'Fit to available space. The provisional panel is 4.9% narrower. Check the circle on the test card.',
          )
        : t(
            '方形像素。每个源像素显示为 ' + mode + ' × ' + mode + ' 个设备像素。',
            'Square pixels. Each source pixel spans ' + mode + ' × ' + mode + ' device pixels.',
          )
    $('rulerCalibration').hidden = !actual
    if (actual) {
      const track = dialog.querySelector('.ruler-track')
      const slider = $('rulerSlider')
      const line = $('rulerSpan')
      if (valid) {
        slider.max = Math.max(Number(slider.max), px)
        slider.value = px
        slider.style.setProperty('--level', (100 * (px - minimum)) / (slider.max - minimum) + '%')
      }
      const span = lineSize(valid ? px : Number(slider.value), track.clientWidth - 48)
      line.style.width = span.width + 'px'
      line.dataset.mm = span.mm
      line.querySelector('span').textContent = span.mm + ' mm'
      const matched = saved === px
      $('rulerStatus').textContent = [
        matched ? t('已校准', 'Calibrated') : t('待核对', 'Check ruler'),
        window.screen.width + ' × ' + window.screen.height,
        'DPR ' + ratio().toFixed(2),
      ].join(' · ')
      $('rulerHelp').textContent = t(
        '调整滑杆，使橙色标线相距 ' + span.mm + ' mm。数字栏按 50 mm 折算，单位为 CSS 像素。',
        'Match the orange marks to ' + span.mm + ' mm. The field uses CSS pixels per 50 mm.',
      )
      const warning = $('rulerWarning')
      warning.hidden = valid && !pinched()
      warning.textContent = pinched()
        ? t('请先退出双指放大。', 'Reset pinch zoom before calibrating.')
        : t(
            '请输入 ' + minimum + ' 至 ' + maximum + ' 的整数。',
            'Enter a whole number between ' + minimum + ' and ' + maximum + '.',
          )
    }
    $('rulerApply').disabled = pinched() || (actual && (!valid || !$('rulerConfirmed').checked))
    if (pinched() && !actual)
      $('rulerHint').textContent = t('请先退出双指放大。', 'Reset pinch zoom to check scale.')
    const result = $('rulerOutput')
    result.textContent = factors.includes(mode)
      ? 600 * mode + ' × ' + 1024 * mode + ' px'
      : dims(mm, physical ? 3 : 2)
  }

  function open() {
    if (dialog.open) return
    dialog.lang = getLang() === 'zh-Hans' ? 'zh-Hans' : 'en'
    dialog.innerHTML = controls(t, mobile())
    $('rulerClose').append(icon(X))
    $('rulerClose').onclick = () => dialog.close()
    $('rulerTest').checked = cardVisible
    mode = active?.mode || 'fit'
    physical = getPhysical()
    loadDraft()
    for (const button of dialog.querySelectorAll('[data-aspect]')) {
      button.onclick = () => {
        physical = button.dataset.aspect === 'drawing'
        if (physical && factors.includes(mode)) mode = 'fit'
        render()
      }
    }
    for (const button of dialog.querySelectorAll('[data-mode]')) {
      button.onclick = () => {
        mode = button.dataset.mode
        if (factors.includes(mode)) physical = false
        render()
      }
    }
    $('rulerProfile').onchange = () => {
      changeSlot()
      render()
    }
    $('rulerLength').oninput = () => {
      $('rulerConfirmed').checked = false
      render()
    }
    $('rulerSlider').oninput = (event) => {
      $('rulerLength').value = event.target.value
      $('rulerLength').oninput()
    }
    $('rulerConfirmed').onchange = render
    $('rulerApply').onclick = () => {
      if (key !== display() || pinched()) return recheck()
      const px = $('rulerLength').valueAsNumber
      if (mode === 'actual') {
        if (!validLength(px) || !$('rulerConfirmed').checked) return
        prefs.slot = $('rulerProfile').value
        prefs.lengths[prefs.slot] = px
        try {
          localStorage.setItem(key, JSON.stringify(prefs))
        } catch {}
      }
      const next = projection(mode, physical, px, ratio())
      const test = $('rulerTest').checked
      dialog.close()
      apply(next)
      active = { ...next, mode }
      cardVisible = test
      refresh(now)
      stage.scrollIntoView({ block: 'nearest' })
      quick.focus({ preventScroll: true })
    }
    dialog.showModal()
    render()
    dialog.scrollTop = 0
  }
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close()
  }
  function suspend() {
    const saved = {
      active,
      cardVisible,
      expanded: stage.classList.contains('ruler-expanded'),
      display: display(),
    }
    if (saved.expanded) stretch(false)
    active = null
    cardVisible = false
    refresh(now)
    return saved
  }
  function resume(saved) {
    if (stage.classList.contains('ruler-expanded')) stretch(false)
    if (saved.display !== display()) {
      active = null
      cardVisible = false
      refresh(now)
      return false
    }
    active = saved.active
    cardVisible = saved.cardVisible
    if (saved.expanded) stretch(true)
    refresh(now)
    return true
  }
  return { open, refresh, suspend, resume }
}
