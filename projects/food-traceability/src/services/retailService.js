/**
 * 零售服务
 * 实现智能上架和销售统计
 */
const db = require('../config/database');
const crypto = require('crypto');

class RetailService {
    /**
     * 入库确认
     * 零售商确认收货并入库
     */
    async confirmReceipt(batchNo, retailerId, inspectionData, environmentData) {
        try {
            // 1. 查询批次信息
            const batchSql = 'SELECT * FROM batches WHERE batch_no = ?';
            const batches = await db.query(batchSql, [batchNo]);
            
            if (batches.length === 0) {
                throw new Error('批次不存在');
            }
            
            const batch = batches[0];
            
            if (batch.status !== 'arrived') {
                throw new Error(`批次状态不正确，当前状态：${batch.status}，需要arrived状态`);
            }
            
            // 2. 查询零售商信息
            const retailerSql = 'SELECT user_id, real_name, company_name FROM users WHERE user_id = ? AND role = "retailer"';
            const retailers = await db.query(retailerSql, [retailerId]);
            
            if (retailers.length === 0) {
                throw new Error('零售商不存在或非零售角色');
            }
            
            const retailer = retailers[0];
            
            // 3. 自动获取入库信息
            const receiptTime = new Date();
            const receiptLocation = environmentData.location || retailer.company_name || '零售门店';
            const receiptLat = environmentData.lat || 39.9042;
            const receiptLng = environmentData.lng || 116.4074;
            
            // 4. 检验信息（默认通过，可由零售商手动修改）
            const packageIntact = inspectionData.packageIntact !== false;
            const qualityCheck = inspectionData.qualityCheck !== false;
            const temperatureCheck = inspectionData.temperature || 4.0;
            const inspectionNotes = inspectionData.notes || '入库检验通过';
            
            // 5. 货架环境（从Monitoring.vue获取）
            const shelfTemperature = environmentData.temperature || 20.0;
            const shelfHumidity = environmentData.humidity || 60.0;
            const storageCondition = environmentData.condition || '常温货架';
            
            // 6. 创建入库记录
            const receiptSql = `
                INSERT INTO retail_receipt 
                (batch_no, retailer_id, retailer_name, 
                 receipt_time, receipt_location, receipt_lat, receipt_lng,
                 package_intact, quality_check, temperature_check, inspection_notes,
                 shelf_temperature, shelf_humidity, storage_condition,
                 status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')
            `;
            
            const result = await db.query(receiptSql, [
                batchNo,
                retailerId,
                retailer.company_name || retailer.real_name,
                receiptTime,
                receiptLocation,
                receiptLat,
                receiptLng,
                packageIntact,
                qualityCheck,
                temperatureCheck,
                inspectionNotes,
                shelfTemperature,
                shelfHumidity,
                storageCondition
            ]);
            
            const receiptId = result.insertId;
            
            // 7. 创建溯源记录（retail_receipt阶段）
            const receiptData = {
                batchNo,
                retailerId,
                retailerName: retailer.company_name || retailer.real_name,
                receiptTime,
                receiptLocation,
                coordinates: { lat: receiptLat, lng: receiptLng },
                inspection: {
                    packageIntact,
                    qualityCheck,
                    temperatureCheck,
                    notes: inspectionNotes
                },
                environment: {
                    shelfTemperature,
                    shelfHumidity,
                    storageCondition
                }
            };
            
            const dataHash = crypto.createHash('sha256')
                .update(JSON.stringify(receiptData))
                .digest('hex');
            
            const traceSql = `
                INSERT INTO trace_records 
                (batch_no, stage, uploader_id, data_hash, data_content, blockchain_status)
                VALUES (?, 'retail_receipt', ?, ?, ?, 'pending')
            `;
            
            const traceResult = await db.query(traceSql, [
                batchNo,
                retailerId,
                dataHash,
                JSON.stringify(receiptData)
            ]);
            
            const recordId = traceResult.insertId;
            
            // 8. 自动上链
            try {
                const traceService = require('./traceService');
                const txResult = await traceService.uploadToBlockchain(
                    batchNo,
                    'retail_receipt',
                    dataHash,
                    recordId,
                    retailerId
                );
                
                // 更新入库记录的上链信息
                await db.query(
                    'UPDATE retail_receipt SET receipt_tx_hash = ?, receipt_block_number = ? WHERE receipt_id = ?',
                    [txResult.txHash, txResult.blockNumber, receiptId]
                );
                
                console.log(`✓ 零售入库已上链: 批次 ${batchNo}, 交易哈希: ${txResult.txHash}`);
            } catch (blockchainError) {
                console.error('入库上链失败:', blockchainError.message);
            }
            
            // 9. 不自动更新批次状态，等待零售商手动上架
            
            return {
                receiptId,
                batchNo,
                status: 'confirmed',
                receiptTime,
                receiptLocation,
                retailerName: retailer.company_name || retailer.real_name,
                packageIntact,
                qualityCheck
            };
            
        } catch (error) {
            console.error('入库确认失败:', error);
            throw error;
        }
    }
    
