/**
 * 食品安全规则引擎服务
 * 基于HACCP标准的烘焙食品安全控制
 */

class SafetyRulesService {
  constructor() {
    this.rules = this.initializeSafetyRules();
    this.ccpPoints = this.initializeCCPPoints();
  }

  /**
   * 初始化烘焙食品安全规则
   */
  initializeSafetyRules() {
    return {
      BREAD: {
        name: '面包类',
        production: {
          fermentation: {
            temperature: { min: 35, max: 38, optimal: 37, unit: '°C' },
            humidity: { min: 75, max: 85, optimal: 80, unit: '%' },
            duration: { min: 60, max: 180, optimal: 120, unit: '分钟' }
          },
          proofing: {
            temperature: { min: 28, max: 32, optimal: 30, unit: '°C' },
            humidity: { min: 70, max: 80, optimal: 75, unit: '%' },
            duration: { min: 30, max: 90, optimal: 60, unit: '分钟' }
          },
          baking: {
            temperature: { min: 180, max: 220, optimal: 200, unit: '°C' },
            centerTemp: { min: 75, max: 100, optimal: 85, unit: '°C' },
            duration: { min: 15, max: 35, optimal: 25, unit: '分钟' }
          },
          cooling: {
            temperature: { max: 30, optimal: 25, unit: '°C' },
            duration: { max: 120, optimal: 60, unit: '分钟' }
          }
        },
        storage: {
          temperature: { max: 25, optimal: 20, unit: '°C' },
          humidity: { min: 50, max: 70, optimal: 60, unit: '%' },
          shelfLife: { days: 3, description: '常温保存3天' }
        },
        transport: {
          temperature: { max: 30, optimal: 25, unit: '°C' },
          humidity: { max: 75, optimal: 65, unit: '%' }
        }
      },
      CAKE: {
        name: '蛋糕类',
        production: {
          mixing: {
            temperature: { min: 18, max: 25, optimal: 22, unit: '°C' },
            humidity: { min: 50, max: 70, optimal: 60, unit: '%' }
          },
          baking: {
            temperature: { min: 150, max: 180, optimal: 165, unit: '°C' },
            centerTemp: { min: 75, max: 95, optimal: 85, unit: '°C' },
            duration: { min: 25, max: 50, optimal: 35, unit: '分钟' }
          },
          cooling: {
            temperature: { max: 25, optimal: 20, unit: '°C' },
            duration: { max: 90, optimal: 45, unit: '分钟' }
          }
        },
        storage: {
          temperature: { max: 10, optimal: 5, unit: '°C' },
          humidity: { min: 60, max: 70, optimal: 65, unit: '%' },
          shelfLife: { days: 2, description: '冷藏保存2天' }
        },
        transport: {
          temperature: { max: 10, optimal: 5, unit: '°C' },
          humidity: { max: 70, optimal: 65, unit: '%' }
        }
      },
      COOKIE: {
        name: '饼干类',
        production: {
          mixing: {
            temperature: { min: 18, max: 25, optimal: 22, unit: '°C' }
          },
          baking: {
            temperature: { min: 160, max: 190, optimal: 175, unit: '°C' },
            duration: { min: 10, max: 20, optimal: 15, unit: '分钟' }
          },
          cooling: {
            temperature: { max: 30, optimal: 25, unit: '°C' },
            duration: { max: 60, optimal: 30, unit: '分钟' }
          }
        },
        storage: {
          temperature: { max: 25, optimal: 20, unit: '°C' },
          humidity: { max: 60, optimal: 50, unit: '%' },
          shelfLife: { days: 30, description: '密封保存30天' }
        },
        transport: {
          temperature: { max: 30, optimal: 25, unit: '°C' },
          humidity: { max: 65, optimal: 55, unit: '%' }
        }
      },
      PASTRY: {
        name: '糕点类',
        production: {
          preparation: {
            temperature: { min: 15, max: 22, optimal: 18, unit: '°C' }
          },
          baking: {
            temperature: { min: 170, max: 200, optimal: 185, unit: '°C' },
            duration: { min: 20, max: 40, optimal: 30, unit: '分钟' }
          },
          cooling: {
            temperature: { max: 25, optimal: 20, unit: '°C' }
          }
        },
        storage: {
          temperature: { max: 15, optimal: 10, unit: '°C' },
          humidity: { min: 55, max: 70, optimal: 65, unit: '%' },
          shelfLife: { days: 5, description: '冷藏保存5天' }
        },
        transport: {
          temperature: { max: 15, optimal: 10, unit: '°C' }
        }
      }
    };
  }

