# 数据库安装说明

本文档说明如何为"基于区块链的烘焙食品安全轻溯源系统"安装和配置MySQL数据库。

## 一、环境要求

- MySQL 5.7+ 或 MySQL 8.0+
- 推荐使用 MySQL 8.0
- 字符集：utf8mb4

## 二、安装步骤

### 方法1：使用完整安装脚本（推荐）

1. **启动MySQL服务**
   ```bash
   # Windows
   net start mysql
   
   # Linux/Mac
   sudo systemctl start mysql
   # 或
   sudo service mysql start
   ```

2. **登录MySQL**
   ```bash
   mysql -u root -p
   ```

3. **执行安装脚本**
   ```sql
   source C:/Users/25362/Desktop/food/database/install_complete.sql
   ```
   或者使用相对路径（在database目录下）：
   ```sql
   source install_complete.sql
   ```

4. **验证安装**
   ```sql
   USE food_traceability;
   SHOW TABLES;
   SELECT * FROM users;
   ```

### 方法2：命令行直接导入

```bash
# Windows PowerShell
mysql -u root -p < C:\Users\25362\Desktop\food\database\install_complete.sql

# Linux/Mac
mysql -u root -p < database/install_complete.sql
```

## 三、数据库结构

安装完成后将创建以下数据表：

| 表名 | 说明 | 记录数 |
|------|------|--------|
| users | 用户信息表 | 9条测试数据 |
| batches | 食品批次表 | 3条测试数据 |
| trace_records | 溯源记录表 | 5条测试数据 |
| points_log | 积分日志表 | 5条测试数据 |
| blockchain_transactions | 区块链交易记录表 | 3条测试数据 |
| system_logs | 系统日志表 | 空 |
| logistics_tracking | 物流运输跟踪表 | 空 |
| retail_receipt | 零售入库记录表 | 空 |
| sales_statistics | 销售统计表 | 空 |
| purchase_records | 购买记录表 | 1条测试数据 |

## 四、测试账户

系统预置了以下测试账户：

| 角色 | 用户名 | 密码 | 公司名称 |
|------|--------|------|----------|
| 管理员 | admin | admin123 | 系统管理中心 |
| 生产商 | producer01 | prod123 | 阳光烘焙坊 |
| 生产商 | producer02 | prod123 | 麦香面包屋 |
| 物流商 | logistics01 | logi123 | 快速物流公司 |
| 物流商 | logistics02 | logi123 | 顺达配送中心 |
| 零售商 | retailer01 | retail123 | 美好超市 |
| 零售商 | retailer02 | retail123 | 便利生活店 |
| 消费者 | consumer01 | consumer123 | - |
| 消费者 | consumer02 | consumer123 | - |

## 五、配置后端连接

确保项目根目录的 `.env` 文件包含以下数据库配置：

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的MySQL密码
DB_NAME=food_traceability
```

## 六、常见问题

### Q1: 提示 "Access denied for user 'root'"
**解决方案**：检查密码是否正确，或创建新用户：
```sql
CREATE USER 'foodadmin'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON food_traceability.* TO 'foodadmin'@'localhost';
FLUSH PRIVILEGES;
```

### Q2: 提示 "Unknown character set: 'utf8mb4'"
**解决方案**：升级MySQL版本到5.5.3以上，或修改脚本中的字符集为utf8

### Q3: 提示 "Table already exists"
**解决方案**：如需重新安装，先删除数据库：
```sql
DROP DATABASE IF EXISTS food_traceability;
```
然后重新执行安装脚本。

### Q4: 存储过程创建失败
**解决方案**：确保MySQL用户有创建存储过程的权限：
```sql
GRANT CREATE ROUTINE ON food_traceability.* TO 'your_user'@'localhost';
```

## 七、数据备份与恢复

### 备份数据库
```bash
mysqldump -u root -p food_traceability > backup_$(date +%Y%m%d).sql
```

### 恢复数据库
```bash
mysql -u root -p food_traceability < backup_20260311.sql
```

## 八、文件说明

```
database/
├── install_complete.sql    # 完整安装脚本（推荐使用）
├── schema.sql              # 基础表结构
├── DATABASE_README.md      # 本说明文档
└── migrations/             # 数据库迁移脚本
    ├── 01_add_logistics_tracking.sql
    ├── 02_update_trace_records_stage.sql
    └── 03_update_batches_status.sql
```

---

如有问题，请检查MySQL服务状态和连接配置。
