---
artifact: decision-record
status: draft
tags: [acl]
description: "对象级 ACL 的候选方案、语义边界、实施代价和推荐路径"
---
# ACL 决策草案

## Status Update（2026-11-10）

老杨确认：**目前没有保密性需要**。据此：

- 暂不实现读侧 ACL、全对象 ACL、capability 链接或 IdP/组映射；这些方案主要解决“不能看见/不能外泄”，当前没有这个需求。
- 继续使用现有责任边界：requirement leader、子会话白名单、真实用户命令、revision/CAS 与事件审计。它们解决“谁负责、谁可写、谁可验收”，不是保密性 ACL。
- 本决策不把 ACL 永久否决，而是**暂缓**。重新评估的触发条件：
  1. 多个真实用户需要同时编辑/查看同一 requirement；
  2. 需要只读分享，但不能暴露执行日志/全部 Artifact；
  3. 需要按 Artifact/Verification 做对象级保密；
  4. 需要外部评审者、管理员恢复或成员生命周期管理；
  5. 同 OS 用户隔离不再足够，或出现合规要求。
- 仅有“多用户”但无保密需求时，仍应先确认是否需要**写角色**（editor/viewer）；现有 leader/子会话边界可能已足够，不要为多用户直接引入全对象 ACL。

下面的方案与推荐保留为背景；其中“B + 有限 C”是本次 Status Update 前的草案推荐，**不再是当前建议**。

## Status Update 2（2026-11-10）

老杨进一步确认：**不会有多个真实用户同时编辑 requirement**。

这意味着 ACL 的最后一类 residual 需求也不存在：既没有保密性，也没有多用户写权限竞争。结论：

- **当前产品不做 ACL**，不只是暂缓。
- 不引入 requirement 成员表、对象 ACL、capability、IdP 或读侧过滤。
- 继续使用现有 leader、子会话白名单、真实用户命令、revision/CAS 与事件审计；“单写者 + 明确责任”已经足够。
- 重新评估只在产品形态变化时发生：多用户编辑、只读分享、对象保密、外部评审、管理员恢复或合规要求。
- 若未来只是多用户只读，优先做需求评审，而不是直接复用本草案的 B/C 方案。

## Context

Keystone 当前只能回答“这个会话是不是 requirement leader / 是否在子会话白名单 / 是否真实用户命令”。它不能回答：

- 另一个真实用户能否**只读**查看某个 requirement？
- 某个子会话能否读相邻 Story，但不能读全部 Artifact？
- 共享的证据/设计图能否只给外部评审者看，不暴露执行日志？
- 用户离开当前会话后，谁还能推进或验收？

如果直接在 requirement 上加 `visibility`，会得到“能看见”但没有“谁能改哪一部分”的半成品；如果给每个实体加 ACL，则会先付出巨大的 UI、迁移和性能成本。需要先决定边界。

## 2. 事实与约束

- 数据是本地 SQLite；同一 OS 用户可以直接读数据库文件。ACL 是**应用层逻辑隔离**，不是磁盘加密或 OS 级安全。
- 身份只有 Host 能提供：真实用户会话、agent 会话、子会话、runtime。没有内建账号池、组或目录服务。
- 现有写权限是“leader + 子会话白名单 + 合法动作”，验收/确认仍是真实用户命令；ACL 不能替代这些领域规则。
- `query view=requirement/insight/flow/trace/events` 都会返回跨对象内容；`keystone_mutate`、`keystone_run`、文件预览/下载、导出/同步都是授权点。
- 事件日志有 actor 和 revision，但事件 payload 含 before/after 实体；如果 ACL 过滤不彻底，事件/投影会成为侧信道。
- 插件未发布，可以改 schema；但 ACL 方案一旦进入数据模型，后续迁移成本高，先用最小模型验证语义。

## 3. 非目标

- 不替代 OS 用户隔离、磁盘加密、DSH 自身的 profile 权限。
- 不把 ACL 当作验收证据；不因为某人有 `edit` 就允许 `user_acceptance`。
- 首期不做租户、组织架构、LDAP/SCIM、公共互联网分享站。
- 不在没有 UI 的情况下先暴露可写 ACL 管理接口。

