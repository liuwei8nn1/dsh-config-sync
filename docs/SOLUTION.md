# `@liuwei8nn1/dsh-config-sync` 技术方案（v1）

| 项目 | 值 |
| --- | --- |
| 包名 | `@liuwei8nn1/dsh-config-sync` |
| 版本 | `0.1.0` |
| `engines.dsh` | `^0.4.0-rc.1`（目标环境 DSH `0.4.0-rc.1`） |
| 文档状态 | 已确认设计，可直接据此开发与验收 |
| 依据 | 内部规格 `dsh-config-sync-spec.md`（v1, decided）及本机 DSH 插件/服务接口参考 |

> 约定：文中 `【决定】` 标记的是规格留白或存在轻微歧义的实现取舍；这些取舍不改变已确认的产品行为，集中列在 §17。除这些条目外，其余内容直接来自已确认规格。标识符、字段名用代码格式。本文档只描述设计，不包含构建产物。

---

## 1. 背景、目标与非目标

### 1.1 背景

用户在多台机器上使用同一批 DSH 第三方插件。每台机器上插件的**安装状态、版本、启用状态、配置覆盖值和私有数据目录内容**会逐渐漂移。DSH 插件管理器负责本机安装与启停，但不提供跨机器、可审阅、可选择性应用的同步；配置中又可能混有 `!!js` 等不可序列化表达式与密钥，直接复制 profile 文件既危险也不可靠。

本插件提供一条**显式、手动、可审阅**的 Git 同步通道：把本机快照上传到 Git 仓库的专用子目录，在另一台机器拉取、比较、按项应用或安装。

### 1.2 目标（只同步三类信息）

只同步当前 profile 下**已安装的第三方 bundle 插件**的：

1. **插件清单**：包名、已安装版本、原始安装 spec / 来源类型（`registry` / `git`）、bundle 启用/停用状态。
2. **插件配置**：`configEditor.configuration()` 中属于该插件的配置行，按行 id 记录生效配置的 public 部分；密钥字段以标记占位。
3. **插件数据目录**：`~/.dsh/<plugin-data-dir>/`（通常是未加 scope 的包名 basename，如 `~/.dsh/dsh-market-next`）中的公开文件；密钥类文件默认不同步，可选加密后同步。

### 1.3 非目标（明确不同步、不做）

- 不同步 DSH 自身配置：不碰 `cordis.patch.yml`、`~/.dsh/profiles/*` 文件、providers、MCP 目录、sessions、skills、`~/.dsh` 根下的 `.credentials.yaml`。
- 不直接读写 profile 文件：配置写入只通过 `configEditor`；安装/卸载/升级/启停只通过 `pluginManager`；profile 的 `package.json` 只做只读解析。
- 不自动同步：没有定时器、启动同步、后台轮询或后台推送；只有用户点击“拉取远程”和“上传本机…”。
- 仅 Git SSH：`gitUrl` 只接受 `git@host:path` 或 `ssh://...`；不接受 `http(s)://`、`file://`、本地路径。
- 不自动安装插件：应用配置/数据不会安装、升级、卸载或启停插件；这些是独立的显式行内按钮。
- 不 force push、不 downgrade：不覆盖远程历史；`local-newer` / 不可比较版本不提供降级或自动升级。
- 不内置任何加密密钥：没有默认密钥、没有仓库内置口令。
- 不整仓库清理：上传/刷新只操作配置的 `subdir` 下当前 profile 子树；不使用 `git clean -fdx` 清理整个缓存仓库。
- 本机路径插件（`link:` / `file:` / `workspace:` / 绝对路径）只展示为“仅本机专用插件”，不参与上传、比较和操作。

### 1.4 同步边界一览

| 对象 | 本机采集 | 写入远程 | 从远程应用 | 写入本机 |
| --- | --- | --- | --- | --- |
| 第三方 bundle 清单 | 是 | 是（始终，受 `selected` 影响的是配置/数据） | 不自动；仅显式按钮 | 仅 `pluginManager` |
| 插件配置 public 部分 | 是 | 面板“上传本机”始终写入本机内容（API 传 `selected.config=false` 时保留远程） | 勾选“配置”且非冲突/或显式解决后 | 仅 `configEditor.editRow` |
| 数据目录公开文件 | 是 | 面板“上传本机”始终写入本机内容（API 传 `selected.data=false` 时保留远程） | 勾选“数据”且非冲突/或显式解决后 | 带备份的受控文件写入 |
| 密钥类配置字段/文件 | 识别并隐藏 | 仅 `syncSecrets=true` 且有口令时加密上传；否则不发本机密钥 | 仅 `syncSecrets=true` 且有口令时解密应用 | 同上 |
| 旧市场插件 `dsh-config-sync/` 远程目录 | 否 | 否 | 否 | 否 |
| DSH 自身配置/profile 文件 | 仅只读 `package.json` | 否 | 否 | 否 |

---

## 2. 已确认的产品决策

| # | 决策 | 行为 / 验收要点 |
| --- | --- | --- |
| D1 | 两个独立操作 | **拉取对比**（fetch + 比较，绝不写本地 profile）与 **上传本机…**（预览后推送当前本地快照）。无自动、无定时、无启动同步、无后台轮询。 |
| D2 | 应用不等于安装 | “应用所选/应用配置/应用数据”绝不调用安装/卸载/升级/启停；安装/卸载/升级/启用停用是显式行内按钮。 |
| D3 | 精确 diff 与显式冲突解决 | 配置冲突按字段（JSON 路径）展示 base/local/remote 值，可逐字段选本机/远程；数据文本文件展示行级 unified diff，可选整侧或编辑合并文本；二进制只能整侧选择；密钥永不明文展示。 |
| D4 | 版本不一致强制冲突 | 双方都存在且版本不同、至少一侧有配置，且用户勾选该插件“同步配置”时，在显式解决前始终是冲突（即使配置值完全相同）。未勾选配置时不阻止数据/启停；数据冲突独立。 |
| D5 | 清单含启用状态 | `plugins.json` 记录 `enabled`；`enabledMismatch` 提供“启用/停用”操作向远程状态看齐。 |
| D6 | 设置页入口 | 在 DSH「设置」注册“配置同步”分区（`settings.section`），打开即为完整同步界面；不再注册侧栏入口、main 面板和 plugins.tab。 |
| D7 | 密钥默认关闭 | 默认不同步、不上传、不展示密钥。可选 `syncSecrets=true` + 用户每次输入的口令做 AES-256-GCM 加密；**无内置/默认密钥**。口令只在浏览器组件内存中，随请求发送，不落盘、不进日志、不进仓库。 |
| D8 | 仅手动 + 仅 SSH | 只允许用户显式操作；设置校验拒绝非 SSH URL；git 命令 `BatchMode=yes`，不交互询问。 |
| D9 | 无构建运行时 | 从 GitHub 直接安装，运行不需要构建；提交构建好的单文件 `client.js`；唯一 devDependency 是 `esbuild`；无运行时依赖（Host 只用 Node 内置模块）。 |
| D10 | 包标识 | 包名 `@liuwei8nn1/dsh-config-sync`，版本 `0.1.0`，`engines.dsh: "^0.4.0-rc.1"`。 |

默认设置（插件自身行配置；缺失时使用）：

| 键 | 默认值 | 说明 |
| --- | --- | --- |
| `gitUrl` | `git@gitee.com:alan_lw/data-sync.git` | 仅 SSH |
| `branch` | `main` | 远程分支 |
| `subdir` | `dsh-sync` | 仓库内根子目录（POSIX 相对路径） |
| `sshKeyPath` | `''` | 空则用 ssh-agent / 默认密钥 |
| `cacheDir` | `''` | 空则 `<profileContext.home>/dsh-config-sync/repo`，即 `~/.dsh/dsh-config-sync/repo` |
| `syncSecrets` | `false` | 可选加密密钥同步开关 |

---

## 3. 总体架构与模块职责

### 3.1 架构图

```text
┌──────────────────────── DSH Web Client（浏览器） ────────────────────────┐
│ SyncPanel（设置页 settings.section 分区）                                 │
│ PluginRow · DiffModal(ConfigDiff/DataDiff) · SettingsModal                │
│ UploadPreviewModal · BuildApprovalModal · ConfirmModal · Toast            │
│ 内存状态：passphrase（仅组件 state）、selected、busy、pending action      │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │ 同源 POST JSON  /dsh-config-sync/api/<route>
                               │ （<16 MiB；Origin 校验）
┌──────────────────────────────▼───────────────────────────────────────────┐
│ Host（Node ESM，index.js + lib/*）                                       │
│ routes.js → service.js（互斥锁、编排、权限/参数复核）                     │
│   ├─ snapshot.js  本机采集：pluginManager / configEditor / 数据目录（只读）│
│   ├─ store.js     读缓存仓库中远程快照；读写本机 state/baseline            │
│   ├─ compare.js   纯函数：清单/配置/数据三方比较                          │
│   ├─ diff.js      JSON pointer、三方字段 diff、LCS 行 diff                │
│   ├─ secrets.js   密钥识别、脱敏、AES-256-GCM 信封                         │
│   ├─ actions.js   pluginManager 包装、configEditor 写入、数据应用、baseline │
│   └─ git.js       SSH git clone/fetch/checkout/commit/push（execFile）      │
└───────┬───────────────────────┬─────────────────────┬────────────────────┘
        │ ctx.get(...)          │ 文件 I/O             │ execFile('git', ...)
┌───────▼───────────────┐ ┌─────▼──────────────┐ ┌────▼─────────────────────┐
│ DSH 服务               │ │ 本机只读/受控写入   │ │ Git 缓存仓库              │
│ pluginManager         │ │ configEditor(只读读) │ │ ~/.dsh/dsh-config-sync/   │
│ configEditor          │ │ profile/package.json │ │   repo/  state/  backups/ │
│ profileContext        │ │ 插件数据目录(读/应用)│ │    └─ <subdir>/profiles/  │
│ webServer / logger    │ │ state/ baseline.json │ │       <profile>/...       │
└───────────────────────┘ └─────────────────────┘ └────────────┬─────────────┘
                                                               │ SSH fetch/push
                                                    ┌──────────▼──────────┐
                                                    │ 远程 Git 仓库         │
                                                    │ <subdir>/profiles/... │
                                                    └─────────────────────┘
```

### 3.2 Host / Client 边界

- **Client** 只负责渲染、收集用户选择、发起同源 HTTP 请求；不直接访问文件系统、Git、插件管理服务。它不持有任何密钥值（只可能持有用户刚输入的口令并随单次请求发送）。
- **Host** 拥有全部文件/Git/加解密/插件管理能力；不信任 Client 传来的状态判断：每个动作都重新采集本地快照、重读远程快照、重算状态并再次校验前置条件（避免 TOCTOU，也避免绕过 UI 的非法调用）。
- 口令通过请求 JSON 体按需传递；不进 URL/query/localStorage/sessionStorage/磁盘/日志/仓库。Host 不缓存口令，设置保存绝不包含口令。
- 响应/错误只含标记、布尔、计数与诊断文本；不含密钥明文。

### 3.3 关键文件清单与职责

```text
package.json                 # 包元数据、exports、files、scripts、devDependencies(esbuild)
cordis.patch.yml             # 插入一行 id: dsh-config-sync, name: '@liuwei8nn1/dsh-config-sync'
index.js                     # Host 入口：inject / apply / 路由注册 / service 装配
lib/constants.js             # 包名、默认值、限制、错误码、API 前缀
lib/util.js                  # 安全 JSON、稳定序列化、sha256、key 排序、safeName、校验、Mutex、路径检查
lib/git.js                   # 仅 SSH 的 clone/fetch/checkout/write/commit/push、超时、错误映射
lib/secrets.js               # 密钥识别、sanitize、AES-256-GCM + scrypt 信封
lib/diff.js                  # JSON pointer get/set/del、三方字段 diff、LCS 行 diff
lib/snapshot.js              # 采集本机快照（pluginManager + configEditor + 数据目录）
lib/store.js                 # 远程快照布局读写、baseline/state/device 读写
lib/compare.js               # 纯比较：清单、版本、配置、数据状态
lib/actions.js               # pluginManager 包装、配置应用/合并、数据应用/备份、baseline 更新
lib/service.js               # 编排：status/refresh/diff/settings/upload preview/upload/apply/actions
lib/routes.js                # HTTP handler（前缀 /dsh-config-sync/api）
client.js                    # 构建产物：单文件浏览器模块（提交进仓库）
src/client/index.jsx         # apply、inject、slots、locale、settings.section 设置分区
src/client/api.js            # fetch 封装
src/client/i18n.js           # en/zh 完整词典 + useLocale
src/client/styles.js         # CSS 字符串（.dsh-sync- 前缀，--dsw-alias-* 令牌）
src/client/components/*      # SyncPanel、PluginRow、DiffModal、SettingsModal 等
scripts/build-client.mjs     # esbuild 打包 src/client/index.jsx → 包裹后的 client.js（可 --check）
scripts/check.mjs            # 静态检查：package/exports/files/locale/patch/syntax
test/*.test.js               # node --test
locale/en.json, locale/zh.json
icon.svg
README.md
docs/SOLUTION.md
```

依赖方向：`routes → service → {snapshot, store, compare, actions, git}`；`compare`、`diff`、`secrets`、`util` 为纯模块/仅内置模块，便于单测。所有路径与外部 I/O 通过参数注入（`dshHome`、`profileContext`、settings、`pluginManager`、`configEditor`），测试使用临时目录与 fake 服务，不触碰真实 `~/.dsh`。

### 3.4 为什么直接调用 `pluginManager` / `configEditor`

- `pluginManager` 是 DSH 官方管理入口，负责 pnpm 安装、`expected` 校验与回滚、构建脚本审批（`pendingBuilds`）、`saveExact`、启用状态、更新时旧版本恢复（`restore`）与 `restart-required`/`overridden` 语义。自己拼 `pnpm`/改 `package.json` 会绕过这些保护。
- `configEditor` 是官方配置写入入口：`editRow` 写入整行原始配置、校验并回滚被拒配置、序列化并发写入，保留 YAML 注释、其他行与 `!!js` 表达式。直接改 `cordis.patch.yml` 会破坏用户文件。
- 本插件只**读取** `profileDir/package.json` 的 `dependencies` 来识别原始安装 spec 与来源类型；**不读也不写** `cordis.patch.yml`、profile 下其它文件。配置快照来自 `configEditor.configuration()` 返回的 detached clone；远程快照来自插件管理的 Git 缓存（不是 profile）；baseline 在插件自己的数据目录。因此“快照采集”不会写 profile 文件。
- 所有插件/配置修改只经 `pluginManager`/`configEditor`；唯一直接写本机文件的地方是 `apply-data`：在严格路径校验与备份后写插件自己的数据目录。

### 3.5 包与入口元数据

- `package.json`：`name: "@liuwei8nn1/dsh-config-sync"`、`version: "0.1.0"`、`type: "module"`、`engines.dsh: "^0.4.0-rc.1"`。
- `exports`：`.`、`./client`、`./locale/*.json`、`./icon`、`./package.json`；`files` 包含 `index.js`、`lib`、`client.js`、`cordis.patch.yml`、`locale/*.json`、`icon.svg`、`README.md`、`docs`。`dsh.bundle.patch` 指向 `./cordis.patch.yml`，`dsh.client` 按 DSH 模板声明（`platform`、`immediately`、`inject` 等以模板/官方文档为准）。
- `cordis.patch.yml` 唯一一行：
  ```yaml
  - insert:
      - id: dsh-config-sync
        name: '@liuwei8nn1/dsh-config-sync'
  ```
- Host 入口 `index.js` ESM：`export const inject = ['webServer']`、`export function apply(ctx, config)`（不与 default class 混用）。`ctx.effect(() => ctx.webServer.register({ kind: 'prefix', path: '/dsh-config-sync/api', handler }), 'dsh-config-sync: routes')`。`profileContext`、`pluginManager`、`configEditor` 用 `ctx.get(...)` 惰性获取；缺失时对应操作返回 `service-unavailable`，不使整个 Host 崩溃。
- Host 自身设置来自 `apply(ctx, config)` 的行配置（经 `normalizeSettings` 补默认值并校验）；保存时走 `configEditor.edit(ctx.fiber.entry, ...)`，随后插件重启并携带新配置重新 `apply`。
- `inject` 中只声明实际使用的 Host 服务（至少 `webServer`）；Client 的 `inject` 只声明实际使用的服务（`slots`、`locale`，`layout` 通过 `ctx.inject(['layout'], ...)` 获取）。
- 展示元数据：`locale/en.json`、`locale/zh.json` 的 `{ "meta": { "title": "...", "description": "..." } }`；不写 `meta.detail`；不出现仿官方 `@deepseek*` 标识。

---

## 4. 数据仓库布局与 Schema

### 4.1 目录与隔离

本机（`<profileContext.home>` 即 `~/.dsh`）：

```text
~/.dsh/dsh-config-sync/                  # 插件自身数据目录（所有 profile 共用；不进同步）
  repo/                                  # 默认 cacheDir（专用 Git 缓存工作区）
  state/
    device.json                          # {id, name}
    baseline.json                        # 按 profile 保存上次同步基线（不进 Git）
    last.json                            # 上次刷新/错误摘要（可选信息）
  backups/<timestamp>/<safePlugin>/...   # 数据应用前备份；manifest.json 记录来源
```

远程仓库（`<subdir>` 默认 `dsh-sync`；**只写当前 profile 子树**）：

```text
<subdir>/
  profiles/
    <profile>/
      plugins.json
      configs/<safeName(plugin)>.json
      data/<safeName(plugin)>/
        manifest.json
        files/<relative path...>          # 仅公开文件的原始字节
        secrets.enc.json                 # 仅 syncSecrets 加密上传时存在
    <other-profile>/...                  # 绝不读写
  <repo 中其它文件/目录>                  # 原样保留
dsh-config-sync/...                      # 旧市场插件目录：本插件在任何情况下都不触碰
```

- 隔离方式：默认 `subdir = dsh-sync`，与旧市场插件的根级 `dsh-config-sync/` 不同；本插件只删除并重写 `<subdir>/profiles/<current profile>/`，不清理其它路径、不执行整仓 clean、不改写其它 profile。若用户主动把 `subdir` 配成 `dsh-config-sync`，则会共用旧路径，属于用户自担风险，文档明确不建议。
- 上传对当前 profile 子树是“先删后按内存结果整体重写”，因此已卸载插件的旧配置/数据、取消勾选且不保留的内容不会残留；`selected` 保留语义见 §7.4。
- 路径安全：profile 名、`subdir`、插件名派生路径全部校验；写/删前解析真实路径并确认位于 `<cacheDir>/<subdir>/profiles/<profile>` 内；拒绝符号链接/reparse point 穿越；远程读取同样把 manifest/JSON 当作不可信输入校验（相对 POSIX 路径、无 `..`/绝对路径/反斜杠/NUL、大小与数量限额）。

### 4.2 远程 Schema 与示例

JSON 文件统一 UTF-8、2 空格缩进、结尾 `\n`，对象 key 尽量按字典序排序（数组顺序保留）。时间为 ISO-8601 UTC 字符串。`schemaVersion` 均为 `1`。

#### 4.2.1 `plugins.json`

`{ schemaVersion, profile, capturedAt, device:{id,name}, dshVersion, plugins:[{name, version?, spec, sourceKind, enabled}] }`

```json
{
  "schemaVersion": 1,
  "profile": "desktop",
  "capturedAt": "2026-12-27T08:30:00.000Z",
  "device": { "id": "6f1c2d0e-8a4b-4c5e-9f10-112233445566", "name": "workstation" },
  "dshVersion": "0.4.0-rc.1",
  "plugins": [
    {
      "name": "@scope/dsh-market-next",
      "version": "1.4.2",
      "spec": "^1.4.2",
      "sourceKind": "registry",
      "enabled": true
    },
    {
      "name": "dsh-tool-git",
      "version": "0.3.0",
      "spec": "github:owner/repo#0123456789abcdef0123456789abcdef01234567",
      "sourceKind": "git",
      "enabled": false
    }
  ]
}
```

- 只包含可同步的第三方插件；本机路径插件不写入。
- `version` 缺失时**省略字段**（视为不可比较）；`spec` 为原始依赖 spec，缺失时回退 `name@version`；`sourceKind ∈ {registry, git, local}`（远程快照里不出现 `local`）。

#### 4.2.2 `configs/<safeName(plugin)>.json`

`{ schemaVersion, plugin, pluginVersion, capturedAt, entries: { [rowId]: { rowId, moduleName, effective, secretPaths, unsyncableReason? } }, secrets?: Envelope }`

```json
{
  "schemaVersion": 1,
  "plugin": "@scope/sample-plugin",
  "pluginVersion": "1.2.0",
  "capturedAt": "2026-12-27T08:30:00.000Z",
  "entries": {
    "sample-row": {
      "rowId": "sample-row",
      "moduleName": "@scope/sample-plugin",
      "effective": {
        "endpoint": "https://example.invalid/api",
        "apiKey": { "$dshSyncSecret": true },
        "retry": { "count": 3, "backoff": [1, 2, 4] }
      },
      "secretPaths": ["/apiKey"]
    }
  },
  "secrets": {
    "v": 1,
    "alg": "aes-256-gcm",
    "kdf": "scrypt",
    "N": 16384,
    "r": 8,
    "p": 1,
    "salt": "<b64 16 bytes>",
    "iv": "<b64 12 bytes>",
    "tag": "<b64 16 bytes>",
    "data": "<b64 ciphertext>"
  }
}
```

- `entries` 的 key 为 `rowId`（`entry.options.id`）；没有可同步配置时不写该配置文件。
- `effective` 是**已脱敏**的生效配置：密钥字段值替换为标记 `{ "$dshSyncSecret": true }`；`secretPaths` 是命中路径的 JSON Pointer 数组（以 `/` 开头）。
- `secrets` 可选，仅加密同步时存在。其明文 JSON（UTF-8）【决定】为 `{ "<rowId>": { "<pointer>": <原始密钥值> } }`；AAD 为 `dsh-config-sync/v1/config/<plugin>`。
- 公开文件中绝不出现密钥明文；`unsyncableReason` 为前向兼容保留，v1 写入时不可序列化条目直接不进入 `entries`，原因在本机状态/diff 单独暴露（见 §5.2）。

#### 4.2.3 `data/<safeName(plugin)>/manifest.json` 与文件

`{ schemaVersion, plugin, pluginVersion, capturedAt, files:[{path, size, sha256?, kind:'text'|'binary', encrypted?:true}], secretsFile?: 'secrets.enc.json' }`

```json
{
  "schemaVersion": 1,
  "plugin": "@scope/sample-plugin",
  "pluginVersion": "1.2.0",
  "capturedAt": "2026-12-27T08:30:00.000Z",
  "files": [
    { "path": "settings.json", "size": 128, "sha256": "9f86d081...<64 hex>", "kind": "text" },
    { "path": "cache/index.bin", "size": 4096, "sha256": "4b227777...<64 hex>", "kind": "binary" },
    { "path": ".env", "size": 57, "kind": "text", "encrypted": true }
  ],
  "secretsFile": "secrets.enc.json"
}
```

- 公开文件：`kind`、`size`（字节）、`sha256`（原始字节）；内容位于 `files/<path>`（`<path>` 为相对数据目录的 POSIX 路径）。
- 加密的密钥类文件：`encrypted: true`、`kind`、`size`（**明文**字节数），**不写 `sha256`**；不生成 `files/<path>`。所有加密文件合并在 `secrets.enc.json`（AAD：`dsh-config-sync/v1/data/<plugin>`），其明文 JSON 为：

