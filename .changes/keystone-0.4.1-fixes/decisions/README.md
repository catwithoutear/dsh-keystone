---
artifact: decisions-index
status: draft
tags: [decision]
description: "Decision index."
---
# Decisions

- 本轮只改 Client 呈现/文案/格式化与测试；Host/Engine/Store/权限/文件读取合同不变。
- 只读工程的“人工确认”依据 Host `canDecide = actor.kind === 'user' && !binding`，属于既有产品行为；修复选“明确说明例外 + 其余写操作禁用”，不改 Host。
- 无模型/Git 环境不可达的成功路径不伪造；只修失败诊断、候选过滤与错误反馈。
