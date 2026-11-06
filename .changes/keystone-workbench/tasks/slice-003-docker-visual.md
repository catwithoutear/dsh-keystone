---
artifact: task-slice
status: draft
tags: [implementation, verification, ui]
description: "隔离真实 DSH Docker 中基线、候选和截图反馈"
---
# Slice 003: Docker visual verification

## Objective

WB-07/08：实际运行正式DSH和候选插件，截图评估并关闭可见问题，弥补首版未做的GUI验收。

## Scope

- Source design: research.md Docker；design.md UI/Settings；task-13 feasibility缓存。
- Goal: before/after、真实用户动作与保存回读证据，标明fidelity和未覆盖表面。
- Non-goals: 模拟shell、替代现有34645服务、复制宿主凭据、运行模型花费、修改生产代码。
- Subsystem: Validation；Module: scripts/docker-*.mjs、.cache/docker-workbench（owned）。最终changes材料由Lead归档。
- Changed surfaces: 唯一容器owner=docker-scout/task=task-15，受管有界job；无外网/无宿主端口，新tmpfs HOME/profile/workspace。
- Prerequisites: 原0.1.1基线可独立开始；after必须slice001/002候选包；最终真实验收等待修复复拍。

## Steps

- [ ] 精确镜像16bbe7fe036c，官方CLI离线安装已存在0.1.1 tgz，真dsh web、BOOT/ModuleLoader、基线空态/有数据截图。
- [ ] 候选包重装/重启独立profile，验证新版实际加载，真实UI创建/卡片/任务泳道/详情/错误与权限。
- [ ] 无主会话独立设置、偏好保存/回读，HOME路径和工程目录；必要Host脚本只造业务合法夹具且注明来源。
- [ ] 明暗主题与窄viewport/窄panel截图，记录可见问题；Lead实际read_image评估，作者修正后复拍。
- [ ] 保存原始检查JSON/截图/命令与包身份，主动关闭浏览器/owned容器并收集job结果。

## Validation

- [ ] 真App/实际DOM交互 exact（当前固定SDK、无model的业务UI）；provider原生模型本轮不重复声称。
- [ ] screenshots coverage与缺口逐项记录；每次候选以archive hash/版本绑定，不只看同名Slot。

## Review

- Review packet: image/版本/环境隔离、安装输出、BOOT/console、截图绝对路径、动作及结果；秘密不进入证据。
- Review owner: Lead实际看图 + 非作者UI reviewer。

## Rollback

仅停止label/name一致的owned容器；不prune镜像/卷、不停止现有服务。输出缓存保留为可归属证据。

## Open Decisions

- None。实际启动/安装/点击失败需因果诊断，资源探针不是整体通过。
