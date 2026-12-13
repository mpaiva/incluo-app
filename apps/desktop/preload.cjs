// Roll Call desktop: the only bridge between the page and the computer. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// The page gets these few functions and nothing else: no file access, no shell, no Node.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rollcall', {
  check: () => ipcRenderer.invoke('rc:check'),
  installBrowser: () => ipcRenderer.invoke('rc:install'),
  scan: (o) => ipcRenderer.invoke('rc:scan', { url: String(o?.url || ''), max: Number(o?.max) || 200 }),
  cancel: () => ipcRenderer.send('rc:cancel'),
  setBadge: (t) => ipcRenderer.send('rc:badge', String(t || '')),
  notify: (body) => ipcRenderer.send('rc:notify', String(body || '').slice(0, 300)),
  onLog: (cb) => { ipcRenderer.removeAllListeners('rc:log'); ipcRenderer.on('rc:log', (_e, t) => cb(String(t))); },
});
