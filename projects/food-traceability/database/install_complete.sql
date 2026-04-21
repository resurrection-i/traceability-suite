-- ============================================
-- 基于区块链的烘焙食品安全轻溯源系统
-- 完整数据库安装脚本
-- 
-- 使用方法：
-- 1. 确保MySQL服务已启动
-- 2. 以root用户登录MySQL: mysql -u root -p
-- 3. 执行此脚本: source install_complete.sql
-- ============================================

-- 删除旧数据库（如果存在），请谨慎使用
-- DROP DATABASE IF EXISTS food_traceability;

-- ============================================
-- 创建数据库
-- ============================================
CREATE DATABASE IF NOT EXISTS food_traceability 
DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE food_traceability;

-- ============================================
-- 1. 用户表 (users)
-- 存储系统中所有用户信息
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '用户ID',
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
    password VARCHAR(255) NOT NULL COMMENT '密码（实际项目应加密）',
    real_name VARCHAR(50) NOT NULL COMMENT '真实姓名',
    role ENUM('admin', 'producer', 'logistics', 'retailer', 'consumer') NOT NULL COMMENT '角色类型',
    wallet_address VARCHAR(42) UNIQUE COMMENT '以太坊钱包地址',
    phone VARCHAR(20) COMMENT '联系电话',
    email VARCHAR(100) COMMENT '邮箱',
    company_name VARCHAR(100) COMMENT '公司名称',
    total_points INT DEFAULT 0 COMMENT '总积分',
    status ENUM('active', 'inactive') DEFAULT 'active' COMMENT '账户状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_role (role),
    INDEX idx_wallet (wallet_address),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户信息表';

