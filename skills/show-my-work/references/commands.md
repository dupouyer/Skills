# Work 命令

使用 Node.js 20 或更新版，无第三方依赖。先切到目标项目根目录。下文的 `work` 表示 `node "<本 Skill 目录>/scripts/work.cjs"`，无需修改 PATH。

默认使用当前目录的 Works，子目录调用时向上寻找已有 Works，遇到 Git 根目录停止。需要指定其他位置时为该次调用设置 FIELDWORK_ROOT。通过 `work root` 先确认实际位置。已有项目如使用不同的工具和格式，先按项目约定操作。

```sh
work root
work list
work init research grass "短草材质"
work status 001-grass
```

使用 init 输出的实际 ID。类型为 research、feature、bugfix 或 general。初始化会创建 AGENTS.md 和 GLOSSARY.md。新建或接手时先依次读这两个文件，再查看目标和 board/requirements.md。新建时明确目标和需求后再创建第一条记录。

```sh
work node 001-grass - "基准"
work node 001-grass 01 "候选 A"
work node 001-grass 01 "候选 B"
work node 001-grass 02,03 "同条件对比"
work check
work build
work export 001-grass grass.html
```

每次用返回的节点 ID。父节点用逗号分隔，根节点用 `-`。填写对应 nodes/ID/index.md，保留生成的 id 和 parents。check 验证版本、引用、视图和无环关系。build 更新总首页和独立网页。export 只编译所选 Work，指定目标路径宜在 Works 之外。带有生成标记的旧输出可被重建覆盖。

创建节点时自动冻结最新需求。文本未变会复用上一版，忽略 UTF-8 BOM 与行尾格式变化。需要提前归档时执行 `work snapshot 001-grass "确认验收范围"`。status 显示版本、绑定和未归档改动。单独 build 不会推进版本。

只读浏览无需运行脚本。网页中的试改局限于弹窗，续接草稿留在浏览器。正式记录用 node 创建，再复制草稿正文与证据。磁盘上的 .work 需要随项目保留。

## 决策时间线

`work timeline ID` 按追加顺序显示行号。没有日志的历史 Work 返回空结果，读取不创建文件。先读再续，移交时提供 Work ID、末行号、节点和未解决的问题。下例中 #1 是先前的反馈，02 是已有节点。

```sh
work timeline 001-grass
work log 001-grass feedback "用户要求保留轮廓" "原话见评审第 3 条" "review.md#3" "已回复，未复测"
work log 001-grass start "接续 #1" "新一轮复测" "review.md#3" "待核对节点 02"
work log 001-grass verify "固定机位对比" "检查轮廓" "node:02 nodes/02/index.md" "通过"
work log 001-grass correct "更正 #3" "复查发现机位移动" "node:02 camera.txt" "撤销通过结论，待重拍"
work preview 001-grass
```

`work log ID phase decision why evidence result` 首次创建 `.work/decisions.tsv`。执行者传入阶段、决定或观察、原因、证据位置、结果各一个参数。证据可用空格隔开的 `node:ID` 关联本 Work 已登记节点。脚本持写锁追加，自动加 UTC 时间 ts，清理控制字符并给可能的表格公式加单引号。行号从首条数据算起。保留原行，另写更正。命令不会监控会话、判断是否生效或自动创建节点。

`preview` 只生成所选 Work 的 `.work/private.html`，打开顶部“决策时间线”查看并跳转节点。追加后重新生成。普通 build、网页导出和命令行 export 不打包这两份私密文件。其他正文和素材仍随网页导出。只写允许保存的摘要，避免敏感原文、凭据和私人路径。同步目录、提交 Git 或发送文件前单独检查这两份文件，必要时在项目中忽略它们。只读复核只运行 timeline、status 等查询。
