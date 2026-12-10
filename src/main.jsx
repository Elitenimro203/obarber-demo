import { createRoot } from 'react-dom/client';
import { useMemo } from 'react';
import { StoreProvider, reducer } from './store.jsx';
import { createPublicSync } from './pilot.js';
import { sb } from './sb.js';
import { LINKS } from './data.js';
import App, { parseTicket } from './App.jsx';
import PilotRoot from './Pilot.jsx';
import './styles.css';

// Trois façons d'ouvrir l'appli :
// - par défaut (ou ?demo) : la démo avec données fictives, comme avant ;
// - #carte-<salon> / #ticket-<salon>-<n> : le client, sans compte ;
// - ?pilote : le pilote (connexion du salon, puis code à 4 chiffres).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
// L'adresse principale reste la démo tant que le pilote n'a pas démarré au salon.
// Un téléphone ouvert une fois avec ?pilote reste en pilote (même installé sur l'écran d'accueil).
const q = new URLSearchParams(location.search);
try { if (q.has('pilote')) localStorage.setItem('obarber-mode', 'pilote'); if (q.has('demo')) localStorage.removeItem('obarber-mode'); } catch {}
let wantPilot = false;
try { wantPilot = localStorage.getItem('obarber-mode') === 'pilote'; } catch {}
let publicSid = null;
if (sb && hash.startsWith('carte-') && UUID.test(hash.slice(6))) publicSid = hash.slice(6, 42);
else if (sb && hash.startsWith('ticket-')) publicSid = parseTicket(hash.slice(7)).sid || null;
const isDemo = !sb || (!publicSid && !wantPilot);

function Public({ sid }) {
  const sync = useMemo(() => createPublicSync(reducer, sid), [sid]);
  LINKS.carte = () => '#carte-' + sid;
  LINKS.ticket = (t) => '#ticket-' + sid + '-' + t.lid;
  return <StoreProvider sync={sync} mode="public"><App /></StoreProvider>;
}

const root = createRoot(document.getElementById('root'));
if (isDemo) root.render(<StoreProvider><App /></StoreProvider>);
else if (publicSid) root.render(<Public sid={publicSid} />);
else root.render(<PilotRoot />);

// Installation sur l'écran d'accueil du téléphone (ignoré là où ce n'est pas permis).
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('./sw.js').catch(() => {}); } catch {}
}
