const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'wheat_trace',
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

const User = sequelize.define('User', {
  address: { type: Sequelize.STRING(42), primaryKey: true, comment: '钱包地址' },
  role: { type: Sequelize.ENUM('doctor', 'patient'), allowNull: false, comment: '链上角色' },
  name: { type: Sequelize.STRING(100), defaultValue: '', comment: '主体名称' },
  department: { type: Sequelize.STRING(100), defaultValue: '', comment: '主体分类/机构' },
  is_registered_onchain: { type: Sequelize.BOOLEAN, defaultValue: false },
}, {
  tableName: 'wheat_users',
});

const MedicalRecord = sequelize.define('MedicalRecord', {
  record_id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, comment: '链上记录 ID' },
  patient: { type: Sequelize.STRING(42), allowNull: false, comment: '种植户地址' },
  uploader: { type: Sequelize.STRING(42), allowNull: false, comment: '上传方地址' },
  ipfs_cid: { type: Sequelize.STRING(100), allowNull: false },
  data_hash: { type: Sequelize.STRING(66), allowNull: false },
  parent_id: { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0 },
  is_valid: { type: Sequelize.BOOLEAN, defaultValue: true },
  chain_timestamp: { type: Sequelize.INTEGER.UNSIGNED, comment: '链上时间戳' },
  tx_hash: { type: Sequelize.STRING(66), defaultValue: '' },
}, {
  tableName: 'wheat_records',
});

const AccessLog = sequelize.define('AccessLog', {
  id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  action: { type: Sequelize.ENUM('grant', 'revoke', 'request', 'view'), allowNull: false },
  record_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
  patient: { type: Sequelize.STRING(42), allowNull: false, comment: '种植户地址' },
  doctor: { type: Sequelize.STRING(42), allowNull: false, comment: '加工方地址' },
  duration: { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0, comment: '授权时长(秒)' },
  expiry_time: { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0 },
  purpose: { type: Sequelize.STRING(255), defaultValue: '' },
  tx_hash: { type: Sequelize.STRING(66), defaultValue: '' },
}, {
  tableName: 'wheat_access_logs',
});

const TraceBatch = sequelize.define('TraceBatch', {
  trace_code: { type: Sequelize.STRING(64), primaryKey: true, comment: '溯源码' },
  batch_name: { type: Sequelize.STRING(120), allowNull: false, defaultValue: '' },
  variety: { type: Sequelize.STRING(120), allowNull: false, defaultValue: '' },
  origin: { type: Sequelize.STRING(255), allowNull: false, defaultValue: '' },
  planting_date: { type: Sequelize.STRING(32), defaultValue: '' },
  harvest_date: { type: Sequelize.STRING(32), defaultValue: '' },
  rfid_code: { type: Sequelize.STRING(128), defaultValue: '' },
  iot_mode: { type: Sequelize.STRING(32), defaultValue: 'simulated' },
  cover_image: { type: Sequelize.STRING(255), defaultValue: '' },
  description: { type: Sequelize.TEXT, defaultValue: '' },
  admin_address: { type: Sequelize.STRING(42), allowNull: false, defaultValue: '' },
  chain_record_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
  chain_data_hash: { type: Sequelize.STRING(66), allowNull: false, defaultValue: '' },
  db_data_hash: { type: Sequelize.STRING(66), allowNull: false, defaultValue: '' },
  ipfs_cid: { type: Sequelize.STRING(100), defaultValue: '' },
  tx_hash: { type: Sequelize.STRING(66), defaultValue: '' },
  latest_event_time: { type: Sequelize.STRING(32), defaultValue: '' },
  chain_submit_duration_ms: { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0 },
}, {
  tableName: 'wheat_trace_batches',
});

const TraceStage = sequelize.define('TraceStage', {
  id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  trace_code: { type: Sequelize.STRING(64), allowNull: false },
  stage_type: { type: Sequelize.STRING(64), allowNull: false, defaultValue: '' },
  title: { type: Sequelize.STRING(120), allowNull: false, defaultValue: '' },
  operator_name: { type: Sequelize.STRING(120), defaultValue: '' },
  location_name: { type: Sequelize.STRING(255), defaultValue: '' },
  latitude: { type: Sequelize.DECIMAL(10, 6), allowNull: true },
  longitude: { type: Sequelize.DECIMAL(10, 6), allowNull: true },
  event_time: { type: Sequelize.STRING(32), allowNull: false, defaultValue: '' },
  data_source: { type: Sequelize.STRING(32), defaultValue: 'manual' },
  sensor_payload: { type: Sequelize.TEXT('long'), allowNull: true },
  notes: { type: Sequelize.TEXT, defaultValue: '' },
  sort_order: { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0 },
}, {
  tableName: 'wheat_trace_stages',
});

const TraceQueryLog = sequelize.define('TraceQueryLog', {
  id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  trace_code: { type: Sequelize.STRING(64), allowNull: false, defaultValue: '' },
  query_source: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'public-web' },
  query_address: { type: Sequelize.STRING(42), allowNull: false, defaultValue: '' },
  query_status: { type: Sequelize.STRING(32), allowNull: false, defaultValue: 'success' },
  verification_passed: { type: Sequelize.BOOLEAN, defaultValue: false },
  query_duration_ms: { type: Sequelize.INTEGER.UNSIGNED, defaultValue: 0 },
}, {
  tableName: 'wheat_trace_query_logs',
});

TraceBatch.hasMany(TraceStage, {
  foreignKey: 'trace_code',
  sourceKey: 'trace_code',
  as: 'stages',
  onDelete: 'CASCADE',
});
TraceStage.belongsTo(TraceBatch, {
  foreignKey: 'trace_code',
  targetKey: 'trace_code',
  as: 'batch',
});

let readyPromise = null;

const initDB = async () => {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    try {
      await sequelize.authenticate();
      console.log(`MySQL connected: ${process.env.DB_NAME || 'wheat_trace'}`);
      await sequelize.sync({ alter: true });
      console.log('Wheat traceability tables synced');
    } catch (err) {
      console.warn('MySQL unavailable, running without DB cache:', err.message);
      readyPromise = null;
    }
  })();
  return readyPromise;
};

module.exports = {
  sequelize,
  User,
  MedicalRecord,
  AccessLog,
  TraceBatch,
  TraceStage,
  TraceQueryLog,
  initDB,
};
