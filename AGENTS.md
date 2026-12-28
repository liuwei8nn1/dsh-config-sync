# AGENTS.md

本文件是 AI 编码助手的项目说明，也是唯一需要读取的项目级指令文件。项目规模较小，**不要拆分子 AGENTS 文件**；新增约定直接维护在本文件。

## 项目概览

- 包名：`@liuwei8nn1/dsh-config-sync`，一个 DeepSeek Harness（DSH）第三方插件。
- 功能：通过用户自己的 SSH Git 仓库，手动同步多台机器之间的第三方插件清单、插件配置覆盖、插件数据目录、DSH 内置设置和 ACP Agents 存储域设置。
- 技术栈：原生 ESM JavaScript（`"type": "module"`）、Node.js >= 20；浏览器端为 React JSX，由 esbuild 打包并压缩成提交到仓库的 `client.js`；React、React DOM 与 `@deepseek-ai/dsh-client-ui-primitives/client` 由 DSH 宿主共享（构建时 external），没有 TypeScript 构建步骤。
- 运行要求：`engines.dsh` 为 `^0.4.0-rc.1`。
- 远程仓库：`origin` 指向 Gitee，`github` 指向 GitHub。Git 提交信息使用中文。只有用户明确要求时才提交、推送或发布 npm。
- 用户文档：`README.md` 默认中文，`README.en.md` 为英文；`README.md` 会发布到 npm，`AGENTS.md` 和 `PLAN_CONFIG_DIFF_MERGE.md` 不进入 npm 包。

## 常用命令

在项目根目录执行，PowerShell 和 bash 均可：

```bash
npm install
npm run build        # 从 src/client 重新生成 client.js
npm run build:check  # 校验 client.js 与 src/client 一致
npm run check        # package/locale/cordis/patch/语法/i18n/client 包装静态检查
npm test             # node --test test/*.test.js，端到端 Git 测试约 1 分钟
```

提交前至少运行 `npm run build:check`、`npm run check`、`npm test`。修改 `src/client/` 后必须先运行 `npm run build`，因为 `client.js` 是提交到仓库的产物。

## 目录与模块

- `index.js`：DSH 宿主入口，懒加载创建 service，注册 `/dsh-config-sync/api` 路由。
- `lib/routes.js`：HTTP JSON API，校验方法、同源、路径与请求体，把 `SyncError` 映射为错误响应。
- `lib/service.js`：核心编排与状态机；包含配置/数据/设置状态、diff 命令、选择持久化、口令保存、Git 拉取/上传计划、基线更新、插件操作锁与并发保护。
- `lib/compare.js`：插件清单对比、数据文件状态、配置三方差异与状态（`none/equal/remote-changed/local-changed/conflict/...`）、密钥比较和 `unavailableSecretArrays`。
- `lib/config-merge.js`：配置条目的结构化三方合并；输出合并树、冲突和 `remoteBlocked` 标记，供预览与后端复算共用。
- `lib/config-apply.js`：配置/设置应用计划；负责解密信封、合并计划、保留本机判定、行解析、数组密钥保护、本机密钥比较 tag 和 `editConfigRow` 写前复核。
- `lib/actions.js`：插件安装/升级/启停/卸载，以及配置和数据应用（含备份、回滚、错误聚合）。
- `lib/settings.js`：DSH 内置设置与 ACP `acp_settings.json` 采集、对比和应用；ACP 写入后必须提示完全重启 DSH。
- `lib/secrets.js`：敏感字段/文件识别、脱敏标记、AES-256-GCM 信封、脱敏幂等。
- `lib/snapshot.js`：采集本机 profile、插件配置、插件数据目录和 DSH 设置快照。
- `lib/store.js`：profile 快照读写、仓库目录/文件路径、安全路径与原子写入。
- `lib/git.js`：SSH Git URL 校验、克隆/拉取/强校验检出、提交推送与错误映射。
- `lib/service.js` 中的 `buildUploadPlan`：按选择生成远程写入计划、保密信封、删除记录和跳过项。
- `lib/util.js`、`lib/constants.js`、`lib/diff.js`：通用工具、常量、JSON pointer/diff。
- `src/client/`：UI 源码；`src/client/components/DiffModal.jsx`、`ConfigMerge.jsx`、`DataDiff.jsx` 等组件，`src/client/i18n.js` 中英文文案，`src/client/styles.js` 样式，`src/client/config-yaml.js` 仅负责只读 YAML 展示；`Modal`、`HelpTip` 及部分输入/复选框复用 DSH `ui-primitives`（`Modal.jsx` 为薄封装）。
- `test/`：`node:test` 测试；`review-fixes.test.js`、`review-round2.test.js`、`review-round3.test.js`、`config-merge.test.js` 覆盖关键回归场景。