```json
{
  ".env": { "contentBase64": "<原始字节 base64>", "sha256": "<明文 sha256>", "size": 57 }
}
```

- `secretsFile` 仅在存在加密条目时写 `secrets.enc.json`；无加密条目时省略。公开文件与加密文件不重叠（同名以公开为准；实际因文件名识别不会发生）。

#### 4.2.4 `safeName(plugin)`

【决定】可读清洗名 + `-` + 插件名 sha256 前 8 位十六进制，确定性、Windows 安全：

```text
readable = pluginName 去掉开头 '@'，'/' 替换为 '__'，其余 [^A-Za-z0-9._-]+ → '_'，
           去掉首尾 '.'/'_'，截断到 80 字符；为空则 'plugin'
hash = sha256(utf8(pluginName)).slice(0, 8)
safeName = `${readable}-${hash}`
```

例：`@scope/pkg` → `scope__pkg-<8hex>`（规格中的 `1a2b3c4d` 仅示意后缀形式）。真实插件名存于 JSON 的 `plugin` 字段。读取/写入时同一快照内 `safeName` 必须唯一，理论碰撞则报错拒绝。

### 4.3 本机状态 Schema（不进 Git）

#### 4.3.1 `state/device.json`

```json
{ "id": "6f1c2d0e-8a4b-4c5e-9f10-112233445566", "name": "workstation" }
```

首次使用时创建：`id = crypto.randomUUID()`，`name = os.hostname()`；之后保持不变。文件损坏时【决定】重新生成并记录告警。

#### 4.3.2 `state/baseline.json`

按 profile 保存；仅公开配置与公开数据文件哈希；**不存密钥哈希、明文或口令**。

```json
{
  "schemaVersion": 1,
  "profiles": {
    "desktop": {
      "updatedAt": "2026-12-27T08:31:00.000Z",
      "plugins": {
        "@scope/sample-plugin": {
          "version": "1.2.0",
          "spec": "^1.2.0",
          "enabled": true,
          "config": {
            "entries": {
              "sample-row": {
                "rowId": "sample-row",
                "moduleName": "@scope/sample-plugin",
                "effective": { "endpoint": "https://example.invalid/api", "apiKey": { "$dshSyncSecret": true } },
                "secretPaths": ["/apiKey"]
              }
            }
          },
          "data": { "settings.json": "<sha256 hex>", "cache/index.bin": "<sha256 hex>" },
          "configResolution": {
            "localVersion": "1.2.0",
            "remoteVersion": "1.3.0",
            "localConfigHash": "<sha256 hex>",
            "remoteConfigHash": "<sha256 hex>"
          }
        }
      }
    }
  }
}
```

- `config`：`{ entries }` 或 `null`（`null` 表示基线时双方无配置）；**插件条目不存在**表示“无基线/未知”（新机器或已执行 remove）。两者语义不同（见 §6）。
- `data`：【决定】对象（公开文件路径 → sha256），无公开文件时可为 `{}`；`null` 与缺键都表示无基线条目。逐文件比较以 `baseline.data[path]` 是否存在为准。
- `configResolution`：仅当显式解决后双方版本仍不一致时存在（§6.3）；任何字段变化都会使抑制失效。
- 哈希规范化：`sha256(utf8(stableStringify(publicConfig)))`，对象 key 递归排序、数组保序、保留密钥标记与 `secretPaths`（`effective` 即可完整决定；`entries` 依据 `rowId` 排序），无空白歧义；`secretPaths` 显式保留以区分“字段不存在”与“标记字段”。`publicConfig` 指 `{ entries: ... }` 或 `null`。

#### 4.3.3 `state/last.json`

```json
{
  "schemaVersion": 1,
  "profiles": {
    "desktop": { "lastRefreshAt": "2026-12-27T08:30:10.000Z", "remoteHead": "<sha or null>", "error": null }
  }
}
```

用于 `/status` 的 `git.lastRefreshAt?`、`git.error?` 与 `remote` 摘要。写失败只记日志，不阻断主流程。`/status` 不访问网络；`remote.loaded` 取决于缓存仓库是否存在且能读到当前分支的 `<subdir>/profiles/<profile>`。

---

## 5. 快照采集规则

### 5.1 插件清单与可同步判定

来源：`pluginManager.listBundles()`（每次采集实时调用，不缓存跨请求结果）。**可同步第三方 bundle** 同时满足：

```text
bundle.installed === true
&& bundle.availability === 'profile'
&& bundle.official === false
&& !bundle.name.startsWith('@deepseek-ai/')
&& !bundle.name.startsWith('@deepseek/')
&& !bundle.name.startsWith('@deepseek-harness/')
&& bundle.name !== '@liuwei8nn1/dsh-config-sync'
```

- 依赖 spec 为本地来源 → **仅本机专用插件**：`link:`、`file:`、`workspace:`、绝对路径、盘符路径（如 `C:\...`），或 `bundle.source` 为绝对路径。状态中作为 `localOnly: true` 行展示，无复选框、无操作、不写远程、不参与比较；远程同名项也不对其生效。
- 原始依赖 spec 的读取：只读 `<profileDir>/package.json` 的 `dependencies[pluginName]`（安全解析；失败则回退 `bundle.source`）。`sourceKind` 分类【决定】：
  - `local`：同上本地规则；
  - `git`：以 `github:`、`git+`、`git@`、`ssh://` 开头，或以 `.git` 结尾；
  - `registry`：其余（semver/范围/tag）。
- `spec` = 原始依赖 spec；缺失时回退 `name@version`（版本也缺失时回退 `name`，并省略 `version`）。`version` = `bundle.version`；缺失时省略，比较为 `unknown`，不提供升级。
- `enabled` = `bundle.enabled`；`removable` 来自实时 `bundle`（用于卸载按钮，不写入远程）。
- `rows`/`overrides`/`meta` 不写入远程（配置行另见 §5.2）；`meta` 的标题/图标仅本地展示可选使用。

### 5.2 本机配置采集

对 `configEditor.configuration()` 的每个 `{ entry, inherited, override, inserted }`：

1. **归属判定**（命中任一即属于该 bundle）：
   - `entry.options.name === bundle.name || entry.options.name.startsWith(bundle.name + '/')`；
   - `bundle.rows.some(r => r.rowId === entry.options.id)`；
   - `bundle.overrides.includes(entry.options.id)`。
   - 【决定】同一 entry 若命中多个 bundle：优先 `bundle.rows`/`overrides` 的 `rowId` 精确归属，其次最长 `moduleName` 前缀，保证只归属一个。
2. **生效配置**：`effective = (override && Object.keys(override).length > 0) ? override : (inherited ?? {})`。`effective` 为空对象且无显式 override → 跳过；空配置不产生条目/文件。采集所有匹配且非空的 entry（即使为空对象但存在显式 override 也采集，以表达“清空配置”）。
3. **可序列化校验**（写入任何快照前，对原始 effective 递归）：
   - 允许：`null`、`boolean`、`string`、有限 `number`（拒绝 `NaN`/`Infinity`）、纯数组、纯对象（原型为 `Object.prototype` 或 `null`）；
   - 拒绝：`undefined`、`function`、`symbol`、`bigint`、`Date`/`Map`/`Set`/class 实例等非纯对象、循环引用、含 `undefined` 的对象值等；
   - 命中则整个 entry 标记 `unsyncableReason`（如 `non-serializable: function at /hook`）并**排除出 public 快照**（不静默 JSON 丢失）；状态/diff 暴露原因，该插件配置状态为 `unsyncable`，不自动应用/合并，并提示“含不可序列化配置（如 `!!js`），不同步”。YAML `!!js` 函数会在此被识别。
4. **密钥识别与脱敏**（规则见 §8）：对原始 effective 生成 public `effective`（命中处替换为 `{ "$dshSyncSecret": true }`）与 `secretPaths`。原始值只保留在本次请求的 Host 内存中（应用/上传加密时用），不写 public 文件/缓存/响应/日志。
5. `rowId = entry.options.id`、`moduleName = entry.options.name`。远程应用时按 `rowId` 找当前 `configEditor.configuration()` 的 entry。

快照数据结构（内部）：

```text
LocalConfigSnapshot = {
  entries: { [rowId]: { rowId, moduleName, effective /*public*/, secretPaths, rawEffective? /*仅动作请求内存*/ } },
  unsyncable: [{ rowId, moduleName, reason }]
}
```

### 5.3 本机数据目录采集

**映射**：`<dshHome>/<basename(pluginName)>` 优先，其次 `<dshHome>/<pluginName>`（scoped 时的完整名路径）；取第一个存在的目录。示例：`@scope/foo` → `~/.dsh/foo`，否则 `~/.dsh/@scope/foo`。跳过自身包 `@liuwei8nn1/dsh-config-sync`；【决定】若其它插件的候选目录解析为插件自身数据目录 `~/.dsh/dsh-config-sync`（basename 撞名），也跳过并告警，避免自同步。

**遍历规则**（只读）：

- 路径与目录项若为符号链接/reparse point → 跳过（不跟随目录、不读取目标）。目录解析的真实路径必须位于 `<dshHome>` 内。
- 不进入的目录名（任意层级）：`.git`、`node_modules`、`work`、`tmp`、`cache`、`logs`；任何包含 `.git`（目录或文件）的目录都不递归。
- 跳过的文件名：`.DS_Store`、`Thumbs.db`、`*.log`、`*.lock`、`*.tmp`、`*.swp`；含空字节、非法相对路径、路径穿越的一律拒绝。
- 限额（按排序后的确定顺序遍历，超限记录 skipped 摘要）：
  - 单文件 `> 2 MiB` 跳过；
  - 累计 `> 20 MiB` 后跳过剩余文件；
  - 文件数 `> 1000` 后跳过剩余文件。
- 输出路径为相对数据目录的 POSIX 路径，升序排序（`/` 分隔）；对大小写不敏感文件系统上的大小写冲突【决定】按小写判重，冲突项跳过并记录告警。
- 若没有任何可纳入文件（公开或密钥），数据视为空/不存在。

**文件分类**：

- `text`：合法 UTF-8、无 NUL 字节且大小 `≤ 512 KiB`；否则 `binary`。扩展名 `.json` 的文本文件额外作为 JSON 解析用于密钥扫描（解析失败按普通文本处理）。
- 仅 `text` 公开文件可做行级 diff/合并编辑；`> 256 KiB` 的公开文本在 `/diff` 中不返回文本内容，只返回元数据；`> 512 KiB` 一律 `binary`。

**密钥类文件**：按 §8.1 文件名/内容识别。默认（`syncSecrets=false`）完全不进入上传内容与远程 manifest；本机采集记录 `secretFiles: [{path, size}]` 计数/名称，用于 UI 提示“已识别为密钥，未同步”。`syncSecrets=true` 且上传请求带口令时，才在生成上传快照时读取字节并加密（见 §7.4）。应用远程数据时本机密钥文件始终可本地计算哈希（仅在内存中），用于解密后比对。

**本地数据快照（内部）**：

```text
LocalDataSnapshot = {
  present: boolean,
  publicFiles: { [path]: { size, kind, sha256 } },     // 公开文件哈希；内容按需读取/校验
  secretFiles: { [path]: { size, kind, sha256? } },     // 名称+哈希（哈希仅内存，用于解锁后比较）；内容按需
  skipped: [{ path, reason }]                           // 限额/排除/错误摘要，供状态提示
}
```

【决定】数据目录中普通文件读取失败（权限、竞态消失）记录到 `skipped` 并继续，不让整个 `/status` 失败；若目录本身不可读则视为空并附告警。

---

## 6. 三方比较与冲突模型

输入：本机快照 `L`、远程快照 `R`（缓存仓库当前分支的公开快照）、基线 `B`（`baseline.json` 当前 profile）。`compare` 为纯函数，不访问 I/O。

### 6.1 行结构

对可同步插件名并集（`L ∪ R`）生成行；`localOnly` 的本机路径插件单列一行（`remote: null`、`localOnly: true`、所有 `actions` 为 false、不参与远程比较，状态徽标显示“本机专用”）。

```json
{
  "name": "@scope/sample-plugin",
  "title": "可选显示标题（来自本地 bundle.meta，存在字符串时）",
  "local": { "version": "1.2.0", "enabled": true, "spec": "^1.2.0", "sourceKind": "registry", "removable": true },
  "remote": { "version": "1.3.0", "enabled": true, "spec": "^1.3.0", "sourceKind": "registry" },
  "localOnly": false,
  "versionCompare": "remote-newer",
  "enabledMismatch": false,
  "actions": {
    "install": false, "remove": false, "upgrade": true, "setEnabled": false,
    "applyConfig": false, "applyData": false, "resolveVersion": true
  },
  "config": {
    "presentLocal": true, "presentRemote": true,
    "state": "version-conflict",
    "versionMismatch": true, "conflict": true, "forcedByVersion": true,
    "suppressed": false,
    "counts": { "localEntries": 1, "remoteEntries": 1, "unsyncable": 0, "localSecretPaths": 1, "remoteSecretPaths": 1 }
  },
  "data": {
    "presentLocal": true, "presentRemote": true,
    "state": "diverged", "conflict": false,
    "filesCounts": { "equal": 2, "remoteOnly": 1, "localOnly": 1, "remoteChanged": 0, "localChanged": 0, "conflict": 0, "locked": 0, "localSecretOmitted": 1 },
    "secretsOmitted": 1
  }
}
```

- `local` 为 `null` 表示远程独有；`remote` 为 `null` 表示本地独有（远程无）。`localOnly` 专指“本机路径插件”，不是“远程无”。
- `actions.applyConfig` / `applyData`：仅当对应方面可被普通 `/apply` 处理（`config.state === 'remote-changed'`；`data.state ∈ {remote-changed, diverged}` 且无 `needs-passphrase`）时为 true；`actions.resolveVersion` 在 `config.state === 'version-conflict'` 时为 true；`conflict` 类操作由 UI 的 DiffModal 处理。`actions` 供按钮显隐/禁用参考，Host 动作时仍重新校验。
- 状态字段 `config.conflict` 在 `conflict`/`version-conflict` 时为 true；`forcedByVersion` 仅 `version-conflict` 为 true；`suppressed` 表示版本冲突抑制记录当前生效。`data.conflict` 在 `data.state === 'conflict'` 时为 true。

### 6.2 清单与版本比较

`versionCompare`（`local.version` vs `remote.version`）：

| 条件 | 结果 |
| --- | --- |
| 任一侧不存在 / 任一侧缺 `version` | `unknown` |
| 两个字符串完全相等（即使不是 SemVer） | `equal` |
| 两侧均可按 SemVer 解析（`^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$`） | 按 SemVer 比较：数字比较；预发布 `<` 正式版；预发布标识逐段数字按数值、否则 ASCII 字典序，数字标识 `<` 非数字标识；忽略构建元数据。升序得 `remote-newer` / `local-newer` / `equal` |
| 两侧都不是 SemVer 且字符串不等 / 仅一侧可解析 | `incomparable` |

`versionsDiffer(a,b)`（版本冲突候选使用）：两侧都有值，字符串不等，且不是“都可解析为 SemVer 且比较为 0”；任一缺失返回 false（不强制）。

`enabledMismatch = 双方存在 && local.enabled !== remote.enabled`。

动作资格：

| 动作 | 条件 |
| --- | --- |
| `install`（安装） | 远程存在、本地不存在（非本机路径）。按 §9.3 安装；安装不改本地数据目录。 |
| `remove`（卸载） | 本地存在、远程不存在、实时 `bundle.removable === true` 且非本机路径。仅 `removeBundle`，**不删除本地数据目录**。 |
| `upgrade`（升级） | 双方存在且 `versionCompare === 'remote-newer'`。仅升不降；`local-newer` / `incomparable` / `unknown` 无升级按钮。 |
| `setEnabled`（启用/停用） | 双方存在且 `enabledMismatch`；操作值为 `remote.enabled`。 |
| 配置/数据应用 | 见 §6.3、§6.4 与 `/apply` 规则。 |
| 解决版本冲突 | `config.state === 'version-conflict'`。 |

版本比较不依赖 baseline；无 baseline 的新机器同样按实际 `L`/`R` 比较。

### 6.3 配置状态机

**规范化**：每侧配置归一为 `{ [rowId]: { rowId, moduleName, effective, secretPaths } }`；没有任何可同步 entry → `null`（无配置）。`unsyncable` entry 不进入归一化，但单独记录。

**相等性**：对 public `effective`（保留密钥标记）做深度相等，加上 `rowId`/`moduleName` 键集合；`secretPaths` 作为标记字段的存在性按 public `effective` 中标记路径体现。实际密钥原始值**不参与**配置相等比较。两侧仅有密钥原始值不同不会产生整配置冲突；远程密钥只在显式选择/应用且口令可用时才应用（§8.5）。

**三方规则**（设 `B` 为基线配置）：

| 条件（按顺序判定） | 状态 |
| --- | --- |
| 本地有 `unsyncable` entry | `unsyncable`（最高业务优先级，阻止该插件配置的自动应用/合并；仍展示版本不一致标记） |
| `R !== null && local === null`（本地插件未安装而远程有配置） | `missing-local-plugin`（UI：先安装后应用） |
| 至少应有一侧配置非空（否则 `L=R=null`） | 继续下述 |
| `L == R`（均为 `null` 或 public 深度相等） | `equal`（无配置时为 `none`） |
| **版本强制冲突候选**成立（见下） | `version-conflict`（优先于下面的 `conflict`/`remote-changed`/`local-changed`） |
| baseline 已知（当前 profile 存在该插件条目，`B` 可为 `null`）：`L == B && R != L` | `remote-changed`（含远程删除：`R = null, B != null, L == B`） |
| baseline 已知：`R == B && L != R` | `local-changed`（含本地删除：`L = null, B != null, R == B`） |
| baseline 已知但以上都不满足（双方都改且不同，含一方删除另一方修改、或不可解释） | `conflict` |
| baseline 不存在（未知）：`L != R` | `conflict`（无 base 首次运行） |

- `none`：双方都没有配置且本地无 unsyncable 条目；与 `equal` 在 UI 上都显示无差异，但徽标用语分别为“无配置”/“一致”。
- 本地删除全部配置（`L = null`）是合法变化：若基线有配置且远程等于基线 → `local-changed`；若远程也改了 → `conflict`。应用远程配置会重新写回；`mode: remote` 对“远程无配置”不适用（`no-remote-config`）。上传勾选配置且本地无配置会移除远程配置（§7.4）。
- baseline 是否有该插件条目区分“已知 `B=null`（无配置）”与“无基线未知”。安装/上传/数据应用会在需要时创建最小基线条目（§6.7）。

**版本强制冲突**：

```text
forced = 双方插件都存在
      && 双方 version 都有值 && versionsDiffer(local.version, remote.version)
      && (local 有 public 配置条目 || remote 有 public 配置条目)
      && !(configResolution 存在且四项全部匹配当前值)
```

- `configResolution = { localVersion, remoteVersion, localConfigHash, remoteConfigHash }`；`localConfigHash = sha256(canonical(localPublicConfig))`，`remoteConfigHash = sha256(canonical(remotePublicConfig))`；版本字符串精确比较。当前任一侧版本或 public 配置变化即不再匹配 → 重新触发 `version-conflict`。
- 强制冲突与配置内容是否相同无关：即使 `L == R`，只要版本不同且候选成立、未被抑制，状态也是 `version-conflict`（不是 `equal`）。
- 强制冲突与“同步配置”勾选的关系：服务端状态机始终把候选标记为 `version-conflict`（徽标与守卫）；**必须显式解决**的约束落在所有配置同步入口：`/apply` 遇到 `version-conflict` 一律跳过（`unresolved-conflict`），`apply-config` 不带版本覆盖标志时报 `version-conflict`，数据/启停/安装/卸载不受影响。未勾选“配置”时批量应用不会触碰配置；数据冲突独立。上传不因版本冲突被硬阻止，但上传预览必须醒目标注双方版本差异与覆盖后果（§7.4）。
- 抑制记录只由显式解决写入（§7.2、§6.7）；`remote.version == local.version` 时普通规则接管，不写/删除 `configResolution`。

**`unsyncable` 与版本冲突并存**：`state` 显示 `unsyncable`（配置无法安全应用），但行上仍保留 `versionMismatch: true`，用户可升级/保留本机/仅应用数据；修复（去掉 `!!js` 改为可序列化值）后再解决版本冲突。

### 6.4 数据状态机（逐文件与聚合）

每侧数据归一为 `path → { sha256?, size, kind, encrypted?, locked? }`：

- 公开文件：`sha256` 已知；`encrypted` 不存在。
- 远程加密密钥文件：`encrypted: true`，manifest 无 `sha256`。若 `syncSecrets=true` 且请求提供正确口令 → 解密并用明文计算 `sha256`，`locked=false`；否则 `locked=true`，不参与哈希比较。
- 本机密钥类文件：默认（`syncSecrets=false`）不参与普通比较，逐文件状态为 `local-secret-omitted`；开启 `syncSecrets=true` 时本地哈希始终可计算（内存中），有口令时可与远程解密哈希比较。本地密钥文件**永远不会被覆盖/删除**，除非 `syncSecrets=true`、口令正确且用户显式选择远程/显式删除场景（且远程确有对应状态）。

**逐文件状态**（`localHash` / `remoteHash`；缺失记 `null`；`baseHash = baseline.data[path]`，键不存在视为无基线）：

| 优先级/条件 | 状态 | 含义 / 允许操作 |
| --- | --- | --- |
| 远程加密文件且 `locked` | `remote-encrypted-locked` | 需口令解锁后才能比较/应用；“使用远程”必须带口令。 |
| 本机密钥文件且未开启/未解锁加密同步（`local-secret-omitted`） | `local-secret-omitted` | 仅本机，不上传（除非开启加密并有口令），不可被远程覆盖/删除。 |
| `localHash == remoteHash`（含二者皆无） | `equal` | 无需操作。 |
| 有基线条目（`baseHash` 存在）且 `localHash != baseHash && remoteHash == baseHash` | `local-changed` | 本机改了或删了；应用远程不触碰；上传可更新。 |
| 有基线条目且 `localHash == baseHash && remoteHash != baseHash` | `remote-changed` | 远程改了或删了；应用远程会写入/删除。 |
| 有基线条目且双方都偏离基线（`localHash != baseHash && remoteHash != baseHash`）且 `localHash != remoteHash` | `conflict` | 需显式逐文件选边或合并。 |
| 无基线条目、仅本机有（`localHash != null, remoteHash == null`） | `local-only` | 本机新增；应用远程不触碰；上传会加入。 |
| 无基线条目、仅远程有（`localHash == null, remoteHash != null`） | `remote-only` | 应用远程会新增。 |
| 无基线条目、两侧都有且哈希不同 | `conflict` | 无共同祖先，必须显式选择。 |

说明：

- 基线存在但该路径无条目（例如基线时双方都没有，或已应用过远程删除）按“无基线条目”处理：本地有→`local-only`，远程有→`remote-only`。因此远程删除只有在基线曾记录该路径时才自动应用；无基线时“远程没有”不会被误当作删除。
- 密钥类/加密文件不写入 `baseline.data`（不存密钥哈希）。因此它们永远按“无基线条目”规则比较：两侧相同→`equal`，两侧不同→`conflict`，仅一侧存在→对应 `local-only`/`remote-only`/`local-secret-omitted`；不会出现自动的 `remote-changed`/`local-changed`。这是不存密钥哈希的直接结果，见 §15。
- 远程加密密钥文件在本机没有同名文件：状态 `remote-encrypted-locked`（无口令）或解锁后 `remote-only`。本机密钥文件而远程不存在：默认 `local-secret-omitted`，开启加密时 `local-only`（上传加密后远程才有）。

