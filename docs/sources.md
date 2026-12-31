# 谁维护哪些能力

## 个人仓库

[技能清单](../README.md)按用途组织。`ta-` 表示要做技术美术取舍。语言、文件位置和调用权限的差异由配置或项目解决。通用原型和 TA 原型可以同时存在。

| 上游 | 本仓库改编范围 | 随包声明 |
| --- | --- | --- |
| Matt Pocock [prototype](https://github.com/mattpocock/skills/tree/255351f0a1d3a3a1b6fcf87200c1110f5e8c5777/skills/engineering/prototype) | ta-prototype 按视觉分歧选择观察环境 | [MIT](../skills/ta-prototype/NOTICE.txt) |
| Matt Pocock [code-review](https://github.com/mattpocock/skills/tree/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/code-review) | harness-engineering 的巡检案例区分项目标准与实际需求 | [MIT](../skills/harness-engineering/NOTICE-matt.txt) |
| Lauren Tan [pstack](https://github.com/cursor/plugins/tree/b87eb865a58305cf57ce461ee02dec56ce4166bd/pstack/skills) | architect、blast-radius 的反例用于研发判断。benchmark-checklist 用于度量和顺序效应。interrogate 用于复核证据。ketchup 改编为 catch-up。show-me-your-work 启发决策记录。 | [MIT](../skills/engineering-judgment/NOTICE.txt)，相关技能各带一份 |
| Lauren Tan [原则库](https://github.com/cursor/plugins/tree/ac52f05bf9c7b9f52c27d0955ce3b79f4ca5cd97/pstack/skills) | [24 条只读巡检原则及逐项来源](../skills/harness-engineering/references/routes.md) | [MIT](../skills/harness-engineering/NOTICE.txt) |

原始插件的自动分工、工单操作和发布流程不随这些改编启用。单独分发时保留技能目录内的全部许可与来源文件。

## 第三方工具

[Lark CLI 的技能](https://github.com/larksuite/cli/tree/c5fbf1a52df77d5cb9cac2b1501770b2fb9af7d2/skills)随工具选装，参考其 [MIT 许可](https://github.com/larksuite/cli/blob/c5fbf1a52df77d5cb9cac2b1501770b2fb9af7d2/LICENSE)。文档、表格与会议等按业务选择。主机内置工具和插件用所属宿主安装。项目桥接、账号、授权、工作区目录和设备级参数由当地环境提供。没有接入时，只核对已有材料。

## 他人的公开技能

在新设备按工作需要选装。下列目录可用于定位原版。`install --profile all` 只安装个人技能，不会还原其他设备对上游包的修改。

| 作者和目录 | 可选技能 |
| --- | --- |
| Matt Pocock [engineering](https://github.com/mattpocock/skills/tree/255351f0a1d3a3a1b6fcf87200c1110f5e8c5777/skills/engineering) | diagnosing-bugs、tdd、codebase-design、domain-modeling、pr、wizard、prototype、code-review、improve-codebase-architecture、to-spec、to-tickets |
| Matt Pocock [productivity](https://github.com/mattpocock/skills/tree/255351f0a1d3a3a1b6fcf87200c1110f5e8c5777/skills/productivity) | writing-for-agents、grilling、teach、to-questionnaire |
| Lauren Tan [pstack](https://github.com/cursor/plugins/tree/b87eb865a58305cf57ce461ee02dec56ce4166bd/pstack/skills) | technical-writing、unslop、bro、benchmark-checklist |

使用同名技能前核实实际路径，尤其是 tdd 和 teach。pr 的图示方法还注明了 Dex Horthy 的 [show-me](https://github.com/humanlayer/skills/tree/main/plugins/show-me)。原型用于试探代码结构或界面时选 prototype，比较材质在实际镜头中的表现时选 ta-prototype。测软件吞吐时可用 benchmark-checklist，比较同等画质下的渲染开销时选 ta-benchmark。

对已有项目先检查本地规则。规格、任务拆解、缺陷流转、并行实施、提交顺序和审查工作树范围经常随项目改变。读取上游说明不会自动获得委派或外发权限。

以上提交是可复核的对照版本。选装时从原始仓库取得完整目录并核对许可证、同级引用与调用策略。在设备上另记实际版本、来源路径和本地差异。升级前同时对比已知原版、本地版和候选新版，检查附属模板与脚本。保留有价值的差异，已被上游覆盖的改编可在复验后退出。
