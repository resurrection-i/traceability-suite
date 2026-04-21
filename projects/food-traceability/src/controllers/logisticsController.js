/**
 * 物流控制器
 */
const logisticsService = require('../services/logisticsService');
const response = require('../utils/response');

class LogisticsController {
    /**
     * 一键揽收
     */
    async pickupBatch(req, res) {
        try {
            const { batchNo } = req.body;
            // 从认证中间件获取，如果没有则使用默认物流商ID
            const driverId = req.user?.userId || req.body.driverId || 3; // 默认物流商ID (logistics01)
            
            if (!batchNo) {
                return response.error(res, '缺少批次号');
            }
            
            // 模拟GPS定位（实际应调用高德地图API）
            const locationData = {
                address: req.body.address || '生产商仓库',
                lat: req.body.lat || 39.9042,
                lng: req.body.lng || 116.4074
            };
            
            const result = await logisticsService.pickupBatch(batchNo, driverId, locationData);
            
            return response.success(res, result, '揽收成功');
            
        } catch (error) {
            console.error('揽收失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 一键送达
     */
    async deliverBatch(req, res) {
        try {
            const { batchNo } = req.body;
            // 从认证中间件获取，如果没有则使用默认物流商ID
            const driverId = req.user?.userId || req.body.driverId || 3; // 默认物流商ID (logistics01)
            
            if (!batchNo) {
                return response.error(res, '缺少批次号');
            }
            
            // 模拟GPS定位
            const locationData = {
                address: req.body.address || '零售商门店',
                lat: req.body.lat || 39.9042,
                lng: req.body.lng || 116.4074
            };
            
            // 模拟运输监控数据（实际从Monitoring.vue获取）
            const monitoringData = {
                temperature: req.body.temperature || 4.0,
                humidity: req.body.humidity || 65.0
            };
            
            const result = await logisticsService.deliverBatch(
                batchNo,
                driverId,
                locationData,
                monitoringData
            );
            
            return response.success(res, result, '送达成功');
            
        } catch (error) {
            console.error('送达失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取物流跟踪信息
     */
    async getTrackingInfo(req, res) {
        try {
            const { batchNo } = req.params;
            
            const tracking = await logisticsService.getTrackingInfo(batchNo);
            
            return response.success(res, tracking);
            
        } catch (error) {
            console.error('获取物流跟踪信息失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取待调度任务
     */
    async getPendingTasks(req, res) {
        try {
            const driverId = req.user?.userId;
            
            const tasks = await logisticsService.getPendingTasks(driverId);
            
            return response.success(res, tasks);
            
        } catch (error) {
            console.error('获取待调度任务失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
}

module.exports = new LogisticsController();
