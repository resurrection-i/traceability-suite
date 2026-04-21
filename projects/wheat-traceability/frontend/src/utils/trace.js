import { hashData } from './crypto';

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

export const normalizeTracePayload = (form) => {
  const stages = [...(form.stages || [])]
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
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        String(a.eventTime).localeCompare(String(b.eventTime))
    );

  return {
    traceCode: form.traceCode || '',
    batchName: form.batchName || '',
    variety: form.variety || '',
    origin: form.origin || '',
    plantingDate: form.plantingDate || '',
    harvestDate: form.harvestDate || '',
    rfidCode: form.rfidCode || '',
    iotMode: form.iotMode || 'simulated',
    coverImage: form.coverImage || '',
    description: form.description || '',
    stages,
  };
};

export const hashTracePayload = async (form) => {
  const payload = normalizeTracePayload(form);
  const hash = await hashData(payload);
  return { payload, hash };
};
