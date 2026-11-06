---
artifact: review-round
status: reviewed
tags: [review]
description: "恢复后完整代码复核及行为保持简化结论"
---
# Release Code Review Round 2

## Decision

recovery-reviewer 非作者只读结论：**READY_WITH_NOTES**，r04 代码限定范围无未处置阻塞。真实安装、GUI 及原生 LLM 现场证据另由分片004取得，不将该结论扩大为产品视觉验收。其后现场模型工具空占位修正的 patch 单列后继记录；不覆盖此轮历史。

## Identity and Coverage

全本任务的新建源码（main 无既有提交）、Host/Core/Client、测试、manifest/patch/locale/icon/check；没有将空 git diff 当空任务。最终 [r04](materials/release-code-source-r04.json) digest `8fde76a3c439bc7580523792d15b57717ccadf610ad387be6d204fd2a2891f0f`：inventory/source-check status=ok、identity=true、gaps=[]。helper semantics=false 是身份工具的固定保证范围，语义来自实际源码和反例。r02/r03 的 SOURCE_CHANGED 保留，不伪造冻结期间未变化。

## Findings Closed

- Host P1/P2/P3/N1 与 result 拒绝清理、原 parent drain、普通 root fork、provider 移除后的既有操作均有生产调用点与反例。
- C1 旧 Task/Attempt/未提交/旧 iteration 成果不可充当当前报告结果；C2 包含无 Task 的当前非终结共享阶段，旧 checkpoint 拒绝；C3 显式共享终结标志保留默认 delivery 门槛；C4 模板与真实已验收 Task DAG 去重；C5 命名 milestone 定向失效。
- R1 停止/核对的接纳事实与原回执同事务，原 key 不重复效果；接纳后、效果前切断只证明保存意图，新 key 才明确重试效果。R2 成功回执先于新目标/Git 观察；首次移交在 await 后重验 exact root/cwd，消失/同ID替换不写 revision。
- U1 unknown/cancelling 及缺席启动 provider 时已有 stop/reconcile 可用；U2 明确重基更新候选和自动目标版本、保留手写字段，拒绝冲突/旧 checkpoint 改绑。
- SQLite history 和 requests 两处 RAISE(ROLLBACK) 注入均保原异常且无事实/审计/回执半状态。

## Ten Review Families

| Family | Evidence and disposition |
|---|---|
| 行为/正确性 | C1–C5、U1/U2、R1/R2 最终消费者与实际反例；resolved |
| 兼容/迁移 | 精确 DSH 0.2.2-alpha.2 API；Node24实际；schema1重开/高版本拒绝；无已发布迁移目标 |
| 数据/持久 | 当前授权先于回执，稳定意图/CAS/追加审计同事务，wx+SHA输出不覆盖，晚结果归旧Attempt |
| 并发/生命周期 | admission/launch/operation owner、stop/dispose/drain、旧epoch双快照、后代pendingInput保责任 |
| 信任/安全 | user命令来源、exact根、原工程/child绑定、跨Story拒绝、移交await复检 |
| 性能/规模 | 有界目录/上下文/工具输出；原40Task反例>1500ms，最终完整建链验收501ms；不声称任意规模吞吐 |
| 运维/可观察 | unknown/候选/终结分开，typed error，失败清理不关库，备份/禁用保数据 |
| 文档/测试 | 完整115/115与r04文本变更后5/5；纯Client数据不模拟React/DOM；现场未验证分开记 |
| 公开复用/必要性 | native activation/dispose/drain/observe、SQLite/fs/crypto/Git直接复用，无新driver/第二数据源 |
| 维护/项目惯例 | run schema单owner，acceptRun只同步接纳；单次validationPass不跨操作，保持单业务权威 |

## Simplification Comparisons

已采用两处标准库 findLast：Git 最新适用 integration 与 Service 最新 task Attempt；回调仅依赖 item，不依赖 index/array，Node最低声明支持，语义相同、少一中间数组。工具最终文本只序列化一次。

保留 admissions/launches/operations：分别拥有启动前 controller、整个异步启动、全部已接纳 Service 操作，不能用一个集合证明相同关闭顺序。保留 cancelPromise：避免多次释放且让 settle 等确切句柄。保留 candidate/terminal 分支及输出 wx+SHA：候选保存不证明运行结束，旧文件不能被后续观察覆盖。validationPass 只在同一同步检查内复用完整成功证明，不替换输入/产物/检查/issue守卫。不新增通用调度器/依赖/状态源。

## Verification and Limits

独立完整 check + 115/115 exit0；最终文案/notice 后 check + Client data 5/5。另有非既有测试：真实 Service 失败 Attempt 重试、旧轮次拒绝、后代待输入、exact dispose gate、原回执目标/Git漂移、移交 await、额外 U2 变体，以及 requests 写入阶段自动 rollback。所有执行均由 reviewer 采集；本成员工程写入为零。

Host 原生模型边界仍为受控替身；SQLite/Git/Service/产物路径真实。Client 只读 Inspect 曾超时；本轮未安装 profile、未驱动真实浏览器或 native LLM。后续安装四席位和真实任务事实不得回填为本轮当时已经验证。
