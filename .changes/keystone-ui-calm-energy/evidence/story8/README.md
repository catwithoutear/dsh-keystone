---
artifact: evidence
status: final
tags: [evidence]
description: "Story 8 四宽度、键盘、减少动画与场景矩阵（0.7.0 包）"
---
# Story 8 证据（响应式、可达性与场景复现）

采集包：`dsh-keystone-0.7.0.tgz`；镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`；驱动脚本 `capture.sh`（本目录，SHA-256 前缀 `256ae1f3`）；`manifest.json` 记录 44 个文件与包版本。

## 四宽度矩阵（工具测量）

亮/暗 × 1440/820/480/390 × 五页签，共 40 张。`overflow.jsonl` 中 8 组 `documentElement` 与 `.ks-root` 横向溢出均为 **0**；面板宽 1155/759/475/385。`overview.png` 与同宽 `insight.png` 的 MD5 均不同，确认概览页确实被重拍而不是残留页签。

## 键盘与减少动画

- 页签：`keyboard.jsonl` 记录聚焦页签后 `ArrowRight` 使 `aria-selected` 落在 Work，焦点仍在 `.ks-tab`。
- 减少动画：`reduced-motion.json` 记录 `matchMedia('(prefers-reduced-motion: reduce)')` 为 true、页签 `transition-duration: 0s`；`scenario-G-reduced-motion.png` 与静态概览像素相同是预期结果（只移除过渡）。
- 编辑/详情弹窗的 Tab 陷阱与 Esc 归焦**未取得实时测量**：容器会话为只读旁观者，操作按钮禁用，无法打开表单或详情弹窗；该路径仅为代码核对（`editorKeyDown`、`detailKeyDown`、`formRef` 首字段聚焦）。

## 场景 A–G

| 场景 | 证据 | 构造说明 |
|---|---|---|
| A 空工程 | `empty/projects-1440.png`、`empty/projects-390.png` | `SKIP_SEED=1` 的独立运行，不建任何工程 |
| B 多 Story | `light/1440/overview.png`、`work.png` | seed 工程（两条 Story，一条待验收） |
| C 执行中/未知 | **未覆盖（无实时截图）** | 只读会话不能派发；尝试用 raw DB 构造因读取校验失败已丢弃；仅 `test/client-data` 的 lane/reason 断言 |
| D 成果与过期 | `scenario-D-stale.png` | seed 后 `record_verification` + `update_story` 推进版本，Delivery→Results 显示「Inputs changed; review them before continuing.」；「证据已过期」行在折叠区下方未入画 |
| E 只读会话 | `light/1440/overview.png` 顶部横幅 | seed 会话非 leader，天然只读 |
| F 多主题多宽度 | 40 张矩阵 + `overflow.jsonl` | 同 seed、同主题成对 |
| G 键盘与减少动画 | `keyboard.jsonl`、`reduced-motion.json`、`scenario-G-reduced-motion.png` | 页签键盘测量 + reduced-motion 模拟 |

## 已知限制

- C 无实时执行状态截图；弹窗键盘未实测；780–820 中间宽度未覆盖；G6 节点标签在密集区仍有重叠，Story 6 的“Story 8 复核”结论是「保留为已知限制」，未改动布局算法。
- `scenario-C-dispatch.png` 只是点击前的工作页，不代表已派发；不应作为 C 的证据。
