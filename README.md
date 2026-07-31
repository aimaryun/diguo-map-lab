# 帝国时代4地图攻略研究所

网页多人应用：创建/加入房间 → 选择帝国4地图全景 → 选择单位后在地图上行走，同伴可通过房间号同图协行。

## 功能

- **建房 / 入房**：6 位房间号；每位用户最多建立一个房间
- **删房**：仅房主可删除
- **地图**：按游戏「选图界面」深蓝+金线风格重制，各地图有独立地形轮廓（黑森林密林墙、法兰西隘口、群岛等）；可将实机截图放到 `client/public/maps/{id}.png` 覆盖
- **单位**：精细 2D 重制精灵（朝向、行走动画、选中圈），非游戏原模
- **同步**：点击或 WASD/方向键移动，Socket.IO 实时同步

## 启动

```bash
cd e:\diguoMAP
npm run install:all
npm run dev
```

浏览器打开：**http://localhost:5173**

服务端 API / WebSocket 端口：`3001`（Vite 已代理）。

## 生产构建

```bash
npm run build
set NODE_ENV=production
npm start
```

然后访问 **http://localhost:3001**
