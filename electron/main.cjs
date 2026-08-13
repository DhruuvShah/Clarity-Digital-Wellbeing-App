const { app, BrowserWindow } = require('electron');
const path = require('path');
const { fork } = require('child_process');

let serverProcess = null;
let currentPort = 3000;

function createWindow(port) {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Clarity | Digital Wellbeing',
    icon: path.join(__dirname, '../public/icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.loadURL(`http://localhost:${port}`);
}

app.whenReady().then(() => {
  if (process.env.NODE_ENV === 'development') {
    createWindow(currentPort);
  } else {
    const serverPath = path.join(__dirname, '../dist/server.cjs');
    serverProcess = fork(serverPath, [], { env: { ...process.env, NODE_ENV: 'production' } });

    serverProcess.on('message', (msg) => {
      if (msg && msg.type === 'server-started') {
        currentPort = msg.port;
        createWindow(currentPort);
      }
    });

    serverProcess.on('error', (err) => {
      console.error('Server process error:', err);
    });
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
  }
});
