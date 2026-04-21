<template>
  <div class="settings-page">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <el-icon><Setting /></el-icon>
          <span>系统设置</span>
        </div>
      </template>
      
      <el-tabs v-model="activeTab" class="settings-tabs">
        <!-- 外观设置 -->
        <el-tab-pane label="外观设置" name="appearance" :lazy="false">
          <div class="settings-section">
            <h3>🎨 主题颜色</h3>
            <p class="section-desc">选择您喜欢的主题颜色</p>
            
            <div class="theme-colors">
              <div
                v-for="theme in themes"
                :key="theme.name"
                class="theme-item"
                :class="{ active: currentTheme === theme.name }"
                @click="changeTheme(theme)"
              >
                <div class="color-preview" :style="{ backgroundColor: theme.color }"></div>
                <span class="theme-name">{{ theme.label }}</span>
                <el-icon v-if="currentTheme === theme.name" class="check-icon"><Check /></el-icon>
              </div>
            </div>
            
            <el-divider />
            
            <h3>📐 布局设置</h3>
            <p class="section-desc">调整系统布局</p>
            
            <div class="setting-item">
              <div class="setting-label">
                <span>侧边栏宽度</span>
                <span class="setting-value">{{ sidebarWidth }}px</span>
              </div>
              <el-slider v-model="sidebarWidth" :min="180" :max="260" :step="20" @change="applyLayoutSettings" />
            </div>
            
            <el-divider />
            
            <h3>🌓 显示模式</h3>
            <p class="section-desc">切换明暗模式</p>
            
            <el-radio-group v-model="displayMode" class="mode-group" @change="applyDisplayMode">
              <el-radio-button value="light">
                <el-icon><Sunny /></el-icon>
                浅色模式
              </el-radio-button>
              <el-radio-button value="dark">
                <el-icon><Moon /></el-icon>
                深色模式
              </el-radio-button>
            </el-radio-group>
          </div>
        </el-tab-pane>
        
        <!-- 数据安全 -->
        <el-tab-pane label="数据安全" name="security">
          <div class="settings-section">
            <h3>🔐 数据加密</h3>
            <p class="section-desc">保护溯源数据安全</p>
            
            <div class="security-item">
              <div class="security-info">
                <div class="security-title">区块链存储</div>
                <div class="security-desc">所有溯源数据自动上链，确保数据不可篡改</div>
              </div>
              <el-tag type="success">已启用</el-tag>
            </div>
            
            <div class="security-item">
              <div class="security-info">
                <div class="security-title">数据加密传输</div>
                <div class="security-desc">使用HTTPS协议加密传输，保护数据安全</div>
              </div>
              <el-tag type="success">已启用</el-tag>
            </div>
            
            <div class="security-item">
              <div class="security-info">
                <div class="security-title">数据完整性验证</div>
                <div class="security-desc">自动验证链上数据与本地数据一致性</div>
              </div>
              <el-switch v-model="security.dataVerification" @change="saveSecuritySettings" />
            </div>
            
            <el-divider />
            
            <h3>🔑 访问控制</h3>
            <p class="section-desc">管理数据访问权限</p>
            
            <div class="security-item">
              <div class="security-info">
                <div class="security-title">角色权限控制</div>
                <div class="security-desc">基于角色的访问控制（RBAC），不同角色拥有不同权限</div>
              </div>
              <el-tag type="info">系统级</el-tag>
            </div>
            
            <div class="security-item">
              <div class="security-info">
                <div class="security-title">操作日志记录</div>
                <div class="security-desc">记录所有数据操作，便于审计追溯</div>
              </div>
              <el-switch v-model="security.operationLog" @change="saveSecuritySettings" />
            </div>
            
            <el-divider />
            
            <h3>⚠️ 安全提醒</h3>
            <p class="section-desc">数据异常提醒</p>
            
            <div class="security-item">
              <div class="security-info">
                <div class="security-title">数据篡改警告</div>
                <div class="security-desc">检测到数据与区块链不一致时发出警告</div>
              </div>
              <el-switch v-model="security.tamperAlert" @change="saveSecuritySettings" />
            </div>
            
            <div class="security-item">
              <div class="security-info">
                <div class="security-title">异常访问提醒</div>
                <div class="security-desc">检测到异常访问行为时发出提醒</div>
              </div>
              <el-switch v-model="security.abnormalAlert" @change="saveSecuritySettings" />
            </div>
          </div>
        </el-tab-pane>
        
        <!-- 关于 -->
        <el-tab-pane label="关于" name="about">
          <div class="settings-section about-section">
            <div class="about-logo">
              <el-icon :size="80"><Shop /></el-icon>
            </div>
            
            <h2>食品溯源系统</h2>
            <p class="version">版本 1.0.0</p>
            
            <el-divider />
            
            <div class="about-info">
              <div class="info-item">
                <span class="label">开发团队：</span>
                <span class="value">食品安全团队</span>
              </div>
              <div class="info-item">
                <span class="label">技术栈：</span>
                <span class="value">Vue 3 + Element Plus + Node.js + MySQL + Blockchain</span>
              </div>
              <div class="info-item">
                <span class="label">更新时间：</span>
                <span class="value">2025-10-31</span>
              </div>
            </div>
            
            <el-divider />
            
            <div class="about-links">
              <el-button type="primary" link>使用文档</el-button>
              <el-button type="primary" link>反馈问题</el-button>
              <el-button type="primary" link>检查更新</el-button>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
      
      <!-- 底部操作按钮 -->
      <div class="settings-footer">
        <el-button @click="resetSettings">恢复默认</el-button>
        <el-button type="primary" @click="saveSettings" :loading="saving">保存设置</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useThemeStore } from '@/store/theme'
