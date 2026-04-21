<template>
  <div class="consumer-dashboard">
    <!-- 扫码指引卡片 -->
    <el-card shadow="never" class="hero-card">
      <div class="hero-content">
        <div class="hero-icon">📱</div>
        <h2 class="hero-title">扫码查询产品溯源信息</h2>
        <p class="hero-desc">使用手机扫描产品上的二维码，即可查看完整的生产、运输、检测记录</p>
        <el-button type="primary" size="large" @click="showScanGuide = true">
          查看扫码指引
        </el-button>
      </div>
    </el-card>

    <!-- 安全提示 -->
    <el-card shadow="never" class="section-card tips-card">
      <template #header>
        <div class="card-header">
          <span class="header-title">💡 食品安全小贴士</span>
        </div>
      </template>

      <div class="tips-list">
        <div class="tip-item">
          <div class="tip-icon">🍞</div>
          <div class="tip-content">
            <div class="tip-title">购买烘焙食品时注意</div>
            <div class="tip-desc">检查生产日期和保质期，选择新鲜产品</div>
          </div>
        </div>

        <div class="tip-item">
          <div class="tip-icon">🌡️</div>
          <div class="tip-content">
            <div class="tip-title">储存温度很重要</div>
            <div class="tip-desc">面包类产品建议在15-25°C储存，避免阳光直射</div>
          </div>
        </div>

        <div class="tip-item">
          <div class="tip-icon">📱</div>
          <div class="tip-content">
            <div class="tip-title">溯源码查询</div>
            <div class="tip-desc">每个产品都有唯一溯源码，扫码即可查看完整生产过程</div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 扫码指引对话框 -->
    <el-dialog v-model="showScanGuide" title="📱 扫码指引" width="500px">
      <div class="scan-guide">
        <div class="guide-step">
          <div class="step-number">1</div>
          <div class="step-content">
            <div class="step-title">找到产品上的二维码</div>
            <div class="step-desc">通常位于产品包装的侧面或底部</div>
          </div>
        </div>

        <div class="guide-step">
          <div class="step-number">2</div>
          <div class="step-content">
            <div class="step-title">使用微信/支付宝扫一扫</div>
            <div class="step-desc">打开手机扫一扫功能，对准二维码</div>
          </div>
        </div>

        <div class="guide-step">
          <div class="step-number">3</div>
          <div class="step-content">
            <div class="step-title">查看溯源信息</div>
            <div class="step-desc">页面会显示产品的完整生产、运输、检测记录</div>
          </div>
        </div>

        <div class="demo-qr">
          <div class="qr-placeholder">二维码示例</div>
          <div class="qr-hint">实际扫码时请使用产品上的真实二维码</div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

const router = useRouter()
const showScanGuide = ref(false)

// 组件已简化，移除了购买记录相关功能
</script>

<style scoped>
.consumer-dashboard {
  padding: 20px;
  background: #F8FAFC;
  min-height: calc(100vh - 100px);
}

/* 英雄卡片 */
.hero-card {
  margin-bottom: 24px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #D97706 0%, #F59E0B 100%);
  box-shadow: 0 4px 12px rgba(217, 119, 6, 0.3);
}

.hero-content {
  text-align: center;
  padding: 40px 20px;
  color: #fff;
}

.hero-icon {
  font-size: 80px;
  margin-bottom: 20px;
}

.hero-title {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #fff;
}

.hero-desc {
  font-size: 15px;
  color: #FEF3C7;
  margin-bottom: 24px;
  line-height: 1.6;
}

/* 区域卡片 */
.section-card {
  margin-bottom: 24px;
  border: none;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: #1F2937;
}

.header-count {
  font-size: 14px;
  color: #D97706;
  font-weight: 500;
}

/* 空状态 */
.empty-state {
  padding: 60px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty-text {
  font-size: 16px;
  color: #6B7280;
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 14px;
  color: #9CA3AF;
}

/* 购买记录列表 */
.history-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-item {
  display: flex;
  align-items: center;
  padding: 16px;
  background: #F8FAFC;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.history-item:hover {
  background: #F1F5F9;
  transform: translateX(4px);
}

.history-icon {
  font-size: 40px;
  margin-right: 16px;
}

.history-info {
  flex: 1;
}

.history-name {
  font-size: 15px;
  font-weight: 500;
  color: #1F2937;
  margin-bottom: 6px;
}

.history-meta {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: #6B7280;
}

/* 安全提示 */
.tips-card {
  background: #F0FDF4;
}

.tips-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tip-item {
  display: flex;
  align-items: flex-start;
  padding: 16px;
  background: #fff;
  border-radius: 8px;
  border-left: 4px solid #10B981;
}

.tip-icon {
  font-size: 32px;
  margin-right: 16px;
}

.tip-content {
  flex: 1;
}

.tip-title {
  font-size: 14px;
  font-weight: 600;
  color: #065F46;
  margin-bottom: 6px;
}

.tip-desc {
  font-size: 13px;
  color: #6B7280;
  line-height: 1.5;
}

/* 扫码指引 */
.scan-guide {
  padding: 20px 0;
}

.guide-step {
  display: flex;
  align-items: flex-start;
  margin-bottom: 24px;
}

.step-number {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #D97706;
  color: #fff;
  border-radius: 50%;
  font-size: 18px;
  font-weight: bold;
  margin-right: 16px;
  flex-shrink: 0;
}

.step-content {
  flex: 1;
  padding-top: 4px;
}

.step-title {
  font-size: 15px;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 6px;
}

.step-desc {
  font-size: 14px;
  color: #6B7280;
  line-height: 1.5;
}

.demo-qr {
  text-align: center;
  padding: 30px;
  background: #F8FAFC;
  border-radius: 8px;
  margin-top: 20px;
}

.qr-placeholder {
  width: 150px;
  height: 150px;
  margin: 0 auto 12px;
  background: #fff;
  border: 2px dashed #D97706;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #6B7280;
  border-radius: 8px;
}

.qr-hint {
  font-size: 13px;
  color: #9CA3AF;
}

/* 响应式 */
@media (max-width: 768px) {
  .hero-content {
    padding: 30px 15px;
  }
  
  .hero-icon {
    font-size: 60px;
  }
  
  .hero-title {
    font-size: 20px;
  }
}
</style>
