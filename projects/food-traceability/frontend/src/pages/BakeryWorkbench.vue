<template>
  <div class="bakery-workbench">
    <!-- 顶部任务栏 -->
    <div class="task-header">
      <div class="task-info">
        <div class="batch-badge">
          <span class="batch-icon">{{ getProductIcon(currentBatch.product_type) }}</span>
          <div class="batch-details">
            <div class="batch-no">{{ currentBatch.batch_no || '请选择批次' }}</div>
            <div class="batch-meta">{{ currentBatch.product_name }} · {{ currentBatch.quantity }} {{ currentBatch.unit }}</div>
          </div>
        </div>
        <el-tag v-if="currentBatch.batch_no" :type="getStatusType(currentStage)" size="large" effect="dark">
          {{ getStageText(currentStage) }}
        </el-tag>
      </div>
      <div class="task-actions">
        <el-button @click="showBatchSelector = true">
          <el-icon><Operation /></el-icon>
          切换批次
        </el-button>
        <el-button type="primary" @click="showNewBatchDialog = true">
          <el-icon><Plus /></el-icon>
          新建任务
        </el-button>
      </div>
    </div>

    <el-row :gutter="20" v-if="currentBatch.batch_no">
      <!-- 左侧：生产流程步骤 -->
      <el-col :xs="24" :lg="14">
        <el-card shadow="hover" class="workflow-card">
          <template #header>
            <div class="workflow-header">
              <span>🏭 生产流程</span>
              <div class="workflow-progress">
                <span class="progress-text">{{ workflowProgress }}%</span>
                <el-progress :percentage="workflowProgress" :show-text="false" />
              </div>
            </div>
          </template>

          <!-- 流程步骤 -->
          <el-steps :active="activeStep" finish-status="success" align-center style="margin-bottom: 30px">
            <el-step title="准备" />
            <el-step title="发酵" />
            <el-step title="烘焙" />
            <el-step title="冷却" />
            <el-step title="质检" />
          </el-steps>

          <!-- 当前阶段操作区 -->
          <div class="stage-workspace">
            <!-- 准备阶段 -->
            <div v-if="activeStep === 0" class="stage-content">
              <el-alert type="info" :closable="false" style="margin-bottom: 20px">
                <template #title>
                  <span style="font-size: 16px;">✅ 准备原料和设备</span>
                </template>
                <div style="margin-top: 10px; font-size: 14px;">
                  <p>• 检查面粉、酵母、水等原料是否齐全</p>
                  <p>• 确认发酵箱、烤箱等设备运行正常</p>
                  <p>• 车间环境条件: {{ liveEnv.temperature }}°C / {{ liveEnv.humidity }}% <span :class="envStatusClass">{{ liveEnv.status }}</span></p>
                </div>
              </el-alert>

              <el-form :model="prepareData" label-width="120px">
                <el-form-item label="面粉批次号">
                  <el-input v-model="prepareData.flour_batch" placeholder="系统自动生成" readonly>
                    <template #prepend>🌾</template>
                  </el-input>
                </el-form-item>

                <el-form-item label="酵母批次号">
                  <el-input v-model="prepareData.yeast_batch" placeholder="系统自动生成" readonly>
                    <template #prepend>🧫</template>
                  </el-input>
                </el-form-item>

                <el-form-item label="生产地址">
                  <el-input 
                    v-model="prepareData.location" 
                    placeholder="点击选择生产地址"
                    readonly
                    @click="openMapSelector"
                  >
                    <template #prepend>📍</template>
                    <template #append>
                      <el-button @click="openMapSelector">选择地址</el-button>
                    </template>
                  </el-input>
                </el-form-item>

                <el-form-item label="操作人员">
                  <el-input v-model="prepareData.operator" :placeholder="userInfo?.real_name" />
                </el-form-item>

                <el-button type="primary" size="large" @click="startFermentation" style="width: 100%; margin-top: 20px">
                  完成准备，进入发酵 →
                </el-button>
              </el-form>
            </div>

            <!-- 发酵阶段 -->
            <div v-if="activeStep === 1" class="stage-content">
              <el-alert :type="fermentationAlert.type" :closable="false" style="margin-bottom: 20px">
                <template #title>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 16px;">🌡️ 发酵进行中</span>
                    <span class="live-indicator">
                      <span class="live-dot"></span>
                      数据实时同步
                    </span>
                  </div>
                </template>
                <div style="margin-top: 10px;">
                  {{ fermentationAlert.message }}
                </div>
              </el-alert>

              <el-form :model="fermentationData" label-width="120px">
                <el-form-item label="发酵温度(℃)">
                  <div class="auto-field-group">
                    <el-input-number 
                      v-model="fermentationData.temperature" 
                      :min="30" 
                      :max="40"
                      :class="{ 'field-error': tempError.fermentation }"
                      @change="checkFermentationTemp"
                      style="width: 200px"
                    />
                    <div class="auto-sync-status" :class="{ 'syncing': autoSyncing }">
                      <el-icon v-if="autoSyncing" class="is-loading"><Loading /></el-icon>
                      <el-icon v-else><Check /></el-icon>
                      <span>{{ autoSyncing ? '同步中...' : '自动采集' }}</span>
                    </div>
                    <div class="live-value">
                      当前: <span class="value-number">{{ liveData.fermentTemp }}</span>°C
                    </div>
                  </div>
                  <div v-if="tempError.fermentation" class="field-error-msg">
                    ⚠️ {{ tempError.fermentation }}
                  </div>
                  <div class="field-hint">建议范围: 35-38°C</div>
                </el-form-item>

                <el-form-item label="发酵湿度(%)">
                  <div class="auto-field-group">
                    <el-input-number 
                      v-model="fermentationData.humidity" 
                      :min="60" 
                      :max="90"
                      style="width: 200px"
                    />
                    <div class="auto-sync-status" :class="{ 'syncing': autoSyncing }">
                      <el-icon v-if="autoSyncing" class="is-loading"><Loading /></el-icon>
                      <el-icon v-else><Check /></el-icon>
                      <span>{{ autoSyncing ? '同步中...' : '自动采集' }}</span>
                    </div>
                    <div class="live-value">
                      当前: <span class="value-number">{{ liveData.fermentHumidity }}</span>%
                    </div>
                  </div>
                  <div class="field-hint">建议范围: 75-85%</div>
                </el-form-item>

                <el-form-item label="发酵时间(分)">
                  <el-input-number 
                    v-model="fermentationData.duration" 
                    :min="30" 
                    :max="240"
                    style="width: 200px"
                  />
                  <span style="margin-left: 15px; color: var(--el-text-color-secondary);">
                    已发酵: {{ fermentationElapsed }} 分钟
                  </span>
                </el-form-item>

                <el-button 
                  type="primary" 
                  size="large" 
                  @click="completeFermentation" 
                  :disabled="!canProceedToOven"
                  style="width: 100%; margin-top: 20px"
                >
                  <span v-if="canProceedToOven">✅ 发酵完成，进入烘焙 →</span>
                  <span v-else>⏰ 发酵中... 剩余 {{ fermentationRemaining }} 分钟</span>
                </el-button>
              </el-form>
            </div>

            <!-- 烘焙阶段 -->
            <div v-if="activeStep === 2" class="stage-content">
              <el-alert :type="bakingAlert.type" :closable="false" style="margin-bottom: 20px">
                <template #title>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 16px;">🔥 烘焙进行中</span>
                    <span class="live-indicator">
                      <span class="live-dot"></span>
                      烤箱运行中
                    </span>
                  </div>
                </template>
                <div style="margin-top: 10px;">
                  {{ bakingAlert.message }}
                </div>
              </el-alert>

              <el-form :model="bakingData" label-width="120px">
                <el-form-item label="烘焙温度(℃)">
                  <div class="auto-field-group">
                    <el-input-number 
                      v-model="bakingData.temperature" 
                      :min="150" 
                      :max="250"
                      :class="{ 'field-error': tempError.baking }"
                      @change="checkBakingTemp"
                      style="width: 200px"
                    />
                    <div class="auto-sync-status" :class="{ 'syncing': autoSyncing }">
                      <el-icon v-if="autoSyncing" class="is-loading"><Loading /></el-icon>
                      <el-icon v-else><Check /></el-icon>
                      <span>{{ autoSyncing ? '同步中...' : '烤箱数据' }}</span>
                    </div>
                    <div class="live-value">
                      当前: <span class="value-number">{{ liveData.ovenTemp }}</span>°C
                    </div>
                  </div>
                  <div v-if="tempError.baking" class="field-error-msg">
                    ⚠️ {{ tempError.baking }}
                  </div>
                  <div class="field-hint">建议范围: 180-220°C</div>
                </el-form-item>

                <el-form-item label="烘焙时间(分)">
                  <el-input-number 
                    v-model="bakingData.duration" 
                    :min="10" 
                    :max="60"
                    style="width: 200px"
                  />
                  <span style="margin-left: 15px; color: var(--el-text-color-secondary);">
                    已烘焙: {{ bakingElapsed }} 分钟
                  </span>
                </el-form-item>

                <el-form-item label="中心温度(℃)">
                  <div class="auto-field-group">
                    <el-input-number 
                      v-model="bakingData.centerTemp" 
                      :min="70" 
                      :max="100"
                      :class="{ 'field-error': tempError.center }"
                      @change="checkCenterTemp"
                      style="width: 200px"
                    />
                    <div class="auto-sync-status">
                      <el-icon><Aim /></el-icon>
                      <span>探针检测</span>
                    </div>
                  </div>
                  <div v-if="tempError.center" class="field-error-msg">
                    ⚠️ {{ tempError.center }}
                  </div>
                  <div class="field-hint">HACCP标准: ≥75°C</div>
                </el-form-item>

                <el-button 
                  type="primary" 
                  size="large" 
                  @click="completeBaking" 
                  :disabled="!canProceedToCooling"
                  style="width: 100%; margin-top: 20px"
                >
                  <span v-if="canProceedToCooling">✅ 烘焙完成，进入冷却 →</span>
                  <span v-else>🔥 烘焙中... 剩余 {{ bakingRemaining }} 分钟</span>
                </el-button>
              </el-form>
            </div>

            <!-- 冷却阶段 -->
            <div v-if="activeStep === 3" class="stage-content">
              <el-alert type="success" :closable="false" style="margin-bottom: 20px">
                <template #title>
                  <span style="font-size: 16px;">❄️ 冷却阶段</span>
                </template>
                <div style="margin-top: 10px;">
                  产品正在冷却至常温，当前温度: {{ liveData.productTemp }}°C
                </div>
              </el-alert>

              <el-form :model="coolingData" label-width="120px">
                <el-form-item label="冷却温度(℃)">
                  <div class="auto-field-group">
                    <el-input-number 
                      v-model="coolingData.temperature" 
                      :min="15" 
                      :max="35"
                      style="width: 200px"
                    />
                    <div class="auto-sync-status">
                      <el-icon><Check /></el-icon>
                      <span>自动监测</span>
                    </div>
                    <div class="live-value">
                      当前: <span class="value-number">{{ liveData.productTemp }}</span>°C
                    </div>
                  </div>
                  <div class="field-hint">目标: ≤25°C</div>
                </el-form-item>

                <el-form-item label="冷却时间(分)">
                  <el-input-number 
                    v-model="coolingData.duration" 
                    :min="20" 
                    :max="120"
                    style="width: 200px"
                  />
                </el-form-item>

                <el-button 
                  type="primary" 
                  size="large" 
                  @click="completeCooling" 
                  :disabled="liveData.productTemp > 25"
                  style="width: 100%; margin-top: 20px"
                >
                  <span v-if="liveData.productTemp <= 25">✅ 冷却完成，进入质检 →</span>
                  <span v-else>❄️ 冷却中... 当前 {{ liveData.productTemp }}°C，需降至 ≤25°C</span>
                </el-button>
              </el-form>
            </div>

            <!-- 质检阶段 -->
            <div v-if="activeStep === 4" class="stage-content">
              <el-alert type="warning" :closable="false" style="margin-bottom: 20px">
                <template #title>
                  <span style="font-size: 16px;">🔍 质量检验</span>
                </template>
                <div style="margin-top: 10px;">
                  请完成最终质检，确认产品符合出厂标准
                </div>
              </el-alert>

              <el-form :model="qualityData" label-width="120px">
                <el-form-item label="外观检查">
                  <el-radio-group v-model="qualityData.appearance">
                    <el-radio label="excellent">优秀</el-radio>
                    <el-radio label="good">良好</el-radio>
                    <el-radio label="acceptable">合格</el-radio>
                    <el-radio label="rejected">不合格</el-radio>
                  </el-radio-group>
                </el-form-item>

                <el-form-item label="口感测试">
                  <el-radio-group v-model="qualityData.taste">
                    <el-radio label="excellent">优秀</el-radio>
                    <el-radio label="good">良好</el-radio>
                    <el-radio label="acceptable">合格</el-radio>
                    <el-radio label="rejected">不合格</el-radio>
                  </el-radio-group>
                </el-form-item>

                <el-form-item label="质检备注">
                  <el-input 
                    v-model="qualityData.notes" 
                    type="textarea" 
                    :rows="3"
                    placeholder="记录质检过程中发现的问题或特殊情况"
                  />
                </el-form-item>

                <el-form-item label="产品照片">
                  <el-upload
                    v-model:file-list="qualityData.images"
                    :action="uploadUrl"
                    list-type="picture-card"
                    :limit="2"
                    :on-success="handleUploadSuccess"
                    :on-remove="handleRemoveImage"
                    accept="image/*"
                  >
                    <el-icon><Plus /></el-icon>
                    <template #tip>
                      <div class="el-upload__tip">
                        上传1-2张产品质检照片（jpg/png，不超过5MB）
                      </div>
                    </template>
                  </el-upload>
                </el-form-item>

                <el-button 
                  type="success" 
                  size="large" 
                  @click="completeProduction" 
                  :disabled="!canCompleteProduction"
                  style="width: 100%; margin-top: 20px"
                >
                  完成生产，生成报告 ✓
                </el-button>
              </el-form>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 右侧：实时监控面板 -->
      <el-col :xs="24" :lg="10">
        <!-- 实时环境 -->
        <el-card shadow="hover" class="monitor-card">
          <template #header>
            <div class="monitor-header">
              <span>🌡️ 实时环境</span>
              <div class="sensor-status">
                <span class="status-dot breathing"></span>
                <span>传感器在线</span>
              </div>
            </div>
          </template>

          <div class="env-grid">
            <div class="env-item">
              <div class="env-icon">🌡️</div>
              <div class="env-info">
                <div class="env-label">车间温度</div>
                <div class="env-value" :class="getTempClass(liveEnv.temperature)">
                  {{ liveEnv.temperature }}°C
                </div>
              </div>
            </div>
            <div class="env-item">
              <div class="env-icon">💧</div>
              <div class="env-info">
                <div class="env-label">车间湿度</div>
                <div class="env-value">{{ liveEnv.humidity }}%</div>
              </div>
            </div>
            <div class="env-item">
              <div class="env-icon">☀️</div>
              <div class="env-info">
                <div class="env-label">室外天气</div>
                <div class="env-value" style="font-size: 14px;">
                  {{ outdoorWeather.weather || '未获取' }} {{ outdoorWeather.temperature ? outdoorWeather.temperature + '°C' : '' }}
                </div>
              </div>
            </div>
          </div>

          <el-divider />

          <div class="stage-monitor" v-if="activeStep === 1">
            <div class="monitor-title">发酵参数</div>
            <div class="monitor-data">
              <div class="data-item">
                <span class="label">温度:</span>
                <span class="value">{{ liveData.fermentTemp }}°C</span>
                <span class="trend">{{ getTrend(liveData.fermentTempTrend) }}</span>
              </div>
              <div class="data-item">
                <span class="label">湿度:</span>
                <span class="value">{{ liveData.fermentHumidity }}%</span>
                <span class="trend">{{ getTrend(liveData.fermentHumidityTrend) }}</span>
              </div>
            </div>
          </div>

          <div class="stage-monitor" v-if="activeStep === 2">
            <div class="monitor-title">烤箱参数</div>
            <div class="monitor-data">
              <div class="data-item">
                <span class="label">烤箱:</span>
                <span class="value">{{ liveData.ovenTemp }}°C</span>
                <span class="trend">{{ getTrend(liveData.ovenTempTrend) }}</span>
              </div>
              <div class="data-item">
                <span class="label">中心:</span>
                <span class="value">{{ liveData.centerTemp }}°C</span>
                <span class="trend">{{ getTrend(liveData.centerTempTrend) }}</span>
              </div>
            </div>
          </div>
        </el-card>

        <!-- HACCP实时评估 -->
        <el-card shadow="hover" style="margin-top: 15px">
          <template #header>
            <div class="monitor-header">
              <span>🛡️ 安全评估</span>
              <el-tag :type="haccpScore >= 90 ? 'success' : haccpScore >= 80 ? 'warning' : 'danger'" size="small">
                {{ haccpScore }}分
              </el-tag>
            </div>
          </template>

          <el-progress :percentage="haccpScore" :color="getScoreColor(haccpScore)" style="margin-bottom: 15px" />

          <div class="haccp-checks">
            <div v-for="check in haccpChecks" :key="check.name" class="check-item">
              <el-icon :color="check.passed ? '#67C23A' : '#F56C6C'">
                <component :is="check.passed ? 'CircleCheck' : 'CircleClose'" />
              </el-icon>
              <span>{{ check.name }}</span>
            </div>
          </div>
        </el-card>

        <!-- 营养信息预览 -->
        <el-card shadow="hover" style="margin-top: 15px">
          <template #header>
            <div class="monitor-header">
              <span>🍎 营养信息</span>
              <el-tag type="success" size="small">{{ nutritionInfo.healthGrade }}</el-tag>
            </div>
          </template>

          <div class="nutrition-preview">
            <div class="nutrition-item">
              <span class="label">热量</span>
              <span class="value">{{ nutritionInfo.calories }} kcal</span>
            </div>
            <div class="nutrition-item">
              <span class="label">蛋白质</span>
              <span class="value">{{ nutritionInfo.protein }} g</span>
            </div>
            <div class="nutrition-item">
              <span class="label">碳水</span>
              <span class="value">{{ nutritionInfo.carbs }} g</span>
            </div>
            <div class="nutrition-item">
              <span class="label">脂肪</span>
              <span class="value">{{ nutritionInfo.fat }} g</span>
            </div>
          </div>
        </el-card>

        <!-- 生产记录 -->
        <el-card shadow="hover" style="margin-top: 15px">
          <template #header>
            <span>📝 生产记录</span>
          </template>

          <el-timeline>
            <el-timeline-item
              v-for="record in productionRecords"
              :key="record.id"
              :timestamp="record.time"
              size="small"
              :type="record.type"
            >
              {{ record.content }}
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>

    <!-- 无批次时的引导 -->
    <el-empty v-else description="请选择今天的生产任务开始工作" :image-size="200">
      <el-button type="primary" size="large" @click="showBatchSelector = true" style="margin-bottom: 10px;">
        <el-icon><Operation /></el-icon>
        选择待生产批次
      </el-button>
      <div style="margin: 10px 0; color: #909399; font-size: 13px;">
        还没有生产计划？
      </div>
      <el-button size="default" plain @click="showNewBatchDialog = true">
        <el-icon><Plus /></el-icon>
        快速创建批次
      </el-button>
    </el-empty>

    <!-- 批次选择器对话框 - 待办任务列表 -->
    <el-dialog v-model="showBatchSelector" title="📋 今日生产任务" width="700px" top="5vh">
      <el-input v-model="batchSearchKeyword" placeholder="搜索批次号或产品名称" clearable style="margin-bottom: 15px">
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>

      <!-- 卡片式任务列表 -->
      <div class="batch-task-list">
        <el-empty v-if="filteredBatches.length === 0" description="暂无待生产批次" :image-size="120" />
        
        <div 
          v-for="batch in filteredBatches" 
          :key="batch.batch_no" 
          class="batch-task-card"
          :class="{ 'pending': batch.status === 'pending' }"
          @click="selectBatch(batch)"
        >
          <div class="task-icon">
            {{ getProductIcon(batch.product_type) }}
          </div>
          <div class="task-info">
            <div class="task-header">
              <span class="task-name">{{ batch.product_name }}</span>
              <el-tag :type="getStatusType(batch.status)" size="small">
                {{ getStatusText(batch.status) }}
              </el-tag>
            </div>
            <div class="task-meta">
              <span class="batch-no">批次号: {{ batch.batch_no }}</span>
              <span class="quantity">计划: {{ batch.quantity }}{{ batch.unit || '个' }}</span>
            </div>
            <div class="task-time" v-if="batch.created_at">
              创建于: {{ formatTime(batch.created_at) }}
            </div>
          </div>
          <div class="task-action">
            <el-icon class="arrow-icon"><ArrowRight /></el-icon>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 新建批次对话框 -->
    <el-dialog v-model="showNewBatchDialog" title="创建新批次" width="600px">
      <el-form :model="newBatchForm" label-width="120px">
        <el-form-item label="产品类型">
          <el-select v-model="newBatchForm.product_type" placeholder="选择产品" style="width: 100%">
            <el-option label="🍞 面包" value="BREAD" />
            <el-option label="🎂 蛋糕" value="CAKE" />
            <el-option label="🍪 饼干" value="COOKIE" />
            <el-option label="🥐 糕点" value="PASTRY" />
          </el-select>
        </el-form-item>

        <el-form-item label="产品名称">
          <el-input v-model="newBatchForm.product_name" placeholder="例: 全麦面包" />
        </el-form-item>

        <el-form-item label="生产数量">
          <el-input-number v-model="newBatchForm.quantity" :min="1" style="width: 150px" />
          <el-select v-model="newBatchForm.unit" style="width: 100px; margin-left: 10px">
            <el-option label="个" value="个" />
            <el-option label="kg" value="kg" />
            <el-option label="箱" value="箱" />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showNewBatchDialog = false">取消</el-button>
        <el-button type="primary" @click="createNewBatch">创建并开始</el-button>
      </template>
    </el-dialog>

    <!-- 地图选择对话框 -->
    <el-dialog v-model="mapDialogVisible" title="选择生产地址" width="800px" @opened="initMap">
      <!-- 搜索框 -->
      <div style="margin-bottom: 15px; display: flex; gap: 10px;">
        <el-input 
          v-model="searchKeyword" 
          placeholder="输入地址关键词搜索（如：北京市朝阳区望京）"
          @keyup.enter="searchLocation"
          clearable
        >
          <template #prepend>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" @click="searchLocation" :loading="searching">搜索</el-button>
      </div>
      
      <!-- 地图容器 -->
      <div id="map-container" style="width: 100%; height: 500px;"></div>
      
      <!-- 已选地址 -->
      <div style="margin-top: 15px; display: flex; gap: 10px;">
        <el-input v-model="tempAddress" placeholder="点击地图选择地址或在上方搜索" readonly />
        <el-button type="primary" @click="confirmAddress">确定选择</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import axios from 'axios'

