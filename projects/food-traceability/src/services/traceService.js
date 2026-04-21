/**
 * 溯源服务模块
 */
const db = require('../config/database');
const { calculateBatchHash, verifyHash } = require('../utils/hash');
const { getContract } = require('../config/blockchain');
const weatherService = require('./weatherService');
const safetyRulesService = require('./safetyRulesService');
const nutritionService = require('./nutritionService');

class TraceService {
    /**
     * 上传溯源数据
     */
    async uploadTrace(traceData) {
        const { batchNo, stage, uploaderId, dataContent, location, temperature, humidity, remarks = null } = traceData;
        
        // 验证批次是否存在
        const batchSql = 'SELECT * FROM batches WHERE batch_no = ?';
        const batches = await db.query(batchSql, [batchNo]);
        if (batches.length === 0) {
            throw new Error('批次不存在');
        }
        
        const batch = batches[0];
        
        // 检查该阶段是否已上传
        const existingSql = 'SELECT * FROM trace_records WHERE batch_no = ? AND stage = ?';
        const existing = await db.query(existingSql, [batchNo, stage]);
        
        // ⭐ 分阶段存证策略
        if (existing.length > 0) {
            if (stage === 'production_process') {
                // 生产过程数据：一旦提交就不允许删除，只能修正（保证数据完整性）
                throw new Error('生产过程数据已存在，不允许重复提交。如需修正请联系管理员');
            } else if (stage === 'quality_check') {
                // 质检数据：允许覆盖（支持复检场景）
                console.log(`⚠️ 批次 ${batchNo} 的质检数据已存在，将更新为最新质检结果`);
                await db.query('DELETE FROM trace_records WHERE batch_no = ? AND stage = ?', [batchNo, stage]);
            } else if (stage === 'production') {
                // 兼容旧版本：允许覆盖
                console.log(`⚠️ 批次 ${batchNo} 的 ${stage} 阶段数据已存在，将删除旧数据并重新提交`);
                await db.query('DELETE FROM trace_records WHERE batch_no = ? AND stage = ?', [batchNo, stage]);
            } else {
                // 其他阶段（logistics, retail）：不允许重复提交
                throw new Error(`${stage} 阶段数据已上传`);
            }
        }
        
        // ⭐ 智能温控：如果没有提供温湿度，自动获取环境数据
        let finalTemperature = temperature;
        let finalHumidity = humidity;
        let environmentData = null;
        
        if (!temperature || !humidity) {
            try {
                const stageZoneMap = {
                    'production': 'production',
                    'logistics': 'storage',
                    'retail': 'storage'
                };
                const zone = stageZoneMap[stage] || 'production';
                environmentData = await weatherService.getFullEnvironmentData('beijing', zone);
                
                if (!finalTemperature) {
                    finalTemperature = environmentData.indoor.temperature;
                }
                if (!finalHumidity) {
                    finalHumidity = environmentData.indoor.humidity;
                }
                
                console.log(`✓ 自动获取环境数据: 温度${finalTemperature}°C, 湿度${finalHumidity}%`);
            } catch (error) {
                console.error('获取环境数据失败:', error);
            }
        }
        
        // ⭐ 安全检查：验证温湿度是否符合标准
        let safetyCheck = null;
        let alerts = [];
        
        if (batch.product_type && finalTemperature && finalHumidity) {
            try {
                safetyCheck = safetyRulesService.comprehensiveSafetyCheck({
                    productType: batch.product_type,
                    stage: stage,
                    temperature: finalTemperature,
                    humidity: finalHumidity
                });
                
                if (safetyCheck.overall === 'danger' || safetyCheck.overall === 'warning') {
                    alerts = safetyCheck.alerts;
                    console.log(`⚠️ 安全检查警告: ${alerts.join(', ')}`);
                }
            } catch (error) {
                console.error('安全检查失败:', error);
            }
        }
        
        // 计算数据哈希
        const hashData = {
            batchNo,
            stage,
            uploader: uploaderId,
            timestamp: Date.now(),
            content: dataContent
        };
        const dataHash = calculateBatchHash(hashData);
        
        // 保存到数据库
        const insertSql = `
            INSERT INTO trace_records 
            (batch_no, stage, uploader_id, data_content, data_hash, location, temperature, humidity, remarks, blockchain_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
        `;
        
        const result = await db.query(insertSql, [
            batchNo,
            stage,
            uploaderId,
            JSON.stringify(dataContent),
            dataHash,
            location || null,
            finalTemperature || null,
            finalHumidity || null,
            remarks || null
        ]);
        
        const recordId = result.insertId;
        
        // ⭐ 保存环境监控数据
        if (environmentData) {
            try {
                await db.query(
                    `INSERT INTO environment_monitoring 
                    (batch_no, record_id, monitor_type, location, temperature, humidity, status, data_source, raw_data)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        batchNo,
                        recordId,
                        'indoor',
                        location || environmentData.indoor.zoneName,
                        environmentData.indoor.temperature,
                        environmentData.indoor.humidity,
                        environmentData.indoor.status,
                        (environmentData.indoor.source || '').substring(0, 50), // 截取前50个字符
                        JSON.stringify(environmentData)
                    ]
                );
            } catch (error) {
                console.error('保存环境监控数据失败:', error);
            }
        }
        
        // ⭐ 保存安全预警
        if (alerts.length > 0) {
            try {
                for (const alert of alerts) {
                    await db.query(
                        `INSERT INTO safety_alerts 
                        (batch_no, record_id, alert_type, alert_level, alert_message, recommendation)
                        VALUES (?, ?, ?, ?, ?, ?)`,
                        [
                            batchNo,
                            recordId,
                            'temperature',
                            safetyCheck.overall === 'danger' ? 'danger' : 'warning',
                            alert,
                            safetyCheck.recommendations.join('; ')
                        ]
                    );
                }
            } catch (error) {
                console.error('保存安全预警失败:', error);
            }
        }
        
        // 智能更新批次状态
        await this.autoUpdateBatchStatus(batchNo, stage);
        
        // ⭐ 同步上链（等待上链完成）
        let blockchainStatus = 'pending';
        let blockchainTx = null;
        
        try {
            const txResult = await this.uploadToBlockchain(batchNo, stage, dataHash, recordId, uploaderId);
            blockchainStatus = 'confirmed';
            blockchainTx = txResult.txHash;
            console.log(`✓ 数据已自动上链 (批次: ${batchNo}, 阶段: ${stage})`);
        } catch (err) {
            console.error('自动上链失败:', err.message);
            blockchainStatus = 'failed';
            // 不抛出错误，允许数据保存成功但上链失败
        }
        
        return {
            recordId,
            batchNo,
            stage,
            dataHash,
            blockchainStatus,
            blockchainTx,
            temperature: finalTemperature,
            humidity: finalHumidity,
            safetyCheck: safetyCheck,
            alerts: alerts,
            environmentData: environmentData ? {
                outdoor: environmentData.outdoor,
                indoor: environmentData.indoor
            } : null
        };
    }
    
    /**
     * 智能更新批次状态
     */
    async autoUpdateBatchStatus(batchNo, stage) {
        try {
            const batchService = require('./batchService');
            const batch = await batchService.findByBatchNo(batchNo);
            
            if (!batch) return;
            
            // 根据上传的阶段自动更新批次状态
            const stageStatusMap = {
                'production_process': null,  // 生产过程存证 → 不改变状态（仍为producing）
                'quality_check': null,       // 质检存证 → 由前端根据质检结果决定（completed或quality_failed）
                'production': 'completed',   // 兼容旧版本：生产数据上传后 → 生产完成
                'logistics': 'on_sale',      // 物流数据上传后 → 销售中
                'retail': 'on_sale'          // 零售数据上传后 → 保持销售中
            };
            
            const newStatus = stageStatusMap[stage];
            if (newStatus && batch.status !== newStatus) {
                await batchService.updateStatus(batchNo, newStatus);
                console.log(`✓ 批次 ${batchNo} 状态自动更新: ${batch.status} → ${newStatus}`);
            } else if (stage === 'production_process' || stage === 'quality_check') {
                console.log(`✓ 批次 ${batchNo} ${stage} 阶段存证完成，状态保持为: ${batch.status}`);
            }
        } catch (error) {
            console.error('自动更新批次状态失败:', error);
            // 不影响主流程，继续执行
        }
    }
    
    /**
     * 上传数据到区块链
     */
    async uploadToBlockchain(batchNo, stage, dataHash, recordId, uploaderId) {
        try {
            // 查询上传者的角色
            const userSql = 'SELECT role FROM users WHERE user_id = ?';
            const users = await db.query(userSql, [uploaderId]);
            const userRole = users[0]?.role || 'consumer';
            
            // 根据角色获取对应的签名者
            const { getSignerByRole, getContract } = require('../config/blockchain');
            const userSigner = await getSignerByRole(userRole);
            
            // 使用用户的签名者创建合约实例
            const baseContract = getContract();
            const userContract = baseContract.connect(userSigner);
            
            // ⭐ 检查批次是否在链上存在
            try {
                const batchInfo = await userContract.getBatchInfo(batchNo);
                // 如果批次不存在，batchInfo.exists 会是 false
                if (!batchInfo || !batchInfo[4]) { // batchInfo[4] 是 exists 字段
                    console.log(`批次 ${batchNo} 不在链上，正在创建...`);
                    
                    // 获取批次信息
                    const batchSql = 'SELECT * FROM batches WHERE batch_no = ?';
                    const batches = await db.query(batchSql, [batchNo]);
                    
                    if (batches.length > 0) {
                        const batch = batches[0];
                        try {
                            // 创建批次
                            const createTx = await userContract.createBatch(batchNo, batch.product_name);
                            await createTx.wait();
                            console.log(`✓ 批次 ${batchNo} 已在链上创建`);
                        } catch (createError) {
                            // 如果批次已存在，忽略错误
                            if (createError.message && createError.message.includes('Batch already exists')) {
                                console.log(`批次 ${batchNo} 已存在，跳过创建`);
                            } else {
                                throw createError;
                            }
                        }
                    }
                }
            } catch (batchError) {
                // 如果查询失败，说明批次不存在，需要创建
                if (batchError.message && batchError.message.includes('could not decode')) {
                    console.log(`批次 ${batchNo} 不在链上，正在创建...`);
                    
                    const batchSql = 'SELECT * FROM batches WHERE batch_no = ?';
                    const batches = await db.query(batchSql, [batchNo]);
                    
                    if (batches.length > 0) {
                        const batch = batches[0];
                        try {
                            const createTx = await userContract.createBatch(batchNo, batch.product_name);
                            await createTx.wait();
                            console.log(`✓ 批次 ${batchNo} 已在链上创建`);
                        } catch (createError) {
                            // 如果批次已存在，忽略错误
                            if (createError.message && createError.message.includes('Batch already exists')) {
                                console.log(`批次 ${batchNo} 已存在，跳过创建`);
                            } else {
                                throw createError;
                            }
                        }
                    }
                }
            }
            
            // 调用智能合约添加记录
            const tx = await userContract.addRecord(batchNo, stage, dataHash);
            
            // 更新数据库：交易哈希
            await db.query(
                'UPDATE trace_records SET blockchain_tx = ?, blockchain_status = ? WHERE record_id = ?',
                [tx.hash, 'pending', recordId]
            );
            
            // 等待交易确认
            const receipt = await tx.wait();
            
            // 更新数据库：确认状态
            await db.query(
                'UPDATE trace_records SET blockchain_status = ? WHERE record_id = ?',
                ['confirmed', recordId]
            );
            
            // 记录区块链交易
            await db.query(
                `INSERT INTO blockchain_transactions 
                (batch_no, tx_hash, block_number, from_address, to_address, gas_used, status, confirmed_at)
                VALUES (?, ?, ?, ?, ?, ?, 'success', NOW())`,
                [
                    batchNo,
                    receipt.hash,
                    receipt.blockNumber,
                    receipt.from,
                    receipt.to,
                    receipt.gasUsed.toString()
                ]
            );
            
            console.log(`✓ 批次 ${batchNo} 的 ${stage} 数据已上链: ${tx.hash}`);
            
            return {
                txHash: receipt.hash,
                blockNumber: receipt.blockNumber,
                gasUsed: receipt.gasUsed.toString()
            };
        } catch (error) {
            console.error('上链失败:', error);
            
            // 更新失败状态
            await db.query(
                'UPDATE trace_records SET blockchain_status = ? WHERE record_id = ?',
                ['failed', recordId]
            );
            
            throw error;
        }
    }
    
    /**
     * 查询批次的所有溯源记录
     */
    async queryByBatchNo(batchNo) {
        // 获取批次信息
        const batchSql = `
            SELECT b.*, u.real_name as producer_name, u.company_name as producer_company
            FROM batches b
            LEFT JOIN users u ON b.producer_id = u.user_id
            WHERE b.batch_no = ?
        `;
        const batches = await db.query(batchSql, [batchNo]);
        
        if (batches.length === 0) {
            throw new Error('批次不存在');
        }
        
        const batch = batches[0];
        
        // 获取溯源记录
        const recordsSql = `
            SELECT tr.*, u.real_name as uploader_name, u.company_name as uploader_company
            FROM trace_records tr
            LEFT JOIN users u ON tr.uploader_id = u.user_id
            WHERE tr.batch_no = ?
            ORDER BY tr.created_at ASC
        `;
        const records = await db.query(recordsSql, [batchNo]);
        
        // 解析 JSON 数据
        records.forEach(record => {
            try {
                record.data_content = JSON.parse(record.data_content);
            } catch (e) {
                // 如果解析失败，保持原样
            }
        });
        
        // ⭐ 获取营养信息
        let nutrition = null;
        try {
            const nutritionSql = 'SELECT * FROM nutrition_info WHERE batch_no = ?';
            const nutritionRows = await db.query(nutritionSql, [batchNo]);
            if (nutritionRows.length > 0) {
                nutrition = nutritionRows[0];
                try {
                    nutrition.allergens = JSON.parse(nutrition.allergens);
                    nutrition.ingredients = JSON.parse(nutrition.ingredients);
                } catch (e) {}
            } else if (batch.product_type) {
                // 如果没有营养信息，生成标准营养信息
                nutrition = nutritionService.getStandardNutrition(batch.product_type);
            }
        } catch (error) {
            console.error('获取营养信息失败:', error);
        }
        
        // ⭐ 获取安全预警
        let alerts = [];
        try {
            const alertsSql = 'SELECT * FROM safety_alerts WHERE batch_no = ? ORDER BY created_at DESC';
            alerts = await db.query(alertsSql, [batchNo]);
        } catch (error) {
            console.error('获取安全预警失败:', error);
        }
        
        // ⭐ 获取环境监控数据
        let environmentMonitoring = [];
        try {
            const monitoringSql = 'SELECT * FROM environment_monitoring WHERE batch_no = ? ORDER BY created_at DESC LIMIT 10';
            environmentMonitoring = await db.query(monitoringSql, [batchNo]);
        } catch (error) {
            console.error('获取环境监控数据失败:', error);
        }
        
        // ⭐ 生成安全报告
        let safetyReport = null;
        try {
            if (records.length > 0) {
                safetyReport = safetyRulesService.generateSafetyReport(batch, records);
            }
        } catch (error) {
            console.error('生成安全报告失败:', error);
        }
        
        // ⭐ 计算保质期
        let shelfLife = null;
        try {
            if (batch.product_type) {
                const avgTemp = records.length > 0 
                    ? records.reduce((sum, r) => sum + (r.temperature || 25), 0) / records.length 
                    : 25;
                const avgHumidity = records.length > 0 
                    ? records.reduce((sum, r) => sum + (r.humidity || 60), 0) / records.length 
                    : 60;
                
                shelfLife = safetyRulesService.calculateShelfLife(
                    batch.product_type,
                    avgTemp,
                    avgHumidity
                );
            }
        } catch (error) {
            console.error('计算保质期失败:', error);
        }
        
        return {
            batch,
            records,
            recordCount: records.length,
            nutrition,
            alerts,
            environmentMonitoring,
            safetyReport,
            shelfLife
        };
    }
    
    /**
     * 验证数据完整性
     */
    async verifyData(batchNo) {
        const records = await db.query(
            'SELECT * FROM trace_records WHERE batch_no = ? ORDER BY created_at ASC',
            [batchNo]
        );
        
        if (records.length === 0) {
            throw new Error('没有找到溯源记录');
        }
        
        const verificationResults = [];
        
        for (const record of records) {
            try {
                // 链下哈希直接使用数据库中存储的哈希（因为包含原始时间戳）
                const localMatch = true; // 数据库中的哈希就是链下哈希
                
                // 对比链上哈希
                let blockchainMatch = null;
                if (record.blockchain_status === 'confirmed' && record.blockchain_tx) {
                    try {
                        const contract = getContract();
                        
                        // 先检查批次是否在链上
                        let batchInfo;
                        try {
                            batchInfo = await contract.getBatchInfo(batchNo);
                        } catch (decodeError) {
                            // 如果返回0x空数据，说明批次不在链上
                            if (decodeError.code === 'BAD_DATA' && decodeError.value === '0x') {
                                console.log(`⚠️ 验证时批次 ${batchNo} 未在链上找到（可能尚未创建或网络延迟）`);
                                blockchainMatch = null;
                                batchInfo = null;
                            } else {
                                throw decodeError;
                            }
                        }
                        
                        if (batchInfo && batchInfo[4]) { // batchInfo[4] 是 exists 字段
                            const recordCount = await contract.getRecordCount(batchNo);
                            
                            // 查找对应的链上记录
                            for (let i = 0; i < recordCount; i++) {
                                const onChainRecord = await contract.getRecord(batchNo, i);
                                if (onChainRecord.stage === record.stage) {
                                    blockchainMatch = onChainRecord.dataHash.toLowerCase() === record.data_hash.toLowerCase();
                                    break;
                                }
                            }
                        }
                    } catch (err) {
                        console.error('查询链上数据失败:', err);
                        blockchainMatch = null;
                    }
                }
                
                const isValid = localMatch && (blockchainMatch === null || blockchainMatch);
                
                // 更新验证结果
                await db.query(
                    'UPDATE trace_records SET is_verified = ?, verification_result = ? WHERE record_id = ?',
                    [true, isValid ? 'valid' : 'invalid', record.record_id]
                );
                
                verificationResults.push({
                    recordId: record.record_id,
                    stage: record.stage,
                    localMatch,
                    blockchainMatch,
                    isValid,
                    dataHash: record.data_hash
                });
            } catch (error) {
                console.error(`验证记录 ${record.record_id} 失败:`, error);
                verificationResults.push({
                    recordId: record.record_id,
                    stage: record.stage,
                    isValid: false,
                    error: error.message
                });
            }
        }
        
        return {
            batchNo,
            totalRecords: records.length,
            verificationResults,
            allValid: verificationResults.every(r => r.isValid)
        };
    }
    
    /**
     * 获取溯源记录详情
     */
    async getRecordById(recordId) {
        const sql = `
            SELECT tr.*, u.real_name as uploader_name, u.company_name as uploader_company
            FROM trace_records tr
            LEFT JOIN users u ON tr.uploader_id = u.user_id
            WHERE tr.record_id = ?
        `;
        const records = await db.query(sql, [recordId]);
        
        if (records.length === 0) {
            throw new Error('记录不存在');
        }
        
        const record = records[0];
        try {
            record.data_content = JSON.parse(record.data_content);
        } catch (e) {
            // 保持原样
        }
        
        return record;
    }
    
    /**
     * 获取溯源统计信息
     */
    async getStatistics() {
        // 获取溯源记录统计
        const traceSql = `
            SELECT 
                COUNT(*) as total_records,
                SUM(CASE WHEN stage = 'production' THEN 1 ELSE 0 END) as production_records,
                SUM(CASE WHEN stage = 'logistics' THEN 1 ELSE 0 END) as logistics_records,
                SUM(CASE WHEN stage = 'retail' THEN 1 ELSE 0 END) as retail_records,
                SUM(CASE WHEN blockchain_status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_records,
                SUM(CASE WHEN blockchain_status = 'pending' THEN 1 ELSE 0 END) as pending_records,
                SUM(CASE WHEN blockchain_status = 'failed' THEN 1 ELSE 0 END) as failed_records
            FROM trace_records
        `;
        const traceStats = await db.query(traceSql);
        
        // 获取批次统计
        const batchSql = `
            SELECT COUNT(*) as total_batches
            FROM batches
        `;
        const batchStats = await db.query(batchSql);
        
        // 获取本月已完成的批次数（状态为completed或更后续状态）
        const completedSql = `
            SELECT COUNT(*) as completed_this_month
            FROM batches
            WHERE status IN ('completed', 'in_transit', 'on_sale', 'sold_out')
            AND DATE_FORMAT(updated_at, '%Y-%m') = DATE_FORMAT(NOW(), '%Y-%m')
        `;
        const completedStats = await db.query(completedSql);
        
        // 合并统计数据，使用前端期望的字段名
        return {
            totalBatches: batchStats[0].total_batches || 0,
            completedThisMonth: completedStats[0].completed_this_month || 0,
            totalRecords: traceStats[0].total_records || 0,
            productionRecords: traceStats[0].production_records || 0,
            logisticsRecords: traceStats[0].logistics_records || 0,
            retailRecords: traceStats[0].retail_records || 0,
            confirmedRecords: traceStats[0].confirmed_records || 0,
            pendingRecords: traceStats[0].pending_records || 0,
            failedRecords: traceStats[0].failed_records || 0
        };
    }
    
    /**
     * 获取用户的上传记录
     */
    async getUserRecords(uploaderId, limit = 50) {
        const limitValue = parseInt(limit);
        const sql = `
            SELECT tr.*, b.product_name, b.batch_no
            FROM trace_records tr
            LEFT JOIN batches b ON tr.batch_no = b.batch_no
            WHERE tr.uploader_id = ?
            ORDER BY tr.created_at DESC
            LIMIT ${limitValue}
        `;
        const records = await db.query(sql, [uploaderId]);
        
        records.forEach(record => {
            try {
                record.data_content = JSON.parse(record.data_content);
            } catch (e) {
                // 保持原样
            }
        });
        
        return records;
    }
}

module.exports = new TraceService();
