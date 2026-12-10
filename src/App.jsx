import { useState } from 'react';
import { useStore } from './store.jsx';
import { Ic, NetBadge, Ring } from './ui.jsx';
import { BARBERS, SCENES } from './data.js';
import Caisse from './Caisse.jsx';
import Coiffeur, { ChoixCoiffeur } from './Coiffeur.jsx';
import Patron from './Patron.jsx';
import Ticket from './Ticket.jsx';
import Carte from './Carte.jsx';
import Gestion from './Gestion.jsx';
import PilotHome from './PilotHome.jsx';

function Accueil() {
  const { go, dispatch } = useStore();
  const [confirm, setConfirm] = useState(false);
  let saved = null;
  try { saved = localStorage.getItem('obarber-coiffeur'); } catch {}
  const roles = [
    { to: 'caisse', icon: 'till', title: 'Caisse', sub: "La file, l'encaissement, la clôture" },
    { to: saved ? 'coiffeur-' + saved : 'coiffeur', icon: 'scissors', title: 'Coiffeur', sub: 'Mon client, Terminé, mon registre' },
    { to: 'patron', icon: 'chart', title: 'Patron', sub: 'La recette en direct, tous les salons' },
  ];
  return (
    <main className="app">
      <header className="top"><div className="logo">O’ BARBER</div><div className="hi"><small><NetBadge /></small><b>M'Badon · espace hommes</b></div></header>
      <section className="hero swap" style={{ height: 260 }}>
        <img src={SCENES[0]} alt="" />
        <div className="tx"><span className="chip acc">Démo en direct</span><h1>Tout le salon, <span>en direct</span>.</h1><div className="sub">Choisis le poste de ce téléphone.</div></div>
      </section>
      <section className="roles">
        {roles.map((r) => (
          <button key={r.title} type="button" className="role press" onClick={() => go(r.to)}>
            <span className="ic"><Ic name={r.icon} /></span>
            <span style={{ flex: 1 }}><b>{r.title}</b><span>{r.sub}</span></span>
            <Ic name="arrow" style={{ color: 'var(--mute)' }} />
          </button>
        ))}
      </section>
      <p style={{ color: 'var(--mute)', fontSize: 13, margin: '16px 4px 0', lineHeight: 1.5 }}>Le client, lui, n'a rien à installer : il scanne le QR de l'entrée, choisit sa coupe sur <a href="#carte" style={{ color: 'var(--accT)' }}>la carte</a> et prend son ticket.</p>
      <div style={{ marginTop: 24 }}>
        {confirm ? (
          <div className="card" style={{ display: 'grid', gap: 10 }}>
            <b>Recommencer la démo depuis :</b>
            <div className="pickbar" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 0 }}>
              <button type="button" className="btn ghost press" onClick={() => { dispatch({ type: 'reset', scenario: 'live', resetAt: Date.now() }); setConfirm(false); }}>15 h 20, salon plein</button>
              <button type="button" className="btn ghost press" onClick={() => { dispatch({ type: 'reset', scenario: 'morning', resetAt: Date.now() }); setConfirm(false); }}>8 h 30, ouverture</button>
            </div>
            <button type="button" className="linkbtn" onClick={() => setConfirm(false)}>Annuler</button>
          </div>
        ) : (
          <button type="button" className="linkbtn" style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={() => setConfirm(true)}><Ic name="reset" size={16} /> Recommencer la démo (tous les téléphones)</button>
        )}
      </div>
    </main>
  );
}

// Les identifiants du pilote contiennent des tirets (uuid) : on découpe la route avec soin.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
export function parseTicket(rest) {
  const m = rest.match(UUID);
  return m ? { sid: m[0], lid: rest.slice(m[0].length + 1) } : { n: +rest };
}

export default function App() {
  const { route, net, mode } = useStore();
  let view;
  if (route.startsWith('caisse')) view = <Caisse />;
  else if (route === 'coiffeur') view = <ChoixCoiffeur />;
  else if (route.startsWith('coiffeur-')) view = <Coiffeur id={route.slice(9)} />;
  else if (route.startsWith('patron')) view = <Patron />;
  else if (route.startsWith('gestion') && mode === 'pilot') view = <Gestion />;
  else if (route === 'carte' || route.startsWith('carte-')) view = <Carte />;
  else if (route.startsWith('ticket-')) { const t = parseTicket(route.slice(7)); view = <Ticket n={t.n} lid={t.lid} />; }
  else view = mode === 'pilot' ? <PilotHome /> : <Accueil />;
  const off = net.status === 'offline' && route !== 'accueil';
  return (
    <div key={route.split('-')[0]}>
      {off && <div className="offbar" role="status">Hors ligne. Continue : {net.pending ? `${net.pending} action${net.pending > 1 ? 's partiront' : ' partira'} au retour du réseau.` : 'tout sera envoyé au retour du réseau.'}</div>}
      {view}
    </div>
  );
}
