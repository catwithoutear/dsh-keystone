---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "实现边界、自检与实现前非作者复核入口"
---
# Constraints and Self Check

## Constraints

| Constraint | Applies to | Enforcement |
|---|---|---|
| 单一业务事务权威 | store/service | 不拆库，location/import 与事实同事务 |
| 执行与验收分离 | board/core | lane 纯派生、held 时不提供可验收假象 |
| 旧源不覆盖 | import | readonly snapshot、指纹、冲突拒绝、留原件 |
| 一份宿主 UI/Schema | config/client | 公开 Host peer 与 React、禁止私有UI导入 |
| 无伪造视觉通过 | Docker | 真 dsh web、BOOT、实际按钮、截图 |
| 资源可归属 | 全部 | 独立缓存/容器label/changes，最终清理 |

## Self Check

| Check | Result | Evidence | Follow-up |
|---|---|---|---|
| Requirement→implementation trace | 已映射 | 01/06 | reviewer核对 |
| Stable anchors | 已列出 | 02 | 随实现核对 |
| Verification phase distinction | 计划为主 | 06 / research | 不提前写通过 |
| Document integrity | 待 validator | tool-generated pack | 冻结前运行 |
| Circular/catch-all ownership | 单向依赖、storage职责有界 | 02/03 | 非作者复核 |
| Subsystem/module split | Host/Core/Client/验证已分 | 02 | 无 |
| File/test seam | 显式 | 02/03/06 | 增量测试 |
| Failure/rollback | 显式 | 04/05 | 故障场景 |
| Incremental verification | 有依赖步骤 | 06 | 原回归+真实UI |

非作者设计 review READY 前不派发生产代码；缓存探针和旧版本真实截图可独立推进。完整 pack index 保留工具生成的文件清单。
