/**
 * 完整的区块链同步脚本
 * 1. 注册所有批次
 * 2. 上链所有溯源记录
 */
const db = require('../src/config/database');
const blockchainService = require('../src/services/blockchainService');
const traceService = require('../src/services/traceService');
const { initBlockchain } = require('../src/config/blockchain');

async function completeSync() {
    try {
        console.log('========================================');
        console.log('🚀 开始完整区块链同步');
        console.log('========================================\n');
        
        // 步骤1：初始化区块链连接
        console.log('📡 步骤1: 初始化区块链连接...');
        await initBlockchain();
        console.log('✓ 区块链连接成功\n');
        
        // 步骤2：注册所有批次
        console.log('📦 步骤2: 注册所有批次到区块链...');
        const batches = await db.query(`
            SELECT batch_no, product_name, product_type
            FROM batches
            ORDER BY created_at DESC
        `);
        
        console.log(`找到 ${batches.length} 个批次\n`);
        
        let batchSuccess = 0;
        let batchSkipped = 0;
        
        for (const batch of batches) {
            try {
                const chainBatch = await blockchainService.getBatchFromChain(batch.batch_no);
                if (chainBatch) {
                    batchSkipped++;
                    continue;
                }
                
                await blockchainService.createBatchOnChain(
                    batch.batch_no,
                    batch.product_name,
                    'producer'
                );
                
                batchSuccess++;
                process.stdout.write(`\r✓ 已注册: ${batchSuccess}/${batches.length - batchSkipped}`);
                
            } catch (error) {
                if (error.message.includes('already exists')) {
                    batchSkipped++;
                }
            }
        }
        
        console.log(`\n✓ 批次注册完成: ${batchSuccess} 个新注册, ${batchSkipped} 个已存在\n`);
        
        // 步骤3：上链所有溯源记录
        console.log('📝 步骤3: 上链所有溯源记录...');
        const records = await db.query(`
            SELECT record_id, batch_no, stage, data_hash, data_content, blockchain_status
            FROM trace_records
            WHERE blockchain_status IN ('pending', 'failed')
            ORDER BY record_id
        `);
        
        console.log(`找到 ${records.length} 条需要上链的记录\n`);
        
        let recordSuccess = 0;
        let recordFailed = 0;
        
        for (const record of records) {
            try {
                const dataContent = JSON.parse(record.data_content);
                
                const result = await traceService.uploadToBlockchain(
                    record.batch_no,
                    record.stage,
                    record.data_hash,
                    dataContent,
                    record.record_id
                );
                
                recordSuccess++;
                process.stdout.write(`\r✓ 已上链: ${recordSuccess}/${records.length} (失败: ${recordFailed})`);
                
            } catch (error) {
                recordFailed++;
                process.stdout.write(`\r✓ 已上链: ${recordSuccess}/${records.length} (失败: ${recordFailed})`);
            }
        }
        
        console.log('\n');
        
        // 步骤4：验证结果
        console.log('📊 步骤4: 验证同步结果...\n');
        
        const stats = await db.query(`
            SELECT blockchain_status, COUNT(*) as count
            FROM trace_records
            GROUP BY blockchain_status
        `);
        
        console.log('区块链状态统计:');
        stats.forEach(stat => {
            const emoji = stat.blockchain_status === 'confirmed' ? '✅' : 
                         stat.blockchain_status === 'pending' ? '⏳' : '❌';
            console.log(`  ${emoji} ${stat.blockchain_status}: ${stat.count} 条`);
        });
        
        console.log('\n========================================');
        console.log('✅ 区块链同步完成！');
        console.log('========================================');
        console.log(`\n总结:`);
        console.log(`  - 批次: ${batchSuccess} 个新注册, ${batchSkipped} 个已存在`);
        console.log(`  - 记录: ${recordSuccess} 条成功上链, ${recordFailed} 条失败`);
        console.log('\n');
        
    } catch (error) {
        console.error('\n❌ 同步失败:', error);
    } finally {
        process.exit(0);
    }
}

// 运行脚本
completeSync();
