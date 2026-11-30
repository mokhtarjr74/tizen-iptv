// Laptop window for the same app in ../app (its browser build, with hls.js).
// webSecurity is off only because IPTV providers send no CORS headers. The window never navigates away from
// app/index.html, and all of its code (hls.js included, in app/vendor) is local: nothing runs from a CDN.
const { app, BrowserWindow } = require('electron');
const path = require('path');

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1280, height: 720, useContentSize: true, backgroundColor: '#0f0f10', autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { webSecurity: false },
  });
  win.setAspectRatio(16 / 9);  // the app is laid out for 1920x1080
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
});
app.on('window-all-closed', () => app.quit());
