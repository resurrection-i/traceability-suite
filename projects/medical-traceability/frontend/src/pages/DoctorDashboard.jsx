import { useState, useEffect, useCallback } from 'react';
import {
  Activity, Upload, Search, LogOut, Users, CheckCircle,
  ChevronRight, X, Loader, Eye,
  FileText, Send, ImagePlus, Trash2
} from 'lucide-react';
import {
  isRegisteredDoctor, addMedicalRecord,
  requestRecordAccess, hasAccessView, getRecordDetails, getPatientRecords, getDoctorInfo
} from '../utils/contract';
import { generateAESKey, encryptData, exportKey, hashData } from '../utils/crypto';
import { uploadJSONToIPFS, uploadFilesToIPFS, dbSaveUser, dbSaveRecord, dbSaveAccessLog } from '../utils/api';
import { useToast } from '../components/Toast';
import HashDisplay from '../components/HashDisplay';
import RecordDetailModal from '../components/RecordDetailModal';

const UPLOAD_STEPS = [
  { key: 'encrypt', label: '本地加密数据' },
  { key: 'images',  label: '上传附件图片' },
  { key: 'ipfs',    label: '上传至 IPFS' },
  { key: 'chain',   label: '区块链存证' },
];

function StatusBadge({ status }) {
  const map = {
    authorized: { dot: 'bg-emerald-500', text: '可访问',  cls: 'bg-emerald-50 text-emerald-700' },
    pending:    { dot: 'bg-slate-400',   text: '需申请',  cls: 'bg-slate-100  text-slate-600'  },
    expired:    { dot: 'bg-amber-500',   text: '已过期',  cls: 'bg-amber-50   text-amber-700'  },
  };
  const cfg = map[status] || map.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.text}
    </span>
  );
}

