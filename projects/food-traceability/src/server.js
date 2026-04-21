/**
 * 主服务器文件
 */
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

// 导入配置
const db = require('./config/database');
const blockchain = require('./config/blockchain');

// 导入路由
const apiRoutes = require('./routes');

// 导入定时任务服务（已禁用，改为实时上链）
// const cronService = require('./services/cronService');

// 创建 Express 应用
const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// 中间件配置
// ============================================

// CORS 配置
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body 解析
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// 请求日志
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// ============================================
// 静态文件服务 - 必须在API路由之前
// ============================================

// 静态文件服务（二维码图片）
app.use('/qrcodes', express.static(path.join(__dirname, '../public/qrcodes')));

// 静态文件服务（上传的图片）
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// 静态文件服务（默认图片）
app.use('/images', express.static(path.join(__dirname, '../frontend/public/images')));

// ============================================
// 路由配置
// ============================================

// API 路由
app.use('/api', apiRoutes);

// 404 处理 - 只处理非静态文件的请求
app.use((req, res) => {
    // 如果是静态文件请求但文件不存在，返回友好提示
    if (req.url.startsWith('/uploads/') || req.url.startsWith('/qrcodes/')) {
        res.status(404).send('文件不存在');
    } else {
        res.status(404).json({
            success: false,
            code: 404,
            message: '接口不存在',
            path: req.url
        });
    }
});

// 错误处理
app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({
        success: false,
        code: 500,
        message: '服务器内部错误',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// ============================================
// 启动服务器
// ============================================

async function startServer() {
    try {
        console.log('\n========================================');
        console.log('烘焙食品安全轻溯源系统 - 后端服务');
        console.log('========================================\n');
        
        // 测试数据库连接
        console.log('正在连接数据库...');
        const dbConnected = await db.testConnection();
        if (!dbConnected) {
            console.error('✗ 数据库连接失败，请检查配置');
            console.log('\n提示：请确保 MySQL 服务已启动，并且已导入 database/schema.sql');
            // 继续启动服务器，但提示用户
        }
        
        // 初始化区块链连接
        console.log('\n正在连接区块链网络...');
        const blockchainConnected = await blockchain.initBlockchain();
        if (!blockchainConnected) {
            console.warn('⚠ 区块链连接失败，部分功能将不可用');
            console.log('提示：请先运行 npm run hardhat:node 启动本地区块链');
            console.log('然后运行 npm run hardhat:deploy 部署合约\n');
        }
        
        // 启动 HTTP 服务器
        app.listen(PORT, () => {
            console.log('\n========================================');
            console.log(`✓ 服务器启动成功！`);
            console.log(`✓ 运行地址: http://localhost:${PORT}`);
            console.log(`✓ API 文档: http://localhost:${PORT}/api`);
            console.log(`✓ 健康检查: http://localhost:${PORT}/api/health`);
            console.log('========================================\n');
            
            console.log('可用的 API 接口：');
            console.log('  用户管理: /api/user');
            console.log('  批次管理: /api/batch');
            console.log('  溯源管理: /api/trace');
            console.log('  区块链:   /api/blockchain');
            console.log('\n✓ 已启用实时自动上链（上传数据时自动上链）');
            console.log('\n按 Ctrl+C 停止服务器\n');
            
            // 定时任务已禁用，改为实时上链
            // if (blockchainConnected) {
            //     cronService.start();
            // } else {
            //     console.log('⚠ 区块链未连接，定时上链任务未启动\n');
            // }
        });
        
    } catch (error) {
        console.error('启动服务器失败:', error);
        process.exit(1);
    }
}

// 优雅关闭
process.on('SIGINT', async () => {
    console.log('\n\n正在关闭服务器...');
    // cronService.stop(); // 已禁用定时任务
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n\n正在关闭服务器...');
    // cronService.stop(); // 已禁用定时任务
    process.exit(0);
});

// 启动服务器
startServer();

module.exports = app;
