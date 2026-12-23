# 个人 Agent Skills

按需安装到用户目录，在不同项目复用同一份技能。仓库保存工具与约定，工作记录留在各项目。

| Skill | 用途 |
| --- | --- |
| [show-my-work](skills/show-my-work/SKILL.md) | 记录可回看、对比与续接的研究、功能迭代和缺陷排查。带普通 Markdown 需求、版本快照、节点图和离线网页。 |

## 第一次使用

需要 Git 和 Node.js 20 或更新版。在每台已获仓库访问权限的设备上，选一个长期保存的目录运行：

```sh
git clone https://github.com/dupouyer/Skills.git
cd Skills
node manage.cjs install show-my-work
node manage.cjs status
```

安装器只为选中的技能在 `~/.agents/skills/` 下创建目录链接。Windows 使用目录联接，macOS 和 Linux 使用符号链接。已有同名文件或目录时保留原样。克隆目录需要保留。安装后打开新的 Codex 会话，试用 `$show-my-work`。如果项目也包含同名技能，请检查实际加载路径，按需消除重名。

也可以在已经认证的环境中用支持 GitHub 的技能管理器按名称选择 `skills/show-my-work`。避免同时用多个工具管理同一个目标。

## 同步

在一台设备修改技能源文件，提交并推送到 main。其他设备在克隆目录运行：

```sh
node manage.cjs update
```

只允许在本仓库的干净 main 分支执行快进拉取。已安装的链接随即指向更新后的文件。更新是手动触发的，不会自动提交本地改动，也不会安装后续新增的技能。

## 使用与维护

- 在目标项目中使用技能。示例请求为「用 $show-my-work 从现有基准分出两条路线，对比后留下证据和可继续的位置」。
- [命令](skills/show-my-work/references/commands.md) · [文件约定](skills/show-my-work/references/conventions.md) · [工作示例](skills/show-my-work/references/examples.md)
- 无需 npm 安装依赖。用 `node skills/show-my-work/scripts/verify.cjs` 在临时目录运行回归。
- 扩充技能时在 `skills/<name>/SKILL.md` 声明同名技能，把其运行时资源放在对应子目录，便于单独分发。
- 通过 Git 同步项目工作历史时请保留项目中的 `.work/`。离线 HTML 含原始文件，外发前检查内容。
