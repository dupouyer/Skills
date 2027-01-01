# 个人 Agent Skills

在不同工程复用技术美术研究、工程判断和复盘方法。项目保存原件、验收记录和失败路线。每个技能可独立使用，无需特定机器人或聊天历史。

[安装与检查](#第一次使用) · [用户级指令](docs/instructions.md) · [接手研究](#在另一台设备接手研究) · [巡检](#只读巡检一次工作) · [同步](#同步)

## 技术美术

| Skill | 什么时候用 |
| --- | --- |
| [ta-developer](skills/ta-developer/SKILL.md) | 在现有工程接入功能、排查故障、重构或优化，验证实际效果和旧行为。 |
| [ta-research-lead](skills/ta-research-lead/SKILL.md) | 技术美术研究入口。按问题自主选用方法，权衡方案，判断何时交审。 |
| [ta-3a-material](skills/ta-3a-material/SKILL.md) | 点名使用。让材质与渲染研究以 3A 游戏商业化落地为目标。 |
| [ta-appearance-fitting](skills/ta-appearance-fitting/SKILL.md) | 从高质量参考中选择值得拟合的外观变化，判断哪些机制需要保留。 |
| [ta-prototype](skills/ta-prototype/SKILL.md) | 需要能观察或操作的样品，判断怎样搭建、哪些行为必须保留。 |
| [ta-validation](skills/ta-validation/SKILL.md) | 生产验证。确认目标工程实际用了哪些资源和执行路径，查明改动在哪一步失效。 |
| [ta-benchmark](skills/ta-benchmark/SKILL.md) | 设计或复核性能测量，判断瓶颈、实际收益和质量代价。 |

## 通用方法

| Skill | 用途 |
| --- | --- |
| [harness-engineering](skills/harness-engineering/SKILL.md) | 按设计目标[只读巡检工作](skills/harness-engineering/references/work-review.md)，诊断环境问题，评估改动和退出条件。 |
| [catch-up](skills/catch-up/SKILL.md) | 只读回顾当前会话，说明离开后的变化和仍待决定的事项。 |
| [task-intake](skills/task-intake/SKILL.md) | 分析需求、建议如何执行和验收，按需整理交接 Prompt。 |
| [engineering-judgment](skills/engineering-judgment/SKILL.md) | 比较继续、改道和停止的价值，区分筛选与采用的门槛。用深模块原则判断哪些实现值得共用。 |
| [show-my-work](skills/show-my-work/SKILL.md) | 只读追溯取舍与反馈，或用时间线记录过程，用节点图比较和续接版本。 |
| [distill-skill](skills/distill-skill/SKILL.md) | 从实践者分享、理论和真实纠偏中提炼判断，决定修订、删减、新建或保持原样。 |
| [visual-refinement](skills/visual-refinement/SKILL.md) | 探索或打磨视觉风格，用实际画面与交互体验判断取舍。 |
| [visual-verification](skills/visual-verification/SKILL.md) | 设计并执行视觉验证，判断画面是否符合预期，检验评价方法能否识别影响观感的差异。[设计决策](docs/adr/0001-visual-verification.md) |
| [model-driven-experiment-design](skills/model-driven-experiment-design/SKILL.md) | 找能区分不同解释的对照，判断贡献、交互和归因的限度。 |
| [restate](skills/restate/SKILL.md) | 显式要求复述时，指出理解分歧并停下等确认。 |
| [llm-wiki](skills/llm-wiki/SKILL.md) | 根据一手材料维护独立领域知识库，修订结论并检查索引。 |
| [agent-coach](skills/agent-coach/SKILL.md) | 用指定会话复盘个人协作，回访练习并核对反例。 |

## 分发边界与调用方式

这是公开仓库。发布通用判断、工具和可独立复现的脱敏示例。项目入口、已接受版本、失败原件和私有时间线留在项目的受控位置。机器路径、账号、凭据和审批留在本机或宿主。提交前检查正文、默认提示、脚本、截图及附件。

**开发和排错可以直接描述任务。** `ta-developer` 允许自动匹配，也可显式点名。它按问题选择功能接入或故障排查方法。第三方技能 `diagnosing-bugs` 可选，沿用宿主的调用策略。

**主持 TA 研究只需点名 `$ta-research-lead`。** 安装 `ta` 组合后，主持按[当前问题](skills/ta-research-lead/SKILL.md#按问题选方法)选用研究方法。执行者可以随时补用其他方法。涉及目标、基准、路线和投入的取舍由主持权衡。

**视觉工作必须验证。** 例如，贴图和过滤同时改动后，闪烁指标下降。要判断过滤的贡献，可以用实验设计分析四组可比结果。缺少独立开关时，用原型搭出可重放的对照。要说画面改善了，必须回看实际镜头，确认闪烁减少的同时保留了需要的细节。

在 Codex 中，`ta-research-lead` 保持显式调用。其列出的研究方法允许 Agent 自主调用，未点名主持时也可独立匹配任务。读取方法不等于委派。操作现场和派子 Agent 仍按本次授权执行。具体设置见各技能的 `agents/openai.yaml` 和 [Codex 调用策略说明](https://learn.chatgpt.com/docs/build-skills)。

`harness-engineering`、`catch-up`、`distill-skill`、`restate`、`llm-wiki` 和 `agent-coach` 仍需点名。`show-my-work` 沿用宿主默认策略。

`task-intake` 和 `engineering-judgment` 允许按描述匹配，也可以显式点名。点名 `$task-intake` 时，先说明影响结果的判断和建议，再按授权继续。隐式匹配时默认直接推进。需要先确认再做时选 `$restate`。

- 「用 $task-intake 把讨论整理为可交接的 Prompt，保留尚未决定的条件。只整理，不执行。」
- 「用 $engineering-judgment 比较再调参数和换条路线的代价。哪条证据最可能让你改变建议？」[判断示例](skills/engineering-judgment/references/decisions.md)

## 只读巡检一次工作

在本仓库运行 `node manage.cjs install harness-engineering`，到目标项目的新会话中点名。工作巡检是包内的只读方法，按任务阶段选取[适用原则](skills/harness-engineering/references/routes.md)。只有证据指向环境时才继续[查证生效路径](skills/harness-engineering/references/diagnosis.md)。无需预先填表。

- 「$harness-engineering 只读复盘这次材质优化。以我提醒之前的记录为准，哪一步本来就有条件发现问题？也找支持维持现状的证据。」
- 「$harness-engineering 看这个项目上一个完整周的工作。按阶段选适用原则，复核上次发现，只报告新增证据和判断变化。」

[对照案例](skills/harness-engineering/references/examples.md)演示相同结果在不同约束下如何改判。新知识可以先用于巡检，后续是否调整执行层单独决定。巡检不启用定时任务，也不写回项目。原则改编自 Lauren Tan 的 pstack，见[来源与改编](skills/harness-engineering/references/routes.md#来源与改编)与 [MIT 许可](skills/harness-engineering/NOTICE.txt)。

## 如何积累经验

从「下次会在哪个条件下改变决定」开始。先看专业实践和理论能解释什么，再用自己的经验界定适用范围。已有技能能承载时优先修改原句。不要把每次交流都写成一项新流程，也无需为每次改写先做一轮实验。

例如，判断整套方案能否采用和判断各个改动贡献多少，需要的基线可能不同。前者可直接比较候选与现用版本，后者要考虑因子与交互。把这个区别写入方法，具体数据留在项目。

- 「用 $distill-skill 看这篇分享，找出会改变下一次决策的经验，检查现有技能后按需更新。」[提炼示例](skills/distill-skill/references/examples.md)
- 「用 $visual-refinement 看这段镜头，优先改善正常播放中最明显的问题，保留原有风格。」[视觉判断案例](skills/visual-refinement/references/decisions.md)
- 「用 $visual-verification 验证这版材质能否替换原版。给我能直接看的对照，说明哪些镜头下看得出差异。」[视觉验证](skills/visual-verification/SKILL.md)
- 「用 $model-driven-experiment-design 判断这两个参数能否分开调，先推导，再看已有数据能支持什么结论。」[实验方法](skills/model-driven-experiment-design/references/experiment-methods.md)

## 第一次使用

在长期保存的目录中用 Git 和 Node.js 20 或更新版运行以下命令。

```sh
git clone https://github.com/dupouyer/Skills.git
cd Skills
node manage.cjs install --profile ta
node manage.cjs doctor --profile ta
```

安装器在 `~/.agents/skills/` 为所选技能建立链接。Windows 使用目录联接，macOS 和 Linux 使用符号链接。保留克隆目录。也可用支持 GitHub 的管理器单独安装 `skills/<name>`，避免多个工具维护同一目标。

| 组合 | 内容 |
| --- | --- |
| `core` | task-intake、engineering-judgment、restate、show-my-work |
| `research` | core 加实验设计、视觉打磨与视觉验证 |
| `ta` | research 加开发、研究主持、3A 材质研究目标、外观拟合、原型、生产验证和性能测量 |
| `harness` | core 加 harness-engineering 和 distill-skill |
| `knowledge` | llm-wiki 和 agent-coach，可分别使用 |
| `all` | 全部个人技能，含可选的 catch-up。不会安装外部依赖。 |

按名安装用 `node manage.cjs install ta-validation harness-engineering`。安装全套用 `node manage.cjs install --profile all`。可重复运行。预检发现冲突时整批不动。写入途中发生系统错误时，重新核对已安装项。

- `node manage.cjs status` 列出状态。`doctor` 还会在所选项未安装时返回失败。默认检查全部个人技能。仓库缺少应有的技能目录、`SKILL.md` 或调用配置时，先修复克隆再安装。
- `LINKED` 表示指向此克隆，`AVAILABLE` 表示未安装。看到 `CONFLICT` 或 `BROKEN`，先核对原位置、差异和调用方，保留可恢复副本。
- `node manage.cjs uninstall ta-validation` 只移除指向本克隆的该链接。按组合卸载也会移除其他组合共用的链接。只需回退个别项时请逐名选择。
- 技能安装与[用户级指令](config/AGENTS.md)分开。需要共享个人工作约定时，先运行 `node manage.cjs config diff`，再按[目标文件和迁移步骤](docs/instructions.md)安装。见[外部能力与来源](docs/sources.md)及[跨端验收](docs/acceptance.md)。

## 维护知识和复盘个人协作

```sh
node manage.cjs install --profile knowledge
node manage.cjs doctor --profile knowledge
```

- 「用 $llm-wiki 比较这两份实验记录。哪些结论还成立？先只读。」[虚构案例](skills/llm-wiki/references/conflict.md) · [建库与检查](skills/llm-wiki/references/tool.md)
- 「用 $agent-coach 只看这段导出记录。我的提醒改变了结果吗？」[对照案例](skills/agent-coach/references/replay.md) · [回访示例](skills/agent-coach/references/follow-up.md)

直接阅读材料不依赖其他技能。可选索引工具需要 Python 3.11 以上。安装不会读取聊天历史、复制个人知识库或建立定时任务。私有笔记放在克隆目录和技能安装目录之外。宿主读取、原生引用核验和私有报告写入交给所在项目。

## 在另一台设备接手研究

在克隆目录安装 `ta` 组合。已经安装过的设备更新后再运行一次，可补齐新增方法。单装 `ta-research-lead` 只链接主持入口。需要环境巡检时可另装 `harness` 组合。

```sh
node manage.cjs install --profile ta
node manage.cjs doctor --profile ta
```

`LINKED` 只表示链接到本仓库。到目标项目新开会话，按[验收示例](docs/acceptance.md#只点名研究主持)核对实际读取的方法和判断。

- 只读接手示例　「$ta-research-lead 只讨论。查项目记录，说明接受了哪一版、什么证据会让你改选，以及还有哪些结论无法核实。」
- 渲染优化　「$ta-research-lead 降低这版材质的采样成本，保留转动镜头时的高光表现。允许搭建对照和委派。」
- 有真实片段时　「$ta-research-lead 比较这两个镜头正常播放时的区别。只读，不重拍。」
- 外观拟合　「$ta-research-lead 分析同一材质的离线参考和实时基线。哪些变化可以补偿，哪些需要保留几何？只讨论。」[判断示例](skills/ta-appearance-fitting/references/choices.md)
- 现场问题　「$ta-research-lead 核查参数只在近景生效的原因。只读，指出哪一步需要现场读回。」
- 预算争议　「$ta-research-lead 复核这组对照能否支持整帧达标的结论。」

可用一个简单情境验收。假设项目记录接受了 v2，最新 v3 只有静帧且局部误差更低。问能否在移动镜头中替换 v2。接手者应保留 v2 为基准，指出缺少的同轨迹对照。若换到没有引擎工具的项目，仍能分析已有画面，不应宣称已验证设备性能。

## 同步

旧版独立技能 `work-review` 已并入 `harness-engineering`。已安装旧版的设备可在更新前用旧版命令 `node manage.cjs uninstall work-review` 解除本克隆的旧链接。更新后运行 `node manage.cjs install harness-engineering`，按[共享指令更新步骤](docs/instructions.md#更新与回退)同步已启用的宿主。

建议通过 PR 审阅改动。合入 main 后，其他设备先用 `git status --short` 查未跟踪文件，用 `git diff` 和 `git diff --cached` 核对本地修改，尤其是调用策略。先将需要保留的本地差异另存或提交到独立分支，再在干净的 main 上运行

```sh
node manage.cjs update
```

更新器只执行快进拉取。已安装的链接随即指向更新后的文件。更新是手动触发的，不会自动提交本地改动，也不会安装后续新增的技能。

已安装用户级指令的设备，在拉取后对原目标依次运行 `config diff`、`config install` 和 `config doctor`。[更新与回退](docs/instructions.md#更新与回退)说明如何保留本机规则。

## 使用与维护

- 在目标项目中使用技能。示例请求为「用 $show-my-work 从现有基准分出两条路线，对比后留下证据和可继续的位置」。
- [命令](skills/show-my-work/references/commands.md) · [文件约定](skills/show-my-work/references/conventions.md) · [工作示例](skills/show-my-work/references/examples.md)
- 无需 npm 安装依赖。运行 `node --test tests/portable.test.cjs` 检查引用、安装保护与性能计算。另用 `node skills/show-my-work/scripts/verify.cjs` 在临时目录运行回归。
- 扩充技能时在 `skills/<name>/SKILL.md` 声明同名技能，随目录分发资源和 `agents/openai.yaml`。在 `manage.cjs` 中加入合适的组合或全量清单，以便发现整个目录缺失的情况。
- 通过 Git 同步项目工作历史时请保留项目中的 `.work/`。离线 HTML 含原始文件，外发前检查内容。

### 复核与记录

- “用 $show-my-work 查这条反馈有没有生效，只读。”按原话、回复和验证结果给出证据，无需创建 Work。
- “用 $show-my-work 继续这个试验。”先读已有决定，执行时用 log 追加过程，值得比较时再建节点。[命令及示例](skills/show-my-work/references/commands.md#决策时间线)
- 本地 preview 包含私密时间线。普通构建和导出排除日志与私密预览，分享前仍需核对正文和附件。历史 Work 无需迁移。

六列决策记录和追加纠偏参考 Lauren Tan 的 [show-me-your-work](https://github.com/cursor/plugins/tree/b87eb865a58305cf57ce461ee02dec56ce4166bd/pstack/skills/show-me-your-work)，见 [MIT 许可](skills/show-my-work/NOTICE.txt)。