const router = useRouter()
const userStore = useUserStore()
const userInfo = userStore.userInfo

// 状态
const currentBatch = ref({})
const activeStep = ref(0)
const currentStage = ref('prepare')
const showBatchSelector = ref(false)
const showNewBatchDialog = ref(false)
const mapDialogVisible = ref(false)
const tempAddress = ref('')
const searchKeyword = ref('')
const searching = ref(false)
const batchSearchKeyword = ref('')
const batches = ref([])
const autoSyncing = ref(false)
const sensorSimulation = ref(false)

// 实时数据
const liveEnv = reactive({
  temperature: 25,
  humidity: 62,
  status: '✅ 正常'
})

const outdoorWeather = reactive({
  weather: '晴',
  temperature: '25',
  city: '北京市'
})

const liveData = reactive({
  fermentTemp: 36.5,
  fermentHumidity: 80,
  fermentTempTrend: 'stable',
  fermentHumidityTrend: 'stable',
  ovenTemp: 200,
  centerTemp: 78,
  ovenTempTrend: 'stable',
  centerTempTrend: 'up',
  productTemp: 45
})

// 表单数据
const prepareData = reactive({
  flour_batch: '',
  yeast_batch: '',
  location: '',
  operator: userInfo?.real_name || ''
})

const fermentationData = reactive({
  temperature: 36.5,
  humidity: 80,
  duration: 90
})

