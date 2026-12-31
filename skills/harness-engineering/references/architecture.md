# 结构与状态

[按工作类型选择](routes.md) · [来源与改编说明](routes.md#来源与改编)

## R11

**用结构表达领域** · [model-the-domain](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-model-the-domain/SKILL.md)

- **适用信号**　状态转换或数据形状散落在多个判断分支。
- **查证**　从一个非法组合或分支遗漏出发，看使用状态机、表或唯一数据模型会消除哪些矛盾。
- **边界**　少量稳定的局部分支可能更清楚。新增间接层必须能消除实际风险。

## R12

**在边界校验** · [boundary-discipline](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-boundary-discipline/SKILL.md)

- **适用信号**　外部输入、框架对象或错误进入核心逻辑。
- **查证**　跟踪一个异常值在哪里进入、哪里被识别、谁收到错误。是否应在首次跨越信任边界时解析，避免内部反复猜测？
- **边界**　每次跨越新的信任边界都可能需要独立检查。先确认数据是否已变化。

## R13

**让类型排除非法状态** · [type-system-discipline](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-type-system-discipline/SKILL.md)

- **适用信号**　单位或身份混用、遗漏变体、手写类型偏离权威定义。
- **查证**　举出能通过现有检查的错误值或未处理分支。比较显式区分类型、从定义派生、入口解析能否提前暴露它。
- **边界**　按语言和工具可用能力判断。外部原始输入仍需运行时校验。

## R14

**重试收敛** · [make-operations-idempotent](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-make-operations-idempotent/SKILL.md)

- **适用信号**　命令会改变状态，可能重复、超时或中断后恢复。
- **查证**　用已有日志或代码推演副作用完成但回执丢失的情况。重试能否读回目标、识别残留、只补差异？区分同一请求重放与用户主动再做一次。
- **边界**　合法的新事件可以累加。不得为巡检重试真实写入，缺少读回就保留未知。

## R15

**迁移调用方并清理旧接口** · [migrate-callers-then-delete-legacy-apis](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md)

- **适用信号**　可协调的内部接口替换已经开始。
- **查证**　核对调用方、测试、样例与旧入口。是否仍有意外消费者或只有旧实现细节的测试阻止清理？
- **边界**　有外部调用方、滚动部署或兼容承诺时，检查退出条件，不能要求立即删除。

## R16

**先分离共享写入** · [separate-before-serializing-shared-state](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md)

- **适用信号**　多个执行者修改同一个文件、分支、键或对象。
- **查证**　确认是否只是发布独立事实。按执行者隔离后在读取时汇合，能否避免覆盖或锁等待？确需共享时检查单写者或并发控制。
- **边界**　唯一序号、统一账本等约束可能必须串行化。仅有约定无法证明互斥。
