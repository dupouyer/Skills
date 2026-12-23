# Work 命令

使用 Node.js 20 或更新版，无第三方依赖。先切到目标项目根目录。下文的 `work` 表示 `node "<本 Skill 目录>/scripts/work.cjs"`，无需修改 PATH。

默认使用当前目录的 Works，子目录调用时向上寻找已有 Works，遇到 Git 根目录停止。需要指定其他位置时为该次调用设置 FIELDWORK_ROOT。通过 `work root` 先确认实际位置。已有项目如使用不同的工具和格式，先按项目约定操作。

```sh
work root
work list
work init research grass "短草材质"
work status 001-grass
```

使用 init 输出的实际 ID。类型为 research、feature、bugfix 或 general。先编辑目标和 board/requirements.md，再创建第一条记录。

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
