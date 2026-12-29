# 旧项目参考索引

所有 UI、交互逻辑和动画必须严格对照本地 TimesVibe 当前版本，优先复用已授权实现。先核对对应源码与运行页面，按[协作流程](collaboration.md)逐项验证。下文版本号是历史核对记录，其他项目仅作补充，不能覆盖当前基准或用户已确认的 TimesCube 差异。

| 来源 | 取舍 |
| --- | --- |
| Gitee · 480 / AstroToo | 参考 `src/components/DevicePresentationScale/DevicePresentationScale.tsx`，逻辑画布只在展示端缩放。屏幕与桌面工具分离，保留原始像素检查。 |
| GitHub · TimeCode-Vibe | 参考 `src/timecode-vibe/TimeCodeVibeApp.tsx` 的设备输入分发、`GalleryPhotoImage.tsx` 的预解码与裁切。产品范围收敛至表盘、照片、灯光。 |
| GitHub · BarToo | 参考 `src/device/rotary.js` 的旋钮位移与操作分离、`src/workbench.js` 的证据状态和 `scripts/preview.mjs` 的后台启动方式。分别检验输入步骤和可见反馈。 |

## 其他历史参考

以下列出设计和交互参考来源。TimesCube 保持独立历史。经用户授权复用的 TimesVibe 界面素材及字体按[资源说明](../simulator/menu/vibe-assets/README.md)登记，源码和交互逻辑在本项目中实现。

| 项目 | 先看哪里 | 用在 TimesCube 时怎么判断 |
| --- | --- | --- |
| GitCode · TimesVibe | `design-system/registry.json`、`scripts/accept_alarm_knob_step.mjs` | 参考如何对照变更前后的焦点和输入反馈。若有连续输入，覆盖跨边界、禁用项和快速操作。按新机输入表重定步进。 |
| GitCode · BarToo | `docs/product-evidence.md`、`docs/interaction-decisions.md` | 借鉴原件校验、草图走查与决定分离。优先让硬件和交互争议能追溯到具体依据。 |
| GitHub · BarToo | `docs/workflow.md`、`public/spec/features.json` | 参考从入口到返回路径的功能索引和比例校准。重新测量 TimesCube 显示区，不沿用原屏幕比例。 |
| GitHub · TimeCode-Vibe | `src/domain/deviceNavKeys.ts`、`src/App.tsx` | 借鉴输入事件映射，把模拟器键盘与产品操作分开。只有硬件支持的操作才进入正式交互。 |
| GitHub · Pixoo64 Studio | `scripts/online-flow.test.mjs`、`STUDIO-QA.md` | 参考离线测试、资源缺失提示和跨平台验收。真实设备连接、账号与发布要单独验证。 |

选择参考方案时，在对应提案或 PR 写清原项目与版本、可复用的行为、TimesCube 的差异及验证方法。涉及代码或素材迁移时先核查来源权限、许可和第三方依赖。引用私有项目只保留必要信息。

## BarToo 走查适配

按 BarToo 参考版本 核对了 `docs/workflow.md`、`docs/languages.md`、`docs/lcd-standard.md`、`docs/delivery.md`、`docs/admin.md` 和 `public/spec/features.json`。保留功能编号与返回路径、独立交互草图、界面和设备双语言、实体标尺与像素倍率、手机预览和分环境验收。TimesCube 的显示基准、操作事件和偏好边界见[项目走查指南](review/README.md)。

TimesCube 无扬声器，主旋钮负责导航与确认，侧旋钮负责屏幕亮度和熄屏唤醒，灯光键控制底座 RGB。音量、歌词、音源和 EQ 不在产品范围内。触控和断电恢复待硬件确认。开发工具提供本机记录与导出，跨端修改通过任务分支与 PR 整合，避免手机浏览器改写项目文件。

## TimesVibe 菜单适配

对照 TimesVibe `7584b152` 中的 `DeviceMenu.tsx`、`NingguangMenu.tsx`、`menuVisuals.ts` 与 V6 浅色交付图。采用五项循环和 160 ms 余弦过渡。TimesVibe 1.17.192 的 registry.json 和 tokens.json 为适配依据，以正式模拟器原屏对照。位置按 800 × 1280 到 600 × 1024 分轴映射，字体、图标及圆形控件按宽度等比缩放。保留透明 IPS 预览。选中一项时，附近四个入口仍可直接辨认和点按。

层级对照 TimesVibe 7584b152 的 productDefinitions.ts、TimesVibeApp.tsx、WifiOnboardingPage、LanguagePage、functionHomes 及各功能页面。保留语言选择、可跳过配网、资源预览与应用分离、工具计时和设置逐级返回。按 TimesCube 的五项顺序组织，去掉屏幕主菜单标题，空间舱的调试功能保留在内容面板。保留无声视觉反馈，排除录音、噪声传感、音频与未确认硬件。

设备设置对照 TimesVibe 3c87b14d 的分组和「关于」版式。未接入的服务仅显示连接条件。可用空间按 500 MB 扣除导入文件大小。具体操作和返回逻辑见[功能框架](http://127.0.0.1:4820/?review=map)及 [54 条走查路径](review/paths.md)。

### 主页旋钮快切

对照 TimesVibe `7584b152` 的 `QuickFaceRotary.ts`、`QuickFaceStack.tsx`、`resourcePages.tsx` 和 `components.quickFaceStack`。主页旋转直接预览，连续输入累计目标。停转 160 ms 后应用最后一项，再保留 1200 ms。中间卡片放大，上下各露两张，保留层间软阴影。菜单中的「我的表盘」仍使用管理列表与显式应用操作。

TimesCube 在已安装表盘之后加入手办与盆栽，两者前屏显示时间与日期。继续旋转可回到首款表盘。主菜单保留五项。核对[快切序列](http://127.0.0.1:4820/?review=wire&feature=face.browse)和[按下或熄屏中断](http://127.0.0.1:4820/?review=wire&feature=nav.dial)。

### 灯光与输入的适配边界

[灯光控制](http://127.0.0.1:4820/?preview=lights)沿用 TimesVibe 的分组列表和原行返回方式。具体分工依据 TimesCube 的上下光源结构和底座四个灯窗。屏幕光有统一亮度和七色选择，底座 RGB 氛围灯有开关、灯光选择、静态灯光或动态灯效、亮度。四个灯窗联动，静态与动态各有 8 项，分别记住上次选择。

- 两组亮度每格变化 5 个百分点，实时生效，按下或返回保留。颜色、灯光类型和具体效果按下应用，返回取消。
- [侧旋钮演练](http://127.0.0.1:4820/?review=wire&feature=light.dimmer)检查转动唤醒和调亮度。短按只熄屏或原地唤醒，保留计时、页面和底座 RGB。整机休眠由电源键控制。
- [灯光键演练](http://127.0.0.1:4820/?review=wire&feature=light.keys)检查短按在当前类型内切到下一项，底座关闭时同时点亮。长按 800 ms 仅切换底座开关，松手不补发短按。
- [设备设置](http://127.0.0.1:4820/?preview=settings)与侧旋钮共用屏幕亮度。主菜单的灯光图标沿用同组图标的叠层效果，未选中为灰阶，选中为暖色渐变。硬件输入时序与光学效果另用样机验证。
