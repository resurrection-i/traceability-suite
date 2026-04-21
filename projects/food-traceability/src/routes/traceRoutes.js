/**
 * 溯源路由
 */
const express = require('express');
const router = express.Router();
const traceController = require('../controllers/traceController');

// 上传溯源数据
router.post('/upload', traceController.uploadTrace.bind(traceController));

// 查询批次溯源信息（扫码查询）
router.get('/query', traceController.queryTrace.bind(traceController));

// 获取溯源统计
router.get('/statistics', traceController.getStatistics.bind(traceController));

// 验证数据完整性
router.post('/verify/:batchNo', traceController.verifyData.bind(traceController));

// 获取记录详情
router.get('/record/:recordId', traceController.getRecordDetail.bind(traceController));

// 获取用户的上传记录
router.get('/user/:userId/records', traceController.getUserRecords.bind(traceController));

module.exports = router;
