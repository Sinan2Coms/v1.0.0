
import { app, BrowserWindow, shell, ipcMain } from 'electron';
import path from 'path';
import { format } from 'url';
import isDev from 'electron-is-dev';
import { AccessToken } from 'livekit-server-sdk';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(app.getAppPath(), '.env') });


// The built directory structure
//
// ├─┬ dist-electron
// │ ├── main.js
// │ └── preload.js
// │
// ├─┬ dist
// │ └── index.html
// │
process.env.DIST = path.join(__dirname, '../dist');
process.env.VITE_PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(process.env.DIST, '../public');


function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
    title: 'COMS',
    // You can add a custom icon here
    // icon: path.join(process.env.VITE_PUBLIC, 'icon.png'),
  });

  const url = isDev
    ? 'http://localhost:9002' // URL of the Next.js dev server
    : format({
        pathname: path.join(__dirname, '..', 'dist', 'index.html'),
        protocol: 'file:',
        slashes: true,
      });

  win.loadURL(url);

  // Open links in the default browser instead of a new Electron window
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Optional: Open DevTools in development
  if (isDev) {
    win.webContents.openDevTools();
  }
}

// Handle LiveKit token generation
ipcMain.handle('get-livekit-token', async (event, { room, username }) => {
  try {
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const wsUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;

    if (!apiKey || !apiSecret || !wsUrl) {
      throw new Error('Server-side LiveKit environment variables are not set.');
    }

    const at = new AccessToken(apiKey, apiSecret, {
      identity: username,
      // ttl: '10m', // Can be useful
    });

    at.addGrant({ room, roomJoin: true, canPublish: true, canSubscribe: true });

    const token = await at.toJwt();
    return { token };
  } catch (error: any) {
    console.error('Error generating LiveKit token:', error);
    // It's better to return an error object than to throw here
    return { error: error.message || 'Failed to generate token' };
  }
});


app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
