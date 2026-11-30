<div align="center">
  <img src="docs/assets/logo-banner.png" alt="MagicTable — 学术级模型架构绘图工作室" width="100%" />

  <p>
    <a href="./README.md">English</a> | <strong>简体中文</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 20" />
    <img src="https://img.shields.io/badge/MCP-原生支持%20(stdio%20%2B%20HTTP)-1F2328?style=flat-square" alt="MCP Native" />
    <img src="https://img.shields.io/badge/渲染引擎-Pure%20SVG%20%2B%20MathJax%20%2B%20resvg-507285?style=flat-square" alt="Pure SVG + MathJax + resvg" />
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-A6CDE0?style=flat-square&labelColor=1F2328" alt="MIT License" /></a>
  </p>

  <p>
    <strong>面向机器学习研究者与工程师的论文级矢量模型架构图工作室。</strong><br />
    AI 通过 MCP 绘制初稿并自动视觉自检 · 人类在实时矢量画布中微调精修 · 以清晰的 Git 友好 <code>*.mt.json</code> 格式持久化存储。
  </p>
</div>

---

## 为什么选择 MagicTable？

绘制深度学习模型架构图长期陷入两难：在通用幻灯片工具里手工对齐矩形既难以做 Git diff、模型一改就要重画；而用 Graphviz/Mermaid 自动生成的流程图又很难拥有 NeurIPS、ICML 或 π0.5 论文插图般的克制与美感。

**MagicTable** 以 **「AI 首稿生成 + 人类画布精修」** 的矢量工作流弥合这两者：

- **开箱即用的学术论文级审美** — 低饱和度莫兰迪/粉彩色块（`#A6CDE0`、`#FCE1DF`、`#FFF7C4`、`#D8EAD2`）、细腻深灰描边（`#2B2F36`）、等宽/无衬线学术排版，内置 MathJax 将行内 `$LaTeX$` 公式编译为纯矢量 SVG 路径，并由 Rust `resvg` 无头渲染高分 Retina PNG。
- **AI 原生 MCP 工作流与视觉自检闭环** — AI 编程助手（Antigravity、Claude Code、Cursor 等）通过 **MCP**（stdio 或 Streamable HTTP）读取组件目录、构建语义化架构图，并调用 `render_preview` 亲自审阅渲染出的 PNG 图像与重叠/裁切诊断信息，自动修复排版问题后再交付给你。
- **实时矢量画布，丝滑手工微调** — 运行 `magictable start` 打开本地 Web Studio，即可享受磁吸对齐参考线、一键展开/折叠参数化 ML 宏组件（`TransformerBlock`、`MoELayer`、`ResNetBlock`、`DiTBlock`、`UNetStage` 等）、端口拖拽连线、本地图片拖拽上传与高清导出；同时支持 WebSocket 双向实时同步（`MCP sync`），AI 增量修改绝不覆盖你的手动位置微调。
- **为精读模型代码与论文而生** — 每个模块和连线都支持挂载结构化学习元数据（`tensorShape`、`paramsSummary`、`sourceRef`、`hyperparameters`、`notes`），并以可阅读、可 diff 的 `*.mt.json` 文件直接随代码仓库版本管理。

---

## 实时产品演示

<div align="center">
  <img src="docs/assets/demo.gif" alt="MagicTable 交互式工作室演示" width="100%" />
  <p>
    <sub>录制自真实运行的 MagicTable Web Studio · <a href="docs/assets/demo.mp4"><strong>观看完整高清演示视频 (MP4)</strong></a></sub>
  </p>
</div>

### 界面亮点一览

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="docs/assets/ui-studio.png"><img src="docs/assets/ui-studio.png" alt="MagicTable 矢量画布工作室" width="100%" /></a>
      <p align="center"><strong>矢量画布与 MCP 实时同步</strong><br /><sub>点阵背景画布、工作区文件树、学术主题切换、布局诊断角标及一键 SVG/PNG 导出。</sub></p>
    </td>
    <td width="33%" valign="top">
      <a href="docs/assets/ui-inspect.png"><img src="docs/assets/ui-inspect.png" alt="模块检查器与学习元数据" width="100%" /></a>
      <p align="center"><strong>参数化宏与精读检查器</strong><br /><sub>实时调节宏参数，查看张量形状、<code>sourceRef</code> 源码位置、超参数字典、样式覆盖与原始 JSON。</sub></p>
    </td>
    <td width="33%" valign="top">
      <a href="docs/assets/ui-components.png"><img src="docs/assets/ui-components.png" alt="组件面板" width="100%" /></a>
      <p align="center"><strong>论文原语与 ML 宏组件库</strong><br /><sub>点击或拖拽 10 种论文级基础原语与 11 种按 LLM/VLA、视觉、扩散分类的参数化宏组件。</sub></p>
    </td>
  </tr>
