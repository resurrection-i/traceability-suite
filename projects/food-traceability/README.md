# 基于区块链的烘焙食品安全轻溯源系统 - 后端

## 项目简介

本系统是一个基于区块链技术的烘焙食品安全溯源平台后端，采用"链下存储 + 哈希上链"的轻溯源架构，实现食品生产、物流、销售全流程的可追溯和防篡改。

### 核心特性

- ✅ **轻溯源架构**：链下存储详细数据，链上只保存哈希值，降低成本
- ✅ **防篡改验证**：通过哈希对比验证数据完整性
- ✅ **多角色管理**：支持管理员、生产商、物流、零售商、消费者五种角色
- ✅ **二维码追溯**：自动生成二维码，扫码即可查询完整溯源信息
- ✅ **积分激励**：上传数据自动获得积分，鼓励企业参与
- ✅ **智能合约**：基于 Solidity 开发，部署在以太坊兼容链上

### 🌟 V2.0 新增特性（智能温控版）

- ⭐ **智能温控系统**：自动获取环境温湿度数据，支持API集成和模拟数据
- ⭐ **安全规则引擎**：基于HACCP标准的实时安全检查和预警
- ⭐ **营养分析功能**：自动计算营养成分、识别过敏原、生成营养标签
- ⭐ **保质期智能计算**：根据储存条件自动计算最佳保质期
- ⭐ **环境监控记录**：完整记录生产、物流、储存全流程环境数据
- ⭐ **安全报告生成**：自动生成批次安全评估报告

## 技术栈

| 技术 | 说明 |
|------|------|
| Node.js + Express | 后端框架 |
| MySQL | 关系型数据库 |
| Ethers.js | 区块链交互库 |
| Hardhat | 智能合约开发环境 |
| Solidity | 智能合约语言 |
| QRCode | 二维码生成 |
| SHA-256 | 数据哈希算法 |

## 系统架构

```
┌─────────────┐
│   前端界面   │
└──────┬──────┘
       │ HTTP API
┌──────▼──────────────────────────┐
│         Express 后端             │
│  ┌──────────┐   ┌────────────┐  │
│  │ 用户管理  │   │  批次管理   │  │
│  └──────────┘   └────────────┘  │
│  ┌──────────┐   ┌────────────┐  │
│  │ 溯源管理  │   │ 区块链接口  │  │
│  └──────────┘   └────────────┘  │
└───┬────────────────────┬────────┘
    │                    │
┌───▼──────┐      ┌──────▼────────┐
│  MySQL   │      │ 智能合约(链上) │
│ (链下数据)│      │   Hardhat     │
└──────────┘      └───────────────┘
```

## 快速开始

### 1. 环境要求

- Node.js >= 16.0.0
- MySQL >= 5.7 或 MySQL 8.0
- npm 或 yarn

### 2. 安装依赖

```bash
# 安装后端依赖
npm install

# 安装前端依赖
cd frontend
npm install
cd ..
```

### 3. 配置数据库

#### 方法一：使用完整安装脚本（推荐）

```bash
mysql -u root -p < database/install_complete.sql
```

该脚本会自动创建数据库、所有表结构和初始测试数据。

#### 方法二：导入自己的数据库备份

如果你有从 Navicat 等工具导出的 SQL 文件：

```bash
mysql -u root -p < your_backup.sql
```

#### 方法三：在 MySQL 客户端中执行

```sql
source C:/Users/25362/Desktop/food/database/install_complete.sql;
```

### 4. 配置环境变量

修改 `.env` 文件：

```env
# 数据库配置
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=你的MySQL密码
DB_NAME=food_traceability
DB_PORT=3306

# 服务端口（默认3000）
PORT=3000

# 区块链配置（部署合约后自动填写）
CONTRACT_ADDRESS=
PRIVATE_KEY=

# ⭐ 二维码IP配置（重要！详见下方说明）
QR_CODE_HOST=localhost
```

### 4. 启动区块链网络

在**新的终端窗口**中运行：

```bash
npm run hardhat:node
```

保持该终端运行，不要关闭。

### 5. 部署智能合约

在**另一个终端窗口**中运行：

```bash
npm run hardhat:compile
npm run hardhat:deploy
```

部署成功后，合约地址会自动写入 `.env` 文件。

### 6. 启动后端服务

```bash
npm start
```

或使用开发模式（自动重启）：

```bash
npm run dev
```

### 7. 测试接口

访问：http://localhost:3000/api

## API 接口文档

### 用户管理 `/api/user`

