/**
 * 区块链服务模块
 */
const { getContract, getProvider, getSigner, getSignerByRole } = require('../config/blockchain');
const { getAccountByRole } = require('../config/hardhatAccounts');
const db = require('../config/database');

class BlockchainService {
    /**
     * 在区块链上创建批次（使用生产商账户）
     */
    async createBatchOnChain(batchNo, productName, userRole = 'producer') {
        try {
            // 获取对应角色的签名者
            const roleSigner = await getSignerByRole(userRole);
            const contract = getContract().connect(roleSigner);
            
            const accountInfo = getAccountByRole(userRole);
            console.log(`使用${accountInfo.role}账户创建批次: ${accountInfo.address}`);
            
            const tx = await contract.createBatch(batchNo, productName);
            
            console.log(`创建批次交易已发送: ${tx.hash}`);
            
            const receipt = await tx.wait();
            
            console.log(`✓ 批次 ${batchNo} 已在区块链上创建`);
            
            return {
                txHash: receipt.hash,
                blockNumber: receipt.blockNumber,
                gasUsed: receipt.gasUsed.toString(),
                fromAddress: accountInfo.address
            };
        } catch (error) {
            // 如果批次已存在，不抛出错误，直接返回
            if (error.message && error.message.includes('Batch already exists')) {
                console.log(`批次 ${batchNo} 已存在于区块链上，跳过创建`);
                return {
                    txHash: null,
                    blockNumber: null,
                    gasUsed: '0',
                    alreadyExists: true
                };
            }
            console.error('创建批次失败:', error.message);
            throw error;
        }
    }
    
    /**
     * 获取链上批次信息
     */
    async getBatchFromChain(batchNo) {
        try {
            const contract = getContract();
            let batchInfo;
            
            try {
                batchInfo = await contract.getBatchInfo(batchNo);
            } catch (decodeError) {
                // 如果返回0x空数据，说明批次不在链上
                if (decodeError.code === 'BAD_DATA' && decodeError.value === '0x') {
                    console.log(`批次 ${batchNo} 不在链上（未创建）`);
                    return null;
                }
                throw decodeError;
            }
            
            // 检查批次是否存在（recordCount > 0 或 createTime > 0 表示存在）
            const exists = batchInfo && batchInfo[0] && (Number(batchInfo[3]) > 0 || batchInfo[0] === batchNo);
            
            if (!exists) {
                return null;
            }
            
            return {
                batchNo: batchInfo[0],
                productName: batchInfo[1],
                producer: batchInfo[2],
                createTime: Number(batchInfo[3]),
                recordCount: Number(batchInfo[4]),
                exists: true
            };
        } catch (error) {
            // 如果是 "could not decode" 错误，说明批次不存在
            if (error.message && error.message.includes('could not decode')) {
                return null;
            }
            console.error('获取链上批次信息失败:', error);
            return null;
        }
    }
    
    /**
     * 添加记录到区块链（使用对应角色的账户）
     */
    async addRecordToChain(batchNo, stage, dataHash, userRole = 'producer') {
        try {
            // 根据阶段确定使用哪个角色的账户
            let roleForSigning = userRole;
            if (stage === 'logistics' || stage === 'in_transit') {
                roleForSigning = 'logistics';
            } else if (stage === 'retail' || stage === 'on_sale') {
                roleForSigning = 'retailer';
            }
            
            // 获取对应角色的签名者
            const roleSigner = await getSignerByRole(roleForSigning);
            const contract = getContract().connect(roleSigner);
            
            const accountInfo = getAccountByRole(roleForSigning);
            console.log(`使用${accountInfo.role}账户上链: ${accountInfo.address}`);
            
            const tx = await contract.addRecord(batchNo, stage, dataHash);
            
            console.log(`上链交易已发送: ${tx.hash}`);
            
            const receipt = await tx.wait();
            
            console.log(`✓ 记录已上链 (批次: ${batchNo}, 阶段: ${stage})`);
            
            return {
                txHash: receipt.hash,
                blockNumber: receipt.blockNumber,
                gasUsed: receipt.gasUsed.toString(),
                fromAddress: accountInfo.address,
                fromRole: accountInfo.role
            };
        } catch (error) {
            console.error('上链失败:', error.message);
            throw error;
        }
    }
    
    /**
     * 获取链上记录
     */
    async getRecordFromChain(batchNo, index) {
        try {
            const contract = getContract();
            const record = await contract.getRecord(batchNo, index);
            
            return {
                batchNo: record[0],
                stage: record[1],
                dataHash: record[2],
                uploader: record[3],
                timestamp: Number(record[4])
            };
        } catch (error) {
            console.error('获取链上记录失败:', error);
            return null;
        }
    }
    
