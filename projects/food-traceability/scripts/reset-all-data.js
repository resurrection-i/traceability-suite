/**
 * 清空所有食品数据，保留用户账户
 * 从0开始重新测试
 */
const db = require('../src/config/database');

async function resetAllData() {
    try {
        console.log('========================================');
        console.log('🗑️  开始清空所有食品数据');
        console.log('========================================\n');
        
        // 步骤1：删除销售统计数据
        console.log('📊 步骤1: 清空销售统计数据...');
        const salesResult = await db.query('DELETE FROM sales_statistics');
        console.log(`✓ 已删除 ${salesResult.affectedRows || 0} 条销售记录\n`);
        
        // 步骤2：删除溯源记录
        console.log('📝 步骤2: 清空溯源记录...');
        const traceResult = await db.query('DELETE FROM trace_records');
        console.log(`✓ 已删除 ${traceResult.affectedRows || 0} 条溯源记录\n`);
        
        // 步骤3：删除批次数据
        console.log('📦 步骤3: 清空批次数据...');
        const batchResult = await db.query('DELETE FROM batches');
        console.log(`✓ 已删除 ${batchResult.affectedRows || 0} 个批次\n`);
        
        // 步骤4：清理上传的文件（可选，这里只提示）
        console.log('📁 步骤4: 上传文件清理...');
        console.log('⚠️  注意：uploads文件夹需要手动清理（如需要）\n');
        
        // 步骤5：验证清理结果
        console.log('🔍 步骤5: 验证清理结果...\n');
        
        const batchCount = await db.query('SELECT COUNT(*) as count FROM batches');
        const traceCount = await db.query('SELECT COUNT(*) as count FROM trace_records');
        const salesCount = await db.query('SELECT COUNT(*) as count FROM sales_statistics');
        const userCount = await db.query('SELECT COUNT(*) as count FROM users');
        
        console.log('数据库状态:');
        console.log(`  ✓ 批次: ${batchCount[0].count} 条`);
        console.log(`  ✓ 溯源记录: ${traceCount[0].count} 条`);
        console.log(`  ✓ 销售统计: ${salesCount[0].count} 条`);
        console.log(`  ✓ 用户账户: ${userCount[0].count} 条 (已保留)`);
        
        console.log('\n========================================');
        console.log('✅ 数据清理完成！');
        console.log('========================================');
        console.log('\n下一步:');
        console.log('  1. 重启Hardhat节点 (区块链数据会自动清空)');
        console.log('     - 关闭当前hardhat节点 (Ctrl+C)');
        console.log('     - 运行: npm run hardhat:node');
        console.log('  2. 重新部署智能合约');
        console.log('     - 运行: npm run hardhat:deploy');
        console.log('  3. 重启后端服务');
        console.log('     - 运行: npm run dev');
        console.log('  4. 开始全新测试\n');
        
    } catch (error) {
        console.error('\n❌ 清理失败:', error);
    } finally {
        process.exit(0);
    }
}

// 运行脚本
resetAllData();