| 接口 | 方法 | 说明 |
|------|------|------|
| `/register` | POST | 用户注册 |
| `/login` | POST | 用户登录 |
| `/list` | GET | 获取用户列表 |
| `/:userId` | GET | 获取用户信息 |
| `/:userId` | PUT | 更新用户信息 |
| `/:userId/status` | PATCH | 更新用户状态 |
| `/:userId/points` | GET | 获取积分记录 |

### 批次管理 `/api/batch`

| 接口 | 方法 | 说明 |
|------|------|------|
| `/create` | POST | 创建批次 |
| `/list` | GET | 获取批次列表 |
| `/statistics` | GET | 获取批次统计 |
| `/:batchNo` | GET | 获取批次详情 |
| `/:batchNo` | PUT | 更新批次信息 |
| `/:batchNo/status` | PATCH | 更新批次状态 |
| `/:batchNo/qrcode` | POST | 重新生成二维码 |

### 溯源管理 `/api/trace`

| 接口 | 方法 | 说明 |
|------|------|------|
| `/upload` | POST | 上传溯源数据 |
| `/query?batch=xxx` | GET | 查询溯源信息（扫码） |
| `/verify/:batchNo` | POST | 验证数据完整性 |
| `/record/:recordId` | GET | 获取记录详情 |
| `/statistics` | GET | 获取溯源统计 |
| `/user/:userId/records` | GET | 获取用户上传记录 |

### 区块链 `/api/blockchain`

| 接口 | 方法 | 说明 |
|------|------|------|
| `/statistics` | GET | 获取链上统计 |
| `/block-number` | GET | 获取当前区块高度 |
| `/batch/:batchNo` | GET | 获取链上批次信息 |
| `/batch/:batchNo/records` | GET | 获取链上所有记录 |
| `/verify` | POST | 链上验证 |
| `/transaction/:txHash` | GET | 获取交易详情 |

### 🌟 监控管理 `/api/monitoring` (V2.0新增)

#### 环境监控
| 接口 | 方法 | 说明 |
|------|------|------|
| `/environment` | GET | 获取完整环境数据 |
| `/weather` | GET | 获取天气数据 |
| `/sensor` | GET | 获取传感器数据 |
| `/device` | GET | 获取设备温度 |
| `/dashboard` | GET | 获取监控面板数据 |

#### 安全检查
| 接口 | 方法 | 说明 |
|------|------|------|
| `/safety/check` | POST | 执行安全检查 |
| `/safety/products` | GET | 获取支持的产品类型 |
| `/safety/rules/:productType` | GET | 获取产品安全规则 |
| `/safety/ccp` | GET | 获取CCP控制点 |
| `/safety/shelf-life` | POST | 计算保质期 |
| `/safety/report/:batchNo` | GET | 生成安全报告 |

#### 营养分析
| 接口 | 方法 | 说明 |
|------|------|------|
| `/nutrition/calculate` | POST | 计算营养成分 |
| `/nutrition/standard/:productType` | GET | 获取标准营养成分 |
| `/nutrition/allergens` | POST | 检查过敏原 |
| `/nutrition/label/:productType` | GET | 生成营养标签 |
| `/nutrition/ingredients` | GET | 获取原料列表 |

## 使用示例

### 1. 用户注册

```bash
curl -X POST http://localhost:3000/api/user/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "producer01",
    "password": "123456",
    "realName": "张三",
    "role": "producer",
    "walletAddress": "0x1111111111111111111111111111111111111111",
    "phone": "13800138001",
    "companyName": "阳光烘焙坊"
  }'
```

### 2. 创建批次

```bash
curl -X POST http://localhost:3000/api/batch/create \
  -H "Content-Type: application/json" \
  -d '{
    "productName": "全麦面包",
    "productType": "BREAD",
    "producerId": 2,
    "productionDate": "2025-10-28",
    "expiryDate": "2025-11-04",
    "quantity": 100
  }'
```

### 3. 上传溯源数据

```bash
curl -X POST http://localhost:3000/api/trace/upload \
  -H "Content-Type: application/json" \
  -d '{
    "batchNo": "BREAD20251028001",
    "stage": "production",
    "uploaderId": 2,
    "dataContent": {
      "flour_batch": "F20251022",
      "baking_temp": 180,
      "baking_time": 20,
      "quality_check": "合格"
    },
    "location": "生产车间A",
    "temperature": 25.5,
    "humidity": 60.0
  }'
```

### 4. 查询溯源信息

```bash
curl http://localhost:3000/api/trace/query?batch=BREAD20251028001
```

### 5. 验证数据完整性

```bash
curl -X POST http://localhost:3000/api/trace/verify/BREAD20251028001
```

## 数据库结构

### 主要数据表

