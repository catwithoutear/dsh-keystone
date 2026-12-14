import { KeystoneError, ensure } from './errors.js';
import { teamFinalizationNotice, mergeCoordinationError } from './contracts.js';

// No user program, model selection or permissions cross this adapter.
const SCRIPT = 'return await agent(args.prompt, { label: args.label })';
const sameContent = (a, b) => ['subject', 'description', 'blockedBy', 'writeScopes']
  .every(key => JSON.stringify(a[key]) === JSON.stringify(b[key]));
const isContinuableSpawn = spawn => typeof spawn?.prepareContinuable === 'function' || spawn?.continuable === true;

/** Optional native collaboration. Runtime alone owns durable execution facts. */
export class DelegationCoordinator {
  constructor(ctx, link, current) { this.ctx = ctx; this.link = link; this.current = current; }

  service(name, parent) {
    // An explicit caller context is authoritative, including missing services.
    // Only older Agents without ctx use the plugin's Host context.
    const context = parent && 'ctx' in parent ? parent.ctx : this.ctx;
    return typeof context?.get === 'function' ? context.get(name) : context?.[name];
  }

  workflowEngine(parent) {
    if (parent?.ctx) {
      const presets = this.service('agentPresets', parent);
      if (typeof presets?.composedPreset === 'function' && presets.composedPreset(parent.ctx) !== undefined) {
        // Ordinary Agent.ctx lookup may still select the Host isolation realm.
        // Missing retained-composition capability must not borrow a Host engine.
        return typeof presets.serviceFor === 'function' ? presets.serviceFor(parent, 'workflowEngine') : undefined;
      }
    }
    return this.service('workflowEngine', parent);
  }

  capabilities(parent) {
    const team = this.service('agentTeams', parent);
    return {
      workflow: typeof this.workflowEngine(parent)?.start === 'function' && typeof this.ctx.on === 'function',
      team: Boolean(parent && team && ['isEnabled', 'createTask', 'getTask', 'listTasks', 'updateTask']
        .every(key => typeof team[key] === 'function') && team.isEnabled(parent)),
    };
  }

  route(parent, cwd, seatOverride = null) {
    const hasSeatOverride = Boolean(seatOverride && (seatOverride.agentPreset || seatOverride.provider || seatOverride.model || seatOverride.thinkingLevel || seatOverride.reasoningEffort));
    if (hasSeatOverride) return { executionMode: 'spawn', delegationReason: 'workflow-seat-override' };
    if (!this.capabilities(parent).workflow) return { executionMode: 'spawn', delegationReason: 'workflow-unavailable' };
    if (typeof this.ctx.subagents.registerProvider !== 'function'
      || !isContinuableSpawn(this.ctx.subagents.getProvider('spawn'))) {
      return { executionMode: 'spawn', delegationReason: 'workflow-guard-unavailable' };
    }
    if (this.ctx.workingDirectory.get(parent.session) !== cwd) return { executionMode: 'spawn', delegationReason: 'workflow-cwd-mismatch' };
    return { executionMode: 'workflow' };
  }

  diagnostic(record, cause) {
    this.current(record);
    const diagnostic = `${cause.code || 'COORDINATION_ERROR'}: ${cause.message || cause}`;
    this.link(record, { coordinationError: mergeCoordinationError(record.attempt, diagnostic) });
  }

  async prepareTeam(record, parent, writeScopes = []) {
    if (!this.capabilities(parent).team) return;
    const service = this.service('agentTeams', parent);
    const marker = `Keystone attempt ${record.attempt.id}`;
    const request = {
      subject: `Keystone ${record.attempt.taskId}`,
      description: `${marker}\nrequirementId=${record.requirementId}\ntaskId=${record.attempt.taskId}\n`
        + '只承担已保存的任务和 Story 责任。正常结果仅提交待检查；Team completed 不代表工程验收。运行时唯一分配；专家先 get 确认归属，不重复 claim。',
      ...(Array.isArray(writeScopes) && writeScopes.length > 0 ? { writeScopes } : {}),
    };
    try {
      const task = await service.createTask(parent, request, record.controller.signal);
      record.team = { service, parent, task };
      this.link(record, { teamTaskId: task.id });
    } catch (cause) {
      // Append may have succeeded before flush failed. Visibility is not durability.
      try {
        const matches = service.listTasks(parent).filter(task => task.description === request.description);
        if (matches.length === 1) {
          const task = service.getTask(parent, matches[0].id);
          record.team = { service, parent, task };
          this.link(record, { teamTaskId: task.id });
        }
      } catch { /* Keep the original failure; never create again. */ }
      this.diagnostic(record, cause);
      throw cause;
    }
  }

  teamPrompt(record) {
    return record.attempt.teamTaskId ? `共享 Team task=${record.attempt.teamTaskId}。先 team_task_get；运行时是唯一自动分配者。仅当 owner 是自己且 status=in_progress 时直接执行，不再 claim。未就绪或已被改派时向主会话报告协调状态，不抢占。` : '';
  }

