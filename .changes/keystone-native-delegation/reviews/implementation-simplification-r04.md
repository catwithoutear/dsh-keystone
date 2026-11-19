---
artifact: review-round
status: draft
tags: [review]
description: "caller服务查找与公开事件观察的必要性审阅"
---
# implementation-simplification Review Round 4

## Decision

`READY_WITH_NOTES`。本轮普通只读机会审阅完成：未确认本次 delta 的阻塞缺陷，也没有找到能在相同不变量下减少实质复杂度的额外删减。保留调用者 Context 查找、Workflow 的 retained-composition 专用 selector、共享 Team 的独立语义，以及由 Host Runtime 持有并精确配对 run.id 的 global observation。

这是本次 caller scope 修复的有界结论；不重审旧 O-01/D1/D2/D3，不代表整个实现不可再简化，也不代表这份修复已经安装、真实派发或通过模型/Electron 验证。以下原始判断独立于其他审阅者报告形成，未读取本轮 deep 报告来寻找预期问题。

## Findings

| ID | Severity | Resolution |
|---|---|---|
| 本轮新增缺陷/安全简化机会 | 无确认项 | `VERIFIED_KEEP`：下列关键块的更短候选会丢失调用者权威缺失、共享 Team 或原 holder 观察生命周期中的至少一项；保留当前最小公开适配。 |

`NO_SAFE_SIMPLIFICATION` 未作为全实现结论使用；运行环境的未验证项明确保留在后文。

## Scope Packet

Timeline：`tree-9987b71b43c423dd`；tasks=`workflow-profile-scope,usage-feedback`；Team=`task-22`；独立审阅者=`agent-7`。`edit_authorized=false` / `requested_mode=opportunities`，ordinary review，未启动 formal review-run。

实测 root/cwd：`/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`；branch=`fix/caller-workflow-context`；显式 base=HEAD=`58fe351c641cfe035ea3565b2aabb6f4af232047`，因此本次没有 base..HEAD 的新增提交范围。纳入当前 worktree delta，固定 snapshot_digest=`sha256:9cc73ac899868c6ff8cb32f522e3ff547a855cd45016ed7f303814f0b46359d6`。

本次全部 10 个 target：三个 code/test 文件 [delegation](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js)、[delegation tests](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js)、[host fixture](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js)，以及 [design](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md)、[class design](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/03-class-design.md)、[research](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/research.md)、[CHANGELOG](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/CHANGELOG.md)、[architecture](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/architecture.md)、[usage](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/usage.md)、[verification](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/verification.md)。实际完整 git diff 与 source-read 交叉核对了这些文件的所有本次变更，不仅查看自定义 helper 名称。其他索引/任务/Timeline 文件和旧追踪设计的本地变动不在本任务语义范围，不编辑它们。

读后唯一写入为本报告；frontmatter description 保留，未修改产品、配置、profile、Team 模式、设计或 Keystone 阶段。沿用已加载 simplify、multi-lens-review、review-packet-gate、workflow-control、dsh-doc 及已实际读取的 minimal-implementation reference；没有新建调度器、缓存、注册表或依赖。

固定不变量：caller 明确缺失的能力不借用另一 Host 实现；Workflow 按该 Agent 真实保留的 preset revision 读取，而非当前默认值、Session 声明或普通 Host realm 查找；Team 继续按 exact caller 的树与已选 mode 使用共享服务；不访问 protected Service.ctx；跨 realm 的观察不成为启动/身份授权；只持有返回的原 run，原 record.team 固定原服务/parent；scope 变动、dispose、移交或关闭不能把原 holder 切换到新 engine/board；每条路径最终精确释放监听和 guard，旧停止/未知/工程验收边界不缩减。

## Unit Inventory

