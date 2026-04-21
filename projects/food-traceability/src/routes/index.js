/**
 * 主路由文件
 */
const express = require('express');
const router = express.Router();

// 导入子路由
const userRoutes = require('./userRoutes');
const batchRoutes = require('./batchRoutes');
const traceRoutes = require('./traceRoutes');
const blockchainRoutes = require('./blockchainRoutes');
const logRoutes = require('./logRoutes');
const monitoringRoutes = require('./monitoringRoutes');
const uploadRoutes = require('./uploadRoutes');
const purchaseRoutes = require('./purchaseRoutes');
const logisticsRoutes = require('./logisticsRoutes');
const retailRoutes = require('./retailRoutes');

// 注册子路由
router.use('/user', userRoutes);
router.use('/batch', batchRoutes);
router.use('/trace', traceRoutes);
router.use('/blockchain', blockchainRoutes);
router.use('/logs', logRoutes);
router.use('/monitoring', monitoringRoutes);
router.use('/upload', uploadRoutes);
router.use('/purchase', purchaseRoutes);
router.use('/logistics', logisticsRoutes);
router.use('/retail', retailRoutes);

// 健康检查接口
router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: '服务运行正常',
        timestamp: Date.now()
    });
});

// 根路径
router.get('/', (req, res) => {
    res.json({
        success: true,
        message: '烘焙食品安全轻溯源系统 API',
        version: '2.0.0',
        endpoints: {
            user: '/api/user',
            batch: '/api/batch',
            trace: '/api/trace',
            blockchain: '/api/blockchain',
            monitoring: '/api/monitoring'
        },
        newFeatures: [
            '智能温控监控',
            '安全规则引擎',
            '营养成分分析',
            '实时环境监测'
        ]
    });
});

module.exports = router;
