# 小麦溯源快速开始

## 5 分钟跑起来

### 1. 安装依赖

```bash
npm run install:all
```

### 2. 启动链

本地 Hardhat：

```bash
npm run dev:contracts
```

如果你想用 Ganache，请先启动 Ganache，再执行：

```bash
cd contracts
npm run deploy:ganache
```

### 3. 部署合约

Hardhat 本地链：

```bash
npm run deploy:local
```

Sepolia：

```bash
cd contracts
npm run deploy:sepolia
```

### 4. 配置环境变量

`backend/.env`

```env
PORT=3001
PINATA_API_KEY=your_pinata_key
PINATA_SECRET_KEY=your_pinata_secret
RELAYER_PRIVATE_KEY=your_private_key
CONTRACT_ADDRESS=your_contract_address
RPC_URL=http://127.0.0.1:8545
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=123456
DB_NAME=wheat_trace
```

`frontend/.env`

```env
VITE_CONTRACT_ADDRESS=your_contract_address
VITE_BACKEND_URL=http://localhost:3001
VITE_CHAIN_ID=11155111
```

说明：
- Sepolia 链 ID 是 `11155111`
- Ganache 常见链 ID 是 `1337` 或 `5777`
- 项目已提供双环境文件：
  - `frontend/.env.sepolia`
  - `frontend/.env.ganache`
  - `backend/.env.sepolia`
  - `backend/.env.ganache`

### 4.1 切换环境

Sepolia：

```bash
copy frontend\\.env.sepolia frontend\\.env
copy backend\\.env.sepolia backend\\.env
```

Ganache：

```bash
copy frontend\\.env.ganache frontend\\.env
copy backend\\.env.ganache backend\\.env
```

Ganache 部署完成后，把 `REPLACE_WITH_GANACHE_DEPLOYED_ADDRESS` 替换成真实地址。

### 5. 启动后端和前端

```bash
npm run dev:backend
npm run dev:frontend
```

## 角色说明

- 加工方：上传批次、查看已授权记录、申请访问
- 种植户：查看自己的批次、处理授权申请、撤销授权
- 监管方：录入加工方白名单、吊销资格

## 演示流程

### 场景 1：加工方上传批次

1. 使用一个钱包登录“加工方”
2. 完成链上注册
3. 填写种植户地址、批次名称、品种、产地、流转阶段
4. 上传质检或仓储附件
5. 提交并等待上链

### 场景 2：种植户授权访问

1. 切换另一个钱包登录“种植户”
2. 完成链上注册
3. 打开待处理申请
4. 对指定批次授权给加工方

### 场景 3：加工方查看批次

1. 切回加工方钱包
2. 查询对应种植户地址
3. 打开已授权批次
4. 在本地解密查看内容

## 常见问题

### MySQL 连不上

- 先确认 `mysql8` 服务已启动
- 再确认 `backend/.env` 中使用的是 `wheat_trace`

### MetaMask 无法切链

- 检查 `VITE_CHAIN_ID` 是否和你当前测试链一致

### 上传 IPFS 失败

- 检查 Pinata 密钥是否正确
- 检查网络是否能访问 Pinata
