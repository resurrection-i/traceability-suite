const crypto = require('crypto');

const normalizeObject = (value) => {
  if (Array.isArray(value)) {
    return value.map(normalizeObject);
  }
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = normalizeObject(value[key]);
        return acc;
      }, {});
  }
  return value;
};

const normalizeCoordinate = (value) => {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  return Number(Number(value).toFixed(6));
};

const normalizeTracePayload = (batch, stages = []) => {
  const sortedStages = [...stages]
    .map((stage, index) => ({
      sortOrder: Number(stage.sortOrder ?? index),
      stageType: stage.stageType || '',
      title: stage.title || '',
      operatorName: stage.operatorName || '',
      locationName: stage.locationName || '',
      latitude: normalizeCoordinate(stage.latitude),
      longitude: normalizeCoordinate(stage.longitude),
      eventTime: stage.eventTime || '',
      dataSource: stage.dataSource || 'manual',
      sensorPayload: normalizeObject(stage.sensorPayload || null),
      notes: stage.notes || '',
    }))
    .sort((a, b) => (a.sortOrder - b.sortOrder) || String(a.eventTime).localeCompare(String(b.eventTime)));

  return {
    traceCode: batch.traceCode || '',
    batchName: batch.batchName || '',
    variety: batch.variety || '',
    origin: batch.origin || '',
    plantingDate: batch.plantingDate || '',
    harvestDate: batch.harvestDate || '',
    rfidCode: batch.rfidCode || '',
    iotMode: batch.iotMode || 'simulated',
    coverImage: batch.coverImage || '',
    description: batch.description || '',
    stages: sortedStages,
  };
};

const hashTracePayload = (payload) => {
  return `0x${crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex')}`;
};

module.exports = {
  normalizeTracePayload,
  hashTracePayload,
};
