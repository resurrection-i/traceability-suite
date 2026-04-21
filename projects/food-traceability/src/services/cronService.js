/**
 * 定时任务服务
 */
const cron = require('node-cron');
const db = require('../config/database');
const blockchainService = require('./blockchainService');

class CronService {
    constructor() {
        this.isRunning = false;
        this.uploadTask = null;
    }

    /**
     * 启动定时任务
     */
    start() {
        // 每10分钟执行一次批量上链
        this.uploadTask = cron.schedule('*/10 * * * *', async () => {
            await this.batchUploadToChain();
        });

        console.log('✓ 定时上链任务已启动（每10分钟执行一次）');
    }

    /**
     * 停止定时任务
     */
    stop() {
        if (this.uploadTask) {
            this.uploadTask.stop();
            console.log('✓ 定时上链任务已停止');
        }
    }

    /**
     * 批量上链
     */
    async batchUploadToChain() {
        if (this.isRunning) {
            console.log('上链任务正在执行中，跳过本次');
            return;
        }

        this.isRunning = true;
        const startTime = Date.now();

        try {
            console.log('\n========================================');
            console.log('开始执行定时上链任务...');
            console.log('时间:', new Date().toLocaleString('zh-CN'));
            console.log('========================================\n');

            // 获取所有未上链的记录（限制50条）
            const [records] = await db.pool.execute(
                `SELECT * FROM trace_records 
                 WHERE blockchain_status IS NULL OR blockchain_status != 'confirmed'
                 ORDER BY created_at ASC
                 LIMIT 50`
            );

            if (records.length === 0) {
                console.log('没有待上链的记录\n');
                return;
            }

            console.log(`找到 ${records.length} 条待上链记录`);

            // 按批次分组
            const batchGroups = {};
            for (const record of records) {
                if (!batchGroups[record.batch_no]) {
                    batchGroups[record.batch_no] = [];
                }
                batchGroups[record.batch_no].push(record);
            }

            let totalSuccess = 0;
            let totalFailed = 0;

            // 逐批次上链
            for (const [batchNo, batchRecords] of Object.entries(batchGroups)) {
                console.log(`\n处理批次: ${batchNo} (${batchRecords.length} 条记录)`);

                try {
                    // 检查批次是否在链上
                    const batchInfo = await blockchainService.getBatchFromChain(batchNo);
                    
                    if (!batchInfo) {
                        console.log(`  批次 ${batchNo} 不在链上，开始创建...`);
                        
                        // 从数据库获取批次信息
                        const [batches] = await db.pool.execute(
                            'SELECT * FROM batches WHERE batch_no = ?',
                            [batchNo]
                        );

                        if (batches.length === 0) {
                            console.log(`  ✗ 批次 ${batchNo} 在数据库中不存在，跳过`);
                            continue;
                        }

                        // 在链上创建批次
                        await blockchainService.createBatchOnChain(
                            batches[0].batch_no,
                            batches[0].product_name
                        );
                        console.log(`  ✓ 批次创建成功`);
                    }

                    // 逐个上传记录
                    for (const record of batchRecords) {
                        try {
                            const result = await blockchainService.addRecordToChain(
                                record.batch_no,
                                record.stage,
                                record.data_hash
                            );

                            // 更新数据库状态
                            await db.pool.execute(
                                `UPDATE trace_records 
                                 SET blockchain_tx = ?, 
                                     blockchain_status = 'confirmed',
                                     blockchain_time = NOW()
                                 WHERE record_id = ?`,
                                [result.txHash, record.record_id]
                            );

                            console.log(`  ✓ 记录 ${record.record_id} (${record.stage}) 上链成功`);
                            totalSuccess++;
                        } catch (error) {
                            console.error(`  ✗ 记录 ${record.record_id} 上链失败:`, error.message);
                            
                            // 标记为失败
                            await db.pool.execute(
                                `UPDATE trace_records 
                                 SET blockchain_status = 'failed'
                                 WHERE record_id = ?`,
                                [record.record_id]
                            );
                            
                            totalFailed++;
                        }
                    }
                } catch (error) {
                    console.error(`批次 ${batchNo} 处理失败:`, error.message);
                    totalFailed += batchRecords.length;
                }
            }

            const duration = ((Date.now() - startTime) / 1000).toFixed(2);

            console.log('\n========================================');
            console.log('定时上链任务完成');
            console.log('========================================');
            console.log(`总计: ${records.length} 条记录`);
            console.log(`成功: ${totalSuccess} 条`);
            console.log(`失败: ${totalFailed} 条`);
            console.log(`耗时: ${duration} 秒`);
            console.log('========================================\n');

        } catch (error) {
            console.error('\n定时上链任务执行失败:', error);
        } finally {
            this.isRunning = false;
        }
    }

    /**
     * 手动触发上链任务
     */
    async triggerNow() {
        console.log('手动触发上链任务...');
        await this.batchUploadToChain();
    }
}

module.exports = new CronService();
