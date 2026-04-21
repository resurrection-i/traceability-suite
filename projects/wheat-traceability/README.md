# 农产品小麦溯源系统

基于区块链、IPFS 和本地加密的小麦批次溯源项目，支持种植户、加工方和监管方三类角色。

## 当前改造结果

- 业务语义已从医疗溯源切换为小麦批次溯源
- 前端角色调整为种植户、加工方、监管方
- 后端 MySQL 默认数据库已切换为 `wheat_trace`
- 保留测试链能力，支持 Ganache 本地联调和 Sepolia 测试链

## 快速启动

1. 安装依赖

```bash
npm run install:all
```

2. 配置环境变量

- `contracts/.env`：配置 `PRIVATE_KEY`、`SEPOLIA_RPC_URL`、可选 `GANACHE_RPC_URL`
- `backend/.env`：配置 Pinata、Relayer、`DB_NAME=wheat_trace`
- `frontend/.env`：配置 `VITE_CONTRACT_ADDRESS`、`VITE_BACKEND_URL`、`VITE_CHAIN_ID`

3. 本地链与合约

```bash
npm run dev:contracts
npm run deploy:local
```

如果你使用 Ganache，可运行：

```bash
cd contracts
npm run deploy:ganache
```

4. 启动服务

```bash
npm run dev:backend
npm run dev:frontend
```

## 目录说明

- `contracts/`：智能合约与部署脚本
- `backend/`：Express API、IPFS 网关、Relayer、MySQL 缓存层
- `frontend/`：React 前端界面

## 数据库说明

项目默认连接 `wheat_trace`，不会再使用之前的医疗库 `medical_trace`。
