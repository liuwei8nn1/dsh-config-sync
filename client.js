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
var import_react8 = require("react");

// src/client/components/SyncPanel.jsx
var import_react7 = require("react");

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
  entryLabel: "\u914D\u7F6E\u540C\u6B65",
  tabLabel: "\u914D\u7F6E\u540C\u6B65",
  title: "\u914D\u7F6E\u540C\u6B65",
  subtitle: "\u624B\u52A8\u901A\u8FC7 SSH Git \u4ED3\u5E93\u5728\u591A\u53F0\u673A\u5668\u4E4B\u95F4\u540C\u6B65\u7B2C\u4E09\u65B9\u63D2\u4EF6\u3001\u63D2\u4EF6\u914D\u7F6E\u4E0E\u79C1\u6709\u6570\u636E\u76EE\u5F55",
  refresh: "\u62C9\u53D6\u8FDC\u7A0B",
  refreshing: "\u6B63\u5728\u62C9\u53D6\u2026",
  settings: "\u8BBE\u7F6E",
  uploadButton: "\u4E0A\u4F20\u672C\u673A\u2026",
  notLoaded: "\u5C1A\u672A\u62C9\u53D6\u8FDC\u7A0B\u6570\u636E",
  notLoadedHint: "\u70B9\u51FB\u201C\u62C9\u53D6\u8FDC\u7A0B\u201D\u83B7\u53D6\u8FDC\u7A0B\u5FEB\u7167\u540E\u5373\u53EF\u5BF9\u6BD4\u3001\u5B89\u88C5\u3001\u5E94\u7528\u6216\u4E0A\u4F20\u3002",
  refreshDone: "\u5DF2\u62C9\u53D6\u8FDC\u7A0B\u6570\u636E",
  reload: "\u5237\u65B0",
  reloading: "\u6B63\u5728\u5237\u65B0\u2026",
  reloadDone: "\u5DF2\u5237\u65B0\u672C\u673A\u72B6\u6001",
  device: "\u8BBE\u5907",
  branch: "\u5206\u652F",
  subdir: "\u5B50\u76EE\u5F55",
  head: "\u5F53\u524D\u63D0\u4EA4",
  lastRefresh: "\u4E0A\u6B21\u62C9\u53D6",
  never: "\u4ECE\u672A",
  remoteNotLoaded: "\u8FDC\u7A0B\u672A\u52A0\u8F7D",
  sumTotal: "\u63D2\u4EF6\u603B\u6570",
  sumConflicts: "\u51B2\u7A81",
  sumConflictsHint: "\u4EC5\u7EDF\u8BA1\u5DF2\u52FE\u9009\u7684\u914D\u7F6E/\u6570\u636E\uFF1B\u672A\u52FE\u9009\u7684\u51B2\u7A81\u4E0D\u663E\u793A\u3001\u4E0D\u963B\u585E\u5E94\u7528\u3002",
  stateUncheckedDiff: "\u6709\u5DEE\u5F02",
  sumConfigConflicts: "\u914D\u7F6E\u51B2\u7A81",
  sumDataConflicts: "\u6570\u636E\u51B2\u7A81",
  sumVersionConflicts: "\u7248\u672C\u51B2\u7A81",
  sumUpdatable: "\u53EF\u5347\u7EA7",
  sumRemoteOnly: "\u4EC5\u8FDC\u7A0B",
  sumEnabledMismatch: "\u542F\u7528\u72B6\u6001\u4E0D\u540C",
  sumConfigUpdates: "\u914D\u7F6E\u6709\u66F4\u65B0",
  sumDataUpdates: "\u6570\u636E\u6709\u66F4\u65B0",
  sumLocalPathOnly: "\u672C\u673A\u4E13\u7528",
  loading: "\u52A0\u8F7D\u4E2D\u2026",
  loadFailed: "\u52A0\u8F7D\u72B6\u6001\u5931\u8D25",
  retry: "\u91CD\u8BD5",
  colSyncConfig: "\u540C\u6B65\u914D\u7F6E",
  colSyncData: "\u540C\u6B65\u6570\u636E",
  colSync: "\u540C\u6B65",
  colSyncHint: "\u52FE\u9009\u8981\u201C\u5E94\u7528\u6240\u9009/\u4EC5\u5E94\u7528\u8FDC\u7A0B\u6709\u66F4\u65B0\u7684\u9879\u201D\u4ECE\u8FDC\u7A0B\u5E94\u7528\u5230\u672C\u673A\u7684\u65B9\u9762\uFF1B\u9ED8\u8BA4\u4E0D\u52FE\u9009\uFF0C\u4E0D\u5F71\u54CD\u201C\u4E0A\u4F20\u672C\u673A\u201D\u3002",
  badgeLocalOnly: "\u4EC5\u672C\u673A\u4E13\u7528\u63D2\u4EF6",
  badgeRemoteOnly: "\u4EC5\u8FDC\u7A0B\uFF08\u672A\u5B89\u88C5\uFF09",
  badgeLocalOnlyNoRemote: "\u4EC5\u672C\u673A\uFF08\u8FDC\u7A0B\u65E0\uFF09",
  badgeInstalled: "\u5DF2\u5B89\u88C5",
  localVersion: "\u672C\u673A",
  remoteVersion: "\u8FDC\u7A0B",
  versionUnknown: "\u7248\u672C\u672A\u77E5",
  enabled: "\u542F\u7528",
  disabled: "\u505C\u7528",
  alignEnable: "\u542F\u7528\uFF08\u5BF9\u9F50\u8FDC\u7A0B\uFF09",
  alignDisable: "\u505C\u7528\uFF08\u5BF9\u9F50\u8FDC\u7A0B\uFF09",
  install: "\u5B89\u88C5",
  upgrade: "\u5347\u7EA7",
  remove: "\u5378\u8F7D",
  viewConfigDiff: "\u914D\u7F6E\u5DEE\u5F02",
  viewDataDiff: "\u6570\u636E\u5DEE\u5F02",
  resolveConflict: "\u89E3\u51B3\u51B2\u7A81",
  resolveVersion: "\u5904\u7406\u7248\u672C\u51B2\u7A81",
  stateConfigNone: "\u65E0\u914D\u7F6E",
  stateConfigEqual: "\u4E00\u81F4",
  stateConfigRemoteChanged: "\u8FDC\u7A0B\u6709\u66F4\u65B0",
  stateConfigLocalChanged: "\u672C\u673A\u5DF2\u4FEE\u6539",
  stateConfigConflict: "\u51B2\u7A81",
  remoteDeletedBanner: "\u8FDC\u7A0B\u6CA1\u6709\u8BE5\u63D2\u4EF6\u7684\u914D\u7F6E\uFF0C\u672C\u673A\u4ECD\u6709\u914D\u7F6E\uFF1A\u53EF\u4FDD\u7559\u672C\u673A\u914D\u7F6E\uFF0C\u6216\u79FB\u9664\u672C\u673A\u914D\u7F6E\u8986\u76D6\uFF08\u6062\u590D\u63D2\u4EF6\u9ED8\u8BA4\u914D\u7F6E\uFF09\u3002",
  removeLocalConfig: "\u79FB\u9664\u672C\u673A\u914D\u7F6E",
  remoteMissingHint: "\u8FDC\u7A0B\u6CA1\u6709\u8BE5\u63D2\u4EF6\u7684\u914D\u7F6E\uFF1B\u4E0B\u65B9\u4EC5\u5C55\u793A\u672C\u673A\u914D\u7F6E\u5185\u5BB9\u3002\u201C\u4FDD\u7559\u672C\u673A\u5168\u90E8\u201D\u4FDD\u7559\u672C\u673A\u914D\u7F6E\u5E76\u4EE5\u5F53\u524D\u8FDC\u7A0B\u72B6\u6001\u4E3A\u57FA\u7EBF\uFF0C\u201C\u79FB\u9664\u672C\u673A\u914D\u7F6E\u201D\u6062\u590D\u63D2\u4EF6\u9ED8\u8BA4\u914D\u7F6E\u3002",
  stateConfigVersionConflict: "\u7248\u672C\u4E0D\u4E00\u81F4",
  stateConfigUnsyncable: "\u4E0D\u53EF\u540C\u6B65",
  stateConfigMissingLocal: "\u7F3A\u5C11\u672C\u673A\u63D2\u4EF6",
  stateDataNone: "\u65E0\u6570\u636E",
  stateDataEqual: "\u4E00\u81F4",
  stateDataRemoteChanged: "\u8FDC\u7A0B\u6709\u66F4\u65B0",
  stateDataLocalChanged: "\u672C\u673A\u5DF2\u4FEE\u6539",
  stateDataDiverged: "\u53CC\u65B9\u5404\u6709\u4FEE\u6539",
  stateDataConflict: "\u51B2\u7A81",
  stateDataNeedsPassphrase: "\u9700\u8981\u53E3\u4EE4",
  applySelected: "\u5E94\u7528\u6240\u9009",
  applying: "\u6B63\u5728\u5E94\u7528\u2026",
  onlyRemoteUpdated: "\u4EC5\u5E94\u7528\u8FDC\u7A0B\u6709\u66F4\u65B0\u7684\u9879",
  selectedSummary: "\u5DF2\u9009 {config} \u4E2A\u63D2\u4EF6\u7684\u914D\u7F6E\u3001{data} \u4E2A\u63D2\u4EF6\u7684\u6570\u636E",
  conflictHint: "\u6240\u9009\u4E2D\u6709 {count} \u9879\u51B2\u7A81\uFF0C\u9700\u5148\u5728\u5DEE\u5F02\u7A97\u53E3\u4E2D\u89E3\u51B3\uFF08\u70B9\u51FB\u51B2\u7A81\u5FBD\u6807\u6216\u201C\u89E3\u51B3\u51B2\u7A81\u201D\uFF09\uFF0C\u6216\u53D6\u6D88\u52FE\u9009\u8BE5\u9879\u3002",
  nothingToApply: "\u6240\u9009\u9879\u76EE\u4E2D\u6CA1\u6709\u53EF\u81EA\u52A8\u5E94\u7528\u7684\u8FDC\u7A0B\u66F4\u65B0\u3002",
  applyDone: "\u5E94\u7528\u5B8C\u6210",
  applyPartial: "\u90E8\u5206\u9879\u76EE\u5DF2\u5904\u7406\uFF0C\u8BF7\u67E5\u770B\u7ED3\u679C\u4E0E\u63D0\u793A\u3002",
  modalConfig: "\u914D\u7F6E",
  modalData: "\u6570\u636E",
  close: "\u5173\u95ED",
  loadingDiff: "\u6B63\u5728\u52A0\u8F7D\u5DEE\u5F02\u2026",
  diffFailed: "\u52A0\u8F7D\u5DEE\u5F02\u5931\u8D25",
  configEmpty: "\u4E24\u4FA7\u6CA1\u6709\u53EF\u663E\u793A\u7684\u914D\u7F6E\u5DEE\u5F02\u3002",
  dataEmpty: "\u4E24\u4FA7\u6CA1\u6709\u6570\u636E\u6587\u4EF6\u3002",
  rowId: "\u914D\u7F6E\u884C",
  moduleName: "\u6A21\u5757",
  fieldPath: "\u5B57\u6BB5\u8DEF\u5F84",
  baseValue: "\u57FA\u7EBF\u503C",
  localValue: "\u672C\u673A\u503C",
  remoteValue: "\u8FDC\u7A0B\u503C",
  missing: "\uFF08\u4E0D\u5B58\u5728\uFF09",
  secretHidden: "\u2022\u2022\u2022\u2022\u2022\u2022\uFF08\u5DF2\u52A0\u5BC6/\u5DF2\u9690\u85CF\uFF09",
  unsyncableNotice: "\u5B58\u5728\u4E0D\u53EF\u5E8F\u5217\u5316\u7684\u914D\u7F6E\uFF08\u5982 !!js\uFF09\uFF0C\u5DF2\u8DF3\u8FC7\u540C\u6B65\uFF1A{rows}",
  secretPathsNotice: "\u5BC6\u94A5\u5B57\u6BB5\u7684\u503C\u4E0D\u4F1A\u4EE5\u660E\u6587\u663E\u793A\uFF1A{paths}",
  remoteSecretsNote: "\u8FDC\u7A0B\u5305\u542B\u52A0\u5BC6\u7684\u914D\u7F6E\u5BC6\u94A5\uFF1B\u8F93\u5165\u53E3\u4EE4\u540E\u624D\u4F1A\u4F7F\u7528\u8FDC\u7A0B\u5BC6\u94A5\u503C\uFF0C\u5426\u5219\u4FDD\u7559\u672C\u673A\u5BC6\u94A5\u3002",
  useRemoteAll: "\u4F7F\u7528\u8FDC\u7A0B\u5168\u90E8",
  useLocalAll: "\u4FDD\u7559\u672C\u673A\u5168\u90E8",
  applySelectedFields: "\u5408\u5E76\u5E76\u5E94\u7528\u6240\u9009\u5B57\u6BB5",
  mergeConfig: "\u5408\u5E76\u914D\u7F6E",
  useRemoteNoUpgrade: "\u4F7F\u7528\u8FDC\u7A0B\u914D\u7F6E\uFF08\u4E0D\u5347\u7EA7\uFF09",
  upgradeApply: "\u5347\u7EA7\u5E76\u5E94\u7528\u8FDC\u7A0B\u914D\u7F6E",
  keepLocal: "\u4FDD\u7559\u672C\u673A\u914D\u7F6E",
  versionBanner: "\u672C\u673A\u7248\u672C {local} \u4E0E\u8FDC\u7A0B\u7248\u672C {remote} \u4E0D\u4E00\u81F4\uFF1B\u540C\u6B65\u914D\u7F6E\u524D\u5FC5\u987B\u663E\u5F0F\u9009\u62E9\u5904\u7406\u65B9\u5F0F\u3002",
  versionBannerNoLocal: "\u672C\u673A\u4E0E\u8FDC\u7A0B\u63D2\u4EF6\u7248\u672C\u4E0D\u4E00\u81F4\uFF1B\u540C\u6B65\u914D\u7F6E\u524D\u5FC5\u987B\u663E\u5F0F\u9009\u62E9\u5904\u7406\u65B9\u5F0F\u3002",
  fieldLocal: "\u672C\u673A",
  fieldRemote: "\u8FDC\u7A0B",
  mergeHint: "\u6BCF\u4E2A\u5DEE\u5F02\u5B57\u6BB5\u9ED8\u8BA4\u4F7F\u7528\u8FDC\u7A0B\u503C\uFF1B\u9009\u62E9\u201C\u672C\u673A\u201D\u7684\u5B57\u6BB5\u53D6\u672C\u673A\u503C\u3002",
  configFieldChoices: "\u5DEE\u5F02\u5B57\u6BB5\uFF08\u5408\u5E76\u65F6\u751F\u6548\uFF09",
  secretValueChanged: "\u5BC6\u94A5\u503C\u6709\u5DEE\u5F02",
  configSecretsOnlyDiff: "\u516C\u5F00\u914D\u7F6E\u4E00\u81F4\uFF0C\u4EC5\u5BC6\u94A5\u503C\u5B58\u5728\u5DEE\u5F02\uFF08\u5185\u5BB9\u5DF2\u9690\u85CF\uFF09\u3002",
  configSecretsDifferent: "\u5BC6\u94A5\u503C\u5B58\u5728\u5DEE\u5F02\uFF08\u5DF2\u89E3\u5BC6\u5E76\u4EE5\u660E\u6587\u5BF9\u6BD4\uFF0C\u4E0D\u663E\u793A\u5177\u4F53\u503C\uFF09\uFF1A{paths}",
  configSecretsEqualNote: "\u914D\u7F6E\u5BC6\u94A5\u503C\u4E00\u81F4\uFF08\u5DF2\u89E3\u5BC6\u5E76\u4EE5\u660E\u6587\u5BF9\u6BD4\uFF0C\u4E0D\u663E\u793A\u5177\u4F53\u503C\uFF09\u3002",
  badPassphraseConfigNote: "\u53E3\u4EE4\u9519\u8BEF\u6216\u5BC6\u6587\u635F\u574F\uFF0C\u65E0\u6CD5\u89E3\u5BC6\u8FDC\u7A0B\u914D\u7F6E\u5BC6\u94A5\uFF1B\u5DF2\u56DE\u9000\u4E3A\u5BC6\u6587\u6307\u7EB9\u4E0E\u516C\u5F00\u914D\u7F6E\u5BF9\u6BD4\u3002",
  badPassphraseDataNote: "\u53E3\u4EE4\u9519\u8BEF\u6216\u5BC6\u6587\u635F\u574F\uFF0C\u65E0\u6CD5\u89E3\u5BC6\u8FDC\u7A0B\u52A0\u5BC6\u6587\u4EF6\uFF1B\u5DF2\u56DE\u9000\u4E3A\u5BC6\u6587\u6307\u7EB9\u4E0E\u6587\u4EF6\u5143\u6570\u636E\u5BF9\u6BD4\u3002",
  cipherFingerprintNote: "\u8FDC\u7A0B\u5BC6\u6587\u6307\u7EB9\uFF1A{fp}",
  cipherSameAsBase: "\u4E0E\u57FA\u7EBF\u4E00\u81F4\uFF08\u5BC6\u6587\u672A\u53D8\u5316\uFF09",
  cipherDiffersFromBase: "\u4E0E\u57FA\u7EBF\u4E0D\u540C\uFF08\u5BC6\u6587\u5DF2\u53D8\u5316\uFF09",
  cipherNoBase: "\u65E0\u57FA\u7EBF\u6307\u7EB9\uFF08\u4E0B\u6B21\u4E0A\u4F20/\u5E94\u7528\u540E\u8BB0\u5F55\uFF09",
  dataFileEqual: "\u4E00\u81F4",
  dataFileRemoteOnly: "\u4EC5\u8FDC\u7A0B\u65B0\u589E",
  dataFileLocalOnly: "\u4EC5\u672C\u673A\u65B0\u589E",
  dataFileRemoteChanged: "\u8FDC\u7A0B\u6709\u66F4\u65B0",
  dataFileLocalChanged: "\u672C\u673A\u5DF2\u4FEE\u6539",
  dataFileConflict: "\u51B2\u7A81",
  dataFileLocked: "\u5DF2\u52A0\u5BC6\uFF08\u9700\u53E3\u4EE4\uFF09",
  dataFileSecretOmitted: "\u672C\u673A\u5BC6\u94A5\uFF08\u672A\u540C\u6B65\uFF09",
  fileConflictUnresolved: "\u8BF7\u4E3A\u6BCF\u4E2A\u51B2\u7A81\u6587\u4EF6\u9009\u62E9\u201C\u672C\u673A\u201D\u6216\u201C\u8FDC\u7A0B\u201D\uFF08\u6587\u672C\u4E5F\u53EF\u5408\u5E76\u7F16\u8F91\uFF09\u3002",
  useLocalAllData: "\u4F7F\u7528\u672C\u673A\u5168\u90E8",
  useRemoteAllData: "\u4F7F\u7528\u8FDC\u7A0B\u5168\u90E8",
  applySelectedFiles: "\u5E94\u7528\u6240\u9009\u6587\u4EF6",
  chooseLocal: "\u672C\u673A",
  chooseRemote: "\u8FDC\u7A0B",
  mergeEdit: "\u5408\u5E76\u7F16\u8F91",
  loadLocal: "\u4ECE\u672C\u673A\u8F7D\u5165",
  loadRemote: "\u4ECE\u8FDC\u7A0B\u8F7D\u5165",
  mergedContent: "\u5408\u5E76\u540E\u7684\u6587\u672C",
  binaryNoMerge: "\u4E8C\u8FDB\u5236\u6587\u4EF6\u53EA\u80FD\u6574\u4FA7\u9009\u62E9\u672C\u673A\u6216\u8FDC\u7A0B\u3002",
  secretFileNote: "\u5BC6\u94A5\u6587\u4EF6\u5185\u5BB9\u5DF2\u9690\u85CF\uFF0C\u53EA\u80FD\u6574\u4FA7\u9009\u62E9\u672C\u673A\u6216\u8FDC\u7A0B\uFF1B\u9009\u62E9\u8FDC\u7A0B\u9700\u8981\u53E3\u4EE4\u3002",
  lockedNote: "\u8FDC\u7A0B\u6587\u4EF6\u5DF2\u52A0\u5BC6\uFF1B\u89E3\u5BC6\u540E\u53EF\u505A\u660E\u6587\u5BF9\u6BD4\u5E76\u5E94\u7528\uFF0C\u672A\u89E3\u5BC6\u65F6\u4ECD\u4F1A\u663E\u793A\u5BC6\u6587\u6307\u7EB9\u4E0E\u6587\u4EF6\u5143\u6570\u636E\u3002",
  passphrase: "\u53E3\u4EE4",
  passphrasePlaceholder: "\u8F93\u5165\u540E\u81EA\u52A8\u4FDD\u5B58\u5728\u672C\u673A\uFF0C\u91CD\u542F\u81EA\u52A8\u6062\u590D",
  passphraseHint: "\u53E3\u4EE4\u81EA\u52A8\u4FDD\u5B58\u5728\u672C\u673A\u63D2\u4EF6\u72B6\u6001\u76EE\u5F55\uFF08\u4EC5\u672C\u673A\u4F7F\u7528\uFF0C\u4E0D\u8FDB\u5165\u63D2\u4EF6\u6E05\u5355\u3001\u914D\u7F6E\u5FEB\u7167\u6216 Git\uFF09\uFF0C\u91CD\u542F DSH \u540E\u81EA\u52A8\u6062\u590D\uFF1B\u53EA\u9700\u5728\u201C\u8BBE\u7F6E\u201D\u91CC\u914D\u7F6E\u4E00\u6B21\uFF0C\u6240\u6709\u63D2\u4EF6\u4E0E\u5DEE\u5F02/\u4E0A\u4F20/\u5E94\u7528\u5171\u7528\u3002",
  passphraseSet: "\u5DF2\u8BBE\u7F6E",
  passphraseUnset: "\u672A\u8BBE\u7F6E",
  passphraseInSettingsHint: "\u53EA\u9700\u5728\u8FD9\u91CC\u914D\u7F6E\u4E00\u6B21\uFF1A\u6240\u6709\u63D2\u4EF6\u7684\u52A0\u5BC6\u4E0A\u4F20\u3001\u89E3\u5BC6\u5BF9\u6BD4\u4E0E\u5E94\u7528\u5171\u7528\u8FD9\u540C\u4E00\u4E2A\u53E3\u4EE4\u3002\u53E3\u4EE4\u81EA\u52A8\u4FDD\u5B58\u5728\u672C\u673A\u72B6\u6001\u6587\u4EF6\uFF08\u4E0D\u4F1A\u540C\u6B65\u5230 Git\u3001\u4E5F\u4E0D\u4F1A\u5199\u5165\u65E5\u5FD7\uFF09\uFF0C\u91CD\u542F DSH \u540E\u81EA\u52A8\u6062\u590D\uFF1B\u6E05\u7A7A\u8F93\u5165\u6846\u5373\u5220\u9664\u5DF2\u4FDD\u5B58\u53E3\u4EE4\u3002",
  passphraseNotSetHint: "\u5C1A\u672A\u8BBE\u7F6E\u53E3\u4EE4\uFF1A\u5982\u9700\u89E3\u5BC6\u8FDC\u7A0B\u52A0\u5BC6\u5BC6\u94A5\u6216\u4E0A\u4F20\u672C\u673A\u5BC6\u94A5\uFF0C\u8BF7\u5230\u300C\u8BBE\u7F6E \u2192 \u914D\u7F6E\u540C\u6B65 \u2192 \u8BBE\u7F6E\u300D\u586B\u5199\u53E3\u4EE4\uFF0C\u7136\u540E\u91CD\u65B0\u6253\u5F00\u5DEE\u5F02/\u4E0A\u4F20\u9884\u89C8\u3002",
  reloadDiff: "\u4F7F\u7528\u53E3\u4EE4\u91CD\u65B0\u5BF9\u6BD4",
  reloadDiffShort: "\u91CD\u65B0\u5BF9\u6BD4",
  dataSecretsOmitted: "\u672C\u673A\u8BC6\u522B\u5230 {count} \u4E2A\u5BC6\u94A5\u6587\u4EF6\uFF0C\u672A\u7EB3\u5165\u516C\u5F00\u540C\u6B65\u3002",
  dataApplyDone: "\u6570\u636E\u6587\u4EF6\u5DF2\u5E94\u7528",
  settingsTitle: "\u914D\u7F6E\u540C\u6B65\u8BBE\u7F6E",
  gitUrl: "Git \u4ED3\u5E93\u5730\u5740\uFF08\u4EC5 SSH\uFF09",
  gitUrlHint: "\u53EA\u63A5\u53D7 git@host:path \u6216 ssh://\u2026 \u5F62\u5F0F\uFF1B\u4E0D\u5141\u8BB8 http/https\u3001file \u6216\u672C\u5730\u8DEF\u5F84\u3002",
  branchLabel: "\u5206\u652F",
  subdirLabel: "\u4ED3\u5E93\u5185\u5B50\u76EE\u5F55",
  sshKeyPath: "SSH \u79C1\u94A5\u8DEF\u5F84\uFF08\u53EF\u9009\uFF09",
  cacheDir: "\u7F13\u5B58\u76EE\u5F55\uFF08\u53EF\u9009\uFF09",
  cacheDirHint: "\u7559\u7A7A\u4F7F\u7528\u672C\u63D2\u4EF6\u6570\u636E\u76EE\u5F55\u4E0B\u7684 repo\uFF1B\u8BE5\u76EE\u5F55\u7531\u63D2\u4EF6\u7BA1\u7406\uFF0C\u5237\u65B0\u4F1A checkout -f \u91CD\u7F6E\u5DF2\u8DDF\u8E2A\u6587\u4EF6\uFF0C\u4E0A\u4F20\u53EA\u5199\u5165 <subdir>/profiles/<profile>\u3002",
  syncSecrets: "\u542F\u7528\u52A0\u5BC6\u5BC6\u94A5\u540C\u6B65\uFF08\u5B9E\u9A8C\u6027\uFF09",
  syncSecretsHint: "\u9ED8\u8BA4\u5173\u95ED\u3002\u5173\u95ED\u65F6\u8BC6\u522B\u5230\u7684\u5BC6\u94A5\u6587\u4EF6\u4E0D\u4F1A\u4E0A\u4F20\uFF0C\u914D\u7F6E\u4E2D\u7684\u5BC6\u94A5\u5B57\u6BB5\u53EA\u5199\u5165\u9690\u85CF\u6807\u8BB0\u3002\u5F00\u542F\u540E\u9700\u8981\u4F60\u8F93\u5165\u53E3\u4EE4\uFF0C\u4F7F\u7528 AES-256-GCM + scrypt \u52A0\u5BC6\uFF1B\u672C\u63D2\u4EF6\u6CA1\u6709\u5185\u7F6E\u5BC6\u94A5\u3002\u53E3\u4EE4\u81EA\u52A8\u4FDD\u5B58\u5728\u672C\u673A\u72B6\u6001\u6587\u4EF6\uFF0C\u4E0D\u4F1A\u540C\u6B65\u5230 Git\u3002\u5BC6\u94A5\u68C0\u6D4B\u5E76\u975E\u5B8C\u7F8E\uFF0C\u8BF7\u81EA\u884C\u786E\u8BA4\u540C\u6B65\u5185\u5BB9\u3002",
  settingsNote: "\u4FDD\u5B58\u540E\u672C\u63D2\u4EF6\u4F1A\u91CD\u65B0\u52A0\u8F7D\uFF1B\u82E5\u754C\u9762\u77ED\u6682\u65AD\u5F00\u8FDE\u63A5\uFF0C\u8BF7\u7A0D\u5019\u91CD\u8BD5\u3002",
  save: "\u4FDD\u5B58",
  saving: "\u6B63\u5728\u4FDD\u5B58\u2026",
  saved: "\u8BBE\u7F6E\u5DF2\u4FDD\u5B58",
  cancel: "\u53D6\u6D88",
  uploadTitle: "\u4E0A\u4F20\u672C\u673A\u5230\u8FDC\u7A0B",
  uploadPreparing: "\u6B63\u5728\u62C9\u53D6\u8FDC\u7A0B\u5E76\u8BA1\u7B97\u5C06\u53D1\u751F\u7684\u53D8\u66F4\u2026",
  uploadSemantics: "\u4E0A\u4F20\u4F1A\u7528\u672C\u673A\u5185\u5BB9\u66F4\u65B0\u8FDC\u7A0B\u8BE5 profile\uFF1A\u8BF7\u5728\u4E0B\u65B9\u52FE\u9009\u8981\u4E0A\u4F20\u7684\u914D\u7F6E/\u6570\u636E\uFF08\u9ED8\u8BA4\u5168\u90E8\u4E0D\u52FE\u9009\uFF0C\u672A\u52FE\u9009\u7684\u63D2\u4EF6\u5728\u8FDC\u7A0B\u4FDD\u6301\u539F\u6837\uFF1B\u4E0E\u4E3B\u754C\u9762\u7684\u201C\u540C\u6B65\u914D\u7F6E/\u540C\u6B65\u6570\u636E\u201D\u52FE\u9009\u65E0\u5173\uFF09\uFF1B\u63D2\u4EF6\u6E05\u5355\u6309\u672C\u673A\u5168\u91CF\u66F4\u65B0\uFF0C\u8FDC\u7A0B\u5B58\u5728\u4F46\u672C\u673A\u672A\u5B89\u88C5\u7684\u63D2\u4EF6\u4F1A\u4ECE\u8FDC\u7A0B\u8BE5 profile \u5FEB\u7167\u79FB\u9664\u3002",
  uploadPickTitle: "\u9009\u62E9\u8981\u4E0A\u4F20\u7684\u5185\u5BB9",
  uploadPickHint: "\u9ED8\u8BA4\u5168\u90E8\u4E0D\u52FE\u9009\uFF1B\u53EA\u4E0A\u4F20\u4F60\u52FE\u9009\u7684\u63D2\u4EF6\u914D\u7F6E/\u6570\u636E\uFF0C\u672A\u52FE\u9009\u7684\u63D2\u4EF6\u8FDC\u7A0B\u4FDD\u6301\u539F\u6837\u3002",
  uploadPickAllConfig: "\u5168\u9009\u914D\u7F6E",
  uploadPickAllData: "\u5168\u9009\u6570\u636E",
  uploadPickClear: "\u6E05\u7A7A",
  uploadPickConfigCount: "\u914D\u7F6E\uFF08{count} \u9879\uFF09",
  uploadPickConfigRemoteOnly: "\u914D\u7F6E\uFF08\u672C\u673A\u4E3A\u7A7A\uFF0C\u52FE\u9009\u5C06\u79FB\u9664\u8FDC\u7A0B {count} \u9879\uFF09",
  uploadPickDataCount: "\u6570\u636E\uFF08{count} \u4E2A\u6587\u4EF6\uFF09",
  uploadPickDataRemoteOnly: "\u6570\u636E\uFF08\u672C\u673A\u4E3A\u7A7A\uFF0C\u52FE\u9009\u5C06\u79FB\u9664\u8FDC\u7A0B {count} \u4E2A\u6587\u4EF6\uFF09",
  uploadPickSummary: "\u5DF2\u9009\uFF1A\u914D\u7F6E {config} \u4E2A\u63D2\u4EF6\uFF0C\u6570\u636E {data} \u4E2A\u63D2\u4EF6",
  uploadPickNothingYet: "\u8BF7\u5148\u5728\u4E0A\u65B9\u52FE\u9009\u8981\u4E0A\u4F20\u7684\u914D\u7F6E/\u6570\u636E\uFF08\u9ED8\u8BA4\u4E0D\u52FE\u9009\uFF09\u3002",
  uploadChanges: "\u5C06\u53D1\u751F\u7684\u8FDC\u7A0B\u53D8\u66F4",
  pluginsAdded: "\u65B0\u589E\u63D2\u4EF6",
  pluginsRemoved: "\u79FB\u9664\u63D2\u4EF6",
  pluginsChanged: "\u63D2\u4EF6\u4FE1\u606F\u53D8\u5316",
  configsAdded: "\u65B0\u589E\u914D\u7F6E",
  configsRemoved: "\u79FB\u9664\u914D\u7F6E",
  configsChanged: "\u914D\u7F6E\u53D8\u5316",
  dataFilesAdded: "\u65B0\u589E\u6570\u636E\u6587\u4EF6",
  dataFilesRemoved: "\u79FB\u9664\u6570\u636E\u6587\u4EF6",
  dataFilesChanged: "\u6570\u636E\u6587\u4EF6\u53D8\u5316",
  uploadNoChanges: "\u6CA1\u6709\u53D8\u5316\uFF08\u4E0D\u4F1A\u4EA7\u751F\u65B0\u63D0\u4EA4\uFF09",
  secretsPreservedNote: "\u8FDC\u7A0B\u52A0\u5BC6\u5BC6\u94A5\u5C06\u4FDD\u7559\uFF0C\u672A\u968F\u672C\u673A\u66F4\u65B0\u3002",
  uploadWarnings: "\u63D0\u793A",
  uploadConfirm: "\u4E0A\u4F20\u5E76\u63A8\u9001",
  uploadingNow: "\u6B63\u5728\u4E0A\u4F20\u5E76\u63A8\u9001\u2026",
  uploaded: "\u5DF2\u4E0A\u4F20\u5E76\u63A8\u9001\uFF1A{head}",
  uploadedNoChanges: "\u8FDC\u7A0B\u6CA1\u6709\u53D8\u5316\uFF0C\u65E0\u9700\u63D0\u4EA4",
  previewAgain: "\u91CD\u65B0\u9884\u89C8",
  previewFailed: "\u9884\u89C8\u5931\u8D25",
  passphraseNeededUpload: "\u68C0\u6D4B\u5230\u5BC6\u94A5\u5185\u5BB9\u9700\u8981\u53E3\u4EE4\u624D\u80FD\u52A0\u5BC6\u4E0A\u4F20\uFF1B\u4E0D\u8F93\u5165\u53E3\u4EE4\u4E5F\u53EF\u4EE5\u4E0A\u4F20\uFF0C\u4F46\u672C\u673A\u5BC6\u94A5\u4F1A\u88AB\u8DF3\u8FC7\u5E76\u4FDD\u7559\u8FDC\u7A0B\u5DF2\u6709\u52A0\u5BC6\u5BC6\u94A5\u3002",
  buildTitle: "\u9700\u8981\u6279\u51C6\u6784\u5EFA\u811A\u672C",
  buildWarning: "\u4EE5\u4E0B\u4F9D\u8D56\u5305\u542B\u5B89\u88C5/\u6784\u5EFA\u811A\u672C\u3002\u63D2\u4EF6\u7BA1\u7406\u5668\u9700\u8981\u4F60\u7684\u660E\u786E\u6279\u51C6\u624D\u4F1A\u8FD0\u884C\u5B83\u4EEC\uFF1B\u672C\u63D2\u4EF6\u4E0D\u4F1A\u81EA\u52A8\u6279\u51C6\u3002",
  approveAndContinue: "\u6279\u51C6\u5E76\u7EE7\u7EED",
  reject: "\u53D6\u6D88",
  confirmRemoveTitle: "\u5378\u8F7D\u63D2\u4EF6",
  confirmRemoveMessage: "\u786E\u5B9A\u8981\u5378\u8F7D\u672C\u673A\u63D2\u4EF6 {name} \u5417\uFF1F\u5378\u8F7D\u4E0D\u4F1A\u5220\u9664\u672C\u673A\u6570\u636E\u76EE\u5F55\uFF08~/.dsh/<\u63D2\u4EF6\u6570\u636E\u76EE\u5F55>\uFF09\uFF0C\u4E5F\u4E0D\u4F1A\u4FEE\u6539\u8FDC\u7A0B\u5FEB\u7167\u3002",
  actionDone: "\u64CD\u4F5C\u5B8C\u6210",
  restartRequired: "\u9700\u8981\u91CD\u542F DSH \u540E\u751F\u6548",
  operationResult: "\u6700\u8FD1\u64CD\u4F5C\u7ED3\u679C",
  dismiss: "\u5173\u95ED\u63D0\u793A",
  details: "\u8BE6\u60C5",
  warnings: "\u8B66\u544A",
  errorGeneric: "\u8BF7\u6C42\u5931\u8D25",
  copy: "\u590D\u5236",
  error: "\u9519\u8BEF",
  ok: "\u5B8C\u6210",
  passphraseRequired: "\u9700\u8981\u53E3\u4EE4",
  "err.busy": "\u5DF2\u6709\u540C\u6B65\u64CD\u4F5C\u6B63\u5728\u8FDB\u884C\uFF0C\u8BF7\u7A0D\u5019\u518D\u8BD5\u3002",
  "err.invalid-settings": "\u8BBE\u7F6E\u65E0\u6548\uFF0C\u8BF7\u68C0\u67E5 Git \u5730\u5740\u3001\u5206\u652F\u3001\u5B50\u76EE\u5F55\u548C\u8DEF\u5F84\u3002",
  "err.remote-changed": "\u8FDC\u7A0B\u5206\u652F\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u8FDC\u7A0B\u5E76\u91CD\u65B0\u9884\u89C8\u3002",
  "err.conflict": "\u5B58\u5728\u51B2\u7A81\uFF0C\u9700\u8981\u663E\u5F0F\u9009\u62E9\u5904\u7406\u65B9\u5F0F\u3002",
  "err.version-conflict": "\u63D2\u4EF6\u7248\u672C\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u5148\u5904\u7406\u7248\u672C\u51B2\u7A81\u3002",
  "err.passphrase-required": "\u9700\u8981\u8F93\u5165\u53E3\u4EE4\u3002",
  "err.bad-passphrase": "\u53E3\u4EE4\u9519\u8BEF\u6216\u52A0\u5BC6\u6570\u636E\u635F\u574F\u3002",
  "err.conflict-unresolved": "\u8FD8\u6709\u51B2\u7A81\u6587\u4EF6\u672A\u9009\u62E9\u5904\u7406\u65B9\u5F0F\u3002",
  "err.apply-partial": "\u90E8\u5206\u914D\u7F6E\u9879\u672A\u80FD\u5E94\u7528\uFF0C\u57FA\u7EBF\u672A\u66F4\u65B0\u3002",
  "err.plugin-not-installed": "\u672C\u673A\u5C1A\u672A\u5B89\u88C5\u8BE5\u63D2\u4EF6\u3002",
  "err.config-editor-unavailable": "\u914D\u7F6E\u7F16\u8F91\u5668\u5F53\u524D\u4E0D\u53EF\u7528\u3002",
  "err.plugin-manager-unavailable": "\u63D2\u4EF6\u7BA1\u7406\u5668\u5F53\u524D\u4E0D\u53EF\u7528\u3002",
  "err.auth-failed": "SSH \u8BA4\u8BC1\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5BC6\u94A5\u4E0E\u4ED3\u5E93\u6743\u9650\u3002",
  "err.network": "\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u4E0E SSH \u914D\u7F6E\u3002",
  "err.timeout": "Git \u64CD\u4F5C\u8D85\u65F6\u3002",
  "err.not-found": "\u8FDC\u7A0B\u4ED3\u5E93\u6216\u63A5\u53E3\u4E0D\u5B58\u5728\u3002",
  "err.git-missing": "\u672A\u627E\u5230 git \u547D\u4EE4\u3002",
  "err.no-remote-config": "\u8FDC\u7A0B\u6CA1\u6709\u8BE5\u63D2\u4EF6\u7684\u914D\u7F6E\u3002",
  "err.unsyncable": "\u914D\u7F6E\u5305\u542B\u4E0D\u53EF\u5E8F\u5217\u5316\u7684\u503C\uFF08\u5982 !!js\uFF09\uFF0C\u65E0\u6CD5\u540C\u6B65\u3002",
  "err.not-upgradable": "\u65E0\u6CD5\u5347\u7EA7\uFF1A\u8FDC\u7A0B\u7248\u672C\u4E0D\u662F\u66F4\u65B0\u7684 SemVer \u7248\u672C\u3002",
  "err.manual-update-required": "\u8BE5 Git \u63D2\u4EF6\u9700\u8981\u5728\u63D2\u4EF6\u7BA1\u7406\u5668\u4E2D\u624B\u52A8\u66F4\u65B0\u3002",
  "err.expect": "\u64CD\u4F5C\u672A\u6210\u529F\uFF0C\u8BF7\u67E5\u770B\u8BE6\u60C5\u3002",
  "err.unsafe-path": "\u8DEF\u5F84\u4E0D\u5B89\u5168\uFF0C\u5DF2\u62D2\u7EDD\u5199\u5165\u3002",
  "err.merge-not-allowed": "\u8BE5\u6587\u4EF6\u4E0D\u652F\u6301\u5408\u5E76\u7F16\u8F91\u3002",
  "err.invalid-merge": "\u5408\u5E76\u5185\u5BB9\u65E0\u6548\u3002",
  "err.forbidden-origin": "\u8DE8\u7AD9\u8BF7\u6C42\u88AB\u62D2\u7EDD\u3002",
  "err.invalid-json": "\u8BF7\u6C42\u683C\u5F0F\u9519\u8BEF\u3002",
  "err.body-too-large": "\u8BF7\u6C42\u4F53\u8FC7\u5927\u3002",
  "err.settings-unavailable": "\u65E0\u6CD5\u4FDD\u5B58\u8BBE\u7F6E\uFF08\u914D\u7F6E\u7F16\u8F91\u5668\u4E0D\u53EF\u7528\uFF09\u3002",
  "err.install-failed": "\u5B89\u88C5\u5931\u8D25\u3002",
  "err.upgrade-failed": "\u5347\u7EA7\u5931\u8D25\u3002",
  "err.remove-failed": "\u5378\u8F7D\u5931\u8D25\u3002",
  "err.enable-failed": "\u542F\u7528/\u505C\u7528\u5931\u8D25\u3002",
  "err.corrupt-remote": "\u8FDC\u7A0B\u5FEB\u7167\u6570\u636E\u635F\u574F\uFF0C\u8BF7\u91CD\u65B0\u62C9\u53D6\u3002",
  "err.missing-remote-file": "\u8FDC\u7A0B\u6587\u4EF6\u5185\u5BB9\u7F3A\u5931\uFF0C\u8BF7\u91CD\u65B0\u62C9\u53D6\u3002",
  "err.no-version-conflict": "\u672C\u673A\u4E0E\u8FDC\u7A0B\u7248\u672C\u4E00\u81F4\uFF0C\u65E0\u9700\u5904\u7406\u7248\u672C\u51B2\u7A81\u3002",
  "err.not-installed": "\u672C\u673A\u672A\u5B89\u88C5\u8BE5\u63D2\u4EF6\u3002",
  "err.already-installed": "\u672C\u673A\u5DF2\u5B89\u88C5\u8BE5\u63D2\u4EF6\u3002",
  "err.not-in-remote": "\u8FDC\u7A0B\u6CA1\u6709\u8BE5\u63D2\u4EF6\u8BB0\u5F55\u3002",
  "err.not-removable": "\u8BE5\u63D2\u4EF6\u4E0D\u53EF\u5378\u8F7D\u3002",
  "err.unknown-plugin": "\u627E\u4E0D\u5230\u63D2\u4EF6\u8BB0\u5F55\u3002",
  "err.remote-not-loaded": "\u5C1A\u672A\u62C9\u53D6\u8FDC\u7A0B\u6570\u636E\uFF0C\u8BF7\u5148\u62C9\u53D6\u8FDC\u7A0B\u3002",
  colPlugin: "\u63D2\u4EF6",
  colVersionState: "\u7248\u672C\u4E0E\u72B6\u6001",
  colConfig: "\u914D\u7F6E",
  colData: "\u6570\u636E",
  colActions: "\u64CD\u4F5C",
  lineDiffTitle: "\u884C\u7EA7\u5DEE\u5F02",
  fileTooLargeNote: "\u6587\u4EF6\u8F83\u5927\uFF0C\u672A\u663E\u793A\u5B8C\u6574\u6587\u672C\u5DEE\u5F02\uFF0C\u4EC5\u663E\u793A\u5143\u6570\u636E\u3002",
  backupDirNote: "\u5907\u4EFD\u76EE\u5F55\uFF1A{path}",
  secretSyncDisabledNote: "\u5F53\u524D\u672A\u542F\u7528\u201C\u52A0\u5BC6\u540C\u6B65\u5BC6\u94A5\u201D\uFF0C\u65E0\u6CD5\u5E94\u7528\u8FDC\u7A0B\u52A0\u5BC6\u7684\u5BC6\u94A5\u6587\u4EF6\uFF1B\u8BF7\u5148\u5728\u8BBE\u7F6E\u4E2D\u542F\u7528\u3002",
  noPlugins: "\u6CA1\u6709\u53EF\u663E\u793A\u7684\u63D2\u4EF6\u3002",
  encryptedLabel: "\u5DF2\u52A0\u5BC6",
  binaryLabel: "\u4E8C\u8FDB\u5236",
  textLabel: "\u6587\u672C",
  "err.cache-dir-invalid": "\u7F13\u5B58\u76EE\u5F55\u4E0D\u53EF\u7528\uFF08\u76EE\u5F55\u5DF2\u5B58\u5728\u4E14\u975E\u7A7A\uFF0C\u6216\u4E0D\u662F Git \u4ED3\u5E93\uFF09\u3002",
  "err.git-error": "Git \u547D\u4EE4\u5931\u8D25\uFF0C\u8BF7\u67E5\u770B\u8BE6\u60C5\u3002",
  "err.internal-error": "\u5185\u90E8\u9519\u8BEF\u3002",
  "err.invalid-body": "\u8BF7\u6C42\u4F53\u8BFB\u53D6\u5931\u8D25\u3002",
  "err.invalid-context": "\u7F3A\u5C11 DSH profile \u4E0A\u4E0B\u6587\u3002",
  "err.invalid-decision": "\u672A\u77E5\u7684\u5904\u7406\u65B9\u5F0F\u3002",
  "err.invalid-git-url": "Git \u5730\u5740\u65E0\u6548\uFF1A\u53EA\u63A5\u53D7 git@host:path \u6216 ssh:// \u5F62\u5F0F\u3002",
  "err.invalid-request": "\u8BF7\u6C42\u53C2\u6570\u65E0\u6548\u3002",
  "err.invalid-spec": "\u63D2\u4EF6\u5B89\u88C5\u6765\u6E90 spec \u65E0\u6548\u3002",
  "err.method-not-allowed": "\u4EC5\u652F\u6301 POST \u8BF7\u6C42\u3002",
  "err.remote-file-missing": "\u8FDC\u7A0B\u6587\u4EF6\u5185\u5BB9\u7F3A\u5931\uFF0C\u8BF7\u91CD\u65B0\u62C9\u53D6\u8FDC\u7A0B\u3002",
  "err.secret-sync-disabled": "\u672A\u542F\u7528\u201C\u52A0\u5BC6\u540C\u6B65\u5BC6\u94A5\u201D\uFF0C\u65E0\u6CD5\u5E94\u7528\u8FDC\u7A0B\u52A0\u5BC6\u7684\u5BC6\u94A5\u5185\u5BB9\u3002",
  "err.service-unavailable": "\u540C\u6B65\u670D\u52A1\u5C1A\u672A\u5C31\u7EEA\uFF0C\u8BF7\u7A0D\u5019\u91CD\u8BD5\u3002",
  "err.unknown-action": "\u672A\u77E5\u64CD\u4F5C\u3002",
  "err.apply-config-failed": "\u90E8\u5206\u914D\u7F6E\u884C\u672A\u80FD\u5E94\u7528\uFF0C\u57FA\u7EBF\u672A\u66F4\u65B0\u3002",
  "err.local-changed": "\u672C\u673A\u8BBE\u7F6E\u6587\u4EF6\u5728\u5BF9\u6BD4\u540E\u5DF2\u88AB\u4FEE\u6539\uFF0C\u8BF7\u5237\u65B0\u72B6\u6001\u518D\u91CD\u8BD5\u3002",
  "err.corrupt-local": "\u672C\u673A\u8BBE\u7F6E\u6587\u4EF6\u65E0\u6CD5\u89E3\u6790\uFF0C\u5DF2\u4E2D\u6B62\u5199\u5165\u3002",
  "err.unknown-setting-source": "\u672A\u77E5\u7684\u8BBE\u7F6E\u9879\u3002",
  "err.unsupported-setting-source": "\u6682\u4E0D\u652F\u6301\u8BE5\u8BBE\u7F6E\u7C7B\u578B\u3002",
  settingsSectionTitle: "DSH \u8BBE\u7F6E",
  settingsSectionHelp: "\u540C\u6B65 DSH \u81EA\u8EAB\u53CA\u5B58\u50A8\u57DF\u63D2\u4EF6\u8BBE\u7F6E\uFF0C\u72EC\u7ACB\u4E8E\u4E0A\u9762\u7684\u7B2C\u4E09\u65B9\u63D2\u4EF6\u5217\u8868\uFF1B\u9ED8\u8BA4\u4E0D\u52FE\u9009\uFF0C\u52FE\u9009\u540E\u624D\u53C2\u4E0E\u5E94\u7528\u548C\u51B2\u7A81\u7EDF\u8BA1\u3002",
  settingsBuiltinTitle: "DSH \u5185\u7F6E\u8BBE\u7F6E",
  settingsBuiltinHelp: "\u540C\u6B65 profile \u4E2D DSH \u5B98\u65B9\u5185\u7F6E\u63D2\u4EF6\u7684\u914D\u7F6E\u8986\u76D6\uFF08\u5982\u9ED8\u8BA4\u6A21\u578B\u3001\u6A21\u578B\u63D0\u4F9B\u5546\u3001\u4E3B\u9898\u3001\u804A\u5929\u504F\u597D\u3001\u63D2\u4EF6\u5E02\u573A\u7D22\u5F15\u7B49\uFF09\u3002\u8D26\u53F7\u3001\u5F15\u5BFC\u3001\u8BA4\u8BC1\u3001\u9065\u6D4B\u3001\u66F4\u65B0\u4E0E\u8FDC\u7A0B\u8FDE\u63A5\u7B49\u9AD8\u98CE\u9669\u914D\u7F6E\u5DF2\u81EA\u52A8\u6392\u9664\u3002",
  settingsSourceAcpLabel: "ACP Agents \u8BBE\u7F6E",
  settingsSourceAcpHelp: "\u540C\u6B65 ~/.dsh/storages/acp_settings.json \u4E2D tables.settings.overrides\uFF1AACP \u667A\u80FD\u4F53\u914D\u7F6E\uFF08profiles\u3001customProfiles\u3001\u542F\u7528\u72B6\u6001\u3001env/headers \u7B49\uFF09\u3002\u5199\u5165\u540E\u9700\u8981\u91CD\u542F DSH \u751F\u6548\u3002",
  restartRequiredBadge: "\u9700\u91CD\u542F\u751F\u6548",
  restartRequiredNotice: "\u5199\u5165\u6B64\u8BBE\u7F6E\u540E\u9700\u8981\u5B8C\u5168\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u624D\u4F1A\u751F\u6548\uFF1B\u91CD\u542F\u524D\u8BF7\u4E0D\u8981\u5728\u5BF9\u5E94\u63D2\u4EF6\u8BBE\u7F6E\u9875\u4FDD\u5B58\uFF0C\u4EE5\u514D\u5185\u5B58\u91CC\u7684\u65E7\u503C\u8986\u76D6\u521A\u5199\u5165\u7684\u5185\u5BB9\u3002",
  restartRequiredToast: "\u5DF2\u5199\u5165\u8BBE\u7F6E\uFF0C\u8BF7\u5B8C\u5168\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u540E\u751F\u6548",
  colSetting: "\u8BBE\u7F6E\u9879",
  settingChanges: "\u8BBE\u7F6E\u53D8\u66F4",
  "entryDesc.generic": "DSH \u5185\u7F6E\u63D2\u4EF6\u7684 profile \u914D\u7F6E\u8986\u76D6\u3002",
  "entryDesc.builtinHelp": "\u8BE5\u914D\u7F6E\u9879\u6765\u81EA DSH \u5B98\u65B9\u5185\u7F6E\u63D2\u4EF6\uFF1B\u4E0B\u65B9\u6309\u5B57\u6BB5\u5BF9\u6BD4\u672C\u673A\u4E0E\u8FDC\u7A0B\u7684\u6709\u6548\u8986\u76D6\u503C\u3002",
  "entryDesc.agent-default-model": "\u9ED8\u8BA4 Agent \u4F7F\u7528\u7684\u6A21\u578B\u4E0E Provider",
  "entryDesc.llm-pi-ai": "LLM Provider \u5217\u8868\u3001\u6A21\u578B\u4E0E\u63A5\u5165\u5730\u5740",
  "entryDesc.ui-chat": "\u804A\u5929\u9875\u663E\u793A\u7EC6\u9879\u3001\u8BE6\u7EC6\u6A21\u5F0F\u4E0E\u6027\u80FD\u4FE1\u606F",
  "entryDesc.ui-theme": "\u754C\u9762\u4E3B\u9898\u504F\u597D",
  "entryDesc.plugin-market": "\u63D2\u4EF6\u5E02\u573A\u7D22\u5F15\u5730\u5740\u4E0E\u6765\u6E90\u914D\u7F6E",
  "entryDesc.agent-preset-registry": "Agent \u9ED8\u8BA4\u9884\u8BBE\u6CE8\u518C\u8868",
  "entryDesc.subagent-model-selection-settings": "\u5B50\u4EE3\u7406\u53EF\u9009\u6A21\u578B\u767D\u540D\u5355\u4E0E\u542F\u7528\u72B6\u6001",
  "entryDesc.agent-team": "Agent Team \u591A\u667A\u80FD\u4F53\u914D\u7F6E",
  "entryDesc.ui-settings": "\u8BBE\u7F6E\u9875\u5404\u5206\u9875\u7684\u542F\u7528\u72B6\u6001",
  "entryDesc.storageOverrides": "ACP Agents \u8BBE\u7F6E\u8986\u76D6\uFF1Aprofiles/customProfiles\u3001\u542F\u7528\u72B6\u6001\u3001env/headers \u7B49",
  remoteDeletedBannerSetting: "\u8FDC\u7A0B\u6CA1\u6709\u8BE5\u9879\u8BBE\u7F6E\uFF0C\u672C\u673A\u4ECD\u6709\u8BBE\u7F6E\uFF1A\u53EF\u4FDD\u7559\u672C\u673A\u8BBE\u7F6E\uFF0C\u6216\u79FB\u9664\u672C\u673A\u8BBE\u7F6E\u6062\u590D\u9ED8\u8BA4\u3002",
  remoteMissingHintSetting: "\u8FDC\u7A0B\u6CA1\u6709\u8BE5\u9879\u8BBE\u7F6E\uFF1B\u4E0B\u65B9\u4EC5\u5C55\u793A\u672C\u673A\u8BBE\u7F6E\u5185\u5BB9\u3002\u201C\u4FDD\u7559\u672C\u673A\u5168\u90E8\u201D\u4FDD\u7559\u672C\u673A\u8BBE\u7F6E\u5E76\u4EE5\u5F53\u524D\u8FDC\u7A0B\u72B6\u6001\u4E3A\u57FA\u7EBF\uFF0C\u201C\u79FB\u9664\u672C\u673A\u8BBE\u7F6E\u201D\u6062\u590D\u9ED8\u8BA4\u3002",
  removeLocalSetting: "\u79FB\u9664\u672C\u673A\u8BBE\u7F6E"
};
var en = {
  entryLabel: "Config Sync",
  tabLabel: "Config Sync",
  title: "Config Sync",
  subtitle: "Manually sync third-party plugins, plugin config overrides and private data directories across machines through an SSH Git repository",
  refresh: "Pull remote",
  refreshing: "Pulling\u2026",
  settings: "Settings",
  uploadButton: "Upload local\u2026",
  notLoaded: "Remote data has not been pulled yet",
  notLoadedHint: "Click \u201CPull remote\u201D to fetch the remote snapshot; then you can compare, install, apply or upload.",
  refreshDone: "Remote data pulled",
  reload: "Refresh",
  reloading: "Refreshing\u2026",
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
  loading: "Loading\u2026",
  loadFailed: "Failed to load status",
  retry: "Retry",
  colSyncConfig: "Sync config",
  colSyncData: "Sync data",
  colSync: "Sync",
  colSyncHint: "Aspects to apply from remote to local via \u201CApply selected / Apply remote-updated only\u201D. Unchecked by default; does not affect \u201CUpload local\u201D.",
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
  remoteMissingHint: "Remote has no config for this plugin; only local config is shown below. \u201CKeep local\u201D keeps it and records the current remote state as baseline; \u201CRemove local config\u201D restores the plugin default config.",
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
  applying: "Applying\u2026",
  onlyRemoteUpdated: "Apply remote-updated only",
  selectedSummary: "{config} plugin config(s), {data} plugin data set(s) selected",
  conflictHint: "{count} selected item(s) have conflicts; resolve them in the diff dialog first (click a conflict badge or \u201CResolve conflict\u201D), or untick them.",
  nothingToApply: "Nothing among the selected items can be applied automatically.",
  applyDone: "Apply finished",
  applyPartial: "Some items were processed; check the results and messages.",
  modalConfig: "Config",
  modalData: "Data",
  close: "Close",
  loadingDiff: "Loading diff\u2026",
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
  secretHidden: "\u2022\u2022\u2022\u2022\u2022\u2022 (encrypted / hidden)",
  unsyncableNotice: "Non-serializable config (e.g. !!js) is skipped: {rows}",
  secretPathsNotice: "Secret field values are never shown in plaintext: {paths}",
  remoteSecretsNote: "Remote contains encrypted config secrets; a passphrase is needed to use remote secret values, otherwise local secrets are kept.",
  useRemoteAll: "Use all remote",
  useLocalAll: "Keep all local",
  applySelectedFields: "Merge & apply selected fields",
  mergeConfig: "Merge config",
  useRemoteNoUpgrade: "Use remote config (no upgrade)",
  upgradeApply: "Upgrade & apply remote config",
  keepLocal: "Keep local config",
  versionBanner: "Local version {local} differs from remote version {remote}; you must choose how to handle it before syncing config.",
  versionBannerNoLocal: "Local and remote plugin versions differ; choose how to handle it before syncing config.",
  fieldLocal: "Local",
  fieldRemote: "Remote",
  mergeHint: "Each differing field uses the remote value by default; fields marked \u201CLocal\u201D take the local value.",
  configFieldChoices: "Diff fields (used by merge)",
  secretValueChanged: "Secret value differs",
  configSecretsOnlyDiff: "Public config matches; only secret values differ (content hidden).",
  configSecretsDifferent: "Secret values differ (decrypted and compared in plaintext; values not shown): {paths}",
  configSecretsEqualNote: "Config secret values match (decrypted and compared in plaintext; values not shown).",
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
  passphraseNotSetHint: "No passphrase set: to decrypt remote secrets or upload local secrets, enter it in Settings \u2192 Config Sync \u2192 Settings, then reopen the diff/upload preview.",
  reloadDiff: "Reload diff with passphrase",
  reloadDiffShort: "Reload diff",
  dataSecretsOmitted: "{count} secret file(s) detected locally and excluded from public sync.",
  dataApplyDone: "Data files applied",
  settingsTitle: "Config Sync settings",
  gitUrl: "Git repository URL (SSH only)",
  gitUrlHint: "Only git@host:path or ssh://\u2026 is accepted; http/https, file and local paths are rejected.",
  branchLabel: "Branch",
  subdirLabel: "Subdirectory in repository",
  sshKeyPath: "SSH private key path (optional)",
  cacheDir: "Cache directory (optional)",
  cacheDirHint: "Empty uses repo/ under this plugin\u2019s data directory. The cache is plugin-managed: refresh resets tracked files with checkout -f, upload writes only <subdir>/profiles/<profile>.",
  syncSecrets: "Enable encrypted secret sync (experimental)",
  syncSecretsHint: "Off by default. When off, detected secret files are not uploaded and secret config fields become hidden markers only. When on, you enter a passphrase and encryption uses AES-256-GCM + scrypt; there is no built-in key. The passphrase is saved in a local state file and never synced to Git. Secret detection is not perfect\u2014review what you sync.",
  settingsNote: "Saving reloads this plugin; if the UI briefly disconnects, wait a moment and retry.",
  save: "Save",
  saving: "Saving\u2026",
  saved: "Settings saved",
  cancel: "Cancel",
  uploadTitle: "Upload local to remote",
  uploadPreparing: "Pulling remote and computing changes\u2026",
  uploadSemantics: "Upload updates this profile\u2019s remote snapshot with local content: pick what to upload below (nothing is checked by default; unchecked plugins stay as-is remotely; independent of the main \u201CSync config / Sync data\u201D checkboxes). The plugin list is always updated from local, and plugins present remotely but not installed locally are removed from this profile\u2019s remote snapshot.",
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
  uploadingNow: "Uploading and pushing\u2026",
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
  confirmRemoveMessage: "Uninstall local plugin {name}? Uninstalling does not delete the local data directory (~/.dsh/<plugin data dir>) and does not change the remote snapshot.",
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
  "err.invalid-settings": "Invalid settings; check Git URL, branch, subdir and paths.",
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
  "err.remove-failed": "Uninstall failed.",
  "err.enable-failed": "Enable/disable failed.",
  "err.corrupt-remote": "Remote snapshot is corrupted; pull again.",
  "err.missing-remote-file": "Remote file content is missing; pull again.",
  "err.no-version-conflict": "Local and remote versions match; no version conflict.",
  "err.not-installed": "Plugin is not installed locally.",
  "err.already-installed": "Plugin is already installed locally.",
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
  "err.cache-dir-invalid": "Cache directory is unusable (non-empty non-repository directory or invalid).",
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
  remoteMissingHintSetting: "Remote has no settings for this item; only local settings are shown below. \u201CKeep all local\u201D keeps local settings and aligns the baseline with the current remote state; \u201CRemove local settings\u201D restores defaults.",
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
function isMissing(v) {
  return !!(v && typeof v === "object" && v.missing === true && Object.keys(v).length === 1);
}
function isSecretMarker(v) {
  return !!(v && typeof v === "object" && v.$dshSyncSecret === true);
}
function containsSecretMarker(v, depth = 0) {
  if (depth > 12 || v === null || typeof v !== "object") return false;
  if (isSecretMarker(v)) return true;
  if (Array.isArray(v)) return v.some((x) => containsSecretMarker(x, depth + 1));
  for (const key of Object.keys(v)) {
    if (containsSecretMarker(v[key], depth + 1)) return true;
  }
  return false;
}
function formatValue(v, t) {
  if (isMissing(v)) return t("missing");
  if (containsSecretMarker(v)) return t("secretHidden");
  if (v === null) return "null";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  try {
    const text = JSON.stringify(v, null, 2);
    if (typeof text === "string") return text.length > 4e3 ? `${text.slice(0, 4e3)}\u2026` : text;
  } catch {
  }
  return String(v);
}
function shortHead(h) {
  if (typeof h !== "string" || h === "") return "\u2014";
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
    let binary = "";
    const chunk = 32768;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }
  return Buffer.from(str, "utf8").toString("base64");
}
function lineDiff(aText, bText) {
  const a = aText === "" ? [] : String(aText).replace(/\r\n/g, "\n").split("\n");
  const b = bText === "" ? [] : String(bText).replace(/\r\n/g, "\n").split("\n");
  const n = a.length;
  const m = b.length;
  const out = [];
  let prefix = 0;
  while (prefix < n && prefix < m && a[prefix] === b[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && a[n - 1 - suffix] === b[m - 1 - suffix]) suffix += 1;
  for (let i = 0; i < prefix; i += 1) out.push({ t: " ", text: a[i], a: i + 1, b: i + 1 });
  const aMid = a.slice(prefix, n - suffix);
  const bMid = b.slice(prefix, m - suffix);
  const aa = aMid.length;
  const bb = bMid.length;
  if (aa === 0) {
    for (let j = 0; j < bb; j += 1) out.push({ t: "+", text: bMid[j], b: prefix + j + 1 });
  } else if (bb === 0) {
    for (let i = 0; i < aa; i += 1) out.push({ t: "-", text: aMid[i], a: prefix + i + 1 });
  } else if (aa * bb > 1e6) {
    for (let i = 0; i < aa; i += 1) out.push({ t: "-", text: aMid[i], a: prefix + i + 1 });
    for (let j = 0; j < bb; j += 1) out.push({ t: "+", text: bMid[j], b: prefix + j + 1 });
  } else {
    const width = bb + 1;
    const dp = new Uint32Array((aa + 1) * width);
    for (let i2 = aa - 1; i2 >= 0; i2 -= 1) {
      for (let j2 = bb - 1; j2 >= 0; j2 -= 1) {
        dp[i2 * width + j2] = aMid[i2] === bMid[j2] ? dp[(i2 + 1) * width + (j2 + 1)] + 1 : Math.max(dp[(i2 + 1) * width + j2], dp[i2 * width + (j2 + 1)]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < aa && j < bb) {
      if (aMid[i] === bMid[j]) {
        out.push({ t: " ", text: aMid[i], a: prefix + i + 1, b: prefix + j + 1 });
        i += 1;
        j += 1;
      } else if (dp[(i + 1) * width + j] >= dp[i * width + (j + 1)]) {
        out.push({ t: "-", text: aMid[i], a: prefix + i + 1 });
        i += 1;
      } else {
        out.push({ t: "+", text: bMid[j], b: prefix + j + 1 });
        j += 1;
      }
    }
    while (i < aa) {
      out.push({ t: "-", text: aMid[i], a: prefix + i + 1 });
      i += 1;
    }
    while (j < bb) {
      out.push({ t: "+", text: bMid[j], b: prefix + j + 1 });
      j += 1;
    }
  }
  for (let k = 0; k < suffix; k += 1) {
    const ai = n - suffix + k;
    const bi = m - suffix + k;
    out.push({ t: " ", text: a[ai], a: ai + 1, b: bi + 1 });
  }
  return out;
}
function sideBySideRows(aText, bText) {
  const lines = lineDiff(aText, bText);
  const rows = [];
  let i = 0;
  while (i < lines.length) {
    const cur = lines[i];
    if (cur.t === " ") {
      rows.push({ left: { no: cur.a, text: cur.text, kind: "ctx" }, right: { no: cur.b, text: cur.text, kind: "ctx" } });
      i += 1;
      continue;
    }
    const dels = [];
    const adds = [];
    while (i < lines.length && lines[i].t === "-") {
      dels.push(lines[i]);
      i += 1;
    }
    while (i < lines.length && lines[i].t === "+") {
      adds.push(lines[i]);
      i += 1;
    }
    if (dels.length === 0 && adds.length === 0) {
      i += 1;
      continue;
    }
    const len = Math.max(dels.length, adds.length);
    for (let k = 0; k < len; k += 1) {
      rows.push({
        left: dels[k] ? { no: dels[k].a, text: dels[k].text, kind: "del" } : null,
        right: adds[k] ? { no: adds[k].b, text: adds[k].text, kind: "add" } : null
      });
    }
  }
  return rows;
}
function prettyJson(value) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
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
  if (row.versionCompare === "incomparable") versionBadges.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-badge is-muted", children: "\u2260 semver" }, "ic"));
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
        local && remote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-sync-arrow", children: "\u2192" }) : null,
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
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("td", { "data-label": t("colData"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-sync-cell dsh-sync-state-cell", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-sync-badge is-muted", children: "\u2014" }) }) }),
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
var import_react4 = require("react");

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
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { ref: closeRef, type: "button", className: "dsh-sync-btn is-ghost is-icon", "aria-label": t("close"), title: t("close"), onClick: onClose, disabled: busy, children: "\u2715" })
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
    const map = {};
    for (const f of files) map[f.path] = defaultChoice(f);
    return map;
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
      " \xB7 ",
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
            lm ? `${t("localVersion")} ${fmtSize(lm.size)}${lm.secret ? ` \xB7 ${t("secretHidden")}` : ""}` : t("missing"),
            " \xB7 ",
            rm ? `${t("remoteVersion")} ${fmtSize(rm.size)}${rm.encrypted ? ` \xB7 ${t("encryptedLabel")}` : ""}${rm.locked ? " \u{1F512}" : ""}` : t("missing")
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

