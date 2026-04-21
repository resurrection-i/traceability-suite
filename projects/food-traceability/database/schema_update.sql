-- ============================================
-- 数据库扩展脚本 - 智能温控和安全监控
-- 在原有数据库基础上添加新功能表
-- ============================================

USE food_traceability;

-- ============================================
-- 7. 环境监控记录表 (environment_monitoring)
-- 记录环境温湿度等监控数据
-- ============================================
CREATE TABLE IF NOT EXISTS environment_monitoring (
    monitor_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '监控ID',
    batch_no VARCHAR(50) COMMENT '关联批次号',
    record_id INT COMMENT '关联溯源记录ID',
    monitor_type ENUM('outdoor', 'indoor', 'device') NOT NULL COMMENT '监控类型',
    location VARCHAR(100) COMMENT '监控位置',
    zone VARCHAR(50) COMMENT '车间区域',
    temperature DECIMAL(5,2) COMMENT '温度（℃）',
    humidity DECIMAL(5,2) COMMENT '湿度（%）',
    pressure DECIMAL(6,2) COMMENT '气压（hPa）',
    device_type VARCHAR(50) COMMENT '设备类型',
    device_id VARCHAR(100) COMMENT '设备ID',
    sensor_id VARCHAR(100) COMMENT '传感器ID',
    status ENUM('normal', 'warning', 'danger') DEFAULT 'normal' COMMENT '状态',
    data_source ENUM('api', 'sensor', 'manual', 'simulated') DEFAULT 'simulated' COMMENT '数据来源',
    raw_data TEXT COMMENT '原始数据（JSON）',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '记录时间',
    INDEX idx_batch_no (batch_no),
    INDEX idx_record_id (record_id),
    INDEX idx_monitor_type (monitor_type),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='环境监控记录表';

-- ============================================
-- 8. 安全预警记录表 (safety_alerts)
-- 记录安全检查和预警信息
-- ============================================
CREATE TABLE IF NOT EXISTS safety_alerts (
    alert_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '预警ID',
    batch_no VARCHAR(50) NOT NULL COMMENT '批次号',
    record_id INT COMMENT '关联溯源记录ID',
    alert_type ENUM('temperature', 'humidity', 'time', 'quality', 'other') NOT NULL COMMENT '预警类型',
    alert_level ENUM('info', 'warning', 'danger', 'critical') NOT NULL COMMENT '预警级别',
    alert_message TEXT NOT NULL COMMENT '预警信息',
    current_value VARCHAR(100) COMMENT '当前值',
    threshold_value VARCHAR(100) COMMENT '阈值',
    recommendation TEXT COMMENT '处理建议',
    is_handled BOOLEAN DEFAULT FALSE COMMENT '是否已处理',
    handled_by INT COMMENT '处理人ID',
    handled_at TIMESTAMP NULL COMMENT '处理时间',
    handler_note TEXT COMMENT '处理说明',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (handled_by) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_batch_no (batch_no),
    INDEX idx_alert_level (alert_level),
    INDEX idx_is_handled (is_handled),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='安全预警记录表';

-- ============================================
-- 9. 营养成分表 (nutrition_info)
-- 记录产品营养成分信息
-- ============================================
CREATE TABLE IF NOT EXISTS nutrition_info (
    nutrition_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '营养ID',
    batch_no VARCHAR(50) NOT NULL COMMENT '批次号',
    product_type VARCHAR(50) NOT NULL COMMENT '产品类型',
    serving_size VARCHAR(20) DEFAULT '100g' COMMENT '份量',
    calories INT COMMENT '热量（kcal/100g）',
    protein DECIMAL(5,2) COMMENT '蛋白质（g/100g）',
    carbs DECIMAL(5,2) COMMENT '碳水化合物（g/100g）',
    fat DECIMAL(5,2) COMMENT '脂肪（g/100g）',
    fiber DECIMAL(5,2) COMMENT '膳食纤维（g/100g）',
    sodium INT COMMENT '钠（mg/100g）',
    sugar DECIMAL(5,2) COMMENT '糖（g/100g）',
    allergens TEXT COMMENT '过敏原列表（JSON）',
    ingredients TEXT COMMENT '原料列表（JSON）',
    health_score INT COMMENT '健康评分（0-100）',
    health_rating VARCHAR(10) COMMENT '健康等级（A/B/C/D）',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_batch_no (batch_no),
    INDEX idx_product_type (product_type),
    INDEX idx_health_rating (health_rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='营养成分表';

-- ============================================
-- 10. 保质期管理表 (shelf_life_management)
-- 记录产品保质期计算和管理信息
-- ============================================
CREATE TABLE IF NOT EXISTS shelf_life_management (
    shelf_life_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '保质期ID',
    batch_no VARCHAR(50) NOT NULL COMMENT '批次号',
    product_type VARCHAR(50) NOT NULL COMMENT '产品类型',
    base_shelf_life INT NOT NULL COMMENT '基础保质期（天）',
    calculated_shelf_life INT NOT NULL COMMENT '计算保质期（天）',
    adjustment_factor DECIMAL(3,2) COMMENT '调整系数',
    storage_temp DECIMAL(5,2) COMMENT '储存温度（℃）',
    storage_humidity DECIMAL(5,2) COMMENT '储存湿度（%）',
    optimal_temp DECIMAL(5,2) COMMENT '最佳温度（℃）',
    optimal_humidity DECIMAL(5,2) COMMENT '最佳湿度（%）',
    production_date DATE NOT NULL COMMENT '生产日期',
    best_before_date DATE NOT NULL COMMENT '最佳食用日期',
    expiry_date DATE NOT NULL COMMENT '过期日期',
    storage_advice TEXT COMMENT '储存建议',
    is_expired BOOLEAN DEFAULT FALSE COMMENT '是否已过期',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_batch_no (batch_no),
    INDEX idx_expiry_date (expiry_date),
    INDEX idx_is_expired (is_expired)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='保质期管理表';

-- ============================================
-- 11. 安全检查记录表 (safety_check_records)
-- 记录HACCP关键控制点检查
-- ============================================
CREATE TABLE IF NOT EXISTS safety_check_records (
    check_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '检查ID',
    batch_no VARCHAR(50) NOT NULL COMMENT '批次号',
    record_id INT COMMENT '关联溯源记录ID',
    check_type VARCHAR(50) NOT NULL COMMENT '检查类型',
    ccp_point VARCHAR(50) COMMENT 'CCP控制点',
    check_item VARCHAR(100) NOT NULL COMMENT '检查项目',
    check_result ENUM('pass', 'warning', 'fail') NOT NULL COMMENT '检查结果',
    check_value VARCHAR(100) COMMENT '检查值',
    standard_value VARCHAR(100) COMMENT '标准值',
    deviation VARCHAR(100) COMMENT '偏差',
    check_score INT COMMENT '检查得分',
    checker_id INT COMMENT '检查人ID',
    check_note TEXT COMMENT '检查备注',
    corrective_action TEXT COMMENT '纠正措施',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '检查时间',
    FOREIGN KEY (checker_id) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_batch_no (batch_no),
    INDEX idx_check_result (check_result),
    INDEX idx_ccp_point (ccp_point),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='安全检查记录表';

-- ============================================
-- 12. 质量报告表 (quality_reports)
-- 记录批次质量和安全综合报告
-- ============================================
CREATE TABLE IF NOT EXISTS quality_reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '报告ID',
    batch_no VARCHAR(50) NOT NULL UNIQUE COMMENT '批次号',
    product_name VARCHAR(100) NOT NULL COMMENT '产品名称',
    product_type VARCHAR(50) NOT NULL COMMENT '产品类型',
    overall_safety ENUM('excellent', 'good', 'warning', 'danger') NOT NULL COMMENT '总体安全等级',
    safety_score INT NOT NULL COMMENT '安全评分（0-100）',
    quality_grade VARCHAR(10) COMMENT '质量等级',
    total_checks INT DEFAULT 0 COMMENT '总检查项',
    passed_checks INT DEFAULT 0 COMMENT '通过项',
    failed_checks INT DEFAULT 0 COMMENT '失败项',
    alert_count INT DEFAULT 0 COMMENT '预警次数',
    ccp_compliance BOOLEAN DEFAULT TRUE COMMENT 'CCP合规性',
    temperature_compliance BOOLEAN DEFAULT TRUE COMMENT '温度合规性',
    humidity_compliance BOOLEAN DEFAULT TRUE COMMENT '湿度合规性',
    report_data TEXT COMMENT '报告详细数据（JSON）',
    recommendations TEXT COMMENT '改进建议',
    generated_by INT COMMENT '生成人ID',
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '生成时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (generated_by) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_batch_no (batch_no),
    INDEX idx_overall_safety (overall_safety),
    INDEX idx_safety_score (safety_score),
    INDEX idx_generated_at (generated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='质量报告表';

-- ============================================
-- 创建视图：完整监控信息视图
-- ============================================
CREATE OR REPLACE VIEW v_full_monitoring AS
SELECT 
    b.batch_no,
    b.product_name,
    b.product_type,
    b.status AS batch_status,
    em.monitor_id,
    em.monitor_type,
    em.temperature,
    em.humidity,
    em.status AS monitor_status,
    em.created_at AS monitor_time,
    sa.alert_id,
    sa.alert_type,
    sa.alert_level,
    sa.alert_message,
    sa.is_handled,
    qr.overall_safety,
    qr.safety_score
FROM batches b
LEFT JOIN environment_monitoring em ON b.batch_no = em.batch_no
LEFT JOIN safety_alerts sa ON b.batch_no = sa.batch_no
LEFT JOIN quality_reports qr ON b.batch_no = qr.batch_no
ORDER BY b.batch_no, em.created_at DESC;

-- ============================================
-- 创建存储过程：生成质量报告
-- ============================================
DELIMITER //

CREATE PROCEDURE generate_quality_report(
    IN p_batch_no VARCHAR(50)
)
BEGIN
    DECLARE v_total_checks INT DEFAULT 0;
    DECLARE v_passed_checks INT DEFAULT 0;
    DECLARE v_failed_checks INT DEFAULT 0;
    DECLARE v_alert_count INT DEFAULT 0;
    DECLARE v_safety_score INT DEFAULT 100;
    DECLARE v_overall_safety VARCHAR(20) DEFAULT 'excellent';
    
    -- 统计检查记录
    SELECT COUNT(*) INTO v_total_checks
    FROM safety_check_records
    WHERE batch_no = p_batch_no;
    
    SELECT COUNT(*) INTO v_passed_checks
    FROM safety_check_records
    WHERE batch_no = p_batch_no AND check_result = 'pass';
    
    SELECT COUNT(*) INTO v_failed_checks
    FROM safety_check_records
    WHERE batch_no = p_batch_no AND check_result = 'fail';
    
    -- 统计预警次数
    SELECT COUNT(*) INTO v_alert_count
    FROM safety_alerts
    WHERE batch_no = p_batch_no;
    
    -- 计算安全评分
    SET v_safety_score = 100 - (v_failed_checks * 20) - (v_alert_count * 5);
    SET v_safety_score = GREATEST(0, v_safety_score);
    
    -- 确定安全等级
    IF v_safety_score >= 90 THEN
        SET v_overall_safety = 'excellent';
    ELSEIF v_safety_score >= 70 THEN
        SET v_overall_safety = 'good';
    ELSEIF v_safety_score >= 50 THEN
        SET v_overall_safety = 'warning';
    ELSE
        SET v_overall_safety = 'danger';
    END IF;
    
    -- 插入或更新报告
    INSERT INTO quality_reports (
        batch_no, 
        product_name, 
        product_type,
        overall_safety,
        safety_score,
        total_checks,
        passed_checks,
        failed_checks,
        alert_count
    )
    SELECT 
        b.batch_no,
        b.product_name,
        b.product_type,
        v_overall_safety,
        v_safety_score,
        v_total_checks,
        v_passed_checks,
        v_failed_checks,
        v_alert_count
    FROM batches b
    WHERE b.batch_no = p_batch_no
    ON DUPLICATE KEY UPDATE
        overall_safety = v_overall_safety,
        safety_score = v_safety_score,
        total_checks = v_total_checks,
        passed_checks = v_passed_checks,
        failed_checks = v_failed_checks,
        alert_count = v_alert_count,
        updated_at = CURRENT_TIMESTAMP;
END //

DELIMITER ;

-- ============================================
-- 创建触发器：自动记录环境监控
-- ============================================
DELIMITER //

CREATE TRIGGER after_trace_record_insert
AFTER INSERT ON trace_records
FOR EACH ROW
BEGIN
    -- 自动创建环境监控记录
    IF NEW.temperature IS NOT NULL OR NEW.humidity IS NOT NULL THEN
        INSERT INTO environment_monitoring (
            batch_no,
            record_id,
            monitor_type,
            location,
            temperature,
            humidity,
            status,
            data_source
        ) VALUES (
            NEW.batch_no,
            NEW.record_id,
            'indoor',
            NEW.location,
            NEW.temperature,
            NEW.humidity,
            'normal',
            'manual'
        );
    END IF;
END //

DELIMITER ;

-- ============================================
-- 插入示例数据
-- ============================================

-- 插入环境监控示例
INSERT INTO environment_monitoring (batch_no, monitor_type, location, zone, temperature, humidity, status, data_source) VALUES
('BREAD20251028001', 'indoor', '生产车间A', 'production', 25.5, 60.0, 'normal', 'simulated'),
('BREAD20251028001', 'device', '烤箱1号', 'baking', 190.0, NULL, 'normal', 'sensor');

-- 插入营养成分示例
INSERT INTO nutrition_info (batch_no, product_type, calories, protein, carbs, fat, fiber, sodium, allergens, health_score, health_rating) VALUES
('BREAD20251028001', 'BREAD', 245, 8.5, 42.3, 3.2, 2.8, 480, '["gluten","milk"]', 75, 'B');

-- ============================================
-- 数据库扩展完成
-- ============================================
