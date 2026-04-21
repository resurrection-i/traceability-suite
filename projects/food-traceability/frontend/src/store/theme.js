import { defineStore } from 'pinia'

export const useThemeStore = defineStore('theme', {
  state: () => ({
    currentTheme: 'warm-grain',
    themeColor: '#D97706', // 温暖谷物色系 - 琥珀色
    sidebarWidth: 200,
    fontSize: 14,
    isDarkMode: false
  }),
  
  actions: {
    // 应用主题
    applyTheme(theme, color) {
      this.currentTheme = theme
      this.themeColor = color
      
      // 应用到全局CSS变量
      document.documentElement.style.setProperty('--el-color-primary', color)
      
      // 保存到localStorage
      this.saveSettings()
    },
    
    // 应用布局设置
    applyLayout(sidebarWidth, fontSize) {
      this.sidebarWidth = sidebarWidth
      this.fontSize = fontSize
      
      // 应用字体大小到body
      document.body.style.fontSize = `${fontSize}px`
      
      // 保存到localStorage
      this.saveSettings()
    },
    
    // 保存设置
    saveSettings() {
      const settings = {
        theme: this.currentTheme,
        themeColor: this.themeColor,
        sidebarWidth: this.sidebarWidth,
        fontSize: this.fontSize
      }
      localStorage.setItem('systemSettings', JSON.stringify(settings))
    },
    
    // 加载设置
    loadSettings() {
      const savedSettings = localStorage.getItem('systemSettings')
      if (savedSettings) {
        try {
          const settings = JSON.parse(savedSettings)
          this.currentTheme = settings.theme || 'default'
          this.themeColor = settings.themeColor || '#409EFF'
          this.sidebarWidth = settings.sidebarWidth || 200
          this.fontSize = settings.fontSize || 14
          
          // 应用主题颜色
          document.documentElement.style.setProperty('--el-color-primary', this.themeColor)
          
          // 应用字体大小到body
          document.body.style.fontSize = `${this.fontSize}px`
        } catch (error) {
          console.error('加载设置失败:', error)
        }
      }
    },
    
    // 重置设置
    resetSettings() {
      this.currentTheme = 'warm-grain'
      this.themeColor = '#D97706'
      this.sidebarWidth = 200
      this.fontSize = 14
      
      document.documentElement.style.setProperty('--el-color-primary', '#D97706')
      document.body.style.fontSize = '14px'
      
      this.saveSettings()
    }
  }
})
