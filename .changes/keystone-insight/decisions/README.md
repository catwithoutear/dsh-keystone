---
artifact: decision-index
status: draft
tags: [decision]
description: "对象级 ACL 与外部同步的待决事项、候选方案和取舍"
---
# ACL 与外部同步决策索引

## Child Index

| path | artifact | status | order | description |
|---|---|---|---|---|
| DR-001-acl.md | decision-record | draft | 001 | 对象级 ACL 的候选方案、语义边界、实施代价和推荐路径 |
| DR-002-external-sync.md | decision-record | draft | 002 | 外部同步的权威源、冲突、事件/快照、附件和凭据方案 |
| DR-003-connector-deferral.md | decision-record | draft | 003 | 外部事实连接器暂缓实施；手工基线与重启条件 |

当前状态：**ACL 不做（当前产品）；连接器暂缓，先做手工证据基线**。老杨确认目前没有保密性需要，也不会有多个真实用户同时编辑 requirement；外部连接器在必要性未证明前不实施。三份文档只列选项、事实和取舍，不改变代码。

| 决策 | 文档 | 当前建议 | 阻塞点 |
|---|---|---|---|
| 对象级 ACL | [DR-001-acl.md](DR-001-acl.md) | 不做（单用户产品）；保留现有 leader/子会话/用户边界 | 产品出现多用户编辑、只读分享或对象保密时再评估 |
| 外部同步 | [DR-002-external-sync.md](DR-002-external-sync.md) | 长期方案；当前先手工基线 | 权威源、冲突、删除、凭据和附件策略 |
| 连接器实施 | [DR-003-connector-deferral.md](DR-003-connector-deferral.md) | **暂缓**；不写代码，先量化手工证据痛点 | 高频/易错/审计追溯或明确外部权威源 |

## 共同前提

- Keystone 当前是本地优先：SQLite 在 `<DSH_HOME>/keystone/keystone.sqlite`，没有服务端 ACL 或同步服务。
- 现有授权是**会话/角色边界**：requirement leader、子会话白名单、真实用户命令；不是对象级 ACL。
- 事件日志（A1）已经记录 actor、revision、correlation/idempotency，但它仍是**命令级事件**，不是完整的状态变更流；ACL 和同步都必须承认这个限制。
- DSH 的会话标识、用户标识和进程边界由 Host 提供；不要在插件内自造账号体系。

## 决策记录规则

1. 先定语义，再定存储；不要先加 `visibility` 字段再回头补授权。
2. 任何 ACL/同步变更都必须能被现有事件日志审计；不能只改状态不留因果。
3. 验收、确认、负责人移交仍只接受真实用户命令；ACL 不能把“可编辑”变成“可验收”。
4. 默认私有、默认不共享、默认不联网；所有共享/同步显式开启。