</table>

---

## 示例画廊

以下 4 个完整架构示例均位于 [`examples/`](./examples) 目录，由 MagicTable 的无头 SVG + MathJax + `resvg` 引擎直接渲染生成（无需浏览器环境）。

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/assets/examples/pi05-vla.png"><img src="docs/assets/examples/pi05-vla.png" alt="pi0.5 视觉-语言-动作架构" width="100%" /></a>
      <h4><a href="./examples/pi05-vla.mt.json">π0.5 视觉-语言-动作 (VLA) 架构</a></h4>
      <p>以虚线分隔 <code>pre-training</code> 与 <code>post-training &amp; inference</code> 双阶段流程。组合使用带锯齿阶段分割的 <code>VLMBackbone</code>、跨界叠放的 <code>ActionExpert (300M)</code>、三相机 <code>trapezoid</code> 视觉编码器、<code>image_strip</code> 观测缩略图、粉彩 <code>pill_stack</code> 提示/输出条以及四线并行流箭头。</p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/assets/examples/transformer-moe.png"><img src="docs/assets/examples/transformer-moe.png" alt="稀疏 MoE Transformer 大语言模型" width="100%" /></a>
      <h4><a href="./examples/transformer-moe.mt.json">稀疏 MoE Transformer 大语言模型</a></h4>
      <p>展开的 <code>TransformerBlock (32×)</code> 清晰呈现 Pre-RMSNorm、GQA 注意力、MoE 前馈层与正交残差跳跃路径，右侧锚定 5×5 因果注意力掩码 <code>matrix_grid</code>、行内 <code>$LaTeX$</code> 张量标注，以及展开的 <code>MoELayer</code>（Top-2 / 8 路由专家 + 1 常驻共享专家）。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/assets/examples/resnet-unet.png"><img src="docs/assets/examples/resnet-unet.png" alt="ResNet 瓶颈块与 U-Net 金字塔" width="100%" /></a>
      <h4><a href="./examples/resnet-unet.mt.json">ResNet 残差块 &amp; 注意力 U-Net 金字塔</a></h4>
      <p>同屏展示 <code>ResNetBlock</code> 的 <strong>展开 vs. 折叠</strong> 效果（展开的 <code>3×</code> Bottleneck 含 1×1 投影残差支路 vs. 折叠的 <code>6×</code> 紧凑主干块），并搭配展开的 3 层 <code>UNetStage</code> 多尺度编解码金字塔（含水平跳跃连接与底层自注意力）。</p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/assets/examples/dit-flow.png"><img src="docs/assets/examples/dit-flow.png" alt="潜空间 DiT 与流匹配管线" width="100%" /></a>
      <h4><a href="./examples/dit-flow.mt.json">潜空间 DiT + 流匹配管线（NeurIPS Clean 主题）</a></h4>
      <p>采用清爽无衬线 <code>neurips-clean</code> 主题呈现三阶段生成管线：含 KL 重参数化公式（<code>$z = \mu + \sigma \odot \epsilon$</code>）的展开 <code>VAEEncDec</code> 编码器、折叠态 <code>ViTPatchify</code>、展开的 <code>DiTBlock (28×, AdaLN-Zero)</code> 以及 <code>DiffusionFlow</code> 欧拉 ODE 迭代采样闭环。</p>
    </td>
  </tr>
</table>

---

## 核心特性深度解析

### 1. 交互式 Web 矢量画布编辑器

通过 `magictable start` 启动基于 React 19 + Zustand + Tailwind v4 构建的本地画布编辑器，与服务端 SVG 布局引擎像素级一致：