    /**
     * 上架销售
     * 将入库的批次上架到货架
     */
    async putOnShelf(batchNo, retailerId, shelfData) {
        try {
            // 1. 查询入库记录
            const receiptSql = 'SELECT * FROM retail_receipt WHERE batch_no = ? AND retailer_id = ? AND status = "confirmed"';
            const receipts = await db.query(receiptSql, [batchNo, retailerId]);
            
            if (receipts.length === 0) {
                throw new Error('未找到已确认的入库记录');
            }
            
            const receipt = receipts[0];
            
            // 2. 更新入库记录
            const shelvingTime = new Date();
            const shelfLocation = shelfData.location || '货架A-01';
            const displayPrice = shelfData.price || 0;
            
            await db.query(`
                UPDATE retail_receipt 
                SET status = 'on_sale',
                    shelving_time = ?,
                    shelf_location = ?,
                    display_price = ?
                WHERE receipt_id = ?
            `, [shelvingTime, shelfLocation, displayPrice, receipt.receipt_id]);
            
            // 3. 更新批次状态和库存
            await db.query(`
                UPDATE batches 
                SET status = 'on_sale'
                WHERE batch_no = ?
            `, [batchNo]);
            
            // 4. 初始化销售统计
            const batch = await db.query('SELECT * FROM batches WHERE batch_no = ?', [batchNo]);
            if (batch.length > 0) {
                const today = new Date().toISOString().split('T')[0];
                await db.query(`
                    INSERT INTO sales_statistics 
                    (batch_no, product_type, product_name, retailer_id, sale_date, sold_count, sale_amount)
                    VALUES (?, ?, ?, ?, ?, 0, 0.00)
                    ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
                `, [batchNo, batch[0].product_type, batch[0].product_name, retailerId, today]);
            }
            
            console.log(`✓ 批次 ${batchNo} 已上架销售`);
            
            return {
                batchNo,
                status: 'on_sale',
                shelvingTime,
                shelfLocation,
                displayPrice
            };
            
        } catch (error) {
            console.error('上架失败:', error);
            throw error;
        }
    }
    
    /**
     * 获取待入库批次列表
     */
    async getPendingReceipts(retailerId) {
        try {
            const sql = `
                SELECT 
                    b.*,
                    lt.delivery_time,
                    lt.driver_name,
                    lt.avg_temperature,
                    lt.safety_score,
                    u.real_name as producer_name
                FROM batches b
                LEFT JOIN logistics_tracking lt ON b.batch_no = lt.batch_no
                LEFT JOIN users u ON b.producer_id = u.user_id
                WHERE b.status = 'arrived'
                ORDER BY lt.delivery_time DESC
            `;
            
            const batches = await db.query(sql);
            
            return batches;
        } catch (error) {
            console.error('获取待入库批次失败:', error);
            throw error;
        }
    }
    
    /**
     * 获取销售统计数据
     */
    async getSalesStatistics(retailerId, days = 7) {
        try {
            const sql = `
                SELECT 
                    sale_date,
                    SUM(sold_count) as total_sold,
                    SUM(sale_amount) as total_amount,
                    COUNT(DISTINCT batch_no) as batch_count
                FROM sales_statistics
                WHERE retailer_id = ?
                AND sale_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                GROUP BY sale_date
                ORDER BY sale_date ASC
            `;
            
            const stats = await db.query(sql, [retailerId, days]);
            
            return stats;
        } catch (error) {
            console.error('获取销售统计失败:', error);
            throw error;
        }
    }
    
    /**
     * 更新销售数据（消费者购买时调用）
     */
    async recordSale(batchNo, retailerId, quantity, amount) {
        try {
            const today = new Date().toISOString().split('T')[0];
            const currentHour = new Date().getHours();
            
            // 获取批次信息
            const batch = await db.query('SELECT product_type, product_name FROM batches WHERE batch_no = ?', [batchNo]);
            
            if (batch.length === 0) {
                throw new Error('批次不存在');
            }
            
            // 更新或插入销售统计
            await db.query(`
                INSERT INTO sales_statistics 
                (batch_no, product_type, product_name, retailer_id, sale_date, stat_hour, sold_count, sale_amount)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE 
                    sold_count = sold_count + VALUES(sold_count),
                    sale_amount = sale_amount + VALUES(sale_amount)
            `, [
                batchNo,
                batch[0].product_type,
                batch[0].product_name,
                retailerId,
                today,
                currentHour,
                quantity,
                amount
            ]);
            
            // 更新批次库存
            await db.query(`
                UPDATE batches 
                SET quantity = quantity - ?
                WHERE batch_no = ? AND quantity >= ?
            `, [quantity, batchNo, quantity]);
            
            console.log(`✓ 销售记录已更新: 批次 ${batchNo}, 数量 ${quantity}`);
            
            return { success: true };
            
        } catch (error) {
            console.error('记录销售失败:', error);
            throw error;
        }
    }
    
    /**
     * 获取热销产品排行
     */
    async getHotProducts(retailerId, limit = 10) {
        try {
            // 确保参数类型正确，防止NaN
            let validRetailerId = parseInt(retailerId);
            if (isNaN(validRetailerId) || validRetailerId <= 0) {
                validRetailerId = 5; // 默认零售商ID
            }
            
            let validLimit = parseInt(limit);
            if (isNaN(validLimit) || validLimit <= 0) {
                validLimit = 10; // 默认限制10条
            }
            
            console.log(`[getHotProducts] 参数: retailerId=${retailerId} (转换后=${validRetailerId}), limit=${limit} (转换后=${validLimit})`);
            
            // 注意：MySQL prepared statements 不支持 LIMIT ? 占位符，需要直接拼接
            const sql = `
                SELECT 
                    product_type,
                    product_name,
                    SUM(sold_count) as total_sold,
                    SUM(sale_amount) as total_revenue
                FROM sales_statistics
                WHERE retailer_id = ?
                AND sale_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                GROUP BY product_type, product_name
                ORDER BY total_sold DESC
                LIMIT ${validLimit}
            `;
            
            const products = await db.query(sql, [validRetailerId]);
            
            console.log(`[getHotProducts] 查询成功，返回 ${products.length} 条记录`);
            
            return products;
        } catch (error) {
            console.error('[getHotProducts] 查询失败:', error);
            console.error('[getHotProducts] 参数详情:', { retailerId, limit });
            throw error;
        }
    }
}

module.exports = new RetailService();
