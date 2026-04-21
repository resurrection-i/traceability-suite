<template>
  <div class="nutrition-page">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>🍎 营养分析系统</span>
          <el-tag type="success">15+种原料数据库</el-tag>
        </div>
      </template>

      <el-alert
        title="💡 功能说明"
        type="info"
        :closable="false"
        style="margin-bottom: 20px"
      >
        支持15+种常见烘焙原料，自动计算营养成分，识别8大类过敏原，生成营养标签
      </el-alert>

      <!-- 产品营养查询 -->
      <el-row :gutter="20">
        <el-col :span="12">
          <el-card shadow="never">
            <template #header>
              <span>📊 标准营养成分查询</span>
            </template>
            <el-form label-width="100px">
              <el-form-item label="产品类型">
                <el-select v-model="selectedProduct" @change="loadStandardNutrition" style="width: 100%">
                  <el-option label="🍞 面包类" value="BREAD" />
                  <el-option label="🎂 蛋糕类" value="CAKE" />
                  <el-option label="🍪 饼干类" value="COOKIE" />
                  <el-option label="🥐 糕点类" value="PASTRY" />
                </el-select>
              </el-form-item>
            </el-form>

            <div v-if="standardNutrition" class="nutrition-display">
              <div class="nutrition-header">
                <h3>{{ standardNutrition.productName }}</h3>
                <el-tag :type="getHealthScoreType(standardNutrition.healthScore)" size="large">
                  健康评级: {{ standardNutrition.healthGrade }}
                </el-tag>
              </div>
              
              <el-divider />
              
              <div class="nutrition-facts">
                <h4>营养成分 (每100克)</h4>
                <el-descriptions :column="2" border>
                  <el-descriptions-item label="热量">
                    {{ standardNutrition.calories }} kcal
                  </el-descriptions-item>
                  <el-descriptions-item label="蛋白质">
                    {{ standardNutrition.protein }} g
                  </el-descriptions-item>
                  <el-descriptions-item label="碳水化合物">
                    {{ standardNutrition.carbs }} g
                  </el-descriptions-item>
                  <el-descriptions-item label="脂肪">
                    {{ standardNutrition.fat }} g
                  </el-descriptions-item>
                  <el-descriptions-item label="糖分">
                    {{ standardNutrition.sugar }} g
                  </el-descriptions-item>
                  <el-descriptions-item label="膳食纤维">
                    {{ standardNutrition.fiber }} g
                  </el-descriptions-item>
                  <el-descriptions-item label="钠">
                    {{ standardNutrition.sodium }} mg
                  </el-descriptions-item>
                </el-descriptions>
              </div>

              <el-divider />

              <div class="allergen-section">
                <h4>⚠️ 过敏原信息</h4>
                <div class="allergen-tags">
                  <el-tag
                    v-for="allergen in standardNutrition.allergens"
                    :key="allergen.name"
                    :type="getAllergenType(allergen.risk)"
                    size="large"
                    style="margin: 5px"
                  >
                    {{ allergen.name }} ({{ getRiskText(allergen.risk) }})
                  </el-tag>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :span="12">
          <el-card shadow="never">
            <template #header>
              <span>🧮 营养标签生成</span>
            </template>
            <el-form label-width="100px">
              <el-form-item label="产品类型">
                <el-select v-model="labelProduct" @change="generateLabel" style="width: 100%">
                  <el-option label="🍞 面包类" value="BREAD" />
                  <el-option label="🎂 蛋糕类" value="CAKE" />
                  <el-option label="🍪 饼干类" value="COOKIE" />
                  <el-option label="🥐 糕点类" value="PASTRY" />
                </el-select>
              </el-form-item>
            </el-form>

            <div v-if="nutritionLabel" class="nutrition-label">
              <div class="label-title">营养成分表</div>
              <div class="label-subtitle">Nutrition Facts</div>
              <div class="serving-info">
                <div>份量 Serving Size</div>
                <div class="serving-value">{{ nutritionLabel.servingSize }}</div>
              </div>
              <div class="thick-divider"></div>
              <div class="label-row main-row">
                <span>每份含量 Amount Per Serving</span>
              </div>
              <div class="label-row calories-row">
                <span>热量 Calories</span>
                <span class="bold">{{ nutritionLabel.calories }}</span>
              </div>
              <div class="medium-divider"></div>
              <div class="label-row right-align">
                <span>% 每日参考摄入量*</span>
              </div>
              <div class="thin-divider"></div>
              <div class="label-row" v-for="item in nutritionLabel.nutrients" :key="item.name">
                <span>{{ item.name }} {{ item.value }}</span>
                <span class="bold">{{ item.dv }}%</span>
              </div>
              <div class="medium-divider"></div>
              <div class="label-footer">
                *基于2000卡路里的饮食计算
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 原料数据库 -->
      <el-card shadow="never" style="margin-top: 20px">
        <template #header>
          <span>📚 烘焙原料数据库</span>
        </template>
        <el-row :gutter="20">
          <el-col :xs="24" :sm="12" :md="8" :lg="6" v-for="ingredient in ingredients" :key="ingredient.name">
            <el-card shadow="hover" class="ingredient-card">
              <div class="ingredient-icon">{{ ingredient.icon }}</div>
              <h4>{{ ingredient.name }}</h4>
              <el-descriptions :column="1" size="small">
                <el-descriptions-item label="热量">
                  {{ ingredient.calories }} kcal/100g
                </el-descriptions-item>
                <el-descriptions-item label="蛋白质">
                  {{ ingredient.protein }} g
                </el-descriptions-item>
                <el-descriptions-item label="碳水">
                  {{ ingredient.carbs }} g
                </el-descriptions-item>
                <el-descriptions-item label="脂肪">
                  {{ ingredient.fat }} g
                </el-descriptions-item>
              </el-descriptions>
              <div v-if="ingredient.allergens.length > 0" class="ingredient-allergens">
                <el-tag v-for="a in ingredient.allergens" :key="a" type="warning" size="small">
                  {{ a }}
                </el-tag>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </el-card>

      <!-- 过敏原检查 -->
      <el-card shadow="never" style="margin-top: 20px">
        <template #header>
          <span>🔍 过敏原检查器</span>
        </template>
        <el-form label-width="100px">
          <el-form-item label="选择原料">
            <el-select
              v-model="selectedIngredients"
              multiple
              placeholder="请选择配方中使用的原料"
              style="width: 100%"
            >
              <el-option
                v-for="ing in ingredients"
                :key="ing.id"
                :label="ing.icon + ' ' + ing.name"
                :value="ing.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="checkAllergens" :loading="checkingAllergens">
              <el-icon><Search /></el-icon>
              检查过敏原
            </el-button>
          </el-form-item>
        </el-form>

        <div v-if="allergenResult" class="allergen-result">
          <el-alert
            :title="`发现 ${allergenResult.allergens.length} 种过敏原`"
            :type="allergenResult.allergens.length > 0 ? 'warning' : 'success'"
            :closable="false"
          >
            <div v-if="allergenResult.allergens.length > 0">
              <p v-for="allergen in allergenResult.allergens" :key="allergen.name">
                <strong>{{ allergen.name }}</strong> - 
                风险等级: <el-tag :type="getAllergenType(allergen.risk)" size="small">{{ getRiskText(allergen.risk) }}</el-tag> - 
                {{ allergen.description }}
              </p>
            </div>
            <p v-else>
              ✅ 未检测到常见过敏原
            </p>
          </el-alert>

          <div v-if="allergenResult.warnings.length > 0" style="margin-top: 15px">
            <h4>⚠️ 警告信息</h4>
            <el-alert
              v-for="(warning, index) in allergenResult.warnings"
              :key="index"
              :title="warning"
              type="error"
              :closable="false"
              style="margin-bottom: 10px"
            />
          </div>
        </div>
      </el-card>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const selectedProduct = ref('BREAD')
