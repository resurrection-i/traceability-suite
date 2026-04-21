/**
 * 批次控制器
 */
const batchService = require('../services/batchService');
const blockchainService = require('../services/blockchainService');
const userService = require('../services/userService');
const response = require('../utils/response');

class BatchController {
    /**
     * 创建批次
     */
    async createBatch(req, res) {
        try {
            const batchData = req.body;
            
            // 验证必填字段
            if (!batchData.productName || !batchData.producerId || !batchData.productionDate) {
                return response.error(res, '缺少必填字段');
            }
            
            // 创建批次
            const batch = await batchService.createBatch(batchData);
            
            // 尝试在区块链上创建批次（异步）
            try {
                await blockchainService.createBatchOnChain(batch.batch_no, batch.product_name);
            } catch (error) {
                console.error('区块链创建批次失败:', error.message);
                // 不影响主流程
            }
            
            return response.success(res, batch, '批次创建成功', 201);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取批次详情
     */
    async getBatchDetail(req, res) {
        try {
            const { batchNo } = req.params;
            
            const batch = await batchService.findByBatchNo(batchNo);
            
            if (!batch) {
                return response.notFound(res, '批次不存在');
            }
            
            return response.success(res, batch);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取批次列表
     */
    async getBatches(req, res) {
        try {
            const filters = {
                producerId: req.query.producerId,
                status: req.query.status,
                productType: req.query.productType,
                startDate: req.query.startDate,
                endDate: req.query.endDate,
                limit: req.query.limit
            };
            
            const batches = await batchService.getBatches(filters);
            return response.success(res, batches);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 更新批次状态
     */
    async updateStatus(req, res) {
        try {
            const { batchNo } = req.params;
            const { status, reason } = req.body;
            
            if (!status) {
                return response.error(res, '状态不能为空');
            }
            
            const batch = await batchService.updateStatus(batchNo, status, reason);
            return response.success(res, batch, '状态更新成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 调整批次价格
     */
    async updatePrice(req, res) {
        try {
            const { batchNo } = req.params;
            const { price, reason } = req.body;
            
            if (!price || price <= 0) {
                return response.error(res, '价格必须大于0');
            }
            
            const batch = await batchService.updatePrice(batchNo, price, reason);
            return response.success(res, batch, '价格调整成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 更新批次信息
     */
    async updateBatch(req, res) {
        try {
            const { batchNo } = req.params;
            const updateData = req.body;
            
            const batch = await batchService.updateBatch(batchNo, updateData);
            return response.success(res, batch, '更新成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取批次统计
     */
    async getStatistics(req, res) {
        try {
            const { producerId } = req.query;
            
            const stats = await batchService.getStatistics(producerId);
            return response.success(res, stats);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 删除批次
     */
    async deleteBatch(req, res) {
        try {
            const { batchNo } = req.params;
            
            await batchService.deleteBatch(batchNo);
            return response.success(res, null, '删除成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 重新生成二维码
     */
    async regenerateQRCode(req, res) {
        try {
            const { batchNo } = req.params;
            
            const qrCodeUrl = await batchService.regenerateQRCode(batchNo);
            return response.success(res, { qrCodeUrl }, '二维码生成成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
}

module.exports = new BatchController();