-- ============================================
-- 2. 批次表 (batches)
-- 记录每个食品批次的基本信息
-- ============================================
CREATE TABLE IF NOT EXISTS batches (
    batch_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '批次ID',
    batch_no VARCHAR(50) NOT NULL UNIQUE COMMENT '批次号（唯一标识）',
    product_name VARCHAR(100) NOT NULL COMMENT '产品名称',
    product_type VARCHAR(50) COMMENT '产品类型（面包、蛋糕等）',
    producer_id INT NOT NULL COMMENT '生产商ID',
    production_date DATE NOT NULL COMMENT '生产日期',
    expiry_date DATE COMMENT '过期日期',
    quantity INT COMMENT '生产数量',
    unit VARCHAR(20) DEFAULT '件' COMMENT '单位',
    qr_code_url VARCHAR(255) COMMENT '二维码链接',
    status ENUM('producing', 'in_transit', 'arrived', 'on_sale', 'sold_out', 'recalled', 'completed') DEFAULT 'producing' COMMENT '批次状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (producer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_batch_no (batch_no),
    INDEX idx_producer (producer_id),
    INDEX idx_status (status),
    INDEX idx_production_date (production_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='食品批次表';

-- ============================================
-- 3. 溯源记录表 (trace_records)
-- 保存各环节的详细数据
-- ============================================
CREATE TABLE IF NOT EXISTS trace_records (
    record_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '记录ID',
    batch_no VARCHAR(50) NOT NULL COMMENT '批次号',
    stage ENUM('production', 'production_process', 'quality_check', 'logistics', 'logistics_pickup', 'logistics_transit', 'retail', 'retail_receipt', 'on_sale') NOT NULL COMMENT '环节阶段',
    uploader_id INT NOT NULL COMMENT '上传者ID',
    data_content TEXT NOT NULL COMMENT '数据内容（JSON格式）',
    data_hash VARCHAR(66) NOT NULL COMMENT '数据哈希值（SHA-256）',
    blockchain_tx VARCHAR(66) COMMENT '区块链交易哈希',
    blockchain_status ENUM('pending', 'confirmed', 'failed') DEFAULT 'pending' COMMENT '上链状态',
    location VARCHAR(100) COMMENT '地理位置',
    temperature DECIMAL(5,2) COMMENT '温度（℃）',
    humidity DECIMAL(5,2) COMMENT '湿度（%）',
    remarks TEXT COMMENT '备注信息',
    is_verified BOOLEAN DEFAULT FALSE COMMENT '是否已验证',
    verification_result ENUM('valid', 'invalid', 'pending') DEFAULT 'pending' COMMENT '验证结果',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (uploader_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_batch_no (batch_no),
    INDEX idx_stage (stage),
    INDEX idx_uploader (uploader_id),
    INDEX idx_blockchain_tx (blockchain_tx),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='溯源记录表';

-- ============================================
-- 4. 积分日志表 (points_log)
-- 记录用户积分变化
-- ============================================
CREATE TABLE IF NOT EXISTS points_log (
    log_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '日志ID',
    user_id INT NOT NULL COMMENT '用户ID',
    batch_no VARCHAR(50) COMMENT '关联批次号',
    points_change INT NOT NULL COMMENT '积分变化（正数为增加，负数为减少）',
    reason VARCHAR(255) NOT NULL COMMENT '变化原因',
    operation_type ENUM('upload', 'verify', 'penalty', 'reward', 'other') NOT NULL COMMENT '操作类型',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_batch_no (batch_no),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='积分日志表';

-- ============================================
-- 5. 区块链交易记录表 (blockchain_transactions)
-- 记录所有上链交易的详细信息
-- ============================================
CREATE TABLE IF NOT EXISTS blockchain_transactions (
    tx_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '交易ID',
    batch_no VARCHAR(50) NOT NULL COMMENT '批次号',
    tx_hash VARCHAR(66) NOT NULL UNIQUE COMMENT '交易哈希',
    block_number BIGINT COMMENT '区块号',
    from_address VARCHAR(42) NOT NULL COMMENT '发送者地址',
    to_address VARCHAR(42) NOT NULL COMMENT '合约地址',
    gas_used BIGINT COMMENT '消耗的Gas',
    status ENUM('pending', 'success', 'failed') DEFAULT 'pending' COMMENT '交易状态',
    error_message TEXT COMMENT '错误信息',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    confirmed_at TIMESTAMP NULL COMMENT '确认时间',
    INDEX idx_batch_no (batch_no),
    INDEX idx_tx_hash (tx_hash),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='区块链交易记录表';

-- ============================================
-- 6. 系统日志表 (system_logs)
-- 记录系统操作日志
-- ============================================
CREATE TABLE IF NOT EXISTS system_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '日志ID',
    user_id INT COMMENT '操作用户ID',
    action VARCHAR(100) NOT NULL COMMENT '操作动作',
    module VARCHAR(50) NOT NULL COMMENT '模块名称',
    description TEXT COMMENT '操作描述',
    ip_address VARCHAR(45) COMMENT 'IP地址',
    user_agent VARCHAR(255) COMMENT '用户代理',
    status ENUM('success', 'failed') DEFAULT 'success' COMMENT '操作状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统日志表';

-- ============================================
-- 7. 物流运输跟踪表 (logistics_tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS logistics_tracking (
    tracking_id INT PRIMARY KEY AUTO_INCREMENT,
    batch_no VARCHAR(50) NOT NULL,
    logistics_company VARCHAR(100) COMMENT '物流公司名称',
    driver_id INT COMMENT '司机用户ID',
    driver_name VARCHAR(50) COMMENT '司机姓名',
    
    -- 揽收信息
    pickup_time DATETIME COMMENT '揽收时间',
    pickup_location VARCHAR(200) COMMENT '揽收地点',
    pickup_lat DECIMAL(10, 7) COMMENT '揽收纬度',
    pickup_lng DECIMAL(10, 7) COMMENT '揽收经度',
    pickup_signature VARCHAR(255) COMMENT '揽收签名哈希',
    
    -- 运输信息
    transport_status VARCHAR(20) DEFAULT 'pending' COMMENT 'pending, in_transit, arrived, completed',
    avg_temperature DECIMAL(5, 2) COMMENT '平均温度',
    avg_humidity DECIMAL(5, 2) COMMENT '平均湿度',
    transport_duration INT COMMENT '运输时长（分钟）',
    
    -- 送达信息
    delivery_time DATETIME COMMENT '送达时间',
    delivery_location VARCHAR(200) COMMENT '送达地点',
    delivery_lat DECIMAL(10, 7) COMMENT '送达纬度',
    delivery_lng DECIMAL(10, 7) COMMENT '送达经度',
    delivery_signature VARCHAR(255) COMMENT '送达签名哈希',
    
    -- 区块链信息
    pickup_tx_hash VARCHAR(100) COMMENT '揽收上链交易哈希',
    pickup_block_number INT COMMENT '揽收区块号',
    delivery_tx_hash VARCHAR(100) COMMENT '送达上链交易哈希',
    delivery_block_number INT COMMENT '送达区块号',
    
    -- 评估信息
    temperature_compliant BOOLEAN DEFAULT TRUE COMMENT '温度是否合规',
    safety_score DECIMAL(4, 1) DEFAULT 100.0 COMMENT '运输安全评分',
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_batch (batch_no),
    INDEX idx_driver (driver_id),
    INDEX idx_status (transport_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='物流运输跟踪';

-- ============================================
-- 8. 零售入库记录表 (retail_receipt)
-- ============================================
CREATE TABLE IF NOT EXISTS retail_receipt (
    receipt_id INT PRIMARY KEY AUTO_INCREMENT,
    batch_no VARCHAR(50) NOT NULL,
    retailer_id INT NOT NULL COMMENT '零售商用户ID',
    retailer_name VARCHAR(100) COMMENT '零售商名称',
    
    -- 入库信息
    receipt_time DATETIME COMMENT '入库时间',
    receipt_location VARCHAR(200) COMMENT '入库地点',
    receipt_lat DECIMAL(10, 7) COMMENT '入库纬度',
    receipt_lng DECIMAL(10, 7) COMMENT '入库经度',
    
    -- 检验信息
    package_intact BOOLEAN DEFAULT TRUE COMMENT '包装完整性',
    quality_check BOOLEAN DEFAULT TRUE COMMENT '质量检查通过',
    temperature_check DECIMAL(5, 2) COMMENT '到货时温度',
    inspection_notes TEXT COMMENT '检验备注',
    
    -- 货架环境
    shelf_temperature DECIMAL(5, 2) COMMENT '货架温度',
    shelf_humidity DECIMAL(5, 2) COMMENT '货架湿度',
    storage_condition VARCHAR(50) COMMENT '存储条件',
    
    -- 上架信息
    shelving_time DATETIME COMMENT '上架时间',
    shelf_location VARCHAR(100) COMMENT '货架位置',
    display_price DECIMAL(10, 2) COMMENT '零售价格',
    
    -- 区块链信息
    receipt_tx_hash VARCHAR(100) COMMENT '入库上链交易哈希',
    receipt_block_number INT COMMENT '入库区块号',
    
    -- 状态
    status VARCHAR(20) DEFAULT 'pending' COMMENT 'pending, confirmed, on_sale',
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_batch (batch_no),
    INDEX idx_retailer (retailer_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='零售入库记录';

-- ============================================
-- 9. 销售统计表 (sales_statistics)
-- ============================================
CREATE TABLE IF NOT EXISTS sales_statistics (
    stat_id INT PRIMARY KEY AUTO_INCREMENT,
    batch_no VARCHAR(50) NOT NULL,
    product_type VARCHAR(20) NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    retailer_id INT NOT NULL,
    
    -- 销售数据
    sale_date DATE NOT NULL COMMENT '销售日期',
    sold_count INT DEFAULT 0 COMMENT '当日销售数量',
    sale_amount DECIMAL(10, 2) DEFAULT 0.00 COMMENT '当日销售金额',
    
    -- 统计时段
    stat_hour INT COMMENT '统计小时（0-23）',
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    UNIQUE KEY uk_batch_date_hour (batch_no, sale_date, stat_hour),
    INDEX idx_date (sale_date),
    INDEX idx_retailer (retailer_id),
    INDEX idx_product_type (product_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='销售统计';

-- ============================================
-- 10. 购买记录表 (purchase_records)
-- 存储消费者购买凭证和区块链哈希
-- ============================================
CREATE TABLE IF NOT EXISTS purchase_records (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '购买记录ID',
    batch_no VARCHAR(50) NOT NULL COMMENT '关联批次号',
    consumer_id INT NOT NULL COMMENT '消费者ID',
    product_name VARCHAR(100) NOT NULL COMMENT '产品名称',
    quantity INT NOT NULL COMMENT '购买数量',
    unit_price DECIMAL(10,2) DEFAULT 0.00 COMMENT '单价',
    total_price DECIMAL(10,2) DEFAULT 0.00 COMMENT '总价',
    tx_hash VARCHAR(66) NOT NULL COMMENT '区块链交易哈希（模拟）',
    blockchain_status ENUM('pending', 'confirmed', 'failed') DEFAULT 'confirmed' COMMENT '区块链状态',
    purchase_data TEXT COMMENT '购买数据JSON（用于验证）',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '购买时间',
    FOREIGN KEY (consumer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_batch_no (batch_no),
    INDEX idx_consumer_id (consumer_id),
    INDEX idx_tx_hash (tx_hash),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='购买记录表';

-- ============================================
-- 插入初始数据 - 用户账户
-- ============================================

-- 插入管理员账户
INSERT INTO users (username, password, real_name, role, wallet_address, phone, email, company_name) VALUES
('admin', 'admin123', '系统管理员', 'admin', '0x0000000000000000000000000000000000000001', '13800138000', 'admin@food.com', '系统管理中心');

-- 插入生产商账户
INSERT INTO users (username, password, real_name, role, wallet_address, phone, email, company_name, total_points) VALUES
('producer01', 'prod123', '张三', 'producer', '0x1111111111111111111111111111111111111111', '13800138001', 'producer@food.com', '阳光烘焙坊', 10),
('producer02', 'prod123', '李明', 'producer', '0x1111111111111111111111111111111111111112', '13800138011', 'producer2@food.com', '麦香面包屋', 5);

-- 插入物流商账户
INSERT INTO users (username, password, real_name, role, wallet_address, phone, email, company_name, total_points) VALUES
('logistics01', 'logi123', '李四', 'logistics', '0x2222222222222222222222222222222222222222', '13800138002', 'logistics@food.com', '快速物流公司', 5),
('logistics02', 'logi123', '王刚', 'logistics', '0x2222222222222222222222222222222222222223', '13800138012', 'logistics2@food.com', '顺达配送中心', 3);

-- 插入零售商账户
INSERT INTO users (username, password, real_name, role, wallet_address, phone, email, company_name, total_points) VALUES
('retailer01', 'retail123', '王五', 'retailer', '0x3333333333333333333333333333333333333333', '13800138003', 'retailer@food.com', '美好超市', 8),
('retailer02', 'retail123', '陈华', 'retailer', '0x3333333333333333333333333333333333333334', '13800138013', 'retailer2@food.com', '便利生活店', 6);

-- 插入消费者账户
INSERT INTO users (username, password, real_name, role, wallet_address, phone, email, company_name, total_points) VALUES
('consumer01', 'consumer123', '赵六', 'consumer', '0x4444444444444444444444444444444444444444', '13800138004', 'consumer@food.com', NULL, 0),
('consumer02', 'consumer123', '钱七', 'consumer', '0x4444444444444444444444444444444444444445', '13800138014', 'consumer2@food.com', NULL, 0);

-- ============================================
-- 插入示例批次数据
-- ============================================
INSERT INTO batches (batch_no, product_name, product_type, producer_id, production_date, expiry_date, quantity, qr_code_url, status) VALUES
('BREAD20260301001', '全麦面包', 'BREAD', 2, '2026-03-01', '2026-03-08', 100, 'http://localhost:3000/qr/BREAD20260301001', 'on_sale'),
('CAKE20260302001', '草莓蛋糕', 'CAKE', 2, '2026-03-02', '2026-03-05', 50, 'http://localhost:3000/qr/CAKE20260302001', 'in_transit'),
('COOKIE20260303001', '巧克力饼干', 'COOKIE', 3, '2026-03-03', '2026-04-03', 200, 'http://localhost:3000/qr/COOKIE20260303001', 'producing');

-- ============================================
-- 插入示例溯源记录
-- ============================================

-- 全麦面包的完整溯源记录
INSERT INTO trace_records (batch_no, stage, uploader_id, data_content, data_hash, blockchain_status, location, temperature, humidity, remarks) VALUES
('BREAD20260301001', 'production', 2, 
 '{"flour_batch":"F20260225","yeast_batch":"Y20260220","baking_temp":180,"baking_time":25,"quality_check":"合格","inspector":"质检员A"}', 
 'a1b2c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890', 'confirmed', '阳光烘焙坊-生产车间A', 25.5, 60.0, '首批全麦面包生产完成'),

('BREAD20260301001', 'logistics', 4, 
 '{"vehicle_no":"京A12345","driver":"李四","departure":"2026-03-01 14:00","arrival":"2026-03-01 16:30","transport_temp":18,"transport_humidity":55}', 
 'b2c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890ab', 'confirmed', '配送中心-物流仓库', 18.0, 55.0, '冷链运输，温度稳定'),

('BREAD20260301001', 'retail', 6, 
 '{"receipt_time":"2026-03-01 17:00","shelf_location":"A区3号货架","price":12.8,"storage_condition":"常温","expiry_display":"2026-03-08"}', 
 'c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890abcd', 'confirmed', '美好超市-烘焙区', 22.0, 50.0, '商品已上架销售');

-- 草莓蛋糕的溯源记录
INSERT INTO trace_records (batch_no, stage, uploader_id, data_content, data_hash, blockchain_status, location, temperature, humidity, remarks) VALUES
('CAKE20260302001', 'production', 2, 
 '{"cream_batch":"C20260301","strawberry_batch":"S20260228","decoration_time":45,"refrigeration_temp":4,"quality_check":"合格"}', 
 'd4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890abcde5', 'confirmed', '阳光烘焙坊-蛋糕间', 4.0, 70.0, '草莓蛋糕制作完成'),

('CAKE20260302001', 'logistics', 4, 
 '{"vehicle_no":"京B54321","driver":"李四","departure":"2026-03-02 10:00","transport_temp":4,"cold_chain":"是"}', 
 'e5f67890abcdef1234567890abcdef1234567890abcdef1234567890abcdef67', 'confirmed', '冷链配送车', 4.0, 65.0, '冷链配送中');

-- ============================================
-- 插入示例积分记录
-- ============================================
INSERT INTO points_log (user_id, batch_no, points_change, reason, operation_type) VALUES
(2, 'BREAD20260301001', 3, '成功上传生产数据并通过验证', 'upload'),
(4, 'BREAD20260301001', 2, '成功上传物流数据并通过验证', 'upload'),
(6, 'BREAD20260301001', 2, '成功上传零售数据并通过验证', 'upload'),
(2, 'CAKE20260302001', 3, '成功上传生产数据', 'upload'),
(4, 'CAKE20260302001', 2, '成功上传物流数据', 'upload');

-- ============================================
-- 插入示例区块链交易记录
-- ============================================
INSERT INTO blockchain_transactions (batch_no, tx_hash, block_number, from_address, to_address, gas_used, status, confirmed_at) VALUES
('BREAD20260301001', '0xabc123def456789012345678901234567890123456789012345678901234abcd', 100, '0x1111111111111111111111111111111111111111', '0x5555555555555555555555555555555555555555', 85000, 'success', NOW()),
('BREAD20260301001', '0xbcd234ef5678901234567890123456789012345678901234567890123456bcde', 101, '0x2222222222222222222222222222222222222222', '0x5555555555555555555555555555555555555555', 72000, 'success', NOW()),
('CAKE20260302001', '0xcde345f67890123456789012345678901234567890123456789012345678cdef', 105, '0x1111111111111111111111111111111111111111', '0x5555555555555555555555555555555555555555', 85000, 'success', NOW());

-- ============================================
-- 插入示例购买记录
-- ============================================
INSERT INTO purchase_records (batch_no, consumer_id, product_name, quantity, unit_price, total_price, tx_hash, blockchain_status, purchase_data) VALUES
('BREAD20260301001', 8, '全麦面包', 2, 12.80, 25.60, '0xpurchase123456789abcdef0123456789abcdef0123456789abcdef012345', 'confirmed', '{"purchase_time":"2026-03-05 10:30","payment_method":"微信支付"}');

-- ============================================
-- 创建视图：完整溯源信息视图
-- ============================================
CREATE OR REPLACE VIEW v_full_trace AS
SELECT 
    b.batch_no,
    b.product_name,
    b.product_type,
    b.production_date,
    b.expiry_date,
    b.quantity,
    b.status AS batch_status,
    u_producer.real_name AS producer_name,
    u_producer.company_name AS producer_company,
    tr.record_id,
    tr.stage,
    tr.data_content,
    tr.data_hash,
    tr.blockchain_tx,
    tr.blockchain_status,
    tr.location,
    tr.temperature,
    tr.humidity,
    tr.verification_result,
    u_uploader.real_name AS uploader_name,
    u_uploader.company_name AS uploader_company,
    tr.created_at AS record_time
FROM batches b
LEFT JOIN users u_producer ON b.producer_id = u_producer.user_id
LEFT JOIN trace_records tr ON b.batch_no = tr.batch_no
LEFT JOIN users u_uploader ON tr.uploader_id = u_uploader.user_id
ORDER BY b.batch_no, tr.created_at;

-- ============================================
-- 创建存储过程：更新用户积分
-- ============================================
DELIMITER //

CREATE PROCEDURE IF NOT EXISTS update_user_points(
    IN p_user_id INT,
    IN p_batch_no VARCHAR(50),
    IN p_points INT,
    IN p_reason VARCHAR(255),
    IN p_operation_type VARCHAR(20)
)
BEGIN
    -- 更新用户总积分
    UPDATE users 
    SET total_points = total_points + p_points 
    WHERE user_id = p_user_id;
    
    -- 插入积分日志
    INSERT INTO points_log (user_id, batch_no, points_change, reason, operation_type)
    VALUES (p_user_id, p_batch_no, p_points, p_reason, p_operation_type);
END //

DELIMITER ;

-- ============================================
-- 数据库初始化完成
-- ============================================
SELECT '========================================' AS '';
SELECT '数据库安装完成！' AS 'Status';
SELECT '========================================' AS '';
SELECT '数据库名: food_traceability' AS 'Info';
SELECT CONCAT('用户总数: ', COUNT(*)) AS 'Info' FROM users;
SELECT CONCAT('批次总数: ', COUNT(*)) AS 'Info' FROM batches;
SELECT CONCAT('溯源记录: ', COUNT(*)) AS 'Info' FROM trace_records;
SELECT '========================================' AS '';
SELECT '测试账户信息:' AS '';
SELECT '管理员: admin / admin123' AS 'Account';
SELECT '生产商: producer01 / prod123' AS 'Account';
SELECT '物流商: logistics01 / logi123' AS 'Account';
SELECT '零售商: retailer01 / retail123' AS 'Account';
SELECT '消费者: consumer01 / consumer123' AS 'Account';
SELECT '========================================' AS '';
