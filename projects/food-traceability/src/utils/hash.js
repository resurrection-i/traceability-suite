/**
 * 哈希工具模块
 */
const crypto = require('crypto');

/**
 * 计算 SHA-256 哈希
 * @param {string|object} data - 要哈希的数据
 * @returns {string} 哈希值（带 0x 前缀）
 */
function calculateHash(data) {
    let dataString;
    
    if (typeof data === 'object') {
        // 对象转 JSON 字符串，确保键的顺序一致
        dataString = JSON.stringify(sortObject(data));
    } else {
        dataString = String(data);
    }
    
    const hash = crypto.createHash('sha256').update(dataString).digest('hex');
    return '0x' + hash;
}

/**
 * 对对象的键进行排序（递归）
 * @param {object} obj - 要排序的对象
 * @returns {object} 排序后的对象
 */
function sortObject(obj) {
    if (typeof obj !== 'object' || obj === null) {
        return obj;
    }
    
    if (Array.isArray(obj)) {
        return obj.map(sortObject);
    }
    
    const sortedObj = {};
    Object.keys(obj).sort().forEach(key => {
        sortedObj[key] = sortObject(obj[key]);
    });
    
    return sortedObj;
}

/**
 * 计算批次数据的哈希
 * @param {object} batchData - 批次数据
 * @returns {string} 哈希值
 */
function calculateBatchHash(batchData) {
    const { batchNo, stage, uploader, timestamp, content } = batchData;
    
    const dataToHash = {
        batchNo,
        stage,
        uploader,
        timestamp: timestamp || Date.now(),
        content: sortObject(content)
    };
    
    return calculateHash(dataToHash);
}

/**
 * 验证哈希是否匹配
 * @param {string|object} data - 原始数据
 * @param {string} expectedHash - 期望的哈希值
 * @returns {boolean} 是否匹配
 */
function verifyHash(data, expectedHash) {
    const calculatedHash = calculateHash(data);
    return calculatedHash.toLowerCase() === expectedHash.toLowerCase();
}

/**
 * 生成唯一批次号
 * @param {string} prefix - 前缀（如 BREAD）
 * @returns {string} 批次号
 */
function generateBatchNo(prefix = 'BATCH') {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${dateStr}${random}`;
}

module.exports = {
    calculateHash,
    calculateBatchHash,
    verifyHash,
    generateBatchNo,
    sortObject
};
