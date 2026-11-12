---
artifact: evidence
status: final
tags: [evidence]
description: "Story 9 回归、独立复审处置与 0.7.0 文档/版本证据"
---
# Story 9 证据（回归、复审与 0.7.0）

## 独立复审（subagent，2026-11-11）

复审范围：design/design-system、`client.src.js` 的目标组件、docs/verification 0.7.0 节、CHANGELOG、README、package.json、story6/story8 证据。结论 `changes-required`。

| P1 | 位置 | 处置 |
|---|---|---|
| 编辑弹窗未聚焦首字段；容器可 Shift+Tab 逃出 | client.src.js | 已修：ActionForm 在 contract/draft 就绪后聚焦首个字段（`formRef` effect）；Tab 陷阱把对话框容器纳入首尾循环；**实测未取得**（只读会话无法打开表单），代码核对 |
| 导航后焦点落到 body | client.src.js | 已修：tabpanel `tabIndex=-1` + 切页签 effect 聚焦面板；工程打开同样聚焦 |
| 依赖图图例与节点填充不一致 | client.src.js | 已修：G6 填充改用 state-business/warn/idle/success，与图例同令牌；节点标签带类型前缀 |
| 可读文字仍用 label-tertiary（3.71:1） | client.src.js | 已修：`.ks-empty-line`、`.ks-lane-empty`、`.ks-form-advanced>summary` 改用 `--ks-text-muted` |
| Flow 柱状图仅颜色区分、无数值 | client.src.js | 已修：图例色块+文字、每柱 `aria-label`、每日数值表回退 |

## 文档/证据修正（复审发现）

- README 版本号改为 0.7.0；design-system 相对链接去掉多余 `../`；CHANGELOG 的焦点行描述与实现一致（现含 Story 归属与原因）。
- `docs/verification.md` 0.7.0 节：键盘行降级为“弹窗仅代码核对”；场景行改为 A 来自 `empty/` 独立运行、C 明确未覆盖；补充 `capture.sh` 与 `manifest.json`。
- `evidence/story8/README.md` 重写：删除“40 张页签截图”中不实的部分（重拍后 8 组概览与洞察 MD5 均不同），说明 G 与静态概览像素相同是 reduced-motion 预期，C 未覆盖，场景 D 的“证据已过期”行在折叠下方未入画。
- 复审指出的 `Evidence/story8` manifest 版本已从脚本写死 0.6.5 改为读取安装包版本，现为 0.7.0。

## 回归与门禁

| 检查 | 结果 |
|---|---|
| `node scripts/check.mjs` | 通过（18 模块、双语键、无颜色字面量、SVG 安全、manifest） |
| `node --test test/*.js` | **285 通过，0 失败** |
| `node scripts/build-client.mjs --check` | 通过 |
| `npm pack --dry-run --ignore-scripts` | 0.7.0，28 个成员 |

## 未覆盖

- 弹窗 Tab/Esc 实时测量（只读会话禁用操作按钮）。
- 场景 C 实时执行状态；780–820 中间宽度；真实模型质量与完整端到端验收。
