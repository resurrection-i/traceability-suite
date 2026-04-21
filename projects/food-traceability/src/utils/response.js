/**
 * 统一响应格式工具
 */

/**
 * 成功响应
 * @param {object} res - Express response 对象
 * @param {any} data - 响应数据
 * @param {string} message - 响应消息
 * @param {number} code - 状态码
 */
function success(res, data = null, message = '操作成功', code = 200) {
    return res.status(code).json({
        success: true,
        code,
        message,
        data,
        timestamp: Date.now()
    });
}

/**
 * 失败响应
 * @param {object} res - Express response 对象
 * @param {string} message - 错误消息
 * @param {number} code - 状态码
 * @param {any} error - 错误详情
 */
function error(res, message = '操作失败', code = 400, error = null) {
    return res.status(code).json({
        success: false,
        code,
        message,
        error,
        timestamp: Date.now()
    });
}

/**
 * 分页响应
 * @param {object} res - Express response 对象
 * @param {Array} data - 数据列表
 * @param {number} total - 总数
 * @param {number} page - 当前页
 * @param {number} pageSize - 每页大小
 * @param {string} message - 响应消息
 */
function paginate(res, data, total, page, pageSize, message = '查询成功') {
    return res.status(200).json({
        success: true,
        code: 200,
        message,
        data: {
            list: data,
            pagination: {
                total,
                page: parseInt(page),
                pageSize: parseInt(pageSize),
                totalPages: Math.ceil(total / pageSize)
            }
        },
        timestamp: Date.now()
    });
}

/**
 * 未授权响应
 * @param {object} res - Express response 对象
 * @param {string} message - 错误消息
 */
function unauthorized(res, message = '未授权访问') {
    return error(res, message, 401);
}

/**
 * 禁止访问响应
 * @param {object} res - Express response 对象
 * @param {string} message - 错误消息
 */
function forbidden(res, message = '禁止访问') {
    return error(res, message, 403);
}

/**
 * 未找到响应
 * @param {object} res - Express response 对象
 * @param {string} message - 错误消息
 */
function notFound(res, message = '资源未找到') {
    return error(res, message, 404);
}

/**
 * 服务器错误响应
 * @param {object} res - Express response 对象
 * @param {string} message - 错误消息
 * @param {any} err - 错误对象
 */
function serverError(res, message = '服务器内部错误', err = null) {
    console.error('Server Error:', err);
    return error(res, message, 500, process.env.NODE_ENV === 'development' ? err : null);
}

module.exports = {
    success,
    error,
    paginate,
    unauthorized,
    forbidden,
    notFound,
    serverError
};
