---
artifact: decision-record
status: draft
tags: [sync]
description: "外部同步的权威源、冲突、事件/快照、附件和凭据方案"
---
# 外部同步决策草案

## Context

Keystone 的事实是本地 SQLite 聚合 + 事件日志。外部同步要回答的不是“怎么发一个 webhook”，而是：

- 谁是权威源：本地、外部系统，还是双向？
- 同步状态、事件还是两者？
- 冲突时保留哪一边，如何解释？
- 删除/撤销如何传播？
- 附件/大文件是否随行？
- ACL 与凭据如何映射？
- 断网、重试、重复投递如何保证幂等？

如果没有这些决定，最先做出来的通常是“双向 LWW 字段同步”，它会静默覆盖验收证据和语义关系，不能接受。

## 2. 事实与约束

- 本地优先：没有 Keystone 服务端；DSH Host 提供工具、会话、工作目录与凭据服务。
- 事件日志 A1 是命令级事件，payload 有 before/after 实体；A2/A3 增加了 criterion/relation 语义，但还不是完整、可独立重放的领域事件流。
- 当前状态是命令校验的投影；history 是迁移期审计；事件不是唯一写入源。
- 附件/原生输出可能很大，当前有 32 KiB output/16 MiB 聚合等限制；不能默认把二进制塞进事件。
- 保密性 ACL 目前暂缓（老杨确认暂无保密需求）；同步仍必须复用现有写权限、leader/子会话边界和验收边界，不能给连接器额外的写权限。
- 插件未发布，schema 可改；但外部系统一旦写入，迁移成本远高于本地。

## 3. 非目标

- 首期不做通用双向同步平台、CRDT、跨租户复制。
- 不在事件 payload 中放凭据、token、完整附件。
- 不把外部系统的字段直接映射成 Keystone 状态；必须经过领域命令。
- 不允许同步覆盖真实用户验收/确认事实。

## Alternatives Considered

### A. 无同步：显式导出/导入快照

**做法**：用户导出 requirement 快照（状态 + 事件 + 元数据 + 附件引用），在另一处显式导入；导入是快照复制，不合并后续写入。

- 优点：最简单、最安全；边界清晰；适合备份/迁移/离线评审。
- 缺点：不是持续同步；重复导入产生副本；不能双向。
- 适用：首期默认；跨机器迁移/归档。

### B. 本地权威，单向发布（push）

**做法**：本地是唯一权威；连接器把 requirement 的当前快照/事件摘要发布到外部系统（Jira/GitHub/文档库），外部只读或只评论；外部变更不回写。

- 优点：无合并冲突；保留本地验收语义；容易审计；失败可重试。
- 缺点：外部评论/状态不能自动回流；需要连接器、鉴权、映射和重试。
- 适用：外部系统只做展示/跟踪。

### C. 外部权威，只读镜像（pull）

**做法**：外部系统是权威；Keystone 定期拉取并生成本地只读镜像，本地不能改；或只允许本地补充评论。

- 优点：适合已有需求管理系统；冲突少（单向）。
- 缺点：Keystone 的状态机/验收/证据无法在外部表达；镜像必须标记只读；外部删除/字段变化要映射。
- 适用：企业已有权威需求库，Keystone 只做工程执行视图。

### D. 双向字段同步（LWW）

**做法**：逐字段比较更新时间，最后写入者胜；状态、标题、描述、指派人等双向同步。

- 优点：看起来最“实时”；实现门槛低。
- 缺点：会覆盖验收、证据、关系、状态机；时钟不可信；删除/重命名/多值字段冲突无法解释；不适合 Keystone 的核心事实。
- 结论：**不推荐用于 requirement 状态、criteria、verification、relations**；最多用于纯展示字段，且要显式标注非权威。

### E. 事件日志复制（append-only replication）

**做法**：交换事件（eventId、requirementId、revision、type、payload、actor、occurredAt、correlation/causation、schemaVersion）；对端按事件重建投影；独立对象可并行，跨对象冲突按领域规则拒绝。

- 优点：最符合 A1 事件日志；保留因果和审计；可以做成离线/批量；不依赖时钟。
- 缺点：当前事件是命令级，payload 不是完整领域事件；需要事件 schema 稳定、事件 ID 全局唯一、因果链、快照引导、冲突检测、投影版本；没有这些就是“复制命令日志”，容易重放错误。
- 适用：未来本地—本地/本地—服务端复制；需要先完成完整领域事件。

### F. 连接器作为 Host 动作（外挂适配器）

**做法**：核心不实现同步；每个外部系统做一个显式连接器（Host action/tool），定义 bind/publish/pull 动作，Keystone 只提供 stable IDs、导出和幂等键。

- 优点：核心保持简单；不同系统独立演进；权限/凭据由 Host 提供；可以逐系统验证。
- 缺点：连接器多、重复；跨系统一致性弱；需要统一 contract。
- 适用：Jira/GitHub/文档库等少数系统；推荐与 B/C 组合。

### G. CRDT/操作转换

**做法**：把字段建模为 CRDT，自动合并并发编辑。

- 优点：理论上离线并发友好。
- 缺点：对验收/证据/关系语义不适用；实现和调试成本极高；当前规模不需要。
- 结论：不推荐。

## 5. 方案对比

