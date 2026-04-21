-- ============================================
-- 删除指定批次记录
-- ============================================

USE food_traceability;

-- 删除批次相关的所有数据
-- 1. 删除溯源记录
DELETE FROM trace_records WHERE batch_no IN ('BREAD20260126792', 'BREAD20260126186');

-- 2. 删除购买记录（如果有）
DELETE FROM purchase_records WHERE batch_no IN ('BREAD20260126792', 'BREAD20260126186');

-- 3. 删除批次记录
DELETE FROM batches WHERE batch_no IN ('BREAD20260126792', 'BREAD20260126186');

-- 验证删除结果
SELECT '✅ 批次记录已删除' AS message;
SELECT COUNT(*) AS remaining_batches FROM batches;
