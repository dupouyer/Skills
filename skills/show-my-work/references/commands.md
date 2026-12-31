# Work 命令

使用 Node.js 20 或更新版，无第三方依赖。先切到目标项目根目录。下文的 `work` 表示 `node "<本 Skill 目录>/scripts/work.cjs"`，无需修改 PATH。

默认向上寻找最近的 Works，查到 Git 根目录为止。没有则使用当前目录的 Works。在仓根 `Works/_work.yaml` 单独一行写 `workspaceRoot: true`，所有子目录优先使用该仓根 Works。单次指定 `FIELDWORK_ROOT` 可覆盖此选择，值为实际 Works 路径。通过 `work root` 先确认实际位置。已有项目如使用不同的工具和格式，先按项目约定操作。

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
work check 001-grass
work build
work export 001-grass grass.html
```

每次用返回的节点 ID。父节点用逗号分隔，根节点用 `-`。填写对应 nodes/ID/index.md，保留生成的 id 和 parents。check 可指定一个 ID，省略时检查全部 Work。check 验证版本、引用、视图、无环关系和时间线中的本地证据路径。build 更新总首页和独立网页。export 只编译所选 Work，指定目标路径宜在 Works 之外。带有生成标记的旧输出可被重建覆盖。

`build` 和 `preview` 通过相对路径读取本机原件。若 Work 含 LocalAssets，先核对全部文件和大小，再用 `work export 001-grass ../grass.html --include-local` 导出到 Works 之外。导出会把所选 Work 的素材内嵌，注意内存和分发范围。网页导出遇到本机原件会提示改用 CLI。

创建节点时自动冻结最新需求。文本未变会复用上一版，忽略 UTF-8 BOM 与行尾格式变化。需要提前归档时执行 `work snapshot 001-grass "确认验收范围"`。status 显示版本、绑定和未归档改动。单独 build 不会推进版本。

只读浏览无需运行脚本。网页中的试改局限于弹窗，续接草稿留在浏览器。正式记录用 node 创建，再复制草稿正文与证据。磁盘上的 .work 需要随项目保留。

## 保留已验收的源码

一次验证可以成功、失败或仅覆盖部分条件。决定保留某个可复开的版本时，单独运行 `accept`。用 `node:ID` 选节点，可追加 Work 内共享脚本的相对路径。也可以只列文件。先确认首页、需求、源码都属于这次交付。多个节点共用的文件以最近一次收录它的验收为准。

```sh
work check 001-grass
work accept 001-grass node:02 ./tools/measure.py
work checkpoints 001-grass
work status 001-grass
```

- 每次一并保存 `index.md` 和 `board/requirements.md`。代码和文档按原始字节计算摘要、压缩存储。内容相同的文件共用一份，原样重复验收复用已有记录。需求版本 `v1`、验收版本 `s1` 和恢复前备份 `b2` 各有用途。验收和恢复不改变节点绑定。
- 自动选取节点中不超过 2 MiB 的常见 UTF-8 源码和文档。跳过本机原件、隐藏目录、依赖、缓存、生成页、二进制和常见敏感文件。脚本按扩展名筛选，不会自动跟踪页面依赖。核对收录数量和跳过提示，单独保管原始素材。不要把凭据写进源码。
- `.work/checkpoints/` 是本机私有目录，内置 Git 忽略规则。文件保留原文，未加密。网页和导出不带快照、备份或清单。当前工作文件仍按正常规则生成网页，分发前照常审阅。复制整个 Work 时也要检查隐藏目录。
- `status` 和 `log ... start` 列出缺失或内容改变的已验收文件。修改提示用于复核，正常迭代可以继续。缺少有效证据、已验收源码或当前验收对象损坏时，`check`、`build`、`preview` 和 `export` 会在写入前失败。先修复问题，旧页面仍可查阅。旧 Work 在首次验收之前只做原有检查。

### 从验收版本恢复

先看 `checkpoints` 输出。以下示例假设验收版本为 `s1`。不带 `--apply` 时只预览。默认比较该次收录的所有文件，可以只列需要找回的相对路径。

```sh
work restore 001-grass s1
work restore 001-grass s1 nodes/02/review.html --apply
work status 001-grass
```

如果选中已有改动，普通 `--apply` 在写入前停止。先比对并确认覆盖范围，尤其注意后来更新过的首页和需求。确认需要替换指定文件时才加 `--replace`。工具先保存待覆盖文件，输出备份编号，可用同一条恢复命令预览或找回。备份不改变验收基线。

```sh
work restore 001-grass s1 nodes/02/index.md --apply --replace
work restore 001-grass b2
work check 001-grass
work build
```

恢复只写选中的文件，不清除后来新增的文件，不改时间线或编辑器现场。恢复后从首页复开成果，核对入口、版本和关键操作。找不到本机原件时，按时间线的证据位置补齐。

## 决策时间线

`work timeline ID` 按追加顺序显示行号。没有日志的历史 Work 返回空结果，读取不创建文件。先读再续，移交时提供 Work ID、末行号、节点和未解决的问题。下例中 #1 是先前的反馈，02 是已有节点。

```sh
work timeline 001-grass
work log 001-grass feedback "用户要求保留轮廓" "原话见评审第 3 条" "review.md#3" "已回复，未复测"
work log 001-grass start "接续 #1" "新一轮复测" "review.md#3" "待核对节点 02"
work log 001-grass verify "固定机位对比" "检查轮廓" "node:02 nodes/02/index.md" "通过"
work log 001-grass correct "更正 #3" "复查发现机位移动" "node:02 ./camera.txt" "撤销通过结论，待重拍"
work preview 001-grass
```

`work log ID phase decision why evidence result` 首次创建 `.work/decisions.tsv`。执行者传入阶段、决定或观察、原因、证据位置、结果各一个参数。证据可用空格隔开的 `node:ID` 关联本 Work 已登记节点。脚本持写锁追加，自动加 UTC 时间 ts，清理控制字符并给可能的表格公式加单引号。行号从首条数据算起。保留原行，另写更正。命令不会监控会话、判断是否生效或自动创建节点。

`preview` 只生成所选 Work 的 `.work/private.html`，打开顶部“决策时间线”查看并跳转节点。追加后重新生成。普通 build、网页导出和命令行 export 不打包这两份私密文件。其他正文和素材仍随网页导出。只写允许保存的摘要，避免敏感原文、凭据和私人路径。同步目录、提交 Git 或发送文件前单独检查这两份文件，必要时在项目中忽略它们。只读复核只运行 timeline、status 等查询。

### 证据路径

每个路径相对当前 Work，多个路径用空格分开。推荐写 `./文件名`。空格写成 `%20`，文件名里的井号写成 `%23`。检查时忽略查询串和锚点。也识别 `nodes/`、`board/`、`assets/`、`benchmarks/`、`source/`、`LocalAssets/`、`.work/` 开头的路径和常见根目录文件名。其他目录请加 `./`。外部链接、仓外材料和文字说明由人复核。

`work check` 对时间线中的路径只检查文件是否存在，不读取这些路径的内容或访问外部地址。缺少页面和一般证据时，按 Work 和时间线编号报错。缺少 `LocalAssets` 中的非网页素材时给出警告，换机后可用它定位待补原件。检查通过仍须打开页面核对内容。不要用链接、上级目录或绝对路径表示 Work 内的文件。

文件改名时，保留原行。在 `correct` 中用 `replaces:` 指明旧路径，并写明新路径。以下命令记录评审页改名。

```sh
work log 001-grass correct "更正评审入口" "页面改名" "node:02 replaces:nodes/02/demo.html nodes/02/review.html" "已复开"
```

旧文件缺失时保留历史警告。新路径和后来再次登记的旧路径仍要检查。仅更正结论不会取消文件检查。
