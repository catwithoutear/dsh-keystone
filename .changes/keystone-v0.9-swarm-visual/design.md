# 技术设计：`keystone-v0.9-swarm-visual`

- `src/scopes.js`：仓库相对路径模式归一化、段级乘积自动机重叠检测（`patternsOverlap` / `canCoWriteSameCwd`）与越界文件计算（`computeScopeViolations`）。
- `src/visual-brief.js`：阶段汇报 `visualBrief` 三级决议与基于聚合根真实实体/关系/验证/决策的确定性零幻觉合成（`synthesizeStageVisualBrief`）。
- `src/contracts.js` / `src/events.js` / `src/config.js`：补齐 `maxItems` 校验，扩展 `visualBrief`、路径边界、异构席位 `seatSpec` 与 `scaffold_audit` 契约及事件映射。
- `src/git.js` / `src/engine.js` / `src/runtime.js` / `src/conductor.js` / `src/delegation.js`：工作区脏文件指纹归因、多写者祖先快进、越界零 Token 打回、席位能力探测透传、`outputSchema` 双轨解析与反证式评审提示词。
- `client.src.js` / `locale/{en,zh}.json`：纯原生 SVG 分层布局算法（`layoutVisualBriefGraph`）与 `StageVisualBriefCard` 组件（支持桌面 `LR` / 窄屏 `TB`、上下游因果高亮、因果决策卡与可点击对象锚点）。
