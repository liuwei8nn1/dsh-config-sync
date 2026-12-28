# DSH 配置同步（`@liuwei8nn1/dsh-config-sync`）

一个 DeepSeek Harness（DSH）插件：通过**你自己控制的 SSH Git 仓库**，在多台机器之间手动同步**第三方插件的安装清单、插件配置覆盖项、插件数据目录，以及 DSH 内置配置与已适配的存储域设置**。

> 定位：只同步插件与 DSH 的“可携带”部分。不读写 `cordis.patch.yml` 之外的 profile 文件，不自动同步会话/工作区，也不内置任何后台定时任务；所有变更都由你在界面里点击并确认。

## 功能

- **插件清单同步**：包名、已安装版本、原始安装 spec、来源类型（registry / git）与启用状态。
- **配置同步**：只读取 `configEditor` 的 profile 配置覆盖项（`override`）并生成脱敏快照；没有覆盖项的插件默认配置不会当作本机配置上传。支持字段级三方比较、差异查看、自动合并、逐处解决冲突和整侧选择，以及版本不一致时的显式处理（升级并应用 / 使用远程配置 / 保留本机配置）。
- **DSH 设置同步（独立区域）**：
  - **DSH 内置设置**：采集官方内置插件（`@deepseek-ai/*` 等）在 profile 中的 `override`，尽量全部纳入、按项勾选；账号、引导、认证、遥测、更新、远程连接等高风险行默认排除。每个配置项带 `?` 说明。
  - **存储域设置**：已适配 `@miorin/dsh-acp-agents` 的 `~/.dsh/storages/acp_settings.json`（仅同步 `tables.settings.overrides`，保留 `unit/version` 等骨架）。复用配置字段级比较/合并/脱敏/口令加密；写入前备份原文件并校验采集时哈希，写入后明确提示**需完全退出并重开 DSH 生效**。
  - 设置项独立勾选（默认不勾选）、独立上传选择，未勾选不参与冲突统计；`~/.dsh/.credentials.yaml` 暂不同步。
- **数据目录同步**：捕获插件在 `~/.dsh/<plugin-data-dir>` 下的私有数据（排除 `node_modules`、`.git`、日志、缓存、符号链接等），支持文本文件的逐行 diff 与合并编辑；写入前自动备份到本插件数据目录。
- **密钥与加密**：采用**字段级/文件级加密**——配置里只加密识别出的密钥字段（存入 `secrets` 信封），公开配置保持明文 JSON；数据目录里只加密密钥类文件，公开文件保持明文。默认绝不明文上传密钥；开启“加密同步密钥”并配置口令后使用 `scrypt + AES-256-GCM` 信封加密，AAD 绑定用途与插件名。口令只需在「设置」里配置一次，所有插件与差异/上传/应用共用；口令自动保存在本机插件状态文件 `~/.dsh/dsh-config-sync/state/passphrase.json`（不进入插件清单、配置快照或 Git），重启 DSH 后自动恢复，清空输入框即删除已保存口令。
- **可撤销的冲突处理**：冲突项不会在普通“应用所选”里静默覆盖，必须打开差异弹窗显式选择；有未解决冲突时应用按钮禁用并提示。
- **构建批准**：底层插件管理器返回 `pendingBuilds` 时不自动重试，弹窗展示待批准的构建脚本，由你批准后重试或取消。
- **设置入口**：在 DSH「设置」中注册一个“配置同步”分区（`settings.section`），打开即可使用全部功能。

## 设置

在面板右上角“设置”中配置：

| 字段 | 说明 |
| --- | --- |
| `gitUrl` | **必填，仅支持 SSH 形式**：`git@host:path` 或 `ssh://…`；拒绝 http(s)/file/本地路径、前导 `-` 与空白字符 |
| `branch` | 同步分支（默认 `main`），做 Git 分支名合法性校验 |
| `subdir` | 仓库内子目录（默认 `dsh-sync`），仅允许相对路径且禁止 `..`、`.git` |
| `sshKeyPath` | 可选，SSH 私钥绝对路径（支持 `~` 展开）；命令中只读使用，`BatchMode=yes`，不会弹出交互提示 |
| `cacheDir` | 可选，Git 缓存根目录；不能指向 DSH home 本身或当前 profile 目录内。实际仓库位于其下的 `dsh-config-sync/repo-<仓库地址、分支、子目录和 profile 的组合哈希>/`，切换仓库时的清理只会删除该插件管理的子目录，不会改动 `cacheDir` 里的其他文件 |
| `syncSecrets` | 是否启用“加密同步密钥”（默认关闭） |
| 加密口令（自动保存本机） | 只需在此配置一次，所有插件的加密上传、解密对比与应用共用；自动保存到本机插件状态文件 `state/passphrase.json`（不随设置保存、不进插件清单/配置快照/Git、不写日志），重启 DSH 后自动恢复；清空输入框即删除 |

