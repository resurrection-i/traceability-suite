import { useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import { ethers } from 'ethers';
import { ToastProvider, useToast } from './components/Toast';
import { checkRole, ROLE } from './utils/contract';
import AdminWorkbench from './pages/AdminWorkbench';
import Login from './pages/Login';
import TraceLookup from './pages/TraceLookup';

function AppRoutes() {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);

  const connectAdmin = async () => {
    if (!window.ethereum) {
      throw new Error('请先安装 MetaMask 钱包');
    }

    const browserProvider = new ethers.BrowserProvider(window.ethereum);
    await browserProvider.send('eth_requestAccounts', []);

    const expectedChainId = Number(import.meta.env.VITE_CHAIN_ID || 1337);
    const network = await browserProvider.getNetwork();
    if (Number(network.chainId) !== expectedChainId) {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${expectedChainId.toString(16)}` }],
      });
    }

    const refreshedProvider = new ethers.BrowserProvider(window.ethereum);
    const nextSigner = await refreshedProvider.getSigner();
    const address = await nextSigner.getAddress();
    const role = await checkRole(refreshedProvider, address);

    if (role !== ROLE.HospitalAdmin && role !== ROLE.Root) {
      throw new Error('当前钱包不是监管管理员，请切换到已授权地址后再登录。');
    }

    setAccount(address);
    setProvider(refreshedProvider);
    setSigner(nextSigner);
    addToast({ type: 'success', message: '管理端登录成功' });
    navigate('/admin');
  };

  const reconnectWallet = async () => {
    if (!window.ethereum) return;

    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await browserProvider.listAccounts();
      if (!accounts.length) return;

      const nextSigner = await browserProvider.getSigner();
      setAccount(await nextSigner.getAddress());
      setProvider(browserProvider);
      setSigner(nextSigner);
    } catch {
      // ignore silent reconnect errors
    }
  };

  const handleLogout = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    addToast({ type: 'info', message: '已退出当前身份' });
    navigate('/');
  };

  useEffect(() => {
    reconnectWallet();
  }, []);

  useEffect(() => {
    if (!window.ethereum) return undefined;

    const handleAccountsChanged = async (accounts) => {
      if (!accounts.length) {
        setAccount(null);
        setProvider(null);
        setSigner(null);
        return;
      }

      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const nextSigner = await browserProvider.getSigner();
      setAccount(await nextSigner.getAddress());
      setProvider(browserProvider);
      setSigner(nextSigner);
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, []);

  return (
    <Routes>
      <Route path="/" element={<Login onEnterAdmin={connectAdmin} onEnterUser={() => navigate('/trace')} />} />
      <Route
        path="/trace"
        element={<TraceLookup account={account} onLogout={handleLogout} />}
      />
      <Route
        path="/admin"
        element={
          <AdminWorkbench
            account={account}
            provider={provider}
            signer={signer}
            onConnect={connectAdmin}
            onLogout={handleLogout}
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Router>
        <AppRoutes />
      </Router>
    </ToastProvider>
  );
}
