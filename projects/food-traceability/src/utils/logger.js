/**
 * 日志记录工具
 */
const logController = require('../controllers/logController');

/**
 * 记录用户操作日志
 */
async function logUserAction(userId, userName, action, details, req) {
    try {
        await logController.createLog({
            log_type: 'user_action',
            user_id: userId,
            user_name: userName,
            action: action,
            details: details,
            ip_address: req ? getClientIP(req) : '',
            user_agent: req ? req.headers['user-agent'] : ''
        });
    } catch (error) {
        console.error('记录用户操作日志失败:', error);
    }
}

/**
 * 记录数据上传日志
 */
async function logDataUpload(userId, userName, action, details, req) {
    try {
        await logController.createLog({
            log_type: 'data_upload',
            user_id: userId,
            user_name: userName,
            action: action,
            details: details,
            ip_address: req ? getClientIP(req) : '',
            user_agent: req ? req.headers['user-agent'] : ''
        });
    } catch (error) {
        console.error('记录数据上传日志失败:', error);
    }
}

/**
 * 记录积分变动日志
 */
async function logPointsChange(userId, userName, action, details, req) {
    try {
        await logController.createLog({
            log_type: 'points_change',
            user_id: userId,
            user_name: userName,
            action: action,
            details: details,
            ip_address: req ? getClientIP(req) : '',
            user_agent: req ? req.headers['user-agent'] : ''
        });
    } catch (error) {
        console.error('记录积分变动日志失败:', error);
    }
}

/**
 * 记录系统事件日志
 */
async function logSystemEvent(action, details) {
    try {
        await logController.createLog({
            log_type: 'system_event',
            user_id: null,
            user_name: '系统',
            action: action,
            details: details,
            ip_address: '127.0.0.1',
            user_agent: 'System'
        });
    } catch (error) {
        console.error('记录系统事件日志失败:', error);
    }
}

/**
 * 获取客户端IP地址
 */
function getClientIP(req) {
    let ip = req.headers['x-forwarded-for'] || 
             req.headers['x-real-ip'] || 
             req.connection.remoteAddress || 
             req.socket.remoteAddress ||
             '';
    
    // 处理IPv6地址
    if (ip === '::1' || ip === '::ffff:127.0.0.1') {
        ip = '127.0.0.1'; // 本地访问统一显示为127.0.0.1
    } else if (ip.startsWith('::ffff:')) {
        ip = ip.substring(7); // 去掉IPv6前缀
    }
    
    return ip;
}

module.exports = {
    logUserAction,
    logDataUpload,
    logPointsChange,
    logSystemEvent
};
