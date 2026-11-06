---
artifact: design
status: draft
tags: [design]
description: "业务总览、彩色工作台与正式成果读取的局部Client设计"
---
# Design

## Outcome and Boundaries

[OW-01..07](requirements.md)为验收依据。当前2044行Client在既有ModuleLoader factory内实现工作台；Workbench默认tasks、7个专业页。新方向是默认业务总览，结果主路径和有意义的彩色层次。单一源作者写Client/locale/helper tests，Lead负责manifest/docs/发行；Host16保护文件保持基线。

用户已选择直接改版，不再因常规布局或实现选择请求确认。若发现需要改变公开权限/领域/存储/策略合同，停止受影响片并回设计，不能借本轮重建系统。

## Existing Source and Structure

| 源位置 | 现有责任 | 本轮落点 |
|---|---|---|
| client.js:682–707 rpc/assertOK | commands.execute RemoteResult封装、业务请求 | 保持；文件读取是另一个正式只读API，不经过mutate |
| client.js:876 useWorkbench | list/detail/watch、caps、exact ID/version/CAS/pending/retry | 不重写，继续给UI读事实 |
| client.js:1391 ActionForm | 捕获稿、业务字段与高级操作、恰一次提交 | 主要改呈现/文案/示例，不改payload/幂等/策略默认 |
| client.js:1583 StagesView | scope与前置投影、Host最终裁定 | 普通阶段名与业务说明，复用投影，不判汇报新鲜度 |
| client.js:1628 TaskCard与TasksView | lane/attention/held、board/list展开 | 彩色列/标记；重要项首层可见，详情不挤窄列，保留全部责任与摘要 |
| client.js:1700 EvidenceView | artifacts/verifications原始记录 | 成果卡先业务说明与读取动作，原记录后置；增加局部文件预览/下载状态 |
| client.js:1727 ReportsView | 待确认与汇报事实 | 先已有摘要/结论，原ID/版本/数组后置，不自动确认 |
| client.js:1849 Workbench | 草稿/页签/范围/当前工程/卡片 | 默认overview、选择工程回overview；既有onNavigate/captured editor identity保持 |
| client.js:2021 Main/2026 Conversation | 当前UI Session身份 | 所有file read用现有当前sessionId，不用saved leader |
| CSS/WORKBENCH_CSS、MESSAGES/locale | scoped外观与双语 | 有意义palette与可读业务标签，既有messages不无故删改 |

拟新增纯呈现投影/总览与文件适配helper，但仍同一Client模块；具体函数名由作者按现有风格落实，不能平行再建第三套状态层。

## Information Architecture

工程目录：可读工程名/业务目标/真实工程状态、计划交付数、已验收任务数/需关注数分开表达。没有完整阶段输入时不在每卡N+1读全工程，也不编当前阶段或总百分比；明确进入工程近况。

工程默认总览：当前工作/阶段、下一步、需关注/待确认、最近真实成果。字段来源分别为req.status；req.stages真实active状态及scope/title；现有knownStageBlockers/taskLane的已知前置与任务状态；waiting_confirmation阶段、submitted/attention任务与已登记未解决问题；req.artifacts最近登记记录及相关工作已有摘要。最近登记不等于当前已验收/可交付，过期或旧版证据保留其适用性提示；不能把planned task.outputs作为实际内容。

加载/缺失：工程目录仅使用overview行已有status/counts字段与查看近况入口，不做每卡N+1读取以假装拥有完整阶段；选中工程首层使用已加载req全量快照。detailBusy显示正在更新，缺失数据写尚未读取/未记录，无问题记录只写未登记问题，不写顺利/无风险。多活跃工作列表呈现，下一步只是已知事实下的建议/查看入口，不表示Host允许启动。

使用现有Stage/Task/Attempt/Issue/Report事实与投影，区分无记录与无风险；多活跃阶段列出来，不把第一个当全工程唯一阶段；cancelled/optional/history按原范围规则。阻碍分已知前置与已登记问题，不表示Host最终ready。完成/暂停/取消有明确文字，不把任务完成自动升级为验收或工程交付。

专业任务/计划/阶段/成果/汇报/集成/活动继续可达；关键总览行动只导航/开既有表单，不创建隐式业务。计划交付与已有成果明显分名，空态说明当前无记录以及可去查看什么。成果主视图先已有业务名/已有描述或已提交工作摘要、文件类型/验证事实，再原始元数据。没有结果说明时如实写未填写，不能从预期输出生成已完成结论。

普通身份提示：先说明当前能浏览/不能修改及继续处理的去向，原caps.reason放技术层。可用官方ctx.get('uiWorkspace')?.openSession(requirement.leaderSessionId)导航到负责会话；这不是自动移交，身份仍由Host裁定。若公开可靠名称不可得用“负责推进的会话”，不编人名；内部ID可查。编辑存在时禁用可能卸载草稿的会话导航并说明先完成/取消，页内切换保留captured editor。

默认阶段key的Scope/Design/Implementation/Validation/Delivery提供业务名与说明，别名仅适用于keystone-default模板v1且原title恰为默认值；自定义模板/名称保留，原key/title可追溯。不修改服务端template或数据。工程/任务入口说明用途，普通表单用同一业务例子解释范围/不做什么/完成条件/检查办法，保留必需字段与明确选择的确认/交付策略。JSON/schema/reset仍在技术层。

## Color and Layout

作用域仅.ks-root，复用17个已inspect公共主题token。用蓝/靛主动作、青/绿工作与成果、amber待确认/前置、rose错误/注意，结合标题/底色/文字；disabled可辨且不误导可操作。用color-mix与公共bg/label/border alias适配明暗，无全局theme覆盖/私有darkclass假设。

