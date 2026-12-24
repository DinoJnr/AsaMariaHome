import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, X, Loader2, AlertCircle } from 'lucide-react';

/**
 * Shared PIN confirmation modal. Drop it in any page and control it with state.
 *
 * Props
 *  open           boolean            show / hide
 *  onClose        () => void         called on Cancel, X, Esc, backdrop click, and after success
 *  onConfirm      (pin) => Promise   do the real action here. THROW to show an error and clear the boxes.
 *  title          string
 *  description    string
 *  details        [{ label, value }] what the person is approving (amount, bank, property...)
 *  confirmLabel   string             default "Confirm"
 *  length         number             default 4 (matches the backend's 4-digit PIN rule)
 *  closeOnSuccess boolean            default true
 *  autoSubmit     boolean            default true: confirms as soon as the last digit is typed
 *  variant        'light' | 'dark'   default 'light'. Use 'dark' on the dark slate/emerald pages.
 */
const THEMES = {
  light: {
    backdrop: 'bg-slate-900/40',
    card: 'bg-white border-slate-100',
    icon: 'bg-brand-600/10 text-brand-600',
    title: 'text-slate-900',
    desc: 'text-slate-500',
    close: 'text-slate-400 hover:text-slate-600',
    dl: 'bg-slate-50 border-slate-100 divide-slate-100',
    dt: 'text-slate-500',
    dd: 'text-slate-900',
    digit: 'text-slate-900 focus:border-brand-600 focus:ring-brand-600/15',
    digitEmpty: 'border-slate-200 bg-white',
    digitFilled: 'border-slate-300 bg-slate-50',
    digitError: 'border-rose-300 bg-rose-50/40',
    error: 'text-rose-600',
    cancel: 'border-slate-200 text-slate-600 hover:bg-slate-50',
    confirm: 'bg-brand-600 hover:brightness-95 text-white',
  },
  dark: {
    backdrop: 'bg-slate-950/80',
    card: 'bg-slate-900 border-slate-800',
    icon: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    title: 'text-slate-100',
    desc: 'text-slate-400',
    close: 'text-slate-400 hover:text-white',
    dl: 'bg-slate-950 border-slate-800 divide-slate-800',
    dt: 'text-slate-500',
    dd: 'text-slate-200',
    digit: 'text-slate-100 focus:border-emerald-500 focus:ring-emerald-500/20',
    digitEmpty: 'border-slate-800 bg-slate-950',
    digitFilled: 'border-slate-700 bg-slate-800',
    digitError: 'border-rose-500/50 bg-rose-500/10',
    error: 'text-rose-400',
    cancel: 'border-slate-700 text-slate-300 hover:bg-slate-800',
    confirm: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  },
};

export default function TransactionPinModal({
  open,
  onClose,
  onConfirm,
  title = 'Confirm with your PIN',
  description = 'Enter your 4-digit transaction PIN to continue.',
  details = [],
  confirmLabel = 'Confirm',
  length = 4,
  closeOnSuccess = true,
  autoSubmit = true,
  variant = 'light',
}) {
  const t = THEMES[variant] || THEMES.light;
  const empty = () => Array(length).fill('');
  const [digits, setDigits] = useState(empty);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const inputs = useRef([]);

  // Reset every time it opens, and wipe the PIN from memory when it closes
  useEffect(() => {
    if (!open) return undefined;
    setDigits(empty());
    setError('');
    setLoading(false);
    const timer = setTimeout(() => inputs.current[0]?.focus(), 60);
    return () => {
      clearTimeout(timer);
      setDigits(empty());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, length]);

  // Lock page scroll + Esc to close
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, loading, onClose]);

  const pin = digits.join('');
  const submitRef = useRef(null);

  // Confirm automatically as soon as the last digit is typed
  useEffect(() => {
    if (autoSubmit && open && pin.length === length) submitRef.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  if (!open) return null;

  const complete = pin.length === length;

  const setAt = (i, v) => setDigits((d) => d.map((x, idx) => (idx === i ? v : x)));

  const handleChange = (i, e) => {
    const v = e.target.value.replace(/\D/g, '');
    if (!v) {
      setAt(i, '');
      return;
    }
    setError('');
    // Handles typing, pasting and autofill of several digits at once
    const chars = v.split('').slice(0, length - i);
    setDigits((d) => {
      const next = [...d];
      chars.forEach((c, k) => {
        next[i + k] = c;
      });
      return next;
    });
    inputs.current[Math.min(i + chars.length, length - 1)]?.focus();
  };

  const submit = async () => {
    if (!complete || loading) return;
    setLoading(true);
    setError('');
    try {
      await onConfirm?.(pin);
      if (closeOnSuccess) onClose?.();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not confirm. Try again.');
      setDigits(empty());
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
      setTimeout(() => inputs.current[0]?.focus(), 0);
    } finally {
      setLoading(false);
    }
  };

  submitRef.current = submit;

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      setAt(i - 1, '');
      inputs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && i > 0) {
      inputs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowRight' && i < length - 1) {
      inputs.current[i + 1]?.focus();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm ${t.backdrop}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose?.();
      }}
    >
      <style>{`
        @keyframes asaPop { from { opacity: 0; transform: translateY(6px) scale(.98); } to { opacity: 1; transform: none; } }
        @keyframes asaShake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        @media (prefers-reduced-motion: no-preference) {
          .asa-pop { animation: asaPop .16s ease-out; }
          .asa-shake { animation: asaShake .35s ease-in-out; }
        }
      `}</style>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="asa-pin-title"
        className={`asa-pop w-full max-w-sm rounded-2xl border shadow-xl p-6 ${t.card}`}
      >
        <div className="flex items-start justify-between">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.icon}`}>
            <ShieldCheck className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className={`p-1 disabled:opacity-40 ${t.close}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3 id="asa-pin-title" className={`mt-4 text-base font-bold ${t.title}`}>
          {title}
        </h3>
        <p className={`mt-1 text-sm leading-relaxed ${t.desc}`}>{description}</p>

        {details.length > 0 && (
          <dl className={`mt-4 rounded-xl border divide-y ${t.dl}`}>
            {details.map((d) => (
              <div key={d.label} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                <dt className={t.dt}>{d.label}</dt>
                <dd className={`font-semibold text-right tabular-nums break-all ${t.dd}`}>{d.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className={`mt-6 flex justify-center gap-3 ${shaking ? 'asa-shake' : ''}`}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (inputs.current[i] = el)}
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              aria-label={`PIN digit ${i + 1}`}
              value={d}
              disabled={loading}
              onChange={(e) => handleChange(i, e)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onFocus={(e) => e.target.select()}
              className={`w-12 h-14 text-center text-xl font-semibold rounded-xl border outline-none transition-colors focus:ring-4 disabled:opacity-60 ${t.digit} ${
                error ? t.digitError : d ? t.digitFilled : t.digitEmpty
              }`}
            />
          ))}
        </div>

        <div className="mt-3 h-4 flex items-center justify-center">
          {error && (
            <p role="alert" className={`flex items-center gap-1.5 text-xs font-medium ${t.error}`}>
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className={`py-3 rounded-xl border text-sm font-semibold disabled:opacity-50 ${t.cancel}`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!complete || loading}
            className={`py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed ${t.confirm}`}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}