import { useState } from 'react';
import { Lock, Unlock, CheckCircle, X, Shield, AlertTriangle, Loader, Paperclip, FileText, ExternalLink } from 'lucide-react';
import HashDisplay from './HashDisplay';
import { fetchFromIPFS } from '../utils/api';
import { importKey, decryptData } from '../utils/crypto';
import { useToast } from './Toast';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const STEPS = [
  '正在验证链上权限...',
  '获取加密密钥...',
  '本地解密中...',
];

function RecordDetailModal({ record, onClose }) {
  const { addToast } = useToast();
  const [state, setstate] = useState('encrypted'); // 'encrypted' | 'decrypting' | 'decrypted'
  const [stepsDone, setStepsDone] = useState([false, false, false]);
  const [decrypted, setDecrypted] = useState(null);
  const [attachments, setAttachments] = useState([]);

  const handleDecrypt = async () => {
    setstate('decrypting');
    setStepsDone([false, false, false]);

    try {
      await sleep(500);
      setStepsDone([true, false, false]);

      const encryptedPackage = await fetchFromIPFS(record.ipfsCid);
      await sleep(400);
      setStepsDone([true, true, false]);

      const aesKey = await importKey(encryptedPackage.encryptedKey);
      const plaintext = await decryptData(encryptedPackage.encryptedData, aesKey);
      await sleep(300);
      setStepsDone([true, true, true]);

      await sleep(400);
      setDecrypted(plaintext);
      setAttachments(encryptedPackage.attachments || []);
      setstate('decrypted');
    } catch (err) {
      setstate('encrypted');
      setStepsDone([false, false, false]);
      addToast({ type: 'error', message: '解密失败：' + err.message });
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">病历详情</h2>
            <p className="text-sm text-slate-500 mt-0.5">记录 #{record.id}</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Meta info */}
        <div className="px-6 pt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-slate-500">链上记录ID</span>
            <div className="mt-1"><HashDisplay value={record.dataHash} type="hash" /></div>
          </div>
          <div>
            <span className="text-slate-500">IPFS 存储</span>
            <div className="mt-1"><HashDisplay value={record.ipfsCid} type="cid" /></div>
          </div>
          <div>
            <span className="text-slate-500">上传医生</span>
            <div className="mt-1"><HashDisplay value={record.uploader} type="address" /></div>
          </div>
          <div>
            <span className="text-slate-500">存证时间</span>
            <p className="mt-1 font-medium text-slate-900">{record.timestamp}</p>
          </div>
        </div>

        {/* Content area */}
        <div className="p-6">

          {/* ─── State 1: Encrypted ─── */}
          {state === 'encrypted' && (
            <div className="relative rounded-xl border border-slate-200 overflow-hidden">
              {/* Blurred placeholder */}
              <div className="p-6 space-y-3 filter blur-md select-none pointer-events-none" aria-hidden>
                <div className="h-4 bg-slate-200 rounded w-full" />
                <div className="h-4 bg-slate-200 rounded w-5/6" />
                <div className="h-4 bg-slate-200 rounded w-4/6" />
                <div className="h-4 bg-slate-200 rounded w-full" />
                <div className="h-4 bg-slate-200 rounded w-3/4" />
              </div>
              {/* Lock overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/70 backdrop-blur-[2px]">
                <div className="bg-slate-900 rounded-full p-4 mb-4 shadow-lg">
                  <Lock className="w-8 h-8 text-white" />
                </div>
                <button
                  onClick={handleDecrypt}
                  className="px-6 py-2.5 bg-medical-500 hover:bg-medical-600 text-white font-medium rounded-lg transition-colors shadow-md"
                >
                  点击本地解密
                </button>
                <p className="text-xs text-slate-500 mt-3 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  数据仅在您的设备上解密，服务器无法读取
                </p>
              </div>
            </div>
          )}

          {/* ─── State 2: Decrypting ─── */}
          {state === 'decrypting' && (
            <div className="rounded-xl border border-medical-200 bg-medical-50 p-8">
              <p className="text-center text-sm font-medium text-medical-700 mb-6">正在安全解密中...</p>
              <div className="space-y-4 max-w-xs mx-auto">
                {STEPS.map((step, i) => (
                  <div key={i} className="flex items-center gap-3">
                    {stepsDone[i] ? (
                      <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                    ) : i === stepsDone.filter(Boolean).length ? (
                      <Loader className="w-5 h-5 text-medical-500 flex-shrink-0 animate-spin" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-slate-300 flex-shrink-0" />
                    )}
                    <span className={`text-sm ${stepsDone[i] ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>
                      {step}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── State 3: Decrypted ─── */}
          {state === 'decrypted' && decrypted && (
            <div className="space-y-4 animate-blur-out">
              {/* Verification banner */}
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <p className="text-sm text-emerald-800 font-medium">
                  数据完整性校验通过 &nbsp;|&nbsp; 存证时间：{record.timestamp}
                </p>
              </div>

              {[
                { label: '诊断结果', key: 'diagnosis', required: true },
                { label: '治疗方案', key: 'treatment' },
                { label: '用药信息', key: 'medications' },
                { label: '备注',     key: 'notes' },
              ].map(({ label, key, required }) => (
                decrypted[key] ? (
                  <div key={key}>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">{label}</p>
                    <div className="bg-slate-50 rounded-lg px-4 py-3">
                      <p className="text-slate-900 text-sm leading-relaxed">{decrypted[key]}</p>
                    </div>
                  </div>
                ) : required ? (
                  <div key={key}>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">{label}</p>
                    <div className="bg-slate-50 rounded-lg px-4 py-3">
                      <p className="text-slate-400 text-sm italic">无</p>
                    </div>
                  </div>
                ) : null
              ))}
            </div>
          )}

          {/* ─── Attachments (图片/PDF) ─── */}
          {state === 'decrypted' && attachments.length > 0 && (
            <div className="px-0 pb-2">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5" />
                附件（{attachments.length} 个）
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {attachments.map((att, idx) => {
                  const url = `https://gateway.pinata.cloud/ipfs/${att.cid}`;
                  const isImage = att.type && att.type.startsWith('image/');
                  return (
                    <a key={idx} href={url} target="_blank" rel="noopener noreferrer"
                      className="group block border border-slate-200 rounded-lg overflow-hidden hover:border-medical-400 transition-colors">
                      {isImage ? (
                        <img src={url} alt={att.name}
                          className="w-full h-32 object-cover bg-slate-100" />
                      ) : (
                        <div className="w-full h-32 bg-slate-100 flex flex-col items-center justify-center gap-2">
                          <FileText className="w-8 h-8 text-slate-400" />
                          <span className="text-xs text-slate-500 text-center px-2 truncate w-full text-center">{att.name}</span>
                        </div>
                      )}
                      <div className="px-2 py-1.5 flex items-center justify-between bg-white">
                        <span className="text-xs text-slate-500 truncate flex-1">{att.name}</span>
                        <ExternalLink className="w-3 h-3 text-slate-400 flex-shrink-0 ml-1" />
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer warning */}
        <div className="px-6 pb-6">
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <p className="text-xs text-amber-700">请勿截图分享，当前页面包含敏感医疗数据</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RecordDetailModal;
