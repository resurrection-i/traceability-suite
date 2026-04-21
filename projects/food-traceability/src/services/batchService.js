/**
 * 批次服务模块
 */
const db = require('../config/database');
const { generateBatchNo } = require('../utils/hash');
const { generateQRCode, generateQRCodeFile } = require('../utils/qrcode');

class BatchService {
    /**
     * 创建新批次
     */
    async createBatch(batchData) {
        const {
            batchNo,
            productName,
            productType,
            producerId,
            productionDate,
            expiryDate,
            quantity,
            unit
        } = batchData;
        
        // 如果没有提供批次号，自动生成
        const finalBatchNo = batchNo || generateBatchNo(productType || 'BATCH');
        
        // 检查批次号是否已存在
        const existing = await this.findByBatchNo(finalBatchNo);
        if (existing) {
            throw new Error('批次号已存在');
        }
        
        // 生成二维码
        const qrCodeUrl = await generateQRCodeFile(finalBatchNo);
        
        const sql = `
            INSERT INTO batches 
            (batch_no, product_name, product_type, producer_id, production_date, expiry_date, quantity, unit, qr_code_url, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'producing')
        `;
        
        await db.query(sql, [
            finalBatchNo,
            productName,
            productType,
            producerId,
            productionDate,
            expiryDate,
            quantity,
            unit || '件',
            qrCodeUrl
        ]);
        
        return await this.findByBatchNo(finalBatchNo);
    }
    
    /**
     * 根据批次号查找批次
     */
    async findByBatchNo(batchNo) {
        const sql = `
            SELECT b.*, u.real_name as producer_name, u.company_name as producer_company
            FROM batches b
            LEFT JOIN users u ON b.producer_id = u.user_id
            WHERE b.batch_no = ?
        `;
        const batches = await db.query(sql, [batchNo]);
        return batches[0] || null;
    }
    
    /**
     * 获取批次列表
     */
    async getBatches(filters = {}) {
        let sql = `
            SELECT b.*, u.real_name as producer_name, u.company_name as producer_company,
                   (SELECT tr.data_content 
                    FROM trace_records tr 
                    WHERE tr.batch_no = b.batch_no 
                    AND tr.stage = 'quality_check' 
                    LIMIT 1) as quality_data
            FROM batches b
            LEFT JOIN users u ON b.producer_id = u.user_id
            WHERE 1=1
        `;
        const params = [];
        
        if (filters.producerId) {
            sql += ' AND b.producer_id = ?';
            params.push(filters.producerId);
        }
        
        if (filters.status) {
            sql += ' AND b.status = ?';
            params.push(filters.status);
        }
        
        if (filters.productType) {
            sql += ' AND b.product_type = ?';
            params.push(filters.productType);
        }
        
        if (filters.startDate) {
            sql += ' AND b.production_date >= ?';
            params.push(filters.startDate);
        }
        
        if (filters.endDate) {
            sql += ' AND b.production_date <= ?';
            params.push(filters.endDate);
        }
        
        sql += ' ORDER BY b.created_at DESC';
        
        if (filters.limit) {
            const limitValue = parseInt(filters.limit);
            sql += ` LIMIT ${limitValue}`;
        }
        
        const batches = await db.query(sql, params);
        
        // 处理每个批次，解析质检照片
        return batches.map(batch => {
            if (batch.quality_data) {
                try {
                    const qualityData = JSON.parse(batch.quality_data);
                    // 提取质检照片数组
                    if (qualityData.quality && qualityData.quality.images) {
                        batch.quality_images = qualityData.quality.images;
                    }
                } catch (e) {
                    console.error('解析质检数据失败:', e);
                }
                // 删除原始的 quality_data 字段
                delete batch.quality_data;
            }
            return batch;
        });
    }
    
