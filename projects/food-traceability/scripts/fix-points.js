/**
 * 修复积分 - 为已创建的批次补充积分
 */
require('dotenv').config();
const db = require('../src/config/database');

async function fixPoints() {
    try {
        console.log('\n========================================');
        console.log('修复积分记录');
        console.log('========================================\n');
        
        // 1. 获取所有批次
        const [batches] = await db.pool.execute(`
            SELECT batch_no, producer_id, product_name, created_at 
            FROM batches 
            ORDER BY created_at ASC
        `);
        
        console.log(`找到 ${batches.length} 个批次\n`);
        
        let addedPoints = 0;
        let skippedPoints = 0;
        
        for (const batch of batches) {
            try {
                // 检查是否已经有积分记录
                const [existing] = await db.pool.execute(`
                    SELECT * FROM points_log 
                    WHERE user_id = ? AND batch_no = ? AND operation_type = 'create_batch'
                `, [batch.producer_id, batch.batch_no]);
                
                if (existing.length > 0) {
                    console.log(`  ⊙ ${batch.batch_no} - 已有积分记录，跳过`);
                    skippedPoints++;
                    continue;
                }
                
                // 添加积分记录
                await db.pool.execute(`
                    INSERT INTO points_log 
                    (user_id, batch_no, points_change, reason, operation_type, created_at) 
                    VALUES (?, ?, 1, '创建批次', 'create_batch', ?)
                `, [batch.producer_id, batch.batch_no, batch.created_at]);
                
                // 更新用户总积分
                await db.pool.execute(`
                    UPDATE users 
                    SET total_points = total_points + 1 
                    WHERE user_id = ?
                `, [batch.producer_id]);
                
                console.log(`  ✓ ${batch.batch_no} - 用户 ${batch.producer_id} +1 积分`);
                addedPoints++;
                
            } catch (error) {
                console.error(`  ✗ ${batch.batch_no} - 失败: ${error.message}`);
            }
        }
        
        // 2. 获取所有溯源记录
        const [records] = await db.pool.execute(`
            SELECT record_id, batch_no, uploader_id, stage, created_at 
            FROM trace_records 
            ORDER BY created_at ASC
        `);
        
        console.log(`\n找到 ${records.length} 条溯源记录\n`);
        
        for (const record of records) {
            try {
                // 检查是否已经有积分记录
                const [existing] = await db.pool.execute(`
                    SELECT * FROM points_log 
                    WHERE user_id = ? AND batch_no = ? AND operation_type = 'upload' AND reason LIKE ?
                `, [record.uploader_id, record.batch_no, `%${record.stage}%`]);
                
                if (existing.length > 0) {
                    console.log(`  ⊙ 记录 ${record.record_id} - 已有积分记录，跳过`);
                    skippedPoints++;
                    continue;
                }
                
                // 添加积分记录
                await db.pool.execute(`
                    INSERT INTO points_log 
                    (user_id, batch_no, points_change, reason, operation_type, created_at) 
                    VALUES (?, ?, 1, ?, 'upload', ?)
                `, [record.uploader_id, record.batch_no, `上传${record.stage}数据`, record.created_at]);
                
                // 更新用户总积分
                await db.pool.execute(`
                    UPDATE users 
                    SET total_points = total_points + 1 
                    WHERE user_id = ?
                `, [record.uploader_id]);
                
                console.log(`  ✓ 记录 ${record.record_id} - 用户 ${record.uploader_id} +1 积分`);
                addedPoints++;
                
            } catch (error) {
                console.error(`  ✗ 记录 ${record.record_id} - 失败: ${error.message}`);
            }
        }
        
        console.log('\n========================================');
        console.log('积分修复完成');
        console.log('========================================');
        console.log(`新增积分: ${addedPoints} 条`);
        console.log(`跳过记录: ${skippedPoints} 条`);
        console.log('========================================\n');
        
        // 显示用户积分统计
        const [users] = await db.pool.execute(`
            SELECT user_id, username, real_name, role, total_points 
            FROM users 
            WHERE total_points > 0
            ORDER BY total_points DESC
        `);
        
        if (users.length > 0) {
            console.log('用户积分排行：');
            users.forEach((user, index) => {
                console.log(`  ${index + 1}. ${user.real_name}（${user.username}）- ${user.total_points} 积分`);
            });
            console.log('');
        }
        
        process.exit(0);
    } catch (error) {
        console.error('\n积分修复失败:', error);
        process.exit(1);
    }
}

fixPoints();
