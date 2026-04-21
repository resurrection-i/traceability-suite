/**
 * 天气和环境数据服务
 * 提供天气API集成和模拟数据生成
 */

class WeatherService {
  constructor() {
    this.useRealAPI = process.env.USE_REAL_WEATHER_API === 'true';
    this.apiKey = process.env.WEATHER_API_KEY || '';
  }

  /**
   * 获取天气数据（支持真实API和模拟数据）
   */
  async getWeatherData(location = 'beijing') {
    if (this.useRealAPI && this.apiKey) {
      return await this.fetchRealWeatherData(location);
    } else {
      return this.generateSimulatedWeather(location);
    }
  }

  /**
   * 获取真实天气数据（OpenWeatherMap）
   */
  async fetchRealWeatherData(location) {
    try {
      const coords = this.getLocationCoords(location);
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${coords.lat}&lon=${coords.lon}&appid=${this.apiKey}&units=metric&lang=zh_cn`;
      
      const response = await fetch(url);
      const data = await response.json();

      return {
        temperature: Math.round(data.main.temp * 10) / 10,
        humidity: data.main.humidity,
        pressure: data.main.pressure,
        feelsLike: Math.round(data.main.feels_like * 10) / 10,
        description: data.weather[0].description,
        windSpeed: data.wind.speed,
        timestamp: new Date(),
        source: 'openweathermap_api',
        location: location
      };
    } catch (error) {
      console.error('获取真实天气数据失败，切换到模拟数据:', error.message);
      return this.generateSimulatedWeather(location);
    }
  }

  /**
   * 生成模拟天气数据
   */
  generateSimulatedWeather(location = 'beijing') {
    const season = this.getCurrentSeason();
    const hour = new Date().getHours();
    
    const baseTemp = {
      spring: 18,
      summer: 28,
      autumn: 15,
      winter: 5
    };
    
    const baseHumidity = {
      spring: 65,
      summer: 75,
      autumn: 60,
      winter: 45
    };

    const hourVariation = Math.sin((hour - 6) * Math.PI / 12) * 5;
    const randomVariation = (Math.random() - 0.5) * 4;
    
    const temperature = Math.round((baseTemp[season] + hourVariation + randomVariation) * 10) / 10;
    const humidity = Math.round(baseHumidity[season] + (Math.random() - 0.5) * 20);
    
    return {
      temperature: temperature,
      humidity: Math.max(30, Math.min(95, humidity)),
      pressure: Math.round(1013 + (Math.random() - 0.5) * 20),
      feelsLike: Math.round((temperature + (Math.random() - 0.5) * 3) * 10) / 10,
      description: this.getWeatherDescription(season, temperature),
      windSpeed: Math.round((Math.random() * 5 + 2) * 10) / 10,
      timestamp: new Date(),
      source: 'simulated_data',
      location: location
    };
  }

  /**
   * 获取当前季节
   */
  getCurrentSeason() {
    const month = new Date().getMonth() + 1;
    if (month >= 3 && month <= 5) return 'spring';
    if (month >= 6 && month <= 8) return 'summer';
    if (month >= 9 && month <= 11) return 'autumn';
    return 'winter';
  }

  /**
   * 获取天气描述
   */
  getWeatherDescription(season, temp) {
    const descriptions = {
      spring: ['晴朗', '多云', '微风'],
      summer: ['晴热', '闷热', '雷阵雨'],
      autumn: ['晴朗', '凉爽', '多云'],
      winter: ['晴冷', '阴天', '寒冷']
    };
    
    const seasonDesc = descriptions[season];
    return seasonDesc[Math.floor(Math.random() * seasonDesc.length)];
  }

  /**
   * 获取城市坐标（用于真实API）
   */
  getLocationCoords(location) {
    const coords = {
      beijing: { lat: 39.9042, lon: 116.4074 },
      shanghai: { lat: 31.2304, lon: 121.4737 },
      guangzhou: { lat: 23.1291, lon: 113.2644 },
      shenzhen: { lat: 22.5431, lon: 114.0579 }
    };
    return coords[location.toLowerCase()] || coords.beijing;
  }

  /**
   * 生成车间传感器数据
   */
  generateWorkshopSensorData(zone = 'production') {
    const zones = {
      production: { baseTemp: 25, baseHumidity: 55, name: '生产车间' },
      fermentation: { baseTemp: 36, baseHumidity: 80, name: '发酵室' },
      baking: { baseTemp: 28, baseHumidity: 45, name: '烘焙区' },
      cooling: { baseTemp: 18, baseHumidity: 60, name: '冷却区' },
      storage: { baseTemp: 15, baseHumidity: 50, name: '储存区' },
      packaging: { baseTemp: 22, baseHumidity: 55, name: '包装区' }
    };

    const zoneConfig = zones[zone] || zones.production;
    const isAbnormal = Math.random() < 0.05;
    
    let temperature = zoneConfig.baseTemp + (Math.random() - 0.5) * 4;
    let humidity = zoneConfig.baseHumidity + (Math.random() - 0.5) * 10;
    
    if (isAbnormal) {
      temperature += (Math.random() - 0.5) * 10;
      humidity += (Math.random() - 0.5) * 20;
    }

    temperature = Math.round(temperature * 10) / 10;
    humidity = Math.round(Math.max(20, Math.min(95, humidity)));

    return {
      sensorId: `SENSOR_${zone.toUpperCase()}_${Date.now()}`,
      zone: zone,
      zoneName: zoneConfig.zoneName,
      temperature: temperature,
      humidity: humidity,
      status: isAbnormal ? 'warning' : 'normal',
      timestamp: new Date(),
      source: 'iot_sensor'
    };
  }

  /**
   * 生成设备温度数据（烤箱、发酵箱等）
   */
  generateDeviceTemperature(deviceType = 'oven', isWorking = true) {
    const devices = {
      oven: { 
        working: { min: 180, max: 220 },
        idle: { min: 25, max: 35 },
        name: '烤箱'
      },
      fermentationBox: { 
        working: { min: 35, max: 38 },
        idle: { min: 20, max: 25 },
        name: '发酵箱'
      },
      proofer: { 
        working: { min: 28, max: 32 },
        idle: { min: 20, max: 25 },
        name: '醒发箱'
      },
      freezer: { 
        working: { min: -5, max: 5 },
        idle: { min: -5, max: 5 },
        name: '冷冻柜'
      }
    };

    const device = devices[deviceType] || devices.oven;
    const range = isWorking ? device.working : device.idle;
    
    const temperature = Math.round((range.min + Math.random() * (range.max - range.min)) * 10) / 10;

    return {
      deviceId: `DEVICE_${deviceType.toUpperCase()}_${Math.floor(Math.random() * 100)}`,
      deviceType: deviceType,
      deviceName: device.name,
      temperature: temperature,
      isWorking: isWorking,
      status: 'normal',
      timestamp: new Date(),
      source: 'device_sensor'
    };
  }

  /**
   * 生成24小时历史监控数据
   */
  async generate24HourHistory(location = 'beijing') {
    // 获取当前天气作为基准
    const currentWeather = await this.getWeatherData(location);
    const baseTemp = currentWeather.temperature;
    const baseHumidity = currentWeather.humidity;
    
    const temperature = [];
    const humidity = [];
    
    // 生成过去24小时的数据
    for (let i = 0; i < 24; i++) {
      // 温度：基于正弦曲线模拟昼夜变化，白天热晚上凉
      const hourVariation = Math.sin((i - 6) * Math.PI / 12) * 3;
      const randomVariation = (Math.random() - 0.5) * 2;
      const hourTemp = Math.round((baseTemp + hourVariation + randomVariation) * 10) / 10;
      temperature.push(hourTemp);
      
      // 湿度：相对稳定，略有波动
      const humidityVariation = (Math.random() - 0.5) * 10;
      const hourHumidity = Math.round(Math.max(30, Math.min(95, baseHumidity + humidityVariation)));
      humidity.push(hourHumidity);
    }
    
    return {
      temperature,
      humidity,
      location,
      generatedAt: new Date(),
      source: currentWeather.source
    };
  }

  /**
   * 获取完整的环境监控数据
   */
  async getFullEnvironmentData(location = 'beijing', zone = 'production') {
    const weather = await this.getWeatherData(location);
    const workshop = this.generateWorkshopSensorData(zone);
    const oven = this.generateDeviceTemperature('oven', true);
    const fermentationBox = this.generateDeviceTemperature('fermentationBox', true);

    return {
      outdoor: weather,
      indoor: workshop,
      devices: {
        oven: oven,
        fermentationBox: fermentationBox
      },
      timestamp: new Date(),
      summary: {
        outdoorTemp: weather.temperature,
        indoorTemp: workshop.temperature,
        humidity: workshop.humidity,
        allNormal: workshop.status === 'normal' && oven.status === 'normal'
      }
    };
  }
}

module.exports = new WeatherService();