总览分业务区域与重点；权限说明不是整页最强焦点。看板有明显列色与计数/状态，非空lane自适应1–3列且attention优先，空lane折叠为可查看状态而不挤占主内容，需关注在首层可定位；TaskDetails从窄卡抽出到任务页全宽区域，业务payload/caps/held条件仍原样。保持board/list入口与键盘访问。窄屏不以缩小正文/按钮达成，必要列滚动有可见入口，重要提醒不只藏右侧。焦点、按钮文字和错误提示明暗均实图核对，不声称未经测量的全无障碍符合。

## Formal File Contract

本轮实际Host inspect+installed文档/JS由task32核实：

- ctx.remote.workspaceFiles.stat(currentSessionId,localPath,signal)
- ctx.remote.workspaceFiles.read(currentSessionId,localPath,{offset:1,limit},signal)
- ctx.remote.workspaceFiles.readBytes(currentSessionId,localPath,{},signal)

均返回RemoteResult：ok:true,value或ok:false,error。Client不传WorkspaceFileScope对象；Host按wire sessionId的live/cold header派生workspaceRoot。文件可绝对/工作区外，仍走原fs读权限；官方拒绝最终symlink/目录。API assembly来自已声明dsh-api-remotes；消费方Client descriptor仍须显式inject remote.workspaceFiles，同现有remote.commands先例。无需另加包依赖、任意文件路由/Host服务/Tool。

WorkspaceFileBytes.value含absolutePath/version/bytes/offset/data:Uint8Array/eof。下载必须用readBytes完整options={}，不是range={}；不能拼分页read.text，其去最后换行。Host默认window2MiB/full32MiB/maxLines5000是默认值，不冒称部署当前配置，server too-large显式错误。

只从已登记artifact的uri/已有内容提供动作。首版接受明确的绝对本地/file URI；未锚定relative artifact位置显式提示补绝对位置，不根据查看者cwd猜原文件或借saved leader。file URI/本地路径转换有明确协议与错误，拒危险scheme/无效URI，不自动外部fetch；http(s)只作为显式用户外链，使用安全rel。来源位置可见但不抢正文，不把未验证远程地址当文件已取得。

只在用户点击时读取，不默认抓取所有文件或借leader身份。preview有界（建议最多256KiB），安全UTF-8文本/结构化已有摘要，HTML按文本不执行；部分预览明确标示。原内容JSON可以技术层查看，业务摘要不假造。

完整下载执行stat→readBytes{}→stat；仅当已知非负安全整数bytes，data为Uint8Array，offset=0、eof=true、data.byteLength=returned.bytes=pre.bytes=post.bytes，absolutePath与opaque file version前后都一致才交付。Artifact.version不是file.version，不可互换；双stat是变化检测而非原子快照/内容hash保证。若变化/缺失/拒绝/超限/不支持显式说明并提供重试，绝不把部分文件标成功。UI内存上限最高32MiB是新读取视图的产品上限，实际部署更小上限仍以Host错误为准，不能无限拼范围绕限制。Blob使用Uint8Array视图而非data.buffer，避免混入视图外字节。

已核官方业务错误包括workspace-file/not-found、not-regular-file（含symlink/directory）、not-text、too-large（details.limit）、gateway/bad-request、gateway/lookup-not-found、gateway/cancelled。权限/FS其它错误保留原code并友好说明，不能伪装not-found或绕路。RemoteResult业务失败与Promise装配reject均处理；取消属于局部操作终止，不表示成果失败。

下载用native字节Blob与安全文件名，临时URL回收；预览纯文本/已知安全显示，不执行文件。每个局部操作AbortController，artifact/currentSession/project切换及卸载会取消并防迟到结果覆盖；gateway取消不弹错误轰炸。不得影响writeBusy/pending/CAS/editor requestId。

## Validation and Rollback

| 目标 | 文件/测试缝 | 可验收事实 |
|---|---|---|
| OW-01/02 | 新总览投影、原taskLane/knownStageBlockers/项目counts与client-data.test | 无stage虚构/百分比/无风险推断；held/attention与范围正确 |
| OW-03 | 正式reader adapter、RemoteResult/nativebytes/版本/错误/取消测试 | 完整与部分明确、无HTML执行/静默截断，真实354B文件由UI取得且SHA一致 |
| OW-04/05 | CSS、MESSAGES、ActionForm/Workbench呈现 | 1440/390明暗、颜色/焦点/看板重点、普通人可解释，无未提交稿丢失 |
| OW-06 | 三独立角色+正式Docker包 | A真实普通规划提交，B解释进度/定位待关注，C预览/下载真实结果；不互读评价/不靠术语教程 |
| OW-07 | package/docs/installed/source/当前HOME前后证据 | 正式完整包身份、原数据/输出一致、owned环境与job收束 |

作者必要单元/静态/全回归后，非作者深度与简化复核冻结实际增量，发现必须由原作者修复并复审。正式Docker与三角色实际操作不能由单元pass代替；UI出现按钮不等于成功获取。基线0.2.1不可覆盖，新的发行按0.3.0准备，Core/存储无迁移，失败可正式装回保留基线。

## Implementation-Design Applicability

首选路径是单既有Keystone Client模块消费已存在官方文件读能力，无跨业务子系统新增接口、依赖顺序、领域生命周期/状态机/存储迁移变化，暂不生成七文件pack。唯一作者避免同文件竞争；读权限/Host文件生命周期由现服务拥有，本地暂态取消/Blob资源规则已在此显式给出。若task32证明须新增Host/API或权威范围，则本理由失效，需先补拓扑/权限/测试映射并复核，不能在实施时即兴扩大。

## Detailed Design Index

本文件承担单模块局部设计；research记录精确源/接口，tasks记录slice/责任，ordinary-design独立给就绪意见。没有空pack被当作设计就绪。
