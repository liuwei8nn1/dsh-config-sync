// Host entry for @liuwei8nn1/dsh-config-sync.
import { API_PREFIX } from './lib/constants.js';
import { coerceStoredSettings } from './lib/util.js';
import { createService } from './lib/service.js';
import { createHandler } from './lib/routes.js';

export const name = 'dsh-config-sync';
export const inject = ['webServer', 'profileContext'];

export function apply(ctx, config = {}) {
  const getService = (() => {
    let service = null;
    return () => {
      if (service) return service;
      const profileContext = ctx.profileContext ?? ctx.get?.('profileContext');
      if (!profileContext) throw new Error('profileContext 不可用，无法启动配置同步服务。');
      const settings = coerceStoredSettings(config, {
        home: profileContext.home,
        profileDir: profileContext.dir,
      });
      const logger = ctx.logger ?? null;
      const getPluginManager = () => {
        try { return ctx.get?.('pluginManager') ?? null; } catch { return null; }
      };
      const getConfigEditor = () => {
        try { return ctx.get?.('configEditor') ?? null; } catch { return null; }
      };
      const saveSettings = async (nextSettings) => {
        const editor = getConfigEditor();
        const entry = ctx.fiber?.entry;
        if (!editor || typeof editor.edit !== 'function') {
          throw new Error('配置编辑器不可用，无法保存插件设置。');
        }
        if (!entry) {
          throw new Error('无法定位本插件的配置行，无法保存设置。');
        }
        await editor.edit(entry, (current) => ({ ...(current || {}), ...nextSettings }));
      };
      service = createService({
        profileContext,
        settings,
        getPluginManager,
        getConfigEditor,
        saveSettings,
        logger,
      });
      return service;
    };
  })();

  const handler = createHandler({ getService, logger: ctx.logger ?? null });
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: API_PREFIX, handler }),
    'dsh-config-sync: api routes',
  );
  ctx.effect(() => {
    try { ctx.logger?.info?.('[dsh-config-sync] API registered at ' + API_PREFIX); } catch { /* ignore */ }
    return () => {
      try { ctx.logger?.info?.('[dsh-config-sync] API disposed'); } catch { /* ignore */ }
    };
  }, 'dsh-config-sync: lifecycle');
}