const bakingData = reactive({
  temperature: 200,
  duration: 25,
  centerTemp: 78
})

const coolingData = reactive({
  temperature: 25,
  duration: 60
})

const qualityData = reactive({
  appearance: 'good',
  taste: 'good',
  notes: '',
  images: []  // 质检照片列表
})

// 传感器数据统计
const sensorStats = reactive({
  fermentation: {
    avgTemp: 0,
    minTemp: 0,
    maxTemp: 0,
    avgHumidity: 0
  },
  baking: {
    avgTemp: 0,
    minTemp: 0,
    maxTemp: 0,
    avgCenterTemp: 0
  }
})

// 错误提示
const tempError = reactive({
  fermentation: '',
  baking: '',
  center: ''
})

// 警报
const fermentationAlert = reactive({
  type: 'info',
  message: '发酵环境温湿度正在实时监测中，系统已自动填充当前数值'
})

const bakingAlert = reactive({
  type: 'info',
  message: '烤箱温度稳定，请确认中心温度达到HACCP标准（≥75°C）'
})

// 计时器
const fermentationElapsed = ref(0)
const fermentationRemaining = computed(() => {
  const remaining = fermentationData.duration - fermentationElapsed.value
  return remaining > 0 ? remaining : 0
})

const bakingElapsed = ref(0)
const bakingRemaining = computed(() => {
  const remaining = bakingData.duration - bakingElapsed.value
  return remaining > 0 ? remaining : 0
})

const canProceedToOven = computed(() => {
  return fermentationElapsed.value >= fermentationData.duration && !tempError.fermentation
})

const canProceedToCooling = computed(() => {
  return bakingElapsed.value >= bakingData.duration && bakingData.centerTemp >= 75
})

