<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <el-icon class="logo-icon"><Shop /></el-icon>
        <h2>烘焙食品安全轻溯源系统</h2>
        <p>基于区块链的食品安全追溯平台</p>
      </div>
      
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="rules"
        class="login-form"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            size="large"
            prefix-icon="User"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            prefix-icon="Lock"
            show-password
          />
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            class="login-button"
            @click="handleLogin"
          >
            登 录
          </el-button>
        </el-form-item>
        
        <el-form-item>
          <el-button
            size="large"
            class="login-button"
            @click="showRegister = true"
          >
            注 册
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="quick-login">
        <el-divider>快速登录</el-divider>
        <el-alert 
          type="info" 
          :closable="false"
          style="margin-bottom: 16px; font-size: 12px;"
        >
          此功能仅用于系统演示，生产环境应通过配置禁用
        </el-alert>
        <div class="role-buttons">
          <el-button @click="quickLogin('admin', 'admin123')">管理员</el-button>
          <el-button @click="quickLogin('producer01', 'prod123')">生产商</el-button>
          <el-button @click="quickLogin('logistics01', 'logi123')">物流</el-button>
          <el-button @click="quickLogin('retailer01', 'retail123')">零售商</el-button>
          <el-button @click="quickLogin('consumer01', 'consumer123')">消费者</el-button>
        </div>
      </div>
    </div>
    
    <!-- 注册对话框 -->
    <el-dialog v-model="showRegister" title="用户注册" width="500px">
      <el-form :model="registerForm" :rules="registerRules" ref="registerFormRef" label-width="100px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="registerForm.username" placeholder="请输入用户名" />
        </el-form-item>
        
        <el-form-item label="密码" prop="password">
          <el-input v-model="registerForm.password" type="password" placeholder="请输入密码" show-password />
        </el-form-item>
        
        <el-form-item label="真实姓名" prop="realName">
          <el-input v-model="registerForm.realName" placeholder="请输入真实姓名" />
        </el-form-item>
        
        <el-form-item label="角色" prop="role">
          <el-select v-model="registerForm.role" placeholder="请选择角色" style="width: 100%">
            <el-option label="生产商" value="producer" />
            <el-option label="物流方" value="logistics" />
            <el-option label="零售商" value="retailer" />
            <el-option label="消费者" value="consumer" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="registerForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        
        <el-form-item label="邮箱">
          <el-input v-model="registerForm.email" placeholder="请输入邮箱（可选）" />
        </el-form-item>
        
        <el-form-item label="公司名称">
          <el-input v-model="registerForm.companyName" placeholder="请输入公司名称（可选）" />
        </el-form-item>
        
        <el-form-item label="钱包地址">
          <el-input v-model="registerForm.walletAddress" placeholder="以太坊钱包地址（可选）" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showRegister = false">取消</el-button>
        <el-button type="primary" @click="handleRegister" :loading="registerLoading">注册</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

const loginFormRef = ref(null)
const registerFormRef = ref(null)
const loading = ref(false)
const registerLoading = ref(false)
const showRegister = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const registerForm = reactive({
  username: '',
  password: '',
  realName: '',
  role: '',
  phone: '',
  email: '',
  companyName: '',
  walletAddress: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const registerRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少 6 个字符', trigger: 'blur' }
  ],
  realName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ]
}

// 登录
const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  await loginFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    loading.value = true
    try {
      await userStore.login(loginForm)
      ElMessage.success('登录成功')
      
      // 根据角色跳转到专属Dashboard
      const roleHomePage = {
        'consumer': '/consumer-dashboard',
        'producer': '/dashboard',
        'logistics': '/logistics-dashboard',
        'retailer': '/retailer-dashboard',
        'admin': '/admin-dashboard'
      }
      const targetPage = roleHomePage[userStore.role] || '/dashboard'
      router.push(targetPage)
    } catch (error) {
      console.error('登录失败:', error)
    } finally {
      loading.value = false
    }
  })
}

// 注册
const handleRegister = async () => {
  if (!registerFormRef.value) return
  
  await registerFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    registerLoading.value = true
    try {
      const { register } = await import('@/api')
      await register(registerForm)
      ElMessage.success('注册成功，请登录')
      showRegister.value = false
      // 自动填充登录表单
      loginForm.username = registerForm.username
      loginForm.password = registerForm.password
      // 清空注册表单
      Object.keys(registerForm).forEach(key => {
        registerForm[key] = ''
      })
    } catch (error) {
      console.error('注册失败:', error)
    } finally {
      registerLoading.value = false
    }
  })
}

// 快速登录
const quickLogin = (username, password) => {
  loginForm.username = username
  loginForm.password = password
  handleLogin()
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
}

.login-box {
  width: 420px;
  padding: 40px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.logo-icon {
  font-size: 48px;
  color: #409EFF;
  margin-bottom: 16px;
}

.login-header h2 {
  font-size: 24px;
  color: #303133;
  margin-bottom: 8px;
}

.login-header p {
  font-size: 14px;
  color: #909399;
}

.login-button {
  width: 100%;
}

.quick-login {
  margin-top: 24px;
}

.role-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.role-buttons .el-button {
  width: 100%;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .login-container {
    padding: 20px;
    align-items: flex-start;
    padding-top: 60px;
  }

  .login-box {
    width: 100%;
    max-width: 100%;
    padding: 24px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  }

  .login-header h2 {
    font-size: 20px;
  }

  .login-header p {
    font-size: 13px;
  }

  .logo-icon {
    font-size: 40px;
    margin-bottom: 12px;
  }

  .quick-login {
    margin-top: 20px;
  }

  .role-buttons {
    gap: 8px;
    flex-direction: column;
  }

  .role-buttons .el-button {
    flex: 1 1 auto;
    width: 100%;
    font-size: 15px;
    padding: 12px;
  }

  .login-form {
    margin-bottom: 16px;
  }

  .el-alert {
    font-size: 11px !important;
    padding: 8px 12px;
  }
}

/* 超小屏幕优化 */
@media (max-width: 480px) {
  .login-container {
    padding: 16px;
    padding-top: 40px;
  }

  .login-box {
    padding: 20px;
  }

  .login-header h2 {
    font-size: 18px;
    margin-bottom: 6px;
  }

  .login-header p {
    font-size: 12px;
  }

  .logo-icon {
    font-size: 36px;
    margin-bottom: 10px;
  }
}
</style>
