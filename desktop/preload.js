const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('asmaDesktop', {
  cursor: () => ipcRenderer.invoke('cursor'),
  ignore: v => ipcRenderer.send('ignore', !!v),
  show: () => ipcRenderer.send('show'),
  resize: (mode, page) => ipcRenderer.send('resize', String(mode || ''), Number.isInteger(page) ? page : 0),
  readBundledData: asset => ipcRenderer.invoke('readBundledData', String(asset || '')),
  openApp: () => ipcRenderer.send('openApp'),
  openUrl: u => ipcRenderer.send('openUrl', String(u || '')),
  holdAwake: on => ipcRenderer.send('holdAwake', !!on),
  ipLocation: () => ipcRenderer.invoke('ipLocation'),
  setIsland: o => ipcRenderer.send('setIsland', o || {}),
  getIslandCfg: () => ipcRenderer.invoke('getIslandCfg'),
  onIslandCfg: cb => { ipcRenderer.on('islandCfg', (e, o) => { try { cb(o); } catch (err) { /* ignore */ } }); },
  onHover: cb => { ipcRenderer.on('islandHover', (e, v) => { try { cb(!!v); } catch (err) { /* ignore */ } }); }
});
