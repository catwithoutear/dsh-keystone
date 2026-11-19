---
artifact: tasks-index
status: draft
tags: [implementation]
description: "Tasks index."
---
# Tasks

## Responsibility

This directory indexes tasks child documents.

## Child Index

| path | artifact | status | order | description |
|---|---|---|---|---|
| `slice-001-orchestration-integration.md` | task-slice | draft | 001 | 实现并验证原生 Workflow、Team 和精确尝试责任映射 |
| `slice-002-caller-scope-feedback-fix.md` | task-slice | draft | 002 | 由真实profile使用反馈闭环会话Workflow隔离范围 |
| `slice-003-live-managed-model-e2e.md` | task-slice | draft | 003 | 真实受管Workflow Team与模型端到端验证，不改产品代码 |

## Coordinator r05 acceptance

lead已实读[深审](../reviews/implementation-deep-r05.md)主报告1–130与[简化](../reviews/implementation-simplification-r05.md)1–170，逐单元/风险family/实际更小候选/SDK必填与可选调用及独立反例均核对。两者普通完整本轮delta均READY_WITH_NOTES；当前一行生产默认值及严格夹具/正反回归VERIFIED_KEEP，无重要未解决代码项。全量390/390与所有源码门禁0，根因及缺口保留原始证据。root抽取19份实际read receipts重新source-check，digest c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4、identity=true/gaps=[]，semantics=false不代替上述语义判断。

结论仅放行按已授权正常PR合并及管理器实装验证。原真实d973f52b仍unknown，issue-f176d450不关闭；未安装、未重核旧holder、未真实成功/取消复验，不推进原三Story。r05报告与7target源保留其审阅时状态，不随后续安装事实改写。测试发起分支test/managed-model-e2e因追加生产修复改名fix/workflow-passive-read-signal，cwd/源码不变；报告中的旧分支是当时事实。

## Host recovery checkpoint — 2026-11-19

### Goal

真实派发/模型产出/正常收尾与取消复验；无阻塞后才推进原三Story。整体E2E目前仍failed，不是已交付。Goal goal-82eeb9d4-f75c-4748-b644-d0096918670e，Timeline tree-360b57504c26abfd；用户重启后发继续时先get_goal并按新revision resume，恢复同一树，不新建重复工程/代理。

### Current State

code_root=state_root=cwd=/home/scutech-yyh/WORKSPACE/harness/dsh-keystone；无worktree/cwd切换。修复PR38经Node22/24 Verify SUCCESS后squash为main28684b87674673813330fd838a83a6d6f9b4ca9c。当前恢复资料分支docs/live-e2e-signal-install只改.changes；r05源/报告按286版本历史保留，勿为后续事实改写。运行归档仍0.7.6未发布，SHA7f5b8e1d10da56b74cf87ffe423188c51314e533075524b105d4f2c92af2091e，管理器application=applied，28成员源码/归档/安装hash全同。

原需求requirement-3884beff-9391-4728-b507-0e4f32930f17最新r47，design stage-af85bd1c-518f-4893-93b6-4c90b891dc31 active/content13，3Story planned/0执行，policy selected_stages/design+delivery不改，blocking issue-f176d450保留。验证工程requirement-342185ff-afc2-4c50-9579-46761f5ea639最新r27：task-acc8a9b5-1840-431b-9b15-9f0ef06fe6c1 submitted/review=null；attempt-d973f52b-2185-4dd6-9d7f-d64dc1e78c80 unknown/endedAt=null，旧runtimeEpoch2125185:1794967716284.125；Workflow27cf38a2-f863-44ae-a5cb-91b28e287c23、child c9eab411-6321-42f3-8e62-26e10f8792fc、Team28/agent8 completed仅协调。当前恢复test-report artifact-dc7d2714-0e80-4d7c-af37-0d5ec5f867c3；模型成果artifact-db8f304d-e835-4f79-855c-be47e525ca6e与父oracle11字段通过，尚未accepted。

### Changed Files / Evidence

生产仅runtime coldSnapshot默认读取signal一行；现有fixture必填signal、两新回归/queue转发。root390/390、独立92/92与13/13/close补充反例、静态18/生成物/28包/diff通过，来源见[unit-r05](../reviews/materials/unit-r05.json)及r05两独立报告。修复后[管理器原回执](../reviews/materials/profile-install-28684b8.json)、[28成员bytes](../reviews/materials/profile-bytes-28684b8.json)、[同进程恢复与精确停止](../reviews/materials/live-e2e-20261119-recovery-28684b8.json)保留；安装后原工程decision-b7602edf-aa6e-46aa-aba0-de4a1887024b登记了相同边界。

未改模型/Provider/默认配置、版本/依赖/SDK；未手改profile或HOME DB，未调用根树drain。既有未跟踪keystone_demo.html不处理。oracle、构建归档、PR正文与合并19receipt中间输入由lead保留在.cache作复验，raw receipt原文已在两报告，不重复第三份入库；本轮孤立红测临时目录已按核实绝对路径清理，既有其他临时目录不动。曾因root修改索引描述触发metadata mismatch，恢复与child原描述后validator0error；root新增EOF空行亦修正，旧unit-r01.log的一条已归属布局告警保留，不假称strict零警告。

### Open Risks / User Action

