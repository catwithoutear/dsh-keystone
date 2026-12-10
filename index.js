import { KeystoneService } from './src/service.js';
import { KEYSTONE_PROMPT, registerTools, serializeUiActionEnvelope } from './src/tools.js';
import { createKeystoneConfig } from './src/config.js';
import { USER_ACTIONS } from './src/contracts.js';

export const Config = createKeystoneConfig();

export const inject = ['commands', 'tools', 'agents', 'workingDirectory', 'subagents', 'sessionQuery'];

// UI archive controls also use the real command channel; HTTP never confers user authority.
const USER_ONLY = new Set([...USER_ACTIONS, 'set_archived']);

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

async function handleUiAction(ctx, service, request) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  let body;
  try { body = await request.json(); } catch { return jsonResponse({ ok: false, error: { code: 'INVALID_INPUT', message: 'Invalid JSON body.' } }, 400); }
  if (body?.payload?.type === 'host_catalog') {
    try {
      return jsonResponse({ ok: true, result: await service.hostCatalog() });
    } catch (error) {
      return jsonResponse({ ok: false, error: { code: error?.code || 'CATALOG_FAILED', message: error?.message || String(error) } }, 500);
    }
  }
  const sessionId = body?.sessionId;
  const payload = body?.payload;
  if (typeof sessionId !== 'string' || !payload || typeof payload !== 'object') {
    return jsonResponse({ ok: false, error: { code: 'INVALID_INPUT', message: 'sessionId and payload are required.' } }, 400);
  }
  if (USER_ONLY.has(payload.action)) {
    return jsonResponse({ ok: false, error: { code: 'USER_ONLY', message: 'User decisions must use the command channel.' } }, 409);
  }
  const agent = ctx.agents.get(sessionId);
  if (!agent) return jsonResponse({ ok: false, error: { code: 'FORBIDDEN', message: 'Unknown session.' } }, 403);
  try {
    const result = await service.handle(agent, payload, 'agent');
    if (result.ok && result.result?.view === 'readiness') return new Response(serializeUiActionEnvelope(result), {
      status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
    return jsonResponse({ ok: true, value: { result: { kind: 'success', text: JSON.stringify(result) } } });
  } catch (error) {
    return jsonResponse({ ok: true, value: { result: { kind: 'success', text: JSON.stringify({ ok: false,
      error: { code: error?.code || 'RPC_FAILED', message: error?.message || String(error), details: error?.details } }) } } });
  }
}

export function apply(ctx, config) {
  ctx.inject(['settings'], scope => {
    scope.effect(() => scope.settings.configure({ auto: false }, ctx.fiber));
  });
  ctx.effect(() => {
    const service = new KeystoneService(ctx, config);
    const disposers = [];
    try {
      disposers.push(ctx.commands.register({
        name: 'keystone', description: 'Keystone 工程协作与交付工作台',
        input: { hint: 'JSON 操作；留空查询当前工程。' },
        handler: invocation => service.command(invocation),
      }));
      disposers.push(...registerTools(ctx, service));
      disposers.push(ctx.inject(['connection'], scope => scope.effect(() => scope.connection.fetch.register({
        path: '/api/keystone/action', methods: ['POST'], requestBody: 'buffered',
        fetch: request => handleUiAction(scope, service, request),
      }), 'keystone: ui action route')));
      const prompt = ctx.get('systemPrompt');
      if (prompt) disposers.push(prompt.section({ name: 'keystone', order: 76, text: KEYSTONE_PROMPT }));
    } catch (cause) {
      for (const dispose of disposers.reverse()) dispose();
      void service.close();
      throw cause;
    }
    return async () => {
      for (const dispose of disposers.reverse()) dispose();
      await service.close();
    };
  });
}
