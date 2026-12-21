import { drawing, factors, maximum, minimum, square } from './metrics.js'

export const dims = (mm, digits = 2) => mm.width.toFixed(digits) + ' × ' + mm.height.toFixed(digits) + ' mm'

export function controls(t, mobile) {
  const profile = mobile ? t('手机', 'Phone') : t('显示器', 'Monitor')
  return `
    <div class="ruler-sheet">
      <div class="ruler-heading">
        <div>
          <small>IPS &nbsp; / &nbsp; 600 × 1024</small>
          <h2 id="rulerTitle">${t('屏幕比例尺', 'LCD scale')}</h2>
        </div>
        <button type="button" id="rulerClose" aria-label="${t('取消', 'Cancel')}"></button>
      </div>
      <div class="ruler-content">
        <div class="ruler-options" role="group" aria-label="${t('有效区', 'Active area')}">
          <button data-aspect="square">${t('7 英寸 · 方形像素', '7″ · Square pixels')}
            <span>${dims(square)}</span>
          </button>
          <button data-aspect="drawing">${t('图纸 · 待复核', 'DWG · Provisional')}
            <span>${dims(drawing, 3)}</span>
          </button>
        </div>
        <div class="ruler-modes" role="group" aria-label="${t('显示倍率', 'Scale')}">
          <button data-mode="fit">${t('适应', 'Fit')}</button>
          <button data-mode="actual">${t('原大', 'Life size')}</button>
          ${factors.map((n) => `<button data-mode="${n}">${n}×</button>`).join('')}
        </div>
        <p id="rulerHint"></p>
        <div id="rulerCalibration" hidden>
          <div class="ruler-profile">
            <label for="rulerProfile">${t('直尺校准', 'Calibration')}</label>
            <select id="rulerProfile">
              ${[1, 2, 3].map((n) => `<option value="${n}">${profile} ${n}</option>`).join('')}
            </select>
          </div>
          <p id="rulerStatus"></p>
          <div class="ruler-track">
            <div id="rulerSpan" aria-hidden="true"><b>0</b><span></span></div>
          </div>
          <div class="ruler-length">
            <input type="range" min="${minimum}" step="1" aria-label="${t('刻度长度', 'Line length')}" id="rulerSlider"/>
            <label for="rulerLength">50 mm =</label>
            <input type="number" id="rulerLength" step="1" min="${minimum}" max="${maximum}" inputmode="numeric" required>
            <span>px</span>
          </div>
          <p id="rulerHelp"></p>
          <p id="rulerWarning" role="alert" hidden></p>
          <label class="ruler-check"><input type="checkbox" id="rulerConfirmed">${t('已用直尺核对橙色标线间距', 'I checked the orange marks with a physical ruler')}</label>
        </div>
        <label class="ruler-check"><input type="checkbox" id="rulerTest">${t('叠加圆形与边界测试卡', 'Show circle and boundary test card')}</label>
        <p>${t('仅影响屏幕预览，导出仍为原始 600 × 1024 画面。', 'The test card and scale do not alter the 600 × 1024 PNG.')}</p>
      </div>
      <div class="ruler-bottom">
        <span id="rulerOutput" role="status"></span>
        <button id="rulerApply">${t('查看屏幕', 'View LCD')}</button>
      </div>
    </div>`
}

// Keep the SVG separate from both the LCD backing canvas and the WebGL texture.
export const testCard = `
  <svg id="rulerCard" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1024"
    preserveAspectRatio="none" aria-hidden="true" hidden>
    <defs>
      <pattern id="tc-ruler-grid" x="0" y="12" width="100" height="100" patternUnits="userSpaceOnUse">
        <path d="M0 100V0H100" fill="none" stroke="#a0abba" stroke-width="2" opacity=".45"/>
      </pattern>
    </defs>
    <rect width="600" height="1024" fill="#121316"/>
    <rect width="600" height="1024" fill="url(#tc-ruler-grid)"/>
    <g stroke="#ff863c" fill="none">
      <rect x="1" y="1" width="598" height="1022" stroke-width="2"/>
      <path d="M12 72V12H72M528 12H588V72M12 952V1012H72M528 1012H588V952" stroke-width="8"/>
      <circle cx="300" cy="512" r="200" stroke-width="4"/>
      <path d="M275 512H325M300 487V537" stroke-width="4"/>
    </g>
    <g fill="#f5f6f7" font-size="26" letter-spacing="3" text-anchor="middle">
      <text x="300" y="72">600 × 1024</text>
      <text x="300" y="240">Ø 400 px</text>
      <text x="300" y="968">100 × 100 px</text>
    </g>
  </svg>
`
