/* Asma Island: Electron 45 shell. Windows 10 (version 1809 / build 17763) or later is required. */
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, globalShortcut, dialog, nativeImage, powerSaveBlocker, shell } = require('electron');
const path = require('path');
const https = require('https');
const fs = require('fs');
const { execFile } = require('child_process');
const { fileURLToPath } = require('url');

const WIN_SETUP = 'https://github.com/dmaximboi/asmaulhusnal/releases/latest/download/Asma-Island-Setup.exe';

const W = 520, H = 340;
const BUNDLED_DATA_FILES = new Set(['content/games.json', 'content/dict.json', 'content/roots.json']);
let islandHeight = H;
let island = null, appWin = null, tray = null, userHidden = false, quitting = false;
let islandMode = 'c';
let islandPage = 0;
let hoverWatch = null;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => openFullApp());
  app.on('window-all-closed', () => { /* keep running in the tray */ });
  app.on('before-quit', () => { quitting = true; });
  app.on('web-contents-created', (e, wc) => {
    if (!wc) return;
    wc.setWindowOpenHandler(function (details) {
      openExternal(details && details.url);
      return { action: 'deny' };
    });
    wc.on('will-navigate', function (ev, url) {
      try {
        const parsed = new URL(String(url || ''));
        if (parsed.protocol === 'file:') {
          const appDir = path.resolve(__dirname, 'app');
          const target = path.resolve(fileURLToPath(parsed));
          const relative = path.relative(appDir, target);
          if (relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))) return;
        }
      } catch (err) {
        /* Block malformed and non-local navigation below. */
      }
      ev.preventDefault();
      openExternal(url);
    });
  });
  app.whenReady().then(start);
}

/* ---------- small config file ---------- */
const cfgPath = () => path.join(app.getPath('userData'), 'island-config.json');
function readCfg() { try { return JSON.parse(fs.readFileSync(cfgPath(), 'utf8')); } catch (e) { return {}; } }
function writeCfg(o) { try { fs.writeFileSync(cfgPath(), JSON.stringify(Object.assign(readCfg(), o))); } catch (e) { /* ignore */ } }

/* ---------- windows ---------- */
function iconPath() {
  return path.join(__dirname, 'build', 'icon.png');
}

function placeIsland() {
  if (!island) return;
  const b = screen.getPrimaryDisplay().bounds;
  let shift = +readCfg().shift || 0;
  if (Math.abs(shift) > 1) shift = shift / 100;
  shift = Math.max(-1, Math.min(1, shift));
  const max = Math.max(0, (b.width - W) / 2);
  const x = Math.round(b.x + (b.width - W) / 2 + shift * max);
  island.setBounds({ x: x, y: b.y, width: W, height: islandHeight });
}

function resizeIsland(mode, page) {
  if (!island || island.isDestroyed()) return;
  const heights = [180, 300, 220, 210];
  islandMode = mode;
  islandPage = Math.max(0, Math.min(3, Number(page) || 0));
  if (mode === 'c') islandHeight = 64;
  else if (mode === 'al') islandHeight = 240;
  else if (mode === 'e') islandHeight = heights[islandPage];
  else return;
  placeIsland();
}

function pillHit(p) {
  if (!island || island.isDestroyed()) return false;
  const b = island.getBounds();
  let w = 168, h = 40;
  if (islandMode === 'al') { w = 440; h = 210; }
  else if (islandMode === 'e') {
    const sizes = [[420, 155], [420, 274], [420, 196], [420, 187]];
    const s = sizes[islandPage] || sizes[0];
    w = s[0];
    h = s[1];
  }
  const left = b.x + (b.width - w) / 2;
  const top = b.y;
  const pad = islandMode === 'c' ? 10 : 8;
  return p.x >= left - pad && p.x <= left + w + pad && p.y >= top - pad && p.y <= top + h + pad;
}

