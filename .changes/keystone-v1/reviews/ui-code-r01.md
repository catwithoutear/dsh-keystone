---
artifact: review-round
status: reviewed
tags: [review]
description: "工作台独立初审：未知停止与显式重基恢复"
---
# UI Code Review Round 1

## Decision

core-engineer 作为非作者完整审查 client/locale/icon/manifest 及必要 service/contracts，初审 `NOT_READY`。U1/U2 已实现修正与纯数据回归，最终新独立复核另记 r02。没有以源码检查代替视觉验收。

## Scope and Evidence

原 [UI source snapshot](materials/ui-code-source-r01.json) 保留。初审因 service 新增 operations admission/drain 报 SOURCE_CHANGED；补读后 stdout digest `353d22cafe2e71b2c24fb67986af86a44d310d4bcea22f291729c7ac359fcc12`，identity=true / gaps=[] / semantics=false。Client Inspect 当时超时，不伪造 live/视觉证明；后续当前 Client 已重新可查询。

| ID | Priority | 原问题 | 当前修正 |
|---|---|---|---|
| U1 | P1 | unknown/cancelling 只留 reconcile，缺少显式停止入口，同 epoch 失句柄无法恢复写责任 | 使用 activeAttempt 资格显示 stop，包括 unknown/cancelling；确认请求后调用共享 Host cancel，UI 不自行改 terminal 或释放责任 |
| U2 | P2 | 显式 rebase 只换事务 revision，候选与只读 targetVersion 仍来自旧快照，友好表单反复 STALE_EVIDENCE | 用户明确重基时更新 formSnapshot/候选/自动派生成果版本并保留手写草稿；手动版本冲突拒绝静默覆盖；checkpoint 同时核对旧/当前精确报告绑定，成果变化要求重新查看而不 retarget |

## Coverage and Comparison

十维审查覆盖行为、兼容、完整性、并发/生命周期、安全、规模、可观察/运维、文档/测试、复用必要性、命名/工程习惯。三级 RPC/command/business envelope 保留：宿主命令执行成功不代表业务成功；AbortController 不能单独证明远端没执行，仍需稳定 key/旧响应守卫；草稿冻结快照避免覆盖输入，显式重基才更新候选；原生 locale/Slots/layout 已满足能力，无额外 app/iframe/DOM。

## Validation and Limits

中英导出与客户端唯一消息表现为 327 对，静态检查逐键逐值匹配。新 client-data 测试抽取生产纯函数执行，覆盖重基、手动冲突、目标缺失、checkpoint 不换报告及 stop 资格；不加载 React、不模拟 DOM。Node 语法与完整 105/105 套件通过。原创 SVG/currentColor/Host token/ModuleLoader 与 React-only 私有边界源检查已做；实际 GUI 点击、明暗主题和窄屏视觉仍待真实浏览器条件。
