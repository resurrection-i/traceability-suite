import { useState, useEffect, useCallback } from 'react';
import {
  UserPlus, LogOut, Copy, Search, Loader2, X, Building2, Users,
  UserCheck, UserX,
} from 'lucide-react';
import {
  checkRole, ROLE, getDoctorList, getDoctorInfo, addDoctorOnChain, revokeDoctorOnChain,
} from '../utils/contract';
import { useToast } from '../components/Toast';

const HOSPITAL_NAME = 'XXX 医院';

function truncateAddress(addr) {
  if (!addr || addr.length < 12) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function CopyButton({ value, className = '' }) {
  const [copied, setCopied] = useState(false);
  const { addToast } = useToast();

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      addToast({ type: 'success', message: '已复制' });
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1 text-slate-400 hover:text-slate-600 transition-colors ${className}`}
      title="复制"
    >
      <Copy className="w-3.5 h-3.5" />
      {copied && <span className="text-xs text-emerald-600">已复制</span>}
    </button>
  );
}

function AddDoctorModal({ open, onClose, onSubmit, loading }) {
  const [address, setAddress] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');

  const reset = () => {
    setAddress('');
    setName('');
    setDepartment('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!address?.trim() || !name?.trim() || !department?.trim()) return;
    try {
      await onSubmit({ doctorAddress: address.trim(), name: name.trim(), department: department.trim() });
      reset();
      onClose();
    } catch {
      /* 失败时保持弹窗打开，由父组件展示错误 toast */
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/20" onClick={handleClose} aria-hidden />
      <div className="relative w-full max-w-md bg-white rounded-lg border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">录入新医生</h3>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">钱包地址 (0x...)</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="0x..."
              className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">真实姓名</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="姓名"
              className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">所属科室</label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="科室"
              className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              取消 (Cancel)
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-md transition-colors inline-flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading...
                </>
              ) : (
                '提交上链 (Submit & Sign)'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminConsole({ account, provider, signer, onLogout }) {
  const { addToast } = useToast();
  const [doctorList, setDoctorList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [revoking, setRevoking] = useState(null);

  const fetchDoctors = useCallback(async () => {
    if (!provider) return;
    setLoading(true);
    try {
      const addresses = await getDoctorList(provider);
      const list = await Promise.all(
        addresses.map(async (addr) => {
          const info = await getDoctorInfo(provider, addr);
          return { address: addr, ...info };
        })
      );
      setDoctorList(list);
    } catch (e) {
      addToast({ type: 'error', message: '加载医生列表失败: ' + e.message });
      setDoctorList([]);
    } finally {
      setLoading(false);
    }
  }, [provider, addToast]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const activeList = doctorList.filter((d) => d.isActive);
  const revokedList = doctorList.filter((d) => !d.isActive);
  const today = new Date().toDateString();
  const todayAdded = doctorList.filter((d) => d.addedAt && new Date(d.addedAt * 1000).toDateString() === today && d.isActive).length;

  const filteredList = doctorList.filter((d) => {
    const s = search.trim().toLowerCase();
    if (!s) return true;
    const addr = (d.address || '').toLowerCase();
    const name = (d.name || '').toLowerCase();
    const dept = (d.department || '').toLowerCase();
    return addr.includes(s) || name.includes(s) || dept.includes(s);
  });

  const handleAddDoctor = async (payload) => {
    if (!signer) return;
    setSubmitLoading(true);
    try {
      await addDoctorOnChain(signer, payload.doctorAddress, payload.name, payload.department);
      addToast({ type: 'success', message: '医生已录入并上链' });
      await fetchDoctors();
    } catch (e) {
      addToast({ type: 'error', message: '上链失败: ' + (e.reason || e.message) });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleRevoke = async (doctorAddress) => {
    if (!signer) return;
    setRevoking(doctorAddress);
    try {
      await revokeDoctorOnChain(signer, doctorAddress);
      addToast({ type: 'success', message: '已吊销该医生资格' });
      await fetchDoctors();
    } catch (e) {
      addToast({ type: 'error', message: '吊销失败: ' + (e.reason || e.message) });
    } finally {
      setRevoking(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
              <Building2 className="w-4 h-4 text-slate-600" />
            </div>
            <span className="text-sm font-medium text-slate-900">
              {HOSPITAL_NAME} - 身份认证网关
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-500" title={account}>
              {truncateAddress(account)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Connected
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
              title="退出"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Hero: 3 cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
              <Users className="w-4 h-4" />
              在职医生总数
            </div>
            <p className="text-3xl font-bold text-slate-900">{activeList.length}</p>
          </div>
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
              <UserCheck className="w-4 h-4" />
              今日新增
            </div>
            <p className="text-3xl font-bold text-slate-900">{todayAdded}</p>
          </div>
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
              <UserX className="w-4 h-4" />
              已注销账户
            </div>
            <p className="text-3xl font-bold text-slate-900">{revokedList.length}</p>
          </div>
        </section>

        {/* Main: search + table */}
        <section className="bg-white rounded-lg border border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border-b border-slate-200">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="按地址或姓名搜索"
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              录入新医生 (Add Doctor)
            </button>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : filteredList.length === 0 ? (
              <div className="py-16 text-center">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
                  <Users className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-slate-500 text-sm">暂无医生记录</p>
                <p className="text-slate-400 text-xs mt-1">点击「录入新医生」添加本机构医生白名单</p>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50">
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">
                      医生姓名 & 科室
                    </th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">
                      钱包地址
                    </th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">
                      状态
                    </th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map((d) => (
                    <tr key={d.address} className="border-b border-slate-100 hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{d.name || '—'}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{d.department || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-sm text-slate-600">{truncateAddress(d.address)}</span>
                        <CopyButton value={d.address} className="ml-1.5 inline-flex" />
                      </td>
                      <td className="px-4 py-3">
                        {d.isActive ? (
                          <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-700">
                            在职
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-500">
                            已注销
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {d.isActive ? (
                          <button
                            type="button"
                            onClick={() => handleRevoke(d.address)}
                            disabled={!!revoking}
                            className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            {revoking === d.address ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : null}
                            吊销资格 (Revoke)
                          </button>
                        ) : (
                          <span className="text-slate-400 text-sm">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>

      <AddDoctorModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAddDoctor}
        loading={submitLoading}
      />
    </div>
  );
}

export async function requireAdminRole(provider, address) {
  const role = await checkRole(provider, address);
  return role === ROLE.HospitalAdmin || role === ROLE.Root;
}