保存设置前会经 `normalizeSettings` 校验并丢弃未知字段；`passphrase` 永远不会被保存。

### 配置 Gitee SSH 仓库

1. 准备一个空的私有仓库（如 `git@gitee.com:<user>/data-sync.git`）和可用的 SSH Key（例如 `~/.ssh/id_ed25519`）。
2. 在设置里填入上面的 `gitUrl`、`branch`、`subdir` 与 `sshKeyPath`，保存。
3. 点击“拉取远程”：首次会克隆到 `cacheDir/dsh-config-sync/repo-<哈希>`（未设置 `cacheDir` 时为插件数据目录下的 `repo/repo-<哈希>`），之后每次强制更新到远程分支的最新提交；切换 Git 仓库、分支、子目录或缓存目录后会立即丢弃旧缓存、清除已加载的远程状态并重置当前 profile 的同步基线，需重新拉取后才能应用。远程分支尚不存在时从空分支开始，不会继承其他分支的文件。

> 插件本身不生成 SSH Key、不做交互式登录；`sshKeyPath` 留空时使用系统 ssh-agent / 默认身份。

## 日常流程

1. **拉取远程 / 刷新**：**拉取远程** 获取远程快照并对比本机；本机改了配置或数据后点 **刷新** 只重新采集本机并重算对比（不联网），切回窗口时也会自动重算。
2. **查看状态**：顶部统计（插件总数、冲突、版本冲突、可升级、仅远程、启停不一致、配置/数据更新、本机专用）；其中**冲突/版本冲突只统计已勾选的配置/数据**，未勾选时对应徽标显示中性的“有差异”，不显示“解决冲突”按钮，也不阻塞应用。紧凑表格逐插件列出：插件与版本（含状态徽标）、配置、数据、操作（安装、升级、启停、卸载、解决冲突）、同步（配置/数据勾选）。点击配置或数据徽标打开差异。表格下方是独立的 **DSH 设置** 区，同样按行列出内置设置与存储域设置，标题和配置项带 `?` 说明，`acp_settings` 行带“需重启生效”标记。**勾选状态会按 profile 记到插件本机状态文件 `state/selections.json`**：主界面“应用所选”和上传弹窗的勾选分别记忆，刷新页面、重开 DSH 后自动恢复；已经失效的插件/设置项或插件路径项会自动剔除。首次使用默认全部不勾选；上传弹窗的“清空勾选”也会同步清空已记住的选择。
3. **查看差异**（配置 / 数据标签页）：插件配置、内置设置和 ACP 设置按模块展示只读 YAML，左侧为本机，中间为合并结果，右侧为远程。单侧改动会自动合并，双方改动不同的地方在中间栏选择来源，结果实时更新。数组和类型变化整体处理。缺少共同基线时，每处差异都需要选择。解决全部冲突后点击“应用合并结果”，也可以直接保留本机全部或使用远程全部。服务端根据结构化值重新合并，并检查本机、远程和配置基线是否变化。密钥始终脱敏，普通字段无法读取远程密钥时保留已有的本机值。数据文件仍按行展示差异，可整侧选择或合并编辑。
   - 首次同步时，确认两侧配置及已解密的密钥一致后，可点击“建立基线”。此操作只更新本机同步状态。未启用密钥同步时，仍在本机记录密钥比较信息。批量应用遇到需要确认的密钥删除会跳过该配置。
   - 含密钥的数组发生变化时，仅在能读取对应远程密钥的情况下采用远程数组。否则可保留本机数组，或开启密钥同步并提供口令后重试。上传时若新数组无法安全沿用旧密文，会跳过该配置并保留远程原件。
   - **加密内容对比**：本机通过独立的随机密钥 `state/comparison.key` 计算配置密钥的 HMAC，用于判断上次同步后是否有本机修改。比较密钥和本机 HMAC 都不上传。删除 `state/comparison.key` 后插件会自动生成新文件，原有密钥可能显示为本机已修改或冲突，需重新确认。旧基线缺少比较信息且无法确定修改方向时，需手动处理冲突。口令正确时解密后按明文哈希对比（配置密钥字段以脱敏徽标提示“密钥值有差异”，不显示明文）；未提供口令或解密失败（口令错误/密文损坏）时不会让整个 diff 报错，而是回退为**密文指纹**（AES 信封 SHA-256 前 12 位）与基线指纹对比 + 文件元数据对比，并提示需要口令。
