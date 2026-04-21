import { useState, useEffect } from 'react';
import { Activity, Shield, Lock, FileText, ClipboardList, ExternalLink, AlertTriangle, Stethoscope, User, Building2 } from 'lucide-react';

const FEATURES = [
  { icon: Lock,          title: '端到端加密',   desc: 'AES-256-GCM 本地加密，服务器零感知' },
  { icon: FileText,      title: '区块链存证',   desc: 'IPFS 存储 + Sepolia 链上哈希锚定' },
  { icon: Shield,        title: '精细授权',     desc: 'EIP-712 离线签名，支持时限与目的限定' },
  { icon: ClipboardList, title: '审计追溯',     desc: '所有访问操作上链记录，不可篡改' },
];

function NetworkBadge() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    const check = async () => {
      if (!window.ethereum) { setStatus('no-wallet'); return; }
      try {
        const chainId = parseInt(await window.ethereum.request({ method: 'eth_chainId' }), 16);
        setStatus(chainId === 11155111 ? 'ok' : 'wrong-network');
      } catch {
        setStatus('disconnected');
      }
    };
    check();
    window.ethereum?.on('chainChanged', check);
    return () => window.ethereum?.removeListener('chainChanged', check);
  }, []);

  const map = {
    checking:      { dot: 'bg-slate-400 animate-pulse', text: '检测中...',         cls: 'text-slate-500' },
    ok:            { dot: 'bg-emerald-500',             text: 'Sepolia 测试网',    cls: 'text-emerald-700' },
    'wrong-network': { dot: 'bg-amber-500',             text: '请切换至 Sepolia',  cls: 'text-amber-700' },
    disconnected:  { dot: 'bg-slate-400',               text: '钱包未连接',        cls: 'text-slate-500' },
    'no-wallet':   { dot: 'bg-rose-500',                text: '未检测到钱包',      cls: 'text-rose-700' },
  };
  const cfg = map[status];

  return (
    <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.text}
      {status === 'no-wallet' && (
        <a href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer"
          className="underline ml-1 inline-flex items-center gap-0.5">
          安装 <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}

function Login({ onLogin }) {
  const [loading, setLoading] = useState(null);
  const [adminError, setAdminError] = useState(null);
  const hasMetaMask = typeof window !== 'undefined' && !!window.ethereum;

  const handleLogin = async (type) => {
    setAdminError(null);
    setLoading(type);
    try {
      await onLogin(type);
    } catch (e) {
      if (type === 'admin' && e?.message === '无权限') {
        setAdminError('无权限');
      } else {
        throw e;
      }
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 via-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg animate-fade-in">

        {/* Logo + Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-medical-500 rounded-2xl mb-4 shadow-lg shadow-medical-200">
            <Activity className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">医疗溯源系统</h1>
          <p className="text-slate-500 mt-1.5 text-sm">基于区块链的去中心化医疗记录管理平台</p>
          <div className="mt-3">
            <NetworkBadge />
          </div>
        </div>

        {/* Login card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 p-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-1">选择您的身份</h2>
          <p className="text-sm text-slate-400 mb-6">使用 MetaMask 钱包连接，无需注册账号</p>

          <div className="space-y-3">
            <button
              onClick={() => handleLogin('doctor')}
              disabled={!!loading || !hasMetaMask}
              className="w-full flex items-center gap-4 px-5 py-4 bg-medical-500 hover:bg-medical-600 disabled:bg-slate-200 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-200 group shadow-md shadow-medical-200/50 hover:shadow-lg hover:shadow-medical-200/50 active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold text-base">医生登录</p>
                <p className="text-medical-100 text-xs mt-0.5">上传病历 · 查询患者 · 申请访问</p>
              </div>
              {loading === 'doctor' && (
                <div className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin flex-shrink-0" />
              )}
            </button>

            <button
              onClick={() => handleLogin('patient')}
              disabled={!!loading || !hasMetaMask}
              className="w-full flex items-center gap-4 px-5 py-4 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-200 shadow-md shadow-slate-300/40 hover:shadow-lg active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold text-base">患者登录</p>
                <p className="text-slate-400 text-xs mt-0.5">查看病历 · 管理授权 · 保护隐私</p>
              </div>
              {loading === 'patient' && (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin flex-shrink-0" />
              )}
            </button>

            <button
              onClick={() => handleLogin('admin')}
              disabled={!!loading || !hasMetaMask}
              className="w-full flex items-center gap-4 px-5 py-4 bg-slate-100 hover:bg-slate-200 border border-slate-200 disabled:bg-slate-100 disabled:cursor-not-allowed text-slate-700 rounded-xl transition-all duration-200"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-5 h-5 text-slate-600" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold text-base">机构管理员</p>
                <p className="text-slate-500 text-xs mt-0.5">维护医生白名单 · 录入/吊销资格</p>
              </div>
              {loading === 'admin' && (
                <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin flex-shrink-0" />
              )}
            </button>
          </div>

          {adminError && (
            <div className="mt-3 flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-sm text-rose-700">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              当前钱包未被标记为 HospitalAdmin，无权限进入管理后台。
            </div>
          )}

          {!hasMetaMask && (
            <div className="mt-4 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">
                未检测到 MetaMask，请先
                <a href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer"
                  className="font-medium underline ml-1">安装扩展插件</a>
              </p>
            </div>
          )}
        </div>

        {/* Feature grid */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 hover:border-medical-200 transition-colors">
              <div className="w-8 h-8 bg-medical-50 rounded-lg flex items-center justify-center mb-3">
                <Icon className="w-4 h-4 text-medical-600" />
              </div>
              <p className="text-sm font-semibold text-slate-900">{title}</p>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          合约已部署于 Sepolia 测试网 · 数据链上存证不可篡改
        </p>
      </div>
    </div>
  );
}

export default Login;
