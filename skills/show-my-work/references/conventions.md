# 文件约定

每个 Work 都有独立的目标、公告、版本、节点、附件和网页。总入口为 Works/index.html。

| 相对 Work 的路径 | 用途 |
|---|---|
| AGENTS.md | 接手先读。记录本 Work 的协作约定、对比机位和呈现方式，链接 benchmarks/ 下的配置或参考图 |
| GLOSSARY.md | 接着读。只收本 Work 的领域词、定义和必要的旧称 |
| index.md | 简介和工作边界 |
| _work.yaml | 标题、类型、可选的 start 节点、accent 颜色和默认视图 |
| board/requirements.md | 现行需求，用普通 Markdown |
| board/index.md | 跨节点公告 |
| board/references/ | 原画、目标图和长期参考 |
| board/discussions/、board/decisions/ | 按需保存讨论和结论 |
| nodes/ID/index.md | 指定节点的判断及证据链接 |
| assets/、tools/、benchmarks/ | 共享资产、专用工具及评测资料 |
| LocalAssets/、nodes/ID/LocalAssets/ | 本机大文件和失败样本，跟随所属 Work 或节点，不入 Git |
| .work/ | 自动维护的 manifest.json、bindings.json 与 history/ |
| .work/checkpoints/ | 仅供本机恢复的验收记录和压缩源码，按内容去重，不随网页导出 |
| index.html | 自动生成的独立入口 |

文档支持基础 Markdown 子集。首个一级标题作标题。示例图片语法为 `![取景](references/view.png)`，单独成行。连续图片并排显示。末尾的「## 验收标准」普通列表可自动折叠。写作无须指定版本或条目编号。节点自动绑定整版，工具不推断语义级关联。历史冻结正文，参考图另存新文件名即可保留旧版引用。

讨论和决策可用如下 Markdown 头部，节点数组可省略。

```yaml
---
title: 保留基准
brief: v1
nodes: ["01", "02"]
---
```

节点用 parents 表示演进，用 references 表示旁证，均使用字符串 ID 数组。可设置 status、next、commit 和嵌套的 view.open。配置支持简化的 YAML 映射、标量和行内数组，含前导零的 ID 加双引号。

## 展示文件

放在 Work 根目录则各节点共享，放在节点目录则仅当地生效。

| 命名 | 效果 |
|---|---|
| cover.png | 封面 |
| preview-名称.png、preview-名称.html | 静态图或交互实验 |
| compare-名称/ | 至少两张图，支持分屏、并排与叠加 |
| gallery-名称/ | 图片画廊 |
| video-名称.mp4 | 视频播放 |
| chart-名称.csv | 首列标签，其余数值，用简单逗号分隔 |
| report-名称.md | 追加到报告 |
| data-名称.json、code-名称.js | 文件查看或下载 |

`LocalAssets/` 下同样识别封面、图片、视频、HTML、对照和画廊。按相对路径加载，复开时保留目录结构。图表、报告、代码等轻量文本直接放在 Work 或节点下，放入 LocalAssets 的文本仅供下载。每份原件保留一处，缓存放在 `.cache/`。

其他普通文件仍可下载。自定义 HTML 在沙箱中运行，内嵌脚本和资源。只构建可信内容。除按路径读取的 LocalAssets 外，网页会内嵌可浏览文件和原始数据，勿把凭据或无关私有文件放进 Work。项目的工作树、.work 和导出件均与 Skill 仓库分开。
