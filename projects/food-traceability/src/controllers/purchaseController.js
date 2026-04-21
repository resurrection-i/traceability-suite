/**
 * 购买控制器
 */
const purchaseService = require('../services/purchaseService');
const response = require('../utils/response');

class PurchaseController {
    /**
     * 创建购买记录
     */
    async createPurchase(req, res) {
        try {
            const purchaseData = req.body;
            
            // 验证必填字段
            if (!purchaseData.batchNo || !purchaseData.consumerId || !purchaseData.quantity) {
                return response.error(res, '缺少必填字段');
            }
            
            const result = await purchaseService.createPurchase(purchaseData);
            return response.success(res, result, '购买成功', 201);
        } catch (error) {
            console.error('❌ 购买失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 查询购买记录
     */
    async getPurchase(req, res) {
        try {
            const { id } = req.params;
            const record = await purchaseService.getPurchaseById(id);
            
            if (!record) {
                return response.error(res, '购买记录不存在', 404);
            }
            
            return response.success(res, record);
        } catch (error) {
            console.error('❌ 查询购买记录失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 查询用户购买历史
     */
    async getMyPurchases(req, res) {
        try {
            const { consumerId, limit } = req.query;
            
            // 参数验证和类型转换
            if (!consumerId) {
                return response.error(res, '缺少消费者ID参数');
            }
            
            const validConsumerId = parseInt(consumerId, 10);
            const validLimit = limit ? parseInt(limit, 10) : 20;
            
            // 核心修复：检查是否为非法的 NaN
            if (isNaN(validConsumerId)) {
                console.error('⚠️ 收到非法的 consumerId:', consumerId);
                return response.error(res, '用户ID无效，请重新登录后再查看');
            }
            
            console.log('🔍 Controller接收参数:', { 
                raw: { consumerId, limit },
                parsed: { validConsumerId, validLimit }
            });
            
            const purchases = await purchaseService.getPurchasesByConsumer(validConsumerId, validLimit);
            return response.success(res, purchases);
        } catch (error) {
            console.error('❌ 查询购买历史失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 验证购买凭证
     */
    async verifyPurchase(req, res) {
        try {
            const { txHash } = req.params;
            const result = await purchaseService.verifyPurchase(txHash);
            return response.success(res, result);
        } catch (error) {
            console.error('❌ 验证购买凭证失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取在售商品列表（货架）
     */
    async getOnSaleProducts(req, res) {
        try {
            const { limit = 20 } = req.query;
            const products = await purchaseService.getOnSaleProducts(parseInt(limit));
            return response.success(res, products);
        } catch (error) {
            console.error('❌ 获取货架商品失败:', error);
            return response.serverError(res, error.message, error);
        }
    }
}

module.exports = new PurchaseController();
