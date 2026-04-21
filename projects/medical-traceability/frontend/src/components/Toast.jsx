import { createContext, useContext, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const CONFIG = {
  success: { icon: CheckCircle,   border: 'border-emerald-500', iconCls: 'text-emerald-500', bg: 'bg-white' },
  error:   { icon: XCircle,       border: 'border-rose-500',    iconCls: 'text-rose-500',    bg: 'bg-white' },
  warning: { icon: AlertTriangle, border: 'border-amber-500',   iconCls: 'text-amber-500',   bg: 'bg-white' },
  info:    { icon: Info,          border: 'border-medical-500', iconCls: 'text-medical-500', bg: 'bg-white' },
};

function ToastItem({ id, type = 'info', message, onClose }) {
  const cfg = CONFIG[type] || CONFIG.info;
  const Icon = cfg.icon || Info;
  const iconCls = cfg.iconCls || 'text-medical-500';

  return (
    <div className={`flex items-start gap-3 min-w-[300px] max-w-sm p-4 rounded-xl border-l-4 shadow-lg bg-white animate-slide-in ${cfg.border}`}>
      <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${iconCls}`} />
      <p className="text-sm font-medium text-slate-800 flex-1">{message}</p>
      <button
        onClick={() => onClose(id)}
        className="text-slate-400 hover:text-slate-600 transition-colors flex-shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback(({ type = 'info', message, duration = 4000 }) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev.slice(-4), { id, type, message }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
    return id;
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      {createPortal(
        <div className="fixed top-4 right-4 z-[200] flex flex-col gap-3 pointer-events-none">
          {toasts.map(toast => (
            <div key={toast.id} className="pointer-events-auto">
              <ToastItem {...toast} onClose={removeToast} />
            </div>
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
