-- ============================================
-- 创建购买记录表
-- 存储消费者购买凭证和区块链哈希
-- ============================================

USE food_traceability;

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

SELECT '✅ purchase_records 表创建成功' AS message;
