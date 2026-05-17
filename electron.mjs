import { app, BrowserWindow, screen } from 'electron'
import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import isDev from 'electron-is-dev'
import waitOn from 'wait-on'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let mainWindow
let serverProcess = null

const PORT = 3000

async function startNextServer() {
  const nextBin = path.join(__dirname, 'node_modules', 'next', 'dist', 'bin', 'next')
  serverProcess = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT)], {
    cwd: __dirname,
    stdio: 'ignore',
    env: { ...process.env, NODE_ENV: 'production' },
  })
  await waitOn({ resources: [`http://localhost:${PORT}`], timeout: 30_000 })
}

async function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize

  mainWindow = new BrowserWindow({
    width: width,
    height: height,
    show: false,
    icon: path.join(__dirname, 'public', 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
      preload: path.join(__dirname, 'preload.js'),
      devTools: isDev,
    },
    transparent: true,
    hasShadow: false,
  })

  if (isDev) {
    await waitOn({ resources: ['http://localhost:3000'] })
    mainWindow.loadURL('http://localhost:3000')
    mainWindow.webContents.openDevTools()
  } else {
    await startNextServer()
    mainWindow.loadURL(`http://localhost:${PORT}`)
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })
}

app.on('ready', createWindow)

app.on('before-quit', () => {
  if (serverProcess) {
    serverProcess.kill()
    serverProcess = null
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