4. **应用所选**：勾选项（“同步配置/同步数据”）默认为全部未勾选，且只作用于“远程→本机”的应用；勾选后点击“应用所选”；或直接点击“仅应用远程有更新的项”自动选中并应用 `remote-changed` / `diverged` 的项（无需勾选）。勾选了冲突行时应用按钮会被禁用并提示，冲突行不会在此被覆盖。远程快照尚未加载时前后端都会禁止应用操作。DSH 设置源独立勾选、独立参与冲突统计与应用；写入 `acp_settings.json` 后会提示需重启 DSH，且不会覆盖 ACP Agents 设置面板在内存中的旧值（重启前请不要在面板里保存）。
   - 若远程没有某插件的配置（被删除或从未上传），差异弹窗会提示“远程没有该插件的配置”：**移除本机配置**（即使用远程）会删除本机 profile 覆盖并恢复插件默认配置；**保留本机全部**则保留本机配置并把当前远程状态记为基线。
   - 若远程插件清单里没有某插件（例如另一台电脑上传时未安装它，而插件清单按本机全量更新），不会把该插件的本机配置/数据当成“远程已更新”：它们会按“仅本机更新（local-changed）”展示，批量应用和“仅应用远程有更新的项”都会跳过，该插件原有的配置和数据仍会保留在远程。
   - `plugins.json` 用 `retainedPlugins` 索引清单外保留的内容，用 `deletions` 记录勾选上传时明确删除的配置行和数据文件。旧快照缺少删除记录时，需要在差异弹窗确认后才能移除本机内容。建议各设备一起升级，旧版上传不会保留这些新字段。
   - 应用配置采用先预检查、再写入的两阶段流程：缺少配置行或密钥无法解析时不修改任何行；写入中途失败会尽量恢复本次已修改的行，不再出现“提示失败但本机配置行已被清空”。应用数据时，如果目标位置已有本机文件但不在本机快照中（文件过大/不可读未采集、或插件未安装但保留数据目录），会拒绝覆盖并提示先确认或移走该文件。
5. **上传本机…**：打开后在弹窗内**单独勾选要上传的插件配置/数据，以及 DSH 设置源**（首次默认全部不勾选，之后恢复上次上传勾选，与主界面勾选无关）；未勾选的项在远程保持原样，且**不会改动这些项的同步基线**（只有本次实际上传成功的方面才更新基线，避免未同步的差异被误判为“仅本机更新”）。预览失败后旧预览立即失效，不能继续上传；采集失败、含不可同步内容或数据目录未完整读取时本次会跳过对应项并保留远程已有内容，不会当成远程删除。确认后点击“上传并推送”；插件清单按本机全量更新，上传时会核对远程提交、所选本机内容、插件清单和上传选项。发生变化或插件重启后须重新预览。写入或推送失败后，缓存会暂停使用，重新拉取远程即可恢复。远程仓库中 DSH 设置存放在 `settings/<source>.json`。
6. **安装/升级/启停/卸载**：行上的操作按钮直接调用 DSH 插件管理器；卸载不会删除 `~/.dsh/<plugin>` 数据目录。

## 本地安装与开发

```bash
npm install
npm run build        # 生成 client.js（esbuild 打包 src/client，包装为 DSH __ModuleLoader__ 模块）
npm run build:check  # 校验 client.js 与源码一致
npm run check        # 校验 package.json、locale、cordis.patch.yml、语法、i18n key 对齐、client.js 包装
npm test             # node --test，含本地 bare Git 仓库端到端测试（约 1 分钟）
```

在 DSH 插件管理器中从本地目录安装（或把仓库打包后安装）。插件入口：

- 宿主：`index.js` → `lib/routes.js` → `lib/service.js`，通过 `ctx.webServer.register({ kind: 'prefix', path: '/dsh-config-sync/api' })` 注册 API；
- 客户端：`client.js`（由 `src/client/index.jsx` 构建），注册 `settings.section` 槽位（“设置 → 配置同步”分区）以及 `dshConfigSync` 语言包。

### 目录结构

