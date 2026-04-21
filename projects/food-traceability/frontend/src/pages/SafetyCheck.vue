<template>
  <div class="safety-check-page">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>🛡️ HACCP安全检查系统</span>
          <el-tag type="success">基于HACCP标准</el-tag>
        </div>
      </template>

      <el-alert
        title="💡 关于HACCP"
        type="info"
        :closable="false"
        style="margin-bottom: 20px"
      >
        HACCP（危害分析与关键控制点）是国际公认的食品安全管理体系，本系统基于5个关键控制点(CCP)进行实时监控
      </el-alert>

      <!-- 快速检查表单 -->
      <el-card shadow="never" style="margin-bottom: 20px">
        <template #header>
          <span>快速安全检查</span>
        </template>
        <el-form :model="checkForm" label-width="120px">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="产品类型">
                <el-select v-model="checkForm.productType" placeholder="请选择" style="width: 100%">
                  <el-option label="🍞 面包类" value="BREAD" />
                  <el-option label="🎂 蛋糕类" value="CAKE" />
                  <el-option label="🍪 饼干类" value="COOKIE" />
                  <el-option label="🥐 糕点类" value="PASTRY" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="检查阶段">
                <el-select v-model="checkForm.stage" placeholder="请选择" style="width: 100%">
                  <el-option label="生产阶段" value="production" />
                  <el-option label="运输阶段" value="logistics" />
                  <el-option label="储存阶段" value="storage" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="温度(℃)">
                <el-input-number v-model="checkForm.temperature" :precision="1" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="湿度(%)">
                <el-input-number v-model="checkForm.humidity" :min="0" :max="100" style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item>
            <el-button type="primary" @click="performCheck" :loading="checking">
              <el-icon><CircleCheck /></el-icon>
              执行检查
            </el-button>
            <el-button @click="viewStandards">
              <el-icon><Document /></el-icon>
              查看标准
            </el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 检查结果 -->
      <el-card v-if="checkResult" shadow="never" style="margin-bottom: 20px">
        <template #header>
          <div class="card-header">
            <span>检查结果</span>
            <el-tag :type="getOverallType(checkResult.overall)" size="large">
              {{ getOverallText(checkResult.overall) }}
            </el-tag>
          </div>
        </template>

        <!-- 总体评分 -->
        <div class="score-display">
          <el-progress 
            type="dashboard" 
            :percentage="checkResult.safetyScore"
            :color="getScoreColor(checkResult.safetyScore)"
            :width="200"
          >
            <template #default="{ percentage }">
              <span class="score-value">{{ percentage }}</span>
              <span class="score-label">安全评分</span>
            </template>
          </el-progress>
        </div>

        <el-divider />

        <!-- 详细检查项 -->
        <el-row :gutter="20">
          <el-col :span="12">
            <h4>✅ 检查项目</h4>
            <el-table :data="checkResult.checks" style="width: 100%">
              <el-table-column prop="item" label="检查项" />
              <el-table-column prop="standard" label="标准" width="150" />
              <el-table-column label="结果" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.passed ? 'success' : 'danger'" size="small">
                    {{ row.passed ? '合格' : '不合格' }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </el-col>
          <el-col :span="12">
            <h4>⚠️ 预警信息</h4>
            <el-empty v-if="checkResult.alerts.length === 0" description="无预警" :image-size="60" />
            <el-alert
              v-else
              v-for="(alert, index) in checkResult.alerts"
              :key="index"
              :title="alert"
              type="warning"
              :closable="false"
              style="margin-bottom: 10px"
            />
            
            <h4 style="margin-top: 20px">💡 处理建议</h4>
            <el-alert
              v-for="(rec, index) in checkResult.recommendations"
              :key="index"
              :title="rec"
              type="info"
              :closable="false"
              style="margin-bottom: 10px"
            />
          </el-col>
        </el-row>
      </el-card>

      <!-- HACCP关键控制点 -->
      <el-card shadow="never">
        <template #header>
          <span>🎯 HACCP关键控制点 (CCP)</span>
        </template>
        <el-row :gutter="20">
          <el-col :xs="24" :sm="12" :md="8" v-for="(ccp, index) in ccpList" :key="index">
            <el-card shadow="hover" class="ccp-card">
              <div class="ccp-header">
                <span class="ccp-number">CCP{{ index + 1 }}</span>
                <el-icon class="ccp-icon"><Warning /></el-icon>
              </div>
              <h4>{{ ccp.name }}</h4>
              <p class="ccp-desc">{{ ccp.description }}</p>
              <el-divider />
              <div class="ccp-standard">
                <strong>控制标准：</strong>
                <p>{{ ccp.standard }}</p>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </el-card>
    </el-card>

    <!-- 安全标准对话框 -->
    <el-dialog v-model="showStandards" title="烘焙食品安全标准" width="800px">
      <el-tabs v-model="activeStandard">
        <el-tab-pane label="🍞 面包类" name="BREAD">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="发酵温度">35-38°C</el-descriptions-item>
            <el-descriptions-item label="发酵湿度">75-85%</el-descriptions-item>
            <el-descriptions-item label="烘焙温度">180-220°C</el-descriptions-item>
            <el-descriptions-item label="中心温度">≥75°C</el-descriptions-item>
            <el-descriptions-item label="储存温度">≤25°C</el-descriptions-item>
            <el-descriptions-item label="保质期">3天</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>
        <el-tab-pane label="🎂 蛋糕类" name="CAKE">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="搅拌温度">18-25°C</el-descriptions-item>
            <el-descriptions-item label="烘焙温度">150-180°C</el-descriptions-item>
            <el-descriptions-item label="中心温度">≥75°C</el-descriptions-item>
            <el-descriptions-item label="储存温度">≤10°C</el-descriptions-item>
            <el-descriptions-item label="保质期">2天（冷藏）</el-descriptions-item>
            <el-descriptions-item label="特殊要求">必须冷藏</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>
        <el-tab-pane label="🍪 饼干类" name="COOKIE">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="烘焙温度">160-190°C</el-descriptions-item>
            <el-descriptions-item label="水分含量">≤5%</el-descriptions-item>
            <el-descriptions-item label="储存温度">≤25°C</el-descriptions-item>
            <el-descriptions-item label="储存湿度">≤60%</el-descriptions-item>
            <el-descriptions-item label="保质期">30天</el-descriptions-item>
            <el-descriptions-item label="特殊要求">密封保存</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>
        <el-tab-pane label="🥐 糕点类" name="PASTRY">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="烘焙温度">180-200°C</el-descriptions-item>
            <el-descriptions-item label="馅料温度">需≥75°C</el-descriptions-item>
            <el-descriptions-item label="储存温度">≤10°C</el-descriptions-item>
            <el-descriptions-item label="保质期">1-2天</el-descriptions-item>
            <el-descriptions-item label="特殊要求">含馅料需冷藏</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>
      </el-tabs>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const checkForm = ref({
  productType: 'BREAD',
  stage: 'production',
  temperature: 36,
  humidity: 80
})

const checkResult = ref(null)
const checking = ref(false)
const showStandards = ref(false)
const activeStandard = ref('BREAD')

// HACCP关键控制点
const ccpList = ref([
  {
    name: '原料验收',
    description: '冷藏原料温度控制',
    standard: '≤4°C，确保原料新鲜'
  },
  {
    name: '发酵过程',
    description: '面团发酵温湿度控制',
    standard: '温度35-38°C，湿度75-85%'
  },
  {
    name: '烘焙中心温度',
    description: '确保杀菌效果',
    standard: '≥75°C，持续足够时间'
  },
  {
    name: '冷却过程',
    description: '防止二次污染',
    standard: '30分钟内降至25°C以下'
  },
  {
    name: '储存运输',
    description: '全程温度监控',
    standard: '面包≤25°C，蛋糕≤10°C'
  }
])

// 执行安全检查
const performCheck = async () => {
  checking.value = true
  try {
    const res = await axios.post('/api/monitoring/safety/check', checkForm.value)
    if (res.data.success) {
      checkResult.value = res.data.data
      ElMessage.success('检查完成')
    } else {
      ElMessage.error(res.data.message || '检查失败')
    }
  } catch (error) {
    console.error('安全检查失败:', error)
    ElMessage.error('检查失败，请重试')
  } finally {
    checking.value = false
  }
}

// 查看标准
const viewStandards = () => {
  activeStandard.value = checkForm.value.productType
  showStandards.value = true
}

// 总体状态类型
const getOverallType = (overall) => {
  const types = {
    excellent: 'success',
    good: 'success',
    warning: 'warning',
    danger: 'danger'
  }
  return types[overall] || 'info'
}

// 总体状态文本
const getOverallText = (overall) => {
  const texts = {
    excellent: '优秀 ✨',
    good: '良好 👍',
    warning: '警告 ⚠️',
    danger: '危险 ❌'
  }
  return texts[overall] || '未知'
}

// 评分颜色
const getScoreColor = (score) => {
  if (score >= 90) return '#67C23A'
  if (score >= 80) return '#409EFF'
  if (score >= 60) return '#E6A23C'
  return '#F56C6C'
}
</script>

<style scoped>
.safety-check-page {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

.score-display {
  display: flex;
  justify-content: center;
  padding: 30px 0;
}

.score-value {
  display: block;
  font-size: 32px;
  font-weight: bold;
  line-height: 1;
}

.score-label {
  display: block;
  font-size: 14px;
  color: #909399;
  margin-top: 8px;
}

.ccp-card {
  margin-bottom: 15px;
  transition: all 0.3s;
}

.ccp-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.ccp-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.ccp-number {
  display: inline-block;
  padding: 4px 12px;
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
  color: white;
  border-radius: 20px;
  font-weight: bold;
  font-size: 12px;
}

.ccp-icon {
  font-size: 24px;
  color: #E6A23C;
}

.ccp-desc {
  color: #606266;
  margin: 10px 0;
  font-size: 14px;
}

.ccp-standard {
  background: #F5F7FA;
  padding: 10px;
  border-radius: 4px;
  font-size: 13px;
}

.ccp-standard p {
  margin: 5px 0 0 0;
  color: #606266;
}
</style>
