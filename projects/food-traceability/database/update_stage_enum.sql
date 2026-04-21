-- ============================================
-- 更新 trace_records 表的 stage 列
-- 添加 production_process 和 quality_check 阶段
-- ============================================

USE food_traceability;

-- 修改 stage 列，添加新的阶段类型
ALTER TABLE trace_records 
MODIFY COLUMN stage ENUM('production', 'production_process', 'quality_check', 'logistics', 'retail') NOT NULL COMMENT '环节阶段';

-- 验证修改结果
DESC trace_records;

SELECT '✅ stage 列已成功更新，现在支持以下阶段：' AS message;
SELECT 'production, production_process, quality_check, logistics, retail' AS supported_stages;