const canCompleteProduction = computed(() => {
  return qualityData.appearance !== 'rejected' && qualityData.taste !== 'rejected'
})

// 工作流进度
const workflowProgress = computed(() => {
  return activeStep.value * 20
})

// HACCP
const haccpScore = ref(95)
const haccpChecks = ref([
  { name: '原料验收', passed: true },
  { name: '发酵控制', passed: true },
  { name: '烘焙温度', passed: true },
  { name: '中心温度', passed: true },
  { name: '冷却条件', passed: true }
])

// 营养信息
const nutritionInfo = reactive({
  calories: 250,
  protein: 8,
  carbs: 45,
  fat: 3,
  healthGrade: 'A'
})

// 生产记录
const productionRecords = ref([])

// 新批次表单
const newBatchForm = reactive({
  product_type: '',
  product_name: '',
  quantity: 100,
  unit: '个',
  productionDate: new Date().toISOString().split('T')[0],
  expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
})

// 过滤批次
// ✅ 修改后的搜索过滤逻辑
const filteredBatches = computed(() => {
  // 如果没有输入关键词，直接返回当前列表
  if (!batchSearchKeyword.value) return batches.value
  
  const keyword = batchSearchKeyword.value.toLowerCase().trim()
  
  return batches.value.filter(b => {
    // 增加空值判断，防止因为数据不完整导致 toLowerCase() 报错
    const bNo = b.batch_no ? b.batch_no.toLowerCase() : ''
    const pName = b.product_name ? b.product_name.toLowerCase() : ''
    
    return bNo.includes(keyword) || pName.includes(keyword)
  })
})

// 环境状态类
const envStatusClass = computed(() => {
  if (liveEnv.temperature > 30 || liveEnv.humidity > 80) return 'env-warning'
  return 'env-good'
})

// 函数
const getProductIcon = (type) => {
  const icons = { BREAD: '🍞', CAKE: '🎂', COOKIE: '🍪', PASTRY: '🥐' }
  return icons[type] || '🍞'
}