  /**
   * 初始化关键控制点（CCP）
   */
  initializeCCPPoints() {
    return {
      CCP1: {
        name: '原料验收',
        description: '冷藏原料温度控制',
        temperature: { max: 4, unit: '°C' },
        critical: true
      },
      CCP2: {
        name: '发酵过程',
        description: '发酵温度和时间控制',
        critical: true
      },
      CCP3: {
        name: '烘焙中心温度',
        description: '确保中心温度达到杀菌要求',
        temperature: { min: 75, unit: '°C' },
        critical: true
      },
      CCP4: {
        name: '冷却过程',
        description: '快速冷却防止细菌滋生',
        critical: true
      },
      CCP5: {
        name: '储存运输',
        description: '全程温度监控',
        critical: true
      }
    };
  }

  /**
   * 检查温度是否在安全范围内
   */
  checkTemperature(productType, stage, subStage, temperature) {
    const rules = this.rules[productType];
    if (!rules || !rules[stage] || !rules[stage][subStage]) {
      return { valid: true, level: 'unknown', message: '未找到对应规则' };
    }

    const tempRule = rules[stage][subStage].temperature;
    if (!tempRule) {
      return { valid: true, level: 'unknown', message: '该阶段无温度要求' };
    }

    const temp = parseFloat(temperature);
    
    if (tempRule.min !== undefined && temp < tempRule.min) {
      return {
        valid: false,
        level: 'danger',
        message: `温度过低！当前${temp}°C，最低要求${tempRule.min}°C`,
        recommendation: `请提高温度至${tempRule.optimal}°C`
      };
    }

    if (tempRule.max !== undefined && temp > tempRule.max) {
      return {
        valid: false,
        level: 'danger',
        message: `温度过高！当前${temp}°C，最高限制${tempRule.max}°C`,
        recommendation: `请降低温度至${tempRule.optimal}°C`
      };
    }

    const optimal = tempRule.optimal;
    if (optimal) {
      const deviation = Math.abs(temp - optimal);
      if (deviation <= 2) {
        return {
          valid: true,
          level: 'excellent',
          message: `温度理想！当前${temp}°C，最佳温度${optimal}°C`,
          recommendation: '保持当前温度'
        };
      } else if (deviation <= 5) {
        return {
          valid: true,
          level: 'good',
          message: `温度良好！当前${temp}°C，建议调整至${optimal}°C`,
          recommendation: `建议微调至最佳温度${optimal}°C`
        };
      }
    }

    return {
      valid: true,
      level: 'normal',
      message: `温度在安全范围内`,
      recommendation: '继续监控'
    };
  }

  /**
   * 检查湿度是否在安全范围内
   */
  checkHumidity(productType, stage, subStage, humidity) {
    const rules = this.rules[productType];
    if (!rules || !rules[stage] || !rules[stage][subStage]) {
      return { valid: true, level: 'unknown', message: '未找到对应规则' };
    }

    const humidityRule = rules[stage][subStage].humidity;
    if (!humidityRule) {
      return { valid: true, level: 'unknown', message: '该阶段无湿度要求' };
    }

    const hum = parseFloat(humidity);
    
    if (humidityRule.min !== undefined && hum < humidityRule.min) {
      return {
        valid: false,
        level: 'warning',
        message: `湿度过低！当前${hum}%，最低要求${humidityRule.min}%`,
        recommendation: `请提高湿度至${humidityRule.optimal}%`
      };
    }

    if (humidityRule.max !== undefined && hum > humidityRule.max) {
      return {
        valid: false,
        level: 'warning',
        message: `湿度过高！当前${hum}%，最高限制${humidityRule.max}%`,
        recommendation: `请降低湿度至${humidityRule.optimal}%`
      };
    }

    return {
      valid: true,
      level: 'normal',
      message: `湿度在安全范围内`,
      recommendation: '继续监控'
    };
  }

