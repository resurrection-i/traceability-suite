/**
 * 用户路由
 */
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// 用户注册
router.post('/register', userController.register.bind(userController));

// 用户登录
router.post('/login', userController.login.bind(userController));

// 获取所有用户
router.get('/list', userController.getAllUsers.bind(userController));

// 获取用户信息
router.get('/:userId', userController.getUserInfo.bind(userController));

// 更新用户信息
router.put('/:userId', userController.updateUser.bind(userController));

// 更新用户状态
router.patch('/:userId/status', userController.updateStatus.bind(userController));

// 获取用户积分记录
router.get('/:userId/points', userController.getPointsLog.bind(userController));

// 删除用户
router.delete('/:userId', userController.deleteUser.bind(userController));

module.exports = router;
