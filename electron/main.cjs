const { dialog, shell, app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { fork } = require('child_process');

// Preserve existing sessions and SQLite history across the product rename.
if (app.isPackaged && !app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', path.join(app.getPath('appData'), 'Dayarc'));
}
if (!app.requestSingleInstanceLock()) app.exit(0);
app.setAppUserModelId('com.clarity.wellbeing');
app.on('second-instance', () => {
  mainWindow?.restore();
  mainWindow?.show();
  mainWindow?.focus();
});

let serverProcess = null;
let currentPort = 3000;
let mainWindow = null;

function sendUpdateStatus(status) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update:status', status);
  }
}

// electron-updater's HttpError.message often embeds the full raw HTTP
// response (status line + every response header as JSON) for GitHub
// provider errors — fine for the console, unusable stuffed into a UI
// tooltip. Boil it down to one short, human line before it leaves main.
function summarizeUpdateError(err) {
  const raw = String(err?.message || err || 'Unknown error');
  if (/\b404\b/.test(raw)) {
    return 'No published release found yet.';
  }
  if (err?.code === 'ERR_UPDATER_NO_PUBLISHED_VERSIONS' || /no published versions|no published releases/i.test(raw)) {
    return 'No published release found yet.';
  }
  const firstLine = raw.split('\n')[0].trim();
  return firstLine.length > 120 ? `${firstLine.slice(0, 117)}...` : firstLine;
}

ipcMain.handle('window:set-titlebar-overlay', (event, colors) => {
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.setTitleBarOverlay) {
    mainWindow.setTitleBarOverlay(colors);
  }
});

ipcMain.handle('extension:folder', async () => {
  const folder = app.isPackaged ? path.join(process.resourcesPath, 'Takt-Extension')
    : path.join(__dirname, '..', 'browser-extension')
  const error = await shell.openPath(folder)
  if (error) throw new Error(error)
  return folder
})

function setupAutoUpdater() {
  // electron-updater needs the app-update.yml that electron-builder writes
  // into resources/ from the build.publish config — that file only exists
  // in a packaged build, so checking for updates against it in dev would
  // just error. Register the same IPC handlers either way so the renderer
  // doesn't need to know which mode it's in — dev mode just always reports
  // "not available".
  if (!app.isPackaged) {
    ipcMain.handle('update:check', () => {
      sendUpdateStatus({ state: 'not-available' });
    });
    ipcMain.handle('update:install', () => {});
    return;
  }

  const { autoUpdater } = require('electron-updater');
  let ready = null;
  let checking = null;
  autoUpdater.disableWebInstaller = true;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = false;

  autoUpdater.on('checking-for-update', () => sendUpdateStatus({ state: 'checking' }));
  autoUpdater.on('update-available', (info) => sendUpdateStatus({ state: 'available', version: info.version }));
  autoUpdater.on('update-not-available', () => sendUpdateStatus({ state: 'not-available' }));
  autoUpdater.on('download-progress', (progress) =>
    sendUpdateStatus({ state: 'downloading', percent: Math.round(progress.percent) })
  );
  autoUpdater.on('update-downloaded', (info) => {
    ready = info.version;
    sendUpdateStatus({ state: 'downloaded', version: ready });
  });
  autoUpdater.on('error', (err) => {
    ready = null;
    console.error('[AutoUpdater] Error:', err);
    sendUpdateStatus({ state: 'error', message: summarizeUpdateError(err) });
  });

  ipcMain.handle('update:check', async () => {
    if (ready) return sendUpdateStatus({ state: 'downloaded', version: ready });
    // The check resolves before the download. Observe both promises so a
    // network failure during download is handled and the button can retry.
    if (!checking) {
      checking = autoUpdater.checkForUpdates()
        .then(result => result?.downloadPromise)
        .catch(err => sendUpdateStatus({ state: 'error', message: summarizeUpdateError(err) }))
        .finally(() => { checking = null });
    }
    return checking;
  });

  ipcMain.handle('update:install', () => {
    if (ready) autoUpdater.quitAndInstall(true, true);
  });
}

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Takt',
    icon: path.join(__dirname, '../dist/icon.png'),
    autoHideMenuBar: true,
    // Hides the native icon+title strip while keeping the OS-drawn
    // minimize/maximize/close buttons, so the app's own UI can extend to
    // the top of the window instead of sitting under a separate bar.
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#121214', symbolColor: '#f5f5f5', height: 44 },
    backgroundColor: '#121214',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== 'http://127.0.0.1:' + port) event.preventDefault();
  });
  mainWindow.on('closed', () => { mainWindow = null });
  mainWindow.loadURL(`http://127.0.0.1:${port}`);
}

app.whenReady().then(() => {
  setupAutoUpdater();

  if (!app.isPackaged && process.env.NODE_ENV === 'development') {
    createWindow(currentPort);
  } else {
    const serverPath = path.join(__dirname, '../dist/server.cjs');
    serverProcess = fork(serverPath, [], {
      env: { ...process.env, NODE_ENV: 'production', CLARITY_USER_DATA_DIR: app.getPath('userData') },
    });

    serverProcess.on('message', (msg) => {
      if (msg && msg.type === 'server-started') {
        currentPort = msg.port;
        createWindow(currentPort);
      }
    });

    const failed = () => {
      if (!serverProcess) return;
      serverProcess = null;
      dialog.showErrorBox('Takt', 'The local activity service stopped. Restart Takt to reconnect.');
      app.quit();
    };
    serverProcess.once('error', failed);
    serverProcess.once('exit', failed);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(currentPort);
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
});
