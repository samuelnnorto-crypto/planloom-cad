# Planloom

[Open the block editor](https://samuelnnorto-crypto.github.io/planloom-cad/) · [Browse 18 drawings](https://samuelnnorto-crypto.github.io/planloom-cad/collection.html) · [DXF sheet](samples/collection.dxf) · [Block schedule](samples/schedule.csv)

A small architectural block library for floor plans. Adjust one dimension, inspect the fit, and deliver the same geometry in an editable CAD block, a vector illustration and a transparent image. The editor runs entirely in the browser. No account, uploads or network requests to external services.

![Dining set with dimensions and the six-block library](docs/editor.png)

## A two-minute handoff

1. Open a [mirrored 800 mm door at 60 degrees](https://samuelnnorto-crypto.github.io/planloom-cad/?block=door&width=800&angle=60&mirror=1). Change the opening angle and compare the clear width with the full extent, which includes the jambs.
2. Use **Copy link** to pass the current block to a reviewer. Each family retains its own changes during this session.
3. Export an individual DXF, SVG or PNG. **Download all 6 blocks** lays out the current variants side by side as separate named inserts. Drag to pan, click the zoom percentage to fit. Dimensions and the grid stay out of the files.

## Production run

Run from the repository root with Node.js 20 or newer. The editor has no build step. Use a local HTTP server for ES modules.

```sh
python -m http.server 8080 --bind 127.0.0.1
# In a second terminal
node tests/check.mjs
node catalog.mjs samples/collection.json build
# Optional cross-check in an environment with ezdxf installed
python tests/audit.py
```

[collection.json](samples/collection.json) describes 18 examples. Each row selects a family, optional parameters and an optional horizontal mirror flag. [geometry.mjs](geometry.mjs) defines field names, bounds, increments and defaults. The batch renderer rejects duplicate names and invalid values before writing a DXF sheet, a CSV schedule and one SVG per block to the selected directory. Use a fresh output directory for a new order.

| Family | Parameters |
| --- | --- |
| Dining set | tabletop width, depth and number of chair pairs |
| Swing door | clear opening, wall thickness and angle |
| Window | opening, wall thickness and number of bays |
| Straight stair | width, tread depth and number of treads |
| Sofa | width, depth and cushion count |
| Shade tree | nominal canopy diameter, trunk diameter and branch groups |

**Drawing conventions.** Model space is in millimetres. R12 DXF has no reliable automatic unit selection, so explicitly import 1 unit as 1 mm. Each block uses the lower left of its actual bounding box as base point. OUTLINE and DETAIL contain only lines, circular arcs and circles. The canopy parameter describes a nominal envelope. Angular dimensions are in degrees. SVG includes a small stroke margin. PNG has a 2,400 px long edge. The graphics are schematic symbols for illustration. Verify clearances and local codes separately.

**Checks.** The test covers 96 extreme input combinations including reflection. The Python audit checks both DXF sheets with ezdxf, reconciles the 18-block schedule with insert positions and extents, and requires a clean audit. The sample geometry and artwork are original. IBM Plex fonts are distributed with their licenses in [fonts](fonts/).

---

## 中文说明

[在线编辑](https://samuelnnorto-crypto.github.io/planloom-cad/?lang=zh) · [18 个样例](https://samuelnnorto-crypto.github.io/planloom-cad/collection.html) · [下载图集](samples/collection.dxf) · [图块明细](samples/schedule.csv)

Planloom 用于制作建筑平面图素材。餐桌椅、平开门、窗户、直跑楼梯、沙发和乔木使用同一套几何模型生成 DXF、SVG 和透明 PNG。所有计算在浏览器内完成。点击右上角可以切换界面语言。

### 快速体验

1. 选择平开门，调整净宽、墙厚和开启角度，打开水平镜像。橙色尺寸显示完整外包框，包含墙垛。餐桌尺寸只控制桌面，外包框还包括椅子。
2. 点击「复制链接」分享当前图块。切换图块时，本次页面中每个图块的设置都会保留。拖动图面可平移，点击缩放百分比可复位。
3. 选择单个格式导出，或下载包含当前六个图块的 DXF 整图。辅助网格和标注只用于预览。

### 批量制作与验证

按英文部分命令在本地启动网页。使用 Node.js 20 或更高版本执行 `node catalog.mjs samples/collection.json build`。修改 [JSON 参数表](samples/collection.json) 可批量生成图集、定位明细和单独的 SVG。参数定义见 [几何模块](geometry.mjs)。为每批任务指定独立输出目录。

图形约定采用毫米。导入 R12 DXF 时请手动选择 1 单位等于 1 毫米，基点位于实际外包框左下角。轮廓和细节分别放在 OUTLINE 与 DETAIL 图层。乔木冠幅是名义控制范围。SVG 留有描边边距，PNG 长边为 2400 像素。素材用于示意，具体设计须另行核对尺寸与规范。

测试覆盖 96 种参数边界与镜像组合。可使用 ezdxf 独立读取两套 DXF，核对 18 个图块的外包尺寸、插入位置及图元数量。字体授权文件见 [fonts](fonts/)。