| Unit | Purpose | Necessity / disposition | EvidenceRef |
|---|---|---|---|
| [service(name,parent) 的显式 ctx 判定](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L13) | caller ctx 为权威；仅无 ctx 属性的旧 Agent 回到 Host | essential / keep | C-1 |
| [service 的 public get / direct 属性返回](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L17) | 复用现有公开 Context lookup；保持旧 fixture/SDK 调用形状 | essential / keep；薄适配不扩接口 | C-1 |
| [workflowEngine 的 composedPreset 判定](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L20) | 区分绑定的隔离 composition 与无绑定直接 Context | essential / keep | C-2 |
| [serviceFor 返回/缺方法时 undefined](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L23) | 绑定缺失是权威缺失，不经 ?? 借 Host | essential / keep | C-2 |
| [workflowEngine 的未绑定/旧 SDK fallback](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L29) | 保留直接 caller 能力与真正无 ctx 兼容 | essential / keep | C-1/2 |
| [capabilities 的 Workflow 与 Team 两条路径](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L32) | capability 与最终调用使用同一服务规则；Team 仍检查 isEnabled(parent) | essential / keep | C-3 |
| [prepareTeam 的 caller 查找与 record.team 捕获](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L57) | 创建、后续 CAS/收尾都用原 exact caller 和 board | essential / keep | C-3/6 |
| [startWorkflow 内再次取 engine 与 start 前 ensure](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L194) | 异步准备后按当前可用能力接纳，随后只保留实际 run | essential / keep | C-4 |
| [Host on 的 global:true](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L198) | 用公开观察能力跨 realm 接收该 run 通知 | essential / keep | C-5 |
| [receive 的早到 queue、run.id 过滤与 publish](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L179) | global 后噪声不配对；真实 child 仍核对 parent/cwd | essential unchanged consumer / keep | C-5 |
| [activation.dispose 的 run/publication/off/guard finally](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L224) | 原 holder 拥有持续观察并最终清理，不跟随 caller scope 提前结束 | essential unchanged consumer / keep | C-6 |
| [fixture listenerOwners、on/off、emit](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L24) | 表达普通 realm 过滤与 global 跨域，off 同时删除两处索引 | essential test seam / keep | C-7 |
| [fixture workflowService(context) / control.context / context.emit](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L158) | 同一原脚本执行逻辑可观察其实际 engine/realm | essential / keep | C-7 |
| [fixture teamService(tasks,calls) 及各五个方法](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L203) | 复用真实形状的 isEnabled/list/get/create/update，分开 board 和调用者日志 | essential / keep | C-7 |
| [fixture context/default shadows/dispose](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L238) | 明确 caller 缺失不继承旧 Host 能力，只移除自身 listeners | essential / keep | C-7 |
| [fixture bindings WeakMap / bindPreset / composedPreset / serviceFor](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L252) | 区分普通 ctx 与 retained composition，模拟绑定更换而不造生产缓存 | essential / keep | C-2/7 |
| [test 559](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L559) | Host/普通 Agent ctx 均无 Workflow，retained engine 可用；共享 Team true；foreign run 忽略、普通 Host listener 不收、结果到 SQLite | essential / keep | C-2/3/5/7 |
| [test 589](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L589) | 无绑定直接 caller engine/board 优先于 Host；caller dispose 后 close 仍清原 run/board | essential / keep | C-1/3/6/7 |
| [test 611 的三个参数 case](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L611) | bound-disabled / direct-missing / bound-old-api 各自不借 Host，准确 fallback spawn | essential / keep；三个分支均读取并执行 | C-1/2/7 |
| [test 634](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L634) | 旧 Agent 无 ctx、直接 caller 无 preset API 两种兼容都保持 | essential / keep | C-1/2/7 |
| [test 653](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L653) | 双 retained engines/boards 同时运行，移交与绑定互换后仍各自完成原责任 | essential / keep | C-3/6/7 |
| [test 695](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L695) | caller scope dispose 后迟到发布/取消不丢 listener/原 run，不重复执行 | essential / keep | C-5/6/7 |
| [七份设计/研究/产品文档的所有 changed blocks](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L80) | 说明实际失败原因、公开边界、旧实装/新源码验证差别 | essential / keep | C-8；读取范围见 metadata |

## Capability Comparison Evidence

### C-1 — caller Context 与“无 ctx”兼容不能用真值合并

