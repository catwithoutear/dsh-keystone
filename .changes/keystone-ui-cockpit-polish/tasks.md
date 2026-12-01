# 任务清单：`keystone-ui-cockpit-polish`

- [x] 建立隔离 worktree（`.worktree/feat/ui-cockpit-polish`）与变更记录骨架
- [x] 新增 `KEYSTONE_COCKPIT_HELPERS` 纯函数并补充单元测试
- [x] 更新 CSS 主题样式（零颜色字面量）、双语词条与各工作台视图组件
- [x] 重建 `client.js` 并运行 Node 22 / Node 24 全量 `check.mjs` + `node --test test/*.js`
- [x] 隔离 `0.2.2-rc.3` 桌面运行时 Chromium 实渲染、截图人工检视及 `.ks-readonly-banner` 对齐优化
- [x] 完成独立复审与全部 P1/P2/P3 闭环修复、补齐边界测试、复测 Node 22/24 与 `0.2.2-rc.3` UI、更新文档并准备提交
