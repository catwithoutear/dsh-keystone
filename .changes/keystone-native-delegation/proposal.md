---
artifact: proposal
status: draft
tags: [proposal]
description: "Change proposal."
---
# Proposal

## Why

用户要求代码接入已挂载的 Workflow 与 Team，原有 spawn-only 路径无法提供原生编排与成员任务关联。

## What Changes

见[design](design.md)：保留任务先预约、再使用固定 Workflow agent() 或原 spawn；Team 开启时真实创建与 CAS 归属；回链真实 child，协作事实与工程验收分开。

## Impact

新增宿主适配模块，影响 runtime/service、内部动作/事件、测试与 docs，不触及追踪体验 S1/S2/S3 产品实施。原工程 design 保持 active。

## Validation

契约/临时 SQLite/受控 Workflow+Team 的成功与故障回归，旧新宿主夹具，全量测试/静态/客户端生成物核对和独立深审简化。真实模型与 Desktop 安装另列未覆盖。

## Rollback

先处理全部活跃新模式 attempt，再回退代码；保留已登记协作事实。没有 holder/child 证据时不释放 unknown 的责任或重复派发。
