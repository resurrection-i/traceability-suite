/**
 * 营养分析服务
 * 提供烘焙食品营养成分计算和过敏原识别
 */

class NutritionService {
  constructor() {
    this.ingredientDatabase = this.initializeIngredientDatabase();
    this.allergenDatabase = this.initializeAllergenDatabase();
  }

  /**
   * 初始化原料营养数据库（每100g）
   */
  initializeIngredientDatabase() {
    return {
      flour: {
        name: '面粉',
        calories: 364,
        protein: 10.3,
        carbs: 75.3,
        fat: 1.5,
        fiber: 2.8,
        sodium: 2,
        allergens: ['gluten']
      },
      wholeWheatFlour: {
        name: '全麦面粉',
        calories: 340,
        protein: 13.2,
        carbs: 72.0,
        fat: 2.5,
        fiber: 10.7,
        sodium: 2,
        allergens: ['gluten']
      },
      sugar: {
        name: '白砂糖',
        calories: 387,
        protein: 0,
        carbs: 99.9,
        fat: 0,
        fiber: 0,
        sodium: 0,
        allergens: []
      },
      butter: {
        name: '黄油',
        calories: 717,
        protein: 0.9,
        carbs: 0.1,
        fat: 81.1,
        fiber: 0,
        sodium: 11,
        allergens: ['milk']
      },
      egg: {
        name: '鸡蛋',
        calories: 147,
        protein: 12.6,
        carbs: 1.3,
        fat: 10.3,
        fiber: 0,
        sodium: 134,
        allergens: ['egg']
      },
      milk: {
        name: '牛奶',
        calories: 54,
        protein: 3.0,
        carbs: 5.0,
        fat: 3.2,
        fiber: 0,
        sodium: 50,
        allergens: ['milk']
      },
      yeast: {
        name: '酵母',
        calories: 325,
        protein: 40.4,
        carbs: 41.2,
        fat: 7.6,
        fiber: 27.0,
        sodium: 51,
        allergens: []
      },
      salt: {
        name: '食盐',
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        sodium: 38758,
        allergens: []
      },
      chocolate: {
        name: '巧克力',
        calories: 546,
        protein: 4.9,
        carbs: 59.4,
        fat: 31.3,
        fiber: 7.0,
        sodium: 79,
        allergens: ['milk', 'soy']
      },
      almond: {
        name: '杏仁',
        calories: 578,
        protein: 21.2,
        carbs: 21.7,
        fat: 49.9,
        fiber: 12.5,
        sodium: 1,
        allergens: ['nuts']
      },
      walnut: {
        name: '核桃',
        calories: 654,
        protein: 15.2,
        carbs: 13.7,
        fat: 65.2,
        fiber: 6.7,
        sodium: 2,
        allergens: ['nuts']
      },
      cream: {
        name: '奶油',
        calories: 340,
        protein: 2.1,
        carbs: 2.8,
        fat: 36.1,
        fiber: 0,
        sodium: 38,
        allergens: ['milk']
      },
      honey: {
        name: '蜂蜜',
        calories: 304,
        protein: 0.3,
        carbs: 82.4,
        fat: 0,
        fiber: 0.2,
        sodium: 4,
        allergens: []
      },
      coconut: {
        name: '椰蓉',
        calories: 354,
        protein: 3.3,
        carbs: 15.2,
        fat: 33.5,
        fiber: 9.0,
        sodium: 20,
        allergens: []
      },
      bakingPowder: {
        name: '泡打粉',
        calories: 53,
        protein: 0,
        carbs: 27.7,
        fat: 0,
        fiber: 0.2,
        sodium: 10600,
        allergens: []
      }
    };
  }

