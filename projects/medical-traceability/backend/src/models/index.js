const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'medical_trace',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '123456',
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: false,
    pool: { max: 10, min: 2, acquire: 30000, idle: 10000 },
    define: { timestamps: true, underscored: true },
  }
);

// ─── User ────────────────────────────────────────
const User = sequelize.define('User', {
  address:    { type: Sequelize.STRING(42), primaryKey: true, comment: '钱包地址' },
  role:       { type: Sequelize.ENUM('doctor', 'patient'), allowNull: false },
  name:       { type: Sequelize.STRING(100), defaultValue: '' },
  department: { type: Sequelize.STRING(100), defaultValue: '', comment: '科室(医生)' },
  is_registered_onchain: { type: Sequelize.BOOLEAN, defaultValue: false },
});

// ─── MedicalRecord ───────────────────────────────
const MedicalRecord = sequelize.define('MedicalRecord', {
  record_id:  { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, comment: '链上记录ID' },
  patient:    { type: Sequelize.STRING(42), allowNull: false },
  uploader:   { type: Sequelize.STRING(42), allowNull: false },
  ipfs_cid:   { type: Sequelize.STRING(100), allowNull: false },
  data_hash:  { type: Sequelize.STRING(66), allowNull: false },
  parent_id:  { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0 },
  is_valid:   { type: Sequelize.BOOLEAN, defaultValue: true },
  chain_timestamp: { type: Sequelize.INTEGER.UNSIGNED, comment: '链上时间戳' },
  tx_hash:    { type: Sequelize.STRING(66), defaultValue: '' },
});

// ─── AccessLog ───────────────────────────────────
const AccessLog = sequelize.define('AccessLog', {
  id:         { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  action:     { type: Sequelize.ENUM('grant', 'revoke', 'request', 'view'), allowNull: false },
  record_id:  { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
  patient:    { type: Sequelize.STRING(42), allowNull: false },
  doctor:     { type: Sequelize.STRING(42), allowNull: false },
  duration:   { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0, comment: '授权时长(秒)' },
  expiry_time:{ type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0 },
  purpose:    { type: Sequelize.STRING(66), defaultValue: '' },
  tx_hash:    { type: Sequelize.STRING(66), defaultValue: '' },
});

// ─── Note ────────────────────────────────────────
// 不设置外键约束：DB 仅为缓存层，区块链是数据源，
// 患者可能在链上注册但尚未同步到 DB。

// ─── Init ────────────────────────────────────────
let _ready = null;

const initDB = async () => {
  if (_ready) return _ready;
  _ready = (async () => {
    try {
      await sequelize.authenticate();
      console.log('✅ MySQL connected');
      await sequelize.sync({ alter: true });
      console.log('✅ Tables synced');
    } catch (err) {
      console.warn('⚠️  MySQL unavailable, running without DB:', err.message);
      _ready = null;
    }
  })();
  return _ready;
};

module.exports = { sequelize, User, MedicalRecord, AccessLog, initDB };
