import { useState } from 'react';
import { Copy, ExternalLink, Check } from 'lucide-react';

const SEPOLIA_EXPLORER = 'https://sepolia.etherscan.io';
const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs';

function HashDisplay({ value, type = 'hash', className = '' }) {
  const [copied, setCopied] = useState(false);

  if (!value) return null;

  const display = typeof value === 'string' ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;

  const getExplorerUrl = () => {
    if (type === 'tx') return `${SEPOLIA_EXPLORER}/tx/${value}`;
    if (type === 'address') return `${SEPOLIA_EXPLORER}/address/${value}`;
    if (type === 'cid') return `${IPFS_GATEWAY}/${value}`;
    return `${SEPOLIA_EXPLORER}/search?q=${value}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
    }
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded bg-slate-100 px-2 py-1 text-xs font-mono text-slate-600 ${className}`}>
      <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-field-500" />
      <span className="tracking-tight">{display}</span>
      <button onClick={handleCopy} title="复制" className="text-slate-400 transition hover:text-wheat-600">
        {copied ? <Check className="h-3 w-3 text-field-600" /> : <Copy className="h-3 w-3" />}
      </button>
      <a href={getExplorerUrl()} target="_blank" rel="noopener noreferrer" title={type === 'cid' ? '在 IPFS 查看' : '在区块浏览器查看'} className="text-slate-400 transition hover:text-wheat-600">
        <ExternalLink className="h-3 w-3" />
      </a>
    </span>
  );
}

export default HashDisplay;
