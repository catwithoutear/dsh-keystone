---
artifact: plan
status: draft
tags: [workflow, implementation]
description: "有界并行实现和真实截图反馈计划"
---
# Plan

## Goal

实现 requirements.md 的 WB-01 至 WB-08，并以真实 Docker 应用截图补齐上一轮 GUI 验证缺口。

## Approach

1. Lead 完成方案/实现拓扑；非作者复核 HOME 路由、导入、设置契约及 UI 责任优先级，READY 后派发实现。
2. Lead 实现 Host 存储/配置、Core 目录关联转交、工具与回归；ux-scout 实现 client/locale/client-data 回归，scope 不重叠。
3. docker-scout 先启动隔离真实 DSH、安装原0.1.1并记录基线截图，之后换候选包取新截图，测试脚本/输出独立归其所有。仅通过官方插件 CLI 安装测试 profile，不手改用户 profile。
4. Lead 集成源码与必要 tests；非作者完整范围复核及 simplify；Docker 验证发现问题回到原作者修正并复拍。
5. 更新说明与验证矩阵，校验包、changes，按实际 manager 回执更新当前 profile；记录可能的重载要求，交付包和最重要截图。

## Validation

- [x] 定向存储/导入/路径安全/原专家路由/关闭语义与泳道优先级回归
- [x] static check + 完整原有及新增测试（r03 190/190）
- [x] 非作者设计/代码复核与问题闭环（F1/F2关闭；r03增量READY_WITH_NOTES，独立36/36及新source-check通过）
- [x] 真 DSH BOOT、Host/Client安装和 UI 点击、设置保存回读（r01/r02真实验证，r03图另验）
- [x] 明暗、窄布局和详情截图评估，r03修正后真实复拍
- [x] 当前installed runtime/resource与r03一致，最终文档重pack/strict-layout材料见package-final

不新建替代宿主 GUI 服务；用户明确请求的 Docker 测试使用隔离实例和受管作业，结束收集证据并清理 owned 容器。实现设计跨模块/迁移/生命周期，必须生成并填充 implementation-design pack 后冻结。
