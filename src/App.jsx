import { useState } from 'react';
import { useStore } from './store.jsx';
import { Icon, NetBadge } from './ui.jsx';
import { File, Nouveau, Heure, Encaisser, Paye, Journal, Cloture } from './Caisse.jsx';
import { Choix, MaFile, Prestation } from './Coiffeur.jsx';
import { Direct, Comparer } from './Patron.jsx';

function Accueil() {
  const { go, dispatch, state, net } = useStore();
  const [confirm, setConfirm] = useState(false);
  const profiles = [
    { to: 'caisse', icon: 'till', title: 'Caisse', sub: 'File du jour et encaissement' },
    { to: 'coiffeur', icon: 'scissors', title: 'Coiffeur', sub: 'Ma file et prestation en cours' },
    { to: 'patron', icon: 'chart', title: 'Patron', sub: 'Recette en direct, tous les salons' },
  ];
  return (
    <div className="screen" style={{ paddingTop: 'calc(48px + env(safe-area-inset-top,0px))', gap: 36 }}>
      <div className="stack" style={{ gap: 12 }}>
        <div className="row" style={{ gap: 10 }}>
          <span className="dot" style={{ background: '#D8352A' }} />
          <span className="small mute">M'Badon · Espace hommes</span>
        </div>
        <div className="bebas" style={{ fontSize: 88, lineHeight: 0.85 }}>O<span style={{ color: '#D8352A' }}>'</span>BARBER</div>
        <p className="mute" style={{ margin: 0, lineHeight: 1.5, maxWidth: 280 }}>Votre salon dans votre poche. Choisissez votre poste pour commencer.</p>
      </div>
      <div className="stack" style={{ gap: 12 }}>
        {profiles.map((p) => (
          <button key={p.to} type="button" className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, textAlign: 'left' }} onClick={() => go(p.to)}>
            <span style={{ width: 48, height: 48, borderRadius: 12, background: '#434B5A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={p.icon} size={22} /></span>
            <span className="stack grow">
              <span className="bebas" style={{ fontSize: 28, lineHeight: 1 }}>{p.title}</span>
              <span className="small mute">{p.sub}</span>
            </span>
            <Icon name="next" color="#A9AEB8" />
          </button>
        ))}
      </div>
      <div className="stack" style={{ marginTop: 'auto', gap: 10 }}>
        {confirm ? (
          <div className="card" style={{ gap: 10 }}>
            <span style={{ fontWeight: 600 }}>Recommencer la démo depuis :</span>
            <div className="grid2">
              <button type="button" className="secondary" onClick={() => { dispatch({ type: 'reset', scenario: 'live', resetAt: Date.now() }); setConfirm(false); }}>15 h 20, salon plein</button>
              <button type="button" className="secondary" onClick={() => { dispatch({ type: 'reset', scenario: 'morning', resetAt: Date.now() }); setConfirm(false); }}>8 h 30, ouverture</button>
            </div>
            <button type="button" className="small mute" style={{ background: 'none', border: 0, minHeight: 36 }} onClick={() => setConfirm(false)}>Annuler</button>
          </div>
        ) : (
          <div className="between small mute">
            <NetBadge net={net} />
            <button type="button" className="row small mute" style={{ background: 'none', border: 0, minHeight: 44, gap: 6, padding: 0 }} onClick={() => setConfirm(true)}>
              <Icon name="reset" size={16} /> Recommencer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const { route, net } = useStore();
  const parts = route.split('-');
  let view;
  if (route === 'caisse') view = <File />;
  else if (route === 'caisse-nouveau') view = <Nouveau />;
  else if (route === 'caisse-heure') view = <Heure />;
  else if (route === 'caisse-journal') view = <Journal />;
  else if (route === 'caisse-cloture') view = <Cloture />;
  else if (route.startsWith('caisse-encaisser-')) view = <Encaisser n={+parts[2]} />;
  else if (route.startsWith('caisse-paye-')) view = <Paye n={+parts[2]} />;
  else if (route === 'coiffeur') view = <Choix />;
  else if (parts[0] === 'coiffeur' && parts[2] === 'prestation') view = <Prestation id={parts[1]} />;
  else if (parts[0] === 'coiffeur') view = <MaFile id={parts[1]} />;
  else if (route === 'patron') view = <Direct />;
  else if (route === 'patron-comparer') view = <Comparer />;
  else view = <Accueil />;
  const off = net.status === 'offline' && route !== 'accueil';
  return (
    <div className="phone" key={route}>
      {off && <div className="offbar" role="status">Hors ligne. Continuez : {net.pending ? `${net.pending} action${net.pending > 1 ? 's partiront' : ' partira'} au retour du réseau.` : 'tout sera envoyé au retour du réseau.'}</div>}
      {view}
    </div>
  );
}
