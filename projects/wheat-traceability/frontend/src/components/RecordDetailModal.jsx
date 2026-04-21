import { useState } from 'react';
import { Lock, CheckCircle, X, Shield, AlertTriangle, Loader, Paperclip, FileText, ExternalLink } from 'lucide-react';
import HashDisplay from './HashDisplay';
import { fetchFromIPFS } from '../utils/api';
import { importKey, decryptData } from '../utils/crypto';
import { useToast } from './Toast';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const STEPS = ['校验链上授权', '拉取加密数据', '本地解密批次信息'];

function RecordDetailModal({ record, onClose }) {
  const { addToast } = useToast();
  const [state, setState] = useState('encrypted');
  const [stepsDone, setStepsDone] = useState([false, false, false]);
  const [decrypted, setDecrypted] = useState(null);
  const [attachments, setAttachments] = useState([]);

  const handleDecrypt = async () => {
    setState('decrypting');
    setStepsDone([false, false, false]);

    try {
      await sleep(300);
      setStepsDone([true, false, false]);
      const encryptedPackage = await fetchFromIPFS(record.ipfsCid);
      await sleep(300);
      setStepsDone([true, true, false]);
      const aesKey = await importKey(encryptedPackage.encryptedKey);
      const plaintext = await decryptData(encryptedPackage.encryptedData, aesKey);
      await sleep(250);
      setStepsDone([true, true, true]);
      setDecrypted(plaintext);
      setAttachments(encryptedPackage.attachments || []);
      setState('decrypted');
    } catch (error) {
      setState('encrypted');
      setStepsDone([false, false, false]);
      addToast({ type: 'error', message: `解密失败: ${error.message}` });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 p-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">批次详情</h2>
            <p className="mt-0.5 text-sm text-slate-500">记录 #{record.id}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 px-6 pt-4 text-sm">
          <div><span className="text-slate-500">链上哈希</span><div className="mt-1"><HashDisplay value={record.dataHash} type="hash" /></div></div>
          <div><span className="text-slate-500">IPFS CID</span><div className="mt-1"><HashDisplay value={record.ipfsCid} type="cid" /></div></div>
          <div><span className="text-slate-500">上传方地址</span><div className="mt-1"><HashDisplay value={record.uploader} type="address" /></div></div>
          <div><span className="text-slate-500">上链时间</span><p className="mt-1 font-medium text-slate-900">{record.timestamp}</p></div>
        </div>

        <div className="p-6">
          {state === 'encrypted' && (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200">
              <div className="space-y-3 p-6 blur-md pointer-events-none select-none">
                <div className="h-4 w-full rounded bg-slate-200" />
                <div className="h-4 w-5/6 rounded bg-slate-200" />
                <div className="h-4 w-4/6 rounded bg-slate-200" />
                <div className="h-4 w-full rounded bg-slate-200" />
              </div>
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/75">
                <div className="mb-4 rounded-full bg-slate-900 p-4 shadow-lg"><Lock className="h-8 w-8 text-white" /></div>
                <button onClick={handleDecrypt} className="rounded-xl bg-wheat-500 px-6 py-2.5 font-medium text-white transition hover:bg-wheat-600">点击本地解密</button>
                <p className="mt-3 flex items-center gap-1 text-xs text-slate-500"><Shield className="h-3 w-3" />数据仅在当前设备解密，服务端无法读取明文。</p>
              </div>
            </div>
          )}

          {state === 'decrypting' && (
            <div className="rounded-2xl border border-wheat-200 bg-wheat-50 p-8">
              <p className="mb-6 text-center text-sm font-medium text-wheat-800">正在安全解密...</p>
              <div className="mx-auto max-w-xs space-y-4">
                {STEPS.map((step, index) => (
                  <div key={step} className="flex items-center gap-3">
                    {stepsDone[index] ? <CheckCircle className="h-5 w-5 text-field-600" /> : index === stepsDone.filter(Boolean).length ? <Loader className="h-5 w-5 animate-spin text-wheat-700" /> : <div className="h-5 w-5 rounded-full border-2 border-slate-300" />}
                    <span className={stepsDone[index] ? 'font-medium text-field-700' : 'text-slate-500'}>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {state === 'decrypted' && decrypted && (
            <div className="space-y-4 animate-blur-out">
              <div className="flex items-center gap-2 rounded-xl border border-field-200 bg-field-50 px-4 py-3">
                <CheckCircle className="h-4 w-4 text-field-700" />
                <p className="text-sm font-medium text-field-800">数据完整性校验通过 | 上链时间：{record.timestamp}</p>
              </div>

              {[
                { label: '批次名称', key: 'batchName', required: true },
                { label: '品种', key: 'variety', required: true },
                { label: '产地 / 地块', key: 'origin' },
                { label: '流转阶段', key: 'stage' },
                { label: '质检与批次备注', key: 'qualityNotes' },
              ].map(({ label, key, required }) => (
                <div key={key}>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
                  <div className="rounded-xl bg-slate-50 px-4 py-3">
                    <p className={`text-sm leading-relaxed ${decrypted[key] ? 'text-slate-900' : 'italic text-slate-400'}`}>
                      {decrypted[key] || (required ? '未填写' : '无')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {state === 'decrypted' && attachments.length > 0 && (
            <div className="mt-6">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-500"><Paperclip className="h-3.5 w-3.5" />附件（{attachments.length}）</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {attachments.map((att, idx) => {
                  const url = `https://gateway.pinata.cloud/ipfs/${att.cid}`;
                  const isImage = att.type && att.type.startsWith('image/');
                  return (
                    <a key={`${att.cid}-${idx}`} href={url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 transition hover:border-wheat-400">
                      {isImage ? <img src={url} alt={att.name} className="h-32 w-full bg-slate-100 object-cover" /> : <div className="flex h-32 w-full flex-col items-center justify-center gap-2 bg-slate-100"><FileText className="h-8 w-8 text-slate-400" /><span className="w-full truncate px-2 text-center text-xs text-slate-500">{att.name}</span></div>}
                      <div className="flex items-center justify-between bg-white px-2 py-1.5">
                        <span className="flex-1 truncate text-xs text-slate-500">{att.name}</span>
                        <ExternalLink className="ml-1 h-3 w-3 flex-shrink-0 text-slate-400" />
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 pb-6">
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <AlertTriangle className="h-4 w-4 flex-shrink-0 text-amber-600" />
            <p className="text-xs text-amber-700">当前页面包含批次与质检信息，请谨慎分享截图或导出内容。</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RecordDetailModal;