    /**
     * 获取链上所有记录
     */
    async getAllRecordsFromChain(batchNo) {
        try {
            const contract = getContract();
            
            // 先检查批次是否存在
            let batchInfo;
            try {
                batchInfo = await contract.getBatchInfo(batchNo);
            } catch (decodeError) {
                // 如果返回0x空数据，说明批次不在链上
                if (decodeError.code === 'BAD_DATA' && decodeError.value === '0x') {
                    console.log(`批次 ${batchNo} 不在链上（未创建）`);
                    return [];
                }
                throw decodeError;
            }
            
            if (!batchInfo || !batchInfo[4]) { // batchInfo[4] 是 exists 字段
                console.log(`批次 ${batchNo} 不在链上`);
                return [];
            }
            
            const records = await contract.getAllRecords(batchNo);
            
            return records.map(record => ({
                batchNo: record.batchNo,
                stage: record.stage,
                dataHash: record.dataHash,
                uploader: record.uploader,
                timestamp: Number(record.timestamp)
            }));
        } catch (error) {
            console.error('获取链上所有记录失败:', error);
            return [];
        }
    }
    
    /**
     * 验证链上数据
     */
    async verifyOnChain(batchNo, recordIndex, dataHash) {
        try {
            const contract = getContract();
            const isValid = await contract.verifyRecord(batchNo, recordIndex, dataHash);
            
            return isValid;
        } catch (error) {
            console.error('链上验证失败:', error);
            return false;
        }
    }
    
    /**
     * 获取交易详情
     */
    async getTransaction(txHash) {
        try {
            const provider = getProvider();
            const tx = await provider.getTransaction(txHash);
            const receipt = await provider.getTransactionReceipt(txHash);
            
            return {
                transaction: tx,
                receipt: receipt
            };
        } catch (error) {
            console.error('获取交易详情失败:', error);
            return null;
        }
    }
    
    /**
     * 获取区块链统计信息
     */
    async getChainStatistics() {
        try {
            const contract = getContract();
            const stats = await contract.getStatistics();
            
            return {
                totalBatches: Number(stats[0]),
                totalRecords: Number(stats[1]),
                owner: stats[2]
            };
        } catch (error) {
            console.error('获取链上统计信息失败:', error);
            return null;
        }
    }
    
    /**
     * 获取用户在链上的上传次数
     */
    async getUserUploadCount(userAddress) {
        try {
            const contract = getContract();
            const count = await contract.getUserUploadCount(userAddress);
            
            return Number(count);
        } catch (error) {
            console.error('获取用户上传次数失败:', error);
            return 0;
        }
    }
    
    /**
     * 检查阶段是否已上传
     */
    async isStageUploaded(batchNo, stage) {
        try {
            const contract = getContract();
            const uploaded = await contract.isStageUploaded(batchNo, stage);
            
            return uploaded;
        } catch (error) {
            console.error('检查阶段上传状态失败:', error);
            return false;
        }
    }
    
    /**
     * 获取所有批次号
     */
    async getAllBatchesFromChain() {
        try {
            const contract = getContract();
            const batches = await contract.getAllBatches();
            
            return batches;
        } catch (error) {
            console.error('获取所有批次失败:', error);
            return [];
        }
    }
    
    /**
     * 同步链上数据到数据库
     */
    async syncFromBlockchain(batchNo) {
        try {
            // 获取链上批次信息
            const batchInfo = await this.getBatchFromChain(batchNo);
            if (!batchInfo) {
                throw new Error('链上批次不存在');
            }
            
            // 获取链上所有记录
            const records = await this.getAllRecordsFromChain(batchNo);
            
            // 更新数据库中的记录状态
            for (const record of records) {
                await db.query(
                    `UPDATE trace_records 
                    SET blockchain_status = 'confirmed' 
                    WHERE batch_no = ? AND stage = ? AND data_hash = ?`,
                    [record.batchNo, record.stage, record.dataHash]
                );
            }
            
            console.log(`✓ 批次 ${batchNo} 的数据已同步`);
            
            return {
                batchInfo,
                records,
                syncCount: records.length
            };
        } catch (error) {
            console.error('同步数据失败:', error);
            throw error;
        }
    }
    
    /**
     * 获取当前区块高度
     */
    async getCurrentBlockNumber() {
        try {
            const provider = getProvider();
            const blockNumber = await provider.getBlockNumber();
            
            return blockNumber;
        } catch (error) {
            console.error('获取区块高度失败:', error);
            return 0;
        }
    }
    
    /**
     * 获取账户余额
     */
    async getBalance(address) {
        try {
            const provider = getProvider();
            const balance = await provider.getBalance(address);
            
            return ethers.formatEther(balance);
        } catch (error) {
            console.error('获取余额失败:', error);
            return '0';
        }
    }
}

module.exports = new BlockchainService();