- **流畅平移与缩放** — 拖动画布空白处、按住 `Space` 拖拽、鼠标中键拖拽或双指触控板滑动即可平移；`Cmd/Ctrl + 滚轮` 围绕光标平滑缩放（`0.2×–3.0×`），支持一键自适应居中（`Cmd/Ctrl + 0`）。
- **磁吸对齐参考线** — 拖拽节点时自动在 `6px` 阈值内吸附对齐至其他模块的中心轴与四边，并实时绘制对齐引导线；按住 `Alt` 拖拽可临时关闭磁吸自由定位。
- **智能 `dx/dy` 偏移继承** — 手动微调自动布局节点时仅记录相对偏移量 `layout.dx` / `layout.dy`，而非粗暴破坏语义网格或 `anchorTo` 相对约束；锚定在该节点上的说明文字、视觉编码器与子模块会自动跟随平滑联动。
- **四角缩放与端口直连** — 选中模块后可通过四个角手柄（`nw`、`ne`、`sw`、`se`，按 4px 网格对齐）直接调整尺寸；从四侧端口圆点（`top`、`bottom`、`left`、`right`）拖出连线吸附至目标节点即可创建数据流。
- **连线拐点编辑与多样路由** — 点击连线可拖拽现有拐点或拖动中点手柄插入自定义折点；支持 5 种路由模式（`orthogonal`、`vertical`、`horizontal`、`straight`、`curved`）、3 种线型（`solid`、`dashed`、`dotted`）、箭头样式（`end`、`start`、`both`、`none`）、并行线束（`bundleCount` 1–8 + `bundleSpread`）与正交绕行偏移（`detour`）。
- **多选与 Shift 框选** — 在画布空白处 `Shift + 拖拽` 框选多个节点（或 `Shift + 点击` 增减选区），支持批量拖拽、复制、重置位置与删除。
- **组件拖拽与本地图片上传** — 从左侧 `Components` 面板点击或拖拽任意原语/宏组件至画布；直接将操作系统中的本地图片（`.png`、`.jpg`、`.webp`、`.svg`、`.gif`）拖入画布或已有图片节点，自动通过 `POST /api/assets` 存入同级 `assets/` 目录并绑定相对路径。
- **50 步撤销重做、实时诊断与高清导出** — 内置 50 步历史栈、一键 **Tidy** 自动整理布局、交互式诊断浮窗（`OVERLAP`、`LABEL_CLIP`、`DANGLING_EDGE`、`ANCHOR_MISSING`，悬停/点击直接高亮对应节点）、WebSocket `MCP sync` 实时热更新状态灯、一键复制 2× PNG 到剪贴板，以及紧裁切矢量 SVG / PNG（2×、3× 超清、透明底）导出。

#### 快捷键速查表

| 快捷键 | 功能说明 |
| :--- | :--- |
| `Space + 拖拽` / 空白处拖拽 / 中键拖拽 | 平移画布 |
| `Cmd/Ctrl + 滚轮`（或双指捏合） | 围绕光标缩放画布（`0.2×–3.0×`） |
| `Cmd/Ctrl + 0` | 画布自适应居中显示 |
| `Shift + 拖拽`（画布空白处） | 框选多个模块 |
| `Shift + 点击`（模块上） | 添加或移出多选集合 |
| `双击`（宏组件上） | 快速展开 / 折叠宏组件内部子图 |
| `Alt + 拖拽`（模块上） | 临时关闭磁吸对齐，自由拖拽 |
| `方向键` / `Shift + 方向键` | 以 `4px` / `12px` 精度微调选中节点 |
| `Cmd/Ctrl + Z` / `Cmd/Ctrl + Shift + Z` | 撤销 / 重做（最多 50 步） |
| `Cmd/Ctrl + D` | 复制当前选中的模块 |
| `Backspace` / `Delete` | 删除选中的模块或连线 |
| `Escape` | 取消选中 / 中止当前拖拽 |

---

### 2. 内置组件库：10 种论文原语与 11 种参数化 ML 宏

#### 10 种论文级基础原语（Paper Primitives）

