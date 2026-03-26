# MacDisk Manager

macOS 磁盘使用分析应用，类似 DaisyDisk 的交互式探索体验。

## 功能特性

- 磁盘空间可视化（树状图）
- 点击钻取子目录
- 文件列表视图
- 右键删除到废纸篓
- 面包屑导航

## 环境要求

- Node.js 18+
- macOS

## 安装依赖

```bash
npm install
```

## 开发模式

```bash
npm run electron:dev
```

启动后会同时运行 Vite 开发服务器和 Electron 应用。

### 退出应用

推荐以下方式：

1. **关闭 Electron 窗口** - 点击窗口关闭按钮，Electron 退出后 `concurrently` 会自动终止 Vite 进程

2. **终端按 `Ctrl+C`** - 同时终止 Vite 和 Electron 进程

如果端口 5173 仍被占用：

```bash
lsof -i :5173      # 查看占用进程
kill <PID>         # 终止进程
```

## 仅启动前端

```bash
npm run dev
```

前端运行在 http://localhost:5173

## 打包发布

```bash
npm run electron:build
```

打包后的应用在 `dist-electron` 目录。

## 权限说明

扫描根目录需要"完全磁盘访问"权限：

1. 系统偏好设置 → 安全性与隐私 → 隐私
2. 选择"完全磁盘访问"
3. 添加此应用

无权限时仍可扫描用户目录。

## 缓存说明

扫描结果会缓存到本地，避免重复扫描：

- **缓存位置**：`~/Library/Application Support/macdisk-manager/scan-cache.json`
- **缓存有效期**：30 分钟
- **强制刷新**：点击工具栏"刷新"按钮可重新扫描当前目录
