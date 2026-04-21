const express = require('express');
const router = express.Router();
const { User, MedicalRecord: TraceRecord, AccessLog, sequelize } = require('../models');
const { Op } = require('sequelize');

router.post('/users', async (req, res) => {
  try {
    const { address, role, name, department } = req.body;
    if (!address || !role) {
      return res.status(400).json({ error: 'address and role are required' });
    }

    const [user, created] = await User.upsert({
      address: address.toLowerCase(),
      role,
      name: name || '',
      department: department || '',
      is_registered_onchain: true,
    });

    res.json({ success: true, user: user || { address, role, name, department }, created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/users/:address', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.address.toLowerCase());
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/doctors', async (req, res) => {
  try {
    const processors = await User.findAll({
      where: { role: 'doctor' },
      order: [['created_at', 'DESC']],
    });
    res.json({ success: true, doctors: processors });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/patients', async (req, res) => {
  try {
    const growers = await User.findAll({
      where: { role: 'patient' },
      order: [['created_at', 'DESC']],
    });
    res.json({ success: true, patients: growers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/records', async (req, res) => {
  try {
    const { record_id, patient, uploader, ipfs_cid, data_hash, parent_id, chain_timestamp, tx_hash } = req.body;
    if (!record_id || !patient || !uploader || !ipfs_cid) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const [record, created] = await TraceRecord.upsert({
      record_id,
      patient: patient.toLowerCase(),
      uploader: uploader.toLowerCase(),
      ipfs_cid,
      data_hash: data_hash || '',
      parent_id: parent_id || 0,
      chain_timestamp: chain_timestamp || Math.floor(Date.now() / 1000),
      tx_hash: tx_hash || '',
    });

    res.json({ success: true, record, created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/records/patient/:address', async (req, res) => {
  try {
    const records = await TraceRecord.findAll({
      where: { patient: req.params.address.toLowerCase() },
      order: [['record_id', 'DESC']],
    });
    res.json({ success: true, records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/records/uploader/:address', async (req, res) => {
  try {
    const records = await TraceRecord.findAll({
      where: { uploader: req.params.address.toLowerCase() },
      order: [['record_id', 'DESC']],
    });
    res.json({ success: true, records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/records/:id', async (req, res) => {
  try {
    const record = await TraceRecord.findByPk(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json({ success: true, record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/access-logs', async (req, res) => {
  try {
    const { action, record_id, patient, doctor, duration, expiry_time, purpose, tx_hash } = req.body;
    if (!action || !record_id || !patient || !doctor) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const log = await AccessLog.create({
      action,
      record_id,
      patient: patient.toLowerCase(),
      doctor: doctor.toLowerCase(),
      duration: duration || 0,
      expiry_time: expiry_time || 0,
      purpose: purpose || '',
      tx_hash: tx_hash || '',
    });

    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/access-logs/patient/:address', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const { count, rows } = await AccessLog.findAndCountAll({
      where: { patient: req.params.address.toLowerCase() },
      order: [['created_at', 'DESC']],
      limit: Number(limit),
      offset: Number(offset),
    });

    res.json({ success: true, total: count, page: Number(page), logs: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/access-logs/doctor/:address', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const { count, rows } = await AccessLog.findAndCountAll({
      where: { doctor: req.params.address.toLowerCase() },
      order: [['created_at', 'DESC']],
      limit: Number(limit),
      offset: Number(offset),
    });

    res.json({ success: true, total: count, page: Number(page), logs: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const [totalUsers, totalProcessors, totalGrowers, totalRecords, totalLogs] = await Promise.all([
      User.count(),
      User.count({ where: { role: 'doctor' } }),
      User.count({ where: { role: 'patient' } }),
      TraceRecord.count(),
      AccessLog.count(),
    ]);

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentRecords = await TraceRecord.count({
      where: { created_at: { [Op.gte]: sevenDaysAgo } },
    });
    const recentLogs = await AccessLog.count({
      where: { created_at: { [Op.gte]: sevenDaysAgo } },
    });

    const actionStats = await AccessLog.findAll({
      attributes: ['action', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['action'],
      raw: true,
    });

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalDoctors: totalProcessors,
        totalPatients: totalGrowers,
        totalRecords,
        totalLogs,
        recentRecords,
        recentLogs,
        actionStats: actionStats.reduce((acc, item) => ({ ...acc, [item.action]: Number(item.count) }), {}),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