## Alternatives Considered

### A. 维持现状：requirement leader + 会话白名单

**做法**：不增加对象 ACL；读权限由当前会话/工程入口决定，写权限继续由 leader、子会话、真实用户命令决定。

- 优点：零迁移、零新概念；与现有领域权限一致；不会产生“有 ACL 但仍不能验收”的误导。
- 缺点：无法共享只读工程；无法按 Artifact/Verification 限制敏感内容；跨会话协作只能靠移交 leader。
- 适用：单用户、单机、短期内部使用。

### B. requirement 级成员角色

**做法**：每个 requirement 维护成员表，角色为 `owner` / `editor` / `viewer`；所有对象继承 requirement 角色。owner 可管理成员，editor 可执行普通写动作，viewer 只读；验收/确认仍只接受真实用户命令或 leader 规则。

- 优点：模型小、UI 简单、覆盖“共享工程/只读评审”的主要需求；授权点集中在 requirement 边界，容易审计。
- 缺点：不能按对象隐藏敏感 Artifact；editor 能改所有 Story/Task；成员撤销要考虑进行中的执行；身份稳定性依赖 Host。
- 适用：小团队共享一个工程，但不要求对象级保密。

### C. 全对象 ACL

**做法**：在 requirement/story/stage/task/artifact/verification/report/issue/relation 等每个实体上维护 principal→permission 的 ACL，支持继承和 deny。

- 优点：最细粒度；可以只共享一个设计图或一条证据；适合外部评审/合规隔离。
- 缺点：实体数量大，查询和投影必须逐对象过滤；继承/deny 的语义容易产生不可解释的拒绝；UI 复杂；每次新建/迁移对象都要补 ACL；事件/同步也要携带 ACL；测试矩阵爆炸。
- 适用：有明确合规/多租户需求，且愿意承担长期维护成本。

### D. capability 链接（只读分享令牌）

**做法**：生成带过期时间、范围（requirement/Artifact/Verification）、只读权限的 capability token；持有链接即可查看，不需要 Host 账号。

- 优点：外部评审最方便；不需要账号池；可限定对象和过期时间。
- 缺点：令牌是 bearer credential，泄露即授权；撤销/审计复杂；不能表达“谁能编辑”；必须避免把令牌写入日志/URL 历史；本地 SQLite 仍可被同 OS 用户读取。
- 适用：临时外部评审，且只读、短时、可撤销。

### E. 外部 IdP / OS 组映射

**做法**：把 Host 用户/会话映射到外部目录或 OS 组；ACL 引用组而不是个人。

- 优点：企业环境可集中管理；成员生命周期由目录服务负责。
- 缺点：当前没有目录服务接入；身份解析、离线、缓存、组变更传播都要设计；DSH desktop/本地 profile 不一定有稳定用户主体。
- 适用：已有企业身份基础设施，且产品确定要长期多用户。

## 5. 方案对比

| 维度 | A 现状 | B requirement 角色 | C 全对象 ACL | D capability | E IdP/组 |
|---|---|---|---|---|---|
| 共享只读工程 | 否 | 是 | 是 | 是（临时） | 是 |
| 对象级保密 | 否 | 否 | 是 | 有限 | 取决于 ACL |
| 实现/迁移成本 | 无 | 低-中 | 高 | 中 | 高 |
| 可解释性 | 高 | 高 | 中（继承/deny） | 中（令牌） | 中 |
| 审计 | 现成事件 | 可加事件 | 复杂 | 需额外审计 | 依赖目录 |
| 与验收边界冲突 | 无 | 可控 | 易混淆 | 易混淆 | 易混淆 |
| 适合当前阶段 | 是 | **推荐先做** | 暂缓 | 暂缓 | 暂缓 |

## Decision

**推荐 B + 有限 C，不做 D/E 首期。**

