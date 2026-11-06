---
artifact: task-slice
status: reviewed
tags: [implementation]
description: "0.1.1 发行清单、真实原生最小闭环与交付证据"
---
# Slice: release-validation

## Objective

把001..003组合成可安装首版，区分实现、执行、验收与交付，以可复核证据报告已覆盖范围和缺口。

## Scope

- Source design: requirements.md全部AC、design.md发行边界、已就绪方案/pack评审。
- Subsystem / Module: 发行与验证 / manifest、patch、scripts、docs和组合测试。
- 原实现 Changed surfaces: package.json、cordis.patch.yml、scripts/check.mjs、组合测试、README、docs和changes结果。
- 当前 task-11 write scopes: 根 README、docs/usage.md、docs/verification.md、changes根索引、reviews/、tasks/、dist/；仅发行文档/证据/包。全部运行源码、测试、manifest与已安装 r06 保持冻结。
- Non-goals: 不改 profile/配置/权限/provider/model，不再安装，不创建远程仓库、选择许可证、发布、推送或 commit；发行归档成员不调用 Keystone 业务，不冒充用户。

## Steps

- [x] 精确声明 DSH0.2.2-alpha.2、Node>=22.13，完整 exports/files，无外部运行依赖/安装脚本。
- [x] 原实现完成 static/check 和完整116/116；本次只复用原始材料，不重复全套。
- [x] 行为保持简化与非作者完整 r04 复核 READY_WITH_NOTES；0.1.1 r05/r06 patch独立复核 READY、26/26+7矩阵，原始结论归属保留。
- [x] 已授权 plugin_manager 安装0.1.1并applied；当前Root四Slots active；真实 native只读任务、独立Task验收、Story/报告/需求交付闭环完成。
- [x] 文档/每片Results/验收矩阵收口；最终20-file重pack及installed r06等同性检查通过，官方strict-layout和文档静态最终结果归档到下列JSON。

## Validation

- 已有完整命令：`node scripts/check.mjs`、`node --test`，Node24.21.0，均 exit0；116/116，包含fixture模块项。原始[patch JSON](../reviews/materials/verification-node24-patch.json)已解析复核。
- reviewer已有定向26/26 exit0和7组注册Tool.execute矩阵通过；精确shell命令未提供，不补造；Lead最终26/26复验结论见[转录](../reviews/materials/patch-review-r03-lead-transcript.json)。
- 现场Root工具create/query/run、真实spawn/结果落盘、Task检查、阶段推进、Story完成和deliver均来自已安装0.1.1；发行成员仅用Node SQLite `readOnly:true`及SELECT保存最终aggregate/history/receipts。
- 发行专属命令、退出码、20-file包检查与官方strict-layout结果见[本轮校验](../reviews/materials/release-validation-r01.json)和[最终包材料](../reviews/materials/package-0.1.1-final.json)，包含已修正的首次索引描述失败。
- 真实SQLite/Git及结构验证为verified (exact)；复杂原生时序/恢复自动化为partial (approximate)。GUI点击/明暗/窄屏not run (remote-only)，没有可连接Chrome；不造替代页面。

## Review

非作者 recovery-reviewer 的[完整代码r02](../reviews/release-code-r02.md)与[patch r03](../reviews/release-patch-r03.md)分别负责r04全范围及r05/r06空占位兼容。delivery-engineer只转录Lead交接结论、核验文件和发行证据。最终 r06 digest `6d8cf87801dc955cbd899396bd7d6cc81fcf2a231a9bfb6471f8206fd80ee21e`，25份源码/测试/资源逐项SHA/bytes无差异，安装态运行文件字节一致。未知Team恢复失败不推断原因，fresh reviewer成功不倒填旧历史。

## Rollback

禁用/卸载bundle保留工程 `.keystone` 和用户产物；本次不执行卸载。原0.1.0包、既有preinstall材料与文档前r06候选保留；归档不删除/移动旧候选，不修改已安装文件。

## Open Decisions

本轮实现与既有安装已获授权并完成；无新增产品决策。GUI视觉和更广现场范围作为明确缺口保留，不扩大授权到安装、发布或配置变更。

## Results

### 安装和入口

0.1.1 plugin_manager回执为application=applied、warnings=[]、packageResult.exitCode=0，见[Lead转录](../reviews/materials/installation-0.1.1-lead-receipt.json)。manager日志另有既有peer/deprecated泛警告，不改写为插件warnings。首次空registry由Lead参数错误造成、未改profile，显式npm registry后成功。旧workspace-write更窄参数的调用前拒绝不代表命令实际运行或文件写入失败；当前权限/配置未改。

