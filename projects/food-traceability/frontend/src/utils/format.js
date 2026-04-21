/**
 * 格式化工具函数
 */

// 格式化日期时间
export function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// 格式化日期
export function formatDate(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN')
}

// 格式化哈希值（缩短显示）
export function formatHash(hash) {
  if (!hash) return '-'
  if (hash.length <= 20) return hash
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`
}

// 格式化地址（缩短显示）
export function formatAddress(address) {
  if (!address) return '-'
  if (address.length <= 20) return address
  return `${address.slice(0, 8)}...${address.slice(-6)}`
}

// 格式化角色名称
export function formatRole(role) {
  const roleMap = {
    admin: '管理员',
    producer: '生产商',
    logistics: '物流方',
    retailer: '零售商',
    consumer: '消费者'
  }
  return roleMap[role] || role
}

// 格式化阶段名称
export function formatStage(stage) {
  const stageMap = {
    production: '生产',
    production_process: '生产过程',
    quality_check: '质检验收',
    logistics: '物流',
    logistics_pickup: '物流揽收',
    logistics_transit: '运输送达',
    retail: '零售',
    retail_receipt: '零售入库',
    on_sale: '上架销售'
  }
  return stageMap[stage] || stage
}

// 格式化批次状态
export function formatBatchStatus(status) {
  const statusMap = {
    producing: '生产中',
    completed: '生产完成',
    in_transit: '运输中',
    arrived: '已到达',
    on_sale: '销售中',
    sold_out: '已售罄',
    recalled: '已召回'
  }
  return statusMap[status] || status
}

// 格式化区块链状态
export function formatBlockchainStatus(status) {
  const statusMap = {
    pending: '待确认',
    confirmed: '已确认',
    failed: '失败'
  }
  return statusMap[status] || status
}

// 获取状态标签类型
export function getStatusType(status) {
  const typeMap = {
    producing: 'warning',
    completed: 'success',
    in_transit: 'primary',
    arrived: 'info',
    on_sale: 'success',
    sold_out: 'info',
    recalled: 'danger',
    pending: 'warning',
    confirmed: 'success',
    failed: 'danger'
  }
  return typeMap[status] || 'info'
}
