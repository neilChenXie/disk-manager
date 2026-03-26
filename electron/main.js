const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron')
const path = require('path')
const fs = require('fs')
const { spawn } = require('child_process')

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 15, y: 15 }
  })

  // 开发环境加载本地服务器
  if (process.env.NODE_ENV !== 'production') {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC处理程序

// 检测Full Disk Access权限
ipcMain.handle('check-full-disk-access', async () => {
  const sensitivePaths = ['/Library', '/System', '/private/var']
  for (const checkPath of sensitivePaths) {
    try {
      await fs.promises.access(checkPath, fs.constants.R_OK)
      return true
    } catch {
      // 继续检查其他路径
    }
  }
  return false
})

// 获取磁盘列表
ipcMain.handle('get-disk-list', async () => {
  return new Promise((resolve) => {
    const disks = []
    const process = spawn('df', ['-h', '-l'])

    process.stdout.on('data', (data) => {
      const lines = data.toString().split('\n')
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(/\s+/)
        // macOS df 输出有 9 列，挂载点在最后一列
        if (parts.length >= 9) {
          const mountPoint = parts[8]
          // 过滤掉一些特殊挂载点
          if (mountPoint && !mountPoint.startsWith('/System/Volumes/Preboot') &&
              !mountPoint.startsWith('/System/Volumes/VM') &&
              !mountPoint.startsWith('/System/Volumes/Update')) {
            disks.push({
              filesystem: parts[0],
              size: parts[1],
              used: parts[2],
              available: parts[3],
              capacity: parts[4],
              mountPoint: mountPoint
            })
          }
        }
      }
    })

    process.on('close', () => {
      resolve(disks)
    })
  })
})

// 扫描目录
ipcMain.handle('scan-directory', async (event, dirPath, depth = 1) => {
  return new Promise((resolve) => {
    const items = []
    const errors = []

    const process = spawn('du', ['-k', `-d${depth}`, dirPath])

    let outputBuffer = ''

    process.stdout.on('data', (data) => {
      outputBuffer += data.toString()
    })

    process.stderr.on('data', (data) => {
      const errorMsg = data.toString()
      if (!errorMsg.includes('Permission denied')) {
        errors.push(errorMsg)
      }
    })

    process.on('close', (code) => {
      const lines = outputBuffer.split('\n')
      const result = []

      for (const line of lines) {
        if (!line.trim()) continue

        const match = line.match(/^(\d+)\t(.+)$/)
        if (match) {
          const sizeKB = parseInt(match[1], 10)
          const path = match[2]

          // 跳过根路径本身
          if (path === dirPath) continue

          const name = path.split('/').pop() || path
          result.push({
            name,
            path,
            size: sizeKB * 1024, // 转换为字节
            sizeKB,
            isDirectory: true
          })
        }
      }

      // 按大小排序
      result.sort((a, b) => b.size - a.size)

      resolve({
        items: result,
        errors: errors.length > 0 ? errors : null
      })
    })

    process.on('error', (err) => {
      resolve({
        items: [],
        errors: [err.message]
      })
    })
  })
})

// 获取目录详细信息（包括文件）
ipcMain.handle('get-directory-contents', async (event, dirPath) => {
  return new Promise(async (resolve) => {
    const items = []

    try {
      const entries = await fs.promises.readdir(dirPath, { withFileTypes: true })

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name)

        try {
          const stats = await fs.promises.lstat(fullPath)

          items.push({
            name: entry.name,
            path: fullPath,
            size: stats.size,
            isDirectory: entry.isDirectory(),
            isFile: entry.isFile(),
            isSymlink: entry.isSymbolicLink(),
            modified: stats.mtime,
            permissions: stats.mode.toString(8).slice(-3)
          })
        } catch (e) {
          // 权限错误或其他错误，跳过此文件
          items.push({
            name: entry.name,
            path: fullPath,
            size: 0,
            isDirectory: entry.isDirectory(),
            isFile: entry.isFile(),
            error: e.message
          })
        }
      }

      // 按大小排序
      items.sort((a, b) => b.size - a.size)

      resolve({ items, error: null })
    } catch (e) {
      resolve({ items: [], error: e.message })
    }
  })
})

// 获取单个目录的大小
ipcMain.handle('get-directory-size', async (event, dirPath) => {
  return new Promise((resolve) => {
    const process = spawn('du', ['-sk', dirPath])

    let output = ''

    process.stdout.on('data', (data) => {
      output += data.toString()
    })

    process.on('close', () => {
      const match = output.match(/^(\d+)/)
      if (match) {
        resolve({
          size: parseInt(match[1], 10) * 1024,
          sizeKB: parseInt(match[1], 10)
        })
      } else {
        resolve({ size: 0, sizeKB: 0 })
      }
    })

    process.on('error', () => {
      resolve({ size: 0, sizeKB: 0 })
    })
  })
})

// 移动到废纸篓
ipcMain.handle('move-to-trash', async (event, filePath) => {
  try {
    await shell.trashItem(filePath)
    return { success: true }
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// 选择目录对话框
ipcMain.handle('select-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    title: '选择要扫描的目录'
  })

  if (result.canceled || result.filePaths.length === 0) {
    return null
  }

  return result.filePaths[0]
})

// 打开文件/目录
ipcMain.handle('open-in-finder', async (event, filePath) => {
  shell.showItemInFolder(filePath)
  return true
})

// 获取用户目录
ipcMain.handle('get-home-directory', () => {
  return app.getPath('home')
})

// 获取常用目录
ipcMain.handle('get-common-directories', async () => {
  const home = app.getPath('home')
  return [
    { name: '主目录', path: home, icon: 'home' },
    { name: '桌面', path: path.join(home, 'Desktop'), icon: 'desktop' },
    { name: '文稿', path: path.join(home, 'Documents'), icon: 'documents' },
    { name: '下载', path: path.join(home, 'Downloads'), icon: 'downloads' },
    { name: '应用程序', path: '/Applications', icon: 'applications' }
  ]
})
