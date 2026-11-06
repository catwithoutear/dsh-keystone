---
artifact: task-slice
status: reviewed
tags: [implementation]
description: "真实执行、工程路由、工作区和集成适配"
---
# Slice: native-execution

## Objective

实际派发专家并核对目录/结果，可信记录用户决定，恢复不重发，证明集成的真实Git版本。覆盖AC-06/08/09/14/18/19/21/22/23的Host端到端路径。

## Scope

- Source design: design.md；implementation-design/03..06；Inspect证据research.md。
- Subsystem / Module: 受管执行与Host入口 / service、runtime、git、tools。
- Changed surfaces: index.js、src/{service,runtime,git,tools}.js，test/{runtime,service,git}.test.js。
- Non-goals: 不写core/UI；不自动merge/push/创建清理worktree；不替换provider/model。
- Prerequisites: 001接口冻结，native spawn/commands等服务实际已核对。可与001/003并行写；运行组合验证等core源码存在。

## Steps

- [x] 原工程canonical root缓存、child受信绑定/恢复，避免worktree另开数据库；未知child失败关闭。
- [x] 普通tool/user command共享Service，user-only动作无Agent通道；actor以入口构造；leader移交核对目标实际目录。
- [x] Git只读真实绑定/复查，预约Attempt后才startActivation；完整context与cwd；结果/取消/冷核对/卸载顺序。
- [x] 完整输出先存 `.keystone/outputs/<attemptId>-<sha256>.json`，统一outputMeta={sha256,originalBytes,truncated}交给_settle登记artifact；摘要不冒充全文。
- [x] 集成队列、真实祖先关系/目标基线、组合验证/交付前重查；基线变化使原记录stale。
- [x] 事件驱动revision等待与边界/失败/恢复/入口一致性测试。

## Validation

计划：`node --test test/runtime.test.js test/service.test.js test/git.test.js`；真实临时Git/worktree、真实SQLite；替换外部LLM只断言准确startActivation入参和时序，fidelity=approximate，另需安装后的最小真实native执行。测试含快速child冷核对、unknown锁、请求重放不二次启动、跨cwd子查询、伪造批准、旧leader、取消未停、输出完整性/清理。

## Interface additions

UI/工具共有外壳：query `{type:'query',view,...}`；mutate `{type:'mutate',action,requirementId?,expectedRevision?,requestId,data}`；run `{type:'run',action:'dispatch'|'cancel'|'reconcile'|'wait',requirementId,expectedRevision?,requestId?,data}`。前三个run动作带CAS/key；wait data={afterRevision,timeoutMs}，只读、最长30秒、可Abort；返回result={requirement,changed}，超时changed=false不是完成。

所有回执补projectRoot/capabilities={nativeExecution,canMutate,canDecide,canTransfer,projectOpen,supportedProvider:'spawn',reason?}。普通错误error={code,message,details}。上层RemoteResult与CommandExecution还须分别解包。

## Review

Owner：Lead实现、runtime-scout独立检查真实契约/恢复/权限，最终全维度代码评审。不把stub通过称实际LLM成功。

## Rollback

停止接纳、dispose原生handles并等记录后禁用；不停止无关子会话、不删除库或工作区。

## Open Decisions

None。

## Results

已交付原工程/child 路由、root 角色/移交、同一 Service 的工具与用户命令、真实 Git/worktree/集成核对、原生 activation 拥有者、启动/取消/冷恢复/卸载及完整不可变输出。native 参数和 Session/Command 契约来自 live Inspect，非猜测 API。

原生复杂生命周期初审见 [Host r01](../reviews/host-code-r01.md)。修复 P1/P2/P3/N1、result 拒绝仍 dispose、失败清理不关库、失句柄明确 drain 与 provider 移除后已有操作保留；R1 为停止/核对原子接纳回执，R2 为预检前稳定回放及移交 await 后确切身份重验。新请求仍 CAS；已成功回放不重做外部效果。

原全套 115/115 的[日志](../reviews/materials/verification-node24-final.json)与 [r04 身份](../reviews/materials/release-code-source-r04.json)保留；0.1.1 [最终完整结果](../reviews/materials/verification-node24-patch.json)为 116/116、check/tests exit 0，最终运行源码冻结于 [r06](../reviews/materials/release-code-source-r06.json)。真实临时 Git/worktree 与 SQLite 已覆盖；复杂原生取消/恢复/竞态仍是受控昂贵边界，fidelity=approximate。

已安装 0.1.1 的真实 spawn child `1bd7f227-bdec-4f10-95e2-40ec4247511a` 在当前工程完成一个只读任务，实际返回唯一标识和目录。不可变[全文归档](../reviews/materials/native-smoke-output-r01.json)为354 bytes、SHA `dfc4902050f262aeab2a73268f5ad4b37b96154ef10447f119d4787c552581f2`，与 actualCwd/outputMeta 核验一致。Root 随后将 Task 从 submitted 检查为 accepted，Story completed，需求 revision18 delivered；[完整事实/历史/回执](../reviews/materials/live-smoke-final.json)由发行成员只读核对。单个当前配置的真实任务不证明全部 provider、取消/冷恢复和复杂并发已现场验证。
