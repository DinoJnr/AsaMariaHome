import { useEffect, useRef } from 'react';

const TOKEN_KEYS = [
  'asamariahome_token',
  'asamaria_partner_auth_token',
  'superbase_token',
  'token',
  'user',
  'supabase_user',
];

export function useIdleLogout({
  timeoutMs = 60 * 60 * 1000, // 60m default (pass 15 * 60 * 1000 for Admin/Staff)
  loginPath = '/login',
  enabled = true,
  onLogout,
}) {
  const timerRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;

    const logout = () => {
      TOKEN_KEYS.forEach((key) => localStorage.removeItem(key));
      if (onLogout) {
        onLogout();
      }
      if (window.location.pathname !== loginPath) {
        window.location.replace(`${loginPath}?expired=true`);
      }
    };

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(logout, timeoutMs);
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [timeoutMs, loginPath, enabled, onLogout]);
}