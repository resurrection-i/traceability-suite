/**
 * 日志路由
 */
const express = require('express');
const router = express.Router();
const logController = require('../controllers/logController');

// 获取日志列表
router.get('/list', logController.getLogs.bind(logController));

// 获取日志详情
router.get('/:logId', logController.getLogDetail.bind(logController));

// 获取日志统计
router.get('/stats/summary', logController.getLogStats.bind(logController));

// 清空日志
router.delete('/clear', logController.clearLogs.bind(logController));

module.exports = router;