// src/client/components/DiffModal.jsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function mergeKey(rowId, path) {
  return `${rowId}\0${path}`;
}
function ConfigTab({ plugin, source, list, cfg, stamp, passphrase, busy, runAction, reload }) {
  const t = useT();
  const isSettingSource = !!source;
  const entries = Array.isArray(cfg.entries) ? cfg.entries : [];
  const versionMismatch = !source && (!!cfg.versionMismatch || cfg.state === "version-conflict" || cfg.forcedByVersion === true);
  const canUpgrade = !source && !!(list && list.versionCompare === "remote-newer" && list.actions && list.actions.upgrade);
  const [choices, setChoices] = (0, import_react4.useState)({});
  (0, import_react4.useEffect)(() => {
    setChoices({});
  }, [plugin, source, cfg.localHash, cfg.remoteHash]);
  const fieldChoices = (0, import_react4.useMemo)(() => {
    const out = {};
    for (const entry of entries) {
      const rowId = entry.rowId;
      const map = {};
      for (const d of entry.diffs || []) {
        if (choices[mergeKey(rowId, d.path)] === "local") map[d.path] = "local";
      }
      if (Object.keys(map).length > 0) out[rowId] = map;
    }
    return out;
  }, [choices, entries]);
  const setChoice = (rowId, path, value) => {
    setChoices((prev) => ({ ...prev, [mergeKey(rowId, path)]: value }));
  };
  const setAllLocal = () => {
    const next = {};
    for (const entry of entries) {
      for (const d of entry.diffs || []) next[mergeKey(entry.rowId, d.path)] = "local";
    }
    setChoices(next);
  };
  const setAllRemote = () => setChoices({});
  const run = (payload) => {
    if (busy) return;
    const target = source ? { source } : { plugin };
    runAction(
      { ...payload, ...target, passphrase: passphrase || "", ...stamp ? { expectedStamp: stamp } : {} },
      { onSuccess: () => reload() }
    );
  };
  const runMerge = () => {
    if (versionMismatch) run({ action: "resolve-version", decision: "merge", fieldChoices });
    else run({ action: "resolve-config", decision: "merge", fieldChoices });
  };
  const runWhole = (decision) => {
    if (versionMismatch) {
      if (decision === "local") run({ action: "resolve-version", decision: "keep-local" });
      else if (decision === "merge") run({ action: "resolve-version", decision: "merge", fieldChoices });
      else run({ action: "resolve-version", decision: "use-remote" });
    } else {
      run({ action: "resolve-config", decision, ...decision === "merge" ? { fieldChoices } : {} });
    }
  };
  const secretList = [];
  const sp = cfg.secretPaths || {};
  for (const side of ["local", "remote"]) {
    const map = sp[side] || {};
    for (const rowId of Object.keys(map)) {
      for (const p of map[rowId] || []) secretList.push(`${rowId}:${p}`);
    }
  }
  const unsyncable = Array.isArray(cfg.unsyncable) ? cfg.unsyncable : [];
  const canMerge = unsyncable.length === 0;
  const remoteMissing = cfg.presentRemote === false;
  const sc = cfg.secretsCompare || {};
  const fpText = (fp) => {
    if (!fp) return "";
    if (sc.fingerprintMatchesBase === true) return `${t("cipherSameAsBase")}`;
    if (sc.fingerprintMatchesBase === false) return `${t("cipherDiffersFromBase")}`;
    return `${t("cipherNoBase")}`;
  };
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: [
    isSettingSource && (cfg.requiresRestart || list && list.requiresRestart) ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-notice is-warn", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: t("restartRequiredNotice") }) }) : null,
    cfg.helpKey ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-notice is-info", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { style: { display: "flex", alignItems: "flex-start", gap: 6 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(HelpTip, { text: t(cfg.helpKey) }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: t(cfg.helpKey) })
    ] }) }) : null,
    cfg.remoteSecretsEncrypted ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: `dsh-sync-notice ${sc.state === "equal" ? "is-info" : sc.state === "different" || sc.state === "bad-passphrase" ? "is-warn" : "is-info"}`, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
      sc.state === "bad-passphrase" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: t("badPassphraseConfigNote") }) : sc.state === "different" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: t("configSecretsDifferent", { paths: (sc.paths || []).slice(0, 20).join(", ") || "\u2014" }) }) : sc.state === "equal" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: t("configSecretsEqualNote") }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: t("remoteSecretsNote") }),
      sc.remoteFingerprint ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-sub", style: { marginTop: 3 }, children: [
        t("cipherFingerprintNote", { fp: sc.remoteFingerprint }),
        " \xB7 ",
        fpText(sc.remoteFingerprint)
      ] }) : null
    ] }) }) : null,
    unsyncable.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-notice is-warn", children: t("unsyncableNotice", { rows: unsyncable.map((u) => `${u.rowId || "?"}${u.reason ? ` (${u.reason})` : ""}`).join(", ") }) }) : null,
    secretList.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-notice", children: t("secretPathsNotice", { paths: secretList.slice(0, 20).join(", ") }) }) : null,
    versionMismatch ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: !isSettingSource && list && list.local && list.remote ? t("versionBanner", { local: list.local.version ?? "?", remote: list.remote.version ?? "?" }) : t("versionBannerNoLocal") }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-bottom-actions", children: [
        canUpgrade ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", disabled: busy, onClick: () => run({ action: "resolve-version", decision: "upgrade-apply" }), children: t("upgradeApply") }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: `dsh-sync-btn${canUpgrade ? "" : " is-primary"}`, disabled: busy, onClick: () => run({ action: "resolve-version", decision: "use-remote" }), children: t("useRemoteNoUpgrade") }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn", disabled: busy, onClick: () => run({ action: "resolve-version", decision: "keep-local" }), children: t("keepLocal") })
      ] })
    ] }) : null,
    entries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-notice", children: t("configEmpty") }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: [
      !versionMismatch && cfg.conflict ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-notice is-danger", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: remoteMissing ? isSettingSource ? t("remoteDeletedBannerSetting") : t("remoteDeletedBanner") : t("stateConfigConflict") }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-bottom-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn", disabled: busy, onClick: () => runWhole("local"), children: t("useLocalAll") }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", disabled: busy, onClick: () => runWhole("remote"), children: remoteMissing ? isSettingSource ? t("removeLocalSetting") : t("removeLocalConfig") : t("useRemoteAll") })
        ] })
      ] }) : null,
      remoteMissing ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-notice is-info", children: isSettingSource ? t("remoteMissingHintSetting") : t("remoteMissingHint") }) : null,
      entries.map((entry) => {
        const rowId = entry.rowId;
        const diffs = Array.isArray(entry.diffs) ? entry.diffs : [];
        const localText = entry.localPresent ? prettyJson(entry.localEffective ?? {}) : "";
        const remoteText = entry.remotePresent ? prettyJson(entry.remoteEffective ?? {}) : "";
        const codeRows = localText !== remoteText ? sideBySideRows(localText, remoteText) : [];
        const entryHelp = isSettingSource ? settingEntryDescription(t, rowId, cfg.sourceKind) : "";
        return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-entry", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-entry-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
              t("rowId"),
              ": ",
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("b", { children: rowId }),
              entryHelp ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(HelpTip, { text: entryHelp }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
              t("moduleName"),
              ": ",
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("b", { children: entry.moduleName ?? "?" })
            ] }),
            !entry.localPresent ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dsh-sync-badge is-info", children: t("badgeRemoteOnly") }) : null,
            !entry.remotePresent ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dsh-sync-badge is-neutral", children: t("badgeLocalOnlyNoRemote") }) : null,
            entry.hasSecretDiff ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dsh-sync-badge is-warn", children: t("secretValueChanged") }) : null
          ] }),
          diffs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-sub", style: { padding: "8px 10px" }, children: t("configEmpty") }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
            codeRows.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-code-diff", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("table", { className: "dsh-sync-code-table", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("th", { children: t("localValue") }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("th", { children: t("remoteValue") })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("tbody", { children: codeRows.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("td", { className: `dsh-sync-code-cell${r.left ? ` is-${r.left.kind}` : " is-empty"}`, children: r.left ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-code-line", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "ln", children: r.left.no ?? "" }),
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "code", children: r.left.text === "" ? " " : r.left.text })
                ] }) : null }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("td", { className: `dsh-sync-code-cell${r.right ? ` is-${r.right.kind}` : " is-empty"}`, children: r.right ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-code-line", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "ln", children: r.right.no ?? "" }),
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "code", children: r.right.text === "" ? " " : r.right.text })
                ] }) : null })
              ] }, i)) })
            ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-sub", style: { padding: "8px 10px" }, children: t("configSecretsOnlyDiff") }),
            !remoteMissing ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-config-fields", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-config-fields-title", children: t("configFieldChoices") }),
              diffs.map((d) => {
                const local = choices[mergeKey(rowId, d.path)] === "local";
                return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-config-field", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dsh-sync-path", children: d.path === "" ? "(root)" : d.path }),
                  d.secret ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dsh-sync-badge is-warn", children: t("secretValueChanged") }) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-seg", role: "group", "aria-label": `${d.path} merge choice`, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                      "button",
                      {
                        type: "button",
                        className: local ? "is-active" : "",
                        "aria-pressed": local,
                        disabled: busy,
                        onClick: () => setChoice(rowId, d.path, "local"),
                        children: t("fieldLocal")
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                      "button",
                      {
                        type: "button",
                        className: !local ? "is-active" : "",
                        "aria-pressed": !local,
                        disabled: busy,
                        onClick: () => setChoice(rowId, d.path, "remote"),
                        children: t("fieldRemote")
                      }
                    )
                  ] }),
                  !d.secret ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "dsh-sync-sub dsh-sync-config-field-values", children: [
                    formatValue(d.local, t),
                    " \u2192 ",
                    formatValue(d.remote, t)
                  ] }) : null
                ] }, d.path);
              })
            ] }) : null
          ] })
        ] }, rowId);
      }),
      !remoteMissing ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "dsh-sync-hint", children: t("mergeHint") }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-bottom-actions", style: { justifyContent: "flex-end" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: setAllLocal, disabled: busy || !canMerge, children: [
            t("fieldLocal"),
            " \xD7 ",
            t("useLocalAll")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: setAllRemote, disabled: busy || !canMerge, children: [
            t("fieldRemote"),
            " \xD7 ",
            t("useRemoteAll")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: runMerge, disabled: busy || !canMerge, children: t("applySelectedFields") })
        ] })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-bottom-actions", style: { justifyContent: "flex-end" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", disabled: busy, onClick: () => runWhole("local"), children: t("useLocalAll") }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", disabled: busy, onClick: () => runWhole("remote"), children: remoteMissing ? isSettingSource ? t("removeLocalSetting") : t("removeLocalConfig") : t("useRemoteAll") })
      ] })
    ] })
  ] });
}
function DiffModal({ plugin, source, initialTab, passphrase, syncSecrets, busy: externalBusy = false, onClose, runAction, onChanged }) {
  const t = useT();
  const isSettingSource = !!source;
  const [tab, setTab] = (0, import_react4.useState)(isSettingSource || initialTab !== "data" ? "config" : "data");
  const [state, setState] = (0, import_react4.useState)({ phase: "loading", diff: null, error: null });
  const alive = (0, import_react4.useRef)(true);
  const seq = (0, import_react4.useRef)(0);
  const loadDiff = (0, import_react4.useCallback)(async (pw) => {
    const mine = ++seq.current;
    setState((prev) => ({ ...prev, phase: "loading", error: null }));
    try {
      const target = source ? { source } : { plugin };
      const res = await api("diff", { ...target, passphrase: typeof pw === "string" ? pw : "" });
      if (!alive.current || mine !== seq.current) return;
      setState({ phase: "ready", diff: res && res.diff ? res.diff : null, error: null });
    } catch (err2) {
      if (!alive.current || mine !== seq.current) return;
      setState({ phase: "error", diff: null, error: err2 });
    }
  }, [plugin, source]);
  (0, import_react4.useEffect)(() => {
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
  const reload = (0, import_react4.useCallback)(async () => {
    onChanged?.();
    await loadDiff(passphrase);
  }, [loadDiff, onChanged, passphrase]);
  const busy = loading || !!externalBusy;
  const err = state.phase === "error" ? state.error : null;
  const targetName = list ? list.labelKey ? t(list.labelKey) : list.name || source || plugin : source || plugin;
  const modalTitle = `${targetName} \xB7 ${tab === "data" ? t("modalData") : t("modalConfig")}`;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    Modal,
    {
      title: modalTitle,
      subtitle: t("title"),
      onClose,
      wide: true,
      busy,
      footer: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_jsx_runtime6.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onClose, children: t("close") }) }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-tabs", role: "tablist", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
            !isSettingSource ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-passphrase", style: { padding: 0, border: "none", background: "transparent" }, children: [
            passphrase ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "dsh-sync-hint", children: [
              t("passphrase"),
              ": ",
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("b", { children: t("passphraseSet") })
            ] }) : syncSecrets ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dsh-sync-hint", children: t("passphraseNotSetHint") }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: () => loadDiff(passphrase), disabled: loading, children: t("reloadDiffShort") })
          ] })
        ] }),
        loading ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-loading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }),
          t("loadingDiff")
        ] }) : null,
        err ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dsh-sync-notice-title", children: t("diffFailed") }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: errorText(t, err) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => loadDiff(passphrase), children: t("retry") })
        ] }) : null,
        !err && !loading && tab === "config" && cfg ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
          }
        ) : null,
        !isSettingSource && !err && !loading && tab === "data" && data ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
