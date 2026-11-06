---
artifact: research
status: reviewed
tags: [research, compatibility, plugin]
description: "当前宿主的只读接口核对、能力比较与事实缺口"
---
# 当前事实与接口证据

## 目录与知识检索

- 初始 `pwd; ls -la`：项目为 `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`，目录为空，不属于其他 Git 仓库。本次初始化独立 main。父目录未发现额外 AGENTS；应用用户提供的全局约定。
- CodeGraph 明确返回无 `.codegraph/`，本轮不再调用/不初始化索引，使用当前文件证据。
- Mnemon Documents 执行 `DSH Keystone dsh-keystone 工程协作 设计 需求 插件` 查询，无记录；没有选择/初始化额外知识 provider，不检索无必要的历史，不写运行时记忆。Codebase receipt schema 对应其自身 find/HTTP producer，不能伪造为 Mnemon 回执；此处保留工具真实无命中结果作为检索证据，未据此推断项目决策。
- change CLI 不在 PATH；在既有 agent-harness-core/bin 中找到并只作为开发工具调用，state_root/code_root 均指此项目。resolve 返回 source=state-root，is_linked_worktree=false。插件运行/发行与此工具目录无关。

## 已核对的公开契约

所有服务名和方法先经 `cordis_inspect_list`/`cordis_inspect_query`，未把 Inspect 当业务调用。

| 能力 | 已核对事实 / 精确来源 |
|---|---|
| Host 包版本 | `/opt/DeepSeek Harness/resources/app.asar/dsh/package.json`：0.2.2-alpha.2 |
| 原生执行 | Service subagents；Config include:subagent 定位 README。`startActivation` request 有 cwd/parent/prompt，顶层 signal+delivery；local 可预分配 childId；result Promise 与 dispose 分开 |
| 停止语义 | interrupt 是取消请求非完成；signal 仅发布前；end 是 emit observe-only，不可直接当验收成功；cleanup 与 result 可能不同 |
| Agent 身份/运行 | Service agents.get 只查 live；Agent 状态 idle/running，不存在用 disposed/completed 代替工程状态的契约 |
| 工作目录 | Service workingDirectory.get(session) 才是当前值；header.cwd 是原始值；ensure/set 会写运行事实，不当只读查询用 |
| 冷核对 | sessionQuery.observeSession(childId,{signal,projectionMode:'all'})，finally Symbol.dispose；prepared 可能补 interrupted，不视为自然成功；NOT_FOUND/损坏/冲突保留 unknown |
| 人类命令 | Service commands.register，handler({commandId,agent,rawInput,attachments,signal})；command/run/done 有真实来源，rawInput 先 trim |
| UI 远程命令 | `ctx.remote.commands.execute(sessionId,line,[],signal)` 返回 RemoteResult，再 value.result.kind；Client inject remote/remote.commands，manifest ordering @deepseek-ai/dsh-api-remotes |
| tools | Service tools.register：parameters/output.schema/output.render/execute；返回 JSON 事实，不仅文本成功声明 |
| systemPrompt | section/context 是官方贡献入口，不覆写 assemble、不订阅高频 token |
| 存储比较 | storageDomain.open 的 KV table.put/update 无多对象/审计事务承诺。Node 24.21.0 实测 `node:sqlite` SQLite 3.53.4，可用同步事务边界 |
| UI 席位 | main keyed、sidebar.panellist、conversation.view、conversation.input.left 及所需 registration/props 逐一查询；新 key 不覆盖现有 |
| locale / theme | Client locale.register/bind/subscribe；已核对 live --dsw-alias-bg/base/layer、border、label、brand、state tokens |

## 主面板的标准 hook

main 不是 session scope。runtime-scout 对已定位 shipped Client 生产者和调用者闭环核对：

- `props.useSessions(s => Object.values(s.byId).find(row => (row.retainedBy.mainView ?? 0) > 0)?.id)` 是 ui-layout 的实际 active-session 选择法；无 retained main session 时不随意选第一项。
- `props.usePanelInfo(info=>info.activePanelId)`；snapshot 只有 activePanelId，null 表示 Conversation。
- useSessions snapshot 是 `{ids,byId,phase,projectionsBySession}`；不是内部 manager 的 items/state/error。byId row 使用 id/displayTitle/running/retainedBy/cwd 等；某些 fallback 不在 ids，running fallback 也不证明真实 Host 状态。
- 来源：dsh-client-ui-layout/lib/client.js:57-62,394,635-639；dsh-api-session-controller/lib/client.js:3834-3848,4175-4255。不导入这些内部实现，仅使用正式注入的 hook。

## Notes 参考与 UI 边界

Config 精确定位 `@zzerx/dsh-plugin-notes`，读取其 README:3,17-30,47-59：侧栏入口、输入左下角快捷入口、中间工作台、返回会话。只借鉴交互组织，不复制笔记功能、不通过其他插件 DOM/样式估计放置。当前 main 与 sidebar slot 支持上述方式；会话 View 是补充入口。

## Minimal implementation disposition

1. 配置/既有 Notes 不能表达多 Story、版本确认与交付完成语义，需要独立业务内核。
2. 原生 Subagent 完整满足执行机制，复用 startActivation，不另造 LLM/Teams/worker runtime。
3. SQLite 用运行时标准库提供事务、CAS、幂等回执和持久审计；KV 无等价多写事务，不引入 ORM/native npm 模块。
4. Git 用固定只读 execFile 命令验证事实，不实现 Git，不伪造 worktree 沙箱。
5. UI 用 React Slots 和标准 hook/locale/theme，不起额外服务、不嵌 iframe、不 require 私有 UI 模块。

保护性自定义规则只留在 engine：完成守卫、版本新鲜度和用户身份边界。如果删除它们，原生运行结束将错误替代工程验收；宿主没有等价业务规则。store 只负责事务，不再独立维护业务状态。

## 验证缺口（实现前）

尚未运行实际插件、GUI 或真实 LLM 任务；不把契约查询视为这些验证。delegated Client Inspect 多次超时，由 Lead 的 live inspect 与 shipped 标准 hook 实现补证；部分包未打包声明文件，不猜路径。实际 Node/Electron 内置 SQLite 和 metadata 必须在安装后验证。非 spawn/external provider 的冷恢复不在已确认支持内。
