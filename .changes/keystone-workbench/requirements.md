---
artifact: requirements
status: reviewed
tags: [requirements, plugin, usability]
description: "用户反馈驱动的卡片泳道、独立设置和 HOME 工程存储验收边界"
---
# Requirements

## Motivation

用户指出首版 UI 难以理解，要求参考 Notes 的卡片/泳道；要求自行在 Docker 运行截图评估；要求独立配置页、DSH HOME 默认存储，以及每工程独立 ID 和数据路径。

## Problem

- 0.1.1 以工作目录选择 `.keystone/keystone.sqlite`，全部原生输出混在同一 outputs 目录，工程事实与工作区位置耦合。
- UI 同时展开总览和大量完整记录，跨对象复用状态文案，按钮暴露内部实现名；当前无 Config 导出和独立设置区。
- 上一轮没有真实点击或截图，Slot 注册不足以证明可用性。

## Success Signals

| ID | 可观察结果 |
|---|---|
| WB-01 | 首页以可扫描的工程卡片展示标题、目标、状态和待处理信息；打开后进入该工程工作台。 |
| WB-02 | 任务按待执行、执行中、待验收、已验收、需处理显示泳道；unknown/cancelling 及仍运行的 submitted 不被误判为可验收。取消记录单独折叠。 |
| WB-03 | 按对象解释状态；主按钮说明真实动作；完整约束/输入/版本/执行历史收进详情；验收仍打开逐项依据表单。 |
| WB-04 | DSH 设置中有独立 Keystone 页面，不依赖选中主会话；可保存实际实现的显示偏好，准确显示默认数据位置。 |
| WB-05 | 默认统一数据库为 DSH HOME/keystone/keystone.sqlite；库中每个工程具有稳定 ID、执行工作目录、独立数据目录，原生输出保存到 projects/<id>/outputs。 |
| WB-06 | 旧工作区数据可检查并显式导入；保留源库和原输出，保留业务 ID/版本/历史/回执。活跃或未核对执行不静默导入，冲突不覆盖 HOME 数据。 |
| WB-07 | Docker 中运行真实相同版本 DSH，使用实际已安装插件点击并截图；覆盖空态/有数据泳道/详情/独立设置、明暗主题与窄布局，根据观察修正。 |
| WB-08 | 原有 CAS、同键重放、受管写责任、主会话权限、用户专属确认及工作区 Git 基线保持；发行包资源完整。 |

## Goal

在已交付 0.1.1 上完成一个可安装、可截图验证的工作台改进版本，沿用已验证的领域模型与执行/验收分离。界面将外层 Requirement 称为“工程”，API 的 requirementId 继续作为稳定工程 ID，不添加重复的 Project 层。

## Constraints

- 卡片模式参考 Notes 固定提交的实际源码；不照宣传旧图复制外观，不复制私有 UI 包、代码或图标。
- HOME 内集中 SQLite 保存工程事实和目录关联；每工程独立目录保存执行输出等文件。数据库的集中位置和工程文件目录在界面分别标明。
- 仅实现 HOME 存储策略。本次不提供可保存但未实现的 workspace 存储开关；未来策略应在 Host 路径解析边界扩展。
- 工作目录继续决定执行位置和 Git 约束；所有 API 请求的工程路由取库内可信绑定，专家子会话不能改绑定。
- 不改用户 provider/model/权限、不复制凭据、不发布/推送、不删除旧数据。测试使用隔离 HOME、profile 和测试工作区。

## Non-goals

重新设计阶段/验收策略；拖拽改变业务状态；自动验收；从耗时推断执行结束；每工程拆分领域数据库；实现 workspace 存储策略；全 provider 真实模型验证。

## Open Questions

无阻止实现的产品选择。ConfigForms 不在当前 Inspect 目录，需以当前版本公开分发源码补齐契约并在真实 Docker 应用验证，不从参考仓库猜当前 API。
