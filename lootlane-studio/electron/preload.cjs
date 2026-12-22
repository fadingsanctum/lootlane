const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lootlaneStudio', {
  getInitialState: () => ipcRenderer.invoke('studio:get-initial'),
  pickProject: () => ipcRenderer.invoke('studio:pick-project'),
  reloadProject: () => ipcRenderer.invoke('studio:reload'),
  saveFile: (filename, payload) => ipcRenderer.invoke('studio:save-file', filename, payload),
  importImage: (folder) => ipcRenderer.invoke('studio:import-image', folder),
  validateContent: () => ipcRenderer.invoke('studio:validate'),
  buildSite: () => ipcRenderer.invoke('studio:build'),
  openPreview: () => ipcRenderer.invoke('studio:open-preview'),
  getPreviewUrl: () => ipcRenderer.invoke('studio:preview-url'),
  openPreviewWindow: () => ipcRenderer.invoke('studio:open-preview-window'),
  getSiteStatus: () => ipcRenderer.invoke('studio:get-site-status'),
  openDistFolder: () => ipcRenderer.invoke('studio:open-dist'),
  onSiteUpdated: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('studio:site-updated', listener);
    return () => ipcRenderer.removeListener('studio:site-updated', listener);
  },
});
