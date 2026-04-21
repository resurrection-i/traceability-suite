<template>
  <router-view />
</template>

<script setup>
import { onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { useThemeStore } from '@/store/theme'

const userStore = useUserStore()
const themeStore = useThemeStore()

// 页面加载时恢复用户信息和主题设置
onMounted(() => {
  userStore.restoreUser()
  themeStore.loadSettings()
  
  // 恢复显示模式
  const savedSettings = localStorage.getItem('systemSettings')
  if (savedSettings) {
    const settings = JSON.parse(savedSettings)
    if (settings.displayMode === 'dark') {
      document.documentElement.classList.add('dark')
      document.body.style.backgroundColor = '#1a1a1a'
      document.body.style.color = '#ffffff'
      themeStore.isDarkMode = true  // 更新store状态
    } else {
      document.documentElement.classList.remove('dark')
      document.body.style.backgroundColor = '#f5f7fa'
      document.body.style.color = '#303133'
      themeStore.isDarkMode = false  // 更新store状态
    }
  }
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

/* 深色模式样式 */
.dark {
  color-scheme: dark;
}

.dark .el-card {
  background-color: #2c2c2c !important;
  border-color: #3a3a3a !important;
  color: #ffffff !important;
}

.dark .el-table {
  background-color: #2c2c2c !important;
  color: #ffffff !important;
}

.dark .el-table th,
.dark .el-table tr {
  background-color: #2c2c2c !important;
  color: #ffffff !important;
}

.dark .el-input__wrapper {
  background-color: #3a3a3a !important;
  color: #ffffff !important;
}

.dark .el-dialog {
  background-color: #2c2c2c !important;
  color: #ffffff !important;
}

.dark .el-form-item__label {
  color: #ffffff !important;
}

.dark .main-content {
  background: #1a1a1a !important;
}

.dark .header {
  background: #2c2c2c !important;
  color: #ffffff !important;
}

body {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB',
    'Microsoft YaHei', '微软雅黑', Arial, sans-serif;
  background-color: #f5f7fa;
}

#app {
  width: 100%;
  min-height: 100vh;
}
</style>
