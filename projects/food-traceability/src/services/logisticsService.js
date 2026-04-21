/**
 * 物流服务
 * 实现"零输入"一键配送
 */
const db = require('../config/database');
const crypto = require('crypto');

class LogisticsService {
    /**
     * 一键揽收 (Pick up)
     * 自动获取GPS坐标、记录时间、触发上链
     */
    async pickupBatch(batchNo, driverId, locationData) {
        try {
            // 1. 查询批次信息
            const batchSql = 'SELECT * FROM batches WHERE batch_no = ?';
            const batches = await db.query(batchSql, [batchNo]);
            
            if (batches.length === 0) {
                throw new Error('批次不存在');
            }
            
            const batch = batches[0];
            
            if (batch.status !== 'completed') {
                throw new Error(`批次状态不正确，当前状态：${batch.status}，需要completed状态`);
            }
            
            // 2. 查询司机信息
            const driverSql = 'SELECT user_id, real_name, company_name FROM users WHERE user_id = ? AND role = "logistics"';
            const drivers = await db.query(driverSql, [driverId]);
            
            if (drivers.length === 0) {
                throw new Error('司机不存在或非物流角色');
            }
            
            const driver = drivers[0];
            
            // 3. 自动获取GPS坐标（这里使用传入的locationData，实际可调用高德地图API）
            const pickupTime = new Date();
            const pickupLocation = locationData.address || '生产商仓库';
            const pickupLat = locationData.lat || 39.9042; // 默认北京
            const pickupLng = locationData.lng || 116.4074;
            
            // 4. 生成揽收签名哈希
            const pickupData = {
                batchNo,
                driverId,
                pickupTime: pickupTime.toISOString(),
                location: { lat: pickupLat, lng: pickupLng }
            };
            const pickupSignature = crypto.createHash('sha256')
                .update(JSON.stringify(pickupData))
                .digest('hex');
            
            // 5. 创建物流跟踪记录
            const trackingSql = `
                INSERT INTO logistics_tracking 
                (batch_no, logistics_company, driver_id, driver_name, 
                 pickup_time, pickup_location, pickup_lat, pickup_lng, pickup_signature,
                 transport_status, avg_temperature, avg_humidity)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_transit', 4.0, 65.0)
            `;
            
            const result = await db.query(trackingSql, [
                batchNo,
                driver.company_name || '顺丰速运',
                driverId,
                driver.real_name,
                pickupTime,
                pickupLocation,
                pickupLat,
                pickupLng,
                pickupSignature
            ]);
            
            const trackingId = result.insertId;
            
            // 6. 更新批次状态为运输中
            await db.query(
                'UPDATE batches SET status = ? WHERE batch_no = ?',
                ['in_transit', batchNo]
            );
            
            // 7. 创建溯源记录（logistics_pickup阶段）
            const traceData = {
                batchNo,
                driverId: driver.user_id,
                driverName: driver.real_name,
                pickupTime,
                pickupLocation,
                coordinates: { lat: pickupLat, lng: pickupLng },
                signature: pickupSignature
            };
            
            const dataHash = crypto.createHash('sha256')
                .update(JSON.stringify(traceData))
                .digest('hex');
            
            const traceSql = `
                INSERT INTO trace_records 
                (batch_no, stage, uploader_id, data_hash, data_content, blockchain_status)
                VALUES (?, 'logistics_pickup', ?, ?, ?, 'pending')
            `;
            
            const traceResult = await db.query(traceSql, [
                batchNo,
                driverId,
                dataHash,
                JSON.stringify(traceData)
            ]);
            
            const recordId = traceResult.insertId;
            
            // 8. 自动上链
            try {
                const traceService = require('./traceService');
                const txResult = await traceService.uploadToBlockchain(
                    batchNo,
                    'logistics_pickup',
                    dataHash,
                    recordId,
                    driverId
                );
                
                // 更新物流跟踪记录的上链信息
                await db.query(
                    'UPDATE logistics_tracking SET pickup_tx_hash = ?, pickup_block_number = ? WHERE tracking_id = ?',
                    [txResult.txHash, txResult.blockNumber, trackingId]
                );
                
                console.log(`✓ 物流揽收已上链: 批次 ${batchNo}, 交易哈希: ${txResult.txHash}`);
            } catch (blockchainError) {
                console.error('揽收上链失败:', blockchainError.message);
                // 不影响主流程
            }
            
            return {
                trackingId,
                batchNo,
                status: 'in_transit',
                pickupTime,
                pickupLocation,
                driverName: driver.real_name,
                signature: pickupSignature
            };
            
        } catch (error) {
            console.error('揽收失败:', error);
            throw error;
        }
    }
    