function trackIslandHover() {
  if (hoverWatch || process.env.ASMA_SELFTEST) return;
  hoverWatch = setInterval(() => {
    if (!island || island.isDestroyed() || userHidden || !island.isVisible()) return;
    const inside = pillHit(screen.getCursorScreenPoint());
    try { island.setIgnoreMouseEvents(!inside); } catch (e) { /* ignore */ }
    try { island.webContents.send('islandHover', inside); } catch (e) { /* ignore */ }
  }, 80);
}

function createIsland() {
  island = new BrowserWindow({
    width: W, height: H, x: 0, y: 0,
    frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
    fullscreenable: false, hasShadow: false, skipTaskbar: true, focusable: false, show: false,
    backgroundColor: '#00000000', title: 'Asma Island',
    icon: iconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required', spellcheck: false
    }
  });
  island.setAlwaysOnTop(true, 'screen-saver');
  island.setIgnoreMouseEvents(true);
  placeIsland();
  trackIslandHover();
  island.loadFile(path.join(__dirname, 'app', 'island.html'), process.env.ASMA_SELFTEST ? { query: { selftest: '1' } } : undefined);
  island.once('ready-to-show', () => { if (!userHidden) island.showInactive(); });
  island.on('closed', () => { island = null; });
  screen.on('display-metrics-changed', placeIsland);
  screen.on('display-added', placeIsland);
  screen.on('display-removed', placeIsland);
  /* keep it above other topmost windows */
  setInterval(() => { if (island && island.isVisible()) island.setAlwaysOnTop(true, 'screen-saver'); }, 30000);
}

function openFullApp() {
  if (appWin) { if (appWin.isMinimized()) appWin.restore(); appWin.show(); appWin.focus(); return; }
  appWin = new BrowserWindow({
    width: 440, height: 860, minWidth: 360, minHeight: 560, backgroundColor: '#141414', autoHideMenuBar: true, title: 'Asma Clock',
    icon: iconPath(),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, nativeWindowOpen: true, backgroundThrottling: false }
  });
  appWin.setMenuBarVisibility(false);
  wireExternal(appWin);
  appWin.loadFile(path.join(__dirname, 'app', 'app.html'));
  appWin.on('closed', () => { appWin = null; });
}

function toggleIsland() {
  if (!island) return;
  userHidden = !userHidden;
  if (userHidden) island.hide(); else island.showInactive();
  buildMenu();
}

/* ---------- tray ---------- */
function buildMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Asma Clock', click: openFullApp },
    { label: 'Download update', click: () => openExternal(WIN_SETUP) },
    { label: userHidden ? 'Show island' : 'Hide island', accelerator: 'Ctrl+Alt+I', click: toggleIsland },
    {
      label: 'Island place',
      submenu: [
        { label: 'Top left', click: () => setIslandCfg({ shift: -1 }) },
        { label: 'Top center', click: () => setIslandCfg({ shift: 0 }) },
        { label: 'Top right', click: () => setIslandCfg({ shift: 1 }) }
      ]
    },
    { type: 'separator' },
    {
      label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      click: item => app.setLoginItemSettings({ openAtLogin: item.checked })
    },
    { type: 'separator' },
    { label: 'Quit Asma Island', click: () => { quitting = true; app.quit(); } }
  ]));
}
function createTray() {
  const img = nativeImage.createFromPath(iconPath());
  tray = new Tray(img);
  tray.setToolTip('Asma Island');
  tray.on('double-click', openFullApp);
  buildMenu();
}

/* ---------- IPC ---------- */
// Only the top-level local application documents may invoke the native bridge.
// This blocks unexpected frames and any renderer navigated away from bundled assets.
function isTrustedIpc(event) {
  try {
    if (!event || !event.sender || !event.senderFrame || event.senderFrame !== event.sender.mainFrame) return false;
    const parsed = new URL(event.senderFrame.url);
    if (parsed.protocol !== 'file:') return false;
    const appDir = path.resolve(__dirname, 'app');
    const target = path.resolve(fileURLToPath(parsed));
    const relative = path.relative(appDir, target);
    return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
  } catch (_) {
    return false;
  }
}

