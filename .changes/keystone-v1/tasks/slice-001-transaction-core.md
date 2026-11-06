---
artifact: task-slice
status: reviewed
tags: [implementation]
description: "持久工程内核和三策略验收闭环"
---
# Slice: transaction-core

## Objective

提供有真实持久性、版本/身份约束的工程操作，覆盖 AC-02..13、16..18、20..22、24..25 的内核部分。

## Scope

- Source design: design.md；implementation-design/02、03、05；方案B1/B2/B3和pack P1修正。
- Subsystem / Module: 工程内核 / contracts、templates、store、engine、errors。
- Changed surfaces: src/{contracts,templates,store,engine,errors}.js、test/{core,store,contracts}.test.js。
- Non-goals: 不写Host/运行/Git/UI/包清单/.changes，不另造LLM或任务运行时。
- Prerequisites: 已评审pack接口冻结。可与002/003按接口并行；最终组合测试等所有实现就绪。
- Open decisions: None。内部API必要变化先报Lead，不改他人文件。

## Steps

- [x] 实现唯一动作schema、内置可替换流程和类型/长度/未知字段验证。
- [x] SQLite schema1事务、CAS、幂等、追加审计和关闭重开；stable actor hash仅kind/sessionId，不含commandId或expectedRevision。
- [x] 完整需求/Story/Task/Stage/Attempt、产物/验证/问题/汇报/确认/工作区/集成操作及守卫。
- [x] 全局目录/边界/相邻职责/技能版本进入完整inputContext；内容version与evidenceVersion分离。
- [x] USER/leader/child限定权限、依赖与循环、可选N/A、过期证据、unknown写责任、迟到不覆盖与完成条件。
- [x] 完成正负测试并回报实际命令；Lead review后修复。

## Validation

计划：`node --test test/core.test.js test/store.test.js test/contracts.test.js`（使用当前bundled Node）。覆盖三策略/独立Story、verification不自失效、旧确认、CAS、幂等刷新revision和新commandId仍回放、异参key冲突、状态语义key分离、terminal重复、循环与里程碑、定向失效、任务提交不等通过、冷库重开。

## Review

Review packet：全部新增core源码/测试、pack03回执与内部动作、命令输出及未覆盖项。Review owner：Lead + 非作者独立代码review；适用simplify。

## Rollback

禁用bundle并保留数据库；高版本/损坏数据失败关闭。无旧数据迁移、不删除用户事实。

## Open Decisions

None。

## Results

已交付五个核心模块与三类测试。原核心作者完成后由 UI 作者独立审查，发现 C1–C5/N1；恢复中断后 Lead 接回修复，recovery-reviewer 对修正及新增边界复核。C2 扩至无 Task 的当前共享阶段，C4 覆盖模板与真实验收 Task 双菱形图，单次证明集合不跨操作复用。

原完整自动化为 115/115（含 fixture 模块项），[当时日志](../reviews/materials/verification-node24-final.json)保留。后续 0.1.1 [完整 patch 材料](../reviews/materials/verification-node24-patch.json)为 check exit 0、116/116，包含真实 SQLite 关闭重开、双连接 CAS、故障自动回滚、三策略完整交付、旧确认/旧产物拒绝、权限和局部依赖。初审及处置见 [核心 r01](../reviews/core-code-r01.md)，最终冻结身份见 [r06](../reviews/materials/release-code-source-r06.json)，完整评审与 patch review 各自归档。现场最小原生与文档交付闭环由[分片004](slice-004-release-validation.md)和[最终事实](../reviews/materials/live-smoke-final.json)证明；不以此内核自动化声称 GUI 或全部 provider 已实测。