```
index.js                 宿主入口：读取 profileContext、创建 service、注册 API
lib/
  constants.js           常量与默认设置
  util.js                错误、规范化 JSON、设置/路径校验、互斥锁
  secrets.js             密钥识别、配置脱敏、AES-256-GCM 信封
  diff.js                JSON Pointer、JSON 三方 diff、LCS 行 diff
  compare.js             SemVer、配置/数据三方状态、插件行与汇总
  snapshot.js            本机快照：插件清单、配置、数据目录、DSH 设置采集
  settings.js            独立设置源：DSH 内置设置与存储域设置（acp_settings）的采集、比较、应用/合并与重启提示
  store.js               远程快照读写（仓库布局，含 settings/）、本地状态（baseline/device/last/selections/passphrase）
  git.js                 Git CLI 安全封装（SSH 限制、路径防穿越、提交与推送）
  actions.js             安装/卸载/升级/启停、配置应用/合并、数据应用与备份
  service.js             状态、刷新、上传预览/上传、diff、批量应用、单插件操作、设置
  routes.js              HTTP 路由：同源校验、16 MiB body 上限、错误映射
src/client/              界面源码（React，构建为 client.js）
  index.jsx              槽位与语言包注册
  components/            SyncPanel、PluginRow、DiffModal、SettingsModal、上传预览、构建批准弹窗等
locale/                  zh.json / en.json 插件元信息
scripts/                 build-client.mjs、check.mjs
test/                    node:test 测试（util、secrets、diff/compare、git、actions、service、routes、snapshot/store、client bundle）
```

## HTTP API

全部为同源 `POST` JSON，位于 `/dsh-config-sync/api` 下：

| 路由 | 作用 |
| --- | --- |
| `status` | 当前设置、本机/远程对比行与汇总（含 `sources` 设置源状态） |
| `refresh` | 拉取远程分支并返回最新状态 |
| `settings` | 校验并保存设置（不接收 passphrase） |
| `selections` | 保存主界面（`scope: "apply"`）或上传弹窗（`scope: "upload"`）的勾选状态到 `state/selections.json` |
| `passphrase` | 读取（`action: "get"`）、保存（`action: "set"`）或清除（`action: "clear"`）本机口令文件 `state/passphrase.json` |
| `diff` | 单个插件（`plugin`）或单个 DSH 设置源（`source`）的配置/数据差异（可带口令解密密钥哈希） |
| `upload/preview` | 返回预览、警告、勾选项和 `expectedHead`、`expectedLocalStamp` |
| `upload` | 传回预览的 `expectedHead`、`expectedLocalStamp` 及相同选项。校验通过后写入并推送，过期时返回 HTTP 409 |
| `action` | `install` / `remove` / `upgrade` / `set-enabled` / `resolve-config`（可带 `source`） / `resolve-version` 等 |
| `apply` | 按勾选项批量应用插件配置/数据与 DSH 设置源配置 |

安全约束：仅接受 `Origin` 与 `Host` 一致的请求；请求体上限 16 MiB；错误响应不包含堆栈；`bad-passphrase` 不会在日志中输出口令；SSH Git 地址与路径穿越在设置层和 Git 层双重校验；仓库写入路径拒绝符号链接。

## 已知限制

- 不自动执行 `git push` 之外的任何远程操作，也不做定时同步。
- **本插件自身（`@liuwei8nn1/dsh-config-sync` / 数据目录 `dsh-config-sync`）不会被采集、列出、勾选或同步其配置与数据**；无论本机是本地目录安装还是发布后的 registry 安装，都不会出现在插件清单中，因此插件的配置与数据不会进入 Git。
- 不处理 `!!js` 等不可序列化配置（标记为 `unsyncable`，不会上传/应用）。
- 插件配置同步只覆盖 profile 的配置覆盖项；写入 DSH storage 域的插件设置只有已适配的“存储域设置源”才同步（当前为 `@miorin/dsh-acp-agents` 的 `~/.dsh/storages/acp_settings.json`，仅同步 `tables.settings.overrides`）。其他 storage 文件（如 `mcp_connector.json`、`cua_permissions_*.json`、`acp_agents_activity/`）、`~/.dsh` 根的零散状态文件和 `~/.dsh/.credentials.yaml` 暂不同步。
- 写入 `acp_settings.json` 需要**完全退出并重开 DSH** 才能生效；重启前请不要在 ACP Agents 设置面板中保存，否则内存旧值可能覆盖外部写入。写入前会备份原文件到本插件数据目录的 `backups/`。
- DSH 内置设置会排除账号、引导、认证、遥测、更新检查、远程连接等高风险行；其余官方配置行尽量纳入，但不同 DSH 版本的行结构可能变化，遇到不可同步项会明确标记而不会强行写入。
- 二进制与加密数据文件只能整侧选择（本机/远程），不支持行级合并。
- 本机路径依赖插件（`link:`/`file:`/绝对路径）仅作为“本机专用”展示，不同步、不可卸载。
- 未在真实 DSH 桌面端进行界面回归前，请先在测试 profile 中验证；仓库内的自动化测试覆盖了宿主逻辑、API 路由、Git 流程与客户端 bundle 的槽位注册。