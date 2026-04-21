-- ============================================
-- 基于区块链的烘焙食品安全轻溯源系统
-- 数据库设计脚本
-- ============================================

-- 创建数据库
CREATE DATABASE IF NOT EXISTS food_traceability DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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
    status ENUM('producing', 'in_transit', 'on_sale', 'sold_out', 'recalled') DEFAULT 'producing' COMMENT '批次状态',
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
    stage ENUM('production', 'logistics', 'retail') NOT NULL COMMENT '环节阶段',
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
-- 插入初始数据
-- ============================================

-- 插入管理员账户
INSERT INTO users (username, password, real_name, role, wallet_address, phone, email, company_name) VALUES
('admin', 'admin123', '系统管理员', 'admin', '0x0000000000000000000000000000000000000001', '13800138000', 'admin@food.com', '系统管理中心');

-- 插入测试用户
INSERT INTO users (username, password, real_name, role, wallet_address, phone, email, company_name, total_points) VALUES
('producer01', 'prod123', '张三', 'producer', '0x1111111111111111111111111111111111111111', '13800138001', 'producer@food.com', '阳光烘焙坊', 10),
('logistics01', 'logi123', '李四', 'logistics', '0x2222222222222222222222222222222222222222', '13800138002', 'logistics@food.com', '快速物流公司', 5),
('retailer01', 'retail123', '王五', 'retailer', '0x3333333333333333333333333333333333333333', '13800138003', 'retailer@food.com', '美好超市', 8),
('consumer01', 'consumer123', '赵六', 'consumer', '0x4444444444444444444444444444444444444444', '13800138004', 'consumer@food.com', NULL, 0);

-- 插入示例批次
INSERT INTO batches (batch_no, product_name, product_type, producer_id, production_date, expiry_date, quantity, qr_code_url, status) VALUES
('BREAD20251028001', '全麦面包', '面包', 2, '2025-10-28', '2025-11-04', 100, 'http://localhost:3000/qr/BREAD20251028001', 'producing');

-- 插入示例溯源记录
INSERT INTO trace_records (batch_no, stage, uploader_id, data_content, data_hash, blockchain_status, location, temperature, humidity, remarks) VALUES
('BREAD20251028001', 'production', 2, '{"flour_batch":"F20251022","baking_temp":180,"baking_time":20,"quality_check":"合格"}', 
 'ab43d5f2e1234567890abcdef1234567890abcdef1234567890abcdef123456', 'pending', '生产车间A', 25.5, 60.0, '首次生产记录');

-- 插入示例积分记录
INSERT INTO points_log (user_id, batch_no, points_change, reason, operation_type) VALUES
(2, 'BREAD20251028001', 1, '成功上传生产数据', 'upload');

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

CREATE PROCEDURE update_user_points(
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
