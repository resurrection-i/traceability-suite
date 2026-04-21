<template>
  <el-container class="main-layout" :class="{ 'mobile-fullscreen': shouldHideLayout }">
    <!-- 侧边栏 -->
    <el-aside v-if="!shouldHideLayout" :width="themeStore.sidebarWidth + 'px'" class="sidebar" :style="{ backgroundColor: sidebarBgColor }">
      <div class="logo" :style="{ backgroundColor: sidebarBgColor }">
        <el-icon><Shop /></el-icon>
        <span>🍞 烘焙溯源</span>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        router
        :background-color="sidebarBgColor"
        text-color="#ffffff"
        :active-text-color="menuActiveColor"
      >
        <!-- 消费者菜单 -->
        <template v-if="userInfo?.role === 'consumer'">
          <el-menu-item index="/consumer-dashboard">
            <el-icon><HomeFilled /></el-icon>
            <span>我的首页</span>
          </el-menu-item>
          <el-menu-item index="/product-shelf">
            <el-icon><ShoppingBag /></el-icon>
            <span>今日新鲜到货</span>
          </el-menu-item>
          <el-menu-item index="/my-purchases">
            <el-icon><ShoppingCart /></el-icon>
            <span>我的购买</span>
          </el-menu-item>
          <el-menu-item index="/trace-query">
            <el-icon><Search /></el-icon>
            <span>扫码溯源</span>
          </el-menu-item>
        </template>

        <!-- 生产商菜单 -->
        <template v-else-if="userInfo?.role === 'producer'">
          <el-menu-item index="/dashboard">
            <el-icon><DataAnalysis /></el-icon>
            <span>生产看板</span>
          </el-menu-item>
          <el-menu-item index="/bakery-workbench">
            <el-icon><Briefcase /></el-icon>
            <span>烘焙工作台</span>
          </el-menu-item>
          <el-menu-item index="/batch">
            <el-icon><Box /></el-icon>
            <span>批次管理</span>
          </el-menu-item>
          <el-menu-item index="/trace-query">
            <el-icon><Search /></el-icon>
            <span>溯源查询</span>
          </el-menu-item>
        </template>

        <!-- 物流商菜单 -->
        <template v-else-if="userInfo?.role === 'logistics'">
          <el-menu-item index="/logistics-dashboard">
            <el-icon><HomeFilled /></el-icon>
            <span>物流工作台</span>
          </el-menu-item>
          <el-menu-item index="/batch-transport" @click="router.push('/batch?filter=transport')">
            <el-icon><Van /></el-icon>
            <span>运输管理</span>
          </el-menu-item>
          <el-menu-item index="/trace-query">
            <el-icon><Search /></el-icon>
            <span>批次查询</span>
          </el-menu-item>
        </template>

        <!-- 零售商菜单 -->
        <template v-else-if="userInfo?.role === 'retailer'">
          <el-menu-item index="/retailer-dashboard">
            <el-icon><HomeFilled /></el-icon>
            <span>零售工作台</span>
          </el-menu-item>
          <el-menu-item index="/retailer-product-shelf">
            <el-icon><Goods /></el-icon>
            <span>库存管理</span>
          </el-menu-item>
          <el-menu-item index="/batch-inventory" @click="router.push('/batch?filter=inventory')">
            <el-icon><Box /></el-icon>
            <span>入库记录</span>
          </el-menu-item>
          <el-menu-item index="/trace-query">
            <el-icon><Search /></el-icon>
            <span>批次查询</span>
          </el-menu-item>
        </template>

        <!-- 管理员菜单（全功能） -->
        <template v-else-if="userInfo?.role === 'admin'">
          <el-menu-item index="/admin-dashboard">
            <el-icon><HomeFilled /></el-icon>
            <span>全链路监控</span>
          </el-menu-item>
          <el-menu-item index="/dashboard">
            <el-icon><DataAnalysis /></el-icon>
            <span>生产看板</span>
          </el-menu-item>
          <el-menu-item index="/batch">
            <el-icon><Box /></el-icon>
            <span>批次管理</span>
          </el-menu-item>
          <el-menu-item index="/trace-query">
            <el-icon><Search /></el-icon>
            <span>溯源查询</span>
          </el-menu-item>
          <el-menu-item index="/user">
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
          <el-menu-item index="/logs">
            <el-icon><Document /></el-icon>
            <span>日志管理</span>
          </el-menu-item>
        </template>

        <!-- 默认菜单（未登录或其他角色） -->
        <template v-else>
          <el-menu-item index="/trace-query">
            <el-icon><Search /></el-icon>
            <span>产品溯源</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>
    
    <!-- 主内容区 -->
    <el-container>
      <!-- 顶部导航 -->
      <el-header v-if="!shouldHideLayout" class="header">
        <div class="breadcrumb-container">
          <el-button 
            v-if="canGoBack" 
            text 
            @click="goBack" 
            class="back-btn"
          >
            <el-icon><ArrowLeft /></el-icon>
            返回
          </el-button>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">
              <el-icon><HomeFilled /></el-icon>
              首页
            </el-breadcrumb-item>
            <el-breadcrumb-item v-if="currentRoute.meta.title">
              {{ currentRoute.meta.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <span class="user-info">
              <el-avatar :size="32" :icon="UserFilled" />
              <span class="username">{{ userInfo?.real_name || '用户' }}</span>
              <el-tag size="small" type="primary">{{ formatRole(userInfo?.role) }}</el-tag>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>
                  个人中心
                </el-dropdown-item>
                <el-dropdown-item command="settings">
                  <el-icon><Setting /></el-icon>
                  系统设置
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      
      <!-- 内容区 -->
      <el-main class="main-content" :class="{ 'mobile-main': shouldHideLayout }">
        <router-view v-slot="{ Component }">
          <keep-alive :max="3">
            <component :is="Component" />
          </keep-alive>
        </router-view>
      </el-main>
    </el-container>

    <!-- 全局环境监控抽屉 -->
    <EnvMonitorDrawer ref="envDrawerRef" />
  </el-container>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { useThemeStore } from '@/store/theme'
import { formatRole } from '@/utils/format'
import { ElMessage } from 'element-plus'
import { 
  UserFilled, 
  Setting, 
  SwitchButton, 
  Document,
  Van,
  Goods,
  ShoppingBag,
  Search,
  DataAnalysis,
  Shop,
  Briefcase,
  Box,
  User,
  ArrowLeft,
  HomeFilled
} from '@element-plus/icons-vue'
import EnvMonitorDrawer from '@/components/EnvMonitorDrawer.vue'

const envDrawerRef = ref(null)

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const themeStore = useThemeStore()

// 恢复用户信息
userStore.restoreUser()

const userInfo = computed(() => userStore.userInfo)
const activeMenu = computed(() => route.path)
const currentTitle = computed(() => route.meta.title || '')
const currentRoute = computed(() => route)

// 判断是否可以返回
const canGoBack = computed(() => {
  return route.path !== '/' && route.path !== '/dashboard' && window.history.length > 1
})

// 返回上一页
const goBack = () => {
  router.back()
}

// 侧边栏背景色
const sidebarBgColor = computed(() => {
  if (themeStore.isDarkMode) {
    return '#1a1a1a'  // 深色模式使用纯黑背景
  }
  return darkenColor(themeStore.themeColor, 0.7)
})

// 菜单激活颜色
const menuActiveColor = computed(() => {
  return lightenColor(themeStore.themeColor, 0.3)
})

// 颜色加深
const darkenColor = (color, amount) => {
  const hex = color.replace('#', '')
  const r = parseInt(hex.substring(0, 2), 16)
  const g = parseInt(hex.substring(2, 4), 16)
  const b = parseInt(hex.substring(4, 6), 16)
  const newR = Math.max(0, Math.floor(r * (1 - amount)))
  const newG = Math.max(0, Math.floor(g * (1 - amount)))
  const newB = Math.max(0, Math.floor(b * (1 - amount)))
  return '#' + newR.toString(16).padStart(2, '0') + newG.toString(16).padStart(2, '0') + newB.toString(16).padStart(2, '0')
}

// 颜色变亮
const lightenColor = (color, amount) => {
  const hex = color.replace('#', '')
  const r = parseInt(hex.substring(0, 2), 16)
  const g = parseInt(hex.substring(2, 4), 16)
  const b = parseInt(hex.substring(4, 6), 16)
  const newR = Math.min(255, Math.floor(r + (255 - r) * amount))
  const newG = Math.min(255, Math.floor(g + (255 - g) * amount))
  const newB = Math.min(255, Math.floor(b + (255 - b) * amount))
  return '#' + newR.toString(16).padStart(2, '0') + newG.toString(16).padStart(2, '0') + newB.toString(16).padStart(2, '0')
}

// 检测移动端
const isMobile = ref(false)
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

// 移动端溯源查询页面时隐藏布局
const shouldHideLayout = computed(() => {
  return isMobile.value && route.path === '/trace-query' && route.query.batch
})

// 权限检查
const canAccess = (roles) => {
  if (!roles || roles.length === 0) return true
  return roles.includes(userStore.userRole)
}

// 下拉菜单命令
const handleCommand = (command) => {
  if (command === 'logout') {
    // 硬重置：清空所有状态并强制刷新
    userStore.logout()
    ElMessage.success('退出成功')
    router.push('/login').then(() => {
      // 强制重载页面，清除所有JS状态和路由缓存
      window.location.reload()
    })
  } else if (command === 'profile') {
    router.push('/profile')
  } else if (command === 'settings') {
    router.push('/settings')
  }
}
</script>

<style scoped>
.main-layout {
  height: 100vh;
}

.sidebar {
  overflow-x: hidden;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  font-weight: bold;
  gap: 8px;
}

.logo .el-icon {
  font-size: 24px;
}

.header {
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.username {
  margin: 0 8px;
}

/* 下拉菜单样式 */
:deep(.el-dropdown-menu) {
  min-width: 160px;
}

:deep(.el-dropdown-menu__item) {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
}

:deep(.el-dropdown-menu__item .el-icon) {
  font-size: 16px;
}

.main-content {
  background: #f5f7fa;
  padding: 20px;
}

/* 移动端适配 */
.mobile-fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
}

.mobile-main {
  padding: 0;
  background: #fff;
  overflow-y: auto;
}

/* 路由过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 移动端响应式 */
@media (max-width: 768px) {
  .sidebar {
    display: none;
  }
  
  .header {
    display: none;
  }
  
  .main-content {
    padding: 12px;
  }
}
</style>
