/**
 * 区块链控制器
 */
const blockchainService = require('../services/blockchainService');
const response = require('../utils/response');
const db = require('../config/database');

class BlockchainController {
    /**
     * 获取链上批次信息
     */
    async getBatchFromChain(req, res) {
        try {
            const { batchNo } = req.params;
            
            const batchInfo = await blockchainService.getBatchFromChain(batchNo);
            
            if (!batchInfo) {
                return response.notFound(res, '链上批次不存在');
            }
            
            return response.success(res, batchInfo);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取链上记录
     */
    async getRecordFromChain(req, res) {
        try {
            const { batchNo, index } = req.params;
            
            const record = await blockchainService.getRecordFromChain(batchNo, parseInt(index));
            
            if (!record) {
                return response.notFound(res, '链上记录不存在');
            }
            
            return response.success(res, record);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取链上所有记录
     */
    async getAllRecordsFromChain(req, res) {
        try {
            const { batchNo } = req.params;
            
            const records = await blockchainService.getAllRecordsFromChain(batchNo);
            return response.success(res, records);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 链上验证
     */
    async verifyOnChain(req, res) {
        try {
            const { batchNo, recordIndex, dataHash } = req.body;
            
            if (!batchNo || recordIndex === undefined || !dataHash) {
                return response.error(res, '缺少必填字段');
            }
            
            const isValid = await blockchainService.verifyOnChain(batchNo, recordIndex, dataHash);
            
            return response.success(res, { isValid }, isValid ? '验证通过' : '验证失败');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取交易详情
     */
    async getTransaction(req, res) {
        try {
            const { txHash } = req.params;
            
            const txInfo = await blockchainService.getTransaction(txHash);
            
            if (!txInfo) {
                return response.notFound(res, '交易不存在');
            }
            
            return response.success(res, txInfo);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取链上统计信息
     */
    async getChainStatistics(req, res) {
        try {
            const stats = await blockchainService.getChainStatistics();
            return response.success(res, stats);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取用户上传次数
     */
    async getUserUploadCount(req, res) {
        try {
            const { address } = req.params;
            
            const count = await blockchainService.getUserUploadCount(address);
            return response.success(res, { count });
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 同步链上数据
     */
    async syncFromBlockchain(req, res) {
        try {
            const { batchNo } = req.params;
            
            const result = await blockchainService.syncFromBlockchain(batchNo);
            return response.success(res, result, '同步成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取当前区块高度
     */
    async getCurrentBlockNumber(req, res) {
        try {
            const blockNumber = await blockchainService.getCurrentBlockNumber();
            return response.success(res, { blockNumber });
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取账户余额
     */
    async getBalance(req, res) {
        try {
            const { address } = req.params;
            
            const balance = await blockchainService.getBalance(address);
            return response.success(res, { balance });
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 手动上链单条记录
     */
    async uploadToChain(req, res) {
        try {
            const { recordId } = req.body;
            
            if (!recordId) {
                return response.error(res, '缺少记录ID');
            }
            
            // 1. 从数据库获取记录
            const [records] = await db.pool.execute(
                'SELECT * FROM trace_records WHERE record_id = ?',
                [recordId]
            );
            
            if (records.length === 0) {
                return response.notFound(res, '记录不存在');
            }
            
            const record = records[0];
            
            // 2. 检查是否已上链
            if (record.blockchain_status === 'confirmed') {
                return response.error(res, '该记录已上链');
            }
            
            // 3. 检查批次是否在链上
            const batchInfo = await blockchainService.getBatchFromChain(record.batch_no);
            
            // 如果批次不存在，先创建批次
            if (!batchInfo) {
                const [batches] = await db.pool.execute(
                    'SELECT * FROM batches WHERE batch_no = ?',
                    [record.batch_no]
                );
                
                if (batches.length === 0) {
                    return response.error(res, '批次不存在');
                }
                
                await blockchainService.createBatchOnChain(
                    batches[0].batch_no,
                    batches[0].product_name
                );
            }
            
            // 4. 上传记录到区块链
            const result = await blockchainService.addRecordToChain(
                record.batch_no,
                record.stage,
                record.data_hash
            );
            
            // 5. 更新数据库状态
            await db.pool.execute(
                `UPDATE trace_records 
                 SET blockchain_tx = ?, 
                     blockchain_status = 'confirmed',
                     blockchain_time = NOW()
                 WHERE record_id = ?`,
                [result.txHash, recordId]
            );
            
            return response.success(res, {
                txHash: result.txHash,
                blockNumber: result.blockNumber
            }, '上链成功');
            
        } catch (error) {
            console.error('上链失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取批次的区块链记录（从数据库查询）
     */
    async getBlockchainRecords(req, res) {
        try {
            const { batchNo } = req.params;
            
            // 查询该批次的所有区块链交易记录
            const sql = `
                SELECT 
                    bt.tx_hash,
                    bt.block_number,
                    bt.from_address,
                    bt.to_address,
                    bt.gas_used,
                    bt.status,
                    bt.confirmed_at,
                    tr.record_id,
                    tr.stage,
                    tr.data_hash,
                    tr.blockchain_status,
                    tr.created_at as upload_time,
                    u.real_name as uploader_name,
                    u.company_name as uploader_company
                FROM blockchain_transactions bt
                LEFT JOIN trace_records tr ON bt.batch_no = tr.batch_no AND bt.tx_hash = tr.blockchain_tx
                LEFT JOIN users u ON tr.uploader_id = u.user_id
                WHERE bt.batch_no = ?
                ORDER BY bt.confirmed_at DESC
            `;
            
            const records = await db.query(sql, [batchNo]);
            
            // 格式化返回数据
            const formattedRecords = records.map(record => ({
                txHash: record.tx_hash,
                blockNumber: record.block_number,
                fromAddress: record.from_address,
                toAddress: record.to_address,
                gasUsed: record.gas_used,
                status: record.status,
                confirmedAt: record.confirmed_at,
                recordId: record.record_id,
                stage: record.stage,
                dataHash: record.data_hash,
                blockchainStatus: record.blockchain_status,
                uploadTime: record.upload_time,
                uploaderName: record.uploader_name,
                uploaderCompany: record.uploader_company
            }));
            
            return response.success(res, formattedRecords);
        } catch (error) {
            console.error('获取区块链记录失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 批量上链（按批次号）
     */
    async batchUploadToChain(req, res) {
        try {
            const { batchNo } = req.body;
            
            if (!batchNo) {
                return response.error(res, '缺少批次号');
            }
            
            // 获取该批次所有未上链的记录
            const [records] = await db.pool.execute(
                `SELECT * FROM trace_records 
                 WHERE batch_no = ? 
                 AND (blockchain_status IS NULL OR blockchain_status != 'confirmed')
                 ORDER BY created_at ASC`,
                [batchNo]
            );
            
            if (records.length === 0) {
                return response.error(res, '没有需要上链的记录');
            }
            
            // 检查批次是否在链上
            const batchInfo = await blockchainService.getBatchFromChain(batchNo);
            if (!batchInfo) {
                const [batches] = await db.pool.execute(
                    'SELECT * FROM batches WHERE batch_no = ?',
                    [batchNo]
                );
                
                if (batches.length === 0) {
                    return response.error(res, '批次不存在');
                }
                
                await blockchainService.createBatchOnChain(
                    batches[0].batch_no,
                    batches[0].product_name
                );
            }
            
            // 逐个上链
            const results = [];
            for (const record of records) {
                try {
                    const result = await blockchainService.addRecordToChain(
                        record.batch_no,
                        record.stage,
                        record.data_hash
                    );
                    
                    await db.pool.execute(
                        `UPDATE trace_records 
                         SET blockchain_tx = ?, 
                             blockchain_status = 'confirmed',
                             blockchain_time = NOW()
                         WHERE record_id = ?`,
                        [result.txHash, record.record_id]
                    );
                    
                    results.push({ 
                        recordId: record.record_id, 
                        stage: record.stage,
                        success: true,
                        txHash: result.txHash
                    });
                } catch (error) {
                    results.push({ 
                        recordId: record.record_id, 
                        stage: record.stage,
                        success: false,
                        error: error.message
                    });
                }
            }
            
            const successCount = results.filter(r => r.success).length;
            return response.success(res, {
                total: records.length,
                success: successCount,
                failed: records.length - successCount,
                details: results
            }, `批量上链完成：成功 ${successCount}/${records.length}`);
            
        } catch (error) {
            console.error('批量上链失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
}

module.exports = new BlockchainController();