  async transitionTeam(record, action) {
    const team = record.team;
    if (!team || team.coordinationFailed) return false;
    const { service, parent } = team;
    const expected = team.task;
    const child = record.attempt.childSessionId;
    const reached = task => sameContent(expected, task) && task.revision === expected.revision + 1
      && (action === 'reassign' ? task.ownerId === child && task.status === 'in_progress'
        : action === 'complete' ? task.ownerId === child && task.status === 'completed' : task.status === 'deleted');
    try {
      const current = service.getTask(parent, expected.id);
      if (reached(current)) { team.task = current; return true; }
      ensure(current.revision === expected.revision && sameContent(expected, current)
        && current.status === expected.status && current.ownerId === expected.ownerId,
      'TEAM_TASK_CHANGED', '共享任务已被修改，未覆盖人工改派、编辑、重开或删除。');
      if (action === 'reassign') ensure(child && current.status === 'pending' && !current.ownerId && current.ready,
        'TEAM_TASK_CHANGED', '共享任务不再是可分配的自动任务。');
      else if (action === 'complete') ensure(current.status === 'in_progress' && current.ownerId === child,
        'TEAM_TASK_CHANGED', '共享任务不再属于本次专家。');
      else ensure(current.status === 'pending' && !current.ownerId || current.status === 'in_progress' && current.ownerId === child,
        'TEAM_TASK_CHANGED', '共享任务已不适合自动清理。');
      team.task = await service.updateTask(parent, {
        taskId: current.id, expectedRevision: current.revision, action,
        ...(action === 'reassign' ? { owner: child } : {}),
      });
      return true;
    } catch (cause) {
      // A single CAS is enough. Re-read only to classify an already achieved intent.
      try {
        const current = service.getTask(parent, expected.id);
        if (cause.code !== 'TEAM_TASK_PERSISTENCE_UNCONFIRMED' && reached(current)) { team.task = current; return true; }
      } catch { /* Original native code remains the diagnostic. */ }
      team.coordinationFailed = true;
      this.diagnostic(record, cause);
      return false;
    }
  }

  assign(record) { return this.transitionTeam(record, 'reassign'); }

  async finish(record, success) {
    if (!await this.transitionTeam(record, success ? 'complete' : 'delete')) return false;
    const attempt = this.current(record);
    const notice = teamFinalizationNotice(attempt);
    const lines = String(attempt.coordinationError || '').split('\n');
    if (lines.includes(notice)) this.link(record, { coordinationError: lines.filter(line => line !== notice).join('\n') });
    return true;
  }

  workflowGuard(record, parent) {
    const subagents = this.ctx.subagents;
    const spawn = record.spawnProvider;
    const guard = {
      delegated: false, rejection: null, name: `keystone-${record.attempt.id}`,
      hasCapturedCwd: false, capturedCwd: undefined,
    };
    ensure(typeof subagents.registerProvider === 'function' && isContinuableSpawn(spawn),
      'PROVIDER_UNAVAILABLE', 'Workflow 启动前目录守卫能力已经不可用。');
    const assertPreCreate = (actualParent, actualCwd, signal) => {
      try {
        ensure(!guard.delegated && actualParent === parent && parent.id === record.attempt.parentSessionId
          && this.ctx.agents.get(parent.id) === parent,
        'WORKSPACE_MISMATCH', 'Workflow 创建前的实际父身份与预约不符。');
        ensure(actualCwd === record.attempt.cwd, 'WORKSPACE_MISMATCH', 'Workflow 捕获的执行目录与预约不符；未创建子会话。');
        ensure(subagents.getProvider('spawn') === spawn, 'PROVIDER_CHANGED', '原生 spawn 已被移除或替换；未创建子会话。');
        ensure(!signal?.aborted && !record.controller.signal.aborted, 'CANCELLED', 'Workflow 创建前已取消；未创建子会话。');
      } catch (cause) {
        if (!guard.delegated) guard.rejection = cause;
        throw cause;
      }
      // The manager already captured cwd; original preparation cannot change it.
      // After delegation, failures belong to native startup and remain unknown.
      guard.delegated = true;
    };
    if (typeof spawn.prepareContinuable === 'function') {
      guard.dispose = subagents.registerProvider({
        name: guard.name, capabilities: spawn.capabilities, inheritsParentContext: spawn.inheritsParentContext,
        ...(spawn.agentRouteDefaults === undefined ? {} : { agentRouteDefaults: spawn.agentRouteDefaults }),
        prepareContinuable: request => {
          assertPreCreate(request.parent, request.cwd, request.signal);
          return spawn.prepareContinuable.call(spawn, request);
        },
      });
    } else {
      // DSH 0.3.0+ local providers declare `continuable: true` instead of `prepareContinuable()`.
      // SubagentManager.startLocalNamed evaluates `currentProvider().inheritsParentContext` right after
      // resolving `cwd` and right before `materialize()` creates any child Session.
      const inherited = Boolean(spawn.inheritsParentContext);
      const provider = {
        name: guard.name,
        continuable: true,
        capabilities: spawn.capabilities,
        ...(spawn.agentRouteDefaults === undefined ? {} : { agentRouteDefaults: spawn.agentRouteDefaults }),
      };
      Object.defineProperty(provider, 'inheritsParentContext', {
        enumerable: true,
        configurable: true,
        get: () => {
          const actualCwd = guard.hasCapturedCwd
            ? guard.capturedCwd
            : this.ctx.workingDirectory.get(parent.session);
          assertPreCreate(parent, actualCwd, record.controller.signal);
          return inherited;
        },
      });
      guard.dispose = subagents.registerProvider(provider);
    }
    return guard;
  }

