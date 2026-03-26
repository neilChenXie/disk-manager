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
