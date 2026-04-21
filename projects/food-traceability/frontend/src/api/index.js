import request from '@/utils/request'

/**
 * API 接口封装
 */

// ==================== 用户管理 ====================

// 用户登录
export function login(data) {
  return request({
    url: '/user/login',
    method: 'post',
    data
  })
}

// 用户注册
export function register(data) {
  return request({
    url: '/user/register',
    method: 'post',
    data
  })
}

// 获取用户列表
export function getUserList(params) {
  return request({
    url: '/user/list',
    method: 'get',
    params
  })
}

// 获取用户信息
export function getUserInfo(userId) {
  return request({
    url: `/user/${userId}`,
    method: 'get'
  })
}

// 获取用户积分记录
export function getUserPoints(userId, params) {
  return request({
    url: `/user/${userId}/points`,
    method: 'get',
    params
  })
}

// 更新用户信息
export function updateUserInfo(userId, data) {
  return request({
    url: `/user/${userId}`,
    method: 'put',
    data
  })
}

// 获取用户排名
export function getUserRank(userId) {
  return request({
    url: `/user/${userId}/rank`,
    method: 'get'
  })
}

// ==================== 批次管理 ====================

// 创建批次
export function createBatch(data) {
  return request({
    url: '/batch/create',
    method: 'post',
    data
  })
}

// 获取批次列表
export function getBatchList(params) {
  return request({
    url: '/batch/list',
    method: 'get',
    params
  })
}

// 获取批次详情
export function getBatchDetail(batchNo) {
  return request({
    url: `/batch/${batchNo}`,
    method: 'get'
  })
}

// 更新批次状态
export function updateBatchStatus(batchNo, status) {
  return request({
    url: `/batch/${batchNo}/status`,
    method: 'patch',
    data: { status }
  })
}

// 获取批次统计
export function getBatchStatistics(params) {
  return request({
    url: '/batch/statistics',
    method: 'get',
    params
  })
}

// ==================== 溯源管理 ====================

// 上传溯源数据
export function uploadTrace(data) {
  return request({
    url: '/trace/upload',
    method: 'post',
    data
  })
}

// 查询溯源信息
export function queryTrace(batchNo) {
  return request({
    url: '/trace/query',
    method: 'get',
    params: { batch: batchNo }
  })
}

// 验证数据完整性
export function verifyData(batchNo) {
  return request({
    url: `/trace/verify/${batchNo}`,
    method: 'post'
  })
}

// 获取溯源统计
export function getTraceStatistics() {
  return request({
    url: '/trace/statistics',
    method: 'get'
  })
}

// 获取用户上传记录
export function getUserRecords(userId, params) {
  return request({
    url: `/trace/user/${userId}/records`,
    method: 'get',
    params
  })
}

// ==================== 区块链 ====================

// 获取链上统计
export function getChainStatistics() {
  return request({
    url: '/blockchain/statistics',
    method: 'get'
  })
}

// 获取链上批次信息
export function getChainBatch(batchNo) {
  return request({
    url: `/blockchain/batch/${batchNo}`,
    method: 'get'
  })
}

// 获取链上所有记录（从智能合约查询）
export function getChainRecords(batchNo) {
  return request({
    url: `/blockchain/batch/${batchNo}/records`,
    method: 'get'
  })
}

// 获取区块链交易记录（从数据库查询，包含tx_hash和block_number）
export function getBlockchainRecords(batchNo) {
  return request({
    url: `/blockchain/batch/${batchNo}/blockchain-records`,
    method: 'get'
  })
}

// 获取当前区块高度
export function getBlockNumber() {
  return request({
    url: '/blockchain/block-number',
    method: 'get'
  })
}

// ==================== 物流管理 ====================

// 一键揽收
export function pickupBatch(data) {
  return request({
    url: '/logistics/pickup',
    method: 'post',
    data
  })
}

// 一键送达
export function deliverBatch(data) {
  return request({
    url: '/logistics/deliver',
    method: 'post',
    data
  })
}

// 获取物流跟踪信息
export function getLogisticsTracking(batchNo) {
  return request({
    url: `/logistics/tracking/${batchNo}`,
    method: 'get'
  })
}

// 获取待调度任务
export function getPendingTasks() {
  return request({
    url: '/logistics/pending-tasks',
    method: 'get'
  })
}

// ==================== 零售管理 ====================

// 入库确认
export function confirmReceipt(data) {
  return request({
    url: '/retail/receipt/confirm',
    method: 'post',
    data
  })
}

// 上架销售
export function putOnShelf(data) {
  return request({
    url: '/retail/shelf/put-on',
    method: 'post',
    data
  })
}

// 获取待入库批次
export function getPendingReceipts() {
  return request({
    url: '/retail/pending-receipts',
    method: 'get'
  })
}

// 获取销售统计
export function getSalesStatistics(days = 7) {
  return request({
    url: '/retail/sales-statistics',
    method: 'get',
    params: { days }
  })
}

// 获取热销产品
export function getHotProducts(limit = 10) {
  return request({
    url: '/retail/hot-products',
    method: 'get',
    params: { limit }
  })
}
