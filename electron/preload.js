const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // 权限检测
  checkFullDiskAccess: () => ipcRenderer.invoke('check-full-disk-access'),

  // 磁盘列表
  getDiskList: () => ipcRenderer.invoke('get-disk-list'),

  // 扫描目录
  scanDirectory: (path, depth) => ipcRenderer.invoke('scan-directory', path, depth),

  // 扫描进度监听
  onScanProgress: (callback) => ipcRenderer.on('scan-progress', callback),
  offScanProgress: (callback) => ipcRenderer.removeListener('scan-progress', callback),

  // 获取目录内容
  getDirectoryContents: (path) => ipcRenderer.invoke('get-directory-contents', path),

  // 获取目录大小
  getDirectorySize: (path) => ipcRenderer.invoke('get-directory-size', path),

  // 移动到废纸篓
  moveToTrash: (path) => ipcRenderer.invoke('move-to-trash', path),

  // 选择目录对话框
  selectDirectory: () => ipcRenderer.invoke('select-directory'),

  // 在Finder中打开
  openInFinder: (path) => ipcRenderer.invoke('open-in-finder', path),

  // 获取用户目录
  getHomeDirectory: () => ipcRenderer.invoke('get-home-directory'),

  // 获取常用目录
  getCommonDirectories: () => ipcRenderer.invoke('get-common-directories')
})