const labelProduct = ref('BREAD')
const standardNutrition = ref(null)
const nutritionLabel = ref(null)
const selectedIngredients = ref([])
const allergenResult = ref(null)
const checkingAllergens = ref(false)

// 原料数据库
const ingredients = ref([])

// 加载标准营养成分
const loadStandardNutrition = async () => {
  try {
    const res = await axios.get(`/api/monitoring/nutrition/standard/${selectedProduct.value}`)
    if (res.data.success) {
      standardNutrition.value = res.data.data
    }
  } catch (error) {
    console.error('加载营养信息失败:', error)
  }
}

// 生成营养标签
const generateLabel = async () => {
  try {
    const res = await axios.get(`/api/monitoring/nutrition/label/${labelProduct.value}`)
    if (res.data.success) {
      nutritionLabel.value = res.data.data
    }
  } catch (error) {
    console.error('生成营养标签失败:', error)
  }
}

// 加载原料列表
const loadIngredients = async () => {
  try {
    const res = await axios.get('/api/monitoring/nutrition/ingredients')
    if (res.data.success) {
      ingredients.value = res.data.data
    }
  } catch (error) {
    console.error('加载原料列表失败:', error)
  }
}

// 检查过敏原
const checkAllergens = async () => {
  if (selectedIngredients.value.length === 0) {
    ElMessage.warning('请至少选择一种原料')
    return
  }

  checkingAllergens.value = true
  try {
    const res = await axios.post('/api/monitoring/nutrition/allergens', {
      ingredients: selectedIngredients.value
    })
    if (res.data.success) {
      allergenResult.value = res.data.data
    }
  } catch (error) {
    console.error('检查过敏原失败:', error)
    ElMessage.error('检查失败，请重试')
  } finally {
    checkingAllergens.value = false
  }
}