ipcMain.handle('cursor', (event) => {
  if (!isTrustedIpc(event)) return { x: -9999, y: -9999 };
  const p = screen.getCursorScreenPoint();
  if (!island || island.isDestroyed()) return { x: -9999, y: -9999 };
  const b = island.getContentBounds();
  const z = island.webContents.getZoomFactor() || 1;
  return { x: (p.x - b.x) / z, y: (p.y - b.y) / z };
});
function setIslandCfg(o) {
  writeCfg(o);
  placeIsland();
  if (island && !island.isDestroyed()) {
    try { island.webContents.send('islandCfg', readCfg()); } catch (e) { /* ignore */ }
  }
}
ipcMain.on('setIsland', (e, o) => {
  if (!isTrustedIpc(e)) return;
  const next = {};
  if (o && o.theme) next.theme = String(o.theme);
  if (o && isFinite(o.shift)) next.shift = Math.max(-1, Math.min(1, +o.shift));
  setIslandCfg(next);
});
ipcMain.handle('getIslandCfg', (event) => isTrustedIpc(event) ? readCfg() : {});
ipcMain.handle('readBundledData', (event, asset) => {
  if (!isTrustedIpc(event)) return null;
  const name = String(asset || '');
  if (!BUNDLED_DATA_FILES.has(name)) return null;
  try {
    return fs.readFileSync(path.join(__dirname, 'app', ...name.split('/')), 'utf8');
  } catch (_) {
    return null;
  }
});
ipcMain.on('ignore', (e) => { if (!isTrustedIpc(e)) return; /* Hover tracking in this process owns click-through. */ });
ipcMain.on('show', (e) => { if (!isTrustedIpc(e)) return; if (island && !island.isVisible()) island.showInactive(); });
ipcMain.on('resize', (e, mode, page) => {
  if (!isTrustedIpc(e)) return;
  resizeIsland(String(mode || ''), page);
});
ipcMain.on('openApp', (e) => { if (isTrustedIpc(e)) openFullApp(); });
ipcMain.on('openUrl', (e, url) => { if (isTrustedIpc(e)) openExternal(url); });

function openExternal(url) {
  let href = '';
  try {
    const u = new URL(String(url || ''));
    if (u.protocol !== 'https:') return;
    href = u.toString();
  } catch (err) {
    return;
  }
  const go = shell.openExternal(href);
  if (go && typeof go.then === 'function') {
    go.catch(function () { startBrowser(href); });
  }
}

function startBrowser(href) {
  try {
    /* Avoid cmd.exe parsing URL query strings as shell metacharacters. */
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', href], { windowsHide: true });
  } catch (err) { /* ignore */ }
}

function wireExternal(win) {
  if (!win || !win.webContents) return;
  win.webContents.setWindowOpenHandler(function (details) {
    openExternal(details.url);
    return { action: 'deny' };
  });
}
let awakeId = 0;
ipcMain.on('holdAwake', (e, on) => {
  if (!isTrustedIpc(e)) return;
  if (on) {
    if (!awakeId || !powerSaveBlocker.isStarted(awakeId)) {
      awakeId = powerSaveBlocker.start('prevent-app-suspension');
    }
  } else if (awakeId && powerSaveBlocker.isStarted(awakeId)) {
    powerSaveBlocker.stop(awakeId);
    awakeId = 0;
  }
});

function getJSON(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: 8000, headers: { 'User-Agent': 'AsmaIsland/1.0' } }, res => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('http ' + res.statusCode)); }
      let d = ''; res.setEncoding('utf8'); res.on('data', c => { d += c; });
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}
/* approximate location from the network address (city level), since Electron has no OS location service */
ipcMain.handle('ipLocation', async (event) => {
  if (!isTrustedIpc(event)) return null;
  try { const j = await getJSON('https://ipwho.is/'); if (j && j.success !== false && isFinite(j.latitude) && isFinite(j.longitude)) return { lat: +j.latitude, lng: +j.longitude, city: j.city || '' }; } catch (e) { /* try next */ }
  try { const j = await getJSON('https://ipapi.co/json/'); if (j && isFinite(j.latitude) && isFinite(j.longitude)) return { lat: +j.latitude, lng: +j.longitude, city: j.city || '' }; } catch (e) { /* give up */ }
  return null;
});