const getStatusType = (status) => {
  const types = { 
    pending: 'info',
    producing: 'warning', 
    in_transit: 'primary', 
    sold: 'success' 
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = { 
    pending: '待生产',
    producing: '生产中', 
    in_transit: '运输中', 
    sold: '已完成' 
  }
  return texts[status] || '未知'
}

const getStageText = (stage) => {
  const texts = {
    prepare: '准备中',
    fermentation: '发酵中',
    baking: '烘焙中',
    cooling: '冷却中',
    quality: '质检中'
  }
  return texts[stage] || '进行中'
}

const getTempClass = (temp) => {
  if (temp > 30) return 'temp-high'
  if (temp < 20) return 'temp-low'
  return 'temp-normal'
}

const getTrend = (trend) => {
  if (trend === 'up') return '↗'
  if (trend === 'down') return '↘'
  return '→'
}

const getScoreColor = (score) => {
  if (score >= 90) return '#67C23A'
  if (score >= 80) return '#409EFF'
  if (score >= 60) return '#E6A23C'
  return '#F56C6C'
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return ''
  const date = new Date(time)
  const now = new Date()
  const diff = now - date
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  
  if (days === 0) {
    const hours = Math.floor(diff / (1000 * 60 * 60))
    if (hours === 0) {
      const minutes = Math.floor(diff / (1000 * 60))
      return `${minutes}分钟前`
    }
    return `${hours}小时前`
  } else if (days === 1) {
    return '昨天'
  } else if (days < 7) {
    return `${days}天前`
  }
  
  return date.toLocaleDateString('zh-CN')
}

// 温度检查
const checkFermentationTemp = (value) => {
  if (value < 35) {
    tempError.fermentation = '温度偏低，可能影响发酵速度'
    fermentationAlert.type = 'warning'
    fermentationAlert.message = '⚠️ 发酵温度偏低，建议调整到35-38°C范围内'
  } else if (value > 38) {
    tempError.fermentation = '温度偏高，可能影响面团活性'
    fermentationAlert.type = 'error'
    fermentationAlert.message = '❌ 发酵温度过高，请立即降温，否则会影响产品质量'
  } else {
    tempError.fermentation = ''
    fermentationAlert.type = 'success'
    fermentationAlert.message = '✅ 发酵温度理想，继续保持'
  }
}

const checkBakingTemp = (value) => {
  if (value < 180) {
    tempError.baking = '温度偏低，可能导致烘焙时间延长'
    bakingAlert.type = 'warning'
    bakingAlert.message = '⚠️ 烘焙温度偏低'
  } else if (value > 220) {
    tempError.baking = '温度偏高，可能导致表面焦糊'
    bakingAlert.type = 'error'
    bakingAlert.message = '❌ 烘焙温度过高，请调低温度'
  } else {
    tempError.baking = ''
    bakingAlert.type = 'success'
    bakingAlert.message = '✅ 烘焙温度理想'
  }
}

const checkCenterTemp = (value) => {
  if (value < 75) {
    tempError.center = '中心温度不达标，不符合HACCP标准'
  } else {
    tempError.center = ''
  }
}

// 倒计时定时器
let fermentationTimer = null
let bakingTimer = null

// 阶段操作
const startFermentation = () => {
  activeStep.value = 1
  currentStage.value = 'fermentation'
  
  // 记录发酵开始时间（时间戳） - 使用批次号作为key的一部分
  const batchNo = currentBatch.value.batch_no
  const fermentationStartTime = Date.now()
  // ✅ 统一使用 localStorage 存储核心进度
  localStorage.setItem(`fermentationStartTime_${batchNo}`, fermentationStartTime.toString())
  localStorage.setItem(`currentStage_${batchNo}`, 'fermentation')
  localStorage.setItem(`activeStep_${batchNo}`, '1')
  localStorage.removeItem(`fermentationCompleted_${batchNo}`)
  
  fermentationElapsed.value = 0
  
  // 初始化传感器统计数据
  sensorStats.fermentation.minTemp = 999
  sensorStats.fermentation.maxTemp = 0
  
  addRecord('开始发酵阶段', 'primary')
  ElMessage.success('进入发酵阶段，系统开始自动监测温湿度')
  startAutoSync()
  
  // 启动传感器数据统计
  startSensorStatistics('fermentation')
  
  // 基于startTime计算进度，而不是本地计时器累加
  fermentationTimer = setInterval(() => {
    const batchNo = currentBatch.value.batch_no
    const startTime = parseInt(localStorage.getItem(`fermentationStartTime_${batchNo}`) || '0')
    if (startTime > 0) {
      const elapsed = Math.floor((Date.now() - startTime) / 60000) // 转换为分钟
      fermentationElapsed.value = elapsed
      
      if (elapsed >= fermentationData.duration) {
        clearInterval(fermentationTimer)
        // 发酵完成，自动保存状态并提示
        localStorage.setItem(`fermentationCompleted_${batchNo}`, 'true')
        ElMessage.success('✅ 发酵已完成！系统已自动保存，请点击按钮进入下一阶段')
      }
    }
  }, 1000) // 每秒更新一次显示
}

const completeFermentation = () => {
  if (!canProceedToOven.value) {
    ElMessage.warning('发酵时间未到或温度不达标，无法进入下一阶段')
    return
  }
  
  clearInterval(fermentationTimer)
  activeStep.value = 2
  currentStage.value = 'baking'
  bakingElapsed.value = 0
  
  // 清除发酵相关存储，保存烘焙开始时间
  const batchNo = currentBatch.value.batch_no
  localStorage.removeItem(`fermentationStartTime_${batchNo}`)
  localStorage.removeItem(`fermentationCompleted_${batchNo}`)
  localStorage.setItem(`bakingStartTime_${batchNo}`, Date.now().toString())
  localStorage.setItem(`currentStage_${batchNo}`, 'baking')
  localStorage.setItem(`activeStep_${batchNo}`, '2')
  
  // 停止发酵传感器统计
  stopSensorStatistics('fermentation')
  
  // 初始化烘焙传感器统计
  sensorStats.baking.minTemp = 999
  sensorStats.baking.maxTemp = 0
  startSensorStatistics('baking')
  
  addRecord(`发酵完成，平均温度${sensorStats.fermentation.avgTemp.toFixed(1)}°C`, 'success')
  ElMessage.success('发酵完成！已进入烘焙阶段')
  
  // 启动烘焙倒计时
  bakingTimer = setInterval(() => {
    bakingElapsed.value++
    if (bakingElapsed.value >= bakingData.duration) {
      clearInterval(bakingTimer)
      ElMessage.success('⏰ 烘焙时间已到，可以进入冷却阶段！')
    }
  }, 60000)
  
  // 演示模式：加速倒计时
  if (window.location.search.includes('demo=true')) {
    clearInterval(bakingTimer)
    bakingTimer = setInterval(() => {
      bakingElapsed.value++
      if (bakingElapsed.value >= bakingData.duration) {
        clearInterval(bakingTimer)
        ElMessage.success('⏰ 烘焙时间已到，可以进入冷却阶段！')
      }
    }, 1000)
  }
}

const completeBaking = () => {
  if (!canProceedToCooling.value) {
    ElMessage.warning('烘焙时间未到或中心温度不达标（需≥75°C）')
    return
  }
  
  clearInterval(bakingTimer)
  activeStep.value = 3
  currentStage.value = 'cooling'
  
  // 停止烘焙传感器统计
  stopSensorStatistics('baking')
  
  // 保存阶段状态
  const batchNo = currentBatch.value.batch_no
  localStorage.setItem(`activeStep_${batchNo}`, '3')
  localStorage.setItem(`currentStage_${batchNo}`, 'cooling')
  
  // 启动冷却降温逻辑
  startCooling()
  
  addRecord(`烘焙完成，平均温度${sensorStats.baking.avgTemp.toFixed(1)}°C，中心温度${sensorStats.baking.avgCenterTemp.toFixed(1)}°C`, 'success')
  ElMessage.success('烘焙完成！进入冷却阶段，产品正在降温...')
}

// 传感器数据统计
let sensorStatTimers = {
  fermentation: null,
  baking: null
}

const sensorDataSamples = {
  fermentation: {
    temps: [],
    humidities: []
  },
  baking: {
    temps: [],
    centerTemps: []
  }
}

const startSensorStatistics = (stage) => {
  if (stage === 'fermentation') {
    sensorStatTimers.fermentation = setInterval(() => {
      const temp = liveData.fermentTemp
      const humidity = liveData.fermentHumidity
      
      sensorDataSamples.fermentation.temps.push(parseFloat(temp))
      sensorDataSamples.fermentation.humidities.push(parseFloat(humidity))
      
      // 更新统计值
      const temps = sensorDataSamples.fermentation.temps
      sensorStats.fermentation.avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length
      sensorStats.fermentation.minTemp = Math.min(...temps)
      sensorStats.fermentation.maxTemp = Math.max(...temps)
      
      const humidities = sensorDataSamples.fermentation.humidities
      sensorStats.fermentation.avgHumidity = humidities.reduce((a, b) => a + b, 0) / humidities.length
    }, 5000) // 每5秒采样一次
  } else if (stage === 'baking') {
    sensorStatTimers.baking = setInterval(() => {
      const temp = liveData.ovenTemp
      const centerTemp = liveData.centerTemp
      
      sensorDataSamples.baking.temps.push(parseFloat(temp))
      sensorDataSamples.baking.centerTemps.push(parseFloat(centerTemp))
      
      // 更新统计值
      const temps = sensorDataSamples.baking.temps
      sensorStats.baking.avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length
      sensorStats.baking.minTemp = Math.min(...temps)
      sensorStats.baking.maxTemp = Math.max(...temps)
      
      const centerTemps = sensorDataSamples.baking.centerTemps
      sensorStats.baking.avgCenterTemp = centerTemps.reduce((a, b) => a + b, 0) / centerTemps.length
    }, 5000)
  }
}

const stopSensorStatistics = (stage) => {
  if (sensorStatTimers[stage]) {
    clearInterval(sensorStatTimers[stage])
    sensorStatTimers[stage] = null
  }
}

// 冷却降温逻辑
let coolingTimer = null
const startCooling = () => {
  const batchNo = currentBatch.value.batch_no
  
  // ✅ 1. 检查本地是否有存过的进度温度
  const savedTemp = localStorage.getItem(`productTemp_${batchNo}`)
  
  if (savedTemp) {
    // 如果有存过的温度，直接用存过的
    liveData.productTemp = parseFloat(savedTemp)
    console.log('❄️ 恢复冷却进度:', liveData.productTemp, '°C')
  } else if (liveData.productTemp < 70) {
    // 只有在既没有存档、温度又低的时候，才初始化为 80（代表刚烘焙完）
    liveData.productTemp = 80
    localStorage.setItem(`productTemp_${batchNo}`, '80')
    console.log('🔥 初始化冷却温度:', liveData.productTemp, '°C')
  }
  
  // 清除旧定时器，防止重复
  if (coolingTimer) clearInterval(coolingTimer)
  
  // 每2秒降温一次
  coolingTimer = setInterval(() => {
    if (liveData.productTemp > 25) {
      // 每次降温1-3度
      liveData.productTemp = Math.max(25, liveData.productTemp - (1 + Math.random() * 2))
      liveData.productTemp = parseFloat(liveData.productTemp.toFixed(1))
      
      // ✅ 关键：每次降温都要存一下，确保持久化
      localStorage.setItem(`productTemp_${batchNo}`, liveData.productTemp.toString())
    } else {
      clearInterval(coolingTimer)
      ElMessage.success('✅ 产品已冷却至常温，可以进入质检阶段！')
    }
  }, 2000)
}

const completeCooling = () => {
  activeStep.value = 4
  currentStage.value = 'quality'
  addRecord('冷却完成，进入质检', 'success')
  ElMessage.success('冷却完成！请进行质量检验')
}

// 图片上传相关
const uploadUrl = `${import.meta.env.VITE_API_BASE_URL || 'http://192.168.147.1:3000'}/api/upload/image`

const handleUploadSuccess = (response, file) => {
  if (response.success) {
    // ✅ 将服务器返回的URL保存到file对象中
    file.serverUrl = response.data.url
    console.log('✅ 图片上传成功，服务器URL:', file.serverUrl)
    ElMessage.success('图片上传成功')
  }
}

const handleRemoveImage = (file) => {
  const index = qualityData.images.indexOf(file)
  if (index > -1) {
    qualityData.images.splice(index, 1)
  }
}

// ✅ 检查所有图片是否已上传完成
const checkImagesUploaded = () => {
  if (qualityData.images.length === 0) {
    return { valid: true, urls: [] }
  }
  
  const uploadedUrls = []
  for (const file of qualityData.images) {
    // 检查是否有服务器URL
    const serverUrl = file.response?.data?.url || file.serverUrl
    
    if (!serverUrl) {
      return { 
        valid: false, 
        message: '请等待所有图片上传完成后再提交' 
      }
    }
    
    // 检查是否是blob URL（未真正上传）
    if (serverUrl.startsWith('blob:')) {
      return { 
        valid: false, 
        message: '图片仍在上传中，请稍后再试' 
      }
    }
    
    uploadedUrls.push(serverUrl)
  }
  
  return { valid: true, urls: uploadedUrls }
}

// 完成生产（双重验证模式：生产过程存证 + 质检存证）
const completeProduction = async () => {
  try {
    // ✅ 1. 检查图片是否全部上传完成
    const imageCheck = checkImagesUploaded()
    if (!imageCheck.valid) {
      ElMessage.warning(imageCheck.message)
      return
    }
    
    const batchNo = currentBatch.value.batch_no
    
    // ✅ 2. 第一步：提交生产过程存证（不包含质检数据）
    const productionProcessData = {
      batchNo: batchNo || null,
      stage: 'production_process',
      uploaderId: userInfo.user_id || 0,
      location: '生产车间',
      
      // 真实业务数据
      dataContent: {
        // 批次信息
        batch: {
          batch_no: currentBatch.value.batch_no || '',
          product_name: currentBatch.value.product_name || '',
          product_type: currentBatch.value.product_type || '',
          quantity: currentBatch.value.quantity || 0,
          unit: currentBatch.value.unit || '个'
        },
        
        // 操作记录
        operations: {
          operator: prepareData.operator || '未知',
          flour_batch: prepareData.flour_batch || '',
          yeast_batch: prepareData.yeast_batch || ''
        },
        
        // 生产参数（用户设定的）
        parameters: {
          fermentation: {
            target_temp: fermentationData.temperature || 36.5,
            target_humidity: fermentationData.humidity || 80,
            duration: fermentationData.duration || 90
          },
          baking: {
            target_temp: bakingData.temperature || 200,
            target_center_temp: bakingData.centerTemp || 78,
            duration: bakingData.duration || 25
          },
          cooling: {
            target_temp: coolingData.temperature || 25,
            duration: coolingData.duration || 30
          }
        },
        
        // 传感器统计数据（标记为系统自动采集）
        sensorStats: {
          fermentation: {
            avg_temp: sensorStats.fermentation.avgTemp || 0,
            temp_range: `${sensorStats.fermentation.minTemp || 0}-${sensorStats.fermentation.maxTemp || 0}`,
            avg_humidity: sensorStats.fermentation.avgHumidity || 0,
            data_source: 'system_auto_collect'
          },
          baking: {
            avg_temp: sensorStats.baking.avgTemp || 0,
            temp_range: `${sensorStats.baking.minTemp || 0}-${sensorStats.baking.maxTemp || 0}`,
            avg_center_temp: sensorStats.baking.avgCenterTemp || 0,
            data_source: 'system_auto_collect'
          }
        },
        
      }
    }
    
    console.log('📤 步骤1: 提交生产过程存证', productionProcessData)
    const processRes = await axios.post('/api/trace/upload', productionProcessData)
    
    if (!processRes.data.success) {
      ElMessage.error('生产过程存证失败')
      return
    }
    
    ElMessage.success('✅ 生产过程存证成功')
    
    // ✅ 3. 第二步：提交独立的质检存证
    const qualityCheckData = {
      batchNo: batchNo || null,
      stage: 'quality_check',
      uploaderId: userInfo.user_id || 0,
      location: '质检车间',
      
      dataContent: {
        quality: {
          appearance: qualityData.appearance || '',
          taste: qualityData.taste || '',
          notes: qualityData.notes || '',
          images: imageCheck.urls
        },
        inspector: userInfo.real_name || userInfo.username || '',
        inspect_time: new Date().toISOString(),
        result: (qualityData.appearance !== 'rejected' && qualityData.taste !== 'rejected') ? 'PASS' : 'FAIL'
      }
    }
    
    console.log('📤 步骤2: 提交质检存证', qualityCheckData)
    const inspectionRes = await axios.post('/api/trace/upload', qualityCheckData)
    
    if (inspectionRes.data.success) {
      // 根据质检结果更新批次最终状态
      const finalStatus = qualityCheckData.dataContent.result === 'PASS' ? 'completed' : 'quality_failed'
      await axios.patch(`/api/batch/${batchNo}/status`, { status: finalStatus })
      
      if (finalStatus === 'completed') {
        ElMessage.success('✅ 质检通过！生产完成')
      } else {
        ElMessage.warning('⚠️ 质检未通过，批次已标记')
      }
      
      // 清除本地存储的临时数据
      localStorage.removeItem(`activeStep_${batchNo}`)
      localStorage.removeItem(`currentStage_${batchNo}`)
      localStorage.removeItem('active_production_batch')
      
      setTimeout(() => {
        router.push(`/trace-query?batch=${batchNo}`)
      }, 1500)
    } else {
      ElMessage.error(inspectionRes.data.message || '质检存证失败')
    }
  } catch (error) {
    console.error('提交失败:', error)
    ElMessage.error('提交失败，请重试')
  }
}

// 加载批次
const loadBatches = async () => {
  try {
    const params = userStore.role === 'producer' 
      ? { producerId: userStore.userInfo.user_id }
      : {}
    
    const res = await axios.get('/api/batch/list', { params })
    if (res.data.success) {
      // ✅ 建议：放宽限制，让“待生产”和“生产中”的都能被搜到
      batches.value = res.data.data.filter(b => 
        ['pending', 'producing'].includes(b.status)
      )
    }
  } catch (error) {
    console.error('加载批次失败:', error)
  }
}

// 选择批次
const selectBatch = (batch) => {
  // 清理当前批次的计时器，防止干扰
  clearInterval(fermentationTimer)
  clearInterval(bakingTimer)
  clearInterval(coolingTimer)
  stopSensorStatistics('fermentation')
  stopSensorStatistics('baking')
  
  currentBatch.value = batch
  showBatchSelector.value = false
  
  // 记住当前选中的批次 ID，用于刷新恢复
  localStorage.setItem('active_batch_no', batch.batch_no)
  localStorage.setItem('active_production_batch', JSON.stringify(batch))
  
  // 核心：立即加载该批次的数据
  loadBatchState(batch.batch_no)
  
  ElMessage.success(`已切换到批次 ${batch.batch_no}`)
}

// 创建新批次
const createNewBatch = async () => {
  try {
    const res = await axios.post('/api/batch/create', {
      productName: newBatchForm.product_name,
      productType: newBatchForm.product_type,
      quantity: newBatchForm.quantity,
      unit: newBatchForm.unit,
      productionDate: newBatchForm.productionDate,
      expiryDate: newBatchForm.expiryDate,
      producerId: userInfo.user_id
    })
    
    if (res.data.success) {
      currentBatch.value = res.data.data
      showNewBatchDialog.value = false
      activeStep.value = 0
      // 保存新批次到localStorage
      localStorage.setItem('active_production_batch', JSON.stringify(res.data.data))
      const batchNo = res.data.data.batch_no
      localStorage.setItem(`activeStep_${batchNo}`, '0')
      localStorage.setItem(`currentStage_${batchNo}`, 'prepare')
      ElMessage.success('批次创建成功！开始生产')
      addRecord('批次创建', 'success')
    }
  } catch (error) {
    ElMessage.error('创建失败')
  }
}

// ✅ 统一的批次状态加载函数（解决批次切换时的数据串词问题）
const loadBatchState = (batchNo) => {
  if (!batchNo) return

  console.log(`🔄 正在为批次 ${batchNo} 恢复状态...`)

  // 1. 恢复阶段进度（改用 localStorage 更稳定）
  const savedStep = localStorage.getItem(`activeStep_${batchNo}`)
  const savedStage = localStorage.getItem(`currentStage_${batchNo}`)
  activeStep.value = savedStep ? parseInt(savedStep) : 0
  currentStage.value = savedStage || 'prepare'
  if (currentStage.value === 'prepare') {
    const date = new Date()
    const dateStr = date.getFullYear().toString().slice(2) + 
                    String(date.getMonth() + 1).padStart(2, '0') + 
                    String(date.getDate()).padStart(2, '0')
    
    // 检查是否有缓存的准备数据
    const savedPrepare = localStorage.getItem(`prepare_params_${batchNo}`)
    if (savedPrepare) {
      Object.assign(prepareData, JSON.parse(savedPrepare))
    }

    // 只有在字段为空时才自动生成，避免刷新时覆盖掉已生成的号
    let generated = false
    if (!prepareData.flour_batch) {
      prepareData.flour_batch = `FL${dateStr}${Math.floor(Math.random() * 900) + 100}`
      generated = true
    }
    if (!prepareData.yeast_batch) {
      prepareData.yeast_batch = `YT${dateStr}${Math.floor(Math.random() * 900) + 100}`
      generated = true
    }

    // 如果生成了新号码，立即持久化，防止数据“串词”
    if (generated) {
      localStorage.setItem(`prepare_params_${batchNo}`, JSON.stringify(prepareData))
      console.log('✅ 已自动为新批次分配原料批次号')
    }
  }
  
  // 2. 先恢复计时器状态，再重置未使用的变量
  const fermentStartTime = parseInt(localStorage.getItem(`fermentationStartTime_${batchNo}`) || '0')
  const bakingStartTime = parseInt(localStorage.getItem(`bakingStartTime_${batchNo}`) || '0')
  
  // 根据阶段恢复或重置进度
  if (savedStage === 'fermentation' && fermentStartTime > 0) {
    // 恢复发酵进度
    const initialElapsed = Math.floor((Date.now() - fermentStartTime) / 60000)
    fermentationElapsed.value = initialElapsed
    console.log('✅ 恢复发酵计时，已进行:', initialElapsed, '分钟')
    
    // ✅ 补丁：如果恢复时发现时间已经到了，立即标记完成，防止显示 0 或重新开始
    if (initialElapsed >= fermentationData.duration) {
      localStorage.setItem(`fermentationCompleted_${batchNo}`, 'true')
      fermentationElapsed.value = fermentationData.duration // 强制填满进度条
      console.log('✅ 发酵已完成，进度条已填满')
    }
  } else {
    fermentationElapsed.value = 0
  }
  
  if (savedStage === 'baking' && bakingStartTime > 0) {
    // 恢复烘焙进度
    const initialElapsed = Math.floor((Date.now() - bakingStartTime) / 60000)
    bakingElapsed.value = initialElapsed
    console.log('✅ 恢复烘焙计时，已进行:', initialElapsed, '分钟')
    
    // ✅ 补丁：如果恢复时发现烘焙已经完成，填满进度条
    if (initialElapsed >= bakingData.duration) {
      bakingElapsed.value = bakingData.duration // 强制填满进度条
      console.log('✅ 烘焙已完成，进度条已填满')
    }
  } else {
    bakingElapsed.value = 0
  }
  
  liveData.productTemp = 45 // 默认初始值

  // 2. 恢复具体的表单参数（彻底解决"串词"问题）
  const savedFerment = localStorage.getItem(`ferment_params_${batchNo}`)
  if (savedFerment) {
    Object.assign(fermentationData, JSON.parse(savedFerment))
    console.log('✅ 已恢复发酵设置，时长为:', fermentationData.duration, '分钟')
  } else {
    // 如果没有缓存，重置为默认值，防止被上个批次污染
    Object.assign(fermentationData, { temperature: 36.5, humidity: 80, duration: 90 })
    console.log('⚠️ 未找到发酵缓存，已重置为默认值')
  }

  const savedBaking = localStorage.getItem(`baking_params_${batchNo}`)
  if (savedBaking) {
    Object.assign(bakingData, JSON.parse(savedBaking))
    console.log('✅ 已恢复烘焙设置，时长为:', bakingData.duration, '分钟')
  } else {
    Object.assign(bakingData, { temperature: 200, duration: 25, centerTemp: 78 })
    console.log('⚠️ 未找到烘焙缓存，已重置为默认值')
  }

  const savedCooling = localStorage.getItem(`cooling_params_${batchNo}`)
  if (savedCooling) {
    Object.assign(coolingData, JSON.parse(savedCooling))
  } else {
    Object.assign(coolingData, { temperature: 25, duration: 30 })
  }

  // 3. 恢复特定的冷却温度
  if (savedStage === 'cooling') {
    const savedTemp = localStorage.getItem(`productTemp_${batchNo}`)
    if (savedTemp) {
      liveData.productTemp = parseFloat(savedTemp)
      console.log('✅ 已恢复冷却温度:', liveData.productTemp, '°C')
    }
    startCooling() // 重新开启冷却逻辑
  }

  // 4. 启动计时器（继续计时）
  if (savedStage === 'fermentation' && fermentStartTime > 0) {
    // 启动发酵计时器
    fermentationTimer = setInterval(() => {
      const startTime = parseInt(localStorage.getItem(`fermentationStartTime_${batchNo}`) || '0')
      if (startTime > 0) {
        const elapsed = Math.floor((Date.now() - startTime) / 60000)
        fermentationElapsed.value = elapsed
        
        if (elapsed >= fermentationData.duration) {
          clearInterval(fermentationTimer)
          localStorage.setItem(`fermentationCompleted_${batchNo}`, 'true')
          ElMessage.success('✅ 发酵已完成！系统已自动保存，请点击按钮进入下一阶段')
        }
      }
    }, 1000)
  } else if (savedStage === 'baking' && bakingStartTime > 0) {
    // 启动烘焙计时器
    bakingTimer = setInterval(() => {
      const startTime = parseInt(localStorage.getItem(`bakingStartTime_${batchNo}`) || '0')
      if (startTime > 0) {
        const elapsed = Math.floor((Date.now() - startTime) / 60000)
        bakingElapsed.value = elapsed
        
        if (elapsed >= bakingData.duration) {
          clearInterval(bakingTimer)
          ElMessage.success('⏰ 烘焙时间已到，可以进入冷却阶段！')
        }
      }
    }, 60000)
  }
}

// 添加记录
const addRecord = (content, type = 'primary') => {
  productionRecords.value.unshift({
    id: Date.now(),
    time: new Date().toLocaleTimeString(),
    content,
    type
  })
}

// 自动同步
const startAutoSync = () => {
  autoSyncing.value = true
  setTimeout(() => {
    fermentationData.temperature = liveData.fermentTemp
    fermentationData.humidity = liveData.fermentHumidity
    autoSyncing.value = false
  }, 1500)
}

// 模拟传感器控制
let sensorSimulationTimer = null

const toggleSensorSimulation = (enabled) => {
  if (enabled) {
    ElMessage.success('🎬 模拟传感器已启动，数据将实时跳动')
    sensorSimulationTimer = setInterval(() => {
      // ✅ 1. 全局环境波动（任何阶段都更新）
      liveEnv.temperature = (24 + Math.random() * 2).toFixed(1)
      liveEnv.humidity = Math.floor(60 + Math.random() * 5)
      
      // ✅ 2. 发酵阶段：只有在发酵中才更新表单值（防止干扰其他批次）
      if (currentStage.value === 'fermentation') {
        liveData.fermentTemp = (35 + Math.random() * 3).toFixed(1)
        liveData.fermentHumidity = Math.floor(75 + Math.random() * 10)
        fermentationData.temperature = parseFloat(liveData.fermentTemp)
        fermentationData.humidity = liveData.fermentHumidity
      }
      
      // ✅ 3. 烘焙阶段：只有在烘焙中才更新表单值
      if (currentStage.value === 'baking') {
        liveData.ovenTemp = Math.floor(195 + Math.random() * 10)
        liveData.centerTemp = Math.floor(72 + Math.random() * 10)
        bakingData.temperature = liveData.ovenTemp
        bakingData.centerTemp = liveData.centerTemp
      }
      
      // ✅ 4. 冷却阶段：保存温度到本地，防止刷新重置
      if (currentStage.value === 'cooling' && liveData.productTemp > 25) {
        liveData.productTemp = Math.max(25, liveData.productTemp - Math.random() * 2)
        // 立即存入本地，防止刷新重置
        if (currentBatch.value.batch_no) {
          localStorage.setItem(`productTemp_${currentBatch.value.batch_no}`, liveData.productTemp.toString())
        }
        coolingData.temperature = Math.floor(liveData.productTemp)
      }
    }, 2000) // 每2秒更新一次
  } else {
    ElMessage.info('模拟传感器已关闭')
    if (sensorSimulationTimer) {
      clearInterval(sensorSimulationTimer)
      sensorSimulationTimer = null
    }
  }
}

// 监听发酵参数变化并自动保存
watch(fermentationData, (newVal) => {
  if (currentBatch.value.batch_no) {
    localStorage.setItem(`ferment_params_${currentBatch.value.batch_no}`, JSON.stringify(newVal))
    console.log('💾 已保存发酵参数:', newVal.duration, '分钟')
  }
}, { deep: true })

// 监听烘焙参数变化并自动保存
watch(bakingData, (newVal) => {
  if (currentBatch.value.batch_no) {
    localStorage.setItem(`baking_params_${currentBatch.value.batch_no}`, JSON.stringify(newVal))
    console.log('💾 已保存烘焙参数:', newVal.duration, '分钟')
  }
}, { deep: true })

// 监听冷却参数变化并自动保存
watch(coolingData, (newVal) => {
  if (currentBatch.value.batch_no) {
    localStorage.setItem(`cooling_params_${currentBatch.value.batch_no}`, JSON.stringify(newVal))
  }
}, { deep: true })

let liveUpdateTimer = null

onMounted(() => {
  loadBatches()
  
  // 1. 优先恢复"批次上下文"
  const savedBatch = localStorage.getItem('active_production_batch')
  if (savedBatch) {
    try {
      currentBatch.value = JSON.parse(savedBatch)
      const bno = currentBatch.value.batch_no
      console.log('已恢复批次:', bno)
      
      // 2. 只有拿到 bno 后，才去执行 loadBatchState
      if (bno) {
        loadBatchState(bno)
      }
    } catch (e) {
      console.error('恢复批次失败:', e)
      localStorage.removeItem('active_production_batch')
    }
  }
  
  // 基础数据更新（不是模拟传感器）
  liveUpdateTimer = setInterval(() => {
    if (!sensorSimulation.value) {
      // 只在未开启模拟时做轻微波动
      liveData.fermentTemp = (36 + Math.random() * 0.5).toFixed(1)
      liveData.fermentHumidity = Math.floor(79 + Math.random() * 2)
      liveData.ovenTemp = Math.floor(199 + Math.random() * 2)
    }
  }, 5000)
})

// BakeryWorkbench.vue 脚本部分
const autoGenerateIngredientBatches = () => {
  const date = new Date()
  const dateStr = date.getFullYear().toString().slice(2) + 
                  String(date.getMonth() + 1).padStart(2, '0') + 
                  String(date.getDate()).padStart(2, '0')
  
  // 只有在字段为空时才生成，防止覆盖已有的记录
  if (!prepareData.flour_batch) {
    const randomF = Math.floor(Math.random() * 900) + 100
    prepareData.flour_batch = `FL${dateStr}${randomF}`
  }
  
  if (!prepareData.yeast_batch) {
    const randomY = Math.floor(Math.random() * 900) + 100
    prepareData.yeast_batch = `YT${dateStr}${randomY}`
  }
}

// 地图相关变量
let map = null
let geocoder = null

// 打开地图选择器
const openMapSelector = () => {
  mapDialogVisible.value = true
}

// 初始化地图（在弹窗打开动画结束后执行）
const initMap = () => {
  if (map) return // 避免重复初始化

  // 初始化地图实例
  map = new AMap.Map('map-container', {
    zoom: 15,
    center: [116.397428, 39.90923] // 默认定位到北京，可以改为你所在的城市
  })

  // 初始化逆地理编码插件
  geocoder = new AMap.Geocoder({
    city: "010", // 城市代码，010是北京
    radius: 1000
  })

  // 监听地图点击事件
  map.on('click', (e) => {
    const lnglat = e.lnglat
    
    // 在点击处添加/移动标记
    const marker = new AMap.Marker({ position: lnglat })
    map.clearMap() // 清除旧标记
    map.add(marker)

    // 逆地理编码：经纬度 -> 文字地址
    geocoder.getAddress(lnglat, (status, result) => {
      if (status === 'complete' && result.regeocode) {
        tempAddress.value = result.regeocode.formattedAddress
        console.log('📍 选定地址:', tempAddress.value)
      } else {
        ElMessage.error('地址解析失败，请重新选择')
      }
    })
  })
}

// 地址搜索功能
const searchLocation = () => {
  if (!searchKeyword.value.trim()) {
    ElMessage.warning('请输入搜索关键词')
    return
  }
  
  searching.value = true
  
  // 使用高德地图地理编码：文字地址 -> 经纬度
  AMap.plugin('AMap.Geocoder', () => {
    const geocoder = new AMap.Geocoder({
      city: '全国'
    })
    
    geocoder.getLocation(searchKeyword.value, (status, result) => {
      searching.value = false
      
      if (status === 'complete' && result.geocodes && result.geocodes.length > 0) {
        const location = result.geocodes[0]
        const lnglat = location.location
        
        // 地图移动到搜索结果
        map.setZoomAndCenter(15, [lnglat.lng, lnglat.lat])
        
        // 添加标记
        map.clearMap()
        const marker = new AMap.Marker({ position: lnglat })
        map.add(marker)
        
        // 更新地址
        tempAddress.value = location.formattedAddress
        console.log('🔍 搜索到地址:', tempAddress.value)
        ElMessage.success('地址定位成功')
      } else {
        ElMessage.error('未找到该地址，请尝试更详细的关键词')
      }
    })
  })
}

// 获取天气信息
const fetchWeather = (address) => {
  // 解析城市名称（从地址中提取）
  const cityMatch = address.match(/^(.+?[市|省|自治区])/)
  let city = cityMatch ? cityMatch[1] : '北京市'
  
  // 移除"省"、"市"等后缀
  city = city.replace(/省|市|自治区/g, '')
  
  console.log('🌤️ 正在获取天气，城市:', city)
  
  // 使用高德天气API
  AMap.plugin('AMap.Weather', () => {
    const weather = new AMap.Weather()
    
    weather.getLive(city, (err, data) => {
      if (!err && data && data.info === 'OK') {
        outdoorWeather.weather = data.weather
        outdoorWeather.temperature = data.temperature
        outdoorWeather.city = data.city
        console.log('✅ 天气获取成功:', data)
        ElMessage.success(`已获取${data.city}天气：${data.weather} ${data.temperature}°C`)
      } else {
        console.warn('⚠️ 天气获取失败，使用默认值')
        outdoorWeather.weather = '未知'
        outdoorWeather.temperature = '--'
      }
    })
  })
}

// 确认选择并将结果回填到表单
const confirmAddress = () => {
  if (!tempAddress.value) {
    ElMessage.warning('请先在地图上点击选择一个位置')
    return
  }
  
  prepareData.location = tempAddress.value
  localStorage.setItem(`prepare_params_${currentBatch.value.batch_no}`, JSON.stringify(prepareData))
  
  // 获取该地址的天气
  fetchWeather(tempAddress.value)
  
  mapDialogVisible.value = false
  ElMessage.success('地址更新成功，正在获取天气...')
}

onUnmounted(() => {
  if (liveUpdateTimer) clearInterval(liveUpdateTimer)
  if (sensorSimulationTimer) clearInterval(sensorSimulationTimer)
  clearInterval(fermentationTimer)
  clearInterval(bakingTimer)
  clearInterval(coolingTimer)
  stopSensorStatistics('fermentation')
  stopSensorStatistics('baking')
})
</script>

<style scoped>
.bakery-workbench {
  padding: 20px;
  background: #f5f7fa;
  min-height: calc(100vh - 100px);
}

/* 任务头 */
.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
}