  /**
   * 初始化过敏原数据库
   */
  initializeAllergenDatabase() {
    return {
      gluten: { name: '麸质', description: '小麦、大麦、黑麦等谷物', level: 'high' },
      milk: { name: '乳制品', description: '牛奶及其制品', level: 'high' },
      egg: { name: '蛋类', description: '鸡蛋及其制品', level: 'high' },
      nuts: { name: '坚果', description: '杏仁、核桃、花生等', level: 'high' },
      soy: { name: '大豆', description: '大豆及其制品', level: 'medium' },
      fish: { name: '鱼类', description: '鱼及其制品', level: 'medium' },
      shellfish: { name: '贝类', description: '虾、蟹、贝类', level: 'high' },
      sesame: { name: '芝麻', description: '芝麻及其制品', level: 'medium' }
    };
  }

  /**
   * 计算营养成分
   */
  calculateNutrition(ingredients) {
    const totalWeight = ingredients.reduce((sum, item) => sum + item.weight, 0);
    
    const nutrition = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sodium: 0
    };

    const allergens = new Set();

    ingredients.forEach(item => {
      const ingredientData = this.ingredientDatabase[item.ingredient];
      if (ingredientData) {
        const ratio = item.weight / 100;
        nutrition.calories += ingredientData.calories * ratio;
        nutrition.protein += ingredientData.protein * ratio;
        nutrition.carbs += ingredientData.carbs * ratio;
        nutrition.fat += ingredientData.fat * ratio;
        nutrition.fiber += ingredientData.fiber * ratio;
        nutrition.sodium += ingredientData.sodium * ratio;

        ingredientData.allergens.forEach(allergen => allergens.add(allergen));
      }
    });

    const per100g = {
      calories: Math.round((nutrition.calories / totalWeight) * 100),
      protein: Math.round((nutrition.protein / totalWeight) * 100 * 10) / 10,
      carbs: Math.round((nutrition.carbs / totalWeight) * 100 * 10) / 10,
      fat: Math.round((nutrition.fat / totalWeight) * 100 * 10) / 10,
      fiber: Math.round((nutrition.fiber / totalWeight) * 100 * 10) / 10,
      sodium: Math.round((nutrition.sodium / totalWeight) * 100)
    };

