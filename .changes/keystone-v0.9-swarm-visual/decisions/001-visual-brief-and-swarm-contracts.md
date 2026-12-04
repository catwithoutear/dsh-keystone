# 决策 001：采用语义 JSON + 客户端确定性 SVG 布局，而非手写原始 SVG

- **背景**：大模型直接手写 SVG 易出现中英文混排坐标重叠及硬编码 `#rrggbb` 色值，破坏深浅色主题与窄屏可读性。
- **决策**：Agent 提交受 Schema 与锚点存在性校验的 `visualBrief` JSON（或缺省由 `src/visual-brief.js` 从真实记录合成），由客户端 `layoutVisualBriefGraph` 动态计算分层坐标并绑定 `--ks-*` 主题变量。
- **收益**：零第三方依赖、零坐标幻觉、支持点击节点追踪因果链并一键跳转真实 Keystone 实体。
