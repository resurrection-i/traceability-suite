/**
 * 溯源控制器
 */
const traceService = require('../services/traceService');
const userService = require('../services/userService');
const response = require('../utils/response');

class TraceController {
    /**
     * 上传溯源数据
     */
    async uploadTrace(req, res) {
        try {
            const traceData = req.body;
            
            // 验证必填字段
            if (!traceData.batchNo || !traceData.stage || !traceData.uploaderId || !traceData.dataContent) {
                return response.error(res, '缺少必填字段');
            }
            
            // 验证阶段
            const validStages = ['production', 'production_process', 'quality_check', 'logistics', 'retail'];
            if (!validStages.includes(traceData.stage)) {
                return response.error(res, '无效的阶段类型');
            }
            
            // 上传数据
            const result = await traceService.uploadTrace(traceData);
            
            return response.success(res, result, '数据上传成功', 201);
        } catch (error) {
            console.error('❌ 上传溯源数据失败:', error);
            console.error('请求数据:', JSON.stringify(req.body, null, 2));
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 查询批次溯源信息
     */
    async queryTrace(req, res) {
        try {
            const { batch } = req.query;
            
            if (!batch) {
                return response.error(res, '批次号不能为空');
            }
            
            const traceInfo = await traceService.queryByBatchNo(batch);
            return response.success(res, traceInfo);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 验证数据完整性
     */
    async verifyData(req, res) {
        try {
            const { batchNo } = req.params;
            
            const verificationResult = await traceService.verifyData(batchNo);
            
            return response.success(res, verificationResult, '验证完成');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取记录详情
     */
    async getRecordDetail(req, res) {
        try {
            const { recordId } = req.params;
            
            const record = await traceService.getRecordById(recordId);
            return response.success(res, record);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取溯源统计
     */
    async getStatistics(req, res) {
        try {
            const stats = await traceService.getStatistics();
            return response.success(res, stats);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取用户的上传记录
     */
    async getUserRecords(req, res) {
        try {
            const { userId } = req.params;
            const { limit = 50 } = req.query;
            
            const records = await traceService.getUserRecords(userId, parseInt(limit));
            return response.success(res, records);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
}

module.exports = new TraceController();