    return {
      total: {
        weight: totalWeight,
        calories: Math.round(nutrition.calories),
        protein: Math.round(nutrition.protein * 10) / 10,
        carbs: Math.round(nutrition.carbs * 10) / 10,
        fat: Math.round(nutrition.fat * 10) / 10,
        fiber: Math.round(nutrition.fiber * 10) / 10,
        sodium: Math.round(nutrition.sodium)
      },
      per100g: per100g,
      allergens: Array.from(allergens).map(code => ({
        code: code,
        ...this.allergenDatabase[code]
      })),
      ingredients: ingredients.map(item => ({
        ...item,
        ingredientName: this.ingredientDatabase[item.ingredient]?.name || item.ingredient
      }))
    };
  }

  /**
   * 根据产品类型生成标准配方营养分析
   */
  getStandardNutrition(productType) {
    const standardRecipes = {
      BREAD: [
        { ingredient: 'wholeWheatFlour', weight: 500 },
        { ingredient: 'water', weight: 300 },
        { ingredient: 'yeast', weight: 10 },
        { ingredient: 'sugar', weight: 30 },
        { ingredient: 'salt', weight: 8 },
        { ingredient: 'butter', weight: 30 }
      ],
      CAKE: [
        { ingredient: 'flour', weight: 200 },
        { ingredient: 'sugar', weight: 150 },
        { ingredient: 'egg', weight: 200 },
        { ingredient: 'butter', weight: 100 },
        { ingredient: 'milk', weight: 100 },
        { ingredient: 'bakingPowder', weight: 5 }
      ],
      COOKIE: [
        { ingredient: 'flour', weight: 250 },
        { ingredient: 'butter', weight: 125 },
        { ingredient: 'sugar', weight: 100 },
        { ingredient: 'egg', weight: 50 },
        { ingredient: 'chocolate', weight: 100 }
      ],
      PASTRY: [
        { ingredient: 'flour', weight: 300 },
        { ingredient: 'butter', weight: 150 },
        { ingredient: 'sugar', weight: 80 },
        { ingredient: 'egg', weight: 100 },
        { ingredient: 'cream', weight: 50 }
      ]
    };

    const recipe = standardRecipes[productType];
    if (!recipe) {
      return null;
    }

    return this.calculateNutrition(recipe);
  }

  /**
   * 检查过敏原
   */
  checkAllergens(ingredients) {
    const allergens = new Set();
    const details = [];

    ingredients.forEach(ingredient => {
      const ingredientData = this.ingredientDatabase[ingredient];
      if (ingredientData && ingredientData.allergens.length > 0) {
        ingredientData.allergens.forEach(allergen => {
          allergens.add(allergen);
          details.push({
            ingredient: ingredientData.name,
            allergen: this.allergenDatabase[allergen]?.name || allergen,
            level: this.allergenDatabase[allergen]?.level || 'unknown'
          });
        });
      }
    });

    return {
      hasAllergens: allergens.size > 0,
      count: allergens.size,
      allergens: Array.from(allergens).map(code => this.allergenDatabase[code]),
      details: details,
      warning: allergens.size > 0 ? '本产品含有过敏原，请谨慎食用' : '本产品不含常见过敏原'
    };
  }

  /**
   * 生成营养标签
   */
  generateNutritionLabel(nutrition) {
    const nrv = {
      calories: 2000,
      protein: 60,
      fat: 60,
      carbs: 300,
      sodium: 2000
    };

    return {
      servingSize: '100g',
      nutrition: nutrition.per100g,
      nrvPercent: {
        calories: Math.round((nutrition.per100g.calories / nrv.calories) * 100),
        protein: Math.round((nutrition.per100g.protein / nrv.protein) * 100),
        fat: Math.round((nutrition.per100g.fat / nrv.fat) * 100),
        carbs: Math.round((nutrition.per100g.carbs / nrv.carbs) * 100),
        sodium: Math.round((nutrition.per100g.sodium / nrv.sodium) * 100)
      },
      allergens: nutrition.allergens,
      healthScore: this.calculateHealthScore(nutrition.per100g)
    };
  }

  /**
   * 计算健康评分
   */
  calculateHealthScore(nutrition) {
    let score = 100;

    if (nutrition.calories > 400) score -= 15;
    else if (nutrition.calories > 300) score -= 10;

    if (nutrition.fat > 20) score -= 15;
    else if (nutrition.fat > 15) score -= 10;

    if (nutrition.sodium > 500) score -= 20;
    else if (nutrition.sodium > 300) score -= 10;

    if (nutrition.sugar > 20) score -= 15;
    else if (nutrition.sugar > 10) score -= 10;

    if (nutrition.fiber > 5) score += 10;
    else if (nutrition.fiber > 3) score += 5;

    if (nutrition.protein > 10) score += 10;
    else if (nutrition.protein > 5) score += 5;

    score = Math.max(0, Math.min(100, score));

    let rating = 'C';
    if (score >= 85) rating = 'A';
    else if (score >= 70) rating = 'B';
    else if (score >= 50) rating = 'C';
    else rating = 'D';

    return {
      score: score,
      rating: rating,
      description: this.getHealthDescription(rating)
    };
  }

  /**
   * 获取健康评级描述
   */
  getHealthDescription(rating) {
    const descriptions = {
      A: '营养均衡，健康之选',
      B: '营养良好，适量食用',
      C: '营养一般，注意摄入量',
      D: '高热量高脂肪，少量食用'
    };
    return descriptions[rating] || '未知';
  }

  /**
   * 获取所有原料列表
   */
  getAllIngredients() {
    return Object.keys(this.ingredientDatabase).map(key => ({
      code: key,
      name: this.ingredientDatabase[key].name,
      allergens: this.ingredientDatabase[key].allergens
    }));
  }

  /**
   * 获取过敏原信息
   */
  getAllergenInfo(allergenCode) {
    return this.allergenDatabase[allergenCode] || null;
  }
}

module.exports = new NutritionService();
