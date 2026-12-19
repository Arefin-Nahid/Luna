// Luna desktop shell. Loads the same built web app (dist/) so features, Firebase and data are identical to the website.
const { app, BrowserWindow, Menu, shell } = require('electron')
const path = require('node:path')

const isDev = !!process.env.ELECTRON_START_URL
const icon = path.join(__dirname, '..', 'build', 'icon.png')

// Only one Luna window at a time.
if (!app.requestSingleInstanceLock()) { app.quit() }

let win
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 360, minHeight: 560,
    backgroundColor: '#FFFAF7', title: 'Luna', icon, show: false, autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  })
  Menu.setApplicationMenu(null)
  win.once('ready-to-show', () => win.show())

  // Never navigate the app window away; open outside links in the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://') && !(isDev && url.startsWith(process.env.ELECTRON_START_URL))) {
      e.preventDefault()
      if (/^https?:\/\//.test(url)) shell.openExternal(url)
    }
  })

  if (isDev) win.loadURL(process.env.ELECTRON_START_URL)
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })
app.whenReady().then(() => {
  app.setAppUserModelId('com.luna.wellness') // proper taskbar grouping + notifications on Windows
  createWindow()
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow())
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