/* ---------- start ---------- */
async function start() {
  createIsland();
  createTray();
  globalShortcut.register('CommandOrControl+Alt+I', toggleIsland);

  if (process.env.ASMA_SELFTEST) {
    const failures = [];
    const watch = (wc, label) => {
      wc.on('console-message', (...args) => {
        const detail = args[1];
        const level = detail && typeof detail === 'object' ? detail.level : detail;
        const message = detail && typeof detail === 'object' ? detail.message : args[2];
        if (level === 'error' || level === 3) {
          failures.push(label + ' console error: ' + String(message || 'unknown'));
        }
      });
      wc.on('did-fail-load', (event, code, description) => {
        if (code !== -3) failures.push(label + ' failed to load: ' + code + ' ' + description);
      });
      wc.on('render-process-gone', (event, details) => {
        failures.push(label + ' renderer exited: ' + JSON.stringify(details || {}));
      });
    };
    const waitForDocument = async wc => {
      for (let attempt = 0; attempt < 150; attempt++) {
        if (wc.isDestroyed()) throw new Error('Renderer was destroyed before load completed');
        try {
          if (await wc.executeJavaScript('document.readyState') === 'complete') return;
        } catch (_) { /* document is still navigating */ }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      throw new Error('Timed out waiting for renderer document');
    };
    const waitForCondition = async (wc, expression, label) => {
      for (let attempt = 0; attempt < 100; attempt++) {
        if (await wc.executeJavaScript(expression)) return;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      throw new Error('Timed out waiting for ' + label);
    };

    const islandWc = island.webContents;
    watch(islandWc, 'Island');
    try {
      await waitForDocument(islandWc);
      const islandCheck = await islandWc.executeJavaScript(`(() => ({
        bridge: !!window.asmaDesktop,
        resizeBridge: !!(window.asmaDesktop && window.asmaDesktop.resize),
        island: !!window.__island,
        clock: !!document.getElementById('ct'),
        overlay: !!document.getElementById('isl')
      }))()`);
      if (!islandCheck.bridge || !islandCheck.resizeBridge || !islandCheck.island || !islandCheck.clock || !islandCheck.overlay) {
        throw new Error('Island feature check failed: ' + JSON.stringify(islandCheck));
      }
      const chimeState = await islandWc.executeJavaScript('window.__island.testChime()');
      if (chimeState.playing || chimeState.wantPlay) throw new Error('A short chime incorrectly kept the Adhan state active');
      await islandWc.executeJavaScript('window.__island.expand(0); window.__island.go(1)');
      const expanded = await islandWc.executeJavaScript('window.__island.state()');
      if (expanded.mode !== 'e' || expanded.cur !== 1) throw new Error('Island slide navigation failed: ' + JSON.stringify(expanded));
      await islandWc.executeJavaScript('window.__island.collapse()');
      const collapsed = await islandWc.executeJavaScript('window.__island.state()');
      if (collapsed.mode !== 'c') throw new Error('Island collapse failed');
      const hoverExit = await islandWc.executeJavaScript('window.__island.testHoverExit()');
      if (hoverExit.mode !== 'c' || hoverExit.hover) throw new Error('Windows pointer-exit did not collapse after repeated outside cursor samples: ' + JSON.stringify(hoverExit));
      fs.writeFileSync(process.env.ASMA_SELFTEST, (await islandWc.capturePage()).toPNG());
      console.log('[selftest] Island checks passed:', JSON.stringify(islandCheck), 'bounds:', JSON.stringify(island.getBounds()));

      openFullApp();
      watch(appWin.webContents, 'Main app');
      await waitForDocument(appWin.webContents);
      const appCheck = await appWin.webContents.executeJavaScript(`(() => ({
        title: document.title,
        clock: !!document.getElementById('v-clock'),
        prayer: !!document.getElementById('v-prayer'),
        calendar: !!document.getElementById('v-calendar'),
        routine: !!document.getElementById('v-routine'),
        duas: !!document.getElementById('v-duas'),
        learning: !!document.getElementById('v-learn'),
        games: !!document.getElementById('v-games'),
        civicLink: !!document.querySelector('.civic-home-link'),
        civicHref: document.querySelector('.civic-home-link')?.getAttribute('href') || '',
        desktopDataBridge: !!(window.asmaDesktop && window.asmaDesktop.readBundledData),
        civicModule: !!(window.AsmaCivic && window.AsmaCivic.render),
        gamesModule: !!(window.AsmaGames && window.AsmaGames.render),
        rabbanaCount: Array.isArray(window.AsmaRabbana) ? window.AsmaRabbana.length : 0,
        adhkarCount: Array.isArray(window.AsmaAdhkar) ? window.AsmaAdhkar.length : 0
      }))()`);
      const required = ['clock','prayer','calendar','routine','duas','learning','games','civicLink','desktopDataBridge','civicModule','gamesModule'];
      const missing = required.filter(key => !appCheck[key]);
      if (missing.length || appCheck.civicHref !== 'https://asmaulhusnal.netlify.app/civic' || appCheck.rabbanaCount !== 40 || appCheck.adhkarCount < 1) {
        throw new Error('Main app feature check failed: missing=' + missing.join(',') + ' civicHref=' + appCheck.civicHref + ' content=' + JSON.stringify({rabbana:appCheck.rabbanaCount,adhkar:appCheck.adhkarCount}));
      }
      for (const tab of ['prayer', 'calendar', 'routine', 'duas', 'learn', 'games']) {
        await appWin.webContents.executeJavaScript(`document.querySelector('[data-act="tab"][data-tab="${tab}"]').click()`);
        const active = await appWin.webContents.executeJavaScript(`document.getElementById('v-${tab}').classList.contains('on')`);
        if (!active) throw new Error('Windows app tab did not activate: ' + tab);
      }
      await waitForCondition(appWin.webContents, 'window.AsmaGames && window.AsmaGames.isReady()', 'the bundled Arabic games pack');
      await appWin.webContents.executeJavaScript(`document.querySelector('[data-act="tab"][data-tab="learn"]').click(); document.querySelector('[data-act="learnTab"][data-v="dict"]').click()`);
      await waitForCondition(appWin.webContents, "document.querySelectorAll('#v-learn .dict-card').length > 0", 'the Arabic dictionary data');
      await appWin.webContents.executeJavaScript(`document.querySelector('[data-act="learnTab"][data-v="root"]').click()`);
      const rootDataState = await appWin.webContents.executeJavaScript(`(async () => {
        const raw = await window.asmaDesktop.readBundledData('content/roots.json');
        const data = JSON.parse(raw || '{}');
        return typeof data.note === 'string' && Array.isArray(data.entries) && data.entries.length === 0;
      })()`);
      const rootEmptyNote = await appWin.webContents.executeJavaScript("!!document.querySelector('#v-learn .note')?.textContent.trim()");
      if (!rootDataState || !rootEmptyNote) throw new Error('Windows root learning data did not load its intentionally empty, source-pending state');
      fs.writeFileSync(process.env.ASMA_SELFTEST + '.app.png', (await appWin.webContents.capturePage()).toPNG());
      if (failures.length) throw new Error(failures.join('\n'));
      console.log('[selftest] Main app checks passed:', JSON.stringify(appCheck));
    } catch (err) {
      failures.push(err && err.stack ? err.stack : String(err));
      console.error('[selftest] FAIL', failures.join('\n'));
    }
    quitting = true;
    process.exitCode = failures.length ? 1 : 0;
    app.quit();
    return;
  }

  const cfg = readCfg();
  if (!cfg.askedAutostart) {
    writeCfg({ askedAutostart: true });
    const r = await dialog.showMessageBox({
      type: 'question', buttons: ['Yes', 'No'], defaultId: 0, cancelId: 1, title: 'Asma Island',
      message: 'Start Asma Island automatically when Windows starts?',
      detail: 'You can change this any time from the tray icon.'
    });
    app.setLoginItemSettings({ openAtLogin: r.response === 0 });
    buildMenu();
  }
}
app.on('will-quit', () => globalShortcut.unregisterAll());
