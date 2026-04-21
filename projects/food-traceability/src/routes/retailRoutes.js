/**
 * 零售路由
 */
const express = require('express');
const router = express.Router();
const retailController = require('../controllers/retailController');

// 入库确认
router.post('/receipt/confirm', retailController.confirmReceipt.bind(retailController));

// 上架销售
router.post('/shelf/put-on', retailController.putOnShelf.bind(retailController));

// 获取待入库批次列表
router.get('/pending-receipts', retailController.getPendingReceipts.bind(retailController));

// 获取销售统计数据
router.get('/sales-statistics', retailController.getSalesStatistics.bind(retailController));

// 记录销售
router.post('/sales/record', retailController.recordSale.bind(retailController));

// 获取热销产品排行
router.get('/hot-products', retailController.getHotProducts.bind(retailController));

module.exports = router;