所需操作是“从 exact caller 的公开 Context 查服务；没有这个旧 SDK 属性才按旧 Host 路径”。当前 Agent.ctx 是公开只读扩展，实际读了 [runtime-types](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent/src/runtime-types.ts#L190>)，不是借用 protected Service.ctx。

最短候选 `parent?.ctx || this.ctx` 在 caller 明确给出 null/undefined 时会借 Host；`parent.ctx?.get(name) ?? host.get(name)` 更会把合法缺失改成另一能力。当前 `'ctx' in parent` 保留了属性存在与值缺失的区别，也允许原型上的公开 getter；两分支都以实际 context 作 get 的 receiver，未提取函数丢 this。对不具备 get 的旧 Context 形状保留直接属性读取，无需新 registry 或异常探测。

本轮额外实际调用 selector，检查无 ctx 对象走 Host、有 ctx 属性但值为 undefined/null/空对象不借 Host、继承的公开 get 正常工作。该比较证明不能仅因条件长就改为常见的 ??/|| 一行。

### C-2 — Workflow 的 composition selector 不是普通 lookup 的重复包装

选择的公开 family 是 agentPresets.composedPreset + serviceFor。Inspect 的 composedPreset 接收 live Agent Context，serviceFor 返回该 Agent 隔离 preset group 内的服务或 undefined；它不是“查询所有可见服务”。当前 [registry README](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-preset-registry/README.md#L58>) 明确说普通 Agent.ctx 仍可能选择 Host realm。[registry 实现](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-preset-registry/src/index.ts#L332>) 从 exact generationFor(agent.ctx).mount 取服务，[mount 细节](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-preset-registry/src/mount.ts#L98>) 只返回该 mount fiber 子树拥有的实现。产品调用公开 serviceFor；读取这些内部实现只是校验其语义，产品没有反射内部 store。

完整结果有三种：已绑定并有 engine、已绑定但没有 engine、无绑定且直接 Context 有 engine。候选只 `parent.ctx.get('workflowEngine')` 会漏隔离能力；候选总是 serviceFor 会漏无绑定能力；候选 `serviceFor(...) ?? directHost` 会把绑定禁用变为启用。必须先判断可观测 binding，再保留返回 undefined 的权威性。已知绑定却缺 serviceFor 方法也保持不可用，不能静默借旧 Host。

更换为当前默认 preset、presetForSession 的声明 ID 或 inspectCompositions 的枚举再自己找实例，都不能保持 exact retained revision；前者可能已更新，后者只是元数据且没有 engine 实例。现有两步公开查询是比新增缓存、私有 mount 读取或重选 preset 更小的实现。workflowEngine 独立方法也比把 name===workflowEngine 分支塞入所有服务的万能 helper 更准确地表达不同语义，没有引入新的可配置 selector 架构。

### C-3 — Team 是另一种结果组合，不能统一套 serviceFor

Team 输入是 exact caller，输出是其子代理树根所选的共享 board/mode。实际 [TeamService.isEnabled](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/index.ts#L94>) 调用 rootOf(caller) 再取 root.session 的 enabled。它不是 preset-owned 服务，serviceFor 的枚举范围可能完全没有它。

最强“统一复用”候选是全部服务都经 preset selector。这会使第一个新测试的 `{workflow:true,team:true}` 变为 Team false：该 retained composition 只有 Workflow，而 caller 普通 Context 合法共享 Host Team。反向全部使用 Host 又会把直接 caller 的另一个 board 与 exact parent 关系弄错。当前 service('agentTeams',parent) + isEnabled(parent) 是所需的最小公开组合，不改 Team 配置。

prepareTeam 使用同一查找规则；一旦 create 返回，就在现有 record.team 捕获 service/parent/task。后续 transitionTeam 解构这个原 tuple，不随 caller 更换 ctx/preset 重新选择 board。双 caller 测试交换绑定后，原两个 Team 任务仍分别由原 caller 完成。统一到“当前服务”反而会引入错误路由，不能为少保存一项引用而做这种简化。

### C-4 — start 的局部 engine 与 capability 检查服务不同时间点

capabilities/route 负责当前候选路线；真实 start 在 Team 准备的 await 后才发生，不能把之前的 Boolean 当活 engine。当前 startWorkflow 同步重新 selector→检查 start→建立 guard/listener→调用 engine.start；此段没有 await。返回 run 后所有结果/取消/清理都引用该 run，没有在 settle/close 按新 preset 再查。

把 engine 提升为按 parent 的长期缓存会增加失效/版本状态，也可能继续使用已改变的 caller 选择。把查找放到每次 dispose 前又会错用新 engine。当前一个局部常量与 start 前 ensure 正好对应接纳时刻和 holder 所有权；能力消失走既有同步未启动失败，不重试 Host/另一种形状。没有把 capability 提示等同于真实启动、完成或验收。

### C-5 — Host-owned global observation 与精确身份匹配各有必要

公开 [Cordis EventOptions.global](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/cordis/src/events.ts#L110>) 允许跨 context filter 观察；同文件 168–171 行实现 `hook.global || ...filter`。这正是所需“接收被隔离 composition 发出的 workflow/agent-start”，无需 private Service.ctx。

候选 `engine.ctx.on(...)` 即使在 JavaScript 运行时看似可取，仍依赖 [protected Service.ctx](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/cordis/src/service.ts#L45>)，Workflow 没有提供公开 event carrier；候选 parent.ctx.on 通常仍是 Host realm，且跟随 Agent scope 生命周期。Host 普通 on 不能跨过滤，现有第一个测试实际使它接收 0 次。公开 Host on(...,{global:true}) 是最小能表达该完整结果的选项。

global 观察不提供业务授权：receive 在有 run 后首先严格比较 info.id，启动前事件暂存到取得 run 再逐一配对；foreign-run 直接返回。匹配后仍需固定 seq/非空唯一 child，再由 [Runtime publish callback](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L198) 核对真实 parent/cwd、持久 link、绑定子权限。删除 run.id 或 child 验证不能当作简化；把 on 换成 once 则可能被另一个 run 的噪声提前消费。

### C-6 — 观察者必须活到原 holder 清理，不活到 caller scope 结束

Cordis 公开 Event service 声明 listener 自动随其 owning fiber 释放；Agent.ctx 的贡献在 Agent dispose 时 unwind。当前监听通过 Runtime 的 Host ctx 注册，既不会因 caller scope 提前消失而丢掉迟到 child，又在既有 activation.dispose 的 run.dispose/publication finally 中精确 off/guard.dispose。同步 start 失败仍走 catch 的 off/dispose；后续 link/publication 失败持有原 run 直到真实清理，不重选引擎。

当前 [PTC.start](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/index.ts#L157>) 捕获 runCtx/subagents/PTC 句柄，明确用于 engine unload 后 holder 继续操作；事件 closure 仍使用该 engine 的 emitWorkflowEvent。已读 [Workflow 公开实现的 emit 包装](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow/src/index.ts#L181>)，它枚举回调并隔离 listener 异常，而不替 Keystone 做 child 归属或停止证明。

候选让 caller-owned listener 自动退订、给所有运行共用一个新全局 Router、或 dispose 时查当前 binding 都更改所有权或增加框架。当前按 run 的局部 listener/disposer 是已有 Runtime owner 的小扩展；8 个测试中的 direct close、双 caller 移交/换 binding、迟到发布后 cancel 都检查原 run/board 和最终零监听，不只检查 global 参数出现。

### C-7 — fixture 扩展的必要性与局限

fixture 原来所有 emit 都广播，不能发现这个实际 realm 症状。新增 listenerOwners 区分 owner context 和 global，只用最小相等过滤；这不是整个 Cordis filter/Loader 的复刻。on 返回的 off 同时删 owners 与 listeners；context.dispose 只删自身拥有的注册，使 Host-owned listener 继续活着。

workflowService(context) 复用一个固定脚本模型替身并标明发布 Context，teamService(tasks,calls) 复用同一套 CAS 形状并分离 board。这些工厂减少测试复制，不是产品框架。context 缺失能力用自有 undefined shadow，避免 Object.create(ctx) 偷借 Host；bindPreset 的 WeakMap 只模拟 exact binding，不写真实配置。不同测试分别需要直接 Context 与 retained engine Context，因此不能合成一张只看服务名的 map，否则正好隐藏本次错误。

八项含三种参数化缺失的每个 case 都已读取/执行。测试同时观察 capability、engine identity、child/run link、Team owner/caller、工程 submitted/interrupted 与 listener/guard 清理，拒绝“方法调用成功即可”。但 realm、native/模型仍是受控替身，不能以此声称真实 profile/preset Loader 完整矩阵通过。

### C-8 — 文档/实装反馈必须保留时间与证据差别

七份文档的实际本次差分都与上述代码对齐：retained composition 与 shared Team 区分、protected ctx 禁用、global 仅观察、原 holder 生命周期。研究保留原红测和后来修复后的 8/90 测试，未用绿测抹掉最初失败。

[初次安装记录](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/profile-install-58fe351.json#L1) 是 lead 记录的旧 merged commit 58fe351 application=applied、安装字节一致和实际 workflow=false/team=true。它证明旧版本加载与症状，不证明当前 r04 worktree 修复已经安装。新 verification 单独写明修复后 profile 复验另记，未把 388 项或 28 成员打包当作真实 managed child/模型/HTTP/Electron 执行。没有必要为了缩短文档删除这些证据层级。

## Validation / Coverage

本审阅实际执行：

```text
pwd
git rev-parse HEAD
git branch --show-current
git status --short
git diff --stat
git diff --unified=4 -- src/delegation.js test/host-fixtures.js test/delegation.test.js
git diff --unified=3 -- .changes/keystone-native-delegation/design.md .changes/keystone-native-delegation/implementation-design/03-class-design.md .changes/keystone-native-delegation/research.md CHANGELOG.md docs/architecture.md docs/usage.md docs/verification.md
node --test --test-reporter=spec --test-name-pattern='caller scope:' test/delegation.test.js
```

新增 8/8 tests pass，0 fail/cancelled/skipped/todo，3377.741623 ms，exit 0。额外 `node --input-type=module` 直接调用实际 DelegationCoordinator selector 的纯对象断言输出均 true：旧无 ctx Host 兼容、显式 ctx 缺失不回退、继承 public get、已绑定 Workflow 缺失权威、共享 Team 不受 preset-only 过滤。该补充只验证 selector，不冒充真实 scope/preset 加载。

主代理 [unit-r04](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/unit-r04.json#L1) 已读：静态 18 模块 exit0、生成物 check exit0、388/388 tests pass/0失败取消跳过（26384.665346 ms）、28 成员 pack dry-run 与 diff check exit0。这些为上游执行记录，未冒充本审阅再次执行。作者研究中的红测与相关 90 项是作者记录，不是我重跑或真实安装证据。

| Dimension | 本轮适用与实际比较 | Coverage / limit |
|---|---|---|
| 行为/正确性 | caller binding、缺失、Workflow/Team 区别、8 个最终消费者 case | checked；无新增阻塞发现 |
| 兼容/迁移 | 旧无 ctx、直接 caller 无 preset API、已知 binding 缺 serviceFor | checked 当前合同/fixture；不宣称所有旧 SDK 组合 |
| 数据完整性/持久化 | 原 run/child/Team 不串，仍在真实 SQLite 提交待验收 | checked delta consumer；数据库模型无变，不重做旧全库审阅 |
| 并发/生命周期 | 绑定互换、移交、scope dispose、迟发布/cancel、close 原 holder | checked；真实 Loader/HMR 矩阵未执行 |
| 安全/信任 | 缺失不借 Host、只公开 selector/global、真实 parent/cwd 验证不缩减 | checked；global 是观察而非准入 |
| 性能/规模 | 两次按需 selector、按 run 局部 listener、foreign run 常数判定，无新 cache/router | checked shape；未做高并发基准 |
| 观测/运维 | 原 applied/false-true 症状与新修复分层，缺能力沿 spawn 原因 | checked；当前修复实装/live 复验另行 |
| 文档/测试/合同 | 全 7 份文档 changed blocks 与源码/8测试/SDK比较 | checked；不把工具可见性当实际运行 |
| 公开能力复用/必要性 | Context get、preset composed/serviceFor、Team isEnabled、Cordis global | C-1～8；没有可保所有不变量的更短替代 |
| 惯例/API/命名/维护性 | 小 selector 专用于 Workflow，Team 不泛化，fixture 两工厂复用 | checked；不引新依赖/持久模型 |
| UI/Slot/渲染 | 本 delta 无客户端/Slot 实现 | N/A 实现内容；Electron/视觉仍未验证 |

simplify 八维均有落点：ordered ladder/shared owner 为 C-1/2/3/6；操作级能力为 C-1～6；shape/ownership/lifetime 为 C-2/3/4/6；控制流为 C-1/2/4/5；命名/API 为 C-2/3；重复与局部模式为 C-2/6/7；错误/观测为 C-4/5/8；测试可读性为 C-7/8。没有以函数尺寸、hash 或绿测推导某维不适用。

Residual gaps：本修复的真实 profile 安装后 capability/managed-child 复验、模型输出质量、HTTP/Electron、完整历史宿主/Loader HMR 矩阵和规模性能不在本轮已验证事实内。fixture 的 context 相等过滤只是 Cordis 真实 filter 的近似；SDK 源码核对提高接口证据强度，仍不等于实际运行矩阵。无 preset introspection 的旧 SDK 路径仅承诺读取其可见 caller Context，不能据缺 API 猜测一个不可观测 retained binding。旧 O-01/D1-D3 组合证据沿用，不由本轮再给新全范围通过承诺。

## Source Navigation / Metadata

固定 snapshot 命令：

```text
node /home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs source-inventory --code-root /home/scutech-yyh/WORKSPACE/harness/dsh-keystone --snapshot .changes/keystone-native-delegation/reviews/materials/implementation-r04-source.json --json
node /home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs source-read --code-root /home/scutech-yyh/WORKSPACE/harness/dsh-keystone --snapshot .changes/keystone-native-delegation/reviews/materials/implementation-r04-source.json --path <relative-path> --start <N> --end <M> --json
```

下表 metadata 来自实际 helper stdout；whole-file sha256 的共同前缀为 `sha256:`，共同 snapshot_digest 为 `sha256:9cc73ac899868c6ff8cb32f522e3ff547a855cd45016ed7f303814f0b46359d6`。identity 不等于语义通过。

| File | 实际 source-read 范围 | Whole-file sha256 |
|---|---|---|
| [delegation](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js) | 1–83；168–243；89–135 | b96a3971104919f1d53c1377e363bb4214ee6bc9878b3c586b4aadc87ee01f1a |
| [delegation tests](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js) | 568–732；559–567；611–694；695–722 | 5a4fc902398bf9734b983ead4607dff8513da6dc65c3c60ed1a504c0e7bcbf31 |
| [host fixture](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js) | 17–63；154–265；203–260 | b949903178dae73f70f5cf658e3a4032f7c3e97a20e9ac0ed75768567c589eb0 |
| [design](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md) | 79–96 | 67c05c6adde48800cc2f504a9700712ad7686ef1c262c45675e4aa87f96601ec |
| [class design](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/03-class-design.md) | 15–33 | d427fb45723c97afd3026eddec447cfeeeee58d680ab45c1b46f98f545f0d8f8 |
| [research](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/research.md) | 35–65（完整材料返回续读一次） | 3ddda4d592579418f49edfb36ab3bf3fb3a71d1d423cffc86e203824390d8b72 |
| [CHANGELOG](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/CHANGELOG.md) | 10–20 | 6b151c9cfbb638b568091f66cd4f5f2c4240c9575dd69e62e0d627172814a325 |
| [architecture](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/architecture.md) | 33–38 | 04449dd8031fff4611d4cb7ea19b81bb76734947232ab5c823a0d546665f7227 |
| [usage](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/usage.md) | 104–110 | 0c9f3685fa6b52ac0c32451d5b36091aa76c50e6a52a3ab71922de9d2c10cb70 |
| [verification](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/verification.md) | 6–29 | f18065e81582fda86a8693269e3170d1ad8555945e148354c3ca73217c6781fc |
| [initial profile evidence](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/profile-install-58fe351.json) | 1–40 | a01654476bf648842bde4090590db6b2137322ee87b91a8b287a8cbc9d1cad25 |
| [Runtime consumer](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js) | 195–205 | 7c4810081b44592c9cbb9e129673f6e00a1ee5abc1402699d9ae0bbaa229f3b5 |
| [Host entry context](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/index.js) | 31–40 | 993a14e1531d0cbdc69b8c1ef78a2ffb3da60a4b2ca8a9f50d88b95c39e345c7 |

### SDK / Inspect（不属于本 snapshot 的身份断言）

先 cordis_inspect_list，再按 manifest 调用 Host Service.listService 的 agentPresets 精确合同，核对 composedPreset/serviceFor 输入与可选结果。通过已验证 ASAR Electron runtime 从当前 DSH 安装 anchor resolve agent-preset-registry、Cordis 与 Agent 包，仅作只读定位，没有操作 profile。

实际 read 的 SDK 资料：

- [Agent runtime-types](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent/src/runtime-types.ts#L188>) 188–207：公开 Agent.ctx 的 scope 生命周期。
- [Preset registry README](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-preset-registry/README.md#L47>) 47–68；[registry implementation](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-preset-registry/src/index.ts#L320>) 320–344；[mount implementation](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-preset-registry/src/mount.ts#L91>) 91–115：普通 Host realm、retained generation、preset-owned 选择。
- [Cordis Event](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/cordis/src/events.ts#L104>) 104–180：公开 global、owning fiber 和 filter；[Cordis Service](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/cordis/src/service.ts#L36>) 36–55：ctx protected。
- [Team](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/index.ts#L89>) 89–98：exact caller→root→mode。
- [PTC start](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/index.ts#L117>) 117–179：捕获服务与原 holder；[Workflow emit](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow/src/index.ts#L174>) 174–202：公开事件发布中的 listener 容错。

这些 SDK 源码没有被暗中纳入 worktree snapshot，也不提供其他 SDK 发行版的逐字身份或实机执行证明。

## Original Material Receipts / Final Source Check

下方由 helper 最后一次真实 source-read 输出自动保存，保留 metadata 与 lines；checkSourceEvidence 核对整个 snapshot corpus 和这些切片。没有把 check 的 identity 结果当语义或正式 gate。

额外 material 切片的完整 metadata/lines 如下（其他初次读取范围见上表）：

```json
[{"format":"review-source-read","snapshot_digest":"sha256:9cc73ac899868c6ff8cb32f522e3ff547a855cd45016ed7f303814f0b46359d6","path":"src/delegation.js","sha256":"sha256:b96a3971104919f1d53c1377e363bb4214ee6bc9878b3c586b4aadc87ee01f1a","start_line":13,"end_line":30,"lines":[{"number":13,"text":"  service(name, parent) {"},{"number":14,"text":"    // An explicit caller context is authoritative, including missing services."},{"number":15,"text":"    // Only older Agents without ctx use the plugin's Host context."},{"number":16,"text":"    const context = parent && 'ctx' in parent ? parent.ctx : this.ctx;"},{"number":17,"text":"    return typeof context?.get === 'function' ? context.get(name) : context?.[name];"},{"number":18,"text":"  }"},{"number":19,"text":""},{"number":20,"text":"  workflowEngine(parent) {"},{"number":21,"text":"    if (parent?.ctx) {"},{"number":22,"text":"      const presets = this.service('agentPresets', parent);"},{"number":23,"text":"      if (typeof presets?.composedPreset === 'function' && presets.composedPreset(parent.ctx) !== undefined) {"},{"number":24,"text":"        // Ordinary Agent.ctx lookup may still select the Host isolation realm."},{"number":25,"text":"        // Missing retained-composition capability must not borrow a Host engine."},{"number":26,"text":"        return typeof presets.serviceFor === 'function' ? presets.serviceFor(parent, 'workflowEngine') : undefined;"},{"number":27,"text":"      }"},{"number":28,"text":"    }"},{"number":29,"text":"    return this.service('workflowEngine', parent);"},{"number":30,"text":"  }"}]},{"format":"review-source-read","snapshot_digest":"sha256:9cc73ac899868c6ff8cb32f522e3ff547a855cd45016ed7f303814f0b46359d6","path":"src/delegation.js","sha256":"sha256:b96a3971104919f1d53c1377e363bb4214ee6bc9878b3c586b4aadc87ee01f1a","start_line":32,"end_line":37,"lines":[{"number":32,"text":"  capabilities(parent) {"},{"number":33,"text":"    const team = this.service('agentTeams', parent);"},{"number":34,"text":"    return {"},{"number":35,"text":"      workflow: typeof this.workflowEngine(parent)?.start === 'function' && typeof this.ctx.on === 'function',"},{"number":36,"text":"      team: Boolean(parent && team && ['isEnabled', 'createTask', 'getTask', 'listTasks', 'updateTask']"},{"number":37,"text":"        .every(key => typeof team[key] === 'function') && team.isEnabled(parent)),"}]},{"format":"review-source-read","snapshot_digest":"sha256:9cc73ac899868c6ff8cb32f522e3ff547a855cd45016ed7f303814f0b46359d6","path":"src/delegation.js","sha256":"sha256:b96a3971104919f1d53c1377e363bb4214ee6bc9878b3c586b4aadc87ee01f1a","start_line":179,"end_line":206,"lines":[{"number":179,"text":"    const receive = (info, child) => {"},{"number":180,"text":"      if (!run) { queued.push([info, child]); return; }"},{"number":181,"text":"      if (info.id !== run.id) return;"},{"number":182,"text":"      publication = publication.then(async () => {"},{"number":183,"text":"        ensure(child.seq === 1 && child.childId && (!seenChild || seenChild === child.childId),"},{"number":184,"text":"          'RUNTIME_UNCONFIRMED', 'Workflow 发布了不符合固定单专家合同的身份。');"},{"number":185,"text":"        if (seenChild) return;"},{"number":186,"text":"        seenChild = child.childId;"},{"number":187,"text":"        readyResolve(await publish(child.childId));"},{"number":188,"text":"      }).catch(cause => {"},{"number":189,"text":"        publicationError = cause;"},{"number":190,"text":"        readyReject(cause);"},{"number":191,"text":"        run.cancel('Keystone publication could not be verified');"},{"number":192,"text":"      });"},{"number":193,"text":"    };"},{"number":194,"text":"    try {"},{"number":195,"text":"      const engine = this.workflowEngine(parent);"},{"number":196,"text":"      ensure(typeof engine?.start === 'function', 'PROVIDER_UNAVAILABLE', '调用者的 Workflow 能力已经不可用。');"},{"number":197,"text":"      guard = this.workflowGuard(record, parent);"},{"number":198,"text":"      // Runtime owns this observation through holder disposal, even if the"},{"number":199,"text":"      // Agent scope goes away. Public global observation crosses realm filters;"},{"number":200,"text":"      // only this exact returned run.id can establish a child binding."},{"number":201,"text":"      off = this.ctx.on('workflow/agent-start', receive, { global: true });"},{"number":202,"text":"      run = engine.start({"},{"number":203,"text":"        script: SCRIPT, meta: { name: 'keystone-task', description: '执行一个已预约的 Keystone 专家任务' },"},{"number":204,"text":"        args: { prompt, label: `Keystone ${record.attempt.taskId}` },"},{"number":205,"text":"        parent, signal: record.controller.signal, subagentProvider: guard.name, maxTotalAgents: 1,"},{"number":206,"text":"      });"}]},{"format":"review-source-read","snapshot_digest":"sha256:9cc73ac899868c6ff8cb32f522e3ff547a855cd45016ed7f303814f0b46359d6","path":"src/delegation.js","sha256":"sha256:b96a3971104919f1d53c1377e363bb4214ee6bc9878b3c586b4aadc87ee01f1a","start_line":224,"end_line":230,"lines":[{"number":224,"text":"    let disposal;"},{"number":225,"text":"    const activation = { ready, result, workflow: true,"},{"number":226,"text":"      dispose() {"},{"number":227,"text":"        disposal ??= Promise.resolve().then(() => run.dispose()).finally(async () => {"},{"number":228,"text":"          try { await publication; } finally { off(); guard.dispose(); }"},{"number":229,"text":"        });"},{"number":230,"text":"        return disposal;"}]}]
```

原始核验返回：

```json
{"status":"ok","snapshot_digest":"sha256:9cc73ac899868c6ff8cb32f522e3ff547a855cd45016ed7f303814f0b46359d6","source_identity_verified":true,"semantics_verified":false,"gaps":[]}
```

只写本报告，保持原 description 与索引；完成后停止本轮源码/快照读取并按 get/complete 交还 lead。
