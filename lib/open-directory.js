// Open a directory in the operating system's file manager. Never accepts a path from the client:
// callers pass only plugin-computed directories.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { SyncError } from './util.js';

export function openDirectory(dir) {
  return new Promise((resolve, reject) => {
    const target = path.resolve(dir);
    let command;
    let args;
    if (process.platform === 'win32') {
      command = 'explorer.exe';
      args = [target];
    } else if (process.platform === 'darwin') {
      command = 'open';
      args = [target];
    } else {
      command = 'xdg-open';
      args = [target];
    }
    let child;
    try {
      child = spawn(command, args, { detached: true, stdio: 'ignore' });
    } catch (err) {
      reject(new SyncError('open-cache-dir-failed', `无法打开目录：${err.message}`));
      return;
    }
    let settled = false;
    child.once('error', (err) => {
      if (settled) return;
      settled = true;
      reject(new SyncError('open-cache-dir-failed', `无法打开目录：${err.message}`));
    });
    child.once('spawn', () => {
      if (settled) return;
      settled = true;
      try { child.unref(); } catch { /* ignore */ }
      resolve(target);
    });
  });
}