  /**
   * 综合安全检查
   */
  comprehensiveSafetyCheck(data) {
    const { productType, stage, temperature, humidity, duration } = data;
    
    const results = {
      overall: 'normal',
      checks: [],
      alerts: [],
      recommendations: [],
      safetyScore: 100
    };

    const productRules = this.rules[productType];
    if (!productRules) {
      results.overall = 'unknown';
      results.alerts.push('未知产品类型，无法进行安全检查');
      return results;
    }

    const stageRules = productRules[stage];
    if (stageRules) {
      for (const [subStage, rules] of Object.entries(stageRules)) {
        if (temperature !== undefined && rules.temperature) {
          const tempCheck = this.checkTemperature(productType, stage, subStage, temperature);
          results.checks.push({
            item: `${subStage}温度`,
            ...tempCheck
          });

          if (!tempCheck.valid) {
            results.alerts.push(tempCheck.message);
            results.recommendations.push(tempCheck.recommendation);
            results.safetyScore -= tempCheck.level === 'danger' ? 30 : 10;
          }
        }

        if (humidity !== undefined && rules.humidity) {
          const humCheck = this.checkHumidity(productType, stage, subStage, humidity);
          results.checks.push({
            item: `${subStage}湿度`,
            ...humCheck
          });

          if (!humCheck.valid) {
            results.alerts.push(humCheck.message);
            results.recommendations.push(humCheck.recommendation);
            results.safetyScore -= humCheck.level === 'danger' ? 20 : 10;
          }
        }
      }
    }

    results.safetyScore = Math.max(0, results.safetyScore);
    
    if (results.safetyScore >= 90) {
      results.overall = 'excellent';
    } else if (results.safetyScore >= 70) {
      results.overall = 'good';
    } else if (results.safetyScore >= 50) {
      results.overall = 'warning';
    } else {
      results.overall = 'danger';
    }

    return results;
  }

  /**
   * 计算保质期
   */
  calculateShelfLife(productType, storageTemp, storageHumidity) {
    const rules = this.rules[productType];
    if (!rules || !rules.storage) {
      return { days: 3, description: '默认保质期3天' };
    }

    let baseShelfLife = rules.storage.shelfLife.days;
    let factor = 1.0;

    if (storageTemp > rules.storage.temperature.optimal) {
      const tempDiff = storageTemp - rules.storage.temperature.optimal;
      factor *= Math.max(0.5, 1 - tempDiff * 0.05);
    }

    if (storageHumidity > rules.storage.humidity.optimal) {
      const humDiff = storageHumidity - rules.storage.humidity.optimal;
      factor *= Math.max(0.7, 1 - humDiff * 0.01);
    }

    const adjustedDays = Math.floor(baseShelfLife * factor);
    
    return {
      days: adjustedDays,
      baseDays: baseShelfLife,
      factor: Math.round(factor * 100),
      description: `在当前储存条件下，建议保质期${adjustedDays}天`,
      storageAdvice: storageTemp > rules.storage.temperature.optimal 
        ? '建议冷藏保存以延长保质期' 
        : '储存条件良好'
    };
  }

  /**
   * 获取产品类型的完整规则
   */
  getProductRules(productType) {
    return this.rules[productType] || null;
  }

  /**
   * 获取所有支持的产品类型
   */
  getSupportedProductTypes() {
    return Object.keys(this.rules).map(key => ({
      code: key,
      name: this.rules[key].name
    }));
  }

  /**
   * 获取CCP关键控制点
   */
  getCCPPoints() {
    return this.ccpPoints;
  }

  /**
   * 生成安全报告
   */
  generateSafetyReport(batchData, traceRecords) {
    const report = {
      batchNo: batchData.batch_no,
      productName: batchData.product_name,
      productType: batchData.product_type,
      overallSafety: 'excellent',
      safetyScore: 100,
      ccpChecks: [],
      stageReports: [],
      alerts: [],
      recommendations: [],
      generatedAt: new Date()
    };

    traceRecords.forEach(record => {
      const stageCheck = this.comprehensiveSafetyCheck({
        productType: batchData.product_type,
        stage: record.stage,
        temperature: record.temperature,
        humidity: record.humidity
      });

      report.stageReports.push({
        stage: record.stage,
        ...stageCheck
      });

      if (stageCheck.overall === 'danger' || stageCheck.overall === 'warning') {
        report.alerts.push(...stageCheck.alerts);
        report.recommendations.push(...stageCheck.recommendations);
        report.safetyScore = Math.min(report.safetyScore, stageCheck.safetyScore);
      }
    });

    if (report.safetyScore >= 90) {
      report.overallSafety = 'excellent';
    } else if (report.safetyScore >= 70) {
      report.overallSafety = 'good';
    } else if (report.safetyScore >= 50) {
      report.overallSafety = 'warning';
    } else {
      report.overallSafety = 'danger';
    }

    return report;
  }
}

module.exports = new SafetyRulesService();