function DoctorDashboard({ account, provider, signer, onLogout }) {
  const { addToast } = useToast();
  const [isRegistered, setIsRegistered]   = useState(false);
  const [loading, setLoading]             = useState(true);
  const [activeNav, setActiveNav]         = useState('upload');
  const [doctorProfile, setDoctorProfile] = useState({
    name: '',
    department: '',
    isActive: false,
    addedAt: 0,
  });

  const [patientAddress, setPatientAddress] = useState('');
  const [form, setForm] = useState({ diagnosis: '', treatment: '', medications: '', notes: '' });
  const [uploadStep, setUploadStep]       = useState(null);
  const [uploadDone, setUploadDone]       = useState([]);

  const [attachments, setAttachments]     = useState([]);
  const [searchPatient, setSearchPatient] = useState('');
  const [patientRecords, setPatientRecords] = useState([]);
  const [searching, setSearching]         = useState(false);
  const [drawerRecord, setDrawerRecord]   = useState(null);
  const [recordAccess, setRecordAccess]   = useState({});
  const [viewRecord, setViewRecord]       = useState(null);
  const [requesting, setRequesting]       = useState({});

  useEffect(() => { checkReg(); }, [account, provider]);

  const checkReg = async () => {
    try {
      const info = await getDoctorInfo(provider, account);
      const registered = await isRegisteredDoctor(provider, account);
      setIsRegistered(registered);
      setDoctorProfile({
        name: info?.name || '',
        department: info?.department || '',
        isActive: !!info?.isActive,
        addedAt: Number(info?.addedAt || 0),
      });
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const handleRefreshWhitelistStatus = async () => {
    try {
      setLoading(true);
      await checkReg();
      const registered = await isRegisteredDoctor(provider, account);
      const info = await getDoctorInfo(provider, account);
      if (registered) {
        addToast({ type: 'success', message: '已录入白名单，可上传病历与申请访问。' });
      } else if (info?.name || info?.department) {
        addToast({ type: 'warning', message: '该医生资格已被停用，暂时无法继续上链，请联系管理员。' });
      } else {
        addToast({ type: 'warning', message: '当前地址未被录入医生白名单，请联系管理员处理。' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter(f => f.size <= 10 * 1024 * 1024);
    if (valid.length < files.length) addToast({ type: 'warning', message: '部分文件超过10MB已跳过' });
    setAttachments(prev => [...prev, ...valid]);
    e.target.value = '';
  };

  const removeAttachment = (idx) => setAttachments(prev => prev.filter((_, i) => i !== idx));

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!patientAddress || !form.diagnosis) {
      addToast({ type: 'warning', message: '请填写患者地址和诊断结果' }); return;
    }
    setUploadDone([]);
    try {
      setUploadStep('encrypt');
      const aesKey = await generateAESKey();
      const encrypted = await encryptData(form, aesKey);
      const exportedKey = await exportKey(aesKey);
      setUploadDone(['encrypt']);

      // 上传附件图片
      let imagesCids = [];
      if (attachments.length > 0) {
        setUploadStep('images');
        const imgResult = await uploadFilesToIPFS(attachments, account, 'medical-image');
        imagesCids = imgResult.files.map(f => ({ name: f.originalName, cid: f.ipfsHash, type: f.mimeType, size: f.size }));
      }
      setUploadDone(prev => [...prev, 'images']);

      setUploadStep('ipfs');
      const ipfsResult = await uploadJSONToIPFS(
        { encryptedData: encrypted, encryptedKey: exportedKey, attachments: imagesCids, timestamp: Date.now() },
        { name: `medical-record-${Date.now()}`, keyvalues: { patient: patientAddress, doctor: account } }
      );
      setUploadDone(prev => [...prev, 'ipfs']);

      setUploadStep('chain');
      const dataHash = await hashData(form);
      const recordId = await addMedicalRecord(signer, patientAddress, ipfsResult.ipfsHash, dataHash, 0);
      setUploadDone(prev => [...prev, 'chain']);

      dbSaveRecord({
        record_id: Number(recordId),
        patient: patientAddress,
        uploader: account,
        ipfs_cid: ipfsResult.ipfsHash,
        data_hash: dataHash,
        parent_id: 0,
        chain_timestamp: Math.floor(Date.now() / 1000),
      });
      addToast({ type: 'success', message: `病历已上链！记录 ID: ${recordId}` });
      setForm({ diagnosis: '', treatment: '', medications: '', notes: '' });
      setPatientAddress('');
      setAttachments([]);
    } catch (e) {
      addToast({ type: 'error', message: '上传失败: ' + e.message });
    } finally { setUploadStep(null); }
  };

  const handleSearch = useCallback(async () => {
    if (!searchPatient.trim()) { addToast({ type: 'warning', message: '请输入患者地址' }); return; }
    setSearching(true);
    setPatientRecords([]);
    setRecordAccess({});
    try {
      const ids = await getPatientRecords(provider, searchPatient);
      const details = await Promise.all(
        ids.map(async id => {
          const d = await getRecordDetails(provider, id);
          return { id: Number(id), ...d, timestamp: new Date(Number(d.timestamp) * 1000).toLocaleString('zh-CN') };
        })
      );
      const valid = details.filter(r => r.isValid);
      setPatientRecords(valid);

      const accessMap = {};
      await Promise.all(valid.map(async r => {
        const { hasAccess, ipfsCid } = await hasAccessView(provider, searchPatient, r.id, account);
        accessMap[r.id] = hasAccess ? 'authorized' : 'pending';
      }));
      setRecordAccess(accessMap);
    } catch (e) {
      addToast({ type: 'error', message: '查询失败: ' + e.message });
    } finally { setSearching(false); }
  }, [searchPatient, provider, account]);

  const handleRequestAccess = async (recordId) => {
    setRequesting(prev => ({ ...prev, [recordId]: true }));
    try {
      await requestRecordAccess(signer, recordId);
      dbSaveAccessLog({ action: 'request', record_id: recordId, patient: searchPatient, doctor: account });
      addToast({ type: 'success', message: `访问申请已发送，等待患者授权` });
    } catch (e) {
      addToast({ type: 'error', message: '申请失败: ' + e.message });
    } finally { setRequesting(prev => ({ ...prev, [recordId]: false })); }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-500 mx-auto" />
        <p className="mt-4 text-slate-600">加载中...</p>
      </div>
    </div>
  );

  if (!isRegistered) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="w-16 h-16 bg-medical-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Activity className="w-8 h-8 text-medical-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">白名单校验</h2>
        <p className="text-slate-500 mb-2">
          {(doctorProfile.name || doctorProfile.department)
            ? '该医生资格已被管理员停用，当前无法继续上传病历。'
            : '当前钱包尚未被管理员录入医生白名单。'}
        </p>
        {(doctorProfile.name || doctorProfile.department) && (
          <p className="text-slate-500 text-sm mb-2">
            {doctorProfile.name || '未命名医生'} · {doctorProfile.department || '未分配科室'}
          </p>
        )}
        <p className="text-slate-400 text-sm mb-6 break-all">{account}</p>
        <button onClick={handleRefreshWhitelistStatus}
          className="w-full bg-medical-500 hover:bg-medical-600 text-white font-medium py-3 rounded-lg transition-colors">
          刷新白名单状态
        </button>
        <button onClick={onLogout} className="w-full mt-3 text-slate-500 hover:text-slate-800 text-sm py-2 transition-colors">
          返回登录
        </button>
      </div>
    </div>
  );

  const NAV = [
    { key: 'upload',  icon: Upload,  label: '上传病历' },
    { key: 'records', icon: Search,  label: '患者病历' },
    { key: 'profile', icon: Users,   label: '个人中心' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* ─── Sidebar ─── */}
      <aside className="w-60 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 hidden md:flex">
        <div className="h-16 flex items-center gap-2 px-5 border-b border-slate-200">
          <Activity className="w-6 h-6 text-medical-500" />
          <span className="font-bold text-slate-900">医生工作台</span>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setActiveNav(key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeNav === key
                  ? 'bg-medical-50 text-medical-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}>
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
        <div className="px-4 py-4 border-t border-slate-200">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-medical-100 flex items-center justify-center">
              <Users className="w-4 h-4 text-medical-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 truncate">{doctorProfile.name || '已认证医生'}</p>
              <p className="text-xs text-slate-500 truncate">{doctorProfile.department || '待同步科室'}</p>
              <p className={`text-[11px] truncate ${doctorProfile.isActive ? 'text-emerald-600' : 'text-amber-600'}`}>
                {doctorProfile.isActive ? '已录入，可上传病历' : '未录入或已停用'}
              </p>
              <p className="text-xs text-slate-400 font-mono truncate">{account.slice(0, 10)}...</p>
            </div>
          </div>
          <button onClick={onLogout}
            className="w-full flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors">
            <LogOut className="w-4 h-4" /> 退出登录
          </button>
        </div>
      </aside>

      {/* ─── Main Content ─── */}
      <main className="flex-1 overflow-auto">
        {/* Mobile header */}
        <div className="md:hidden flex items-center justify-between px-4 h-16 bg-white border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Activity className="w-6 h-6 text-medical-500" />
            <span className="font-bold text-slate-900">医生工作台</span>
          </div>
          <button onClick={onLogout} className="text-slate-500"><LogOut className="w-5 h-5" /></button>
        </div>

        <div className="p-6 max-w-5xl mx-auto">

          {/* ─── Upload Tab ─── */}
          {activeNav === 'upload' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">上传新病历</h1>
                <p className="text-slate-500 text-sm mt-1">数据将在本地加密后存储至 IPFS，哈希值上链存证</p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <form onSubmit={handleUpload} className="space-y-5">
                  <div>
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1.5">患者钱包地址 *</label>
                    <input value={patientAddress} onChange={e => setPatientAddress(e.target.value)}
                      placeholder="0x..." required
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-medical-500 focus:border-transparent" />
                  </div>
                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <label className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1.5">诊断结果 *</label>
                      <textarea value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })}
                        rows={4} required placeholder="填写诊断结果..."
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-medical-500 focus:border-transparent resize-none" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1.5">治疗方案</label>
                      <textarea value={form.treatment} onChange={e => setForm({ ...form, treatment: e.target.value })}
                        rows={4} placeholder="填写治疗方案..."
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-medical-500 focus:border-transparent resize-none" />
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <label className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1.5">用药信息</label>
                      <input value={form.medications} onChange={e => setForm({ ...form, medications: e.target.value })}
                        placeholder="药品名称、剂量..."
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-medical-500 focus:border-transparent" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1.5">备注</label>
                      <input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                        placeholder="其他注意事项..."
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-medical-500 focus:border-transparent" />
                    </div>
                  </div>

                  {/* 附件上传区域 */}
                  <div>
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-1.5">附件（化验单、X光片、CT等）</label>
                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 hover:border-medical-400 transition-colors">
                      <input type="file" id="file-upload" multiple accept="image/*,.pdf" className="hidden" onChange={handleFileSelect} />
                      <label htmlFor="file-upload" className="flex flex-col items-center gap-2 cursor-pointer">
                        <ImagePlus className="w-8 h-8 text-slate-400" />
                        <span className="text-sm text-slate-500">点击或拖拽上传图片（每张最大 10MB）</span>
                      </label>
                    </div>
                    {attachments.length > 0 && (
                      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {attachments.map((file, idx) => (
                          <div key={idx} className="relative group border border-slate-200 rounded-lg overflow-hidden">
                            {file.type.startsWith('image/') ? (
                              <img src={URL.createObjectURL(file)} alt={file.name} className="w-full h-24 object-cover" />
                            ) : (
                              <div className="w-full h-24 bg-slate-100 flex items-center justify-center">
                                <FileText className="w-8 h-8 text-slate-400" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <button type="button" onClick={() => removeAttachment(idx)} className="p-1.5 bg-white rounded-full">
                                <Trash2 className="w-4 h-4 text-rose-500" />
                              </button>
                            </div>
                            <p className="text-xs text-slate-500 truncate px-2 py-1">{file.name}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Upload progress steps */}
                  {uploadStep && (
                    <div className="bg-medical-50 border border-medical-200 rounded-lg p-4">
                      <div className="flex flex-col gap-2">
                        {UPLOAD_STEPS.map(s => (
                          <div key={s.key} className="flex items-center gap-2 text-sm">
                            {uploadDone.includes(s.key) ? (
                              <CheckCircle className="w-4 h-4 text-emerald-500" />
                            ) : uploadStep === s.key ? (
                              <Loader className="w-4 h-4 text-medical-500 animate-spin" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border-2 border-slate-300" />
                            )}
                            <span className={uploadDone.includes(s.key) ? 'text-emerald-700' : uploadStep === s.key ? 'text-medical-700 font-medium' : 'text-slate-400'}>
                              {s.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button type="submit" disabled={!!uploadStep}
                    className="w-full bg-medical-500 hover:bg-medical-600 disabled:bg-slate-300 text-white font-medium py-3 rounded-lg transition-colors flex items-center justify-center gap-2">
                    {uploadStep ? <><Loader className="w-4 h-4 animate-spin" /> 处理中...</> : <><Upload className="w-4 h-4" /> 加密并上传病历</>}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ─── Records Tab ─── */}
          {activeNav === 'records' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">患者病历查询</h1>
                <p className="text-slate-500 text-sm mt-1">输入患者钱包地址查询其病历记录</p>
              </div>

              {/* Search bar */}
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex gap-3">
                  <input value={searchPatient} onChange={e => setSearchPatient(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSearch()}
                    placeholder="输入患者钱包地址 0x..."
                    className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-medical-500 focus:border-transparent" />
                  <button onClick={handleSearch} disabled={searching}
                    className="px-5 py-2.5 bg-medical-500 hover:bg-medical-600 disabled:bg-slate-300 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2">
                    {searching ? <Loader className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    {searching ? '查询中' : '查询'}
                  </button>
                </div>
              </div>

              {/* Results table */}
              {patientRecords.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-semibold text-slate-900">病历列表</h2>
                    <span className="text-xs text-slate-400">{patientRecords.length} 条记录</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-100">
                          <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">记录ID</th>
                          <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider hidden md:table-cell">存证时间</th>
                          <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider hidden lg:table-cell">IPFS CID</th>
                          <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">授权状态</th>
                          <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {patientRecords.map(r => {
                          const status = recordAccess[r.id] || 'pending';
                          return (
                            <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                              <td className="px-6 py-4">
                                <button onClick={() => setDrawerRecord(r)}
                                  className="flex items-center gap-1 font-medium text-sm text-medical-600 hover:text-medical-800 transition-colors">
                                  #{r.id} <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-500 hidden md:table-cell">{r.timestamp}</td>
                              <td className="px-6 py-4 hidden lg:table-cell">
                                <HashDisplay value={r.ipfsCid} type="cid" />
                              </td>
                              <td className="px-6 py-4">
                                <StatusBadge status={status} />
                              </td>
                              <td className="px-6 py-4 text-right">
                                {status === 'authorized' ? (
                                  <button onClick={() => setViewRecord(r)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-medical-500 hover:bg-medical-600 text-white text-xs font-medium rounded-lg transition-colors">
                                    <Eye className="w-3.5 h-3.5" /> 查看
                                  </button>
                                ) : (
                                  <button onClick={() => handleRequestAccess(r.id)} disabled={requesting[r.id]}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors disabled:opacity-50">
                                    {requesting[r.id] ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                    申请访问
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {!searching && patientRecords.length === 0 && searchPatient && (
                <div className="bg-white rounded-xl border border-slate-200 py-16 text-center">
                  <FileText className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400 text-sm">未找到该患者的病历</p>
                  <p className="text-slate-300 text-xs mt-1">请确认患者地址是否正确</p>
                </div>
              )}
            </div>
          )}

          {activeNav === 'profile' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">个人中心</h1>
                <p className="text-slate-500 text-sm mt-1">查看管理员录入的医生资料与当前白名单状态。</p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">姓名</p>
                  <p className="text-lg font-semibold text-slate-900">{doctorProfile.name || '未录入'}</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">科室</p>
                  <p className="text-lg font-semibold text-slate-900">{doctorProfile.department || '未录入'}</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">白名单状态</p>
                  <p className={`text-lg font-semibold ${doctorProfile.isActive ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {doctorProfile.isActive
                      ? '已录入，可上传病历'
                      : ((doctorProfile.name || doctorProfile.department) ? '已被停用，无法继续上链' : '未录入白名单')}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">钱包地址</p>
                  <p className="text-sm font-mono break-all text-slate-900">{account}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="font-semibold text-slate-900">同步链上身份信息</h2>
                    <p className="text-sm text-slate-500 mt-1">如果管理员刚刚修改了你的姓名、科室或白名单状态，可以点击刷新。</p>
                  </div>
                  <button
                    onClick={handleRefreshWhitelistStatus}
                    className="px-4 py-2 bg-medical-500 hover:bg-medical-600 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    刷新信息
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ─── Record Drawer ─── */}
      {drawerRecord && (
        <>
          <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40" onClick={() => setDrawerRecord(null)} />
          <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-slate-900">病历详情</h3>
                <p className="text-xs text-slate-500 mt-0.5">记录 #{drawerRecord.id}</p>
              </div>
              <button onClick={() => setDrawerRecord(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <dl className="space-y-3">
                {[
                  { label: '记录 ID',   value: `#${drawerRecord.id}` },
                  { label: '患者地址',  render: () => <HashDisplay value={drawerRecord.patient}  type="address" /> },
                  { label: '上传医生',  render: () => <HashDisplay value={drawerRecord.uploader} type="address" /> },
                  { label: 'IPFS CID', render: () => <HashDisplay value={drawerRecord.ipfsCid}  type="cid" /> },
                  { label: '存证时间',  value: drawerRecord.timestamp },
                  { label: '授权状态',  render: () => <StatusBadge status={recordAccess[drawerRecord.id] || 'pending'} /> },
                ].map(({ label, value, render }) => (
                  <div key={label} className="flex items-start justify-between gap-4 py-2 border-b border-slate-100 last:border-0">
                    <dt className="text-xs text-slate-500 font-medium mt-0.5">{label}</dt>
                    <dd className="text-sm text-slate-900 font-medium text-right">{render ? render() : value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 space-y-2">
              {recordAccess[drawerRecord.id] === 'authorized' ? (
                <button onClick={() => { setViewRecord(drawerRecord); setDrawerRecord(null); }}
                  className="w-full flex items-center justify-center gap-2 bg-medical-500 hover:bg-medical-600 text-white font-medium py-2.5 rounded-lg transition-colors text-sm">
                  <Eye className="w-4 h-4" /> 解密查看病历内容
                </button>
              ) : (
                <button onClick={() => handleRequestAccess(drawerRecord.id)} disabled={requesting[drawerRecord.id]}
                  className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2.5 rounded-lg transition-colors text-sm disabled:opacity-50">
                  {requesting[drawerRecord.id] ? <Loader className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  向患者申请访问授权
                </button>
              )}
              <button onClick={() => setDrawerRecord(null)}
                className="w-full text-sm text-slate-400 hover:text-slate-600 py-1.5 transition-colors">
                关闭
              </button>
            </div>
          </div>
        </>
      )}

      {/* ─── Record Detail Modal (decryption) ─── */}
      {viewRecord && (
        <RecordDetailModal record={viewRecord} onClose={() => setViewRecord(null)} />
      )}
    </div>
  );
}

export default DoctorDashboard;
