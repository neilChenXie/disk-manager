# macOS 磁盘使用分析应用 - 实现计划

## Context

用户希望创建一个macOS磁盘使用情况分析应用，类似DaisyDisk的交互式探索体验。核心需求：
- 基于Vue + Electron构建
- 支持全盘扫描（需要处理macOS权限）
- 可视化呈现磁盘占用（树状图/饼图）
- 可交互钻取子目录
- 支持文件清理（删除到废纸篓）

## 技术架构

```
macdisk-manager/
├── electron/                 # Electron主进程
│   ├── main.js              # 主进程入口
│   ├── preload.js           # 预加载脚本（IPC桥接）
│   └── services/
│       └── diskAnalyzer.js  # 磁盘分析服务
├── src/                     # Vue前端
│   ├── App.vue
│   ├── main.js
│   ├── components/
│   │   ├── TreeMap.vue      # 树状图可视化
│   │   ├── Breadcrumb.vue   # 路径导航
│   │   ├── FileList.vue     # 文件列表视图
│   │   └── ContextMenu.vue  # 右键菜单
│   ├── stores/
│   │   └── diskStore.js     # Pinia状态管理
│   └── utils/
│       └── format.js        # 格式化工具
├── package.json
└── vite.config.js
```

## 核心功能模块

### 1. 磁盘扫描服务 (diskAnalyzer.js)
- 使用`du`命令获取目录大小
- 流式处理，支持进度回调
- 处理权限错误（Full Disk Access提示）

```javascript
// 核心扫描逻辑
async function scanDirectory(path, depth = 1) {
  return new Promise((resolve) => {
    const process = spawn('du', ['-h', '-d', depth.toString(), path]);
    // 流式处理输出...
  });
}
```

### 2. 可视化组件 (TreeMap.vue)
- 使用ECharts实现树状图
- 颜色映射：按文件类型或大小
- 点击钻取子目录
- 面包屑导航返回

### 3. 权限处理
- 检测Full Disk Access权限
- 无权限时显示引导提示
- 提供受限模式（仅扫描用户目录）

### 4. 文件清理功能
- 右键菜单：删除/移动到废纸篓
- 删除确认对话框
- 删除后刷新数据

```javascript
// 删除文件到废纸篓
async function moveToTrash(filePath) {
  return shell.trashItem(filePath); // Electron API
}
```

## 关键技术点

### 扫描性能优化
- 使用`-d 1`先获取顶层目录
- 用户点击时再懒加载子目录
- 后台缓存已扫描结果

### 权限检测
```javascript
// 检测是否有权限访问根目录
async function checkFullDiskAccess() {
  try {
    await fs.promises.access('/Library');
    return true;
  } catch {
    return false;
  }
}
```

## 依赖清单

```json
{
  "dependencies": {
    "vue": "^3.4",
    "pinia": "^2.1",
    "echarts": "^5.5",
    "electron": "^29"
  },
  "devDependencies": {
    "vite": "^5.0",
    "electron-builder": "^24"
  }
}
```

## 实现步骤

### Step 1: 项目初始化
- 创建 Vue 3 + Vite 项目
- 安装 Electron 并配置主进程
- 配置 ECharts 和 Pinia

### Step 2: Electron 主进程
- 实现 IPC 通信层
- 磁盘扫描服务（du命令封装）
- 权限检测
- 文件删除API（shell.trashItem）

### Step 3: 核心组件开发
- TreeMap.vue：ECharts树状图
- FileList.vue：文件列表视图
- Breadcrumb.vue：路径导航
- ContextMenu.vue：右键菜单

### Step 4: 交互实现
- 点击钻取子目录
- 右键删除文件
- 加载状态和进度
- 错误提示

### Step 5: 打包发布
- 配置 electron-builder
- macOS 签名（可选）

## 验证方案

1. 启动应用，验证窗口正常显示
2. 选择目录扫描，检查数据正确性
3. 点击树状图钻取，验证交互流畅
4. 测试全盘扫描权限提示流程
5. 测试右键删除文件功能
6. 验证废纸篓恢复功能
