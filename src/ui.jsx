import { useEffect, useRef, useState, useCallback } from 'react';
import { useStore } from './store.jsx';

const P = {
  scissors: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" /></>,
  clipper: <path d="M8 3h8v3H8zM7 6h10l-1 13a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM10 10v6M14 10v6" />,
  beard: <path d="M4 7c0 7 3 13 8 13s8-6 8-13M4 7c2 3 5 4 8 4s6-1 8-4M9 15c1 .7 2 1 3 1s2-.3 3-1" />,
  combo: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20" /><path d="M16 9c0 2 1.5 4 3.5 4" /></>,
  kid: <><circle cx="12" cy="8" r="4" /><path d="M5 21c.8-4 3.6-6 7-6s6.2 2 7 6" /><path d="M10.5 8.5h.01M13.5 8.5h.01" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  home: <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  bell: <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" />,
  chair: <path d="M7 11V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6M5 11h14v4H5zM8 15v6M16 15v6" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  pin: <><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  ticket: <><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z" /><path d="M14 5v14" strokeDasharray="2 2" /></>,
  till: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h3" /></>,
  swap: <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
  reset: <><path d="M4 4v6h6" /><path d="M20 12A8 8 0 0 0 5.3 7.6L4 10M4 12a8 8 0 0 0 14.7 4.4" /></>,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  locks: <path d="M7 3v18M12 3v18M17 3v18M7 7l-1.5 1.5M7 12l1.5 1.5M12 6l1.5 1.5M12 11l-1.5 1.5M17 8l1.5 1.5M17 14l-1.5 1.5" />,
  braid: <path d="M9 3c3 3 3 3 6 6M15 3c-3 3-3 3-6 6M9 9c3 3 3 3 6 6M15 9c-3 3-3 3-6 6M9 15c3 3 3 3 6 6M15 15c-3 3-3 3-6 6" />,
  drop: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />,
  book: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 21V5M9 7h6" /></>,
  minus: <path d="M5 12h14" />,
  undo: <path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
};

export function Ic({ name, size, style, className = 'i' }) {
  return <svg className={className} style={size ? { width: size, height: size, ...style } : style} viewBox="0 0 24 24" aria-hidden="true">{P[name]}</svg>;
}

export const buzz = (p = 12) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

export function Logo() {
  const { go } = useStore();
  return <button type="button" className="logo press" onClick={() => go('accueil')} aria-label="Changer de poste">O’ BARBER</button>;
}

export function NetBadge() {
  const { net } = useStore();
  const p = net.peers || {};
  if (net.status === 'local') return <span className="netb wait"><i />Démo sur ce téléphone seulement</span>;
  if (net.status === 'offline') return <span className="netb off"><i />Hors ligne</span>;
  if (net.status !== 'live') return <span className="netb wait"><i />Connexion…</span>;
  return <span className="netb"><i />En direct · {p.total || 1} téléphone{(p.total || 1) > 1 ? 's' : ''}</span>;
}

// Anneau de temps autour d'un portrait.
export function Ring({ img, pc = 0, free, r = 34, size = 76 }) {
  const C = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`}><circle className="bg" cx={size / 2} cy={size / 2} r={r} /><circle className="fg" cx={size / 2} cy={size / 2} r={r} strokeDasharray={C} strokeDashoffset={free ? 0 : C * (1 - Math.min(1, Math.max(0, pc)))} /></svg>
      {img && <img src={img} alt="" />}
    </div>
  );
}

export function Sheet({ open, onClose, children }) {
  const ref = useRef(null);
  const y0 = useRef(null);
  useEffect(() => { if (open) buzz(); }, [open]);
  return (
    <>
      <div className={'scrim' + (open ? ' on' : '')} onClick={onClose} />
      <section ref={ref} className={'sheet' + (open ? ' on' : '')}
        onTouchStart={(e) => { if (ref.current.scrollTop <= 0) y0.current = e.touches[0].clientY; }}
        onTouchMove={(e) => { if (y0.current === null) return; const dy = e.touches[0].clientY - y0.current; if (dy > 0) { ref.current.style.transition = 'none'; ref.current.style.transform = `translateY(${dy}px)`; } }}
        onTouchEnd={(e) => { if (y0.current === null) return; const dy = e.changedTouches[0].clientY - y0.current; ref.current.style.transition = ''; ref.current.style.transform = ''; y0.current = null; if (dy > 90) onClose(); }}>
        <div className="grab" />
        {open && children}
      </section>
    </>
  );
}

export function useToast() {
  const [t, setT] = useState(null);
  const timer = useRef(null);
  const show = useCallback((title, sub) => { buzz(18); setT({ title, sub, k: Date.now() }); clearTimeout(timer.current); timer.current = setTimeout(() => setT(null), 2400); }, []);
  const node = (
    <div className={'toast' + (t ? ' on' : '')} role="status">
      <div className="ck"><Ic name="check" style={{ stroke: '#0B1A12', strokeWidth: 3 }} /></div>
      <div><b>{t?.title}</b><span>{t?.sub}</span></div>
    </div>
  );
  return [node, show];
}

export function Nav({ items }) {
  return (
    <nav className="nav">
      {items.map((it) => (
        <button key={it.label} type="button" className={'press' + (it.plus ? ' plus' : '') + (it.on ? ' on' : '')} aria-label={it.label} onClick={it.onClick}><Ic name={it.icon} /></button>
      ))}
    </nav>
  );
}

export const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export const today = () => DAYS[new Date().getDay()];

export function Field({ label, hint, children }) {
  return <label className="fld"><span>{label}</span>{children}{hint && <em>{hint}</em>}</label>;
}
