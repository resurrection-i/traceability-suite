import { useEffect, useMemo, useState } from 'react';
import {
  Clock3,
  Cpu,
  Database,
  Download,
  Eye,
  ImagePlus,
  Leaf,
  Link2,
  LogOut,
  MapPin,
  Plus,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  Wallet,
  Waves,
} from 'lucide-react';
import {
  createTraceBatch,
  geocodeTraceStages,
  getAdminBatchDetail,
  getAdminBatches,
  getTraceOverview,
  uploadFilesToIPFS,
  uploadJSONToIPFS,
} from '../utils/api';
import { hashTracePayload } from '../utils/trace';
import {
  ROLE,
  addTraceRecord,
  checkRole,
  isRegisteredDoctor,
  isRegisteredPatient,
  registerAsDoctor,
  registerAsPatient,
} from '../utils/contract';
import { useToast } from '../components/Toast';
import BaiduMapPicker from '../components/BaiduMapPicker';

const STAGE_OPTIONS = [
  ['planting', '种植'],
  ['harvest', '收割'],
  ['processing', '加工'],
  ['storage', '仓储'],
  ['transport', '运输'],
  ['inspection', '质检'],
  ['sale', '销售'],
];

const STAGE_LABELS = Object.fromEntries(STAGE_OPTIONS);

const emptyStage = (sortOrder) => ({
  sortOrder,
  stageType: 'processing',
  title: '',
  operatorName: '',
  locationName: '',
  latitude: '',
  longitude: '',
  eventTime: '',
  dataSource: 'manual',
  sensorPayload: null,
  notes: '',
});

const initialForm = {
  traceCode: '',
  batchName: '',
  variety: '',
  origin: '',
  plantingDate: '',
  harvestDate: '',
  rfidCode: '',
  iotMode: 'simulated',
  coverImage: '',
  description: '',
  stages: [emptyStage(0), emptyStage(1)],
};

const randomBetween = (min, max, fixed = 1) =>
  Number((Math.random() * (max - min) + min).toFixed(fixed));

const generateTraceCode = () =>
  `WHEAT-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

const generateRfidCode = (traceCode) =>
  `UHF-${traceCode || 'WHEAT'}-${Date.now().toString().slice(-6)}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;

const formatDuration = (value) =>
  !Number(value || 0)
    ? '0 ms'
    : Number(value) < 1000
      ? `${Number(value)} ms`
      : `${(Number(value) / 1000).toFixed(2)} s`;

const formatPercent = (value) => `${Number(value || 0).toFixed(1)}%`;
const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : '暂无');

const safeJson = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const sensorSummary = (payload) =>
  !payload
    ? '未采集'
    : Object.entries(payload)
        .filter(([key]) => !['deviceType', 'gatewayId', 'collectedAt'].includes(key))
        .map(([key, val]) => `${key}: ${val}`)
        .join(' / ');

