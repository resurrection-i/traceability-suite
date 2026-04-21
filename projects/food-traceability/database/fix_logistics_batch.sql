-- ============================================
-- 修复物流商页面批次显示问题
-- ============================================

USE food_traceability;

-- 1. 查看巧克力蛋糕批次的当前状态
SELECT 
    batch_no,
    product_name,
    status,
    quantity,
    production_date,
    created_at
FROM batches 
WHERE batch_no = 'CAKE20260126708';

-- 2. 如果批次状态不是 completed 或 in_transit，更新为 completed
-- 这样物流商就能在运输管理页面看到它
UPDATE batches 
SET status = 'completed'
WHERE batch_no = 'CAKE20260126708' 
AND status NOT IN ('completed', 'in_transit', 'on_sale', 'sold_out');

-- 3. 验证更新结果
SELECT 
    batch_no,
    product_name,
    status,
    quantity
FROM batches 
WHERE batch_no = 'CAKE20260126708';

-- 4. 查看所有可供物流商接单的批次（completed 或 in_transit）
SELECT 
    batch_no,
    product_name,
    status,
    quantity,
    DATE_FORMAT(production_date, '%Y-%m-%d') as production_date
FROM batches 
WHERE status IN ('completed', 'in_transit')
ORDER BY created_at DESC;

SELECT '✅ 批次状态已修复，物流商现在应该能看到该批次了' AS message;
