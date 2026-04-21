/**
 * 监控路由
 * 环境监控、安全检查、营养分析相关路由
 */

const express = require('express');
const router = express.Router();
const monitoringController = require('../controllers/monitoringController');

// ============================================
// 环境监控相关路由
// ============================================

router.get('/environment', monitoringController.getEnvironmentData);

router.get('/weather', monitoringController.getWeatherData);

router.get('/sensor', monitoringController.getSensorData);

router.get('/device', monitoringController.getDeviceTemperature);

router.get('/dashboard', monitoringController.getMonitoringDashboard);

router.get('/history/24h', monitoringController.get24HourHistory);

// ============================================
// 安全检查相关路由
// ============================================

router.post('/safety/check', monitoringController.safetyCheck);

router.get('/safety/products', monitoringController.getSupportedProducts);

router.get('/safety/rules/:productType', monitoringController.getProductRules);

router.get('/safety/ccp', monitoringController.getCCPPoints);

router.post('/safety/shelf-life', monitoringController.calculateShelfLife);

router.get('/safety/report/:batchNo', monitoringController.generateSafetyReport);

// ============================================
// 营养分析相关路由
// ============================================

router.post('/nutrition/calculate', monitoringController.calculateNutrition);

router.get('/nutrition/standard/:productType', monitoringController.getStandardNutrition);

router.post('/nutrition/allergens', monitoringController.checkAllergens);

router.get('/nutrition/label/:productType', monitoringController.generateNutritionLabel);

router.get('/nutrition/ingredients', monitoringController.getAllIngredients);

module.exports = router;