**聚合状态**（`data.state`，按优先级）：

| 优先级 | 条件 | 聚合状态 |
| --- | --- | --- |
| 1 | 任一文件 `remote-encrypted-locked` | `needs-passphrase` |
| 2 | 任一文件 `conflict` | `conflict` |
| 3 | 同时存在远程侧变化（`remote-only`/`remote-changed`）与本地侧变化（`local-only`/`local-changed`） | `diverged`（UI：“双方各有修改”，`conflict=false`；应用远程只动远程侧文件） |
| 4 | 仅存在 `remote-only`/`remote-changed` | `remote-changed` |
| 5 | 仅存在 `local-only`/`local-changed` | `local-changed` |
| 6 | 其余（全 `equal`，或只有 `local-secret-omitted`） | `equal`（无任何文件且双方无数据时 UI 显示“无数据”） |

- `diverged` 不是冲突：应用远程只写/删 `remote-only`/`remote-changed` 文件，`local-only`/`local-changed` 原样保留。只有同一路径双方都改才是 `conflict`。
- 无口令时 `needs-passphrase` 优先于“未知冲突”：因为锁定文件可能隐藏冲突。`local-secret-omitted` 不计入聚合的本地变化，避免仅因本机密钥文件而显示可应用的“本机已修改”。

### 6.5 Diff 表示（字段级/行级）与合并

`POST /diff` 按需计算；不写任何文件。

**配置 diff 返回**：`{ plugin, diff: { config: { state, versionMismatch, forcedByVersion, suppressed, baselineKnown, entries:[...], unsyncable:[...] }, data: {...}, list? } }`。每个 entry：

```json
{
  "rowId": "sample-row",
  "moduleName": "@scope/sample-plugin",
  "status": "changed",
  "base": { "present": true, "effective": { "endpoint": "https://old.invalid", "apiKey": { "$dshSyncSecret": true } } },
  "local": { "present": true, "effective": { "endpoint": "https://local.invalid", "apiKey": { "$dshSyncSecret": true } } },
  "remote": { "present": true, "effective": { "endpoint": "https://remote.invalid", "apiKey": { "$dshSyncSecret": true } } },
  "secretPaths": { "local": ["/apiKey"], "remote": ["/apiKey"], "base": ["/apiKey"] },
  "diffs": [
    { "path": "/endpoint", "kind": "changed", "local": "https://local.invalid", "remote": "https://remote.invalid", "base": "https://old.invalid" },
    { "path": "/apiKey", "kind": "changed", "local": { "missing": true }, "remote": { "missing": true }, "base": { "missing": true }, "secret": true }
  ],
  "unsyncableReason": null
}
```

- `path` 为 JSON Pointer（RFC 6901：`~`→`~0`、`/`→`~1`，数组下标为数字段）。`kind`：`added`（本地不存在、远程存在）、`removed`（本地存在、远程不存在）、`changed`（两侧都存在且不等）。
- 值缺失用包装对象 `{ "missing": true }` 表示，区别于真实 `null`；base 未知/不存在时 `base` 字段省略或 `{ "missing": true }`（无基线时 entry 的 `base.present=false`）。`secret: true` 的 diff 仅表示密钥标记坑位变化（如字段从无到有），UI 只显示“已加密/已排除（值隐藏）”，不显示任何值。
- **字段级 diff 算法**【决定】：对两侧 public effective 递归比较纯对象；对象逐 key 递归；**数组按原子值整体比较**（不同则在该数组路径记一条 `changed`，整数组值展示；不按元素拆分）；原始值用 `Object.is` 风格严格相等且类型一致（`1` 与 `"1"`、`true` 与 `1`、`0` 与 `false` 都算 `changed`）。`secretPaths` 命中路径强制按密钥规则处理，不对其值展开 diff。equal 的 entry 不列 diff（`diffs: []`）。某侧整个 entry 缺失时，用该侧全部叶子路径对另一侧生成 `added`/`removed` 差异。
- 客户端“可编辑合并”：不传合成后的完整配置；只传 `fieldChoices: { [rowId]: { [path]: 'local' | 'remote' } }`，由 Host 按 §7.2 在服务端合并并写入。`path` 为上述 JSON Pointer；对对象内仅一侧存在的字段，选 `local` 表示保留/写入本地值，选 `remote` 表示保留/写入远程值（即从结果中删除本地独有字段）。未列出的差异字段默认 `remote`。base 值只读展示，不可选为合并结果。
- **数据 diff 返回**：`data: { state, files: [{ path, status, localMeta, remoteMeta, kind, binary, canMerge, secret, locked, textLocal?, textRemote?, lineDiff? }] }`。`binary = kind === 'binary'`；`canMerge = !binary && !secret && 两侧为公开文本（存在或按文本合并）`；【决定】可合并编辑仅限公开文本文件（`text`，`≤ 512 KiB`），至少一侧存在；缺失一侧视作空文本并标明。公开文本 `> 256 KiB` 时省略 `textLocal`/`textRemote`/`lineDiff`。`secret: true`（加密或本机密钥文件）永不返回内容。
- **行级 diff**：`lib/diff.js` 对两侧文本按行做 LCS，输出 `lineDiff: [{ t:' '|'+'|'-', text, a?, b? }]`；`t=' '` 两侧共有（`a`,`b` 为 1 起始行号），`'+'` 仅远程/新侧（`b`），`'-'` 仅本地/旧侧（`a`）。UI 将本地→远程的差异着色（`+` 绿、`-` 红）并显示行号。行切分【决定】按 `\n`，显示时去掉行尾 `\r`（保持原始字节不被展示层修改）。
- 合并编辑只接受公开文本的 UTF-8 文本，客户端 Base64 编码为 `contentBase64`；Host 校验解码后为合法 UTF-8、大小 `≤ 512 KiB`、目标路径属于该插件数据目录、原文件当前可合并（非 binary/secret）；写文件采用临时文件+原子 rename。

### 6.6 无 baseline 首次运行

新机器或基线缺失时：

- 清单/版本：直接用 `L` 与 `R` 比较（远程独有→`install`，仅本机→`remove`（若可卸），远程较新→`upgrade`，启用不同→`setEnabled`）；无“双方都改”的列表冲突概念。
- 配置：`L == R` → `equal`（或 `none`）；否则 `conflict`（无 base）；除非触发 `unsyncable`/`missing-local-plugin`/`version-conflict`。用户必须显式处理冲突：`local`（保留本机，基线记为远程）、`remote`/`merge`（显式覆盖/合并）。远程独有插件的配置状态是 `missing-local-plugin` 而不是 `conflict`；安装该插件成功后最小基线条目建立，配置转为 `remote-changed`，可普通应用。
- 数据：逐文件按无基线规则（相等→`equal`，仅本机→`local-only`，仅远程→`remote-only`，两侧不同→`conflict`）。

### 6.7 Baseline 更新规则

基线的唯一目标是让下一次比较知道“上次共同认可的状态”；仅在操作成功后更新，失败不更新。

| 操作 | 成功后的 baseline 变化 |
| --- | --- |
| **上传成功** | 用上传后的本地快照**整体替换**当前 profile 的基线：本地存在的可同步插件记录 `version/spec/enabled`、public `config`（entries 或 null）、公开数据文件哈希（不存密钥哈希）；本地不存在的插件条目删除；所有 `configResolution` 清除（整体替换）；更新 `updatedAt`。即使某些方面未勾选（远程被保留）也如此【规格要求】；因此随后比较可能对被保留的远程方面显示 `remote-changed`/`local-changed`，不丢数据。 |
| **install 成功** | 设置/更新该插件条目 `version/spec/enabled = remote` 对应值；新条目以 `config: null, data: null` 起（配置/数据基线不自动改）；已有条目的 `config`/`data`/`configResolution` 保持不变。 |
| **upgrade 成功** | `baseline.version = remote.version`、`baseline.spec = remote.spec`；`enabled`/`config`/`data`/`configResolution` 不动。 |
| **remove 成功** | 删除该插件的整个基线条目（远程仍有 → 下次为 remote-only，可安装）。 |
| **set-enabled 成功** | `baseline.enabled = remote.enabled`；其余不动。 |
| **apply-config（普通成功，`remote` 或 `merge`）** | `baseline.config = 远程 public 配置`；若操作后双方版本仍不同（仅可能通过显式解决路径），写 `configResolution = { localVersion: 当前本地版本, remoteVersion: 远程版本, localConfigHash: 应用后本地 public 配置哈希, remoteConfigHash: 远程 public 配置哈希 }`；升级后版本已相同则清除 `configResolution`；`version`/`spec`/`enabled` 不因纯配置应用改变（`upgrade-apply` 例外，升级成功即更新 `version/spec`）。 |
| **apply-config 部分失败（任一条目 editRow 失败或缺少本地行）** | 不更新 `baseline.config`、不写 `configResolution`；已成功写入的条目保留（见 §7.5）。 |
| **resolve-config `local` / `keep-local`** | 不写本地；`baseline.config = 远程 public 配置`；若版本不同写 `configResolution`（`localConfigHash` = 当前本地 public 哈希，`remoteConfigHash` = 远程 public 哈希）；版本相同则不需要记录。`baseline.version` 保持本地。 |
| **resolve-config `remote`/`merge`、`use-remote`（不升级）** | 应用成功后 `baseline.config = 远程`；若版本仍不同写 `configResolution`（`local` 哈希为应用后本地 public 哈希：remote 模式等于远程；merge 模式为合并结果）；`baseline.version` 保持本地。 |
| **`upgrade-apply` 成功升级 + 配置应用成功** | 升级成功时先更新 `version/spec`；配置应用成功后 `baseline.config = 远程`；若升级后采集的本地版本等于远程版本则删除 `configResolution`（正常应相等）；否则按上式写新 resolution。 |
| **`upgrade-apply` 升级成功但配置应用失败/部分失败** | `baseline.version/spec` 已更新；`baseline.config` 与 `configResolution` 保持不变；结果 `ok:false, partial:true`。 |
| **数据应用（apply-data / resolve-data）** | 对每个**实际应用的公开文件**（远程新增/修改/删除/合并写入）：`baseline.data[path] = 远程 public sha256`；远程删除时删除该键。对显式选择 `local` 的冲突或普通远程变更文件（`L != R`）：`baseline.data[path] = 远程 sha256`（远程无该文件则删除键），使其变为 `local-changed`（远程已删则成为 `local-only`）。未选择/未解决的冲突、默认跳过的 `local-only`/`local-changed`、以及被跳过的文件：baseline 不动。加密密钥文件不写入 `baseline.data`。插件无基线条目时创建最小条目 `{ version: remote.version, spec: remote.spec, enabled: remote.enabled, config: null, data: <上述哈希> }`。 |
| **数据应用失败（部分文件写入失败）** | 仅对成功写入/删除/显式保留的文件按上一条更新；失败文件保持原基线；返回 `ok:false` + 明细 + `backupDir`。 |
| **任意动作失败/取消/待审批（pendingBuilds）** | baseline 不变。 |

`baseline.config` 始终存 `{ entries: {...} }`（无配置为 `null`）；`baseline.data` 只存公开文件哈希。`updatedAt` 每次成功写基线时更新。

---

## 7. 同步流程

所有会改变状态/缓存/网络的操作由 Host 进程内异步互斥锁串行化；已有操作进行时立即返回 HTTP 409 `busy`（不排队）。按钮在客户端请求期间禁用。任何流程都不自动安装插件、不自动解决冲突。

### 7.1 拉取对比（`POST /refresh`）

1. Client 点击“拉取远程”；`POST /refresh`。
2. Host 加锁、校验设置与 Git URL；调用 `git.syncFromRemote()`：必要时 clone，更新 `origin` URL，fetch，`checkout -f -B <branch> origin/<branch>`（远程无该分支时 `checkout -B <branch>`）；**不执行整仓 clean**。
3. 采集本地快照 `L`；从缓存工作区读取远程快照 `R`；读取 baseline `B`；`compare(L, R, B)` 生成 `rows` 与 `summary`。
4. 更新 `last.json`（`lastRefreshAt`、`remoteHead`、清除/记录错误）；**不写本地 profile、不改 baseline**。
5. 返回 `{ status, refresh: { head, branch, cloned } }`。Client 用返回的 `status` 重绘（也可再请求 `/status`）。
6. 网络/认证等错误：`{ ok:false, error:{ code, message, details? } }`，`last.json` 记录错误摘要；Client 显示错误并提供重试。`/status` 不访问网络，成功拉取前 `remote.loaded=false`，UI 显示“尚未拉取远程数据”。

```mermaid
sequenceDiagram
    participant U as 用户
    participant C as Client
    participant H as Host(service/actions)
    participant PM as pluginManager/configEditor
    participant G as Git 缓存
    participant R as 远程仓库
    U->>C: 点击“拉取远程”
    C->>H: POST /refresh
    H->>G: syncFromRemote()
    G->>R: git fetch / checkout -f -B
    H->>PM: listBundles + configuration + 读数据目录
    PM-->>H: 本地快照 L
    H->>G: 读 <subdir>/profiles/<profile> 远程快照 R
    H->>H: compare(L,R,baseline) → rows
    H-->>C: status + refresh
    C-->>U: 列表/徽标/摘要；不写 profile
```

### 7.2 应用所选、配置/数据冲突解决、版本冲突解决

#### 7.2.1 批量应用 `/apply`

请求 `{ items:[{ plugin, config?:{ selected, mode?, fieldChoices? }, data?:{ selected, fileChoices? } }], passphrase? }`。Host 对每个 item 顺序处理，单个失败不阻断其它 item：

- **配置**（`config.selected === true`）：重新采集并计算状态：
  - `remote-changed`：仅此状态由批量路径自动应用，`mode` 按 `remote`（`fieldChoices` 不用于普通批量；`mode: merge` 需走显式 `resolve-config`）→ 执行 `applyConfig(mode:'remote')`；
  - `version-conflict` / `conflict`：跳过，结果原因 `unresolved-conflict`（客户端必须先在 DiffModal 解决）；
  - `local-changed` / `equal` / `none`：跳过（`skipped`，原因 `already-synced`/`no-remote-config`/`local-changed`）；
  - `missing-local-plugin`：跳过 `plugin-not-installed`（UI 提示“先安装后应用”，安装后配置变为 `remote-changed` 再应用）；
  - `unsyncable`：跳过 `unsyncable`。
- **数据**（`data.selected === true`）：
  - 聚合 `conflict` → 跳过 `unresolved-conflict`（需 DiffModal 逐文件选择）；`needs-passphrase` → 跳过 `passphrase-required`（或先提供口令解锁）；
  - 聚合 `remote-changed` / `diverged` → 执行 `applyData`，只应用远程侧文件（`remote-only`/`remote-changed`），本地侧文件不动，无冲突；缺少口令不影响公开文件，锁定加密文件存在时需口令（聚合已为 `needs-passphrase`）；
  - `local-changed` / `equal` / 无数据 → 跳过；
  - 本地插件不存在（远程独有）→ 跳过 `plugin-not-installed`。
- 返回 `{ results: [ { plugin, config?: {status, ...}, data?: {status, ...} } ], status }`；每个结果 `status ∈ applied | skipped | failed | pending`，附 `code`/`message`/warnings。`status` 为动作后的最新状态。HTTP 业务成功信封 `ok:true`，逐项成败看 `results`；整个请求被拒绝（忙、参数非法）走错误信封。

#### 7.2.2 配置应用 `applyConfig(plugin, opts)`

`opts = { mode:'remote'|'merge', fieldChoices?, allowVersionMismatch?, allowLocalOverwrite?, passphrase? }`（由 `/action apply-config`、`resolve-config`、`resolve-version` 调用）：

1. 重新采集本地（含原始配置值，仅内存）、读取远程；无远程配置 → 错误 `no-remote-config`。本地有 `unsyncable` → 错误 `unsyncable-config`。本地插件未安装 → `plugin-not-installed`。
2. 重算配置状态；`versionMismatch` 且 `!allowVersionMismatch` → 错误 `version-conflict`。`state === 'conflict'` 且未带 `allowLocalOverwrite` → 错误 `conflict`（`/action apply-config` 仅在显式覆盖标志下允许；普通路径由 `resolve-config` 内部设置标志）。`state` 非 `remote-changed` 且未带覆盖/解决标志 → `not-applicable`。
3. 立即重新获取 `configEditor.configuration()`，按 `rowId` 建立 id→entry 索引。
4. 对每个远程 entry（按 rowId 排序）：
   - 本地找不到同 `rowId` 的 entry：记入 `missingRows` 并跳过（警告“缺少配置行 `<rowId>`，安装/启用插件后再应用”）；不新建行。
   - 构造目标 public 配置 `desired`：
     - `mode:'remote'`：深拷贝 `remote.effective`（含密钥标记）。
     - `mode:'merge'`：从 `remote.effective` 开始；对 `fieldChoices[rowId]` 中每个 `'local'` 的路径，若本地 public 存在该路径则写入/替换为本地值，否则从 `desired` 删除该路径；未列出的差异字段默认取远程。`fieldChoices` 中未知路径忽略并告警。
   - 解析密钥标记（§8.5）：把 `desired` 中的 `{ "$dshSyncSecret": true }` 替换为原始密钥值或按规则删除并告警；可能需要解密远程 `secrets` 信封，错误 `passphrase-required` / `bad-passphrase` 使整个请求在写入前失败（预解析所有 entry 后再开始写入，避免写一半才发现口令错误）。
   - 写入：`configEditor.editRow(entry, () => desiredRaw)`（`desiredRaw` 为完整原始配置，不 spread 当前配置；该行未出现在远程的本地字段会被移除）。逐条 `try/catch`：失败记录诊断并继续后续 entry；成功条目保留（DSH 对单条校验失败会回滚该条）。
5. 结果：
   - 全部远程 entry 成功且无 `missingRows`：`ok:true`，按 §6.7 更新基线（`baseline.config = remote`；若版本仍不同或合并，写 `configResolution`）。返回 `{ ok:true, appliedRows:[...], warnings, backup?:不适用 }`。
   - 存在 editRow 失败或 `missingRows`：`ok:false, partial:true, appliedRows, failedRows, missingRows, errors, warnings`；**不更新基线配置**。Client 保留模态框并展示部分结果，允许重试。
6. `apply` 成功写本地后，DSH 可能要求重启/重载该插件（`configEditor` 负责）；`restart-required` 类提示会通过 DSH 机制/状态刷新体现；Client 在动作后刷新状态。

#### 7.2.3 配置冲突解决 `resolveConfig`

`decision ∈ { local, remote, merge, use-remote-version }`：

| decision | 行为 | baseline / 版本 |
| --- | --- | --- |
| `local` | 不写本地配置 | `baseline.config = remote`；版本不同则写 `configResolution`（localHash=当前本地 public，remoteHash=远程 public）；版本相同则无 resolution。之后通常显示 `local-changed`。 |
| `remote` | `applyConfig(mode:'remote', allowVersionMismatch:true, allowLocalOverwrite:true)` | 成功后 `baseline.config = remote`；版本仍不同则写 resolution（localHash=应用后本地 public=remote）。 |
| `merge` | `applyConfig(mode:'merge', fieldChoices, allowVersionMismatch:true, allowLocalOverwrite:true)` | 成功后 `baseline.config = remote`；版本仍不同则写 resolution（localHash=合并后的本地 public 哈希，remoteHash=远程 public 哈希）。 |
| `use-remote-version` | 等价于 `resolveVersion({decision:'use-remote'})`（应用远程配置、不升级、记录 resolution、保留本地版本） | 见下表。 |

对同版本配置冲突（`state === 'conflict'` 且版本相同），`local`/`remote`/`merge` 均可用；没有版本冲突时无需 resolution。对 `remote-changed` 状态，`local` 可作为“显式保留本机”（基线记为远程，转为 `local-changed`）；`merge` 可作为“应用所选字段”的合并写入（由 DiffModal 的“应用所选字段”在版本相同且非冲突时调用）。

#### 7.2.4 版本冲突解决 `resolveVersion`

前置：双方插件都存在且版本不同（`versionCompare !== 'equal'`）；`remote` 配置存在与否按决策校验。

| decision | 前置 | 行为 | baseline / 版本 |
| --- | --- | --- | --- |
| `upgrade-apply` | `versionCompare === 'remote-newer'` | 先执行升级包装（§9.3）；返回 `pendingBuilds` 时**暂停**：不改配置/基线，Client 弹 BuildApprovalModal，批准后携带 `approvedBuilds` 重试同一决策。升级成功 → 重新采集本地快照/配置 → `applyConfig(mode:'remote', allowVersionMismatch:true, allowLocalOverwrite:true, passphrase)`。若远程无配置，则跳过配置应用直接成功。 | 升级成功即 `baseline.version/spec = remote`；配置应用完全成功：`baseline.config = remote`，若本地版本已等于远程版本则删除 `configResolution`，否则写新 resolution；配置失败/部分失败：`ok:false, partial:true`，`baseline.config`/`configResolution` 不变，`version/spec` 保持已更新。 |
| `keep-local` | 双方存在、版本不同（远程有配置，否则 `no-remote-config`） | 不升级、不写配置 | `baseline.config = remote`；`baseline.version` 保持本地；写入 `configResolution = { localVersion: 当前本地版本, remoteVersion: 远程版本, localConfigHash: 当前本地 public 哈希, remoteConfigHash: 远程 public 哈希 }` → 抑制版本冲突，直到任一版本或配置变化。 |
| `use-remote` | 远程有配置；版本不同 | 不升级；`applyConfig(mode:'remote', allowVersionMismatch:true, allowLocalOverwrite:true)` | 成功后 `baseline.config = remote`；`baseline.version` 保持本地；写 `configResolution`（localHash=应用后本地 public 哈希=remoteHash）→ 不立即再报版本冲突，但版本比较仍显示升级按钮。 |
| `merge` | 版本不同且双方有配置 | 不升级；`applyConfig(mode:'merge', fieldChoices, allowVersionMismatch:true, allowLocalOverwrite:true)` | 成功后 `baseline.config = remote`；写 `configResolution`（localHash=合并后的本地 public 哈希）；`baseline.version` 保持本地。 |
| `skip` | — | 空操作（关闭/暂不处理） | 不变，版本冲突保留。 |

- `upgrade-apply` 升级失败（`ok:false`）时不执行配置应用，baseline 不变；若 DSH 返回 `restore`（旧版本恢复）在结果中原样摘要给用户。
- `merge` 在 DiffModal 中字段选择默认远程，用户可逐字段切换本机；合并结果允许“混合值”，因此合并后通常成为 `local-changed`（版本仍不同，resolution 抑制再次强制冲突，直到任一侧变化）。
- 版本升级完成后若 `applyConfig` 因缺少本地配置行失败，属于“升级成功 + 配置未应用”的部分成功，UI 必须同时展示两部分结果。

#### 7.2.5 数据应用 `applyData(plugin, opts)`

`opts = { fileChoices?: { [path]: { choice:'local'|'remote'|'merged', contentBase64? } }, passphrase?, allowConflict?, allowLocalOverwrite? }`；`/action apply-data` 与 `/action resolve-data` 调用同一核心（`resolve-data` 表示显式冲突解决；两者都以 `fileChoices` 为准）：

