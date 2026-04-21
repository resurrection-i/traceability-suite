/**
 * 购买服务模块
 */
const db = require('../config/database');
const crypto = require('crypto');

class PurchaseService {
    /**
     * 生成模拟区块链交易哈希
     */
    generateTxHash(purchaseData) {
        const data = JSON.stringify(purchaseData) + Date.now();
        return '0x' + crypto.createHash('sha256').update(data).digest('hex');
    }
    
    /**
     * 创建购买记录
     */
    async createPurchase(purchaseData) {
        const { batchNo, consumerId, productName, quantity, unitPrice } = purchaseData;
        
        console.log('📦 创建购买记录:', { batchNo, consumerId, productName, quantity, unitPrice });
        
        // 验证批次是否存在且在售
        const batchSql = 'SELECT * FROM batches WHERE batch_no = ?';
        const batches = await db.query(batchSql, [batchNo]);
        
        console.log('📊 查询批次结果:', batches.length > 0 ? batches[0].status : '未找到批次');
        
        if (batches.length === 0) {
            throw new Error('该产品不存在');
        }
        
        const batch = batches[0];
        
        if (batch.status !== 'on_sale') {
            throw new Error(`该产品暂未上架（当前状态：${batch.status}）`);
        }
        
        // 检查库存
        if (batch.quantity < quantity) {
            throw new Error(`库存不足，当前可售数量：${batch.quantity}`);
        }
        
        // 计算总价
        const totalPrice = quantity * unitPrice;
        
        // 生成购买数据JSON（用于验证）
        const purchaseDataJson = {
            batch_no: batchNo,
            consumer_id: consumerId,
            product_name: productName,
            quantity: quantity,
            unit_price: unitPrice,
            total_price: totalPrice,
            timestamp: new Date().toISOString(),
            batch_info: {
                producer_id: batch.producer_id,
                production_date: batch.production_date,
                expiry_date: batch.expiry_date
            }
        };
        
        // 生成模拟区块链哈希
        const txHash = this.generateTxHash(purchaseDataJson);
        
        try {
            // 1. 插入购买记录
            const insertSql = `
                INSERT INTO purchase_records 
                (batch_no, consumer_id, product_name, quantity, unit_price, total_price, tx_hash, purchase_data)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `;
            
            console.log('📝 准备插入购买记录...');
            const result = await db.query(insertSql, [
                batchNo,
                consumerId,
                productName,
                quantity,
                unitPrice,
                totalPrice,
                txHash,
                JSON.stringify(purchaseDataJson)
            ]);
            
            console.log('✅ 购买记录插入成功，ID:', result.insertId);
            
            // 2. 更新批次库存
            const newQuantity = batch.quantity - quantity;
            const newStatus = newQuantity <= 0 ? 'sold_out' : 'on_sale';
            
            console.log('📦 更新库存:', { 原库存: batch.quantity, 购买数量: quantity, 新库存: newQuantity, 新状态: newStatus });
            
            const updateSql = 'UPDATE batches SET quantity = ?, status = ?, updated_at = NOW() WHERE batch_no = ?';
            await db.query(updateSql, [newQuantity, newStatus, batchNo]);
            
            console.log('✅ 库存更新成功');
            
            // 3. 记录销售统计（实时更新）
            try {
                const retailService = require('./retailService');
                // 从批次信息获取零售商ID（假设批次有retailer_id字段，如果没有则从上架记录获取）
                const retailerSql = 'SELECT retailer_id FROM retail_receipt WHERE batch_no = ? AND status = "on_sale" LIMIT 1';
                const retailers = await db.query(retailerSql, [batchNo]);
                
                if (retailers.length > 0) {
                    await retailService.recordSale(batchNo, retailers[0].retailer_id, quantity, totalPrice);
                    console.log('✅ 销售统计已更新');
                }
            } catch (saleError) {
                console.error('⚠️ 销售统计更新失败（不影响购买）:', saleError.message);
                // 不影响主流程
            }
            
            return {
                purchase_id: result.insertId,
                tx_hash: txHash,
                total_price: totalPrice,
                remaining_quantity: newQuantity,
                purchase_time: new Date().toISOString()
            };
        } catch (error) {
            console.error('❌ 创建购买记录失败:', error);
            throw error;
        }
    }
    
    /**
     * 查询购买记录
     */
    async getPurchaseById(purchaseId) {
        const sql = `
            SELECT pr.*, u.real_name as consumer_name, u.phone as consumer_phone
            FROM purchase_records pr
            LEFT JOIN users u ON pr.consumer_id = u.user_id
            WHERE pr.id = ?
        `;
        const records = await db.query(sql, [purchaseId]);
        return records[0] || null;
    }
    
    /**
     * 查询用户的购买历史
     */
async getPurchasesByConsumer(consumerId, limit) {
    // 1. 强制转换参数，确保安全
    const validConsumerId = Number(consumerId);
    const validLimit = parseInt(limit, 10) || 20;

    // 2. 将 limit 直接写进 SQL 字符串中 (模仿你 getOnSaleProducts 的写法)
    const sql = `
        SELECT * FROM purchase_records 
        WHERE consumer_id = ? 
        ORDER BY created_at DESC 
        LIMIT ${validLimit}
    `;

    try {
        // ✅ 关键修复 1: 改回 db.query
        // ✅ 关键修复 2: 去掉 [rows] 这种解构赋值，因为你的 db.query 看来是直接返回结果数组的
        const rows = await db.query(sql, [validConsumerId]);
        
        console.log(`✅ 成功为用户 ${validConsumerId} 加载了 ${rows.length} 条记录`);
        return rows;
    } catch (error) {
        console.error('📊 SQL执行异常详情:', {
            consumerId: validConsumerId,
            limit: validLimit,
            sql: sql
        });
        throw error;
    }
}
    
    /**
     * 验证购买凭证
     */
    async verifyPurchase(txHash) {
        const sql = 'SELECT * FROM purchase_records WHERE tx_hash = ?';
        const records = await db.query(sql, [txHash]);
        
        if (records.length === 0) {
            return { valid: false, message: '购买凭证不存在' };
        }
        
        const record = records[0];
        return {
            valid: true,
            message: '购买凭证有效',
            data: {
                ...record,
                purchase_data: JSON.parse(record.purchase_data)
            }
        };
    }
    
    /**
     * 获取在售商品列表（货架）
     */
    async getOnSaleProducts(limit = 20) {
        // 确保limit是整数
        const limitInt = parseInt(limit, 10);
        
        const sql = `
            SELECT 
                b.*, 
                u.real_name as producer_name, 
                u.company_name,
                tr.data_content as quality_data
            FROM batches b
            LEFT JOIN users u ON b.producer_id = u.user_id
            LEFT JOIN trace_records tr ON b.batch_no = tr.batch_no AND tr.stage = 'quality_check'
            WHERE b.status = 'on_sale' AND b.quantity > 0
            ORDER BY b.production_date DESC
            LIMIT ${limitInt}
        `;
        
        const results = await db.query(sql);
        
        // 解析质检数据，提取图片URL
        return results.map(product => {
            if (product.quality_data) {
                try {
                    const qualityData = JSON.parse(product.quality_data);
                    // 质检数据结构: { quality: { images: [...] } }
                    product.quality_images = (qualityData.quality && qualityData.quality.images) ? qualityData.quality.images : [];
                } catch (e) {
                    console.error('解析质检数据失败:', e);
                    product.quality_images = [];
                }
                delete product.quality_data; // 删除原始JSON数据
            } else {
                product.quality_images = [];
            }
            return product;
        });
    }
}

module.exports = new PurchaseService();
