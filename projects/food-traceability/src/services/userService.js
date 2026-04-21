/**
 * 用户服务模块
 */
const db = require('../config/database');

class UserService {
    /**
     * 用户注册
     */
    async register(userData) {
        const { username, password, realName, role, walletAddress, phone, email, companyName } = userData;
        
        // 检查用户名是否已存在
        const existingUser = await this.findByUsername(username);
        if (existingUser) {
            throw new Error('用户名已存在');
        }
        
        // 检查钱包地址是否已存在
        if (walletAddress) {
            const existingWallet = await this.findByWallet(walletAddress);
            if (existingWallet) {
                throw new Error('钱包地址已被使用');
            }
        }
        
        const sql = `
            INSERT INTO users (username, password, real_name, role, wallet_address, phone, email, company_name)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const result = await db.query(sql, [
            username, password, realName, role, walletAddress, phone, email, companyName
        ]);
        
        return {
            userId: result.insertId,
            username,
            role
        };
    }
    
    /**
     * 用户登录
     */
    async login(username, password) {
        const user = await this.findByUsername(username);
        
        if (!user) {
            throw new Error('用户不存在');
        }
        
        if (user.password !== password) {
            throw new Error('密码错误');
        }
        
        if (user.status !== 'active') {
            throw new Error('账户已被禁用');
        }
        
        // 不返回密码
        delete user.password;
        
        return user;
    }
    
    /**
     * 根据用户名查找用户
     */
    async findByUsername(username) {
        const sql = 'SELECT * FROM users WHERE username = ?';
        const users = await db.query(sql, [username]);
        return users[0] || null;
    }
    
    /**
     * 根据钱包地址查找用户
     */
    async findByWallet(walletAddress) {
        const sql = 'SELECT * FROM users WHERE wallet_address = ?';
        const users = await db.query(sql, [walletAddress]);
        return users[0] || null;
    }
    
    /**
     * 根据用户ID查找用户
     */
    async findById(userId) {
        const sql = 'SELECT * FROM users WHERE user_id = ?';
        const users = await db.query(sql, [userId]);
        if (users[0]) {
            delete users[0].password;
        }
        return users[0] || null;
    }
    
    /**
     * 获取所有用户列表
     */
    async getAllUsers(role = null, status = null) {
        let sql = 'SELECT user_id, username, real_name, role, wallet_address, phone, email, company_name, total_points, status, created_at FROM users WHERE 1=1';
        const params = [];
        
        if (role) {
            sql += ' AND role = ?';
            params.push(role);
        }
        
        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        
        sql += ' ORDER BY created_at DESC';
        
        return await db.query(sql, params);
    }
    
    /**
     * 更新用户信息
     */
    async updateUser(userId, updateData) {
        const allowedFields = ['real_name', 'phone', 'email', 'company_name', 'wallet_address'];
        const updates = [];
        const params = [];
        
        for (const [key, value] of Object.entries(updateData)) {
            if (allowedFields.includes(key) && value !== undefined) {
                updates.push(`${key} = ?`);
                params.push(value);
            }
        }
        
        if (updates.length === 0) {
            throw new Error('没有可更新的字段');
        }
        
        params.push(userId);
        const sql = `UPDATE users SET ${updates.join(', ')} WHERE user_id = ?`;
        
        await db.query(sql, params);
        return await this.findById(userId);
    }
    
    /**
     * 更新用户状态
     */
    async updateStatus(userId, status) {
        const sql = 'UPDATE users SET status = ? WHERE user_id = ?';
        await db.query(sql, [status, userId]);
        return await this.findById(userId);
    }
    
    /**
     * 更新用户积分
     */
    async updatePoints(userId, pointsChange, batchNo, reason, operationType) {
        return await db.transaction(async (connection) => {
            // 更新用户总积分
            await connection.execute(
                'UPDATE users SET total_points = total_points + ? WHERE user_id = ?',
                [pointsChange, userId]
            );
            
            // 插入积分日志
            await connection.execute(
                'INSERT INTO points_log (user_id, batch_no, points_change, reason, operation_type) VALUES (?, ?, ?, ?, ?)',
                [userId, batchNo, pointsChange, reason, operationType]
            );
            
            // 获取更新后的用户信息
            const [users] = await connection.execute(
                'SELECT * FROM users WHERE user_id = ?',
                [userId]
            );
            
            return users[0];
        });
    }
    
    /**
     * 获取用户积分记录
     */
    async getPointsLog(userId, limit = 50) {
        const limitValue = parseInt(limit);
        const sql = `
            SELECT * FROM points_log 
            WHERE user_id = ? 
            ORDER BY created_at DESC 
            LIMIT ${limitValue}
        `;
        return await db.query(sql, [userId]);
    }
    
    /**
     * 删除用户
     */
    async deleteUser(userId) {
        const sql = 'DELETE FROM users WHERE user_id = ?';
        await db.query(sql, [userId]);
        return true;
    }
}

module.exports = new UserService();
