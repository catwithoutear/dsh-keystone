---
artifact: tasks
status: reviewed
tags: [implementation]
description: "Host/Client与真实Docker验收完成，代码和交付证据分开归属"
---
# Tasks

## 1. Implementation

- [x] WB-01..08需求/方案/拓扑/三slice与非作者设计复审。
- [x] HOME schema2统一Store、可信目录绑定、显式旧库导入、perID输出、独立Config/存储工具。
- [x] 工程卡片、事实泳道/详情、无主会话设置、444双语与Root metadata消费；task16完成。
- [x] 首完整候选189/189；F1红→绿及存储58/58；r03完整190/190及13模块静态通过。
- [x] 非作者完整十维+操作级必要性，F1/F2独立关闭；r03增量36/36和source-check通过，task19完成。
- [x] 旧版真实GUI产库、一致backup、r01/r02实际导入原串/ID保留；r03合法控制库恢复与UI移交、正式设置保存/reload。
- [x] Lead实际看图并反馈，r03修对比度/过滤控件/顶部布局，明暗/窄/详情/工程首页复拍通过；task18完成，所有owned容器/作业清理。
- [x] 当前profile0.2.0 applied，实际Config schema与主/settings Slots active；正式storage工具导入旧现场r18，历史/回执18条精确保留，全文354bytes/SHA相等。
- [x] README/usage/verification与持久截图/报告更新，最终文档归档与runtime一致性另见package-final材料。

## 2. Validation

最终完整回归190/190、静态13模块、独立r03定向36/36通过。Docker主流程/设置/旧库数据保留/视觉均留证，额外故障GUI未触发按边界保留。最终归档比对和strict-layout以materials/package-final.json与changes-final-validation.json为准。

## Ownership and Boundaries

Lead owns Host/Core/config/package/docs及最终整合；ux-scout只Client/locale/client-data；storage-engineer只storage/storage-test；docker-scout只driver/ownedcache；recovery-reviewer只review/证据。未用工作树假冒Story，没有Git提交范围；main unborn，完整范围不靠空diff。

F2额外故障UI窗口未成功触发、不计通过；本轮无新模型执行。其他真实边界见代码、视觉和Docker报告。保留0.1.1包/原工作区库/输出/一致备份，候选与最终归档独立命名；不替用户发布、删工作区或改变provider/model。
