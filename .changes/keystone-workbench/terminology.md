---
artifact: terminology
status: reviewed
tags: [terminology]
description: "工程、数据/执行路径和三类完成语义"
---
# Terminology

## Terms

| Term | Meaning | Scope |
|---|---|---|
| 工程 | 现有 Requirement 的用户名称，requirementId 作为稳定工程ID | UI/Host |
| Story / 交付项 | 独立范围和阶段的交付单元，不是会话/工作树 | 原领域不变 |
| workspaceRoot / 工程工作目录 | 保存的实际代码/执行根，用于原生 cwd 与 Git 核对 | Host可信事实 |
| dataPath / 工程数据目录 | HOME/keystone/projects/<id>，保存该工程输出等文件 | Host可信事实 |
| databasePath / 统一数据库 | HOME/keystone/keystone.sqlite，保存所有工程事实/目录/历史/回执 | 单一SQLite权威 |
| 本次执行已结束 | Attempt.completed；不等于任务已验收或阶段完成 | UI |
| 待验收 / 已验收 | Task.submitted / accepted；还需输入当前有效且无仍持有责任的执行 | UI/原领域 |
| 需处理泳道 | unknown/cancelling/输入变化/失败等当前可解释集合，仅展示派生 | Client，无新增持久状态 |
| 导入指纹 | 当前工作区旧库的一致逻辑快照SHA，选择/重试同一快照 | Host storage |
| 全局历史序号 | 目标DB分页序号，导入可重分配；事件ID/业务版本/内容/顺序保存 | 存储，不是业务版本 |