var import_react5 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function SettingsModal({ status, passphrase, onPassphraseChange, onPassphraseCommit, onClose, onSaved }) {
  const t = useT();
  const s = status && status.settings || {};
  const [form, setForm] = (0, import_react5.useState)({
    gitUrl: s.gitUrl || "",
    branch: s.branch || "",
    subdir: s.subdir || "",
    sshKeyPath: s.sshKeyPath || "",
    cacheDir: s.cacheDir || "",
    syncSecrets: !!s.syncSecrets
  });
  const [saving, setSaving] = (0, import_react5.useState)(false);
  const [error, setError] = (0, import_react5.useState)("");
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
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
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    Modal,
    {
      title: t("settingsTitle"),
      onClose,
      busy: saving,
      footer: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onClose, disabled: saving, children: t("cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: save, disabled: saving, children: [
          saving ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
          saving ? t("saving") : t("save")
        ] })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("label", { htmlFor: "dsh-sync-set-giturl", children: t("gitUrl") }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { id: "dsh-sync-set-giturl", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.gitUrl, onChange: (e) => setField("gitUrl", e.target.value), disabled: saving }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "dsh-sync-hint", children: t("gitUrlHint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("label", { htmlFor: "dsh-sync-set-branch", children: t("branchLabel") }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { id: "dsh-sync-set-branch", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.branch, onChange: (e) => setField("branch", e.target.value), disabled: saving })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("label", { htmlFor: "dsh-sync-set-subdir", children: t("subdirLabel") }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { id: "dsh-sync-set-subdir", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.subdir, onChange: (e) => setField("subdir", e.target.value), disabled: saving })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("label", { htmlFor: "dsh-sync-set-ssh", children: t("sshKeyPath") }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { id: "dsh-sync-set-ssh", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.sshKeyPath, onChange: (e) => setField("sshKeyPath", e.target.value), disabled: saving })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("label", { htmlFor: "dsh-sync-set-cache", children: t("cacheDir") }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { id: "dsh-sync-set-cache", className: "dsh-sync-input", type: "text", spellCheck: false, value: form.cacheDir, onChange: (e) => setField("cacheDir", e.target.value), disabled: saving }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "dsh-sync-hint", children: t("cacheDirHint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "dsh-sync-checkline", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { type: "checkbox", checked: !!form.syncSecrets, onChange: (e) => setField("syncSecrets", e.target.checked), disabled: saving }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: t("syncSecrets") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "dsh-sync-hint", children: t("syncSecretsHint") }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "dsh-sync-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("label", { htmlFor: "dsh-sync-set-pass", children: t("passphrase") }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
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
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "dsh-sync-hint", children: t("passphraseInSettingsHint") })
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: error }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "dsh-sync-hint", children: t("settingsNote") })
      ]
    }
  );
}

