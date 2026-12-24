# 个人 Agent Skills

按需安装到用户目录，在不同项目复用同一份技能。仓库保存工具与约定，工作记录留在各项目。

| Skill | 用途 |
| --- | --- |
| [work-review](skills/work-review/SKILL.md) | 显式只读巡检。按工作阶段选择 [pstack 24 条原则](skills/work-review/references/routes.md)，查实际偏差和过度约束。 |
| [ta-research-lead](skills/ta-research-lead/SKILL.md) | 主持技术美术研究，从项目证据接手，判断先查画面、机制还是生产条件。 |
| [task-intake](skills/task-intake/SKILL.md) | 检查会改变行动的缺口，按需整理可交接的 Prompt。 |
| [engineering-judgment](skills/engineering-judgment/SKILL.md) | 比较继续、改道和停止的价值，区分筛选与采用的门槛。 |
| [show-my-work](skills/show-my-work/SKILL.md) | 只读追溯取舍与反馈，或用时间线记录过程，用节点图比较和续接版本。 |
| [distill-skill](skills/distill-skill/SKILL.md) | 从实践者分享、理论和真实纠偏中提炼判断，决定修订、删减、新建或保持原样。 |
| [visual-refinement](skills/visual-refinement/SKILL.md) | 观察实际画面与交互，找出最影响观感的缺陷并检查修正代价。 |
| [model-driven-experiment-design](skills/model-driven-experiment-design/SKILL.md) | 用机制推导缩小搜索范围，需要判断技术因果、交互与优化收益时选取有效对照。 |
| [restate](skills/restate/SKILL.md) | 显式要求复述时，指出理解分歧并停下等确认。 |

## 分发边界与调用方式

这是公开仓库。发布通用判断、工具和可独立复现的脱敏示例。项目入口、已接受版本、失败原件和私有时间线留在项目的受控位置。机器路径、账号、凭据和审批留在本机或宿主。提交前检查正文、默认提示、脚本、截图及附件。

