const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clarityUpdater', {
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onStatus: (callback) => {
    const listener = (_event, status) => callback(status);
    ipcRenderer.on('update:status', listener);
    return () => ipcRenderer.removeListener('update:status', listener);
  },
});

contextBridge.exposeInMainWorld('clarityWindow', {
  openExtensionFolder: () => ipcRenderer.invoke('extension:folder'),
  setTitleBarOverlay: (colors) => ipcRenderer.invoke('window:set-titlebar-overlay', colors),
});