- **users** - 用户信息表
- **batches** - 批次信息表
- **trace_records** - 溯源记录表
- **points_log** - 积分日志表
- **blockchain_transactions** - 区块链交易记录表
- **system_logs** - 系统日志表

详细表结构请查看 `database/schema.sql`

## 智能合约

合约文件：`contracts/FoodTraceability.sol`

### 主要函数

- `createBatch()` - 创建批次
- `addRecord()` - 添加溯源记录
- `verifyRecord()` - 验证数据哈希
- `getBatchInfo()` - 获取批次信息
- `getAllRecords()` - 获取所有记录

## 项目结构

```
food/
├── contracts/              # 智能合约
│   └── FoodTraceability.sol
├── database/              # 数据库脚本
│   └── schema.sql
├── scripts/               # 部署脚本
│   └── deploy.js
├── src/
│   ├── config/           # 配置文件
│   │   ├── database.js
│   │   └── blockchain.js
│   ├── controllers/      # 控制器
│   │   ├── userController.js
│   │   ├── batchController.js
│   │   ├── traceController.js
│   │   └── blockchainController.js
│   ├── services/         # 服务层
│   │   ├── userService.js
│   │   ├── batchService.js
│   │   ├── traceService.js
│   │   └── blockchainService.js
│   ├── routes/           # 路由
│   │   ├── index.js
│   │   ├── userRoutes.js
│   │   ├── batchRoutes.js
│   │   ├── traceRoutes.js
│   │   └── blockchainRoutes.js
│   ├── utils/            # 工具函数
│   │   ├── hash.js
│   │   ├── qrcode.js
│   │   └── response.js
│   └── server.js         # 主服务器文件
├── public/               # 静态文件
│   └── qrcodes/         # 二维码图片
├── .env                  # 环境变量
├── .gitignore
├── hardhat.config.js     # Hardhat 配置
├── package.json
└── README.md
```

## ⭐ 更换网络/IP配置指南

### 为什么需要更换IP？

二维码中包含了溯源查询的URL地址。当你更换网络（如从家里换到公司WiFi）时，电脑的IP地址会变化，导致之前生成的二维码无法扫描访问。

### 如何更换IP？

#### 步骤1：查看当前电脑IP地址

**Windows:**
```bash
ipconfig
```
找到 "IPv4 地址"，例如：`192.168.1.105`

**Mac/Linux:**
```bash
ifconfig
# 或
ip addr
```

#### 步骤2：修改环境变量

编辑项目根目录的 `.env` 文件：

```env
# 将 localhost 改为你的实际IP地址
QR_CODE_HOST=192.168.1.105
```

#### 步骤3：修改前端配置

编辑 `frontend/vite.config.js`，确保代理配置正确：

```javascript
server: {
  host: '0.0.0.0',  // 允许局域网访问
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:3000',
      changeOrigin: true
    }
  }
}
```

#### 步骤4：重启服务

```bash
# 重启后端
npm start

# 重启前端
cd frontend
npm run dev -- --host
```

#### 步骤5：重新生成二维码

在批次管理页面，点击"重新生成二维码"按钮，系统会使用新的IP地址生成二维码。

### 局域网访问配置

如果需要让同一WiFi下的手机扫码访问：

1. **确保防火墙允许访问**
   - Windows: 允许 Node.js 通过防火墙
   - 或临时关闭防火墙测试

2. **使用正确的访问地址**
   - 后端API: `http://你的IP:3000`
   - 前端页面: `http://你的IP:5173`

3. **手机扫码测试**
   - 确保手机和电脑在同一WiFi网络
   - 扫描二维码后应能正常访问溯源页面

### 快速IP切换脚本

可以创建一个批处理脚本 `switch-ip.bat`：

```batch
@echo off
echo 请输入新的IP地址:
set /p NEW_IP=

echo 正在更新配置...

:: 更新.env文件中的QR_CODE_HOST
powershell -Command "(Get-Content .env) -replace 'QR_CODE_HOST=.*', 'QR_CODE_HOST=%NEW_IP%' | Set-Content .env"

echo 配置已更新为: %NEW_IP%
echo 请重启后端服务: npm start
pause
```

## 常见问题

### 1. 数据库连接失败

- 检查 MySQL 服务是否启动
- 确认 `.env` 中的数据库配置是否正确
- 确认数据库 `food_traceability` 是否已创建

### 2. 区块链连接失败

- 确保 Hardhat 节点正在运行：`npm run hardhat:node`
- 检查端口 8545 是否被占用
- 确认合约是否已部署：`npm run hardhat:deploy`

### 3. 合约调用失败

- 检查 `.env` 中的 `CONTRACT_ADDRESS` 是否正确
- 确认合约已成功部署
- 查看 Hardhat 节点终端的错误信息