.batch-badge {
  display: flex;
  align-items: center;
  gap: 15px;
}

.batch-icon {
  font-size: 48px;
}

.batch-no {
  font-size: 20px;
  font-weight: bold;
  color: var(--el-color-primary);
  font-family: 'Courier New', monospace;
}

.batch-meta {
  font-size: 14px;
  color: var(--el-text-color-secondary);
  margin-top: 5px;
}

.task-actions {
  display: flex;
  gap: 10px;
}

/* 工作流卡片 */
.workflow-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.workflow-progress {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 150px;
}

.progress-text {
  font-weight: bold;
  color: var(--el-color-primary);
  min-width: 40px;
}

/* 阶段内容 */
.stage-content {
  padding: 20px 0;
}

/* 自动字段组 */
.auto-field-group {
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.auto-sync-status {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
  border-radius: 6px;
  font-size: 13px;
}

.auto-sync-status.syncing {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.live-value {
  font-size: 14px;
  color: var(--el-text-color-primary);
  font-weight: bold;
}

.value-number {
  color: var(--el-color-primary);
  font-size: 16px;
}

.field-error :deep(.el-input-number) {
  border: 2px solid var(--el-color-danger);
  animation: shake 0.3s;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

.field-error-msg {
  margin-top: 8px;
  padding: 8px 12px;
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
  border-radius: 6px;
  font-size: 13px;
}

.field-hint {
  margin-top: 5px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* 实时指示器 */
.live-indicator {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--el-color-success);
  animation: breathing 2s ease-in-out infinite;
}

@keyframes breathing {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.9); }
}

/* 监控卡片 */
.monitor-card {
  margin-bottom: 20px;
}

/* 固定监控卡片 */
.fixed-monitor-card {
  position: fixed;
  top: 100px;
  right: 30px;
  width: 350px;
  max-height: calc(100vh - 120px);
  overflow-y: auto;
  z-index: 100;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

/* 移动端适配：固定卡片在小屏幕上恢复正常流式布局 */
@media (max-width: 1200px) {
  .fixed-monitor-card {
    position: static;
    width: 100%;
    max-height: none;
  }
}

.monitor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sensor-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: var(--el-color-success);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--el-color-success);
}

