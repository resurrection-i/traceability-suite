-- ============================================
-- 更新 trace_records 表的 stage 枚举
-- 添加新的物流和零售阶段
-- ============================================
USE food_traceability;

-- 修改 stage 字段，添加新的枚举值
ALTER TABLE trace_records 
MODIFY COLUMN stage ENUM(
    'production',
    'production_process',
    'quality_check',
    'logistics',
    'logistics_pickup',
    'logistics_transit',
    'retail',
    'retail_receipt',
    'on_sale'
) NOT NULL;

-- 显示结果
SELECT '✓ trace_records.stage 字段更新成功' AS result;
SHOW COLUMNS FROM trace_records LIKE 'stage';
