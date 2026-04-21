import { useState, useEffect, useCallback } from 'react';
import {
  Wheat, Upload, Search, LogOut, CheckCircle, ChevronRight, X, Loader, Eye,
  FileText, Send, ImagePlus, Trash2, Factory, ShieldCheck,
} from 'lucide-react';
import {
  registerAsDoctor, isRegisteredDoctor, addTraceRecord,
  requestRecordAccess, hasAccessView, getRecordDetails, getPatientRecords,
} from '../utils/contract';
import { generateAESKey, encryptData, exportKey, hashData } from '../utils/crypto';
import { uploadJSONToIPFS, uploadFilesToIPFS, dbSaveUser, dbSaveRecord, dbSaveAccessLog } from '../utils/api';
import { useToast } from '../components/Toast';
import HashDisplay from '../components/HashDisplay';
import RecordDetailModal from '../components/RecordDetailModal';

const UPLOAD_STEPS = [
  { key: 'encrypt', label: '本地加密批次信息' },
  { key: 'images', label: '上传质检/仓储附件' },
  { key: 'ipfs', label: '写入 IPFS' },
  { key: 'chain', label: '批次哈希上链' },
];

function StatusBadge({ status }) {
  const map = {
    authorized: { dot: 'bg-field-500', text: '已授权', cls: 'bg-field-50 text-field-700' },
    pending: { dot: 'bg-slate-400', text: '待申请', cls: 'bg-slate-100 text-slate-600' },
    expired: { dot: 'bg-wheat-500', text: '已过期', cls: 'bg-wheat-50 text-wheat-700' },
  };
  const cfg = map[status] || map.pending;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${cfg.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.text}
    </span>
  );
}

