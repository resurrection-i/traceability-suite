-- ============================================
-- 更新 batches 表的 status 枚举
-- 添加 arrived 状态
-- ============================================
USE food_traceability;

-- 修改 status 字段，添加 arrived 状态
ALTER TABLE batches 
MODIFY COLUMN status ENUM(
    'producing',
    'in_transit',
    'arrived',
    'on_sale',
    'sold_out',
    'recalled',
    'completed'
) DEFAULT 'producing';

-- 显示结果
SELECT '✓ batches.status 字段更新成功' AS result;
SHOW COLUMNS FROM batches LIKE 'status';
