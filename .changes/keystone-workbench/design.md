---
artifact: design
status: draft
tags: [design, storage, usability]
description: "卡片工作台、独立设置和工程存储的边界与失败语义"
---
# Design

## Reader outcome

外层工程卡片对应现有 Requirement，不新增同义领域层。打开工程后默认进入任务看板，按 Story 范围筛选；卡片显示摘要和一个明确动作，完整记录在详情中。DSH 设置提供独立 Keystone 分区。

## Storage and routing

- 默认根由 `DSH_HOME`（缺省 `~/.dsh`）解析为 `<home>/keystone`，真实路径在 Host 建立后校验；目录仅保存本插件数据。
- 单一 `<root>/keystone.sqlite` 仍是业务事实、CAS、幂等回执和历史的事务权威。新增工程目录关联表，以现有 `requirementId` 为主键，保存 `workspaceRoot`、`dataPath=<root>/projects/<id>`、`storageMode=home`。不在用户 JSON 中接受路径事实。
- 新工程的目录关联与 create_requirement 同一 SQLite 事务提交。Engine 只转交 HostFacts 的 projectBinding；纯核心调用可以无绑定，保持现有测试 seam。新文件目录在读该工程/首次保存文件时准备，并检查符号链接与越界，不在创建业务记录前制造孤立副本。
- HOME Store 仅开一个 SQLite owner；按执行根复用轻量 entry。query overview 返回全局摘要投影，含 id/title/goal/status/version/revision/leaderSessionId/updatedAt、project 和 counts{stories,tasks,acceptedTasks,submittedTasks,activeAttempts,uncertainAttempts,waitingConfirmations,reassessmentTasks}，不返回完整 tasks/attempts/artifacts/inputContext。Client taskProgress 改读 counts；完整聚合保留在 requirement/context/detail。Core 原 store.list 仍供事务领域扫描使用；启动校验以 iterate 流式读取聚合。带 requirementId 的请求从库内关联路由到原执行根。当前 CWD 仅用于新建和旧数据发现。专家子会话从受管 Attempt 恢复原工程，不接受未绑定子会话的全库入口。
- 原 _reserve_attempt 已在同一事务分页扫描 Store 的全部工程并核对 pathsOverlap；共用 HOME Store 后自然覆盖跨工程写责任。保留该机制，只补跨工程重叠回归，不另造锁或第二扫描机制。
- counts口径：stories/tasks不计cancelled；acceptedTasks不计needsReassessment；submittedTasks仅submitted且没有held执行/needsReassessment；activeAttempts=dispatching/running，uncertainAttempts=unknown/cancelling，两者不重叠；waitingConfirmations计当前waiting_confirmation阶段；reassessmentTasks计非cancelled且flag任务。展示进度不得将旧失败或取消项算入已验收。
- entry 仅按执行根复用，不保存单一“当前工程”或 dataPath。Native outputRecord 明确接收 requirementId，通过 Store 的该工程绑定取得 dataPath/outputs；正常 settle(record.requirementId) 和冷核对/late 结果路径都传同一可信 ID。覆盖同 workspaceRoot 两工程并行只读执行的输出隔离。保持 immutable wx、原 JSON SHA 与 bounded preview。Git 校验、原工作区基线、Attempt.projectRoot 不改为 HOME。
- 所有持有工程的 entry 共享 Store；卸载先停止/核对并 drain 已接纳操作，再只关闭一次 Store。

## Legacy import

Root 用户或 Root agent 可通过同一 Host storage 操作检查/导入其当前工作区的 `.keystone/keystone.sqlite`。UI 和新存储工具调用该公共实现。检查用只读 SQLite 一致快照，返回源指纹、工程数量、活跃执行和冲突。导入必须携带检查得到的 expectedFingerprint，作为已选快照与重试身份；源变化拒绝。

导入保留原业务 IDs、revision/version、历史和回执。受限于旧 outputs 的普通不可变文件先复制到 HOME 下本次独占的 `.staging/<uuid>/projects/<id>/outputs`，核对字节/哈希。目标 SQL 事务重查 ID/全局请求键冲突，写入业务行、目录关联、导入记录后同步 rename 发布已核验目录，再 COMMIT；锁内没有 await、hash 或大文件复制。中途发布失败撤回本次已移动目录，COMMIT 失败先同步 undo 再回滚 SQL，防止两来源同 ID 的未提交文件混放。只清理核对 canonical 路径、UUID、本次身份和目录 dev/ino 的 owned stage；已提交但清理失败返回成功和 warning，真实回滚/清理失败保留归属路径诊断。源库/文件保持原样。历史、原请求回执和旧 inputContext 不重写；仅当前聚合中已核验的物理输出 URI 映射到 HOME 文件，导入记录保存原/新位置，内容哈希不变。不猜外部 Artifact URI。

