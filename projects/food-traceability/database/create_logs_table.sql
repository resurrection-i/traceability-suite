-- 创建系统日志表
CREATE TABLE IF NOT EXISTS system_logs (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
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
