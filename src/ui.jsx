import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';

const P = {
  back: <path d="M15 6l-6 6 6 6" />,
  next: <path d="M9 6l6 6-6 6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  swap: <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  check: <path d="M4 12l5 5L20 6" />,
  warn: <><path d="M12 3l9 16H3z" /><path d="M12 10v4M12 17h.01" /></>,
  till: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h3" /></>,
  scissors: <><circle cx="6" cy="7" r="3" /><circle cx="6" cy="17" r="3" /><path d="M8.5 8.5L20 18M8.5 15.5L20 6" /></>,
  chart: <path d="M4 19V10M10 19V5M16 19v-6M22 19H2" />,
  down: <path d="M6 9l6 6 6-6" />,
  cash: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>,
  qr: <><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><path d="M14 14h2v2M20 14v6h-6" /></>,
  mobile: <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  reset: <><path d="M4 4v6h6" /><path d="M20 12A8 8 0 0 0 5.3 7.6L4 10M4 12a8 8 0 0 0 14.7 4.4" /></>,
};

export function Icon({ name, size = 20, color = 'currentColor', width = 1.8 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      {P[name]}
    </svg>
  );
}

export function ProfileChip({ label }) {
  const { go } = useStore();
  return (
    <button type="button" className="chip" aria-label="Changer de profil" onClick={() => go('accueil')}>
      <Icon name="swap" size={16} />
      {label}
    </button>
  );
}

export function Back({ to, label = 'Retour', icon = 'back' }) {
  const { go } = useStore();
  return (
    <button type="button" className="round" aria-label={label} onClick={() => go(to)}>
      <Icon name={icon} size={icon === 'close' ? 18 : 20} />
    </button>
  );
}

export function Toast({ text, onDone }) {
  useEffect(() => {
    if (!text) return;
    const id = setTimeout(onDone, 3200);
    return () => clearTimeout(id);
  }, [text, onDone]);
  if (!text) return null;
  return (
    <div className="toast" role="status">
      <Icon name="check" color="#1f7a4c" width={2.4} />
      {text}
    </div>
  );
}

// Message de confirmation transmis d'un écran à l'autre (ex. « #19 ajouté »).
let pending = '';
export const flash = (t) => { pending = t; };
export function useFlash() {
  const [t, setT] = useState(() => { const x = pending; pending = ''; return x; });
  return [t, () => setT('')];
}

// État de la liaison entre les téléphones du salon.
export function netText(net) {
  const p = net.peers || {};
  const n = p.total || 1;
  if (net.status === 'local') return { color: '#A9AEB8', text: 'Démo sur ce téléphone seulement' };
  if (net.status === 'connecting') return { color: '#A9AEB8', text: 'Connexion au salon…' };
  if (net.status === 'offline') return { color: '#E8A33D', text: net.pending ? `Hors ligne · ${net.pending} action${net.pending > 1 ? 's' : ''} en attente, envoyée${net.pending > 1 ? 's' : ''} au retour du réseau` : 'Hors ligne · vous pouvez continuer à noter' };
  return { color: '#5BC08A', text: `En direct · ${n} téléphone${n > 1 ? 's' : ''} connecté${n > 1 ? 's' : ''}` };
}
export function NetBadge({ net }) {
  const t = netText(net);
  return (
    <span className="row small" style={{ gap: 8, color: net.status === 'offline' ? '#E8A33D' : '#A9AEB8' }} role="status">
      <span className={'dot' + (net.status === 'live' ? ' pulse' : '')} style={{ background: t.color }} />{t.text}
    </span>
  );
}
