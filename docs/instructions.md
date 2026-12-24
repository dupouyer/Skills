# 安装个人工作约定

[共享指令](../config/AGENTS.md)包含语言、协作、写作、交付和工具使用习惯。机器路径、账户、授权和项目入口留在设备上。项目规则由项目仓维护。安装技能或更新克隆不会改写用户级指令。

## 选择目标文件

先确认目标宿主在这台设备上读取哪个文件。下表是安装器的固定路径。安装器不修改宿主设置，也不创建链接。使用自定义配置目录时，先核对路径是否适用。

| `--host` | 文件 |
| --- | --- |
| `agents`，默认 | `~/.agents/AGENTS.md` |
| `codex` | `~/.codex/AGENTS.md` |
| `claude` | `~/.claude/CLAUDE.md` |
| `gemini` | `~/.gemini/GEMINI.md` |
| `gemini-agents` | `~/.gemini/AGENTS.md` |
| `grok` | `~/.grok/AGENTS.md` |

以下以 `codex` 为例。每个独立文件单独安装。如果输出的 `targets` 列出多个名称，这些路径已经硬链接到同一个文件。整组只需操作一次。写入或回退会同时改变组内所有路径。

## 首次安装

在克隆目录运行以下只读命令。检查目标、共享正文和现有本机规则。预览不会打印本机正文。

```sh
node manage.cjs config diff --host codex
```

看到 `MISSING` 时，目标不存在或为空。运行以下命令。

```sh
node manage.cjs config install --host codex
node manage.cjs config doctor --host codex
```

看到 `UNMANAGED` 时，文件已有内容。选择一种迁移方式。

- 保留原文。把预览给出的完整 `--adopt` 参数追加到安装命令。安装器把共享区放在前面，原文留在后面。
- 去掉旧文里已经共享的规则。先把要保留的本机内容写到仓外的 UTF-8 文件。核对原文与草稿，特别是路径、权限和工具入口。使用以下命令，把示例路径换成草稿的位置，把 `DIGEST` 换成这次预览的值。

```sh
node manage.cjs config diff --host codex --local ../private.md
node manage.cjs config install --host codex --local ../private.md --adopt DIGEST
node manage.cjs config doctor --host codex
```

`--local` 会用草稿替换旧文的全部本机内容，只能在首次迁移时使用。安装后草稿不参与同步。原文、目标、链接组或合成结果变化时，重新预览并核对。

## 更新与回退

在目标文件的 `<!-- skills:shared:end -->` 下一行维护本机规则。不要编辑共享区或校验值。硬链接组要用保留原文件的编辑方式，另存后替换会断开硬链接。

更新仓库后预览变化。确认共享规则适用后执行安装和检查。

```sh
node manage.cjs config diff --host codex
node manage.cjs config install --host codex
node manage.cjs config doctor --host codex
```

- `CURRENT` 表示共享区与克隆一致。重复安装不会写入。按[跨端验收](acceptance.md)另行核对新会话实际加载的指令。
- `OUTDATED` 表示共享区有新版本。更新时保留标记后的本机原文。
- `doctor` 遇到缺失、未迁移、版本不一致或本机区重复共享行时返回非零状态。重复检查只比较去除首尾空白的整行，语义冲突需人工核对。`OPTIONAL` 提示个人技能目录缺少对应入口，不会自动安装。
- 共享区被改、标记损坏、发现未知硬链接或路径被重定向时，先核对原件和备份。保留本机修改后再恢复共享区。

要撤销最近一次写入，运行 `node manage.cjs config rollback --host codex`。安装后文件或链接组有变动时，回退会停止。初次安装前若没有文件，回退会移除本次创建的文件。

每次写入前，安装器把完整旧文保存在 `~/.agents/state/skills-config/`。备份含私有内容，仅留在本机。硬链接组原地写入，操作时避免并发编辑。若写入中断，核对安装输出中的备份与目标文件，备份 JSON 的 `current.text` 保存原文。