1. 重新采集本地数据快照 `L`、读取远程 `R`；若 `syncSecrets=true` 且有口令，解密远程加密文件得到明文哈希；否则锁定。无口令但被选/需要应用的远程文件是锁定状态 → 在任何写入前返回 `passphrase-required`；口令错误 → `bad-passphrase`。
2. 逐文件重算状态（§6.4）。对每个 `conflict` 必须存在 `fileChoices[path]`（`local` 或 `remote`，公开文本还可 `merged`）；缺失 → `conflict-unresolved` 并在 `details.paths` 列出，**不写入任何文件**（预校验所有选择/内容后再落盘）。`local-secret-omitted` 文件强制按本地保留，永不因 `fileChoices` 被删除/覆盖（默认忽略这些路径的选择）。
3. 各路径生效决策【决定】：
   - `remote-only` / `remote-changed`：默认 `remote`；若显式给了 `local` 则保留本地并记为“显式保留”（更新基线为远程值，使其成为本机变更）。
   - `local-only` / `local-changed` / `equal`：默认跳过；显式 `remote` 可覆盖/删除（“使用远程全部”的显式效果）；显式 `local` 等同跳过但可更新基线为远程值（对本地变更无意义；保持基线不变）。`local-secret-omitted` 永远跳过。
   - `conflict`：必须 `local` 或 `remote`（文本公开文件可 `merged`）。
   - `merged`：仅公开文本文件；`contentBase64` 必填，解码后必须是合法 UTF-8、大小 `≤ 512 KiB`，否则 `invalid-merge-content`（写前整体失败）。内容写入目标路径。
   - `remote-encrypted-locked`：必须解锁；`remote` 写入解密后的原始字节；`local` 保留本地现状（本地无同名文件则删除本地不适用——不存在即保持不存在）。
   - 远程加密文件被 `remote` 决策且远程已无该文件（远程删除）：若本地存在同名文件则删除；不存在则跳过。
4. 解码/解密到内存并计算每个写入目标的内容与哈希；所有路径校验通过后才开始写。
5. **备份**：对每个将被覆盖或删除的本地目标文件，复制到 `<ownDataDir>/backups/<timestamp>/<safeName(plugin)>/<相对路径>`，并在 `<ownDataDir>/backups/<timestamp>/manifest.json`（或每插件元数据）记录 `profile/plugin/time/paths/action`。仅备份受影响文件，不复制整个数据目录；不自动恢复，结果返回 `backupDir` 供用户手工找回。
6. **写入**：创建父目录；写入同目录临时文件后 rename（覆盖）；删除仅删文件（不删目录，空目录清理可选且不做）；拒绝任何逃逸数据目录的路径（POSIX 规范化，拒绝 `..`、绝对路径、盘符、NUL、反斜杠，`realpath` 校验在前缀根目录内）。不触碰未列入决策集合的文件。
7. 返回 `{ ok, written:[{path,size}], deleted:[path], keptLocal:[path], skipped:[{path,reason}], conflictsLeft:[path], backupDir, warnings }`。所有选定文件成功：`ok:true`；部分写入失败：`ok:false, partial:true`，已成功项照常写、失败项保持，基线仅对成功/显式保留项更新（§6.7）。
8. 数据文件生效由插件自身决定（多数需插件重载/DSH 重启）；UI 在结果中提示，不假定已热加载。

#### 7.2.6 上传流程（预览 + 提交）

上传是把**当前本机**镜像到远程当前 profile 子树的显式操作（API 层保留 `selected` 以支持部分方面保留远程原样；**面板“上传本机…”固定走全量镜像**，不发送 `selected`）。

**选择语义 `selected`**【规格明确】：`selected: { [pluginName]: { config: boolean, data: boolean } }`；缺省视为全部 `true`。面板行内的“同步配置/同步数据”勾选项**只用于“应用所选/仅应用远程有更新的项”（远程→本机）**，默认全部未勾选、状态刷新/上传后也不会自动勾选；上传时不读取这些勾选值。`selected` 仅影响本机存在的插件及其对应方面；本机不存在的远程插件一律从远程 `plugins.json` 移除并删除其配置/数据（预览中明确列出）。

| 远程目标 | 来源 | 说明 |
| --- | --- | --- |
| `plugins.json` | 全部本机可同步插件 | **始终**上传；忽略 `selected`；本机路径插件不写入。 |
| `configs/<safeName>.json`（插件在本地、`config=true`、本地有 public entries） | 本地配置 | 写入本地 public 配置。密钥部分：`syncSecrets=true` 且提供口令 → 用本地原始密钥重新加密生成 `secrets`（无本地密钥则省略，覆盖旧信封）；否则不带/不生成新密钥，**原样保留**远程旧文件的 `secrets` 信封（若存在）。预览标注 `secretsPreserved`。 |
| 配置（本地、`config=true`、本地无 entries） | 无 | 删除远程配置文件（含任何旧信封）。 |
| 配置（本地、`config=false`） | 当前远程快照 | 远程配置原样保留（public + 信封 + 加密条目，不解密、不重写）。 |
| 远程配置（插件本地已不存在） | 无 | 删除（与插件从清单移除一致）。 |
| `data/<safeName>/`（本地、`data=true`） | 本地数据 | `syncSecrets=true` 且有口令 → 写公开文件 + 加密本地密钥文件（manifest/files/`secrets.enc.json`；本地无任何文件则整个 data 目录删除；本地无密钥则移除旧信封与旧加密条目）。否则（默认/无口令）→ 写本地公开文件与清单；**保留**远程旧 manifest 中的加密条目与 `secrets.enc.json` 原文（若存在），不把本机密钥文件写入；若本地公开文件与保留的远程加密路径冲突，以本地公开文件为准并丢弃该加密条目。若本地无公开文件且无保留条目 → 删除远程 data 目录。 |
| 数据（本地、`data=false`） | 当前远程快照 | 整个 data 目录原样保留（manifest、files、信封），不解密不重写。 |
| 远程数据（插件本地已不存在） | 无 | 整个 data 目录删除。 |

- 未勾选方面【规格取舍已说明】：保留的远程内容在基线整体替换后会显示为与本机不同（`remote-changed`/`local-changed`），不会被误删。
- 默认 `syncSecrets=false` 时：远端已存在的加密配置信封/数据加密条目对“已勾选且本地有公开内容”的插件**保留不动**，预览必须提示“远程加密密钥将保留，未随本机更新”；本地密钥文件不上传。被移除的插件则连同其远程密钥一起删除（预览警告）。
- 本地密钥文件仅当 `syncSecrets=true` **且本次上传带口令**才加密上传；开启开关但未输入口令等同“无口令”：只上传公开内容并保留远程旧密钥。
- 口令错误在**上传加密**场景无法被检测（对称加密总能成功）；只有之后解密时才会报 `bad-passphrase`（见 §15）。
- 预览与提交的 `selected` 必须一致：面板上传固定不传 `selected`（两项均为全量，天然一致）；直接调 API 的调用方若传 `selected`，须在预览与提交时保持同一份快照。

**上传预览 `POST /upload/preview`**（加锁、联网、不改本地 profile/baseline）：

1. `syncFromRemote()` 获取最新远程分支；采集本地 `L`，读取远程 `R`（含保留所需原文）。
2. 用 `(L, R, selected, syncSecrets, passphrase)` 在内存构造目标快照树（不写仓库），与 `R` 比较得到 `expectedHead`（`origin/<branch>` 的完整 SHA；远程无该分支为 `null`）。
3. 返回 `{ expectedHead, changes, secretsPreserved, summaryText? , warnings }`：
   - `pluginsAdded: [name]`、`pluginsRemoved: [name]`、`pluginsChanged: [{ name, fields:['version'|'spec'|'sourceKind'|'enabled'] }]`；
   - `configsChanged: [{ plugin, action:'write'|'remove'|'preserve' }]`；
   - `dataFilesAdded: [{ plugin, path, encrypted? }]`、`dataFilesRemoved: [{ plugin, path }]`、`dataFilesChanged: [{ plugin, path, encrypted? }]`；
   - `secretsPreserved: boolean`（是否原样保留了远程旧密文）；`warnings` 包括版本不一致、删除远程独有插件、密钥保留等。
   - 预览里**不返回任何密钥明文/密文**，只返回路径/计数/标记。
4. UI 展示结构化变更并让用户确认“上传并推送”。

**上传 `POST /upload`**（`{ expectedHead, selected?, passphrase? }`；加锁）：

```mermaid
flowchart TD
    A[POST /upload] --> B[校验设置与 body]
    B --> C[fetch origin; 取当前 origin/branch head]
    C --> D{当前远程 head == expectedHead?}
    D -- 否 --> E[错误 remote-changed: 提示刷新后重试]
    D -- 是 --> F[checkout -f -B branch origin/branch<br/>或 checkout -B branch 若远程无分支]
    F --> G[采集本地; 读取当前远程保留内容<br/>按 selected 在内存构造目标快照]
    G --> H[删除缓存中 subdir/profiles/profile 并写入新树<br/>路径/符号链接安全校验]
    H --> I[git add -- subdir/profiles/profile]
    I --> J{git diff --cached --quiet?}
    J -- 无变化 --> K[返回 noChanges:true, head]
    J -- 有变化 --> L[git -c user.name=... -c user.email=... commit -m ...]
    L --> M[git push origin HEAD:refs/heads/branch<br/>无 --force]
    M --> N{成功?}
    N -- 是 --> O[更新 baseline 整体替换 + last.json<br/>返回 head/commit]
    N -- 否 push rejected --> E
```

- Commit 信息：`chore(dsh-sync): upload <profile> from <device> at <UTC ISO>`；作者/提交者 `-c user.name=dsh-config-sync -c user.email=dsh-config-sync@localhost`【决定】；`<device>` 取 `device.json` 的 `name`（去换行/截断）。示例：`chore(dsh-sync): upload desktop from workstation at 2026-12-27T08:31:00.000Z`。
- 推送使用显式 refspec `git push origin HEAD:refs/heads/<branch>`，无 `--force`/`--force-with-lease`。推送被拒（远程有新提交/保护规则）→ `remote-changed`（附 `push-rejected` 细节），提示先拉取重试。
- 成功：`last.json` 记录新 `remoteHead/head`、`lastRefreshAt`；baseline 整体替换（§6.7）；返回 `{ status, upload: { noChanges:false, head, commit } }`。无变化：返回 `{ status, upload: { noChanges:true, head } }`，baseline **不**整体刷新（避免把未上传状态误记为基线）。
- 失败：无本地 profile 写入；远程分支不被 force push；缓存工作区可能已 `checkout -f` 到 `origin/<branch>`（已跟踪文件恢复远程状态，未跟踪的无关文件保留）；未推送成功的本地提交在下次 fetch/checkout -f 时被丢弃，不污染远程。错误映射见 §10.4。
- 远程快照读取失败（如损坏 manifest）：当作无该插件远程内容并告警，或返回 `invalid-remote-snapshot` 阻止上传覆盖（【决定】上传时若远程 profile 目录存在但结构无法解析，报 `invalid-remote-snapshot`，避免误删不可读数据）。

### 7.3 显式插件/配置/数据动作（`/action`）

所有动作成功后返回最新 `status`；失败/待审批也返回 `status`（如可计算）。结果结构：

```json
{
  "ok": true,
  "result": {
    "action": "install",
    "ok": true,
    "pending": false,
    "application": "applied",
    "stage": "install",
    "target": "@scope/sample-plugin",
    "enabled": true,
    "version": "1.3.0",
    "warnings": [],
    "error": null,
    "restartRequired": false,
    "message": ""
  },
  "status": { "...": "同 /status data" }
}
```

- 当 `pending: true` 时 `result.pendingBuilds` 为包名数组，`ok` 可为 false（首次调用没有安装完成），Client 弹 BuildApprovalModal，用户“批准并继续”后把 `approvedBuilds: pendingBuilds` 加回原请求重试；用户“取消”则不重试（如已产生副作用由 pluginManager 回滚/等待其规则）。
- 按钮资格在 Host 处重算（同一只读比较逻辑），不满足时返回业务失败 `ok:false, code`（如 `not-remote-newer`、`not-installed`、`not-removable`、`no-downgrade`、`git-update-requires-commit`、`unsyncable-config`、`conflict-unresolved` 等）。

### 7.4 失败、回滚与部分成功总则

| 层面 | 行为 |
| --- | --- |
| Git/网络 | 失败不改本地 profile；远程仅可能被成功 push 的提交改变；never force push。stale head/push rejected 返回 `remote-changed`，Client 提示刷新。 |
| pluginManager 操作 | 完全依赖其事务与恢复：`failed`/`cancelled` → 失败且不改 baseline；`restore` 存在时结果中包含恢复摘要；`expected`/`saveExact` 防装错版本；pending builds 需明确批准。 |
| configEditor 编辑 | 单行校验失败回滚该行；本插件逐行继续，最终若任一行失败或缺失则 `ok:false, partial:true` 且不更新配置基线；已写入行不回滚并明确报告。 |
| 数据应用 | 写前全量预校验；每文件备份+临时文件 rename；部分失败返回已写/已删/失败明细与 `backupDir`；不自动恢复；未决文件不碰。 |
| 批量 `/apply` | 逐 item 独立，部分失败不影响其它 item；逐项结果 + 新状态。 |
| 上传 | 预览无副作用（除缓存 fetch/checkout）；提交失败不会留下半个 profile 提交（只有完整 commit 后 push；push 拒绝时远程不变）。 |
| 设置保存 | `configEditor.edit` 触发自身插件重启；响应可能中断，Client 延迟重试 `/status`。 |

---

## 8. 密钥安全设计

### 8.1 识别规则

**配置/JSON 敏感键名**：`norm = key.toLowerCase().replace(/[^a-z0-9]/g, '')`。命中条件：

- `norm` **包含**（substring）：`secret`、`password`、`passwd`、`passphrase`、`credential`、`privatekey`、`apikey`、`accesstoken`、`refreshtoken`、`authtoken`、`idtoken`、`bearertoken`、`sessiontoken`、`authorization`、`cookie`、`clientsecret`；
- 或 `norm` **等于**：`token`、`pwd`、`auth`、`apitoken`、`accesskey`、`secretkey`、`key`。

`maxTokens`、`tokenLimit`、`tokenBudget`、`tokenizer`、`tokenCount` 等不匹配上述规则，不视为密钥。

**强特征字符串值**（在非敏感键下也检测；使用这些强模式以控制误报）：

| 类别 | 模式（正则） |
| --- | --- |
| PEM 私钥 | `-----BEGIN [A-Z ]*PRIVATE KEY-----` |
| `sk-` 风格密钥 | `sk-[A-Za-z0-9_-]{16,}` |
| GitHub token | `ghp_[A-Za-z0-9]{20,}`、`github_pat_[A-Za-z0-9_]{20,}` |
| Slack token | `xox[baprs]-[A-Za-z0-9-]{10,}` |
| AWS Access Key | `AKIA[0-9A-Z]{16}` |
| Bearer | `Bearer\s+[A-Za-z0-9._~+/-]{16,}` |
| JWT | `eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}` |

**敏感文件名**（basename 小写匹配）：`.env`、`.env.*`（以 `.env.` 开头）、`.credentials*`、`.askpass*`、`auth.json`、`credentials*`、`cookies*`、`secrets*`、`token*`、`*.pem`、`*.key`、`*.p12`、`*.pfx`、`id_rsa*`、`id_ed25519*`、`*.keystore`。

**文本文件内容**：

- JSON 文件：递归扫描对象键（按敏感键名规则，命中则**整个值/子树**作为该路径的密钥）与所有字符串值（强特征，命中则标记该叶子路径）。
- 非 JSON 文本：检查强特征字符串值；并检查环境变量赋值行——行首（允许空白与可选 `export `）形如 `<大写变量名>=<非空值>` 且变量名包含 `KEY|TOKEN|SECRET|PASSWORD|PASSWD|PASSPHRASE|CREDENTIAL|AUTH`（【决定】按大写环境变量风格匹配，允许 `A-Z0-9_`；保守起见宁可多判）。任一行命中 → **整个文件视为密钥文件**。
- 配置 effective JSON：对敏感键命中的路径，标记该路径并替换其完整值为标记（不再深入泄露子字段，数组也不例外）；对非敏感键下的字符串命中强特征，标记该叶子路径。路径均为 JSON Pointer（如 `/accounts/0/token`），全部记入 `secretPaths`；原始值按同一路径从原始 effective 提取，仅在 Host 内存使用。

### 8.2 展示与默认行为

- 默认 `syncSecrets=false`：配置密钥字段只出现标记；数据密钥文件完全不上传、不写远程 manifest、不被远程覆盖/删除；UI 只显示名称/数量“已识别为密钥，未同步”。
- `syncSecrets=true`：仍需请求携带口令才加密上传/解密应用；未提供口令时只同步公开部分并保留远程旧密文。
- 无论开关如何，任何 API 响应、diff、状态、错误、日志、Toast 都不包含密钥明文；密钥字段在 diff/UI 显示 `••••••（已加密/已隐藏）`；数据密钥文件显示“已加密（需口令）”遮罩，不返回 `contentBase64`/文本/哈希以外的信息（diff 不返回哈希明文也可，元数据仅 `size` 与 `locked` 状态）。
- 配置冲突判定不使用原始密钥值；密钥字段本身不制造整配置冲突。数据加密文件参与逐文件比较的前提是已解锁（否则 `remote-encrypted-locked`）。

### 8.3 加密信封与口令生命周期

**算法与参数**（固定写入信封并在解密时校验/限制，防参数篡改导致资源滥用）：

```json
{ "v": 1, "alg": "aes-256-gcm", "kdf": "scrypt", "N": 16384, "r": 8, "p": 1,
  "salt": "<b64(16 随机字节)>", "iv": "<b64(12 随机字节)>", "tag": "<b64(16 字节)>", "data": "<b64(密文)>" }
```

- 密钥派生：`scrypt(passphrase, salt, 32, { N: 16384, r: 8, p: 1 })` 得 32 字节 key；每次加密**新生成随机 16 字节 salt 与随机 12 字节 iv**（`crypto.randomBytes`）；`AES-256-GCM`，16 字节认证标签；明文为 UTF-8 JSON。
- AAD：配置 `dsh-config-sync/v1/config/<plugin>`；数据 `dsh-config-sync/v1/data/<plugin>`（`<plugin>` 为真实完整包名）。用 `cipher.setAAD(Buffer.from(aad, 'utf8'))`。上下文绑定防止把配置密文/信封挪用到另一插件或数据域。
- 明文载荷：配置 `{ [rowId]: { [pointer]: rawValue } }`；数据 `{ [path]: { contentBase64, sha256, size } }`。
- 解密：校验所有字段类型/编码/长度/`alg`/`kdf`/固定参数（如 `N` 必须为 16384 等）；GCM 认证失败、口令错误、密文/标签/AAD 被篡改、版本不符统一返回 `bad-passphrase`（对外不区分口令错与内容被篡改；内部日志也只记 code，不含数据）。解密结果大小受数据限额约束。
- **没有内置/默认密钥**：仓库内置的密钥是公开的，等于没有加密；因此口令只能由用户输入。不同机器/不同上传若用不同口令，旧密文将无法解密，需要统一口令或重新加密上传。
- 口令生命周期：仅存在于浏览器组件 state（`input type=password`，不写 localStorage/sessionStorage/cookie/URL）；随需要加密/解密的单次请求体发送；Host 只在该次请求的栈/闭包内存中使用，不缓存、不持久化、不写 `last.json`/`baseline.json`/仓库/备份/日志。设置保存绝不发送/保存口令（即使请求体出现该字段也忽略且不记录）。
- 传输依赖同源 HTTP 与 Host 校验；不提供任何把口令写入 URL 或服务端配置的入口。

### 8.4 上传时保留远程密文的规则

| 情形 | 配置 `secrets` 信封 | 数据 `secrets.enc.json` + manifest `encrypted` 条目 |
| --- | --- | --- |
| 方面未勾选（`selected=false`），插件本地保留 | 与远程配置文件一起原样保留 | 与远程 data 目录一起原样保留 |
| 已勾选，插件本地保留，`syncSecrets=true` 且带口令 | 覆盖：有本地密钥则新信封（新 salt/iv），无则移除旧信封 | 覆盖：有本地密钥文件则新信封；无则移除旧加密条目/信封 |
| 已勾选，插件本地保留，未解锁（`syncSecrets=false` 或未提供口令） | 写本地 public entries；若远程旧文件有 `secrets`，**原样复制旧信封**（不重新加密、不校验其中内容） | 写本地公开文件；**原样保留**远程旧 manifest 的加密条目与 `secrets.enc.json`（路径与本地公开文件冲突时以公开文件为准并丢弃该加密条目） |
| 插件本地已不存在（从远程移除） | 删除 | 删除 |
| 配置已勾选且本地无任何 public entries | 删除远程配置文件（含旧信封） | — |
| 数据已勾选且本地无任何公开/密钥条目 | — | 删除远程 data 目录（无旧加密条目可保留时） |

预览用 `secretsPreserved` 与警告说明“远程加密密钥将保留，未随本机更新”。保留旧密文时不会尝试解密，因此即使没有口令/口令错误也不会损坏旧密文；反之，开启加密并上传 `selected=true` 的方面时，用新口令重新加密本地密钥并替换远程旧密文——用户需自行确保各机器口令一致。

### 8.5 应用时的密钥解析

**配置**（`applyConfig` 构造目标原始配置时）：

1. 对 `desired` public 配置中的每个标记路径（属于该 entry 的 `secretPaths`，合并模式下还可能在本地独有字段）逐个解析。
2. 判定“需要远程原始密钥”：`fieldChoices[rowId]?.[path] === 'remote'`，或本地原始 effective 在该路径不存在且需要填充标记。
3. 获取远程原始密钥：仅当 `syncSecrets=true`、远程存在 `secrets` 信封、请求带口令且解密成功时可用（解密出 `{rowId:{pointer:value}}`）；需要但口令缺失 → `passphrase-required`；口令错误/信封损坏 → `bad-passphrase`；不需要远程密钥但口令错误且信封存在不会阻断，只告警。**统一约定【决定】：读取/应用远端密文同样要求 `syncSecrets=true`**（与设置页说明和上传/数据路径保持一致）。
4. 取值优先级：
   - 需要远程且远程可用 → 远程原始值；
   - 否则若本地原始值存在 → 保留本地原始值（即使远程密钥与本地不同或未解锁，也不覆盖本地密钥；如提供口令且解密成功且与本地不同，可在 warnings 提示“远程密钥已保留本机值”，不含值）；
   - 本地不存在且远程不可用：若远程信封不存在该路径（从未有远程密钥）→ 从 `desired` 删除该标记键并 warning “密钥需手动填写”；若远程信封存在但未解锁/口令错误 → 按第 3 步返回 `passphrase-required`/`bad-passphrase`。
5. 解析后的完整原始配置经 `configEditor.editRow` 写入；原始密钥值不进入日志/响应/基线。public 基线仍只含标记与 `secretPaths`。

**数据**：解锁（`syncSecrets=true` + 正确口令）后，远程加密文件按明文内容参与比较与应用；`choice:'remote'` 写入解密后的原始字节（或按远程删除语义删除本地同名文件）。未选择远程的文件不会写入远程密钥明文；`choice:'local'` 不读取/不返回本地密钥内容。无口令时任何依赖远程加密文件内容的操作在写入前被拒绝。

