# 食品安全轻溯源系统

基于 **Solidity + Hardhat + Node.js + MySQL + 前端页面** 开发的食品安全溯源项目，采用“链下存储 + 哈希上链”的轻溯源架构。

---

## 项目简介

这个项目聚焦食品安全场景，围绕生产、物流、零售和消费者查询流程，构建了一个更贴近业务系统的轻量化溯源方案。

相比把所有数据都直接放到链上，这个项目更强调：

- 详细数据链下管理
- 关键哈希链上存证
- 降低链上存储成本
- 保留可验证性与可追踪性

---

## 核心功能

- 批次创建与流转管理
- 溯源数据上传与校验
- 二维码查询
- 链上哈希验证
- 环境监控与安全检查
- 多角色业务协作

---

## 技术栈

| 层级 | 技术方案 |
| --- | --- |
| 智能合约 | Solidity |
| 合约开发 | Hardhat |
| 后端 | Node.js、Express |
| 数据库 | MySQL |
| 前端 | Web 前端页面 |
| 其他 | QRCode、SHA-256 |

---

## 项目结构

```text
food-traceability/
|-- contracts/
|-- database/
|-- scripts/
|-- src/
|-- frontend/
|-- README.md
`-- 项目完整部署指南.md
```

---

## 快速开始

### 安装依赖

```bash
npm install
cd frontend
npm install
```

### 启动本地区块链

```bash
npm run hardhat:node
npm run hardhat:deploy
```

### 启动服务

```bash
npm start
```

---

## 项目特点

- 轻溯源架构更贴近真实业务场景
- 同时具备链上验证与链下管理能力
- 包含二维码查询等面向用户的交互方式
- 在三个项目里更偏“完整业务系统实现”

