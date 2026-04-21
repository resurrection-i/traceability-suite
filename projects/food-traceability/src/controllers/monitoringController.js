/**
 * 监控控制器
 * 处理环境监控、温度控制和安全预警相关请求
 */

const weatherService = require('../services/weatherService');
const safetyRulesService = require('../services/safetyRulesService');
const nutritionService = require('../services/nutritionService');
const db = require('../config/database');
const response = require('../utils/response');

class MonitoringController {
  /**
   * 获取实时环境数据
   */
  async getEnvironmentData(req, res) {
    try {
      const { location = 'beijing', zone = 'production' } = req.query;
      
      const environmentData = await weatherService.getFullEnvironmentData(location, zone);
      
      return response.success(res, environmentData, '获取环境数据成功');
    } catch (error) {
      console.error('获取环境数据失败:', error);
      return response.error(res, '获取环境数据失败', 500);
    }
  }

  /**
   * 获取天气数据
   */
  async getWeatherData(req, res) {
    try {
      const { location = 'beijing' } = req.query;
      
      const weather = await weatherService.getWeatherData(location);
      
      return response.success(res, weather, '获取天气数据成功');
    } catch (error) {
      console.error('获取天气数据失败:', error);
      return response.error(res, '获取天气数据失败', 500);
    }
  }

  /**
   * 获取车间传感器数据
   */
  async getSensorData(req, res) {
    try {
      const { zone = 'production' } = req.query;
      
      const sensorData = weatherService.generateWorkshopSensorData(zone);
      
      return response.success(res, sensorData, '获取传感器数据成功');
    } catch (error) {
      console.error('获取传感器数据失败:', error);
      return response.error(res, '获取传感器数据失败', 500);
    }
  }

  /**
   * 获取设备温度数据
   */
  async getDeviceTemperature(req, res) {
    try {
      const { deviceType = 'oven', isWorking = 'true' } = req.query;
      
      const deviceData = weatherService.generateDeviceTemperature(
        deviceType, 
        isWorking === 'true'
      );
      
      return response.success(res, deviceData, '获取设备温度成功');
    } catch (error) {
      console.error('获取设备温度失败:', error);
      return response.error(res, '获取设备温度失败', 500);
    }
  }

  /**
   * 获取24小时历史监控数据
   */
  async get24HourHistory(req, res) {
    try {
      const { location = 'beijing' } = req.query;
      
      const historyData = await weatherService.generate24HourHistory(location);
      
      return response.success(res, historyData, '获取历史数据成功');
    } catch (error) {
      console.error('获取历史数据失败:', error);
      return response.error(res, '获取历史数据失败', 500);
    }
  }

  /**
   * 安全检查
   */
  async safetyCheck(req, res) {
    try {
      const { productType, stage, temperature, humidity, duration } = req.body;
      
      if (!productType || !stage) {
        return response.error(res, '产品类型和阶段不能为空', 400);
      }

      const checkResult = safetyRulesService.comprehensiveSafetyCheck({
        productType,
        stage,
        temperature,
        humidity,
        duration
      });
      
      return response.success(res, checkResult, '安全检查完成');
    } catch (error) {
      console.error('安全检查失败:', error);
      return response.error(res, '安全检查失败', 500);
    }
  }

  /**
   * 获取产品安全规则
   */
  async getProductRules(req, res) {
    try {
      const { productType } = req.params;
      
      const rules = safetyRulesService.getProductRules(productType);
      
      if (!rules) {
        return response.error(res, '未找到该产品类型的规则', 404);
      }
      
      return response.success(res, rules, '获取产品规则成功');
    } catch (error) {
      console.error('获取产品规则失败:', error);
      return response.error(res, '获取产品规则失败', 500);
    }
  }

  /**
   * 获取所有支持的产品类型
   */
  async getSupportedProducts(req, res) {
    try {
      const products = safetyRulesService.getSupportedProductTypes();
      
      return response.success(res, products, '获取产品类型成功');
    } catch (error) {
      console.error('获取产品类型失败:', error);
      return response.error(res, '获取产品类型失败', 500);
    }
  }

  /**
   * 获取CCP关键控制点
   */
  async getCCPPoints(req, res) {
    try {
      const ccpPoints = safetyRulesService.getCCPPoints();
      
      return response.success(res, ccpPoints, '获取CCP控制点成功');
    } catch (error) {
      console.error('获取CCP控制点失败:', error);
      return response.error(res, '获取CCP控制点失败', 500);
    }
  }

  /**
   * 计算保质期
   */
  async calculateShelfLife(req, res) {
    try {
      const { productType, storageTemp, storageHumidity } = req.body;
      
      if (!productType) {
        return response.error(res, '产品类型不能为空', 400);
      }

      const shelfLife = safetyRulesService.calculateShelfLife(
        productType,
        storageTemp || 25,
        storageHumidity || 60
      );
      
      return response.success(res, shelfLife, '保质期计算成功');
    } catch (error) {
      console.error('保质期计算失败:', error);
      return response.error(res, '保质期计算失败', 500);
    }
  }

