/**
 * 用户控制器
 */
const userService = require('../services/userService');
const response = require('../utils/response');
const { logUserAction } = require('../utils/logger');

class UserController {
    /**
     * 用户注册
     */
    async register(req, res) {
        try {
            const userData = req.body;
            
            // 验证必填字段
            if (!userData.username || !userData.password || !userData.realName || !userData.role) {
                return response.error(res, '缺少必填字段');
            }
            
            const result = await userService.register(userData);
            return response.success(res, result, '注册成功', 201);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 用户登录
     */
    async login(req, res) {
        try {
            const { username, password } = req.body;
            
            if (!username || !password) {
                return response.error(res, '用户名和密码不能为空');
            }
            
            const user = await userService.login(username, password);
            
            // 记录登录日志
            await logUserAction(
                user.user_id,
                user.real_name,
                `用户 ${user.real_name || user.username} 登录系统`,
                `角色：${user.role}，用户名：${user.username}`,
                req
            );
            
            return response.success(res, user, '登录成功');
        } catch (error) {
            return response.error(res, error.message);
        }
    }
    
    /**
     * 获取用户信息
     */
    async getUserInfo(req, res) {
        try {
            const { userId } = req.params;
            
            const user = await userService.findById(userId);
            
            if (!user) {
                return response.notFound(res, '用户不存在');
            }
            
            return response.success(res, user);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取所有用户
     */
    async getAllUsers(req, res) {
        try {
            const { role, status } = req.query;
            
            const users = await userService.getAllUsers(role, status);
            return response.success(res, users);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 更新用户信息
     */
    async updateUser(req, res) {
        try {
            const { userId } = req.params;
            const updateData = req.body;
            
            const user = await userService.updateUser(userId, updateData);
            return response.success(res, user, '更新成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 更新用户状态
     */
    async updateStatus(req, res) {
        try {
            const { userId } = req.params;
            const { status } = req.body;
            
            if (!status) {
                return response.error(res, '状态不能为空');
            }
            
            const user = await userService.updateStatus(userId, status);
            return response.success(res, user, '状态更新成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 获取用户积分记录
     */
    async getPointsLog(req, res) {
        try {
            const { userId } = req.params;
            const { limit = 50 } = req.query;
            
            const logs = await userService.getPointsLog(userId, parseInt(limit));
            return response.success(res, logs);
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
    
    /**
     * 删除用户
     */
    async deleteUser(req, res) {
        try {
            const { userId } = req.params;
            
            await userService.deleteUser(userId);
            return response.success(res, null, '删除成功');
        } catch (error) {
            return response.serverError(res, error.message, error);
        }
    }
}

module.exports = new UserController();
