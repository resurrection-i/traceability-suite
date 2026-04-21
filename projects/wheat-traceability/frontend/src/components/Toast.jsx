import { createContext, useContext, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const CONFIG = {
  success: { icon: CheckCircle, border: 'border-emerald-500', iconCls: 'text-emerald-500' },
  error: { icon: XCircle, border: 'border-rose-500', iconCls: 'text-rose-500' },
  warning: { icon: AlertTriangle, border: 'border-amber-500', iconCls: 'text-amber-500' },
  info: { icon: Info, border: 'border-wheat-500', iconCls: 'text-wheat-600' },
};

function ToastItem({ id, type = 'info', message, onClose }) {
  const cfg = CONFIG[type] || CONFIG.info;
  const Icon = cfg.icon || Info;

  return (
    <div className={`flex min-w-[300px] max-w-sm items-start gap-3 rounded-xl border-l-4 bg-white p-4 shadow-lg animate-slide-in ${cfg.border}`}>
      <Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${cfg.iconCls}`} />
      <p className="flex-1 text-sm font-medium text-slate-800">{message}</p>
      <button onClick={() => onClose(id)} className="flex-shrink-0 text-slate-400 transition hover:text-slate-600">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback(({ type = 'info', message, duration = 4000 }) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-4), { id, type, message }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
    return id;
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed right-4 top-4 z-[200] flex flex-col gap-3">
          {toasts.map((toast) => (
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
