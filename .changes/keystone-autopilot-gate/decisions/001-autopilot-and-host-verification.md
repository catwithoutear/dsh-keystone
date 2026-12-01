# 决策 001：分层叠加而非破坏性重写

- **选择**：保留现有 32 动作底层契约与 SQLite schema 5 聚合格式，将 `report_stage` 缺省列表设为可选、通过聚合内新增字段和 `runtime` 内部动作扩展能力。
- **理由**：零迁移破坏风险，所有现有 491 项通过测试、CAS、幂等回执与 `USER_ONLY` 边界继续保持不变；同时将 LLM 日常心智负担压缩到声明需求/验收命令、写代码和审阅结果。
- **不变量**：`basis: 'host_run'` 严格限制仅 `actor.kind === 'runtime'` 可写；`checkpoint_decide` 永不由 Conductor 自动批准。