    /**
     * 更新批次状态
     */
    async updateStatus(batchNo, status, reason = null) {
        const validStatuses = ['producing', 'in_transit', 'on_sale', 'sold_out', 'recalled', 'completed', 'quality_failed', 'off_shelf', 'arrived'];
        if (!validStatuses.includes(status)) {
            throw new Error('无效的批次状态');
        }
        
        const sql = 'UPDATE batches SET status = ?, updated_at = NOW() WHERE batch_no = ?';
        await db.query(sql, [status, batchNo]);
        
        // 如果提供了原因，记录操作日志（可选）
        if (reason) {
            console.log(`[批次${batchNo}] 状态更新为 ${status}，原因: ${reason}`);
        }
        
        return await this.findByBatchNo(batchNo);
    }
    
    /**
     * 调整批次价格
     */
    async updatePrice(batchNo, price, reason = null) {
        const batch = await this.findByBatchNo(batchNo);
        if (!batch) {
            throw new Error('批次不存在');
        }
        
        const sql = 'UPDATE batches SET price = ?, updated_at = NOW() WHERE batch_no = ?';
        await db.query(sql, [price, batchNo]);
        
        // 记录价格调整日志
        if (reason) {
            console.log(`[批次${batchNo}] 价格从 ¥${batch.price || 0} 调整为 ¥${price}，原因: ${reason}`);
        }
        
        return await this.findByBatchNo(batchNo);
    }
    
    /**
     * 更新批次信息
     */
    async updateBatch(batchNo, updateData) {
        const allowedFields = ['product_name', 'product_type', 'quantity', 'unit', 'expiry_date'];
        const updates = [];
        const params = [];
        
        for (const [key, value] of Object.entries(updateData)) {
            if (allowedFields.includes(key) && value !== undefined) {
                updates.push(`${key} = ?`);
                params.push(value);
            }
        }
        
        if (updates.length === 0) {
            throw new Error('没有可更新的字段');
        }
        
        params.push(batchNo);
        const sql = `UPDATE batches SET ${updates.join(', ')} WHERE batch_no = ?`;
        
        await db.query(sql, params);
        return await this.findByBatchNo(batchNo);
    }
    
    /**
     * 获取批次统计信息
     */
    async getStatistics(producerId = null) {
        let sql = `
            SELECT 
                COUNT(*) as total_batches,
                SUM(CASE WHEN status = 'producing' THEN 1 ELSE 0 END) as producing,
                SUM(CASE WHEN status = 'in_transit' THEN 1 ELSE 0 END) as in_transit,
                SUM(CASE WHEN status = 'on_sale' THEN 1 ELSE 0 END) as on_sale,
                SUM(CASE WHEN status = 'sold_out' THEN 1 ELSE 0 END) as sold_out,
                SUM(CASE WHEN status = 'recalled' THEN 1 ELSE 0 END) as recalled,
                SUM(quantity) as total_quantity
            FROM batches
        `;
        
        if (producerId) {
            sql += ' WHERE producer_id = ?';
            const stats = await db.query(sql, [producerId]);
            return stats[0];
        } else {
            const stats = await db.query(sql);
            return stats[0];
        }
    }
    
    /**
     * 删除批次
     */
    async deleteBatch(batchNo) {
        // 先删除相关的溯源记录
        await db.query('DELETE FROM trace_records WHERE batch_no = ?', [batchNo]);
        
        // 删除批次
        const sql = 'DELETE FROM batches WHERE batch_no = ?';
        await db.query(sql, [batchNo]);
        
        return true;
    }
    
    /**
     * 重新生成二维码
     */
    async regenerateQRCode(batchNo) {
        const batch = await this.findByBatchNo(batchNo);
        if (!batch) {
            throw new Error('批次不存在');
        }
        
        const qrCodeUrl = await generateQRCodeFile(batchNo);
        
        const sql = 'UPDATE batches SET qr_code_url = ? WHERE batch_no = ?';
        await db.query(sql, [qrCodeUrl, batchNo]);
        
        return qrCodeUrl;
    }
}

module.exports = new BatchService();
