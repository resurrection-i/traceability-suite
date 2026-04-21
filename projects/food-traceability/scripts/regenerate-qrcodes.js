/**
 * 批量重新生成二维码
 */
require('dotenv').config();
const db = require('../src/config/database');
const { generateQRCodeFile, getServerUrl } = require('../src/utils/qrcode');

async function regenerateAllQRCodes() {
    try {
        console.log('\n========================================');
        console.log('批量重新生成二维码');
        console.log('========================================\n');
        
        // 显示当前服务器地址
        const serverUrl = getServerUrl();
        console.log(`服务器地址: ${serverUrl}\n`);
        
        // 获取所有批次
        const [batches] = await db.pool.execute('SELECT batch_no, product_name FROM batches ORDER BY created_at DESC');
        
        if (batches.length === 0) {
            console.log('没有找到批次\n');
            process.exit(0);
        }
        
        console.log(`找到 ${batches.length} 个批次\n`);
        
        let success = 0;
        let failed = 0;
        
        for (const batch of batches) {
            try {
                // 生成新的二维码
                const qrCodeUrl = await generateQRCodeFile(batch.batch_no);
                
                // 更新数据库
                await db.pool.execute(
                    'UPDATE batches SET qr_code_url = ? WHERE batch_no = ?',
                    [qrCodeUrl, batch.batch_no]
                );
                
                console.log(`✓ ${batch.batch_no} (${batch.product_name}) - 二维码已更新`);
                success++;
            } catch (error) {
                console.error(`✗ ${batch.batch_no} - 失败: ${error.message}`);
                failed++;
            }
        }
        
        console.log('\n========================================');
        console.log('批量重新生成完成');
        console.log('========================================');
        console.log(`总计: ${batches.length} 个批次`);
        console.log(`成功: ${success} 个`);
        console.log(`失败: ${failed} 个`);
        console.log('========================================\n');
        
        process.exit(0);
    } catch (error) {
        console.error('\n批量重新生成失败:', error);
        process.exit(1);
    }
}

// 执行
regenerateAllQRCodes();