import { ElMessage } from 'element-plus'
import { Setting, Check, Sunny, Moon, Monitor, Shop } from '@element-plus/icons-vue'

const themeStore = useThemeStore()
const activeTab = ref('appearance')
const saving = ref(false)

// 主题设置
const themes = [
  { name: 'default', label: '默认蓝', color: '#409EFF' },
  { name: 'green', label: '清新绿', color: '#67C23A' },
  { name: 'orange', label: '活力橙', color: '#E6A23C' },
  { name: 'red', label: '热情红', color: '#F56C6C' },
  { name: 'purple', label: '优雅紫', color: '#9C27B0' },
  { name: 'cyan', label: '科技青', color: '#00BCD4' }
]

const currentTheme = ref('default')
const sidebarWidth = ref(200)
const fontSize = ref(14)
const displayMode = ref('light')

// 数据安全设置
const security = ref({
  dataVerification: true,
  operationLog: true,
  tamperAlert: true,
  abnormalAlert: false
})

// 切换主题
const changeTheme = (theme) => {
  currentTheme.value = theme.name
  
  // 使用主题store应用主题
  themeStore.applyTheme(theme.name, theme.color)
  
  ElMessage.success(`已切换到${theme.label}主题`)
}

// 应用布局设置（实时）
const applyLayoutSettings = () => {
  // 使用主题store应用布局设置
  themeStore.applyLayout(sidebarWidth.value, fontSize.value)
  
  // 同时保存到localStorage
  const allSettings = JSON.parse(localStorage.getItem('systemSettings') || '{}')
  allSettings.sidebarWidth = sidebarWidth.value
  allSettings.fontSize = fontSize.value
  localStorage.setItem('systemSettings', JSON.stringify(allSettings))
}

// 应用显示模式
const applyDisplayMode = () => {
  // 保存显示模式
  const allSettings = JSON.parse(localStorage.getItem('systemSettings') || '{}')
  allSettings.displayMode = displayMode.value
  localStorage.setItem('systemSettings', JSON.stringify(allSettings))
  
  // 应用显示模式
  if (displayMode.value === 'dark') {
    document.documentElement.classList.add('dark')
    document.body.style.backgroundColor = '#1a1a1a'
    document.body.style.color = '#ffffff'
    themeStore.isDarkMode = true  // 更新store状态
    ElMessage.success('已切换到深色模式')
  } else {
    document.documentElement.classList.remove('dark')
    document.body.style.backgroundColor = '#f5f7fa'
    document.body.style.color = '#303133'
    themeStore.isDarkMode = false  // 更新store状态
    ElMessage.success('已切换到浅色模式')
  }
}

// 保存设置
const saveSettings = () => {
  saving.value = true
  
  // 使用主题store应用布局设置
  themeStore.applyLayout(sidebarWidth.value, fontSize.value)
  
  // 保存安全设置
  const allSettings = JSON.parse(localStorage.getItem('systemSettings') || '{}')
  allSettings.security = security.value
  allSettings.displayMode = displayMode.value
  localStorage.setItem('systemSettings', JSON.stringify(allSettings))
  
  setTimeout(() => {
    saving.value = false
    ElMessage.success('设置已保存')
  }, 500)
}