// src/client/components/UploadPreviewModal.jsx
var import_react6 = require("react");
var import_jsx_runtime8 = require("react/jsx-runtime");
function ChangeGroup({ label, items }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const shown = items.slice(0, 100);
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-group", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-group-title", children: [
      label,
      " (",
      items.length,
      ")"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("ul", { className: "dsh-sync-upload-items", children: shown.map((it, i) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("li", { children: String(it) }, i)) }),
    items.length > shown.length ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-hint", children: [
      "\u2026 +",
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
  const initial = (0, import_react6.useRef)(cleanSelectionMap(initialSelection)).current;
  const [phase, setPhase] = (0, import_react6.useState)("loading");
  const [preview, setPreview] = (0, import_react6.useState)(null);
  const [choices, setChoices] = (0, import_react6.useState)([]);
  const [selection, setSelection] = (0, import_react6.useState)(initial);
  const [refreshing, setRefreshing] = (0, import_react6.useState)(false);
  const [error, setError] = (0, import_react6.useState)(null);
  const aliveRef = (0, import_react6.useRef)(true);
  const seqRef = (0, import_react6.useRef)(0);
  const selectionRef = (0, import_react6.useRef)(selection);
  const expectedHeadRef = (0, import_react6.useRef)(null);
  selectionRef.current = selection;
  const fetchPreview = (0, import_react6.useCallback)(async (sel, opts = {}) => {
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
      if (typeof data.expectedHead === "string" && data.expectedHead !== "") expectedHeadRef.current = data.expectedHead;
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
  (0, import_react6.useEffect)(() => {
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
  (0, import_react6.useEffect)(() => {
    if (phase !== "ready" || choices.length === 0) return;
    const current = cleanSelectionMap(selectionRef.current);
    const pruned = pruneSelectionToChoices(current, choices);
    if (JSON.stringify(pruned) === JSON.stringify(current)) return;
    selectionRef.current = pruned;
    setSelection(pruned);
    onSelectionChange?.(pruned);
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
        expectedHead: preview.expectedHead ?? expectedHeadRef.current ?? null,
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
  const footer = /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => fetchPreview(selectionRef.current, { cached: false }), disabled: loading || refreshing || uploading, children: t("previewAgain") }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onClose, disabled: uploading, children: t("cancel") }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: doUpload, disabled: !canUpload, children: [
      uploading || refreshing ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
      uploading ? t("uploadingNow") : t("uploadConfirm")
    ] })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Modal, { title: t("uploadTitle"), onClose, busy: uploading, wide: true, footer, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("uploadSemantics") }),
    loading ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-loading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }),
      t("uploadPreparing")
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: errorText(t, error) }) : null,
    hasChoices ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-pick", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-pick-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-upload-group-title", style: { margin: 0 }, children: t("uploadPickTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-hint", style: { marginTop: 2 }, children: t("uploadPickHint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-pick-tools", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: selectAllConfig, disabled: uploading || refreshing || loading, children: t("uploadPickAllConfig") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: selectAllData, disabled: uploading || refreshing || loading, children: t("uploadPickAllData") }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "dsh-sync-btn is-small", onClick: clearSelection, disabled: uploading || refreshing || loading || selectedAspectCount === 0, children: t("uploadPickClear") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-upload-pick-list", children: choices.map((c) => {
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
        return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-pick-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "dsh-sync-upload-pick-name", children: [
            isSource ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "dsh-sync-badge is-info", style: { marginRight: 6 }, children: t("settingsSectionTitle") }) : null,
            displayName,
            helpText ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(HelpTip, { text: helpText }) : null,
            isSource && c.requiresRestart ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "dsh-sync-badge is-warn", style: { marginLeft: 6 }, children: t("restartRequiredBadge") }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { className: `dsh-sync-check${cfgDisabled ? " is-disabled" : ""}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "input",
              {
                type: "checkbox",
                checked: !!sel.config,
                disabled: cfgDisabled || uploading || refreshing || loading,
                onChange: (e) => toggleAspect(key, "config", e.target.checked)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: cfgText })
          ] }),
          !isSource ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { className: `dsh-sync-check${dataDisabled ? " is-disabled" : ""}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "input",
              {
                type: "checkbox",
                checked: !!sel.data,
                disabled: dataDisabled || uploading || refreshing || loading,
                onChange: (e) => toggleAspect(key, "data", e.target.checked)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: dataText })
          ] }) : null
        ] }, key);
      }) }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-hint", style: { marginTop: 4 }, children: t("uploadPickSummary", { config: selectedConfigCount, data: selectedDataCount }) })
    ] }) : null,
    needsPass ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("passphraseNeededUpload") }) : null,
    needsPass && !passphrase ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("passphraseNotSetHint") }) : null,
    needsPass && passphrase ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("passphraseHint") }) : null,
    !loading && ch ? !ch.hasChanges ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-notice", children: selectedAspectCount === 0 && hasChoices ? t("uploadPickNothingYet") : t("uploadNoChanges") }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-list", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-group-title", style: { margin: 0 }, children: [
        t("uploadChanges"),
        preview && preview.expectedHead ? ` \xB7 HEAD ${String(preview.expectedHead).slice(0, 7)}` : ""
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: t("pluginsAdded"), items: ch.pluginsAdded }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: t("pluginsRemoved"), items: ch.pluginsRemoved }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: t("pluginsChanged"), items: ch.pluginsChanged }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: t("configsAdded"), items: ch.configsAdded }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: t("configsRemoved"), items: ch.configsRemoved }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: t("configsChanged"), items: ch.configsChanged }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: `${t("modalConfig")} \xB7 ${t("details")}`, items: configItems }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: `${t("settingChanges")} \xB7 ${t("details")}`, items: settingItems }),
      ch.dataFilesAdded || ch.dataFilesRemoved || ch.dataFilesChanged ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: `${t("modalData")} \xB7 ${t("details")}`, items: numericData }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ChangeGroup, { label: `${t("modalData")} \xB7 ${t("uploadChanges")}`, items: dataItems })
    ] }) : null,
    ch && ch.secretsPreserved ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "dsh-sync-hint", children: t("secretsPreservedNote") }) : null,
    preview && Array.isArray(preview.warnings) && preview.warnings.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "dsh-sync-upload-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "dsh-sync-upload-group-title", children: t("uploadWarnings") }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("ul", { className: "dsh-sync-upload-items", children: preview.warnings.map((w, i) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("li", { children: String(w) }, i)) })
    ] }) : null
  ] });
}