.status-dot.breathing {
  animation: breathing 2s ease-in-out infinite;
}

/* 环境网格 */
.env-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  padding: 15px 0;
}

.env-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
}

.env-icon {
  font-size: 32px;
}

.env-info {
  flex: 1;
}

.env-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 5px;
}

.env-value {
  font-size: 24px;
  font-weight: bold;
}

.temp-normal { color: var(--el-color-success); }
.temp-high { color: var(--el-color-danger); }
.temp-low { color: var(--el-color-info); }

.env-good { color: var(--el-color-success); font-weight: bold; }
.env-warning { color: var(--el-color-warning); font-weight: bold; }

/* 阶段监控 */
.stage-monitor {
  padding: 15px 0;
}

.monitor-title {
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 12px;
  color: var(--el-text-color-primary);
}

.monitor-data {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.data-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background: var(--el-fill-color-light);
  border-radius: 6px;
}

.data-item .label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.data-item .value {
  font-size: 16px;
  font-weight: bold;
  color: var(--el-color-primary);
}

.data-item .trend {
  font-size: 18px;
}

/* HACCP检查 */
.haccp-checks {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.check-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-radius: 6px;
  background: var(--el-fill-color-light);
}

/* 营养预览 */
.nutrition-preview {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.nutrition-item {
  padding: 12px;
  background: var(--el-fill-color-light);
  border-radius: 6px;
  text-align: center;
}

.nutrition-item .label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 5px;
}

