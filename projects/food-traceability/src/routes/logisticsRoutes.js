/**
 * 物流路由
 */
const express = require('express');
const router = express.Router();
const logisticsController = require('../controllers/logisticsController');

// 一键揽收
router.post('/pickup', logisticsController.pickupBatch.bind(logisticsController));

// 一键送达
router.post('/deliver', logisticsController.deliverBatch.bind(logisticsController));

// 获取物流跟踪信息
router.get('/tracking/:batchNo', logisticsController.getTrackingInfo.bind(logisticsController));

// 获取待调度任务
router.get('/pending-tasks', logisticsController.getPendingTasks.bind(logisticsController));

module.exports = router;
