window.__ModuleLoader__.load({
  id: "@liuwei8nn1/dsh-config-sync",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.jsx
var index_exports = {};
__export(index_exports, {
  PANEL_ID: () => PANEL_ID,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react9 = require("react");

// src/client/components/SyncPanel.jsx
var import_react8 = require("react");

// src/client/api.js
var API_PREFIX = "/dsh-config-sync/api";
var ApiError = class extends Error {
  constructor(code, message, details, status) {
    super(message || code || "request failed");
    this.name = "ApiError";
    this.code = code || "error";
    this.details = details;
    this.status = status;
  }
};
async function api(route, payload = {}) {
  let url;
  try {
    url = new URL(`${API_PREFIX}/${route}`, document.baseURI);
  } catch {
    url = `${API_PREFIX}/${route}`;
  }
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(payload ?? {}),
      credentials: "same-origin"
    });
  } catch (e) {
    throw new ApiError("network", e && e.message || "network error", void 0, 0);
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  if (!json || typeof json !== "object") {
    throw new ApiError("bad-response", `HTTP ${res.status}`, void 0, res.status);
  }
  if (json.ok !== true) {
    const err = json.error || {};
    throw new ApiError(err.code || "error", err.message || `HTTP ${res.status}`, err.details, res.status);
  }
  return json.data;
}

// src/client/i18n.js
var NS = "dshConfigSync";
var zh = {
  entryLabel: "配置同步",
  tabLabel: "配置同步",
  title: "配置同步",
  subtitle: "手动通过 SSH Git 仓库在多台机器之间同步第三方插件、插件配置与私有数据目录",
  refresh: "拉取远程",
  refreshing: "正在拉取…",
  settings: "设置",
  uploadButton: "上传本机…",
  notLoaded: "尚未拉取远程数据",
  notLoadedHint: "点击“拉取远程”获取远程快照后即可对比、安装、应用或上传。",
  refreshDone: "已拉取远程数据",
  reload: "刷新",
  reloading: "正在刷新…",
  reloadDone: "已刷新本机状态",
  device: "设备",
  branch: "分支",
  subdir: "子目录",
  head: "当前提交",
  lastRefresh: "上次拉取",
  never: "从未",
  remoteNotLoaded: "远程未加载",
  sumTotal: "插件总数",
  sumConflicts: "冲突",
  sumConflictsHint: "仅统计已勾选的配置/数据；未勾选的冲突不显示、不阻塞应用。",
  stateUncheckedDiff: "有差异",
  sumConfigConflicts: "配置冲突",
  sumDataConflicts: "数据冲突",
  sumVersionConflicts: "版本冲突",
  sumUpdatable: "可升级",
  sumRemoteOnly: "仅远程",
  sumEnabledMismatch: "启用状态不同",
  sumConfigUpdates: "配置有更新",
  sumDataUpdates: "数据有更新",
  sumLocalPathOnly: "本机专用",
  loading: "加载中…",
  loadFailed: "加载状态失败",
  retry: "重试",
  colSyncConfig: "同步配置",
  colSyncData: "同步数据",
  colSync: "同步",
  colSyncHint: "勾选要“应用所选/仅应用远程有更新的项”从远程应用到本机的方面；默认不勾选，不影响“上传本机”。",
  badgeLocalOnly: "仅本机专用插件",
  badgeRemoteOnly: "仅远程（未安装）",
  badgeLocalOnlyNoRemote: "仅本机（远程无）",
  badgeInstalled: "已安装",
  localVersion: "本机",
  remoteVersion: "远程",
  versionUnknown: "版本未知",
  enabled: "启用",
  disabled: "停用",
  alignEnable: "启用（对齐远程）",
  alignDisable: "停用（对齐远程）",
  install: "安装",
  upgrade: "升级",
  remove: "卸载",
  viewConfigDiff: "配置差异",
  viewDataDiff: "数据差异",
  resolveConflict: "解决冲突",
  resolveVersion: "处理版本冲突",
  stateConfigNone: "无配置",
  stateConfigEqual: "一致",
  stateConfigRemoteChanged: "远程有更新",
  stateConfigLocalChanged: "本机已修改",
  stateConfigConflict: "冲突",
  remoteDeletedBanner: "远程没有该插件的配置，本机仍有配置：可保留本机配置，或移除本机配置覆盖（恢复插件默认配置）。",
  removeLocalConfig: "移除本机配置",
  remoteMissingHint: "远程没有该插件的配置；“保留本机全部”保留本机配置并以当前远程状态为基线，“移除本机配置”恢复插件默认配置。",
  stateConfigVersionConflict: "版本不一致",
  stateConfigUnsyncable: "不可同步",
  stateConfigMissingLocal: "缺少本机插件",
  stateDataNone: "无数据",
  stateDataEqual: "一致",
  stateDataRemoteChanged: "远程有更新",
  stateDataLocalChanged: "本机已修改",
  stateDataDiverged: "双方各有修改",
  stateDataConflict: "冲突",
  stateDataNeedsPassphrase: "需要口令",
  applySelected: "应用所选",
  applying: "正在应用…",
  onlyRemoteUpdated: "仅应用远程有更新的项",
  selectedSummary: "已选 {config} 个插件的配置、{data} 个插件的数据",
  conflictHint: "所选中有 {count} 项冲突，需先在差异窗口中解决（点击冲突徽标或“解决冲突”），或取消勾选该项。",
  nothingToApply: "所选项目中没有可自动应用的远程更新。",
  applyDone: "应用完成",
  applyPartial: "部分项目已处理，请查看结果与提示。",
  modalConfig: "配置",
  modalData: "数据",
  close: "关闭",
  loadingDiff: "正在加载差异…",
  diffFailed: "加载差异失败",
  configEmpty: "两侧没有可显示的配置差异。",
  dataEmpty: "两侧没有数据文件。",
  rowId: "配置行",
  moduleName: "模块",
  fieldPath: "字段路径",
  baseValue: "基线值",
  localValue: "本机值",
  remoteValue: "远程值",
  missing: "（不存在）",
  secretHidden: "（密钥不可用）",
  unsyncableNotice: "存在不可序列化的配置（如 !!js），已跳过同步：{rows}",
  secretPathsNotice: "密钥字段在本页对比中以明文显示（仅本机可见）；上传与 Git 仍脱敏加密：{paths}",
  remoteSecretsNote: "远程包含加密的配置密钥；输入口令解密后会在本页明文显示远程密钥，否则保留本机密钥。",
  useRemoteAll: "使用远程全部",
  useLocalAll: "保留本机全部",
  mergeConfig: "合并配置",
  useRemoteNoUpgrade: "使用远程配置（不升级）",
  upgradeApply: "升级并应用远程配置",
  keepLocal: "保留本机配置",
  versionBanner: "本机版本 {local} 与远程版本 {remote} 不一致；同步配置前必须显式选择处理方式。",
  versionBannerNoLocal: "本机与远程插件版本不一致；同步配置前必须显式选择处理方式。",
  fieldLocal: "本机",
  fieldRemote: "远程",
  mergeHint: "左侧为本机、右侧为远程、中间为可编辑的合并结果；单侧改动会自动合并，冲突可点 ← 采用本机、→ 采用远程，或直接在中间修改 YAML 后应用。",
  mergeNoBase: "没有共同基线，请逐处选择本机或远程，或在中间直接填写结果。",
  mergeResult: "合并结果",
  mergeResultEditable: "中间结果可直接编辑 YAML",
  mergePendingPlaceholder: "点击 ← / → 选择，或直接输入 YAML",
  invalidYamlEdit: "请输入合法的单个 YAML 节点（例如 key: value）",
  emptyValue: "（空）",
  mergeEditErrors: "有 {count} 处编辑格式错误",
  mergeEditErrorHint: "中间结果存在 YAML 格式错误，请修正后再应用。",
  secretNeedsPassphrase: "（已加密，输入口令后显示）",
  secretBadPassphrase: "（口令错误，无法解密远程密钥）",
  secretNoPlaintext: "（无明文）",
  takeLocal: "采用本机",
  takeRemote: "采用远程",
  mergePending: "待选择",
  mergeRemaining: "还有 {count} 处冲突",
  mergeReady: "无待处理冲突",
  arraySecretUnavailable: "数组已变化，无法按下标匹配本机密钥。请保留本机数组，或在远程同步密钥并输入正确口令后重新加载。",
  "err.array-secret-unavailable": "数组已变化且缺少远程密钥，已取消写入。请保留本机数组或重新同步密钥。",
  baselineReady: "双方配置一致。建立基线只记录同步状态，不改动本机配置。",
  recordBaseline: "建立基线",
  applyMerge: "应用合并结果",
  "err.unresolved-merge": "请先处理所有配置冲突。",
  "err.missing-merge-secret": "合并结果缺少密钥值，请检查密钥同步设置。",
  "err.diff-stale": "配置、数据或基线已变化，请重新加载差异。",
  secretValueChanged: "密钥值有差异",
  configSecretsDifferent: "密钥值存在差异（已解密并按明文对比）：{paths}",
  configSecretsEqualNote: "配置密钥值一致（已解密并按明文对比）。",
  badPassphraseConfigNote: "口令错误或密文损坏，无法解密远程配置密钥；已回退为密文指纹与公开配置对比。",
  badPassphraseDataNote: "口令错误或密文损坏，无法解密远程加密文件；已回退为密文指纹与文件元数据对比。",
  cipherFingerprintNote: "远程密文指纹：{fp}",
  cipherSameAsBase: "与基线一致（密文未变化）",
  cipherDiffersFromBase: "与基线不同（密文已变化）",
  cipherNoBase: "无基线指纹（下次上传/应用后记录）",
  dataFileEqual: "一致",
  dataFileRemoteOnly: "仅远程新增",
  dataFileLocalOnly: "仅本机新增",
  dataFileRemoteChanged: "远程有更新",
  dataFileLocalChanged: "本机已修改",
  dataFileConflict: "冲突",
  dataFileLocked: "已加密（需口令）",
  dataFileSecretOmitted: "本机密钥（未同步）",
  fileConflictUnresolved: "请为每个冲突文件选择“本机”或“远程”（文本也可合并编辑）。",
  useLocalAllData: "使用本机全部",
  useRemoteAllData: "使用远程全部",
  applySelectedFiles: "应用所选文件",
  chooseLocal: "本机",
  chooseRemote: "远程",
  mergeEdit: "合并编辑",
  loadLocal: "从本机载入",
  loadRemote: "从远程载入",
  mergedContent: "合并后的文本",
  binaryNoMerge: "二进制文件只能整侧选择本机或远程。",
  secretFileNote: "密钥文件内容已隐藏，只能整侧选择本机或远程；选择远程需要口令。",
  lockedNote: "远程文件已加密；解密后可做明文对比并应用，未解密时仍会显示密文指纹与文件元数据。",
  passphrase: "口令",
  passphrasePlaceholder: "输入后自动保存在本机，重启自动恢复",
  passphraseHint: "口令自动保存在本机插件状态目录（仅本机使用，不进入插件清单、配置快照或 Git），重启 DSH 后自动恢复；只需在“设置”里配置一次，所有插件与差异/上传/应用共用。",
  passphraseSet: "已设置",
  passphraseUnset: "未设置",
  passphraseInSettingsHint: "只需在这里配置一次：所有插件的加密上传、解密对比与应用共用这同一个口令。口令自动保存在本机状态文件（不会同步到 Git、也不会写入日志），重启 DSH 后自动恢复；清空输入框即删除已保存口令。",
  passphraseNotSetHint: "尚未设置口令：如需解密远程加密密钥或上传本机密钥，请到「设置 → 配置同步 → 设置」填写口令，然后重新打开差异/上传预览。",
  reloadDiff: "使用口令重新对比",
  reloadDiffShort: "重新对比",
  dataSecretsOmitted: "本机识别到 {count} 个密钥文件，未纳入公开同步。",
  dataApplyDone: "数据文件已应用",
  settingsTitle: "配置同步设置",
  gitUrl: "Git 仓库地址（仅 SSH）",
  gitUrlHint: "只接受 git@host:path 或 ssh://… 形式；不允许 http/https、file 或本地路径。",
  branchLabel: "分支",
  subdirLabel: "仓库内子目录",
  sshKeyPath: "SSH 私钥路径（可选）",
  cacheDir: "缓存目录（可选）",
  openCacheDir: "打开缓存目录",
  cacheDirCurrent: "当前实际使用的缓存目录：",
  cacheDirHint: "留空使用本插件数据目录下的 repo；该目录由插件管理，刷新会 checkout -f 重置已跟踪文件，上传只写入 <subdir>/profiles/<profile>。",
  syncSecrets: "启用加密密钥同步（实验性）",
  syncSecretsHint: "默认关闭。关闭时识别到的密钥文件不会上传，配置中的密钥字段只写入隐藏标记。开启后需要你输入口令，使用 AES-256-GCM + scrypt 加密；本插件没有内置密钥。口令自动保存在本机状态文件，不会同步到 Git。密钥检测并非完美，请自行确认同步内容。",
  settingsNote: "保存后本插件会重新加载；若界面短暂断开连接，请稍候重试。",
  save: "保存",
  saving: "正在保存…",
  saved: "设置已保存",
  cancel: "取消",
  uploadTitle: "上传本机到远程",
  uploadPreparing: "正在拉取远程并计算将发生的变更…",
  uploadSemantics: "在这里单独勾选要上传的配置、数据和设置。插件清单会按本机安装情况全量更新。未勾选的内容会保留在远程，包括本机未安装插件的配置和数据。",
  uploadPickTitle: "选择要上传的内容",
  uploadPickHint: "默认全部不勾选；只上传你勾选的插件配置/数据，未勾选的插件远程保持原样。",
  uploadPickAllConfig: "全选配置",
  uploadPickAllData: "全选数据",
  uploadPickClear: "清空",
  uploadPickConfigCount: "配置（{count} 项）",
  uploadPickConfigRemoteOnly: "配置（本机为空，勾选将移除远程 {count} 项）",
  uploadPickDataCount: "数据（{count} 个文件）",
  uploadPickDataRemoteOnly: "数据（本机为空，勾选将移除远程 {count} 个文件）",
  uploadPickSummary: "已选：配置 {config} 个插件，数据 {data} 个插件",
  uploadPickNothingYet: "请先在上方勾选要上传的配置/数据（默认不勾选）。",
  uploadChanges: "将发生的远程变更",
  pluginsAdded: "新增插件",
  pluginsRemoved: "移除插件",
  pluginsChanged: "插件信息变化",
  configsAdded: "新增配置",
  configsRemoved: "移除配置",
  configsChanged: "配置变化",
  dataFilesAdded: "新增数据文件",
  dataFilesRemoved: "移除数据文件",
  dataFilesChanged: "数据文件变化",
  uploadNoChanges: "没有变化（不会产生新提交）",
  secretsPreservedNote: "远程加密密钥将保留，未随本机更新。",
  uploadWarnings: "提示",
  uploadConfirm: "上传并推送",
  uploadingNow: "正在上传并推送…",
  uploaded: "已上传并推送：{head}",
  uploadedNoChanges: "远程没有变化，无需提交",
  previewAgain: "重新预览",
  previewFailed: "预览失败",
  passphraseNeededUpload: "检测到密钥内容需要口令才能加密上传；不输入口令也可以上传，但本机密钥会被跳过并保留远程已有加密密钥。",
  buildTitle: "需要批准构建脚本",
  buildWarning: "以下依赖包含安装/构建脚本。插件管理器需要你的明确批准才会运行它们；本插件不会自动批准。",
  approveAndContinue: "批准并继续",
  reject: "取消",
  confirmRemoveTitle: "卸载插件",
  confirmRemoveMessage: "确定要卸载本机插件 {name} 吗？默认只卸载插件包，不会删除本机数据目录，也不会修改远程快照。",
  confirmRemoveDeleteData: "同时删除该插件的本机数据目录（不可恢复）",
  confirmRemoveDeleteDataHint: "数据目录可能包含插件配置、凭据或会话数据；删除后除非远程快照有备份，否则无法恢复。",
  confirmInstallTitle: "安装插件",
  confirmInstallMessage: "确定要安装插件 {name}（远程版本 {version}）吗？将通过 DSH 插件管理器在当前 profile 执行 pnpm 安装，可能需要数十秒到数分钟。",
  confirmUpgradeTitle: "升级插件",
  confirmUpgradeMessage: "确定要升级插件 {name} 吗？（{from} → {to}）升级会通过 DSH 插件管理器执行 pnpm，可能需要数十秒到数分钟，期间相关插件可能热重载。",
  installingTitle: "正在安装插件",
  upgradingTitle: "正在升级插件",
  installFailedTitle: "安装失败",
  upgradeFailedTitle: "升级失败",
  executionDetails: "执行详情",
  executedCommands: "执行的命令",
  commandOutput: "命令输出",
  logPath: "日志文件",
  exitCode: "退出码",
  timedOut: "已超时",
  installingMessage: "正在安装 {name}…",
  upgradingMessage: "正在升级 {name}…",
  actionWaitHint: "正在调用 DSH 插件管理器执行 pnpm，可能需要 10 秒到数分钟；期间请不要重复点击或关闭 DSH。",
  cancelInstall: "取消安装",
  cancellingInstall: "正在取消…",
  cancelNotRunning: "安装已结束，无需取消。",
  cancelTooLate: "安装已进入应用阶段，无法取消。",
  cancelPending: "取消请求已发送，但插件管理器暂未响应；请等待操作结束或超时提示。若一直没有结束，请完全退出并重启 DSH。",
  cancelAccepted: "取消请求已接受，正在停止安装…",
  actionDone: "操作完成",
  restartRequired: "需要重启 DSH 后生效",
  operationResult: "最近操作结果",
  dismiss: "关闭提示",
  details: "详情",
  warnings: "警告",
  errorGeneric: "请求失败",
  copy: "复制",
  error: "错误",
  ok: "完成",
  passphraseRequired: "需要口令",
  "err.busy": "已有同步操作正在进行，请稍候再试。",
  "err.plugin-action-pending": "上一次插件管理操作仍未结束，为避免文件冲突，暂时不能启动新的插件安装、升级或卸载。等待原操作结束，或完全退出并重启 DSH。",
  "err.invalid-settings": "设置无效，请检查 Git 地址、分支、子目录和路径。",
  "err.preview-stale": "本机内容或上传选项已变化，请重新预览再上传。",
  "err.remote-changed": "远程分支已变化，请刷新远程并重新预览。",
  "err.conflict": "存在冲突，需要显式选择处理方式。",
  "err.version-conflict": "插件版本不一致，请先处理版本冲突。",
  "err.passphrase-required": "需要输入口令。",
  "err.bad-passphrase": "口令错误或加密数据损坏。",
  "err.conflict-unresolved": "还有冲突文件未选择处理方式。",
  "err.apply-partial": "部分配置项未能应用，基线未更新。",
  "err.plugin-not-installed": "本机尚未安装该插件。",
  "err.config-editor-unavailable": "配置编辑器当前不可用。",
  "err.plugin-manager-unavailable": "插件管理器当前不可用。",
  "err.auth-failed": "SSH 认证失败，请检查密钥与仓库权限。",
  "err.network": "网络连接失败，请检查网络与 SSH 配置。",
  "err.timeout": "Git 操作超时。",
  "err.not-found": "远程仓库或接口不存在。",
  "err.git-missing": "未找到 git 命令。",
  "err.no-remote-config": "远程没有该插件的配置。",
  "err.unsyncable": "配置包含不可序列化的值（如 !!js），无法同步。",
  "err.not-upgradable": "无法升级：远程版本不是更新的 SemVer 版本。",
  "err.manual-update-required": "该 Git 插件需要在插件管理器中手动更新。",
  "err.expect": "操作未成功，请查看详情。",
  "err.unsafe-path": "路径不安全，已拒绝写入。",
  "err.merge-not-allowed": "该文件不支持合并编辑。",
  "err.invalid-merge": "合并内容无效。",
  "err.forbidden-origin": "跨站请求被拒绝。",
  "err.invalid-json": "请求格式错误。",
  "err.body-too-large": "请求体过大。",
  "err.settings-unavailable": "无法保存设置（配置编辑器不可用）。",
  "err.install-failed": "安装失败。",
  "err.upgrade-failed": "升级失败。",
  "err.cancelled": "操作已取消。",
  "err.cancel-failed": "取消安装失败，请稍后重试或重启 DSH。",
  "err.action-timeout": "操作超过 5 分钟未返回。为避免与仍在后台运行的任务重叠，新的插件管理操作会暂时被阻止；若任务没有自行结束，请完全退出并重启 DSH。",
  "err.remove-failed": "卸载失败。",
  "err.enable-failed": "启用/停用失败。",
  "err.corrupt-remote": "远程快照数据损坏，请重新拉取。",
  "err.missing-remote-file": "远程文件内容缺失，请重新拉取。",
  "err.no-version-conflict": "本机与远程版本一致，无需处理版本冲突。",
  "err.not-installed": "本机未安装该插件。",
  "err.already-installed": "本机已安装该插件，请点击“刷新”更新状态。",
  "err.plugin-state-inconsistent": '本机 profile 记录了这个插件的依赖，但插件包缺失或未加载完整（通常是上一次安装/卸载被中断后回滚未完成）。请完全退出 DSH 后重新打开，或运行 "dsh plugin install" 修复后再试。',
  "err.not-in-remote": "远程没有该插件记录。",
  "err.not-removable": "该插件不可卸载。",
  "err.unknown-plugin": "找不到插件记录。",
  "err.remote-not-loaded": "尚未拉取远程数据，请先拉取远程。",
  colPlugin: "插件",
  colVersionState: "版本与状态",
  colConfig: "配置",
  colData: "数据",
  colActions: "操作",
  lineDiffTitle: "行级差异",
  fileTooLargeNote: "文件较大，未显示完整文本差异，仅显示元数据。",
  backupDirNote: "备份目录：{path}",
  secretSyncDisabledNote: "当前未启用“加密同步密钥”，无法应用远程加密的密钥文件；请先在设置中启用。",
  noPlugins: "没有可显示的插件。",
  encryptedLabel: "已加密",
  binaryLabel: "二进制",
  textLabel: "文本",
  "err.cache-dir-invalid": "缓存目录不可用（目录非空且不是 Git 仓库，或无法清理/被占用）。请完全退出 DSH 或手动删除缓存目录后重试。可在「设置」里点击「打开缓存目录」定位当前缓存目录。",
  "err.open-cache-dir-failed": "无法打开缓存目录，请手动前往该目录删除。",
  "err.git-error": "Git 命令失败，请查看详情。",
  "err.internal-error": "内部错误。",
  "err.invalid-body": "请求体读取失败。",
  "err.invalid-context": "缺少 DSH profile 上下文。",
  "err.invalid-decision": "未知的处理方式。",
  "err.invalid-git-url": "Git 地址无效：只接受 git@host:path 或 ssh:// 形式。",
  "err.invalid-request": "请求参数无效。",
  "err.invalid-spec": "插件安装来源 spec 无效。",
  "err.method-not-allowed": "仅支持 POST 请求。",
  "err.remote-file-missing": "远程文件内容缺失，请重新拉取远程。",
  "err.secret-sync-disabled": "未启用“加密同步密钥”，无法应用远程加密的密钥内容。",
  "err.service-unavailable": "同步服务尚未就绪，请稍候重试。",
  "err.unknown-action": "未知操作。",
  "err.apply-config-failed": "部分配置行未能应用，基线未更新。",
  "err.local-changed": "本机设置文件在对比后已被修改，请刷新状态再重试。",
  "err.corrupt-local": "本机设置文件无法解析，已中止写入。",
  "err.unknown-setting-source": "未知的设置项。",
  "err.unsupported-setting-source": "暂不支持该设置类型。",
  settingsSectionTitle: "DSH 设置",
  settingsSectionHelp: "同步 DSH 自身及存储域插件设置，独立于上面的第三方插件列表；默认不勾选，勾选后才参与应用和冲突统计。",
  settingsBuiltinTitle: "DSH 内置设置",
  settingsBuiltinHelp: "同步 profile 中 DSH 官方内置插件的配置覆盖（如默认模型、模型提供商、主题、聊天偏好、插件市场索引等）。账号、引导、认证、遥测、更新与远程连接等高风险配置已自动排除。",
  settingsSourceAcpLabel: "ACP Agents 设置",
  settingsSourceAcpHelp: "同步 ~/.dsh/storages/acp_settings.json 中 tables.settings.overrides：ACP 智能体配置（profiles、customProfiles、启用状态、env/headers 等）。写入后需要重启 DSH 生效。",
  restartRequiredBadge: "需重启生效",
  restartRequiredNotice: "写入此设置后需要完全退出并重开 DSH 才会生效；重启前请不要在对应插件设置页保存，以免内存里的旧值覆盖刚写入的内容。",
  restartRequiredToast: "已写入设置，请完全退出并重开 DSH 后生效",
  colSetting: "设置项",
  settingChanges: "设置变更",
  "entryDesc.generic": "DSH 内置插件的 profile 配置覆盖。",
  "entryDesc.builtinHelp": "该配置项来自 DSH 官方内置插件；下方按字段对比本机与远程的有效覆盖值。",
  "entryDesc.agent-default-model": "默认 Agent 使用的模型与 Provider",
  "entryDesc.llm-pi-ai": "LLM Provider 列表、模型与接入地址",
  "entryDesc.ui-chat": "聊天页显示细项、详细模式与性能信息",
  "entryDesc.ui-theme": "界面主题偏好",
  "entryDesc.plugin-market": "插件市场索引地址与来源配置",
  "entryDesc.agent-preset-registry": "Agent 默认预设注册表",
  "entryDesc.subagent-model-selection-settings": "子代理可选模型白名单与启用状态",
  "entryDesc.agent-team": "Agent Team 多智能体配置",
  "entryDesc.ui-settings": "设置页各分页的启用状态",
  "entryDesc.storageOverrides": "ACP Agents 设置覆盖：profiles/customProfiles、启用状态、env/headers 等",
  remoteDeletedBannerSetting: "远程没有该项设置，本机仍有设置：可保留本机设置，或移除本机设置恢复默认。",
  remoteMissingHintSetting: "远程没有该项设置；“保留本机全部”保留本机设置并以当前远程状态为基线，“移除本机设置”恢复默认。",
  removeLocalSetting: "移除本机设置"
};
var en = {
  entryLabel: "Config Sync",
  tabLabel: "Config Sync",
  title: "Config Sync",
  subtitle: "Manually sync third-party plugins, plugin config overrides and private data directories across machines through an SSH Git repository",
  refresh: "Pull remote",
  refreshing: "Pulling…",
  settings: "Settings",
  uploadButton: "Upload local…",
  notLoaded: "Remote data has not been pulled yet",
  notLoadedHint: "Click “Pull remote” to fetch the remote snapshot; then you can compare, install, apply or upload.",
  refreshDone: "Remote data pulled",
  reload: "Refresh",
  reloading: "Refreshing…",
  reloadDone: "Local status refreshed",
  device: "Device",
  branch: "Branch",
  subdir: "Subdir",
  head: "Head",
  lastRefresh: "Last pull",
  never: "Never",
  remoteNotLoaded: "Remote not loaded",
  sumTotal: "Plugins",
  sumConflicts: "Conflicts",
  sumConflictsHint: "Counts only checked config/data aspects; unchecked conflicts are neither shown nor blocking.",
  stateUncheckedDiff: "Diff",
  sumConfigConflicts: "Config conflicts",
  sumDataConflicts: "Data conflicts",
  sumVersionConflicts: "Version conflicts",
  sumUpdatable: "Updatable",
  sumRemoteOnly: "Remote only",
  sumEnabledMismatch: "Enabled mismatch",
  sumConfigUpdates: "Config updates",
  sumDataUpdates: "Data updates",
  sumLocalPathOnly: "Local-only path plugins",
  loading: "Loading…",
  loadFailed: "Failed to load status",
  retry: "Retry",
  colSyncConfig: "Sync config",
  colSyncData: "Sync data",
  colSync: "Sync",
  colSyncHint: "Aspects to apply from remote to local via “Apply selected / Apply remote-updated only”. Unchecked by default; does not affect “Upload local”.",
  badgeLocalOnly: "Local-path plugin only",
  badgeRemoteOnly: "Remote only (not installed)",
  badgeLocalOnlyNoRemote: "Local only (not on remote)",
  badgeInstalled: "Installed",
  localVersion: "Local",
  remoteVersion: "Remote",
  versionUnknown: "unknown version",
  enabled: "Enabled",
  disabled: "Disabled",
  alignEnable: "Enable (match remote)",
  alignDisable: "Disable (match remote)",
  install: "Install",
  upgrade: "Upgrade",
  remove: "Uninstall",
  viewConfigDiff: "Config diff",
  viewDataDiff: "Data diff",
  resolveConflict: "Resolve conflict",
  resolveVersion: "Resolve version conflict",
  stateConfigNone: "No config",
  stateConfigEqual: "Equal",
  stateConfigRemoteChanged: "Remote changed",
  stateConfigLocalChanged: "Local changed",
  stateConfigConflict: "Conflict",
  remoteDeletedBanner: "Remote has no config for this plugin while local still has one: keep local config, or remove the local override (restore plugin default config).",
  removeLocalConfig: "Remove local config",
  remoteMissingHint: "Remote has no config for this plugin. “Keep local” keeps it and records the current remote state as baseline; “Remove local config” restores the plugin default config.",
  stateConfigVersionConflict: "Version mismatch",
  stateConfigUnsyncable: "Unsyncable",
  stateConfigMissingLocal: "Plugin missing locally",
  stateDataNone: "No data",
  stateDataEqual: "Equal",
  stateDataRemoteChanged: "Remote changed",
  stateDataLocalChanged: "Local changed",
  stateDataDiverged: "Both sides changed",
  stateDataConflict: "Conflict",
  stateDataNeedsPassphrase: "Passphrase needed",
  applySelected: "Apply selected",
  applying: "Applying…",
  onlyRemoteUpdated: "Apply remote-updated only",
  selectedSummary: "{config} plugin config(s), {data} plugin data set(s) selected",
  conflictHint: "{count} selected item(s) have conflicts; resolve them in the diff dialog first (click a conflict badge or “Resolve conflict”), or untick them.",
  nothingToApply: "Nothing among the selected items can be applied automatically.",
  applyDone: "Apply finished",
  applyPartial: "Some items were processed; check the results and messages.",
  modalConfig: "Config",
  modalData: "Data",
  close: "Close",
  loadingDiff: "Loading diff…",
  diffFailed: "Failed to load diff",
  configEmpty: "No config differences to show.",
  dataEmpty: "No data files on either side.",
  rowId: "Row",
  moduleName: "Module",
  fieldPath: "Field path",
  baseValue: "Base value",
  localValue: "Local value",
  remoteValue: "Remote value",
  missing: "(absent)",
  secretHidden: "(secret unavailable)",
  unsyncableNotice: "Non-serializable config (e.g. !!js) is skipped: {rows}",
  secretPathsNotice: "Secret fields are shown in plaintext in this local diff view only; upload and Git stay masked/encrypted: {paths}",
  remoteSecretsNote: "Remote contains encrypted config secrets; after decryption with the passphrase remote secrets are shown in plaintext in this local view, otherwise local secrets are kept.",
  useRemoteAll: "Use all remote",
  useLocalAll: "Keep all local",
  mergeConfig: "Merge config",
  useRemoteNoUpgrade: "Use remote config (no upgrade)",
  upgradeApply: "Upgrade & apply remote config",
  keepLocal: "Keep local config",
  versionBanner: "Local version {local} differs from remote version {remote}; you must choose how to handle it before syncing config.",
  versionBannerNoLocal: "Local and remote plugin versions differ; choose how to handle it before syncing config.",
  fieldLocal: "Local",
  fieldRemote: "Remote",
  mergeHint: "Local on the left, Remote on the right, editable merge result in the middle. One-sided changes merge automatically; use ← Local / → Remote for conflicts or edit the YAML in the middle directly.",
  mergeNoBase: "No common baseline. Choose Local or Remote for each difference, or type the result in the middle.",
  mergeResult: "Merge result",
  mergeResultEditable: "Middle result is editable YAML",
  mergePendingPlaceholder: "Click ← / → or type YAML here",
  invalidYamlEdit: "Enter one valid YAML node (e.g. key: value)",
  emptyValue: "(empty)",
  mergeEditErrors: "{count} edit format error(s)",
  mergeEditErrorHint: "Fix the YAML format errors in the merge result before applying.",
  secretNeedsPassphrase: "(encrypted; enter passphrase to show)",
  secretBadPassphrase: "(wrong passphrase; remote secret cannot be decrypted)",
  secretNoPlaintext: "(no plaintext)",
  takeLocal: "Use local",
  takeRemote: "Use remote",
  mergePending: "Choose a side",
  mergeRemaining: "Unresolved conflicts ({count})",
  mergeReady: "No unresolved conflicts",
  arraySecretUnavailable: "The array changed. Local secrets cannot be matched by index. Keep the local array or sync the remote secrets and reload with the correct passphrase.",
  "err.array-secret-unavailable": "The array changed and remote secrets are unavailable. Keep the local array or sync the secrets again.",
  baselineReady: "Both configurations match. Recording the baseline leaves local settings unchanged.",
  recordBaseline: "Record baseline",
  applyMerge: "Apply merge",
  "err.unresolved-merge": "Resolve all configuration conflicts first.",
  "err.missing-merge-secret": "A required secret is missing. Check your secret sync settings.",
  "err.diff-stale": "Configuration, data or baseline changed. Reload the diff.",
  secretValueChanged: "Secret value differs",
  configSecretsDifferent: "Secret values differ (decrypted and compared in plaintext): {paths}",
  configSecretsEqualNote: "Config secret values match (decrypted and compared in plaintext).",
  badPassphraseConfigNote: "Wrong passphrase or corrupted ciphertext: remote config secrets could not be decrypted; fell back to ciphertext fingerprint and public config comparison.",
  badPassphraseDataNote: "Wrong passphrase or corrupted ciphertext: remote encrypted files could not be decrypted; fell back to ciphertext fingerprint and file metadata comparison.",
  cipherFingerprintNote: "Remote ciphertext fingerprint: {fp}",
  cipherSameAsBase: "same as baseline (ciphertext unchanged)",
  cipherDiffersFromBase: "differs from baseline (ciphertext changed)",
  cipherNoBase: "no baseline fingerprint (recorded after next upload/apply)",
  dataFileEqual: "Equal",
  dataFileRemoteOnly: "Added remotely",
  dataFileLocalOnly: "Added locally",
  dataFileRemoteChanged: "Remote changed",
  dataFileLocalChanged: "Local changed",
  dataFileConflict: "Conflict",
  dataFileLocked: "Encrypted (passphrase needed)",
  dataFileSecretOmitted: "Local secret (not synced)",
  fileConflictUnresolved: "Choose Local or Remote for every conflicting file (text files may also be merged).",
  useLocalAllData: "Use all local",
  useRemoteAllData: "Use all remote",
  applySelectedFiles: "Apply selected files",
  chooseLocal: "Local",
  chooseRemote: "Remote",
  mergeEdit: "Merge edit",
  loadLocal: "Load local",
  loadRemote: "Load remote",
  mergedContent: "Merged text",
  binaryNoMerge: "Binary files can only take one whole side (local or remote).",
  secretFileNote: "Secret file content is hidden; choose one whole side. Choosing remote requires a passphrase.",
  lockedNote: "Remote files are encrypted; decrypt them for plaintext comparison and apply. Without decryption, ciphertext fingerprints and file metadata are still compared.",
  passphrase: "Passphrase",
  passphrasePlaceholder: "Saved locally after typing, restored on restart",
  passphraseHint: "The passphrase is saved in this plugin local state directory (never part of the plugin list, profile snapshots or Git) and restored after restarting DSH. Configure it once in Settings and all plugins plus diff/upload/apply share it.",
  passphraseSet: "Set",
  passphraseUnset: "Not set",
  passphraseInSettingsHint: "Configure once here: all plugins share this single passphrase for encrypted upload, decrypted diff and apply. It is saved in a local state file (never synced to Git or written to logs) and restored after restarting DSH; clear the field to delete the saved passphrase.",
  passphraseNotSetHint: "No passphrase set: to decrypt remote secrets or upload local secrets, enter it in Settings → Config Sync → Settings, then reopen the diff/upload preview.",
  reloadDiff: "Reload diff with passphrase",
  reloadDiffShort: "Reload diff",
  dataSecretsOmitted: "{count} secret file(s) detected locally and excluded from public sync.",
  dataApplyDone: "Data files applied",
  settingsTitle: "Config Sync settings",
  gitUrl: "Git repository URL (SSH only)",
  gitUrlHint: "Only git@host:path or ssh://… is accepted; http/https, file and local paths are rejected.",
  branchLabel: "Branch",
  subdirLabel: "Subdirectory in repository",
  sshKeyPath: "SSH private key path (optional)",
  cacheDir: "Cache directory (optional)",
  openCacheDir: "Open cache directory",
  cacheDirCurrent: "Effective cache directory:",
  cacheDirHint: "Empty uses repo/ under this plugin’s data directory. The cache is plugin-managed: refresh resets tracked files with checkout -f, upload writes only <subdir>/profiles/<profile>.",
  syncSecrets: "Enable encrypted secret sync (experimental)",
  syncSecretsHint: "Off by default. When off, detected secret files are not uploaded and secret config fields become hidden markers only. When on, you enter a passphrase and encryption uses AES-256-GCM + scrypt; there is no built-in key. The passphrase is saved in a local state file and never synced to Git. Secret detection is not perfect—review what you sync.",
  settingsNote: "Saving reloads this plugin; if the UI briefly disconnects, wait a moment and retry.",
  save: "Save",
  saving: "Saving…",
  saved: "Settings saved",
  cancel: "Cancel",
  uploadTitle: "Upload local to remote",
  uploadPreparing: "Pulling remote and computing changes…",
  uploadSemantics: "Choose which configs, data and settings to upload here. The plugin list always reflects this device. Unchecked content stays on the remote, including config and data for plugins missing from this device.",
  uploadPickTitle: "Choose what to upload",
  uploadPickHint: "Nothing is checked by default; only checked plugin config/data is uploaded, unchecked plugins stay unchanged remotely.",
  uploadPickAllConfig: "All configs",
  uploadPickAllData: "All data",
  uploadPickClear: "Clear",
  uploadPickConfigCount: "Config ({count} entries)",
  uploadPickConfigRemoteOnly: "Config (local empty; checking removes {count} remote entries)",
  uploadPickDataCount: "Data ({count} files)",
  uploadPickDataRemoteOnly: "Data (local empty; checking removes {count} remote files)",
  uploadPickSummary: "Selected: {config} plugin config(s), {data} plugin data set(s)",
  uploadPickNothingYet: "Check the configs/data to upload above first (nothing is checked by default).",
  uploadChanges: "Remote changes to be made",
  pluginsAdded: "Plugins added",
  pluginsRemoved: "Plugins removed",
  pluginsChanged: "Plugins changed",
  configsAdded: "Configs added",
  configsRemoved: "Configs removed",
  configsChanged: "Configs changed",
  dataFilesAdded: "Data files added",
  dataFilesRemoved: "Data files removed",
  dataFilesChanged: "Data files changed",
  uploadNoChanges: "No changes (no new commit)",
  secretsPreservedNote: "Remote encrypted secrets will be preserved and not updated from this machine.",
  uploadWarnings: "Notes",
  uploadConfirm: "Upload & push",
  uploadingNow: "Uploading and pushing…",
  uploaded: "Uploaded and pushed: {head}",
  uploadedNoChanges: "Remote already matches; nothing to commit",
  previewAgain: "Preview again",
  previewFailed: "Preview failed",
  passphraseNeededUpload: "Secret content needs a passphrase to encrypt and upload; you may upload without one, but local secrets are skipped and existing remote encrypted secrets are preserved.",
  buildTitle: "Build scripts need approval",
  buildWarning: "The following dependencies contain install/build scripts. The plugin manager requires your explicit approval before running them; this plugin never auto-approves.",
  approveAndContinue: "Approve & continue",
  reject: "Cancel",
  confirmRemoveTitle: "Uninstall plugin",
  confirmRemoveMessage: "Uninstall local plugin {name}? By default only the plugin package is removed; the local data directory is kept and the remote snapshot is unchanged.",
  confirmRemoveDeleteData: "Also delete this plugin's local data directory (irreversible)",
  confirmRemoveDeleteDataHint: "The data directory may contain plugin config, credentials or session data; once deleted it cannot be recovered unless backed up in the remote snapshot.",
  confirmInstallTitle: "Install plugin",
  confirmInstallMessage: "Install plugin {name} (remote version {version})? This runs pnpm in the current profile through the DSH plugin manager and may take from tens of seconds to a few minutes.",
  confirmUpgradeTitle: "Upgrade plugin",
  confirmUpgradeMessage: "Upgrade plugin {name}? ({from} → {to}) This runs pnpm through the DSH plugin manager and may take from tens of seconds to a few minutes; affected plugins may hot-reload.",
  installingTitle: "Installing plugin",
  upgradingTitle: "Upgrading plugin",
  installFailedTitle: "Install failed",
  upgradeFailedTitle: "Upgrade failed",
  executionDetails: "Execution details",
  executedCommands: "Executed commands",
  commandOutput: "Command output",
  logPath: "Log file",
  exitCode: "Exit code",
  timedOut: "Timed out",
  installingMessage: "Installing {name}…",
  upgradingMessage: "Upgrading {name}…",
  actionWaitHint: "Running pnpm through the DSH plugin manager. This may take from 10 seconds to a few minutes; do not click again or close DSH meanwhile.",
  cancelInstall: "Cancel install",
  cancellingInstall: "Cancelling…",
  cancelNotRunning: "The install already ended; nothing to cancel.",
  cancelTooLate: "The install is already being applied and cannot be cancelled.",
  cancelPending: "Cancel was requested but the plugin manager has not responded yet. Wait for the operation to finish or time out. Fully quit and restart DSH if it remains stuck.",
  cancelAccepted: "Cancel accepted; stopping the install…",
  actionDone: "Done",
  restartRequired: "Restart DSH to apply this change",
  operationResult: "Last operation",
  dismiss: "Dismiss",
  details: "Details",
  warnings: "Warnings",
  errorGeneric: "Request failed",
  copy: "Copy",
  error: "Error",
  ok: "OK",
  passphraseRequired: "Passphrase required",
  "err.busy": "Another sync operation is running; try again shortly.",
  "err.plugin-action-pending": "The previous plugin-manager action has not finished. New installs, upgrades, and removals are blocked to avoid file conflicts. Wait for it to finish, or fully quit and restart DSH.",
  "err.invalid-settings": "Invalid settings; check Git URL, branch, subdir and paths.",
  "err.preview-stale": "Local content or upload options changed. Preview again before uploading.",
  "err.remote-changed": "Remote branch changed; refresh and preview again.",
  "err.conflict": "Conflict exists; choose an explicit resolution.",
  "err.version-conflict": "Plugin versions differ; resolve the version conflict first.",
  "err.passphrase-required": "A passphrase is required.",
  "err.bad-passphrase": "Wrong passphrase or corrupted encrypted data.",
  "err.conflict-unresolved": "Some conflicting files have no choice yet.",
  "err.apply-partial": "Some config entries failed; baseline was not updated.",
  "err.plugin-not-installed": "Plugin is not installed locally.",
  "err.config-editor-unavailable": "Config editor is unavailable.",
  "err.plugin-manager-unavailable": "Plugin manager is unavailable.",
  "err.auth-failed": "SSH authentication failed; check your key and repository access.",
  "err.network": "Network connection failed; check network and SSH settings.",
  "err.timeout": "Git operation timed out.",
  "err.not-found": "Remote repository or endpoint not found.",
  "err.git-missing": "git executable not found.",
  "err.no-remote-config": "Remote has no config for this plugin.",
  "err.unsyncable": "Config contains non-serializable values (e.g. !!js) and cannot be synced.",
  "err.not-upgradable": "Cannot upgrade: remote version is not a newer SemVer.",
  "err.manual-update-required": "This Git plugin must be updated manually in the plugin manager.",
  "err.expect": "Operation did not succeed; see details.",
  "err.unsafe-path": "Unsafe path rejected.",
  "err.merge-not-allowed": "This file cannot be merged.",
  "err.invalid-merge": "Merged content is invalid.",
  "err.forbidden-origin": "Cross-site request rejected.",
  "err.invalid-json": "Malformed request.",
  "err.body-too-large": "Request body too large.",
  "err.settings-unavailable": "Cannot save settings (config editor unavailable).",
  "err.install-failed": "Install failed.",
  "err.upgrade-failed": "Upgrade failed.",
  "err.cancelled": "Operation cancelled.",
  "err.cancel-failed": "Failed to cancel install; try again later or restart DSH.",
  "err.action-timeout": "The operation did not return within 5 minutes. New plugin-manager actions are temporarily blocked to avoid overlapping with a task that may still be running. Fully quit and restart DSH if the task does not finish.",
  "err.remove-failed": "Uninstall failed.",
  "err.enable-failed": "Enable/disable failed.",
  "err.corrupt-remote": "Remote snapshot is corrupted; pull again.",
  "err.missing-remote-file": "Remote file content is missing; pull again.",
  "err.no-version-conflict": "Local and remote versions match; no version conflict.",
  "err.not-installed": "Plugin is not installed locally.",
  "err.already-installed": 'Plugin is already installed locally; click "Refresh" to update the status.',
  "err.plugin-state-inconsistent": 'The local profile lists this plugin as a dependency, but its package is missing or not fully loaded (usually because a previous install/uninstall was interrupted before rollback finished). Fully quit DSH and reopen it, or run "dsh plugin install" to repair the profile, then retry.',
  "err.not-in-remote": "Plugin is not in the remote snapshot.",
  "err.not-removable": "Plugin cannot be uninstalled.",
  "err.unknown-plugin": "Plugin record not found.",
  "err.remote-not-loaded": "Remote data has not been pulled yet; pull remote first.",
  colPlugin: "Plugin",
  colVersionState: "Version & state",
  colConfig: "Config",
  colData: "Data",
  colActions: "Actions",
  lineDiffTitle: "Line diff",
  fileTooLargeNote: "File is large; the full text diff is omitted and only metadata is shown.",
  backupDirNote: "Backup directory: {path}",
  secretSyncDisabledNote: "Encrypted secret sync is disabled; remote encrypted secret files cannot be applied until it is enabled in Settings.",
  noPlugins: "No plugins to show.",
  encryptedLabel: "encrypted",
  binaryLabel: "binary",
  textLabel: "text",
  "err.cache-dir-invalid": "Cache directory is unusable (non-empty non-repository directory, or cannot be cleaned/is in use). Fully quit DSH or delete the cache directory manually, then retry. Use “Open cache directory” in Settings to locate it.",
  "err.open-cache-dir-failed": "Could not open the cache directory; open it manually to delete it.",
  "err.git-error": "Git command failed; see details.",
  "err.internal-error": "Internal error.",
  "err.invalid-body": "Failed to read the request body.",
  "err.invalid-context": "Missing DSH profile context.",
  "err.invalid-decision": "Unknown decision.",
  "err.invalid-git-url": "Invalid Git URL: only git@host:path or ssh:// forms are accepted.",
  "err.invalid-request": "Invalid request parameters.",
  "err.invalid-spec": "Invalid plugin install spec.",
  "err.method-not-allowed": "Only POST requests are supported.",
  "err.remote-file-missing": "Remote file content is missing; pull remote again.",
  "err.secret-sync-disabled": "Encrypted secret sync is disabled; remote encrypted secret content cannot be applied.",
  "err.service-unavailable": "Sync service is not ready yet; try again shortly.",
  "err.unknown-action": "Unknown action.",
  "err.apply-config-failed": "Some config entries failed; baseline was not updated.",
  "err.local-changed": "The local settings file changed after comparison; refresh status and try again.",
  "err.corrupt-local": "The local settings file could not be parsed; write aborted.",
  "err.unknown-setting-source": "Unknown setting source.",
  "err.unsupported-setting-source": "This setting source type is not supported yet.",
  settingsSectionTitle: "DSH Settings",
  settingsSectionHelp: "Sync DSH built-in and storage-domain settings separately from the plugin list above. Unchecked by default; only checked items participate in apply and conflict counts.",
  settingsBuiltinTitle: "DSH built-in settings",
  settingsBuiltinHelp: "Sync profile overrides of official DSH plugins (default model, providers, theme, chat preferences, plugin market index, etc.). Account, onboarding, auth, telemetry, updater and remote-connection rows are excluded automatically.",
  settingsSourceAcpLabel: "ACP Agents settings",
  settingsSourceAcpHelp: "Sync tables.settings.overrides in ~/.dsh/storages/acp_settings.json: ACP agent profiles, customProfiles, enabled state, env/headers, etc. Requires a DSH restart after writing.",
  restartRequiredBadge: "Restart required",
  restartRequiredNotice: "Writing this setting takes effect only after fully quitting and reopening DSH. Before restarting, do not save in the corresponding plugin settings page, or stale in-memory values may overwrite the file.",
  restartRequiredToast: "Settings written; fully quit and reopen DSH to take effect",
  colSetting: "Setting",
  settingChanges: "Setting changes",
  "entryDesc.generic": "Profile override for an official DSH plugin.",
  "entryDesc.builtinHelp": "This entry comes from an official DSH plugin; fields below compare local vs remote effective overrides.",
  "entryDesc.agent-default-model": "Default model and provider used by agents",
  "entryDesc.llm-pi-ai": "LLM provider list, models and endpoints",
  "entryDesc.ui-chat": "Chat display details, verbose mode and performance info",
  "entryDesc.ui-theme": "UI theme preference",
  "entryDesc.plugin-market": "Plugin market index URLs and source configuration",
  "entryDesc.agent-preset-registry": "Default agent preset registry",
  "entryDesc.subagent-model-selection-settings": "Subagent selectable model whitelist and enabled state",
  "entryDesc.agent-team": "Agent Team multi-agent configuration",
  "entryDesc.ui-settings": "Enabled state of settings page tabs",
  "entryDesc.storageOverrides": "ACP Agents override settings: profiles/customProfiles, enabled state, env/headers, etc.",
  remoteDeletedBannerSetting: "Remote has no settings for this item while local still has settings: keep local settings, or remove local settings to restore defaults.",
  remoteMissingHintSetting: "Remote has no settings for this item. “Keep all local” keeps local settings and aligns the baseline with the current remote state; “Remove local settings” restores defaults.",
  removeLocalSetting: "Remove local settings"
};
var DICTS = { zh, en };
function resolveLang(active) {
  const s = String(active || "").toLowerCase();
  if (s.startsWith("en")) return "en";
  if (s.startsWith("zh")) return "zh";
  return "zh";
}
function translate(lang, key, params) {
  const dict = DICTS[lang] || DICTS.zh;
  let text = dict[key];
  if (text === void 0) text = DICTS.zh[key] ?? DICTS.en[key] ?? key;
  if (params && typeof text === "string") {
    for (const [k, v] of Object.entries(params)) {
      text = text.split(`{${k}}`).join(String(v));
    }
  }
  return text;
}

// src/client/helpers.js
function shortHead(h) {
  if (typeof h !== "string" || h === "") return "—";
  return h.length > 7 ? h.slice(0, 7) : h;
}
function settingEntryDescription(t, rowId, sourceKind) {
  if (sourceKind === "storage") return t("entryDesc.storageOverrides");
  const key = `entryDesc.${rowId}`;
  const text = t(key);
  return text && text !== key ? text : t("entryDesc.generic");
}
function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  try {
    return d.toLocaleString();
  } catch {
    return d.toISOString();
  }
}
function errorText(t, err) {
  const tr = typeof t === "function" ? t : (key) => key;
  if (!err) return tr("errorGeneric");
  const code = typeof err.code === "string" ? err.code : "";
  if (code) {
    const key = `err.${code}`;
    const known = Object.prototype.hasOwnProperty.call(DICTS.zh, key) || Object.prototype.hasOwnProperty.call(DICTS.en, key);
    if (known) {
      const text = tr(key);
      if (typeof text === "string" && text !== key && text !== "") return text;
    }
  }
  const message = typeof err.message === "string" && err.message !== "" ? err.message : "";
  if (message) return message;
  return tr("errorGeneric");
}
function utf8ToBase64(text) {
  const str = String(text ?? "");
  if (typeof TextEncoder !== "undefined" && typeof btoa === "function") {
    const bytes = new TextEncoder().encode(str);
    let binary2 = "";
    const chunk = 32768;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary2 += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary2);
  }
  return Buffer.from(str, "utf8").toString("base64");
}
function toneForConfigState(state) {
  switch (state) {
    case "equal":
      return "ok";
    case "remote-changed":
      return "info";
    case "local-changed":
      return "warn";
    case "conflict":
    case "version-conflict":
      return "danger";
    case "unsyncable":
    case "missing-local-plugin":
      return "muted";
    default:
      return "muted";
  }
}
function toneForDataState(state) {
  switch (state) {
    case "equal":
      return "ok";
    case "remote-changed":
      return "info";
    case "local-changed":
    case "diverged":
      return "warn";
    case "conflict":
      return "danger";
    case "needs-passphrase":
      return "warn";
    default:
      return "muted";
  }
}

// src/client/t-context.js
var import_react = require("react");
var TCtx = (0, import_react.createContext)(null);
function useT() {
  const t = (0, import_react.useContext)(TCtx);
  return typeof t === "function" ? t : (key) => key;
}

// src/client/components/PluginRow.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var CONFIG_LABEL = {
  none: "stateConfigNone",
  equal: "stateConfigEqual",
  "remote-changed": "stateConfigRemoteChanged",
  "local-changed": "stateConfigLocalChanged",
  conflict: "stateConfigConflict",
  "version-conflict": "stateConfigVersionConflict",
  unsyncable: "stateConfigUnsyncable",
  "missing-local-plugin": "stateConfigMissingLocal"
};
var DATA_LABEL = {
  none: "stateDataNone",
  equal: "stateDataEqual",
  "remote-changed": "stateDataRemoteChanged",
  "local-changed": "stateDataLocalChanged",
  diverged: "stateDataDiverged",
  conflict: "stateDataConflict",
  "needs-passphrase": "stateDataNeedsPassphrase"
};
function versionText(v, t) {
  return typeof v === "string" && v !== "" ? v : t("versionUnknown");
}
function stateBadge({ state, labelKey, tone, canOpen, onOpen, busy, title, sub }) {
  const badgeClass = `dsh-sync-badge is-${tone}`;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-sync-cell dsh-sync-state-cell", children: [
    canOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        type: "button",
        className: `${badgeClass} dsh-sync-badge-btn`,
        onClick: onOpen,
        disabled: busy,
        title,
        children: labelKey
      }
    ) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: badgeClass, children: labelKey }),
    sub ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-sync-sub", children: sub }) : null
  ] });
}
function PluginRow({ row, sel, onToggle, busy, onAction, onOpenDiff, onRemoveRequest, remoteLoaded = true }) {
  const t = useT();
  const isLocalPath = !!row.localPathOnly;
  const local = row.local || null;
  const remote = row.remote || null;
  const cfg = row.config || { state: "none" };
  const data = row.data || { state: "none" };
  const cfgKey = t(CONFIG_LABEL[cfg.state] || "stateConfigNone");
  const dataKey = t(DATA_LABEL[data.state] || "stateDataNone");
  const both = !!local && !!remote && !isLocalPath;
  const checkboxEnabled = remoteLoaded && !isLocalPath && (!!local || !!remote);
  const canOpenCfg = !isLocalPath && !!remote && cfg.state !== "none";
  const canOpenData = !isLocalPath && !!remote && data.state !== "none";
  const checkedConfig = !!(sel && sel.config);
  const checkedData = !!(sel && sel.data);
  const cfgConflictShown = !!cfg.conflict && checkedConfig;
  const dataConflictShown = !!data.conflict && checkedData;
  const cfgLabel = cfg.conflict && !checkedConfig ? t("stateUncheckedDiff") : cfgKey;
  const dataLabel = data.conflict && !checkedData ? t("stateUncheckedDiff") : dataKey;
  const cfgTone = isLocalPath ? "muted" : cfg.conflict && !checkedConfig ? "muted" : toneForConfigState(cfg.state);
  const dataTone = isLocalPath ? "muted" : data.conflict && !checkedData ? "muted" : toneForDataState(data.state);
  const versionBadges = [];
  if (isLocalPath) versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-neutral", children: t("badgeLocalOnly") }, "lp"));
  if (!isLocalPath && !local && remote) versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-info", children: t("badgeRemoteOnly") }, "ro"));
  if (!isLocalPath && local && !remote) versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-neutral", children: t("badgeLocalOnlyNoRemote") }, "lo"));
  if (both) versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-ok", children: t("badgeInstalled") }, "in"));
  if (row.versionCompare === "remote-newer") versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-info", children: t("upgrade") }, "up"));
  if (row.versionCompare === "local-newer") versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-warn", children: "local > remote" }, "ln"));
  if (row.versionCompare === "incomparable") versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-muted", children: "≠ semver" }, "ic"));
  if (row.enabledMismatch) versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-warn", children: t("sumEnabledMismatch") }, "em"));
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { className: isLocalPath ? "is-local-path" : void 0, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { "data-label": t("colPlugin"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-sync-cell", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-sync-plugin-name", title: row.name, children: row.name }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-sync-meta-line dsh-sync-version-line", children: [
        local ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsh-sync-version", children: [
          t("localVersion"),
          " ",
          versionText(local.version, t)
        ] }) : null,
        local && remote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-arrow", children: "→" }) : null,
        remote ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsh-sync-version", children: [
          t("remoteVersion"),
          " ",
          versionText(remote.version, t)
        ] }) : null,
        local && !isLocalPath && !local.enabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-muted", children: t("disabled") }) : null
      ] }),
      versionBadges.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-sync-meta-line", children: versionBadges }) : null
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { "data-label": t("colConfig"), children: stateBadge({
      state: cfg.state,
      labelKey: cfgLabel,
      tone: cfgTone,
      canOpen: canOpenCfg,
      onOpen: () => onOpenDiff(row.name, "config"),
      busy,
      title: t("viewConfigDiff"),
      sub: cfg.unsyncable ? t("stateConfigUnsyncable") : null
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { "data-label": t("colData"), children: stateBadge({
      state: data.state,
      labelKey: dataLabel,
      tone: dataTone,
      canOpen: canOpenData,
      onOpen: () => onOpenDiff(row.name, "data"),
      busy,
      title: t("viewDataDiff"),
      sub: data.secretsOmitted > 0 ? t("dataSecretsOmitted", { count: data.secretsOmitted }) : null
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { "data-label": t("colActions"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-sync-cell dsh-sync-row-actions", children: [
      row.actions && row.actions.install ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary is-small", onClick: () => onAction("install", row.name), disabled: busy, children: t("install") }) : null,
      row.actions && row.actions.upgrade ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary is-small", onClick: () => onAction("upgrade", row.name), disabled: busy, children: t("upgrade") }) : null,
      row.actions && row.actions.setEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-sync-btn is-small",
          onClick: () => onAction("set-enabled", row.name),
          disabled: busy,
          title: remote && remote.enabled ? t("alignEnable") : t("alignDisable"),
          children: remote && remote.enabled ? t("enabled") : t("disabled")
        }
      ) : null,
      row.actions && row.actions.remove ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-sync-btn is-danger is-small", onClick: () => onRemoveRequest(row.name), disabled: busy, children: t("remove") }) : null,
      cfgConflictShown || dataConflictShown ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-sync-btn is-danger is-small",
          onClick: () => onOpenDiff(row.name, cfgConflictShown ? "config" : "data"),
          disabled: busy,
          children: cfgConflictShown && cfg.state === "version-conflict" ? t("resolveVersion") : t("resolveConflict")
        }
      ) : null
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { "data-label": t("colSync"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-sync-cell dsh-sync-checks", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: `dsh-sync-check${checkboxEnabled ? "" : " is-disabled"}`, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            type: "checkbox",
            checked: checkboxEnabled && checkedConfig,
            disabled: !checkboxEnabled || busy,
            onChange: (e) => onToggle(row.name, "config", e.target.checked),
            "aria-label": `${t("colSyncConfig")} ${row.name}`
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("colConfig") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: `dsh-sync-check${checkboxEnabled ? "" : " is-disabled"}`, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            type: "checkbox",
            checked: checkboxEnabled && checkedData,
            disabled: !checkboxEnabled || busy,
            onChange: (e) => onToggle(row.name, "data", e.target.checked),
            "aria-label": `${t("colSyncData")} ${row.name}`
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("colData") })
      ] })
    ] }) })
  ] });
}

// src/client/components/HelpTip.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function HelpTip({ text, label = "?" }) {
  if (!text) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-sync-help", title: text, "aria-label": text, role: "img", children: label });
}

// src/client/components/SettingRow.jsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var CONFIG_LABEL2 = {
  none: "stateConfigNone",
  equal: "stateConfigEqual",
  "remote-changed": "stateConfigRemoteChanged",
  "local-changed": "stateConfigLocalChanged",
  conflict: "stateConfigConflict",
  unsyncable: "stateConfigUnsyncable"
};
function SettingRow({ source, sel, onToggle, busy, onOpenDiff, remoteLoaded = true }) {
  const t = useT();
  const cfg = source.config || { state: "none" };
  const checked = !!(sel && sel.config);
  const hasAny = cfg.state !== "none";
  const checkboxEnabled = remoteLoaded && hasAny;
  const conflictShown = !!cfg.conflict && checked;
  const labelKey = cfg.conflict && !checked ? "stateUncheckedDiff" : CONFIG_LABEL2[cfg.state] || "stateConfigNone";
  const tone = cfg.conflict && !checked ? "muted" : toneForConfigState(cfg.state);
  const title = source.labelKey ? t(source.labelKey) : source.id;
  const help = source.helpKey ? t(source.helpKey) : source.id;
  const canOpen = hasAny;
  const badgeClass = `dsh-sync-badge is-${tone}`;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("tr", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("td", { "data-label": t("colSetting"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-sync-cell", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-sync-plugin-name", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: title }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(HelpTip, { text: help })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-sync-meta-line", children: [
        source.owner ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-sync-version", children: source.owner }) : null,
        source.requiresRestart ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-sync-badge is-warn", title: t("restartRequiredNotice"), children: t("restartRequiredBadge") }) : null
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("td", { "data-label": t("colConfig"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-sync-cell dsh-sync-state-cell", children: [
      canOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          className: `${badgeClass} dsh-sync-badge-btn`,
          onClick: () => onOpenDiff(source.id),
          disabled: busy,
          title: t("viewConfigDiff"),
          children: t(labelKey)
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: badgeClass, children: t(labelKey) }),
      cfg.unsyncable ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-sync-sub", children: t("stateConfigUnsyncable") }) : null
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("td", { "data-label": t("colData"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-sync-cell dsh-sync-state-cell", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-sync-badge is-muted", children: "—" }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("td", { "data-label": t("colActions"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-sync-cell dsh-sync-row-actions", children: conflictShown ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "button",
      {
        type: "button",
        className: "dsh-sync-btn is-danger is-small",
        onClick: () => onOpenDiff(source.id),
        disabled: busy,
        children: t("resolveConflict")
      }
    ) : null }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("td", { "data-label": t("colSync"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-sync-cell dsh-sync-checks", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: `dsh-sync-check${checkboxEnabled ? "" : " is-disabled"}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "input",
        {
          type: "checkbox",
          checked: checkboxEnabled && checked,
          disabled: !checkboxEnabled || busy,
          onChange: (e) => onToggle(source.key, "config", e.target.checked),
          "aria-label": `${t("colSyncConfig")} ${title}`
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("colConfig") })
    ] }) }) })
  ] });
}

// src/client/components/DiffModal.jsx
var import_react5 = require("react");

// src/client/components/Modal.jsx
var import_react2 = require("react");
var import_jsx_runtime4 = require("react/jsx-runtime");
function Modal({ title, subtitle, onClose, wide = false, children, footer, busy = false }) {
  const t = useT();
  const closeRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    const prev = typeof document !== "undefined" ? document.activeElement : null;
    try {
      closeRef.current?.focus?.();
    } catch {
    }
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) {
        e.stopPropagation();
        try {
          onClose?.();
        } catch {
        }
      }
    };
    try {
      document.addEventListener("keydown", onKey, true);
    } catch {
    }
    return () => {
      try {
        document.removeEventListener("keydown", onKey, true);
      } catch {
      }
      try {
        if (prev && typeof prev.focus === "function") prev.focus();
      } catch {
      }
    };
  }, [busy, onClose]);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
    "div",
    {
      className: "dsh-sync-modal-backdrop",
      onMouseDown: (e) => {
        if (e.target === e.currentTarget && !busy) onClose?.();
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "div",
        {
          className: `dsh-sync-modal${wide ? " is-wide" : ""}`,
          role: "dialog",
          "aria-modal": "true",
          "aria-label": typeof title === "string" ? title : void 0,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-sync-modal-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { minWidth: 0 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h3", { className: "dsh-sync-modal-title", children: title }),
                subtitle ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "dsh-sync-modal-sub", children: subtitle }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { ref: closeRef, type: "button", className: "dsh-sync-btn is-ghost is-icon", "aria-label": t("close"), title: t("close"), onClick: onClose, disabled: busy, children: "✕" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-sync-modal-body", children }),
            footer ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-sync-modal-foot", children: footer }) : null
          ]
        }
      )
    }
  );
}

// src/client/components/DataDiff.jsx
var import_react3 = require("react");
var import_jsx_runtime5 = require("react/jsx-runtime");
var STATUS_LABEL = {
  equal: "dataFileEqual",
  "remote-only": "dataFileRemoteOnly",
  "local-only": "dataFileLocalOnly",
  "remote-changed": "dataFileRemoteChanged",
  "local-changed": "dataFileLocalChanged",
  conflict: "dataFileConflict",
  "remote-encrypted-locked": "dataFileLocked",
  "local-secret-omitted": "dataFileSecretOmitted"
};
var STATUS_TONE = {
  equal: "ok",
  "remote-only": "info",
  "remote-changed": "info",
  "local-only": "warn",
  "local-changed": "warn",
  "local-secret-omitted": "warn",
  conflict: "danger",
  "remote-encrypted-locked": "warn"
};
function defaultChoice(file) {
  if (file.status === "conflict" || file.status === "remote-encrypted-locked") return "";
  if (file.status === "remote-only" || file.status === "remote-changed") return "remote";
  return "local";
}
function fmtSize(n) {
  const num = Number(n) || 0;
  if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(1)} MiB`;
  if (num >= 1024) return `${(num / 1024).toFixed(1)} KiB`;
  return `${num} B`;
}
function DataDiff({ data, passphrase, syncSecrets, busy, onSubmit }) {
  const t = useT();
  const files = (0, import_react3.useMemo)(() => Array.isArray(data?.files) ? data.files : [], [data]);
  const signature = (0, import_react3.useMemo)(
    () => JSON.stringify(files.map((f) => [f.path, f.status, !!f.locked, !!f.canMerge, f.remoteMeta?.sha256 ?? null])),
    [files]
  );
  const buildInitial = () => {
    const map2 = {};
    for (const f of files) map2[f.path] = defaultChoice(f);
    return map2;
  };
  const [choices, setChoices] = (0, import_react3.useState)(buildInitial);
  const [texts, setTexts] = (0, import_react3.useState)({});
  (0, import_react3.useEffect)(() => {
    setChoices(buildInitial());
    setTexts({});
  }, [signature]);
  const choose = (file, choice) => {
    setChoices((prev) => ({ ...prev, [file.path]: choice }));
    if (choice === "merged") {
      setTexts((prev) => Object.prototype.hasOwnProperty.call(prev, file.path) ? prev : { ...prev, [file.path]: file.textRemote ?? file.textLocal ?? "" });
    }
  };
  const loadText = (path, text) => setTexts((prev) => ({ ...prev, [path]: text ?? "" }));
  const anyLocked = files.some((f) => f.locked);
  const lockUnresolved = files.filter((f) => f.locked && choices[f.path] === "remote" && syncSecrets && !passphrase);
  const lockedBlocked = files.filter((f) => f.locked && choices[f.path] === "remote" && !syncSecrets);
  const missingChoice = files.filter((f) => !choices[f.path]);
  const unresolved = missingChoice.length + lockUnresolved.length + lockedBlocked.length;
  const fpMatch = data?.secretsFingerprintMatchesBase === true ? t("cipherSameAsBase") : data?.secretsFingerprintMatchesBase === false ? t("cipherDiffersFromBase") : t("cipherNoBase");
  const setAll = (choice) => {
    const next = {};
    for (const f of files) {
      if (choice === "remote" && f.locked && !syncSecrets) next[f.path] = "";
      else next[f.path] = choice;
    }
    setChoices(next);
  };
  const apply2 = () => {
    if (busy || files.length === 0 || unresolved > 0) return;
    const payload = {};
    for (const f of files) {
      const choice = choices[f.path];
      if (!choice) continue;
      if (choice === "merged") {
        payload[f.path] = { choice: "merged", contentBase64: utf8ToBase64(texts[f.path] ?? "") };
      } else {
        payload[f.path] = { choice };
      }
    }
    const conflictish = data?.state === "conflict" || files.some((f) => f.status === "conflict" || f.status === "remote-encrypted-locked");
    onSubmit(conflictish ? "resolve-data" : "apply-data", payload);
  };
  if (files.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "dsh-sync-notice", children: t("dataEmpty") });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: [
    data?.passphraseError === "bad-passphrase" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "dsh-sync-notice is-warn", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { children: t("badPassphraseDataNote") }) }) : anyLocked ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "dsh-sync-notice is-warn", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { children: t("lockedNote") }),
      !syncSecrets ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { marginTop: 4 }, children: t("secretSyncDisabledNote") }) : null
    ] }) }) : null,
    data?.remoteSecretsEncrypted && data?.remoteSecretsFingerprint ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "dsh-sync-notice", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
      t("cipherFingerprintNote", { fp: data.remoteSecretsFingerprint }),
      " · ",
      fpMatch,
      data?.baseSecretsFingerprint ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "dsh-sync-sub", children: [
        " (",
        t("baseValue"),
        ": ",
        data.baseSecretsFingerprint,
        ")"
      ] }) : null
    ] }) }) : null,
    data?.secretsOmitted > 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "dsh-sync-notice", children: t("dataSecretsOmitted", { count: data.secretsOmitted }) }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: files.map((f) => {
      const choice = choices[f.path] || "";
      const lm = f.localMeta;
      const rm = f.remoteMeta;
      const canMerge = !!f.canMerge && f.status !== "equal" && !f.secret && !f.binary;
      return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dsh-sync-file", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dsh-sync-file-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "dsh-sync-file-path", children: f.path }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: `dsh-sync-badge is-${STATUS_TONE[f.status] || "muted"}`, children: t(STATUS_LABEL[f.status] || f.status) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "dsh-sync-sub", children: [
            lm ? `${t("localVersion")} ${fmtSize(lm.size)}${lm.secret ? ` · ${t("secretHidden")}` : ""}` : t("missing"),
            " · ",
            rm ? `${t("remoteVersion")} ${fmtSize(rm.size)}${rm.encrypted ? ` · ${t("encryptedLabel")}` : ""}${rm.locked ? " 🔒" : ""}` : t("missing")
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dsh-sync-file-body", children: [
          f.secret ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "dsh-sync-hint", children: t("secretFileNote") }) : null,
          !f.secret && f.binary && f.status !== "equal" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "dsh-sync-hint", children: t("binaryNoMerge") }) : null,
          f.large ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "dsh-sync-hint", children: t("fileTooLargeNote") }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dsh-sync-choice-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dsh-sync-seg", role: "group", "aria-label": `${f.path} choice`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "button",
                {
                  type: "button",
                  className: choice === "local" ? "is-active" : "",
                  "aria-pressed": choice === "local",
                  onClick: () => choose(f, "local"),
                  disabled: busy,
                  children: t("chooseLocal")
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "button",
                {
                  type: "button",
                  className: choice === "remote" ? "is-active" : "",
                  "aria-pressed": choice === "remote",
                  onClick: () => choose(f, "remote"),
                  disabled: busy || f.locked && !syncSecrets,
                  title: f.locked && !syncSecrets ? t("secretSyncDisabledNote") : void 0,
                  children: t("chooseRemote")
                }
              )
            ] }),
            canMerge ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "button",
              {
                type: "button",
                className: `dsh-sync-btn is-small${choice === "merged" ? " is-primary" : ""}`,
                onClick: () => choose(f, "merged"),
                disabled: busy,
                "aria-pressed": choice === "merged",
                children: t("mergeEdit")
              }
            ) : null,
            !choice ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "dsh-sync-hint", style: { color: "var(--dsh-sync-warn)" }, children: t("fileConflictUnresolved") }) : null
          ] }),
          choice === "merged" && canMerge ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dsh-sync-merge-editor", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dsh-sync-choice-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: () => loadText(f.path, f.textLocal ?? ""), disabled: busy, children: t("loadLocal") }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: () => loadText(f.path, f.textRemote ?? ""), disabled: busy, children: t("loadRemote") }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "dsh-sync-hint", children: t("mergedContent") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "textarea",
              {
                className: "dsh-sync-textarea",
                "aria-label": `${t("mergedContent")}: ${f.path}`,
                value: texts[f.path] ?? "",
                onChange: (e) => loadText(f.path, e.target.value),
                spellCheck: false,
                rows: 10,
                disabled: busy
              }
            )
          ] }) : null,
          !f.secret && Array.isArray(f.lineDiff) && f.lineDiff.length > 0 && f.status !== "equal" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("details", { className: "dsh-sync-diff-toggle", open: f.status === "conflict" || f.status === "remote-changed" || f.status === "remote-only", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("summary", { children: t("lineDiffTitle") }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "dsh-sync-line-diff", style: { marginTop: 6 }, role: "group", "aria-label": `${t("lineDiffTitle")}: ${f.path}`, children: f.lineDiff.map((ln, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: `dsh-sync-line${ln.t === "+" ? " is-add" : ln.t === "-" ? " is-del" : ""}`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ln", children: ln.a ?? "" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ln", children: ln.b ?? "" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "sign", children: ln.t === " " ? " " : ln.t }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: ln.text })
            ] }, i)) })
          ] }) : null
        ] })
      ] }, f.path);
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dsh-sync-bottom-actions", style: { justifyContent: "flex-end", paddingTop: 4 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => setAll("local"), disabled: busy, children: t("useLocalAllData") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => setAll("remote"), disabled: busy, children: t("useRemoteAllData") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: apply2, disabled: busy || unresolved > 0, children: t("applySelectedFiles") })
    ] }),
    unresolved > 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "dsh-sync-hint", style: { color: "var(--dsh-sync-warn)", textAlign: "right" }, children: missingChoice.length > 0 ? t("fileConflictUnresolved") : t("passphraseRequired") }) : null
  ] });
}

// lib/config-merge.js
var marker = (v) => v?.$dshSyncSecret === true && Object.keys(v).length === 1;
var mapping = (v) => v !== null && typeof v === "object" && !Array.isArray(v) && !marker(v);
var child = (v, key) => v && Object.hasOwn(v, key) ? v[key] : void 0;
function dropsSecret(base, next) {
  if (marker(base)) return !marker(next);
  return base && typeof base === "object" && Object.keys(base).some((k) => dropsSecret(base[k], child(next, k)));
}
function equal(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]));
}
function mergeConfigEntry(entry, choices = {}) {
  const conflicts = [];
  const secretChanges = /* @__PURE__ */ new Set();
  for (const diff of entry.diffs) {
    if (!diff.secret) continue;
    let path = diff.path;
    while (true) {
      secretChanges.add(path);
      if (!path) break;
      path = path.slice(0, path.lastIndexOf("/"));
    }
  }
  function visit3(local, remote, base, path, key) {
    const node = { key, path, local, remote };
    if (mapping(local) && mapping(remote) && (base === void 0 || mapping(base))) {
      const keys = [.../* @__PURE__ */ new Set([...Object.keys(local), ...Object.keys(remote)])].sort();
      node.children = keys.map((k) => visit3(
        child(local, k),
        child(remote, k),
        child(base, k),
        path + "/" + k.replace(/~/g, "~0").replace(/\//g, "~1"),
        k
      ));
      node.result = Object.fromEntries(node.children.filter((c) => c.result !== void 0).map((c) => [c.key, c.result]));
      return node;
    }
    node.remoteBlocked = entry.blockedArrays?.some((p) => p === path || p.startsWith(path + "/")) ?? false;
    node.secret = secretChanges.has(path);
    if (!node.secret && equal(local, remote)) {
      node.result = local;
      return node;
    }
    if (entry.baselineKnown && !node.secret && !(path === "" && entry.confirmDeletion)) {
      if (!node.remoteBlocked && equal(base, local) && !dropsSecret(base, remote)) node.side = "remote";
      else if (equal(base, remote) && !dropsSecret(base, local)) node.side = "local";
    }
    if (!node.side) {
      node.conflict = true;
      const choice = child(choices, path);
      if (choice === "local" || choice === "remote" && !node.remoteBlocked) node.side = choice;
      conflicts.push(node);
    }
    node.result = node.side ? node[node.side] : void 0;
    return node;
  }
  const root = visit3(
    entry.localPresent ? entry.localEffective : void 0,
    entry.remotePresent ? entry.remoteEffective : void 0,
    entry.baselineKnown && entry.basePresent ? entry.baseEffective : void 0,
    "",
    void 0
  );
  return { root, conflicts };
}

// src/client/components/ConfigMerge.jsx
var import_react4 = require("react");

// node_modules/yaml/browser/dist/nodes/identity.js
var ALIAS = Symbol.for("yaml.alias");
var DOC = Symbol.for("yaml.document");
var MAP = Symbol.for("yaml.map");
var PAIR = Symbol.for("yaml.pair");
var SCALAR = Symbol.for("yaml.scalar");
var SEQ = Symbol.for("yaml.seq");
var NODE_TYPE = Symbol.for("yaml.node.type");
var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
function isCollection(node) {
  if (node && typeof node === "object")
    switch (node[NODE_TYPE]) {
      case MAP:
      case SEQ:
        return true;
    }
  return false;
}
function isNode(node) {
  if (node && typeof node === "object")
    switch (node[NODE_TYPE]) {
      case ALIAS:
      case MAP:
      case SCALAR:
      case SEQ:
        return true;
    }
  return false;
}
var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;

// node_modules/yaml/browser/dist/visit.js
var BREAK = Symbol("break visit");
var SKIP = Symbol("skip children");
var REMOVE = Symbol("remove node");
function visit(node, visitor) {
  const visitor_ = initVisitor(visitor);
  if (isDocument(node)) {
    const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
    if (cd === REMOVE)
      node.contents = null;
  } else
    visit_(null, node, visitor_, Object.freeze([]));
}
visit.BREAK = BREAK;
visit.SKIP = SKIP;
visit.REMOVE = REMOVE;
function visit_(key, node, visitor, path) {
  const ctrl = callVisitor(key, node, visitor, path);
  if (isNode(ctrl) || isPair(ctrl)) {
    replaceNode(key, path, ctrl);
    return visit_(key, ctrl, visitor, path);
  }
  if (typeof ctrl !== "symbol") {
    if (isCollection(node)) {
      path = Object.freeze(path.concat(node));
      for (let i = 0; i < node.items.length; ++i) {
        const ci = visit_(i, node.items[i], visitor, path);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK)
          return BREAK;
        else if (ci === REMOVE) {
          node.items.splice(i, 1);
          i -= 1;
        }
      }
    } else if (isPair(node)) {
      path = Object.freeze(path.concat(node));
      const ck = visit_("key", node.key, visitor, path);
      if (ck === BREAK)
        return BREAK;
      else if (ck === REMOVE)
        node.key = null;
      const cv = visit_("value", node.value, visitor, path);
      if (cv === BREAK)
        return BREAK;
      else if (cv === REMOVE)
        node.value = null;
    }
  }
  return ctrl;
}
async function visitAsync(node, visitor) {
  const visitor_ = initVisitor(visitor);
  if (isDocument(node)) {
    const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
    if (cd === REMOVE)
      node.contents = null;
  } else
    await visitAsync_(null, node, visitor_, Object.freeze([]));
}
visitAsync.BREAK = BREAK;
visitAsync.SKIP = SKIP;
visitAsync.REMOVE = REMOVE;
async function visitAsync_(key, node, visitor, path) {
  const ctrl = await callVisitor(key, node, visitor, path);
  if (isNode(ctrl) || isPair(ctrl)) {
    replaceNode(key, path, ctrl);
    return visitAsync_(key, ctrl, visitor, path);
  }
  if (typeof ctrl !== "symbol") {
    if (isCollection(node)) {
      path = Object.freeze(path.concat(node));
      for (let i = 0; i < node.items.length; ++i) {
        const ci = await visitAsync_(i, node.items[i], visitor, path);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK)
          return BREAK;
        else if (ci === REMOVE) {
          node.items.splice(i, 1);
          i -= 1;
        }
      }
    } else if (isPair(node)) {
      path = Object.freeze(path.concat(node));
      const ck = await visitAsync_("key", node.key, visitor, path);
      if (ck === BREAK)
        return BREAK;
      else if (ck === REMOVE)
        node.key = null;
      const cv = await visitAsync_("value", node.value, visitor, path);
      if (cv === BREAK)
        return BREAK;
      else if (cv === REMOVE)
        node.value = null;
    }
  }
  return ctrl;
}
function initVisitor(visitor) {
  if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
    return Object.assign({
      Alias: visitor.Node,
      Map: visitor.Node,
      Scalar: visitor.Node,
      Seq: visitor.Node
    }, visitor.Value && {
      Map: visitor.Value,
      Scalar: visitor.Value,
      Seq: visitor.Value
    }, visitor.Collection && {
      Map: visitor.Collection,
      Seq: visitor.Collection
    }, visitor);
  }
  return visitor;
}
function callVisitor(key, node, visitor, path) {
  if (typeof visitor === "function")
    return visitor(key, node, path);
  if (isMap(node))
    return visitor.Map?.(key, node, path);
  if (isSeq(node))
    return visitor.Seq?.(key, node, path);
  if (isPair(node))
    return visitor.Pair?.(key, node, path);
  if (isScalar(node))
    return visitor.Scalar?.(key, node, path);
  if (isAlias(node))
    return visitor.Alias?.(key, node, path);
  return void 0;
}
function replaceNode(key, path, node) {
  const parent = path[path.length - 1];
  if (isCollection(parent)) {
    parent.items[key] = node;
  } else if (isPair(parent)) {
    if (key === "key")
      parent.key = node;
    else
      parent.value = node;
  } else if (isDocument(parent)) {
    parent.contents = node;
  } else {
    const pt = isAlias(parent) ? "alias" : "scalar";
    throw new Error(`Cannot replace node with ${pt} parent`);
  }
}

// node_modules/yaml/browser/dist/doc/directives.js
var escapeChars = {
  "!": "%21",
  ",": "%2C",
  "[": "%5B",
  "]": "%5D",
  "{": "%7B",
  "}": "%7D"
};
var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
var Directives = class _Directives {
  constructor(yaml, tags) {
    this.docStart = null;
    this.docEnd = false;
    this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
    this.tags = Object.assign({}, _Directives.defaultTags, tags);
  }
  clone() {
    const copy = new _Directives(this.yaml, this.tags);
    copy.docStart = this.docStart;
    return copy;
  }
  /**
   * During parsing, get a Directives instance for the current document and
   * update the stream state according to the current version's spec.
   */
  atDocument() {
    const res = new _Directives(this.yaml, this.tags);
    switch (this.yaml.version) {
      case "1.1":
        this.atNextDocument = true;
        break;
      case "1.2":
        this.atNextDocument = false;
        this.yaml = {
          explicit: _Directives.defaultYaml.explicit,
          version: "1.2"
        };
        this.tags = Object.assign({}, _Directives.defaultTags);
        break;
    }
    return res;
  }
  /**
   * @param onError - May be called even if the action was successful
   * @returns `true` on success
   */
  add(line, onError) {
    if (this.atNextDocument) {
      this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
      this.tags = Object.assign({}, _Directives.defaultTags);
      this.atNextDocument = false;
    }
    const parts = line.trim().split(/[ \t]+/);
    const name = parts.shift();
    switch (name) {
      case "%TAG": {
        if (parts.length !== 2) {
          onError(0, "%TAG directive should contain exactly two parts");
          if (parts.length < 2)
            return false;
        }
        const [handle, prefix] = parts;
        this.tags[handle] = prefix;
        return true;
      }
      case "%YAML": {
        this.yaml.explicit = true;
        if (parts.length !== 1) {
          onError(0, "%YAML directive should contain exactly one part");
          return false;
        }
        const [version] = parts;
        if (version === "1.1" || version === "1.2") {
          this.yaml.version = version;
          return true;
        } else {
          const isValid = /^\d+\.\d+$/.test(version);
          onError(6, `Unsupported YAML version ${version}`, isValid);
          return false;
        }
      }
      default:
        onError(0, `Unknown directive ${name}`, true);
        return false;
    }
  }
  /**
   * Resolves a tag, matching handles to those defined in %TAG directives.
   *
   * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
   *   `'!local'` tag, or `null` if unresolvable.
   */
  tagName(source, onError) {
    if (source === "!")
      return "!";
    if (source[0] !== "!") {
      onError(`Not a valid tag: ${source}`);
      return null;
    }
    if (source[1] === "<") {
      const verbatim = source.slice(2, -1);
      if (verbatim === "!" || verbatim === "!!") {
        onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
        return null;
      }
      if (source[source.length - 1] !== ">")
        onError("Verbatim tags must end with a >");
      return verbatim;
    }
    const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
    if (!suffix)
      onError(`The ${source} tag has no suffix`);
    const prefix = this.tags[handle];
    if (prefix) {
      try {
        return prefix + decodeURIComponent(suffix);
      } catch (error) {
        onError(String(error));
        return null;
      }
    }
    if (handle === "!")
      return source;
    onError(`Could not resolve tag: ${source}`);
    return null;
  }
  /**
   * Given a fully resolved tag, returns its printable string form,
   * taking into account current tag prefixes and defaults.
   */
  tagString(tag) {
    for (const [handle, prefix] of Object.entries(this.tags)) {
      if (tag.startsWith(prefix))
        return handle + escapeTagName(tag.substring(prefix.length));
    }
    return tag[0] === "!" ? tag : `!<${tag}>`;
  }
  toString(doc) {
    const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
    const tagEntries = Object.entries(this.tags);
    let tagNames;
    if (doc && tagEntries.length > 0 && isNode(doc.contents)) {
      const tags = {};
      visit(doc.contents, (_key, node) => {
        if (isNode(node) && node.tag)
          tags[node.tag] = true;
      });
      tagNames = Object.keys(tags);
    } else
      tagNames = [];
    for (const [handle, prefix] of tagEntries) {
      if (handle === "!!" && prefix === "tag:yaml.org,2002:")
        continue;
      if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
        lines.push(`%TAG ${handle} ${prefix}`);
    }
    return lines.join("\n");
  }
};
Directives.defaultYaml = { explicit: false, version: "1.2" };
Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };

// node_modules/yaml/browser/dist/doc/anchors.js
function anchorIsValid(anchor) {
  if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
    const sa = JSON.stringify(anchor);
    const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
    throw new Error(msg);
  }
  return true;
}
function anchorNames(root) {
  const anchors = /* @__PURE__ */ new Set();
  visit(root, {
    Value(_key, node) {
      if (node.anchor)
        anchors.add(node.anchor);
    }
  });
  return anchors;
}
function findNewAnchor(prefix, exclude) {
  for (let i = 1; true; ++i) {
    const name = `${prefix}${i}`;
    if (!exclude.has(name))
      return name;
  }
}
function createNodeAnchors(doc, prefix) {
  const aliasObjects = [];
  const sourceObjects = /* @__PURE__ */ new Map();
  let prevAnchors = null;
  return {
    onAnchor: (source) => {
      aliasObjects.push(source);
      prevAnchors ?? (prevAnchors = anchorNames(doc));
      const anchor = findNewAnchor(prefix, prevAnchors);
      prevAnchors.add(anchor);
      return anchor;
    },
    /**
     * With circular references, the source node is only resolved after all
     * of its child nodes are. This is why anchors are set only after all of
     * the nodes have been created.
     */
    setAnchors: () => {
      for (const source of aliasObjects) {
        const ref = sourceObjects.get(source);
        if (typeof ref === "object" && ref.anchor && (isScalar(ref.node) || isCollection(ref.node))) {
          ref.node.anchor = ref.anchor;
        } else {
          const error = new Error("Failed to resolve repeated object (this should not happen)");
          error.source = source;
          throw error;
        }
      }
    },
    sourceObjects
  };
}

// node_modules/yaml/browser/dist/doc/applyReviver.js
function applyReviver(reviver, obj, key, val) {
  if (val && typeof val === "object") {
    if (Array.isArray(val)) {
      for (let i = 0, len = val.length; i < len; ++i) {
        const v0 = val[i];
        const v1 = applyReviver(reviver, val, String(i), v0);
        if (v1 === void 0)
          delete val[i];
        else if (v1 !== v0)
          val[i] = v1;
      }
    } else if (val instanceof Map) {
      for (const k of Array.from(val.keys())) {
        const v0 = val.get(k);
        const v1 = applyReviver(reviver, val, k, v0);
        if (v1 === void 0)
          val.delete(k);
        else if (v1 !== v0)
          val.set(k, v1);
      }
    } else if (val instanceof Set) {
      for (const v0 of Array.from(val)) {
        const v1 = applyReviver(reviver, val, v0, v0);
        if (v1 === void 0)
          val.delete(v0);
        else if (v1 !== v0) {
          val.delete(v0);
          val.add(v1);
        }
      }
    } else {
      for (const [k, v0] of Object.entries(val)) {
        const v1 = applyReviver(reviver, val, k, v0);
        if (v1 === void 0)
          delete val[k];
        else if (v1 !== v0)
          val[k] = v1;
      }
    }
  }
  return reviver.call(obj, key, val);
}

// node_modules/yaml/browser/dist/nodes/toJS.js
function toJS(value, arg, ctx) {
  if (Array.isArray(value))
    return value.map((v, i) => toJS(v, String(i), ctx));
  if (value && typeof value.toJSON === "function") {
    if (!ctx || !hasAnchor(value))
      return value.toJSON(arg, ctx);
    const data = { aliasCount: 0, count: 1, res: void 0 };
    ctx.anchors.set(value, data);
    ctx.onCreate = (res2) => {
      data.res = res2;
      delete ctx.onCreate;
    };
    const res = value.toJSON(arg, ctx);
    if (ctx.onCreate)
      ctx.onCreate(res);
    return res;
  }
  if (typeof value === "bigint" && !ctx?.keep)
    return Number(value);
  return value;
}

// node_modules/yaml/browser/dist/nodes/Node.js
var NodeBase = class {
  constructor(type) {
    Object.defineProperty(this, NODE_TYPE, { value: type });
  }
  /** Create a copy of this node.  */
  clone() {
    const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /** A plain JavaScript representation of this node. */
  toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
    if (!isDocument(doc))
      throw new TypeError("A document argument is required");
    const ctx = {
      anchors: /* @__PURE__ */ new Map(),
      doc,
      keep: true,
      mapAsMap: mapAsMap === true,
      mapKeyWarned: false,
      maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
    };
    const res = toJS(this, "", ctx);
    if (typeof onAnchor === "function")
      for (const { count, res: res2 } of ctx.anchors.values())
        onAnchor(res2, count);
    return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
  }
};

// node_modules/yaml/browser/dist/nodes/Alias.js
var Alias = class extends NodeBase {
  constructor(source) {
    super(ALIAS);
    this.source = source;
    Object.defineProperty(this, "tag", {
      set() {
        throw new Error("Alias nodes cannot have tags");
      }
    });
  }
  /**
   * Resolve the value of this alias within `doc`, finding the last
   * instance of the `source` anchor before this node.
   */
  resolve(doc, ctx) {
    if (ctx?.maxAliasCount === 0)
      throw new ReferenceError("Alias resolution is disabled");
    let nodes;
    if (ctx?.aliasResolveCache) {
      nodes = ctx.aliasResolveCache;
    } else {
      nodes = [];
      visit(doc, {
        Node: (_key, node) => {
          if (isAlias(node) || hasAnchor(node))
            nodes.push(node);
        }
      });
      if (ctx)
        ctx.aliasResolveCache = nodes;
    }
    let found = void 0;
    for (const node of nodes) {
      if (node === this)
        break;
      if (node.anchor === this.source)
        found = node;
    }
    if (found && ctx) {
      const { anchors, doc: doc2, maxAliasCount } = ctx;
      let data = anchors.get(found);
      if (!data) {
        toJS(found, null, ctx);
        data = anchors.get(found);
      }
      if (data?.res === void 0) {
        const msg = "This should not happen: Alias anchor was not resolved?";
        throw new ReferenceError(msg);
      }
      if (maxAliasCount >= 0) {
        data.count += 1;
        if (data.aliasCount === 0)
          data.aliasCount = getAliasCount(doc2, found, anchors);
        if (data.count * data.aliasCount > maxAliasCount) {
          const msg = "Excessive alias count indicates a resource exhaustion attack";
          throw new ReferenceError(msg);
        }
      }
    }
    return found;
  }
  toJSON(_arg, ctx) {
    if (!ctx)
      return { source: this.source };
    const source = this.resolve(ctx.doc, ctx);
    if (!source) {
      const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
      throw new ReferenceError(msg);
    }
    return ctx.anchors.get(source).res;
  }
  toString(ctx, _onComment, _onChompKeep) {
    const src = `*${this.source}`;
    if (ctx) {
      anchorIsValid(this.source);
      if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
        const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
        throw new Error(msg);
      }
      if (ctx.implicitKey)
        return `${src} `;
    }
    return src;
  }
};
function getAliasCount(doc, node, anchors) {
  if (isAlias(node)) {
    const source = node.resolve(doc);
    const anchor = anchors && source && anchors.get(source);
    return anchor ? anchor.count * anchor.aliasCount : 0;
  } else if (isCollection(node)) {
    let count = 0;
    for (const item of node.items) {
      const c = getAliasCount(doc, item, anchors);
      if (c > count)
        count = c;
    }
    return count;
  } else if (isPair(node)) {
    const kc = getAliasCount(doc, node.key, anchors);
    const vc = getAliasCount(doc, node.value, anchors);
    return Math.max(kc, vc);
  }
  return 1;
}

// node_modules/yaml/browser/dist/nodes/Scalar.js
var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
var Scalar = class extends NodeBase {
  constructor(value) {
    super(SCALAR);
    this.value = value;
  }
  toJSON(arg, ctx) {
    return ctx?.keep ? this.value : toJS(this.value, arg, ctx);
  }
  toString() {
    return String(this.value);
  }
};
Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
Scalar.PLAIN = "PLAIN";
Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";

// node_modules/yaml/browser/dist/doc/createNode.js
var defaultTagPrefix = "tag:yaml.org,2002:";
function findTagObject(value, tagName, tags) {
  if (tagName) {
    const match = tags.filter((t) => t.tag === tagName);
    const tagObj = match.find((t) => !t.format) ?? match[0];
    if (!tagObj)
      throw new Error(`Tag ${tagName} not found`);
    return tagObj;
  }
  return tags.find((t) => t.identify?.(value) && !t.format);
}
function createNode(value, tagName, ctx) {
  if (isDocument(value))
    value = value.contents;
  if (isNode(value))
    return value;
  if (isPair(value)) {
    const map2 = ctx.schema[MAP].createNode?.(ctx.schema, null, ctx);
    map2.items.push(value);
    return map2;
  }
  if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
    value = value.valueOf();
  }
  const { aliasDuplicateObjects, onAnchor, onTagObj, schema: schema4, sourceObjects } = ctx;
  let ref = void 0;
  if (aliasDuplicateObjects && value && typeof value === "object") {
    ref = sourceObjects.get(value);
    if (ref) {
      ref.anchor ?? (ref.anchor = onAnchor(value));
      return new Alias(ref.anchor);
    } else {
      ref = { anchor: null, node: null };
      sourceObjects.set(value, ref);
    }
  }
  if (tagName?.startsWith("!!"))
    tagName = defaultTagPrefix + tagName.slice(2);
  let tagObj = findTagObject(value, tagName, schema4.tags);
  if (!tagObj) {
    if (value && typeof value.toJSON === "function") {
      value = value.toJSON();
    }
    if (!value || typeof value !== "object") {
      const node2 = new Scalar(value);
      if (ref)
        ref.node = node2;
      return node2;
    }
    tagObj = value instanceof Map ? schema4[MAP] : Symbol.iterator in Object(value) ? schema4[SEQ] : schema4[MAP];
  }
  if (onTagObj) {
    onTagObj(tagObj);
    delete ctx.onTagObj;
  }
  const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar(value);
  if (tagName)
    node.tag = tagName;
  else if (!tagObj.default)
    node.tag = tagObj.tag;
  if (ref)
    ref.node = node;
  return node;
}

// node_modules/yaml/browser/dist/nodes/Collection.js
function collectionFromPath(schema4, path, value) {
  let v = value;
  for (let i = path.length - 1; i >= 0; --i) {
    const k = path[i];
    if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
      const a = [];
      a[k] = v;
      v = a;
    } else {
      v = /* @__PURE__ */ new Map([[k, v]]);
    }
  }
  return createNode(v, void 0, {
    aliasDuplicateObjects: false,
    keepUndefined: false,
    onAnchor: () => {
      throw new Error("This should not happen, please report a bug.");
    },
    schema: schema4,
    sourceObjects: /* @__PURE__ */ new Map()
  });
}
var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
var Collection = class extends NodeBase {
  constructor(type, schema4) {
    super(type);
    Object.defineProperty(this, "schema", {
      value: schema4,
      configurable: true,
      enumerable: false,
      writable: true
    });
  }
  /**
   * Create a copy of this collection.
   *
   * @param schema - If defined, overwrites the original's schema
   */
  clone(schema4) {
    const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (schema4)
      copy.schema = schema4;
    copy.items = copy.items.map((it) => isNode(it) || isPair(it) ? it.clone(schema4) : it);
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /**
   * Adds a value to the collection. For `!!map` and `!!omap` the value must
   * be a Pair instance or a `{ key, value }` object, which may not have a key
   * that already exists in the map.
   */
  addIn(path, value) {
    if (isEmptyPath(path))
      this.add(value);
    else {
      const [key, ...rest] = path;
      const node = this.get(key, true);
      if (isCollection(node))
        node.addIn(rest, value);
      else if (node === void 0 && this.schema)
        this.set(key, collectionFromPath(this.schema, rest, value));
      else
        throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
    }
  }
  /**
   * Removes a value from the collection.
   * @returns `true` if the item was found and removed.
   */
  deleteIn(path) {
    const [key, ...rest] = path;
    if (rest.length === 0)
      return this.delete(key);
    const node = this.get(key, true);
    if (isCollection(node))
      return node.deleteIn(rest);
    else
      throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
  }
  /**
   * Returns item at `key`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  getIn(path, keepScalar) {
    const [key, ...rest] = path;
    const node = this.get(key, true);
    if (rest.length === 0)
      return !keepScalar && isScalar(node) ? node.value : node;
    else
      return isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
  }
  hasAllNullValues(allowScalar) {
    return this.items.every((node) => {
      if (!isPair(node))
        return false;
      const n = node.value;
      return n == null || allowScalar && isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
    });
  }
  /**
   * Checks if the collection includes a value with the key `key`.
   */
  hasIn(path) {
    const [key, ...rest] = path;
    if (rest.length === 0)
      return this.has(key);
    const node = this.get(key, true);
    return isCollection(node) ? node.hasIn(rest) : false;
  }
  /**
   * Sets a value in this collection. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  setIn(path, value) {
    const [key, ...rest] = path;
    if (rest.length === 0) {
      this.set(key, value);
    } else {
      const node = this.get(key, true);
      if (isCollection(node))
        node.setIn(rest, value);
      else if (node === void 0 && this.schema)
        this.set(key, collectionFromPath(this.schema, rest, value));
      else
        throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
    }
  }
};

// node_modules/yaml/browser/dist/stringify/stringifyComment.js
var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
function indentComment(comment, indent) {
  if (/^\n+$/.test(comment))
    return comment.substring(1);
  return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
}
var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;

// node_modules/yaml/browser/dist/stringify/foldFlowLines.js
var FOLD_FLOW = "flow";
var FOLD_BLOCK = "block";
var FOLD_QUOTED = "quoted";
function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
  if (!lineWidth || lineWidth < 0)
    return text;
  if (lineWidth < minContentWidth)
    minContentWidth = 0;
  const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
  if (text.length <= endStep)
    return text;
  const folds = [];
  const escapedFolds = {};
  let end = lineWidth - indent.length;
  if (typeof indentAtStart === "number") {
    if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
      folds.push(0);
    else
      end = lineWidth - indentAtStart;
  }
  let split = void 0;
  let prev = void 0;
  let overflow = false;
  let i = -1;
  let escStart = -1;
  let escEnd = -1;
  if (mode === FOLD_BLOCK) {
    i = consumeMoreIndentedLines(text, i, indent.length);
    if (i !== -1)
      end = i + endStep;
  }
  for (let ch; ch = text[i += 1]; ) {
    if (mode === FOLD_QUOTED && ch === "\\") {
      escStart = i;
      switch (text[i + 1]) {
        case "x":
          i += 3;
          break;
        case "u":
          i += 5;
          break;
        case "U":
          i += 9;
          break;
        default:
          i += 1;
      }
      escEnd = i;
    }
    if (ch === "\n") {
      if (mode === FOLD_BLOCK)
        i = consumeMoreIndentedLines(text, i, indent.length);
      end = i + indent.length + endStep;
      split = void 0;
    } else {
      if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
        const next = text[i + 1];
        if (next && next !== " " && next !== "\n" && next !== "	")
          split = i;
      }
      if (i >= end) {
        if (split) {
          folds.push(split);
          end = split + endStep;
          split = void 0;
        } else if (mode === FOLD_QUOTED) {
          while (prev === " " || prev === "	") {
            prev = ch;
            ch = text[i += 1];
            overflow = true;
          }
          const j = i > escEnd + 1 ? i - 2 : escStart - 1;
          if (escapedFolds[j])
            return text;
          folds.push(j);
          escapedFolds[j] = true;
          end = j + endStep;
          split = void 0;
        } else {
          overflow = true;
        }
      }
    }
    prev = ch;
  }
  if (overflow && onOverflow)
    onOverflow();
  if (folds.length === 0)
    return text;
  if (onFold)
    onFold();
  let res = text.slice(0, folds[0]);
  for (let i2 = 0; i2 < folds.length; ++i2) {
    const fold = folds[i2];
    const end2 = folds[i2 + 1] || text.length;
    if (fold === 0)
      res = `
${indent}${text.slice(0, end2)}`;
    else {
      if (mode === FOLD_QUOTED && escapedFolds[fold])
        res += `${text[fold]}\\`;
      res += `
${indent}${text.slice(fold + 1, end2)}`;
    }
  }
  return res;
}
function consumeMoreIndentedLines(text, i, indent) {
  let end = i;
  let start = i + 1;
  let ch = text[start];
  while (ch === " " || ch === "	") {
    if (i < start + indent) {
      ch = text[++i];
    } else {
      do {
        ch = text[++i];
      } while (ch && ch !== "\n");
      end = i;
      start = i + 1;
      ch = text[start];
    }
  }
  return end;
}

// node_modules/yaml/browser/dist/stringify/stringifyString.js
var getFoldOptions = (ctx, isBlock2) => ({
  indentAtStart: isBlock2 ? ctx.indent.length : ctx.indentAtStart,
  lineWidth: ctx.options.lineWidth,
  minContentWidth: ctx.options.minContentWidth
});
var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
function lineLengthOverLimit(str, lineWidth, indentLength) {
  if (!lineWidth || lineWidth < 0)
    return false;
  const limit = lineWidth - indentLength;
  const strLen = str.length;
  if (strLen <= limit)
    return false;
  for (let i = 0, start = 0; i < strLen; ++i) {
    if (str[i] === "\n") {
      if (i - start > limit)
        return true;
      start = i + 1;
      if (strLen - start <= limit)
        return false;
    }
  }
  return true;
}
function doubleQuotedString(value, ctx) {
  const json = JSON.stringify(value);
  if (ctx.options.doubleQuotedAsJSON)
    return json;
  const { implicitKey } = ctx;
  const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
  const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
  let str = "";
  let start = 0;
  for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
    if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
      str += json.slice(start, i) + "\\ ";
      i += 1;
      start = i;
      ch = "\\";
    }
    if (ch === "\\")
      switch (json[i + 1]) {
        case "u":
          {
            str += json.slice(start, i);
            const code = json.substr(i + 2, 4);
            switch (code) {
              case "0000":
                str += "\\0";
                break;
              case "0007":
                str += "\\a";
                break;
              case "000b":
                str += "\\v";
                break;
              case "001b":
                str += "\\e";
                break;
              case "0085":
                str += "\\N";
                break;
              case "00a0":
                str += "\\_";
                break;
              case "2028":
                str += "\\L";
                break;
              case "2029":
                str += "\\P";
                break;
              default:
                if (code.substr(0, 2) === "00")
                  str += "\\x" + code.substr(2);
                else
                  str += json.substr(i, 6);
            }
            i += 5;
            start = i + 1;
          }
          break;
        case "n":
          if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
            i += 1;
          } else {
            str += json.slice(start, i) + "\n\n";
            while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
              str += "\n";
              i += 2;
            }
            str += indent;
            if (json[i + 2] === " ")
              str += "\\";
            i += 1;
            start = i + 1;
          }
          break;
        default:
          i += 1;
      }
  }
  str = start ? str + json.slice(start) : json;
  return implicitKey ? str : foldFlowLines(str, indent, FOLD_QUOTED, getFoldOptions(ctx, false));
}
function singleQuotedString(value, ctx) {
  if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
    return doubleQuotedString(value, ctx);
  const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
  const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
  return ctx.implicitKey ? res : foldFlowLines(res, indent, FOLD_FLOW, getFoldOptions(ctx, false));
}
function quotedString(value, ctx) {
  const { singleQuote } = ctx.options;
  let qs;
  if (singleQuote === false)
    qs = doubleQuotedString;
  else {
    const hasDouble = value.includes('"');
    const hasSingle = value.includes("'");
    if (hasDouble && !hasSingle)
      qs = singleQuotedString;
    else if (hasSingle && !hasDouble)
      qs = doubleQuotedString;
    else
      qs = singleQuote ? singleQuotedString : doubleQuotedString;
  }
  return qs(value, ctx);
}
var blockEndNewlines;
try {
  blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
} catch {
  blockEndNewlines = /\n+(?!\n|$)/g;
}
function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
  const { blockQuote, commentString, lineWidth } = ctx.options;
  if (!blockQuote || /\n[\t ]+$/.test(value)) {
    return quotedString(value, ctx);
  }
  const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
  const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.BLOCK_FOLDED ? false : type === Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
  if (!value)
    return literal ? "|\n" : ">\n";
  let chomp;
  let endStart;
  for (endStart = value.length; endStart > 0; --endStart) {
    const ch = value[endStart - 1];
    if (ch !== "\n" && ch !== "	" && ch !== " ")
      break;
  }
  let end = value.substring(endStart);
  const endNlPos = end.indexOf("\n");
  if (endNlPos === -1) {
    chomp = "-";
  } else if (value === end || endNlPos !== end.length - 1) {
    chomp = "+";
    if (onChompKeep)
      onChompKeep();
  } else {
    chomp = "";
  }
  if (end) {
    value = value.slice(0, -end.length);
    if (end[end.length - 1] === "\n")
      end = end.slice(0, -1);
    end = end.replace(blockEndNewlines, `$&${indent}`);
  }
  let startWithSpace = false;
  let startEnd;
  let startNlPos = -1;
  for (startEnd = 0; startEnd < value.length; ++startEnd) {
    const ch = value[startEnd];
    if (ch === " ")
      startWithSpace = true;
    else if (ch === "\n")
      startNlPos = startEnd;
    else
      break;
  }
  let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
  if (start) {
    value = value.substring(start.length);
    start = start.replace(/\n+/g, `$&${indent}`);
  }
  const indentSize = indent ? "2" : "1";
  let header = (startWithSpace ? indentSize : "") + chomp;
  if (comment) {
    header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
    if (onComment)
      onComment();
  }
  if (!literal) {
    const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
    let literalFallback = false;
    const foldOptions = getFoldOptions(ctx, true);
    if (blockQuote !== "folded" && type !== Scalar.BLOCK_FOLDED) {
      foldOptions.onOverflow = () => {
        literalFallback = true;
      };
    }
    const body = foldFlowLines(`${start}${foldedValue}${end}`, indent, FOLD_BLOCK, foldOptions);
    if (!literalFallback)
      return `>${header}
${indent}${body}`;
  }
  value = value.replace(/\n+/g, `$&${indent}`);
  return `|${header}
${indent}${start}${value}${end}`;
}
function plainString(item, ctx, onComment, onChompKeep) {
  const { type, value } = item;
  const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
  if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
    return quotedString(value, ctx);
  }
  if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
    return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
  }
  if (!implicitKey && !inFlow && type !== Scalar.PLAIN && value.includes("\n")) {
    return blockString(item, ctx, onComment, onChompKeep);
  }
  if (containsDocumentMarker(value)) {
    if (indent === "") {
      ctx.forceBlockIndent = true;
      return blockString(item, ctx, onComment, onChompKeep);
    } else if (implicitKey && indent === indentStep) {
      return quotedString(value, ctx);
    }
  }
  const str = value.replace(/\n+/g, `$&
${indent}`);
  if (actualString) {
    const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
    const { compat, tags } = ctx.doc.schema;
    if (tags.some(test) || compat?.some(test))
      return quotedString(value, ctx);
  }
  return implicitKey ? str : foldFlowLines(str, indent, FOLD_FLOW, getFoldOptions(ctx, false));
}
function stringifyString(item, ctx, onComment, onChompKeep) {
  const { implicitKey, inFlow } = ctx;
  const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
  let { type } = item;
  if (type !== Scalar.QUOTE_DOUBLE) {
    if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
      type = Scalar.QUOTE_DOUBLE;
  }
  const _stringify = (_type) => {
    switch (_type) {
      case Scalar.BLOCK_FOLDED:
      case Scalar.BLOCK_LITERAL:
        return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
      case Scalar.QUOTE_DOUBLE:
        return doubleQuotedString(ss.value, ctx);
      case Scalar.QUOTE_SINGLE:
        return singleQuotedString(ss.value, ctx);
      case Scalar.PLAIN:
        return plainString(ss, ctx, onComment, onChompKeep);
      default:
        return null;
    }
  };
  let res = _stringify(type);
  if (res === null) {
    const { defaultKeyType, defaultStringType } = ctx.options;
    const t = implicitKey && defaultKeyType || defaultStringType;
    res = _stringify(t);
    if (res === null)
      throw new Error(`Unsupported default string type ${t}`);
  }
  return res;
}

// node_modules/yaml/browser/dist/stringify/stringify.js
function createStringifyContext(doc, options2) {
  const opt = Object.assign({
    blockQuote: true,
    commentString: stringifyComment,
    defaultKeyType: null,
    defaultStringType: "PLAIN",
    directives: null,
    doubleQuotedAsJSON: false,
    doubleQuotedMinMultiLineLength: 40,
    falseStr: "false",
    flowCollectionPadding: true,
    indentSeq: true,
    lineWidth: 80,
    minContentWidth: 20,
    nullStr: "null",
    simpleKeys: false,
    singleQuote: null,
    trailingComma: false,
    trueStr: "true",
    verifyAliasOrder: true
  }, doc.schema.toStringOptions, options2);
  let inFlow;
  switch (opt.collectionStyle) {
    case "block":
      inFlow = false;
      break;
    case "flow":
      inFlow = true;
      break;
    default:
      inFlow = null;
  }
  return {
    anchors: /* @__PURE__ */ new Set(),
    doc,
    flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
    indent: "",
    indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
    inFlow,
    options: opt
  };
}
function getTagObject(tags, item) {
  if (item.tag) {
    const match = tags.filter((t) => t.tag === item.tag);
    if (match.length > 0)
      return match.find((t) => t.format === item.format) ?? match[0];
  }
  let tagObj = void 0;
  let obj;
  if (isScalar(item)) {
    obj = item.value;
    let match = tags.filter((t) => t.identify?.(obj));
    if (match.length > 1) {
      const testMatch = match.filter((t) => t.test);
      if (testMatch.length > 0)
        match = testMatch;
    }
    tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
  } else {
    obj = item;
    tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
  }
  if (!tagObj) {
    const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
    throw new Error(`Tag not resolved for ${name} value`);
  }
  return tagObj;
}
function stringifyProps(node, tagObj, { anchors, doc }) {
  if (!doc.directives)
    return "";
  const props = [];
  const anchor = (isScalar(node) || isCollection(node)) && node.anchor;
  if (anchor && anchorIsValid(anchor)) {
    anchors.add(anchor);
    props.push(`&${anchor}`);
  }
  const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
  if (tag)
    props.push(doc.directives.tagString(tag));
  return props.join(" ");
}
function stringify(item, ctx, onComment, onChompKeep) {
  if (isPair(item))
    return item.toString(ctx, onComment, onChompKeep);
  if (isAlias(item)) {
    if (ctx.doc.directives)
      return item.toString(ctx);
    if (ctx.resolvedAliases?.has(item)) {
      throw new TypeError(`Cannot stringify circular structure without alias nodes`);
    } else {
      if (ctx.resolvedAliases)
        ctx.resolvedAliases.add(item);
      else
        ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
      item = item.resolve(ctx.doc);
    }
  }
  let tagObj = void 0;
  const node = isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
  tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
  const props = stringifyProps(node, tagObj, ctx);
  if (props.length > 0)
    ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
  const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : isScalar(node) ? stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
  if (!props)
    return str;
  return isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
}

// node_modules/yaml/browser/dist/stringify/stringifyPair.js
function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
  const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
  let keyComment = isNode(key) && key.comment || null;
  if (simpleKeys) {
    if (keyComment) {
      throw new Error("With simple keys, key nodes cannot have comments");
    }
    if (isCollection(key) || !isNode(key) && typeof key === "object") {
      const msg = "With simple keys, collection cannot be used as a key value";
      throw new Error(msg);
    }
  }
  let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || isCollection(key) || (isScalar(key) ? key.type === Scalar.BLOCK_FOLDED || key.type === Scalar.BLOCK_LITERAL : typeof key === "object"));
  ctx = Object.assign({}, ctx, {
    allNullValues: false,
    implicitKey: !explicitKey && (simpleKeys || !allNullValues),
    indent: indent + indentStep
  });
  let keyCommentDone = false;
  let chompKeep = false;
  let str = stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
  if (!explicitKey && !ctx.inFlow && str.length > 1024) {
    if (simpleKeys)
      throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
    explicitKey = true;
  }
  if (ctx.inFlow) {
    if (allNullValues || value == null) {
      if (keyCommentDone && onComment)
        onComment();
      return str === "" ? "?" : explicitKey ? `? ${str}` : str;
    }
  } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
    str = `? ${str}`;
    if (keyComment && !keyCommentDone) {
      str += lineComment(str, ctx.indent, commentString(keyComment));
    } else if (chompKeep && onChompKeep)
      onChompKeep();
    return str;
  }
  if (keyCommentDone)
    keyComment = null;
  if (explicitKey) {
    if (keyComment)
      str += lineComment(str, ctx.indent, commentString(keyComment));
    str = `? ${str}
${indent}:`;
  } else {
    str = `${str}:`;
    if (keyComment)
      str += lineComment(str, ctx.indent, commentString(keyComment));
  }
  let vsb, vcb, valueComment;
  if (isNode(value)) {
    vsb = !!value.spaceBefore;
    vcb = value.commentBefore;
    valueComment = value.comment;
  } else {
    vsb = false;
    vcb = null;
    valueComment = null;
    if (value && typeof value === "object")
      value = doc.createNode(value);
  }
  ctx.implicitKey = false;
  if (!explicitKey && !keyComment && isScalar(value))
    ctx.indentAtStart = str.length + 1;
  chompKeep = false;
  if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && isSeq(value) && !value.flow && !value.tag && !value.anchor) {
    ctx.indent = ctx.indent.substring(2);
  }
  let valueCommentDone = false;
  const valueStr = stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
  let ws = " ";
  if (keyComment || vsb || vcb) {
    ws = vsb ? "\n" : "";
    if (vcb) {
      const cs = commentString(vcb);
      ws += `
${indentComment(cs, ctx.indent)}`;
    }
    if (valueStr === "" && !ctx.inFlow) {
      if (ws === "\n" && valueComment)
        ws = "\n\n";
    } else {
      ws += `
${ctx.indent}`;
    }
  } else if (!explicitKey && isCollection(value)) {
    const vs0 = valueStr[0];
    const nl0 = valueStr.indexOf("\n");
    const hasNewline = nl0 !== -1;
    const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
    if (hasNewline || !flow) {
      let hasPropsLine = false;
      if (hasNewline && (vs0 === "&" || vs0 === "!")) {
        let sp0 = valueStr.indexOf(" ");
        if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
          sp0 = valueStr.indexOf(" ", sp0 + 1);
        }
        if (sp0 === -1 || nl0 < sp0)
          hasPropsLine = true;
      }
      if (!hasPropsLine)
        ws = `
${ctx.indent}`;
    }
  } else if (valueStr === "" || valueStr[0] === "\n") {
    ws = "";
  }
  str += ws + valueStr;
  if (ctx.inFlow) {
    if (valueCommentDone && onComment)
      onComment();
  } else if (valueComment && !valueCommentDone) {
    str += lineComment(str, ctx.indent, commentString(valueComment));
  } else if (chompKeep && onChompKeep) {
    onChompKeep();
  }
  return str;
}

// node_modules/yaml/browser/dist/log.js
function warn(logLevel, warning) {
  if (logLevel === "debug" || logLevel === "warn") {
    console.warn(warning);
  }
}

// node_modules/yaml/browser/dist/schema/yaml-1.1/merge.js
var MERGE_KEY = "<<";
var merge = {
  identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
  default: "key",
  tag: "tag:yaml.org,2002:merge",
  test: /^<<$/,
  resolve: () => Object.assign(new Scalar(Symbol(MERGE_KEY)), {
    addToJSMap: addMergeToJSMap
  }),
  stringify: () => MERGE_KEY
};
var isMergeKey = (ctx, key) => (merge.identify(key) || isScalar(key) && (!key.type || key.type === Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
function addMergeToJSMap(ctx, map2, value) {
  const source = resolveAliasValue(ctx, value);
  if (isSeq(source))
    for (const it of source.items)
      mergeValue(ctx, map2, it);
  else if (Array.isArray(source))
    for (const it of source)
      mergeValue(ctx, map2, it);
  else
    mergeValue(ctx, map2, source);
}
function mergeValue(ctx, map2, value) {
  const source = resolveAliasValue(ctx, value);
  if (!isMap(source))
    throw new Error("Merge sources must be maps or map aliases");
  const srcMap = source.toJSON(null, ctx, Map);
  for (const [key, value2] of srcMap) {
    if (map2 instanceof Map) {
      if (!map2.has(key))
        map2.set(key, value2);
    } else if (map2 instanceof Set) {
      map2.add(key);
    } else if (!Object.prototype.hasOwnProperty.call(map2, key)) {
      Object.defineProperty(map2, key, {
        value: value2,
        writable: true,
        enumerable: true,
        configurable: true
      });
    }
  }
  return map2;
}
function resolveAliasValue(ctx, value) {
  return ctx && isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
}

// node_modules/yaml/browser/dist/nodes/addPairToJSMap.js
function addPairToJSMap(ctx, map2, { key, value }) {
  if (isNode(key) && key.addToJSMap)
    key.addToJSMap(ctx, map2, value);
  else if (isMergeKey(ctx, key))
    addMergeToJSMap(ctx, map2, value);
  else {
    const jsKey = toJS(key, "", ctx);
    if (map2 instanceof Map) {
      map2.set(jsKey, toJS(value, jsKey, ctx));
    } else if (map2 instanceof Set) {
      map2.add(jsKey);
    } else {
      const stringKey = stringifyKey(key, jsKey, ctx);
      const jsValue = toJS(value, stringKey, ctx);
      if (stringKey in map2)
        Object.defineProperty(map2, stringKey, {
          value: jsValue,
          writable: true,
          enumerable: true,
          configurable: true
        });
      else
        map2[stringKey] = jsValue;
    }
  }
  return map2;
}
function stringifyKey(key, jsKey, ctx) {
  if (jsKey === null)
    return "";
  if (typeof jsKey !== "object")
    return String(jsKey);
  if (isNode(key) && ctx?.doc) {
    const strCtx = createStringifyContext(ctx.doc, {});
    strCtx.anchors = /* @__PURE__ */ new Set();
    for (const node of ctx.anchors.keys())
      strCtx.anchors.add(node.anchor);
    strCtx.inFlow = true;
    strCtx.inStringifyKey = true;
    const strKey = key.toString(strCtx);
    if (!ctx.mapKeyWarned) {
      let jsonStr = JSON.stringify(strKey);
      if (jsonStr.length > 40)
        jsonStr = jsonStr.substring(0, 36) + '..."';
      warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
      ctx.mapKeyWarned = true;
    }
    return strKey;
  }
  return JSON.stringify(jsKey);
}

// node_modules/yaml/browser/dist/nodes/Pair.js
function createPair(key, value, ctx) {
  const k = createNode(key, void 0, ctx);
  const v = createNode(value, void 0, ctx);
  return new Pair(k, v);
}
var Pair = class _Pair {
  constructor(key, value = null) {
    Object.defineProperty(this, NODE_TYPE, { value: PAIR });
    this.key = key;
    this.value = value;
  }
  clone(schema4) {
    let { key, value } = this;
    if (isNode(key))
      key = key.clone(schema4);
    if (isNode(value))
      value = value.clone(schema4);
    return new _Pair(key, value);
  }
  toJSON(_, ctx) {
    const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
    return addPairToJSMap(ctx, pair, this);
  }
  toString(ctx, onComment, onChompKeep) {
    return ctx?.doc ? stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
  }
};

// node_modules/yaml/browser/dist/stringify/stringifyCollection.js
function stringifyCollection(collection, ctx, options2) {
  const flow = ctx.inFlow ?? collection.flow;
  const stringify4 = flow ? stringifyFlowCollection : stringifyBlockCollection;
  return stringify4(collection, ctx, options2);
}
function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
  const { indent, options: { commentString } } = ctx;
  const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
  let chompKeep = false;
  const lines = [];
  for (let i = 0; i < items.length; ++i) {
    const item = items[i];
    let comment2 = null;
    if (isNode(item)) {
      if (!chompKeep && item.spaceBefore)
        lines.push("");
      addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
      if (item.comment)
        comment2 = item.comment;
    } else if (isPair(item)) {
      const ik = isNode(item.key) ? item.key : null;
      if (ik) {
        if (!chompKeep && ik.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
      }
    }
    chompKeep = false;
    let str2 = stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
    if (comment2)
      str2 += lineComment(str2, itemIndent, commentString(comment2));
    if (chompKeep && comment2)
      chompKeep = false;
    lines.push(blockItemPrefix + str2);
  }
  let str;
  if (lines.length === 0) {
    str = flowChars.start + flowChars.end;
  } else {
    str = lines[0];
    for (let i = 1; i < lines.length; ++i) {
      const line = lines[i];
      str += line ? `
${indent}${line}` : "\n";
    }
  }
  if (comment) {
    str += "\n" + indentComment(commentString(comment), indent);
    if (onComment)
      onComment();
  } else if (chompKeep && onChompKeep)
    onChompKeep();
  return str;
}
function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
  const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
  itemIndent += indentStep;
  const itemCtx = Object.assign({}, ctx, {
    indent: itemIndent,
    inFlow: true,
    type: null
  });
  let reqNewline = false;
  let linesAtValue = 0;
  const lines = [];
  for (let i = 0; i < items.length; ++i) {
    const item = items[i];
    let comment = null;
    if (isNode(item)) {
      if (item.spaceBefore)
        lines.push("");
      addCommentBefore(ctx, lines, item.commentBefore, false);
      if (item.comment)
        comment = item.comment;
    } else if (isPair(item)) {
      const ik = isNode(item.key) ? item.key : null;
      if (ik) {
        if (ik.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, ik.commentBefore, false);
        if (ik.comment)
          reqNewline = true;
      }
      const iv = isNode(item.value) ? item.value : null;
      if (iv) {
        if (iv.comment)
          comment = iv.comment;
        if (iv.commentBefore)
          reqNewline = true;
      } else if (item.value == null && ik?.comment) {
        comment = ik.comment;
      }
    }
    if (comment)
      reqNewline = true;
    let str = stringify(item, itemCtx, () => comment = null);
    reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
    if (i < items.length - 1) {
      str += ",";
    } else if (ctx.options.trailingComma) {
      if (ctx.options.lineWidth > 0) {
        reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
      }
      if (reqNewline) {
        str += ",";
      }
    }
    if (comment)
      str += lineComment(str, itemIndent, commentString(comment));
    lines.push(str);
    linesAtValue = lines.length;
  }
  const { start, end } = flowChars;
  if (lines.length === 0) {
    return start + end;
  } else {
    if (!reqNewline) {
      const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
      reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
    }
    if (reqNewline) {
      let str = start;
      for (const line of lines)
        str += line ? `
${indentStep}${indent}${line}` : "\n";
      return `${str}
${indent}${end}`;
    } else {
      return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
    }
  }
}
function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
  if (comment && chompKeep)
    comment = comment.replace(/^\n+/, "");
  if (comment) {
    const ic = indentComment(commentString(comment), indent);
    lines.push(ic.trimStart());
  }
}

// node_modules/yaml/browser/dist/nodes/YAMLMap.js
function findPair(items, key) {
  const k = isScalar(key) ? key.value : key;
  for (const it of items) {
    if (isPair(it)) {
      if (it.key === key || it.key === k)
        return it;
      if (isScalar(it.key) && it.key.value === k)
        return it;
    }
  }
  return void 0;
}
var YAMLMap = class extends Collection {
  static get tagName() {
    return "tag:yaml.org,2002:map";
  }
  constructor(schema4) {
    super(MAP, schema4);
    this.items = [];
  }
  /**
   * A generic collection parsing method that can be extended
   * to other node classes that inherit from YAMLMap
   */
  static from(schema4, obj, ctx) {
    const { keepUndefined, replacer } = ctx;
    const map2 = new this(schema4);
    const add = (key, value) => {
      if (typeof replacer === "function")
        value = replacer.call(obj, key, value);
      else if (Array.isArray(replacer) && !replacer.includes(key))
        return;
      if (value !== void 0 || keepUndefined)
        map2.items.push(createPair(key, value, ctx));
    };
    if (obj instanceof Map) {
      for (const [key, value] of obj)
        add(key, value);
    } else if (obj && typeof obj === "object") {
      for (const key of Object.keys(obj))
        add(key, obj[key]);
    }
    if (typeof schema4.sortMapEntries === "function") {
      map2.items.sort(schema4.sortMapEntries);
    }
    return map2;
  }
  /**
   * Adds a value to the collection.
   *
   * @param overwrite - If not set `true`, using a key that is already in the
   *   collection will throw. Otherwise, overwrites the previous value.
   */
  add(pair, overwrite) {
    let _pair;
    if (isPair(pair))
      _pair = pair;
    else if (!pair || typeof pair !== "object" || !("key" in pair)) {
      _pair = new Pair(pair, pair?.value);
    } else
      _pair = new Pair(pair.key, pair.value);
    const prev = findPair(this.items, _pair.key);
    const sortEntries = this.schema?.sortMapEntries;
    if (prev) {
      if (!overwrite)
        throw new Error(`Key ${_pair.key} already set`);
      if (isScalar(prev.value) && isScalarValue(_pair.value))
        prev.value.value = _pair.value;
      else
        prev.value = _pair.value;
    } else if (sortEntries) {
      const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
      if (i === -1)
        this.items.push(_pair);
      else
        this.items.splice(i, 0, _pair);
    } else {
      this.items.push(_pair);
    }
  }
  delete(key) {
    const it = findPair(this.items, key);
    if (!it)
      return false;
    const del = this.items.splice(this.items.indexOf(it), 1);
    return del.length > 0;
  }
  get(key, keepScalar) {
    const it = findPair(this.items, key);
    const node = it?.value;
    return (!keepScalar && isScalar(node) ? node.value : node) ?? void 0;
  }
  has(key) {
    return !!findPair(this.items, key);
  }
  set(key, value) {
    this.add(new Pair(key, value), true);
  }
  /**
   * @param ctx - Conversion context, originally set in Document#toJS()
   * @param {Class} Type - If set, forces the returned collection type
   * @returns Instance of Type, Map, or Object
   */
  toJSON(_, ctx, Type) {
    const map2 = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
    if (ctx?.onCreate)
      ctx.onCreate(map2);
    for (const item of this.items)
      addPairToJSMap(ctx, map2, item);
    return map2;
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    for (const item of this.items) {
      if (!isPair(item))
        throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
    }
    if (!ctx.allNullValues && this.hasAllNullValues(false))
      ctx = Object.assign({}, ctx, { allNullValues: true });
    return stringifyCollection(this, ctx, {
      blockItemPrefix: "",
      flowChars: { start: "{", end: "}" },
      itemIndent: ctx.indent || "",
      onChompKeep,
      onComment
    });
  }
};

// node_modules/yaml/browser/dist/schema/common/map.js
var map = {
  collection: "map",
  default: true,
  nodeClass: YAMLMap,
  tag: "tag:yaml.org,2002:map",
  resolve(map2, onError) {
    if (!isMap(map2))
      onError("Expected a mapping for this tag");
    return map2;
  },
  createNode: (schema4, obj, ctx) => YAMLMap.from(schema4, obj, ctx)
};

// node_modules/yaml/browser/dist/nodes/YAMLSeq.js
var YAMLSeq = class extends Collection {
  static get tagName() {
    return "tag:yaml.org,2002:seq";
  }
  constructor(schema4) {
    super(SEQ, schema4);
    this.items = [];
  }
  add(value) {
    this.items.push(value);
  }
  /**
   * Removes a value from the collection.
   *
   * `key` must contain a representation of an integer for this to succeed.
   * It may be wrapped in a `Scalar`.
   *
   * @returns `true` if the item was found and removed.
   */
  delete(key) {
    const idx = asItemIndex(key);
    if (typeof idx !== "number")
      return false;
    const del = this.items.splice(idx, 1);
    return del.length > 0;
  }
  get(key, keepScalar) {
    const idx = asItemIndex(key);
    if (typeof idx !== "number")
      return void 0;
    const it = this.items[idx];
    return !keepScalar && isScalar(it) ? it.value : it;
  }
  /**
   * Checks if the collection includes a value with the key `key`.
   *
   * `key` must contain a representation of an integer for this to succeed.
   * It may be wrapped in a `Scalar`.
   */
  has(key) {
    const idx = asItemIndex(key);
    return typeof idx === "number" && idx < this.items.length;
  }
  /**
   * Sets a value in this collection. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   *
   * If `key` does not contain a representation of an integer, this will throw.
   * It may be wrapped in a `Scalar`.
   */
  set(key, value) {
    const idx = asItemIndex(key);
    if (typeof idx !== "number")
      throw new Error(`Expected a valid index, not ${key}.`);
    const prev = this.items[idx];
    if (isScalar(prev) && isScalarValue(value))
      prev.value = value;
    else
      this.items[idx] = value;
  }
  toJSON(_, ctx) {
    const seq2 = [];
    if (ctx?.onCreate)
      ctx.onCreate(seq2);
    let i = 0;
    for (const item of this.items)
      seq2.push(toJS(item, String(i++), ctx));
    return seq2;
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    return stringifyCollection(this, ctx, {
      blockItemPrefix: "- ",
      flowChars: { start: "[", end: "]" },
      itemIndent: (ctx.indent || "") + "  ",
      onChompKeep,
      onComment
    });
  }
  static from(schema4, obj, ctx) {
    const { replacer } = ctx;
    const seq2 = new this(schema4);
    if (obj && Symbol.iterator in Object(obj)) {
      let i = 0;
      for (let it of obj) {
        if (typeof replacer === "function") {
          const key = obj instanceof Set ? it : String(i++);
          it = replacer.call(obj, key, it);
        }
        seq2.items.push(createNode(it, void 0, ctx));
      }
    }
    return seq2;
  }
};
function asItemIndex(key) {
  let idx = isScalar(key) ? key.value : key;
  if (idx && typeof idx === "string")
    idx = Number(idx);
  return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
}

// node_modules/yaml/browser/dist/schema/common/seq.js
var seq = {
  collection: "seq",
  default: true,
  nodeClass: YAMLSeq,
  tag: "tag:yaml.org,2002:seq",
  resolve(seq2, onError) {
    if (!isSeq(seq2))
      onError("Expected a sequence for this tag");
    return seq2;
  },
  createNode: (schema4, obj, ctx) => YAMLSeq.from(schema4, obj, ctx)
};

// node_modules/yaml/browser/dist/schema/common/string.js
var string = {
  identify: (value) => typeof value === "string",
  default: true,
  tag: "tag:yaml.org,2002:str",
  resolve: (str) => str,
  stringify(item, ctx, onComment, onChompKeep) {
    ctx = Object.assign({ actualString: true }, ctx);
    return stringifyString(item, ctx, onComment, onChompKeep);
  }
};

// node_modules/yaml/browser/dist/schema/common/null.js
var nullTag = {
  identify: (value) => value == null,
  createNode: () => new Scalar(null),
  default: true,
  tag: "tag:yaml.org,2002:null",
  test: /^(?:~|[Nn]ull|NULL)?$/,
  resolve: () => new Scalar(null),
  stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
};

// node_modules/yaml/browser/dist/schema/core/bool.js
var boolTag = {
  identify: (value) => typeof value === "boolean",
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
  resolve: (str) => new Scalar(str[0] === "t" || str[0] === "T"),
  stringify({ source, value }, ctx) {
    if (source && boolTag.test.test(source)) {
      const sv = source[0] === "t" || source[0] === "T";
      if (value === sv)
        return source;
    }
    return value ? ctx.options.trueStr : ctx.options.falseStr;
  }
};

// node_modules/yaml/browser/dist/stringify/stringifyNumber.js
function stringifyNumber({ format, minFractionDigits, tag, value }) {
  if (typeof value === "bigint")
    return String(value);
  const num = typeof value === "number" ? value : Number(value);
  if (!isFinite(num))
    return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
  let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
  if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
    let i = n.indexOf(".");
    if (i < 0) {
      i = n.length;
      n += ".";
    }
    let d = minFractionDigits - (n.length - i - 1);
    while (d-- > 0)
      n += "0";
  }
  return n;
}

// node_modules/yaml/browser/dist/schema/core/float.js
var floatNaN = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
  resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
  stringify: stringifyNumber
};
var floatExp = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "EXP",
  test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
  resolve: (str) => parseFloat(str),
  stringify(node) {
    const num = Number(node.value);
    return isFinite(num) ? num.toExponential() : stringifyNumber(node);
  }
};
var float = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
  resolve(str) {
    const node = new Scalar(parseFloat(str));
    const dot = str.indexOf(".");
    if (dot !== -1 && str[str.length - 1] === "0")
      node.minFractionDigits = str.length - dot - 1;
    return node;
  },
  stringify: stringifyNumber
};

// node_modules/yaml/browser/dist/schema/core/int.js
var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
function intStringify(node, radix, prefix) {
  const { value } = node;
  if (intIdentify(value) && value >= 0)
    return prefix + value.toString(radix);
  return stringifyNumber(node);
}
var intOct = {
  identify: (value) => intIdentify(value) && value >= 0,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "OCT",
  test: /^0o[0-7]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
  stringify: (node) => intStringify(node, 8, "0o")
};
var int = {
  identify: intIdentify,
  default: true,
  tag: "tag:yaml.org,2002:int",
  test: /^[-+]?[0-9]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
  stringify: stringifyNumber
};
var intHex = {
  identify: (value) => intIdentify(value) && value >= 0,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "HEX",
  test: /^0x[0-9a-fA-F]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
  stringify: (node) => intStringify(node, 16, "0x")
};

// node_modules/yaml/browser/dist/schema/core/schema.js
var schema = [
  map,
  seq,
  string,
  nullTag,
  boolTag,
  intOct,
  int,
  intHex,
  floatNaN,
  floatExp,
  float
];

// node_modules/yaml/browser/dist/schema/json/schema.js
function intIdentify2(value) {
  return typeof value === "bigint" || Number.isInteger(value);
}
var stringifyJSON = ({ value }) => JSON.stringify(value);
var jsonScalars = [
  {
    identify: (value) => typeof value === "string",
    default: true,
    tag: "tag:yaml.org,2002:str",
    resolve: (str) => str,
    stringify: stringifyJSON
  },
  {
    identify: (value) => value == null,
    createNode: () => new Scalar(null),
    default: true,
    tag: "tag:yaml.org,2002:null",
    test: /^null$/,
    resolve: () => null,
    stringify: stringifyJSON
  },
  {
    identify: (value) => typeof value === "boolean",
    default: true,
    tag: "tag:yaml.org,2002:bool",
    test: /^true$|^false$/,
    resolve: (str) => str === "true",
    stringify: stringifyJSON
  },
  {
    identify: intIdentify2,
    default: true,
    tag: "tag:yaml.org,2002:int",
    test: /^-?(?:0|[1-9][0-9]*)$/,
    resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
    stringify: ({ value }) => intIdentify2(value) ? value.toString() : JSON.stringify(value)
  },
  {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
    resolve: (str) => parseFloat(str),
    stringify: stringifyJSON
  }
];
var jsonError = {
  default: true,
  tag: "",
  test: /^/,
  resolve(str, onError) {
    onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
    return str;
  }
};
var schema2 = [map, seq].concat(jsonScalars, jsonError);

// node_modules/yaml/browser/dist/schema/yaml-1.1/binary.js
var binary = {
  identify: (value) => value instanceof Uint8Array,
  // Buffer inherits from Uint8Array
  default: false,
  tag: "tag:yaml.org,2002:binary",
  /**
   * Returns a Buffer in node and an Uint8Array in browsers
   *
   * To use the resulting buffer as an image, you'll want to do something like:
   *
   *   const blob = new Blob([buffer], { type: 'image/jpeg' })
   *   document.querySelector('#photo').src = URL.createObjectURL(blob)
   */
  resolve(src, onError) {
    if (typeof atob === "function") {
      const str = atob(src.replace(/[\n\r]/g, ""));
      const buffer = new Uint8Array(str.length);
      for (let i = 0; i < str.length; ++i)
        buffer[i] = str.charCodeAt(i);
      return buffer;
    } else {
      onError("This environment does not support reading binary tags; either Buffer or atob is required");
      return src;
    }
  },
  stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
    if (!value)
      return "";
    const buf = value;
    let str;
    if (typeof btoa === "function") {
      let s = "";
      for (let i = 0; i < buf.length; ++i)
        s += String.fromCharCode(buf[i]);
      str = btoa(s);
    } else {
      throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
    }
    type ?? (type = Scalar.BLOCK_LITERAL);
    if (type !== Scalar.QUOTE_DOUBLE) {
      const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
      const n = Math.ceil(str.length / lineWidth);
      const lines = new Array(n);
      for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
        lines[i] = str.substr(o, lineWidth);
      }
      str = lines.join(type === Scalar.BLOCK_LITERAL ? "\n" : " ");
    }
    return stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
  }
};

// node_modules/yaml/browser/dist/schema/yaml-1.1/pairs.js
function resolvePairs(seq2, onError) {
  if (isSeq(seq2)) {
    for (let i = 0; i < seq2.items.length; ++i) {
      let item = seq2.items[i];
      if (isPair(item))
        continue;
      else if (isMap(item)) {
        if (item.items.length > 1)
          onError("Each pair must have its own sequence indicator");
        const pair = item.items[0] || new Pair(new Scalar(null));
        if (item.commentBefore)
          pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
        if (item.comment) {
          const cn = pair.value ?? pair.key;
          cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
        }
        item = pair;
      }
      seq2.items[i] = isPair(item) ? item : new Pair(item);
    }
  } else
    onError("Expected a sequence for this tag");
  return seq2;
}
function createPairs(schema4, iterable, ctx) {
  const { replacer } = ctx;
  const pairs2 = new YAMLSeq(schema4);
  pairs2.tag = "tag:yaml.org,2002:pairs";
  let i = 0;
  if (iterable && Symbol.iterator in Object(iterable))
    for (let it of iterable) {
      if (typeof replacer === "function")
        it = replacer.call(iterable, String(i++), it);
      let key, value;
      if (Array.isArray(it)) {
        if (it.length === 2) {
          key = it[0];
          value = it[1];
        } else
          throw new TypeError(`Expected [key, value] tuple: ${it}`);
      } else if (it && it instanceof Object) {
        const keys = Object.keys(it);
        if (keys.length === 1) {
          key = keys[0];
          value = it[key];
        } else {
          throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
        }
      } else {
        key = it;
      }
      pairs2.items.push(createPair(key, value, ctx));
    }
  return pairs2;
}
var pairs = {
  collection: "seq",
  default: false,
  tag: "tag:yaml.org,2002:pairs",
  resolve: resolvePairs,
  createNode: createPairs
};

// node_modules/yaml/browser/dist/schema/yaml-1.1/omap.js
var YAMLOMap = class _YAMLOMap extends YAMLSeq {
  constructor() {
    super();
    this.add = YAMLMap.prototype.add.bind(this);
    this.delete = YAMLMap.prototype.delete.bind(this);
    this.get = YAMLMap.prototype.get.bind(this);
    this.has = YAMLMap.prototype.has.bind(this);
    this.set = YAMLMap.prototype.set.bind(this);
    this.tag = _YAMLOMap.tag;
  }
  /**
   * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
   * but TypeScript won't allow widening the signature of a child method.
   */
  toJSON(_, ctx) {
    if (!ctx)
      return super.toJSON(_);
    const map2 = /* @__PURE__ */ new Map();
    if (ctx?.onCreate)
      ctx.onCreate(map2);
    for (const pair of this.items) {
      let key, value;
      if (isPair(pair)) {
        key = toJS(pair.key, "", ctx);
        value = toJS(pair.value, key, ctx);
      } else {
        key = toJS(pair, "", ctx);
      }
      if (map2.has(key))
        throw new Error("Ordered maps must not include duplicate keys");
      map2.set(key, value);
    }
    return map2;
  }
  static from(schema4, iterable, ctx) {
    const pairs2 = createPairs(schema4, iterable, ctx);
    const omap2 = new this();
    omap2.items = pairs2.items;
    return omap2;
  }
};
YAMLOMap.tag = "tag:yaml.org,2002:omap";
var omap = {
  collection: "seq",
  identify: (value) => value instanceof Map,
  nodeClass: YAMLOMap,
  default: false,
  tag: "tag:yaml.org,2002:omap",
  resolve(seq2, onError) {
    const pairs2 = resolvePairs(seq2, onError);
    const seenKeys = [];
    for (const { key } of pairs2.items) {
      if (isScalar(key)) {
        if (seenKeys.includes(key.value)) {
          onError(`Ordered maps must not include duplicate keys: ${key.value}`);
        } else {
          seenKeys.push(key.value);
        }
      }
    }
    return Object.assign(new YAMLOMap(), pairs2);
  },
  createNode: (schema4, iterable, ctx) => YAMLOMap.from(schema4, iterable, ctx)
};

// node_modules/yaml/browser/dist/schema/yaml-1.1/bool.js
function boolStringify({ value, source }, ctx) {
  const boolObj = value ? trueTag : falseTag;
  if (source && boolObj.test.test(source))
    return source;
  return value ? ctx.options.trueStr : ctx.options.falseStr;
}
var trueTag = {
  identify: (value) => value === true,
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
  resolve: () => new Scalar(true),
  stringify: boolStringify
};
var falseTag = {
  identify: (value) => value === false,
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
  resolve: () => new Scalar(false),
  stringify: boolStringify
};

// node_modules/yaml/browser/dist/schema/yaml-1.1/float.js
var floatNaN2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
  resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
  stringify: stringifyNumber
};
var floatExp2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "EXP",
  test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
  resolve: (str) => parseFloat(str.replace(/_/g, "")),
  stringify(node) {
    const num = Number(node.value);
    return isFinite(num) ? num.toExponential() : stringifyNumber(node);
  }
};
var float2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
  resolve(str) {
    const node = new Scalar(parseFloat(str.replace(/_/g, "")));
    const dot = str.indexOf(".");
    if (dot !== -1) {
      const f = str.substring(dot + 1).replace(/_/g, "");
      if (f[f.length - 1] === "0")
        node.minFractionDigits = f.length;
    }
    return node;
  },
  stringify: stringifyNumber
};

// node_modules/yaml/browser/dist/schema/yaml-1.1/int.js
var intIdentify3 = (value) => typeof value === "bigint" || Number.isInteger(value);
function intResolve2(str, offset, radix, { intAsBigInt }) {
  const sign = str[0];
  if (sign === "-" || sign === "+")
    offset += 1;
  str = str.substring(offset).replace(/_/g, "");
  if (intAsBigInt) {
    switch (radix) {
      case 2:
        str = `0b${str}`;
        break;
      case 8:
        str = `0o${str}`;
        break;
      case 16:
        str = `0x${str}`;
        break;
    }
    const n2 = BigInt(str);
    return sign === "-" ? BigInt(-1) * n2 : n2;
  }
  const n = parseInt(str, radix);
  return sign === "-" ? -1 * n : n;
}
function intStringify2(node, radix, prefix) {
  const { value } = node;
  if (intIdentify3(value)) {
    const str = value.toString(radix);
    return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
  }
  return stringifyNumber(node);
}
var intBin = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "BIN",
  test: /^[-+]?0b[0-1_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 2, 2, opt),
  stringify: (node) => intStringify2(node, 2, "0b")
};
var intOct2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "OCT",
  test: /^[-+]?0[0-7_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 1, 8, opt),
  stringify: (node) => intStringify2(node, 8, "0")
};
var int2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  test: /^[-+]?[0-9][0-9_]*$/,
  resolve: (str, _onError, opt) => intResolve2(str, 0, 10, opt),
  stringify: stringifyNumber
};
var intHex2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "HEX",
  test: /^[-+]?0x[0-9a-fA-F_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 2, 16, opt),
  stringify: (node) => intStringify2(node, 16, "0x")
};

// node_modules/yaml/browser/dist/schema/yaml-1.1/set.js
var YAMLSet = class _YAMLSet extends YAMLMap {
  constructor(schema4) {
    super(schema4);
    this.tag = _YAMLSet.tag;
  }
  add(key) {
    let pair;
    if (isPair(key))
      pair = key;
    else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
      pair = new Pair(key.key, null);
    else
      pair = new Pair(key, null);
    const prev = findPair(this.items, pair.key);
    if (!prev)
      this.items.push(pair);
  }
  /**
   * If `keepPair` is `true`, returns the Pair matching `key`.
   * Otherwise, returns the value of that Pair's key.
   */
  get(key, keepPair) {
    const pair = findPair(this.items, key);
    return !keepPair && isPair(pair) ? isScalar(pair.key) ? pair.key.value : pair.key : pair;
  }
  set(key, value) {
    if (typeof value !== "boolean")
      throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
    const prev = findPair(this.items, key);
    if (prev && !value) {
      this.items.splice(this.items.indexOf(prev), 1);
    } else if (!prev && value) {
      this.items.push(new Pair(key));
    }
  }
  toJSON(_, ctx) {
    return super.toJSON(_, ctx, Set);
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    if (this.hasAllNullValues(true))
      return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
    else
      throw new Error("Set items must all have null values");
  }
  static from(schema4, iterable, ctx) {
    const { replacer } = ctx;
    const set2 = new this(schema4);
    if (iterable && Symbol.iterator in Object(iterable))
      for (let value of iterable) {
        if (typeof replacer === "function")
          value = replacer.call(iterable, value, value);
        set2.items.push(createPair(value, null, ctx));
      }
    return set2;
  }
};
YAMLSet.tag = "tag:yaml.org,2002:set";
var set = {
  collection: "map",
  identify: (value) => value instanceof Set,
  nodeClass: YAMLSet,
  default: false,
  tag: "tag:yaml.org,2002:set",
  createNode: (schema4, iterable, ctx) => YAMLSet.from(schema4, iterable, ctx),
  resolve(map2, onError) {
    if (isMap(map2)) {
      if (map2.hasAllNullValues(true))
        return Object.assign(new YAMLSet(), map2);
      else
        onError("Set items must all have null values");
    } else
      onError("Expected a mapping for this tag");
    return map2;
  }
};

// node_modules/yaml/browser/dist/schema/yaml-1.1/timestamp.js
function parseSexagesimal(str, asBigInt) {
  const sign = str[0];
  const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
  const num = (n) => asBigInt ? BigInt(n) : Number(n);
  const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
  return sign === "-" ? num(-1) * res : res;
}
function stringifySexagesimal(node) {
  let { value } = node;
  let num = (n) => n;
  if (typeof value === "bigint")
    num = (n) => BigInt(n);
  else if (isNaN(value) || !isFinite(value))
    return stringifyNumber(node);
  let sign = "";
  if (value < 0) {
    sign = "-";
    value *= num(-1);
  }
  const _60 = num(60);
  const parts = [value % _60];
  if (value < 60) {
    parts.unshift(0);
  } else {
    value = (value - parts[0]) / _60;
    parts.unshift(value % _60);
    if (value >= 60) {
      value = (value - parts[0]) / _60;
      parts.unshift(value);
    }
  }
  return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
}
var intTime = {
  identify: (value) => typeof value === "bigint" || Number.isInteger(value),
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "TIME",
  test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
  resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
  stringify: stringifySexagesimal
};
var floatTime = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "TIME",
  test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
  resolve: (str) => parseSexagesimal(str, false),
  stringify: stringifySexagesimal
};
var timestamp = {
  identify: (value) => value instanceof Date,
  default: true,
  tag: "tag:yaml.org,2002:timestamp",
  // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
  // may be omitted altogether, resulting in a date format. In such a case, the time part is
  // assumed to be 00:00:00Z (start of day, UTC).
  test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
  resolve(str) {
    const match = str.match(timestamp.test);
    if (!match)
      throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
    const [, year, month, day, hour, minute, second] = match.map(Number);
    const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
    let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
    const tz = match[8];
    if (tz && tz !== "Z") {
      let d = parseSexagesimal(tz, false);
      if (Math.abs(d) < 30)
        d *= 60;
      date -= 6e4 * d;
    }
    return new Date(date);
  },
  stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
};

// node_modules/yaml/browser/dist/schema/yaml-1.1/schema.js
var schema3 = [
  map,
  seq,
  string,
  nullTag,
  trueTag,
  falseTag,
  intBin,
  intOct2,
  int2,
  intHex2,
  floatNaN2,
  floatExp2,
  float2,
  binary,
  merge,
  omap,
  pairs,
  set,
  intTime,
  floatTime,
  timestamp
];

// node_modules/yaml/browser/dist/schema/tags.js
var schemas = /* @__PURE__ */ new Map([
  ["core", schema],
  ["failsafe", [map, seq, string]],
  ["json", schema2],
  ["yaml11", schema3],
  ["yaml-1.1", schema3]
]);
var tagsByName = {
  binary,
  bool: boolTag,
  float,
  floatExp,
  floatNaN,
  floatTime,
  int,
  intHex,
  intOct,
  intTime,
  map,
  merge,
  null: nullTag,
  omap,
  pairs,
  seq,
  set,
  timestamp
};
var coreKnownTags = {
  "tag:yaml.org,2002:binary": binary,
  "tag:yaml.org,2002:merge": merge,
  "tag:yaml.org,2002:omap": omap,
  "tag:yaml.org,2002:pairs": pairs,
  "tag:yaml.org,2002:set": set,
  "tag:yaml.org,2002:timestamp": timestamp
};
function getTags(customTags, schemaName, addMergeTag) {
  const schemaTags = schemas.get(schemaName);
  if (schemaTags && !customTags) {
    return addMergeTag && !schemaTags.includes(merge) ? schemaTags.concat(merge) : schemaTags.slice();
  }
  let tags = schemaTags;
  if (!tags) {
    if (Array.isArray(customTags))
      tags = [];
    else {
      const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
      throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
    }
  }
  if (Array.isArray(customTags)) {
    for (const tag of customTags)
      tags = tags.concat(tag);
  } else if (typeof customTags === "function") {
    tags = customTags(tags.slice());
  }
  if (addMergeTag)
    tags = tags.concat(merge);
  return tags.reduce((tags2, tag) => {
    const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
    if (!tagObj) {
      const tagName = JSON.stringify(tag);
      const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
      throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
    }
    if (!tags2.includes(tagObj))
      tags2.push(tagObj);
    return tags2;
  }, []);
}

// node_modules/yaml/browser/dist/schema/Schema.js
var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
var Schema = class _Schema {
  constructor({ compat, customTags, merge: merge2, resolveKnownTags, schema: schema4, sortMapEntries, toStringDefaults }) {
    this.compat = Array.isArray(compat) ? getTags(compat, "compat") : compat ? getTags(null, compat) : null;
    this.name = typeof schema4 === "string" && schema4 || "core";
    this.knownTags = resolveKnownTags ? coreKnownTags : {};
    this.tags = getTags(customTags, this.name, merge2);
    this.toStringOptions = toStringDefaults ?? null;
    Object.defineProperty(this, MAP, { value: map });
    Object.defineProperty(this, SCALAR, { value: string });
    Object.defineProperty(this, SEQ, { value: seq });
    this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
  }
  clone() {
    const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
    copy.tags = this.tags.slice();
    return copy;
  }
};

// node_modules/yaml/browser/dist/stringify/stringifyDocument.js
function stringifyDocument(doc, options2) {
  const lines = [];
  let hasDirectives = options2.directives === true;
  if (options2.directives !== false && doc.directives) {
    const dir = doc.directives.toString(doc);
    if (dir) {
      lines.push(dir);
      hasDirectives = true;
    } else if (doc.directives.docStart)
      hasDirectives = true;
  }
  if (hasDirectives)
    lines.push("---");
  const ctx = createStringifyContext(doc, options2);
  const { commentString } = ctx.options;
  if (doc.commentBefore) {
    if (lines.length !== 1)
      lines.unshift("");
    const cs = commentString(doc.commentBefore);
    lines.unshift(indentComment(cs, ""));
  }
  let chompKeep = false;
  let contentComment = null;
  if (doc.contents) {
    if (isNode(doc.contents)) {
      if (doc.contents.spaceBefore && hasDirectives)
        lines.push("");
      if (doc.contents.commentBefore) {
        const cs = commentString(doc.contents.commentBefore);
        lines.push(indentComment(cs, ""));
      }
      ctx.forceBlockIndent = !!doc.comment;
      contentComment = doc.contents.comment;
    }
    const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
    let body = stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
    if (contentComment)
      body += lineComment(body, "", commentString(contentComment));
    if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
      lines[lines.length - 1] = `--- ${body}`;
    } else
      lines.push(body);
  } else {
    lines.push(stringify(doc.contents, ctx));
  }
  if (doc.directives?.docEnd) {
    if (doc.comment) {
      const cs = commentString(doc.comment);
      if (cs.includes("\n")) {
        lines.push("...");
        lines.push(indentComment(cs, ""));
      } else {
        lines.push(`... ${cs}`);
      }
    } else {
      lines.push("...");
    }
  } else {
    let dc = doc.comment;
    if (dc && chompKeep)
      dc = dc.replace(/^\n+/, "");
    if (dc) {
      if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
        lines.push("");
      lines.push(indentComment(commentString(dc), ""));
    }
  }
  return lines.join("\n") + "\n";
}

// node_modules/yaml/browser/dist/doc/Document.js
var Document = class _Document {
  constructor(value, replacer, options2) {
    this.commentBefore = null;
    this.comment = null;
    this.errors = [];
    this.warnings = [];
    Object.defineProperty(this, NODE_TYPE, { value: DOC });
    let _replacer = null;
    if (typeof replacer === "function" || Array.isArray(replacer)) {
      _replacer = replacer;
    } else if (options2 === void 0 && replacer) {
      options2 = replacer;
      replacer = void 0;
    }
    const opt = Object.assign({
      intAsBigInt: false,
      keepSourceTokens: false,
      logLevel: "warn",
      prettyErrors: true,
      strict: true,
      stringKeys: false,
      uniqueKeys: true,
      version: "1.2"
    }, options2);
    this.options = opt;
    let { version } = opt;
    if (options2?._directives) {
      this.directives = options2._directives.atDocument();
      if (this.directives.yaml.explicit)
        version = this.directives.yaml.version;
    } else
      this.directives = new Directives({ version });
    this.setSchema(version, options2);
    this.contents = value === void 0 ? null : this.createNode(value, _replacer, options2);
  }
  /**
   * Create a deep copy of this Document and its contents.
   *
   * Custom Node values that inherit from `Object` still refer to their original instances.
   */
  clone() {
    const copy = Object.create(_Document.prototype, {
      [NODE_TYPE]: { value: DOC }
    });
    copy.commentBefore = this.commentBefore;
    copy.comment = this.comment;
    copy.errors = this.errors.slice();
    copy.warnings = this.warnings.slice();
    copy.options = Object.assign({}, this.options);
    if (this.directives)
      copy.directives = this.directives.clone();
    copy.schema = this.schema.clone();
    copy.contents = isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /** Adds a value to the document. */
  add(value) {
    if (assertCollection(this.contents))
      this.contents.add(value);
  }
  /** Adds a value to the document. */
  addIn(path, value) {
    if (assertCollection(this.contents))
      this.contents.addIn(path, value);
  }
  /**
   * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
   *
   * If `node` already has an anchor, `name` is ignored.
   * Otherwise, the `node.anchor` value will be set to `name`,
   * or if an anchor with that name is already present in the document,
   * `name` will be used as a prefix for a new unique anchor.
   * If `name` is undefined, the generated anchor will use 'a' as a prefix.
   */
  createAlias(node, name) {
    if (!node.anchor) {
      const prev = anchorNames(this);
      node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
      !name || prev.has(name) ? findNewAnchor(name || "a", prev) : name;
    }
    return new Alias(node.anchor);
  }
  createNode(value, replacer, options2) {
    let _replacer = void 0;
    if (typeof replacer === "function") {
      value = replacer.call({ "": value }, "", value);
      _replacer = replacer;
    } else if (Array.isArray(replacer)) {
      const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
      const asStr = replacer.filter(keyToStr).map(String);
      if (asStr.length > 0)
        replacer = replacer.concat(asStr);
      _replacer = replacer;
    } else if (options2 === void 0 && replacer) {
      options2 = replacer;
      replacer = void 0;
    }
    const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options2 ?? {};
    const { onAnchor, setAnchors, sourceObjects } = createNodeAnchors(
      this,
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
      anchorPrefix || "a"
    );
    const ctx = {
      aliasDuplicateObjects: aliasDuplicateObjects ?? true,
      keepUndefined: keepUndefined ?? false,
      onAnchor,
      onTagObj,
      replacer: _replacer,
      schema: this.schema,
      sourceObjects
    };
    const node = createNode(value, tag, ctx);
    if (flow && isCollection(node))
      node.flow = true;
    setAnchors();
    return node;
  }
  /**
   * Convert a key and a value into a `Pair` using the current schema,
   * recursively wrapping all values as `Scalar` or `Collection` nodes.
   */
  createPair(key, value, options2 = {}) {
    const k = this.createNode(key, null, options2);
    const v = this.createNode(value, null, options2);
    return new Pair(k, v);
  }
  /**
   * Removes a value from the document.
   * @returns `true` if the item was found and removed.
   */
  delete(key) {
    return assertCollection(this.contents) ? this.contents.delete(key) : false;
  }
  /**
   * Removes a value from the document.
   * @returns `true` if the item was found and removed.
   */
  deleteIn(path) {
    if (isEmptyPath(path)) {
      if (this.contents == null)
        return false;
      this.contents = null;
      return true;
    }
    return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
  }
  /**
   * Returns item at `key`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  get(key, keepScalar) {
    return isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
  }
  /**
   * Returns item at `path`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  getIn(path, keepScalar) {
    if (isEmptyPath(path))
      return !keepScalar && isScalar(this.contents) ? this.contents.value : this.contents;
    return isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
  }
  /**
   * Checks if the document includes a value with the key `key`.
   */
  has(key) {
    return isCollection(this.contents) ? this.contents.has(key) : false;
  }
  /**
   * Checks if the document includes a value at `path`.
   */
  hasIn(path) {
    if (isEmptyPath(path))
      return this.contents !== void 0;
    return isCollection(this.contents) ? this.contents.hasIn(path) : false;
  }
  /**
   * Sets a value in this document. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  set(key, value) {
    if (this.contents == null) {
      this.contents = collectionFromPath(this.schema, [key], value);
    } else if (assertCollection(this.contents)) {
      this.contents.set(key, value);
    }
  }
  /**
   * Sets a value in this document. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  setIn(path, value) {
    if (isEmptyPath(path)) {
      this.contents = value;
    } else if (this.contents == null) {
      this.contents = collectionFromPath(this.schema, Array.from(path), value);
    } else if (assertCollection(this.contents)) {
      this.contents.setIn(path, value);
    }
  }
  /**
   * Change the YAML version and schema used by the document.
   * A `null` version disables support for directives, explicit tags, anchors, and aliases.
   * It also requires the `schema` option to be given as a `Schema` instance value.
   *
   * Overrides all previously set schema options.
   */
  setSchema(version, options2 = {}) {
    if (typeof version === "number")
      version = String(version);
    let opt;
    switch (version) {
      case "1.1":
        if (this.directives)
          this.directives.yaml.version = "1.1";
        else
          this.directives = new Directives({ version: "1.1" });
        opt = { resolveKnownTags: false, schema: "yaml-1.1" };
        break;
      case "1.2":
      case "next":
        if (this.directives)
          this.directives.yaml.version = version;
        else
          this.directives = new Directives({ version });
        opt = { resolveKnownTags: true, schema: "core" };
        break;
      case null:
        if (this.directives)
          delete this.directives;
        opt = null;
        break;
      default: {
        const sv = JSON.stringify(version);
        throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
      }
    }
    if (options2.schema instanceof Object)
      this.schema = options2.schema;
    else if (opt)
      this.schema = new Schema(Object.assign(opt, options2));
    else
      throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
  }
  // json & jsonArg are only used from toJSON()
  toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
    const ctx = {
      anchors: /* @__PURE__ */ new Map(),
      doc: this,
      keep: !json,
      mapAsMap: mapAsMap === true,
      mapKeyWarned: false,
      maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
    };
    const res = toJS(this.contents, jsonArg ?? "", ctx);
    if (typeof onAnchor === "function")
      for (const { count, res: res2 } of ctx.anchors.values())
        onAnchor(res2, count);
    return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
  }
  /**
   * A JSON representation of the document `contents`.
   *
   * @param jsonArg Used by `JSON.stringify` to indicate the array index or
   *   property name.
   */
  toJSON(jsonArg, onAnchor) {
    return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
  }
  /** A YAML representation of the document. */
  toString(options2 = {}) {
    if (this.errors.length > 0)
      throw new Error("Document with errors cannot be stringified");
    if ("indent" in options2 && (!Number.isInteger(options2.indent) || Number(options2.indent) <= 0)) {
      const s = JSON.stringify(options2.indent);
      throw new Error(`"indent" option must be a positive integer, not ${s}`);
    }
    return stringifyDocument(this, options2);
  }
};
function assertCollection(contents) {
  if (isCollection(contents))
    return true;
  throw new Error("Expected a YAML collection as document contents");
}

// node_modules/yaml/browser/dist/errors.js
var YAMLError = class extends Error {
  constructor(name, pos, code, message) {
    super();
    this.name = name;
    this.code = code;
    this.message = message;
    this.pos = pos;
  }
};
var YAMLParseError = class extends YAMLError {
  constructor(pos, code, message) {
    super("YAMLParseError", pos, code, message);
  }
};
var YAMLWarning = class extends YAMLError {
  constructor(pos, code, message) {
    super("YAMLWarning", pos, code, message);
  }
};
var prettifyError = (src, lc) => (error) => {
  if (error.pos[0] === -1)
    return;
  error.linePos = error.pos.map((pos) => lc.linePos(pos));
  const { line, col } = error.linePos[0];
  error.message += ` at line ${line}, column ${col}`;
  let ci = col - 1;
  let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
  if (ci >= 60 && lineStr.length > 80) {
    const trimStart = Math.min(ci - 39, lineStr.length - 79);
    lineStr = "…" + lineStr.substring(trimStart);
    ci -= trimStart - 1;
  }
  if (lineStr.length > 80)
    lineStr = lineStr.substring(0, 79) + "…";
  if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
    let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
    if (prev.length > 80)
      prev = prev.substring(0, 79) + "…\n";
    lineStr = prev + lineStr;
  }
  if (/[^ ]/.test(lineStr)) {
    let count = 1;
    const end = error.linePos[1];
    if (end?.line === line && end.col > col) {
      count = Math.max(1, Math.min(end.col - col, 80 - ci));
    }
    const pointer = " ".repeat(ci) + "^".repeat(count);
    error.message += `:

${lineStr}
${pointer}
`;
  }
};

// node_modules/yaml/browser/dist/compose/resolve-props.js
function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
  let spaceBefore = false;
  let atNewline = startOnNewline;
  let hasSpace = startOnNewline;
  let comment = "";
  let commentSep = "";
  let hasNewline = false;
  let reqSpace = false;
  let tab = null;
  let anchor = null;
  let tag = null;
  let newlineAfterProp = null;
  let comma = null;
  let found = null;
  let start = null;
  for (const token of tokens) {
    if (reqSpace) {
      if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
        onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      reqSpace = false;
    }
    if (tab) {
      if (atNewline && token.type !== "comment" && token.type !== "newline") {
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      }
      tab = null;
    }
    switch (token.type) {
      case "space":
        if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
          tab = token;
        }
        hasSpace = true;
        break;
      case "comment": {
        if (!hasSpace)
          onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
        const cb = token.source.substring(1) || " ";
        if (!comment)
          comment = cb;
        else
          comment += commentSep + cb;
        commentSep = "";
        atNewline = false;
        break;
      }
      case "newline":
        if (atNewline) {
          if (comment)
            comment += token.source;
          else if (!found || indicator !== "seq-item-ind")
            spaceBefore = true;
        } else
          commentSep += token.source;
        atNewline = true;
        hasNewline = true;
        if (anchor || tag)
          newlineAfterProp = token;
        hasSpace = true;
        break;
      case "anchor":
        if (anchor)
          onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
        if (token.source.endsWith(":"))
          onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
        anchor = token;
        start ?? (start = token.offset);
        atNewline = false;
        hasSpace = false;
        reqSpace = true;
        break;
      case "tag": {
        if (tag)
          onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
        tag = token;
        start ?? (start = token.offset);
        atNewline = false;
        hasSpace = false;
        reqSpace = true;
        break;
      }
      case indicator:
        if (anchor || tag)
          onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
        if (found)
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
        found = token;
        atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
        hasSpace = false;
        break;
      case "comma":
        if (flow) {
          if (comma)
            onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
          comma = token;
          atNewline = false;
          hasSpace = false;
          break;
        }
      // else fallthrough
      default:
        onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
        atNewline = false;
        hasSpace = false;
    }
  }
  const last = tokens[tokens.length - 1];
  const end = last ? last.offset + last.source.length : offset;
  if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
    onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
  }
  if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
    onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
  return {
    comma,
    found,
    spaceBefore,
    comment,
    hasNewline,
    anchor,
    tag,
    newlineAfterProp,
    end,
    start: start ?? end
  };
}

// node_modules/yaml/browser/dist/compose/util-contains-newline.js
function containsNewline(key) {
  if (!key)
    return null;
  switch (key.type) {
    case "alias":
    case "scalar":
    case "double-quoted-scalar":
    case "single-quoted-scalar":
      if (key.source.includes("\n"))
        return true;
      if (key.end) {
        for (const st of key.end)
          if (st.type === "newline")
            return true;
      }
      return false;
    case "flow-collection":
      for (const it of key.items) {
        for (const st of it.start)
          if (st.type === "newline")
            return true;
        if (it.sep) {
          for (const st of it.sep)
            if (st.type === "newline")
              return true;
        }
        if (containsNewline(it.key) || containsNewline(it.value))
          return true;
      }
      return false;
    default:
      return true;
  }
}

// node_modules/yaml/browser/dist/compose/util-flow-indent-check.js
function flowIndentCheck(indent, fc, onError) {
  if (fc?.type === "flow-collection") {
    const end = fc.end[0];
    if (end.indent === indent && (end.source === "]" || end.source === "}") && containsNewline(fc)) {
      const msg = "Flow end indicator should be more indented than parent";
      onError(end, "BAD_INDENT", msg, true);
    }
  }
}

// node_modules/yaml/browser/dist/compose/util-map-includes.js
function mapIncludes(ctx, items, search) {
  const { uniqueKeys } = ctx.options;
  if (uniqueKeys === false)
    return false;
  const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || isScalar(a) && isScalar(b) && a.value === b.value;
  return items.some((pair) => isEqual(pair.key, search));
}

// node_modules/yaml/browser/dist/compose/resolve-block-map.js
var startColMsg = "All mapping items must start at the same column";
function resolveBlockMap({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, bm, onError, tag) {
  const NodeClass = tag?.nodeClass ?? YAMLMap;
  const map2 = new NodeClass(ctx.schema);
  if (ctx.atRoot)
    ctx.atRoot = false;
  let offset = bm.offset;
  let commentEnd = null;
  for (const collItem of bm.items) {
    const { start, key, sep, value } = collItem;
    const keyProps = resolveProps(start, {
      indicator: "explicit-key-ind",
      next: key ?? sep?.[0],
      offset,
      onError,
      parentIndent: bm.indent,
      startOnNewline: true
    });
    const implicitKey = !keyProps.found;
    if (implicitKey) {
      if (key) {
        if (key.type === "block-seq")
          onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
        else if ("indent" in key && key.indent !== bm.indent)
          onError(offset, "BAD_INDENT", startColMsg);
      }
      if (!keyProps.anchor && !keyProps.tag && !sep) {
        commentEnd = keyProps.end;
        if (keyProps.comment) {
          if (map2.comment)
            map2.comment += "\n" + keyProps.comment;
          else
            map2.comment = keyProps.comment;
        }
        continue;
      }
      if (keyProps.newlineAfterProp || containsNewline(key)) {
        onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
      }
    } else if (keyProps.found?.indent !== bm.indent) {
      onError(offset, "BAD_INDENT", startColMsg);
    }
    ctx.atKey = true;
    const keyStart = keyProps.end;
    const keyNode = key ? composeNode2(ctx, key, keyProps, onError) : composeEmptyNode2(ctx, keyStart, start, null, keyProps, onError);
    if (ctx.schema.compat)
      flowIndentCheck(bm.indent, key, onError);
    ctx.atKey = false;
    if (mapIncludes(ctx, map2.items, keyNode))
      onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
    const valueProps = resolveProps(sep ?? [], {
      indicator: "map-value-ind",
      next: value,
      offset: keyNode.range[2],
      onError,
      parentIndent: bm.indent,
      startOnNewline: !key || key.type === "block-scalar"
    });
    offset = valueProps.end;
    if (valueProps.found) {
      if (implicitKey) {
        if (value?.type === "block-map" && !valueProps.hasNewline)
          onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
        if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
          onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
      }
      const valueNode = value ? composeNode2(ctx, value, valueProps, onError) : composeEmptyNode2(ctx, offset, sep, null, valueProps, onError);
      if (ctx.schema.compat)
        flowIndentCheck(bm.indent, value, onError);
      offset = valueNode.range[2];
      const pair = new Pair(keyNode, valueNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      map2.items.push(pair);
    } else {
      if (implicitKey)
        onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
      if (valueProps.comment) {
        if (keyNode.comment)
          keyNode.comment += "\n" + valueProps.comment;
        else
          keyNode.comment = valueProps.comment;
      }
      const pair = new Pair(keyNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      map2.items.push(pair);
    }
  }
  if (commentEnd && commentEnd < offset)
    onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
  map2.range = [bm.offset, offset, commentEnd ?? offset];
  return map2;
}

// node_modules/yaml/browser/dist/compose/resolve-block-seq.js
function resolveBlockSeq({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, bs, onError, tag) {
  const NodeClass = tag?.nodeClass ?? YAMLSeq;
  const seq2 = new NodeClass(ctx.schema);
  if (ctx.atRoot)
    ctx.atRoot = false;
  if (ctx.atKey)
    ctx.atKey = false;
  let offset = bs.offset;
  let commentEnd = null;
  for (const { start, value } of bs.items) {
    const props = resolveProps(start, {
      indicator: "seq-item-ind",
      next: value,
      offset,
      onError,
      parentIndent: bs.indent,
      startOnNewline: true
    });
    if (!props.found) {
      if (props.anchor || props.tag || value) {
        if (value?.type === "block-seq")
          onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
        else
          onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
      } else {
        commentEnd = props.end;
        if (props.comment)
          seq2.comment = props.comment;
        continue;
      }
    }
    const node = value ? composeNode2(ctx, value, props, onError) : composeEmptyNode2(ctx, props.end, start, null, props, onError);
    if (ctx.schema.compat)
      flowIndentCheck(bs.indent, value, onError);
    offset = node.range[2];
    seq2.items.push(node);
  }
  seq2.range = [bs.offset, offset, commentEnd ?? offset];
  return seq2;
}

// node_modules/yaml/browser/dist/compose/resolve-end.js
function resolveEnd(end, offset, reqSpace, onError) {
  let comment = "";
  if (end) {
    let hasSpace = false;
    let sep = "";
    for (const token of end) {
      const { source, type } = token;
      switch (type) {
        case "space":
          hasSpace = true;
          break;
        case "comment": {
          if (reqSpace && !hasSpace)
            onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
          const cb = source.substring(1) || " ";
          if (!comment)
            comment = cb;
          else
            comment += sep + cb;
          sep = "";
          break;
        }
        case "newline":
          if (comment)
            sep += source;
          hasSpace = true;
          break;
        default:
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
      }
      offset += source.length;
    }
  }
  return { comment, offset };
}

// node_modules/yaml/browser/dist/compose/resolve-flow-collection.js
var blockMsg = "Block collections are not allowed within flow collections";
var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
function resolveFlowCollection({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, fc, onError, tag) {
  const isMap2 = fc.start.source === "{";
  const fcName = isMap2 ? "flow map" : "flow sequence";
  const NodeClass = tag?.nodeClass ?? (isMap2 ? YAMLMap : YAMLSeq);
  const coll = new NodeClass(ctx.schema);
  coll.flow = true;
  const atRoot = ctx.atRoot;
  if (atRoot)
    ctx.atRoot = false;
  if (ctx.atKey)
    ctx.atKey = false;
  let offset = fc.offset + fc.start.source.length;
  for (let i = 0; i < fc.items.length; ++i) {
    const collItem = fc.items[i];
    const { start, key, sep, value } = collItem;
    const props = resolveProps(start, {
      flow: fcName,
      indicator: "explicit-key-ind",
      next: key ?? sep?.[0],
      offset,
      onError,
      parentIndent: fc.indent,
      startOnNewline: false
    });
    if (!props.found) {
      if (!props.anchor && !props.tag && !sep && !value) {
        if (i === 0 && props.comma)
          onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        else if (i < fc.items.length - 1)
          onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
        if (props.comment) {
          if (coll.comment)
            coll.comment += "\n" + props.comment;
          else
            coll.comment = props.comment;
        }
        offset = props.end;
        continue;
      }
      if (!isMap2 && ctx.options.strict && containsNewline(key))
        onError(
          key,
          // checked by containsNewline()
          "MULTILINE_IMPLICIT_KEY",
          "Implicit keys of flow sequence pairs need to be on a single line"
        );
    }
    if (i === 0) {
      if (props.comma)
        onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
    } else {
      if (!props.comma)
        onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
      if (props.comment) {
        let prevItemComment = "";
        loop: for (const st of start) {
          switch (st.type) {
            case "comma":
            case "space":
              break;
            case "comment":
              prevItemComment = st.source.substring(1);
              break loop;
            default:
              break loop;
          }
        }
        if (prevItemComment) {
          let prev = coll.items[coll.items.length - 1];
          if (isPair(prev))
            prev = prev.value ?? prev.key;
          if (prev.comment)
            prev.comment += "\n" + prevItemComment;
          else
            prev.comment = prevItemComment;
          props.comment = props.comment.substring(prevItemComment.length + 1);
        }
      }
    }
    if (!isMap2 && !sep && !props.found) {
      const valueNode = value ? composeNode2(ctx, value, props, onError) : composeEmptyNode2(ctx, props.end, sep, null, props, onError);
      coll.items.push(valueNode);
      offset = valueNode.range[2];
      if (isBlock(value))
        onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
    } else {
      ctx.atKey = true;
      const keyStart = props.end;
      const keyNode = key ? composeNode2(ctx, key, props, onError) : composeEmptyNode2(ctx, keyStart, start, null, props, onError);
      if (isBlock(key))
        onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
      ctx.atKey = false;
      const valueProps = resolveProps(sep ?? [], {
        flow: fcName,
        indicator: "map-value-ind",
        next: value,
        offset: keyNode.range[2],
        onError,
        parentIndent: fc.indent,
        startOnNewline: false
      });
      if (valueProps.found) {
        if (!isMap2 && !props.found && ctx.options.strict) {
          if (sep)
            for (const st of sep) {
              if (st === valueProps.found)
                break;
              if (st.type === "newline") {
                onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                break;
              }
            }
          if (props.start < valueProps.found.offset - 1024)
            onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
        }
      } else if (value) {
        if ("source" in value && value.source?.[0] === ":")
          onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
        else
          onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
      }
      const valueNode = value ? composeNode2(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode2(ctx, valueProps.end, sep, null, valueProps, onError) : null;
      if (valueNode) {
        if (isBlock(value))
          onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
      } else if (valueProps.comment) {
        if (keyNode.comment)
          keyNode.comment += "\n" + valueProps.comment;
        else
          keyNode.comment = valueProps.comment;
      }
      const pair = new Pair(keyNode, valueNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      if (isMap2) {
        const map2 = coll;
        if (mapIncludes(ctx, map2.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        map2.items.push(pair);
      } else {
        const map2 = new YAMLMap(ctx.schema);
        map2.flow = true;
        map2.items.push(pair);
        const endRange = (valueNode ?? keyNode).range;
        map2.range = [keyNode.range[0], endRange[1], endRange[2]];
        coll.items.push(map2);
      }
      offset = valueNode ? valueNode.range[2] : valueProps.end;
    }
  }
  const expectedEnd = isMap2 ? "}" : "]";
  const [ce, ...ee] = fc.end;
  let cePos = offset;
  if (ce?.source === expectedEnd)
    cePos = ce.offset + ce.source.length;
  else {
    const name = fcName[0].toUpperCase() + fcName.substring(1);
    const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
    onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
    if (ce && ce.source.length !== 1)
      ee.unshift(ce);
  }
  if (ee.length > 0) {
    const end = resolveEnd(ee, cePos, ctx.options.strict, onError);
    if (end.comment) {
      if (coll.comment)
        coll.comment += "\n" + end.comment;
      else
        coll.comment = end.comment;
    }
    coll.range = [fc.offset, cePos, end.offset];
  } else {
    coll.range = [fc.offset, cePos, cePos];
  }
  return coll;
}

// node_modules/yaml/browser/dist/compose/compose-collection.js
function resolveCollection(CN2, ctx, token, onError, tagName, tag) {
  const coll = token.type === "block-map" ? resolveBlockMap(CN2, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq(CN2, ctx, token, onError, tag) : resolveFlowCollection(CN2, ctx, token, onError, tag);
  const Coll = coll.constructor;
  if (tagName === "!" || tagName === Coll.tagName) {
    coll.tag = Coll.tagName;
    return coll;
  }
  if (tagName)
    coll.tag = tagName;
  return coll;
}
function composeCollection(CN2, ctx, token, props, onError) {
  const tagToken = props.tag;
  const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
  if (token.type === "block-seq") {
    const { anchor, newlineAfterProp: nl } = props;
    const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
    if (lastProp && (!nl || nl.offset < lastProp.offset)) {
      const message = "Missing newline after block sequence props";
      onError(lastProp, "MISSING_CHAR", message);
    }
  }
  const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
  if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.tagName && expType === "seq") {
    return resolveCollection(CN2, ctx, token, onError, tagName);
  }
  let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
  if (!tag) {
    const kt = ctx.schema.knownTags[tagName];
    if (kt?.collection === expType) {
      ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
      tag = kt;
    } else {
      if (kt) {
        onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
      } else {
        onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
      }
      return resolveCollection(CN2, ctx, token, onError, tagName);
    }
  }
  const coll = resolveCollection(CN2, ctx, token, onError, tagName, tag);
  const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
  const node = isNode(res) ? res : new Scalar(res);
  node.range = coll.range;
  node.tag = tagName;
  if (tag?.format)
    node.format = tag.format;
  return node;
}

// node_modules/yaml/browser/dist/compose/resolve-block-scalar.js
function resolveBlockScalar(ctx, scalar, onError) {
  const start = scalar.offset;
  const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
  if (!header)
    return { value: "", type: null, comment: "", range: [start, start, start] };
  const type = header.mode === ">" ? Scalar.BLOCK_FOLDED : Scalar.BLOCK_LITERAL;
  const lines = scalar.source ? splitLines(scalar.source) : [];
  let chompStart = lines.length;
  for (let i = lines.length - 1; i >= 0; --i) {
    const content = lines[i][1];
    if (content === "" || content === "\r")
      chompStart = i;
    else
      break;
  }
  if (chompStart === 0) {
    const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
    let end2 = start + header.length;
    if (scalar.source)
      end2 += scalar.source.length;
    return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
  }
  let trimIndent = scalar.indent + header.indent;
  let offset = scalar.offset + header.length;
  let contentStart = 0;
  for (let i = 0; i < chompStart; ++i) {
    const [indent, content] = lines[i];
    if (content === "" || content === "\r") {
      if (header.indent === 0 && indent.length > trimIndent)
        trimIndent = indent.length;
    } else {
      if (indent.length < trimIndent) {
        const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
        onError(offset + indent.length, "MISSING_CHAR", message);
      }
      if (header.indent === 0)
        trimIndent = indent.length;
      contentStart = i;
      if (trimIndent === 0 && !ctx.atRoot) {
        const message = "Block scalar values in collections must be indented";
        onError(offset, "BAD_INDENT", message);
      }
      break;
    }
    offset += indent.length + content.length + 1;
  }
  for (let i = lines.length - 1; i >= chompStart; --i) {
    if (lines[i][0].length > trimIndent)
      chompStart = i + 1;
  }
  let value = "";
  let sep = "";
  let prevMoreIndented = false;
  for (let i = 0; i < contentStart; ++i)
    value += lines[i][0].slice(trimIndent) + "\n";
  for (let i = contentStart; i < chompStart; ++i) {
    let [indent, content] = lines[i];
    offset += indent.length + content.length + 1;
    const crlf = content[content.length - 1] === "\r";
    if (crlf)
      content = content.slice(0, -1);
    if (content && indent.length < trimIndent) {
      const src = header.indent ? "explicit indentation indicator" : "first line";
      const message = `Block scalar lines must not be less indented than their ${src}`;
      onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
      indent = "";
    }
    if (type === Scalar.BLOCK_LITERAL) {
      value += sep + indent.slice(trimIndent) + content;
      sep = "\n";
    } else if (indent.length > trimIndent || content[0] === "	") {
      if (sep === " ")
        sep = "\n";
      else if (!prevMoreIndented && sep === "\n")
        sep = "\n\n";
      value += sep + indent.slice(trimIndent) + content;
      sep = "\n";
      prevMoreIndented = true;
    } else if (content === "") {
      if (sep === "\n")
        value += "\n";
      else
        sep = "\n";
    } else {
      value += sep + content;
      sep = " ";
      prevMoreIndented = false;
    }
  }
  switch (header.chomp) {
    case "-":
      break;
    case "+":
      for (let i = chompStart; i < lines.length; ++i)
        value += "\n" + lines[i][0].slice(trimIndent);
      if (value[value.length - 1] !== "\n")
        value += "\n";
      break;
    default:
      value += "\n";
  }
  const end = start + header.length + scalar.source.length;
  return { value, type, comment: header.comment, range: [start, end, end] };
}
function parseBlockScalarHeader({ offset, props }, strict, onError) {
  if (props[0].type !== "block-scalar-header") {
    onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
    return null;
  }
  const { source } = props[0];
  const mode = source[0];
  let indent = 0;
  let chomp = "";
  let error = -1;
  for (let i = 1; i < source.length; ++i) {
    const ch = source[i];
    if (!chomp && (ch === "-" || ch === "+"))
      chomp = ch;
    else {
      const n = Number(ch);
      if (!indent && n)
        indent = n;
      else if (error === -1)
        error = offset + i;
    }
  }
  if (error !== -1)
    onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
  let hasSpace = false;
  let comment = "";
  let length = source.length;
  for (let i = 1; i < props.length; ++i) {
    const token = props[i];
    switch (token.type) {
      case "space":
        hasSpace = true;
      // fallthrough
      case "newline":
        length += token.source.length;
        break;
      case "comment":
        if (strict && !hasSpace) {
          const message = "Comments must be separated from other tokens by white space characters";
          onError(token, "MISSING_CHAR", message);
        }
        length += token.source.length;
        comment = token.source.substring(1);
        break;
      case "error":
        onError(token, "UNEXPECTED_TOKEN", token.message);
        length += token.source.length;
        break;
      /* istanbul ignore next should not happen */
      default: {
        const message = `Unexpected token in block scalar header: ${token.type}`;
        onError(token, "UNEXPECTED_TOKEN", message);
        const ts = token.source;
        if (ts && typeof ts === "string")
          length += ts.length;
      }
    }
  }
  return { mode, indent, chomp, comment, length };
}
function splitLines(source) {
  const split = source.split(/\n( *)/);
  const first = split[0];
  const m = first.match(/^( *)/);
  const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
  const lines = [line0];
  for (let i = 1; i < split.length; i += 2)
    lines.push([split[i], split[i + 1]]);
  return lines;
}

// node_modules/yaml/browser/dist/compose/resolve-flow-scalar.js
function resolveFlowScalar(scalar, strict, onError) {
  const { offset, type, source, end } = scalar;
  let _type;
  let value;
  const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
  switch (type) {
    case "scalar":
      _type = Scalar.PLAIN;
      value = plainValue(source, _onError);
      break;
    case "single-quoted-scalar":
      _type = Scalar.QUOTE_SINGLE;
      value = singleQuotedValue(source, _onError);
      break;
    case "double-quoted-scalar":
      _type = Scalar.QUOTE_DOUBLE;
      value = doubleQuotedValue(source, _onError);
      break;
    /* istanbul ignore next should not happen */
    default:
      onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
      return {
        value: "",
        type: null,
        comment: "",
        range: [offset, offset + source.length, offset + source.length]
      };
  }
  const valueEnd = offset + source.length;
  const re = resolveEnd(end, valueEnd, strict, onError);
  return {
    value,
    type: _type,
    comment: re.comment,
    range: [offset, valueEnd, re.offset]
  };
}
function plainValue(source, onError) {
  let badChar = "";
  switch (source[0]) {
    /* istanbul ignore next should not happen */
    case "	":
      badChar = "a tab character";
      break;
    case ",":
      badChar = "flow indicator character ,";
      break;
    case "%":
      badChar = "directive indicator character %";
      break;
    case "|":
    case ">": {
      badChar = `block scalar indicator ${source[0]}`;
      break;
    }
    case "@":
    case "`": {
      badChar = `reserved character ${source[0]}`;
      break;
    }
  }
  if (badChar)
    onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
  return unfoldLines(source);
}
function singleQuotedValue(source, onError) {
  if (source[source.length - 1] !== "'" || source.length === 1)
    onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
  return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
}
function unfoldLines(source) {
  const line = /(.*?)\r?\n/sy;
  let match = line.exec(source);
  if (!match)
    return source;
  let trimEnd, trimBoth;
  try {
    trimEnd = new RegExp("(?<![ 	])[ 	]+$");
    trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
  } catch {
    trimEnd = /[ \t]+$/;
    trimBoth = /^[ \t]+|[ \t]+$/g;
  }
  let res = match[1].replace(trimEnd, "");
  let sep = " ";
  let pos = line.lastIndex;
  while (match = line.exec(source)) {
    const lm = match[1].replace(trimBoth, "");
    if (lm === "") {
      if (sep === "\n")
        res += sep;
      else
        sep = "\n";
    } else {
      res += sep + lm;
      sep = " ";
    }
    pos = line.lastIndex;
  }
  const last = /[ \t]*(.*)/sy;
  last.lastIndex = pos;
  match = last.exec(source);
  return res + sep + (match?.[1] ?? "");
}
function doubleQuotedValue(source, onError) {
  let res = "";
  for (let i = 1; i < source.length - 1; ++i) {
    const ch = source[i];
    if (ch === "\r" && source[i + 1] === "\n")
      continue;
    if (ch === "\n") {
      const { fold, offset } = foldNewline(source, i);
      res += fold;
      i = offset;
    } else if (ch === "\\") {
      let next = source[++i];
      const cc = escapeCodes[next];
      if (cc)
        res += cc;
      else if (next === "\n") {
        next = source[i + 1];
        while (next === " " || next === "	")
          next = source[++i + 1];
      } else if (next === "\r" && source[i + 1] === "\n") {
        next = source[++i + 1];
        while (next === " " || next === "	")
          next = source[++i + 1];
      } else if (next === "x" || next === "u" || next === "U") {
        const length = next === "x" ? 2 : next === "u" ? 4 : 8;
        res += parseCharCode(source, i + 1, length, onError);
        i += length;
      } else {
        const raw = source.substr(i - 1, 2);
        onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        res += raw;
      }
    } else if (ch === " " || ch === "	") {
      const wsStart = i;
      let next = source[i + 1];
      while (next === " " || next === "	")
        next = source[++i + 1];
      if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
        res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
    } else {
      res += ch;
    }
  }
  if (source[source.length - 1] !== '"' || source.length === 1)
    onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
  return res;
}
function foldNewline(source, offset) {
  let fold = "";
  let ch = source[offset + 1];
  while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
    if (ch === "\r" && source[offset + 2] !== "\n")
      break;
    if (ch === "\n")
      fold += "\n";
    offset += 1;
    ch = source[offset + 1];
  }
  if (!fold)
    fold = " ";
  return { fold, offset };
}
var escapeCodes = {
  "0": "\0",
  // null character
  a: "\x07",
  // bell character
  b: "\b",
  // backspace
  e: "\x1B",
  // escape character
  f: "\f",
  // form feed
  n: "\n",
  // line feed
  r: "\r",
  // carriage return
  t: "	",
  // horizontal tab
  v: "\v",
  // vertical tab
  N: "",
  // Unicode next line
  _: " ",
  // Unicode non-breaking space
  L: "\u2028",
  // Unicode line separator
  P: "\u2029",
  // Unicode paragraph separator
  " ": " ",
  '"': '"',
  "/": "/",
  "\\": "\\",
  "	": "	"
};
function parseCharCode(source, offset, length, onError) {
  const cc = source.substr(offset, length);
  const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
  const code = ok ? parseInt(cc, 16) : NaN;
  try {
    return String.fromCodePoint(code);
  } catch {
    const raw = source.substr(offset - 2, length + 2);
    onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
    return raw;
  }
}

// node_modules/yaml/browser/dist/compose/compose-scalar.js
function composeScalar(ctx, token, tagToken, onError) {
  const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar(ctx, token, onError) : resolveFlowScalar(token, ctx.options.strict, onError);
  const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
  let tag;
  if (ctx.options.stringKeys && ctx.atKey) {
    tag = ctx.schema[SCALAR];
  } else if (tagName)
    tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
  else if (token.type === "scalar")
    tag = findScalarTagByTest(ctx, value, token, onError);
  else
    tag = ctx.schema[SCALAR];
  let scalar;
  try {
    const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
    scalar = isScalar(res) ? res : new Scalar(res);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
    scalar = new Scalar(value);
  }
  scalar.range = range;
  scalar.source = value;
  if (type)
    scalar.type = type;
  if (tagName)
    scalar.tag = tagName;
  if (tag.format)
    scalar.format = tag.format;
  if (comment)
    scalar.comment = comment;
  return scalar;
}
function findScalarTagByName(schema4, value, tagName, tagToken, onError) {
  if (tagName === "!")
    return schema4[SCALAR];
  const matchWithTest = [];
  for (const tag of schema4.tags) {
    if (!tag.collection && tag.tag === tagName) {
      if (tag.default && tag.test)
        matchWithTest.push(tag);
      else
        return tag;
    }
  }
  for (const tag of matchWithTest)
    if (tag.test?.test(value))
      return tag;
  const kt = schema4.knownTags[tagName];
  if (kt && !kt.collection) {
    schema4.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
    return kt;
  }
  onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
  return schema4[SCALAR];
}
function findScalarTagByTest({ atKey, directives, schema: schema4 }, value, token, onError) {
  const tag = schema4.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema4[SCALAR];
  if (schema4.compat) {
    const compat = schema4.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema4[SCALAR];
    if (tag.tag !== compat.tag) {
      const ts = directives.tagString(tag.tag);
      const cs = directives.tagString(compat.tag);
      const msg = `Value may be parsed as either ${ts} or ${cs}`;
      onError(token, "TAG_RESOLVE_FAILED", msg, true);
    }
  }
  return tag;
}

// node_modules/yaml/browser/dist/compose/util-empty-scalar-position.js
function emptyScalarPosition(offset, before, pos) {
  if (before) {
    pos ?? (pos = before.length);
    for (let i = pos - 1; i >= 0; --i) {
      let st = before[i];
      switch (st.type) {
        case "space":
        case "comment":
        case "newline":
          offset -= st.source.length;
          continue;
      }
      st = before[++i];
      while (st?.type === "space") {
        offset += st.source.length;
        st = before[++i];
      }
      break;
    }
  }
  return offset;
}

// node_modules/yaml/browser/dist/compose/compose-node.js
var CN = { composeNode, composeEmptyNode };
function composeNode(ctx, token, props, onError) {
  const atKey = ctx.atKey;
  const { spaceBefore, comment, anchor, tag } = props;
  let node;
  let isSrcToken = true;
  switch (token.type) {
    case "alias":
      node = composeAlias(ctx, token, onError);
      if (anchor || tag)
        onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
      break;
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
    case "block-scalar":
      node = composeScalar(ctx, token, tag, onError);
      if (anchor)
        node.anchor = anchor.source.substring(1);
      break;
    case "block-map":
    case "block-seq":
    case "flow-collection":
      try {
        node = composeCollection(CN, ctx, token, props, onError);
        if (anchor)
          node.anchor = anchor.source.substring(1);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        onError(token, "RESOURCE_EXHAUSTION", message);
      }
      break;
    default: {
      const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
      onError(token, "UNEXPECTED_TOKEN", message);
      isSrcToken = false;
    }
  }
  node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
  if (anchor && node.anchor === "")
    onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
  if (atKey && ctx.options.stringKeys && (!isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
    const msg = "With stringKeys, all keys must be strings";
    onError(tag ?? token, "NON_STRING_KEY", msg);
  }
  if (spaceBefore)
    node.spaceBefore = true;
  if (comment) {
    if (token.type === "scalar" && token.source === "")
      node.comment = comment;
    else
      node.commentBefore = comment;
  }
  if (ctx.options.keepSourceTokens && isSrcToken)
    node.srcToken = token;
  return node;
}
function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
  const token = {
    type: "scalar",
    offset: emptyScalarPosition(offset, before, pos),
    indent: -1,
    source: ""
  };
  const node = composeScalar(ctx, token, tag, onError);
  if (anchor) {
    node.anchor = anchor.source.substring(1);
    if (node.anchor === "")
      onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
  }
  if (spaceBefore)
    node.spaceBefore = true;
  if (comment) {
    node.comment = comment;
    node.range[2] = end;
  }
  return node;
}
function composeAlias({ options: options2 }, { offset, source, end }, onError) {
  const alias = new Alias(source.substring(1));
  if (alias.source === "")
    onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
  if (alias.source.endsWith(":"))
    onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
  const valueEnd = offset + source.length;
  const re = resolveEnd(end, valueEnd, options2.strict, onError);
  alias.range = [offset, valueEnd, re.offset];
  if (re.comment)
    alias.comment = re.comment;
  return alias;
}

// node_modules/yaml/browser/dist/compose/compose-doc.js
function composeDoc(options2, directives, { offset, start, value, end }, onError) {
  const opts = Object.assign({ _directives: directives }, options2);
  const doc = new Document(void 0, opts);
  const ctx = {
    atKey: false,
    atRoot: true,
    directives: doc.directives,
    options: doc.options,
    schema: doc.schema
  };
  const props = resolveProps(start, {
    indicator: "doc-start",
    next: value ?? end?.[0],
    offset,
    onError,
    parentIndent: 0,
    startOnNewline: true
  });
  if (props.found) {
    doc.directives.docStart = true;
    if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
      onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
  }
  doc.contents = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
  const contentEnd = doc.contents.range[2];
  const re = resolveEnd(end, contentEnd, false, onError);
  if (re.comment)
    doc.comment = re.comment;
  doc.range = [offset, contentEnd, re.offset];
  return doc;
}

// node_modules/yaml/browser/dist/compose/composer.js
function getErrorPos(src) {
  if (typeof src === "number")
    return [src, src + 1];
  if (Array.isArray(src))
    return src.length === 2 ? src : [src[0], src[1]];
  const { offset, source } = src;
  return [offset, offset + (typeof source === "string" ? source.length : 1)];
}
function parsePrelude(prelude) {
  let comment = "";
  let atComment = false;
  let afterEmptyLine = false;
  for (let i = 0; i < prelude.length; ++i) {
    const source = prelude[i];
    switch (source[0]) {
      case "#":
        comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
        atComment = true;
        afterEmptyLine = false;
        break;
      case "%":
        if (prelude[i + 1]?.[0] !== "#")
          i += 1;
        atComment = false;
        break;
      default:
        if (!atComment)
          afterEmptyLine = true;
        atComment = false;
    }
  }
  return { comment, afterEmptyLine };
}
var Composer = class {
  constructor(options2 = {}) {
    this.doc = null;
    this.atDirectives = false;
    this.prelude = [];
    this.errors = [];
    this.warnings = [];
    this.onError = (source, code, message, warning) => {
      const pos = getErrorPos(source);
      if (warning)
        this.warnings.push(new YAMLWarning(pos, code, message));
      else
        this.errors.push(new YAMLParseError(pos, code, message));
    };
    this.directives = new Directives({ version: options2.version || "1.2" });
    this.options = options2;
  }
  decorate(doc, afterDoc) {
    const { comment, afterEmptyLine } = parsePrelude(this.prelude);
    if (comment) {
      const dc = doc.contents;
      if (afterDoc) {
        doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
      } else if (afterEmptyLine || doc.directives.docStart || !dc) {
        doc.commentBefore = comment;
      } else if (isCollection(dc) && !dc.flow && dc.items.length > 0) {
        let it = dc.items[0];
        if (isPair(it))
          it = it.key;
        const cb = it.commentBefore;
        it.commentBefore = cb ? `${comment}
${cb}` : comment;
      } else {
        const cb = dc.commentBefore;
        dc.commentBefore = cb ? `${comment}
${cb}` : comment;
      }
    }
    if (afterDoc) {
      for (let i = 0; i < this.errors.length; ++i)
        doc.errors.push(this.errors[i]);
      for (let i = 0; i < this.warnings.length; ++i)
        doc.warnings.push(this.warnings[i]);
    } else {
      doc.errors = this.errors;
      doc.warnings = this.warnings;
    }
    this.prelude = [];
    this.errors = [];
    this.warnings = [];
  }
  /**
   * Current stream status information.
   *
   * Mostly useful at the end of input for an empty stream.
   */
  streamInfo() {
    return {
      comment: parsePrelude(this.prelude).comment,
      directives: this.directives,
      errors: this.errors,
      warnings: this.warnings
    };
  }
  /**
   * Compose tokens into documents.
   *
   * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
   * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
   */
  *compose(tokens, forceDoc = false, endOffset = -1) {
    for (const token of tokens)
      yield* this.next(token);
    yield* this.end(forceDoc, endOffset);
  }
  /** Advance the composer by one CST token. */
  *next(token) {
    switch (token.type) {
      case "directive":
        this.directives.add(token.source, (offset, message, warning) => {
          const pos = getErrorPos(token);
          pos[0] += offset;
          this.onError(pos, "BAD_DIRECTIVE", message, warning);
        });
        this.prelude.push(token.source);
        this.atDirectives = true;
        break;
      case "document": {
        const doc = composeDoc(this.options, this.directives, token, this.onError);
        if (this.atDirectives && !doc.directives.docStart)
          this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
        this.decorate(doc, false);
        if (this.doc)
          yield this.doc;
        this.doc = doc;
        this.atDirectives = false;
        break;
      }
      case "byte-order-mark":
      case "space":
        break;
      case "comment":
      case "newline":
        this.prelude.push(token.source);
        break;
      case "error": {
        const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
        const error = new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
        if (this.atDirectives || !this.doc)
          this.errors.push(error);
        else
          this.doc.errors.push(error);
        break;
      }
      case "doc-end": {
        if (!this.doc) {
          const msg = "Unexpected doc-end without preceding document";
          this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
          break;
        }
        this.doc.directives.docEnd = true;
        const end = resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
        this.decorate(this.doc, true);
        if (end.comment) {
          const dc = this.doc.comment;
          this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
        }
        this.doc.range[2] = end.offset;
        break;
      }
      default:
        this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
    }
  }
  /**
   * Call at end of input to yield any remaining document.
   *
   * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
   * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
   */
  *end(forceDoc = false, endOffset = -1) {
    if (this.doc) {
      this.decorate(this.doc, true);
      yield this.doc;
      this.doc = null;
    } else if (forceDoc) {
      const opts = Object.assign({ _directives: this.directives }, this.options);
      const doc = new Document(void 0, opts);
      if (this.atDirectives)
        this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
      doc.range = [0, endOffset, endOffset];
      this.decorate(doc, false);
      yield doc;
    }
  }
};

// node_modules/yaml/browser/dist/parse/cst-visit.js
var BREAK2 = Symbol("break visit");
var SKIP2 = Symbol("skip children");
var REMOVE2 = Symbol("remove item");
function visit2(cst, visitor) {
  if ("type" in cst && cst.type === "document")
    cst = { start: cst.start, value: cst.value };
  _visit(Object.freeze([]), cst, visitor);
}
visit2.BREAK = BREAK2;
visit2.SKIP = SKIP2;
visit2.REMOVE = REMOVE2;
visit2.itemAtPath = (cst, path) => {
  let item = cst;
  for (const [field, index] of path) {
    const tok = item?.[field];
    if (tok && "items" in tok) {
      item = tok.items[index];
    } else
      return void 0;
  }
  return item;
};
visit2.parentCollection = (cst, path) => {
  const parent = visit2.itemAtPath(cst, path.slice(0, -1));
  const field = path[path.length - 1][0];
  const coll = parent?.[field];
  if (coll && "items" in coll)
    return coll;
  throw new Error("Parent collection not found");
};
function _visit(path, item, visitor) {
  let ctrl = visitor(item, path);
  if (typeof ctrl === "symbol")
    return ctrl;
  for (const field of ["key", "value"]) {
    const token = item[field];
    if (token && "items" in token) {
      for (let i = 0; i < token.items.length; ++i) {
        const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK2)
          return BREAK2;
        else if (ci === REMOVE2) {
          token.items.splice(i, 1);
          i -= 1;
        }
      }
      if (typeof ctrl === "function" && field === "key")
        ctrl = ctrl(item, path);
    }
  }
  return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
}

// node_modules/yaml/browser/dist/parse/cst.js
var BOM = "\uFEFF";
var DOCUMENT = "";
var FLOW_END = "";
var SCALAR2 = "";
function tokenType(source) {
  switch (source) {
    case BOM:
      return "byte-order-mark";
    case DOCUMENT:
      return "doc-mode";
    case FLOW_END:
      return "flow-error-end";
    case SCALAR2:
      return "scalar";
    case "---":
      return "doc-start";
    case "...":
      return "doc-end";
    case "":
    case "\n":
    case "\r\n":
      return "newline";
    case "-":
      return "seq-item-ind";
    case "?":
      return "explicit-key-ind";
    case ":":
      return "map-value-ind";
    case "{":
      return "flow-map-start";
    case "}":
      return "flow-map-end";
    case "[":
      return "flow-seq-start";
    case "]":
      return "flow-seq-end";
    case ",":
      return "comma";
  }
  switch (source[0]) {
    case " ":
    case "	":
      return "space";
    case "#":
      return "comment";
    case "%":
      return "directive-line";
    case "*":
      return "alias";
    case "&":
      return "anchor";
    case "!":
      return "tag";
    case "'":
      return "single-quoted-scalar";
    case '"':
      return "double-quoted-scalar";
    case "|":
    case ">":
      return "block-scalar-header";
  }
  return null;
}

// node_modules/yaml/browser/dist/parse/lexer.js
function isEmpty(ch) {
  switch (ch) {
    case void 0:
    case " ":
    case "\n":
    case "\r":
    case "	":
      return true;
    default:
      return false;
  }
}
var hexDigits = new Set("0123456789ABCDEFabcdef");
var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
var flowIndicatorChars = new Set(",[]{}");
var invalidAnchorChars = new Set(" ,[]{}\n\r	");
var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
var Lexer = class {
  constructor() {
    this.atEnd = false;
    this.blockScalarIndent = -1;
    this.blockScalarKeep = false;
    this.buffer = "";
    this.flowKey = false;
    this.flowLevel = 0;
    this.indentNext = 0;
    this.indentValue = 0;
    this.lineEndPos = null;
    this.next = null;
    this.pos = 0;
  }
  /**
   * Generate YAML tokens from the `source` string. If `incomplete`,
   * a part of the last line may be left as a buffer for the next call.
   *
   * @returns A generator of lexical tokens
   */
  *lex(source, incomplete = false) {
    if (source) {
      if (typeof source !== "string")
        throw TypeError("source is not a string");
      this.buffer = this.buffer ? this.buffer + source : source;
      this.lineEndPos = null;
    }
    this.atEnd = !incomplete;
    let next = this.next ?? "stream";
    while (next && (incomplete || this.hasChars(1)))
      next = yield* this.parseNext(next);
  }
  atLineEnd() {
    let i = this.pos;
    let ch = this.buffer[i];
    while (ch === " " || ch === "	")
      ch = this.buffer[++i];
    if (!ch || ch === "#" || ch === "\n")
      return true;
    if (ch === "\r")
      return this.buffer[i + 1] === "\n";
    return false;
  }
  charAt(n) {
    return this.buffer[this.pos + n];
  }
  continueScalar(offset) {
    let ch = this.buffer[offset];
    if (this.indentNext > 0) {
      let indent = 0;
      while (ch === " ")
        ch = this.buffer[++indent + offset];
      if (ch === "\r") {
        const next = this.buffer[indent + offset + 1];
        if (next === "\n" || !next && !this.atEnd)
          return offset + indent + 1;
      }
      return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
    }
    if (ch === "-" || ch === ".") {
      const dt = this.buffer.substr(offset, 3);
      if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
        return -1;
    }
    return offset;
  }
  getLine() {
    let end = this.lineEndPos;
    if (typeof end !== "number" || end !== -1 && end < this.pos) {
      end = this.buffer.indexOf("\n", this.pos);
      this.lineEndPos = end;
    }
    if (end === -1)
      return this.atEnd ? this.buffer.substring(this.pos) : null;
    if (this.buffer[end - 1] === "\r")
      end -= 1;
    return this.buffer.substring(this.pos, end);
  }
  hasChars(n) {
    return this.pos + n <= this.buffer.length;
  }
  setNext(state) {
    this.buffer = this.buffer.substring(this.pos);
    this.pos = 0;
    this.lineEndPos = null;
    this.next = state;
    return null;
  }
  peek(n) {
    return this.buffer.substr(this.pos, n);
  }
  *parseNext(next) {
    switch (next) {
      case "stream":
        return yield* this.parseStream();
      case "line-start":
        return yield* this.parseLineStart();
      case "block-start":
        return yield* this.parseBlockStart();
      case "doc":
        return yield* this.parseDocument();
      case "flow":
        return yield* this.parseFlowCollection();
      case "quoted-scalar":
        return yield* this.parseQuotedScalar();
      case "block-scalar":
        return yield* this.parseBlockScalar();
      case "plain-scalar":
        return yield* this.parsePlainScalar();
    }
  }
  *parseStream() {
    let line = this.getLine();
    if (line === null)
      return this.setNext("stream");
    if (line[0] === BOM) {
      yield* this.pushCount(1);
      line = line.substring(1);
    }
    if (line[0] === "%") {
      let dirEnd = line.length;
      let cs = line.indexOf("#");
      while (cs !== -1) {
        const ch = line[cs - 1];
        if (ch === " " || ch === "	") {
          dirEnd = cs - 1;
          break;
        } else {
          cs = line.indexOf("#", cs + 1);
        }
      }
      while (true) {
        const ch = line[dirEnd - 1];
        if (ch === " " || ch === "	")
          dirEnd -= 1;
        else
          break;
      }
      const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
      yield* this.pushCount(line.length - n);
      this.pushNewline();
      return "stream";
    }
    if (this.atLineEnd()) {
      const sp = yield* this.pushSpaces(true);
      yield* this.pushCount(line.length - sp);
      yield* this.pushNewline();
      return "stream";
    }
    yield DOCUMENT;
    return yield* this.parseLineStart();
  }
  *parseLineStart() {
    const ch = this.charAt(0);
    if (!ch && !this.atEnd)
      return this.setNext("line-start");
    if (ch === "-" || ch === ".") {
      if (!this.atEnd && !this.hasChars(4))
        return this.setNext("line-start");
      const s = this.peek(3);
      if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
        yield* this.pushCount(3);
        this.indentValue = 0;
        this.indentNext = 0;
        return s === "---" ? "doc" : "stream";
      }
    }
    this.indentValue = yield* this.pushSpaces(false);
    if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
      this.indentNext = this.indentValue;
    return yield* this.parseBlockStart();
  }
  *parseBlockStart() {
    const [ch0, ch1] = this.peek(2);
    if (!ch1 && !this.atEnd)
      return this.setNext("block-start");
    if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
      const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
      this.indentNext = this.indentValue + 1;
      this.indentValue += n;
      return "block-start";
    }
    return "doc";
  }
  *parseDocument() {
    yield* this.pushSpaces(true);
    const line = this.getLine();
    if (line === null)
      return this.setNext("doc");
    let n = yield* this.pushIndicators();
    switch (line[n]) {
      case "#":
        yield* this.pushCount(line.length - n);
      // fallthrough
      case void 0:
        yield* this.pushNewline();
        return yield* this.parseLineStart();
      case "{":
      case "[":
        yield* this.pushCount(1);
        this.flowKey = false;
        this.flowLevel = 1;
        return "flow";
      case "}":
      case "]":
        yield* this.pushCount(1);
        return "doc";
      case "*":
        yield* this.pushUntil(isNotAnchorChar);
        return "doc";
      case '"':
      case "'":
        return yield* this.parseQuotedScalar();
      case "|":
      case ">":
        n += yield* this.parseBlockScalarHeader();
        n += yield* this.pushSpaces(true);
        yield* this.pushCount(line.length - n);
        yield* this.pushNewline();
        return yield* this.parseBlockScalar();
      default:
        return yield* this.parsePlainScalar();
    }
  }
  *parseFlowCollection() {
    let nl, sp;
    let indent = -1;
    do {
      nl = yield* this.pushNewline();
      if (nl > 0) {
        sp = yield* this.pushSpaces(false);
        this.indentValue = indent = sp;
      } else {
        sp = 0;
      }
      sp += yield* this.pushSpaces(true);
    } while (nl + sp > 0);
    const line = this.getLine();
    if (line === null)
      return this.setNext("flow");
    if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
      const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
      if (!atFlowEndMarker) {
        this.flowLevel = 0;
        yield FLOW_END;
        return yield* this.parseLineStart();
      }
    }
    let n = 0;
    while (line[n] === ",") {
      n += yield* this.pushCount(1);
      n += yield* this.pushSpaces(true);
      this.flowKey = false;
    }
    n += yield* this.pushIndicators();
    switch (line[n]) {
      case void 0:
        return "flow";
      case "#":
        yield* this.pushCount(line.length - n);
        return "flow";
      case "{":
      case "[":
        yield* this.pushCount(1);
        this.flowKey = false;
        this.flowLevel += 1;
        return "flow";
      case "}":
      case "]":
        yield* this.pushCount(1);
        this.flowKey = true;
        this.flowLevel -= 1;
        return this.flowLevel ? "flow" : "doc";
      case "*":
        yield* this.pushUntil(isNotAnchorChar);
        return "flow";
      case '"':
      case "'":
        this.flowKey = true;
        return yield* this.parseQuotedScalar();
      case ":": {
        const next = this.charAt(1);
        if (this.flowKey || isEmpty(next) || next === ",") {
          this.flowKey = false;
          yield* this.pushCount(1);
          yield* this.pushSpaces(true);
          return "flow";
        }
      }
      // fallthrough
      default:
        this.flowKey = false;
        return yield* this.parsePlainScalar();
    }
  }
  *parseQuotedScalar() {
    const quote = this.charAt(0);
    let end = this.buffer.indexOf(quote, this.pos + 1);
    if (quote === "'") {
      while (end !== -1 && this.buffer[end + 1] === "'")
        end = this.buffer.indexOf("'", end + 2);
    } else {
      while (end !== -1) {
        let n = 0;
        while (this.buffer[end - 1 - n] === "\\")
          n += 1;
        if (n % 2 === 0)
          break;
        end = this.buffer.indexOf('"', end + 1);
      }
    }
    const qb = this.buffer.substring(0, end);
    let nl = qb.indexOf("\n", this.pos);
    if (nl !== -1) {
      while (nl !== -1) {
        const cs = this.continueScalar(nl + 1);
        if (cs === -1)
          break;
        nl = qb.indexOf("\n", cs);
      }
      if (nl !== -1) {
        end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
      }
    }
    if (end === -1) {
      if (!this.atEnd)
        return this.setNext("quoted-scalar");
      end = this.buffer.length;
    }
    yield* this.pushToIndex(end + 1, false);
    return this.flowLevel ? "flow" : "doc";
  }
  *parseBlockScalarHeader() {
    this.blockScalarIndent = -1;
    this.blockScalarKeep = false;
    let i = this.pos;
    while (true) {
      const ch = this.buffer[++i];
      if (ch === "+")
        this.blockScalarKeep = true;
      else if (ch > "0" && ch <= "9")
        this.blockScalarIndent = Number(ch) - 1;
      else if (ch !== "-")
        break;
    }
    return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
  }
  *parseBlockScalar() {
    let nl = this.pos - 1;
    let indent = 0;
    let ch;
    loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
      switch (ch) {
        case " ":
          indent += 1;
          break;
        case "\n":
          nl = i2;
          indent = 0;
          break;
        case "\r": {
          const next = this.buffer[i2 + 1];
          if (!next && !this.atEnd)
            return this.setNext("block-scalar");
          if (next === "\n")
            break;
        }
        // fallthrough
        default:
          break loop;
      }
    }
    if (!ch && !this.atEnd)
      return this.setNext("block-scalar");
    if (indent >= this.indentNext) {
      if (this.blockScalarIndent === -1)
        this.indentNext = indent;
      else {
        this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
      }
      do {
        const cs = this.continueScalar(nl + 1);
        if (cs === -1)
          break;
        nl = this.buffer.indexOf("\n", cs);
      } while (nl !== -1);
      if (nl === -1) {
        if (!this.atEnd)
          return this.setNext("block-scalar");
        nl = this.buffer.length;
      }
    }
    let i = nl + 1;
    ch = this.buffer[i];
    while (ch === " ")
      ch = this.buffer[++i];
    if (ch === "	") {
      while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
        ch = this.buffer[++i];
      nl = i - 1;
    } else if (!this.blockScalarKeep) {
      do {
        let i2 = nl - 1;
        let ch2 = this.buffer[i2];
        if (ch2 === "\r")
          ch2 = this.buffer[--i2];
        const lastChar = i2;
        while (ch2 === " ")
          ch2 = this.buffer[--i2];
        if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
          nl = i2;
        else
          break;
      } while (true);
    }
    yield SCALAR2;
    yield* this.pushToIndex(nl + 1, true);
    return yield* this.parseLineStart();
  }
  *parsePlainScalar() {
    const inFlow = this.flowLevel > 0;
    let end = this.pos - 1;
    let i = this.pos - 1;
    let ch;
    while (ch = this.buffer[++i]) {
      if (ch === ":") {
        const next = this.buffer[i + 1];
        if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
          break;
        end = i;
      } else if (isEmpty(ch)) {
        let next = this.buffer[i + 1];
        if (ch === "\r") {
          if (next === "\n") {
            i += 1;
            ch = "\n";
            next = this.buffer[i + 1];
          } else
            end = i;
        }
        if (next === "#" || inFlow && flowIndicatorChars.has(next))
          break;
        if (ch === "\n") {
          const cs = this.continueScalar(i + 1);
          if (cs === -1)
            break;
          i = Math.max(i, cs - 2);
        }
      } else {
        if (inFlow && flowIndicatorChars.has(ch))
          break;
        end = i;
      }
    }
    if (!ch && !this.atEnd)
      return this.setNext("plain-scalar");
    yield SCALAR2;
    yield* this.pushToIndex(end + 1, true);
    return inFlow ? "flow" : "doc";
  }
  *pushCount(n) {
    if (n > 0) {
      yield this.buffer.substr(this.pos, n);
      this.pos += n;
      return n;
    }
    return 0;
  }
  *pushToIndex(i, allowEmpty) {
    const s = this.buffer.slice(this.pos, i);
    if (s) {
      yield s;
      this.pos += s.length;
      return s.length;
    } else if (allowEmpty)
      yield "";
    return 0;
  }
  *pushIndicators() {
    let n = 0;
    loop: while (true) {
      switch (this.charAt(0)) {
        case "!":
          n += yield* this.pushTag();
          n += yield* this.pushSpaces(true);
          continue loop;
        case "&":
          n += yield* this.pushUntil(isNotAnchorChar);
          n += yield* this.pushSpaces(true);
          continue loop;
        case "-":
        // this is an error
        case "?":
        // this is an error outside flow collections
        case ":": {
          const inFlow = this.flowLevel > 0;
          const ch1 = this.charAt(1);
          if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
            if (!inFlow)
              this.indentNext = this.indentValue + 1;
            else if (this.flowKey)
              this.flowKey = false;
            n += yield* this.pushCount(1);
            n += yield* this.pushSpaces(true);
            continue loop;
          }
        }
      }
      break loop;
    }
    return n;
  }
  *pushTag() {
    if (this.charAt(1) === "<") {
      let i = this.pos + 2;
      let ch = this.buffer[i];
      while (!isEmpty(ch) && ch !== ">")
        ch = this.buffer[++i];
      return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
    } else {
      let i = this.pos + 1;
      let ch = this.buffer[i];
      while (ch) {
        if (tagChars.has(ch))
          ch = this.buffer[++i];
        else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
          ch = this.buffer[i += 3];
        } else
          break;
      }
      return yield* this.pushToIndex(i, false);
    }
  }
  *pushNewline() {
    const ch = this.buffer[this.pos];
    if (ch === "\n")
      return yield* this.pushCount(1);
    else if (ch === "\r" && this.charAt(1) === "\n")
      return yield* this.pushCount(2);
    else
      return 0;
  }
  *pushSpaces(allowTabs) {
    let i = this.pos - 1;
    let ch;
    do {
      ch = this.buffer[++i];
    } while (ch === " " || allowTabs && ch === "	");
    const n = i - this.pos;
    if (n > 0) {
      yield this.buffer.substr(this.pos, n);
      this.pos = i;
    }
    return n;
  }
  *pushUntil(test) {
    let i = this.pos;
    let ch = this.buffer[i];
    while (!test(ch))
      ch = this.buffer[++i];
    return yield* this.pushToIndex(i, false);
  }
};

// node_modules/yaml/browser/dist/parse/line-counter.js
var LineCounter = class {
  constructor() {
    this.lineStarts = [];
    this.addNewLine = (offset) => this.lineStarts.push(offset);
    this.linePos = (offset) => {
      let low = 0;
      let high = this.lineStarts.length;
      while (low < high) {
        const mid = low + high >> 1;
        if (this.lineStarts[mid] < offset)
          low = mid + 1;
        else
          high = mid;
      }
      if (this.lineStarts[low] === offset)
        return { line: low + 1, col: 1 };
      if (low === 0)
        return { line: 0, col: offset };
      const start = this.lineStarts[low - 1];
      return { line: low, col: offset - start + 1 };
    };
  }
};

// node_modules/yaml/browser/dist/parse/parser.js
function includesToken(list, type) {
  for (let i = 0; i < list.length; ++i)
    if (list[i].type === type)
      return true;
  return false;
}
function findNonEmptyIndex(list) {
  for (let i = 0; i < list.length; ++i) {
    switch (list[i].type) {
      case "space":
      case "comment":
      case "newline":
        break;
      default:
        return i;
    }
  }
  return -1;
}
function isFlowToken(token) {
  switch (token?.type) {
    case "alias":
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
    case "flow-collection":
      return true;
    default:
      return false;
  }
}
function getPrevProps(parent) {
  switch (parent.type) {
    case "document":
      return parent.start;
    case "block-map": {
      const it = parent.items[parent.items.length - 1];
      return it.sep ?? it.start;
    }
    case "block-seq":
      return parent.items[parent.items.length - 1].start;
    /* istanbul ignore next should not happen */
    default:
      return [];
  }
}
function getFirstKeyStartProps(prev) {
  if (prev.length === 0)
    return [];
  let i = prev.length;
  loop: while (--i >= 0) {
    switch (prev[i].type) {
      case "doc-start":
      case "explicit-key-ind":
      case "map-value-ind":
      case "seq-item-ind":
      case "newline":
        break loop;
    }
  }
  while (prev[++i]?.type === "space") {
  }
  return prev.splice(i, prev.length);
}
function arrayPushArray(target, source) {
  if (source.length < 1e5)
    Array.prototype.push.apply(target, source);
  else
    for (let i = 0; i < source.length; ++i)
      target.push(source[i]);
}
function fixFlowSeqItems(fc) {
  if (fc.start.type === "flow-seq-start") {
    for (const it of fc.items) {
      if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
        if (it.key)
          it.value = it.key;
        delete it.key;
        if (isFlowToken(it.value)) {
          if (it.value.end)
            arrayPushArray(it.value.end, it.sep);
          else
            it.value.end = it.sep;
        } else
          arrayPushArray(it.start, it.sep);
        delete it.sep;
      }
    }
  }
}
var Parser = class {
  /**
   * @param onNewLine - If defined, called separately with the start position of
   *   each new line (in `parse()`, including the start of input).
   */
  constructor(onNewLine) {
    this.atNewLine = true;
    this.atScalar = false;
    this.indent = 0;
    this.offset = 0;
    this.onKeyLine = false;
    this.stack = [];
    this.source = "";
    this.type = "";
    this.lexer = new Lexer();
    this.onNewLine = onNewLine;
  }
  /**
   * Parse `source` as a YAML stream.
   * If `incomplete`, a part of the last line may be left as a buffer for the next call.
   *
   * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
   *
   * @returns A generator of tokens representing each directive, document, and other structure.
   */
  *parse(source, incomplete = false) {
    if (this.onNewLine && this.offset === 0)
      this.onNewLine(0);
    for (const lexeme of this.lexer.lex(source, incomplete))
      yield* this.next(lexeme);
    if (!incomplete)
      yield* this.end();
  }
  /**
   * Advance the parser by the `source` of one lexical token.
   */
  *next(source) {
    this.source = source;
    if (this.atScalar) {
      this.atScalar = false;
      yield* this.step();
      this.offset += source.length;
      return;
    }
    const type = tokenType(source);
    if (!type) {
      const message = `Not a YAML token: ${source}`;
      yield* this.pop({ type: "error", offset: this.offset, message, source });
      this.offset += source.length;
    } else if (type === "scalar") {
      this.atNewLine = false;
      this.atScalar = true;
      this.type = "scalar";
    } else {
      this.type = type;
      yield* this.step();
      switch (type) {
        case "newline":
          this.atNewLine = true;
          this.indent = 0;
          if (this.onNewLine)
            this.onNewLine(this.offset + source.length);
          break;
        case "space":
          if (this.atNewLine && source[0] === " ")
            this.indent += source.length;
          break;
        case "explicit-key-ind":
        case "map-value-ind":
        case "seq-item-ind":
          if (this.atNewLine)
            this.indent += source.length;
          break;
        case "doc-mode":
        case "flow-error-end":
          return;
        default:
          this.atNewLine = false;
      }
      this.offset += source.length;
    }
  }
  /** Call at end of input to push out any remaining constructions */
  *end() {
    while (this.stack.length > 0)
      yield* this.pop();
  }
  get sourceToken() {
    const st = {
      type: this.type,
      offset: this.offset,
      indent: this.indent,
      source: this.source
    };
    return st;
  }
  *step() {
    const top = this.peek(1);
    if (this.type === "doc-end" && top?.type !== "doc-end") {
      while (this.stack.length > 0)
        yield* this.pop();
      this.stack.push({
        type: "doc-end",
        offset: this.offset,
        source: this.source
      });
      return;
    }
    if (!top)
      return yield* this.stream();
    switch (top.type) {
      case "document":
        return yield* this.document(top);
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
        return yield* this.scalar(top);
      case "block-scalar":
        return yield* this.blockScalar(top);
      case "block-map":
        return yield* this.blockMap(top);
      case "block-seq":
        return yield* this.blockSequence(top);
      case "flow-collection":
        return yield* this.flowCollection(top);
      case "doc-end":
        return yield* this.documentEnd(top);
    }
    yield* this.pop();
  }
  peek(n) {
    return this.stack[this.stack.length - n];
  }
  *pop(error) {
    const token = error ?? this.stack.pop();
    if (!token) {
      const message = "Tried to pop an empty stack";
      yield { type: "error", offset: this.offset, source: "", message };
    } else if (this.stack.length === 0) {
      yield token;
    } else {
      const top = this.peek(1);
      if (token.type === "block-scalar") {
        token.indent = "indent" in top ? top.indent : 0;
      } else if (token.type === "flow-collection" && top.type === "document") {
        token.indent = 0;
      }
      if (token.type === "flow-collection")
        fixFlowSeqItems(token);
      switch (top.type) {
        case "document":
          top.value = token;
          break;
        case "block-scalar":
          top.props.push(token);
          break;
        case "block-map": {
          const it = top.items[top.items.length - 1];
          if (it.value) {
            top.items.push({ start: [], key: token, sep: [] });
            this.onKeyLine = true;
            return;
          } else if (it.sep) {
            it.value = token;
          } else {
            Object.assign(it, { key: token, sep: [] });
            this.onKeyLine = !it.explicitKey;
            return;
          }
          break;
        }
        case "block-seq": {
          const it = top.items[top.items.length - 1];
          if (it.value)
            top.items.push({ start: [], value: token });
          else
            it.value = token;
          break;
        }
        case "flow-collection": {
          const it = top.items[top.items.length - 1];
          if (!it || it.value)
            top.items.push({ start: [], key: token, sep: [] });
          else if (it.sep)
            it.value = token;
          else
            Object.assign(it, { key: token, sep: [] });
          return;
        }
        /* istanbul ignore next should not happen */
        default:
          yield* this.pop();
          yield* this.pop(token);
      }
      if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
        const last = token.items[token.items.length - 1];
        if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
          if (top.type === "document")
            top.end = last.start;
          else
            top.items.push({ start: last.start });
          token.items.splice(-1, 1);
        }
      }
    }
  }
  *stream() {
    switch (this.type) {
      case "directive-line":
        yield { type: "directive", offset: this.offset, source: this.source };
        return;
      case "byte-order-mark":
      case "space":
      case "comment":
      case "newline":
        yield this.sourceToken;
        return;
      case "doc-mode":
      case "doc-start": {
        const doc = {
          type: "document",
          offset: this.offset,
          start: []
        };
        if (this.type === "doc-start")
          doc.start.push(this.sourceToken);
        this.stack.push(doc);
        return;
      }
    }
    yield {
      type: "error",
      offset: this.offset,
      message: `Unexpected ${this.type} token in YAML stream`,
      source: this.source
    };
  }
  *document(doc) {
    if (doc.value)
      return yield* this.lineEnd(doc);
    switch (this.type) {
      case "doc-start": {
        if (findNonEmptyIndex(doc.start) !== -1) {
          yield* this.pop();
          yield* this.step();
        } else
          doc.start.push(this.sourceToken);
        return;
      }
      case "anchor":
      case "tag":
      case "space":
      case "comment":
      case "newline":
        doc.start.push(this.sourceToken);
        return;
    }
    const bv = this.startBlockValue(doc);
    if (bv)
      this.stack.push(bv);
    else {
      yield {
        type: "error",
        offset: this.offset,
        message: `Unexpected ${this.type} token in YAML document`,
        source: this.source
      };
    }
  }
  *scalar(scalar) {
    if (this.type === "map-value-ind") {
      const prev = getPrevProps(this.peek(2));
      const start = getFirstKeyStartProps(prev);
      let sep;
      if (scalar.end) {
        sep = scalar.end;
        sep.push(this.sourceToken);
        delete scalar.end;
      } else
        sep = [this.sourceToken];
      const map2 = {
        type: "block-map",
        offset: scalar.offset,
        indent: scalar.indent,
        items: [{ start, key: scalar, sep }]
      };
      this.onKeyLine = true;
      this.stack[this.stack.length - 1] = map2;
    } else
      yield* this.lineEnd(scalar);
  }
  *blockScalar(scalar) {
    switch (this.type) {
      case "space":
      case "comment":
      case "newline":
        scalar.props.push(this.sourceToken);
        return;
      case "scalar":
        scalar.source = this.source;
        this.atNewLine = true;
        this.indent = 0;
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        yield* this.pop();
        break;
      /* istanbul ignore next should not happen */
      default:
        yield* this.pop();
        yield* this.step();
    }
  }
  *blockMap(map2) {
    const it = map2.items[map2.items.length - 1];
    switch (this.type) {
      case "newline":
        this.onKeyLine = false;
        if (it.value) {
          const end = "end" in it.value ? it.value.end : void 0;
          const last = Array.isArray(end) ? end[end.length - 1] : void 0;
          if (last?.type === "comment")
            end?.push(this.sourceToken);
          else
            map2.items.push({ start: [this.sourceToken] });
        } else if (it.sep) {
          it.sep.push(this.sourceToken);
        } else {
          it.start.push(this.sourceToken);
        }
        return;
      case "space":
      case "comment":
        if (it.value) {
          map2.items.push({ start: [this.sourceToken] });
        } else if (it.sep) {
          it.sep.push(this.sourceToken);
        } else {
          if (this.atIndentedComment(it.start, map2.indent)) {
            const prev = map2.items[map2.items.length - 2];
            const end = prev?.value?.end;
            if (Array.isArray(end)) {
              arrayPushArray(end, it.start);
              end.push(this.sourceToken);
              map2.items.pop();
              return;
            }
          }
          it.start.push(this.sourceToken);
        }
        return;
    }
    if (this.indent >= map2.indent) {
      const atMapIndent = !this.onKeyLine && this.indent === map2.indent;
      const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
      let start = [];
      if (atNextItem && it.sep && !it.value) {
        const nl = [];
        for (let i = 0; i < it.sep.length; ++i) {
          const st = it.sep[i];
          switch (st.type) {
            case "newline":
              nl.push(i);
              break;
            case "space":
              break;
            case "comment":
              if (st.indent > map2.indent)
                nl.length = 0;
              break;
            default:
              nl.length = 0;
          }
        }
        if (nl.length >= 2)
          start = it.sep.splice(nl[1]);
      }
      switch (this.type) {
        case "anchor":
        case "tag":
          if (atNextItem || it.value) {
            start.push(this.sourceToken);
            map2.items.push({ start });
            this.onKeyLine = true;
          } else if (it.sep) {
            it.sep.push(this.sourceToken);
          } else {
            it.start.push(this.sourceToken);
          }
          return;
        case "explicit-key-ind":
          if (!it.sep && !it.explicitKey) {
            it.start.push(this.sourceToken);
            it.explicitKey = true;
          } else if (atNextItem || it.value) {
            start.push(this.sourceToken);
            map2.items.push({ start, explicitKey: true });
          } else {
            this.stack.push({
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken], explicitKey: true }]
            });
          }
          this.onKeyLine = true;
          return;
        case "map-value-ind":
          if (it.explicitKey) {
            if (!it.sep) {
              if (includesToken(it.start, "newline")) {
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              } else {
                const start2 = getFirstKeyStartProps(it.start);
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                });
              }
            } else if (it.value) {
              map2.items.push({ start: [], key: null, sep: [this.sourceToken] });
            } else if (includesToken(it.sep, "map-value-ind")) {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start, key: null, sep: [this.sourceToken] }]
              });
            } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
              const start2 = getFirstKeyStartProps(it.start);
              const key = it.key;
              const sep = it.sep;
              sep.push(this.sourceToken);
              delete it.key;
              delete it.sep;
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start: start2, key, sep }]
              });
            } else if (start.length > 0) {
              it.sep = it.sep.concat(start, this.sourceToken);
            } else {
              it.sep.push(this.sourceToken);
            }
          } else {
            if (!it.sep) {
              Object.assign(it, { key: null, sep: [this.sourceToken] });
            } else if (it.value || atNextItem) {
              map2.items.push({ start, key: null, sep: [this.sourceToken] });
            } else if (includesToken(it.sep, "map-value-ind")) {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start: [], key: null, sep: [this.sourceToken] }]
              });
            } else {
              it.sep.push(this.sourceToken);
            }
          }
          this.onKeyLine = true;
          return;
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar": {
          const fs = this.flowScalar(this.type);
          if (atNextItem || it.value) {
            map2.items.push({ start, key: fs, sep: [] });
            this.onKeyLine = true;
          } else if (it.sep) {
            this.stack.push(fs);
          } else {
            Object.assign(it, { key: fs, sep: [] });
            this.onKeyLine = true;
          }
          return;
        }
        default: {
          const bv = this.startBlockValue(map2);
          if (bv) {
            if (bv.type === "block-seq") {
              if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                yield* this.pop({
                  type: "error",
                  offset: this.offset,
                  message: "Unexpected block-seq-ind on same line with key",
                  source: this.source
                });
                return;
              }
            } else if (atMapIndent) {
              map2.items.push({ start });
            }
            this.stack.push(bv);
            return;
          }
        }
      }
    }
    yield* this.pop();
    yield* this.step();
  }
  *blockSequence(seq2) {
    const it = seq2.items[seq2.items.length - 1];
    switch (this.type) {
      case "newline":
        if (it.value) {
          const end = "end" in it.value ? it.value.end : void 0;
          const last = Array.isArray(end) ? end[end.length - 1] : void 0;
          if (last?.type === "comment")
            end?.push(this.sourceToken);
          else
            seq2.items.push({ start: [this.sourceToken] });
        } else
          it.start.push(this.sourceToken);
        return;
      case "space":
      case "comment":
        if (it.value)
          seq2.items.push({ start: [this.sourceToken] });
        else {
          if (this.atIndentedComment(it.start, seq2.indent)) {
            const prev = seq2.items[seq2.items.length - 2];
            const end = prev?.value?.end;
            if (Array.isArray(end)) {
              arrayPushArray(end, it.start);
              end.push(this.sourceToken);
              seq2.items.pop();
              return;
            }
          }
          it.start.push(this.sourceToken);
        }
        return;
      case "anchor":
      case "tag":
        if (it.value || this.indent <= seq2.indent)
          break;
        it.start.push(this.sourceToken);
        return;
      case "seq-item-ind":
        if (this.indent !== seq2.indent)
          break;
        if (it.value || includesToken(it.start, "seq-item-ind"))
          seq2.items.push({ start: [this.sourceToken] });
        else
          it.start.push(this.sourceToken);
        return;
    }
    if (this.indent > seq2.indent) {
      const bv = this.startBlockValue(seq2);
      if (bv) {
        this.stack.push(bv);
        return;
      }
    }
    yield* this.pop();
    yield* this.step();
  }
  *flowCollection(fc) {
    const it = fc.items[fc.items.length - 1];
    if (this.type === "flow-error-end") {
      let top;
      do {
        yield* this.pop();
        top = this.peek(1);
      } while (top?.type === "flow-collection");
    } else if (fc.end.length === 0) {
      switch (this.type) {
        case "comma":
        case "explicit-key-ind":
          if (!it || it.sep)
            fc.items.push({ start: [this.sourceToken] });
          else
            it.start.push(this.sourceToken);
          return;
        case "map-value-ind":
          if (!it || it.value)
            fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
          else if (it.sep)
            it.sep.push(this.sourceToken);
          else
            Object.assign(it, { key: null, sep: [this.sourceToken] });
          return;
        case "space":
        case "comment":
        case "newline":
        case "anchor":
        case "tag":
          if (!it || it.value)
            fc.items.push({ start: [this.sourceToken] });
          else if (it.sep)
            it.sep.push(this.sourceToken);
          else
            it.start.push(this.sourceToken);
          return;
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar": {
          const fs = this.flowScalar(this.type);
          if (!it || it.value)
            fc.items.push({ start: [], key: fs, sep: [] });
          else if (it.sep)
            this.stack.push(fs);
          else
            Object.assign(it, { key: fs, sep: [] });
          return;
        }
        case "flow-map-end":
        case "flow-seq-end":
          fc.end.push(this.sourceToken);
          return;
      }
      const bv = this.startBlockValue(fc);
      if (bv)
        this.stack.push(bv);
      else {
        yield* this.pop();
        yield* this.step();
      }
    } else {
      const parent = this.peek(2);
      if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
        yield* this.pop();
        yield* this.step();
      } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        fixFlowSeqItems(fc);
        const sep = fc.end.splice(1, fc.end.length);
        sep.push(this.sourceToken);
        const map2 = {
          type: "block-map",
          offset: fc.offset,
          indent: fc.indent,
          items: [{ start, key: fc, sep }]
        };
        this.onKeyLine = true;
        this.stack[this.stack.length - 1] = map2;
      } else {
        yield* this.lineEnd(fc);
      }
    }
  }
  flowScalar(type) {
    if (this.onNewLine) {
      let nl = this.source.indexOf("\n") + 1;
      while (nl !== 0) {
        this.onNewLine(this.offset + nl);
        nl = this.source.indexOf("\n", nl) + 1;
      }
    }
    return {
      type,
      offset: this.offset,
      indent: this.indent,
      source: this.source
    };
  }
  startBlockValue(parent) {
    switch (this.type) {
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
        return this.flowScalar(this.type);
      case "block-scalar-header":
        return {
          type: "block-scalar",
          offset: this.offset,
          indent: this.indent,
          props: [this.sourceToken],
          source: ""
        };
      case "flow-map-start":
      case "flow-seq-start":
        return {
          type: "flow-collection",
          offset: this.offset,
          indent: this.indent,
          start: this.sourceToken,
          items: [],
          end: []
        };
      case "seq-item-ind":
        return {
          type: "block-seq",
          offset: this.offset,
          indent: this.indent,
          items: [{ start: [this.sourceToken] }]
        };
      case "explicit-key-ind": {
        this.onKeyLine = true;
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        start.push(this.sourceToken);
        return {
          type: "block-map",
          offset: this.offset,
          indent: this.indent,
          items: [{ start, explicitKey: true }]
        };
      }
      case "map-value-ind": {
        this.onKeyLine = true;
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        return {
          type: "block-map",
          offset: this.offset,
          indent: this.indent,
          items: [{ start, key: null, sep: [this.sourceToken] }]
        };
      }
    }
    return null;
  }
  atIndentedComment(start, indent) {
    if (this.type !== "comment")
      return false;
    if (this.indent <= indent)
      return false;
    return start.every((st) => st.type === "newline" || st.type === "space");
  }
  *documentEnd(docEnd) {
    if (this.type !== "doc-mode") {
      if (docEnd.end)
        docEnd.end.push(this.sourceToken);
      else
        docEnd.end = [this.sourceToken];
      if (this.type === "newline")
        yield* this.pop();
    }
  }
  *lineEnd(token) {
    switch (this.type) {
      case "comma":
      case "doc-start":
      case "doc-end":
      case "flow-seq-end":
      case "flow-map-end":
      case "map-value-ind":
        yield* this.pop();
        yield* this.step();
        break;
      case "newline":
        this.onKeyLine = false;
      // fallthrough
      case "space":
      case "comment":
      default:
        if (token.end)
          token.end.push(this.sourceToken);
        else
          token.end = [this.sourceToken];
        if (this.type === "newline")
          yield* this.pop();
    }
  }
};

// node_modules/yaml/browser/dist/public-api.js
function parseOptions(options2) {
  const prettyErrors = options2.prettyErrors !== false;
  const lineCounter = options2.lineCounter || prettyErrors && new LineCounter() || null;
  return { lineCounter, prettyErrors };
}
function parseDocument(source, options2 = {}) {
  const { lineCounter, prettyErrors } = parseOptions(options2);
  const parser = new Parser(lineCounter?.addNewLine);
  const composer = new Composer(options2);
  let doc = null;
  for (const _doc of composer.compose(parser.parse(source), true, source.length)) {
    if (!doc)
      doc = _doc;
    else if (doc.options.logLevel !== "silent") {
      doc.errors.push(new YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
      break;
    }
  }
  if (prettyErrors && lineCounter) {
    doc.errors.forEach(prettifyError(source, lineCounter));
    doc.warnings.forEach(prettifyError(source, lineCounter));
  }
  return doc;
}
function parse(src, reviver, options2) {
  let _reviver = void 0;
  if (typeof reviver === "function") {
    _reviver = reviver;
  } else if (options2 === void 0 && reviver && typeof reviver === "object") {
    options2 = reviver;
  }
  const doc = parseDocument(src, options2);
  if (!doc)
    return null;
  doc.warnings.forEach((warning) => warn(doc.options.logLevel, warning));
  if (doc.errors.length > 0) {
    if (doc.options.logLevel !== "silent")
      throw doc.errors[0];
    else
      doc.errors = [];
  }
  return doc.toJS(Object.assign({ reviver: _reviver }, options2));
}
function stringify3(value, replacer, options2) {
  let _replacer = null;
  if (typeof replacer === "function" || Array.isArray(replacer)) {
    _replacer = replacer;
  } else if (options2 === void 0 && replacer) {
    options2 = replacer;
  }
  if (typeof options2 === "string")
    options2 = options2.length;
  if (typeof options2 === "number") {
    const indent = Math.round(options2);
    options2 = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
  }
  if (value === void 0) {
    const { keepUndefined } = options2 ?? replacer ?? {};
    if (!keepUndefined)
      return void 0;
  }
  if (isDocument(value) && !_replacer)
    return value.toString(options2);
  return new Document(value, _replacer, options2).toString(options2);
}

// src/client/config-yaml.js
var options = { lineWidth: 0, blockQuote: false, aliasDuplicateObjects: false };
var columns = ["local", "result", "remote"];
function masked(_key, value) {
  return value?.$dshSyncSecret === true && Object.keys(value).length === 1 ? "••••••" : value;
}
function yamlRows(root, { valueFor = null } = {}) {
  const rows = [];
  const numbers = { local: 0, result: 0, remote: 0 };
  function visit3(node, indent) {
    const cells = {};
    for (const column of columns) {
      const value = valueFor ? valueFor(node, column) : node[column];
      if (value === void 0) continue;
      const nested = node.children && value !== null && typeof value === "object" && Object.keys(value).length > 0;
      if (nested && node.key === void 0) continue;
      const block = node.key === void 0 ? value : { [node.key]: nested ? {} : value };
      const text = stringify3(block, masked, options).trimEnd();
      const lines = (nested ? text.replace(/ \{\}$/, "") : text).split("\n");
      cells[column] = lines.map((line) => ({ no: ++numbers[column], text: indent + line }));
    }
    if (Object.keys(cells).length) rows.push({ node, cells });
    const nextIndent = node.key === void 0 ? indent : indent + "  ";
    node.children?.forEach((c) => visit3(c, nextIndent));
  }
  visit3(root, "");
  return rows;
}

// src/client/components/ConfigMerge.jsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isSecretMarker(value) {
  return isPlainObject(value) && value.$dshSyncSecret === true && Object.keys(value).length === 1;
}
function escapePointer(key) {
  return String(key).replace(/~/g, "~0").replace(/\//g, "~1");
}
function containsSecretMarker(value) {
  if (isSecretMarker(value)) return true;
  if (Array.isArray(value)) return value.some(containsSecretMarker);
  if (isPlainObject(value)) return Object.values(value).some(containsSecretMarker);
  return false;
}
function secretAtPath(secrets, pointer) {
  if (!secrets || typeof secrets !== "object") return { found: false };
  if (pointer === "") return { found: true, value: secrets };
  const parts = pointer.split("/").slice(1).map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current = secrets;
  for (const part of parts) {
    if (current === null || typeof current !== "object" || !Object.prototype.hasOwnProperty.call(current, part)) {
      return { found: false };
    }
    current = current[part];
  }
  return { found: true, value: current };
}
function hydrateSecrets(value, basePath, secrets, fallback) {
  if (isSecretMarker(value)) {
    const got = secretAtPath(secrets, basePath);
    if (got.found) return got.value;
    return fallback;
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => hydrateSecrets(item, `${basePath}/${index}`, secrets, fallback));
  }
  if (isPlainObject(value)) {
    const out = {};
    for (const key of Object.keys(value)) {
      out[key] = hydrateSecrets(value[key], `${basePath}/${escapePointer(key)}`, secrets, fallback);
    }
    return out;
  }
  return value;
}
function parseNodeText(raw, key, t) {
  if (raw.trim() === "") return { override: { remove: true } };
  let parsed;
  try {
    parsed = parse(raw);
  } catch (err) {
    return { error: `${t("invalidYamlEdit")}${err?.message ? `: ${err.message}` : ""}` };
  }
  let value;
  if (key !== void 0) {
    if (!isPlainObject(parsed) || Object.keys(parsed).length !== 1 || !Object.prototype.hasOwnProperty.call(parsed, key)) {
      return { error: t("invalidYamlEdit") };
    }
    value = parsed[key];
  } else {
    value = parsed;
  }
  if (value === void 0 || containsSecretMarker(value)) return { error: t("invalidYamlEdit") };
  return { override: { value } };
}
function ConfigMerge({
  rowId,
  root,
  disabled,
  onChoice,
  onEdit,
  localSecrets = {},
  remoteSecrets = null,
  remoteFallback = "",
  localFallback = "",
  overrides = {},
  drafts = {},
  errors = {}
}) {
  const t = useT();
  const localFallbackText = localFallback || t("secretNoPlaintext");
  const remoteFallbackText = remoteFallback || t("secretNoPlaintext");
  const rows = (0, import_react4.useMemo)(() => {
    const valueFor = (node, column) => {
      if (column === "local") return hydrateSecrets(node.local, node.path, localSecrets, localFallbackText);
      if (column === "remote") return hydrateSecrets(node.remote, node.path, remoteSecrets, remoteFallbackText);
      if (Object.prototype.hasOwnProperty.call(overrides, node.path)) {
        const override = overrides[node.path];
        if (override && override.remove === true) return void 0;
        if (override && Object.prototype.hasOwnProperty.call(override, "value")) {
          return hydrateSecrets(override.value, node.path, null, "");
        }
      }
      if (node.result === void 0) return void 0;
      const secrets = node.side === "remote" ? remoteSecrets : localSecrets;
      const fallback = node.side === "remote" ? remoteFallbackText : localFallbackText;
      return hydrateSecrets(node.result, node.path, secrets, fallback);
    };
    return yamlRows(root, { valueFor });
  }, [root, localSecrets, remoteSecrets, overrides, localFallbackText, remoteFallbackText]);
  const renderLines = (lines, missingText) => {
    if (!lines || lines.length === 0) {
      return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-code-line is-neutral", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "code dsh-sync-code-note", children: missingText }) });
    }
    return lines.map((line, index) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-code-line is-neutral", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "code", children: line.text }) }, `${line.no}-${index}`));
  };
  const renderSideCell = (node, cells, side) => {
    const lines = cells[side] || null;
    const chosen = node.side === side;
    const other = !!node.side && !chosen;
    const pending = !!node.conflict && !node.side;
    const blocked = side === "remote" && !!node.remoteBlocked;
    const label = side === "local" ? t("takeLocal") : t("takeRemote");
    const cls = ["dsh-sync-code-cell", `is-${side}`];
    if (chosen) cls.push("is-chosen");
    else if (other) cls.push("is-other");
    if (pending) cls.push("is-pending");
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("td", { className: cls.join(" "), children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-code-side", children: [
      node.conflict ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "button",
        {
          type: "button",
          className: `dsh-sync-pick-btn${chosen ? " is-active" : ""}`,
          "aria-label": label,
          title: label,
          "aria-pressed": chosen,
          disabled: disabled || blocked || !node.conflict,
          onClick: () => onChoice(rowId, node.path, side),
          children: side === "local" ? "←" : "→"
        }
      ) : null,
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-code-lines", children: renderLines(lines, node[side] === void 0 ? t("missing") : t("emptyValue")) })
    ] }) });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-code-diff", tabIndex: 0, role: "region", "aria-label": rowId, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-diff-legend", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("b", { children: "←" }),
        " ",
        t("takeLocal")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("b", { children: "→" }),
        " ",
        t("takeRemote")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: t("mergeResultEditable") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("table", { className: "dsh-sync-code-table", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("th", { children: t("fieldLocal") }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("th", { children: t("mergeResult") }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("th", { children: t("fieldRemote") })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("tbody", { children: rows.map(({ node, cells }) => {
        const isContainer = node.key !== void 0 && node.children && node.children.length > 0;
        const pending = !!node.conflict && !node.side && !Object.prototype.hasOwnProperty.call(overrides, node.path);
        const hasOverride = Object.prototype.hasOwnProperty.call(overrides, node.path);
        const draft = Object.prototype.hasOwnProperty.call(drafts, node.path) ? drafts[node.path] : void 0;
        const error = errors[node.path];
        const defaultText = (cells.result || []).map((line) => line.text).join("\n");
        const editorText = draft !== void 0 ? draft : defaultText;
        const resultCls = ["dsh-sync-code-cell", "is-result"];
        if (hasOverride) resultCls.push("is-chosen");
        else if (pending) resultCls.push("is-pending");
        else if (node.side) resultCls.push("is-chosen");
        if (error) resultCls.push("is-error");
        return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("tr", { className: `dsh-sync-code-row${pending ? " is-pending" : ""}`, children: [
          renderSideCell(node, cells, "local"),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("td", { className: resultCls.join(" "), children: [
            node.remoteBlocked && node.conflict ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-code-note", children: t("arraySecretUnavailable") }) : null,
            node.secret && node.conflict ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-code-note", children: t("secretValueChanged") }) : null,
            isContainer ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-code-lines", children: renderLines(cells.result || [], t("emptyValue")) }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                "textarea",
                {
                  className: "dsh-sync-result-editor",
                  "aria-label": `${t("mergeResult")} ${node.path || "/"}`,
                  rows: Math.max(1, editorText.split("\n").length),
                  value: editorText,
                  spellCheck: false,
                  disabled,
                  placeholder: pending ? t("mergePendingPlaceholder") : "",
                  onChange: (e) => {
                    const raw = e.target.value;
                    const result = parseNodeText(raw, node.key, t);
                    onEdit(rowId, node.path, { text: raw, override: result.override || null, error: result.error || null });
                  }
                }
              ),
              error ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-edit-error", role: "alert", children: error }) : null
            ] })
          ] }),
          renderSideCell(node, cells, "remote")
        ] }, node.path || "/");
      }) })
    ] })
  ] });
}

// src/client/components/DiffModal.jsx
var import_jsx_runtime7 = require("react/jsx-runtime");
function ConfigTab({ plugin, source, list, cfg, stamp, passphrase, busy, runAction, reload }) {
  const t = useT();
  const isSettingSource = !!source;
  const entries = Array.isArray(cfg.entries) ? cfg.entries : [];
  const versionMismatch = !source && (!!cfg.versionMismatch || cfg.state === "version-conflict" || cfg.forcedByVersion === true);
  const canUpgrade = !source && !!(list && list.versionCompare === "remote-newer" && list.actions && list.actions.upgrade);
  const [mergeState, setMergeState] = (0, import_react5.useState)({});
  const fieldChoices = mergeState.choices || {};
  const fieldOverrides = mergeState.overrides || {};
  const fieldDrafts = mergeState.drafts || {};
  const fieldErrors = mergeState.errors || {};
  const previews = (0, import_react5.useMemo)(() => entries.map((entry) => ({
    entry,
    ...mergeConfigEntry(entry, fieldChoices[entry.rowId])
  })), [entries, fieldChoices]);
  const pending = previews.reduce((count, p) => count + p.conflicts.filter((c) => {
    if (c.side) return false;
    const row = fieldOverrides[p.entry.rowId];
    return !(row && Object.prototype.hasOwnProperty.call(row, c.path));
  }).length, 0);
  const editErrors = Object.values(fieldErrors).reduce((count, row) => count + Object.keys(row || {}).length, 0);
  const setChoice = (rowId, path, side) => {
    setMergeState((prev) => {
      const p = prev || {};
      const choices = { ...p.choices || {}, [rowId]: { ...(p.choices || {})[rowId], [path]: side } };
      const withoutPath = (map2) => {
        const row = { ...(map2 || {})[rowId] };
        delete row[path];
        const next = { ...map2 || {} };
        if (Object.keys(row).length === 0) delete next[rowId];
        else next[rowId] = row;
        return next;
      };
      return {
        ...p,
        choices,
        overrides: withoutPath(p.overrides),
        drafts: withoutPath(p.drafts),
        errors: withoutPath(p.errors)
      };
    });
  };
  const setEdit = (rowId, path, { text, override, error }) => {
    setMergeState((prev) => {
      const p = prev || {};
      const drafts = { ...p.drafts || {}, [rowId]: { ...(p.drafts || {})[rowId], [path]: text } };
      const overrides = { ...p.overrides || {} };
      const errors = { ...p.errors || {} };
      const rowOverrides = { ...overrides[rowId] || {} };
      const rowErrors = { ...errors[rowId] || {} };
      if (override) rowOverrides[path] = override;
      else delete rowOverrides[path];
      if (error) rowErrors[path] = error;
      else delete rowErrors[path];
      if (Object.keys(rowOverrides).length > 0) overrides[rowId] = rowOverrides;
      else delete overrides[rowId];
      if (Object.keys(rowErrors).length > 0) errors[rowId] = rowErrors;
      else delete errors[rowId];
      return { ...p, choices: p.choices || {}, overrides, drafts, errors };
    });
  };
  const run = (payload) => {
    if (busy) return;
    const target = source ? { source } : { plugin };
    runAction(
      { ...payload, ...target, passphrase: passphrase || "", ...stamp ? { expectedStamp: stamp } : {} },
      { onSuccess: () => reload() }
    );
  };
  const runMerge = () => {
    if (pending || editErrors || !canMerge) return;
    const overridesPayload = {};
    for (const [rowId, row] of Object.entries(fieldOverrides)) {
      if (row && Object.keys(row).length > 0) overridesPayload[rowId] = row;
    }
    run({
      action: versionMismatch ? "resolve-version" : "resolve-config",
      decision: "merge",
      fieldChoices,
      ...Object.keys(overridesPayload).length > 0 ? { fieldOverrides: overridesPayload } : {}
    });
  };
  const runWhole = (decision) => run({ action: "resolve-config", decision });
  const secretList = [];
  const sp = cfg.secretPaths || {};
  for (const side of ["local", "remote"]) {
    const map2 = sp[side] || {};
    for (const rowId of Object.keys(map2)) {
      for (const p of map2[rowId] || []) secretList.push(`${rowId}:${p}`);
    }
  }
  const unsyncable = Array.isArray(cfg.unsyncable) ? cfg.unsyncable : [];
  const canMerge = unsyncable.length === 0 && cfg.secretsCompare?.state !== "bad-passphrase";
  const remoteMissing = cfg.presentRemote === false;
  const sc = cfg.secretsCompare || {};
  const blockedRemote = entries.some((entry) => entry.blockedArrays?.length);
  const canRecordBaseline = !versionMismatch && canMerge && entries.length === 0 && cfg.presentLocal && cfg.presentRemote && cfg.localHash === cfg.remoteHash && (!cfg.baselineKnown || cfg.state !== "equal") && (sc.state === "equal" || sc.state === "none" || sc.state === "local-only");
  const fpText = (fp) => {
    if (!fp) return "";
    if (sc.fingerprintMatchesBase === true) return `${t("cipherSameAsBase")}`;
    if (sc.fingerprintMatchesBase === false) return `${t("cipherDiffersFromBase")}`;
    return `${t("cipherNoBase")}`;
  };
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: [
    isSettingSource && (cfg.requiresRestart || list && list.requiresRestart) ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-warn", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: t("restartRequiredNotice") }) }) : null,
    cfg.helpKey ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-info", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", alignItems: "flex-start", gap: 6 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(HelpTip, { text: t(cfg.helpKey) }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t(cfg.helpKey) })
    ] }) }) : null,
    cfg.remoteSecretsEncrypted ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: `dsh-sync-notice ${sc.state === "equal" ? "is-info" : sc.state === "different" || sc.state === "bad-passphrase" ? "is-warn" : "is-info"}`, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { children: [
      sc.state === "bad-passphrase" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: t("badPassphraseConfigNote") }) : sc.state === "different" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: t("configSecretsDifferent", { paths: (sc.paths || []).slice(0, 20).join(", ") || "—" }) }) : sc.state === "equal" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: t("configSecretsEqualNote") }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: t("remoteSecretsNote") }),
      sc.remoteFingerprint ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-sub", style: { marginTop: 3 }, children: [
        t("cipherFingerprintNote", { fp: sc.remoteFingerprint }),
        " · ",
        fpText(sc.remoteFingerprint)
      ] }) : null
    ] }) }) : null,
    unsyncable.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-warn", children: t("unsyncableNotice", { rows: unsyncable.map((u) => `${u.rowId || "?"}${u.reason ? ` (${u.reason})` : ""}`).join(", ") }) }) : null,
    secretList.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice", children: t("secretPathsNotice", { paths: secretList.slice(0, 20).join(", ") }) }) : null,
    blockedRemote ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-warn", children: t("arraySecretUnavailable") }) : null,
    versionMismatch ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: !isSettingSource && list && list.local && list.remote ? t("versionBanner", { local: list.local.version ?? "?", remote: list.remote.version ?? "?" }) : t("versionBannerNoLocal") }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-bottom-actions", children: [
        canUpgrade ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", disabled: busy || blockedRemote, onClick: () => run({ action: "resolve-version", decision: "upgrade-apply" }), children: t("upgradeApply") }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: `dsh-sync-btn${canUpgrade ? "" : " is-primary"}`, disabled: busy || blockedRemote, onClick: () => run({ action: "resolve-version", decision: "use-remote" }), children: t("useRemoteNoUpgrade") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn", disabled: busy, onClick: () => run({ action: "resolve-version", decision: "keep-local" }), children: t("keepLocal") })
      ] })
    ] }) : null,
    entries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-notice", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t(canRecordBaseline ? "baselineReady" : "configEmpty") }),
      canRecordBaseline ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", disabled: busy, onClick: runMerge, children: t("recordBaseline") }) : !versionMismatch && cfg.conflict && !unsyncable.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn", disabled: busy, onClick: () => runWhole("local"), children: t("useLocalAll") }) : null
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: [
      !versionMismatch && cfg.conflict && pending > 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-danger", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: remoteMissing ? isSettingSource ? t("remoteDeletedBannerSetting") : t("remoteDeletedBanner") : t("stateConfigConflict") }) }) : null,
      remoteMissing ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-info", children: isSettingSource ? t("remoteMissingHintSetting") : t("remoteMissingHint") }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-merge-summary", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "dsh-sync-hint", children: t(cfg.baselineKnown ? "mergeHint" : "mergeNoBase") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { role: "status", className: `dsh-sync-badge ${pending || editErrors ? "is-warn" : "is-ok"}`, children: pending ? t("mergeRemaining", { count: pending }) : editErrors ? t("mergeEditErrors", { count: editErrors }) : t("mergeReady") })
      ] }),
      editErrors > 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: t("mergeEditErrorHint") }) : null,
      sc.state === "bad-passphrase" && cfg.remoteSecretsEncrypted ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-warn", children: t("secretBadPassphrase") }) : null,
      previews.map(({ entry, root }) => {
        const rowId = entry.rowId;
        const entryHelp = isSettingSource ? settingEntryDescription(t, rowId, cfg.sourceKind) : "";
        return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-entry", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-entry-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { children: [
              t("rowId"),
              ": ",
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("b", { children: rowId }),
              entryHelp ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(HelpTip, { text: entryHelp }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { children: [
              t("moduleName"),
              ": ",
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("b", { children: entry.moduleName ?? "?" })
            ] }),
            !entry.localPresent ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "dsh-sync-badge is-info", children: t("badgeRemoteOnly") }) : null,
            !entry.remotePresent ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "dsh-sync-badge is-neutral", children: t("badgeLocalOnlyNoRemote") }) : null,
            entry.hasSecretDiff ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "dsh-sync-badge is-warn", children: t("secretValueChanged") }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            ConfigMerge,
            {
              rowId,
              root,
              disabled: busy || !canMerge,
              onChoice: setChoice,
              onEdit: setEdit,
              localSecrets: entry.secretValues?.local || {},
              remoteSecrets: entry.secretValues?.remote ?? null,
              remoteFallback: sc.state === "bad-passphrase" ? t("secretBadPassphrase") : cfg.remoteSecretsEncrypted ? t("secretNeedsPassphrase") : t("secretNoPlaintext"),
              localFallback: t("secretNoPlaintext"),
              overrides: fieldOverrides[rowId] || {},
              drafts: fieldDrafts[rowId] || {},
              errors: fieldErrors[rowId] || {}
            }
          )
        ] }, rowId);
      }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-bottom-actions", style: { justifyContent: "flex-end" }, children: [
        !versionMismatch ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", disabled: busy, onClick: () => runWhole("local"), children: t("useLocalAll") }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", disabled: busy || blockedRemote, onClick: () => runWhole("remote"), children: remoteMissing ? isSettingSource ? t("removeLocalSetting") : t("removeLocalConfig") : t("useRemoteAll") })
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: runMerge, disabled: busy || !canMerge || pending > 0 || editErrors > 0, children: t("applyMerge") })
      ] })
    ] })
  ] });
}
function DiffModal({ plugin, source, initialTab, passphrase, syncSecrets, busy: externalBusy = false, onClose, runAction, onChanged }) {
  const t = useT();
  const isSettingSource = !!source;
  const [tab, setTab] = (0, import_react5.useState)(isSettingSource || initialTab !== "data" ? "config" : "data");
  const [state, setState] = (0, import_react5.useState)({ phase: "loading", diff: null, error: null });
  const alive = (0, import_react5.useRef)(true);
  const seq2 = (0, import_react5.useRef)(0);
  const loadDiff = (0, import_react5.useCallback)(async (pw) => {
    const mine = ++seq2.current;
    setState((prev) => ({ ...prev, phase: "loading", error: null }));
    try {
      const target = source ? { source } : { plugin };
      const res = await api("diff", { ...target, passphrase: typeof pw === "string" ? pw : "" });
      if (!alive.current || mine !== seq2.current) return;
      setState({ phase: "ready", diff: res && res.diff ? res.diff : null, error: null });
    } catch (err2) {
      if (!alive.current || mine !== seq2.current) return;
      setState({ phase: "error", diff: null, error: err2 });
    }
  }, [plugin, source]);
  (0, import_react5.useEffect)(() => {
    alive.current = true;
    loadDiff(passphrase);
    return () => {
      alive.current = false;
    };
  }, [plugin, source]);
  const diff = state.diff;
  const list = diff ? diff.list : null;
  const cfg = diff ? diff.config : null;
  const data = diff ? diff.data : null;
  const loading = state.phase === "loading";
  const reload = (0, import_react5.useCallback)(async () => {
    onChanged?.();
    await loadDiff(passphrase);
  }, [loadDiff, onChanged, passphrase]);
  const busy = loading || !!externalBusy;
  const err = state.phase === "error" ? state.error : null;
  const targetName = list ? list.labelKey ? t(list.labelKey) : list.name || source || plugin : source || plugin;
  const modalTitle = `${targetName} · ${tab === "data" ? t("modalData") : t("modalConfig")}`;
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    Modal,
    {
      title: modalTitle,
      subtitle: t("title"),
      onClose,
      wide: true,
      busy,
      footer: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(import_jsx_runtime7.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onClose, children: t("close") }) }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-tabs", role: "tablist", children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "button",
              {
                type: "button",
                role: "tab",
                "aria-selected": tab === "config",
                className: `dsh-sync-tab${tab === "config" ? " is-active" : ""}`,
                onClick: () => setTab("config"),
                children: t("modalConfig")
              }
            ),
            !isSettingSource ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "button",
              {
                type: "button",
                role: "tab",
                "aria-selected": tab === "data",
                className: `dsh-sync-tab${tab === "data" ? " is-active" : ""}`,
                onClick: () => setTab("data"),
                children: t("modalData")
              }
            ) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-passphrase", style: { padding: 0, border: "none", background: "transparent" }, children: [
            passphrase ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "dsh-sync-hint", children: [
              t("passphrase"),
              ": ",
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("b", { children: t("passphraseSet") })
            ] }) : syncSecrets ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "dsh-sync-hint", children: t("passphraseNotSetHint") }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: () => loadDiff(passphrase), disabled: loading, children: t("reloadDiffShort") })
          ] })
        ] }),
        loading ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-loading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }),
          t("loadingDiff")
        ] }) : null,
        err ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice-title", children: t("diffFailed") }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: errorText(t, err) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => loadDiff(passphrase), children: t("retry") })
        ] }) : null,
        !err && !loading && tab === "config" && cfg ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          ConfigTab,
          {
            plugin,
            source,
            list,
            cfg,
            stamp: diff.stamp,
            passphrase,
            busy,
            runAction,
            reload
          },
          JSON.stringify([plugin, source, diff.stamp])
        ) : null,
        !isSettingSource && !err && !loading && tab === "data" && data ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          DataDiff,
          {
            data,
            passphrase,
            syncSecrets: !!syncSecrets,
            busy,
            onSubmit: (action, fileChoices) => {
              runAction(
                {
                  action,
                  plugin,
                  fileChoices,
                  passphrase: passphrase || "",
                  ...diff.stamp ? { expectedStamp: diff.stamp } : {}
                },
                { onSuccess: () => reload() }
              );
            }
          }
        ) : null
      ]
    }
  );
}

// src/client/components/SettingsModal.jsx
var import_react6 = require("react");
var import_jsx_runtime8 = require("react/jsx-runtime");
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function SettingsModal({ status, passphrase, onPassphraseChange, onPassphraseCommit, onClose, onSaved }) {
  const t = useT();
  const s = status && status.settings || {};
  const [form, setForm] = (0, import_react6.useState)({
    gitUrl: s.gitUrl || "",
    branch: s.branch || "",
    subdir: s.subdir || "",
    sshKeyPath: s.sshKeyPath || "",
    cacheDir: s.cacheDir || "",
    syncSecrets: !!s.syncSecrets
  });
  const [saving, setSaving] = (0, import_react6.useState)(false);
  const [openingCache, setOpeningCache] = (0, import_react6.useState)(false);
  const [error, setError] = (0, import_react6.useState)("");
  const [openError, setOpenError] = (0, import_react6.useState)("");
  const cachePath = status && status.cache && typeof status.cache.path === "string" ? status.cache.path : "";
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const openCacheDir = async () => {
    if (openingCache) return;
    setOpeningCache(true);
    setOpenError("");
    try {
      await api("open-cache-dir");
    } catch (err) {
      setOpenError(errorText(t, err));
    } finally {
      setOpeningCache(false);
    }
  };
  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError("");
    if (typeof onPassphraseCommit === "function") {
      try {
        await onPassphraseCommit();
      } catch (err) {
        setSaving(false);
        setError(errorText(t, err));
        return;
      }
    }
    try {
      const data = await api("settings", { settings: form });
      setSaving(false);
      onSaved?.(data);
    } catch (err) {
      if (err && (err.code === "network" || err.code === "bad-response")) {
        for (let i = 0; i < 8; i += 1) {
          await delay(600);
          try {
            const st = await api("status");
            if (st && st.settings) {
              setSaving(false);
              onSaved?.(st);
              return;
            }
          } catch {
          }
        }
      }
      setSaving(false);
      setError(errorText(t, err));
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
    Modal,
    {
      title: t("settingsTitle"),
      onClose,
      busy: saving,
      footer: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onClose, disabled: saving, children: t("cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: save, disabled: saving, children: [
          saving ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
          saving ? t("saving") : t("save")
        ] })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { htmlFor: "dsh-sync-set-giturl", children: t("gitUrl") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { id: "dsh-sync-set-giturl", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.gitUrl, onChange: (e) => setField("gitUrl", e.target.value), disabled: saving }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("gitUrlHint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { htmlFor: "dsh-sync-set-branch", children: t("branchLabel") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { id: "dsh-sync-set-branch", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.branch, onChange: (e) => setField("branch", e.target.value), disabled: saving })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { htmlFor: "dsh-sync-set-subdir", children: t("subdirLabel") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { id: "dsh-sync-set-subdir", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.subdir, onChange: (e) => setField("subdir", e.target.value), disabled: saving })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { htmlFor: "dsh-sync-set-ssh", children: t("sshKeyPath") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { id: "dsh-sync-set-ssh", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.sshKeyPath, onChange: (e) => setField("sshKeyPath", e.target.value), disabled: saving })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { htmlFor: "dsh-sync-set-cache", children: t("cacheDir") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-cache-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { id: "dsh-sync-set-cache", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.cacheDir, onChange: (e) => setField("cacheDir", e.target.value), disabled: saving }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("button", { type: "button", className: "dsh-sync-btn", onClick: openCacheDir, disabled: saving || openingCache || !cachePath, children: [
              openingCache ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
              t("openCacheDir")
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("cacheDirHint") }),
          cachePath ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("p", { className: "dsh-sync-hint", children: [
            t("cacheDirCurrent"),
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("code", { className: "dsh-sync-cache-path", children: cachePath })
          ] }) : null,
          openError ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: openError }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { className: "dsh-sync-checkline", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { type: "checkbox", checked: !!form.syncSecrets, onChange: (e) => setField("syncSecrets", e.target.checked), disabled: saving }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: t("syncSecrets") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("syncSecretsHint") }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { htmlFor: "dsh-sync-set-pass", children: t("passphrase") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            "input",
            {
              id: "dsh-sync-set-pass",
              className: "dsh-sync-input",
              type: "password",
              autoComplete: "off",
              spellCheck: false,
              value: passphrase || "",
              placeholder: t("passphrasePlaceholder"),
              onChange: (e) => onPassphraseChange?.(e.target.value),
              disabled: saving
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("passphraseInSettingsHint") })
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: error }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("settingsNote") })
      ]
    }
  );
}

// src/client/components/UploadPreviewModal.jsx
var import_react7 = require("react");
var import_jsx_runtime9 = require("react/jsx-runtime");
function ChangeGroup({ label, items }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const shown = items.slice(0, 100);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-group", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-group-title", children: [
      label,
      " (",
      items.length,
      ")"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("ul", { className: "dsh-sync-upload-items", children: shown.map((it, i) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("li", { children: String(it) }, i)) }),
    items.length > shown.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-hint", children: [
      "… +",
      items.length - shown.length
    ] }) : null
  ] });
}
function buildSelectedPayload(selection) {
  const out = {};
  for (const [name, sel] of Object.entries(selection || {})) {
    const item = {};
    if (sel && sel.config) item.config = true;
    if (sel && sel.data) item.data = true;
    if (Object.keys(item).length > 0) out[name] = item;
  }
  return out;
}
function cleanSelectionMap(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, val] of Object.entries(raw)) {
    if (!key || !val || typeof val !== "object") continue;
    const item = {};
    if (val.config) item.config = true;
    if (!key.startsWith("source:") && val.data) item.data = true;
    if (Object.keys(item).length > 0) out[key] = item;
  }
  return out;
}
function pruneSelectionToChoices(selection, choices) {
  const byKey = /* @__PURE__ */ new Map();
  for (const c of choices || []) byKey.set(c.key || c.name, c);
  const out = {};
  for (const [key, sel] of Object.entries(selection || {})) {
    const c = byKey.get(key);
    if (!c || !sel) continue;
    const item = {};
    const hasConfig = c.configEntries > 0 || c.remoteConfigEntries > 0;
    const hasData = c.kind !== "source" && (c.dataFiles + c.secretFiles > 0 || c.remoteDataFiles > 0);
    if (hasConfig && sel.config) item.config = true;
    if (hasData && sel.data) item.data = true;
    if (Object.keys(item).length > 0) out[key] = item;
  }
  return out;
}
function UploadPreviewModal({ passphrase, onClose, onDone, initialSelection, onSelectionChange }) {
  const t = useT();
  const initial = (0, import_react7.useRef)(cleanSelectionMap(initialSelection)).current;
  const [phase, setPhase] = (0, import_react7.useState)("loading");
  const [preview, setPreview] = (0, import_react7.useState)(null);
  const [choices, setChoices] = (0, import_react7.useState)([]);
  const [selection, setSelection] = (0, import_react7.useState)(initial);
  const [refreshing, setRefreshing] = (0, import_react7.useState)(false);
  const [error, setError] = (0, import_react7.useState)(null);
  const aliveRef = (0, import_react7.useRef)(true);
  const seqRef = (0, import_react7.useRef)(0);
  const selectionRef = (0, import_react7.useRef)(selection);
  const expectedHeadRef = (0, import_react7.useRef)(null);
  selectionRef.current = selection;
  const fetchPreview = (0, import_react7.useCallback)(async (sel, opts = {}) => {
    const mine = ++seqRef.current;
    const selected = buildSelectedPayload(sel);
    if (opts.initial) {
      setPhase("loading");
    } else {
      setRefreshing(true);
    }
    try {
      const data = await api("upload/preview", {
        selected,
        passphrase: typeof passphrase === "string" ? passphrase : "",
        ...opts.cached ? { cached: true, expectedHead: expectedHeadRef.current } : {}
      });
      if (!aliveRef.current || mine !== seqRef.current) return;
      setPreview(data);
      if (Array.isArray(data.choices)) setChoices(data.choices);
      expectedHeadRef.current = data.expectedHead ?? null;
      setError(null);
      setPhase("ready");
    } catch (err) {
      if (!aliveRef.current || mine !== seqRef.current) return;
      setError(err);
      setPreview(null);
      if (opts.initial) setPhase("error");
      else setPhase("ready");
    } finally {
      if (aliveRef.current && mine === seqRef.current) setRefreshing(false);
    }
  }, [passphrase]);
  (0, import_react7.useEffect)(() => {
    aliveRef.current = true;
    void fetchPreview(selectionRef.current, { initial: true });
    return () => {
      aliveRef.current = false;
    };
  }, []);
  const loading = phase === "loading";
  const uploading = phase === "uploading";
  const ch = preview && preview.changes ? preview.changes : null;
  const applySelection = (next) => {
    const cleaned = cleanSelectionMap(next);
    selectionRef.current = cleaned;
    setSelection(cleaned);
    onSelectionChange?.(cleaned);
    void fetchPreview(cleaned, { cached: true });
  };
  (0, import_react7.useEffect)(() => {
    if (phase !== "ready" || choices.length === 0) return;
    const current = cleanSelectionMap(selectionRef.current);
    const pruned = pruneSelectionToChoices(current, choices);
    if (JSON.stringify(pruned) === JSON.stringify(current)) return;
    applySelection(pruned);
  }, [choices, phase, onSelectionChange]);
  const toggleAspect = (name, aspect, checked) => {
    if (uploading) return;
    const prev = selectionRef.current[name] || {};
    applySelection({ ...selectionRef.current, [name]: { ...prev, [aspect]: checked } });
  };
  const selectAllConfig = () => {
    const next = { ...selectionRef.current };
    for (const c of choices) {
      const key = c.key || c.name;
      if (c.configEntries > 0) next[key] = { ...next[key] || {}, config: true };
    }
    applySelection(next);
  };
  const selectAllData = () => {
    const next = { ...selectionRef.current };
    for (const c of choices) {
      if (c.kind === "source") continue;
      const key = c.key || c.name;
      if (c.dataFiles + c.secretFiles > 0) next[key] = { ...next[key] || {}, data: true };
    }
    applySelection(next);
  };
  const clearSelection = () => applySelection({});
  const doUpload = async () => {
    if (uploading || loading || refreshing || error || !preview || !ch || !ch.hasChanges) return;
    setPhase("uploading");
    setError(null);
    try {
      const res = await api("upload", {
        expectedHead: preview.expectedHead ?? null,
        expectedLocalStamp: preview.expectedLocalStamp,
        passphrase: typeof passphrase === "string" ? passphrase : "",
        selected: buildSelectedPayload(selectionRef.current)
      });
      if (!aliveRef.current) return;
      onDone?.(res);
    } catch (err) {
      if (!aliveRef.current) return;
      setError(err);
      setPhase("ready");
    }
  };
  const selectedConfigCount = Object.values(selection).filter((s) => s && s.config).length;
  const selectedDataCount = Object.values(selection).filter((s) => s && s.data).length;
  const selectedAspectCount = selectedConfigCount + selectedDataCount;
  const needsPass = !!(preview && preview.needsPassphrase) || !!(ch && ch.needsPassphrase);
  const dataItems = ch && Array.isArray(ch.dataDetails) ? ch.dataDetails.map((d) => `${d.plugin}: ${d.path} (${d.change})`) : [];
  const configItems = ch && Array.isArray(ch.configDetails) ? ch.configDetails.map((d) => `${d.plugin} (${d.change})`) : [];
  const settingItems = ch && Array.isArray(ch.settingDetails) ? ch.settingDetails.map((d) => `${d.labelKey ? t(d.labelKey) : d.source} (${d.change})`) : [];
  const numericData = ch ? [`${t("dataFilesAdded")}: ${ch.dataFilesAdded || 0}`, `${t("dataFilesChanged")}: ${ch.dataFilesChanged || 0}`, `${t("dataFilesRemoved")}: ${ch.dataFilesRemoved || 0}`] : [];
  const canUpload = !!ch && !!ch.hasChanges && !loading && !refreshing && !uploading && !error;
  const hasChoices = choices.length > 0;
  const footer = /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => fetchPreview(selectionRef.current, { cached: false }), disabled: loading || refreshing || uploading, children: t("previewAgain") }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onClose, disabled: uploading, children: t("cancel") }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: doUpload, disabled: !canUpload, children: [
      uploading || refreshing ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
      uploading ? t("uploadingNow") : t("uploadConfirm")
    ] })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(Modal, { title: t("uploadTitle"), onClose, busy: uploading, wide: true, footer, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "dsh-sync-hint", children: t("uploadSemantics") }),
    loading ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-loading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }),
      t("uploadPreparing")
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: errorText(t, error) }) : null,
    hasChoices ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-pick", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-pick-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "dsh-sync-upload-group-title", style: { margin: 0 }, children: t("uploadPickTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "dsh-sync-hint", style: { marginTop: 2 }, children: t("uploadPickHint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-pick-tools", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: selectAllConfig, disabled: uploading || refreshing || loading, children: t("uploadPickAllConfig") }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: selectAllData, disabled: uploading || refreshing || loading, children: t("uploadPickAllData") }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: clearSelection, disabled: uploading || refreshing || loading || selectedAspectCount === 0, children: t("uploadPickClear") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "dsh-sync-upload-pick-list", children: choices.map((c) => {
        const key = c.key || c.name;
        const isSource = c.kind === "source";
        const sel = selection[key] || {};
        const cfgLocal = c.configEntries > 0;
        const dataLocal = c.dataFiles + c.secretFiles > 0;
        const cfgDisabled = !cfgLocal && c.remoteConfigEntries === 0;
        const dataDisabled = !dataLocal && c.remoteDataFiles === 0;
        const cfgText = cfgLocal ? t("uploadPickConfigCount", { count: c.configEntries }) : t("uploadPickConfigRemoteOnly", { count: c.remoteConfigEntries });
        const dataCount = c.dataFiles + c.secretFiles;
        const dataText = dataLocal ? t("uploadPickDataCount", { count: dataCount }) : t("uploadPickDataRemoteOnly", { count: c.remoteDataFiles });
        const displayName = c.labelKey ? t(c.labelKey) : c.name;
        const helpText = isSource && c.helpKey ? t(c.helpKey) : "";
        return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-pick-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: "dsh-sync-upload-pick-name", children: [
            isSource ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "dsh-sync-badge is-info", style: { marginRight: 6 }, children: t("settingsSectionTitle") }) : null,
            displayName,
            helpText ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(HelpTip, { text: helpText }) : null,
            isSource && c.requiresRestart ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "dsh-sync-badge is-warn", style: { marginLeft: 6 }, children: t("restartRequiredBadge") }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { className: `dsh-sync-check${cfgDisabled ? " is-disabled" : ""}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
              "input",
              {
                type: "checkbox",
                checked: !!sel.config,
                disabled: cfgDisabled || uploading || refreshing || loading,
                onChange: (e) => toggleAspect(key, "config", e.target.checked)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: cfgText })
          ] }),
          !isSource ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { className: `dsh-sync-check${dataDisabled ? " is-disabled" : ""}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
              "input",
              {
                type: "checkbox",
                checked: !!sel.data,
                disabled: dataDisabled || uploading || refreshing || loading,
                onChange: (e) => toggleAspect(key, "data", e.target.checked)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: dataText })
          ] }) : null
        ] }, key);
      }) }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "dsh-sync-hint", style: { marginTop: 4 }, children: t("uploadPickSummary", { config: selectedConfigCount, data: selectedDataCount }) })
    ] }) : null,
    needsPass ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "dsh-sync-hint", children: t("passphraseNeededUpload") }) : null,
    needsPass && !passphrase ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "dsh-sync-hint", children: t("passphraseNotSetHint") }) : null,
    needsPass && passphrase ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "dsh-sync-hint", children: t("passphraseHint") }) : null,
    !loading && ch ? !ch.hasChanges ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "dsh-sync-notice", children: selectedAspectCount === 0 && hasChoices ? t("uploadPickNothingYet") : t("uploadNoChanges") }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-list", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-group-title", style: { margin: 0 }, children: [
        t("uploadChanges"),
        preview && preview.expectedHead ? ` · HEAD ${String(preview.expectedHead).slice(0, 7)}` : ""
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: t("pluginsAdded"), items: ch.pluginsAdded }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: t("pluginsRemoved"), items: ch.pluginsRemoved }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: t("pluginsChanged"), items: ch.pluginsChanged }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: t("configsAdded"), items: ch.configsAdded }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: t("configsRemoved"), items: ch.configsRemoved }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: t("configsChanged"), items: ch.configsChanged }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: `${t("modalConfig")} · ${t("details")}`, items: configItems }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: `${t("settingChanges")} · ${t("details")}`, items: settingItems }),
      ch.dataFilesAdded || ch.dataFilesRemoved || ch.dataFilesChanged ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: `${t("modalData")} · ${t("details")}`, items: numericData }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChangeGroup, { label: `${t("modalData")} · ${t("uploadChanges")}`, items: dataItems })
    ] }) : null,
    ch && ch.secretsPreserved ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "dsh-sync-hint", children: t("secretsPreservedNote") }) : null,
    preview && Array.isArray(preview.warnings) && preview.warnings.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-sync-upload-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "dsh-sync-upload-group-title", children: t("uploadWarnings") }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("ul", { className: "dsh-sync-upload-items", children: preview.warnings.map((w, i) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("li", { children: String(w) }, i)) })
    ] }) : null
  ] });
}

// src/client/components/BuildApprovalModal.jsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function BuildApprovalModal({ pendingBuilds, busy = false, onApprove, onReject }) {
  const t = useT();
  const list = Array.isArray(pendingBuilds) ? pendingBuilds : [];
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
    Modal,
    {
      title: t("buildTitle"),
      onClose: onReject,
      busy,
      footer: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onReject, disabled: busy, children: t("reject") }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: onApprove, disabled: busy, children: [
          busy ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
          t("approveAndContinue")
        ] })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { style: { margin: 0 }, children: t("buildWarning") }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("pre", { className: "dsh-sync-builds", children: list.join("\n") })
      ]
    }
  );
}

// src/client/components/ConfirmModal.jsx
var import_jsx_runtime11 = require("react/jsx-runtime");
function ConfirmModal({ title, message, confirmLabel, cancelLabel, danger = false, busy = false, error = "", onConfirm, onCancel, children }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
    Modal,
    {
      title: title || t("ok"),
      onClose: onCancel,
      busy,
      footer: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onCancel, disabled: busy, children: cancelLabel || t("cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("button", { type: "button", className: `dsh-sync-btn${danger ? " is-danger" : " is-primary"}`, onClick: onConfirm, disabled: busy, children: [
          busy ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
          confirmLabel || t("ok")
        ] })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { style: { margin: 0, color: "var(--dsh-sync-text)" }, children: message }),
        children,
        error ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: error }) : null
      ]
    }
  );
}

// src/client/components/ActionDetails.jsx
var import_jsx_runtime12 = require("react/jsx-runtime");
function ActionDetails({ details }) {
  const t = useT();
  if (!details || typeof details !== "object") return null;
  const commands = Array.isArray(details.commands) ? details.commands.filter((c) => typeof c === "string" && c) : [];
  const output = typeof details.output === "string" ? details.output : "";
  const logPath = typeof details.logPath === "string" && details.logPath ? details.logPath : "";
  if (commands.length === 0 && !output && !logPath) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("details", { className: "dsh-sync-action-details", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("summary", { children: t("executionDetails") }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-action-details-body", children: [
      commands.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "dsh-sync-action-details-label", children: t("executedCommands") }),
        commands.map((cmd, index) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("pre", { className: "dsh-sync-action-command", children: cmd }, `${index}-${cmd}`))
      ] }) : null,
      logPath ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-action-details-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
          t("logPath"),
          ":"
        ] }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: logPath })
      ] }) : null,
      typeof details.exitCode === "number" || details.timedOut ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-action-details-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
          t("exitCode"),
          ":"
        ] }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: details.timedOut ? t("timedOut") : details.exitCode })
      ] }) : null,
      output ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "dsh-sync-action-details-label", children: t("commandOutput") }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("pre", { className: "dsh-sync-action-log", children: output })
      ] }) : null
    ] })
  ] });
}

// src/client/components/PluginProgressModal.jsx
var import_jsx_runtime13 = require("react/jsx-runtime");
function PluginProgressModal({
  action,
  plugin,
  cancelling = false,
  onCancel = null,
  failure = null,
  onClose = null,
  details = null
}) {
  const t = useT();
  const isInstall = action === "install";
  const failed = !!(failure && typeof failure === "object");
  const shownDetails = failed && failure.details || details || null;
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
    Modal,
    {
      title: failed ? isInstall ? t("installFailedTitle") : t("upgradeFailedTitle") : isInstall ? t("installingTitle") : t("upgradingTitle"),
      onClose: failed ? onClose : () => {
      },
      busy: !failed,
      footer: failed ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: onClose, children: t("close") }) : onCancel ? /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("button", { type: "button", className: "dsh-sync-btn", onClick: onCancel, disabled: cancelling, children: [
        cancelling ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
        cancelling ? t("cancellingInstall") : t("cancelInstall")
      ] }) : null,
      children: [
        failed ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: failure.message || t("errorGeneric") }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-sync-loading", children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }),
            isInstall ? t("installingMessage", { name: plugin }) : t("upgradingMessage", { name: plugin })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { style: { margin: "10px 0 0", color: "var(--dsh-sync-text)" }, children: t("actionWaitHint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(ActionDetails, { details: shownDetails })
      ]
    }
  );
}

// src/client/components/Toast.jsx
var import_jsx_runtime14 = require("react/jsx-runtime");
function ToastStack({ toasts, onDismiss }) {
  const t = useT();
  if (!Array.isArray(toasts) || toasts.length === 0) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "dsh-sync-toasts", role: "status", "aria-live": "polite", children: toasts.map((toast) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: `dsh-sync-toast is-${toast.kind || "info"}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "dsh-sync-toast-text", children: toast.text }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("button", { type: "button", className: "dsh-sync-toast-close", "aria-label": t("dismiss"), title: t("dismiss"), onClick: () => onDismiss?.(toast.id), children: "✕" })
  ] }, toast.id)) });
}

// src/client/components/SyncPanel.jsx
var import_jsx_runtime15 = require("react/jsx-runtime");
function newRequestId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch {
  }
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
function eligibleRow(row, remoteLoaded) {
  return remoteLoaded && !row.localPathOnly && (!!row.local || !!row.remote);
}
function eligibleSource(source, remoteLoaded) {
  return remoteLoaded && !!(source && source.config && source.config.state !== "none");
}
function cleanSelectionMap2(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, val] of Object.entries(raw)) {
    if (!key || !val || typeof val !== "object") continue;
    const item = {};
    if (val.config) item.config = true;
    if (!key.startsWith("source:") && val.data) item.data = true;
    if (Object.keys(item).length > 0) out[key] = item;
  }
  return out;
}
function selectionMapEqual(a, b) {
  return JSON.stringify(cleanSelectionMap2(a)) === JSON.stringify(cleanSelectionMap2(b));
}
function buildApplyItems(rows, sources, selections, onlyRemote) {
  const items = [];
  for (const row of rows || []) {
    if (row.localPathOnly) continue;
    const sel = selections[row.name] || {};
    let config = !!sel.config;
    let data = !!sel.data;
    if (onlyRemote) {
      config = !!(row.config && row.config.state === "remote-changed");
      data = !!(row.data && (row.data.state === "remote-changed" || row.data.state === "diverged"));
    }
    if (!config && !data) continue;
    const item = { plugin: row.name };
    if (config) item.config = { selected: true };
    if (data) item.data = { selected: true };
    items.push(item);
  }
  for (const source of sources || []) {
    if (!source || !source.config || source.config.state === "none") continue;
    const sel = selections[source.key] || {};
    let config = !!sel.config;
    if (onlyRemote) config = source.config.state === "remote-changed";
    if (!config) continue;
    items.push({ source: source.id, config: { selected: true } });
  }
  return items;
}
function actionSummary(res) {
  if (!res || typeof res !== "object") return null;
  const out = {
    kind: "action",
    action: res.action || null,
    plugin: res.plugin || null,
    source: res.source || null,
    decision: res.decision || null,
    application: res.application || null,
    stage: res.stage || null,
    target: res.target || null,
    version: res.version || null,
    warnings: Array.isArray(res.warnings) ? res.warnings : [],
    error: res.error || null,
    message: typeof res.message === "string" ? res.message : null,
    restartRequired: !!res.restartRequired || res.application === "restart-required",
    backupDir: res.backupDir || null,
    details: res.details || extractActionDetails(res.error) || null
  };
  return out;
}
function extractActionDetails(source) {
  if (!source || typeof source !== "object") return null;
  const candidates = [
    source.details?.result?.details,
    source.details?.details,
    source.details,
    source.error?.details?.result?.details,
    source.error?.details?.details,
    source.error?.details
  ];
  for (const item of candidates) {
    if (item && typeof item === "object" && (Array.isArray(item.commands) || typeof item.output === "string" || typeof item.logPath === "string")) {
      return item;
    }
  }
  return null;
}
function actionFailure(t, err) {
  const src = err && typeof err === "object" && err.error && typeof err.error === "object" ? err.error : err || {};
  const code = err && typeof err.code === "string" && err.code || (typeof src.code === "string" ? src.code : null);
  const raw = err && typeof err.message === "string" && err.message || (typeof src.message === "string" ? src.message : "") || "";
  return {
    code,
    message: errorText(t, { code, message: raw }),
    details: extractActionDetails(err) || extractActionDetails(src)
  };
}
function StatCard({ label, value, tone, title }) {
  const zero = !value;
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: `dsh-sync-stat${zero ? " is-zero" : tone ? ` is-${tone}` : ""}`, title, children: [
    /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "dsh-sync-stat-label", children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "dsh-sync-stat-value", children: value || 0 })
  ] });
}
function SyncPanel({ embedded = false }) {
  const t = useT();
  const [status, setStatus] = (0, import_react8.useState)(null);
  const [loading, setLoading] = (0, import_react8.useState)(true);
  const [loadError, setLoadError] = (0, import_react8.useState)(null);
  const [busyLabel, setBusyLabel] = (0, import_react8.useState)("");
  const busyRef = (0, import_react8.useRef)(false);
  const [passphrase, setPassphrase] = (0, import_react8.useState)("");
  const [selections, setSelections] = (0, import_react8.useState)({});
  const [uploadSelections, setUploadSelections] = (0, import_react8.useState)({});
  const [hydrated, setHydrated] = (0, import_react8.useState)(false);
  const applySavedJsonRef = (0, import_react8.useRef)("{}");
  const uploadSavedJsonRef = (0, import_react8.useRef)("{}");
  const applySaveChainRef = (0, import_react8.useRef)(Promise.resolve());
  const uploadSaveChainRef = (0, import_react8.useRef)(Promise.resolve());
  const passphraseRef = (0, import_react8.useRef)("");
  const passphraseHydratedRef = (0, import_react8.useRef)(false);
  const passphraseDirtyRef = (0, import_react8.useRef)(false);
  const passphraseSavedRef = (0, import_react8.useRef)("");
  const passphraseTimerRef = (0, import_react8.useRef)(null);
  const passphraseSaveChainRef = (0, import_react8.useRef)(Promise.resolve());
  passphraseRef.current = passphrase;
  const [toasts, setToasts] = (0, import_react8.useState)([]);
  const toastSeq = (0, import_react8.useRef)(0);
  const [result, setResult] = (0, import_react8.useState)(null);
  const [modal, setModal] = (0, import_react8.useState)(null);
  const [approval, setApproval] = (0, import_react8.useState)(null);
  const [removeTarget, setRemoveTarget] = (0, import_react8.useState)(null);
  const [removeError, setRemoveError] = (0, import_react8.useState)("");
  const [removeDeleteData, setRemoveDeleteData] = (0, import_react8.useState)(false);
  const [actionTarget, setActionTarget] = (0, import_react8.useState)(null);
  const [actionProgress, setActionProgress] = (0, import_react8.useState)(null);
  const aliveRef = (0, import_react8.useRef)(true);
  const progressRequestId = actionProgress && !actionProgress.failed ? actionProgress.requestId : "";
  const mounted = (0, import_react8.useCallback)(() => aliveRef.current, []);
  (0, import_react8.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  (0, import_react8.useEffect)(() => {
    if (!progressRequestId) return void 0;
    let active = true;
    let timer = null;
    const tick = async () => {
      try {
        const data = await api("action-log", { requestId: progressRequestId });
        if (!active) return;
        if (data && data.details) {
          setActionProgress((cur) => cur && cur.requestId === progressRequestId && !cur.failed ? { ...cur, details: data.details } : cur);
        }
      } catch {
      }
      if (active) timer = setTimeout(tick, 1e3);
    };
    timer = setTimeout(tick, 500);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [progressRequestId]);
  const commitPassphrase = (0, import_react8.useCallback)(async () => {
    if (passphraseTimerRef.current) {
      clearTimeout(passphraseTimerRef.current);
      passphraseTimerRef.current = null;
    }
    if (!passphraseHydratedRef.current) return;
    const value = passphraseRef.current || "";
    if (!passphraseDirtyRef.current || value === passphraseSavedRef.current) return;
    passphraseDirtyRef.current = false;
    passphraseSavedRef.current = value;
    const run = passphraseSaveChainRef.current.catch(() => {
    }).then(() => api("passphrase", { action: "set", passphrase: value }));
    passphraseSaveChainRef.current = run.catch(() => {
    });
    try {
      await run;
    } catch (err) {
      passphraseSavedRef.current = null;
      passphraseDirtyRef.current = true;
      throw err;
    }
  }, []);
  const schedulePassphraseCommit = (0, import_react8.useCallback)(() => {
    if (passphraseTimerRef.current) clearTimeout(passphraseTimerRef.current);
    passphraseTimerRef.current = setTimeout(() => {
      passphraseTimerRef.current = null;
      void commitPassphrase().catch(() => {
      });
    }, 350);
  }, [commitPassphrase]);
  const handlePassphraseChange = (0, import_react8.useCallback)((value) => {
    passphraseDirtyRef.current = true;
    setPassphrase(value);
    passphraseRef.current = value;
    if (passphraseHydratedRef.current) schedulePassphraseCommit();
  }, [schedulePassphraseCommit]);
  (0, import_react8.useEffect)(() => {
    let active = true;
    (async () => {
      try {
        const data = await api("passphrase", { action: "get" });
        if (!active) return;
        const saved = data && typeof data.passphrase === "string" ? data.passphrase : "";
        passphraseSavedRef.current = saved;
        passphraseHydratedRef.current = true;
        if (passphraseDirtyRef.current) {
          schedulePassphraseCommit();
        } else if (saved) {
          passphraseRef.current = saved;
          setPassphrase(saved);
        }
      } catch {
        if (active) passphraseHydratedRef.current = true;
      }
    })();
    return () => {
      active = false;
    };
  }, [schedulePassphraseCommit]);
  (0, import_react8.useEffect)(() => () => {
    if (passphraseTimerRef.current) {
      clearTimeout(passphraseTimerRef.current);
      passphraseTimerRef.current = null;
    }
    if (!passphraseDirtyRef.current) return;
    const value = passphraseRef.current || "";
    if (value === passphraseSavedRef.current) return;
    passphraseDirtyRef.current = false;
    passphraseSavedRef.current = value;
    void passphraseSaveChainRef.current.catch(() => {
    }).then(() => api("passphrase", { action: "set", passphrase: value })).catch(() => {
    });
  }, []);
  const dismissToast = (0, import_react8.useCallback)((id) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);
  const addToast = (0, import_react8.useCallback)((text, kind = "info") => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev.slice(-4), { id, text, kind }]);
    if (kind !== "error") {
      setTimeout(() => {
        if (mounted()) setToasts((prev) => prev.filter((x) => x.id !== id));
      }, 4800);
    }
  }, [mounted]);
  const loadStatus = (0, import_react8.useCallback)(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const st = await api("status");
      if (!mounted()) return st;
      setStatus(st);
      setLoadError(null);
      return st;
    } catch (err) {
      if (!mounted()) return null;
      if (!silent) setLoadError(err);
      return null;
    } finally {
      if (mounted() && !silent) setLoading(false);
    }
  }, [mounted]);
  (0, import_react8.useEffect)(() => {
    loadStatus(false);
  }, [loadStatus]);
  const remoteLoaded = !!(status && status.remote && status.remote.loaded);
  const rows = (0, import_react8.useMemo)(() => status && Array.isArray(status.rows) ? status.rows : [], [status]);
  const sources = (0, import_react8.useMemo)(() => status && Array.isArray(status.sources) ? status.sources : [], [status]);
  (0, import_react8.useEffect)(() => {
    if (!status) return;
    const first = !hydrated;
    if (first) setHydrated(true);
    const savedApply = first && status.selections && typeof status.selections === "object" ? cleanSelectionMap2(status.selections.apply) : null;
    const savedUpload = first && status.selections && typeof status.selections === "object" ? cleanSelectionMap2(status.selections.upload) : null;
    if (savedUpload && Object.keys(savedUpload).length > 0) setUploadSelections(savedUpload);
    const loaded = !!(status.remote && status.remote.loaded);
    setSelections((prev) => {
      let next = prev;
      if (savedApply && Object.keys(savedApply).length > 0) next = { ...prev, ...savedApply };
      if (loaded) {
        const pruned = {};
        for (const row of status.rows || []) {
          if (!eligibleRow(row, loaded)) continue;
          const sel = next[row.name];
          if (!sel) continue;
          const item = {};
          if (sel.config) item.config = true;
          if (sel.data) item.data = true;
          if (Object.keys(item).length > 0) pruned[row.name] = item;
        }
        for (const source of status.sources || []) {
          if (!eligibleSource(source, loaded)) continue;
          const sel = next[source.key];
          if (sel && sel.config) pruned[source.key] = { config: true };
        }
        if (!selectionMapEqual(next, pruned)) next = pruned;
      }
      return selectionMapEqual(next, prev) ? prev : next;
    });
  }, [status]);
  (0, import_react8.useEffect)(() => {
    if (!hydrated) return;
    const cleaned = cleanSelectionMap2(selections);
    const json = JSON.stringify(cleaned);
    if (json === applySavedJsonRef.current) return;
    applySavedJsonRef.current = json;
    const persist = () => api("selections", { scope: "apply", selections: cleaned });
    applySaveChainRef.current = applySaveChainRef.current.catch(() => {
    }).then(persist).catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      try {
        await persist();
      } catch {
        if (applySavedJsonRef.current === json) applySavedJsonRef.current = "";
      }
    });
  }, [hydrated, selections]);
  (0, import_react8.useEffect)(() => {
    if (!hydrated) return;
    const cleaned = cleanSelectionMap2(uploadSelections);
    const json = JSON.stringify(cleaned);
    if (json === uploadSavedJsonRef.current) return;
    uploadSavedJsonRef.current = json;
    const persist = () => api("selections", { scope: "upload", selections: cleaned });
    uploadSaveChainRef.current = uploadSaveChainRef.current.catch(() => {
    }).then(persist).catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      try {
        await persist();
      } catch {
        if (uploadSavedJsonRef.current === json) uploadSavedJsonRef.current = "";
      }
    });
  }, [hydrated, uploadSelections]);
  const runExclusive = (0, import_react8.useCallback)(async (label, fn) => {
    if (busyRef.current) return void 0;
    busyRef.current = true;
    setBusyLabel(label);
    try {
      return await fn();
    } finally {
      busyRef.current = false;
      if (mounted()) setBusyLabel("");
    }
  }, [mounted]);
  const executeAction = (0, import_react8.useCallback)(async (payload, opts = {}) => {
    try {
      const res = await api("action", payload);
      if (!mounted()) return res;
      if (res && res.pending) {
        if (res.status) setStatus(res.status);
        setApproval({
          pendingBuilds: Array.isArray(res.pendingBuilds) ? res.pendingBuilds : [],
          payload,
          opts,
          busy: false
        });
        return res;
      }
      if (res && res.status) setStatus(res.status);
      else void loadStatus(true);
      const summary2 = actionSummary(res);
      if (summary2) setResult(summary2);
      if (res && res.ok === false) {
        addToast(errorText(t, res.error || { message: res.message }), "error");
        opts.onError?.(res);
        return res;
      }
      if (res && res.warning) addToast(res.warning, "warn");
      else if (res && res.restartRequired) addToast(t("restartRequired"), "warn");
      else if (res && res.application === "overridden") addToast(t("operationResult") + " · " + (res.message || t("actionDone")), "warn");
      else addToast(t("actionDone"), "success");
      opts.onSuccess?.(res, payload);
      return res;
    } catch (err) {
      if (!mounted()) return null;
      if (err && err.code === "busy") {
        addToast(errorText(t, err), "error");
        opts.onError?.(err);
        return null;
      }
      setResult({
        kind: "error",
        action: payload.action || null,
        plugin: payload.plugin || null,
        error: { code: err && err.code, message: errorText(t, err) },
        details: extractActionDetails(err)
      });
      addToast(errorText(t, err), "error");
      opts.onError?.(err);
      return null;
    }
  }, [addToast, loadStatus, mounted, t]);
  const runAction = (0, import_react8.useCallback)((payload, opts = {}) => {
    return runExclusive(`action:${payload && payload.action ? payload.action : "action"}`, () => executeAction(payload, opts));
  }, [executeAction, runExclusive]);
  const approveBuilds = (0, import_react8.useCallback)(async () => {
    const current = approval;
    if (!current) return;
    setApproval(null);
    const payload = current.payload || {};
    const requestId = typeof payload.requestId === "string" ? payload.requestId : "";
    await runExclusive("approve-builds", async () => {
      let failure = null;
      if (mounted()) {
        setActionProgress({
          action: payload.action === "upgrade" ? "upgrade" : "install",
          plugin: payload.plugin || "",
          requestId,
          cancelling: false,
          failed: false,
          failure: null,
          details: null
        });
      }
      try {
        const res = await executeAction(
          { ...payload, approvedBuilds: current.pendingBuilds },
          { ...current.opts, onError: (e) => {
            failure = e;
          } }
        );
        if (!mounted()) return;
        if (res && res.pending) {
          setActionProgress(null);
          return;
        }
        if (failure) {
          setActionProgress((cur) => cur && cur.requestId === requestId ? { ...cur, cancelling: false, failed: true, failure: actionFailure(t, failure) } : cur);
          return;
        }
        setActionProgress(null);
      } catch (err) {
        if (!mounted()) return;
        failure = err;
        setActionProgress((cur) => cur && cur.requestId === requestId ? { ...cur, cancelling: false, failed: true, failure: actionFailure(t, failure) } : cur);
      }
    });
  }, [approval, executeAction, mounted, runExclusive, t]);
  const rejectBuilds = (0, import_react8.useCallback)(() => {
    if (approval && approval.busy) return;
    setApproval(null);
  }, [approval]);
  const doRefresh = (0, import_react8.useCallback)(() => {
    return runExclusive("refresh", async () => {
      try {
        const data = await api("refresh");
        if (!mounted()) return;
        if (data && data.status) setStatus(data.status);
        else void loadStatus(true);
        addToast(t("refreshDone"), "success");
      } catch (err) {
        if (!mounted()) return;
        addToast(errorText(t, err), "error");
      }
    });
  }, [addToast, loadStatus, mounted, runExclusive, t]);
  const doReload = (0, import_react8.useCallback)(() => {
    return runExclusive("reload", async () => {
      try {
        const data = await api("status");
        if (!mounted()) return;
        if (data) setStatus(data);
        addToast(t("reloadDone"), "success");
      } catch (err) {
        if (!mounted()) return;
        addToast(errorText(t, err), "error");
      }
    });
  }, [addToast, mounted, runExclusive, t]);
  (0, import_react8.useEffect)(() => {
    const onWake = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (busyRef.current) return;
      void loadStatus(true);
    };
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => {
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, [loadStatus]);
  const toggleSelection = (0, import_react8.useCallback)((name, aspect, checked) => {
    setSelections((prev) => ({
      ...prev,
      [name]: { config: false, data: false, ...prev[name] || {}, [aspect]: !!checked }
    }));
  }, []);
  const conflictRows = (0, import_react8.useMemo)(() => {
    if (!remoteLoaded) return [];
    const list = rows.filter((row) => {
      const sel = selections[row.name] || {};
      return row.config && row.config.conflict && sel.config || row.data && row.data.conflict && sel.data;
    });
    const sourceList = sources.filter((source) => {
      const sel = selections[source.key] || {};
      return !!(source.config && source.config.conflict && sel.config);
    });
    return [...list, ...sourceList];
  }, [rows, sources, selections, remoteLoaded]);
  const selectedConflictStats = (0, import_react8.useMemo)(() => {
    if (!remoteLoaded) return { conflicts: 0, versionConflicts: 0 };
    let conflicts = 0;
    let versionConflicts = 0;
    for (const row of rows) {
      const sel = selections[row.name] || {};
      const cfgConflict = !!(row.config && row.config.conflict && sel.config);
      const dataConflict = !!(row.data && row.data.conflict && sel.data);
      if (cfgConflict || dataConflict) conflicts += 1;
      if (row.config && row.config.state === "version-conflict" && sel.config) versionConflicts += 1;
    }
    for (const source of sources) {
      const sel = selections[source.key] || {};
      if (source.config && source.config.conflict && sel.config) conflicts += 1;
    }
    return { conflicts, versionConflicts };
  }, [rows, sources, selections, remoteLoaded]);
  const selectedCounts = (0, import_react8.useMemo)(() => {
    let config = 0;
    let data = 0;
    for (const row of rows) {
      if (!eligibleRow(row, remoteLoaded)) continue;
      const sel = selections[row.name] || {};
      if (sel.config) config += 1;
      if (sel.data) data += 1;
    }
    for (const source of sources) {
      if (!eligibleSource(source, remoteLoaded)) continue;
      const sel = selections[source.key] || {};
      if (sel.config) config += 1;
    }
    return { config, data };
  }, [rows, sources, selections, remoteLoaded]);
  const remoteOnlyItems = (0, import_react8.useMemo)(
    () => remoteLoaded ? buildApplyItems(rows, sources, selections, true) : [],
    [rows, sources, selections, remoteLoaded]
  );
  const applyItems = (0, import_react8.useCallback)(async (items) => {
    if (!items || items.length === 0) {
      addToast(t("nothingToApply"), "info");
      return;
    }
    await runExclusive("apply", async () => {
      try {
        const data = await api("apply", { items, passphrase: passphrase || "" });
        if (!mounted()) return;
        if (data && data.status) setStatus(data.status);
        else void loadStatus(true);
        const results = Array.isArray(data && data.results) ? data.results : [];
        setResult({ kind: "apply", results });
        let failed = 0;
        let restartRequired = false;
        for (const r of results) {
          for (const aspect of ["config", "data"]) {
            const o = r && r[aspect];
            if (o && (o.status === "error" || r.error)) failed += 1;
            if (o && (o.requiresRestart || o.restartRequired)) restartRequired = true;
          }
        }
        if (failed === 0 && restartRequired) addToast(t("restartRequiredToast"), "warn");
        else if (failed === 0) addToast(t("applyDone"), "success");
        else addToast(t("applyPartial"), "warn");
      } catch (err) {
        if (!mounted()) return;
        setResult({ kind: "error", error: { code: err && err.code, message: errorText(t, err) } });
        addToast(errorText(t, err), "error");
      }
    });
  }, [addToast, loadStatus, mounted, passphrase, runExclusive, t]);
  const onApplySelected = (0, import_react8.useCallback)(() => {
    if (!remoteLoaded || conflictRows.length > 0) return;
    const items = buildApplyItems(rows, sources, selections, false);
    void applyItems(items);
  }, [applyItems, conflictRows.length, remoteLoaded, rows, sources, selections]);
  const onApplyRemoteOnly = (0, import_react8.useCallback)(() => {
    if (!remoteLoaded || conflictRows.length > 0) return;
    const items = buildApplyItems(rows, sources, selections, true);
    void applyItems(items);
  }, [applyItems, conflictRows.length, remoteLoaded, rows, sources, selections]);
  const openDiff = (0, import_react8.useCallback)((plugin, tab) => {
    if (busyRef.current) return;
    setModal({ type: "diff", plugin, tab: tab === "data" ? "data" : "config" });
  }, []);
  const openSourceDiff = (0, import_react8.useCallback)((source) => {
    if (busyRef.current) return;
    setModal({ type: "diff", source, tab: "config" });
  }, []);
  const onActionClick = (0, import_react8.useCallback)((action, plugin) => {
    if (busyRef.current) return;
    if (action === "remove") {
      setRemoveError("");
      setRemoveDeleteData(false);
      setRemoveTarget(plugin);
      return;
    }
    if (action === "install" || action === "upgrade") {
      setActionTarget({ action, plugin });
      return;
    }
    void runAction({ action, plugin });
  }, [runAction]);
  const onPluginActionConfirm = (0, import_react8.useCallback)(() => {
    const target = actionTarget;
    if (!target || busyRef.current) return;
    setActionTarget(null);
    const requestId = newRequestId();
    const payload = { action: target.action, plugin: target.plugin, requestId };
    setActionProgress({
      action: target.action,
      plugin: target.plugin,
      requestId,
      cancelling: false,
      failed: false,
      failure: null,
      details: null
    });
    let failure = null;
    const pending = runAction(payload, { onError: (e) => {
      failure = e;
    } });
    if (pending && typeof pending.then === "function") {
      void pending.then(() => {
        if (!mounted()) return;
        if (!failure) {
          setActionProgress(null);
          return;
        }
        setActionProgress((cur) => cur && cur.requestId === requestId ? { ...cur, cancelling: false, failed: true, failure: actionFailure(t, failure) } : cur);
      });
    } else if (mounted()) {
      setActionProgress(null);
    }
  }, [actionTarget, mounted, runAction, t]);
  const onCancelProgress = (0, import_react8.useCallback)(async () => {
    const current = actionProgress;
    if (!current || !current.requestId || current.action !== "install" || current.cancelling) return;
    setActionProgress({ ...current, cancelling: true });
    let timer;
    try {
      const res = await Promise.race([
        api("action", { action: "cancel-install", requestId: current.requestId }),
        new Promise((resolve) => {
          timer = setTimeout(() => resolve({ status: "unresponsive" }), 15e3);
        })
      ]);
      if (!mounted()) return;
      const status2 = res && res.status;
      if (status2 === "too-late" || status2 === "not-running" || status2 === "unresponsive") {
        addToast(
          status2 === "too-late" ? t("cancelTooLate") : status2 === "not-running" ? t("cancelNotRunning") : t("cancelPending"),
          status2 === "too-late" ? "warn" : "info"
        );
        setActionProgress((cur) => cur && cur.requestId === current.requestId ? { ...cur, cancelling: false } : cur);
      } else if (status2 === "cancelled") {
        addToast(t("cancelAccepted"), "info");
      }
    } catch (err) {
      if (!mounted()) return;
      addToast(errorText(t, err), "error");
      setActionProgress((cur) => cur && cur.requestId === current.requestId ? { ...cur, cancelling: false } : cur);
    } finally {
      clearTimeout(timer);
    }
  }, [actionProgress, addToast, mounted, t]);
  const onRemoveConfirm = (0, import_react8.useCallback)(() => {
    if (!removeTarget) return;
    setRemoveError("");
    const payload = { action: "remove", plugin: removeTarget };
    if (removeDeleteData) payload.deleteData = true;
    void runAction(payload, {
      onSuccess: () => {
        setRemoveTarget(null);
        setRemoveDeleteData(false);
      },
      onError: (err) => setRemoveError(errorText(t, err))
    });
  }, [removeDeleteData, removeTarget, runAction, t]);
  const onUploadDone = (0, import_react8.useCallback)((res) => {
    setModal(null);
    if (res && res.status) setStatus(res.status);
    else void loadStatus(true);
    const head = res && (res.upload?.head || res.head) || null;
    const noChanges = !!(res && (res.noChanges || res.upload?.noChanges));
    if (noChanges) addToast(t("uploadedNoChanges"), "success");
    else addToast(t("uploaded", { head: shortHead(head) }), "success");
  }, [addToast, loadStatus, t]);
  const onSettingsSaved = (0, import_react8.useCallback)((data) => {
    setModal(null);
    if (data && Array.isArray(data.rows)) setStatus(data);
    else void loadStatus(true);
    addToast(t("saved"), "success");
  }, [addToast, loadStatus, t]);
  const busy = !!busyLabel;
  const settings = status && status.settings || {};
  const git = status && status.git || {};
  const summary = status && status.summary || {};
  const secretSync = !!(status && status.secretSync && status.secretSync.enabled);
  const removeRow = removeTarget ? rows.find((r) => r.name === removeTarget) : null;
  const removeDataDir = removeRow && removeRow.dataDir && removeRow.dataDir.exists ? removeRow.dataDir : null;
  const rootClass = `dsh-sync-root${embedded ? " dsh-sync-embedded" : ""}`;
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: rootClass, children: [
    /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-inner", children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-header", children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { style: { minWidth: 0 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("h2", { className: "dsh-sync-title", children: t("title") }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { className: "dsh-sync-subtitle", children: t("subtitle") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-header-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("button", { type: "button", className: "dsh-sync-btn", onClick: doReload, disabled: busy || loading || !status, children: [
            busyLabel === "reload" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
            busyLabel === "reload" ? t("reloading") : t("reload")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: doRefresh, disabled: busy || loading, children: [
            busyLabel === "refresh" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
            busyLabel === "refresh" ? t("refreshing") : t("refresh")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => setModal({ type: "upload" }), disabled: busy || loading || !status, children: t("uploadButton") }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => setModal({ type: "settings" }), disabled: busy || loading || !status, children: t("settings") })
        ] })
      ] }),
      status ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-pills", children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("gitUrl"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { className: "dsh-sync-mono", children: settings.gitUrl || "—" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "dsh-sync-pill", children: [
          "profile: ",
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { children: status.profile?.name || "—" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("branch"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { className: "dsh-sync-mono", children: settings.branch || "—" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("subdir"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { className: "dsh-sync-mono", children: settings.subdir || "—" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("head"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { className: "dsh-sync-mono", children: shortHead(git.head || git.remoteHead) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("lastRefresh"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { children: git.lastRefreshAt ? formatTime(git.lastRefreshAt) : t("never") })
        ] }),
        secretSync ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("passphrase"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { children: passphrase ? t("passphraseSet") : t("passphraseUnset") })
        ] }) : null,
        git.error ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "dsh-sync-pill is-error", children: [
          git.error.code || t("error"),
          ": ",
          String(git.error.message || "").slice(0, 120)
        ] }) : null
      ] }) : null,
      loading && !status ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-loading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }),
        t("loading")
      ] }) : null,
      loadError ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "dsh-sync-notice-title", children: t("loadFailed") }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { children: errorText(t, loadError) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => loadStatus(false), children: t("retry") })
      ] }) : null,
      status ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-summary", children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumTotal"), value: summary.total || 0 }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumConflicts"), value: selectedConflictStats.conflicts, tone: "danger", title: t("sumConflictsHint") }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumVersionConflicts"), value: selectedConflictStats.versionConflicts, tone: "danger", title: t("sumConflictsHint") }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumUpdatable"), value: summary.updatable || 0, tone: "info" }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumRemoteOnly"), value: summary.remoteOnly || 0, tone: "info" }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumEnabledMismatch"), value: summary.enabledMismatch || 0, tone: "warn" }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumConfigUpdates"), value: summary.configRemoteChanged || 0, tone: "info" }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumDataUpdates"), value: summary.dataRemoteChanged || 0, tone: "info" }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(StatCard, { label: t("sumLocalPathOnly"), value: summary.localPathOnly || 0 })
        ] }),
        !remoteLoaded ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-notice is-info", children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "dsh-sync-notice-title", children: t("notLoaded") }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "dsh-sync-hint", children: t("notLoadedHint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: doRefresh, disabled: busy, children: t("refresh") })
        ] }) : null,
        rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "dsh-sync-notice", children: t("noPlugins") }) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "dsh-sync-table-wrap", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("table", { className: "dsh-sync-table", children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colPlugin") }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colConfig") }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colData") }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colActions") }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { title: t("colSyncHint"), children: t("colSync") })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("tbody", { children: rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            PluginRow,
            {
              row,
              sel: selections[row.name],
              remoteLoaded,
              busy,
              onToggle: toggleSelection,
              onAction: onActionClick,
              onOpenDiff: openDiff,
              onRemoveRequest: (name) => {
                setRemoveError("");
                setRemoveDeleteData(false);
                setRemoveTarget(name);
              }
            },
            row.name
          )) })
        ] }) }),
        sources.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-settings-section", children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-section-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-section-title", children: [
              t("settingsSectionTitle"),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(HelpTip, { text: t("settingsSectionHelp") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "dsh-sync-hint", children: t("settingsSectionHelp") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "dsh-sync-table-wrap", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("table", { className: "dsh-sync-table", children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("tr", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colSetting") }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colConfig") }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colData") }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colActions") }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("th", { children: t("colSync") })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("tbody", { children: sources.map((source) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
              SettingRow,
              {
                source,
                sel: selections[source.key],
                remoteLoaded,
                busy,
                onToggle: toggleSelection,
                onOpenDiff: openSourceDiff
              },
              source.id
            )) })
          ] }) })
        ] }) : null,
        result ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-result", children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { children: t("operationResult") }),
          result.kind === "error" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "is-warn", children: result.error?.message || t("errorGeneric") }) : null,
          result.kind === "action" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [
            result.action ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { children: [
              result.action,
              result.plugin ? ` · ${result.plugin}` : result.source ? ` · ${result.source}` : ""
            ] }) : null,
            result.application ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { children: [
              "application: ",
              result.application
            ] }) : null,
            result.stage ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { children: [
              "stage: ",
              result.stage
            ] }) : null,
            result.target ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { children: [
              "target: ",
              result.target
            ] }) : null,
            result.version ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { children: [
              "version: ",
              result.version
            ] }) : null,
            result.backupDir ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { children: t("backupDirNote", { path: result.backupDir }) }) : null,
            result.restartRequired ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "is-warn", children: t("restartRequired") }) : null,
            result.error ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "is-warn", children: [
              result.error.code || "",
              " ",
              result.error.message || ""
            ] }) : null,
            Array.isArray(result.warnings) && result.warnings.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "is-warn", children: [
              t("warnings"),
              ": ",
              result.warnings.join("; ")
            ] }) : null
          ] }) : null,
          result.kind === "error" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ActionDetails, { details: result.details }) : null,
          result.kind === "action" && result.details ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ActionDetails, { details: result.details }) : null,
          result.kind === "apply" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [
            result.results.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { children: t("nothingToApply") }) : null,
            result.results.map((r, i) => {
              const cfg = r.config ? `配置:${r.config.status}${r.config.reason ? `(${r.config.reason})` : ""}${r.config.error ? `:${r.config.error.code || r.config.error.message || ""}` : ""}` : "";
              const dat = r.data ? `数据:${r.data.status}${r.data.reason ? `(${r.data.reason})` : ""}${r.data.error ? `:${r.data.error.code || r.data.error.message || ""}` : ""}` : "";
              const backupDir = r.config && r.config.backupDir || r.data && r.data.backupDir || null;
              const backup = backupDir ? ` · ${t("backupDirNote", { path: backupDir })}` : "";
              const err = r.error ? ` · ${r.error.code || ""} ${r.error.message || ""}` : "";
              const displayName = r.plugin || r.source || "?";
              const restart = r.config && (r.config.requiresRestart || r.config.restartRequired) ? ` · ${t("restartRequiredBadge")}` : "";
              return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: r.error || r.config?.status === "error" || r.data?.status === "error" ? "is-warn" : void 0, children: [
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("b", { children: displayName }),
                " ",
                [cfg, dat].filter(Boolean).join(" / "),
                restart,
                backup,
                err
              ] }, `${displayName}-${i}`);
            })
          ] }) : null
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-bottom", children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-bottom-info", children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { children: t("selectedSummary", { config: selectedCounts.config, data: selectedCounts.data }) }),
            conflictRows.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "dsh-sync-bottom-hint", children: t("conflictHint", { count: conflictRows.length }) }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "dsh-sync-bottom-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
              "button",
              {
                type: "button",
                className: "dsh-sync-btn",
                onClick: onApplyRemoteOnly,
                disabled: busy || !remoteLoaded || conflictRows.length > 0 || remoteOnlyItems.length === 0,
                children: t("onlyRemoteUpdated")
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
              "button",
              {
                type: "button",
                className: "dsh-sync-btn is-primary",
                onClick: onApplySelected,
                disabled: busy || !remoteLoaded || conflictRows.length > 0 || selectedCounts.config === 0 && selectedCounts.data === 0,
                children: [
                  busyLabel === "apply" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
                  busyLabel === "apply" ? t("applying") : t("applySelected")
                ]
              }
            )
          ] })
        ] })
      ] }) : null
    ] }),
    modal && modal.type === "settings" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
      SettingsModal,
      {
        status,
        passphrase,
        onPassphraseChange: handlePassphraseChange,
        onPassphraseCommit: commitPassphrase,
        onClose: () => {
          if (!busy) setModal(null);
        },
        onSaved: onSettingsSaved
      }
    ) : null,
    modal && modal.type === "diff" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
      DiffModal,
      {
        plugin: modal.plugin,
        source: modal.source,
        initialTab: modal.source ? "config" : modal.tab,
        passphrase,
        syncSecrets: secretSync,
        busy,
        onClose: () => {
          if (!busy) setModal(null);
        },
        runAction,
        onChanged: () => {
          void loadStatus(true);
        }
      }
    ) : null,
    modal && modal.type === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
      UploadPreviewModal,
      {
        passphrase,
        initialSelection: uploadSelections,
        onSelectionChange: setUploadSelections,
        onClose: () => {
          if (!busy) setModal(null);
        },
        onDone: onUploadDone
      }
    ) : null,
    removeTarget ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
      ConfirmModal,
      {
        title: t("confirmRemoveTitle"),
        message: t("confirmRemoveMessage", { name: removeTarget }),
        confirmLabel: t("remove"),
        danger: true,
        busy,
        error: removeError,
        onConfirm: onRemoveConfirm,
        onCancel: () => {
          if (!busy) {
            setRemoveTarget(null);
            setRemoveDeleteData(false);
          }
        },
        children: removeDataDir ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", marginTop: 12, cursor: busy ? "default" : "pointer" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            "input",
            {
              type: "checkbox",
              checked: removeDeleteData,
              disabled: busy,
              onChange: (e) => setRemoveDeleteData(!!e.target.checked),
              style: { marginTop: 3 }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { style: { minWidth: 0 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { style: { display: "block", color: "var(--dsh-sync-text)" }, children: t("confirmRemoveDeleteData") }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("code", { style: { display: "block", marginTop: 4, wordBreak: "break-all", fontSize: 12 }, children: removeDataDir.path }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { style: { display: "block", marginTop: 4, fontSize: 12, color: "var(--dsh-sync-danger, #d93f3f)" }, children: t("confirmRemoveDeleteDataHint") })
          ] })
        ] }) : null
      }
    ) : null,
    actionTarget ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
      ConfirmModal,
      {
        title: actionTarget.action === "install" ? t("confirmInstallTitle") : t("confirmUpgradeTitle"),
        message: (() => {
          const row = rows.find((r) => r.name === actionTarget.plugin) || null;
          if (actionTarget.action === "install") {
            return t("confirmInstallMessage", {
              name: actionTarget.plugin,
              version: row && row.remote && row.remote.version || "—"
            });
          }
          return t("confirmUpgradeMessage", {
            name: actionTarget.plugin,
            from: row && row.local && row.local.version || "—",
            to: row && row.remote && row.remote.version || "—"
          });
        })(),
        confirmLabel: actionTarget.action === "install" ? t("install") : t("upgrade"),
        busy,
        onConfirm: onPluginActionConfirm,
        onCancel: () => {
          if (!busy) setActionTarget(null);
        }
      }
    ) : null,
    actionProgress ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
      PluginProgressModal,
      {
        action: actionProgress.action,
        plugin: actionProgress.plugin,
        cancelling: !!actionProgress.cancelling,
        onCancel: actionProgress.action === "install" && actionProgress.requestId ? onCancelProgress : null,
        failure: actionProgress.failure || null,
        details: actionProgress.details || null,
        onClose: () => setActionProgress(null)
      }
    ) : null,
    approval ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
      BuildApprovalModal,
      {
        pendingBuilds: approval.pendingBuilds,
        busy: !!approval.busy || busy,
        onApprove: approveBuilds,
        onReject: rejectBuilds
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(ToastStack, { toasts, onDismiss: dismissToast })
  ] });
}

// src/client/styles.js
var STYLES = `
.dsh-sync-root {
  --dsh-sync-radius: var(--dsw-radius-md, 10px);
  --dsh-sync-radius-sm: var(--dsw-radius-sm, 6px);
  --dsh-sync-border: 1px solid var(--dsw-alias-border-l3, rgba(128, 128, 128, 0.28));
  --dsh-sync-border-strong: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.42));
  --dsh-sync-card: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, transparent));
  --dsh-sync-card-2: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, transparent));
  --dsh-sync-text: var(--dsw-alias-label-primary, inherit);
  --dsh-sync-text-2: var(--dsw-alias-label-secondary, inherit);
  --dsh-sync-text-3: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-caption, inherit));
  --dsh-sync-accent: var(--dsw-alias-brand-primary, var(--dsw-alias-state-business-primary, #4d6bfe));
  --dsh-sync-ok: var(--dsw-alias-state-success-primary, #2da44e);
  --dsh-sync-warn: var(--dsw-alias-state-warn-primary, #d29922);
  --dsh-sync-danger: var(--dsw-alias-state-error-primary, #d1242f);
  --dsh-sync-info: var(--dsw-alias-state-business-primary, #4d6bfe);
  --dsh-sync-mono: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  color: var(--dsh-sync-text);
  font-size: 13px;
  line-height: 1.5;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.dsh-sync-root *, .dsh-sync-root *::before, .dsh-sync-root *::after { box-sizing: border-box; }
.dsh-sync-inner { max-width: 1120px; margin: 0 auto; padding: 24px clamp(14px, 3vw, 36px) 120px; display: flex; flex-direction: column; gap: 16px; }
.dsh-sync-embedded .dsh-sync-inner { padding: 10px 0 28px; }

.dsh-sync-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dsh-sync-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 600; color: var(--dsh-sync-text); }
.dsh-sync-subtitle { margin: 4px 0 0; color: var(--dsh-sync-text-2); font-size: 12.5px; max-width: 60ch; }
.dsh-sync-header-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.dsh-sync-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.dsh-sync-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; border: var(--dsh-sync-border); background: var(--dsh-sync-card); color: var(--dsh-sync-text-2); font-size: 11.5px; white-space: nowrap; }
.dsh-sync-pill b { color: var(--dsh-sync-text); font-weight: 500; }
.dsh-sync-pill.is-error { color: var(--dsh-sync-danger); border-color: var(--dsh-sync-danger); }

.dsh-sync-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 12px; min-height: 30px; border-radius: var(--dsh-sync-radius-sm); border: var(--dsh-sync-border); background: var(--dsh-sync-card); color: var(--dsh-sync-text); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; transition: background 0.12s ease, border-color 0.12s ease; }
.dsh-sync-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, var(--dsh-sync-card-2)); }
.dsh-sync-btn:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsh-sync-accent)); outline-offset: 1px; }
.dsh-sync-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.dsh-sync-btn.is-primary { background: var(--dsw-alias-button-primary-fill, var(--dsh-sync-accent)); color: var(--dsw-alias-label-primary-foreground, #fff); border-color: transparent; }
.dsh-sync-btn.is-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dsh-sync-accent)); }
.dsh-sync-btn.is-danger { color: var(--dsh-sync-danger); border-color: var(--dsh-sync-danger); background: transparent; }
.dsh-sync-btn.is-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger, rgba(209, 36, 47, 0.1)); }
.dsh-sync-btn.is-ghost { border-color: transparent; background: transparent; color: var(--dsh-sync-text-2); }
.dsh-sync-btn.is-ghost:hover:not(:disabled) { color: var(--dsh-sync-text); }
.dsh-sync-btn.is-small { min-height: 24px; padding: 2px 8px; font-size: 11.5px; }
.dsh-sync-btn.is-icon { padding: 5px; min-height: 28px; min-width: 28px; }

.dsh-sync-notice { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-radius: var(--dsh-sync-radius); border: 1px dashed var(--dsw-alias-border-l2, rgba(128,128,128,0.42)); background: var(--dsh-sync-card); color: var(--dsh-sync-text-2); }
.dsh-sync-notice.is-info { border-style: solid; border-color: color-mix(in srgb, var(--dsh-sync-info) 35%, transparent); }
.dsh-sync-notice.is-warn { border-style: solid; border-color: color-mix(in srgb, var(--dsh-sync-warn) 45%, transparent); color: var(--dsh-sync-text); }
.dsh-sync-notice.is-danger { border-style: solid; border-color: color-mix(in srgb, var(--dsh-sync-danger) 50%, transparent); color: var(--dsh-sync-text); }
.dsh-sync-notice-title { font-weight: 600; margin-bottom: 2px; color: var(--dsh-sync-text); }

.dsh-sync-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 8px; }
.dsh-sync-settings-section { display: flex; flex-direction: column; gap: 6px; }
.dsh-sync-section-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
.dsh-sync-section-title { display: inline-flex; align-items: center; gap: 5px; font-weight: 600; font-size: 12.5px; color: var(--dsh-sync-text); }
.dsh-sync-help { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 14px; height: 14px; margin-left: 4px; border-radius: 50%; border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.5)); color: var(--dsh-sync-text-2); font-size: 10px; line-height: 1; cursor: help; user-select: none; vertical-align: middle; }
.dsh-sync-help:hover { color: var(--dsh-sync-text); border-color: var(--dsh-sync-info); }
.dsh-sync-stat { border: var(--dsh-sync-border); background: var(--dsh-sync-card); border-radius: var(--dsh-sync-radius); padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-sync-stat-label { font-size: 11.5px; color: var(--dsh-sync-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-sync-stat-value { font-size: 18px; font-weight: 600; line-height: 22px; color: var(--dsh-sync-text); font-variant-numeric: tabular-nums; }
.dsh-sync-stat.is-danger .dsh-sync-stat-value { color: var(--dsh-sync-danger); }
.dsh-sync-stat.is-warn .dsh-sync-stat-value { color: var(--dsh-sync-warn); }
.dsh-sync-stat.is-info .dsh-sync-stat-value { color: var(--dsh-sync-info); }
.dsh-sync-stat.is-zero .dsh-sync-stat-value { color: var(--dsh-sync-text-3); }

.dsh-sync-table-wrap { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius); background: var(--dsh-sync-card); overflow-x: auto; overflow-y: hidden; }
.dsh-sync-table { width: 100%; min-width: 500px; border-collapse: collapse; table-layout: fixed; }
.dsh-sync-table th { text-align: left; font-weight: 500; font-size: 11.5px; color: var(--dsh-sync-text-2); padding: 7px 8px; border-bottom: var(--dsh-sync-border); background: var(--dsh-sync-card-2); white-space: nowrap; }
.dsh-sync-table th:nth-child(2), .dsh-sync-table th:nth-child(3) { width: 86px; }
.dsh-sync-table th:nth-child(4) { width: 112px; }
.dsh-sync-table th:nth-child(5) { width: 64px; }
.dsh-sync-table td { padding: 7px 8px; border-bottom: var(--dsh-sync-border); vertical-align: top; }
.dsh-sync-table tr:last-child td { border-bottom: none; }
.dsh-sync-table tr.is-local-path td { opacity: 0.78; }
.dsh-sync-plugin-name { font-family: var(--dsh-sync-mono); font-size: 12px; font-weight: 600; line-height: 1.35; word-break: break-all; color: var(--dsh-sync-text); }
.dsh-sync-meta-line { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 5px; margin-top: 3px; color: var(--dsh-sync-text-2); font-size: 11px; line-height: 1.3; }
.dsh-sync-version { font-family: var(--dsh-sync-mono); font-size: 11px; white-space: nowrap; }
.dsh-sync-arrow { color: var(--dsh-sync-text-3); }
.dsh-sync-sub { color: var(--dsh-sync-text-2); font-size: 11px; }
.dsh-sync-mono { font-family: var(--dsh-sync-mono); }

.dsh-sync-badge { display: inline-flex; align-items: center; gap: 4px; padding: 1px 7px; border-radius: 999px; font-size: 11px; line-height: 17px; border: 1px solid transparent; white-space: nowrap; }
.dsh-sync-badge.is-neutral { background: var(--dsh-sync-card-2); color: var(--dsh-sync-text-2); border-color: var(--dsh-sync-border); }
.dsh-sync-badge.is-ok { background: color-mix(in srgb, var(--dsh-sync-ok) 12%, transparent); color: var(--dsh-sync-ok); border-color: color-mix(in srgb, var(--dsh-sync-ok) 35%, transparent); }
.dsh-sync-badge.is-warn { background: color-mix(in srgb, var(--dsh-sync-warn) 14%, transparent); color: var(--dsh-sync-warn); border-color: color-mix(in srgb, var(--dsh-sync-warn) 40%, transparent); }
.dsh-sync-badge.is-danger { background: color-mix(in srgb, var(--dsh-sync-danger) 12%, transparent); color: var(--dsh-sync-danger); border-color: color-mix(in srgb, var(--dsh-sync-danger) 40%, transparent); }
.dsh-sync-badge.is-info { background: color-mix(in srgb, var(--dsh-sync-info) 12%, transparent); color: var(--dsh-sync-info); border-color: color-mix(in srgb, var(--dsh-sync-info) 38%, transparent); }
.dsh-sync-badge.is-muted { background: transparent; color: var(--dsh-sync-text-3); border-color: var(--dsh-sync-border); }
button.dsh-sync-badge { cursor: pointer; font: inherit; font-size: 11px; line-height: 17px; }
button.dsh-sync-badge:hover:not(:disabled) { filter: brightness(1.08); }
button.dsh-sync-badge:disabled { opacity: 0.55; cursor: not-allowed; }
button.dsh-sync-badge:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsh-sync-accent)); outline-offset: 1px; }
.dsh-sync-state-cell { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 0; }
.dsh-sync-state-cell .dsh-sync-badge { white-space: normal; text-align: left; line-height: 1.35; padding: 1px 6px; border-radius: 7px; max-width: 100%; }

.dsh-sync-row-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.dsh-sync-row-actions .dsh-sync-btn.is-small { min-height: 22px; padding: 1px 6px; font-size: 11px; }
.dsh-sync-checks { display: flex; flex-direction: column; gap: 4px; }
.dsh-sync-check { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--dsh-sync-text); white-space: nowrap; cursor: pointer; }
.dsh-sync-check input { margin: 0; accent-color: var(--dsh-sync-accent); }
.dsh-sync-check.is-disabled { color: var(--dsh-sync-text-3); cursor: not-allowed; }

.dsh-sync-bottom { position: sticky; bottom: 0; z-index: 4; margin-top: 4px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-radius: var(--dsh-sync-radius); border: var(--dsh-sync-border-strong); background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, #fff)); box-shadow: var(--dsw-elevation-prominent, 0 4px 18px rgba(0, 0, 0, 0.14)); }
.dsh-sync-bottom-info { display: flex; flex-direction: column; gap: 2px; min-width: 200px; flex: 1 1 260px; }
.dsh-sync-bottom-hint { color: var(--dsh-sync-danger); font-size: 12px; }
.dsh-sync-bottom-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

.dsh-sync-spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid color-mix(in srgb, currentColor 30%, transparent); border-top-color: currentColor; animation: dsh-sync-spin 0.8s linear infinite; display: inline-block; flex: none; }
@keyframes dsh-sync-spin { to { transform: rotate(360deg); } }
.dsh-sync-loading { display: flex; align-items: center; gap: 8px; color: var(--dsh-sync-text-2); padding: 18px 4px; }

.dsh-sync-result { border: var(--dsh-sync-border); background: var(--dsh-sync-card); border-radius: var(--dsh-sync-radius); padding: 8px 12px; display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; font-size: 12px; color: var(--dsh-sync-text-2); }
.dsh-sync-result b { color: var(--dsh-sync-text); font-weight: 600; }
.dsh-sync-result .is-warn { color: var(--dsh-sync-warn); }
 .dsh-sync-action-details { width: 100%; font-size: 12px; color: var(--dsh-sync-text-2); }
 .dsh-sync-action-details > summary { cursor: pointer; user-select: none; color: var(--dsh-sync-text); }
 .dsh-sync-action-details-body { margin-top: 8px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
 .dsh-sync-action-details-label { font-weight: 600; color: var(--dsh-sync-text); }
 .dsh-sync-action-details-row { display: flex; flex-wrap: wrap; gap: 6px; word-break: break-all; }
 .dsh-sync-action-details code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
 .dsh-sync-action-command, .dsh-sync-action-log { margin: 0; padding: 8px; border: var(--dsh-sync-border); border-radius: 6px; background: var(--dsh-sync-bg, rgba(0, 0, 0, 0.18)); color: var(--dsh-sync-text); white-space: pre-wrap; word-break: break-all; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; max-height: 240px; overflow: auto; }

.dsh-sync-modal-backdrop { position: fixed; inset: 0; z-index: 1000; background: rgba(0, 0, 0, 0.46); display: flex; align-items: center; justify-content: center; padding: 18px; }
.dsh-sync-modal { width: min(560px, 100%); max-height: calc(100vh - 36px); display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, #fff)); color: var(--dsh-sync-text); border-radius: var(--dsw-radius-lg, 14px); border: 1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-border-l3, rgba(128,128,128,0.3))); box-shadow: var(--dsw-elevation-prominent, 0 18px 50px rgba(0, 0, 0, 0.3)); overflow: hidden; }
.dsh-sync-modal.is-wide { width: min(1040px, 100%); }
.dsh-sync-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 14px 16px 10px; border-bottom: var(--dsh-sync-border); }
.dsh-sync-modal-title { margin: 0; font-size: 15px; font-weight: 600; word-break: break-word; }
.dsh-sync-modal-sub { margin: 4px 0 0; color: var(--dsh-sync-text-2); font-size: 12px; }
.dsh-sync-modal-body { padding: 12px 16px; overflow-y: auto; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.dsh-sync-modal-foot { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 10px 16px 14px; border-top: var(--dsh-sync-border); }

.dsh-sync-tabs { display: inline-flex; gap: 4px; padding: 3px; border-radius: var(--dsh-sync-radius-sm); background: var(--dsh-sync-card-2); border: var(--dsh-sync-border); align-self: flex-start; }
.dsh-sync-tab { appearance: none; border: none; background: transparent; color: var(--dsh-sync-text-2); padding: 4px 12px; border-radius: calc(var(--dsh-sync-radius-sm) - 2px); font: inherit; font-size: 12.5px; cursor: pointer; }
.dsh-sync-tab.is-active { background: var(--dsh-sync-card); color: var(--dsh-sync-text); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,0.12); }

.dsh-sync-field { display: flex; flex-direction: column; gap: 4px; }
.dsh-sync-field label { font-size: 12px; font-weight: 500; color: var(--dsh-sync-text); }
.dsh-sync-input, .dsh-sync-textarea { width: 100%; border: var(--dsh-sync-border-strong); border-radius: var(--dsh-sync-radius-sm); background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); color: var(--dsh-sync-text); padding: 6px 9px; font: inherit; font-size: 12.5px; }
.dsh-sync-input:focus, .dsh-sync-textarea:focus { outline: 2px solid var(--dsw-focus-ring-color, var(--dsh-sync-accent)); outline-offset: -1px; }
.dsh-sync-textarea { font-family: var(--dsh-sync-mono); font-size: 12px; line-height: 1.5; min-height: 180px; resize: vertical; white-space: pre; }
.dsh-sync-hint { color: var(--dsh-sync-text-2); font-size: 11.5px; margin: 0; }
.dsh-sync-cache-row { display: flex; align-items: center; gap: 8px; }
.dsh-sync-cache-row .dsh-sync-input { flex: 1 1 auto; min-width: 0; }
.dsh-sync-cache-row .dsh-sync-btn { flex: none; }
.dsh-sync-cache-path { font-family: var(--dsh-sync-mono); word-break: break-all; user-select: text; }
.dsh-sync-checkline { display: inline-flex; align-items: flex-start; gap: 7px; font-size: 12.5px; cursor: pointer; }
.dsh-sync-checkline input { margin-top: 2px; accent-color: var(--dsh-sync-accent); }

.dsh-sync-passphrase { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 8px 10px; border-radius: var(--dsh-sync-radius-sm); background: var(--dsh-sync-card); border: var(--dsh-sync-border); }
.dsh-sync-passphrase .dsh-sync-input { flex: 1 1 200px; width: auto; }

.dsh-sync-entry { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius); overflow: hidden; }
.dsh-sync-entry-head { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; padding: 7px 10px; background: var(--dsh-sync-card-2); border-bottom: var(--dsh-sync-border); font-size: 12px; }
.dsh-sync-entry-head b { font-family: var(--dsh-sync-mono); font-weight: 600; }
.dsh-sync-diff-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.dsh-sync-diff-table th { text-align: left; font-size: 11px; font-weight: 500; color: var(--dsh-sync-text-2); padding: 6px 8px; border-bottom: var(--dsh-sync-border); background: var(--dsh-sync-card); }
.dsh-sync-diff-table td { padding: 6px 8px; border-bottom: var(--dsh-sync-border); vertical-align: top; font-size: 12px; }
.dsh-sync-diff-table tr:last-child td { border-bottom: none; }
.dsh-sync-diff-table .col-path { width: 22%; }
.dsh-sync-diff-table .col-val { width: 24%; }
.dsh-sync-diff-table .col-choice { width: 104px; }
.dsh-sync-val { font-family: var(--dsh-sync-mono); font-size: 11.5px; white-space: pre-wrap; word-break: break-word; margin: 0; max-height: 220px; overflow: auto; color: var(--dsh-sync-text); }
.dsh-sync-val.is-local { background: color-mix(in srgb, var(--dsh-sync-info) 6%, transparent); }
.dsh-sync-val.is-remote { background: color-mix(in srgb, var(--dsh-sync-ok) 7%, transparent); }
.dsh-sync-val.is-missing { color: var(--dsh-sync-text-3); font-style: italic; }
.dsh-sync-val.is-secret { color: var(--dsh-sync-warn); font-style: italic; }
.dsh-sync-path { font-family: var(--dsh-sync-mono); font-size: 11.5px; word-break: break-all; }
.dsh-sync-merge-summary { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px; }
.dsh-sync-code-diff { overflow: auto; max-height: min(56vh, 640px); background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); border-radius: var(--dsh-sync-radius-sm); font-size: 12px; line-height: 1.6; }
.dsh-sync-diff-legend { position: sticky; top: 0; z-index: 2; display: flex; gap: 14px; padding: 5px 10px; border-bottom: var(--dsh-sync-border); background: var(--dsw-alias-bg-layer-1, var(--dsh-sync-card)); color: var(--dsh-sync-text-2); font-size: 11.5px; user-select: none; }
.dsh-sync-diff-legend b { color: var(--dsh-sync-accent); font-size: 13px; }
.dsh-sync-code-table { width: 100%; min-width: 680px; border-collapse: collapse; table-layout: fixed; }
.dsh-sync-code-table th { position: sticky; top: 27px; z-index: 1; text-align: left; font-size: 11px; font-weight: 600; color: var(--dsh-sync-text-2); padding: 5px 8px; border-bottom: var(--dsh-sync-border); background: var(--dsw-alias-bg-layer-1, var(--dsh-sync-card)); }
.dsh-sync-code-table th:nth-child(2) { color: var(--dsh-sync-ok); }
.dsh-sync-code-table td { vertical-align: top; padding: 4px 6px; border-bottom: var(--dsh-sync-border); border-left: var(--dsh-sync-border); }
.dsh-sync-code-table td:first-child { border-left: none; }
.dsh-sync-code-row:last-child td { border-bottom: none; }
.dsh-sync-code-cell.is-local { background: color-mix(in srgb, var(--dsh-sync-danger) 6%, transparent); }
.dsh-sync-code-cell.is-remote { background: color-mix(in srgb, var(--dsh-sync-ok) 7%, transparent); }
.dsh-sync-code-cell.is-result { background: color-mix(in srgb, var(--dsh-sync-info) 5%, transparent); }
.dsh-sync-code-cell.is-chosen { background: color-mix(in srgb, var(--dsh-sync-ok) 14%, transparent); }
.dsh-sync-code-cell.is-pending { background: color-mix(in srgb, var(--dsh-sync-warn) 13%, transparent); }
.dsh-sync-code-cell.is-other { opacity: 0.55; }
.dsh-sync-code-cell.is-error { background: color-mix(in srgb, var(--dsh-sync-danger) 12%, transparent); }
.dsh-sync-code-side { display: flex; align-items: flex-start; gap: 3px; }
.dsh-sync-code-lines { flex: 1 1 auto; min-width: 0; }
.dsh-sync-code-line { display: flex; align-items: flex-start; font-family: var(--dsh-sync-mono); }
.dsh-sync-code-line .code { flex: 1; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-sync-code-row.is-pending { box-shadow: inset 3px 0 0 var(--dsh-sync-warn); }
.dsh-sync-result-editor { display: block; width: 100%; box-sizing: border-box; resize: none; margin: 0; padding: 0 4px; border: 1px dashed transparent; border-radius: 4px; background: transparent; color: var(--dsh-sync-text); font-family: var(--dsh-sync-mono); font-size: 12px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; overflow: hidden; field-sizing: content; }
.dsh-sync-result-editor:hover:not(:disabled), .dsh-sync-result-editor:focus { border-color: var(--dsh-sync-accent); background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); outline: none; }
.dsh-sync-result-editor:disabled { color: var(--dsh-sync-text-2); cursor: default; }
.dsh-sync-edit-error { margin-top: 3px; color: var(--dsh-sync-danger); font-size: 11px; font-family: var(--dsh-sync-mono); white-space: pre-wrap; word-break: break-word; }
.dsh-sync-pick-btn { flex: none; appearance: none; border: none; background: transparent; color: var(--dsh-sync-text-3); padding: 0 4px; margin: 0; font: inherit; font-size: 13px; line-height: 1.55; cursor: pointer; border-radius: 4px; }
.dsh-sync-pick-btn:hover:not(:disabled) { color: var(--dsh-sync-text); background: var(--dsw-alias-interactive-bg-hover, transparent); }
.dsh-sync-pick-btn.is-active { color: var(--dsh-sync-ok); font-weight: 700; opacity: 1; }
.dsh-sync-pick-btn:disabled { cursor: default; opacity: 0.45; }
.dsh-sync-pick-btn.is-active:disabled { opacity: 1; }
.dsh-sync-code-note { padding-left: 6px; font-style: italic; color: var(--dsh-sync-text-2); user-select: none; font-family: var(--dsh-sync-font, inherit); margin-bottom: 2px; }
.dsh-sync-inline-choice { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin: 3px 0 4px 12px; color: var(--dsh-sync-text-2); user-select: none; }
.dsh-sync-seg { display: inline-flex; border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius-sm); overflow: hidden; }
.dsh-sync-seg button { appearance: none; border: none; background: transparent; color: var(--dsh-sync-text-2); padding: 2px 8px; font: inherit; font-size: 11.5px; cursor: pointer; }
.dsh-sync-seg button + button { border-left: var(--dsh-sync-border); }
.dsh-sync-seg button.is-active { background: color-mix(in srgb, var(--dsh-sync-accent) 16%, transparent); color: var(--dsh-sync-text); font-weight: 600; }
.dsh-sync-seg button:hover:not(.is-active) { background: var(--dsw-alias-interactive-bg-hover, transparent); }

.dsh-sync-file { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius); overflow: hidden; background: var(--dsh-sync-card); }
.dsh-sync-file-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; padding: 8px 10px; background: var(--dsh-sync-card-2); }
.dsh-sync-file-path { font-family: var(--dsh-sync-mono); font-size: 12px; font-weight: 600; word-break: break-all; flex: 1 1 160px; }
.dsh-sync-file-body { padding: 8px 10px; display: flex; flex-direction: column; gap: 8px; border-top: var(--dsh-sync-border); }
.dsh-sync-line-diff { margin: 0; font-family: var(--dsh-sync-mono); font-size: 11.5px; line-height: 1.55; overflow-x: auto; max-height: 320px; overflow-y: auto; border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius-sm); background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); padding: 4px 0; }
.dsh-sync-line { display: flex; white-space: pre; min-width: max-content; padding-right: 10px; }
.dsh-sync-line .ln { flex: none; width: 38px; text-align: right; padding-right: 8px; color: var(--dsh-sync-text-3); user-select: none; }
.dsh-sync-line .sign { flex: none; width: 14px; user-select: none; }
.dsh-sync-line.is-add { background: color-mix(in srgb, var(--dsh-sync-ok) 16%, transparent); color: var(--dsh-sync-text); }
.dsh-sync-line.is-del { background: color-mix(in srgb, var(--dsh-sync-danger) 14%, transparent); color: var(--dsh-sync-text); }
.dsh-sync-diff-toggle { font-size: 11.5px; color: var(--dsh-sync-text-2); }
.dsh-sync-diff-toggle summary { cursor: pointer; user-select: none; }
.dsh-sync-choice-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.dsh-sync-merge-editor { display: flex; flex-direction: column; gap: 6px; }

.dsh-sync-upload-list { display: flex; flex-direction: column; gap: 6px; }
.dsh-sync-upload-group { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius-sm); padding: 7px 10px; background: var(--dsh-sync-card); }
.dsh-sync-upload-group-title { font-size: 12px; font-weight: 600; margin-bottom: 2px; }
.dsh-sync-upload-items { margin: 0; padding-left: 18px; color: var(--dsh-sync-text-2); font-size: 12px; }
.dsh-sync-upload-items li { word-break: break-all; }
.dsh-sync-upload-pick { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius-sm); padding: 8px 10px; background: var(--dsh-sync-card); display: flex; flex-direction: column; gap: 6px; }
.dsh-sync-upload-pick-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 6px 10px; }
.dsh-sync-upload-pick-tools { display: flex; flex-wrap: wrap; gap: 6px; }
.dsh-sync-upload-pick-list { display: flex; flex-direction: column; max-height: 230px; overflow: auto; border-top: var(--dsh-sync-border); }
.dsh-sync-upload-pick-row { display: flex; align-items: center; gap: 8px 12px; padding: 5px 2px; border-bottom: var(--dsh-sync-border); font-size: 12px; flex-wrap: wrap; }
.dsh-sync-upload-pick-name { flex: 1 1 220px; min-width: 160px; font-family: var(--dsh-sync-mono); font-size: 12px; word-break: break-all; }
.dsh-sync-upload-pick-row .dsh-sync-check { white-space: nowrap; }
.dsh-sync-builds { margin: 0; padding: 8px 10px; border-radius: var(--dsh-sync-radius-sm); background: var(--dsh-sync-card-2); border: var(--dsh-sync-border); font-family: var(--dsh-sync-mono); font-size: 12px; max-height: 180px; overflow: auto; white-space: pre-wrap; word-break: break-all; }

.dsh-sync-toasts { position: fixed; right: 18px; bottom: 18px; z-index: 1200; display: flex; flex-direction: column; gap: 8px; max-width: min(420px, calc(100vw - 36px)); pointer-events: none; }
.dsh-sync-toast { pointer-events: auto; display: flex; align-items: flex-start; gap: 8px; padding: 9px 10px 9px 12px; border-radius: var(--dsh-sync-radius-sm); background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, #222)); color: var(--dsh-sync-text); border: var(--dsh-sync-border-strong); border-left: 3px solid var(--dsh-sync-info); box-shadow: var(--dsw-elevation-prominent, 0 6px 20px rgba(0,0,0,0.25)); font-size: 12.5px; word-break: break-word; }
.dsh-sync-toast.is-success { border-left-color: var(--dsh-sync-ok); }
.dsh-sync-toast.is-warn { border-left-color: var(--dsh-sync-warn); }
.dsh-sync-toast.is-error { border-left-color: var(--dsh-sync-danger); }
.dsh-sync-toast-text { flex: 1; }
.dsh-sync-toast-close { appearance: none; border: none; background: transparent; color: var(--dsh-sync-text-2); cursor: pointer; padding: 0 2px; font-size: 14px; line-height: 1; }

/* The plugin lives in the Settings section column (~560px wide): the plugin list is a
   compact 5-column table (插件 / 配置 / 数据 / 操作 / 同步); diff tables still stack. */
.dsh-sync-embedded .dsh-sync-inner { gap: 10px; }
.dsh-sync-embedded .dsh-sync-summary { grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 6px; }
.dsh-sync-embedded .dsh-sync-stat { padding: 6px 8px; }
.dsh-sync-embedded .dsh-sync-stat-label { font-size: 11px; }
.dsh-sync-embedded .dsh-sync-stat-value { font-size: 16px; line-height: 20px; }
.dsh-sync-embedded .dsh-sync-table { min-width: 480px; }
.dsh-sync-embedded .dsh-sync-table th { padding: 6px 6px; }
.dsh-sync-embedded .dsh-sync-table td { padding: 6px 6px; }
.dsh-sync-embedded .dsh-sync-table th:nth-child(2), .dsh-sync-embedded .dsh-sync-table th:nth-child(3) { width: 84px; }
.dsh-sync-embedded .dsh-sync-table th:nth-child(4) { width: 108px; }
.dsh-sync-embedded .dsh-sync-table th:nth-child(5) { width: 60px; }
.dsh-sync-embedded .dsh-sync-diff-table, .dsh-sync-embedded .dsh-sync-diff-table tbody, .dsh-sync-embedded .dsh-sync-diff-table tr, .dsh-sync-embedded .dsh-sync-diff-table td { display: block; width: 100%; }
.dsh-sync-embedded .dsh-sync-diff-table thead { display: none; }
.dsh-sync-embedded .dsh-sync-diff-table tr { border-bottom: var(--dsh-sync-border); padding: 4px 0; }
.dsh-sync-embedded .dsh-sync-diff-table td { border-bottom: none; padding: 4px 8px; }
.dsh-sync-embedded .dsh-sync-diff-table td::before { content: attr(data-label); display: block; font-size: 11px; color: var(--dsh-sync-text-2); margin-bottom: 2px; }
.dsh-sync-embedded .dsh-sync-diff-table .col-path, .dsh-sync-embedded .dsh-sync-diff-table .col-val, .dsh-sync-embedded .dsh-sync-diff-table .col-choice { width: auto; }

@media (max-width: 820px) {
  .dsh-sync-diff-table, .dsh-sync-diff-table tbody, .dsh-sync-diff-table tr, .dsh-sync-diff-table td { display: block; width: 100%; }
  .dsh-sync-diff-table thead { display: none; }
  .dsh-sync-diff-table tr { border-bottom: var(--dsh-sync-border); padding: 4px 0; }
  .dsh-sync-diff-table td { border-bottom: none; padding: 4px 8px; }
  .dsh-sync-diff-table td::before { content: attr(data-label); display: block; font-size: 11px; color: var(--dsh-sync-text-2); margin-bottom: 2px; }
  .dsh-sync-diff-table .col-path, .dsh-sync-diff-table .col-val, .dsh-sync-diff-table .col-choice { width: auto; }
}
@media (max-width: 520px) {
  .dsh-sync-inner { padding: 14px 10px 120px; }
  .dsh-sync-modal-backdrop { padding: 8px; }
  .dsh-sync-modal { max-height: calc(100vh - 16px); }
}
`;

// src/client/index.jsx
var import_jsx_runtime16 = require("react/jsx-runtime");
var PANEL_ID = "dsh-config-sync";
var inject = ["slots", "locale"];
function report(what, error) {
  try {
    const reason = error && error.message ? error.message : String(error);
    console.warn(`[dsh-config-sync] ${what} failed: ${reason}`);
  } catch {
  }
}
function activeLocaleOf(ctx) {
  try {
    const snap = typeof ctx.locale?.getSnapshot === "function" ? ctx.locale.getSnapshot() : ctx.locale?.getLocale?.();
    return snap?.active ?? null;
  } catch {
    return null;
  }
}
function makeTranslate(ctx) {
  let bound = null;
  try {
    if (typeof ctx.locale?.bind === "function") bound = ctx.locale.bind(NS);
  } catch (error) {
    report("locale bind", error);
  }
  return (key, params) => {
    let text;
    if (bound) {
      try {
        text = bound(key, params);
      } catch {
        text = void 0;
      }
    }
    if (typeof text !== "string" || text === "" || text === key) {
      text = translate(resolveLang(activeLocaleOf(ctx)), key, params);
    }
    return text;
  };
}
function useLocaleRevision(ctx) {
  const locale = ctx.locale;
  const subscribe = (cb) => {
    try {
      const off = locale?.subscribe?.(cb);
      return typeof off === "function" ? off : () => {
      };
    } catch {
      return () => {
      };
    }
  };
  const getSnapshot = () => {
    try {
      const snap = typeof locale?.getSnapshot === "function" ? locale.getSnapshot() : locale?.getLocale?.();
      return snap?.revision ?? snap?.active ?? 0;
    } catch {
      return 0;
    }
  };
  try {
    return (0, import_react9.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
  } catch {
    return 0;
  }
}
function makePanel(ctx, t) {
  return function Panel() {
    useLocaleRevision(ctx);
    return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(TCtx.Provider, { value: t, children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(SyncPanel, { embedded: true }) });
  };
}
function apply(ctx) {
  const t = makeTranslate(ctx);
  try {
    ctx.effect(() => {
      const dispose = ctx.locale.register(NS, DICTS);
      return () => {
        try {
          if (typeof dispose === "function") dispose();
        } catch {
        }
      };
    }, "dsh-config-sync: dictionaries");
  } catch (error) {
    report("dictionary registration", error);
  }
  try {
    ctx.effect(() => {
      if (typeof document === "undefined") return () => {
      };
      const style = document.createElement("style");
      style.setAttribute("data-dsh-config-sync", "");
      style.textContent = STYLES;
      document.head.appendChild(style);
      return () => {
        try {
          style.remove();
        } catch {
        }
      };
    }, "dsh-config-sync: styles");
  } catch (error) {
    report("style injection", error);
  }
  const Panel = makePanel(ctx, t);
  try {
    ctx.slots.inject("settings.section", () => ctx.slots.register({
      name: "settings.section",
      id: PANEL_ID,
      order: 30,
      label: () => t("title"),
      locale: NS
    }, Panel));
  } catch (error) {
    report("settings section registration", error);
  }
}
    return module.exports;
  },
});
