---
artifact: change-index
status: reviewed
tags: [workflow]
description: "按 plugin-notes 参考重构 Keystone 界面：四页签层级、内容删减、阶段脊柱与待确认主路径"
---
# Change Workspace

## Task Summary

- Task: `keystone-ui-reset`
- Source: 2026-11-05 用户明确反馈 0.3.0 界面混乱、内容繁杂、未真正参考其他插件 UI、未体现插件核心理念，并要求直接改成去芜存菁的版本。
- Confirmed decisions: 只改 Client 呈现层（client.js、locale、既有 Client 测试）；保留 Host/Core/Store/RPC/CAS/草稿/权限/文件读取合同；参考 dsh-forge-studio 的 plugin-notes 面板语言；版本 0.4.0；不自动安装到用户 profile、不 commit/push/发布。

## Current Phase

- Phase: 已完成并已安装到当前 desktop profile（live 生效）。四页签与呈现层重写通过静态检查和 226/226 测试；正式 DSH 0.2.2-alpha.2 隔离容器完成中文界面、可写新建工程/任务、任务详情弹窗与 Escape、354 字节文件预览、暗色和 480px 窄屏实际渲染，无页面错误或空白页；非作者复审 READY_WITH_NOTES 的 P1/P2/P3 已处置并在最终包复测。
- Release: [0.4.0](../../dist/dsh-keystone-0.4.0.tgz)，166106B/22 成员，SHA-256 `9b45828fb40da3dc9c9996d55a4fd32dc79ab446cb95ea5f7bb0866c141a2adb`；其中运行资源与隔离容器实际安装的受测归档（166076B，SHA `4375022d2b95b17cb900f86a9d0b6379ec8717c2b2d3c17d54ed517e41449cb1`）逐字节一致（client.js `d476ad7a…`，locale 同源），差异仅本轮更新后的 README/验证记录文档。0.3.0 归档恢复原字节 SHA `068964c6…`。已通过 plugin_manager 安装到当前 desktop profile（0.3.0 → 0.4.0，live HMR applied，无 restart），当前 GUI 已实际显示 0.4.0 工程目录；Host 未重启、无 commit/push/发布。
- Owner: Lead 完成实现、版本、文档与最终核对；harness-engineer 完成隔离容器前后与最终采证；ui-reviewer 完成独立源级与体验复审。
- Follow-up 2026-11-05: 三角色（UI 设计师/产品经理/实际用户）在三个隔离 Docker 中逐项使用 0.4.0，覆盖清单全部 196 个唯一 ID；结论为 not ready / 不建议对外试用 / 有条件接受，共识 P1 包括嵌套弹窗、只读与人工确认矛盾、记录写入不可见、执行失败无诊断、中文界面英文校验/日期。详见 [role-panel 复审](reviews/role-panel-r01.md) 与 [汇总](../../.cache/roles/SYNTHESIS.md)。当前 desktop profile 的 0.4.0 仅建议内部使用，修复 P1 后再对外试用。

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | draft | UI-01..UI-07 本轮可观察验收信号 |
| [design](design.md) | draft | 信息架构、视觉语言、保留合同与验证缝 |
| [tasks](tasks.md) | reviewed | 实施、证据与未覆盖范围 |
| [reviews](reviews/README.md) | draft | 独立复审与截图证据索引 |
