---
artifact: research
status: draft
tags: [research]
description: "普通用户审查与现行正式文件能力的源证据"
---
# Research

## Sources

- 正式0.2.1包：dist/dsh-keystone-0.2.1.tgz，145133B/22成员，SHA23923a77fc45f317d5f8f7496fe5b141b2e7006fd7d88ed110154a7328fa7e97；Client SHA11c24e0faa1538fa0c487f02dc8b821fffba62e13d638dfb8580e778f871cf93。
- 只读三角色执行清单：.cache/docker-workbench/novice-review/environment/final-manifest.json、final-cleanup.json。3规划与1真实完成输入，4服务job collected0，原GUI PID2320341；全部业务行与354B输出原样。角色模拟不是实际人类招募。
- 关键实际中文图：user-first/002.png（普通填写停顿）；user-progress/002-stages.png、005-task-detail.png、007-grouped.png；user-results/005-delivered-artifacts.png、006-delivered-verification.png、008-delivered-confirmations.png，均在.cache/docker-workbench/novice-review/。
- 当前项目无.codegraph索引，main unborn；直接源文件与不可变归档比较，不能空diff免审。源/安装运行资源在只读审查结束时逐项未变。
- 2026-11-04本轮cordis_inspect_list精确发现Host workspaceFiles、Client uiWorkspace/sessions/theme及Theme17个公共token。

## Findings

1. 普通用户能辨局部状态，但需跨推进阶段/交付项/成果/汇报拼当前近况。Scope等默认阶段名、有效主会话/移交和session标识不能替用户说明要做什么/找谁。
2. 当前默认看板5列，右侧需处理裁切、长详情挤窄列；切列表确实缓解，但要用户先发现。项目名/权限提醒更抢眼，结果业务说明弱于元数据。
3. 真实已交付样例存在2个产物与通过记录；绿色交付/通过帮助辨认结案，但长file URI、作者JSON、内部ID排在内容前。实际文件未取得，不能把内容定位工具失败判成产品功能缺陷。
4. 配色主观并非三者都称难看：他们描述清爽但严肃/工具式，橙提醒和绿交付有局部作用；不等于亲和和关注点已满足，用户明确要求色彩更丰富。
5. 官方Host workspaceFiles精确合同：read(scope,path,range,signal)→WorkspaceFileText，readBytes(scope,path,options,signal)→WorkspaceFileBytes，stat(scope,path,signal)→WorkspaceFileStat。path可绝对/工作区外；scope为header-derived Session/workspaceRoot，读权限由原filesystem backend执行。bytes含absolutePath/version/bytes/offset/data:Uint8Array/eof。不可在Client伪造leader scope。
6. Client uiWorkspace.openSession(SessionTarget)是正式选择会话并显示Conversation的导航；不替人执行移交。角色当前草稿存在时必须保留，导航实现不能静默重建编辑请求。
7. UI既有文件读取Tool可复用。若正式Client读取成立，不需添加另一套Keystone文件权限/API；预览安全文本、下载临时Blob、有界数据和可理解错误由Client负责。

## Open Questions

task31/32的正式合同研究已闭合，task33设计READY_WITH_NOTES；不能用合同存在替代完整Client装配。R02真实GUI和完整代码复核给出以下修复证据，task42交原作者实施，task35/36等待新冻结。

## R02 Diagnosis and R03 Clarifications

| 观察与反馈循环 | 源路径/确认原因 | 最小修复与后验 |
|---|---|---|
| G1：R02真实current browse caller点击预览报cannot get property remote.workspaceFiles without inject。installed Client154bbf…精确匹配，文件读取尚未触达。 | client.js:2467只声明remote.commands；新增ArtifactFile:2040读取受Cordis依赖保护的remote.workspaceFiles。现有commands也是显式inject的本地先例。根因是本轮新增Client依赖声明遗漏。 | 同现有dsh-api-remotes assembly声明remote.workspaceFiles，不新建Host/API/包依赖；用新完整包重走真实预览/354B原生下载和SHA核对。 |
| F1：真实Engine允许两个同名Story，生产候选显示相同，提交value仍不同。 | referenceLabel与SchemaField候选重标注去掉原唯一可见后缀；见ordinary-code-r01.md及code-ordinary-r02-probes.json。 | 仅可见标签冲突时加稳定上下文/必要消歧，不把所有ID重新铺满；同名Story/Task/Stage与payload不变回归。 |
| F2：waiting_confirmation后登记新验证使旧report过期，current checkpoint被正确排除但attention=0。 | overviewFacts仅计算fresh checkpoint，遗漏仍需更新汇报/重新核对的stage；真实Engine以STALE_REPORT拒旧决定。 | 独立显示等待/终态needsReassessment待办与入口，仍禁止旧确认；真实Engine证据版本反例。 |
| F3撤回：原探针把全工程header函数手工接给overview，未复现真实接线。 | Lead从不可变R02归档50165…还原Client154bbf…；2363实际panels.projectOverview的onTasks仅setFocus/setTab，2376的setScope('*')只属header。原探针的人工组合不能证明生产回归。 | 保持正确实现，补实际panels→ProjectOverview→button的Story/shared/all与header区别回归；旧probe保留并标错误模型，不把它当产品缺陷。 |

G1现场为qa-task36-r02-reader-failure.json及真实failure PNG；五张R02布局图只证明该版本布局，不代R03。R02技术环境已关闭、唯一job已收exit0，业务表全行指纹与354B输出原样；角色与生产升级未开始。目录格式六项错误是Lead将两份diff/四份pack log放进受管materials所致，由Lead迁移到owned cache并保留原字节/SHA/映射，不归产品缺陷。

Q1业务基准决定：首版成果入口显式拒绝未锚定相对位置；不按当前查看者cwd猜原生产者位置，也不借saved leader。绝对本地/file URI继续经当前UI actor与原文件权限读取。官方服务本身仍可接受relative；本局部adapter拒绝的是未能确认来源基准的已登记artifact位置，不改官方API/权限。可可靠传递来源基准后再扩展，不为首版造跨平台resolver。

Q2公开导航合同：本目标早先Main Client Service.uiWorkspace实查openSession(target: SessionTarget): void；SessionTarget=SessionId|SubagentAddress。当前同步try/catch与此返回匹配，不因子会话一次Inspect timeout虚构Promise缺陷。

R03仍保留原最小方案与no-pack理由；这里只闭合依赖装配、局部路径歧义和已证呈现回归，没有待用户重复批准的架构选择。S2/S3可选简化暂不扩大本修复。
