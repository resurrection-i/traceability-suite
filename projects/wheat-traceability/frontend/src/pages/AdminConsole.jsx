import { useState, useEffect, useCallback } from 'react';
import { UserPlus, LogOut, Copy, Search, Loader2, X, Landmark, Users, UserCheck, UserX, Factory } from 'lucide-react';
import { checkRole, ROLE, getDoctorList, getDoctorInfo, addDoctorOnChain, revokeDoctorOnChain } from '../utils/contract';
import { useToast } from '../components/Toast';

const REGULATOR_NAME = '小麦溯源监管中心';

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
      addToast({ type: 'success', message: '地址已复制。' });
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <button type="button" onClick={handleCopy} className={`inline-flex items-center gap-1 text-slate-400 transition hover:text-slate-600 ${className}`}>
      <Copy className="h-3.5 w-3.5" />
      {copied && <span className="text-xs text-field-700">已复制</span>}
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
    if (!address.trim() || !name.trim() || !department.trim()) return;
    try {
      await onSubmit({ doctorAddress: address.trim(), name: name.trim(), department: department.trim() });
      reset();
      onClose();
    } catch {
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/25" onClick={handleClose} aria-hidden />
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">录入加工方</h3>
          <button type="button" onClick={handleClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="钱包地址 0x..." className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-wheat-500" required />
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="主体名称" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-wheat-500" required />
          <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="机构类型，例如面粉厂 / 粮库 / 贸易商" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-wheat-500" required />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={handleClose} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200">取消</button>
            <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-wheat-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-wheat-600 disabled:bg-slate-300">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" />提交中</> : '提交并签名'}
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
      const list = await Promise.all(addresses.map(async (addr) => ({ address: addr, ...(await getDoctorInfo(provider, addr)) })));
      setDoctorList(list);
    } catch (error) {
      addToast({ type: 'error', message: `加载加工方列表失败: ${error.message}` });
      setDoctorList([]);
    } finally {
      setLoading(false);
    }
  }, [provider, addToast]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const activeList = doctorList.filter((item) => item.isActive);
  const revokedList = doctorList.filter((item) => !item.isActive);
  const today = new Date().toDateString();
  const todayAdded = doctorList.filter((item) => item.addedAt && new Date(item.addedAt * 1000).toDateString() === today && item.isActive).length;

  const filteredList = doctorList.filter((item) => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return true;
    return [item.address, item.name, item.department].some((value) => (value || '').toLowerCase().includes(keyword));
  });

  const handleAddDoctor = async (payload) => {
    if (!signer) return;
    setSubmitLoading(true);
    try {
      await addDoctorOnChain(signer, payload.doctorAddress, payload.name, payload.department);
      addToast({ type: 'success', message: '加工方已录入并上链。' });
      await fetchDoctors();
    } catch (error) {
      addToast({ type: 'error', message: `上链失败: ${error.reason || error.message}` });
      throw error;
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleRevoke = async (doctorAddress) => {
    if (!signer) return;
    setRevoking(doctorAddress);
    try {
      await revokeDoctorOnChain(signer, doctorAddress);
      addToast({ type: 'success', message: '该加工方资格已吊销。' });
      await fetchDoctors();
    } catch (error) {
      addToast({ type: 'error', message: `吊销失败: ${error.reason || error.message}` });
    } finally {
      setRevoking(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-wheat-100">
              <Landmark className="h-4 w-4 text-wheat-700" />
            </div>
            <span className="text-sm font-medium text-slate-900">{REGULATOR_NAME} · 监管后台</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-500" title={account}>{truncateAddress(account)}</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-field-700"><span className="h-2 w-2 rounded-full bg-field-500" />Connected</span>
            <button type="button" onClick={onLogout} className="rounded-md p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600" title="退出">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-1 flex items-center gap-2 text-sm text-slate-500"><Users className="h-4 w-4" />在册加工方</div><p className="text-3xl font-bold text-slate-900">{activeList.length}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-1 flex items-center gap-2 text-sm text-slate-500"><UserCheck className="h-4 w-4" />今日新增</div><p className="text-3xl font-bold text-slate-900">{todayAdded}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-1 flex items-center gap-2 text-sm text-slate-500"><UserX className="h-4 w-4" />已吊销</div><p className="text-3xl font-bold text-slate-900">{revokedList.length}</p></div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="按地址、名称或类型搜索" className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-transparent focus:ring-2 focus:ring-wheat-500" />
            </div>
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-wheat-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-wheat-600">
              <UserPlus className="h-4 w-4" />
              录入加工方
            </button>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : filteredList.length === 0 ? (
              <div className="py-16 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100"><Factory className="h-6 w-6 text-slate-400" /></div>
                <p className="text-sm text-slate-500">暂无加工方记录</p>
                <p className="mt-1 text-xs text-slate-400">点击“录入加工方”将企业地址加入链上白名单。</p>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50/50 text-left">
                    <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-slate-500">主体名称 / 类型</th>
                    <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-slate-500">钱包地址</th>
                    <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-slate-500">状态</th>
                    <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-slate-500">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map((item) => (
                    <tr key={item.address} className="border-t border-slate-100 transition hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{item.name || '未命名主体'}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{item.department || '未填写类型'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-sm text-slate-600">{truncateAddress(item.address)}</span>
                        <CopyButton value={item.address} className="ml-1.5" />
                      </td>
                      <td className="px-4 py-3">
                        {item.isActive ? <span className="inline-flex rounded-full bg-field-100 px-2.5 py-1 text-xs font-medium text-field-700">在册</span> : <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">已吊销</span>}
                      </td>
                      <td className="px-4 py-3">
                        {item.isActive ? <button type="button" onClick={() => handleRevoke(item.address)} disabled={!!revoking} className="inline-flex items-center gap-1 text-sm font-medium text-rose-600 transition hover:text-rose-700 disabled:opacity-50">{revoking === item.address && <Loader2 className="h-3.5 w-3.5 animate-spin" />}吊销资格</button> : <span className="text-sm text-slate-400">-</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>

      <AddDoctorModal open={modalOpen} onClose={() => setModalOpen(false)} onSubmit={handleAddDoctor} loading={submitLoading} />
    </div>
  );
}

export async function requireAdminRole(provider, address) {
  const role = await checkRole(provider, address);
  return role === ROLE.HospitalAdmin || role === ROLE.Root;
}