实装后一次reconcile intent live-e2e-after-28684b8-reconcile-old-holder回r23只是接纳；后查r24事件明确同一Host内失去activation不能证明停止。一次精确cancel intent live-e2e-after-28684b8-stop-exact-old-unknown回r25亦只是意图；后查r26事件明确SDK只有整树停止，已请求精确child中断但实际结束未证实，保unknown。当前SDK公开interrupt fire-and-return保留activation/后代，缺drainChildren；不能为清一个未知调用仍继续主会话的drainDescendants。

需真实用户完整退出并重启DSH宿主后回同会话继续；仅刷新页面无效。不由agent杀宿主、改epoch或清记录。尚缺安装后的新正常成功与独立取消自然收尾。原需求检查点必须真实用户命令，条件授权不伪造commandId。没有重启/同epoch时只保持blocked，不反复发送已有reconcile/cancel意图或重新安装；Goal整体不要虚报完成。

### Next Step

用户重启并发继续后，恢复Goal/Timeline；先query最新工程/attempt/trace，以新观察意图仅核对同一旧attempt，验证实际终态/输出/当前提交/零未知及Team来源，再review_task。当前task criterion IDs：873c74b1-8361-46d1-8e0d-f0ce71aac49c、00269b28-f38f-40ae-98e3-c12243c2aeb2、ab066720-8c9d-4ebb-a8e5-69257280dac0。若冷核对仍不充分继续诚实unknown，不盲新派发；确认结束后再创建新nonce独立成功Task验证修复后的holder收尾，再独立只读Task ready后精确cancel并确认真实结束。仅两真实路径及当前合同证据齐全才能关闭issue、恢复原design/content13当前artifact与verification检查、report/advance形成真正用户检查点；不可替用户确认。

## Post-restart verification — 2026-11-19

用户完整重启后，旧Host不存在、实际新epoch为2135447:1795085735232.293；GUI地址随用户重启变为35317端口，非agent另起服务。Goal已按真实继续请求恢复，cwd不变；新test/live-model-restart-e2e从已合并main bd16ff4建立，原恢复分支不改写。

- 旧未知r28新观察意图→r29实际completed，native原bytes a7b8175d和旧result b06097bc核对；Team28当前owner/rev3 completed亲查，cold pending字段原样留据；旧Task r30父审accepted。[恢复证明](../reviews/materials/live-e2e-20261119-post-restart.json)。
- 新随机r02真实模型独立Workflow42f40ed0/child27715c96/Team32 agent9，input5abc18b5与11字段独立字面oracle54/排序/包bytes/cwd通过。r42正常holder completed，r43 Team收尾空错误，原生b78d8c实际read/hash；r44父accepted。[输入](../reviews/materials/live-e2e-20261119-r02-input.json)、[结果](../reviews/materials/live-e2e-20261119-r02-result.json)、[父核对](../reviews/materials/live-e2e-20261119-r02-parent-verification.json)、[真实结束](../reviews/materials/live-e2e-20261119-r02-run-verification.json)。
- 独立只读r03模型agent10先回CANCEL_READY nonce6bd1e4ca，父亲查Team33/attempt6ba8c81a绑定后仅一次精确cancel r51；r52真实interrupted/aborted/endedAt、native3803368a，r53自动Team清理且空error，无submit/artifact。r54故意cancelled，不记accepted。[输入](../reviews/materials/live-e2e-20261119-r03-cancel-input.json)、[取消核对](../reviews/materials/live-e2e-20261119-r03-cancel-verification.json)。

父Node命令均exit0，重启后28安装成员重新SHA匹配已审28684b8，子会话工具轨迹与产品文件gitdiff无源码/配置变化；随后由Root仅追加本索引和docs/verification的新事实。原r05源快照/报告、首次红测与旧恢复限制材料不改写；新段不冒充r05当时已通过。原工程issue-f176于r48基于真实两路径关闭；验证工程r55..57以tool_run补足当前requirement收尾、取消及证据范围，原failed保留历史。

原设计report399c542e在r49冻结content13/evidence13，但advance因已completed Scope旧report evidence1过期而拒绝。独立只读审计追到r34/35/36/37/44均为主Agent工程级Issue登记/关闭触发所有阶段EV递增；父实时r49确认Scope当前EV7（r47为6，r48关闭旧缺陷再增1）。不是用户重启或模型结果导致。产品缺陷issue7db35124已open/advisory及决定65b9bd86，源码修复/专门回归延期，本次走公开恢复且不改API/策略/DB。

r52只重开Scope，r53新iteration2 scope-brief，r55合法完成4/8/2；Design仅标准传播到content14/iteration仍1，方案/8文件/原独立review不改，父gitdiff0、独立审计13manifest hashes匹配。两条当前检查明确agent_report适用性重核，不冒充新独立复审。r58 reportcbbdb06c、r59 checkpointcf28ec2d已真正pending，content14/evidence15；3Story仍planned且标准重评标志保留。需要真实用户在Keystone确认设计后才实施，delivery检查点不变。[因果与实际恢复](../reviews/materials/tracking-scope-recovery-20261119.json)。

独立验证工程的implementation r59、validation r68已按当前合同完成，但Story/工程交付未伪记完成：初建时未预绑workspace，complete_story首次因主Agent漏summary被确定拒绝；补查合同和_bind_workspace证实后补绑定会改变基线并失效已有证据，故未执行，不虚填旧Git事实/静默重跑。r69 decisionc4e2b20c保留任务级实际E2E通过与整工程交付边界。新材料与oracle/cache均由lead负责；.cache不入库，包与回执保留作来源，既有demo不动。
