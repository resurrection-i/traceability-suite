import { useState, useEffect, useCallback } from 'react';
import { Wheat, FileText, LogOut, UserCheck, Eye, RefreshCw, Bot } from 'lucide-react';
import {
  registerAsPatient, isRegisteredPatient, getPatientRecords, getRecordDetails,
  grantRecordAccess, revokeRecordAccess, getAccessRequestEvents, getPermissionDetail,
} from '../utils/contract';
import { dbSaveUser, dbSaveAccessLog } from '../utils/api';
import { useToast } from '../components/Toast';
import HashDisplay from '../components/HashDisplay';
import RecordDetailModal from '../components/RecordDetailModal';
import AIConsultation from './AIConsultation';

const formatCountdown = (expiryTime) => {
  const ms = expiryTime * 1000 - Date.now();
  if (ms <= 0) return { label: '已过期', expired: true };
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return { label: h >= 24 ? `剩余 ${Math.floor(h / 24)} 天` : `剩余 ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, expired: false };
};

function Countdown({ expiryTime }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((v) => v + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const { label, expired } = formatCountdown(expiryTime);
  return <span className={`font-mono text-xs font-medium ${expired ? 'text-rose-600' : 'text-field-700'}`}>{label}</span>;
}

function PatientDashboard({ account, provider, signer, onLogout }) {
  const { addToast } = useToast();
  const [isRegistered, setIsRegistered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [records, setRecords] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [viewRecord, setViewRecord] = useState(null);
  const [grantTarget, setGrantTarget] = useState(null);
  const [doctorAddr, setDoctorAddr] = useState('');
  const [duration, setDuration] = useState('86400');
  const [purpose, setPurpose] = useState('');
  const [granting, setGranting] = useState(false);
  const [showAI, setShowAI] = useState(false);

  useEffect(() => {
    const checkRegistration = async () => {
      try {
        setIsRegistered(await isRegisteredPatient(provider, account));
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    checkRegistration();
  }, [account, provider]);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const ids = await getPatientRecords(provider, account);
      const details = await Promise.all(ids.map(async (id) => {
        const detail = await getRecordDetails(provider, id);
        return { id: Number(id), ...detail, timestamp: new Date(Number(detail.timestamp) * 1000).toLocaleString('zh-CN') };
      }));
      const validRecords = details.filter((record) => record.isValid);
      setRecords(validRecords);

      const requestEvents = await getAccessRequestEvents(provider, ids.map(Number));
      const checked = await Promise.all(requestEvents.map(async (item) => ({ ...item, perm: await getPermissionDetail(provider, account, item.doctor, item.recordId) })));

      const now = Date.now() / 1000;
      const activePerms = [];
      const pendingReqs = [];
      checked.forEach((item) => {
        if (item.perm.isAllowed && item.perm.expiryTime > now) activePerms.push({ recordId: item.recordId, patient: account, doctor: item.doctor, expiryTime: item.perm.expiryTime });
        else if (!item.perm.isAllowed || item.perm.expiryTime === 0) pendingReqs.push(item);
      });

      setPermissions([...new Map(activePerms.map((item) => [`${item.recordId}-${item.doctor.toLowerCase()}`, item])).values()]);
      setRequests([...new Map(pendingReqs.map((item) => [`${item.recordId}-${item.doctor.toLowerCase()}`, item])).values()]);
    } catch (error) {
      addToast({ type: 'error', message: `数据加载失败: ${error.message}` });
    } finally {
      setRefreshing(false);
    }
  }, [provider, account, addToast]);

  useEffect(() => {
    if (isRegistered) loadAll();
  }, [isRegistered, loadAll]);

  const handleRegister = async () => {
    try {
      setLoading(true);
      await registerAsPatient(signer);
      setIsRegistered(true);
      await dbSaveUser(account, 'patient', '种植户', '小麦种植主体');
      addToast({ type: 'success', message: '种植户注册成功。' });
    } catch (error) {
      addToast({ type: 'error', message: `注册失败: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  const handleGrant = async (e) => {
    e.preventDefault();
    if (!grantTarget || !doctorAddr || !purpose) {
      addToast({ type: 'warning', message: '请填写完整的授权信息。' });
      return;
    }
    setGranting(true);
    try {
      await grantRecordAccess(signer, doctorAddr, grantTarget.id, parseInt(duration, 10), purpose);
      await dbSaveAccessLog({ action: 'grant', record_id: grantTarget.id, patient: account, doctor: doctorAddr, duration: parseInt(duration, 10), purpose });
      setPermissions((prev) => [...prev, { recordId: grantTarget.id, patient: account, doctor: doctorAddr, expiryTime: Math.floor(Date.now() / 1000) + parseInt(duration, 10) }]);
      setRequests((prev) => prev.filter((item) => !(item.recordId === grantTarget.id && item.doctor.toLowerCase() === doctorAddr.toLowerCase())));
      setGrantTarget(null);
      setDoctorAddr('');
      setPurpose('');
      addToast({ type: 'success', message: `已授权加工方访问记录 #${grantTarget.id}` });
    } catch (error) {
      addToast({ type: 'error', message: `授权失败: ${error.message}` });
    } finally {
      setGranting(false);
    }
  };

  const handleRevoke = async (recordId, doctor) => {
    try {
      await revokeRecordAccess(signer, doctor, recordId);
      await dbSaveAccessLog({ action: 'revoke', record_id: recordId, patient: account, doctor });
      setPermissions((prev) => prev.filter((item) => !(item.recordId === recordId && item.doctor.toLowerCase() === doctor.toLowerCase())));
      addToast({ type: 'success', message: '授权已撤销。' });
    } catch (error) {
      addToast({ type: 'error', message: `撤销失败: ${error.message}` });
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-50"><div className="h-12 w-12 animate-spin rounded-full border-b-2 border-wheat-500" /></div>;

  if (!isRegistered) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-wheat-100"><Wheat className="h-8 w-8 text-wheat-700" /></div>
          <h2 className="text-2xl font-bold text-slate-900">种植户注册</h2>
          <p className="mt-2 text-slate-500">注册后即可查看自己的小麦批次，并对加工方进行授权管理。</p>
          <button onClick={handleRegister} className="mt-6 w-full rounded-xl bg-wheat-500 py-3 font-medium text-white transition hover:bg-wheat-600">立即注册</button>
          <button onClick={onLogout} className="mt-3 w-full py-2 text-sm text-slate-500 transition hover:text-slate-800">返回登录</button>
        </div>
      </div>
    );
  }

  if (showAI) return <AIConsultation onBack={() => setShowAI(false)} />;

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2"><Wheat className="h-7 w-7 text-wheat-600" /><span className="text-xl font-bold text-slate-900">种植户控制台</span></div>
          <div className="flex items-center gap-4">
            <button onClick={() => setShowAI(true)} className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-field-500 to-wheat-500 px-3 py-1.5 text-sm font-medium text-white transition hover:from-field-600 hover:to-wheat-600"><Bot className="h-4 w-4" />AI 农情助手</button>
            <HashDisplay value={account} type="address" />
            <button onClick={loadAll} disabled={refreshing} className="rounded-lg p-2 text-slate-500 transition hover:bg-wheat-50 hover:text-wheat-700"><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /></button>
            <button onClick={onLogout} className="flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-900"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6"><p className="text-sm tracking-wide text-slate-500">我的小麦批次</p><p className="mt-1 text-4xl font-bold text-slate-900">{records.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6"><p className="text-sm tracking-wide text-slate-500">当前授权</p><p className="mt-1 text-4xl font-bold text-field-700">{permissions.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6"><p className="text-sm tracking-wide text-slate-500">待处理申请</p><p className="mt-1 text-4xl font-bold text-slate-900">{requests.length}</p></div>
        </div>

        {requests.length > 0 && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><h2 className="font-semibold text-slate-900">待处理的访问申请</h2><span className="rounded-full bg-wheat-100 px-2 py-1 text-xs font-medium text-wheat-800">{requests.length} 条</span></div><div className="divide-y divide-slate-100">{requests.map((req) => { const record = records.find((item) => item.id === req.recordId); return <div key={req.requestId} className="flex items-start gap-4 px-6 py-4"><div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-full bg-slate-200"><UserCheck className="h-5 w-5 text-slate-500" /></div><div className="flex-1"><div className="flex flex-wrap items-center gap-2"><HashDisplay value={req.doctor} type="address" /><span className="text-sm text-slate-500">申请访问记录</span><span className="text-sm font-medium text-slate-900">#{req.recordId}</span></div><p className="mt-1 text-xs text-slate-400">{new Date(req.timestamp * 1000).toLocaleString('zh-CN')}</p></div><button onClick={() => { setGrantTarget(record || { id: req.recordId }); setDoctorAddr(req.doctor); }} className="rounded-lg bg-wheat-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-wheat-600">同意授权</button></div>; })}</div></section>}

        {permissions.length > 0 && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-100 px-6 py-4"><h2 className="font-semibold text-slate-900">当前有效授权</h2></div><div className="divide-y divide-slate-100">{permissions.map((permission, index) => <div key={`${permission.recordId}-${permission.doctor}-${index}`} className="flex items-center justify-between gap-4 px-6 py-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><HashDisplay value={permission.doctor} type="address" /><span className="text-xs text-slate-500">记录 #{permission.recordId}</span></div></div><div className="flex items-center gap-4"><Countdown expiryTime={permission.expiryTime} /><button onClick={() => handleRevoke(permission.recordId, permission.doctor)} className="text-xs font-medium text-rose-600 transition hover:text-rose-800">撤销</button></div></div>)}</div></section>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><h2 className="font-semibold text-slate-900">我的批次</h2><span className="text-xs text-slate-400">{records.length} 条记录</span></div>
          {records.length === 0 ? <div className="py-16 text-center"><FileText className="mx-auto mb-3 h-12 w-12 text-slate-200" /><p className="text-sm text-slate-400">暂无批次记录</p><p className="mt-1 text-xs text-slate-300">等待加工方上传后，这里会显示链上的小麦批次。</p></div> : <div className="divide-y divide-slate-100">{records.map((record) => <div key={record.id} className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-slate-50"><div className="min-w-0"><div className="flex items-center gap-2"><span className="text-sm font-medium text-slate-900">记录 #{record.id}</span><span className="rounded bg-field-50 px-1.5 py-0.5 text-xs text-field-700">有效</span></div><div className="mt-1 flex flex-wrap items-center gap-3"><span className="text-xs text-slate-400">{record.timestamp}</span><HashDisplay value={record.ipfsCid} type="cid" /></div></div><div className="flex gap-2"><button onClick={() => setViewRecord(record)} className="flex items-center gap-1 rounded-lg bg-wheat-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-wheat-600"><Eye className="h-3.5 w-3.5" />查看</button><button onClick={() => setGrantTarget(record)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200">授权</button></div></div>)}</div>}
        </section>
      </div>

      {grantTarget && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"><div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"><h3 className="text-lg font-bold text-slate-900">授权访问</h3><p className="mb-5 mt-1 text-sm text-slate-500">记录 #{grantTarget.id}</p><form onSubmit={handleGrant} className="space-y-4"><input value={doctorAddr} onChange={(e) => setDoctorAddr(e.target.value)} placeholder="加工方地址 0x..." required className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-mono focus:border-transparent focus:ring-2 focus:ring-wheat-500" /><select value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-wheat-500"><option value="3600">1 小时</option><option value="86400">1 天</option><option value="604800">7 天</option><option value="2592000">30 天</option></select><input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="授权目的，例如批次抽检、入库审核" required className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-wheat-500" /><div className="flex gap-3 pt-2"><button type="submit" disabled={granting} className="flex-1 rounded-xl bg-wheat-500 py-2.5 text-sm font-medium text-white transition hover:bg-wheat-600 disabled:bg-slate-300">{granting ? '提交中...' : '确认授权'}</button><button type="button" onClick={() => { setGrantTarget(null); setDoctorAddr(''); setPurpose(''); }} className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200">取消</button></div></form></div></div>}

      {viewRecord && <RecordDetailModal record={viewRecord} onClose={() => setViewRecord(null)} />}
    </div>
  );
}

export default PatientDashboard;