| 维度 | A 快照 | B 单向 push | C 单向 pull | D 双向 LWW | E 事件复制 | F 连接器 |
|---|---|---|---|---|---|---|
| 冲突 | 无（副本） | 无 | 无 | 多且难解释 | 可控（领域规则） | 取决于方向 |
| 保留验收/证据 | 是 | 是 | 外部难表达 | 易破坏 | 是（若事件完整） | 是 |
| 实现成本 | 低 | 中 | 中 | 中 | 高 | 中/系统 |
| 离线 | 是 | 可 | 可 | 复杂 | 可 | 可 |
| 删除传播 | 快照显式 | 需定义 | 需定义 | 难 | tombstone | 需定义 |
| 当前可行性 | 高 | 中 | 中 | 低 | 低（事件不完整） | 中 |

## Decision

**核心不做双向同步；按 A → B/F → C → E 分阶段。**

1. **A：显式导出/导入 bundle**。先定义稳定格式和校验，支持备份、迁移、离线评审；导入是快照，不合并。
2. **B/F：本地权威单向发布连接器**。先选一个外部系统（Jira/GitHub/文档库）做 publish + link；外部只读/评论，不回写状态。
3. **C：外部权威只读镜像**。仅当已有权威需求库时做；本地明确标记只读，禁止验收/执行写入。
4. **E：事件复制**。只有在事件 schema 成为完整领域事件、ACL 身份稳定后再评估；不作为首期承诺。
5. **D 不用于核心事实**；如确需双向展示字段，必须单独标为非权威，且不覆盖 criteria/verification/relations/status。

## 7. 如果选 A，bundle 建议

- Manifest：`schemaVersion`、`requirementId`、`requirementRevision`、`exportedAt`、`eventRange`、`checksums`、`aclPolicy`、`producer`。
- 内容：
  - `requirement.json`：当前聚合（含 criteria/relations/design metadata）。
  - `events.jsonl`：事件摘要或完整事件（按敏感度决定）；不默认包含 before/after 全量。
  - `artifacts/`：按 hash 引用；大文件默认只带 URI/元数据，`--include-blobs` 显式选择。
  - `notices`：不包含凭据、token、绝对用户路径（可配置脱敏）。
- 导入：新 requirement ID 或显式映射；默认拒绝覆盖现有 requirement；校验 schema/revision/checksum；重复导入按 fingerprint 幂等。
- 导出不是“同步”：导入后的写入不回传。

## 8. 如果选 B/F，连接器建议

- 绑定：`(requirementId, externalSystem, externalProject, externalKey)`，一对一；绑定变更显式。
- 发布：快照/事件摘要 → 外部；使用 `requestId`/idempotency key；记录 external revision/URL 到 integration/decision 事实。
- 外部回写：默认关闭；如开启，只允许评论/链接，不允许改 status/criteria/verification。
- 凭据：只从 DSH credential service 读取；不写入配置、事件、日志；scope 最小化。
- 失败：不把“发布请求已发出”当成功；记录 unknown，重试同 key；外部删除要显式检测。
- 冲突：外部已变更同一对象时拒绝发布并提示，不做静默覆盖。

## 9. 如果未来选 E，事件复制前提

- 事件类型/ payload 是稳定领域 schema，带 `schemaVersion`；有 eventId 全局唯一、causationId、correlationId、actor principal。
- 支持快照引导：`snapshot(requirement, revision)` + 从该 revision 之后的事件。
- 每个 requirement 单写者（owner/leader）或明确的冲突域；跨 requirement 关系暂不复制。
- 删除/撤销用 tombstone/status，不物理删除。
- 接收端按领域命令/投影校验，不直接写聚合；失败进入 quarantine。
- 权限映射：接收端重新校验现有写权限/验收边界，不信任发送端的“可读/可写”声明；保密性 ACL 若未来启用，再叠加对象授权。
- 可验证证据：同一事件集在两端生成相同投影 hash；冲突夹具；断点续传。

## 10. 安全与审计

- 凭据只走 Host credential service；不放在 SQLite、事件、导出包或日志。
- 导出默认脱敏：绝对路径、会话 ID、token、内部 URL 可配置移除。
- ACL/同步动作都是审计事件；外部调用记录 requestId、目标、结果，不记录 secret。
- 外部系统删除/权限撤销必须能传播为本地只读或解绑；不能继续发布。
- 同步包可能含证据内容；接收端要重新做 ACL，不继承发送端权限。

## Consequences

- Positive: 方案边界、风险和待决问题已显式化，可据此评审，而不是先写代码。
- Negative: 当前没有选定实施方向；ACL/同步仍不可用。
- Follow-up: 由产品/安全负责人回答“建议的决策问题”，再把选定方案转成实施任务。

## 11. 建议的决策问题

1. 外部同步的首个目标系统是什么？只读展示、评论，还是要回写状态？
2. 本地是否永远是权威？如果外部是权威，Keystone 是否接受只读镜像？
3. 删除/撤销如何传播：tombstone、归档还是仅解绑？
4. 附件/大文件是否随包？默认只带引用是否可接受？
5. 谁负责凭据和外部权限？是否使用 DSH credential service？
6. 是否同意先做导出 bundle + 单向连接器，暂缓双向同步？
