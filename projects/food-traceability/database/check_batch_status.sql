-- ============================================
-- 检查批次状态
-- ============================================

USE food_traceability;

-- 查看巧克力蛋糕批次的状态
SELECT 
    batch_no,
    product_name,
    status,
    quantity,
    production_date,
    created_at,
    updated_at
FROM batches 
WHERE batch_no LIKE 'CAKE%'
ORDER BY created_at DESC;

-- 查看所有批次的状态分布
SELECT 
    status,
    COUNT(*) as count,
    GROUP_CONCAT(batch_no SEPARATOR ', ') as batch_numbers
FROM batches
GROUP BY status;