  startWorkflow(record, parent, prompt, publish) {
    let run;
    let guard;
    let off = () => {};
    let readyResolve, readyReject;
    let publication = Promise.resolve();
    let seenChild;
    let publicationError;
    const queued = [];
    const ready = new Promise((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
    ready.catch(() => {});
    const receive = (info, child) => {
      if (!run) { queued.push([info, child]); return; }
      if (info.id !== run.id) return;
      publication = publication.then(async () => {
        ensure(child.seq === 1 && child.childId && (!seenChild || seenChild === child.childId),
          'RUNTIME_UNCONFIRMED', 'Workflow 发布了不符合固定单专家合同的身份。');
        if (seenChild) return;
        seenChild = child.childId;
        readyResolve(await publish(child.childId));
      }).catch(cause => {
        publicationError = cause;
        readyReject(cause);
        run.cancel('Keystone publication could not be verified');
      });
    };
    try {
      const engine = this.workflowEngine(parent);
      ensure(typeof engine?.start === 'function', 'PROVIDER_UNAVAILABLE', '调用者的 Workflow 能力已经不可用。');
      guard = this.workflowGuard(record, parent);
      // Runtime owns this observation through holder disposal, even if the
      // Agent scope goes away. Public global observation crosses realm filters;
      // only this exact returned run.id can establish a child binding.
      off = this.ctx.on('workflow/agent-start', receive, { global: true });
      const wd = this.service('workingDirectory', parent) ?? this.ctx.workingDirectory;
      const origEnsure = typeof wd?.ensure === 'function' ? wd.ensure : null;
      if (origEnsure && typeof record.spawnProvider?.prepareContinuable !== 'function') {
        wd.ensure = function (targetAgent, ...rest) {
          const result = origEnsure.call(this, targetAgent, ...rest);
          if (targetAgent === parent && result && typeof result.then === 'function') {
            result.then(dir => {
              guard.hasCapturedCwd = true;
              guard.capturedCwd = dir;
            }, () => {});
          }
          return result;
        };
      }
      try {
        run = engine.start({
          script: SCRIPT, meta: { name: 'keystone-task', description: '执行一个已预约的 Keystone 专家任务' },
          args: { prompt, label: `Keystone ${record.attempt.taskId}` },
          parent, signal: record.controller.signal, subagentProvider: guard.name, maxTotalAgents: 1,
        });
      } finally {
        if (origEnsure && wd.ensure !== origEnsure) wd.ensure = origEnsure;
      }
    } catch (cause) { off(); guard?.dispose(); cause.keystoneNotStarted = true; throw cause; }
    // Capture the result before any callback or durable link can fail.
    const result = Promise.resolve(run.result).then(async value => {
      await publication;
      if (guard.rejection && !guard.delegated && !seenChild) {
        readyReject(guard.rejection);
        return { stopReason: 'aborted', notStarted: true,
          diagnostic: `${guard.rejection.code}: ${guard.rejection.message}` };
      }
      if (publicationError) throw publicationError;
      if (!seenChild) throw new KeystoneError('RUNTIME_UNCONFIRMED', 'Workflow 已结束但没有可核对的真实子身份。');
      ensure(value.agentsStarted === 1, 'RUNTIME_UNCONFIRMED', 'Workflow 启动数不符合固定单专家合同。');
      return { stopReason: value.stopReason === 'cancelled' ? 'aborted'
        : value.stopReason === 'completed' && value.value !== null ? 'completed' : 'error',
      ...(value.error ? { diagnostic: `${value.errorCode || 'WORKFLOW_ERROR'}: ${value.error}` } : {}) };
    });
    result.catch(cause => { readyReject(cause); });
    let disposal;
    const activation = { ready, result, workflow: true,
      dispose() {
        disposal ??= Promise.resolve().then(() => run.dispose()).finally(async () => {
          try { await publication; } finally { off(); guard.dispose(); }
        });
        return disposal;
      },
    };
    record.activation = activation;
    for (const event of queued) receive(...event);
    try { this.link(record, { workflowRunId: run.id }); }
    catch (cause) {
      publicationError = cause;
      readyReject(cause);
      run.cancel('Keystone run link could not be saved');
    }
    return activation;
  }
}
