import { activeRelations, storyDependencies, taskDependencies } from './relations.js';

function clipChars(value, max) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  return text.length <= max ? text : text.slice(0, Math.max(1, max - 1)).trimEnd() + '…';
}

export function synthesizeStageVisualBrief(r, stage, { artifactIds = [], verificationIds = [], summary = '', risks = [] } = {}) {
  const modeByStage = {
    scope: 'causal',
    design: 'architecture',
    implementation: 'flow',
    validation: 'causal',
    delivery: 'flow',
  };
  const mode = modeByStage[stage.stageKey] || 'flow';
  const nodes = [];
  const edges = [];
  const nodeSet = new Set();
  const edgeSet = new Set();

  const pushNode = node => {
    if (!node?.id || nodeSet.has(node.id) || nodes.length >= 24) return false;
    nodeSet.add(node.id);
    nodes.push(node);
    return true;
  };

  const pushEdge = edge => {
    if (!edge || edge.from === edge.to || !nodeSet.has(edge.from) || !nodeSet.has(edge.to) || edges.length >= 48) return;
    const key = `${edge.from}->${edge.to}:${edge.kind}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    edges.push(edge);
  };

  const story = stage.storyId ? (r.stories ?? []).find(st => st.id === stage.storyId) : null;
  const entryId = story ? `story:${story.id}` : `req:${r.id}`;
  const workspace = story?.workspaceId ? (r.workspaces ?? []).find(w => w.id === story.workspaceId) : null;
  const entrySub = workspace
    ? `${workspace.branch || 'worktree'} @ ${String(workspace.head || '').slice(0, 8)}`
    : story ? story.goal : `${r.delivery?.kind ?? 'delivery'} · ${r.policy?.mode ?? 'policy'}`;

  pushNode({
    id: entryId,
    label: clipChars(story ? story.title : r.title, 76) || stage.title,
    ...(clipChars(entrySub, 120) ? { subtitle: clipChars(entrySub, 120) } : {}),
    kind: 'entry',
    layer: 0,
    status: 'done',
    ref: { type: story ? 'story' : 'requirement', id: story ? story.id : r.id },
  });

  const stageTasks = (r.tasks ?? []).filter(t => t.stageId === stage.id && t.status !== 'cancelled');
  const visibleTasks = stageTasks.slice(0, 10);
  const overflowTaskCount = Math.max(0, stageTasks.length - visibleTasks.length);

  for (const t of visibleTasks) {
    const latestAttempt = (r.attempts ?? []).findLast(a => a.taskId === t.id);
    const changedCount = latestAttempt?.gitSnapshot?.changedFiles?.length ?? 0;
    const scopeHint = Array.isArray(t.ownedPaths) && t.ownedPaths.length ? t.ownedPaths.slice(0, 2).join(', ') : '';
    const subParts = [
      changedCount > 0 ? `${changedCount} files` : '',
      scopeHint,
      t.outputs,
    ].filter(Boolean).join(' · ');
    pushNode({
      id: `task:${t.id}`,
      label: clipChars(t.title, 76),
      ...(clipChars(subParts, 120) ? { subtitle: clipChars(subParts, 120) } : {}),
      kind: 'module',
      status: t.status === 'accepted' ? 'passed' : t.status === 'running' ? 'active' : 'planned',
      ref: { type: 'task', id: t.id },
    });
    const deps = taskDependencies(r, t);
    if (!deps.length) pushEdge({ from: entryId, to: `task:${t.id}`, kind: 'flow' });
  }

  for (const t of visibleTasks) {
    for (const depId of taskDependencies(r, t)) {
      if (nodeSet.has(`task:${depId}`)) pushEdge({ from: `task:${depId}`, to: `task:${t.id}`, label: 'depends', kind: 'depends' });
      else pushEdge({ from: entryId, to: `task:${t.id}`, kind: 'flow' });
    }
  }

  if (overflowTaskCount > 0) {
    const moreId = `tasks:more:${stage.id}`;
    if (pushNode({
      id: moreId,
      label: `+${overflowTaskCount} tasks`,
      subtitle: clipChars(stage.title, 120),
      kind: 'module',
      status: 'done',
      ref: { type: 'stage', id: stage.id },
    })) {
      pushEdge({ from: entryId, to: moreId, kind: 'flow' });
    }
  }

  if (!stage.storyId && ['scope', 'design', 'delivery'].includes(stage.stageKey)) {
    const stories = (r.stories ?? []).filter(st => st.status !== 'cancelled').slice(0, 8);
    for (const st of stories) {
      pushNode({
        id: `story:${st.id}`,
        label: clipChars(st.title, 76),
        ...(clipChars(st.scope, 120) ? { subtitle: clipChars(st.scope, 120) } : {}),
        kind: st.workspaceId ? 'store' : 'module',
        status: st.status === 'completed' ? 'done' : st.status === 'active' ? 'active' : 'planned',
        ref: { type: 'story', id: st.id },
      });
    }
    for (const st of stories) {
      const deps = storyDependencies(r, st);
      let linked = false;
      for (const dep of deps) {
        if (nodeSet.has(`story:${dep.storyId}`)) {
          pushEdge({ from: `story:${dep.storyId}`, to: `story:${st.id}`, label: dep.stageKey || 'depends', kind: 'depends' });
          linked = true;
        }
      }
      if (!linked) pushEdge({ from: entryId, to: `story:${st.id}`, kind: 'flow' });
    }
    for (const rel of activeRelations(r, { kind: 'contract_with' })) {
      const fKey = `${rel.fromType}:${rel.fromId}`;
      const tKey = `${rel.toType}:${rel.toId}`;
      if (nodeSet.has(fKey) && nodeSet.has(tKey)) pushEdge({ from: fKey, to: tKey, label: 'contract', kind: 'depends' });
    }
  }

  const verifications = verificationIds
    .map(vId => (r.verifications ?? []).find(v => v.id === vId))
    .filter(Boolean);
  const hostRuns = verifications.filter(v => v.basis === 'host_run');
  const chosenGates = (hostRuns.length ? hostRuns : verifications).slice(0, 4);
  for (const v of chosenGates) {
    const gId = `ver:${v.id}`;
    const sub = v.hostProof
      ? `${v.hostProof.command} (exit ${v.hostProof.exitCode}, ${v.hostProof.durationMs}ms)`
      : `${v.basis} · ${v.result}`;
    if (pushNode({
      id: gId,
      label: clipChars(v.check, 76),
      subtitle: clipChars(sub, 120),
      kind: 'gate',
      status: v.result === 'passed' ? 'passed' : v.result === 'failed' ? 'blocked' : 'warning',
      ref: { type: 'verification', id: v.id },
    })) {
      const targetNodeId = `${v.targetType}:${v.targetId}`;
      if (nodeSet.has(targetNodeId)) pushEdge({ from: gId, to: targetNodeId, label: v.basis === 'host_run' ? 'host_run' : 'guards', kind: 'guards' });
      else pushEdge({ from: entryId, to: gId, kind: 'guards' });
    }
  }

  const stageIssues = (r.issues ?? [])
    .filter(i => i.status === 'open' && (i.stageId === stage.id || (i.storyId && i.storyId === stage.storyId)))
    .slice(0, 2);
  for (const iss of stageIssues) {
    const rId = `issue:${iss.id}`;
    if (pushNode({
      id: rId,
      label: clipChars(iss.title, 76),
      ...(clipChars(iss.detail, 120) ? { subtitle: clipChars(iss.detail, 120) } : {}),
      kind: 'risk',
      status: iss.severity === 'blocking' ? 'blocked' : 'warning',
      ref: { type: 'issue', id: iss.id },
    })) {
      pushEdge({ from: rId, to: entryId, label: iss.severity, kind: 'causes' });
    }
  }

  for (const [idx, riskText] of (risks ?? []).slice(0, Math.max(0, 2 - stageIssues.length)).entries()) {
    const cleanRisk = clipChars(riskText, 76);
    if (!cleanRisk) continue;
    const rId = `risk:${idx}`;
    if (pushNode({ id: rId, label: cleanRisk, kind: 'risk', status: 'warning' })) {
      pushEdge({ from: entryId, to: rId, kind: 'causes' });
    }
  }

  const nonExecArtifacts = artifactIds
    .map(aId => (r.artifacts ?? []).find(a => a.id === aId))
    .filter(a => a && a.kind !== 'execution_result')
    .slice(0, 4);
  const effectiveArtifacts = nonExecArtifacts.length
    ? nonExecArtifacts
    : artifactIds.map(aId => (r.artifacts ?? []).find(a => a.id === aId)).filter(Boolean).slice(0, 3);

  for (const art of effectiveArtifacts) {
    const oId = `art:${art.id}`;
    if (pushNode({
      id: oId,
      label: clipChars(art.title, 76),
      subtitle: clipChars(`${art.kind}${art.designFormat ? ' · ' + art.designFormat : ''}`, 120),
      kind: 'outcome',
      status: 'done',
      ref: { type: 'artifact', id: art.id },
    })) {
      const ownerTaskNode = art.taskId && nodeSet.has(`task:${art.taskId}`) ? `task:${art.taskId}` : null;
      if (ownerTaskNode) pushEdge({ from: ownerTaskNode, to: oId, kind: 'flow' });
      else {
        const leafModules = nodes.filter(n => n.kind === 'module' || n.kind === 'store');
        if (leafModules.length) {
          for (const m of leafModules.slice(0, 4)) pushEdge({ from: m.id, to: oId, kind: 'flow' });
        } else {
          pushEdge({ from: entryId, to: oId, kind: 'flow' });
        }
      }
    }
  }

  const causalLinks = [];
  const scopedDecisions = (r.decisions ?? []).filter(d => !stage.storyId || (d.storyIds ?? []).includes(stage.storyId)).slice(-4);
  for (const d of scopedDecisions) {
    const linked = [
      ...(d.storyIds ?? []).map(sId => `story:${sId}`),
      ...(d.taskIds ?? []).map(tId => `task:${tId}`),
    ].filter(k => nodeSet.has(k));
    causalLinks.push({
      why: clipChars(d.reason, 580) || d.title,
      decision: clipChars(d.decision, 580) || d.title,
      tradeoff: clipChars(d.title, 580),
      ...(linked.length ? { nodeIds: [...new Set(linked)].slice(0, 8) } : {}),
    });
  }

  const resolvedIssues = (r.issues ?? []).filter(i => i.status === 'resolved' && i.stageId === stage.id && i.resolution).slice(-3);
  for (const iss of resolvedIssues) {
    if (causalLinks.length >= 6) break;
    causalLinks.push({
      why: clipChars(`${iss.title}: ${iss.detail}`, 580),
      decision: clipChars(iss.resolution, 580),
      tradeoff: clipChars(iss.decision || iss.severity, 580),
    });
  }

  if (causalLinks.length === 0) {
    for (const t of visibleTasks.filter(item => item.status === 'accepted' && item.nonGoals?.length > 0).slice(0, 3)) {
      const why = clipChars(t.goal, 580);
      const decision = clipChars(t.review?.summary || t.summary || t.outputs, 580);
      const tradeoff = clipChars(`Non-goal: ${t.nonGoals[0]}`, 580);
      if (why && decision && tradeoff) {
        causalLinks.push({
          why,
          decision,
          tradeoff,
          ...(nodeSet.has(`task:${t.id}`) ? { nodeIds: [`task:${t.id}`] } : {}),
        });
      }
    }
  }

  const spine = [];
  spine.push({
    step: clipChars(`${stage.title}: ${story ? story.title : r.title}`, 110),
    ...(clipChars(story ? story.goal : r.goal, 300) ? { detail: clipChars(story ? story.goal : r.goal, 300) } : {}),
    nodeId: entryId,
    anchors: [{ type: story ? 'story' : 'stage', id: story ? story.id : stage.id }],
  });

  for (const t of visibleTasks.slice(0, 5)) {
    const anchors = [{ type: 'task', id: t.id }];
    if (t.submittedArtifactIds?.[0]) anchors.push({ type: 'artifact', id: t.submittedArtifactIds[0] });
    const latestAttempt = (r.attempts ?? []).findLast(a => a.taskId === t.id);
    const firstFile = latestAttempt?.gitSnapshot?.changedFiles?.[0];
    if (firstFile && !firstFile.includes('..') && !firstFile.startsWith('/') && !firstFile.includes('\0')) {
      anchors.push({ type: 'file', id: firstFile, label: clipChars(firstFile, 110) });
    }
    const detail = clipChars(t.review?.summary || t.summary || t.outputs, 300);
    spine.push({
      step: clipChars(t.title, 110),
      ...(detail ? { detail } : {}),
      nodeId: `task:${t.id}`,
      anchors,
    });
  }

  for (const art of effectiveArtifacts.slice(0, 2)) {
    if (spine.length >= 9) break;
    spine.push({
      step: clipChars(art.title, 110),
      detail: clipChars(`${art.kind} v${art.version ?? 1}`, 300),
      ...(nodeSet.has(`art:${art.id}`) ? { nodeId: `art:${art.id}` } : {}),
      anchors: [{ type: 'artifact', id: art.id }],
    });
  }

  if (chosenGates.length && spine.length < 10) {
    const passed = verifications.filter(v => v.result === 'passed').length;
    const gateDetail = clipChars(chosenGates.map(v => v.check).join(' · '), 300);
    spine.push({
      step: clipChars(`Verification (${passed}/${verifications.length} passed)`, 110),
      ...(gateDetail ? { detail: gateDetail } : {}),
      ...(nodeSet.has(`ver:${chosenGates[0].id}`) ? { nodeId: `ver:${chosenGates[0].id}` } : {}),
      anchors: chosenGates.slice(0, 3).map(v => ({ type: 'verification', id: v.id })),
    });
  }

  const headline = clipChars(summary, 260) || clipChars(`${stage.title}: ${story ? story.title : r.title}`, 260);
  return {
    headline,
    mode,
    source: 'synthesized',
    nodes,
    edges,
    causalLinks,
    spine,
  };
}

export function resolveReportVisualBrief(r, stage, data, artifactIds, verificationIds) {
  if (data?.visualBrief) {
    return { ...structuredClone(data.visualBrief), source: 'agent' };
  }
  const stageArtifacts = (artifactIds ?? [])
    .map(aId => (r.artifacts ?? []).find(a => a.id === aId))
    .filter(a => a && a.visualBrief);
  const inherited = stageArtifacts.at(-1);
  if (inherited?.visualBrief) {
    return {
      ...structuredClone(inherited.visualBrief),
      source: inherited.visualBrief.source === 'synthesized' ? 'synthesized' : 'agent',
      derivedFromArtifactId: inherited.id,
    };
  }
  return synthesizeStageVisualBrief(r, stage, {
    artifactIds,
    verificationIds,
    summary: data?.summary ?? '',
    risks: data?.risks ?? [],
  });
}