function DoctorDashboard({ account, provider, signer, onLogout }) {
  const { addToast } = useToast();
  const [isRegistered, setIsRegistered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNav] = useState('upload');
  const [growerAddress, setGrowerAddress] = useState('');
  const [form, setForm] = useState({
    batchName: '',
    variety: '',
    origin: '',
    stage: '',
    qualityNotes: '',
  });
  const [uploadStep, setUploadStep] = useState(null);
  const [uploadDone, setUploadDone] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [searchGrower, setSearchGrower] = useState('');
  const [records, setRecords] = useState([]);
  const [searching, setSearching] = useState(false);
  const [drawerRecord, setDrawerRecord] = useState(null);
  const [recordAccess, setRecordAccess] = useState({});
  const [viewRecord, setViewRecord] = useState(null);
  const [requesting, setRequesting] = useState({});

  useEffect(() => {
    const checkReg = async () => {
      try {
        setIsRegistered(await isRegisteredDoctor(provider, account));
      } catch {
      } finally {
        setLoading(false);
      }
    };
    checkReg();
  }, [account, provider]);

  const handleRegister = async () => {
    try {
      setLoading(true);
      await registerAsDoctor(signer);
      setIsRegistered(true);
      await dbSaveUser(account, 'doctor', '加工方', '加工企业');
      addToast({ type: 'success', message: '加工方链上注册成功。' });
    } catch (error) {
      addToast({ type: 'error', message: `注册失败: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter((file) => file.size <= 10 * 1024 * 1024);
    if (valid.length < files.length) {
      addToast({ type: 'warning', message: '超过 10MB 的附件已自动忽略。' });
    }
    setAttachments((prev) => [...prev, ...valid]);
    e.target.value = '';
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!growerAddress || !form.batchName || !form.variety) {
      addToast({ type: 'warning', message: '请至少填写种植户地址、批次名称和品种。' });
      return;
    }

    setUploadDone([]);
    try {
      setUploadStep('encrypt');
      const aesKey = await generateAESKey();
      const encrypted = await encryptData(form, aesKey);
      const exportedKey = await exportKey(aesKey);
      setUploadDone(['encrypt']);

      let fileCids = [];
      if (attachments.length > 0) {
        setUploadStep('images');
        const result = await uploadFilesToIPFS(attachments, account, 'wheat-attachment');
        fileCids = result.files.map((file) => ({
          name: file.originalName,
          cid: file.ipfsHash,
          type: file.mimeType,
          size: file.size,
        }));
      }
      setUploadDone((prev) => [...new Set([...prev, 'images'])]);

      setUploadStep('ipfs');
      const ipfsResult = await uploadJSONToIPFS(
        {
          encryptedData: encrypted,
          encryptedKey: exportedKey,
          attachments: fileCids,
          timestamp: Date.now(),
        },
        {
          name: `wheat-batch-${Date.now()}`,
          keyvalues: { grower: growerAddress, processor: account },
        }
      );
      setUploadDone((prev) => [...new Set([...prev, 'ipfs'])]);

      setUploadStep('chain');
      const dataHash = await hashData(form);
      const recordId = await addTraceRecord(signer, growerAddress, ipfsResult.ipfsHash, dataHash, 0);
      setUploadDone((prev) => [...new Set([...prev, 'chain'])]);

      await dbSaveRecord({
        record_id: Number(recordId),
        patient: growerAddress,
        uploader: account,
        ipfs_cid: ipfsResult.ipfsHash,
        data_hash: dataHash,
        parent_id: 0,
        chain_timestamp: Math.floor(Date.now() / 1000),
      });

      addToast({ type: 'success', message: `批次已上链，记录 ID: ${recordId}` });
      setGrowerAddress('');
      setForm({ batchName: '', variety: '', origin: '', stage: '', qualityNotes: '' });
      setAttachments([]);
    } catch (error) {
      addToast({ type: 'error', message: `上传失败: ${error.message}` });
    } finally {
      setUploadStep(null);
    }
  };

  const handleSearch = useCallback(async () => {
    if (!searchGrower.trim()) {
      addToast({ type: 'warning', message: '请输入种植户钱包地址。' });
      return;
    }

    setSearching(true);
    setRecords([]);
    setRecordAccess({});
    try {
      const ids = await getPatientRecords(provider, searchGrower);
      const details = await Promise.all(
        ids.map(async (id) => {
          const detail = await getRecordDetails(provider, id);
          return {
            id: Number(id),
            ...detail,
            timestamp: new Date(Number(detail.timestamp) * 1000).toLocaleString('zh-CN'),
          };
        })
      );
      const validRecords = details.filter((record) => record.isValid);
      setRecords(validRecords);

      const nextStatus = {};
      await Promise.all(validRecords.map(async (record) => {
        const { hasAccess } = await hasAccessView(provider, searchGrower, record.id, account);
        nextStatus[record.id] = hasAccess ? 'authorized' : 'pending';
      }));
      setRecordAccess(nextStatus);
    } catch (error) {
      addToast({ type: 'error', message: `查询失败: ${error.message}` });
    } finally {
      setSearching(false);
    }
  }, [searchGrower, provider, account, addToast]);

  const handleRequestAccess = async (recordId) => {
    setRequesting((prev) => ({ ...prev, [recordId]: true }));
    try {
      await requestRecordAccess(signer, recordId);
      await dbSaveAccessLog({ action: 'request', record_id: recordId, patient: searchGrower, doctor: account });
      addToast({ type: 'success', message: '访问申请已提交，等待种植户授权。' });
    } catch (error) {
      addToast({ type: 'error', message: `申请失败: ${error.message}` });
    } finally {
      setRequesting((prev) => ({ ...prev, [recordId]: false }));
    }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-50"><div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-field-600" /></div>;
  }

  if (!isRegistered) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-field-100">
            <Factory className="h-8 w-8 text-field-700" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">加工方注册</h2>
          <p className="mt-2 text-slate-500">注册后即可上传小麦批次、查看已授权记录并申请访问。</p>
          <button onClick={handleRegister} className="mt-6 w-full rounded-xl bg-field-600 py-3 font-medium text-white transition hover:bg-field-700">立即注册</button>
          <button onClick={onLogout} className="mt-3 w-full py-2 text-sm text-slate-500 transition hover:text-slate-800">返回登录</button>
        </div>
      </div>
    );
  }

  const navItems = [
    { key: 'upload', icon: Upload, label: '上传批次' },
    { key: 'records', icon: Search, label: '查询种植户批次' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
          <Wheat className="h-6 w-6 text-field-700" />
          <span className="font-bold text-slate-900">加工方控制台</span>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setActiveNav(key)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${activeNav === key ? 'bg-field-50 text-field-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
        <div className="border-t border-slate-200 px-4 py-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-field-100">
              <ShieldCheck className="h-4 w-4 text-field-700" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900">已认证加工方</p>
              <p className="truncate font-mono text-xs text-slate-400">{account.slice(0, 10)}...</p>
            </div>
          </div>
          <button onClick={onLogout} className="flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-800"><LogOut className="h-4 w-4" />退出登录</button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-5xl p-6">
          {activeNav === 'upload' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">上传小麦批次</h1>
                <p className="mt-1 text-sm text-slate-500">批次信息会在本地加密后写入 IPFS，并把哈希锚定到区块链。</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <form onSubmit={handleUpload} className="space-y-5">
                  <input value={growerAddress} onChange={(e) => setGrowerAddress(e.target.value)} placeholder="种植户钱包地址 0x..." required className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-mono focus:border-transparent focus:ring-2 focus:ring-field-500" />
                  <div className="grid gap-5 md:grid-cols-2">
                    <input value={form.batchName} onChange={(e) => setForm({ ...form, batchName: e.target.value })} placeholder="批次名称" required className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-field-500" />
                    <input value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} placeholder="品种" required className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-field-500" />
                  </div>
                  <div className="grid gap-5 md:grid-cols-2">
                    <input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} placeholder="产地 / 地块" className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-field-500" />
                    <input value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} placeholder="流转阶段" className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-field-500" />
                  </div>
                  <textarea value={form.qualityNotes} onChange={(e) => setForm({ ...form, qualityNotes: e.target.value })} rows={5} placeholder="质检、仓储、物流备注" className="w-full resize-none rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-field-500" />

                  <div className="rounded-xl border-2 border-dashed border-slate-300 p-4 transition hover:border-field-400">
                    <input type="file" id="file-upload" multiple accept="image/*,.pdf,.xls,.xlsx,.doc,.docx" className="hidden" onChange={handleFileSelect} />
                    <label htmlFor="file-upload" className="flex cursor-pointer flex-col items-center gap-2">
                      <ImagePlus className="h-8 w-8 text-slate-400" />
                      <span className="text-sm text-slate-500">点击上传检测单、仓储单、物流附件，单文件不超过 10MB</span>
                    </label>
                  </div>

                  {attachments.length > 0 && <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">{attachments.map((file, index) => <div key={`${file.name}-${index}`} className="relative overflow-hidden rounded-lg border border-slate-200 group"><div className="flex h-24 w-full items-center justify-center bg-slate-100">{file.type.startsWith('image/') ? <img src={URL.createObjectURL(file)} alt={file.name} className="h-24 w-full object-cover" /> : <FileText className="h-8 w-8 text-slate-400" />}</div><div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100"><button type="button" onClick={() => removeAttachment(index)} className="rounded-full bg-white p-1.5"><Trash2 className="h-4 w-4 text-rose-500" /></button></div><p className="truncate px-2 py-1 text-xs text-slate-500">{file.name}</p></div>)}</div>}

                  {uploadStep && <div className="rounded-xl border border-field-200 bg-field-50 p-4">{UPLOAD_STEPS.map((step) => <div key={step.key} className="mb-2 flex items-center gap-2 text-sm last:mb-0">{uploadDone.includes(step.key) ? <CheckCircle className="h-4 w-4 text-field-600" /> : uploadStep === step.key ? <Loader className="h-4 w-4 animate-spin text-field-600" /> : <div className="h-4 w-4 rounded-full border-2 border-slate-300" />}<span className={uploadDone.includes(step.key) ? 'font-medium text-field-700' : 'text-slate-500'}>{step.label}</span></div>)}</div>}

                  <button type="submit" disabled={!!uploadStep} className="flex w-full items-center justify-center gap-2 rounded-xl bg-field-600 py-3 font-medium text-white transition hover:bg-field-700 disabled:bg-slate-300">
                    {uploadStep ? <><Loader className="h-4 w-4 animate-spin" />处理中...</> : <><Upload className="h-4 w-4" />加密并上传批次</>}
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeNav === 'records' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">查询种植户批次</h1>
                <p className="mt-1 text-sm text-slate-500">输入种植户地址，查看其可追溯的小麦批次并发起访问申请。</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex gap-3">
                  <input value={searchGrower} onChange={(e) => setSearchGrower(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} placeholder="输入种植户钱包地址 0x..." className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-mono focus:border-transparent focus:ring-2 focus:ring-field-500" />
                  <button onClick={handleSearch} disabled={searching} className="flex items-center gap-2 rounded-xl bg-field-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-field-700 disabled:bg-slate-300">{searching ? <Loader className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}{searching ? '查询中' : '查询'}</button>
                </div>
              </div>

              {records.length > 0 && <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><h2 className="font-semibold text-slate-900">批次列表</h2><span className="text-xs text-slate-400">{records.length} 条记录</span></div><div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b border-slate-100"><th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">记录 ID</th><th className="hidden px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 md:table-cell">上链时间</th><th className="hidden px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 lg:table-cell">IPFS CID</th><th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">授权状态</th><th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-slate-500">操作</th></tr></thead><tbody className="divide-y divide-slate-100">{records.map((record) => { const status = recordAccess[record.id] || 'pending'; return <tr key={record.id} className="transition hover:bg-slate-50"><td className="px-6 py-4"><button onClick={() => setDrawerRecord(record)} className="flex items-center gap-1 text-sm font-medium text-field-700">#{record.id}<ChevronRight className="h-3.5 w-3.5" /></button></td><td className="hidden px-6 py-4 text-sm text-slate-500 md:table-cell">{record.timestamp}</td><td className="hidden px-6 py-4 lg:table-cell"><HashDisplay value={record.ipfsCid} type="cid" /></td><td className="px-6 py-4"><StatusBadge status={status} /></td><td className="px-6 py-4 text-right">{status === 'authorized' ? <button onClick={() => setViewRecord(record)} className="inline-flex items-center gap-1 rounded-lg bg-field-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-field-700"><Eye className="h-3.5 w-3.5" />查看</button> : <button onClick={() => handleRequestAccess(record.id)} disabled={requesting[record.id]} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-50">{requesting[record.id] ? <Loader className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}申请访问</button>}</td></tr>; })}</tbody></table></div></div>}
            </div>
          )}
        </div>
      </main>

      {drawerRecord && (
        <>
          <div className="fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-sm" onClick={() => setDrawerRecord(null)} />
          <div className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div><h3 className="font-bold text-slate-900">批次详情</h3><p className="mt-0.5 text-xs text-slate-500">记录 #{drawerRecord.id}</p></div>
              <button onClick={() => setDrawerRecord(null)} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-6">
              {[
                { label: '记录 ID', value: `#${drawerRecord.id}` },
                { label: '种植户地址', render: () => <HashDisplay value={drawerRecord.patient} type="address" /> },
                { label: '上传方地址', render: () => <HashDisplay value={drawerRecord.uploader} type="address" /> },
                { label: 'IPFS CID', render: () => <HashDisplay value={drawerRecord.ipfsCid} type="cid" /> },
                { label: '上链时间', value: drawerRecord.timestamp },
                { label: '授权状态', render: () => <StatusBadge status={recordAccess[drawerRecord.id] || 'pending'} /> },
              ].map(({ label, value, render }) => <div key={label} className="flex items-start justify-between gap-4 border-b border-slate-100 py-2 last:border-0"><dt className="mt-0.5 text-xs font-medium text-slate-500">{label}</dt><dd className="text-right text-sm font-medium text-slate-900">{render ? render() : value}</dd></div>)}
            </div>
            <div className="space-y-2 border-t border-slate-200 px-6 py-4">
              {recordAccess[drawerRecord.id] === 'authorized' ? <button onClick={() => { setViewRecord(drawerRecord); setDrawerRecord(null); }} className="flex w-full items-center justify-center gap-2 rounded-lg bg-field-600 py-2.5 text-sm font-medium text-white transition hover:bg-field-700"><Eye className="h-4 w-4" />解密查看批次内容</button> : <button onClick={() => handleRequestAccess(drawerRecord.id)} disabled={requesting[drawerRecord.id]} className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-50">{requesting[drawerRecord.id] ? <Loader className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}向种植户申请授权</button>}
              <button onClick={() => setDrawerRecord(null)} className="w-full py-1.5 text-sm text-slate-400 transition hover:text-slate-600">关闭</button>
            </div>
          </div>
        </>
      )}

      {viewRecord && <RecordDetailModal record={viewRecord} onClose={() => setViewRecord(null)} />}
    </div>
  );
}

export default DoctorDashboard;
