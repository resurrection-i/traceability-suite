/**
 * 区块链路由
 */
const express = require('express');
const router = express.Router();
const blockchainController = require('../controllers/blockchainController');
// const cronService = require('../services/cronService'); // 已禁用定时任务

// 获取链上统计信息
router.get('/statistics', blockchainController.getChainStatistics.bind(blockchainController));

// 获取当前区块高度
router.get('/block-number', blockchainController.getCurrentBlockNumber.bind(blockchainController));

// 获取链上批次信息
router.get('/batch/:batchNo', blockchainController.getBatchFromChain.bind(blockchainController));

// 获取链上所有记录（从智能合约查询）
router.get('/batch/:batchNo/records', blockchainController.getAllRecordsFromChain.bind(blockchainController));

// 获取区块链交易记录（从数据库查询，包含tx_hash和block_number）
router.get('/batch/:batchNo/blockchain-records', blockchainController.getBlockchainRecords.bind(blockchainController));

// 获取链上单条记录
router.get('/batch/:batchNo/record/:index', blockchainController.getRecordFromChain.bind(blockchainController));

// 链上验证
router.post('/verify', blockchainController.verifyOnChain.bind(blockchainController));

// 获取交易详情
router.get('/transaction/:txHash', blockchainController.getTransaction.bind(blockchainController));

// 获取用户上传次数
router.get('/user/:address/upload-count', blockchainController.getUserUploadCount.bind(blockchainController));

// 获取账户余额
router.get('/balance/:address', blockchainController.getBalance.bind(blockchainController));

// 同步链上数据
router.post('/sync/:batchNo', blockchainController.syncFromBlockchain.bind(blockchainController));

// 手动上链
router.post('/upload-to-chain', blockchainController.uploadToChain.bind(blockchainController));

// 批量上链
router.post('/batch-upload-to-chain', blockchainController.batchUploadToChain.bind(blockchainController));

// 手动触发定时上链任务（已禁用，改为实时上链）
// router.post('/trigger-auto-upload', async (req, res) => {
//     try {
//         // 异步执行，不阻塞响应
//         cronService.triggerNow().catch(err => {
//             console.error('手动触发上链失败:', err);
//         });
//         
//         res.json({
//             success: true,
//             message: '上链任务已触发，请查看后端日志'
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: error.message
//         });
//     }
// });

module.exports = router;
