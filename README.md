# <div align="center">traceability-suite</div>

<div align="center">

### 区块链溯源专题项目合集

围绕小麦、食品安全、医疗数据三个场景，持续实践溯源系统的业务建模、链上存证与系统实现。

</div>

<div align="center">

![Traceability](https://img.shields.io/badge/Traceability-Specialized-1f2937?style=for-the-badge)
![Blockchain](https://img.shields.io/badge/Blockchain-Projects-0f766e?style=for-the-badge)
![Portfolio](https://img.shields.io/badge/Direction-Longitudinal%20Practice-f59e0b?style=for-the-badge)

</div>

---

## 专题定位

这个仓库不是零散项目归档，而是围绕“**溯源系统**”这一条主线整理出的专题仓库。

三个项目分别对应不同业务场景：

- **wheat-traceability**：农产品 / 小麦批次溯源
- **food-traceability**：食品安全轻溯源
- **medical-traceability**：医疗数据与病历授权溯源

它们共同体现的能力包括：

- 多角色业务建模
- 区块链存证与防篡改设计
- 链上链下协同存储
- 前后端分离系统实现
- 场景化追踪、查询与权限控制

---

## 项目导航

| 项目 | 场景 | 核心亮点 | 技术栈 |
| --- | --- | --- | --- |
| [`wheat-traceability`](projects/wheat-traceability) | 小麦 / 农产品批次溯源 | 种植户-加工方-监管方三角色、IPFS、链上批次追踪 | Solidity, Hardhat, Express, React |
| [`food-traceability`](projects/food-traceability) | 食品安全轻溯源 | 链下存储 + 哈希上链、二维码追溯、环境监控 | Solidity, Hardhat, Node.js, MySQL |
| [`medical-traceability`](projects/medical-traceability) | 医疗病历与授权溯源 | 端到端加密、病历授权、访问审计、IPFS | Solidity, Hardhat, Express, React |

---

## 浏览顺序

推荐按下面顺序浏览：

### 1. wheat-traceability

从最直观的农产品批次追踪切入，更容易快速理解溯源系统的业务闭环。

### 2. food-traceability

在轻溯源架构基础上扩展二维码追溯、环境监控和安全检查等能力。

### 3. medical-traceability

进一步引入授权、审计和隐私控制，体现更复杂的数据访问模型。

---

## 为什么做成专题仓库

相比把三个项目分散展示，专题仓库更容易说明一件事：

> 这不是几个相似课程项目的简单堆叠，而是围绕同一技术方向进行的连续实践和场景迁移。

这样的展示方式更适合说明：

- 方向持续性
- 业务抽象能力
- 场景迁移能力
- 对区块链溯源主题的持续深入

---

## 仓库结构

```text
traceability-suite/
`-- projects/
    |-- wheat-traceability/
    |-- food-traceability/
    `-- medical-traceability/
```

---

## 后续计划

- 为每个子项目补充截图或流程图
- 继续统一项目 README 和展示风格
- 逐步抽取共性模块，沉淀通用溯源脚手架
