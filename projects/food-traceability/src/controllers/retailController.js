/**
 * 零售控制器
 */
const retailService = require('../services/retailService');
const response = require('../utils/response');

class RetailController {
    /**
     * 入库确认
     */
    async confirmReceipt(req, res) {
        try {
            const { batchNo } = req.body;
            // 从认证中间件获取，如果没有则使用默认零售商ID
            const retailerId = req.user?.userId || req.body.retailerId || 4; // 默认零售商ID (retailer01)
            
            if (!batchNo) {
                return response.error(res, '缺少批次号');
            }
            
            // 检验信息（默认通过）
            const inspectionData = {
                packageIntact: req.body.packageIntact !== false,
                qualityCheck: req.body.qualityCheck !== false,
                temperature: req.body.temperature || 4.0,
                notes: req.body.notes || '入库检验通过'
            };
            
            // 货架环境数据
            const environmentData = {
                location: req.body.location || '零售门店',
                lat: req.body.lat || 39.9042,
                lng: req.body.lng || 116.4074,
                temperature: req.body.shelfTemperature || 20.0,
                humidity: req.body.shelfHumidity || 60.0,
                condition: req.body.condition || '常温货架'
            };
            
            const result = await retailService.confirmReceipt(
                batchNo,
                retailerId,
                inspectionData,
                environmentData
            );
            
            return response.success(res, result, '入库确认成功');
            
        } catch (error) {
            console.error('入库确认失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 上架销售
     */
    async putOnShelf(req, res) {
        try {
            const { batchNo } = req.body;
            // 从认证中间件获取，如果没有则使用默认零售商ID
            const retailerId = req.user?.userId || req.body.retailerId || 4; // 默认零售商ID (retailer01)
            
            if (!batchNo) {
                return response.error(res, '缺少批次号');
            }
            
            const shelfData = {
                location: req.body.shelfLocation || '货架A-01',
                price: req.body.price || 0
            };
            
            const result = await retailService.putOnShelf(batchNo, retailerId, shelfData);
            
            return response.success(res, result, '上架成功');
            
        } catch (error) {
            console.error('上架失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取待入库批次列表
     */
    async getPendingReceipts(req, res) {
        try {
            const retailerId = req.user?.userId || req.query.retailerId || 4; // 默认零售商ID (retailer01)
            
            const batches = await retailService.getPendingReceipts(retailerId);
            
            return response.success(res, batches);
            
        } catch (error) {
            console.error('获取待入库批次失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取销售统计数据
     */
    async getSalesStatistics(req, res) {
        try {
            const retailerId = req.user?.userId || req.query.retailerId || 4; // 默认零售商ID (retailer01)
            const days = parseInt(req.query.days) || 7;
            
            const stats = await retailService.getSalesStatistics(retailerId, days);
            
            return response.success(res, stats);
            
        } catch (error) {
            console.error('获取销售统计失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 记录销售（消费者购买时调用）
     */
    async recordSale(req, res) {
        try {
            const { batchNo, quantity, amount } = req.body;
            const retailerId = req.body.retailerId; // 从购买记录获取
            
            if (!batchNo || !quantity || !amount) {
                return response.error(res, '缺少必要参数');
            }
            
            await retailService.recordSale(batchNo, retailerId, quantity, amount);
            
            return response.success(res, null, '销售记录成功');
            
        } catch (error) {
            console.error('记录销售失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取热销产品排行
     */
    async getHotProducts(req, res) {
        try {
            const retailerId = req.user?.userId || req.query.retailerId || 4; // 默认零售商ID (retailer01)
            const limit = parseInt(req.query.limit) || 10;
            
            const products = await retailService.getHotProducts(retailerId, limit);
            
            return response.success(res, products);
            
        } catch (error) {
            console.error('获取热销产品失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
}

module.exports = new RetailController();
