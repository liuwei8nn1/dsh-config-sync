# DSH Config Sync

[简体中文](./README.md) | English

Manually sync third-party plugins and settings across multiple computers through your own Git repository for DeepSeek Harness (DSH). Install `@liuwei8nn1/dsh-config-sync` and open **Settings → Config Sync**.

## Screenshots

Config Sync panel:

![Config Sync panel](docs/screenshots/main.png)

Config Sync settings:

![Config Sync settings](docs/screenshots/settings.png)

## Features

| Synced data | Supported operations |
| --- | --- |
| Plugin list | Compare third-party plugin versions and enabled states; install, upgrade, enable/disable, or uninstall on demand |
| Plugin config | Sync only configuration overrides changed in the current profile, with a three-way YAML comparison and automatic merge |
| DSH settings | Sync built-in settings and ACP Agents settings item by item, using the same merge model as plugin config |
| Plugin data | Line-by-line comparison and merge for text files, with automatic backups before writes |

## Initial setup

1. Prepare a private Git repository that every computer can access over SSH.
2. Open the settings button in the top-right corner of the **Config Sync** panel and enter the repository URL, for example `git@gitee.com:<user>/data-sync.git`. The default branch is `main` and the default repository subdirectory is `dsh-sync`.
3. Leave the SSH key path empty when using the system default key or ssh-agent. Save the settings and click **Pull remote**.

Every computer should use the same repository, branch, subdirectory, and profile name. Changing the repository, branch, subdirectory, or local cache directory resets the sync baseline and requires pulling again.

### Secret sync (optional)

Recognized secret fields are hidden and secret files are skipped by default. To sync secrets, enable **Sync secrets with encryption (experimental)** on each computer and enter the same passphrase.

- Only recognized secret fields and secret files are encrypted; everything else is stored in Git as plain text. Review the preview before uploading to avoid missing sensitive information.
- The local config diff view shows secret field values in plaintext for convenient review and editing; uploads, Git snapshots and logs remain masked or encrypted. Remote secrets are shown in plaintext only after decryption with the correct passphrase.
- The passphrase is stored in plain text locally at `~/.dsh/dsh-config-sync/state/passphrase.json` and is never uploaded to Git. Clear the passphrase field to delete it.
- Secret detection is heuristic and cannot guarantee that every sensitive value is covered. Do not add this plugin's local state directory to Git.

## Daily workflow

### Upload local changes to Git

Click **Upload local…**, select the config, data, and DSH settings to upload, review the preview, and click **Upload and push**. **The plugin list is always replaced with the local list**; unselected config, data, and settings keep their remote versions.

### Apply remote changes locally

Click **Pull remote**, then click a config or data badge to inspect differences. Select the items to sync, resolve conflicts, and click **Apply selected**. If only local content changed, click **Refresh** to recompute the comparison.

Upload and apply selections are remembered separately. On first use, everything is unchecked by default.

> After applying ACP Agents settings, **fully quit and reopen DSH**. Do not save settings in the ACP Agents panel before restarting, or stale in-memory values may overwrite what was just synced.

### Resolve config conflicts

Configuration is displayed as a three-column YAML comparison: Local on the left, an editable merge result in the middle, and Remote on the right. Non-conflicting changes are merged automatically. For a conflict, click `←` on the local side to use local or `→` on the remote side to use remote, or edit the YAML in the middle directly. Chosen content is highlighted in green, unresolved conflicts in yellow, and the unselected side is dimmed. Review the preview and click **Apply merge**.

- Without a common baseline on first sync, every difference must be chosen manually. If both sides already match, click **Record baseline** to record the sync state without rewriting any configuration.
- If remote has no configuration for a plugin, **Remove local config** restores the plugin defaults. To keep the current configuration, choose **Keep all local**.
- When an array containing secrets changes, local secrets are never reused by old index. If matching remote secrets are unavailable, keep the local array or sync secrets and retry with the correct passphrase.

### Plugin operations

Use the plugin table to install, upgrade, enable/disable, or uninstall plugins directly. Failed installs/upgrades keep the error dialog open and expose expandable execution details with the command and output.

Uninstalling removes the plugin package only by default; it **does not delete the local plugin data directory** and does not modify the remote snapshot. The uninstall confirmation offers an additional **Also delete this plugin's local data directory (irreversible)** option that affects only the local computer.

## Scope and limitations

- Sessions, workspaces, DSH account credentials (including `~/.dsh/.credentials.yaml`), this sync plugin itself, and plugins that depend on local paths are not synced.
- Binary and encrypted files can only be selected as a whole from local or remote.
- Only `tables.settings.overrides` from `acp_settings.json` is synced in DSH storage. Built-in settings exclude account, authentication, telemetry, update, remote-connection, and similar high-risk rows.
- Plugin data capture skips `node_modules`, `.git`, logs, caches, and symlinks.
- There are no background timers or automatic sync jobs; every pull, upload, and apply is explicitly triggered by the user.
- Only SSH Git URLs are supported. Plugin installation is delegated to the DSH plugin manager; there is no npm registry selection or source fallback, and source sync delays or failures keep their real errors and execution details.

## Data and repository layout

The remote Git repository stores data per profile:

```text
<subdir>/profiles/<profile>/
  plugins.json
  configs/<plugin>.json
  data/<plugin>/...
  settings/<source>.json
```

Local state, sync baselines, selection records, the comparison key, and the passphrase live under `~/.dsh/dsh-config-sync/` and are not part of the remote snapshot. The Git cache lives at `<cacheDir>/dsh-config-sync/repo-<hash>/`, or under the plugin data directory at `repo/repo-<hash>/` when `cacheDir` is unset. The Settings dialog shows the effective cache directory next to the cache field and provides an **Open cache directory** button to locate and clean it manually.

## Local installation and development

Requires Node.js 20 or newer (the DSH runtime requires `^0.4.0-rc.1`). From the project root:

```bash
npm install
npm run build
```

Then install from the local directory in the DSH plugin manager, or link the local profile to this directory during development. Useful checks after changing source:

```bash
npm run build:check  # verify client.js matches src/client
npm run check        # static checks
npm test             # automated tests
```

## License

MIT