### 4. 二维码无法显示

- 确保 `public/qrcodes` 目录存在
- 检查文件权限
- 访问 http://localhost:3000/qrcodes/ 查看是否能访问静态文件

### 5. 手机扫码无法访问

- 检查手机和电脑是否在同一WiFi网络
- 确认 `.env` 中的 `QR_CODE_HOST` 是否设置为电脑的局域网IP
- 检查Windows防火墙是否阻止了访问
- 尝试在手机浏览器直接输入 `http://电脑IP:5173` 测试连通性

### 6. 更换网络后二维码失效

- 更新 `.env` 中的 `QR_CODE_HOST` 为新IP
- 重启后端服务
- 在批次管理页面重新生成二维码

## 开发说明

### 添加新接口

1. 在 `src/services/` 中添加业务逻辑
2. 在 `src/controllers/` 中添加控制器方法
3. 在 `src/routes/` 中注册路由
4. 更新 API 文档

### 修改智能合约

1. 修改 `contracts/FoodTraceability.sol`
2. 重新编译：`npm run hardhat:compile`
3. 重新部署：`npm run hardhat:deploy`
4. 重启后端服务

## 测试账户

系统已预置以下测试账户（密码均为对应的用户名+123）：

| 用户名 | 密码 | 角色 | 公司 |
|--------|------|------|------|
| admin | admin123 | 管理员 | 系统管理中心 |
| producer01 | prod123 | 生产商 | 阳光烘焙坊 |
| logistics01 | logi123 | 物流 | 快速物流公司 |
| retailer01 | retail123 | 零售商 | 美好超市 |
| consumer01 | consumer123 | 消费者 | - |

## 系统演示流程

1. **生产商**创建批次并上传生产数据
2. **物流方**上传运输数据
3. **零售商**上传销售数据
4. **消费者**扫描二维码查询完整溯源信息
5. 系统自动验证数据完整性，对比链上链下哈希

## 项目打包与分发

### 如何打包项目给他人使用

#### 1. 导出数据库

**方法一：使用 Navicat 导出**

1. 打开 Navicat，连接到数据库
2. 右键点击 `food_traceability` 数据库
3. 选择 "转储 SQL 文件" → "结构和数据"
4. 保存为 `database_backup.sql`
5. 将导出的文件放入项目的 `database/` 目录

**方法二：使用命令行导出**

```bash
mysqldump -u root -p food_traceability > database/database_backup.sql
```

#### 2. 清理不必要的文件

打包前建议删除以下内容：

```
node_modules/           # 依赖包（接收者会重新安装）
frontend/node_modules/  # 前端依赖包
public/qrcodes/*.png    # 二维码图片（会重新生成）
.env                    # 环境变量（包含密码，需要单独配置）
artifacts/              # 合约编译产物
cache/                  # Hardhat缓存
```

#### 3. 创建环境变量模板

创建 `.env.example` 文件供接收者参考：

```env
# 数据库配置
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=你的密码
DB_NAME=food_traceability
DB_PORT=3306

# 服务配置
PORT=3000

# 二维码IP配置
QR_CODE_HOST=localhost

# 区块链配置（部署合约后自动填写）
CONTRACT_ADDRESS=
PRIVATE_KEY=
```

#### 4. 打包项目

```bash
# 创建压缩包（排除不必要文件）
# Windows PowerShell
Compress-Archive -Path * -DestinationPath food_traceability.zip -Force

# 或使用7-Zip等工具手动打包
```

### 接收者的安装步骤

1. 解压项目文件
2. 复制 `.env.example` 为 `.env` 并修改配置
3. 导入数据库：`mysql -u root -p < database/database_backup.sql`
4. 安装依赖：`npm install` 和 `cd frontend && npm install`
5. 启动区块链：`npm run hardhat:node`
6. 部署合约：`npm run hardhat:deploy`
7. 启动后端：`npm start`
8. 启动前端：`cd frontend && npm run dev`

## database 文件夹说明

```
database/
├── install_complete.sql   # ⭐ 完整安装脚本（推荐使用）
├── schema.sql             # 基础表结构
├── DATABASE_README.md     # 数据库安装说明
├── database_backup.sql    # 你的数据备份（从Navicat导出后放这里）
└── migrations/            # 数据库迁移脚本（可选）
```

**注意**：如果你从 Navicat 导出了完整的数据库备份，可以：
- 保留 `database_backup.sql`（你的数据）
- 保留 `DATABASE_README.md`（说明文档）
- 其他 `.sql` 文件可以删除（它们主要用于开发）

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 联系方式

如有问题，请提交 Issue 或联系开发者。

---

**祝您使用愉快！** 🎉
