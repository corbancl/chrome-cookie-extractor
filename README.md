# Cookie 提取器 - Chrome 扩展

一款功能强大的 Chrome 扩展，用于自动提取、查看和管理当前页面的 Cookie。

## 功能特点

- **自动提取** — 打开弹窗即自动加载当前页面所有 Cookie
- **搜索过滤** — 按名称、值、域名实时搜索 Cookie
- **范围切换** — 支持"当前站点"和"所有站点"两种模式
- **Cookie 详情** — 点击任意条目查看完整属性（名称、值、域名、路径、过期时间、Secure、HttpOnly、SameSite）
- **快捷复制** — 单个值一键复制 / 全部 Cookie 批量复制
- **多格式导出**：
  - `JSON` — 结构化 JSON 文件
  - `Netscape` — 浏览器标准格式（可用于 curl/wget）
  - `Header` — 直接生成 `Cookie: name=value; ...` 请求头格式
- **删除 Cookie** — 支持单个删除
- **状态标识** — 直观展示 Secure / HttpOnly / Session / SameSite 等属性

## 安装方法

1. 打开 Chrome 浏览器，访问 `chrome://extensions/`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本文件夹（`cookie/`）
5. 扩展图标会出现在工具栏中

## 文件结构

```
cookie/
├── manifest.json       # 扩展配置
├── background.js       # Service Worker（后台逻辑）
├── popup.html          # 弹窗页面
├── popup.css           # 弹窗样式
├── popup.js            # 弹窗交互逻辑
├── icons/
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## 使用说明

| 操作 | 说明 |
|------|------|
| 点击扩展图标 | 自动提取当前页面 Cookie |
| 搜索框 | 按名称/值/域名过滤 |
| 当前站点/所有站点 | 切换显示范围 |
| 复制全部 | 将所有 Cookie 复制为 `name=value; ...` 格式 |
| 导出 JSON | 下载 JSON 文件 |
| 导出 Netscape | 下载 Netscape 格式文本（curl 兼容） |
| Header 格式 | 复制为 HTTP 请求头格式 |
| 点击条目 | 查看 Cookie 详细信息并可删除 |
| 悬停条目 | 显示快速复制/删除按钮 |
| 刷新 | 重新提取最新 Cookie |
