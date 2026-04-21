import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import os from 'os'

// 获取无线网卡 IP
function getWirelessIP() {
  const interfaces = os.networkInterfaces()
  
  // 查找无线网卡（通常名称包含 WLAN 或 Wi-Fi）
  for (const name of Object.keys(interfaces)) {
    if (name.includes('WLAN') || name.includes('Wi-Fi') || name.includes('无线')) {
      const iface = interfaces[name]
      for (const addr of iface) {
        // 只返回 IPv4 地址
        if (addr.family === 'IPv4' && !addr.internal) {
          return addr.address
        }
      }
    }
  }
  
  // 如果找不到，返回指定 IP
  return '192.168.221.23'
}

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  server: {
    port: 8080,
    host: '0.0.0.0', // 监听所有网络接口
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/qrcodes': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
})
