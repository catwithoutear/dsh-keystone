---
artifact: decision-record
status: draft
tags: [sync]
description: "外部事实连接器暂缓实施；手工基线与重启条件"
---
# 外部事实连接器决策：暂缓实施

## Decision

**暂不实施 GitHub/GitLab 外部事实连接器。**

- 不新增 schema、连接器模块、Cordis 子插件、凭据配置、网络请求、UI 或测试。
- 不把连接器作为当前 D 的交付项；D 以 Flow、设计格式和现有手工外部证据为边界。
- 先做**手工证据基线**，用真实使用数据判断必要性；基线本身也不写代码。
- 如果基线证明必要，第一版只做**一个系统的只读证据入站**，优先 GitHub；不做 GitLab 双连接器，不做双向同步。

本记录是“暂缓”决策，不是永久否决。重新评估必须由具体证据触发，而不是路线图完整性。

## Context

- 产品当前是单用户本地使用；老杨确认没有保密性需求，也不会有多个真实用户同时编辑 requirement。ACL 已明确不做。
- Keystone 已有手工证据路径：`record_verification` 的 `external_record`、artifact URI/hash、integration 的 commit/tree、release 的 `Release <target>` 验证。没有连接器不会失去记录能力，只会增加手工转录成本。
- 技术可行性已评估：DSH/Cordis 支持同包内 `ctx.plugin` 子插件；`ctx.credentials` 可托管 PAT；Host 可发 HTTP；但 DSH 的 `ctx.web.fetch` 不带认证头，GitLab 没有现成 forge provider，GitHub 的 experimental forge 也不是默认安装。
- 真正成本在证据模型，不在 HTTP：结构化外部证据、外部 revision、幂等、版本失效、审计、信任边界都需要先定；先做连接器会把未经验证的模型固化。
- 连接器是长期维护面：GitHub/GitLab API 版本、token/scope、限流、自托管地址、分页、错误分类，都会持续产生成本。

## Alternatives Considered

| 方案 | 描述 | 结论 |
|---|---|---|
| A. 继续手工登记 | 用现有 `external_record`/artifact/link 记录证据 | **当前选择**；先量化痛点 |
| B. GitHub 单连接器 | 只读 PR/checks/commit，同包子插件 | 条件触发后的第一候选 |
| C. GitHub + GitLab 双连接器 | 两个系统同时支持 | 暂缓；维护面和模型风险翻倍 |
| D. 独立安装的子插件包 | 连接器独立 bundle，通过公共 Keystone 服务接入 | 暂缓；需稳定公共 API、版本矩阵、双包安装 |
| E. 双向状态同步 | 外部状态与 Keystone 双向 | 不做核心事实 |

## Why Not Now

1. **必要性未证明**：没有证据表明手工登记已经成为高频、易错或审计阻塞；连接器可能只是“看起来完整”。
2. **单用户收益有限**：没有多人协作/权限隔离，连接器主要节省转录时间，不足以支撑 schema 和长期维护成本。
3. **模型未定**：外部证据的字段、绑定、幂等、失效规则还没有真实样本；先写连接器会本末倒置。
4. **维护成本长期化**：GitHub/GitLab API、凭据、限流、自托管差异都需要持续跟进；一旦发布就是产品承诺。
5. **安全面扩大**：网络、token、外部 URL、日志脱敏、SSRF/allowlist 都是新增攻击面；没有明确需求时不值得引入。

## Manual Baseline

在不写代码的前提下，记录 2 周或 10–20 条真实外部证据样本：

| 记录项 | 目的 |
|---|---|
| 工程/需求 | 哪类工作最需要外部证据 |
| 证据类型 | CI/PR/issue/release/scan/design |
| 外部 ID、URL、revision/hash | 是否已有稳定身份 |
| 登记耗时 | 手工成本是否显著 |
| 是否抄错/漏链/过期 | 错误类型和频率 |
| 审计时是否真的需要自动追溯 | 必要性核心 |

样本应来自真实交付，不使用虚构数据。

## Revisit Triggers

满足以下至少两项，才重新评估实施：

1. 每周多次登记外部证据，手工转录明显耗时或出错。
2. 审计/交付要求能精确追溯到 pipeline、commit、release；现有手工链接经常缺失。
3. 外部系统是权威源，且需要持续判断证据是否过期。
4. 已确定只接一个系统，API/凭据/网络稳定。
5. 愿意长期维护 token、API 版本和限流。

## If Approved Later

最小范围，按顺序：

1. 先定 `external_evidence` 契约：provider、resourceType、externalId、revision、url、observedAt、payloadHash、summary、rawRef；唯一键和事件。
2. 只做 **GitHub 只读**连接器：PR、checks、commit；PAT 走 `ctx.credentials`；不自动通过验收。
3. 同包 Cordis 子插件，通过窄 `ConnectorHost` 接口写证据；不做独立安装包。
4. GitHub 验证后再评估 GitLab；GitLab 需要 API v4、自托管 base URL、分页和限流。
5. 不做 webhook、不做外部写回、不做双向状态同步；这些需要单独决策。

## Consequences

- Positive: 避免在需求未证明时引入 schema、网络和凭据维护面；保留手工证据路径。
- Negative: 外部证据仍需手工登记；D 不包含连接器交付。
- Follow-up: 完成手工基线后，由老杨决定是否进入“最小连接器”评估；未触发前不排期。
