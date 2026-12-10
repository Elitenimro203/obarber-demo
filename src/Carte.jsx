import { useState } from 'react';
import { useStore } from './store.jsx';
import { SALON, FAMILIES, CATALOG, BARBERS, SCENES, LINKS, priceOf, item, plan, money, clock } from './data.js';
import { uid } from './sb.js';
import { Ic, useToast, buzz } from './ui.jsx';

const durTxt = (d) => (!d ? 'À emporter' : d >= 60 ? `${Math.floor(d / 60)} h${d % 60 ? ' ' + String(d % 60).padStart(2, '0') : ''}` : `${d} min`);

// Liste de la carte, partagée par le client, la caisse, le coiffeur et le patron.
export function CatalogList({ sel, onPick, fam, setFam, compact, right, grid }) {
  const { state } = useStore();
  const list = CATALOG.filter((s) => s.fam === fam);
  const fams = <div className="fams">{FAMILIES.map((f) => (
    <button type="button" key={f.id} className={'fam press' + (fam === f.id ? ' on' : '')} onClick={() => { setFam(f.id); buzz(); }}><Ic name={f.icon} size={16} />{f.name}</button>
  ))}</div>;
  const groups = (p) => money(p).split(/\s/).map((g, i) => <span key={i} className={i ? 'gp' : ''}>{g}</span>);
  const price = (s, p) => <span className="pr">{s.from && <small className="from">dès</small>}{groups(p)}<small> F</small></span>;
  if (grid) return (<>
    {fams}
    <div className="pgrid" key={fam}>
      {list.map((s, i) => {
        const p = priceOf(state, s);
        return (
          <button type="button" key={s.id} style={{ animationDelay: i * 50 + 'ms' }} className={'pc press' + (sel === s.id ? ' sel' : '') + (s.img ? '' : ' noimg')} onClick={() => onPick && onPick(s)}>
            {s.img ? <img src={s.img} alt={s.name} loading="lazy" onError={(e) => { e.currentTarget.parentNode.classList.add('noimg'); e.currentTarget.remove(); }} /> : null}
            <span className="ic"><Ic name={s.icon} size={30} /></span>
            <span className="ok"><Ic name="check" size={16} /></span>
            <span className="tag">{price(s, p)}</span>
            <span className="t"><b>{s.name}</b><em>{durTxt(s.dur)}{s.poster ? ' · prix affiché' : ''}</em></span>
          </button>
        );
      })}
    </div>
  </>);
  return (<>
    {fams}
    <div className={'cat' + (compact ? ' compact' : '')}>
      {list.map((s) => {
        const p = priceOf(state, s);
        return (
          <button type="button" key={s.id} className={'ci press' + (sel === s.id ? ' sel' : '')} onClick={() => onPick && onPick(s)}>
            <span className={'ic' + (s.img ? ' ph' : '')}>{s.img ? <img src={s.img} alt="" loading="lazy" /> : <Ic name={s.icon} />}</span>
            <span className="t"><b>{s.name}</b>{!compact && <span>{s.desc}</span>}<em>{durTxt(s.dur)}{s.poster ? ' · prix affiché au salon' : ''}</em></span>
            {right ? right(s, p) : price(s, p)}
          </button>
        );
      })}
    </div>
  </>);
}

// Page du client : la carte du salon, ouverte par le QR de l'entrée. Il choisit et prend son ticket.
export default function Carte() {
  const { state, dispatch, now, go, sync, mode, ready } = useStore();
  const [busy, setBusy] = useState(false);
  const [toastNode, toast] = useToast();
  const [fam, setFam] = useState('coupes');
  const [pick, setPick] = useState(null);
  const [bar, setBar] = useState('any');
  const p = plan(state, now);
  const ends = Object.fromEntries(BARBERS.map((b) => [b.id, p.free[b.id]]));
  const ids = Object.keys(ends);
  const who = bar === 'any' ? (ids.length ? ids.reduce((a, b) => (ends[b] < ends[a] ? b : a)) : null) : bar;
  const at = Math.max(now, (who && ends[who]) || now);
  const first = ids.length ? Math.max(now, Math.min(...Object.values(ends))) : now;
  const waiting = state.tickets.filter((t) => t.status === 'waiting').length;
  const N = state.tickets.reduce((m, t) => Math.max(m, t.n), 0) + 1;
  const take = async () => {
    if (sync.take) {
      // Client sans compte : le serveur crée le ticket avec le prix de la carte.
      setBusy(true);
      try {
        const lid = await sync.take(pick, bar, now);
        toast('Ticket pris', `passage vers ${clock(at)}`);
        setTimeout(() => { location.hash = LINKS.ticket({ n: N, lid }); }, 600);
      } catch { toast('Ticket non pris', 'Vérifie ta connexion et réessaie'); }
      setBusy(false);
      return;
    }
    const lid = uid();
    dispatch({ type: 'add', lid, name: '', items: [item(state, pick)], pref: bar, src: 'qr' });
    toast(`Ticket Nº ${N}`, `passage vers ${clock(at)}`);
    setTimeout(() => { location.hash = mode === 'demo' ? 'ticket-' + N : LINKS.ticket({ n: N, lid }); }, 600);
  };
  if (mode !== 'demo' && !ready) return <div className="pg-carte"><main className="app"><header className="top"><div className="logo">O’ BARBER</div><div className="hi"><small>Le salon</small><b>La carte</b></div></header><div className="empty" style={{ marginTop: 20 }}>Chargement de la carte…</div></main></div>;
  return (
    <div className="pg-carte">
      <main className="app">
        <header className="top"><div className="logo">O’ BARBER</div><div className="hi"><small>{SALON.name} · {SALON.space}</small><b>La carte</b></div></header>
        <section className="hero swap" style={{ height: 200 }}>
          <img src={SCENES[4]} alt="" />
          <div className="tx"><span className="chip acc">{waiting} en attente</span> <span className="chip">1er fauteuil libre vers {clock(first)}</span><h1>Choisis ta <span>coupe</span>.</h1><div className="sub">Le prix est celui que tu paies. Pas de surprise.</div></div>
        </section>
        <CatalogList grid sel={pick?.id} onPick={(s) => { setPick(s); buzz(); }} fam={fam} setFam={setFam} />
        <p className="note">Prix « dès » : le coiffeur te confirme le prix avant de commencer. Photos d'illustration.</p>
        <div style={{ height: pick ? 190 : 20 }} />
      </main>
      <div className={'choose' + (pick ? ' on' : '')}>
        {pick && (<>
          <div className="row1"><div><small>Ton choix</small><b>{pick.name}</b></div><div className="pr">{pick.from && <small className="from">dès</small>}{money(priceOf(state, pick))}<small> F</small></div></div>
          <div className="pick" style={{ margin: '10px -16px 0', padding: '0 16px' }}>
            <button type="button" className={'pk press' + (bar === 'any' ? ' sel' : '')} onClick={() => setBar('any')}><div className="ph"><i><Ic name="user" /></i></div><b>Le 1er libre</b><span>{clock(first)}</span></button>
            {BARBERS.map((b) => <button type="button" key={b.id} className={'pk press' + (bar === b.id ? ' sel' : '')} onClick={() => setBar(b.id)}><div className="ph"><img src={b.img} alt="" /></div><b>{b.name}</b><span>{clock(Math.max(now, ends[b.id]))}</span></button>)}
          </div>
          <button type="button" className="cta press" disabled={busy} onClick={take}>Prendre mon ticket · passage vers {clock(at)}</button>
        </>)}
      </div>
      {toastNode}
    </div>
  );
}
