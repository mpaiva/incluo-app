// Roll Call desktop app. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
const { app, BrowserWindow, ipcMain, shell, session, Notification, nativeImage } = require('electron');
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
const channel = process.env.ROLLCALL_BROWSER_CHANNEL; // optional, e.g. "chrome" to use the installed Google Chrome
const fromApp = (e) => { try { return new URL(e.senderFrame.url).protocol === 'file:' && decodeURIComponent(new URL(e.senderFrame.url).pathname).endsWith('/app/index.html'); } catch { return false; } };
const log = (t) => win?.webContents.send('rc:log', t);

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 420, minHeight: 560, backgroundColor: '#000000', title: 'Roll Call',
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
  ipcMain.on('rc:notify', (e, body) => { if (fromApp(e) && Notification.isSupported()) new Notification({ title: 'Roll Call', body }).show(); });

  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