指纹为一致只读事务内的确定性逻辑快照 SHA-256：schemaVersion + requirements 全列按 id 排序 + history 全列按 seq 排序 + requests 全列按 (session_id,request_id) 排序，含原始 data/response JSON 字符串；不取易受 WAL/checkpoint 影响的数据库文件字节。输出由该快照的 URI/outputMeta 指定，复制时独立核验实际字节与 SHA，不把目录外文件纳入导入。

history 的业务事件 ID、data、revision 和每工程事件顺序不变；目标全局 seq 重新分配，在 imports 事务记录原 seq→新 seq 映射。新来源只要与目标 requirements.id 或 requests 的全局 (session_id,request_id) 冲突即整批拒绝，不能凭 hash 相等吞掉不同的创建回执。只有相同 canonical sourceRoot+fingerprint 的已提交导入可重放原导入结果，不再次比较或改写已演进的目标事实。

有 dispatching/running/cancelling/unknown 的源工程先拒绝导入，说明需在原版本结束或核对责任；不创建第二个执行控制面。保存的 Attempt.projectRoot 与当前源工作区不符时拒绝静默重绑定。不同源 ID 冲突或源后续变更不合并、不覆盖。旧源导入是一次快照副本，不声称继续使用旧版时可以实时合并后续写入。

## UI semantics

工程总览：搜索、状态、目标摘要、任务验收进度和待处理摘要；ID、事务版本、代码目录和数据目录放技术详情。进入工程收起总览，默认任务看板。

任务泳道由事实派生，不持久化新增状态。优先顺序：unknown/cancelling → 需处理；dispatching/running → 执行中（优先于 submitted）；needsReassessment → 需处理；submitted → 待验收；有效 accepted → 已验收；仍 planned 且当前任务版本的最新相关执行失败/中断，或当前 review 为 changes_requested → 需处理；其余 planned → 待执行。历史失败不能覆盖后来已提交/已验收状态。已取消单独折叠。需处理卡片说明仍占用执行目录的责任，不可重置为待办。

按对象区分 Task accepted、Attempt completed、Stage completed；阶段还显示用户/策略完成依据。主动作使用开始执行、验收成果、核对运行状态、核对新输入、登记交付等意图名称。ActionForm 的精确 schema、草稿保留、显式 rebase、checkpoint report/version 绑定继续使用；CAS/重试不随 UI 重写。验收按钮在仍有受管执行时禁用并解释原因。

宽屏五列横滚，实际容器窄时变为分组列表；文字、路径折行，主动作常显、键盘可达。初次加载、刷新、真正空、筛选无结果和读取失败分别表达。状态错误保留旧数据；不确定写入保留原 requestId。

## Independent settings

使用 Inspect 已确认的 settings.section，id=keystone，原四入口保留；复用同一设置组件供工作台进入。ConfigForms 不在 Inspect catalog，因此从当前 `@deepseek-ai/dsh-client-ui-settings/lib/client.js` 的实际公开服务补充 get/describe/form 契约，不 require 私有 UI 包。

Host 导出 Schemastery Config，schema 库由当前 Host 的公开 `@deepseek-ai/schemastery` optional peer 提供，不安装第二套 UI/Schema runtime。配置包含可热保存的显示偏好（任务看板/列表、卡片密度）和 Host 计算的只读 HOME 数据位置；存储模式本次固定 home。设置调用公共 ConfigForms 保存，false/reject 都是失败；无主会话仍能读取和保存偏好。Host settings.configure({auto:false}) 关闭重复自动页。工程实际路径和导入入口由工作台的 Host 返回 metadata 提供。

## Failure and compatibility

路径不可信、SQLite 版本不支持、库损坏、导入快照变化、存在活跃执行或同 ID 冲突均返回明确错误，不静默回落到工作区新库。迁移保持源原件，可使用原安装包读取原库；新目标的 metadata/schema 变化不强求旧版本读取。非负责人浏览和用户专属批准继续由 Host 拒绝非法请求。

## Detailed Design Index

implementation-design 记录具体文件边界、时序、测试 seam 和约束。实现前需非作者复核；真实 UI 截图之后再做最后布局调整，不用注册或源检查替代视觉验收。
