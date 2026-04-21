/**
 * 二维码生成工具
 */
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

/**
 * 获取服务器地址（后端）
 */
function getServerUrl() {
    // 优先使用环境变量
    if (process.env.SERVER_URL) {
        return process.env.SERVER_URL;
    }
    
    // 自动获取本机 IP
    const os = require('os');
    const interfaces = os.networkInterfaces();
    
    // 查找无线网卡 IP
    for (const name of Object.keys(interfaces)) {
        if (name.includes('WLAN') || name.includes('Wi-Fi') || name.includes('无线')) {
            const iface = interfaces[name];
            for (const addr of iface) {
                if (addr.family === 'IPv4' && !addr.internal) {
                    const ip = addr.address;
                    console.log(`检测到无线网卡 IP: ${ip}`);
                    return `http://${ip}:3000`;
                }
            }
        }
    }
    
    // 查找其他网卡 IP（排除虚拟网卡）
    for (const name of Object.keys(interfaces)) {
        if (!name.includes('VMware') && !name.includes('VirtualBox') && !name.includes('Hyper-V')) {
            const iface = interfaces[name];
            for (const addr of iface) {
                if (addr.family === 'IPv4' && !addr.internal) {
                    const ip = addr.address;
                    console.log(`检测到网卡 IP: ${ip}`);
                    return `http://${ip}:3000`;
                }
            }
        }
    }
    
    // 默认使用 localhost
    console.log('未检测到有效 IP，使用 localhost');
    return 'http://localhost:3000';
}

/**
 * 获取前端地址（用于二维码）
 */
function getFrontendUrl() {
    // 优先使用环境变量
    if (process.env.FRONTEND_URL) {
        console.log(`✅ 使用环境变量 FRONTEND_URL: ${process.env.FRONTEND_URL}`);
        return process.env.FRONTEND_URL;
    }
    
    // 自动获取本机 IP
    const os = require('os');
    const interfaces = os.networkInterfaces();
    
    // 1. 优先查找 WLAN 网卡（直接匹配）
    if (interfaces['WLAN']) {
        for (const addr of interfaces['WLAN']) {
            if (addr.family === 'IPv4' && !addr.internal) {
                const ip = addr.address;
                console.log(`✅ 检测到 WLAN 网卡 IP: ${ip}`);
                return `http://${ip}:8080`;
            }
        }
    }
    
    // 2. 查找其他无线网卡
    for (const name of Object.keys(interfaces)) {
        if (name.includes('WLAN') || name.includes('Wi-Fi') || name.includes('无线')) {
            const iface = interfaces[name];
            for (const addr of iface) {
                if (addr.family === 'IPv4' && !addr.internal) {
                    const ip = addr.address;
                    console.log(`✅ 检测到无线网卡 IP: ${ip}`);
                    return `http://${ip}:8080`;
                }
            }
        }
    }
    
    // 3. 查找其他非虚拟网卡
    for (const name of Object.keys(interfaces)) {
        if (!name.includes('VMware') && !name.includes('VirtualBox') && !name.includes('Hyper-V') && !name.includes('Loopback')) {
            const iface = interfaces[name];
            for (const addr of iface) {
                if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('169.254')) {
                    const ip = addr.address;
                    console.log(`✅ 检测到网卡 IP: ${ip}`);
                    return `http://${ip}:8080`;
                }
            }
        }
    }
    
    // 4. 默认值（更新为当前IP）
    console.log('⚠️ 未检测到有效 IP，使用默认值');
    return 'http://192.168.182.23:8080';
}

/**
 * 生成二维码
 * @param {string} batchNo - 批次号
 * @param {string} baseUrl - 基础URL（可选，默认自动获取）
 * @returns {Promise<string>} 二维码URL
 */
async function generateQRCode(batchNo, baseUrl) {
    try {
        // 使用前端地址生成二维码
        const frontendUrl = baseUrl || getFrontendUrl();
        
        // 前端溯源查询页面路径
        const queryUrl = `${frontendUrl}/trace-query?batch=${batchNo}`;
        
        console.log(`✅ 生成二维码 URL: ${queryUrl}`);
        
        // 生成二维码数据URL
        const qrDataUrl = await QRCode.toDataURL(queryUrl, {
            errorCorrectionLevel: 'M',
            type: 'image/png',
            quality: 0.92,
            margin: 1,
            width: 300,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        });
        
        return qrDataUrl;
    } catch (error) {
        console.error('生成二维码失败:', error);
        throw error;
    }
}

/**
 * 生成二维码并保存为文件
 * @param {string} batchNo - 批次号
 * @param {string} baseUrl - 基础URL（可选，默认自动获取）
 * @returns {Promise<string>} 文件路径
 */
async function generateQRCodeFile(batchNo, baseUrl) {
    try {
        // 使用前端地址生成二维码
        const frontendUrl = baseUrl || getFrontendUrl();
        
        // 前端溯源查询页面路径
        const queryUrl = `${frontendUrl}/trace-query?batch=${batchNo}`;
        
        console.log(`✅ 生成二维码文件 URL: ${queryUrl}`);
        
        // 确保目录存在
        const qrDir = path.join(__dirname, '../../public/qrcodes');
        if (!fs.existsSync(qrDir)) {
            fs.mkdirSync(qrDir, { recursive: true });
        }
        
        // 文件路径
        const filePath = path.join(qrDir, `${batchNo}.png`);
        
        // 生成二维码文件
        await QRCode.toFile(filePath, queryUrl, {
            errorCorrectionLevel: 'M',
            type: 'png',
            quality: 0.92,
            margin: 1,
            width: 300,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        });
        
        return `/qrcodes/${batchNo}.png`;
    } catch (error) {
        console.error('生成二维码文件失败:', error);
        throw error;
    }
}

/**
 * 批量生成二维码
 * @param {Array<string>} batchNos - 批次号数组
 * @param {string} baseUrl - 基础URL（可选，默认自动获取）
 * @returns {Promise<Object>} 结果对象
 */
async function generateBatchQRCodes(batchNos, baseUrl) {
    const results = {
        success: [],
        failed: []
    };
    
    // 如果没有提供 baseUrl，自动获取
    const serverUrl = baseUrl || getServerUrl();
    
    for (const batchNo of batchNos) {
        try {
            const qrUrl = await generateQRCodeFile(batchNo, serverUrl);
            results.success.push({ batchNo, qrUrl });
        } catch (error) {
            results.failed.push({ batchNo, error: error.message });
        }
    }
    
    return results;
}

module.exports = {
    generateQRCode,
    generateQRCodeFile,
    generateBatchQRCodes,
    getServerUrl,
    getFrontendUrl
};
