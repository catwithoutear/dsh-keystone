---
artifact: design
status: draft
tags: [design]
description: "单 Client 呈现层重排：四页签、阶段脊柱、待确认主路径、成果/记录二级分段与紧凑视觉语言"
---
# Design

## Outcome and Boundaries

以 [requirements](requirements.md) UI-01..UI-07 为验收依据。改动集中在 `client.js` 呈现段、消息表与 `locale/en.json`、`locale/zh.json`；Host 侧 `src/*.js`、`index.js`、`cordis.patch.yml`、包清单依赖与权限路径不改。保留既有 `useWorkbench`、RPC/CAS、`ActionForm` 提交与版本冲突处理、`ArtifactFile` 完整下载校验。

## Information Architecture

| 层级 | 内容 |
|---|---|
| 工程目录 | 顶部返回会话/标题/工程计数/刷新/设置/新建；搜索与状态筛选；工程卡（标题、状态、目标、计数、工作区、打开、折叠技术信息）。 |
| 工程头部 | 返回工程列表/标题/工程状态/刷新/设置/操作菜单；目标一行；计数行（任务验收、计划交付、成果、待确认）与范围选择。 |
| 顶层页签 | 概览；工作（任务、阶段）；交付（计划交付、已有成果）；记录（汇报确认、集成、活动）。 |
| 概览 | “需要你处理”前置（待确认、待验收、需注意、问题）；“推进阶段”按公共工作/交付项分组显示真实阶段与状态；“正在做”；“最近成果”；折叠“工程信息”。 |
| 工作 | 任务看板/列表，搜索、状态筛选、新建任务；阶段面板保留启动/跳过/汇报/推进/重开及前置核对。 |
| 交付 | 计划交付（Story 边界与操作）与已有成果（内容、关联、文件预览下载、检查依据）；历史记录单独折叠。 |
| 记录 | 待确认汇报优先；阶段汇报、问题、决定、工作区与集成、活动记录按可折叠分区呈现。 |

原 8 个页签对应的面板全部保留，通过二级分段可达；概览/工作/交付/记录是导航层级，不是新的业务状态。

## Visual Language

- 参照 plugin-notes：紧凑顶部工具栏（返回、标题、计数胶囊、右侧图标动作、主按钮）、搜索行、卡片/列表、弹窗式编辑。
- 只用宿主 `--dsw-*` 令牌与 `color-mix`；主操作使用 `button-primary-fill`/`label-primary-foreground`，状态使用 success/warn/error/business/idle。
- 卡片 1px 边框 + 10px 圆角；不再使用整块重底色与大号彩色顶边；状态同时给文字与色点。
- 表单改为居中弹窗（`.ks-modal`/`.ks-dialog`），提交区吸底；任务详情同样弹窗化，页面主体不被编辑态挤占。
- 窄屏用容器查询改为单列；不缩正文。

## Preserved Contracts

- `useWorkbench` 的列表/详情/watch、错误 envelope、写入 pending/revision 不改。
- `ActionForm` 捕获快照、字段、JSON/高级模式、rebase 与 checkpoint 绑定原样保留；只换容器与文案。
- `artifactLocation`/`readArtifactFile`/下载字节与版本校验、当前会话身份、错误映射不改。
- 权限：`cap.canMutate !== true` 显示一行浏览模式与负责会话入口；不新增写通道。
- 读写范围选择仍通过 `storyScopeChoices`，导航仍使用原 panel 名（`tasks`/`stages`/`evidence`/`reports` 等），测试中的 scope 接线不变。

## Verification Seams

| 目标 | 方式 |
|---|---|
| 无回归 | `node scripts/check.mjs`、`node --test test/*.js`（226 项，含 Client 全部 helper/消费者断言）。 |
| 实际渲染 | 官方 DSH 0.2.2-alpha.2 容器，隔离 HOME，真实 seed 工程 + 待确认样例；1440×900 中文截图对照 0.3.0。 |
| 独立复审 | 非作者源级与体验复审，关注运行时错误、可访问性、合同保持与残余内容冗余。 |

## Rollback

0.3.0 发行归档（内容恢复版）、已安装 profile 与源基线 `.cache/ui-rework/baseline/` 保留；无数据迁移，失败可装回 0.3.0。本轮不自动安装 profile。