1. **先做 requirement 级角色**：`owner`/`editor`/`viewer`，默认私有；成员变更显式、可审计。
2. **只对 Artifact/Verification 增加可选对象覆盖**：允许 owner 把某个 Artifact/Verification 收紧为仅 owner/指定 viewer；不做全实体 ACL。
3. **不做公共 capability 链接**：外部评审先用导出包/只读快照，等身份和撤销模型稳定后再评估。
4. **验收/确认不进入 ACL**：`user_acceptance`、`checkpoint_decide`、`transfer_leader` 仍只接受真实用户命令；ACL 中的 editor 不能代替用户验收。
5. **先有只读 UI 再开放写 ACL**：避免用户在看不到成员/权限的情况下改授权。

## 7. 如果选 B，建议的语义

- Principal：`{kind: 'user'|'session'|'group', id}`；`session` 只用于当前 Host 生命周期，不持久化为长期身份。
- Role：
  - `owner`：管理成员、普通写、移除自己（至少保留一个 owner）。
  - `editor`：普通写（受领域状态机限制），不能管理成员、不能验收。
  - `viewer`：只读，不能写、不能触发执行。
- 继承：Story/Task/Artifact/Verification 继承 requirement 角色；对象覆盖只允许**收紧**，不允许绕过 requirement 的拒绝。
- 默认：创建者/leader 为 owner；其他会话默认无权限；`viewer` 仍需显式邀请。
- 撤销：成员撤销后，进行中的 attempt/task 仍保留责任；不能因为撤权让执行“消失”；撤销记录进入事件日志。
- 审计：ACL 变更作为独立事件，带 actor、before/after、reason；读取不写事件，但敏感下载可记审计事件（需权衡噪音）。

## 8. 数据模型候选（不实施）

- **独立表**：`requirement_members(requirement_id, principal_kind, principal_id, role, granted_by, granted_at, revoked_at, revision)`；查询和授权检查清晰，适合后续对象覆盖。
- **聚合内字段**：`requirement.members[]`；实现快，但每次写都进聚合历史、查询过滤不便，容易把 ACL 混进业务事件。
- **对象覆盖表**：`object_grants(requirement_id, entity_type, entity_id, principal..., permission, expires_at)`；只允许 Artifact/Verification 初期。
- **不建议**往每个实体塞 `visibility`/`allowedSessions`：字段会散落，事件和投影容易泄露。

## 9. 授权检查点

- `KeystoneService` 的 query/mutate/run 入口：先解析 principal，再按 requirement 角色过滤。
- `query` 的 `requirement/overview/context/insight/flow/trace/events/relations/artifact/attempt/report`：不仅过滤入口，还要过滤返回对象和事件 payload。
- `keystone_mutate` 与 `keystone_run`：写权限独立于读权限；viewer 不能触发执行。
- 文件预览/下载：按对象授权，不按“知道路径”授权。
- 导出/快照/同步：携带 ACL 或明确导出为“去敏副本”，不能默认带走全部。
- UI：只渲染被授权对象；不要先取全量再前端隐藏。

## 10. 风险与未决问题

- Host 会话 ID 是否足够稳定？用户主体在 desktop/web/CLI 是否一致？
- 同一 OS 用户可读数据库；ACL 只能防应用层误用，不能防本机用户。
- 事件 payload 的 before/after 会泄露被授权对象之外的实体；需要投影过滤或事件脱敏。
- 撤销 ACL 与进行中 execution 的责任边界：撤权后谁处理 unknown？
- 是否需要“评论者”角色（可写 issue/decision，但不能改基线）？
- 是否需要按 Story/Stage 的负责人分配，而不只是 requirement 角色？

## Consequences

- Positive: 方案边界、风险和待决问题已显式化，可据此评审，而不是先写代码。
- Negative: 当前没有选定实施方向；ACL/同步仍不可用。
- Follow-up: 由产品/安全负责人回答“建议的决策问题”，再把选定方案转成实施任务。

## 11. 建议的决策问题

1. 首期是否只需要“共享只读工程”，还是必须隐藏单个 Artifact？
2. 身份以真实用户为主，还是允许 agent 会话作为长期成员？
3. 是否接受“ACL 只防应用层，不防同 OS 用户”？
4. 是否同意 ACL 不改变验收/确认/负责人移交的真实用户边界？
5. 是否同意先做 B + 有限 Artifact 覆盖，暂缓 D/E？