.nutrition-item .value {
  font-size: 16px;
  font-weight: bold;
  color: var(--el-text-color-primary);
}

/* 批次任务列表 */
.batch-task-list {
  max-height: 500px;
  overflow-y: auto;
  padding: 5px;
}

.batch-task-card {
  display: flex;
  align-items: center;
  padding: 15px;
  margin-bottom: 10px;
  background: #fff;
  border: 2px solid #e4e7ed;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
}

.batch-task-card:hover {
  border-color: var(--el-color-primary);
  box-shadow: 0 2px 12px rgba(64, 158, 255, 0.15);
  transform: translateY(-2px);
}

.batch-task-card.pending {
  border-left: 4px solid #409eff;
}

.task-icon {
  font-size: 40px;
  margin-right: 15px;
}

.task-info {
  flex: 1;
}

.task-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.task-name {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}

.task-meta {
  display: flex;
  gap: 15px;
  margin-bottom: 5px;
  font-size: 13px;
  color: #606266;
}

.batch-no {
  color: #909399;
}

.quantity {
  color: #67c23a;
  font-weight: 500;
}

.task-time {
  font-size: 12px;
  color: #c0c4cc;
}

.task-action {
  display: flex;
  align-items: center;
}

.arrow-icon {
  font-size: 20px;
  color: #c0c4cc;
  transition: all 0.3s;
}

.batch-task-card:hover .arrow-icon {
  color: var(--el-color-primary);
  transform: translateX(5px);
}
</style>
