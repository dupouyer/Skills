# 目标与方案

[按工作类型选择](routes.md) · [来源与改编说明](routes.md#来源与改编)

## R01

**最小有效改动** · [laziness-protocol](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-laziness-protocol/SKILL.md)

- **适用信号**　修复扩展到多个层，或同一判断出现在多处。
- **查证**　从需求反查 diff。若只改一个权威来源，哪个承诺会落空？查看重复分支是否已给出矛盾结果。
- **边界**　公开契约、安全检查和数据迁移可能需要多处一起改。行数本身不能证明过度设计。

## R02

**先看基础数据** · [foundational-thinking](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-foundational-thinking/SKILL.md)

- **适用信号**　后续步骤依赖共同的数据形状、所有者或访问路径。
- **查证**　画出一个真实输入从生产者到消费者的路径。临时补丁是否源自单位、坐标、所有权或并发写入约定缺失？提前明确哪一项可免去返工？
- **边界**　类型、代码和样例已表达清楚就足够。探索性草图可以推迟定型。

## R03

**从新需求重推设计** · [redesign-from-first-principles](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-redesign-from-first-principles/SKILL.md)

- **适用信号**　新增约束改变了系统的基本假设。
- **查证**　假如一开始就有此约束，表示和接口会怎么选？用现有调用方、迁移代价和已知失败对照增量补救与重设计。
- **边界**　重推设计不意味着必须重写。兼容成本或交付窗口可能支持局部改动。

## R04

**挑战共同前提** · [attack-the-premise](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-attack-the-premise/SKILL.md)

- **适用信号**　两次以上不同修补在同一验收条件失败，且依赖同一前提。
- **查证**　用一句话写出共同前提。比较失败分布，寻找前提为假时会不同的观察。再一次修补之前，当时能否用参考输入或隔离对照检验它？
- **边界**　症状相似但触发不同，或已有证据排除了共同原因时，分别排查。一次正常试错不足以定性。

## R05

**增加前先做减法** · [subtract-before-you-add](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-subtract-before-you-add/SKILL.md)

- **适用信号**　打算叠加规则、开关、特例或兼容层。
- **查证**　对照旧路径的消费者与新要求。去掉失效的默认值、重复转换或重复指令，能否连同新增补偿一起省掉？
- **边界**　同名检查可能分别预防与检出故障。说清删除后会漏掉什么，谁还能发现。

## R06

**减少理解负担** · [minimize-reader-load](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-minimize-reader-load/SKILL.md)

- **适用信号**　排错或交接需要跨越多层转发，或同时记住多份可变状态。
- **查证**　沿一个实际问题追到值的来源和修改者。指出哪层只转发、哪个副本过期，以及简化后怎么回答同一个问题。
- **边界**　隔离平台差异、权限或稳定接口的层有独立职责。不能只按文件数判定。

## R07

**按可验收的终态推进** · [outcome-oriented-execution](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-outcome-oriented-execution/SKILL.md)

- **适用信号**　有明确目标和阶段边界的重写或迁移。
- **查证**　比较目标契约和最终读回。中间的临时兼容逻辑是否延续到交付、妨碍收敛？若有短时失效，查范围、恢复路径和最后的完整验证。
- **边界**　隔离且可回退的阶段性退化可以合理。生产连续性或公共兼容承诺仍有效。

## R08

**体验优先** · [experience-first](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-experience-first/SKILL.md)

- **适用信号**　实现便利、功能数量或分数与消费者体验发生冲突。
- **查证**　用实际任务、正常距离或播放速度检查最影响使用的环节。哪个可观察结果支持取舍？工具也要看操作者与维护者。
- **边界**　仅有审阅者的风格偏好，或用户明确选择了另一取舍时，保留差异，不判失误。

## R09

**比较竞争性原型** · [exhaust-the-design-space](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-exhaust-the-design-space/SKILL.md)

- **适用信号**　缺少先例，关键差异依赖体验或架构选择，且选错后代价高。
- **查证**　对照能暴露差异的原型或既有证据。几版是否只调了同一机制的参数？哪种机制不同、成本可承受的比较能在承诺前改变选择？
- **边界**　上游常用两三版并排比较。已有充分证据、明确限定单一路线或简单修复时，不按数量扣分。

## R10

**让工作可重复验证** · [build-the-lever](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-build-the-lever/SKILL.md)

- **适用信号**　非平凡的批量修改、测量或高代价手工复核。
- **查证**　查是否有可重放的脚本、生成器或检查，以及在已知样本上的对照。哪次遗漏或漂移本可避免？新增同类案例时，哪些代码、文件副本或反复读取可以省去？
- **边界**　估算工具建设、维护和使用成本。已有工具足够或一次性手工操作更合算时，保留原做法。
