import React, { useRef } from 'react';

export default function OtpInput({ value = '', onChange, length = 6, disabled = false }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  const focusAt = (index) => {
    const el = inputsRef.current[index];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleChange = (index, raw) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) return;

    const next = [...digits];
    if (clean.length > 1) {
      clean
        .slice(0, length - index)
        .split('')
        .forEach((ch, offset) => {
          next[index + offset] = ch;
        });
      onChange(next.join(''));
      focusAt(Math.min(index + clean.length, length - 1));
      return;
    }

    next[index] = clean;
    onChange(next.join(''));
    if (index < length - 1) focusAt(index + 1);
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = '';
        onChange(next.join(''));
      } else if (index > 0) {
        next[index - 1] = '';
        onChange(next.join(''));
        focusAt(index - 1);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      focusAt(index - 1);
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      focusAt(index + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    focusAt(Math.min(pasted.length, length - 1));
  };

  return (
    <div className="flex items-center justify-between gap-2" onPaste={handlePaste}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => (inputsRef.current[i] = el)}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={length}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          className={`h-12 w-full rounded-xl border bg-slate-900/80 text-center font-mono text-lg font-bold text-white transition-all focus:outline-none focus:ring-2 disabled:opacity-50 ${
            digit
              ? 'border-brand-500/80 ring-brand-500/20'
              : 'border-slate-700/80 focus:border-brand-500 focus:ring-brand-500/20'
          }`}
        />
      ))}
    </div>
  );
}