### 8.6 误识别与局限

- 规则是启发式：敏感键名可能误判一般字段（例如恰好叫 `key` 的普通配置、`authorization` 说明文本）；可能漏判自定义命名的密钥、无强特征的不透明字符串、二进制数据内嵌密钥。宁可误判为密钥而不同步，也不能泄露明文；误判时用户可重命名键或手动处理（v1 不提供逐字段“强制公开”开关）。
- 敏感键命中会隐藏整个子树的 public 值；如果普通配置对象挂在 `token` 等键下，会整体被视为密钥。
- 密钥文件名/环境变量规则会对整个文件生效，可能跳过含有敏感键名的普通文本/JSON 文件（JSON 是按键标记字段，其他文本整文件）。
- 保留旧密文/不允许覆盖本地密钥文件意味着：锁定状态下本地对密钥文件的新增/修改/删除不会自动反映到远程，远程旧密钥也不会被自动删除，直到用一致口令开启加密同步并上传/应用。
- 对称加密无法在加密时验证口令是否正确；错误口令上传的密文只有解密时才暴露为 `bad-passphrase`。口令遗失无法恢复远程密文，只能换口令重新上传本机密钥。时间侧信道、内存转储、被攻陷的 Host 不在防护范围。

---

## 9. DSH 插件管理器与配置编辑器集成

### 9.1 Host 入口与路由

```js
export const inject = ['webServer']
export function apply(ctx, config) {
  const settings = normalizeSettings(config)
  const service = createService({ ctx, settings /* 或 getter，读取最新 apply 配置 */ })
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: '/dsh-config-sync/api', handler: createHandler(service) }),
    'dsh-config-sync: api',
  )
}
```

- `service` 每次请求通过 `ctx.get('profileContext')`、`ctx.get('pluginManager')`、`ctx.get('configEditor')` 获取服务；缺失时返回 `{ok:false,error:{code:'service-unavailable'}}`，不抛未捕获异常。
- `profileContext` 提供 `{ name, dir, home, patchPath, installAnchor }`；本插件使用 `name`（profile 名）、`dir`（实时 profile 目录）、`home`（`~/.dsh`）。`home` 也是默认 `<ownDataDir>` 的父目录：`<home>/dsh-config-sync`。
- 处理器是 Node `(req, res)`；`createHandler` 内统一做方法/路径/Origin/大小/JSON 检查，再分发；所有异常在顶层捕获并返回 JSON 错误信封（无堆栈泄漏给客户端；仅 code、安全 message、受控 details）。
- Host 内不发起任何后台定时器/轮询；不在 `apply` 时同步 Git 或写 profile。

### 9.2 `pluginManager` API 与结果处理

| API | 签名（摘要） | 用途与处理 |
| --- | --- | --- |
| `listBundles(options?)` | `→ Promise<BundleInfo[]>`；bundle 含 `name, version?, official, availability, enabled, installed, source?, removable, update?: 'registry'\|'git', rows:[{rowId, moduleName, entryId?, meta?}], overrides, readOnlyReason?, error?` | 每次采集实时调用；筛选规则 §5.1；`rows`/`overrides` 用于配置归属；`removable` 用于卸载；`update`/`source` 用于升级/来源。 |
| `installBundle(spec, opts)` | `→ Promise<ChangeResult>`；`opts: { requestId?, expected?:{name,version}, saveExact?, registry?, approvedBuilds? }` | 安装（§9.3）。 |
| `updateBundle(name, version, opts)` | `→ Promise<PluginUpdateResult>`；`opts: { registry?, spec?, requestId?, approvedBuilds? }`；结果 `{ from, to, step:'check'\|'remove'\|'install', result: ChangeResult, restore?: ChangeResult }` | 升级（§9.3）。 |
| `removeBundle(name)` | `→ Promise<ChangeResult>` | 卸载；不删数据目录。 |
| `setBundleEnabled(name, enabled)` | `→ Promise<ChangeResult>` | 启停到 `remote.enabled`。 |
| `listVersions(name, { registry? }?)` | `→ Promise<PluginVersionList>`；`status:'listed'` 含 `registry, installed, versions`；`status:'refused'` 含 `problem, reason` | 升级前获取 registry 信息；不用于 UI 列版本（v1 仅比较本机/远程记录）。 |

**`ChangeResult` 摘要**（所有写操作共用 `summarizeChange(result)`）：

```js
{
  ok: result.application === 'applied' || result.application === 'restart-required' || result.application === 'overridden',
  application: result.application,   // 'applied' | 'restart-required' | 'overridden' | 'failed' | 'cancelled'
  stage: result.stage,               // 'install' | 'enable' | 'remove'
  target: result.target,
  enabled: result.enabled,
  version: result.version,
  bundle: result.bundle,
  warnings: result.warnings ?? [],
  error: result.error ? { code: result.error.code, message: result.error.message /* 截断脱敏 */ } : null,
  restartRequired: result.application === 'restart-required',
  restartReason: result.restartReason,
  pending: Array.isArray(result.pendingBuilds) && result.pendingBuilds.length > 0,
  pendingBuilds: result.pendingBuilds ?? [],
  message: ...,
  packageResult: 仅摘要 { exitCode, timedOut, truncated, kind, logPath, unmet, incompatible } // 不原样回传可能巨大的 output
}
```

- `applied` → 成功；`restart-required` → 成功但提示“需要重启 DSH 后生效”（附 `restartReason`）；`overridden` → 已保存但被更高优先级层覆盖/未激活，返回**成功并附警告**；`failed` / `cancelled` → `ok:false`，保留错误诊断。
- `pendingBuilds` 非空（通常伴随 `failed`/build-blocked）→ 不当作普通失败：返回 `{ ok:false, pending:true, pendingBuilds }`，且绝不自动重试/自动批准；仅当用户通过 BuildApprovalModal 明确批准后，用 `approvedBuilds: pendingBuilds`（原样数组）重新发起原动作。若用户取消，不重试。
- `packageResult.output` 可能很大且含路径/环境信息：只回传有限诊断摘要；详细日志位置 `logPath` 可选提供；写日志前脱敏。所有结果中不包含密钥/口令。

### 9.3 安装 / 升级 / 启停 / 卸载包装

**安装 `install(plugin, { approvedBuilds? })`**：

- 重新确认远程存在且本地缺失。
- `spec` 计算：
  - `remote.sourceKind === 'git'`：使用 `remote.spec`（必须非空、不是以 `-` 开头、无控制字符/空白注入）；缺失 → `missing-spec`；
  - 其他：`${name}@${remote.version}`，`version` 缺失时回退 `remote.spec`；仍无 → `missing-spec`；以 `-` 开头拒绝（防选项注入）。
- `installBundle(spec, { requestId: randomUUID(), expected: remote.version ? { name, version: remote.version } : undefined, saveExact: true, ...(approvedBuilds ? { approvedBuilds } : {}) })`。
- 摘要后：待审批 → 原样返回 pending；失败/取消 → 不更新基线；成功（含 restart-required/overridden）→ baseline 最小条目对齐远程 `version/spec/enabled`（§6.7），不写配置/数据基线。

**升级 `upgrade(plugin, { approvedBuilds? })`**：

- 重新确认 `versionCompare === 'remote-newer'`（否则 `not-remote-newer` / `no-downgrade`）。
- 本地 bundle 的 `update` 字段（若存在）与 `remote.sourceKind`：
  - `update === 'git'`（或本地来源为 git）：`updateBundle` 要求 `spec` 固定到已安装仓库副本的**完整 40 位 commit**。`remote.spec` 必须匹配 `/(?:#|@)([0-9a-f]{40})$/`（【决定】也接受纯 40 位 hex 作为 spec）且指向同一仓库；否则返回友好错误 `git-update-requires-commit`：“远程记录的 Git spec 未固定到 40 位 commit，无法自动升级；请通过插件管理器更新（或先更新本机记录）”，**不伪造 spec**。满足时：`updateBundle(name, remote.version, { spec: remote.spec, requestId, ...approvedBuilds })`（不传 `registry`）。
  - `update === 'registry'` 或普通 registry：尝试 `listVersions(name)`；若 `status === 'listed'` 取其 `registry`（可为 `null`）传入，否则省略 `registry`；**不传 `spec`**（对非 git 更新会被拒绝）；调用 `updateBundle(name, remote.version, { ...(registry 信息可用 ? { registry } : {}), requestId, ...approvedBuilds })`。
- 结果处理：以 `updateResult.result` 为主体摘要；若存在 `restore`，同时摘要（`info.restore`，不影响 `result` 的成败判断但用于向用户说明旧版本已恢复）；`pendingBuilds` 取 `updateResult.result.pendingBuilds`（恢复结果中的 pending 不自动触发审批）。成功条件同 `summarizeChange`（`applied`/`restart-required`/`overridden`）。成功后 `baseline.version = remote.version`、`baseline.spec = remote.spec`；失败不更新基线。待审批 → 返回 `pending:true, pendingBuilds`，不改基线，Client 批准后重试同一升级请求。

**卸载 `remove(plugin)`**：仅本地存在、远程无、`bundle.removable === true`、非本机路径。`removeBundle(name)`；成功 → 删除基线条目；UI 确认框说明“仅卸载插件，不删除 `~/.dsh/<plugin-data-dir>` 数据目录”。失败不改基线。

**启停 `setEnabled(plugin, enabled = remote.enabled)`**：仅双方存在且启停不同；`setBundleEnabled(name, remote.enabled)`；成功 → `baseline.enabled = remote.enabled`；失败不改基线。`ok`/`restart-required`/`overridden` 处理同上。

### 9.4 `configEditor` 集成

| API | 语义 | 本插件用法 |
| --- | --- | --- |
| `configuration()` | 返回 `[{ entry, inherited, override, inserted }]`（detached clone）；`entry.options.id`（行 id）、`entry.options.name`（模块名）、`entry.options.config` | 配置采集；应用/解决前**立即重新调用**获取最新 entry；按 `rowId` 定位。绝不持久化/缓存 entry 对象跨请求。 |
| `editRow(entry, change)` | `change(current, inherited) => nextConfig`；写入该行**完整原始配置**；也接受 disabled/failed 行；活动插件会校验并在拒绝时回滚 | 配置应用：`editRow(entry, () => desiredRaw)`；`desiredRaw` 为完整目标配置（非增量），包含解析后的原始密钥。校验/写入失败按 entry 捕获，不重试；记录诊断并进入部分失败路径。 |
| `edit(entry, change)` | 编辑行配置并触发相应重载/重启 | 仅用于保存**本插件自身设置**：`editor.edit(ctx.fiber.entry, current => ({ ...current, ...nextSettings }))`；若 `ctx.fiber.entry` 或 editor 缺失 → `settings-unavailable`。不把口令写入设置。 |
| `insert(row)` / `remove(entry)` | 插入/删除行；`remove` 仅用于 profile 插入的行 | v1 **不使用**：不为远程配置自动新建行、不删行。缺少本地行只告警/失败（`missingRows`）。 |

- 绝不直接读写 `cordis.patch.yml`，不通过任何文件路径猜测/修改配置。写入只经 `configEditor`。
- 自身设置保存后插件会重启；`/settings` 处理器可能在新实例接管前被中断，因此 Client 的保存流程为：发送保存 → 忽略连接中断 → 延迟重试 `/status`（多次、短退避）直到新实例就绪；若持续失败展示重试按钮。旧处理器即使继续执行也可能无法送达响应，Client 必须容忍。
- 配置写入成功后，DSH/插件可能要求重启或驱动重载；UI 刷新状态并展示 `restart-required` 类提示（由 `configEditor`/DSH 重载结果或后续状态体现；若接口不返回该字段，不伪造）。
- 自身设置字段校验在 Host `normalizeSettings` 执行；Client 同步做基本提示，但以 Host 为准。

### 9.5 Client 模块与槽位集成

构建产物格式（`scripts/build-client.mjs` 生成，提交 `client.js`）：

```js
window.__ModuleLoader__.load({
  id: "@liuwei8nn1/dsh-config-sync",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
    // esbuild CJS bundle of src/client/index.jsx; react / react/jsx-runtime external -> require(...)
    return module.exports;
  },
});
```

- esbuild：`bundle:true`、`format:'cjs'`、JSX（classic/automatic 均可，React external：`react`、`react/jsx-runtime`）；除 React 外无其它 runtime import。源在 `src/client`，`client.js` 是生成物且必须提交；`node scripts/build-client.mjs --check`（或 `npm run build` 后比对）确保二者一致。
- `module.exports` 为 `{ apply, inject }`；`inject = ['slots', 'locale']`（只声明实际使用的服务；不使用 `remote`）。`apply(ctx)` 内：
  - 注册词典：`ctx.effect(() => ctx.locale.register('dshConfigSync', { zh, en }), 'dsh-config-sync: dictionaries')`（返回 disposer；异常捕获记录但不抛）。
  - 获取 `layout.selectPanel`：`const scope = ctx.inject(['layout'], (scoped) => { selectPanel = (id) => scoped.layout.selectPanel(id) })`，并用 `ctx.effect(() => scope, 'dsh-config-sync: layout')` 释放（参考 `dsh-market-next` client.js 模式）。
  - 设置分区：`ctx.slots.inject('settings.section', () => ctx.slots.register({ name:'settings.section', id: PANEL_ID, order: 30, label: () => t('title'), locale: NS }, Panel))`；`Panel` 在 `TCtx` 中渲染 `<SyncPanel embedded />`（设置壳经 `settings.section.view` 工厂渲染并传入 `{ close }`）。不再注册 `sidebar.footer.action` / `main` / `plugins.tab`，也不再依赖 `ctx.inject(['layout'])`。
- `PANEL_ID` 使用 `'dsh-config-sync'`。所有注册均在 `ctx.effect`/`ctx.slots.inject` 作用域内并正确清理。
- 样式在顶层组件子树内注入一次 `<style>`（或 `ctx.effect` 管理，卸载时移除），class 统一 `.dsh-sync-` 前缀，只用 Host 主题令牌 `--dsw-alias-*`（开发时从官方 plugin-manager 的 CSS/`lib/client.js` 确认可用令牌名），自动适配明暗；不读取其它插件 DOM/样式，不改写应用根，不使用 iframe。

### 9.6 兼容性说明

- 目标 DSH `0.4.0-rc.1`，`engines.dsh: "^0.4.0-rc.1"`；上述 API 签名来自本机已安装 DSH 源码/类型与文档摘录。Client 槽位契约（`settings.section` 的 id/order/label/locale）与主题令牌已对照官方 settings 壳源码；真实 UI 加载属于未验证项（§14.4）。
- 如果未来 DSH 服务 API 变化（例如 `ChangeResult`/`slot-contract`），以 `engines.dsh` 限定并调整包装层；Client 不依赖任何 DSH 客户端包运行时导入（仅 React 与 slot/locale 服务）。

---

## 10. Git 同步与安全

### 10.1 设置校验

`normalizeSettings(raw)` 合并默认值并校验；错误返回字段级 code（`invalid-git-url`、`invalid-branch`、`invalid-subdir`、`invalid-ssh-key-path`、`invalid-cache-dir`）。保存前后都必须校验；网络操作前再次校验，绝不把未校验值作为 git 参数（`execFile` 参数数组，不经过 shell）。

