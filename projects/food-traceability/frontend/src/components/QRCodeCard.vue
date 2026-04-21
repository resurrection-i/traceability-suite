<template>
  <el-card class="qrcode-card" shadow="hover">
    <template #header>
      <div class="card-header">
        <el-icon><Stamp /></el-icon>
        <span>{{ title }}</span>
      </div>
    </template>
    
    <div class="qrcode-content">
      <qrcode-vue
        :value="value"
        :size="size"
        level="M"
        render-as="canvas"
      />
      <div class="qrcode-info">
        <p class="batch-no">批次号: {{ batchNo }}</p>
        <p class="tip">扫描二维码查看溯源信息</p>
        <el-button 
          type="primary" 
          :icon="Download" 
          @click="downloadQRCode"
          size="small"
          style="margin-top: 12px;"
        >
          下载二维码
        </el-button>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { ref } from 'vue'
import QrcodeVue from 'qrcode.vue'
import { Stamp, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  title: {
    type: String,
    default: '产品二维码'
  },
  value: {
    type: String,
    required: true
  },
  batchNo: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    default: 200
  }
})

// 下载二维码
const downloadQRCode = () => {
  try {
    const canvas = document.querySelector('.qrcode-content canvas')
    if (!canvas) {
      ElMessage.error('二维码生成失败')
      return
    }
    
    // 创建下载链接
    const url = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.download = `${props.batchNo}_二维码.png`
    link.href = url
    link.click()
    
    ElMessage.success('二维码下载成功')
  } catch (error) {
    console.error('下载失败:', error)
    ElMessage.error('下载失败，请重试')
  }
}
</script>

<style scoped>
.qrcode-card {
  max-width: 300px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.qrcode-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.qrcode-info {
  text-align: center;
}

.batch-no {
  font-size: 14px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 8px;
}

.tip {
  font-size: 12px;
  color: #909399;
}
</style>
