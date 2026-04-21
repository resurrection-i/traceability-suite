import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { ToastProvider } from './components/Toast';
import DoctorDashboard from './pages/DoctorDashboard';
import PatientDashboard from './pages/PatientDashboard';
import AdminConsole from './pages/AdminConsole';
import { checkRole, ROLE } from './utils/contract';
import Login from './pages/Login';

const FRONTEND_CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '';
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function App() {
  const [account, setAccount] = useState(null);
  const [userType, setUserType] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contractMismatch, setContractMismatch] = useState(null);

  useEffect(() => {
    checkConnection();
    checkContractConsistency();
  }, []);

  const checkContractConsistency = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/health`);
      if (!response.ok) return;

      const health = await response.json();
      const backendContractAddress = (health.contractAddress || '').toLowerCase();
      const frontendContractAddress = FRONTEND_CONTRACT_ADDRESS.toLowerCase();

      if (
        backendContractAddress &&
        frontendContractAddress &&
        backendContractAddress !== frontendContractAddress
      ) {
        setContractMismatch({
          frontend: FRONTEND_CONTRACT_ADDRESS,
          backend: health.contractAddress,
        });
      } else {
        setContractMismatch(null);
      }
    } catch (error) {
      console.warn('Contract consistency check skipped:', error);
    }
  };

  const checkConnection = async () => {
    if (window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.listAccounts();
        
        if (accounts.length > 0) {
          const signer = await provider.getSigner();
          const address = await signer.getAddress();
          setAccount(address);
          setProvider(provider);
          setSigner(signer);
          
          const storedUserType = localStorage.getItem('userType');
          if (storedUserType) {
            setUserType(storedUserType);
          }
        }
      } catch (error) {
        console.error('Error checking connection:', error);
      }
    }
  };

  const handleLogin = async (type) => {
    if (!window.ethereum) {
      window.open('https://metamask.io/download/', '_blank');
      return;
    }

    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      await browserProvider.send('eth_requestAccounts', []);

      const chainId = Number(import.meta.env.VITE_CHAIN_ID || 11155111);
      const network = await browserProvider.getNetwork();
      if (Number(network.chainId) !== chainId) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x' + chainId.toString(16) }],
          });
        } catch {
          /* user rejected or chain not in wallet */
        }
      }

      const refreshedProvider = new ethers.BrowserProvider(window.ethereum);
      const signer = await refreshedProvider.getSigner();
      const address = await signer.getAddress();

      if (type === 'admin') {
        const role = await checkRole(refreshedProvider, address);
        if (role !== ROLE.HospitalAdmin && role !== ROLE.Root) {
          throw new Error('无权限');
        }
      }

      setAccount(address);
      setProvider(refreshedProvider);
      setSigner(signer);
      setUserType(type);
      localStorage.setItem('userType', type);
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const handleLogout = () => {
    setAccount(null);
    setUserType(null);
    setProvider(null);
    setSigner(null);
    localStorage.removeItem('userType');
  };

  return (
    <ToastProvider>
    <Router>
      {contractMismatch && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 text-sm text-amber-800">
          合约地址配置不一致：前端使用 `{contractMismatch.frontend}`，后端使用 `{contractMismatch.backend}`。
          请先统一地址再演示，否则会出现病历为空或授权写入错误合约的情况。
        </div>
      )}
      <Routes>
        <Route 
          path="/" 
          element={
            account && userType ? (
              userType === 'doctor' ? (
                <Navigate to="/doctor" replace />
              ) : userType === 'admin' ? (
                <Navigate to="/admin" replace />
              ) : (
                <Navigate to="/patient" replace />
              )
            ) : (
              <Login onLogin={handleLogin} />
            )
          } 
        />
        <Route 
          path="/doctor" 
          element={
            account && userType === 'doctor' ? (
              <DoctorDashboard 
                account={account} 
                provider={provider} 
                signer={signer}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
        <Route 
          path="/patient" 
          element={
            account && userType === 'patient' ? (
              <PatientDashboard 
                account={account} 
                provider={provider} 
                signer={signer}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
        <Route 
          path="/admin" 
          element={
            account && userType === 'admin' ? (
              <AdminConsole 
                account={account} 
                provider={provider} 
                signer={signer}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
      </Routes>
    </Router>
    </ToastProvider>
  );
}

export default App;