| 字段 | 校验规则 |
| --- | --- |
| `gitUrl` | 仅 `git@host:path`（scp 风格）或 `ssh://[user@]host[:port]/path`；非空；不含空白/控制字符/NUL；不以 `-` 开头；ssh URL 解析后协议为 `ssh:`、hostname 非空、路径非空；拒绝 `http://`、`https://`、`file://`、`git://`、其它 scheme、本地/盘符路径、query/fragment。`git@` 中 host/path 均非空且路径不以 `-` 开头。 |
| `branch` | 非空；符合 git 分支名习惯：不含空白/控制字符、`..`、`~`、`^`、`:`、`?`、`*`、`[`、`\`、`@{`、`//`；不以 `/` 或 `-` 开头、不以 `/` 或 `.` 结尾、不以 `.lock` 结尾、不等于 `@`。 |
| `subdir` | 非空；POSIX 相对路径，按 `/` 分段（不允许反斜杠）；每段匹配 `[A-Za-z0-9._@-]+`，且不是 `.`、`..` 或 `.git`（大小写不敏感比较 `.git`）。 |
| `sshKeyPath` | 空串或绝对路径（【决定】接受 `~` / `~/...` 并按用户主目录展开）；含 NUL/换行拒绝。文件是否存在/可读不在此校验，网络失败映射为 `auth-failed`。 |
| `cacheDir` | 空串 → `<profileContext.home>/dsh-config-sync/repo`；非空必须为绝对路径（同样接受 `~` 展开）。【决定】解析后拒绝：位于当前 profile 目录（`profileContext.dir`）内或等于它；等于 DSH home；等于本插件数据目录 `<home>/dsh-config-sync`；位于任一插件数据目录内（含其它插件映射目录，默认缓存 `<ownDataDir>/repo` 作为本插件数据目录的子目录是唯一明确允许的情形）；为 DSH home / profile 目录 / 本插件数据目录的祖先目录；包含 NUL/换行。不拒绝默认 `<home>/dsh-config-sync/repo`。 |
| `syncSecrets` | 布尔值；缺省 `false`。 |

- 缓存目录由插件专用管理：刷新会 `checkout -f`，上传只重写 `<subdir>/profiles/<profile>`，**不清理无关未跟踪文件**；但 `checkout -f` 会重置工作区已跟踪文件，所以不要把 `cacheDir` 指向你手工使用的 Git 工作区。
- 从 `gitUrl` A 改为 B 时：下次刷新会 `git remote set-url origin <B>` 并 fetch。若 A、B 无关且复用同一缓存，旧工作区/未跟踪文件或旧分支基点可能残留；【决定】文档建议换仓库时同时更换 `cacheDir`（或清空旧缓存目录）。不自动删除用户缓存文件。

### 10.2 Git 执行封装（`lib/git.js`）

- 统一 helper：`execFile('git', ['-c', 'core.autocrlf=false', ...args], { cwd, env, timeout: 60000, maxBuffer, windowsHide: true })`；不经 shell，不拼命令字符串。
- 环境：`GIT_TERMINAL_PROMPT=0`、`GIT_SSH_COMMAND = ssh -o BatchMode=yes -o ConnectTimeout=15`（配置了 `sshKeyPath` 时追加 `-i "<安全转义的路径>" -o IdentitiesOnly=yes`）、`LC_ALL=C`、`LANG=C`。不交互询问口令/passphrase；SSH agent、`known_hosts` 与密钥权限由用户环境负责。宿主密钥首次连接不会被自动接受（BatchMode 失败 → `auth-failed`）。
- 缓存仓库初始化与本地配置：无 `.git` 时确保父目录存在并 `git clone --no-checkout --origin origin <url> <workdir>`【决定：`--no-checkout` 避免受远程默认分支影响】；随后 `git -C <dir> config core.autocrlf false`、`core.longpaths true`（Windows 有帮助）。若 `origin` URL 与设置不同：`git remote set-url origin <url>`。始终使用参数数组（`--` 分隔路径的 git 命令）。
- 超时默认 60 秒（clone/fetch/push 同一上限；可配置常量）；超时杀死子进程并映射 `timeout`。输出缓冲区有上限并截断；错误输出回传前截断/脱敏（去掉含凭据的 URL 行；本插件仅 SSH，不会出现 http 凭据，但仍防御性清洗）。
- `syncFromRemote()`：
  1. 校验设置；必要时 clone；设置/校正 repo-local config 与 `origin`。
  2. `git fetch origin --prune`（`--prune` 只清理过期远程跟踪引用）。
  3. 检查 `refs/remotes/origin/<branch>`：存在则 `git checkout -f -B <branch> origin/<branch>`；不存在则 `git checkout -B <branch>`（新建/初始化分支，空仓库时为 unborn HEAD）。`checkout -f` 会覆盖已跟踪文件，但**绝不执行** `git clean -fdx`/`git clean -fd` 清理整仓。
  4. 返回 `{ head: 当前 HEAD SHA 或 null, branch, cloned }`。不写 profile、不写 baseline。
- `headOfRemote()`：`git rev-parse --verify refs/remotes/origin/<branch>` 成功则返回 SHA，否则 `null`。`currentHead()`：`git rev-parse --verify HEAD` 成功则 SHA，否则 `null`（空仓库/无提交）。
- 提交/推送：`git add -- <subdir>/profiles/<profile>` → `git diff --cached --quiet -- <subdir>/profiles/<profile>`（退出码 0 = 无变化）→ 有变化则 `git -c user.name=dsh-config-sync -c user.email=dsh-config-sync@localhost commit -m "<message>" -- <subdir>/profiles/<profile>`（或等价先 add 后 commit，不夹带其它路径）→ `git push origin HEAD:refs/heads/<branch>`。**任何情况下不加 `--force`/`--force-with-lease`/`+refspec`**；不使用 `push --mirror/--all/--tags`。
- 路径安全：写前校验 `subdir`/`profile` 合法；目标路径解析后必须位于 `<cacheDir>/<subdir>/profiles/<profile>` 前缀内；写入经过的已有目录/文件若为符号链接/reparse point → 拒绝（防止仓库内容诱导越界写入）；删除旧 profile 目录前同样验证其真实路径。仅删除 `<subdir>/profiles/<profile>`，不动其余路径（含旧 `dsh-config-sync/`、其它 profile、根文件）。

### 10.3 刷新 / 上传的并发与陈旧检查

- 所有网络/写操作经进程内互斥锁；忙时 409 `busy`。
- 预览先 `syncFromRemote()`，返回 `expectedHead = headOfRemote()`（`string | null`）。`expectedHead` 校验为 `null` 或 40–64 位小写十六进制完整 SHA【决定：兼容 SHA-256 仓库】。
- 上传开始：再次校验设置并 fetch；计算最新 `origin/<branch>` head。`latest !== expectedHead` → 错误 `remote-changed`（HTTP 409），不写入/不提交/不推送，提示先刷新预览。
- 一致则确保本地分支指向 `origin/<branch>`（`checkout -f -B <branch> origin/<branch>`；远程分支不存在（`expectedHead=null`）则 `checkout -B <branch>`），再在内存构建快照写入。写入后暂存并检查变更；无变化 → `{ noChanges:true, head: latest }`（不提交、不推送、不刷新 baseline）。
- push 被拒（non-fast-forward、远端保护等）→ 错误 `remote-changed`（details 标 `pushRejected:true`）；重新 fetch 不影响远程已有历史。无任何自动重试/自动合并/force push。
- 若上传过程中 fetch 发现远程分支已被删除而 `expectedHead` 非空 → `remote-changed`；若 `expectedHead=null` 但远程出现新分支 → `remote-changed`。

### 10.4 超时与错误映射

| 错误码 | 典型触发（SSH/git 输出关键字，匹配时大小写不敏感） | 用户提示方向 |
| --- | --- | --- |
| `git-missing` | `ENOENT`（PATH 无 `git`） | 安装 Git 并确保在 PATH 中 |
| `timeout` | 进程超时（`ETIMEDOUT`/killed） | 检查网络/SSH，稍后重试 |
| `auth-failed` | `Permission denied (publickey)`、`Host key verification failed`、`Authentication failed`、`Could not read from remote repository`（无更具体原因时） | 检查 SSH key/agent/`sshKeyPath`/known_hosts |
| `not-found` | `Repository not found`、`does not appear to be a git repository`、`fatal: '<path>' does not exist` | 检查 `gitUrl`、分支权限 |
| `network` | `Could not resolve hostname`、`Connection timed out`、`Connection refused`、`Network is unreachable`、`No route to host`、`early EOF` | 检查网络/代理 |
| `remote-changed` | 陈旧 `expectedHead`、push non-fast-forward/`[rejected]`/`failed to push some refs`、分支意外出现/消失 | 重新拉取并重试 |
| `git-error` | 其它 git 失败（含 clone 目录非空、工作区锁、路径非法等） | 显示截断诊断，查看 `cacheDir` |
| 设置错误 | 见 §10.1 | 指向具体设置字段 |

所有 git 输出只作诊断：截断、去凭据、不含任何密钥文件内容（git 操作不打印配置内容；提交信息不含密钥）。日志用 `ctx.logger?.warn?.(...)` 仅记录错误 code、操作名、插件名等；不记录请求体、口令、配置原始值。

---

## 11. HTTP API

### 11.1 通用约定

- 前缀：`/dsh-config-sync/api`（`ctx.webServer.register({ kind:'prefix', path:'/dsh-config-sync/api', handler })`）。所有端点均为 **`POST`**，请求/响应均为 JSON（UTF-8）。本版不提供 GET 端点（`/status` 也走 POST）。未知路径 404 `not-found`；非 POST 405 `method-not-allowed`。
- 请求头：客户端 `content-type: application/json`、`accept: application/json`；路径使用 `new URL('/dsh-config-sync/api/<route>', document.baseURI)` 或与 `dsh-market-next` 相同的 `new URL(API_PREFIX + route, document.baseURI)` 模式。
- **同源校验**：每个 POST 必须带 `Origin` 头，且它是 `http:` 或 `https:` URL，其 `url.host`（hostname+port）与请求 `Host` 头（大小写不敏感、含端口）完全一致；缺失 `Origin`、`Origin: null`、`file://`、跨源或无法解析 → **403** `forbidden-origin`。不额外信任 `Referer`，不启用 CORS。若 DSH Electron 页面来源不是 `http(s)`（如 `file://`），需实测确认；规格要求严格同源，未匹配即拒绝。
- **请求体限制**：最多 16 MiB（16 × 1024 × 1024 字节）；超过即中止读取并返回 413 `payload-too-large`。空体视为 `{}`（仅限无参数端点）；非法 JSON → 400 `bad-request`；非对象 JSON → 400。Content-Type 非 JSON 可拒绝 415 `unsupported-media-type`（若无 `Origin` 先判 403）【决定】。
- 响应头：`content-type: application/json; charset=utf-8`、`cache-control: no-store`、`x-content-type-options: nosniff`。
- 信封：成功 `{ "ok": true, "data": ... }`；失败 `{ "ok": false, "error": { "code": "...", "message": "...", "details"?: ... } }`。`message` 为可展示诊断（英文技术信息或中英兼容；Client 优先按 `code` 本地化并附诊断）；`details` 只含安全元数据（路径、插件名、字段、计数），绝不含密钥/口令/原始配置密文。
- HTTP 状态【决定，规格只固定 403/409 busy/400】：
  - 400：`bad-request`、参数/设置校验错误；
  - 403：`forbidden-origin`；
  - 404：`not-found`（路由不存在）；
  - 405：`method-not-allowed`；
  - 409：`busy`、`remote-changed`、`version-conflict`、`conflict-unresolved`、`conflict`；
  - 413：`payload-too-large`；
  - 422：`passphrase-required`、`bad-passphrase`、`unsyncable-config`；
  - 502：`git-missing` 之外的 git 网络/认证/远端错误（`auth-failed`、`network`、`not-found` 若为 git 远端 not-found 用 502 与 `details.source='git'`；路由 not-found 404）；
  - 500：未预期内部错误（响应只给通用消息与 `internal-error`，详情仅安全日志）。
  - 客户端不单靠 HTTP 状态判断，统一解析 JSON 信封；没有合法 JSON 的响应显示通用网络错误。
- **互斥**：`/refresh`、`/settings`、`/upload/preview`、`/upload`、`/action`、`/apply` 需要互斥锁；`/status`、`/diff` 为只读，不抢写锁，但若操作进行中同样返回 409 `busy`【决定：避免读到 checkout/写入中途的缓存与状态】；Client 收到 `busy` 提示稍后重试。
- 动作类响应统一带最新 `status`（`data.status`）；`/action` 业务结果形如 `data: { ...result, status }`（见 §7.3）。
- 错误码集合（至少）：`bad-request`、`forbidden-origin`、`payload-too-large`、`not-found`、`method-not-allowed`、`busy`、`invalid-settings`（details.field）、`invalid-git-url`、`invalid-branch`、`invalid-subdir`、`invalid-ssh-key-path`、`invalid-cache-dir`、`service-unavailable`、`settings-unavailable`、`git-missing`、`timeout`、`auth-failed`、`network`、`remote-changed`、`git-error`、`passphrase-required`、`bad-passphrase`、`unsyncable-config`、`no-remote-config`、`plugin-not-installed`、`missing-local-row`、`version-conflict`、`conflict`、`conflict-unresolved`、`not-applicable`、`not-remote-newer`、`no-downgrade`、`not-installed`、`not-removable`、`missing-spec`、`git-update-requires-commit`、`invalid-merge-content`、`invalid-remote-snapshot`、`internal-error`。

### 11.2 端点总表

| 路径 | 请求体 | 响应 `data` 摘要 |
| --- | --- | --- |
| `POST /status` | `{}` | `status`（见 11.3；不联网） |
| `POST /refresh` | `{}` | `{ status, refresh:{head, branch, cloned, remoteHead} }` |
| `POST /settings` | `{ settings, passphrase? }`（客户端不发 `passphrase`） | `{ status }` |
| `POST /diff` | `{ plugin, passphrase? }` | `{ plugin, diff:{ config, data } }` |
| `POST /upload/preview` | `{ selected?, passphrase? }` | `{ expectedHead, changes, secretsPreserved, warnings }` |
| `POST /upload` | `{ expectedHead, selected?, passphrase? }` | `{ status, upload:{ noChanges, head, commit? } }` |
| `POST /action` | `{ action, plugin, ... }`（见 11.5） | `{ ...result, status }` |
| `POST /apply` | `{ items, passphrase? }` | `{ results, status }` |

### 11.3 `/status` 响应结构

```json
{
  "ok": true,
  "data": {
    "settings": {
      "gitUrl": "git@gitee.com:alan_lw/data-sync.git",
      "branch": "main",
      "subdir": "dsh-sync",
      "sshKeyPath": "",
      "cacheDir": "",
      "syncSecrets": false
    },
    "profile": { "name": "desktop" },
    "device": { "id": "…", "name": "workstation" },
    "git": {
      "cloned": true,
      "head": "<当前 HEAD sha 或 null>",
      "branch": "main",
      "remoteHead": "<origin/main sha 或 null>",
      "lastRefreshAt": "2026-12-27T08:30:10.000Z",
      "error": null
    },
    "baseline": { "exists": true, "updatedAt": "2026-12-27T08:31:00.000Z" },
    "secretSync": { "enabled": false },
    "remote": {
      "loaded": true,
      "head": "<该远程快照对应 head>",
      "capturedAt": "2026-12-27T08:20:00.000Z",
      "device": { "id": "…", "name": "laptop" }
    },
    "rows": [ { "name": "…", "local": {}, "remote": {}, "localOnly": false, "versionCompare": "…", "enabledMismatch": false, "actions": {}, "config": {}, "data": {} } ],
    "summary": {
      "total": 5, "localPath": 1, "conflicts": 1, "updatable": 1,
      "remoteOnly": 1, "localOnly": 1, "enabledMismatch": 0, "localChanged": 2
    },
    "uploadReady": true
  }
}
```

- `settings` 不含任何密钥/口令；`cacheDir` 返回用户配置原文（`''` 表示默认），Client 另展示默认路径提示。
- `remote.loaded=false` 时 `capturedAt/device/head` 可省略，`rows` 为本机视角（`remote:null`）或空；`git.error` 为最近刷新错误的安全摘要 `{ code, message }` 或 `null`。
- `rows` 字段见 §6.1。`summary` 由 rows 计算：`total`（不含本机路径行或含？【决定】`total` 为 rows 总行数含本机路径行；其余计数只统计可同步行：`conflicts` = 配置或数据存在 `conflict`/`version-conflict`/`needs-passphrase` 的行数（去重），`updatable` = `actions.upgrade` 为 true，`remoteOnly` = `local==null && remote!=null`，`localOnly` = `local!=null && remote==null && !localOnly`，`enabledMismatch`、`localChanged`（配置或数据 `local-changed`））。Client 只读展示，不依赖精确命名做安全判断。
- `uploadReady`：缓存可用且当前远程快照读取成功（或远程 profile 尚不存在）时为 true；无法解析远程快照/无 `pluginManager` 服务等为 false（UI 禁用上传并显示原因）。
- `/status` 的 `rows` 每次实时采集本地（`listBundles`、`configuration`、数据目录哈希），不启动网络；数据扫描受 §5.3 限额约束。

### 11.4 其他端点细节

**`/refresh`**：成功后返回 `{ status, refresh:{ head, branch, cloned, remoteHead } }`；网络/git 错误返回错误信封（`last.json` 记录摘要），Client 随后可再调 `/status` 查看当前状态。刷新**不写 baseline、不写本地 profile**；会修改缓存工作区（fetch/checkout -f）。

**`/settings`**：`settings` 必须是包含全部 6 个键的对象（或【决定】允许部分键并与当前设置合并；未知键拒绝）→ `normalizeSettings` 校验 → `configEditor.edit(ctx.fiber.entry, current => ({ ...current, ...nextSettings }))`；不把 `passphrase` 写入配置、不记录它。返回 `{ status }`。`configEditor` 或 `ctx.fiber.entry` 不可用 → `settings-unavailable`。保存会触发插件重启，响应可能中断（§9.4）。若实现了行变更但不重启（volatile 等），行为仍是返回最新状态。

**`/diff`**：参数 `plugin` 必须匹配当前 rows 中的插件名（不存在 → 404/业务错误 `not-found`）。`passphrase` 仅用于临时解锁远程加密内容；错误口令返回 `bad-passphrase`（而非部分 diff）。响应：

```json
{
  "plugin": "@scope/sample-plugin",
  "diff": {
    "config": {
      "state": "conflict", "versionMismatch": true, "forcedByVersion": false, "suppressed": false,
      "baselineKnown": true, "hasLocal": true, "hasRemote": true,
      "unsyncable": [],
      "entries": [
        {
          "rowId": "sample-row", "moduleName": "@scope/sample-plugin", "status": "changed",
          "base": { "present": true, "effective": {} },
          "local": { "present": true, "effective": {} },
          "remote": { "present": true, "effective": {} },
          "secretPaths": { "local": [], "remote": [], "base": [] },
          "diffs": [], "unsyncableReason": null
        }
      ]
    },
    "data": {
      "state": "conflict", "hasLocal": true, "hasRemote": true,
      "files": [
        {
          "path": "settings.json", "status": "conflict", "kind": "text", "binary": false,
          "canMerge": true, "secret": false, "locked": false,
          "localMeta": { "size": 120, "sha256": "…" },
          "remoteMeta": { "size": 130, "sha256": "…" },
          "textLocal": "…", "textRemote": "…",
          "lineDiff": [ { "t": " ", "text": "{", "a": 1, "b": 1 }, { "t": "-", "text": "  \"a\": 1,", "a": 2 }, { "t": "+", "text": "  \"a\": 2,", "b": 2 } ]
        }
      ]
    }
  }
}
```

- 不写缓存、不写本机/远程/基线；只读。只返回公开/脱敏内容；`secret:true` 文件不返回 `textLocal/textRemote/lineDiff`，仅元数据与状态。`/diff` 结果不缓存跨请求，每次按最新状态计算（Client 打开 DiffModal 时请求）。

**`/upload/preview`**：见 §7.2.6。`selected` 缺省（面板即不传）所有本机可同步插件 `{config:true,data:true}`；值为 `false` 的方面保留远程原样。返回字段：`expectedHead`（`string|null`）、`changes`（见 §7.2.6）、`secretsPreserved`（boolean）、`warnings: [{code, plugin?, message}]`；可选 `summaryText`。错误：`auth-failed`/`network`/`timeout`/`remote-changed` 等；预览不修改 baseline/本地 profile。

**`/upload`**：`expectedHead` 必填（`string|null`）；`selected` 必须与预览时使用的一致（Host 以本次请求体为准重新构建；面板不传 → 两次都走全量；直接调 API 的调用方须发送预览时的同一 `selected`）；`passphrase` 可选。成功 `data = { status, upload: { noChanges, head, commit? } }`；`head` 为推送后分支头 SHA（无变化时为当前 `origin/<branch>` head，可能为 null）。错误：`remote-changed`（陈旧 head 或 push 被拒）、`invalid-remote-snapshot`、git 错误、设置错误等。成功后 baseline 整体替换（§6.7）。

### 11.5 `/action` 请求矩阵

请求公共字段 `{ action, plugin, ... }`；`plugin` 必须是合法包名字符串；动作后（包括业务失败/待审批，只要服务仍可用）在 `data.status` 中附最新状态。

| `action` | 额外请求字段 | 内部处理/响应要点 |
| --- | --- | --- |
| `install` | `{ approvedBuilds?: string[] }` | 仅当 `approvedBuilds` 存在且为非空字符串数组时透传给 `installBundle`；返回 ChangeResult 摘要。 |
| `remove` | — | `removeBundle`；卸载不删数据目录。 |
| `upgrade` | `{ approvedBuilds?: string[] }` | `updateBundle`；git 更新需远程 spec 固定 40 位 commit（§9.3）。 |
| `set-enabled` | — | `setBundleEnabled(name, remote.enabled)`。 |
| `apply-config` | `{ mode:'remote'\|'merge', fieldChoices?, passphrase?, allowLocalOverwrite?: boolean, allowVersionMismatch?: boolean }` | 普通用途：`state === 'remote-changed'` 且同版本时 `mode:'remote'`（DiffModal 的“应用所选字段”可带 `mode:'merge'` + `allowLocalOverwrite:true` 处理非冲突差异）。带 `allowLocalOverwrite` 可显式覆盖冲突；带 `allowVersionMismatch` 可绕过版本守卫（仍会写 `configResolution`）。UI 不直接对冲突/版本冲突裸调本动作，走 `resolve-config`/`resolve-version`。 |
| `resolve-config` | `{ decision:'local'\|'remote'\|'merge'\|'use-remote-version', fieldChoices?, passphrase? }` | §7.2.3；`remote`/`merge` 内部带覆盖/版本标志调用 `applyConfig`。 |
| `apply-data` | `{ fileChoices?, passphrase? }` | 非冲突远程变更的数据应用（也接受显式 `local` 选择以显式保留）；未决冲突返回 `conflict-unresolved`（写前整体失败）；`local-secret-omitted` 文件强制保留。 |
| `resolve-data` | `{ fileChoices, passphrase? }` | 与 `apply-data` 同一实现；语义为显式冲突解决，要求所有冲突路径都有选择（文本公开文件可 `merged` + `contentBase64`）。 |
| `resolve-version` | `{ decision:'upgrade-apply'\|'keep-local'\|'use-remote'\|'merge'\|'skip', fieldChoices?, passphrase?, approvedBuilds?: string[] }` | §7.2.4；`upgrade-apply` 可能返回 `pending:true, pendingBuilds`；`approvedBuilds` 只在用户批准后传入。 |

`fieldChoices` 示例：`{ "sample-row": { "/endpoint": "local", "/retry/count": "remote" } }`。`fileChoices` 示例：

```json
{
  "settings.json": { "choice": "merged", "contentBase64": "eyJhIjoyfQo=" },
  "cache/index.bin": { "choice": "remote" },
  "other.txt": { "choice": "local" }
}
```

- 字段类型/取值非法 → 400 `bad-request`；`plugin` 不在当前 rows → 404 `not-found` 或业务失败。
- `passphrase` 仅从请求体读取；打日志前过滤。

### 11.6 `/apply` 批量

```json
{
  "items": [
    { "plugin": "@scope/a", "config": { "selected": true, "mode": "remote" } },
    { "plugin": "@scope/b", "config": { "selected": false }, "data": { "selected": true } },
    { "plugin": "@scope/c", "data": { "selected": true, "fileChoices": {} } }
  ],
  "passphrase": "（可选，仅本次请求内存使用）"
}
```

- `items` 为数组；每项 `plugin` 必需；`config.selected` / `data.selected` 决定是否处理该方面；`config.mode` 仅接受 `remote`（批量只自动应用普通 `remote-changed`，显式 `merge`/冲突解决走 `/action`）；`fileChoices` 可选（批量中不应用于冲突，因为冲突应被跳过/显式解决；普通项不需要）。
- 逐项独立顺序执行（§7.2.1）；每项结果：

```json
{
  "plugin": "@scope/a",
  "config": { "status": "applied", "ok": true, "appliedRows": ["row-a"], "warnings": [] },
  "data": { "status": "skipped", "ok": true, "code": "not-selected" }
}
```

每方面 `status ∈ { applied, skipped, failed, pending, not-selected }`；`skipped` 的 `code` 如 `unresolved-conflict`、`local-changed`、`already-synced`、`plugin-not-installed`、`no-remote-config`、`passphrase-required`、`unsyncable`。整体返回 `{ results, status }`；一项失败不影响后续项。请求级错误（忙、JSON 非法、无 `items` 数组）走错误信封。

---

## 12. Client UI 信息架构与交互

### 12.1 入口、布局与主题/国际化

- 「设置」面板新增“配置同步”分区（`settings.section`，order 30），打开即为 `SyncPanel`（`embedded` 模式：不重复设置壳外壳，内边距紧凑）。原侧栏底部入口（`sidebar.footer.action`）、`main` 面板与 Plugins 标签页（`plugins.tab`）已移除。
- 顶部标题“配置同步”+ 副标题；右侧动作：**刷新**（仅重采本机并重算对比，不联网/不 fetch git，用于本机改完配置/数据后立即看到新状态）、**拉取远程**（`/refresh`：git fetch + 重算）、**上传本机…**、**设置**（齿轮）。窗口重新获得焦点/页面可见时会自动静默调用 `/status` 重算本机状态（busy 时跳过），不用手动点刷新也能看到本机改动。标题下方 pill 展示仓库地址、profile、分支、subdir、最近刷新时间、当前 head 短 SHA（前 7–8 位）；远程未加载时显示提示“尚未拉取远程数据”+ 拉取远程按钮。
- 摘要条（来自 `status.summary`）：**插件总数**、冲突、版本冲突、可升级、仅远程、启用状态不同、配置有更新、数据有更新、本机专用。冲突/版本冲突是**客观对比状态计数**，与行内是否勾选无关（勾选只决定“应用所选”是否处理该行；未勾选的冲突行不阻止应用其他行）。
- 口令（`passphrase`）**只在“设置”弹窗里输入一次**（`type=password`），保存在 `SyncPanel` 组件 state 并随 `/diff`、`/upload/preview`、`/upload`、`/apply`、动作请求传递；所有插件共用同一个口令。面板顶部仅显示 pill “口令：已设置/未设置”；DiffModal 与 UploadPreviewModal 不再重复出现口令输入框，未设置口令时提示去「设置 → 配置同步 → 设置」填写。口令不落任何存储；切换页面/刷新/重启 DSH 后丢失。
- 主题：CSS 只用 `--dsw-alias-*` 令牌并设置回退值，自动适配明暗；不硬编码亮色背景；响应式：列表固定为紧凑 5 列表格（最小宽度 480px，容器更窄时横向滚动）；DiffModal 的差异表在窄宽度下改堆叠卡片；不使用 iframe；不读取其它插件 DOM。可访问性：按钮有可读文本/`aria-label`；模态框 `role="dialog"`、`aria-modal="true"`、标题 `aria-labelledby`；打开时焦点移到关闭按钮/标题，Escape 关闭，点击遮罩关闭（提交中禁用关闭）；关闭后焦点归还触发按钮。
- i18n：注册命名空间 `dshConfigSync`，词典 `zh`/`en` 完整；`useLocale(ctx)` 基于 `ctx.locale.subscribe` + `useSyncExternalStore`，`t = ctx.locale.bind('dshConfigSync')`；语言切换即时重渲染；缺失 key 回退到英文或 key 本身，不显示空白。`locale/zh.json`、`locale/en.json` 提供插件管理器的 `meta.title/meta.description`。下表为主要文案（key 为示意命名）：

| key | zh | en |
| --- | --- | --- |
| `panelTitle` / `sidebar` / `tabLabel` | 配置同步 | Config sync |
| `refresh` | 拉取远程 | Pull remote |
| `upload` | 上传本机… | Upload local… |
| `settings` | 设置 | Settings |
| `applySelected` | 应用所选 | Apply selected |
| `onlyRemoteUpdated` | 仅应用远程有更新的项 | Apply remote updates only |
| `install` / `remove` / `upgrade` | 安装 / 卸载 / 升级 | Install / Uninstall / Upgrade |
| `enable` / `disable` | 启用 / 停用 | Enable / Disable |
| `viewConfigDiff` / `viewDataDiff` | 查看配置差异 / 查看数据差异 | View config diff / View data diff |
| `resolve` | 解决冲突 | Resolve conflict |
| `localOnly` | 仅本机专用插件 | Local-only plugin |
| `notInstalled` / `remoteOnly` / `localOnlyRemoteMissing` | 未安装 / 仅远程 / 仅本机（远程无） | Not installed / Remote only / Local only (not on remote) |
| `uploadPreviewTitle` / `uploadConfirm` | 上传预览 / 上传并推送 | Upload preview / Upload and push |
| `approveBuilds` / `cancel` | 批准并继续 / 取消 | Approve and continue / Cancel |
| `restartRequired` | 需要重启 DSH 后生效 | Restart DSH for this to take effect |
| `notPulled` | 尚未拉取远程数据 | Remote data not pulled yet |

其余按钮、状态、提示、确认文案全部走 `t`，zh/en 同步补全。

### 12.2 `SyncPanel` 列表

**行选择**：每行“配置”“数据”两个复选框；仅当远程已加载（`remote.loaded`）且该行非本机路径插件时可用；**默认全部未勾选**，刷新/拉取远程/上传本机后也不会自动勾选（新行同样默认未勾选）。选择保存在面板 state（按插件名），刷新状态后保留用户已有的勾选；勾选项只作用于“应用所选”（远程→本机），不影响“上传本机”。远程独有行勾选配置时显示提示“先安装后应用”（Host 会跳过 `plugin-not-installed`）。冲突无法通过勾选绕过：冲突行不论是否勾选，普通 `/apply` 都不处理，需打开 DiffModal。本机路径行无复选框、无动作按钮。

**行内容**（紧凑 5 列表格，适配设置列约 560px 宽；`table-layout: fixed`，最小宽度 480px，更窄时横向滚动）：

| 列 | 宽 | 内容 |
| --- | --- | --- |
| 插件 | 自适应 | 包名（等宽/加粗，`break-all`，`title` 为完整名）；第二行版本：`本机 vX → 远程 vY`（缺失不显示，启用为停用时附“停用”徽标）；第三行徽标：`仅本机专用插件` / `仅远程（未安装）` / `仅本机（远程无）` / `已安装` / `升级`（远程较新）/ `local > remote` / `≠ semver` / `启用状态不同`。 |
| 配置 | 84px | 状态徽标（可换行）：`一致` / `远程有更新` / `本机已修改` / `冲突` / `版本不一致` / `不可同步` / `无配置` / `缺少本机插件`；可点击时（非本机路径、有远程快照且状态非 `none`）为按钮，点击打开 DiffModal 配置页签；不可同步时附副文本。 |
| 数据 | 84px | 状态徽标（可换行）：`一致` / `远程有更新` / `本机已修改` / `双方各有修改` / `冲突` / `需要口令` / `无数据`；可点击时打开 DiffModal 数据页签；有密钥省略时附副文本。 |
| 操作 | 108px | 小按钮自动换行：`安装` / `升级` / `启用`或`停用`（按远程启用状态，`title` 说明“对齐远程”） / `卸载` / `解决冲突`（或 `处理版本冲突`）。不再单独放“查看配置差异/查看数据差异”按钮——点击配置/数据徽标即可看差异。所有按钮 busy 时禁用。 |
| 同步 | 60px | 两个复选框竖排：`配置`、`数据`（`aria-label` 为“同步配置/同步数据 + 插件名”）；默认未勾选；`title` 提示只作用于“应用所选”。 |

状态徽标到内部状态映射：

| 方面 | 内部状态 → 中文徽标 |
| --- | --- |
| 配置 | `equal`→一致；`remote-changed`→远程有更新；`local-changed`→本机已修改；`conflict`→冲突；`version-conflict`→版本不一致；`unsyncable`→不可同步；`none`→无配置；`missing-local-plugin`→本机未安装。 |
| 数据 | `equal`（有文件）→一致；`equal`（无文件）→无数据；`remote-changed`→远程有更新；`local-changed`→本机已修改；`diverged`→双方各有修改；`conflict`→冲突；`needs-passphrase`→需要口令。 |

- 点击 `安装`/`升级` 直接调用 `/action`（`upgrade` 需远程较新；按钮按 actions 显隐）；`卸载` 先弹确认框（说明不删本地数据目录）；`启用/停用` 调用 `set-enabled`；返回 `pendingBuilds` 弹 BuildApprovalModal；返回 `restart-required` 在 Toast/操作结果区醒目显示重启提示；`overridden` 成功但附警告；失败显示 `application/stage/error` 诊断与 warnings。
- 操作完成后调用 `/status` 刷新；DiffModal 成功关闭后同样刷新并 Toast。
- **底部粘性操作栏**：左侧“已选 X 个插件的配置、Y 个插件数据”；右侧主按钮 **应用所选**（无适用项或没有勾选时禁用；勾选了冲突行时禁用并提示“请先打开差异并解决冲突项”）；次按钮 **仅应用远程有更新的项**（【实现】忽略当前勾选，自动选出配置 `remote-changed`、数据 `remote-changed`/`diverged` 的行直接触发同一 `/apply` 流程；`conflict`/`version-conflict` 不在其中）。点击“应用所选”时只为已勾选且适用的方面生成 items；Host 返回逐项结果后 Toast 汇总（全部成功/部分失败），失败项保留在操作结果区。
- 冲突检测提示：底部栏显示“N 项冲突需在差异窗口中解决”并可点击定位首项。
- 操作结果区（可选但推荐，常驻在列表下方或可折叠日志）：显示最近一次动作的 `application`、`stage`、`target`、`version`、`warnings`、`error.message`、`restartRequired` 提示、数据备份路径 `backupDir`。**不显示任何密钥**。

### 12.3 `DiffModal`

宽模态框；页签/分段控件 **配置 | 数据**；头部显示插件名、本机/远程版本与启用状态。打开时请求 `POST /diff {plugin, passphrase?}`。加载中禁用操作；错误显示重试。

**版本不一致横幅**（`config.versionMismatch` 为真时显示）：

> “本机版本 vA 与远程 vB 不一致；勾选同步配置时必须先选择处理方式”

按钮（按条件显示）：
- **升级并应用远程配置**（仅 `versionCompare === 'remote-newer'`）：`/action resolve-version { decision:'upgrade-apply', approvedBuilds?, passphrase? }`；若返回 `pending:true` → BuildApprovalModal，批准后携带 `approvedBuilds` 重试同一决策；升级成功且配置应用成功 → 成功提示/关闭/刷新；部分失败展示“升级成功、配置应用失败”并附诊断。
- **使用远程配置（不升级）**：`resolve-version { decision:'use-remote', passphrase? }`。
- **保留本机配置**：`resolve-version { decision:'keep-local' }`（不写本地）。
- **合并配置**（双方均有配置时）：切到配置页签，以字段选择作为 `resolve-version { decision:'merge', fieldChoices, passphrase? }`；若只有一个 entry 也可在该横幅点击后跳到字段选择。
- **关闭**（仅关闭模态框；不改变状态；`resolve-version skip` 等价空操作）。

**配置页签**：

- 无配置：空态“无配置/远程无配置”，隐藏应用按钮。
- `unsyncable`：警告“含不可序列化配置（如 `!!js`），不同步”，列出 `unsyncableReason` 与 rowId/模块名；禁用应用/合并按钮，只允许查看。
- 条目标题：`rowId` / `moduleName`；每个差异字段一行/卡片：`path`、`base 值`（仅当基线已知且存在；否则显示“无基线”或不显示）、`本机值`、`远程值`。JSON 值格式化：字符串原样显示（过长截断带展开），对象/数组 pretty compact（`JSON.stringify` 2 空格或单行）；`{ missing: true }` 显示为“（不存在）”；`null` 显示 `null`。密钥字段/路径显示 `••••••（已加密/已隐藏）`，不显示长度或值。
- 逐字段选择：每个差异字段提供 [本机] [远程] 分段按钮（`fieldChoices[rowId][path]`）。合并模式下默认值：所有未显式切换的差异字段取 `remote`（对非冲突远程更新与冲突都如此；界面明确高亮当前选择，用户需点击“应用所选字段/使用远程全部/使用本机全部”之一才会提交）。
- 按钮与调用（配置页签底部）：
  - **应用所选字段**（合并）：版本不一致 → `resolve-version merge`；版本一致 → `resolve-config merge`（即使 `state` 为 `conflict` 或 `remote-changed` 均可，`fieldChoices` 只含用户选 `local` 的路径或全部路径均可，Host 以未列出默认远程；建议全部明确发送）。
  - **使用远程全部**：版本不一致 → `resolve-version use-remote`；无版本冲突 → `resolve-config remote`（对 `remote-changed` 可直接 `apply-config remote`；对 `conflict` 是显式覆盖）。
  - **使用本机全部**：版本不一致 → `resolve-version keep-local`；无版本冲突 → `resolve-config local`（不写本地，基线记为远程）。
  - 版本一致的普通 `remote-changed` 也可用“应用远程全部”直接 `/apply` 等价调用；统一走 `/action` 便于得到一致结果。
- 成功后关闭、刷新状态、Toast；部分失败保留模态框并显示 `errors/missingRows/warnings`，刷新状态但不假装成功。

**数据页签**：

- 文件列表：路径、状态徽标（映射：`equal` 一致、`remote-only` 仅远程新增、`local-only` 仅本机新增、`remote-changed` 远程有更新、`local-changed` 本机已修改、`conflict` 冲突、`remote-encrypted-locked` 已加密（需口令）、`local-secret-omitted` 密钥（未同步））、大小。点击文件显示 diff：
  - 公开文本：unified/并排行级 diff（`lineDiff`；`+` 绿色、`-` 红色、行号 `a/b`；无 diff 时显示“无文本差异/仅一侧存在”）；`>256 KiB` 只显示元数据“文件较大，不显示内容”；每文件选择 [本机] [远程] [合并编辑]（仅 `canMerge` 时显示合并编辑）。
  - 二进制：只显示元数据与 [本机] [远程]；`canMerge=false`。
  - 密钥/加密文件：遮罩，不显示内容/文本/diff；`remote-encrypted-locked` 需先在「设置」里配置口令并重新打开差异以解锁，解锁前不可选远程；[本机] [远程]（远程需口令）。
  - `local-secret-omitted`：显示“已识别为密钥，未同步（默认不上传、不覆盖本机）”，该文件始终按本机保留，不因“使用远程全部”被删除/覆盖。
- 合并编辑：点击 [合并编辑] 展开 `textarea`，初始内容为远程文本（若远程不存在则空），提供“从本机载入”“从远程载入”按钮；用户可自由编辑；提交时把编辑文本 UTF-8 编码为 Base64 放入 `fileChoices[path] = { choice:'merged', contentBase64 }`。大小上限 512 KiB，超限前端提示。合并文本可含本机/远程混合内容，应用后通常显示 `local-changed`。
- 默认选择：`remote-only` / `remote-changed` 默认 **远程**；`local-only` / `local-changed` 默认 **本机**（不被应用）；`conflict` **不预选**（必须显式点击本机或远程；文本可合并编辑）；`remote-encrypted-locked` 未解锁时不可选远程；`local-secret-omitted` 固定本机。
- 按钮：
  - **应用所选文件**：要求每个 `conflict` 已有选择（否则禁用并提示未选路径）；`fileChoices` 包含所有显式选择（建议发送全部文件的选择）。非冲突时调用 `/action apply-data`；存在冲突解决时调用 `/action resolve-data`（实现上同一核心）。`merged` 内容由 Client 转 Base64。
  - **使用本机全部**：所有文件选择本机（冲突被显式保留）→ `resolve-data`（若有冲突）或 `apply-data`。
  - **使用远程全部**：所有文件选择远程（`local-secret-omitted` 除外；锁定文件需先输入口令，否则提示）→ 显式解决所有冲突并覆盖非冲突远程/本地变更；按钮在未解锁锁定文件时禁用并说明原因。
- 成功后关闭、刷新状态、Toast；部分失败保留并显示 `written/deleted/skipped/conflictsLeft/backupDir/errors`，提示数据文件可能需重载/重启插件生效。

**口径/密钥提示**：模态框内不再放口令输入框；已设置口令时头部显示“口令：已设置”，未设置且 `syncSecrets=true` 时提示到「设置 → 配置同步 → 设置」填写；口令由 SyncPanel 组件内存统一持有（刷新/重启即丢失）。口令错误 `bad-passphrase` 显示“口令错误或密文损坏”；需要口令 `passphrase-required` 提示去设置填写。

### 12.4 其他模态框与反馈

**SettingsModal**：字段 `gitUrl`（文本）、`branch`（文本）、`subdir`（文本）、`sshKeyPath`（文本，提示可留空用 ssh-agent）、`cacheDir`（文本，提示留空使用 `<home>/dsh-config-sync/repo`，并警告“缓存目录由插件管理，会被 checkout -f 重置，不要指向手工 Git 工作区或 profile 目录”）、`syncSecrets` 复选框 + 说明，以及**加密口令**输入框（`type=password`，只写 SyncPanel 内存 state，不随设置保存；所有插件共用，只需配一次）：
- 默认关闭；关闭时识别为密钥的配置字段与文件被排除，不上传、不覆盖本机；
- 开启后使用此处配置的口令进行 AES-256-GCM 加密；**没有内置密钥，口令不保存**；上传/解密时使用当前会话口令；
- 口令丢失则加密内容不可恢复；识别为启发式，不保证 100%。

保存前在 Client 做基本格式校验（并展示 Host 返回的字段级错误）；保存 → `POST /settings {settings}`（不发送口令），忽略短暂断连，随后轮询 `/status` 重试直到恢复；关闭模态框并刷新。取消不改设置。

**UploadPreviewModal**：
- 打开流程：`/upload/preview {passphrase?}`（口令来自设置弹窗写入的会话内存；面板不发送 `selected` → Host 视为全部本机可同步插件 `{config:true,data:true}`，与行内勾选项无关）；加载态/错误重试。
- 展示：仓库/分支/subdir、`expectedHead` 短 SHA；**插件列表变化**：新增（远程安装）、移除（会从远程清单删除并删除其远程配置/数据；醒目标注“本机未安装的远程插件将被移除”）、字段变化（版本/spec/来源/启用）；**配置变化**：写入/删除/保留（计数与插件列表）；**数据文件变化**：新增/更新/删除列表（加密条目标记“加密”）；**密钥提示**：若 `secretsPreserved` 或 `syncSecrets=false` 显示“本机检测到的密钥默认不会上传；远程已有的加密密钥将原样保留，未随本机更新（除非开启加密并输入口令）”；若版本不一致显示警告；若未勾选某些方面，显示“未勾选的方面在远程保持原样；本机已不存在的插件仍会从远程移除”。
- 若开启 `syncSecrets=true` 且尚未设置口令：不显示输入框，仅提示到「设置 → 配置同步 → 设置」填写口令；仍可继续上传公开内容（保留远程密文）。
- 按钮 **上传并推送**：`POST /upload { expectedHead, passphrase }`（不发送 `selected`，全量）；成功 Toast `已推送 <commit 短 SHA>` 或“没有变化”；关闭并刷新状态。失败：`remote-changed` 提示“远程已有新提交，请关闭后重新拉取/预览”；其它错误保留模态框显示诊断。提交中禁用关闭/按钮。
- 文案明确说明：上传以本机快照覆盖远程当前 profile 的插件清单与配置/数据（不受行内“同步配置/同步数据”勾选影响）；不是合并，是覆盖（除未解锁保留的旧密文）。

**BuildApprovalModal**：当任何动作返回 `pending:true` 打开；标题“需要批准构建脚本”；列出 `pendingBuilds` 包名；警告说明这些包将运行安装/构建脚本，只在信任时批准；按钮 **批准并继续**（用 `approvedBuilds: pendingBuilds` 重试原请求的同一 payload，保留原 action/plugin/决策/passphrase/selected 等）与 **取消**（不重试；关闭；如首次安装已被 pluginManager 回滚/取消，结果不变）。保存 pending 重试回调在 Client state；关闭/失败后清除。**绝不自动重试/自动批准**。

**卸载确认框**：显示插件名 + “将卸载插件包；本地数据目录 `~/.dsh/<dir>` 不会被删除。是否继续？” 确认 → `action:'remove'`；取消关闭。

**Toast 与操作结果**：成功/警告/错误堆栈式小 Toast（自动消失，错误可手动关闭）；操作结果区保留最近结果详情（`application`、`stage`、`warnings`、`error`、`restartRequired` 提示、`backupDir`）。`restart-required` 必须显示“需要重启 DSH 后生效”；`overridden` 显示保存成功但未激活的警告；`pendingBuilds` 不算普通失败。

**Busy/刷新/重连**：任何请求进行中所有动作按钮与模态提交禁用并显示 spinner/“正在…”。同一时刻只允许一个顶层请求（避免自己造成的 `busy`）；若仍收到 409 `busy`，Toast 提示并保持状态。`/status` 在挂载、手动刷新后、动作完成后调用；设置保存后 pollling 重试；插件重启期间请求失败时显示可重试的错误条，不崩溃、不丢选择。

### 12.5 Client API 封装

```js
const API_PREFIX = '/dsh-config-sync/api/'
async function api(route, body = {}) {
  const res = await fetch(new URL(`${API_PREFIX}${route}`, document.baseURI), {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
  })
  // 解析 JSON；{ok:false,error} → 抛出带 code/message/details 的 ApiError；无 JSON → network 错误
}
```

- `document.baseURI` 与 market-next 的 `new URL(API_PREFIX + route, document.baseURI)` 模式一致；`API_PREFIX` 以 `/` 开头。
- 所有错误统一映射为 `ApiError { code, message, details }`，由 UI 按 `code` 本地化并提供诊断；不在任何日志/Toast 中打印请求体（可能含口令）。

---

## 13. 非功能需求

### 13.1 权限、隐私与日志

- 不写 profile 文件；不修改 `cordis.patch.yml`；不触碰 DSH 根 `.credentials.yaml`；不读取与同步无关的用户文件。数据目录只读采集 + 受控 `apply-data` 写入；备份仅复制受影响文件到本插件 `backups/`。
- 日志（`ctx.logger?.warn`/`info`）只记录操作名、插件名、错误 code、耗时等非敏感元数据；永不记录口令、Authorization、配置原始值、数据文件内容、密钥文件名之外的敏感内容（数据密钥文件路径可在 UI 展示，但日志只记数量）。错误 message 入库/返回前截断到合理长度并脱敏。
- API 响应不返回原始 `packageResult.output`、Git 完整环境、密钥值；`details` 仅安全元数据。
- 远程快照视作不可信输入：校验 JSON 大小/结构/字段类型；拒绝/忽略非法的路径、插件名、版本/spec 注入（以 `-` 开头的 spec、控制字符）；官方前缀/自身包名的远程行不作为可操作目标【决定：读取远程时忽略这类条目并告警】；远程内容只当数据，绝不执行其脚本/代码；安装/升级只通过 `pluginManager` 且经用户显式点击与 `pendingBuilds` 审批。

### 13.2 大小与资源限制

| 项 | 限额/行为 |
| --- | --- |
| HTTP 请求体 | 16 MiB，超出 413 `payload-too-large` |
| Git 子进程超时 | 60 秒；SSH ConnectTimeout 15 秒；`BatchMode=yes` |
| HTTP 输出缓冲 | 有上限，错误输出截断/脱敏 |
| 单数据文件 | `> 2 MiB` 不纳入快照；合并编辑文本上限 512 KiB |
| 单插件数据总量 | `> 20 MiB` 后跳过剩余（记录 skipped） |
| 单插件数据文件数 | `> 1000` 后跳过剩余（记录 skipped） |
| 文本文件阈值 | UTF-8 无 NUL 且 `≤ 512 KiB` 为 `text`；`> 256 KiB` 公开文本 diff 不返回文本 |
| 配置/数据条目 | JSON 解析前限制文件大小（远程快照单文件同量级上限，如 plugins.json ≤ 2 MiB、configs/data JSON ≤ 2 MiB【决定】） |
| scrypt | 固定 `N=16384, r=8, p=1`，解密时校验，拒绝异常参数 |
| 备份 | 仅受影响文件；随操作累积，不自动清理（文档提示用户可手动清理 `backups/`） |

### 13.3 性能

- `/status` 实时本地扫描：`listBundles` 一次、`configuration()` 一次、`package.json` 一次、各可同步插件数据目录遍历（有上限；大目录提前达到限额即停止）；哈希为流式/一次性读取不缓存原始内容；不联网、不启动后台任务。仅 Client 挂载/操作后按需触发，无轮询。
- `/refresh` 网络耗时由 Git/SSH 决定；fetch/checkout 在互斥锁内异步执行（子进程异步，不阻塞 Node 事件循环）。
- `/diff` 仅对单个插件计算；LCS 行 diff 只对 `≤256 KiB` 公开文本；大文本/二进制只给元数据。配置字段 diff 为线性递归。
- Client 渲染列表 ≤ 常见几十个插件；状态刷新不加动画阻塞；上传预览仅返回变更摘要/路径，不传密钥/大文件内容；合并编辑只加载单文件文本（≤512 KiB）。
- 并发：单互斥锁 + 立即 409 `busy`，不排队堆积；Client 单飞请求。Git 缓存独立，不阻塞 DSH 的插件管理操作（但同一 profile 的 pluginManager/configEditor 自身有 DSH 串行化）。

### 13.4 测试性与依赖注入

- `lib/*` 不直接读全局 `os.homedir()`/`process.env.HOME` 决定路径，而由调用方传 `dshHome`、`profileContext`、`settings`、临时 `cacheDir`、`now()`/随机源（便于确定性测试）；`git` 底层函数测试可接受本地 bare 仓库路径（仅测试用；设置校验仍只允许 SSH）。
- `service`/`actions` 接受 `pluginManager`、`configEditor`、`git`、`fs` 等价接口注入，测试用 fake 实现断言调用参数与顺序；不触碰真实 profile / `~/.dsh`。
- 无运行时第三方依赖；唯一 devDependency `esbuild`。构建离线可用（`npm install` 后）。`scripts/build-client.mjs` 支持 `--check`（重新构建到内存/临时路径并与已提交 `client.js` 比较，不一致非零退出）。
- `npm run build`、`npm run check`、`npm test` 必须全部通过；`scripts/check.mjs` 校验包字段、exports/files 存在、locale JSON shape 与 meta、`cordis.patch.yml` 行与包名匹配、lib/test JS 语法（`node --check` 或等价）、client.js 包裹格式/ID 等。

### 13.5 兼容性与平台

- DSH `0.4.0-rc.1`；`engines.dsh: "^0.4.0-rc.1"`。Host 仅 Node 内置模块（`node:fs`, `node:path`, `node:crypto`, `node:child_process`, `node:os`, `node:url` 等）；ESM `.js`。
- Client 仅依赖 DSH 提供的 React（`require('react')`、`react/jsx-runtime`）及 slot/locale/layout 服务；不 import DSH 客户端包；不使用 `remote` 服务。构建目标为能运行当前 DSH Web 客户端的现代浏览器（由 DSH 环境决定）。
- 路径：Schema 一律 POSIX 相对路径；Windows 上缓存仓库设置 `core.autocrlf=false` 与 `core.longpaths=true`，仓库写入做大小写/保留名安全校验；符号链接/reparse point 不跟随。跨平台（macOS/Linux）的理论一致性由路径/大小写处理保证，但本轮验收以 Windows 为准。
- Git 需外部安装且在 PATH；SSH 使用 OpenSSH（`ssh` 可执行）与用户密钥/agent/known_hosts；非 SSH 远程不支持。
- 升级 DSH 时检查 §9 API 与 slot-contract；`engines.dsh` 不匹配时由 DSH 拒绝安装/加载。

---

## 14. 测试与验收清单

### 14.1 单元测试矩阵（`node --test`，`test/*.test.js`）

| 测试文件 | 必测内容 |
| --- | --- |
| `test/compare.test.js` | SemVer 比较（预发布、构建元数据、非 SemVer → `incomparable`、缺版本 → `unknown`）；`versionsDiffer`；配置三方状态：`equal`/`remote-changed`/`local-changed`/无基线 `conflict`/双方都改 `conflict`/删除与修改/`missing-local-plugin`/`unsyncable`；强制版本冲突（版本不同+有配置，即使配置相等仍是 `version-conflict`）及 resolution 四元组抑制、任一项变化重新触发；数据逐文件状态（有/无基线、增删改、双方同改、锁定、密钥省略）与聚合（`diverged` 不冲突、`needs-passphrase` 优先）；JSON pointer get/set/del（含 `~0`/`~1` 与数组下标）；字段 diff（整数/布尔/字符串/`null`/数组整体/新增删除/`{missing:true}`）；LCS 行 diff。 |
| `test/secrets.test.js` | 键名归一化与包含/相等规则；反例 `maxTokens`/`tokenLimit`/`tokenBudget`/`tokenizer`/`tokenCount` 不命中；正例 `apiKey`/`password`/`accessToken`/`token` 等；强值模式（PEM、`sk-`、`ghp_`、`github_pat_`、Slack、AKIA、Bearer、JWT）；敏感文件名（`.env`、`.env.local`、`credentials.json`、`id_rsa`、`*.pem` 等）与非敏感名；env 赋值行/JSON 扫描/整文件 secret；sanitize 替换为标记并记录准确 `secretPaths`、不泄露原值；AES-GCM 信封加密→解密 roundtrip、错误口令/篡改数据/标签/AAD/跨插件/跨上下文均报 `bad-passphrase`、同一明文两次加密 salt/iv/密文不同；信封参数校验；解析密钥优先级（本地保留、显式远程、缺本地且远程可用、删除并告警、缺失口令错误）。 |
| `test/git.test.js` | 临时 bare 仓库作为远程（仅在底层 git 库接受 `file://`/路径；设置校验仍拒绝非 SSH）；空仓库首次上传（commit + push）；第二次上传保留仓库中无关文件/其它 profile 且只修改 `<subdir>/profiles/<profile>`；无变化返回 `noChanges` 不产生新 commit；stale `expectedHead` → `remote-changed`；模拟 push 拒绝（另一克隆先推送）→ `push-rejected` 且无 force；`syncFromRemote` 在分支缺失时创建、存在时 `checkout -f -B`；路径穿越/符号链接拒绝；错误映射（可注入假 git 输出测 `auth-failed`/`network`/`timeout`/`git-missing`）；`gitUrl` 改变触发 `remote set-url`。测试中显式 `-c user.name/email`，不依赖全局 git 配置。 |
| `test/store.test.js` | 远程布局写入/读取 roundtrip：`plugins.json`、configs、数据公开文件（文本/二进制）、manifest、加密数据信封；`safeName` 确定性与示例；profile 目录整树重写移除过期文件；不触碰旧 `dsh-config-sync/` 与其它 profile；baseline/device 读写、按 profile 隔离；JSON key 排序/2 空格/末尾换行；路径校验与非法远程快照拒绝。 |
| `test/actions.test.js` / `test/service.test.js` | 使用 fake `pluginManager`、fake `configEditor`、临时 `dshHome`/`cacheDir`/fake profile；断言 `install` 的 spec 计算、`expected`、`saveExact`、`requestId`、`approvedBuilds` 仅在批准后传递；待审批/失败/取消/restart-required/overridden 摘要；`upgrade` registry 路径（`listVersions` 取 registry）与 git 40 位 commit 校验/拒绝；`set-enabled`/`remove` baseline 更新；`applyConfig` remote 与 merge 调 `editRow` 的完整目标配置（含密钥解析）、缺本地行/单行失败的部分结果与 baseline 不更新；配置冲突/版本冲突各决策与抑制记录、`upgrade-apply` 部分成功；`applyData` 写入/删除/合并/备份/预校验失败零写入/未决冲突拒绝；`/apply` 跳过规则；上传 preview/upload 的 `selected` 保留策略（未勾选保留、未解锁保留密文、解锁重新加密、移除插件删除）、baseline 整体替换、stale head。 |
| `test/routes.test.js`（建议） | 用本地 HTTP server 调 handler：缺/错 Origin 403；非 POST 405；未知路由 404；非法 JSON 400；超过 16 MiB 413；响应头正确；忙时 409 `busy`；`/settings` 不透传口令、调用 configEditor.edit；错误信封不泄露密钥。 |
| `test/client-bundle.test.js` | 在 `node:vm` 中加载构建后的 `client.js`：fake `window.__ModuleLoader__.load` 捕获 factory；fake `require('react')`/`react/jsx-runtime` 桩；验证 id 等于包名、导出 `apply`/`inject`、`inject` 含 `slots`/`locale`；调用 `apply(fakeCtx)`（fake slots/locale/inject/layout）注册词典与三个槽位不抛错，清理函数可调用；必要时对词典 zh/en key 一致性做断言。 |

### 14.2 集成与静态检查

- `npm install` → `npm run build` → `npm run check` → `npm test` 全部通过；`client.js` 与 `src/client` 同步（`--check` 通过）。
- 集成测试使用临时目录与本地 bare 仓库，不安装插件进真实 profile，不修改真实 `~/.dsh/profiles/desktop`，不 push 任何真实远端，不依赖网络。
- 测试矩阵覆盖：默认值校验（`gitUrl`/`branch`/`subdir`/`cacheDir` 默认值、非法 URL/分支/子目录/cacheDir 祖先/在 profile 内拒绝）；safeName 不合法字符与 Windows 保留名；路径大小写与反斜杠；大文件/总量/文件数截断；文本/二进制阈值与 256 KiB diff 省略；`!!js` 不可序列化检测。

### 14.3 真实环境手工验收步骤（开发完成后在 DSH 0.4.0-rc.1 实测并记录）

1. **安装与展示**：通过 DSH 插件管理器从 GitHub 安装本包（或开发期按团队约定加载临时副本，不污染真实 profile 的验收除外）；确认插件详情显示 `meta.title/description`、图标正常；侧栏底部出现“配置同步”，折叠 rail 与展开态正常；Plugins 页面出现“配置同步”标签页且两者内容一致；明/暗主题、窄窗口卡片布局、zh/en 切换正常。
2. **设置与校验**：默认设置显示与规格一致（`git@gitee.com:alan_lw/data-sync.git` / `main` / `dsh-sync` / 默认缓存提示）；输入 `https://`、`file://`、带空格 URL、非法分支、`../x` subdir、profile 内 cacheDir 均被拒并显示字段错误；保存合法设置触发插件重启、页面自动重连刷新；确认设置保存请求与本地配置中没有口令字段。
3. **准备两套环境/测试远端**：用两个 DSH 用户/机器（或可接受的测试 profile/临时 DSH home）指向同一个测试 Git 仓库；A 机拉取后应显示“尚未拉取/无远程数据”或远程快照状态；在 A 机显式安装一个第三方测试插件并设置配置、写入数据目录公开文件；确认不自动同步。
4. **上传**：A 机打开“上传本机…”核对预览（插件新增、配置写入、数据文件新增、未安装远程插件移除警告）；取消不产生提交；确认后推送，检查远端 Git：仅 `dsh-sync/profiles/<profile>/` 变化，旧 `dsh-config-sync/`（若存在）与其它 profile/文件未变，commit 消息符合格式；再上传一次应提示“没有变化”。
5. **拉取与安装/配置/数据应用**：B 机拉取，确认 A 的插件显示“仅远程/未安装”、配置为 `missing-local-plugin`、数据 remote-only；勾选配置时提示“先安装后应用”；点击“安装”→ 确认调用后本地出现插件，配置变 `remote-changed`，点击“应用所选”写入配置并核对值；打开数据 diff 应用公开文件并核对备份目录；确认未点击按钮不会自动安装。
6. **版本冲突与冲突流程**：构造版本不同（B 装旧版、A 上传新版）并勾选配置：应显示“版本不一致”且 `/apply` 不应用配置；依次测试“升级并应用远程配置”（含 pendingBuilds 时批准/取消）、“使用远程配置（不升级）”、“保留本机配置”及抑制后在任一侧改动配置重新触发冲突；同版本配置冲突测试逐字段选本机/远程合并、使用本机全部、使用远程全部；数据文本冲突测试行 diff、合并编辑、整侧选择、未选择时按钮禁用、二进制只能整侧；`diverged` 只应用远程侧文件。记录每步 baseline/状态变化符合 §6.7。
7. **启停/卸载/来源**：`enabledMismatch` 时点击启用/停用；卸载确认框确认本地数据目录仍存在；local-path 插件显示“仅本机专用插件”且无复选框/操作；非 SemVer 版本不出现升级按钮；registry/git 来源安装 spec 正确；git 来源未固定 40 位 commit 时升级给出明确提示而不伪造。
8. **密钥**：在配置和数据目录放入可识别密钥样例（如 `apiKey` 字段、`.env`）；默认上传后检查远端公开 JSON/数据文件无明文，状态显示“已识别为密钥，未同步”；开启 `syncSecrets` 并输入口令上传，检查远端出现 AES-GCM 信封且 `files/` 下无密钥文件；用错误口令 diff/应用报 `bad-passphrase`，正确口令可解锁比较/应用；开启加密但不输口令上传时，远端旧密文保持不变且预览提示；确认全流程日志/响应/Toast 无明文与口令。
9. **Git 安全与错误**：错误 SSH key/未信任 host → `auth-failed`；断网 → `network`；错误仓库路径 → `not-found`；预览后另一处先推送 → 上传报 `remote-changed`，无 force push；确认其它 profile/根文件未被改动。
10. **可序列化/大文件**：配置含 `!!js` 行显示“不可同步”且不被静默丢弃；数据目录含 `.git`、`node_modules`、`cache`、`.log`、符号链接及 >2 MiB 文件时被排除并在状态/预览中可解释。

### 14.4 已知未验证项（实施与验收时保持诚实）

- **真实 DSH Web 客户端中的 UI 加载**：槽位注册（`plugins.tab` 的 props/label 形态、`main`、`sidebar.footer.action` 的 `wide`）、CSS token 实际效果、明暗主题、焦点/可访问性、locale 切换、Electron/Web 页面 `document.baseURI` 与 `Origin` 是否为 `http(s)` 同源，只能在真实环境验证；开发期仅做 bundle 冒烟与静态检查。
- **真实 pluginManager 行为细节**：`pendingBuilds` 首次返回形态、`overridden`/`restart-required` 的实际出现、`updateBundle` 对 registry/git 的最终要求与 `restore` 形态，以当前 DSH 版本实测为准；测试用 fake 覆盖契约。
- **设置保存触发插件重启时的连接中断时序**：代码按“忽略中断 + 轮询重试”设计，实际时序需真实环境确认。
- **跨平台**：本轮仅在 Windows 上验证；macOS/Linux 的路径大小写、OpenSSH 差异未实测；Git 协议/主机差异（如 Gitee 空仓库默认分支行为、保护规则）以真实远端为准。
- **`/diff` 在真实配置中的 `configEditor` 输出形状**（如 `override`/`inherited` 的特殊值、disabled/failed 行、带 `!!js` 的行）需用真实插件配置验证；规格事实来自本机类型/文档摘录。
- **加密信封与配置密钥明文结构**、`resolve-config use-remote-version` 等 v1 约定由本文档确定，无旧版本数据兼容包袱。

---

## 15. 已知限制与后续可扩展项

### 15.1 已知限制（v1 接受）

- 仅手动：无自动同步、无定时/监听/启动同步/后台轮询；需用户每台机器显式拉取、应用、上传。
- 仅 SSH Git：不支持 HTTPS/本地路径远端；依赖本机 `git`/`ssh` 与 known_hosts/agent；不会自动接受 host key。
- 仅同步单个 profile（`profileContext.name`）；其它 profile 不读不写；本机 `baseline.json` 按 profile 分键但一个安装实例只服务当前 profile。
- 仅同步当前机器已安装的第三方 bundle；官方/内置/本机路径插件不同步；本机路径插件不参与比较与操作；插件清单不记录每个行（row）的启用状态，只记录 bundle `enabled` 与配置 entry。
- 不自动安装、不自动解决冲突、不自动降级；非 SemVer 或缺失版本不升级；git 来源升级要求远程 spec 固定到完整 40 位 commit，否则需用户通过插件管理器更新。
- `!!js`/函数/非有限数等不可序列化配置不同步（仅告警），无法把含 `!!js` 的整行配置同步到另一台机器。
- 数据目录只覆盖映射到的单一目录（`<home>/<basename>` 优先，其次 `<home>/<name>`）；忽略目录/文件类型/大小/数量上限内的文件不参与同步；插件如需在其它路径写数据不受管理。
- 数据文件应用后大多需要插件重载/DSH 重启才生效；v1 不主动重启/重载插件，只提示。
- 密钥检测是启发式的，可能误判或漏判；无逐字段“强制公开/强制加密”白名单；敏感键会隐藏整棵子树。
- 加密口令丢失不可恢复；不同机器用不同口令加密会导致互相无法解密；加密时无法即时发现口令输错；保留远程密文时，锁定的本地密钥变化（新增/修改/删除）不会上传/反映到远程，直到用一致口令开启加密同步重新上传/应用。
- 加密密钥文件不写基线哈希：解锁后两侧不同会显示 `conflict`（需每次显式选择），不会自动判断 `remote-changed`/`local-changed`；上传后基线也不记录密钥哈希。
- 上传语义是“本机清单覆盖远程当前 profile 清单 + 勾选方面覆盖远程”，不是三方合并；上传会移除本机未安装的远程插件（含其远程配置/数据与密钥），预览只能提醒而不能替用户保留；未勾选方面在基线上记为本地快照，下一次比较可能显示差异。
- 版本冲突未勾选配置时徽标仍显示 `version-conflict`（守卫在所有配置入口生效；用户可只处理数据/启停）。
- 复用同一 `cacheDir` 更换为不相关的 `gitUrl` 时旧缓存/分支基点可能残留；建议更换缓存目录。`fetch`/`checkout -f` 会重置已跟踪文件；无整仓清理。
- `/status`/`/diff` 在写操作进行时也返回 `busy`（为避免读到半写状态）；无队列，用户需重试。
- Windows 优先支持；跨平台与真实 UI 加载见 §14.4。备份不自动清理，占用随数据应用次数增长。

### 15.2 后续可扩展项（非 v1 目标）

- 通过额外平面/分支或策略支持多个 profile；每插件/每字段密钥覆盖规则与白名单；密钥哈希（加盐）基线以改善解锁后的三方判断。
- 可选的规范来源/版本筛选与预发布通道策略、降级/强制安装的显式高级选项。
- 后台通知/提醒（非自动同步）与冲突摘要；更丰富的三方文本合并（逐 hunk 选择）、二进制大小阈值可配置。
- 更多 SSH 友好配置（自定义端口已可由 `ssh://host:port/path` 表达、ProxyJump 通过 `GIT_SSH_COMMAND` 扩展）、缓存垃圾回收与自动备份清理策略。
- DSH API 演进后的进度条/流式安装日志（当前仅摘要 + 可重试 pending 流程）。

---

## 16. 实施里程碑与任务拆分

> 代码由并行开发智能体完成；本节仅给出可对照的顺序、依赖与验收点。每个里程碑结束都应保持 `npm run build && npm run check && npm test` 可通过（前期可先通过已有测试，随模块补齐）。

| 里程碑 | 任务 | 产出/验收 |
| --- | --- | --- |
| M0 脚手架与打包 | `package.json`（名称/版本/engines/exports/files/dsh 元数据/scripts/devDependencies）、`cordis.patch.yml`、`locale/en.json`、`locale/zh.json`、`icon.svg`、`lib/constants.js`、`README.md` 骨架、`scripts/check.mjs` 骨架 | 包元数据与默认值逐项符合 §2/§3.5；`npm run check` 基础项通过。 |
| M1 纯逻辑库 | `lib/util.js`（校验、稳定序列化、sha256、safeName、Mutex、路径安全）、`lib/diff.js`、`lib/secrets.js` | `test/secrets.test.js`、`test/compare.test.js` 的 diff/secrets 部分通过；无 I/O 依赖，离线可测。 |
| M2 Git 封装 | `lib/git.js`（execFile、env、clone/fetch/checkout、writeProfileSnapshot、commit/push、错误映射、路径安全检查） | `test/git.test.js` 使用临时 bare 仓库通过；无 force push、不 clean 整仓。 |
| M3 快照、存储与比较 | `lib/snapshot.js`（listBundles/configEditor/数据目录/限额）、`lib/store.js`（远程布局/safeName/baseline/state）、`lib/compare.js`（清单/配置/数据/版本冲突） | `test/store.test.js`、`test/compare.test.js` 通过；与 fake 服务集成通过。 |
| M4 动作与服务 | `lib/actions.js`（pluginManager 包装、applyConfig/Data、resolveConfig/Version、baseline）、`lib/service.js`（status/refresh/diff/settings/upload preview+upload/apply、互斥）、`lib/routes.js`、`index.js` | `test/actions.test.js`、`test/service.test.js`、`test/routes.test.js` 通过；Host 可独立提供 API。 |
| M5 Client | `src/client/index.jsx`、`api.js`、`i18n.js`、`styles.js`、全部组件（SyncPanel/PluginRow/DiffModal/DataDiff/SettingsModal/UploadPreviewModal/BuildApprovalModal/ConfirmModal/Toast）、`scripts/build-client.mjs` | `npm run build` 生成提交版 `client.js`；`test/client-bundle.test.js` 通过；zh/en 词典完整；`--check` 通过。 |
| M6 验证与收尾 | README（中文：范围/安装/首次使用/冲突语义/密钥/数据/备份/Git 布局/安全限制/开发命令）、`scripts/check.mjs` 完整化、全量测试与静态检查、手工验收记录（§14.3）与真实环境验证项标注（§14.4） | `npm install && npm run build && npm run check && npm test` 全绿；仅改仓库文件，无真实 profile 修改/无真实 push；`client.js` 与源同步。 |

依赖关系：M1 → M2；M1 + M2 → M3 → M4；M5 可在 M4 接口稳定后并行开发（组件以 §11 API 与 fake 数据先行）；M6 最后统一收口。开发期间 `docs/SOLUTION.md` 以本文档为准，若实现必须改变已确认行为，应先更新规格/本文档并记录偏差。

---

## 17. 实现决定与规格澄清汇总

以下条目是本文档`【决定】`的集中索引：均为规格留白、措辞二选一或跨章节一致性所需的明确取舍，**不改变任何已确认产品决策与默认值**；如后续规格另有裁决，以规格为准并同步修订。

| # | 事项 | 决定 |
| --- | --- | --- |
| 1 | `safeName` 清洗算法 | 去 `@`、`/`→`__`、其余非法字符→`_`、去首尾 `._`、截断 80、空则 `plugin`，加 `-` + sha256 前 8 hex；同一快照内断言唯一。 |
| 2 | 配置 `secrets` 信封明文 | `{ [rowId]: { [pointer]: rawValue } }`；数据信封明文按规格 `{ [path]: { contentBase64, sha256, size } }`；AAD 按规格两种上下文。 |
| 3 | 密钥识别细节 | 敏感键命中标记并替换整个值（不展开子树）；强特征命中字符串叶子；非 JSON 文本 env 行按大写环境变量风格匹配，整文件视为密钥；加密数据 manifest 的 `size` 为明文大小、无 `sha256`。 |
| 4 | 远端密文解密门槛 | 统一要求 `syncSecrets=true` 且请求带口令（配置与数据一致），否则需要远程密钥时 `passphrase-required`。 |
| 5 | 配置状态优先级 | `unsyncable` 先于 `missing-local-plugin` 先于 `version-conflict`（两者并存时状态为 `missing-local-plugin`，本地未安装没有可写行）；`version-conflict` 早于 `conflict`/`remote-changed`/`local-changed`。`version-conflict` 当双方版本不同且已知、至少一侧有 public 配置、未被 resolution 抑制即成立，即使 `L==R`；徽标/守卫与勾选无关，批量/普通应用对未勾选不触碰。 |
| 6 | `missing-local-plugin` | 本地无该插件而远程有配置时使用（不是无基线 `conflict`）；安装成功后最小基线条目 `config:null` 使其转为 `remote-changed`。 |
| 7 | 配置 diff 粒度 | 对象逐 key 递归；数组整体原子（不按索引拆）；原始值严格类型相等；仅展示 base/local/remote 公共值 + 密钥标记；合并只接受 `local/remote` 选择，未列出差异默认远程；`secretPaths` 命中路径只显示标记。 |
| 8 | 配置冲突/合并时编辑写入范围 | `editRow` 写完整目标配置（远程模式移除本地独有字段；合并模式按字段选择）；逐 entry 继续处理，任一行失败/缺失则 `ok:false, partial:true` 且不更新配置基线（已成功行保留）。 |
| 9 | 既有条目缺字段的 baseline | `config:null` 表示已知无配置；条目不存在表示无基线/未知；安装成功新建条目 `{config:null,data:null}`（不覆盖既有 config/data）；数据应用可创建最小条目并以 remote 列表值 + `config:null` 起。 |
| 10 | 数据显式选择 `local` 的基线 | 任何 `L != R` 的文件若显式选 `local`（含普通 `remote-changed`），`baseline.data[path] = 远程 hash`（远程无则删除键），使其成为 `local-changed`/`local-only`；`merged` 发布后基线记远程 hash（随后显示本机已修改）。加密密钥文件不写基线。 |
| 11 | 加密数据/本地密钥文件的三方限制 | 不存密钥哈希，解锁后相同→equal、不同→conflict、仅一侧→对应新增/省略；`local-secret-omitted` 永远不被远程覆盖/删除，不参与聚合本地变更计数。 |
| 12 | 上传 `selected=false` 与锁定时密钥 | 未勾选方面原样保留远程文件（含信封/加密条目）；已勾选但未解锁（开关关或无口令）保留远程旧密文并在公开部分更新；配置已勾选且本地无 entries 时删除远程配置文件（含信封）；数据已勾选但本地为空时若锁定了旧加密条目则保留这些条目（无公开文件），解锁且本地为空则删除 data 目录。 |
| 13 | 上传基线 | 成功后按规格用本地上传快照整体替换 baseline 并清空 resolution（包括未勾选方面）；`noChanges` 不刷新 baseline。 |
| 14 | Git 初始化细节 | clone 用 `--no-checkout --origin origin`；fetch 带 `--prune`；`cacheDir` 非空时必须为绝对路径（同样接受 `~` 展开），解析后拒绝：位于当前 profile 目录内或等于它、等于 DSH home、等于本插件数据目录 `<home>/dsh-config-sync`、位于任一插件数据目录内、为 DSH home/profile 目录/本插件数据目录的祖先目录、包含 NUL/换行；唯一例外是默认 `<home>/dsh-config-sync/repo`（本插件数据目录的子目录）不拒绝，详见 §10.1；`~` 展开仅用于 `sshKeyPath`/`cacheDir`；`GIT_SSH_COMMAND` 路径单引号转义。 |
| 15 | 上传提交作者与原子性 | `-c user.name=dsh-config-sync -c user.email=dsh-config-sync@localhost`；commit 限定 pathspec 为 profile 子树；不夹带其它暂存内容；`expectedHead` 支持 40/64 位 hex 或 null；上传解析远程快照失败报 `invalid-remote-snapshot` 不覆盖。 |
| 16 | HTTP 状态码/请求约束 | 全部端点 POST；严格 Origin 同源；无/错 Origin 403；16 MiB→413；非 JSON Content-Type→415；只读 `/status`、`/diff` 在写锁占用时也返回 409 `busy`；错误信封统一；成功业务 `ok:true`。`resolve-config` 的 `use-remote-version` 等价 `resolve-version use-remote`。 |
| 17 | `unsyncable` 状态可见性 | `entries` 不写不可序列化条目（schema 保留字段不输出）；状态 `unsyncable` 阻断配置自动应用/合并，但仍可升级/启停/操作数据。 |
| 18 | 远程不可信输入 | 读取远程快照做结构/路径/大小校验；官方前缀或自身包名的恶意/异常远程条目忽略并告警；spec 以 `-` 开头拒绝；远程 JSON 单文件解析上限 2 MiB。 |
| 19 | 客户端行为 | 「仅应用远程有更新的项」= 先把选择收窄到可自动应用的远程变化项，再走同一 `/apply`；口令只在组件 state；合并编辑仅公开文本 ≤512 KiB；DiffModal 的版本横幅按钮映射如 §12.3；预设 `label` 形式以官方 slot-contract 为准（参考 market-next 函数式写法）。 |
| 20 | 其它 | `device.json` 损坏时重建并告警；数据文件读取异常计入 skipped 不使 `/status` 失败；`/settings` 设置允许部分键合并（未知键拒绝）且忽略 `passphrase`；备份目录 `<backups>/<ts>/<safePlugin>/<relpath>` + manifest；`sessions`/`skills` 等非目标一律不读。 |

---

**文档结束。** 本方案以 `dsh-config-sync-spec.md`（v1, decided）为唯一需求来源；任何实现与本文档的偏差应在代码评审/验收记录中显式列出并先更新文档。