// 保存安全设置
const saveSecuritySettings = () => {
  const allSettings = JSON.parse(localStorage.getItem('systemSettings') || '{}')
  allSettings.security = security.value
  localStorage.setItem('systemSettings', JSON.stringify(allSettings))
  ElMessage.success('安全设置已保存')
}

// 恢复默认
const resetSettings = () => {
  currentTheme.value = 'default'
  sidebarWidth.value = 200
  fontSize.value = 14
  displayMode.value = 'light'
  security.value = {
    dataVerification: true,
    operationLog: true,
    tamperAlert: true,
    abnormalAlert: false
  }
  
  // 使用主题store重置
  themeStore.resetSettings()
  
  ElMessage.success('已恢复默认设置')
}

// 加载设置
const loadSettings = () => {
  // 从主题store加载
  currentTheme.value = themeStore.currentTheme
  sidebarWidth.value = themeStore.sidebarWidth
  fontSize.value = themeStore.fontSize
  
  // 加载其他设置
  const savedSettings = localStorage.getItem('systemSettings')
  if (savedSettings) {
    const settings = JSON.parse(savedSettings)
    displayMode.value = settings.displayMode || 'light'
    security.value = settings.security || security.value
  }
}

onMounted(() => {
  loadSettings()
})
</script>

<style scoped>
.settings-page {
  padding: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.settings-section {
  padding: 20px;
}

.settings-section h3 {
  margin: 0 0 8px 0;
  font-size: 16px;
  color: #303133;
}

.section-desc {
  margin: 0 0 20px 0;
  font-size: 13px;
  color: #909399;
}

/* 主题颜色 */
.theme-colors {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.theme-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  border: 2px solid #dcdfe6;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
}

.theme-item:hover {
  border-color: #409eff;
  transform: translateY(-2px);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.theme-item.active {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.color-preview {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  margin-bottom: 8px;
}

.theme-name {
  font-size: 14px;
  color: #606266;
}

.check-icon {
  position: absolute;
  top: 8px;
  right: 8px;
  color: #409eff;
  font-size: 18px;
}

/* 设置项 */
.setting-item {
  margin-bottom: 24px;
}

.setting-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.setting-label span:first-child {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.setting-desc {
  font-size: 12px;
  color: #909399;
  display: block;
  margin-top: 4px;
}

.setting-value {
  font-size: 14px;
  color: #409eff;
  font-weight: bold;
}

.mode-group {
  width: 100%;
  display: flex;
  gap: 12px;
}

.mode-group :deep(.el-radio-button) {
  flex: 1;
}

.mode-group :deep(.el-radio-button__inner) {
  width: 100%;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
  border: 2px solid #dcdfe6;
  border-radius: 8px;
  transition: all 0.3s;
}

.mode-group :deep(.el-radio-button__inner:hover) {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}

.mode-group :deep(.el-radio-button.is-active .el-radio-button__inner) {
  background-color: var(--el-color-primary);
  border-color: var(--el-color-primary);
  color: #ffffff;
  font-weight: bold;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
}

.mode-group :deep(.el-icon) {
  font-size: 18px;
}

/* 安全设置 */
.security-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  margin-bottom: 12px;
}

.security-title {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
  margin-bottom: 4px;
}

.security-desc {
  font-size: 12px;
  color: #909399;
}

/* 关于 */
.about-section {
  text-align: center;
}

.about-logo {
  margin: 20px 0;
  color: #409eff;
}

.about-section h2 {
  margin: 16px 0 8px 0;
  font-size: 24px;
  color: #303133;
}

.version {
  color: #909399;
  font-size: 14px;
}

.about-info {
  text-align: left;
  max-width: 600px;
  margin: 0 auto;
}

.about-info .info-item {
  display: flex;
  padding: 12px 0;
  border-bottom: 1px solid #ebeef5;
}

.about-info .label {
  width: 120px;
  color: #909399;
  font-size: 14px;
}

.about-info .value {
  flex: 1;
  color: #303133;
  font-size: 14px;
}

.about-links {
  margin-top: 20px;
}

/* 底部按钮 */
.settings-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px;
  border-top: 1px solid #ebeef5;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .settings-page {
    padding: 12px;
  }
  
  .settings-section {
    padding: 12px;
  }
  
  .theme-colors {
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }
  
  .security-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}
</style>
