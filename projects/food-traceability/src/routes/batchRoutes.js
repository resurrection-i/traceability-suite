/**
 * 批次路由
 */
const express = require('express');
const router = express.Router();
const batchController = require('../controllers/batchController');

// 创建批次
router.post('/create', batchController.createBatch.bind(batchController));

// 获取批次列表
router.get('/list', batchController.getBatches.bind(batchController));

// 获取批次统计
router.get('/statistics', batchController.getStatistics.bind(batchController));

// 获取批次详情
router.get('/:batchNo', batchController.getBatchDetail.bind(batchController));

// 更新批次信息
router.put('/:batchNo', batchController.updateBatch.bind(batchController));

// 更新批次状态
router.patch('/:batchNo/status', batchController.updateStatus.bind(batchController));

// 调整批次价格
router.patch('/:batchNo/price', batchController.updatePrice.bind(batchController));

// 重新生成二维码
router.post('/:batchNo/qrcode', batchController.regenerateQRCode.bind(batchController));

// 删除批次
router.delete('/:batchNo', batchController.deleteBatch.bind(batchController));

module.exports = router;
