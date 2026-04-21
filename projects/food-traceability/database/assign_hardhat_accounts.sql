-- ============================================
-- 为不同角色分配Hardhat本地账户地址
-- Hardhat默认提供20个测试账户，我们分配前5个给主要角色
-- ============================================

USE food_traceability;

-- 更新管理员账户（账户0）
UPDATE users 
SET wallet_address = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'
WHERE role = 'admin' 
LIMIT 1;

-- 更新生产商账户（账户1）
UPDATE users 
SET wallet_address = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
WHERE role = 'producer' 
LIMIT 1;

-- 更新物流商账户（账户2）
UPDATE users 
SET wallet_address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC'
WHERE role = 'logistics' 
LIMIT 1;

-- 更新零售商账户（账户3）
UPDATE users 
SET wallet_address = '0x90F79bf6EB2c4f870365E785982E1f101E93b906'
WHERE role = 'retailer' 
LIMIT 1;

-- 更新消费者账户（账户4）
UPDATE users 
SET wallet_address = '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65'
WHERE role = 'consumer' 
LIMIT 1;

-- 验证更新结果
SELECT 
    user_id,
    username,
    real_name,
    role,
    wallet_address,
    '✅' as status
FROM users 
WHERE wallet_address IS NOT NULL
ORDER BY user_id;

SELECT '✅ Hardhat账户地址已分配' AS message;
SELECT '注意：这些是Hardhat本地测试账户，私钥也是公开的' AS note;
