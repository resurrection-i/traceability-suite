-- ============================================
-- 使用正确的数据库
-- ============================================
USE food_traceability;

-- ============================================
-- 物流运输跟踪表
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
-- 零售入库记录表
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
-- 销售统计表（实时销售数据）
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
-- 显示创建结果
-- ============================================
SELECT 'logistics_tracking 表创建成功' AS result;
SELECT 'retail_receipt 表创建成功' AS result;
SELECT 'sales_statistics 表创建成功' AS result;
