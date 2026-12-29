const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getUserProfile: () => ipcRenderer.invoke('getUserProfile'),
  completeSession: (data) => ipcRenderer.invoke('completeSession', data),
  toggleBlocking: (enable) => ipcRenderer.invoke('toggleBlocking', enable),
  getShopItems: () => ipcRenderer.invoke('getShopItems'),
  purchaseItem: (itemId) => ipcRenderer.invoke('purchaseItem', itemId),
  getEquippedItems: () => ipcRenderer.invoke('getEquippedItems')
});
