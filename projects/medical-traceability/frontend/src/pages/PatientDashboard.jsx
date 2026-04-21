import { useState, useEffect, useCallback } from 'react';
import { Shield, FileText, LogOut, CheckCircle, Clock, UserCheck, Eye, RefreshCw, Bot } from 'lucide-react';
import {
  registerAsPatient, isRegisteredPatient, getPatientRecords, getRecordDetails,
  grantRecordAccess, revokeRecordAccess,
  getAccessRequestEvents, getPermissionDetail, getAccessRevokedEvents, getAccessGrantedEvents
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
  if (h >= 24) return { label: `剩余 ${Math.floor(h / 24)} 天`, expired: false };
  return {
    label: `剩余 ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`,
    expired: false,
  };
};

function Countdown({ expiryTime }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const { label, expired } = formatCountdown(expiryTime);
  return (
    <span className={`font-mono text-xs font-medium ${expired ? 'text-rose-600' : 'text-emerald-600'}`}>
      {label}
    </span>
  );
}

function PatientDashboard({ account, provider, signer, onLogout }) {
  const { addToast } = useToast();

  const [isRegistered, setIsRegistered]   = useState(false);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [records, setRecords]             = useState([]);
  const [permissions, setPermissions]     = useState([]);
  const [requests, setRequests]           = useState([]);
  const [viewRecord, setViewRecord]       = useState(null);
  const [grantTarget, setGrantTarget]     = useState(null);
  const [doctorAddr, setDoctorAddr]       = useState('');
  const [duration, setDuration]           = useState('86400');
  const [purpose, setPurpose]             = useState('');
  const [granting, setGranting]           = useState(false);
  const [showAI, setShowAI]               = useState(false);

  useEffect(() => { checkRegistration(); }, [account, provider]);
  useEffect(() => { if (isRegistered) loadAll(); }, [isRegistered]);

  const checkRegistration = async () => {
    try {
      const reg = await isRegisteredPatient(provider, account);
      setIsRegistered(reg);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleRegister = async () => {
    try {
      setLoading(true);
      await registerAsPatient(signer);
      setIsRegistered(true);
      dbSaveUser(account, 'patient');
      addToast({ type: 'success', message: '患者注册成功！' });
    } catch (e) {
      addToast({ type: 'error', message: '注册失败: ' + e.message });
    } finally { setLoading(false); }
  };

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const ids = await getPatientRecords(provider, account);
      const details = await Promise.all(
        ids.map(async id => {
          const d = await getRecordDetails(provider, id);
          return { id: Number(id), ...d, timestamp: new Date(Number(d.timestamp) * 1000).toLocaleString('zh-CN') };
        })
      );
      const valid = details.filter(r => r.isValid);
      setRecords(valid);

      // 获取访问请求事件
      const reqs = await getAccessRequestEvents(provider, ids.map(Number));
      const revoked = await getAccessRevokedEvents(provider, account);
      const granted = await getAccessGrantedEvents(provider, account);

      // 对每个请求，直接读取链上权限状态（实时准确，不依赖事件索引）
      const permChecks = await Promise.all(
        reqs.map(async r => {
          const perm = await getPermissionDetail(provider, account, r.doctor, r.recordId);
          return { ...r, perm };
        })
      );

      const now = Date.now() / 1000;
      const activePerms = [];
      const pendingReqs = [];
      const latestRevokedMap = new Map();
      const latestGrantedMap = new Map();

      const getEventOrder = (event) =>
        `${String(event.blockNumber).padStart(20, '0')}-${String(event.logIndex).padStart(10, '0')}`;

      for (const event of revoked) {
        const key = `${event.recordId}-${event.doctor.toLowerCase()}`;
        const prev = latestRevokedMap.get(key);
        if (!prev || getEventOrder(event) > getEventOrder(prev)) {
          latestRevokedMap.set(key, event);
        }
      }

      for (const event of granted) {
        const key = `${event.recordId}-${event.doctor.toLowerCase()}`;
        const prev = latestGrantedMap.get(key);
        if (!prev || getEventOrder(event) > getEventOrder(prev)) {
          latestGrantedMap.set(key, event);
        }
      }

      for (const r of permChecks) {
        const key = `${r.recordId}-${r.doctor.toLowerCase()}`;
        const latestRevoked = latestRevokedMap.get(key);
        const latestGranted = latestGrantedMap.get(key);
        const requestIsResolved =
          (latestRevoked && getEventOrder(latestRevoked) > getEventOrder(r)) ||
          (latestGranted && getEventOrder(latestGranted) > getEventOrder(r));

        if (r.perm.isAllowed && r.perm.expiryTime > now) {
          // 医生已有活跃权限 → 显示在活跃授权中
          activePerms.push({
            recordId: r.recordId,
            patient: account,
            doctor: r.doctor,
            expiryTime: r.perm.expiryTime,
          });
        } else if ((!r.perm.isAllowed || r.perm.expiryTime === 0) && !requestIsResolved) {
          // 未授权或已撤销 → 显示在待处理中
          pendingReqs.push(r);
        }
        // expiryTime > 0 但已过期的 → 不显示
      }

      // 去重（同一医生+记录可能有多个请求事件）
      const permMap = new Map();
      for (const p of activePerms) permMap.set(`${p.recordId}-${p.doctor.toLowerCase()}`, p);
      setPermissions([...permMap.values()]);

      const reqMap = new Map();
      for (const r of pendingReqs) reqMap.set(`${r.recordId}-${r.doctor.toLowerCase()}`, r);
      setRequests([...reqMap.values()]);
    } catch (e) {
      addToast({ type: 'error', message: '数据加载失败: ' + e.message });
    } finally { setRefreshing(false); }
  }, [provider, account]);

  const handleGrant = async (e) => {
    e.preventDefault();
    if (!grantTarget || !doctorAddr || !purpose) {
      addToast({ type: 'warning', message: '请填写所有必要信息' }); return;
    }
    setGranting(true);
    try {
      await grantRecordAccess(signer, doctorAddr, grantTarget.id, parseInt(duration), purpose);
      dbSaveAccessLog({ action: 'grant', record_id: grantTarget.id, patient: account, doctor: doctorAddr, duration: parseInt(duration), purpose });
      addToast({ type: 'success', message: `已授权医生访问记录 #${grantTarget.id}` });

      // 乐观更新：立即更新本地状态
      const dur = parseInt(duration);
      const newPerm = {
        recordId: grantTarget.id,
        patient: account,
        doctor: doctorAddr,
        expiryTime: Math.floor(Date.now() / 1000) + dur,
      };
      setPermissions(prev => [...prev, newPerm]);
      setRequests(prev => prev.filter(
        r => !(r.recordId === grantTarget.id && r.doctor.toLowerCase() === doctorAddr.toLowerCase())
      ));

      setGrantTarget(null); setDoctorAddr(''); setPurpose('');
    } catch (e) {
      addToast({ type: 'error', message: '授权失败: ' + e.message });
    } finally { setGranting(false); }
  };

  const handleRevoke = async (recordId, doctor) => {
    try {
      await revokeRecordAccess(signer, doctor, recordId);
      dbSaveAccessLog({ action: 'revoke', record_id: recordId, patient: account, doctor });
      addToast({ type: 'success', message: '授权已撤销' });

      // 乐观更新：立即从活跃授权中移除
      setPermissions(prev => prev.filter(
        p => !(p.recordId === recordId && p.doctor.toLowerCase() === doctor.toLowerCase())
      ));
    } catch (e) {
      addToast({ type: 'error', message: '撤销失败: ' + e.message });
    }
  };

  // permissions 已在 loadAll 中过滤，直接使用
  const activePerms = permissions;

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
          <Shield className="w-8 h-8 text-medical-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">患者注册</h2>
        <p className="text-slate-500 mb-6">注册后即可管理您的病历和授权</p>
        <button onClick={handleRegister}
          className="w-full bg-medical-500 hover:bg-medical-600 text-white font-medium py-3 rounded-lg transition-colors">
          立即注册
        </button>
        <button onClick={onLogout} className="w-full mt-3 text-slate-500 hover:text-slate-800 text-sm py-2 transition-colors">
          返回登录
        </button>
      </div>
    </div>
  );

  if (showAI) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AIConsultation onBack={() => setShowAI(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-7 h-7 text-medical-500" />
            <span className="text-xl font-bold text-slate-900">患者控制台</span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setShowAI(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm font-medium rounded-lg hover:from-violet-600 hover:to-purple-700 transition-all shadow-sm">
              <Bot className="w-4 h-4" /> AI 问诊
            </button>
            <HashDisplay value={account} type="address" />
            <button onClick={() => loadAll()} disabled={refreshing}
              className="p-2 text-slate-500 hover:text-medical-600 hover:bg-medical-50 rounded-lg transition-colors"
              title="刷新">
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={onLogout}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* ─── Stats ─── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 tracking-wide">保护中病历</p>
                <p className="text-4xl font-bold text-slate-900 mt-1">{records.length}</p>
              </div>
              <div className="w-12 h-12 bg-medical-50 rounded-full flex items-center justify-center">
                <FileText className="w-6 h-6 text-medical-500" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 tracking-wide">活跃授权</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-4xl font-bold text-emerald-600">{activePerms.length}</p>
                  {activePerms.length > 0 && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative rounded-full h-2.5 w-2.5 bg-emerald-500" />
                    </span>
                  )}
                </div>
              </div>
              <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center">
                <UserCheck className="w-6 h-6 text-emerald-500" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 tracking-wide">待处理申请</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-4xl font-bold text-slate-900">{requests.length}</p>
                  {requests.length > 0 && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute h-full w-full rounded-full bg-rose-400 opacity-75" />
                      <span className="relative rounded-full h-2.5 w-2.5 bg-rose-500" />
                    </span>
                  )}
                </div>
              </div>
              <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-rose-500" />
              </div>
            </div>
          </div>
        </div>

        {/* ─── Pending Access Requests ─── */}
        {requests.length > 0 && (
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">待处理的访问申请</h2>
              <span className="text-xs bg-rose-100 text-rose-700 font-medium px-2 py-1 rounded-full">
                {requests.length} 条待处理
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {requests.map((req) => {
                const rec = records.find(r => r.id === req.recordId);
                return (
                  <div key={req.requestId} className="px-6 py-4">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <UserCheck className="w-5 h-5 text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <HashDisplay value={req.doctor} type="address" />
                          <span className="text-slate-500 text-sm">申请查看</span>
                          <span className="font-medium text-slate-900 text-sm">记录 #{req.recordId}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {new Date(req.timestamp * 1000).toLocaleString('zh-CN')}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setGrantTarget(rec || { id: req.recordId });
                          setDoctorAddr(req.doctor);
                        }}
                        className="flex-shrink-0 px-4 py-2 bg-medical-500 hover:bg-medical-600 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        同意授权
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ─── Active Permissions ─── */}
        {activePerms.length > 0 && (
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">活跃授权</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {activePerms.map((p, i) => (
                <div key={i} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="relative flex h-2 w-2 flex-shrink-0">
                      <span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <HashDisplay value={p.doctor} type="address" />
                        <span className="text-xs text-slate-500">记录 #{p.recordId}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <Countdown expiryTime={p.expiryTime} />
                    <button
                      onClick={() => handleRevoke(p.recordId, p.doctor)}
                      className="text-xs text-rose-600 hover:text-rose-800 font-medium transition-colors"
                    >
                      撤销
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─── My Records ─── */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">我的病历</h2>
            <span className="text-xs text-slate-400">{records.length} 条记录</span>
          </div>

          {records.length === 0 ? (
            <div className="text-center py-16">
              <FileText className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">暂无病历记录</p>
              <p className="text-slate-300 text-xs mt-1">等待医生上传病历后将在此显示</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {records.map((r) => (
                <div key={r.id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors group">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 bg-medical-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-medical-500" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900 text-sm">记录 #{r.id}</span>
                        <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-xs rounded">有效</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="text-xs text-slate-400">{r.timestamp}</span>
                        <HashDisplay value={r.ipfsCid} type="cid" />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => setViewRecord(r)}
                      className="px-3 py-1.5 bg-medical-500 hover:bg-medical-600 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> 查看
                    </button>
                    <button onClick={() => setGrantTarget(r)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors">
                      授权
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* ─── Grant Access Modal ─── */}
      {grantTarget && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-1">授权访问</h3>
            <p className="text-sm text-slate-500 mb-5">记录 #{grantTarget.id}</p>
            <form onSubmit={handleGrant} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-600 uppercase tracking-wider block mb-1.5">医生地址</label>
                <input value={doctorAddr} onChange={e => setDoctorAddr(e.target.value)}
                  placeholder="0x..." required
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-medical-500 focus:border-transparent font-mono" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 uppercase tracking-wider block mb-1.5">授权时长</label>
                <select value={duration} onChange={e => setDuration(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-medical-500 focus:border-transparent">
                  <option value="3600">1 小时</option>
                  <option value="86400">1 天</option>
                  <option value="604800">7 天</option>
                  <option value="2592000">30 天</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 uppercase tracking-wider block mb-1.5">授权目的</label>
                <input value={purpose} onChange={e => setPurpose(e.target.value)}
                  placeholder="例如：复诊、会诊" required
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-medical-500 focus:border-transparent" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={granting}
                  className="flex-1 bg-medical-500 hover:bg-medical-600 disabled:bg-slate-300 text-white font-medium py-2.5 rounded-lg transition-colors text-sm">
                  {granting ? '提交中...' : '确认授权'}
                </button>
                <button type="button" onClick={() => { setGrantTarget(null); setDoctorAddr(''); setPurpose(''); }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2.5 rounded-lg transition-colors text-sm">
                  取消
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Record Detail Modal ─── */}
      {viewRecord && (
        <RecordDetailModal record={viewRecord} onClose={() => setViewRecord(null)} />
      )}
    </div>
  );
}

export default PatientDashboard;
