# 小麦溯源系统

基于 **Solidity + Hardhat + Express + React + IPFS** 开发的小麦批次溯源项目，围绕种植、加工、监管三个角色构建基础业务流程。

---

## 项目简介

这个项目主要聚焦农产品溯源场景，用区块链记录关键批次信息，用链下系统承载业务数据和查询流程，形成“链上存证 + 链下管理”的基本闭环。

项目当前面向三个角色：

- 种植户
- 加工方
- 监管方

---

## 核心功能

- 小麦批次信息登记
- 多角色流程协作
- 链上记录关键溯源数据
- IPFS 存储扩展数据
- 溯源查询与批次追踪

---

## 技术栈

| 层级 | 技术方案 |
| --- | --- |
| 智能合约 | Solidity |
| 合约开发 | Hardhat |
| 后端 | Node.js、Express |
| 前端 | React、Vite |
| 存储 | IPFS、MySQL |

---

## 项目结构

```text
wheat-traceability/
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

- 适合展示农产品场景下的批次溯源思路
- 角色划分清晰，业务流转直观
- 同时覆盖链上记录、链下查询与前端展示
- 是整个专题中最适合作为入口浏览的项目

