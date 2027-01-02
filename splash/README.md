# 星特万创 · 描边开屏组件（BF Splash）— 集成说明书（AI 优先）

本文档面向 AI / Agent，只保留可直接执行的信息；人类可读性不是目标。

---

## 0. TL;DR

四字「星特万创」以 SVG 矢量轮廓逐笔**内描边**描画 → 实心**同步**长出 → 停留 → 淡出的开屏。
零依赖、零网络请求、零字体文件：字模是内置的 path 数据。单文件项目可直接内联，多文件项目走 `<link>` + `<script>`。

---

## 1. 文件清单

| 文件 | 作用 | 是否必须 |
| --- | --- | --- |
| `splash.css` | 开屏容器、字号、描边宽度、颜色变量 | 必须 |
| `splash.js` | 生成字形 DOM、播放动画、计时与淡出、暴露 `BFSplash` | 必须 |
| `demo.html` | 最小可跑示例（独立页面，可直接打开） | 示例 |
| `gen_glyphs.py` | 从字体文件重新生成字符轮廓（换字/加字时才用） | 可选 |
| `README.md` | 本文件 | 文档 |

---

## 2. 集成步骤（单文件 HTML 项目：内联）

1. 在 `<style>` 里追加 `splash.css` 全文（或 `<link rel="stylesheet" href="splash.css">`）。
2. 在 `<body>` 的第一个子节点位置插入容器：`<div id="splash"></div>`。
   - 容器 id 必须与 `CFG.host`（默认 `splash`）一致。
   - CSS 已给 `position:fixed; inset:0; z-index:90`，不要另行定位。
3. 在 `</body>` 之前插入 `<script>splash.js 全文</script>`。
   - 脚本按 `doc.readyState` 自动决定何时 `run()`：`loading` 时等 `DOMContentLoaded`，否则立即执行。
   - **不需要任何手动初始化调用**。
4. 可选：手动重播 `BFSplash.replay()`（清掉旧计时器后重跑，不影响时长判定）。

> 多文件项目：`<link rel="stylesheet" href="splash.css">` + `<script src="splash.js"></script>`，顺序同上。

---

## 3. 不可违背的不变量（每条都对应一次历史回归，改动必炸）

1. **内描边**：描边组必须 `clip-path` 到字形轮廓（`clip-rule="nonzero"`），让线只长在字内部。
   - 禁止改成外描边；也禁止靠把线调细来"避免字变胖"。字的外轮廓尺寸必须与 `--bfs-stroke` 无关。
2. **填充必须是单条 path**：一个字的所有子轮廓用空格拼成一条 `d`，并设 `fill-rule="nonzero"`。
   - 拆成多条 path 各自填充，会把「星」的"日"、「创」的框填成实心块（典型症状：字糊成一团）。
3. **描边不等退场**：`fillDelay = 0`。实心在描边收线**之前**就开始长，`strokeOut` 只在实心铺满之后触发——此时线已被实心盖住，收线过程不可见。
   - 禁止"线先消失、再出现实心"的时序。
4. **时长现算，不分首访/复访**：`DUR = max(minMs, animEnd + holdMs)`，`animEnd` 由本帧动画参数实时计算。
   - 禁止任何"看过就缩短/跳过"的分支；`storageKey` 仅做记录，不参与时长判定。
5. **四字同步**：`sync: true`，每个字的全部笔画平分 `drawMs` 这一个时间窗，四字同时起笔、同时收笔。
6. **跳过是淡出而非硬切**：点击/触摸 → `close()` → `hide(fadeMs)` 逐帧降 opacity，然后 `display:none`；并有 `setTimeout` 兜底防 rAF 停摆后透明层挡住点击。

---

## 4. 参数表（`BFSplash.config` 直接改字段）

| 字段 | 默认 | 含义 | 可改性 |
| --- | --- | --- | --- |
| `host` | `'splash'` | 容器元素 id | 可（须与 DOM 一致） |
| `minMs` | `4200` | 最短展示时长（ms） | 可 |
| `holdMs` | `1500` | 动画全部结束后额外静止时长 | 可 |
| `sync` | `true` | 四字同步描画 | 不建议改 |
| `drawMs` | `1600` | 同步模式下单字总描画时长 | 可 |
| `partMs` | `320` | 非同步模式：每段轮廓耗时 | 仅 `sync:false` 时有效 |
| `charGap` | `130` | 非同步模式：字间起始延迟 | 仅 `sync:false` 时有效 |
| `fillDelay` | `0` | 描完后多久开始填充 | 保持 0（见不变量 3） |
| `fillMs` | `620` | 实心渐显时长 | 可 |
| `strokeOut` | `620` | 实心填满后再等多久收线 | 可 |
| `strokeOutMs` | `200` | 收线时长 | 可 |
| `fadeMs` | `760` | 跳过/结束时的淡出时长 | 可 |
| `accentIndex` | `1` | 高亮字下标（0 起），`-1` 关闭高亮 | 可 |
| `storageKey` | `'bf_splash_v1'` | 仅记录已看过；`window.BF_SPLASH_DEMO=true` 时改用 sessionStorage | 可 |

