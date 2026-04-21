/**
 * 重新上链失败的溯源记录
 */
const db = require('../src/config/database');
const traceService = require('../src/services/traceService');
const { initBlockchain } = require('../src/config/blockchain');

async function retryFailedRecords() {
    try {
        console.log('📡 初始化区块链连接...\n');
        await initBlockchain();
        console.log('✓ 区块链连接成功\n');
        
        console.log('🔍 查询上链失败的记录...\n');
        
        // 查询所有上链失败的记录
        const failedRecords = await db.query(`
            SELECT record_id, batch_no, stage, data_hash, data_content
            FROM trace_records
            WHERE blockchain_status = 'failed'
            ORDER BY record_id
        `);
        
        if (failedRecords.length === 0) {
            console.log('✓ 没有需要重新上链的记录');
            return;
        }
        
        console.log(`找到 ${failedRecords.length} 条失败记录:\n`);
        
        for (const record of failedRecords) {
            console.log(`📦 处理记录 #${record.record_id}:`);
            console.log(`   批次: ${record.batch_no}`);
            console.log(`   阶段: ${record.stage}`);
            
            try {
                // 解析数据内容
                const dataContent = JSON.parse(record.data_content);
                
                // 重新上链
                const result = await traceService.uploadToBlockchain(
                    record.batch_no,
                    record.stage,
                    record.data_hash,
                    dataContent,
                    record.record_id
                );
                
                console.log(`   ✓ 上链成功! 交易哈希: ${result.txHash}`);
                console.log(`   ✓ 区块号: ${result.blockNumber}\n`);
                
            } catch (error) {
                console.error(`   ✗ 上链失败: ${error.message}\n`);
            }
        }
        
        console.log('\n🎉 重新上链完成！');
        
        // 显示最终统计
        const stats = await db.query(`
            SELECT blockchain_status, COUNT(*) as count
            FROM trace_records
            GROUP BY blockchain_status
        `);
        
        console.log('\n📊 区块链状态统计:');
        stats.forEach(stat => {
            console.log(`   ${stat.blockchain_status}: ${stat.count} 条`);
        });
        
    } catch (error) {
        console.error('❌ 执行失败:', error);
    } finally {
        process.exit(0);
    }
}

// 运行脚本
retryFailedRecords();
