<template>
  <div class="verify-page">
    <el-card shadow="hover">
      <template #header>
        <span>数据验证</span>
      </template>

      <el-form :inline="true">
        <el-form-item label="批次号">
          <el-input v-model="batchNo" placeholder="请输入批次号" style="width: 300px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleVerify">验证</el-button>
        </el-form-item>
      </el-form>

      <div v-if="verifyResult" class="verify-result">
        <!-- 总体验证结果 -->
        <el-alert
          :title="verifyResult.allValid ? '✅ 数据验证通过' : '❌ 数据验证失败'"
          :type="verifyResult.allValid ? 'success' : 'error'"
          :closable="false"
          show-icon
        >
          <template #default>
            <div style="margin-top: 8px;">
              <p><strong>批次号：</strong>{{ verifyResult.batchNo }}</p>
              <p><strong>总记录数：</strong>{{ verifyResult.totalRecords }}</p>
              <p><strong>验证时间：</strong>{{ new Date().toLocaleString() }}</p>
            </div>
          </template>
        </el-alert>

        <!-- 详细验证结果 -->
        <el-table :data="verifyResult.verificationResults" style="margin-top: 20px" border>
          <el-table-column prop="stage" label="阶段" width="120">
            <template #default="{ row }">
              <el-tag :type="getStageType(row.stage)">
                {{ formatStage(row.stage) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="链下哈希匹配" width="140" align="center">
            <template #default="{ row }">
              <el-tag :type="row.localMatch ? 'success' : 'danger'" size="large">
                {{ row.localMatch ? '✓ 匹配' : '✗ 不匹配' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="链上哈希匹配" width="140" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.blockchainMatch !== null" :type="row.blockchainMatch ? 'success' : 'danger'" size="large">
                {{ row.blockchainMatch ? '✓ 匹配' : '✗ 不匹配' }}
              </el-tag>
              <el-tag v-else type="info" size="large">未上链</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="验证结果" width="120" align="center">
            <template #default="{ row }">
              <el-tag :type="row.isValid ? 'success' : 'danger'" size="large">
                {{ row.isValid ? '✓ 有效' : '✗ 无效' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="dataHash" label="数据哈希" min-width="200">
            <template #default="{ row }">
              <el-tooltip :content="row.dataHash" placement="top">
                <el-text type="info" size="small">{{ formatHash(row.dataHash) }}</el-text>
              </el-tooltip>
            </template>
          </el-table-column>
        </el-table>

        <!-- 验证说明 -->
        <el-card style="margin-top: 20px" shadow="never">
          <template #header>
            <span>验证说明</span>
          </template>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="链下哈希">
              数据上传时计算的SHA-256哈希值，存储在数据库中
            </el-descriptions-item>
            <el-descriptions-item label="链上哈希">
              写入区块链智能合约的哈希值，不可篡改
            </el-descriptions-item>
            <el-descriptions-item label="验证原理">
              对比链下和链上的哈希值，如果完全一致则证明数据未被篡改
            </el-descriptions-item>
            <el-descriptions-item label="安全保障">
              区块链的不可篡改特性确保了链上哈希的可信度
            </el-descriptions-item>
          </el-descriptions>
        </el-card>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { verifyData } from '@/api'
import { formatStage, formatHash } from '@/utils/format'
import { ElMessage } from 'element-plus'

const batchNo = ref('')
const verifyResult = ref(null)

const getStageType = (stage) => {
  const typeMap = {
    production: 'primary',
    logistics: 'warning',
    retail: 'success'
  }
  return typeMap[stage] || 'info'
}

const handleVerify = async () => {
  if (!batchNo.value) {
    ElMessage.warning('请输入批次号')
    return
  }

  try {
    const res = await verifyData(batchNo.value)
    verifyResult.value = res.data
    ElMessage.success('验证完成')
  } catch (error) {
    console.error('验证失败:', error)
    ElMessage.error('验证失败，请检查批次号是否正确')
  }
}
</script>

<style scoped>
.verify-result {
  margin-top: 20px;
}
</style>
