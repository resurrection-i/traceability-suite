/**
 * 日志控制器
 */
const db = require('../config/database');

class LogController {
    /**
     * 记录日志
     */
    async createLog(logData) {
        const { log_type, user_id, user_name, action, details, ip_address, user_agent } = logData;
        
        const sql = `
            INSERT INTO system_logs (log_type, user_id, user_name, action, details, ip_address, user_agent)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        try {
            const [result] = await db.pool.execute(sql, [
                log_type,
                user_id || null,
                user_name || '系统',
                action,
                details || '',
                ip_address || '',
                user_agent || ''
            ]);
            return result.insertId;
        } catch (error) {
            console.error('记录日志失败:', error);
            throw error;
        }
    }

    /**
     * 获取日志列表
     */
    async getLogs(req, res) {
        try {
            const { log_type, user_name, start_date, end_date } = req.query;
            
            let sql = 'SELECT * FROM system_logs WHERE 1=1';
            const params = [];
            
            // 按类型筛选
            if (log_type) {
                sql += ' AND log_type = ?';
                params.push(log_type);
            }
            
            // 按用户筛选
            if (user_name) {
                sql += ' AND user_name LIKE ?';
                params.push(`%${user_name}%`);
            }
            
            // 按时间范围筛选
            if (start_date) {
                sql += ' AND created_at >= ?';
                params.push(start_date);
            }
            if (end_date) {
                sql += ' AND created_at <= ?';
                params.push(end_date);
            }
            
            sql += ' ORDER BY created_at DESC LIMIT 1000';
            
            const [logs] = await db.pool.execute(sql, params);
            
            res.json({
                success: true,
                data: logs
            });
        } catch (error) {
            console.error('获取日志失败:', error);
            res.status(500).json({
                success: false,
                message: '获取日志失败',
                error: error.message
            });
        }
    }

    /**
     * 获取日志详情
     */
    async getLogDetail(req, res) {
        try {
            const { logId } = req.params;
            
            const sql = 'SELECT * FROM system_logs WHERE log_id = ?';
            const [logs] = await db.pool.execute(sql, [logId]);
            
            if (logs.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: '日志不存在'
                });
            }
            
            res.json({
                success: true,
                data: logs[0]
            });
        } catch (error) {
            console.error('获取日志详情失败:', error);
            res.status(500).json({
                success: false,
                message: '获取日志详情失败',
                error: error.message
            });
        }
    }

    /**
     * 清空日志
     */
    async clearLogs(req, res) {
        try {
            // 完全清空所有日志
            const sql = 'DELETE FROM system_logs';
            const [result] = await db.pool.execute(sql);
            
            res.json({
                success: true,
                message: `日志已清空（删除了 ${result.affectedRows} 条记录）`
            });
        } catch (error) {
            console.error('清空日志失败:', error);
            res.status(500).json({
                success: false,
                message: '清空日志失败',
                error: error.message
            });
        }
    }

    /**
     * 获取日志统计
     */
    async getLogStats(req, res) {
        try {
            // 总日志数
            const [totalResult] = await db.pool.execute('SELECT COUNT(*) as total FROM system_logs');
            
            // 今日日志数
            const [todayResult] = await db.pool.execute(
                'SELECT COUNT(*) as today FROM system_logs WHERE DATE(created_at) = CURDATE()'
            );
            
            // 各类型日志数
            const [typeResult] = await db.pool.execute(
                'SELECT log_type, COUNT(*) as count FROM system_logs GROUP BY log_type'
            );
            
            const stats = {
                total: totalResult[0].total,
                today: todayResult[0].today,
                byType: {}
            };
            
            typeResult.forEach(row => {
                stats.byType[row.log_type] = row.count;
            });
            
            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            console.error('获取日志统计失败:', error);
            res.status(500).json({
                success: false,
                message: '获取日志统计失败',
                error: error.message
            });
        }
    }
}

module.exports = new LogController();
