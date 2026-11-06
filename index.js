import { KeystoneService } from './src/service.js';
import { KEYSTONE_PROMPT, registerTools } from './src/tools.js';
import { createKeystoneConfig } from './src/config.js';

export const Config = createKeystoneConfig();

export const inject = ['commands', 'tools', 'agents', 'workingDirectory', 'subagents', 'sessionQuery'];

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
