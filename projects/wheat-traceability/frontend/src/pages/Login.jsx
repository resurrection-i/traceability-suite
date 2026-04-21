import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Landmark,
  PackageSearch,
  Search,
  ShieldCheck,
  Wheat,
} from 'lucide-react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: '链上存证',
    desc: '小麦批次哈希上链，关键流转节点数据不可篡改。',
  },
  {
    icon: PackageSearch,
    title: '全程溯源',
    desc: '从产地、加工、运输到销售节点全部留痕可查。',
  },
  {
    icon: Search,
    title: '链库验真',
    desc: '自动比对 MySQL 数据与区块链哈希，快速验证完整性。',
  },
];

function getExpectedNetworkMeta(chainId) {
  if (chainId === 1337 || chainId === 5777) {
    return { label: 'Ganache', hint: '本地测试链' };
  }
  return { label: 'Sepolia', hint: '以太坊测试链' };
}

function NetworkBadge() {
  const expectedChainId = Number(import.meta.env.VITE_CHAIN_ID || 1337);
  const expected = getExpectedNetworkMeta(expectedChainId);
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    const check = async () => {
      if (!window.ethereum) {
        setStatus('no-wallet');
        return;
      }
      try {
        const chainId = parseInt(await window.ethereum.request({ method: 'eth_chainId' }), 16);
        setStatus(chainId === expectedChainId ? 'ok' : 'wrong-network');
      } catch {
        setStatus('disconnected');
      }
    };

    check();
    window.ethereum?.on('chainChanged', check);
    return () => window.ethereum?.removeListener('chainChanged', check);
  }, [expectedChainId]);

  const config = {
    checking: { dot: 'bg-slate-400 animate-pulse', text: '正在检测网络...', cls: 'text-slate-500' },
    ok: { dot: 'bg-field-500', text: `当前已连接 ${expected.label}`, cls: 'text-field-700' },
    'wrong-network': { dot: 'bg-wheat-500', text: `请切换到 ${expected.label}`, cls: 'text-wheat-800' },
    disconnected: { dot: 'bg-slate-400', text: '钱包尚未连接', cls: 'text-slate-500' },
    'no-wallet': { dot: 'bg-rose-500', text: '未检测到 MetaMask', cls: 'text-rose-700' },
  }[status];

  return (
    <div className={`inline-flex items-center gap-2 text-xs font-medium ${config.cls}`}>
      <span className={`h-2 w-2 rounded-full ${config.dot}`} />
      <span>{config.text}</span>
      <span className="text-slate-400">· {expected.hint}</span>
    </div>
  );
}

export default function Login({ onEnterAdmin, onEnterUser }) {
  const [loading, setLoading] = useState(null);
  const [adminError, setAdminError] = useState(null);
  const hasMetaMask = typeof window !== 'undefined' && !!window.ethereum;

  const handleAdmin = async () => {
    setAdminError(null);
    setLoading('admin');
    try {
      await onEnterAdmin();
    } catch (error) {
      setAdminError(error?.message || '管理端登录失败，请检查当前钱包和网络。');
    } finally {
      setLoading(null);
    }
  };

  const handleUser = () => {
    setLoading('user');
    onEnterUser();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fff8e3] via-[#f6f2e7] to-[#eef7ee] px-4 py-10">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[28px] border border-white/60 bg-white/70 p-8 shadow-xl shadow-wheat-100/60 backdrop-blur md:p-10">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-wheat-400 to-field-500 text-white shadow-lg shadow-wheat-200">
            <Wheat className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900">农产品小麦溯源系统</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            面向小麦批次的链上溯源平台，覆盖基础信息录入、加工运输流转、数据哈希上链、链库同步与终端验真查询。
          </p>
          <div className="mt-4">
            <NetworkBadge />
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-wheat-50 text-wheat-700">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
                <p className="mt-1 text-sm leading-6 text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white p-8 shadow-2xl shadow-slate-200/60 md:p-10">
          <h2 className="text-2xl font-bold text-slate-900">选择登录身份</h2>
          <p className="mt-2 text-sm text-slate-500">
            管理端使用 MetaMask 连接管理员钱包进入录入后台，普通用户端直接进入溯源码查询页面。
          </p>

          <div className="mt-8 space-y-4">
            <button
              onClick={handleAdmin}
              disabled={!!loading || !hasMetaMask}
              className="flex w-full items-center gap-4 rounded-2xl bg-field-600 px-5 py-4 text-left text-white transition hover:bg-field-700 disabled:cursor-not-allowed disabled:bg-slate-200"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <Landmark className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-semibold">管理端登录</p>
                <p className="mt-1 text-xs text-field-100">录入小麦批次、维护流转节点、执行哈希上链与链库同步</p>
              </div>
              {loading === 'admin' ? <div className="h-5 w-5 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : null}
            </button>

            <button
              onClick={handleUser}
              disabled={loading === 'admin'}
              className="flex w-full items-center gap-4 rounded-2xl bg-wheat-500 px-5 py-4 text-left text-white transition hover:bg-wheat-600 disabled:cursor-not-allowed disabled:bg-slate-200"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <Search className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-semibold">普通用户端</p>
                <p className="mt-1 text-xs text-wheat-50">输入溯源码查询全流程信息，查看时间轴、地图和链库验真结果</p>
              </div>
            </button>
          </div>

          {adminError ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>{adminError}</span>
            </div>
          ) : null}

          {!hasMetaMask ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>
                未检测到 MetaMask，请先安装钱包扩展。
                <a
                  href="https://metamask.io/download/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 inline-flex items-center gap-1 underline"
                >
                  立即安装
                  <ExternalLink className="h-3 w-3" />
                </a>
              </span>
            </div>
          ) : null}

          <p className="mt-6 text-xs leading-6 text-slate-400">
            当前系统支持 Ganache 本地调试与 Sepolia 测试链。实际连接网络取决于
            `frontend/.env` 中的 `VITE_CHAIN_ID` 配置。
          </p>
        </section>
      </div>
    </div>
  );
}
