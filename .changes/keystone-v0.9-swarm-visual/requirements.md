# 需求基线：`keystone-v0.9-swarm-visual`

## 目标
消除非代码阶段人工检查点的认知盲区，并将团队编排的异构分工、文件写边界控制、反证式行号评审与前置只读摸底纳入 Keystone 确定性治理内核。

## 验收条件
1. `report_stage`、`conclude_stage` 与 `register_artifact` 校验结构化 `visualBrief` 及实体锚点真实性，缺省时零幻觉合成 `source: 'synthesized'` 导读包并在检查点与汇报视图原生 SVG 渲染。
2. `Task` 与 `Story` 支持 `ownedPaths` / `forbiddenPaths`；同目录不相交写范围允许并发预约与派发，越界修改记录于 `gitSnapshot.scopeViolations` 并阻止自动验收。
3. `config` 与 `keystone_run` 支持 `worker` / `reviewer` 异构席位配置与原生 `outputSchema` 能力探测降级，升级 `path:line` 反证评审提示词。
4. `scaffold_audit` 幂等生成多轨并行只读摸底任务；`runtime` 保留多模态输出元数据并支持按能力透传给只读评审。
5. 严格遵守零第三方运行时依赖、`client.src.js` 零十六进制/rgb 颜色字面量、中英 `MESSAGES` 1:1 对齐、`USER_ONLY` 与 `expectedRevision` CAS 不变量。
