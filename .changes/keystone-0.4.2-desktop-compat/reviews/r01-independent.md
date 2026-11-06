---
artifact: review-round
status: reviewed
tags: [review]
description: "0.4.2 desktop 兼容修复的独立深度复审与简化复审，含修复后复核"
---
# 独立复审 r01

独立 subagent，只读；主 agent 不在场时自行读源码/证据并运行检查。

## 第一轮深度复审：NOT_READY

| 级别 | 发现 | 处置 |
|---|---|---|
| P1 | 初版 `releaseColdChild` 在 desktop 缺失 `drainChildren()` 时调用 `drainDescendants([parent])`。该 API 是整树 teardown，会把仍在继续的主会话加入 `closingRoots`，直到主会话销毁前拒绝新的 subagent 启动，导致后续 Keystone dispatch 全部 `DRAINING`。 | 已移除整树调用。desktop 路径只 `interruptChild(...)` 精确子会话并以 `RUNTIME_UNCONFIRMED` 保留 unknown；不关闭主会话准入。 |
| P1 | 当时候选/最终 tgz 早于最后一次源码修改，归档不包含已复审代码；Docker/截图证据也早于该修改。 | 重新打包 r02 并复跑 Docker/精确运行时验证（见 `tasks.md`）。 |
| P1 | 崩溃章节声称“Keystone 未被打开/插件空闲”，但会话证据显示 14:29 已打开并返回 1 个工程、14:34 进入设置页；且 0.4.1 是热应用到运行两天的宿主。 | 重写 `docs/verification.md` §3、`diagnosis.md` §3、README；改为“崩溃前插件已活动；因果未证实；探测非唯一关联；不宣称排除”。 |
| P2 | 测试计数写成 240/237+3 与当时实际 241/237+4 不一致。 | 代码收敛后实际 240（237+3），文档已同步。 |
| P2 | 说明表遗漏 `targetListed` 守卫，且与后文矛盾。 | 该守卫随整树路径一起删除；说明表改为 interrupt-only。 |
| P2 | schemastery peer 被写成导致 0.4.1 安装被拒；实际门禁只报 `engines.dsh`，peer 是 optional。 | 改为“声明不匹配（optional，未在安装门禁报错）”。 |

## 修复后复核：READY_WITH_NOTES

- 无 `src/` 级 P1；`releaseColdChild` 不再调用 `drainDescendants`，authority 使用真实父会话；desktop 路径保持 `unknown`。
- 剩余的 P2 是 `docs/verification.md:3` 仍保留“早于 Keystone 首次打开”旧句；已改为“Keystone 已打开并返回工程约 12 分钟后”。
- P3（已记录/处置）：测试 fixture 的 parent authority 区分（引擎在换负责人后禁止 agent 冒充旧 parent 取消，实际不可达，保留简单断言）；desktop 与 npm 同版本号但构建不同的措辞（已改）；schemastery 行（已改）；“任一项不满足即拒绝”措辞（已改）；Docker 证据留存（已加 `result.json`/`manifest.json`/`bundle.sha256`）。

## 简化复审

- 第一轮：SIMPLIFY。指出 dead `otherSessionIds` payload、重复 authority 映射、dead `signal`、可合并的冷停止测试、fixture 未记录 drain。
- 处置：删除整树分支及 payload；新增 `interruptChild` 统一授权映射；移除 `signal`；冷停止测试合并为两条；fixture 增加 `drains` 记录并简化测试。
- 复核：KEEP_AS_IS（`src/service.js`、`src/runtime.js`）；仅提示 `docs` 旧表行与归档重建，均已处理。
