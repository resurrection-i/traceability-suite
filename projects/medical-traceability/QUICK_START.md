# 快速开始指南

## 5分钟快速启动

### 前提条件

- 已安装 Node.js v20+
- 已安装 MetaMask 浏览器扩展

### 步骤 1: 安装依赖

```bash
npm run install:all
```

### 步骤 2: 启动本地区块链

打开新终端窗口：

```bash
cd contracts
npx hardhat node
```

保持此终端运行，你会看到10个测试账户及其私钥。

### 步骤 3: 部署合约

打开新终端窗口：

```bash
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

**重要**: 复制输出的合约地址！

### 步骤 4: 配置环境变量

#### backend/.env

创建文件并填写：

```env
PORT=3001
PINATA_API_KEY=your_pinata_key
PINATA_SECRET_KEY=your_pinata_secret
RELAYER_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
CONTRACT_ADDRESS=你的合约地址
RPC_URL=http://127.0.0.1:8545
```

> 注意: 这里的RELAYER_PRIVATE_KEY是Hardhat第一个测试账户的私钥

#### frontend/.env

创建文件并填写：

```env
VITE_CONTRACT_ADDRESS=你的合约地址
VITE_BACKEND_URL=http://localhost:3001
VITE_CHAIN_ID=31337
```

### 步骤 5: 获取 Pinata API 密钥

1. 访问 https://pinata.cloud
2. 注册免费账户
3. 进入 API Keys 页面
4. 创建新的 API Key
5. 复制 API Key 和 Secret 到 `backend/.env`

### 步骤 6: 启动后端

打开新终端窗口：

```bash
cd backend
npm run dev
```

### 步骤 7: 启动前端

打开新终端窗口：

```bash
cd frontend
npm run dev
```

### 步骤 8: 配置 MetaMask

1. 打开 MetaMask
2. 点击网络下拉菜单 → 添加网络 → 手动添加
3. 填写以下信息：
   - **网络名称**: Localhost 8545
   - **RPC URL**: http://127.0.0.1:8545
   - **Chain ID**: 31337
   - **货币符号**: ETH
4. 保存
5. 导入测试账户：
   - 点击账户图标 → 导入账户
   - 粘贴 Hardhat 提供的私钥（从步骤2的输出中复制）
   - 建议导入至少2个账户（一个作为医生，一个作为患者）

### 步骤 9: 开始使用

1. 浏览器访问 http://localhost:3000
2. 选择"医生登录"或"患者登录"
3. 连接 MetaMask
4. 首次使用需要注册

## 测试场景

### 场景 1: 医生上传病历

1. 使用账户1登录为医生
2. 注册为医生
3. 切换到"上传病历"标签
4. 填写：
   - 患者地址: 账户2的地址
   - 诊断结果: "感冒"
   - 治疗方案: "多喝水，注意休息"
5. 点击"上传病历"
6. MetaMask 确认交易
7. 记录返回的记录ID

### 场景 2: 患者授权访问

1. 切换到账户2，登录为患者
2. 注册为患者
3. 查看病历列表
4. 点击"授权"按钮
5. 填写：
   - 医生地址: 账户1的地址
   - 授权时长: 1小时
   - 授权目的: "复诊"
6. 确认授权

### 场景 3: 医生查看病历

1. 切换回账户1（医生）
2. 切换到"查看病历"标签
3. 输入记录ID
4. 点击"查看"
5. 查看加密的病历信息

### 场景 4: 患者查看自己的病历

1. 切换到账户2（患者）
2. 在病历列表中点击"查看"
3. 系统自动解密并显示明文内容

## 常见问题

### Q: MetaMask 连接失败？
A: 确保选择了正确的网络（Localhost 8545），并且本地区块链正在运行。

### Q: 交易失败？
A: 检查账户是否有足够的 ETH。Hardhat 测试账户默认有 10000 ETH。

### Q: IPFS 上传失败？
A: 确认 Pinata API 密钥配置正确，并且网络连接正常。

### Q: 找不到合约？
A: 确保合约地址正确配置在 `.env` 文件中。

## 下一步

- 查看 `doc/部署指南.md` 了解详细部署流程
- 查看 `doc/API文档.md` 了解接口详情
- 查看 `doc/架构设计.md` 了解系统架构

## 停止服务

按 `Ctrl+C` 停止各个终端中的服务。

## 重新开始

如果需要重新开始：

1. 停止所有服务
2. 重启 Hardhat 节点（会重置区块链状态）
3. 重新部署合约
4. 更新合约地址
5. 重启后端和前端