// 健康评级类型
const getHealthScoreType = (score) => {
  if (score >= 80) return 'success'
  if (score >= 60) return 'warning'
  return 'danger'
}

// 过敏原类型
const getAllergenType = (risk) => {
  if (risk === 'high') return 'danger'
  if (risk === 'medium') return 'warning'
  return 'info'
}

// 风险文本
const getRiskText = (risk) => {
  const texts = {
    high: '高风险',
    medium: '中风险',
    low: '低风险'
  }
  return texts[risk] || '未知'
}

onMounted(() => {
  loadStandardNutrition()
  generateLabel()
  loadIngredients()
})
</script>

<style scoped>
.nutrition-page {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

.nutrition-display {
  padding: 20px 0;
}

.nutrition-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.nutrition-header h3 {
  margin: 0;
}

.nutrition-facts h4 {
  margin: 15px 0;
  color: #303133;
}

.allergen-section {
  margin-top: 20px;
}

.allergen-section h4 {
  margin-bottom: 15px;
  color: #303133;
}

.allergen-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* 营养标签样式 */
.nutrition-label {
  border: 2px solid #000;
  padding: 15px;
  font-family: 'Arial', sans-serif;
  background: white;
  max-width: 400px;
}

.label-title {
  font-size: 32px;
  font-weight: bold;
  margin-bottom: 2px;
}

.label-subtitle {
  font-size: 12px;
  margin-bottom: 10px;
}

.serving-info {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  margin: 10px 0;
}

.serving-value {
  font-weight: bold;
}

.thick-divider {
  height: 8px;
  background: #000;
  margin: 5px 0;
}

.medium-divider {
  height: 4px;
  background: #000;
  margin: 3px 0;
}

.thin-divider {
  height: 1px;
  background: #000;
  margin: 2px 0;
}

.label-row {
  display: flex;
  justify-content: space-between;
  padding: 5px 0;
  font-size: 14px;
}

.main-row {
  font-weight: bold;
  font-size: 12px;
}

.calories-row {
  font-size: 16px;
}

.right-align {
  justify-content: flex-end;
  font-size: 11px;
}

.bold {
  font-weight: bold;
}

.label-footer {
  font-size: 11px;
  margin-top: 10px;
  color: #666;
}

/* 原料卡片 */
.ingredient-card {
  margin-bottom: 15px;
  transition: all 0.3s;
}

.ingredient-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.ingredient-icon {
  text-align: center;
  font-size: 40px;
  margin-bottom: 10px;
}

.ingredient-card h4 {
  text-align: center;
  margin: 10px 0;
}

.ingredient-allergens {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  justify-content: center;
}

.allergen-result {
  margin-top: 20px;
}

.allergen-result p {
  margin: 10px 0;
  line-height: 1.8;
}
</style>