| 类型 (`kind`) | 名称 | 核心字段与典型用途 |
| :--- | :--- | :--- |
| `block` | 模块块 | 圆角矩形模块，支持 `label`、`subtitle`、右上角重复次数角标 `badge`（如 `12×`）、多层堆叠效果 `stackDepth`（`1–4`）与文本对齐。 |
| `trapezoid` | 梯形编码器 / 投影器 | 渐缩编解码块，支持 `direction`（`up\|down\|left\|right`）、`taperRatio`（`0.3–0.95`）、`count`（`1–8`，如多视角相机编码器）与 `itemGap`。 |
| `token_strip` | Token 序列条 | 圆角 Token 序列条（`rows` 1–4、`tokenCount` 2–24、显式 `tokens`），支持中央白色标题覆盖条 `overlayLabel`/`overlaySubtitle`、阶段分割 `splitAt`（`solid\|dashed\|zigzag`）及方向切换。 |
| `pill_stack` | 堆叠提示 / 输出胶囊 | 纵向对齐的粉彩胶囊列表（每项支持文本 `label` 或数值 `tokens`、独立 `role` 与虚线边框 `dashed`），支持左侧或右侧外置 `sideLabel`。 |
| `matrix_grid` | 注意力掩码 / 张量网格 | 内置 `causal`、`bidirectional`、`block_causal`、`diagonal`、`custom` 与 `table` 模式（`rows`/`cols` 1–16、`blockSize`、`cells`、`rowLabels`/`colLabels`）。 |
| `operator` | 数学算子节点 | 紧凑的圆形（`circle`）或胶囊（`pill`）节点，用于 `+`、`×`、`⊕`、`Concat`、`Norm`、`Softmax` 等算子。 |
| `image` | 单张图像缩略图 | 从同级 `assets/` 加载的圆角图像节点（`src`、`caption`、`fallbackLabel`、`aspectRatio`）。 |
| `image_strip` | 多图缩略图条 | 水平等距排列的 1–8 张圆角图像缩略图行（`images`、`itemWidth`、`itemHeight`、`gap`）及底部共享图注 `caption`。 |
| `group` | 分组容器 | 包裹子节点的虚线（`dashed`）或实线框，支持内边距 `padding` 与标签位置（`top-left\|top-center\|bottom-center`）。 |
| `label` | 纯文本 / 公式标注 | 无边框说明文字或数学标注，完整支持行内 `$LaTeX$` 渲染（`align`: `left\|center\|right`）。 |

#### 11 种参数化模型宏组件（Parametric Model Macros）

每个宏组件均支持在 **折叠概览态** 与 **展开子图态** 之间无损切换（画布双击、点击角标 `+`/`-`、右侧 Inspector 按钮或调用 MCP `toggle_expand`），也支持通过 **Ungroup**（`ungroupMacro`）将其永久解组为独立可编辑的原语与连线，并自动将外部连线重接至入口/出口子节点。

| 领域分类 | 宏类型 (`macroType`) | 默认语义角色 | 可配置参数（括号内为默认值） |
| :--- | :--- | :--- | :--- |
| **LLM / VLM / VLA** | `TransformerBlock` | `backbone` | `layers` (`12`)、`attention` (`GQA` \| `Causal MHA` \| `Bidirectional` \| `Cross-Attn` \| `MLA`)、`norm` (`Pre-RMSNorm` \| `Pre-LayerNorm` \| `Post-LayerNorm`)、`ffn` (`SwiGLU` \| `MLP` \| `MoE`)、`residual` (`true`) |
| **LLM / VLM / VLA** | `VLMBackbone` | `backbone` | `tokenRows` (`2`)、`tokenCount` (`14`)、`splitAt` (`0`)、`splitStyle` (`zigzag` \| `dashed` \| `solid`)、`visionTokens` (`true`) |
| **LLM / VLM / VLA** | `MoELayer` | `expert` | `experts` (`8`)、`topK` (`2`)、`sharedExperts` (`1`)、`router` (`"Top-k Gate"`) |
| **LLM / VLM / VLA** | `ActionExpert` | `expert` | `paramsLabel` (`"300M"`)、`tokenCount` (`4`)、`conditioning` (`KV-Cache` \| `Cross-Attn` \| `AdaLN`)、`objective` (`Flow Matching` \| `DDPM` \| `DDIM`) |
| **视觉与主干网络** | `ResNetBlock` | `vision` | `variant` (`Bottleneck` \| `Basic`)、`layers` (`3`)、`skip` (`Identity` \| `1×1 Conv`)、`activation` (`ReLU` \| `GELU` \| `SiLU`)、`norm` (`BatchNorm` \| `GroupNorm` \| `LayerNorm`) |
| **视觉与主干网络** | `ViTPatchify` | `vision` | `patchSize` (`16`)、`grid` (`"14×14"`)、`clsToken` (`true`)、`posEmbed` (`2D RoPE` \| `Learnable` \| `SinCos`) |
| **视觉与主干网络** | `UNetStage` | `backbone` | `depth` (`3`)、`skipConnections` (`true`)、`bottleneckAttn` (`true`)、`baseChannels` (`64`) |
| **视觉与主干网络** | `MLPBlock` | `accent` | `hiddenLayers` (`2`)、`activation` (`GELU` \| `SiLU` \| `ReLU` \| `SwiGLU`)、`norm` (`LayerNorm` \| `RMSNorm` \| `None`)、`dropout` (`false`) |
| **扩散模型与流匹配** | `DiTBlock` | `attention` | `layers` (`28`)、`conditioning` (`AdaLN-Zero` \| `Cross-Attn` \| `In-Context`)、`heads` (`16`)、`ffn` (`MLP` \| `SwiGLU` \| `MoE`) |
| **扩散模型与流匹配** | `DiffusionFlow` | `action` | `objective` (`Flow Matching` \| `ε-prediction` \| `v-prediction` \| `x0-prediction`)、`steps` (`10`)、`solver` (`Euler ODE` \| `DDIM` \| `DPM-Solver` \| `Heun`) |
| **扩散模型与流匹配** | `VAEEncDec` | `surface` | `mode` (`Autoencoder` \| `Encoder` \| `Decoder`)、`latentDim` (`"4×32×32"`)、`kl` (`true`) |