    /**
     * 一键送达 (Delivery)
     * 自动获取位置、采集运输数据、触发上链
     */
    async deliverBatch(batchNo, driverId, locationData, monitoringData) {
        try {
            // 1. 查询物流跟踪记录
            const trackingSql = 'SELECT * FROM logistics_tracking WHERE batch_no = ? AND driver_id = ? AND transport_status = "in_transit"';
            const trackings = await db.query(trackingSql, [batchNo, driverId]);
            
            if (trackings.length === 0) {
                throw new Error('未找到运输中的物流记录');
            }
            
            const tracking = trackings[0];
            
            // 2. 自动获取送达位置
            const deliveryTime = new Date();
            const deliveryLocation = locationData.address || '零售商门店';
            const deliveryLat = locationData.lat || 39.9042;
            const deliveryLng = locationData.lng || 116.4074;
            
            // 3. 计算运输时长
            const pickupTime = new Date(tracking.pickup_time);
            const transportDuration = Math.floor((deliveryTime - pickupTime) / 1000 / 60); // 分钟
            
            // 4. 采集运输环境数据（从Monitoring.vue或传入）
            const avgTemperature = monitoringData.temperature || 4.0;
            const avgHumidity = monitoringData.humidity || 65.0;
            
            // 温度合规性检查（冷链要求2-8°C）
            const temperatureCompliant = avgTemperature >= 2 && avgTemperature <= 8;
            
            // 5. 计算安全评分
            let safetyScore = 100.0;
            if (!temperatureCompliant) {
                safetyScore -= 20; // 温度不合规扣20分
            }
            if (transportDuration > 120) { // 超过2小时
                safetyScore -= 10; // 时间过长扣10分
            }
            
            // 6. 生成送达签名
            const deliveryData = {
                batchNo,
                driverId,
                deliveryTime: deliveryTime.toISOString(),
                location: { lat: deliveryLat, lng: deliveryLng },
                temperature: avgTemperature,
                humidity: avgHumidity,
                duration: transportDuration
            };
            const deliverySignature = crypto.createHash('sha256')
                .update(JSON.stringify(deliveryData))
                .digest('hex');
            
            // 7. 更新物流跟踪记录
            await db.query(`
                UPDATE logistics_tracking 
                SET transport_status = 'arrived',
                    delivery_time = ?,
                    delivery_location = ?,
                    delivery_lat = ?,
                    delivery_lng = ?,
                    delivery_signature = ?,
                    avg_temperature = ?,
                    avg_humidity = ?,
                    transport_duration = ?,
                    temperature_compliant = ?,
                    safety_score = ?
                WHERE tracking_id = ?
            `, [
                deliveryTime,
                deliveryLocation,
                deliveryLat,
                deliveryLng,
                deliverySignature,
                avgTemperature,
                avgHumidity,
                transportDuration,
                temperatureCompliant,
                safetyScore,
                tracking.tracking_id
            ]);
            
            // 8. 更新批次状态
            await db.query(
                'UPDATE batches SET status = ? WHERE batch_no = ?',
                ['arrived', batchNo]
            );
            
            // 9. 创建溯源记录（logistics_transit阶段）
            const transitData = {
                batchNo,
                driverId,
                deliveryTime,
                deliveryLocation,
                coordinates: { lat: deliveryLat, lng: deliveryLng },
                environment: {
                    avgTemperature,
                    avgHumidity,
                    temperatureCompliant
                },
                transport: {
                    duration: transportDuration,
                    safetyScore
                },
                signature: deliverySignature
            };
            
            const dataHash = crypto.createHash('sha256')
                .update(JSON.stringify(transitData))
                .digest('hex');
            
            const traceSql = `
                INSERT INTO trace_records 
                (batch_no, stage, uploader_id, data_hash, data_content, blockchain_status)
                VALUES (?, 'logistics_transit', ?, ?, ?, 'pending')
            `;
            
            const traceResult = await db.query(traceSql, [
                batchNo,
                driverId,
                dataHash,
                JSON.stringify(transitData)
            ]);
            
            const recordId = traceResult.insertId;
            
            // 10. 自动上链
            try {
                const traceService = require('./traceService');
                const txResult = await traceService.uploadToBlockchain(
                    batchNo,
                    'logistics_transit',
                    dataHash,
                    recordId,
                    driverId
                );
                
                // 更新物流跟踪记录的送达上链信息
                await db.query(
                    'UPDATE logistics_tracking SET delivery_tx_hash = ?, delivery_block_number = ? WHERE tracking_id = ?',
                    [txResult.txHash, txResult.blockNumber, tracking.tracking_id]
                );
                
                console.log(`✓ 物流送达已上链: 批次 ${batchNo}, 交易哈希: ${txResult.txHash}`);
            } catch (blockchainError) {
                console.error('送达上链失败:', blockchainError.message);
            }
            
            return {
                batchNo,
                status: 'arrived',
                deliveryTime,
                deliveryLocation,
                transportDuration,
                avgTemperature,
                temperatureCompliant,
                safetyScore,
                signature: deliverySignature
            };
            
        } catch (error) {
            console.error('送达失败:', error);
            throw error;
        }
    }
    
    /**
     * 获取批次的物流跟踪信息
     */
    async getTrackingInfo(batchNo) {
        try {
            const sql = `
                SELECT 
                    lt.*,
                    u.real_name as driver_name,
                    u.company_name as logistics_company
                FROM logistics_tracking lt
                LEFT JOIN users u ON lt.driver_id = u.user_id
                WHERE lt.batch_no = ?
                ORDER BY lt.created_at DESC
                LIMIT 1
            `;
            
            const trackings = await db.query(sql, [batchNo]);
            
            return trackings.length > 0 ? trackings[0] : null;
        } catch (error) {
            console.error('获取物流跟踪信息失败:', error);
            throw error;
        }
    }
    
    /**
     * 获取物流商的待调度任务
     */
    async getPendingTasks(driverId) {
        try {
            const sql = `
                SELECT 
                    b.*,
                    u.real_name as producer_name
                FROM batches b
                LEFT JOIN users u ON b.producer_id = u.user_id
                WHERE b.status = 'completed'
                ORDER BY b.created_at DESC
            `;
            
            const batches = await db.query(sql);
            
            return batches;
        } catch (error) {
            console.error('获取待调度任务失败:', error);
            throw error;
        }
    }
}

module.exports = new LogisticsService();
