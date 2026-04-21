<template>
  <div class="trace-upload">
    <el-card shadow="hover">
      <template #header>
        <span>数据上传</span>
      </template>

      <el-form :model="form" label-width="120px">
        <el-form-item label="批次号">
          <el-input v-model="form.batchNo" placeholder="请输入批次号" />
        </el-form-item>

        <el-form-item label="上传阶段">
          <el-radio-group v-model="form.stage">
            <el-radio v-if="canUpload('production')" value="production">生产</el-radio>
            <el-radio v-if="canUpload('logistics')" value="logistics">物流</el-radio>
            <el-radio v-if="canUpload('retail')" value="retail">零售</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 生产数据 -->
        <template v-if="form.stage === 'production'">
          <el-form-item label="面粉批次">
            <el-input v-model="form.dataContent.flour_batch" />
          </el-form-item>
          <el-form-item label="烘焙温度(℃)">
            <el-input-number v-model="form.dataContent.baking_temp" />
          </el-form-item>
          <el-form-item label="烘焙时间(分钟)">
            <el-input-number v-model="form.dataContent.baking_time" />
          </el-form-item>
          <el-form-item label="质检结果">
            <el-input v-model="form.dataContent.quality_check" />
          </el-form-item>
        </template>

        <!-- 物流数据 -->
        <template v-if="form.stage === 'logistics'">
          <el-form-item label="运输公司">
            <el-input v-model="form.dataContent.transport_company" />
          </el-form-item>
          <el-form-item label="车辆编号">
            <el-input v-model="form.dataContent.vehicle_no" />
          </el-form-item>
          <el-form-item label="出发地">
            <el-input v-model="form.dataContent.departure" />
          </el-form-item>
          <el-form-item label="目的地">
            <el-input v-model="form.dataContent.destination" />
          </el-form-item>
        </template>

        <!-- 零售数据 -->
        <template v-if="form.stage === 'retail'">
          <el-form-item label="门店名称">
            <el-input v-model="form.dataContent.store_name" />
          </el-form-item>
          <el-form-item label="货架位置">
            <el-input v-model="form.dataContent.shelf_location" />
          </el-form-item>
          <el-form-item label="销售价格">
            <el-input-number v-model="form.dataContent.price" :precision="2" />
          </el-form-item>
          <el-form-item label="库存数量">
            <el-input-number v-model="form.dataContent.stock" />
          </el-form-item>
        </template>

        <el-form-item label="地理位置">
          <el-input v-model="form.location" />
        </el-form-item>

        <el-form-item label="温度(℃)">
          <el-input-number v-model="form.temperature" :precision="1" />
        </el-form-item>

        <el-form-item label="湿度(%)">
          <el-input-number v-model="form.humidity" :precision="1" />
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="form.remarks" type="textarea" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleUpload">上传数据</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useUserStore } from '@/store/user'
import { uploadTrace } from '@/api'
import { ElMessage } from 'element-plus'

const userStore = useUserStore()

const form = ref({
  batchNo: '',
  stage: 'production',
  dataContent: {},
  location: '',
  temperature: 25,
  humidity: 60,
  remarks: ''
})

const canUpload = (stage) => {
  const roleStageMap = {
    producer: ['production'],
    logistics: ['logistics'],
    retailer: ['retail']
  }
  return roleStageMap[userStore.userRole]?.includes(stage)
}

const handleUpload = async () => {
  try {
    await uploadTrace({
      ...form.value,
      uploaderId: userStore.userId
    })
    ElMessage.success('上传成功，数据已上链')
    form.value.dataContent = {}
  } catch (error) {
    console.error('上传失败:', error)
  }
}
</script>