// src/client/components/BuildApprovalModal.jsx
var import_jsx_runtime9 = require("react/jsx-runtime");
function BuildApprovalModal({ pendingBuilds, busy = false, onApprove, onReject }) {
  const t = useT();
  const list = Array.isArray(pendingBuilds) ? pendingBuilds : [];
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
    Modal,
    {
      title: t("buildTitle"),
      onClose: onReject,
      busy,
      footer: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onReject, disabled: busy, children: t("reject") }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: onApprove, disabled: busy, children: [
          busy ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
          t("approveAndContinue")
        ] })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { style: { margin: 0 }, children: t("buildWarning") }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("pre", { className: "dsh-sync-builds", children: list.join("\n") })
      ]
    }
  );
}

// src/client/components/ConfirmModal.jsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function ConfirmModal({ title, message, confirmLabel, cancelLabel, danger = false, busy = false, error = "", onConfirm, onCancel }) {
  const t = useT();
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
    Modal,
    {
      title: title || t("ok"),
      onClose: onCancel,
      busy,
      footer: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: onCancel, disabled: busy, children: cancelLabel || t("cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("button", { type: "button", className: `dsh-sync-btn${danger ? " is-danger" : " is-primary"}`, onClick: onConfirm, disabled: busy, children: [
          busy ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
          confirmLabel || t("ok")
        ] })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { style: { margin: 0, color: "var(--dsh-sync-text)" }, children: message }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: error }) : null
      ]
    }
  );
}

