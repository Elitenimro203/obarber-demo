import { useState } from 'react';
import { useStore } from './store.jsx';
import { SALON, BARBERS, EXTRAS, SCENES, item, priceOf, plan, total, label, who, money, clock, duration } from './data.js';
import { Ic, Ring, Sheet, useToast, Nav, buzz, today, NetBadge } from './ui.jsx';

export function ChoixCoiffeur() {
  const { go } = useStore();
  return (
    <main className="app">
      <header className="top"><button type="button" className="logo press" onClick={() => go('accueil')}>O’ BARBER</button><div className="hi"><small><NetBadge /></small><b>Qui es-tu ?</b></div></header>
      <div className="sec"><h2>Choisis ton nom</h2><span>une seule fois sur ce téléphone</span></div>
      <section className="team">
        {BARBERS.map((b) => (
          <button type="button" key={b.id} className="bar free press" onClick={() => { try { localStorage.setItem('obarber-coiffeur', b.id); } catch {} go('coiffeur-' + b.id); }}>
            <Ring img={b.img} free /><div className="nm">{b.name}</div><div className="st">Fauteuil {b.chair}</div>
          </button>
        ))}
      </section>
    </main>
  );
}

export default function Coiffeur({ id }) {
  const { state, dispatch, now, go, mode, setActor } = useStore();
  const [toastNode, toast] = useToast();
  const [doneOpen, setDoneOpen] = useState(false);
  const [avail, setAvail] = useState(true);
  const me = BARBERS.find((b) => b.id === id);
  if (!me) return <ChoixCoiffeur />;
  const p = plan(state, now);
  const cur = state.tickets.find((t) => t.status === 'service' && t.barber === id);
  const mine = state.tickets.filter((t) => t.status === 'waiting' && p.eta[t.n]?.barber === id).sort((a, b) => p.eta[a.n].at - p.eta[b.n].at);
  const call = !cur ? mine[0] : null;
  const queue = cur ? mine : mine.slice(1);
  const reg = state.tickets.filter((t) => t.barber === id && (t.status === 'topay' || t.status === 'paid')).sort((a, b) => b.finished - a.finished);
  const minutes = reg.reduce((s, t) => s + Math.max(0, (t.finished || 0) - (t.started || 0)), 0);
  const R = 68, C = 2 * Math.PI * R;
  let arc = 0, big = '0', lab = 'en attente';
  if (cur) { const d = duration(cur), left = cur.started + d - now; arc = C * (1 - Math.min(1, (now - cur.started) / d)); big = left > 0 ? String(Math.ceil(left)) : '+' + Math.floor(-left); lab = left > 0 ? 'min restantes' : 'min de plus'; }
  else if (call) { big = String(call.n); lab = 'appelle'; }
  const heroKey = cur ? cur.n : call ? call.n : 0;

  return (
    <div className="pg-coif">
      <main className="app">
        <header className="top">
          <button type="button" className="press" onClick={() => go('accueil')} aria-label="Changer de poste" style={{ padding: 0 }}><img className="me" src={me.img} alt="" /></button>
          <div className="hi"><small>Fauteuil {me.chair} · {SALON.name}</small><b>{me.name}</b></div>
          <button type="button" className={'avail press' + (avail ? '' : ' off')} onClick={() => { setAvail(!avail); buzz(); toast(avail ? 'Pause enregistrée' : 'Tu es disponible', avail ? 'La caisse le voit' : 'La caisse peut t\'envoyer des clients'); }}><i />{avail ? 'Disponible' : 'En pause'}</button>
        </header>

        <section className={'hero swap' + (cur ? '' : ' idle')} key={heroKey}>
          <img src={SCENES[(heroKey + 2) % SCENES.length]} alt="" />
          <div className="timer"><svg viewBox="0 0 150 150"><circle className="bg" cx="75" cy="75" r={R} /><circle className="fg" cx="75" cy="75" r={R} strokeDasharray={C} strokeDashoffset={arc} /></svg><div className="in"><div><b>{big}</b><small>{lab}</small></div></div></div>
          <div className="tx">
            {cur ? (<>
              <span className="chip acc"><Ic name={cur.items[0].icon || 'scissors'} size={14} /> {label(cur)}</span> <span className="chip">depuis {clock(cur.started)}</span>
              <h1>Nº {cur.n} au <span>fauteuil</span></h1><div className="sub">{who(cur)} · fin prévue vers {clock(cur.started + duration(cur))}</div>
            </>) : call ? (<>
              <span className="chip acc"><Ic name={call.items[0].icon || 'scissors'} size={14} /> {label(call)}</span> <span className="chip">{call.pref === id ? "t'a demandé" : 'premier libre'}</span>
              <h1>Appelle le <span>Nº {call.n}</span></h1><div className="sub">{who(call)} · il attend à l'accueil</div>
            </>) : (<>
              <span className="chip">Fauteuil libre</span><h1>Personne pour <span>toi</span></h1><div className="sub">La caisse t'enverra le prochain client</div>
            </>)}
          </div>
        </section>
        {cur ? <button type="button" className="cta big press" onClick={() => setDoneOpen(true)}><Ic name="check" /> Terminé</button>
          : call ? <button type="button" className="cta big white press" onClick={() => { dispatch({ type: 'take', n: call.n, barber: id }); buzz([10, 40, 10]); toast(`Nº ${call.n} commencé`, 'La caisse et le patron le voient'); }}><Ic name="scissors" /> Il est installé, je commence</button>
          : <button type="button" className="cta big press" disabled>En attente d'un client</button>}

        <div className="sec"><h2>Ensuite pour toi</h2><span>{queue.length ? `${queue.length} en file` : ''}</span></div>
        <section>
          {queue.length ? (
            <div className="next"><div className="no">{queue[0].n}</div><div className="t"><b>{who(queue[0])}</b><span>{label(queue[0])} · {queue[0].pref === id ? "t'a demandé" : 'premier libre'}</span></div><div className="h">{clock(p.eta[queue[0].n].at)}<span>{queue[1] ? 'puis Nº ' + queue[1].n : ''}</span></div></div>
          ) : <div className="empty">Rien après pour le moment.</div>}
        </section>

        <div className="sec"><h2>Ma journée</h2><span>{today().toLowerCase()}</span></div>
        <section className="day"><div className="kpi acc"><b>{reg.length}</b><span>clients faits</span></div><div className="kpi"><b>{clock(minutes).replace('0 h ', '') + (minutes < 60 ? ' min' : '')}</b><span>au fauteuil</span></div></section>

        <div className="sec"><h2>Mon registre</h2><span>remplace le cahier</span></div>
        <section className="reg">
          {reg.map((t) => (
            <div key={t.n} className="r"><div className="tm">{clock(t.finished)}</div><div className="ic"><Ic name={t.items[0].icon || 'scissors'} /></div><div className="t"><b>Nº {t.n} · {label(t)}</b><span>{Math.round((t.finished || 0) - (t.started || 0))} min</span></div>{t.status === 'paid' ? <span className="ok">Encaissé</span> : <span className="wt">À la caisse</span>}</div>
          ))}
          {!reg.length && <div className="empty">Ton premier client apparaîtra ici.</div>}
        </section>
      </main>

      <Nav items={[
        { icon: 'chair', label: 'Mon client', on: true, onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
        { icon: 'list', label: 'Registre', onClick: () => document.querySelector('.reg')?.scrollIntoView({ behavior: 'smooth' }) },
        { icon: 'plus', label: 'Terminé', plus: true, onClick: () => cur && setDoneOpen(true) },
        mode === 'pilot' ? { icon: 'user', label: "Changer d'utilisateur", onClick: () => setActor(null) } : { icon: 'user', label: 'Changer de coiffeur', onClick: () => go('coiffeur') },
        { icon: 'swap', label: 'Changer de poste', onClick: () => go('accueil') },
      ]} />

      <Sheet open={doneOpen && !!cur} onClose={() => setDoneOpen(false)}>
        {cur && <DoneSheet t={cur} id={id} done={() => { setDoneOpen(false); toast(`Nº ${cur.n} envoyé à la caisse`, `${label(cur)} · ${money(total(cur))} F`); }} />}
      </Sheet>
      {toastNode}
    </div>
  );
}

function DoneSheet({ t, id, done }) {
  const { state, dispatch } = useStore();
  return (<>
    <h3>Terminé <span style={{ color: 'var(--accT)' }}>· Nº {t.n}</span></h3><div className="sub">Vérifie la prestation, la caisse reçoit le reste.</div>
    <div className="lab">Prestation faite</div>
    <div className="svc">
      {t.items.map((it, i) => (
        <button type="button" key={i} className="sv sel press" onClick={() => t.items.length > 1 && dispatch({ type: 'removeItem', n: t.n, index: i })}>
          <div className="ic"><Ic name={it.icon || 'scissors'} /></div><b>{it.name}</b><span>{t.items.length > 1 ? 'retirer' : money(it.price) + ' F'}</span>
        </button>
      ))}
    </div>
    <div className="lab">En plus</div>
    <div className="svc">
      {EXTRAS.map((x) => (
        <button type="button" key={x.id} className="sv press" onClick={() => { dispatch({ type: 'addItem', n: t.n, item: item(state, x) }); buzz(); }}>
          <div className="ic"><Ic name="plus" /></div><b>{x.name}</b><span>{money(priceOf(state, x))} F</span>
        </button>
      ))}
    </div>
    <div className="amt">{money(total(t))}<small> FCFA</small></div><div className="lines">à encaisser par la caisse</div>
    <button type="button" className="cta press" onClick={() => { dispatch({ type: 'finish', n: t.n, barber: id }); done(); }}>Envoyer à la caisse</button>
  </>);
}