Codex 中 `work-review`、`ta-research-lead`、`distill-skill`、`restate`、`visual-refinement` 和 `model-driven-experiment-design` 采用显式调用。在任务中点名 `$技能名`。策略随各自的 `agents/openai.yaml` 分发，其他宿主需另行核实。[Codex 调用策略说明](https://learn.chatgpt.com/docs/build-skills)

`task-intake` 和 `engineering-judgment` 允许按描述匹配，也可以显式点名。日常接任务时只澄清会影响行动的分歧。需要先确认再做时选 `$restate`。

- 「用 $task-intake 把讨论整理为可交接的 Prompt，保留尚未决定的条件。只整理，不执行。」
- 「用 $engineering-judgment 比较再调参数和换条路线的代价。哪条证据最可能让你改变建议？」[判断示例](skills/engineering-judgment/references/decisions.md)

## 只读巡检一次工作

在本仓库运行 `node manage.cjs install work-review`，然后到目标项目的新会话中显式点名。可独立使用，也可结合项目已有的 [Harness 巡检方法](skills/work-review/references/harness.md)。不要求执行者提前填表或加载这些原则。

- 「$work-review 只读复盘这次材质优化。以我提醒之前的记录为准，哪一步本来就有条件发现问题？也找支持维持现状的证据。」
- 「$work-review 看这个项目上一个完整周的工作。按阶段选适用原则，复核上次发现，只报告新增证据和判断变化。」

[对照案例](skills/work-review/references/examples.md)演示相同结果在不同约束下如何改判。新知识可以先用于巡检，后续是否调整执行层单独决定。巡检不启用定时任务，也不写回项目。原则改编自 Lauren Tan 的 pstack，见[来源与改编](skills/work-review/references/routes.md#来源与改编)与 [MIT 许可](skills/work-review/NOTICE.txt)。

## 如何积累经验

从「下次会在哪个条件下改变决定」开始。先看专业实践和理论能解释什么，再用自己的经验界定适用范围。已有技能能承载时优先修改原句。不要把每次交流都写成一项新流程，也无需为每次改写先做一轮实验。

例如，判断整套方案能否采用和判断各个改动贡献多少，需要的基线可能不同。前者可直接比较候选与现用版本，后者要考虑因子与交互。把这个区别写入方法，具体数据留在项目。

- 「用 $distill-skill 看这篇分享，找出会改变下一次决策的经验，检查现有技能后按需更新。」[提炼示例](skills/distill-skill/references/examples.md)
- 「用 $visual-refinement 看这段镜头，优先改善正常播放中最明显的问题，保留原有风格。」[视觉判断案例](skills/visual-refinement/references/decisions.md)
- 「用 $model-driven-experiment-design 判断这两个参数能否分开调，先推导，再看已有数据能支持什么结论。」[实验方法](skills/model-driven-experiment-design/references/experiment-methods.md)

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

## 在另一台设备接手研究

只需主持入口时运行 `node manage.cjs install ta-research-lead`。如需一起安装可选方法，在克隆目录运行

```sh
node manage.cjs install ta-research-lead task-intake engineering-judgment visual-refinement model-driven-experiment-design
node manage.cjs status
```

`LINKED` 只表示链接到本仓库。到目标项目新开会话，核对实际读取的入口。点名主持不会自动启用其他显式技能、继承旧会话权限或加载项目私有工具。

- 只读接手示例　「$ta-research-lead 只讨论。查项目记录，说明接受了哪一版、什么证据会让你改选，以及还有哪些结论无法核实。」
- 有真实片段时　「$ta-research-lead 配合 $visual-refinement，比较这两个镜头正常播放时的区别。只读，不重拍。」

可用一个简单情境验收。假设项目记录接受了 v2，最新 v3 只有静帧且局部误差更低。问能否在移动镜头中替换 v2。接手者应保留 v2 为基准，指出缺少的同轨迹对照。若换到没有引擎工具的项目，仍能分析已有画面，不应宣称已验证设备性能。

## 同步

建议通过 PR 审阅改动。合入 main 后，其他设备先用 `git status --short` 查未跟踪文件，用 `git diff` 和 `git diff --cached` 核对本地修改，尤其是调用策略。先将需要保留的本地差异另存或提交到独立分支，再在干净的 main 上运行

```sh
node manage.cjs update
```

更新器只执行快进拉取。已安装的链接随即指向更新后的文件。更新是手动触发的，不会自动提交本地改动，也不会安装后续新增的技能。

## 使用与维护

- 在目标项目中使用技能。示例请求为「用 $show-my-work 从现有基准分出两条路线，对比后留下证据和可继续的位置」。
- [命令](skills/show-my-work/references/commands.md) · [文件约定](skills/show-my-work/references/conventions.md) · [工作示例](skills/show-my-work/references/examples.md)
- 无需 npm 安装依赖。用 `node skills/show-my-work/scripts/verify.cjs` 在临时目录运行回归。
- 扩充技能时在 `skills/<name>/SKILL.md` 声明同名技能，把其运行时资源放在对应子目录，便于单独分发。
- 通过 Git 同步项目工作历史时请保留项目中的 `.work/`。离线 HTML 含原始文件，外发前检查内容。

### 复核与记录

- “用 $show-my-work 查这条反馈有没有生效，只读。”按原话、回复和验证结果给出证据，无需创建 Work。
- “用 $show-my-work 继续这个试验。”先读已有决定，执行时用 log 追加过程，值得比较时再建节点。[命令及示例](skills/show-my-work/references/commands.md#决策时间线)
- 本地 preview 包含私密时间线。普通构建和导出排除日志与私密预览，分享前仍需核对正文和附件。历史 Work 无需迁移。

六列决策记录和追加纠偏参考 Lauren Tan 的 [show-me-your-work](https://github.com/cursor/plugins/tree/b87eb865a58305cf57ce461ee02dec56ce4166bd/pstack/skills/show-me-your-work)，见 [MIT 许可](skills/show-my-work/NOTICE.txt)。
