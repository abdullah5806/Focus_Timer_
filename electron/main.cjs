const { app, BrowserWindow, ipcMain, Tray, Menu } = require('electron');
const path = require('path');

let mainWindow = null;
let tray = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 900,
    minHeight: 650,
    title: 'FocusTimer — Gamified Pomodoro & Distraction Blocker',
    backgroundColor: '#160d1d',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Try loading dev server first, fall back to built dist
  const devUrl = 'http://localhost:3000';
  mainWindow.loadURL(devUrl).catch(() => {
    const indexPath = path.join(__dirname, '../client/dist/index.html');
    mainWindow.loadFile(indexPath).catch((err) => {
      console.warn('Failed to load client HTML:', err.message);
    });
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handler Bridges
ipcMain.handle('getUserProfile', async () => {
  const res = await fetch('http://localhost:5001/api/users/profile');
  return await res.json();
});

ipcMain.handle('completeSession', async (_event, data) => {
  const res = await fetch('http://localhost:5001/api/sessions/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return await res.json();
});

ipcMain.handle('toggleBlocking', async (_event, enable) => {
  const res = await fetch('http://localhost:5001/api/blocker/toggle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enable })
  });
  return await res.json();
});

ipcMain.handle('getShopItems', async () => {
  const res = await fetch('http://localhost:5001/api/shop/items');
  return await res.json();
});

ipcMain.handle('purchaseItem', async (_event, itemId) => {
  const res = await fetch('http://localhost:5001/api/shop/purchase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemId })
  });
  return await res.json();
});

ipcMain.handle('getEquippedItems', async () => {
  const res = await fetch('http://localhost:5001/api/shop/equipped');
  return await res.json();
});
