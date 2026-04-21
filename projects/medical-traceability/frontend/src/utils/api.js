import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const uploadToIPFS = async (encryptedData, metadata) => {
  const formData = new FormData();
  const blob = new Blob([JSON.stringify(encryptedData)], { type: 'application/json' });
  formData.append('file', blob, metadata.filename || 'medical-record.json');
  formData.append('uploader', metadata.uploader || 'unknown');

  const response = await api.post('/api/ipfs/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });

  return response.data;
};

export const uploadJSONToIPFS = async (data, metadata) => {
  const response = await api.post('/api/ipfs/upload-json', {
    data,
    metadata
  });

  return response.data;
};

export const uploadFilesToIPFS = async (files, uploader = 'unknown', type = 'medical-image') => {
  const formData = new FormData();
  files.forEach(f => formData.append('files', f));
  formData.append('uploader', uploader);
  formData.append('type', type);

  const response = await api.post('/api/ipfs/upload-files', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  });
  return response.data;
};

export const retrieveFromIPFS = async (cid) => {
  const response = await api.get(`/api/ipfs/retrieve/${cid}`);
  return response.data;
};

export const fetchFromIPFS = async (cid) => {
  const url = `https://gateway.pinata.cloud/ipfs/${cid}`;
  const response = await axios.get(url);
  return response.data;
};

export const relayGrantAccess = async (signatureData) => {
  const response = await api.post('/api/relayer/grant-access', signatureData);
  return response.data;
};

export const getRelayerNonce = async (address) => {
  const response = await api.get(`/api/relayer/nonce/${address}`);
  return response.data;
};

export const getRelayerBalance = async () => {
  const response = await api.get('/api/relayer/balance');
  return response.data;
};

export const testPinataConnection = async () => {
  const response = await api.get('/api/ipfs/test');
  return response.data;
};

// ──────────────────────────────────────────────
//  DB API (MySQL 缓存层)
// ──────────────────────────────────────────────

export const dbSaveUser = async (address, role, name = '', department = '') => {
  try {
    const res = await api.post('/api/db/users', { address, role, name, department });
    return res.data;
  } catch { return null; }
};

export const dbGetUser = async (address) => {
  try {
    const res = await api.get(`/api/db/users/${address}`);
    return res.data;
  } catch { return null; }
};

export const dbSaveRecord = async (record) => {
  try {
    const res = await api.post('/api/db/records', record);
    return res.data;
  } catch { return null; }
};

export const dbGetPatientRecords = async (address) => {
  try {
    const res = await api.get(`/api/db/records/patient/${address}`);
    return res.data;
  } catch { return null; }
};

export const dbGetUploaderRecords = async (address) => {
  try {
    const res = await api.get(`/api/db/records/uploader/${address}`);
    return res.data;
  } catch { return null; }
};

export const dbSaveAccessLog = async (log) => {
  try {
    const res = await api.post('/api/db/access-logs', log);
    return res.data;
  } catch { return null; }
};

export const dbGetAccessLogs = async (role, address, page = 1) => {
  try {
    const res = await api.get(`/api/db/access-logs/${role}/${address}?page=${page}`);
    return res.data;
  } catch { return null; }
};

export const dbGetStats = async () => {
  try {
    const res = await api.get('/api/db/stats');
    return res.data;
  } catch { return null; }
};

// ──────────────────────────────────────────────
//  AI 问诊
// ──────────────────────────────────────────────

export const aiChat = async (messages) => {
  const res = await api.post('/api/ai/chat', { messages }, { timeout: 60000 });
  return res.data;
};

export const aiHealthCheck = async () => {
  try {
    const res = await api.get('/api/ai/health');
    return res.data;
  } catch { return { configured: false }; }
};

export default api;
