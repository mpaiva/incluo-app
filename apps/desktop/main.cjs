// Incluo desktop app. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
const { app, BrowserWindow, ipcMain, shell, session, Notification, nativeImage, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const APP_DIR = path.join(__dirname, 'app');
const INDEX = path.join(APP_DIR, 'index.html');
const ICON = path.join(APP_DIR, 'icon.png');
let win = null;
let scanner = null; // loaded on first use
let running = null; // AbortController of the scan in progress

const load = async () => (scanner ||= await import(pathToFileURL(path.join(APP_DIR, 'scan.mjs')).href));
// Run Playwright's own command line (used to download Chromium) with the Node that ships inside Electron.
const nodeEnv = { ...process.env, ELECTRON_RUN_AS_NODE: '1' };
const channel = process.env.INCLUO_BROWSER_CHANNEL; // optional, e.g. "chrome" to use the installed Google Chrome
const fromApp = (e) => { try { return new URL(e.senderFrame.url).protocol === 'file:' && decodeURIComponent(new URL(e.senderFrame.url).pathname).endsWith('/app/index.html'); } catch { return false; } };
const log = (t) => win?.webContents.send('rc:log', t);

// Update notice: once per launch, ask GitHub for the latest published release. No account, no ID, nothing about
// the person is sent; GitHub sees an ordinary request. Any failure (offline, private repo, rate limit) means no notice.
// INCLUO_NO_UPDATE_CHECK=1 turns it off. INCLUO_RELEASES_API points it elsewhere, for tests.
const RELEASES_API = process.env.INCLUO_RELEASES_API || 'https://api.github.com/repos/mpaiva/incluo-app/releases/latest';
const RELEASE_PAGE = /^https:\/\/github\.com\/mpaiva\/incluo-app\/releases\/[\w.\/-]+$/;
const semver = (v) => { const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v).trim()); return m ? m.slice(1).map(Number) : null; };
const newer = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
let latest = null; // { version, url } once a newer release is known
let updateCheck = null;
function checkForUpdate() {
  if (process.env.INCLUO_NO_UPDATE_CHECK === '1') return Promise.resolve(null);
  return (updateCheck ||= (async () => {
    try {
      const res = await net.fetch(RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': `Incluo/${app.getVersion()}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return null;
      const r = await res.json();
      const have = semver(app.getVersion()), got = semver(r?.tag_name);
      if (!have || !got || r.draft || r.prerelease || !newer(got, have)) return null;
      const url = RELEASE_PAGE.test(r.html_url) ? r.html_url : 'https://github.com/mpaiva/incluo-app/releases/latest';
      return (latest = { version: got.join('.'), current: have.join('.'), url });
    } catch { return null; }
  })());
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 420, minHeight: 560, backgroundColor: '#000000', title: 'Incluo',
    icon: nativeImage.createFromPath(ICON),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  // Links to other sites open in the person's browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('file:') && decodeURIComponent(new URL(url).pathname).endsWith('/app/index.html')) return;
    e.preventDefault();
    if (/^https:\/\//.test(url)) shell.openExternal(url);
  });
  win.loadFile(INDEX);
}

app.whenReady().then(() => {
  // The page needs no camera, microphone, location or other device access.
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  if (process.platform === 'darwin' && app.dock) app.dock.setIcon(nativeImage.createFromPath(ICON));

  ipcMain.handle('rc:check', async (e) => {
    if (!fromApp(e)) throw new Error('Not allowed');
    if (channel) return { chromium: true };
    const { chromium } = await import('playwright');
    return { chromium: fs.existsSync(chromium.executablePath()) };
  });
  ipcMain.handle('rc:install', async (e) => {
    if (!fromApp(e)) throw new Error('Not allowed');
    const s = await load();
    await s.installBrowser({ log, nodeBin: process.execPath, env: nodeEnv });
    return true;
  });
  ipcMain.handle('rc:scan', async (e, { url, max }) => {
    if (!fromApp(e)) throw new Error('Not allowed');
    if (running) throw new Error('A scan is already running.');
    const s = await load();
    s.toUrl(url); // throws a plain message for a bad address
    running = new AbortController();
    try {
      return await s.scan({ url, max, log, warn: log, signal: running.signal, nodeBin: process.execPath, env: nodeEnv, launch: channel ? { channel } : undefined });
    } finally { running = null; }
  });
  ipcMain.on('rc:cancel', (e) => { if (fromApp(e)) running?.abort(); });
  ipcMain.on('rc:badge', (e, t) => { if (!fromApp(e)) return; const n = parseInt(t, 10) || 0; app.setBadgeCount?.(n); });
  ipcMain.handle('rc:update', (e) => (fromApp(e) ? checkForUpdate() : null));
  ipcMain.on('rc:open-release', (e) => { if (fromApp(e) && latest) shell.openExternal(latest.url); });
  ipcMain.on('rc:notify', (e, body) => { if (fromApp(e) && Notification.isSupported()) new Notification({ title: 'Incluo', body }).show(); });

  checkForUpdate();
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
