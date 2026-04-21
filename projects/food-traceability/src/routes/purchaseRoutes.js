/**
 * 购买路由
 */
const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchaseController');

// 创建购买记录
router.post('/create', purchaseController.createPurchase);

// 查询用户购买历史（必须放在/:id之前，避免路由冲突）
router.get('/my', purchaseController.getMyPurchases);

// 查询购买记录
router.get('/:id', purchaseController.getPurchase);

// 验证购买凭证
router.get('/verify/:txHash', purchaseController.verifyPurchase);

// 获取在售商品列表（货架）
router.get('/shelf/products', purchaseController.getOnSaleProducts);

module.exports = router;
