import { useState } from 'react';
import { Copy, ExternalLink, Check } from 'lucide-react';

const SEPOLIA_EXPLORER = 'https://sepolia.etherscan.io';
const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs';

function HashDisplay({ value, type = 'hash', className = '' }) {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const display = typeof value === 'string'
    ? `${value.slice(0, 6)}...${value.slice(-4)}`
    : value;

  const getExplorerUrl = () => {
    if (type === 'tx')      return `${SEPOLIA_EXPLORER}/tx/${value}`;
    if (type === 'address') return `${SEPOLIA_EXPLORER}/address/${value}`;
    if (type === 'cid')     return `${IPFS_GATEWAY}/${value}`;
    return `${SEPOLIA_EXPLORER}/search?q=${value}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-1 bg-slate-100 rounded text-xs font-mono text-slate-600 ${className}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
      <span className="tracking-tight">{display}</span>
      <button
        onClick={handleCopy}
        title="复制"
        className="text-slate-400 hover:text-medical-600 transition-colors"
      >
        {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
      </button>
      <a
        href={getExplorerUrl()}
        target="_blank"
        rel="noopener noreferrer"
        title={type === 'cid' ? '在 IPFS 查看' : '在 Etherscan 查看'}
        className="text-slate-400 hover:text-medical-600 transition-colors"
      >
        <ExternalLink className="w-3 h-3" />
      </a>
    </span>
  );
}

export default HashDisplay;
