# Blender 与模拟器交接

## TimesCube 03B

本版在 Blender 5.0.1 内修改整机。沿用原配色与扁旋钮，以用户确认的 03B 六视图确定轮廓，以提手、风口和主旋钮特写确定表面工艺。后续外观改动也应先在本机 Blender 内修改和核验，再更新模拟器。产品模型、正交六面与工艺特写共用同一份几何。

- 以 [硬件说明](../../hardware/README.md) 和本机核验过的装配版本 为准。保留 STEP 中 125 mm 主体宽深、屏幕中心离地 132 mm、前屏平面距中轴 42.8 mm、主旋钮中心高 29.9 mm 和双键中心距 55 mm。STEP 转到 Blender 的毫米坐标为 `(X, -Y, 132-Z)`。
- 保留 v2 的显示面、曲面罩和带 11 道竖纹的侧面扁旋钮，共 17 个原有零件。暖银细纹外壳配橙色双提手。握杆和正面银色主旋钮使用菱形滚花网格，正面另有深色端面、白色指示线、金属倒角和橙色光圈。
- 两根横杆按俯视图平行跨过机身。正交侧视沿轴向看，支架会挡住握杆。左右壳共享开孔轮廓，每侧上方四孔、下方三孔，带蜂窝纹内衬。底部九道直栅、四个防滑脚和各自的压圈分开建模。
- 底部前后左右四个灯窗可独立调色，前后默认青色，左右默认粉紫。外侧的包角导光件表现渐变。舱内上下灯与底座氛围灯分开控制。
- 含提手、旋钮与背部外饰的概念模型外包络约为 131.23 × 146.13 × 258.54 mm。舱内净空、开门行程、脱模方向、壁厚、开孔、散热、光路和实际 LED 分区需结构与样机确认。

## 在仓库根目录复现

使用单独的 Blender 后台进程和新的输出目录。以下命令仅需仓库文件。将 `blender` 换成本机可执行程序。不要在正在编辑的场景内直接执行构建脚本。

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P integrations/blender/build.py -- --out .local/model-03b
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P integrations/blender/verify.py -- .local/model-03b
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P integrations/blender/review.py -- .local/model-03b Front Right Left Rear Top Bottom Perspective Handle Air Control Lower RearVent Feet --samples 42
```

第一步生成 `TimesCube.blend`、`TimesCube.glb`。可选参数 `--source-v2 .local/model-v2/TimesCube.blend` 从原工程追加已确认的零件。未提供时在 Blender 中重建等价几何。本机同版本 Blender 分别使用两条路径导出，GLB 的 SHA-256 一致。第三步由 Cycles 渲染指定机位，省略机位列表可输出全部视角。支持 OptiX 的电脑可追加 `--gpu`，快速检查构图可用 `--scale 35 --samples 8`。

给第一步追加 `--preview .local/Display.png` 可在本地工程内打包一张 600 × 1024 模拟器表盘。省略时使用素色屏面。追加 `--render` 可同时渲染 `Studio.png`。布光与屏幕图仅用于本地展示，模拟器用实时画布和自己的光照。

需要 STEP 对照时，先按照[硬件说明](../../hardware/README.md)准备本机清单与原件并核对校验值，并在本机忽略目录安装可选读入器。运行以下命令后，给第一步追加 `--cad .local/step.json`。在 Blender 大纲视图打开 `90 · STEP reference` 集合，可叠加 44 件参考线框。

```sh
node tools/check.mjs --local
npm install --prefix .local occt-import-js@0.0.23
node integrations/blender/prepare.cjs
```

只有重建网格与三张程序纹理进入 `simulator/public/models/TimesCube.glb`。构建脚本完成 GLB 导出后才加入本地表盘与隐藏参考层。不要提交含原始资料的工程、STEP 缓存、图纸或工作室渲染。模型导出和模拟器接口由同一任务维护。

## 模拟器接口与验证

- GLB 使用米，Y 向上，正面朝 +Z，原点位于底面中央。`Body` 为主体，`Shield` 为曲面罩，`Screen` 是单独的前屏，中心位于 (0, 0.132, 0.0428)。纹理左上角对应 glTF UV (0, 0)，使用 `flipY=false`。默认 90.36 × 154.21 mm 按方形像素预览，图纸比例仅收窄显示面。屏幕画布始终 600 × 1024。
- `Back`、`Power`、`Knob`、`Dimmer`、`LampKey` 是射线命中对象的前缀。`Trim_LightTop` 和 `Trim_LightBottom` 分别响应上下光源，`Trim_DiffuserTop`、`Trim_DiffuserBottom` 是对应的扩散面。模拟器单独添加实物摆件、阴影、玻璃反射和环境灯。
- 底部四个灯窗的节点名为 `Trim_RGBFront`、`Trim_RGBRear`、`Trim_RGBLeft`、`Trim_RGBRight`。左右导光件为 `Trim_RGBEdgeLeft`、`Trim_RGBEdgeRight`，均独立于舱内上下光源。导光件的渐变贴图同时用于基色和自发光，模拟器若动态计算渐变须替换这两项或整套材质。
- 导出件有 56 个网格、168,080 个三角形、33 种材质和三张内嵌纹理，分别为 512 × 512 涂层、256 × 256 蜂窝细网、128 × 4 导光渐变。共 6,969,376 字节，SHA-256 为 `4db500170ce9f357d431440448cd5a941922aa1e03bfd92f4db023933f4993b9`。
- `verify.py` 重开本地工程并另起空场景导入 GLB。检查内嵌贴图、包络、屏面朝向和四角 UV，用射线检查开孔、背部格栅、底脚和灯窗的可见性。通过后再更新模拟器模型。
- 开发服务运行时用 `node simulator/detail.test.mjs` 核对浏览器收到的模型、五个特写与复位。运行 `node simulator/orbit.test.mjs`、`node simulator/transmission.test.mjs` 和 `node simulator/base-lights.test.mjs` 分别核验旋转与缩放、透显、底灯。无头浏览器只模拟触摸，手机 GPU、实机光学、颜色与实际开模条件待验证。
