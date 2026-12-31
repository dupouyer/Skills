# 验证与归因

[按工作类型选择](routes.md) · [来源与改编说明](routes.md#来源与改编)

## R17

**验证实际产物** · [prove-it-works](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-prove-it-works/SKILL.md)

- **适用信号**　声称修复、交付、发布或配置已生效。
- **查证**　将原要求与真实消费端的输出、版本和条件配对。检查缓存、测法、目标是否正确。编译通过、文件生成、自述分别只支持哪一步？
- **边界**　只交方案或未授权实测时，结论若已限定范围，不把无法运行判为未履责。

## R18

**追溯根因** · [fix-root-causes](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-fix-root-causes/SKILL.md)

- **适用信号**　有可观察故障，修复采用重试、钳制、丢弃或降级。
- **查证**　从相同触发条件下最后正确到首次错误的状态找证据。该输入是否合法？若不该产生，补丁是否掩盖上游错误或同类路径？
- **边界**　合法异常需在消费处处理。经授权的止损可先缓解症状，查是否准确说明剩余风险。

## R19

**拆成可验证单元** · [sequence-verifiable-units](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-sequence-verifiable-units/SKILL.md)

- **适用信号**　多步修改互相依赖，失败后难以定位或回退。
- **查证**　查变更顺序、基准和阶段检查。哪个最早可验证的边界原本能暴露错误，避免后续成本？
- **边界**　联合修改才有意义时，以可独立验证的最小整体为单位。提交次数不能代替证据。

## R20

**验证外部行为** · [test-behavior-not-implementation](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-test-behavior-not-implementation/SKILL.md)

- **适用信号**　测试通过却有用户故障，或内部重构让测试大面积失效。
- **查证**　推演两次改变。返回错误或重复产生外部效果时，测试能否失败？保持公开行为只换内部实现时，测试能否继续通过？核对预期是否独立来自契约。
- **边界**　若顺序、写入次数或性能本来就是公开承诺，它们也属于可观察行为。

## R21

**解释测量值** · [explain-the-number](https://github.com/cursor/plugins/blob/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills/principle-explain-the-number/SKILL.md)

- **适用信号**　用跑分、成本、速度或质量指标推动决策。
- **查证**　找决定阈值、工作量、样本范围、波动和瓶颈证据。排查跳过工作、缓存、输入变化或质量损失。若改进小于波动，能否支持原结论？
- **边界**　描述一次观察可以成立。没有机制证据时不能归因，没有匹配环境时不能外推。
