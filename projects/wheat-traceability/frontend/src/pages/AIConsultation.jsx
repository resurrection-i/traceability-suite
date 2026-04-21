import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader, AlertTriangle, Sparkles, ArrowLeft } from 'lucide-react';
import { aiChat } from '../utils/api';

const QUICK_QUESTIONS = [
  '小麦灌浆期叶片发黄，可能是什么原因？',
  '仓储小麦含水率偏高应该怎么处理？',
  '小麦批次做质检时，真菌毒素风险怎么排查？',
  '如果批次出现霉味，溯源上应该重点看哪些环节？',
];

function AIConsultation({ onBack }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const content = text || input.trim();
    if (!content || loading) return;

    const userMsg = { role: 'user', content };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput('');
    setLoading(true);

    try {
      const res = await aiChat(updated.map((msg) => ({ role: msg.role, content: msg.content })));
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: '抱歉，AI 服务暂时不可用，请稍后再试。' }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <button onClick={onBack} className="rounded-lg p-1.5 transition hover:bg-slate-100">
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </button>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-field-500 to-wheat-500">
          <Bot className="h-5 w-5 text-white" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">AI 农情助手</h2>
          <p className="text-xs text-slate-400">面向小麦种植、质检、仓储和流通问题的参考建议</p>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-field-100 to-wheat-100">
              <Sparkles className="h-8 w-8 text-field-600" />
            </div>
            <h3 className="mb-1 text-lg font-bold text-slate-900">欢迎使用小麦农顾问</h3>
            <p className="mb-6 max-w-md text-center text-sm text-slate-500">你可以询问小麦病虫害、仓储质量、批次风险排查、流通溯源等问题。</p>
            <div className="w-full max-w-lg space-y-2">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">快速提问</p>
              {QUICK_QUESTIONS.map((question) => (
                <button key={question} onClick={() => sendMessage(question)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-700 transition hover:border-field-300 hover:bg-field-50">
                  {question}
                </button>
              ))}
            </div>
            <div className="mt-6 flex max-w-lg items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" />
              <p className="text-xs text-amber-700">AI 建议仅供参考。涉及农残超标、真菌毒素、食品安全事故时，请尽快送检或联系监管部门。</p>
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div key={index} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${msg.role === 'user' ? 'bg-wheat-100' : 'bg-gradient-to-br from-field-500 to-wheat-500'}`}>
              {msg.role === 'user' ? <User className="h-4 w-4 text-wheat-700" /> : <Bot className="h-4 w-4 text-white" />}
            </div>
            <div className={`max-w-[75%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'rounded-br-md bg-wheat-500 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'}`}>
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-field-500 to-wheat-500">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Loader className="h-4 w-4 animate-spin" />
                <span>思考中...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="border-t border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="描述你遇到的小麦种植、仓储或溯源问题..."
            rows={1}
            className="max-h-32 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-field-500"
          />
          <button onClick={() => sendMessage()} disabled={!input.trim() || loading} className="flex-shrink-0 rounded-xl bg-field-600 p-2.5 text-white transition hover:bg-field-700 disabled:bg-slate-300">
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default AIConsultation;
