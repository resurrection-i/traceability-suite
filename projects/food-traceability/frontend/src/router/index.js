import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/store/user'
import { ElMessage } from 'element-plus'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/pages/Login.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/pages/DashboardKanban.vue'),
        meta: { title: '生产看板', requiresAuth: true, roles: ['producer', 'admin'] }
      },
      {
        path: 'logistics-dashboard',
        name: 'LogisticsDashboard',
        component: () => import('@/pages/LogisticsDashboard.vue'),
        meta: { title: '物流工作台', requiresAuth: true, roles: ['logistics'] }
      },
      {
        path: 'retailer-dashboard',
        name: 'RetailerDashboard',
        component: () => import('@/pages/RetailerDashboard.vue'),
        meta: { title: '零售工作台', requiresAuth: true, roles: ['retailer'] }
      },
      {
        path: 'consumer-dashboard',
        name: 'ConsumerDashboard',
        component: () => import('@/pages/ConsumerDashboard.vue'),
        meta: { title: '我的溯源', requiresAuth: false, roles: ['consumer'] }
      },
      {
        path: 'admin-dashboard',
        name: 'AdminDashboard',
        component: () => import('@/pages/AdminDashboard.vue'),
        meta: { title: '全链路监控', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: 'batch',
        name: 'Batch',
        component: () => import('@/pages/Batch.vue'),
        meta: { title: '批次管理', requiresAuth: true }
      },
      {
        path: 'bakery-workbench',
        name: 'BakeryWorkbench',
        component: () => import('@/pages/BakeryWorkbench.vue'),
        meta: { title: '烘焙工作台', requiresAuth: true }
      },
      {
        path: 'trace-upload',
        name: 'TraceUpload',
        component: () => import('@/pages/TraceUploadNew.vue'),
        meta: { title: '数据上传', requiresAuth: true, roles: ['producer', 'logistics', 'retailer'] }
      },
      // ⚠️ 已弃用：TraceUploadEnhanced页面，改用烘焙工作台的自动化流程
      // {
      //   path: 'trace-upload-enhanced',
      //   name: 'TraceUploadEnhanced',
      //   component: () => import('@/pages/TraceUploadEnhanced.vue'),
      //   meta: { title: '智能数据录入', requiresAuth: true, roles: ['producer', 'logistics', 'retailer'] }
      // },
      // ⚠️ 已弃用：生产指挥舱页面，改用烘焙工作台的统一流程
      // {
      //   path: 'production-cockpit',
      //   name: 'ProductionCockpit',
      //   component: () => import('@/pages/ProductionCockpit.vue'),
      //   meta: { title: '生产指挥舱', requiresAuth: true }
      // },
      {
        path: 'trace-query',
        name: 'TraceQuery',
        component: () => import('@/pages/TraceQueryIntegrated.vue'),
        meta: { title: '产品溯源与验证', requiresAuth: false }
      },
      {
        path: 'consumer-view',
        name: 'ConsumerView',
        component: () => import('@/pages/ConsumerView.vue'),
        meta: { title: '产品详情', requiresAuth: false, roles: ['consumer'] }
      },
      {
        path: 'user',
        name: 'User',
        component: () => import('@/pages/User.vue'),
        meta: { title: '用户管理', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: 'logs',
        name: 'Logs',
        component: () => import('@/pages/Logs.vue'),
        meta: { title: '日志管理', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/pages/Profile.vue'),
        meta: { title: '个人中心', requiresAuth: true }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/pages/Settings.vue'),
        meta: { title: '系统设置', requiresAuth: true }
      },
      {
        path: 'monitoring',
        name: 'Monitoring',
        component: () => import('@/pages/Monitoring.vue'),
        meta: { title: '智能温控监控', requiresAuth: true }
      },
      {
        path: 'safety-check',
        name: 'SafetyCheck',
        component: () => import('@/pages/SafetyCheck.vue'),
        meta: { title: 'HACCP安全检查', requiresAuth: true }
      },
      {
        path: 'nutrition',
        name: 'Nutrition',
        component: () => import('@/pages/Nutrition.vue'),
        meta: { title: '营养分析系统', requiresAuth: true }
      },
      {
        path: 'product-shelf',
        name: 'ProductShelf',
        component: () => import('@/pages/ProductShelf.vue'),
        meta: { title: '今日新鲜到货', requiresAuth: false }
      },
      {
        path: 'retailer-product-shelf',
        name: 'RetailerProductShelf',
        component: () => import('@/pages/RetailerProductShelf.vue'),
        meta: { title: '库存管理', requiresAuth: true, roles: ['retailer'] }
      },
      {
        path: 'purchase-receipt/:id',
        name: 'PurchaseReceipt',
        component: () => import('@/pages/PurchaseReceipt.vue'),
        meta: { title: '购买凭证', requiresAuth: true }
      },
      {
        path: 'my-purchases',
        name: 'MyPurchases',
        component: () => import('@/pages/MyPurchases.vue'),
        meta: { title: '我的购买', requiresAuth: true, roles: ['consumer'] }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  const token = sessionStorage.getItem('token')
  const userRole = userStore.role
  
  // 调试日志：检查路由跳转和角色信息
  console.log('🔍 路由守卫:', {
    to: to.path,
    from: from.path,
    userRole,
    isLoggedIn: userStore.isLoggedIn,
    matched: to.matched.length
  })
  
  // 1. 如果去登录页，直接放行
  if (to.path === '/login') {
    // 已登录用户访问登录页，根据角色跳转到专属Dashboard
    if (userStore.isLoggedIn) {
      const roleHomePage = {
        'consumer': '/consumer-dashboard',
        'producer': '/dashboard',
        'logistics': '/logistics-dashboard',
        'retailer': '/retailer-dashboard',
        'admin': '/admin-dashboard'
      }
      next(roleHomePage[userRole] || '/dashboard')
      return
    }
    next()
    return
  }
  
  // 2. 公开页面（不需要登录）- 允许直接访问
  if (to.meta.public || to.path === '/trace-query' || to.path === '/consumer-view') {
    next()
    return
  }
  
  // 3. 如果没登录，强制去登录页
  if (!token || !userStore.isLoggedIn) {
    next('/login')
    return
  }
  
  // 4. 动态路由保护逻辑：如果访问的路径在路由表中完全不存在
  if (to.matched.length === 0) {
    console.warn(`路由不存在: ${to.path}，重定向到公共溯源页`)
    ElMessage.warning('页面不存在，已为您跳转到溯源查询页')
    next('/trace-query')
    return
  }
  
  // 5. 权限校验：如果有这个路由但当前角色没权限
  if (to.meta.roles && !to.meta.roles.includes(userRole)) {
    console.warn(`角色 ${userRole} 尝试越权访问 ${to.path}`)
    ElMessage.warning('您没有权限访问该页面')
    // 跳转到公共溯源页而不是Dashboard，避免循环重定向
    next('/trace-query')
    return
  }
  
  // 6. 访问根路径时，根据角色重定向到专属Dashboard
  if (to.path === '/') {
    const roleHomePage = {
      'consumer': '/consumer-dashboard',
      'producer': '/dashboard',
      'logistics': '/logistics-dashboard',
      'retailer': '/retailer-dashboard',
      'admin': '/admin-dashboard'
    }
    const targetPath = roleHomePage[userRole] || '/dashboard'
    // 避免重定向到当前路径造成死循环
    if (targetPath !== to.path) {
      next(targetPath)
      return
    }
  }
  
  next()
})

export default router
