/**
 * 在区块链上注册现有批次
 */
const db = require('../src/config/database');
const blockchainService = require('../src/services/blockchainService');
const { initBlockchain } = require('../src/config/blockchain');

async function registerBatches() {
    try {
        console.log('📡 初始化区块链连接...\n');
        await initBlockchain();
        console.log('✓ 区块链连接成功\n');
        
        console.log('🔍 查询数据库中的所有批次...\n');
        
        // 查询所有批次
        const batches = await db.query(`
            SELECT batch_no, product_name, product_type
            FROM batches
            ORDER BY created_at DESC
        `);
        
        if (batches.length === 0) {
            console.log('✓ 没有需要注册的批次');
            return;
        }
        
        console.log(`找到 ${batches.length} 个批次\n`);
        
        for (const batch of batches) {
            console.log(`📦 处理批次: ${batch.batch_no}`);
            console.log(`   产品: ${batch.product_name} (${batch.product_type})`);
            
            try {
                // 检查批次是否已在链上
                const chainBatch = await blockchainService.getBatchFromChain(batch.batch_no);
                
                if (chainBatch) {
                    console.log(`   ✓ 已存在于区块链上，跳过\n`);
                    continue;
                }
                
                // 在区块链上创建批次
                const result = await blockchainService.createBatchOnChain(
                    batch.batch_no,
                    batch.product_name,
                    'producer'
                );
                
                console.log(`   ✓ 成功注册到区块链!`);
                console.log(`   ✓ 交易哈希: ${result.txHash}`);
                console.log(`   ✓ 区块号: ${result.blockNumber}\n`);
                
            } catch (error) {
                if (error.message.includes('Batch already exists')) {
                    console.log(`   ✓ 批次已存在于链上\n`);
                } else {
                    console.error(`   ✗ 注册失败: ${error.message}\n`);
                }
            }
        }
        
        console.log('\n🎉 批次注册完成！');
        
        // 验证结果
        console.log('\n📊 验证区块链上的批次...');
        for (const batch of batches) {
            try {
                const chainBatch = await blockchainService.getBatchFromChain(batch.batch_no);
                if (chainBatch) {
                    console.log(`✓ ${batch.batch_no} - 已在链上`);
                } else {
                    console.log(`✗ ${batch.batch_no} - 未在链上`);
                }
            } catch (error) {
                console.log(`? ${batch.batch_no} - 检查失败`);
            }
        }
        
    } catch (error) {
        console.error('❌ 执行失败:', error);
    } finally {
        process.exit(0);
    }
}

// 运行脚本
registerBatches();
