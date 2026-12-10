import { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { useStore } from './store.jsx';
import { SALON, LINKS, fondOf, methodName, CATALOG, item, priceOf, BARBERS, METHODS, METHOD_STYLE, SCENES, FOND, plan, total, label, who, barberName, money, clock, duration, dayStats, roundUp5 } from './data.js';
import { Ic, Logo, NetBadge, Ring, Sheet, useToast, Nav, buzz, today } from './ui.jsx';
import { CatalogList } from './Carte.jsx';

const staffName = (state, id) => (state.staffAll || []).find((x) => x.id === id)?.name || '';
const chez = (n) => (/^[AEIOUYÉH]/i.test(n) ? "d'" + n : 'de ' + n);
export const ticketUrl = (t) => `${location.origin}${location.pathname}${LINKS.ticket(t)}`;

export function Qr({ text }) {
  const svg = useMemo(() => { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }, [text]);
  return <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export default function Caisse() {
  const { state, dispatch, now, mode } = useStore();
  const [toastNode, toast] = useToast();
  const [sheet, setSheet] = useState(null); // {k:'pay'|'new'|'ticket'|'close'|'finish', ...}
  const close = () => setSheet(null);
  const p = plan(state, now);
  const waiting = state.tickets.filter((t) => t.status === 'waiting').sort((a, b) => p.eta[a.n].at - p.eta[b.n].at || a.n - b.n);
  const topay = state.tickets.filter((t) => t.status === 'topay').sort((a, b) => a.finished - b.finished);
  const serv = Object.fromEntries(BARBERS.map((b) => [b.id, state.tickets.find((t) => t.status === 'service' && t.barber === b.id)]));
  const nx = waiting[0];
  const nxB = nx && p.eta[nx.n].barber;
  const nxFree = nx && !serv[nxB];
  const mins = nx ? Math.max(0, Math.ceil(p.eta[nx.n].at - now)) : 0;
  const lastAt = BARBERS.length ? Math.min(...BARBERS.map((b) => p.free[b.id])) : now;
  const paidToday = state.tickets.filter((t) => t.status === 'paid' || t.refunded).sort((a, b) => (b.paidAt || 0) - (a.paidAt || 0));
  const outs = state.outs || [];
  const totPay = topay.reduce((s, t) => s + total(t), 0);

  const seat = () => { if (!nx || !nxFree) return; dispatch({ type: 'take', n: nx.n, barber: nxB }); toast(`Nº ${nx.n} installé`, `fauteuil ${chez(barberName(nxB))}`); };

  return (
    <>
      <main className="app">
        <header className="top">
          <Logo />
          <div className="hi"><small><NetBadge /></small><b>{SALON.name} · {today()}, {clock(now)}</b></div>
          <button type="button" className="rb press" aria-label="Ticket client" onClick={() => nx && setSheet({ k: 'ticket', n: nx.n })}><Ic name="ticket" /></button>
        </header>

        <section className="hero swap" key={nx ? nx.n : 0}>
          <img src={SCENES[(nx ? nx.n : 0) % SCENES.length]} alt="" />
          {waiting.length > 0 && <div className="float"><div className="stack">{waiting.slice(0, 3).map((w) => <i key={w.n}>{w.n}</i>)}</div><div><b>{waiting.length}</b><small>en attente</small></div></div>}
          <div className="tx">
            {nx ? (<>
              <span className="chip acc"><Ic name={nx.items[0].icon || 'scissors'} size={14} /> {label(nx)}</span> <span className="chip">{mins < 1 ? 'Maintenant' : `Dans ${mins} min`}</span>
              <h1>Nº {nx.n} passe à <span>{clock(p.eta[nx.n].at)}</span></h1>
              <div className="sub">{who(nx)} · fauteuil {chez(barberName(nxB))}</div>
            </>) : (<>
              <span className="chip">Personne en attente</span>
              <h1>Le salon est <span>libre</span></h1>
              <div className="sub">Le prochain client passe tout de suite</div>
            </>)}
          </div>
        </section>
        <div className="actions">
          <button type="button" className="btn press" disabled={!nxFree} onClick={seat}>{nx ? (nxFree ? <><Ic name="chair" /> Installer chez {barberName(nxB)}</> : `${barberName(nxB)} se libère dans ${mins} min`) : 'Aucun client à installer'}</button>
          <button type="button" className="btn ghost press" aria-label="Ticket du client" disabled={!nx} onClick={() => nx && setSheet({ k: 'ticket', n: nx.n })}><Ic name="ticket" /></button>
        </div>

        <div className="sec"><h2>Les coiffeurs</h2><span>Un appel ? vers {clock(roundUp5(lastAt))}</span></div>
        <section className="team">
          {BARBERS.map((b) => {
            const c = serv[b.id];
            if (!c) return <div key={b.id} className="bar free"><Ring img={b.img} free /><div className="nm">{b.name}</div><div className="st">Fauteuil libre</div><div className="t">Libre</div></div>;
            const d = duration(c), left = Math.max(0, c.started + d - now);
            return (
              <button type="button" key={b.id} className="bar press" onClick={() => setSheet({ k: 'finish', n: c.n, barber: b.id })}>
                <Ring img={b.img} pc={(now - c.started) / d} />
                <div className="nm">{b.name}</div><div className="st">Nº {c.n} · {c.items[0].name.replace('Coupe homme', 'coupe').toLowerCase()}</div>
                <div className="t">{left < 1 ? 'Fini ?' : `${Math.ceil(left)} min`}</div>
              </button>
            );
          })}
        </section>

        <div className="sec"><h2>À encaisser</h2><span>{topay.length ? money(totPay) + ' F' : ''}</span></div>
        <section>
          {topay.length ? topay.map((t) => (
            <div key={t.n} className="pay">
              <div className="ic"><Ic name={t.items[0].icon || 'scissors'} /></div>
              <div className="t"><b>Nº {t.n} · {who(t)}</b><span>{label(t)} · {barberName(t.barber)}</span></div>
              <button type="button" className="go press" onClick={() => setSheet({ k: 'pay', n: t.n })}>{money(total(t))} F</button>
            </div>
          )) : <div className="empty">Tout est encaissé.</div>}
        </section>

        <div className="sec"><h2>Ensuite</h2><span>passage estimé</span></div>
        <section>
          {waiting.slice(1).map((t) => (
            <button type="button" key={t.n} className="q press" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSheet({ k: 'cancel', n: t.n })}>
              <div className="no">{t.n}</div>
              <div className="t"><b>{who(t)}{t.src === 'qr' && <span className="chip" style={{ height: 20, fontSize: 10, marginLeft: 6, verticalAlign: 2 }}>par QR</span>}</b><span>{label(t)} · {t.pref === 'any' ? 'premier libre' : 'demande ' + barberName(t.pref)}</span></div>
              <div className="h">{clock(p.eta[t.n].at)}<span>attend {Math.max(0, Math.round(now - t.created))} min</span></div>
            </button>
          ))}
          {waiting.length < 2 && <div className="empty">Personne après le prochain.</div>}
        </section>

        <div className="sec"><h2>Encaissés aujourd'hui</h2><span>{paidToday.length ? 'touche pour annuler' : ''}</span></div>
        <section className="jr">
          {paidToday.slice(0, 30).map((t) => (
            <button type="button" key={t.n} className={'jl press' + (t.refunded ? ' off' : '')} disabled={t.refunded} onClick={() => setSheet({ k: 'refund', n: t.n })}>
              <span className="lg" style={{ background: METHOD_STYLE[t.method]?.[0] || '#444' }}>{METHOD_STYLE[t.method]?.[1]}</span>
              <span className="t"><b>Nº {t.n} · {label(t)}</b><em>{t.refunded ? `Annulé · ${t.cancelReason}${t.cancelBy ? ' · ' + staffName(state, t.cancelBy) : ''}` : `${barberName(t.barber)} · ${clock(t.paidAt)}`}</em></span>
              <span className="a">{money(total(t))} F</span>
            </button>
          ))}
          {outs.map((o, i) => (
            <div key={'o' + i} className="jl out"><span className="lg"><Ic name="minus" size={14} /></span><span className="t"><b>Sortie · {o.reason}</b><em>{clock(o.at)}{o.by ? ' · ' + staffName(state, o.by) : ''}</em></span><span className="a">− {money(o.amount)} F</span></div>
          ))}
          {!paidToday.length && !outs.length && <div className="empty">Rien encore aujourd'hui.</div>}
        </section>
        {!state.closure && <button type="button" className="btn ghost press" style={{ width: '100%', marginTop: 10 }} onClick={() => setSheet({ k: 'out' })}><Ic name="minus" /> Sortie de caisse</button>}
      </main>

      <Nav items={[
        { icon: 'home', label: 'Caisse', on: true, onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
        { icon: 'book', label: 'La carte (QR de l\'entrée)', onClick: () => setSheet({ k: 'carte' }) },
        { icon: 'plus', label: 'Nouveau client', plus: true, onClick: () => setSheet({ k: 'new' }) },
        { icon: 'chart', label: 'Clôture de caisse', onClick: () => setSheet({ k: 'close' }) },
        { icon: 'swap', label: 'Changer de poste', onClick: () => (location.hash = 'accueil') },
      ]} />

      <Sheet open={sheet?.k === 'pay'} onClose={close}><PaySheet n={sheet?.n} cancel={(n) => setSheet({ k: 'cancel', n })} done={(t, m) => { close(); toast('Encaissé', `Nº ${t.n} · ${money(total(t))} F · ${m}`); }} /></Sheet>
      <Sheet open={sheet?.k === 'new'} onClose={close}><NewSheet p={p} done={(n, at) => { toast(`Nº ${n} ajouté à la file`, `passe vers ${clock(at)}`); setSheet({ k: 'ticket', n }); }} /></Sheet>
      <Sheet open={sheet?.k === 'carte'} onClose={close}><CarteSheet /></Sheet>
      <Sheet open={sheet?.k === 'ticket'} onClose={close}><TicketSheet n={sheet?.n} /></Sheet>
      <Sheet open={sheet?.k === 'close'} onClose={close}><CloseSheet done={(d) => { close(); toast('Caisse clôturée', d === 0 ? 'Récapitulatif envoyé au patron' : `Écart de ${d > 0 ? '+' : ''}${money(d)} F signalé au patron`); }} /></Sheet>
      <Sheet open={sheet?.k === 'cancel' || sheet?.k === 'refund'} onClose={close}><CancelSheet key={sheet?.k + sheet?.n} n={sheet?.n} refund={sheet?.k === 'refund'} done={(t, r) => { close(); toast(r ? `Encaissement du Nº ${t.n} annulé` : `Nº ${t.n} retiré de la file`, 'Le patron voit qui et pourquoi'); }} /></Sheet>
      <Sheet open={sheet?.k === 'out'} onClose={close}><OutSheet done={(o) => { close(); toast(`Sortie de ${money(o.amount)} F`, o.reason); }} /></Sheet>
      <Sheet open={sheet?.k === 'finish'} onClose={close}><FinishSheet n={sheet?.n} barber={sheet?.barber} done={(t) => { close(); toast(`Nº ${t.n} terminé`, 'Il passe à « À encaisser »'); }} /></Sheet>
      {toastNode}
    </>
  );
}

function PaySheet({ n, done, cancel }) {
  const { state, dispatch, mode } = useStore();
  const [m, setM] = useState(null);
  const [loyal, setLoyal] = useState(false);
  const t = state.tickets.find((x) => x.n === n);
  if (!t) return null;
  const b = BARBERS.find((x) => x.id === t.barber);
  return (<>
    <h3>Encaisser</h3><div className="sub">Nº {t.n} · {who(t)}</div>
    <div className="who">{b && <img src={b.img} alt="" />}<div className="t"><b>{b?.name}</b><span>{label(t)}</span></div><Ic name={t.items[0].icon || 'scissors'} style={{ color: 'var(--accT)' }} /></div>
    <div className="amt">{money(total(t))}<small> FCFA</small></div>
    <div className="lines">{t.items.map((i) => `${i.name} ${money(i.price)}`).join(' · ')}</div>
    <div className="lab">Moyen de paiement</div>
    <div className="meth">{METHODS.map((x) => (
      <button type="button" key={x.id} className={'m press' + (m === x.id ? ' sel' : '')} onClick={() => { setM(x.id); buzz(); }}>
        <span className="lg" style={{ background: METHOD_STYLE[x.id][0], color: '#111' }}>{METHOD_STYLE[x.id][1]}</span>{x.name}
      </button>))}
    </div>
    {mode === 'demo' && <button type="button" className="who press" style={{ width: '100%', textAlign: 'left' }} onClick={() => setLoyal(!loyal)}>
      <div className="t"><b>Le client veut la fidélité</b><span>Seulement s'il accepte : on garde son numéro pour sa 10e coupe offerte</span></div>
      <span className={'tg' + (loyal ? ' on' : '')} style={{ width: 46, height: 28, borderRadius: 14, background: loyal ? 'var(--acc)' : '#2A2A2E', position: 'relative', flex: 'none', transition: 'background .2s' }}><i style={{ position: 'absolute', top: 3, left: loyal ? 21 : 3, width: 22, height: 22, borderRadius: '50%', background: '#fff', transition: 'left .25s' }} /></span>
    </button>}
    <button type="button" className="cta press" disabled={!m} onClick={() => { dispatch({ type: 'pay', n: t.n, method: m }); if (loyal) dispatch({ type: 'loyalty', n: t.n, value: true }); done(t, METHODS.find((x) => x.id === m).name); }}>
      {m ? `Valider le paiement · ${METHODS.find((x) => x.id === m).name}` : 'Choisir le moyen de paiement'}
    </button>
    <button type="button" className="linkbtn" style={{ width: '100%' }} onClick={() => cancel(t.n)}>Le client ne paie pas ? Annuler ce ticket</button>
  </>);
}

function NewSheet({ p, done }) {
  const { state, dispatch, now } = useStore();
  const [svc, setSvc] = useState(null);
  const [fam, setFam] = useState('coupes');
  const [bar, setBar] = useState('any');
  const N = state.tickets.reduce((m, t) => Math.max(m, t.n), 0) + 1;
  const ends = Object.fromEntries(BARBERS.map((b) => [b.id, p.free[b.id]]));
  const ids = Object.keys(ends);
  const pick = bar === 'any' ? (ids.length ? ids.reduce((a, b) => (ends[b] < ends[a] ? b : a)) : null) : bar;
  const at = Math.max(now, (pick && ends[pick]) || now);
  const s = CATALOG.find((x) => x.id === svc);
  return (<>
    <h3>Nouveau client <span style={{ color: 'var(--accT)' }}>· Nº {N}</span></h3><div className="sub">La prestation, puis le coiffeur. C'est tout.</div>
    <CatalogList compact sel={svc} onPick={(x) => { setSvc(x.id); buzz(); }} fam={fam} setFam={setFam} />
    <div className="lab">Coiffeur</div>
    <div className="pick">
      <button type="button" className={'pk press' + (bar === 'any' ? ' sel' : '')} onClick={() => setBar('any')}><div className="ph"><i><Ic name="user" /></i></div><b>Le 1er libre</b><span>auto</span></button>
      {BARBERS.map((b) => (
        <button type="button" key={b.id} className={'pk press' + (bar === b.id ? ' sel' : '')} onClick={() => { setBar(b.id); buzz(); }}><div className="ph"><img src={b.img} alt="" /></div><b>{b.name}</b><span>{clock(Math.max(now, ends[b.id]))}</span></button>
      ))}
    </div>
    <button type="button" className="cta press" disabled={!s} onClick={() => { dispatch({ type: 'add', name: '', items: [item(state, s)], pref: bar }); done(N, at); }}>
      {s ? `Ajouter Nº ${N} · ${money(priceOf(state, s))} F · vers ${clock(at)}` : 'Choisir une prestation'}
    </button>
  </>);
}

function CarteSheet() {
  const url = `${location.origin}${location.pathname}${LINKS.carte()}`;
  return (<>
    <h3>La carte, à l'entrée</h3><div className="sub">À imprimer près de la porte : le client voit les prix, choisit sa coupe et prend son ticket tout seul.</div>
    <Qr text={url} />
    <div className="lines">Il apparaît dans la file, marqué « par QR ».</div>
    <a className="cta press" style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }} href={LINKS.carte()} target="_blank" rel="noreferrer">Ouvrir la carte</a>
  </>);
}

function TicketSheet({ n }) {
  const { state, now } = useStore();
  const t = state.tickets.find((x) => x.n === n);
  if (!t) return null;
  const p = plan(state, now);
  const url = ticketUrl(t);
  return (<>
    <h3>Ticket du Nº {n}</h3><div className="sub">Le client scanne, il suit son tour sans rien installer.</div>
    <Qr text={url} />
    <div className="lines">{t.status === 'waiting' ? `Passage estimé vers ${clock(p.eta[n].at)}` : label(t)}</div>
    <div className="actions" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
      <a className="btn ghost press" style={{ textDecoration: 'none' }} href={`https://wa.me/?text=${encodeURIComponent(`O'Barber ${SALON.name} : ton ticket Nº ${n}. Suis ton tour ici : ${url}`)}`} target="_blank" rel="noreferrer"><Ic name="phone" /> WhatsApp</a>
      <a className="btn press" style={{ textDecoration: 'none' }} href={LINKS.ticket(t)} target="_blank" rel="noreferrer"><Ic name="ticket" /> Ouvrir</a>
    </div>
  </>);
}

function FinishSheet({ n, barber, done }) {
  const { state, dispatch } = useStore();
  const t = state.tickets.find((x) => x.n === n);
  if (!t) return null;
  return (<>
    <h3>Terminer le Nº {n} ?</h3><div className="sub">À faire si {barberName(barber)} a oublié d'appuyer sur Terminé.</div>
    <div className="amt">{money(total(t))}<small> FCFA</small></div><div className="lines">{label(t)}</div>
    <button type="button" className="cta press" onClick={() => { dispatch({ type: 'finish', n, barber }); done(t); }}>Terminé, à encaisser</button>
  </>);
}

function CloseSheet({ done }) {
  const { state, dispatch, now } = useStore();
  const st = dayStats(state);
  const [v, setV] = useState('');
  const exp = st.byMethod.cash + fondOf(state) - st.outs;
  const num = +v.replace(/\D/g, '') || 0;
  const d = num - exp;
  const unpaid = state.tickets.filter((t) => t.status === 'topay').length;
  if (state.closure) {
    const c = state.closure;
    return (<><h3>Caisse clôturée</h3><div className="sub">à {clock(c.at)}</div><div className="amt">{money(c.rev)}<small> FCFA</small></div><div className="lines">{c.diff === 0 ? 'Caisse juste' : `Écart signalé : ${money(c.diff)} F`}</div></>);
  }
  return (<>
    <h3>Clôture de caisse</h3><div className="sub">{today()} · {SALON.name} · {st.n} clients encaissés</div>
    <div className="amt">{money(st.rev)}<small> FCFA</small></div><div className="lines">encaissés aujourd'hui</div>
    <div className="cl">{METHODS.map((m) => <div key={m.id} className="ln"><span className="lg" style={{ background: METHOD_STYLE[m.id][0] }}>{METHOD_STYLE[m.id][1]}</span>{m.name}<b>{money(st.byMethod[m.id])} F</b></div>)}</div>
    <div className="lab">Espèces comptées dans la caisse (fond de {money(fondOf(state))} F compris{st.outs ? `, sorties de ${money(st.outs)} F déduites` : ''})</div>
    <label className="count"><input inputMode="numeric" placeholder="0" value={v} onChange={(e) => { const x = +e.target.value.replace(/\D/g, ''); setV(x ? money(x) : ''); }} /><span>F</span></label>
    {!num ? <div className="gap wait"><span>Attendu : {money(exp)} F</span><span /></div>
      : d === 0 ? <div className="gap ok"><span>Caisse juste</span><span>0 F</span></div>
      : <div className="gap ko"><span>{d < 0 ? 'Il manque' : 'Il y a en trop'}</span><span>{d > 0 ? '+' : ''}{money(d)} F</span></div>}
    <div className="ctrl"><i style={{ background: unpaid ? 'var(--acc)' : 'var(--green)' }} /><span>{unpaid ? `${unpaid} coupe${unpaid > 1 ? 's' : ''} terminée${unpaid > 1 ? 's' : ''} pas encore encaissée${unpaid > 1 ? 's' : ''}` : 'Toutes les coupes terminées ont un encaissement'}</span></div>
    <button type="button" className="cta press" disabled={!num} onClick={() => { dispatch({ type: 'close', data: { counted: num, expected: exp, diff: d, rev: st.rev, n: st.n } }); done(d); }}>Clôturer et envoyer au patron</button>
  </>);
}

// Annuler sans effacer : le ticket reste, barré, avec le motif, l'heure et la personne.
const WHY = { cancel: ['Parti avant son tour', 'Erreur de saisie', 'Doublon'], refund: ['Erreur de saisie', 'Mauvais moyen de paiement', 'Client remboursé'] };
function CancelSheet({ n, refund, done }) {
  const { state, dispatch } = useStore();
  const [why, setWhy] = useState(null);
  const [txt, setTxt] = useState('');
  const t = state.tickets.find((x) => x.n === n);
  if (!t) return null;
  const reason = why === 'Autre' ? txt.trim() : why;
  return (<>
    <h3>{refund ? `Annuler l'encaissement du Nº ${n} ?` : `Retirer le Nº ${n} ?`}</h3>
    <div className="sub">{label(t)} · {money(total(t))} F{refund ? ` · ${methodName(t.method)}` : ''}. Rien n'est effacé : le patron voit le motif.</div>
    <div className="lab">Pourquoi ?</div>
    <div className="why">{[...WHY[refund ? 'refund' : 'cancel'], 'Autre'].map((w) => <button type="button" key={w} className={'press' + (why === w ? ' on' : '')} onClick={() => { setWhy(w); buzz(); }}>{w}</button>)}</div>
    {why === 'Autre' && <label className="fld" style={{ marginTop: 12 }}><input autoFocus placeholder="Écris le motif" value={txt} onChange={(e) => setTxt(e.target.value)} /></label>}
    <button type="button" className="cta press" disabled={!reason} onClick={() => { dispatch({ type: refund ? 'refund' : 'cancel', n, reason }); done(t, refund); }}>{refund ? "Annuler l'encaissement" : 'Retirer de la file'}</button>
  </>);
}

const OUT_WHY = ['Achat de produits', 'Transport', 'Avance à un coiffeur', 'Autre'];
function OutSheet({ done }) {
  const { dispatch } = useStore();
  const [v, setV] = useState('');
  const [why, setWhy] = useState(null);
  const [txt, setTxt] = useState('');
  const amount = +v.replace(/\D/g, '') || 0;
  const reason = why === 'Autre' ? txt.trim() : why;
  return (<>
    <h3>Sortie de caisse</h3><div className="sub">De l'argent pris dans la caisse en espèces. Déduit à la clôture du soir.</div>
    <label className="count"><input inputMode="numeric" placeholder="0" value={v} onChange={(e) => { const x = +e.target.value.replace(/\D/g, ''); setV(x ? money(x) : ''); }} /><span>F</span></label>
    <div className="lab">Pour quoi ?</div>
    <div className="why">{OUT_WHY.map((w) => <button type="button" key={w} className={'press' + (why === w ? ' on' : '')} onClick={() => { setWhy(w); buzz(); }}>{w}</button>)}</div>
    {why === 'Autre' && <label className="fld" style={{ marginTop: 12 }}><input autoFocus placeholder="Écris le motif" value={txt} onChange={(e) => setTxt(e.target.value)} /></label>}
    <button type="button" className="cta press" disabled={!amount || !reason} onClick={() => { const o = { amount, reason }; dispatch({ type: 'out', ...o }); done(o); }}>{amount ? `Sortir ${money(amount)} F` : 'Écris le montant'}</button>
  </>);
}
