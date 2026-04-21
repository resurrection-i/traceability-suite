/**
 * 网络配置 - 统一管理 IP 地址
 * 
 * 📌 使用说明：
 * 1. 运行 ipconfig 查看你的无线网卡 IP
 * 2. 修改下面的 LOCAL_IP 为你的 IP 地址
 * 3. 所有页面会自动使用这个 IP
 * 
 * 示例：
 * - 无线局域网适配器 WLAN: 192.168.221.23
 * - 修改为: export const LOCAL_IP = '192.168.221.23'
 */

// ⚠️ 修改这里的 IP 地址
export const LOCAL_IP = '192.168.221.23'

// 自动生成的配置（不需要修改）
export const BACKEND_PORT = 3000
export const FRONTEND_PORT = 8080

// 后端地址
export const BACKEND_URL = `http://${LOCAL_IP}:${BACKEND_PORT}`

// 前端地址
export const FRONTEND_URL = `http://${LOCAL_IP}:${FRONTEND_PORT}`

// 二维码 URL（前端页面）
export const getQRCodeUrl = (batchNo) => {
  return `${FRONTEND_URL}/trace-query?batch=${batchNo}`
}

// API 查询 URL（后端接口）
export const getAPIUrl = (batchNo) => {
  return `${BACKEND_URL}/api/trace/query?batch=${batchNo}`
}

// 导出配置对象
export default {
  LOCAL_IP,
  BACKEND_PORT,
  FRONTEND_PORT,
  BACKEND_URL,
  FRONTEND_URL,
  getQRCodeUrl,
  getAPIUrl
}
