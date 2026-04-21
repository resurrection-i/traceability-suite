# 医疗溯源与病历授权系统

基于 **Solidity + Hardhat + Express + React + IPFS** 开发的医疗数据溯源项目，围绕病历授权、访问审计和隐私保护展开实现。

---

## 项目简介

这个项目在溯源场景的基础上进一步加入了更复杂的访问控制需求，重点不只是“记录数据”，还包括：

- 谁可以访问病历
- 病历如何被授权
- 访问过程如何审计
- 数据在传输和存储中如何保护隐私

因此它是整个专题里最偏“授权与隐私控制”的一个项目。

---

## 核心功能

- 病历数据加密存储
- 患者授权与撤销授权
- 医生访问申请与查看
- 链上访问审计
- IPFS 存储病历数据
- 版本追踪与数据完整性校验

---

## 技术栈

| 层级 | 技术方案 |
| --- | --- |
| 智能合约 | Solidity |
| 合约开发 | Hardhat |
| 后端 | Node.js、Express |
| 前端 | React、Vite |
| 存储 | IPFS |
| 安全 | Web Crypto API、EIP-712 |

---

## 项目结构

```text
medical-traceability/
|-- contracts/
|-- backend/
|-- frontend/
|-- doc/
|-- QUICK_START.md
`-- README.md
```

---

## 快速开始

### 安装依赖

```bash
npm run install:all
```

### 启动本地链与合约

```bash
npm run dev:contracts
npm run deploy:local
```

### 启动服务

```bash
npm run dev:backend
npm run dev:frontend
```

---

## 项目特点

- 引入病历授权和访问审计模型
- 更强调隐私保护和细粒度权限控制
- 同时覆盖链上合约、后端服务和前端交互
- 是整个专题中最复杂、最偏安全控制的项目

