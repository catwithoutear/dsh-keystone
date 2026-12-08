/**
 * Read-only proposal-gated reflection synthesizer (`/learn` equivalent).
 * Distills repeated scope violations, host verification failures, checkpoint
 * change requests (including inline annotations), and resolved/open issues
 * into a human-reviewable `learning_proposal.md` draft without silent memory mutation.
 */
export function synthesizeLearningProposal(requirement) {
  const req = requirement ?? {};
  const scopeCounts = new Map();
  const verifyFailCounts = new Map();
  const reviewBounceNotes = [];
  const checkpointFeedback = [];
  const issuePatterns = [];

  for (const attempt of req.attempts ?? []) {
    for (const file of attempt?.gitSnapshot?.scopeViolations ?? []) {
      scopeCounts.set(file, (scopeCounts.get(file) ?? 0) + 1);
    }
  }

  for (const v of req.verifications ?? []) {
    if (v?.result === 'failed') {
      const key = String(v.check || v.hostProof?.command || 'unnamed-check');
      verifyFailCounts.set(key, (verifyFailCounts.get(key) ?? 0) + 1);
    }
  }

  for (const task of req.tasks ?? []) {
    if (task?.review?.decision === 'changes_requested' && task.review.summary) {
      reviewBounceNotes.push(`- **${task.title}**: ${task.review.summary}`);
    }
  }

  for (const cp of req.checkpoints ?? []) {
    for (const hist of cp?.decisionHistory ?? []) {
      if (hist.decision === 'changes_requested' || (Array.isArray(hist.annotations) && hist.annotations.length > 0)) {
        const annLines = (hist.annotations ?? []).map(a =>
          `  - [${a.targetType}${a.targetLabel ? ` · ${a.targetLabel}` : ''}] ${a.comment}`);
        checkpointFeedback.push(
          `- **Checkpoint (${hist.decision})**: ${hist.reason || '未填写说明'}${annLines.length ? '\n' + annLines.join('\n') : ''}`
        );
      }
    }
  }

  for (const issue of req.issues ?? []) {
    if (issue?.title) {
      issuePatterns.push(`- **[${issue.severity || 'advisory'} / ${issue.status || 'open'}] ${issue.title}**: ${issue.resolution || issue.detail || ''}`.trim());
    }
  }

  const topScopes = [...scopeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topVerifyFails = [...verifyFailCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const findingsCount = topScopes.length + topVerifyFails.length + reviewBounceNotes.length + checkpointFeedback.length + issuePatterns.length;

  const lines = [
    `# Learning Proposal: ${req.title || req.id || 'Keystone Project'}`,
    '',
    '> 此草案由 Keystone 只读复盘引擎基于真实事件与门禁记录提炼，**不会自动写入全局规则或记忆**；请人工审阅删改后再沉淀至项目 `AGENTS.md` 或领域 Skill。',
    '',
  ];

  if (findingsCount === 0) {
    lines.push('## 复盘结论', '', '当前工程尚无路径越界、实跑门禁失败或人工打回记录，暂无需新增约束规则。');
  } else {
    if (topScopes.length > 0) {
      lines.push('## 1. 建议纳入 `forbiddenPaths` 或显式隔离的高冲突文件', '');
      for (const [file, count] of topScopes) {
        lines.push(`- \`${file}\`（触发越界拦截 ${count} 次）`);
      }
      lines.push('');
    }
    if (topVerifyFails.length > 0) {
      lines.push('## 2. 建议固化为前置自检命令的失败门禁', '');
      for (const [check, count] of topVerifyFails) {
        lines.push(`- **${check}**（失败 ${count} 次）`);
      }
      lines.push('');
    }
    if (checkpointFeedback.length > 0) {
      lines.push('## 3. 人类审阅与行内批注沉淀（偏好与红线）', '');
      lines.push(...checkpointFeedback.slice(0, 10), '');
    }
    if (reviewBounceNotes.length > 0) {
      lines.push('## 4. 独立审查与对抗测试打回摘要', '');
      lines.push(...reviewBounceNotes.slice(0, 10), '');
    }
    if (issuePatterns.length > 0) {
      lines.push('## 5. 工程问题与协同决议', '');
      lines.push(...issuePatterns.slice(0, 10), '');
    }
  }

  return {
    requirementId: req.id ?? null,
    title: `Learning Proposal · ${req.title || req.id || 'Project'}`,
    findingsCount,
    categories: {
      scopeViolations: topScopes.length,
      verificationFailures: topVerifyFails.length,
      checkpointFeedback: checkpointFeedback.length,
      reviewBounces: reviewBounceNotes.length,
      issues: issuePatterns.length,
    },
    markdown: lines.join('\n').trim() + '\n',
  };
}