// src/client/components/Toast.jsx
var import_jsx_runtime11 = require("react/jsx-runtime");
function ToastStack({ toasts, onDismiss }) {
  const t = useT();
  if (!Array.isArray(toasts) || toasts.length === 0) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "dsh-sync-toasts", role: "status", "aria-live": "polite", children: toasts.map((toast) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: `dsh-sync-toast is-${toast.kind || "info"}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "dsh-sync-toast-text", children: toast.text }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { type: "button", className: "dsh-sync-toast-close", "aria-label": t("dismiss"), title: t("dismiss"), onClick: () => onDismiss?.(toast.id), children: "\u2715" })
  ] }, toast.id)) });
}

// src/client/components/SyncPanel.jsx
var import_jsx_runtime12 = require("react/jsx-runtime");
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
    backupDir: res.backupDir || null
  };
  return out;
}
function StatCard({ label, value, tone, title }) {
  const zero = !value;
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: `dsh-sync-stat${zero ? " is-zero" : tone ? ` is-${tone}` : ""}`, title, children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "dsh-sync-stat-label", children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "dsh-sync-stat-value", children: value || 0 })
  ] });
}
function SyncPanel({ embedded = false }) {
  const t = useT();
  const [status, setStatus] = (0, import_react7.useState)(null);
  const [loading, setLoading] = (0, import_react7.useState)(true);
  const [loadError, setLoadError] = (0, import_react7.useState)(null);
  const [busyLabel, setBusyLabel] = (0, import_react7.useState)("");
  const busyRef = (0, import_react7.useRef)(false);
  const [passphrase, setPassphrase] = (0, import_react7.useState)("");
  const [selections, setSelections] = (0, import_react7.useState)({});
  const [uploadSelections, setUploadSelections] = (0, import_react7.useState)({});
  const [hydrated, setHydrated] = (0, import_react7.useState)(false);
  const applySavedJsonRef = (0, import_react7.useRef)("{}");
  const uploadSavedJsonRef = (0, import_react7.useRef)("{}");
  const applySaveChainRef = (0, import_react7.useRef)(Promise.resolve());
  const uploadSaveChainRef = (0, import_react7.useRef)(Promise.resolve());
  const passphraseRef = (0, import_react7.useRef)("");
  const passphraseHydratedRef = (0, import_react7.useRef)(false);
  const passphraseDirtyRef = (0, import_react7.useRef)(false);
  const passphraseSavedRef = (0, import_react7.useRef)("");
  const passphraseTimerRef = (0, import_react7.useRef)(null);
  const passphraseSaveChainRef = (0, import_react7.useRef)(Promise.resolve());
  passphraseRef.current = passphrase;
  const [toasts, setToasts] = (0, import_react7.useState)([]);
  const toastSeq = (0, import_react7.useRef)(0);
  const [result, setResult] = (0, import_react7.useState)(null);
  const [modal, setModal] = (0, import_react7.useState)(null);
  const [approval, setApproval] = (0, import_react7.useState)(null);
  const [removeTarget, setRemoveTarget] = (0, import_react7.useState)(null);
  const [removeError, setRemoveError] = (0, import_react7.useState)("");
  const aliveRef = (0, import_react7.useRef)(true);
  const mounted = (0, import_react7.useCallback)(() => aliveRef.current, []);
  (0, import_react7.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  const commitPassphrase = (0, import_react7.useCallback)(async () => {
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
  const schedulePassphraseCommit = (0, import_react7.useCallback)(() => {
    if (passphraseTimerRef.current) clearTimeout(passphraseTimerRef.current);
    passphraseTimerRef.current = setTimeout(() => {
      passphraseTimerRef.current = null;
      void commitPassphrase().catch(() => {
      });
    }, 350);
  }, [commitPassphrase]);
  const handlePassphraseChange = (0, import_react7.useCallback)((value) => {
    passphraseDirtyRef.current = true;
    setPassphrase(value);
    passphraseRef.current = value;
    if (passphraseHydratedRef.current) schedulePassphraseCommit();
  }, [schedulePassphraseCommit]);
  (0, import_react7.useEffect)(() => {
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
  (0, import_react7.useEffect)(() => () => {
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
  const dismissToast = (0, import_react7.useCallback)((id) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);
  const addToast = (0, import_react7.useCallback)((text, kind = "info") => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev.slice(-4), { id, text, kind }]);
    if (kind !== "error") {
      setTimeout(() => {
        if (mounted()) setToasts((prev) => prev.filter((x) => x.id !== id));
      }, 4800);
    }
  }, [mounted]);
  const loadStatus = (0, import_react7.useCallback)(async (silent = false) => {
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
  (0, import_react7.useEffect)(() => {
    loadStatus(false);
  }, [loadStatus]);
  const remoteLoaded = !!(status && status.remote && status.remote.loaded);
  const rows = (0, import_react7.useMemo)(() => status && Array.isArray(status.rows) ? status.rows : [], [status]);
  const sources = (0, import_react7.useMemo)(() => status && Array.isArray(status.sources) ? status.sources : [], [status]);
  (0, import_react7.useEffect)(() => {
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
  (0, import_react7.useEffect)(() => {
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
  (0, import_react7.useEffect)(() => {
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
  const runExclusive = (0, import_react7.useCallback)(async (label, fn) => {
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
  const executeAction = (0, import_react7.useCallback)(async (payload, opts = {}) => {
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
      if (res && res.restartRequired) addToast(t("restartRequired"), "warn");
      else if (res && res.application === "overridden") addToast(t("operationResult") + " \xB7 " + (res.message || t("actionDone")), "warn");
      else addToast(t("actionDone"), "success");
      opts.onSuccess?.(res, payload);
      return res;
    } catch (err) {
      if (!mounted()) return null;
      setResult({
        kind: "error",
        action: payload.action || null,
        plugin: payload.plugin || null,
        error: { code: err && err.code, message: errorText(t, err) }
      });
      addToast(errorText(t, err), "error");
      opts.onError?.(err);
      return null;
    }
  }, [addToast, loadStatus, mounted, t]);
  const runAction = (0, import_react7.useCallback)((payload, opts = {}) => {
    return runExclusive(`action:${payload && payload.action ? payload.action : "action"}`, () => executeAction(payload, opts));
  }, [executeAction, runExclusive]);
  const approveBuilds = (0, import_react7.useCallback)(async () => {
    const current = approval;
    if (!current) return;
    setApproval({ ...current, busy: true });
    await runExclusive("approve-builds", async () => {
      const res = await executeAction(
        { ...current.payload, approvedBuilds: current.pendingBuilds },
        current.opts
      );
      if (!mounted()) return;
      if (res && res.pending) return;
      setApproval(null);
    });
  }, [approval, executeAction, mounted, runExclusive]);
  const rejectBuilds = (0, import_react7.useCallback)(() => {
    if (approval && approval.busy) return;
    setApproval(null);
  }, [approval]);
  const doRefresh = (0, import_react7.useCallback)(() => {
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
  const doReload = (0, import_react7.useCallback)(() => {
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
  (0, import_react7.useEffect)(() => {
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
  const toggleSelection = (0, import_react7.useCallback)((name, aspect, checked) => {
    setSelections((prev) => ({
      ...prev,
      [name]: { config: false, data: false, ...prev[name] || {}, [aspect]: !!checked }
    }));
  }, []);
  const conflictRows = (0, import_react7.useMemo)(() => {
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
  const selectedConflictStats = (0, import_react7.useMemo)(() => {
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
  const selectedCounts = (0, import_react7.useMemo)(() => {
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
  const remoteOnlyItems = (0, import_react7.useMemo)(
    () => remoteLoaded ? buildApplyItems(rows, sources, selections, true) : [],
    [rows, sources, selections, remoteLoaded]
  );
  const applyItems = (0, import_react7.useCallback)(async (items) => {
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
  const onApplySelected = (0, import_react7.useCallback)(() => {
    if (!remoteLoaded || conflictRows.length > 0) return;
    const items = buildApplyItems(rows, sources, selections, false);
    void applyItems(items);
  }, [applyItems, conflictRows.length, remoteLoaded, rows, sources, selections]);
  const onApplyRemoteOnly = (0, import_react7.useCallback)(() => {
    if (!remoteLoaded || conflictRows.length > 0) return;
    const items = buildApplyItems(rows, sources, selections, true);
    void applyItems(items);
  }, [applyItems, conflictRows.length, remoteLoaded, rows, sources, selections]);
  const openDiff = (0, import_react7.useCallback)((plugin, tab) => {
    if (busyRef.current) return;
    setModal({ type: "diff", plugin, tab: tab === "data" ? "data" : "config" });
  }, []);
  const openSourceDiff = (0, import_react7.useCallback)((source) => {
    if (busyRef.current) return;
    setModal({ type: "diff", source, tab: "config" });
  }, []);
  const onActionClick = (0, import_react7.useCallback)((action, plugin) => {
    if (busyRef.current) return;
    if (action === "remove") {
      setRemoveError("");
      setRemoveTarget(plugin);
      return;
    }
    void runAction({ action, plugin });
  }, [runAction]);
  const onRemoveConfirm = (0, import_react7.useCallback)(() => {
    if (!removeTarget) return;
    setRemoveError("");
    void runAction({ action: "remove", plugin: removeTarget }, {
      onSuccess: () => setRemoveTarget(null),
      onError: (err) => setRemoveError(errorText(t, err))
    });
  }, [removeTarget, runAction, t]);
  const onUploadDone = (0, import_react7.useCallback)((res) => {
    setModal(null);
    if (res && res.status) setStatus(res.status);
    else void loadStatus(true);
    const head = res && (res.upload?.head || res.head) || null;
    const noChanges = !!(res && (res.noChanges || res.upload?.noChanges));
    if (noChanges) addToast(t("uploadedNoChanges"), "success");
    else addToast(t("uploaded", { head: shortHead(head) }), "success");
  }, [addToast, loadStatus, t]);
  const onSettingsSaved = (0, import_react7.useCallback)((data) => {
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
  const rootClass = `dsh-sync-root${embedded ? " dsh-sync-embedded" : ""}`;
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: rootClass, children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-inner", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-header", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { style: { minWidth: 0 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { className: "dsh-sync-title", children: t("title") }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "dsh-sync-subtitle", children: t("subtitle") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-header-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("button", { type: "button", className: "dsh-sync-btn", onClick: doReload, disabled: busy || loading || !status, children: [
            busyLabel === "reload" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
            busyLabel === "reload" ? t("reloading") : t("reload")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: doRefresh, disabled: busy || loading, children: [
            busyLabel === "refresh" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
            busyLabel === "refresh" ? t("refreshing") : t("refresh")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => setModal({ type: "upload" }), disabled: busy || loading || !status, children: t("uploadButton") }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => setModal({ type: "settings" }), disabled: busy || loading || !status, children: t("settings") })
        ] })
      ] }),
      status ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-pills", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("gitUrl"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { className: "dsh-sync-mono", children: settings.gitUrl || "\u2014" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "dsh-sync-pill", children: [
          "profile: ",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: status.profile?.name || "\u2014" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("branch"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { className: "dsh-sync-mono", children: settings.branch || "\u2014" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("subdir"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { className: "dsh-sync-mono", children: settings.subdir || "\u2014" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("head"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { className: "dsh-sync-mono", children: shortHead(git.head || git.remoteHead) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("lastRefresh"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: git.lastRefreshAt ? formatTime(git.lastRefreshAt) : t("never") })
        ] }),
        secretSync ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "dsh-sync-pill", children: [
          t("passphrase"),
          ": ",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: passphrase ? t("passphraseSet") : t("passphraseUnset") })
        ] }) : null,
        git.error ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "dsh-sync-pill is-error", children: [
          git.error.code || t("error"),
          ": ",
          String(git.error.message || "").slice(0, 120)
        ] }) : null
      ] }) : null,
      loading && !status ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-loading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }),
        t("loading")
      ] }) : null,
      loadError ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-notice is-danger", role: "alert", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "dsh-sync-notice-title", children: t("loadFailed") }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { children: errorText(t, loadError) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { type: "button", className: "dsh-sync-btn", onClick: () => loadStatus(false), children: t("retry") })
      ] }) : null,
      status ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-summary", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumTotal"), value: summary.total || 0 }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumConflicts"), value: selectedConflictStats.conflicts, tone: "danger", title: t("sumConflictsHint") }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumVersionConflicts"), value: selectedConflictStats.versionConflicts, tone: "danger", title: t("sumConflictsHint") }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumUpdatable"), value: summary.updatable || 0, tone: "info" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumRemoteOnly"), value: summary.remoteOnly || 0, tone: "info" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumEnabledMismatch"), value: summary.enabledMismatch || 0, tone: "warn" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumConfigUpdates"), value: summary.configRemoteChanged || 0, tone: "info" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumDataUpdates"), value: summary.dataRemoteChanged || 0, tone: "info" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(StatCard, { label: t("sumLocalPathOnly"), value: summary.localPathOnly || 0 })
        ] }),
        !remoteLoaded ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-notice is-info", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "dsh-sync-notice-title", children: t("notLoaded") }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "dsh-sync-hint", children: t("notLoadedHint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { type: "button", className: "dsh-sync-btn is-primary", onClick: doRefresh, disabled: busy, children: t("refresh") })
        ] }) : null,
        rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "dsh-sync-notice", children: t("noPlugins") }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "dsh-sync-table-wrap", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("table", { className: "dsh-sync-table", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colPlugin") }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colConfig") }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colData") }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colActions") }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { title: t("colSyncHint"), children: t("colSync") })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("tbody", { children: rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
                setRemoveTarget(name);
              }
            },
            row.name
          )) })
        ] }) }),
        sources.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-settings-section", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-section-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-section-title", children: [
              t("settingsSectionTitle"),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(HelpTip, { text: t("settingsSectionHelp") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "dsh-sync-hint", children: t("settingsSectionHelp") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "dsh-sync-table-wrap", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("table", { className: "dsh-sync-table", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("tr", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colSetting") }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colConfig") }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colData") }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colActions") }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: t("colSync") })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("tbody", { children: sources.map((source) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
        result ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-result", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: t("operationResult") }),
          result.kind === "error" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "is-warn", children: result.error?.message || t("errorGeneric") }) : null,
          result.kind === "action" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
            result.action ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
              result.action,
              result.plugin ? ` \xB7 ${result.plugin}` : result.source ? ` \xB7 ${result.source}` : ""
            ] }) : null,
            result.application ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
              "application: ",
              result.application
            ] }) : null,
            result.stage ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
              "stage: ",
              result.stage
            ] }) : null,
            result.target ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
              "target: ",
              result.target
            ] }) : null,
            result.version ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
              "version: ",
              result.version
            ] }) : null,
            result.backupDir ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: t("backupDirNote", { path: result.backupDir }) }) : null,
            result.restartRequired ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "is-warn", children: t("restartRequired") }) : null,
            result.error ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "is-warn", children: [
              result.error.code || "",
              " ",
              result.error.message || ""
            ] }) : null,
            Array.isArray(result.warnings) && result.warnings.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "is-warn", children: [
              t("warnings"),
              ": ",
              result.warnings.join("; ")
            ] }) : null
          ] }) : null,
          result.kind === "apply" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
            result.results.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: t("nothingToApply") }) : null,
            result.results.map((r, i) => {
              const cfg = r.config ? `\u914D\u7F6E:${r.config.status}${r.config.reason ? `(${r.config.reason})` : ""}${r.config.error ? `:${r.config.error.code || r.config.error.message || ""}` : ""}` : "";
              const dat = r.data ? `\u6570\u636E:${r.data.status}${r.data.reason ? `(${r.data.reason})` : ""}${r.data.error ? `:${r.data.error.code || r.data.error.message || ""}` : ""}` : "";
              const backupDir = r.config && r.config.backupDir || r.data && r.data.backupDir || null;
              const backup = backupDir ? ` \xB7 ${t("backupDirNote", { path: backupDir })}` : "";
              const err = r.error ? ` \xB7 ${r.error.code || ""} ${r.error.message || ""}` : "";
              const displayName = r.plugin || r.source || "?";
              const restart = r.config && (r.config.requiresRestart || r.config.restartRequired) ? ` \xB7 ${t("restartRequiredBadge")}` : "";
              return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: r.error || r.config?.status === "error" || r.data?.status === "error" ? "is-warn" : void 0, children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: displayName }),
                " ",
                [cfg, dat].filter(Boolean).join(" / "),
                restart,
                backup,
                err
              ] }, `${displayName}-${i}`);
            })
          ] }) : null
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-bottom", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-bottom-info", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: t("selectedSummary", { config: selectedCounts.config, data: selectedCounts.data }) }),
            conflictRows.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "dsh-sync-bottom-hint", children: t("conflictHint", { count: conflictRows.length }) }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-sync-bottom-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              "button",
              {
                type: "button",
                className: "dsh-sync-btn",
                onClick: onApplyRemoteOnly,
                disabled: busy || !remoteLoaded || conflictRows.length > 0 || remoteOnlyItems.length === 0,
                children: t("onlyRemoteUpdated")
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
              "button",
              {
                type: "button",
                className: "dsh-sync-btn is-primary",
                onClick: onApplySelected,
                disabled: busy || !remoteLoaded || conflictRows.length > 0 || selectedCounts.config === 0 && selectedCounts.data === 0,
                children: [
                  busyLabel === "apply" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "dsh-sync-spinner", "aria-hidden": "true" }) : null,
                  busyLabel === "apply" ? t("applying") : t("applySelected")
                ]
              }
            )
          ] })
        ] })
      ] }) : null
    ] }),
    modal && modal.type === "settings" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
    modal && modal.type === "diff" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
    modal && modal.type === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
    removeTarget ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
          if (!busy) setRemoveTarget(null);
        }
      }
    ) : null,
    approval ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      BuildApprovalModal,
      {
        pendingBuilds: approval.pendingBuilds,
        busy: !!approval.busy || busy,
        onApprove: approveBuilds,
        onReject: rejectBuilds
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(ToastStack, { toasts, onDismiss: dismissToast })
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
.dsh-sync-code-diff { border-bottom: var(--dsh-sync-border); overflow: auto; max-height: 360px; background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); }
.dsh-sync-code-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-family: var(--dsh-sync-mono); font-size: 11.5px; line-height: 1.55; }
.dsh-sync-code-table th { position: sticky; top: 0; z-index: 1; text-align: left; font-weight: 500; font-size: 11px; color: var(--dsh-sync-text-2); padding: 4px 8px; border-bottom: var(--dsh-sync-border); background: var(--dsh-sync-card-2); }
.dsh-sync-code-table td { padding: 0; vertical-align: top; width: 50%; }
.dsh-sync-code-table td + td { border-left: var(--dsh-sync-border); }
.dsh-sync-code-cell.is-del { background: color-mix(in srgb, var(--dsh-sync-danger) 12%, transparent); }
.dsh-sync-code-cell.is-add { background: color-mix(in srgb, var(--dsh-sync-ok) 15%, transparent); }
.dsh-sync-code-cell.is-empty { background: color-mix(in srgb, var(--dsh-sync-text-3) 7%, transparent); }
.dsh-sync-code-line { display: flex; min-height: 18px; }
.dsh-sync-code-line .ln { flex: none; width: 34px; padding-right: 8px; text-align: right; color: var(--dsh-sync-text-3); user-select: none; }
.dsh-sync-code-line .code { flex: 1; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-sync-config-fields { display: flex; flex-direction: column; gap: 5px; padding: 8px 10px; border-top: var(--dsh-sync-border); }
.dsh-sync-config-fields-title { font-size: 11px; color: var(--dsh-sync-text-2); }
.dsh-sync-config-field { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
.dsh-sync-config-field-values { font-family: var(--dsh-sync-mono); word-break: break-all; }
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
   compact 5-column table (\u63D2\u4EF6 / \u914D\u7F6E / \u6570\u636E / \u64CD\u4F5C / \u540C\u6B65); diff tables still stack. */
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
var import_jsx_runtime13 = require("react/jsx-runtime");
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
    return (0, import_react8.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
  } catch {
    return 0;
  }
}
function makePanel(ctx, t) {
  return function Panel() {
    useLocaleRevision(ctx);
    return /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(TCtx.Provider, { value: t, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(SyncPanel, { embedded: true }) });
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