const buildSensorPayload = (stageType) => {
  if (stageType === 'planting') {
    return {
      deviceType: 'soil-station-sim',
      collectedAt: new Date().toISOString(),
      soilMoisture: randomBetween(18, 36),
      ambientTemperature: randomBetween(16, 29),
      soilTemperature: randomBetween(14, 24),
      airHumidity: randomBetween(45, 78),
      gatewayId: `GW-PLANT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    };
  }

  if (stageType === 'transport') {
    return {
      deviceType: 'truck-env-sim',
      collectedAt: new Date().toISOString(),
      cargoTemperature: randomBetween(12, 24),
      cargoHumidity: randomBetween(40, 70),
      vibration: randomBetween(0.2, 1.8, 2),
      gatewayId: `GW-TRANS-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    };
  }

  return {
    deviceType: 'iot-sim',
    collectedAt: new Date().toISOString(),
    temperature: randomBetween(15, 28),
    humidity: randomBetween(35, 72),
    gatewayId: `GW-GEN-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  };
};

function InputField({ label, value, onChange, action, ...props }) {
  return (
    <label className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        {action}
      </div>
      <input
        value={value}
        onChange={onChange}
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-wheat-400 focus:ring-4 focus:ring-wheat-100"
        {...props}
      />
    </label>
  );
}

function TextareaField({ label, value, onChange, ...props }) {
  return (
    <label className="space-y-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <textarea
        value={value}
        onChange={onChange}
        className="min-h-[120px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-wheat-400 focus:ring-4 focus:ring-wheat-100"
        {...props}
      />
    </label>
  );
}

function MetricCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
        {Icon ? <Icon className="h-4 w-4 text-slate-400" /> : null}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default function AdminWorkbench({ account, provider, signer, onConnect, onLogout }) {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('entry');
  const [form, setForm] = useState(initialForm);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [coverImageCid, setCoverImageCid] = useState('');
  const [recentBatches, setRecentBatches] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [overview, setOverview] = useState(null);
  const [batchKeyword, setBatchKeyword] = useState('');
  const [batchFilter, setBatchFilter] = useState('all');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [loadingBatchDetail, setLoadingBatchDetail] = useState(false);
  const [pickerState, setPickerState] = useState({ open: false, title: '', target: null });

  const refreshBatches = async () => {
    try {
      setLoadingBatches(true);
      const data = await getAdminBatches();
      setRecentBatches(data?.items || []);
    } catch (error) {
      addToast({ type: 'error', message: error?.response?.data?.error || '读取批次列表失败' });
    } finally {
      setLoadingBatches(false);
    }
  };

  const refreshOverview = async () => {
    try {
      setOverview(await getTraceOverview());
    } catch (error) {
      addToast({ type: 'error', message: error?.response?.data?.error || '读取系统概览失败' });
    }
  };

  useEffect(() => {
    refreshBatches();
    refreshOverview();
  }, []);

  useEffect(() => {
    let mounted = true;
    const verifyRole = async () => {
      if (!provider || !account) {
        if (mounted) setIsAdmin(false);
        return;
      }

      try {
        setCheckingRole(true);
        const role = await checkRole(provider, account);
        if (mounted) {
          setIsAdmin(role === ROLE.HospitalAdmin || role === ROLE.Root);
        }
      } catch (error) {
        if (mounted) {
          setIsAdmin(false);
          addToast({ type: 'error', message: error?.message || '管理员身份校验失败' });
        }
      } finally {
        if (mounted) setCheckingRole(false);
      }
    };
    verifyRole();
    return () => {
      mounted = false;
    };
  }, [account, provider, addToast]);

  const filteredBatches = useMemo(() => {
    const keyword = batchKeyword.trim().toLowerCase();
    return recentBatches.filter((batch) => {
      const text = [batch.trace_code, batch.batch_name, batch.variety, batch.origin]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      const keywordOk = !keyword || text.includes(keyword);
      const filterOk =
        batchFilter === 'all' ||
        (batchFilter === 'with-rfid' && Boolean(batch.rfid_code)) ||
        (batchFilter === 'with-ipfs' && Boolean(batch.ipfs_cid)) ||
        (batchFilter === 'with-chain' && Boolean(batch.chain_record_id));
      return keywordOk && filterOk;
    });
  }, [recentBatches, batchKeyword, batchFilter]);

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const updateStage = (index, key, value) =>
    setForm((prev) => ({
      ...prev,
      stages: prev.stages.map((stage, stageIndex) =>
        stageIndex === index ? { ...stage, [key]: value } : stage
      ),
    }));

  const addStage = () =>
    setForm((prev) => ({
      ...prev,
      stages: [...prev.stages, emptyStage(prev.stages.length)],
    }));

  const removeStage = (index) =>
    setForm((prev) => ({
      ...prev,
      stages: prev.stages
        .filter((_, stageIndex) => stageIndex !== index)
        .map((stage, stageIndex) => ({ ...stage, sortOrder: stageIndex })),
    }));

  const simulateRfid = () => {
    updateField('rfidCode', generateRfidCode(form.traceCode));
    addToast({ type: 'success', message: '已生成当前批次的 RFID 模拟标签' });
  };

  const simulateSensor = (index) => {
    const payload = buildSensorPayload(form.stages[index].stageType);
    setForm((prev) => ({
      ...prev,
      stages: prev.stages.map((stage, stageIndex) =>
        stageIndex === index
          ? { ...stage, dataSource: 'iot-simulated', sensorPayload: payload }
          : stage
      ),
    }));
    addToast({ type: 'success', message: '已生成该节点的物联网模拟数据' });
  };

  const openMapPicker = (target, title) => {
    setPickerState({ open: true, target, title });
  };

  const applyMapPick = ({ address, latitude, longitude }) => {
    if (pickerState.target === 'origin') {
      updateField('origin', address);
    }

    if (typeof pickerState.target === 'number') {
      updateStage(pickerState.target, 'locationName', address);
      updateStage(pickerState.target, 'latitude', latitude);
      updateStage(pickerState.target, 'longitude', longitude);
    }

    setPickerState({ open: false, title: '', target: null });
    addToast({ type: 'success', message: '已使用地图选点回填地址' });
  };

  const uploadCoverImage = async (file) => {
    if (!file) return;

    try {
      setUploadingImage(true);
      const response = await uploadFilesToIPFS([file], account || 'admin', 'wheat-cover-image');
      const uploaded = response?.files?.[0];
      if (!uploaded?.ipfsHash) {
        throw new Error('图片上传成功但未返回 IPFS 哈希');
      }

      updateField('coverImage', `https://gateway.pinata.cloud/ipfs/${uploaded.ipfsHash}`);
      setCoverImageCid(uploaded.ipfsHash);
      addToast({ type: 'success', message: '图片已上传到 Pinata，并自动写入封面图地址' });
    } catch (error) {
      addToast({ type: 'error', message: error?.response?.data?.message || error?.message || '图片上传失败' });
    } finally {
      setUploadingImage(false);
    }
  };

  const ensureUploaderRoles = async () => {
    if (!(await isRegisteredDoctor(provider, account))) {
      await registerAsDoctor(signer);
    }

    if (!(await isRegisteredPatient(provider, account))) {
      await registerAsPatient(signer);
    }
  };

  const openBatchDetail = async (traceCode) => {
    try {
      setLoadingBatchDetail(true);
      const response = await getAdminBatchDetail(traceCode);
      const item = response?.item;
      setSelectedBatch(
        item
          ? {
              ...item,
              stages: (item.stages || []).map((stage) => ({
                ...stage,
                sensorPayload: safeJson(stage.sensor_payload ?? stage.sensorPayload),
              })),
            }
          : null
      );
    } catch (error) {
      addToast({ type: 'error', message: error?.response?.data?.error || '读取批次详情失败' });
    } finally {
      setLoadingBatchDetail(false);
    }
  };

  const exportBatchReport = async (traceCode) => {
    try {
      const batch =
        selectedBatch?.trace_code === traceCode
          ? selectedBatch
          : (await getAdminBatchDetail(traceCode))?.item;
      if (!batch) throw new Error('未找到批次详情');

      const normalized = {
        ...batch,
        stages: (batch.stages || []).map((stage) => ({
          ...stage,
          sensorPayload: safeJson(stage.sensor_payload ?? stage.sensorPayload),
        })),
      };

      const lines = [
        '农产品小麦溯源报告',
        '====================',
        `溯源码：${normalized.trace_code || '-'}`,
        `批次名称：${normalized.batch_name || '-'}`,
        `小麦品种：${normalized.variety || '-'}`,
        `产地：${normalized.origin || '-'}`,
        `RFID：${normalized.rfid_code || '-'}`,
        `链上记录 ID：${normalized.chain_record_id ?? '-'}`,
        `IPFS CID：${normalized.ipfs_cid || '-'}`,
        `链上哈希：${normalized.chain_data_hash || '-'}`,
        `数据库哈希：${normalized.db_data_hash || '-'}`,
        `上链耗时：${formatDuration(normalized.chain_submit_duration_ms)}`,
        '',
        ...normalized.stages.flatMap((stage, index) => [
          `${index + 1}. ${stage.title || '-'}`,
          `   类型：${STAGE_LABELS[stage.stage_type] || stage.stage_type || '-'}`,
          `   地点：${stage.location_name || '-'}`,
          `   时间：${stage.event_time || '-'}`,
          `   传感器：${sensorSummary(stage.sensorPayload)}`,
          '',
        ]),
      ];

      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${traceCode}-trace-report.txt`;
      link.click();
      URL.revokeObjectURL(url);
      addToast({ type: 'success', message: '溯源报告已导出' });
    } catch (error) {
      addToast({ type: 'error', message: error?.response?.data?.error || error?.message || '导出失败' });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!account || !provider || !signer) {
      addToast({ type: 'warning', message: '请先连接管理员钱包' });
      return;
    }

    if (!isAdmin) {
      addToast({ type: 'error', message: '当前钱包没有管理员权限' });
      return;
    }

    if (!form.traceCode || !form.batchName || !form.variety || !form.origin) {
      addToast({ type: 'warning', message: '请至少填写溯源码、批次名称、品种和产地' });
      return;
    }

    if (form.stages.some((stage) => !stage.title || !stage.eventTime)) {
      addToast({ type: 'warning', message: '请为每个节点填写标题和发生时间' });
      return;
    }

    try {
      setSubmitting(true);
      await ensureUploaderRoles();

      const workingForm = {
        ...form,
        rfidCode: form.rfidCode || generateRfidCode(form.traceCode),
      };

      const geocodeResult = await geocodeTraceStages(workingForm.stages);
      const normalizedForm = {
        ...workingForm,
        stages: geocodeResult.stages.map((stage, index) => ({
          ...stage,
          sortOrder: Number(stage.sortOrder ?? index),
          dataSource: stage.dataSource || 'manual',
          sensorPayload: stage.sensorPayload || null,
        })),
      };

      const { payload, hash } = await hashTracePayload(normalizedForm);
      const ipfs = await uploadJSONToIPFS(payload, {
        name: `wheat-trace-${payload.traceCode}`,
        keyvalues: {
          traceCode: payload.traceCode,
          variety: payload.variety,
          rfidCode: payload.rfidCode || '',
        },
      });

      const chainStartedAt = performance.now();
      const chainRecordId = await addTraceRecord(signer, account, ipfs.ipfsHash, hash, 0);
      const chainSubmitDurationMs = Math.round(performance.now() - chainStartedAt);

      await createTraceBatch({
        ...payload,
        adminAddress: account,
        chainRecordId: chainRecordId !== null ? Number(chainRecordId) : null,
        chainDataHash: hash,
        ipfsCid: ipfs.ipfsHash,
        chainSubmitDurationMs,
      });

      addToast({
        type: 'success',
        message: `批次已完成上链与入库，上链耗时 ${formatDuration(chainSubmitDurationMs)}`,
      });
      setForm(initialForm);
      setCoverImageCid('');
      refreshBatches();
      refreshOverview();
    } catch (error) {
      addToast({ type: 'error', message: error?.response?.data?.error || error?.message || '录入失败，请稍后重试' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => setActiveTab('entry')} className={`rounded-2xl px-5 py-3 text-sm font-semibold transition ${activeTab === 'entry' ? 'bg-field-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700'}`}>录入上链</button>
        <button type="button" onClick={() => setActiveTab('dashboard')} className={`rounded-2xl px-5 py-3 text-sm font-semibold transition ${activeTab === 'dashboard' ? 'bg-wheat-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700'}`}>数据看板</button>
      </div>

      {activeTab === 'entry' ? (
        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-field-700">Admin Workbench</p>
                <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">管理端录入小麦批次、流转节点与物联网模拟数据</h1>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-field-200 bg-field-50 px-4 py-3 text-sm font-semibold text-field-800"><UserRound className="h-4 w-4" />管理员</div>
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"><Wallet className="h-4 w-4" />{account ? `${account.slice(0, 6)}...${account.slice(-4)}` : '未连接钱包'}</div>
                  <button type="button" onClick={onLogout} className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"><LogOut className="h-4 w-4" />退出登录</button>
                </div>
              </div>
              {!account ? <button type="button" onClick={onConnect} className="rounded-2xl bg-field-600 px-5 py-3 text-sm font-semibold text-white">连接 MetaMask</button> : null}
            </div>

            <div className={`mt-5 rounded-2xl border p-4 text-sm ${isAdmin ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
              {checkingRole ? '正在校验当前钱包是否具备管理员权限...' : isAdmin ? '当前钱包已通过管理员校验，可以录入批次、模拟 RFID、生成物联网数据并执行链库同步。' : '当前钱包未识别为管理员，请切换到已授权账户后继续。'}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-8">
              <div className="grid gap-4 md:grid-cols-2">
                <InputField label="溯源码" value={form.traceCode} onChange={(e) => updateField('traceCode', e.target.value)} placeholder="WHEAT-20260410-ABCD" action={<button type="button" onClick={() => updateField('traceCode', generateTraceCode())} className="inline-flex items-center gap-2 rounded-xl border border-wheat-200 bg-wheat-50 px-3 py-2 text-xs font-semibold text-wheat-800"><Sparkles className="h-3.5 w-3.5" />自动生成</button>} />
                <InputField label="批次名称" value={form.batchName} onChange={(e) => updateField('batchName', e.target.value)} placeholder="中牟优质春小麦批次" />
                <InputField label="小麦品种" value={form.variety} onChange={(e) => updateField('variety', e.target.value)} placeholder="郑麦1860" />
                <InputField label="产地" value={form.origin} onChange={(e) => updateField('origin', e.target.value)} placeholder="点击地图或手动输入" action={<button type="button" onClick={() => openMapPicker('origin', '选择产地位置')} className="inline-flex items-center gap-2 rounded-xl border border-field-200 bg-field-50 px-3 py-2 text-xs font-semibold text-field-700"><MapPin className="h-3.5 w-3.5" />地图选点</button>} />
                <InputField label="种植日期" type="date" value={form.plantingDate} onChange={(e) => updateField('plantingDate', e.target.value)} />
                <InputField label="收割日期" type="date" value={form.harvestDate} onChange={(e) => updateField('harvestDate', e.target.value)} />
              </div>

              <div className="rounded-3xl border border-wheat-100 bg-wheat-50/50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="text-xl font-semibold text-slate-900">RFID 模拟绑定</h2><p className="mt-1 text-sm text-slate-500">使用 UHF RFID 模拟标签，将物理小麦批次与数字身份绑定。</p></div>
                  <button type="button" onClick={simulateRfid} className="inline-flex items-center gap-2 rounded-2xl bg-wheat-600 px-4 py-3 text-sm font-semibold text-white"><Radio className="h-4 w-4" />模拟读取 RFID</button>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <InputField label="RFID 标签编码" value={form.rfidCode} onChange={(e) => updateField('rfidCode', e.target.value)} placeholder="UHF-WHEAT-XXXXXX-ABC123" />
                  <InputField label="物联网模式" value={form.iotMode} onChange={(e) => updateField('iotMode', e.target.value)} placeholder="simulated" />
                </div>
              </div>

              <div className="space-y-3">
                <InputField label="封面图片 URL" value={form.coverImage} onChange={(e) => updateField('coverImage', e.target.value)} placeholder="支持手填 URL，或直接在下方粘贴图片" />
                <div onPaste={async (e) => { const item = Array.from(e.clipboardData?.items || []).find((it) => it.type.startsWith('image/')); if (!item) return; e.preventDefault(); const file = item.getAsFile(); if (file) await uploadCoverImage(file); }} tabIndex={0} className="rounded-3xl border border-dashed border-wheat-300 bg-wheat-50/50 p-5 outline-none">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-start gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-wheat-700 shadow-sm"><ImagePlus className="h-5 w-5" /></div><div><p className="text-sm font-semibold text-slate-900">直接粘贴照片到这里</p><p className="mt-1 text-sm leading-6 text-slate-500">支持截图后 Ctrl+V 粘贴，系统会自动上传到 Pinata 并回填封面图 URL。</p></div></div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"><ImagePlus className="h-4 w-4" />{uploadingImage ? '上传中...' : '选择本地图片'}<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (file) await uploadCoverImage(file); e.target.value = ''; }} /></label>
                  </div>
                  {form.coverImage ? <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr]"><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><img src={form.coverImage} alt="封面预览" className="h-40 w-full object-cover" /></div><div className="rounded-2xl bg-white p-4 text-sm text-slate-600"><p className="font-semibold text-slate-900">当前封面图</p><p className="mt-2 break-all text-xs">{form.coverImage}</p>{coverImageCid ? <p className="mt-2 break-all text-xs text-slate-500">CID：{coverImageCid}</p> : null}</div></div> : <p className="mt-4 text-sm text-slate-400">还没有上传封面图，支持粘贴截图、现场照片或选择本地文件。</p>}
                </div>
              </div>

              <TextareaField label="批次说明" value={form.description} onChange={(e) => updateField('description', e.target.value)} placeholder="描述产地特点、种植标准、质检结论、物联网采集情况等..." />

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold text-slate-900">流转记录与传感器模拟</h2><p className="mt-1 text-sm text-slate-500">支持种植、运输、仓储、销售等节点，并可一键生成物联网模拟数据。</p></div><button type="button" onClick={addStage} className="inline-flex items-center gap-2 rounded-2xl bg-field-600 px-4 py-3 text-sm font-semibold text-white"><Plus className="h-4 w-4" />新增节点</button></div>
                <div className="space-y-4">
                  {form.stages.map((stage, index) => (
                    <div key={`stage-${index}`} className="rounded-3xl border border-field-100 bg-field-50/50 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-field-700">Stage {index + 1}</p><h3 className="mt-1 text-lg font-semibold text-slate-900">{stage.title || '未命名节点'}</h3></div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => simulateSensor(index)} className="inline-flex items-center gap-2 rounded-2xl border border-field-200 bg-white px-3 py-2 text-sm font-semibold text-field-700"><Cpu className="h-4 w-4" />模拟传感器采集</button>
                          {form.stages.length > 1 ? <button type="button" onClick={() => removeStage(index)} className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-600"><Trash2 className="h-4 w-4" />删除</button> : null}
                        </div>
                      </div>
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <InputField label="顺序" type="number" value={stage.sortOrder} onChange={(e) => updateStage(index, 'sortOrder', e.target.value)} />
                        <label className="space-y-2"><span className="text-sm font-medium text-slate-700">节点类型</span><select value={stage.stageType} onChange={(e) => updateStage(index, 'stageType', e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none">{STAGE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                        <InputField label="节点标题" value={stage.title} onChange={(e) => updateStage(index, 'title', e.target.value)} />
                        <InputField label="执行方" value={stage.operatorName} onChange={(e) => updateStage(index, 'operatorName', e.target.value)} />
                        <InputField label="地点名称" value={stage.locationName} onChange={(e) => updateStage(index, 'locationName', e.target.value)} placeholder="点击地图或手动输入" action={<button type="button" onClick={() => openMapPicker(index, `选择节点 ${index + 1} 地址`)} className="inline-flex items-center gap-2 rounded-xl border border-field-200 bg-field-50 px-3 py-2 text-xs font-semibold text-field-700"><MapPin className="h-3.5 w-3.5" />地图选点</button>} />
                        <InputField label="发生时间" type="datetime-local" value={stage.eventTime} onChange={(e) => updateStage(index, 'eventTime', e.target.value)} />
                      </div>
                      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_0.9fr]">
                        <TextareaField label="节点说明" value={stage.notes} onChange={(e) => updateStage(index, 'notes', e.target.value)} />
                        <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2"><Waves className="h-4 w-4 text-field-700" /><p className="text-sm font-semibold text-slate-900">物联网采集摘要</p></div><p className="mt-3 text-xs text-slate-500">数据来源：{stage.dataSource || 'manual'}</p><p className="mt-2 text-sm leading-6 text-slate-700">{sensorSummary(stage.sensorPayload)}</p>{stage.sensorPayload ? <pre className="mt-3 overflow-auto rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{JSON.stringify(stage.sensorPayload, null, 2)}</pre> : <p className="mt-3 text-sm text-slate-400">点击“模拟传感器采集”后，这里会生成该节点的物联网模拟数据。</p>}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-2xl bg-wheat-600 px-6 py-4 text-sm font-semibold text-white disabled:bg-wheat-300"><ShieldCheck className="h-4 w-4" />{submitting ? '录入并同步中...' : '提交批次并同步上链'}</button>
            </form>
          </section>

          <section className="rounded-[32px] border border-field-100 bg-[linear-gradient(135deg,#f0fdf4,#ecfccb)] p-6 shadow-sm"><div className="flex items-center gap-3"><Leaf className="h-6 w-6 text-field-700" /><div><p className="text-sm font-semibold uppercase tracking-[0.25em] text-field-700">IoT Flow</p><h2 className="text-2xl font-bold text-slate-900">模拟物联网闭环</h2></div></div><div className="mt-5 space-y-3 text-sm text-slate-700"><div className="rounded-2xl bg-white/80 p-4"><p className="font-semibold text-slate-900">1. RFID 模拟绑定</p><p className="mt-1 leading-6">为每个小麦批次生成唯一标签编码，模拟物理实体与系统数字身份绑定。</p></div><div className="rounded-2xl bg-white/80 p-4"><p className="font-semibold text-slate-900">2. 传感器模拟采集</p><p className="mt-1 leading-6">种植节点生成土壤湿度和温度，运输节点生成货仓温湿度和振动值。</p></div><div className="rounded-2xl bg-white/80 p-4"><p className="font-semibold text-slate-900">3. 链库统一存证</p><p className="mt-1 leading-6">坐标、RFID、传感器数据统一进入哈希计算，再同步写入区块链、IPFS 和 MySQL。</p></div></div></section>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"><RefreshCw className="h-5 w-5" /></div><div><p className="text-sm font-medium text-slate-500">System Overview</p><h2 className="text-2xl font-bold text-slate-900">系统概览与测试指标</h2></div></div><button type="button" onClick={refreshOverview} className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">刷新</button></div><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><MetricCard label="批次总数" value={overview?.metrics?.batchCount ?? 0} icon={Database} /><MetricCard label="流转节点" value={overview?.metrics?.stageCount ?? 0} icon={Link2} /><MetricCard label="查询次数" value={overview?.metrics?.queryCount ?? 0} icon={Search} /><MetricCard label="验真通过" value={overview?.metrics?.verifiedCount ?? 0} icon={ShieldCheck} /><MetricCard label="平均查询耗时" value={formatDuration(overview?.metrics?.avgQueryDurationMs)} hint="来自普通用户查询接口" icon={Clock3} /><MetricCard label="平均上链耗时" value={formatDuration(overview?.metrics?.avgChainSubmitDurationMs)} hint="来自管理端上链流程" icon={Cpu} /></div><div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-4"><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-emerald-900">数据校验成功率</p><span className="text-lg font-bold text-emerald-700">{formatPercent(overview?.metrics?.verificationPassRate)}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: formatPercent(overview?.metrics?.verificationPassRate) }} /></div><p className="mt-3 text-xs text-emerald-800">最近一次测试时间：{formatDateTime(overview?.metrics?.recentTestAt)}</p></div></section>
          <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><Search className="h-5 w-5 text-slate-700" /><h2 className="text-xl font-semibold text-slate-900">最近查询日志</h2></div><div className="mt-5 space-y-3">{!(overview?.recentQueries || []).length ? <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">还没有普通用户查询记录。去普通用户端查询一次后，这里会显示最近查询的溯源码、耗时和验真结果。</p> : (overview?.recentQueries || []).map((item) => <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-slate-900">{item.trace_code || '-'}</p><span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.verification_passed ? 'bg-emerald-100 text-emerald-700' : item.query_status === 'not_found' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>{item.verification_passed ? '验真通过' : item.query_status === 'not_found' ? '未找到' : '待核验'}</span></div><div className="mt-2 grid gap-1 text-xs text-slate-500 sm:grid-cols-2"><p>查询时间：{formatDateTime(item.created_at)}</p><p>查询耗时：{formatDuration(item.query_duration_ms)}</p><p>来源：{item.query_source || 'public-web'}</p><p>查询地址：{item.query_address || '未记录'}</p></div></div>)}</div></section>
          <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><Database className="h-5 w-5 text-slate-700" /><h2 className="text-xl font-semibold text-slate-900">批次管理</h2></div><div className="mt-5 grid gap-3 md:grid-cols-[1fr_220px]"><label className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={batchKeyword} onChange={(e) => setBatchKeyword(e.target.value)} placeholder="搜索溯源码、批次名、品种或产地" className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 outline-none" /></label><select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none"><option value="all">全部批次</option><option value="with-rfid">仅看已绑定 RFID</option><option value="with-ipfs">仅看已上传 IPFS</option><option value="with-chain">仅看已完成上链</option></select></div><div className="mt-5 grid gap-6 xl:grid-cols-[1fr_0.95fr]"><div className="space-y-3">{loadingBatches ? <p className="text-sm text-slate-500">正在读取批次列表...</p> : null}{!loadingBatches && filteredBatches.length === 0 ? <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">当前没有匹配的批次记录。</p> : filteredBatches.map((batch) => { const traceCode = batch.trace_code || batch.traceCode; return <div key={traceCode} className="rounded-2xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-wheat-700">{traceCode}</p><h3 className="mt-1 text-lg font-semibold text-slate-900">{batch.batch_name || batch.batchName}</h3></div><span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600">{batch.variety || '未填品种'}</span></div><p className="mt-3 text-sm text-slate-600">产地：{batch.origin || '-'}</p><div className="mt-3 grid gap-2 text-xs text-slate-500"><p>RFID：{batch.rfid_code || '-'}</p><p>链上记录 ID：{batch.chain_record_id ?? '-'}</p><p>上链耗时：{formatDuration(batch.chain_submit_duration_ms)}</p></div><div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => openBatchDetail(traceCode)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"><Eye className="h-4 w-4" />查看详情</button><button type="button" onClick={() => exportBatchReport(traceCode)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"><Download className="h-4 w-4" />导出报告</button></div></div>; })}</div><div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">{loadingBatchDetail ? <p className="text-sm text-slate-500">正在加载批次详情...</p> : !selectedBatch ? <p className="text-sm text-slate-500">点击左侧“查看详情”后，这里会显示完整的批次信息、哈希值与节点记录。</p> : <div className="space-y-4"><div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-wheat-700">{selectedBatch.trace_code}</p><h3 className="mt-1 text-lg font-bold text-slate-900">{selectedBatch.batch_name}</h3></div><div className="grid gap-2 text-sm text-slate-600"><p>品种：{selectedBatch.variety || '-'}</p><p>产地：{selectedBatch.origin || '-'}</p><p>RFID：{selectedBatch.rfid_code || '-'}</p><p>链上记录 ID：{selectedBatch.chain_record_id ?? '-'}</p><p>上链耗时：{formatDuration(selectedBatch.chain_submit_duration_ms)}</p><p className="break-all">IPFS CID：{selectedBatch.ipfs_cid || '-'}</p><p className="break-all">链上哈希：{selectedBatch.chain_data_hash || '-'}</p><p className="break-all">数据库哈希：{selectedBatch.db_data_hash || '-'}</p><p className="break-all">交易哈希：{selectedBatch.tx_hash || '-'}</p></div><div className="space-y-3">{selectedBatch.stages?.map((stage, index) => <div key={`${selectedBatch.trace_code}-${index}`} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-field-700">{STAGE_LABELS[stage.stage_type] || stage.stage_type || '节点'}</p><h4 className="mt-1 text-base font-semibold text-slate-900">{stage.title || '未命名节点'}</h4></div><span className="text-xs text-slate-500">{stage.event_time || '-'}</span></div><div className="mt-3 grid gap-2 text-sm text-slate-600"><p>执行方：{stage.operator_name || '-'}</p><p>地点：{stage.location_name || '-'}</p><p>坐标：{stage.latitude ?? '-'}, {stage.longitude ?? '-'}</p><p>传感器摘要：{sensorSummary(stage.sensorPayload)}</p>{stage.notes ? <p>说明：{stage.notes}</p> : null}</div></div>)}</div></div>}</div></div></section>
        </div>
      )}

      <BaiduMapPicker
        open={pickerState.open}
        title={pickerState.title}
        onClose={() => setPickerState({ open: false, title: '', target: null })}
        onPick={applyMapPick}
      />
    </div>
  );
}
