const express = require('express');
const { ethers } = require('ethers');
const { sequelize, TraceBatch, TraceStage, TraceQueryLog } = require('../models');
const { normalizeTracePayload, hashTracePayload } = require('../utils/tracePayload');
const { enrichStagesWithCoordinates } = require('../utils/baiduMap');

const router = express.Router();

const contractAbi = [
  'function getRecord(uint256 _recordId) external view returns (tuple(uint256 recordId, address patient, address uploader, string ipfsCid, bytes32 dataHash, uint256 parentId, bool isValid, uint256 timestamp))',
];

let provider;
let contract;

const getChainContract = () => {
  if (!process.env.RPC_URL || !process.env.CONTRACT_ADDRESS) {
    throw new Error('RPC_URL or CONTRACT_ADDRESS is not configured');
  }
  if (!contract) {
    provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
    contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, contractAbi, provider);
  }
  return contract;
};

router.get('/admin/batches', async (req, res) => {
  try {
    const batches = await TraceBatch.findAll({
      order: [['updated_at', 'DESC']],
      limit: 50,
    });
    res.json({ success: true, items: batches, batches });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/admin/batches/:traceCode', async (req, res) => {
  try {
    const traceCode = req.params.traceCode.trim();
    const batch = await TraceBatch.findByPk(traceCode, {
      include: [{
        model: TraceStage,
        as: 'stages',
      }],
    });

    if (!batch) {
      return res.status(404).json({ error: 'Trace batch not found' });
    }

    const stages = [...(batch.stages || [])].sort(
      (a, b) => a.sort_order - b.sort_order || String(a.event_time).localeCompare(String(b.event_time))
    );

    res.json({
      success: true,
      item: {
        ...batch.toJSON(),
        stages,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/admin/overview', async (req, res) => {
  try {
    const [batchCount, stageCount, queryCount, verifiedCount, recentQueries, avgQueryDurationRaw, avgChainDurationRaw] = await Promise.all([
      TraceBatch.count(),
      TraceStage.count(),
      TraceQueryLog.count(),
      TraceQueryLog.count({ where: { verification_passed: true } }),
      TraceQueryLog.findAll({
        order: [['created_at', 'DESC']],
        limit: 12,
      }),
      TraceQueryLog.aggregate('query_duration_ms', 'avg'),
      TraceBatch.aggregate('chain_submit_duration_ms', 'avg'),
    ]);

    const avgQueryDurationMs = Math.round(Number(avgQueryDurationRaw || 0));
    const avgChainSubmitDurationMs = Math.round(Number(avgChainDurationRaw || 0));
    const verificationPassRate = queryCount > 0 ? Number(((verifiedCount / queryCount) * 100).toFixed(1)) : 0;
    const recentTestAt = recentQueries[0]?.created_at || null;

    res.json({
      success: true,
      metrics: {
        batchCount,
        stageCount,
        queryCount,
        verifiedCount,
        avgQueryDurationMs,
        avgChainSubmitDurationMs,
        verificationPassRate,
        recentTestAt,
      },
      recentQueries,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/admin/geocode-stages', async (req, res) => {
  try {
    const { stages = [] } = req.body;
    if (!Array.isArray(stages)) {
      return res.status(400).json({ error: 'stages must be an array' });
    }

    const enrichedStages = await enrichStagesWithCoordinates(stages);
    res.json({ success: true, stages: enrichedStages });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/admin/batches', async (req, res) => {
  const tx = await sequelize.transaction();
  try {
    const {
      traceCode,
      batchName,
      variety,
      origin,
      plantingDate,
      harvestDate,
      rfidCode,
      iotMode,
      coverImage,
      description,
      stages = [],
      adminAddress,
      chainRecordId,
      chainDataHash,
      ipfsCid,
      txHash,
      chainSubmitDurationMs,
    } = req.body;

    if (!traceCode || !batchName || !variety || !origin || !Array.isArray(stages) || stages.length === 0) {
      await tx.rollback();
      return res.status(400).json({ error: 'traceCode, batchName, variety, origin and stages are required' });
    }

    const payload = normalizeTracePayload({
      traceCode,
      batchName,
      variety,
      origin,
      plantingDate,
      harvestDate,
      rfidCode,
      iotMode,
      coverImage,
      description,
    }, stages);

    const dbHash = hashTracePayload(payload);
    if (chainDataHash && chainDataHash !== dbHash) {
      await tx.rollback();
      return res.status(400).json({ error: 'Chain hash does not match the MySQL payload hash' });
    }

    await TraceBatch.upsert({
      trace_code: traceCode,
      batch_name: batchName,
      variety,
      origin,
      planting_date: plantingDate || '',
      harvest_date: harvestDate || '',
      rfid_code: rfidCode || '',
      iot_mode: iotMode || 'simulated',
      cover_image: coverImage || '',
      description: description || '',
      admin_address: (adminAddress || '').toLowerCase(),
      chain_record_id: chainRecordId || null,
      chain_data_hash: chainDataHash || dbHash,
      db_data_hash: dbHash,
      ipfs_cid: ipfsCid || '',
      tx_hash: txHash || '',
      latest_event_time: payload.stages[payload.stages.length - 1]?.eventTime || '',
      chain_submit_duration_ms: Number(chainSubmitDurationMs) || 0,
    }, { transaction: tx });

    await TraceStage.destroy({ where: { trace_code: traceCode }, transaction: tx });
    await TraceStage.bulkCreate(
      payload.stages.map((stage) => ({
        trace_code: traceCode,
        stage_type: stage.stageType,
        title: stage.title,
        operator_name: stage.operatorName,
        location_name: stage.locationName,
        latitude: stage.latitude,
        longitude: stage.longitude,
        event_time: stage.eventTime,
        data_source: stage.dataSource || 'manual',
        sensor_payload: stage.sensorPayload ? JSON.stringify(stage.sensorPayload) : null,
        notes: stage.notes,
        sort_order: stage.sortOrder,
      })),
      { transaction: tx }
    );

    await tx.commit();
    res.json({ success: true, traceCode, dbHash });
  } catch (error) {
    await tx.rollback();
    res.status(500).json({ error: error.message });
  }
});

router.get('/query/:traceCode', async (req, res) => {
  const queryStartedAt = Date.now();
  try {
    const traceCode = req.params.traceCode.trim();
    const batch = await TraceBatch.findByPk(traceCode, {
      include: [{ model: TraceStage, as: 'stages' }],
    });

    if (!batch) {
      await TraceQueryLog.create({
        trace_code: traceCode,
        query_source: 'public-web',
        query_address: '',
        query_status: 'not_found',
        verification_passed: false,
        query_duration_ms: Date.now() - queryStartedAt,
      });
      return res.status(404).json({ error: 'Trace code not found' });
    }

    const sortedStages = [...batch.stages].sort((a, b) => a.sort_order - b.sort_order || String(a.event_time).localeCompare(String(b.event_time)));
    const payload = normalizeTracePayload({
      traceCode: batch.trace_code,
      batchName: batch.batch_name,
      variety: batch.variety,
      origin: batch.origin,
      plantingDate: batch.planting_date,
      harvestDate: batch.harvest_date,
      rfidCode: batch.rfid_code,
      iotMode: batch.iot_mode,
      coverImage: batch.cover_image,
      description: batch.description,
    }, sortedStages.map((stage) => ({
      sortOrder: stage.sort_order,
      stageType: stage.stage_type,
      title: stage.title,
      operatorName: stage.operator_name,
      locationName: stage.location_name,
      latitude: stage.latitude,
      longitude: stage.longitude,
      eventTime: stage.event_time,
      dataSource: stage.data_source,
      sensorPayload: stage.sensor_payload ? JSON.parse(stage.sensor_payload) : null,
      notes: stage.notes,
    })));

    const currentDbHash = hashTracePayload(payload);
    const mysqlMatchesStoredHash = currentDbHash === batch.db_data_hash;

    let chainRecord = null;
    let chainHash = '';
    let chainMatchesMysql = false;
    let chainError = '';

    if (batch.chain_record_id) {
      try {
        const chainContract = getChainContract();
        chainRecord = await chainContract.getRecord(batch.chain_record_id);
        chainHash = chainRecord.dataHash;
        chainMatchesMysql = chainHash.toLowerCase() === currentDbHash.toLowerCase();
      } catch (error) {
        chainError = error.message;
      }
    }

    const response = {
      success: true,
      trace: {
        traceCode: batch.trace_code,
        batchName: batch.batch_name,
        variety: batch.variety,
        origin: batch.origin,
        plantingDate: batch.planting_date,
        harvestDate: batch.harvest_date,
        rfidCode: batch.rfid_code,
        iotMode: batch.iot_mode,
        coverImage: batch.cover_image,
        description: batch.description,
        ipfsCid: batch.ipfs_cid,
        txHash: batch.tx_hash,
        chainRecordId: batch.chain_record_id,
        adminAddress: batch.admin_address,
        dbDataHash: batch.db_data_hash,
        chainDataHash: batch.chain_data_hash,
      },
      stages: sortedStages.map((stage) => ({
        id: stage.id,
        stageType: stage.stage_type,
        title: stage.title,
        operatorName: stage.operator_name,
        locationName: stage.location_name,
        latitude: stage.latitude === null ? null : Number(stage.latitude),
        longitude: stage.longitude === null ? null : Number(stage.longitude),
        eventTime: stage.event_time,
        dataSource: stage.data_source,
        sensorPayload: stage.sensor_payload ? JSON.parse(stage.sensor_payload) : null,
        notes: stage.notes,
        sortOrder: stage.sort_order,
      })),
      verification: {
        currentDbHash,
        storedDbHash: batch.db_data_hash,
        storedChainHash: batch.chain_data_hash,
        chainHash,
        mysqlMatchesStoredHash,
        chainMatchesMysql,
        allPassed: mysqlMatchesStoredHash && chainMatchesMysql,
        chainError,
      },
    };

    await TraceQueryLog.create({
      trace_code: traceCode,
      query_source: 'public-web',
      query_address: '',
      query_status: 'success',
      verification_passed: response.verification.allPassed,
      query_duration_ms: Date.now() - queryStartedAt,
    });

    res.json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