## 必须保持的行为与安全约束

1. **同步范围**：不同步会话、工作区、DSH 账号凭据（如 `~/.dsh/.credentials.yaml`）、本插件自身、依赖本机路径的插件。插件清单上传按本机全量更新；未勾选的配置/数据/设置保留远程内容，且不更新对应基线。
2. **手动触发**：没有后台定时任务或自动同步；所有拉取、上传、应用都由用户显式操作。
3. **密钥与隐私**：口令只保存在本机 `~/.dsh/dsh-config-sync/state/passphrase.json`，不进入 Git、日志或工具返回；比较密钥仅保存在本机；Git、上传、日志中的密钥字段必须保持脱敏或加密，不得出现明文；仅本机配置对比界面允许通过 `secretValues` 明文展示和编辑密钥（远程密钥需口令解密）。`sanitizeConfig` 必须保持幂等，已脱敏 marker 不能被二次脱敏。
4. **基线语义**：基线条目没有 `config` 属性表示基线未知；`config: null` 表示已同步的空配置（已知基线）。首次同步公开配置一致且密钥可比较一致时，允许只“建立基线”而不写本机配置。
5. **配置三方合并**：无冲突单侧改动自动合并；冲突必须显式选择 `local`/`remote`，或通过中间结果手工编辑（`fieldOverrides`）解决；缺少基线时所有差异都要选择或编辑；YAML 中间结果可编辑并解析为结构化值，后端必须用结构化值重新计算，校验 `fieldChoices`、`fieldOverrides`、过期 stamp（包含 baseline）和冲突。
6. **密钥数组保护**：配置数组发生变化时，禁止按旧下标回填本机密钥；缺少对应远程密钥且数组不一致时阻止选择远程/写入。不要为了“方便”回退到按索引复用密钥。
7. **写前保护**：配置和设置应用必须先预检查、再写；`editConfigRow` 要核对待编辑行与快照一致，避免 stale diff 覆盖新改动；失败时回滚本次已写入行；无变化行跳过重写。
8. **恢复与删除保护**：不完整/不可读的本地采集不能当成远程删除；未确认的删除不能静默执行；跨设备删除需已有删除记录或显式选择；缓存清理只能操作插件管理的 `repo-<hash>` 子目录。
9. **并发**：插件安装/升级等操作不能阻塞同步互斥锁；插件管理操作自身有互斥和超时；不同 target（仓库/分支/子目录/profile）有独立缓存和工作目录。
10. **卸载语义**：默认只卸载插件包，保留本机数据目录，不改远程快照；用户确认弹窗可显式勾选同时删除本机数据目录，删除仅影响本机且不可恢复。
11. **npm 源策略**：不增加 npm registry 选择、自动切换或源回退逻辑；源同步延迟或插件管理器失败时保留真实错误和命令执行详情。安装/升级失败弹窗不要自动关闭，执行详情默认折叠、可展开查看。
12. **UI 文案**：`src/client/i18n.js` 的 zh/en 字典 key 必须完全对齐且非空；新增按钮/错误/提示时同时补两种语言，并同步更新 `README.md` 与 `README.en.md` 中受影响的行为说明。

## 修改流程与评审偏好

- 先阅读相关模块和测试，确认数据流（采集 -> 对比 -> 预览 -> 应用/上传 -> 基线）再改。
- 复杂设计或行为变更先给方案讨论，确认后再改代码；修复优先最小改动，避免过度设计。
- 收到 code review 结论时先核实事实，优先处理数据误删、覆盖、基线错乱、密钥串用等真实风险；极端低频场景不为“完美”增加复杂度。
- 新增/修改 UI 或行为时补相应回归测试，尤其是多设备、冲突、密钥、旧基线、批量应用、失败回滚和并发场景。
- 提交前检查 `git diff`，不要把 `node_modules`、本机 `.dsh` 状态、token、口令、私钥、临时缓存或构建产物之外的文件带入。
- Git 提交信息使用中文。用户要求提交时，默认同时推送到 `origin` 和 `github` 的当前分支；发布 npm 前要确认用户授权、token 权限和包版本策略，不覆盖已发布版本。