---

### 3. 4 套学术精选主题与 13 个语义角色 Token

节点默认绑定 **语义角色** 而非硬编码十六进制色值，只需在工具栏一键切换（或通过一条 `updateMeta` 补丁），整张架构图即可无损适配不同顶会或笔记风格：

| 主题 ID | 主题名称 | 默认字体 | 背景色 | 视觉风格特点 |
| :--- | :--- | :--- | :--- | :--- |
| `academic-pastel` | Academic Pastel (π0.5 Style) | `mono` | `#FFFFFF` | 标志性低饱和度粉彩色块（`#A6CDE0`、`#FCE1DF`、`#FFF7C4`、`#D8EAD2`）配利落 `#2B2F36` 细描边。 |
| `neurips-clean` | NeurIPS Clean | `sans` | `#FFFFFF` | 清爽的顶会蓝、青绿、琥珀、紫罗兰与冷灰配色，搭配无衬线学术字体。 |
| `monochrome-ink` | Monochrome Ink | `mono` | `#FFFFFF` | 适合黑白打印的经典教材与技术专著风格极简灰度方案。 |
| `warm-notebook` | Warm Research Notebook | `mono` | `#FCFBF7` | 柔和象牙白纸张底色搭配陶土红、鼠尾草绿与赭石暖调，适合长时间研究阅读。 |

**13 个语义角色（Semantic Roles）：**
`backbone` · `vision` · `prompt` · `action` · `caption` · `bbox` · `expert` · `surface` · `overlay` · `attention` · `norm` · `accent` · `neutral`

每个语义角色都会解析为 6 个协调色值（`fill`、`stroke`、`text`、`subtext`、`pillFill`、`pillStroke`）；同时仍支持在单个节点上通过 `style` 字段微调局部样式（`fill`、`stroke`、`dashed`、`strokeWidth`、`radius`、`opacity`、`zIndex`、`fontFamily`、`fontSize`、`fontWeight`）。

---

### 4. AI / MCP 工作流与视觉自检闭环

MagicTable 从底层即面向 **MCP（Model Context Protocol）** 原生设计：AI 编程助手可以直接阅读你的 PyTorch/JAX 模型源码或论文草稿，生成 `*.mt.json` 架构图，调用无头渲染亲自检查视觉排版，并将最终结果实时推送至你的浏览器画布。

```mermaid
flowchart LR
    A["AI 编程助手 (Antigravity / Claude Code / Cursor)"] -->|"1. list_components"| B["MagicTable MCP 服务 (stdio 或 /mcp HTTP)"]
    A -->|"2. create_diagram / patch_diagram"| B
    B -->|"3. 写入校验后的 *.mt.json"| C["本地工作区 (*.mt.json)"]
    B -->|"4. render_preview (SVG + MathJax + resvg)"| D["PNG 渲染图 + 布局诊断信息"]
    D -->|"5. 视觉自检循环（修复重叠与文字裁切）"| A
    C -.->|"6. chokidar + WebSocket /ws 实时同步"| E["MagicTable Web Studio（人工微调与高清导出）"]
```