Root当前四个requestedRoot.available=true，Keystone occupants active=true，main使用key=keystone，输入工具条id=keystone-shortcut。[Slots材料](../reviews/materials/live-slots-0.1.1.json)分开保存Root成功转录与本归档子会话4次10秒timeout；不将后者归因为inactive。[Host Config目录](../reviews/materials/host-config-0.1.1.json)直接读到include:keystone，schema status=absent，未声称已验证Config schema。Root实际create/query/run证明工具当前可用。

### 原生输出与业务闭环

- Requirement: `requirement-0cfbaac3-d4a2-4f82-8f0f-ec4f4a13e8f7`，revision18，status=delivered，`deliveredAt=2026-11-03T15:08:14.222Z`。
- Story: `story-bf3c5c34-72a5-4ffe-8f0d-094ce3ee62c0` completed；Task `task-5c34e326-b707-4f1c-b512-fdf7be1a0917`先submitted后accepted。
- Attempt: `attempt-c47a2cd2-aa27-472c-832b-bd42f5a0fc2f` completed；真实spawn child `1bd7f227-bdec-4f10-95e2-40ec4247511a`返回`KEYSTONE_SMOKE_OK`及工程cwd，actualCwd匹配。
- [原生全文](../reviews/materials/native-smoke-output-r01.json)354bytes、SHA `dfc4902050f262aeab2a73268f5ad4b37b96154ef10447f119d4787c552581f2`，与原文件和Attempt/Artifact outputMeta一致，truncated=false。[归档核验](../reviews/materials/native-smoke-verification-r01.json)保留初次缺末尾换行的exit1及修正后精确复验exit0。
- 工作report `report-194a825f-1e60-48e4-84d6-220a25e3db72`；交付report `report-0fee71cc-bc11-4649-9654-c0a29219f4b2`；共享artifact `artifact-bab4d00f-68b6-4f78-9aa3-f78fa1900c6d`；总体verification `verification-f6a2d764-77eb-43f4-a93f-9c3317a3b3ee`。
- [最终完整aggregate、18条history、18份receipts](../reviews/materials/live-smoke-final.json)由readonly SQLite取得（595148bytes，SHA `108aa74eb494925a67958d43996b176404bf0c048f0b02e7103aae7c886becb5`）；两个stage均completed且completionBasis=policy/autonomous，checkpoints=[]。业务动作只由Root执行，不把自主策略称为用户批准。

### 验收矩阵与保留限制

逐AC范围、状态和fidelity见[验收矩阵](../../../docs/verification.md)。三策略、复杂并发/取消/恢复/旧版本反例由自动化覆盖，原生边界是可控替身；当前现场仅一个只读任务的真实文档交付闭环。GUI实际点击、明暗/窄屏视觉未跑；未现场重启、未覆盖全部provider，不把静态检查、Slots active或单个smoke提升为这些结论。

### 最终发行归档

文档前 r06 candidate已保留在 `dist/dsh-keystone-0.1.1-pre-docs-r06.tgz`（108094bytes，SHA `01f1848f7366aae2ec2d8304c1b1ef62c489650f8f80e38b522b44f27be38c82`）。历史preinstall材料的cab8候选hash原样保留，不替换为当前候选。

最终文档包：`dist/dsh-keystone-0.1.1.tgz`，**110884bytes、20files**，SHA-256 **`c730bc249c8466e36219ebbc170a833e2d39ee84e30c7eeac5e5856d51a260c7`**。使用 bundled Node24 执行 bundled pnpm 的 `pack --pack-destination dist`，pack exit0；[完整包材料](../reviews/materials/package-0.1.1-final.json)保存绝对命令、stdout/stderr与20份文件的SHA/bytes。

归档中15份运行文件与源码、已安装r06和文档前候选逐字节一致；r06全部25份源/测试/资源hash和bytes在pack前后均通过。仅根README、usage、verification三个包内文档变化；requirements文档原样。manifest只有pnpm排版及键顺序规范化，JSON语义完全一致，源码/归档/安装态的规范语义SHA均为 `556a639df906d2668b363a52ca795512eb5028b3576a61535067f3f564d78d9c`。没有再安装。

[本轮校验材料](../reviews/materials/release-validation-r01.json)保存 `node scripts/check.mjs` exit0、官方 `harness-change-validate.js --change keystone-v1 --strict-layout`、规范JSON/本地链接静态检查和最终状态。官方首次发现两处Child Index描述不匹配（exit1/errors2/warnings0），已精确同步描述，并保留初次stdout与复验结果；不隐藏失败或称为文件权限问题。完整116/116未重跑。

单次已授权向reviewer索取既有证据的消息曾被自动审批拒绝，body未执行、未给具体原因；未重试，改由Lead提供已有结论完成归档，不影响本轮证据闭环。全部写入限task-11 scopes，无业务SQL写入、无业务工具调用、无profile/权限/provider/model变更，也无删除、移动、发布或commit。
