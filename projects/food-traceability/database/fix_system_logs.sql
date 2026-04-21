-- ========================================
-- 修复系统日志表
-- ========================================

-- 步骤1：删除旧表（如果存在）
DROP TABLE IF EXISTS system_logs;

-- 步骤2：创建新表
CREATE TABLE system_logs (
    log_id INT PRIMARY KEY AUTO_INCREMENT COMMENT '日志ID',
    log_type VARCHAR(50) NOT NULL COMMENT '日志类型: user_action, data_upload, points_change, system_event',
    user_id INT COMMENT '操作用户ID',
    user_name VARCHAR(100) COMMENT '操作用户名',
    action VARCHAR(200) NOT NULL COMMENT '操作描述',
    details TEXT COMMENT '详细信息',
    ip_address VARCHAR(50) COMMENT 'IP地址',
    user_agent TEXT COMMENT '浏览器信息',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_log_type (log_type),
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统日志表';

-- 步骤3：验证表结构
DESCRIBE system_logs;

-- 步骤4：插入测试数据（可选）
INSERT INTO system_logs (log_type, user_id, user_name, action, details, ip_address) 
VALUES ('system_event', NULL, '系统', '系统日志表创建成功', '表结构已修复', '127.0.0.1');

-- 步骤5：查询验证
SELECT * FROM system_logs;
