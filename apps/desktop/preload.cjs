// Incluo desktop: the only bridge between the page and the computer. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// The page gets these few functions and nothing else: no file access, no shell, no Node.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('incluo', {
  check: () => ipcRenderer.invoke('rc:check'),
  installBrowser: () => ipcRenderer.invoke('rc:install'),
  scan: (o) => ipcRenderer.invoke('rc:scan', { url: String(o?.url || ''), max: Number(o?.max) || 200 }),
  cancel: () => ipcRenderer.send('rc:cancel'),
  setBadge: (t) => ipcRenderer.send('rc:badge', String(t || '')),
  notify: (body) => ipcRenderer.send('rc:notify', String(body || '').slice(0, 300)),
  onLog: (cb) => { ipcRenderer.removeAllListeners('rc:log'); ipcRenderer.on('rc:log', (_e, t) => cb(String(t))); },
});

// Update notice. The app asks GitHub once per launch (see main.cjs); if a newer release exists, a bar at the top of
// the window says so (dark, like the header and HUD), with a button that opens the release page in the browser. Built here so it stays out of the website.
const CSS = `#incluo-update{position:fixed;top:0;left:0;right:0;z-index:20;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 16px;padding:8px 16px;background:#0a0b0e;color:#f5f6f8;border-bottom:1px solid #23252a;font:400 15px/1.4 var(--f,system-ui,sans-serif)}
#incluo-update p{margin:0}
#incluo-update .acts{display:flex;gap:8px}
#incluo-update button{font:600 14px/1 var(--f,system-ui,sans-serif);padding:9px 16px;min-height:36px;border-radius:0;cursor:pointer;border:1px solid #6ea3ff}
#incluo-update .go{background:#6ea3ff;color:#000}
#incluo-update .later{background:transparent;color:#f5f6f8;border-color:#6b707a}
@media(hover:hover){#incluo-update .go:hover{background:#9cc0ff}#incluo-update .later:hover{background:#232527}}
#incluo-update button:focus-visible{outline:3px solid #6ea3ff;outline-offset:2px}
@media(forced-colors:active){#incluo-update{border-bottom:1px solid CanvasText}#incluo-update button{border:1px solid ButtonText}}`;

function showUpdate(u) {
  const bar = document.createElement('section');
  bar.id = 'incluo-update';
  bar.setAttribute('aria-label', 'Update available');
  bar.innerHTML = '<p role="status"></p><div class="acts"><button type="button" class="go">Download</button><button type="button" class="later">Not now</button></div>';
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  const skip = document.querySelector('body > .skip');
  if (skip) skip.after(bar); else document.body.prepend(bar);
  const root = document.documentElement;
  const fit = () => root.style.setProperty('--tb', bar.isConnected ? bar.offsetHeight + 'px' : '0px');
  const ro = new ResizeObserver(fit);
  ro.observe(bar);
  fit();
  const go = bar.querySelector('.go'), later = bar.querySelector('.later');
  go.setAttribute('aria-label', `Download Incluo ${u.version}`);
  go.addEventListener('click', () => ipcRenderer.send('rc:open-release'));
  later.addEventListener('click', () => {
    const hadFocus = bar.contains(document.activeElement);
    ro.disconnect();
    bar.remove();
    fit();
    if (hadFocus) document.getElementById('main')?.focus({ preventScroll: true });
  });
  // Filled after insertion, so screen readers announce it as a polite status message.
  setTimeout(() => { bar.querySelector('p').textContent = `Incluo ${u.version} is available. You have ${u.current}.`; }, 300);
}

window.addEventListener('DOMContentLoaded', () => {
  ipcRenderer.invoke('rc:update').then((u) => { if (u?.version) showUpdate(u); }, () => {});
});
