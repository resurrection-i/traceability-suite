# 🏥 去中心化医疗存证系统

基于区块链的医疗记录管理系统，采用"链上确权鉴权 + 链下密文流转 + 端到端加密"架构。

## 系统特点

- **端到端加密**: 使用 Web Crypto API 在浏览器内完成加密/解密
- **去中心化存储**: IPFS 存储加密病历数据
- **智能合约**: 以太坊智能合约管理访问权限和审计日志
- **免 Gas 授权**: EIP-712 离线签名 + Gas Relayer
- **版本控制**: 支持病历版本追溯

## 技术栈

- **智能合约**: Solidity 0.8.20 + Hardhat
- **后端**: Node.js v20 + Express + Pinata SDK
- **前端**: React 18 + Vite + Tailwind CSS + Ethers.js v6
- **存储**: IPFS (Pinata)

## 项目结构

```
medical-blockchain-project/
├── contracts/          # Solidity 智能合约
│   ├── MedicalRecord.sol
│   ├── hardhat.config.js
│   └── scripts/
├── backend/           # Node.js 后端服务
│   ├── src/
│   └── .env.example
└── frontend/          # React 前端应用
    ├── src/
    └── .env.example
```

## 快速开始

### 1. 安装依赖

```bash
npm run install:all
```

### 2. 配置环境变量

复制 `.env.example` 文件并填写配置：

**contracts/.env**
```
PRIVATE_KEY=your_private_key
SEPOLIA_RPC_URL=your_infura_or_alchemy_url
```

**backend/.env**
```
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_KEY=your_pinata_secret_key
RELAYER_PRIVATE_KEY=your_relayer_private_key
CONTRACT_ADDRESS=deployed_contract_address
```

**frontend/.env**
```
VITE_CONTRACT_ADDRESS=deployed_contract_address
VITE_BACKEND_URL=http://localhost:3001
```

### 3. 启动本地区块链

```bash
npm run dev:contracts
```

### 4. 部署智能合约

```bash
npm run deploy:local
```

### 5. 启动后端服务

```bash
npm run dev:backend
```

### 6. 启动前端应用

```bash
npm run dev:frontend
```

## 核心功能

### 医生端
- 上传加密病历到 IPFS
- 申请查看患者病历
- 查看已授权的病历

### 患者端
- 查看所有病历记录
- 管理授权（同意/拒绝/撤销）
- 查看访问日志

## 安全特性

1. **端到端加密**: 病历数据在浏览器端加密，服务器无法读取明文
2. **访问控制**: 基于智能合约的细粒度权限管理
3. **审计日志**: 所有访问记录上链，不可篡改
4. **数据完整性**: 链上存储数据哈希，防止篡改

## 开发文档

详细设计文档请查看 `doc/` 目录：
- 架构设计.md
- 业务流程设计.md
- UI设计.md
- 版本清单.md

## License

MIT