改参数的时机：`run()` 已在脚本加载时自动执行，直接改字段只影响后续 `replay()`；要在首播生效，须在脚本执行前改写源码里的 `CFG` 初值。

CSS 侧变量（`#splash{--bfs-*}`）：`--bfs-bg`（只允许 `#1E1E1E` / `#FFFFFF`）、`--bfs-fg`（`#FFFFFF`）、`--bfs-accent`（`#FF6A00`，只给一个字）、`--bfs-size`（68px，≤420px 视口时 60px）、`--bfs-gap`（6px / 5px）、`--bfs-stroke`（34，字形坐标单位，只露出内部一半）。

---

## 5. 换字 / 加字

```bash
python3 gen_glyphs.py --font /path/NotoSansCJK-Bold.ttc --index 2 --text 星特万创 > glyphs.txt
python3 gen_glyphs.py --font /path/NotoSansCJK-Bold.ttc --list        # 先看 .ttc 里有几个子字体
```

- 依赖：`pip install fonttools` + 一个含目标汉字的字体文件（基线为 Noto Sans CJK **Bold**；Black 过于厚重，已被否决）。
- 参数：`--font` 字体路径；`--index` `.ttc` 子字体序号（`.ttf` 省略，默认 0）；`--text` 要提取的字，按顺序。
- 输出即 `var GLYPHS = [...]` 的替换片段，其余代码不用动。
- 输出结构：`[{ c: "字", subs: ["M…Z", "M…Z"] }, …]`；`subs` 已按"上→下、左→右"排序（按子轮廓 bbox 的 y0、x0）。
- 字形框固定 `viewBox="0 0 1000 1000"`，坐标已居中并翻转为 SVG 的 y 向下。
- 字数变化无需改别处：描画时间按 `subs` 数量自动均分；`accentIndex` 指定高亮字。
- 笔画顺序直接决定观感：若某字描得像乱画，先检查 `subs` 排序，不要改动画参数。

---

## 6. 验收清单（改完必须逐条确认）

1. 打开 `demo.html`：四字**同时**起笔、**同时**收笔（不是依次）。
2. 实心与描边**同步**出现；不存在"线先退场 → 空白 → 实心浮现"的中间帧。
3. 「星」的"日"内部是空的；「创」的包围结构不被填死、不糊成一块。
4. 把 `--bfs-stroke` 从 `34` 改到 `60`：字的外轮廓尺寸不变，仅线更粗更明显。
5. 展示时长 ≥ 4.2 s，且每次都完整播完；点击屏幕立即开始淡出，不硬切。
6. 隐藏后 `document.getElementById('splash').style.display === 'none'`（否则会挡住点击）。
7. 控制台无报错；`BFSplash.replay()` 能重播一次且不报错。

---

## 7. 性能约定

- 动画只用 WAAPI 对 `stroke-dashoffset` / `strokeOpacity` / `opacity` 动，走合成层；没有主循环 rAF（rAF 仅用于计时与淡出）。
- 开屏期间不要同时解码音频、拉取大图或初始化重逻辑，否则首帧会与描边动画抢主线程（表现为开屏"略微卡顿"）。
- 项目里若已有别的开屏实现，必须整段删掉，避免两套同时跑。

---

## 8. 已知坑

- `path.getTotalLength()` 必须在元素已挂到文档后调用，否则返回 0 → 描边会瞬间完成。
- 页面切后台时 rAF 停摆，淡出中断 → 已用 `setTimeout` 兜底强制 `display:none`。
- 旧 WebView 若不支持 `clip-path` 作用在 `<g>`，描边会溢出字形：此时降级把 `--bfs-stroke` 调到 ~18。
- `#splash` 不要加 `transform`（会建立新的包含块，破坏 `position:fixed` 的覆盖），除 `overflow:hidden` 外不加裁剪。

---

## 9. 与《云间气球》主项目的一致性基线

主项目（`云间气球.html` / 仓库 `index.html`）里这份组件的内联副本应满足：

- CSS：`--bfs-size:68px`、`--bfs-gap:6px`、`--bfs-stroke:34`、`--bfs-fg:#FFFFFF`、`--bfs-accent:#FF6A00`，且**只有一处** `@media (max-width:420px)` 块（历史上重复粘贴过一次，会让字号规则重复生效）。
- JS：`minMs:4200`、`holdMs:1500`、`sync:true`、`drawMs:1600`、`fillDelay:0`、`fillMs:620`、`strokeOut:620`、`strokeOutMs:200`、`fadeMs:760`、`accentIndex:1`。
- 两处一旦不一致，以第 3 节的不变量为准判断哪边是错的。