  /**
   * 生成批次安全报告
   */
  async generateSafetyReport(req, res) {
    try {
      const { batchNo } = req.params;
      
      const [batchRows] = await db.query(
        'SELECT * FROM batches WHERE batch_no = ?',
        [batchNo]
      );
      
      if (batchRows.length === 0) {
        return response.error(res, '批次不存在', 404);
      }

      const [recordRows] = await db.query(
        'SELECT * FROM trace_records WHERE batch_no = ? ORDER BY created_at',
        [batchNo]
      );

      const report = safetyRulesService.generateSafetyReport(
        batchRows[0],
        recordRows
      );
      
      return response.success(res, report, '安全报告生成成功');
    } catch (error) {
      console.error('生成安全报告失败:', error);
      return response.error(res, '生成安全报告失败', 500);
    }
  }

  /**
   * 计算营养成分
   */
  async calculateNutrition(req, res) {
    try {
      const { ingredients } = req.body;
      
      if (!ingredients || !Array.isArray(ingredients)) {
        return response.error(res, '原料列表格式错误', 400);
      }

      const nutrition = nutritionService.calculateNutrition(ingredients);
      
      return response.success(res, nutrition, '营养成分计算成功');
    } catch (error) {
      console.error('营养成分计算失败:', error);
      return response.error(res, '营养成分计算失败', 500);
    }
  }

  /**
   * 获取标准营养成分
   */
  async getStandardNutrition(req, res) {
    try {
      const { productType } = req.params;
      
      const nutrition = nutritionService.getStandardNutrition(productType);
      
      if (!nutrition) {
        return response.error(res, '未找到该产品类型的标准配方', 404);
      }
      
      return response.success(res, nutrition, '获取标准营养成分成功');
    } catch (error) {
      console.error('获取标准营养成分失败:', error);
      return response.error(res, '获取标准营养成分失败', 500);
    }
  }

  /**
   * 检查过敏原
   */
  async checkAllergens(req, res) {
    try {
      const { ingredients } = req.body;
      
      if (!ingredients || !Array.isArray(ingredients)) {
        return response.error(res, '原料列表格式错误', 400);
      }

      const allergenInfo = nutritionService.checkAllergens(ingredients);
      
      return response.success(res, allergenInfo, '过敏原检查完成');
    } catch (error) {
      console.error('过敏原检查失败:', error);
      return response.error(res, '过敏原检查失败', 500);
    }
  }

  /**
   * 生成营养标签
   */
  async generateNutritionLabel(req, res) {
    try {
      const { productType } = req.params;
      
      const nutrition = nutritionService.getStandardNutrition(productType);
      
      if (!nutrition) {
        return response.error(res, '未找到该产品类型', 404);
      }

      const label = nutritionService.generateNutritionLabel(nutrition);
      
      return response.success(res, label, '营养标签生成成功');
    } catch (error) {
      console.error('生成营养标签失败:', error);
      return response.error(res, '生成营养标签失败', 500);
    }
  }

  /**
   * 获取所有原料列表
   */
  async getAllIngredients(req, res) {
    try {
      const ingredients = nutritionService.getAllIngredients();
      
      return response.success(res, ingredients, '获取原料列表成功');
    } catch (error) {
      console.error('获取原料列表失败:', error);
      return response.error(res, '获取原料列表失败', 500);
    }
  }

  /**
   * 实时监控面板数据
   */
  async getMonitoringDashboard(req, res) {
    try {
      const { batchNo } = req.query;
      
      const weather = await weatherService.getWeatherData('beijing');
      const workshop = weatherService.generateWorkshopSensorData('production');
      const oven = weatherService.generateDeviceTemperature('oven', true);
      const fermentationBox = weatherService.generateDeviceTemperature('fermentationBox', true);

      let batchInfo = null;
      let safetyCheck = null;

      if (batchNo) {
        const [batchRows] = await db.query(
          'SELECT * FROM batches WHERE batch_no = ?',
          [batchNo]
        );
        
        if (batchRows.length > 0) {
          batchInfo = batchRows[0];
          
          safetyCheck = safetyRulesService.comprehensiveSafetyCheck({
            productType: batchInfo.product_type,
            stage: 'production',
            temperature: workshop.temperature,
            humidity: workshop.humidity
          });
        }
      }

      const dashboardData = {
        timestamp: new Date(),
        environment: {
          outdoor: weather,
          indoor: workshop
        },
        devices: {
          oven: oven,
          fermentationBox: fermentationBox
        },
        batch: batchInfo,
        safety: safetyCheck,
        alerts: []
      };

      if (workshop.status === 'warning') {
        dashboardData.alerts.push({
          level: 'warning',
          message: '车间环境异常，请检查',
          timestamp: new Date()
        });
      }

      if (safetyCheck && safetyCheck.overall === 'danger') {
        dashboardData.alerts.push({
          level: 'danger',
          message: '安全检查未通过，请立即处理',
          timestamp: new Date()
        });
      }

      return response.success(res, dashboardData, '获取监控面板数据成功');
    } catch (error) {
      console.error('获取监控面板数据失败:', error);
      return response.error(res, '获取监控面板数据失败', 500);
    }
  }
}

module.exports = new MonitoringController();
