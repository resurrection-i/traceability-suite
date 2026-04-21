import { defineStore } from 'pinia'
import { login as loginApi } from '@/api'

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: null,
    token: sessionStorage.getItem('token') || ''  // 改用 sessionStorage
  }),
  
  getters: {
    isLoggedIn: (state) => !!state.token,
    role: (state) => state.userInfo?.role || '',
    userRole: (state) => state.userInfo?.role || '',
    userId: (state) => state.userInfo?.user_id || null,
    username: (state) => state.userInfo?.username || '',
    realName: (state) => state.userInfo?.real_name || ''
  },
  
  actions: {
    // 登录
    async login(loginForm) {
      try {
        const res = await loginApi(loginForm)
        this.userInfo = res.data
        this.token = 'logged_in' // 简化版，实际项目应该有真实token
        // 使用 sessionStorage 存储，关闭浏览器后自动清除
        sessionStorage.setItem('token', this.token)
        sessionStorage.setItem('userInfo', JSON.stringify(res.data))
        return res
      } catch (error) {
        throw error
      }
    },
    
    // 登出（手术级清理：只删除用户信息，保留业务进度）
    logout() {
      this.userInfo = null
      this.token = ''
      
      // ✅ 只删除用户相关数据，不要动生产进度数据
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('userInfo')
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      
      // 可选：如果希望切换用户后必须重新选择批次，取消下面的注释
      // localStorage.removeItem('active_batch_no')
      // localStorage.removeItem('active_production_batch')
      
      // ⚠️ 不要使用 localStorage.clear() 或 sessionStorage.clear()
      // 这会删除所有批次的生产进度数据（fermentationStartTime_xxx, baking_params_xxx 等）
    },
    
    // 从会话存储恢复用户信息
    restoreUser() {
      const userInfo = sessionStorage.getItem('userInfo')
      if (userInfo) {
        this.userInfo = JSON.parse(userInfo)
      }
    }
  }
})