#### 完整 MCP 工具列表（9 个工具 + 1 个引导 Prompt）

| 工具 / Prompt | 功能说明 |
| :--- | :--- |
| `list_components` | 返回全部 10 种原语、11 种参数化宏（含完整参数 Schema）及 4 套学术主题。 |
| `list_diagrams` | 扫描当前工作区（或指定 `dir`）列出所有 `*.mt.json` 模型架构图及其元信息。 |
| `get_diagram` | 读取指定 `*.mt.json` 文档（含手动布局覆盖、学习元数据、包围盒尺寸与诊断结果）。 |
| `create_diagram` | 校验并写入完整的 v1.0 `DiagramDocument`，执行混合网格布局并返回诊断信息。 |
| `patch_diagram` | 应用类型安全的增量补丁操作（`updateMeta`、`upsertStage`、`deleteStage`、`upsertNode`、`updateNode`、`deleteNode`、`upsertEdge`、`updateEdge`、`deleteEdge`、`toggleExpand`、`ungroupMacro`、`clearLayoutOverrides`），默认完整保留用户手动固定坐标与 `dx/dy` 微调。 |
| `toggle_expand` | 展开或折叠指定参数化宏组件（`nodeId`，可选 `collapsed`）。 |
| `auto_layout` | 清除全部或指定 `nodeIds` 的手动坐标、微调偏移与连线拐点，重新计算整齐的网格布局。 |
| `render_preview` | 通过 Rust `resvg` 无头渲染 PNG（`scale` 1–3，默认 `1.5`），同时返回 base64 `image/png` 与结构化 `diagnostics` + `nodeRects`，驱动 AI 视觉自检闭环。 |
| `export_diagram` | 将指定架构图导出为紧裁切 `.svg` 或高清 `.png`（`scale` 1–4、支持 `transparent`）保存到磁盘。 |
| `draw_model_architecture` *(Prompt)* | 引导式工作流提示词（`targetPath`、`modelSummary`），自动规范 AI 完成组件发现、分阶段语义布局、学习元数据填充与强制 `render_preview` 视觉自检。 |

#### 接入你的 AI 编程助手（MCP 配置示例）

**方式一：标准 `stdio` MCP**（适用于 Antigravity、Claude Code、Cursor 等）：

```json
{
  "mcpServers": {
    "magictable": {
      "command": "node",
      "args": [
        "/ABSOLUTE/PATH/TO/MagicTable/packages/server/dist/cli.js",
        "mcp",
        "/ABSOLUTE/PATH/TO/YOUR/PROJECT"
      ]
    }
  }
}
```

**方式二：Streamable HTTP MCP**（随 `magictable start` 自动开启，并直接联动浏览器 WebSocket 实时刷新）：

```json
{
  "mcpServers": {
    "magictable": {
      "url": "http://127.0.0.1:4310/mcp"
    }
  }
}
```

#### 内置 Agent Skill

仓库自带开箱即用的 Agent 技能规范 [`skills/magictable/SKILL.md`](./skills/magictable/SKILL.md)，内置两层抽象建模原则、组件与语义角色映射建议、`anchorTo`/`bundleCount` 排版规范、行内 `$LaTeX$` 语法以及强制视觉自检流程。

---

## 快速开始

### 环境要求

- **Node.js `>= 20.0.0`** 与 **npm**

### 安装、构建并启动

```bash
git clone https://github.com/cccPhoenix/MagicTable.git
cd MagicTable
npm install
npm run build
npm start
```

执行 `npm start` 后，MagicTable Studio 将以 `./examples` 为工作区启动于 `http://127.0.0.1:4310`（若 `4310` 端口已被占用，服务器会自动向后顺延尝试最多 20 个可用端口）。

### 运行测试与类型检查

```bash
npm test
npm run typecheck --workspace=@magictable/web
```

---

## CLI 命令与 API 参考

### CLI 命令行参考

可通过 `node packages/server/dist/cli.js <command>` 运行（全局 link 后可直接使用 `magictable <command>`）：

