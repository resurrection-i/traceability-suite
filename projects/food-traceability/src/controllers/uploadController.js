/**
 * 文件上传控制器
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const response = require('../utils/response');

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../../public/uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('✅ 创建上传目录:', uploadDir);
}

// 配置 multer 存储
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // 生成唯一文件名：时间戳 + 随机数 + 原始扩展名
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'quality-' + uniqueSuffix + ext);
    }
});

// 文件过滤器
const fileFilter = (req, file, cb) => {
    // 只允许图片格式
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error('只支持图片格式 (jpeg, jpg, png, gif, webp)'));
    }
};

// 创建 multer 实例
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 限制 5MB
    },
    fileFilter: fileFilter
});

class UploadController {
    /**
     * 上传图片
     */
    uploadImage(req, res) {
        const uploadSingle = upload.single('file');
        
        uploadSingle(req, res, function (err) {
            if (err instanceof multer.MulterError) {
                // Multer 错误
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return response.error(res, '文件大小不能超过 5MB');
                }
                return response.error(res, '文件上传失败: ' + err.message);
            } else if (err) {
                // 其他错误
                return response.error(res, err.message);
            }
            
            // 上传成功
            if (!req.file) {
                return response.error(res, '请选择要上传的文件');
            }
            
            // 返回文件访问路径
            const fileUrl = `/uploads/${req.file.filename}`;
            
            return response.success(res, {
                url: fileUrl,
                filename: req.file.filename,
                originalname: req.file.originalname,
                size: req.file.size,
                mimetype: req.file.mimetype
            }, '图片上传成功');
        });
    }
}

module.exports = new UploadController();
