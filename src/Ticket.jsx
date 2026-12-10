import { useEffect, useRef, useState } from 'react';
import { useStore } from './store.jsx';
import { BARBERS, SCENES, plan, total, label, money, clock, barberName } from './data.js';
import { Ic, useToast, buzz } from './ui.jsx';

// Page du client : ouverte par QR ou lien WhatsApp, sans compte ni installation.
export default function Ticket({ n }) {
  const { state, now } = useStore();
  const [toastNode, toast] = useToast();
  const [notify, setNotify] = useState(false);
  const t = state.tickets.find((x) => x.n === n);
  const p = plan(state, now);
  const waiting = state.tickets.filter((x) => x.status === 'waiting');
  const me = t && t.status === 'waiting' ? p.eta[n] : null;
  const ahead = me ? waiting.filter((x) => x.n !== n && (p.eta[x.n].at < me.at || (p.eta[x.n].at === me.at && x.n < n))).length : 0;
  const barberFree = me && !state.tickets.some((x) => x.status === 'service' && x.barber === me.barber);
  const turn = !!me && ahead === 0 && barberFree;
  const stage = !t ? 0 : t.status === 'waiting' ? (turn || ahead === 0 || me.at - now <= 10 ? 1 : 0) : t.status === 'service' ? 2 : 3;
  const last = useRef(stage);
  useEffect(() => {
    if (stage === last.current) return;
    if (stage === 1) toast(notify ? 'Message WhatsApp envoyé' : 'Ton tour approche', 'Rapproche-toi du salon');
    if (stage === 2) toast('Tu es au fauteuil', 'Bonne coupe !');
    if (stage === 3) toast('Merci !', 'Règle à la caisse');
    last.current = stage;
  }, [stage, notify, toast]);
  useEffect(() => { if (turn) buzz([30, 80, 30, 80, 30]); }, [turn]);

  if (!t) return (
    <div className="pg-tk"><main className="app"><header className="top"><div className="logo">O’ BARBER</div><div className="hi"><small>M'Badon · espace hommes</small><b>Ticket introuvable</b></div></header><div className="empty" style={{ marginTop: 20 }}>Ce ticket n'existe pas ou la journée a été remise à zéro. Demande à l'accueil.</div></main></div>
  );
  const b = BARBERS.find((x) => x.id === (t.barber || me?.barber));
  const R = 42, C = 2 * Math.PI * R;
  const left = me ? Math.max(0, Math.ceil(me.at - now)) : 0;

  return (
    <div className={'pg-tk' + (turn ? ' myturn' : '')}>
      <main className="app">
        <header className="top"><div className="logo">O’ BARBER</div><div className="hi"><small>M'Badon · espace hommes</small><b>Ton ticket</b></div></header>
        <section className="hero swap"><img src={SCENES[1]} alt="" /><div className="tx" style={{ top: 14, bottom: 'auto', left: 14 }}><span className="chip"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><i style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--green)' }} /> Mis à jour en direct</span></span></div></section>
        <section className="tk">
          <div className="row">
            <div><small>Ton numéro</small><div className="no"><em>Nº</em>{t.n}</div></div>
            <div className="ring"><svg viewBox="0 0 96 96"><circle className="bg" cx="48" cy="48" r={R} /><circle className="fg" cx="48" cy="48" r={R} strokeDasharray={C} strokeDashoffset={me ? C * Math.min(1, ahead / 4) : 0} /></svg><div className="in"><div><b>{me ? ahead : '✓'}</b><span>{me ? (ahead === 0 ? "c'est toi" : 'avant toi') : t.status === 'service' ? 'au fauteuil' : 'terminé'}</span></div></div></div>
          </div>
          <div className="cut" />
          {me ? (<><small>Passage estimé</small><div className="eta"><b>{turn ? 'maintenant' : 'vers ' + clock(me.at)}</b><span>{turn ? '' : `dans ${left} min`}</span></div></>)
            : t.status === 'service' ? (<><small>En cours</small><div className="eta"><b>chez {barberName(t.barber)}</b></div></>)
            : (<><small>{t.status === 'paid' ? 'Réglé' : 'À régler à la caisse'}</small><div className="eta"><b>{money(total(t))} F</b><span>{t.status === 'paid' ? 'merci, à bientôt' : 'espèces, Wave, OM ou MTN'}</span></div></>)}
          <div className="meta">
            <span className="chip"><Ic name={t.items[0].icon || 'scissors'} size={14} /> {label(t)}</span>
            {b && <span className="chip"><img src={b.img} alt="" /> avec {b.name}</span>}
            <span className="chip">{money(total(t))} F</span>
          </div>
          <div className="steps">{['Dans la file', 'Bientôt', 'Au fauteuil', 'Terminé'].map((s, i) => <div key={s} className={i <= stage ? 'on' : ''}><i /><span>{s}</span></div>)}</div>
          <div className="turn"><b>C'est ton tour</b><span>Présente-toi à l'accueil, {b?.name} t'attend.</span></div>
        </section>

        {t.status === 'waiting' && (<>
          <div className="sec"><h2>Tu peux sortir</h2><span>on te prévient</span></div>
          <section className="card">
            <div className="notify"><div className="ic"><Ic name="phone" /></div><div className="t"><b>Me prévenir sur WhatsApp</b><span>Un message quand ton tour approche</span></div><button type="button" className={'sw press' + (notify ? ' on' : '')} aria-label="Me prévenir sur WhatsApp" onClick={() => { setNotify(!notify); buzz(); if (!notify) toast("C'est noté", 'On te prévient sur WhatsApp'); }} /></div>
            <div className="legal">Ton numéro sert seulement à te prévenir aujourd'hui. Il est effacé ce soir, sauf si tu acceptes la fidélité à la caisse. Dans cette démo, aucun message n'est réellement envoyé.</div>
          </section>
        </>)}

        <div className="sec"><h2>Les prix</h2><span>affichés au salon</span></div>
        <section className="card" style={{ padding: '4px 16px' }}>
          {[['Coupe homme', 2000], ['Coupe enfant', 1000], ['Barbe', 1000], ['Coupe + barbe', 3000]].map(([a, x]) => <div key={a} className="price"><span>{a}</span><b>{money(x)} F</b></div>)}
        </section>
        <div className="foot">Pas d'appli à installer · ce ticket expire ce soir<br />Espèces, Wave, Orange Money et MTN acceptés</div>
      </main>
      {toastNode}
    </div>
  );
}