```bash
# 启动本地 Web 工作室 + REST API + WebSocket (/ws) + Streamable HTTP MCP (/mcp)
magictable start [dir] [--port 4310] [--host 127.0.0.1] [--strict-port]

# 启动标准 stdio MCP 服务供 AI 编程助手连接
magictable mcp [dir]

# 将单个 *.mt.json 架构图导出为紧裁切矢量 SVG 或高清 PNG
magictable export <file.mt.json> [--format svg|png] [--scale 2] [--transparent] [--out <path>]

# 批量渲染指定目录下所有 *.mt.json 到 <dir>/rendered/*.{svg,png}
magictable render-examples [dir]
```

### REST API 与 WebSocket 端点

| 方法与路径 | 说明 |
| :--- | :--- |
| `GET /api/health` | 服务健康检查，返回版本号与当前 `workspaceDir`。 |
| `GET /api/catalog` | 获取全部基础原语、参数化宏及学术主题目录。 |
| `GET /api/diagrams?dir=...` | 列出工作区（或子目录）下所有 `*.mt.json` 文件。 |
| `GET /api/diagrams/file?path=...&indicators=1\|0` | 读取架构图并返回 `{ path, document, svg, layout }`。 |
| `POST / PUT /api/diagrams/file?path=...` | 创建或保存 `*.mt.json` 文件，触发实时同步并返回最新 SVG 与布局信息。 |
| `PATCH /api/diagrams/file?path=...` | 应用结构化补丁 `operations`，保留用户已固定或微调的节点位置。 |
| `POST /api/diagrams/render` | 无状态即时渲染内存中的 `DiagramDocument`，返回 SVG 与布局诊断。 |
| `GET /api/diagrams/export?path=...&format=svg\|png&scale=2&transparent=false` | 导出紧裁切 `.svg` 或高清 `.png`。 |
| `POST /api/assets?diagramPath=...&filename=...` | 上传原始图片二进制流至架构图同级 `assets/` 目录。 |
| `POST /mcp` | 内置 Streamable HTTP MCP 接口，写入变更同步广播至前端。 |
| `WS /ws` | 基于 `chokidar` 文件监听的实时 WebSocket，本地或外部 MCP 修改文件时即时推送 `diagram:changed`。 |

---

## 工作区架构与 `*.mt.json` Schema

### Monorepo 目录结构

```text
MagicTable/
├── packages/
│   ├── schema/       # @magictable/schema — Zod v1.0 文档模型、4 套主题、11 种宏定义与展开逻辑、增量补丁引擎
│   ├── renderer/     # @magictable/renderer — 混合网格/锚点布局、重叠与裁切诊断、纯 SVG + MathJax + Rust resvg 渲染
│   ├── server/       # @magictable/server — CLI、HTTP/REST API、WebSocket 热同步、stdio 与 Streamable HTTP MCP 服务
│   └── web/          # @magictable/web — React 19 + Zustand + Tailwind v4 交互式矢量画布工作室
├── examples/         # 4 个精选 *.mt.json 模型架构示例（π0.5 VLA、稀疏 MoE LLM、ResNet/U-Net、潜空间 DiT）及素材
├── skills/magictable # 内置 Agent 技能文档（SKILL.md），规范 AI 视觉自检绘图工作流
└── docs/assets/      # 顶部封面 Banner、产品演示 GIF/MP4、真实界面截图与示例渲染图
```

### 精简 `*.mt.json` 文档片段

```json
{
  "version": "1.0",
  "meta": {
    "title": "Sparse MoE Transformer LLM",
    "theme": "academic-pastel",
    "direction": "BT",
    "fontFamily": "mono"
  },
  "stages": [
    { "id": "overview", "title": "Transformer Decoder ($32\\times$)", "order": 0, "divider": "none" }
  ],
  "nodes": [
    {
      "id": "transformer_main",
      "stage": "overview",
      "kind": "macro",
      "macroType": "TransformerBlock",
      "label": "Transformer Layer",
      "role": "backbone",
      "collapsed": false,
      "params": { "layers": 32, "attention": "GQA", "norm": "Pre-RMSNorm", "ffn": "MoE", "residual": true },
      "inspect": {
        "tensorShape": "[B, T, 4096]",
        "paramsSummary": "32 layers · 32 Q heads / 8 KV heads",
        "sourceRef": "src/models/moe_llm.py:L45-L112",
        "notes": "Toggle collapsed=true for compact paper overview."
      },
      "layout": { "row": 1, "col": 0 }
    }
  ],
  "edges": []
}
```

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源 © 2026 MagicTable Contributors。
