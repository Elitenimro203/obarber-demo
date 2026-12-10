import { useEffect, useRef, useState } from 'react';
import { useStore } from './store.jsx';
import { SALON, CATALOG, priceOf, BARBERS, METHODS, METHOD_STYLE, SCENES, SALON2, dayStats, total, label, money, clock, duration, barberName } from './data.js';
import { Ic, Ring, useToast, Nav, today, NetBadge, Sheet, buzz } from './ui.jsx';
import { CatalogList } from './Carte.jsx';

const WEEK = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const TYP = [40, 21, 24, 26, 30, 46, 38]; // clients par jour, fictif : pics lundi et week-end (terrain)
const R2 = { rec: 0.8, mix: { cash: 15000, wave: 22000, om: 6500, mtn: 3500 } };

function Count({ value }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const a = from.current, b = value, t0 = performance.now();
    let raf;
    const f = (t) => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); setShown(a + (b - a) * e); if (k < 1) raf = requestAnimationFrame(f); else from.current = b; };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{money(shown).split(' ').map((g, i) => <span key={i}>{i > 0 && <i className="sp" />}{g}</span>)}<small> F</small></>;
}

export default function Patron() {
  const { state, now, go, mode, actor } = useStore();
  const pilot = mode === 'pilot';
  const [toastNode, toast] = useToast();
  const [seg, setSeg] = useState('mb');
  const [carte, setCarte] = useState(false);
  const st = dayStats(state);
  const lastPaid = useRef(st.n);
  useEffect(() => {
    if (st.n > lastPaid.current) { const t = [...st.paid].sort((a, b) => b.paidAt - a.paidAt)[0]; toast(`+ ${money(total(t))} F · ${METHODS.find((m) => m.id === t.method)?.name}`, `${barberName(t.barber)} vient d'encaisser le Nº ${t.n}`); }
    lastPaid.current = st.n;
  }, [st.n, st.paid, toast]);

  const started = state.tickets.filter((t) => t.started);
  const waitAvg = started.length ? Math.round(started.reduce((s, t) => s + (t.started - t.created), 0) / started.length) : 0;
  const waiting = state.tickets.filter((t) => t.status === 'waiting').sort((a, b) => a.n - b.n);
  const busy = BARBERS.filter((b) => state.tickets.some((t) => t.status === 'service' && t.barber === b.id)).length;
  const mb = { name: SALON.name, rev: st.rev, n: st.n, wait: waitAvg, mix: st.byMethod, img: SCENES[0] };
  const rp = { name: SALON2.name, rev: SALON2.today.rev, n: SALON2.today.n, wait: SALON2.today.wait, mix: R2.mix, img: SCENES[2] };
  const all = { name: 'Les deux', rev: mb.rev + rp.rev, n: mb.n + rp.n, wait: Math.round((mb.wait * mb.n + rp.wait * rp.n) / Math.max(1, mb.n + rp.n)), mix: Object.fromEntries(METHODS.map((m) => [m.id, mb.mix[m.id] + rp.mix[m.id]])), img: SCENES[3] };
  const v = seg === 'mb' ? mb : seg === 'rp' ? rp : all;
  const mixTot = Object.values(v.mix).reduce((a, b) => a + b, 0) || 1;
  const dow = (new Date().getDay() + 6) % 7;
  const mul = seg === 'all' ? 1.8 : 1;
  const mx = Math.max(...TYP) * mul;
  const feed = [...st.paid].sort((a, b) => b.paidAt - a.paidAt).slice(0, 6);

  return (
    <div className="pg-pat">
      <main className="app">
        <header className="top">
          <button type="button" className="logo press" onClick={() => go('accueil')}>O’ BARBER</button>
          <div className="hi"><small><NetBadge /></small><b>{pilot ? `${new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir'}, ${actor?.name?.split(' ')[0] || ''}` : 'Bonsoir, patron'}</b></div>
          <button type="button" className="rb press" aria-label="Notifications"><Ic name="bell" />{state.closure && <span className="n" />}</button>
        </header>
        {!pilot && <div className="seg">{[['mb', SALON.name], ['rp', SALON2.name], ['all', 'Les deux']].map(([k, l]) => <button type="button" key={k} className={seg === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}</button>)}</div>}

        <section className="hero swap" key={seg}>
          <img src={v.img} alt="" />
          {seg === 'mb' && waiting.length > 0 && <div className="float"><div className="stack">{waiting.slice(0, 3).map((w) => <i key={w.n}>{w.n}</i>)}</div><div><b>{waiting.length}</b><small>en attente</small></div></div>}
          <div className="tx">
            <span className="chip"><span className="live"><i /> {pilot || seg === 'mb' ? 'En direct' : seg === 'rp' ? 'Fictif' : 'En direct + fictif'}</span></span> <span className="chip acc">{today()}, {clock(now)}</span>
            <div className="big"><Count value={v.rev} /></div>
            <div className="sub">encaissés aujourd'hui · {v.n} clients</div>
          </div>
        </section>
        <div className="kpis">
          <div className="kpi"><b>{v.wait} min</b><span>attente moyenne</span></div>
          <div className="kpi"><b>{money(Math.round(v.rev / Math.max(1, v.n) / 50) * 50)} F</b><span>panier moyen</span></div>
          <div className="kpi"><b>{seg === 'mb' ? `${busy}/${BARBERS.length}` : seg === 'rp' ? '2/3' : `${busy + 2}/6`}</b><span>fauteuils pris</span></div>
        </div>

        {state.closure && seg !== 'rp' && (
          <div className="pay" style={{ marginTop: 10 }}><div className="ic"><Ic name="check" /></div><div className="t"><b>Caisse de {SALON.name} clôturée à {clock(state.closure.at)}</b><span>{state.closure.diff === 0 ? 'Caisse juste' : `Écart de ${money(state.closure.diff)} F`}</span></div></div>
        )}

        {seg !== 'rp' && (<>
          <div className="sec"><h2>L'équipe de {SALON.name}</h2><span>en ce moment</span></div>
          <section className="bars">
            {BARBERS.map((b) => {
              const c = state.tickets.find((t) => t.status === 'service' && t.barber === b.id);
              const mine = st.paid.filter((t) => t.barber === b.id);
              const rev = mine.reduce((s, t) => s + total(t), 0);
              const left = c ? Math.max(0, Math.ceil(c.started + duration(c) - now)) : 0;
              return <div key={b.id} className={'bar' + (c ? '' : ' free')}><Ring img={b.img} free={!c} pc={c ? (now - c.started) / duration(c) : 0} /><div className="nm">{b.name}</div><div className="money">{money(rev)} F</div><div className="cnt">{mine.length} clients · {c ? `encore ${left} min` : 'libre'}</div></div>;
            })}
          </section>
        </>)}

        <div className="sec"><h2>Comment ils paient</h2><span>aujourd'hui</span></div>
        <section className="mix">
          <div className="mixbar">{METHODS.map((m) => <span key={m.id} style={{ flexGrow: v.mix[m.id], background: METHOD_STYLE[m.id][0] }} />)}</div>
          <div className="mixl">{METHODS.map((m) => <div key={m.id}><i style={{ background: METHOD_STYLE[m.id][0] }} />{m.name}<b>{Math.round(v.mix[m.id] / mixTot * 100)} %</b></div>)}</div>
        </section>

        {!pilot && (<>
        <div className="sec"><h2>Tes salons</h2><span>aujourd'hui</span></div>
        <section className="cmp">
          {[['mb', mb], ['rp', rp]].map(([k, s]) => (
            <button type="button" key={k} className={'sal press' + (seg === k ? ' me' : '')} onClick={() => setSeg(k)}>
              <img src={s.img.replace('w=900', 'w=500')} alt="" />
              <div className="tx"><span className={'chip' + (k === 'mb' ? ' acc' : '')}>{k === 'mb' ? 'En direct' : 'Fictif'}</span><b>{money(s.rev)} F</b><small>{s.name} · {s.n} clients · attente {s.wait} min</small></div>
            </button>
          ))}
        </section>

        </>)}
        {pilot ? (<>
        <div className="sec"><h2>Équipe, carte et prix</h2><span>{CATALOG.length} prestations</span></div>
        <button type="button" className="pay press" style={{ width: '100%', textAlign: 'left' }} onClick={() => go('gestion')}>
          <div className="ic"><Ic name="book" /></div><div className="t"><b>Ouvrir la gestion</b><span>Ajouter un coiffeur, changer un prix : tous les téléphones suivent</span></div><Ic name="arrow" style={{ color: 'var(--mute)' }} />
        </button>
        <button type="button" className="pay press" style={{ width: '100%', textAlign: 'left', marginTop: 8 }} onClick={() => go('gestion-bilan')}>
          <div className="ic"><Ic name="chart" /></div><div className="t"><b>Bilan du mois</b><span>Par coiffeur, par moyen de paiement, export Excel</span></div><Ic name="arrow" style={{ color: 'var(--mute)' }} />
        </button>
        </>) : (<>
        <div className="sec"><h2>La carte et les prix</h2><span>{Object.keys(state.prices || {}).length ? `${Object.keys(state.prices).length} prix modifiés` : `${CATALOG.length} prestations`}</span></div>
        <button type="button" className="pay press" style={{ width: '100%', textAlign: 'left' }} onClick={() => setCarte(true)}>
          <div className="ic"><Ic name="book" /></div><div className="t"><b>Modifier la carte</b><span>Un prix changé ici change partout : caisse, coiffeurs, carte des clients</span></div><Ic name="arrow" style={{ color: 'var(--mute)' }} />
        </button>

        <div className="sec"><h2>La semaine</h2><span>clients par jour</span></div>
        <section className="week" key="wk">
          <div className="wk">{WEEK.map((d, i) => { const val = i === dow ? v.n : TYP[i] * mul; const cls = i === dow ? 'today' : (i === 0 || i >= 5) ? 'pk' : ''; return <div key={d} className={cls}><em style={{ height: `${Math.max(6, Math.min(100, val / mx * 100))}%`, opacity: i > dow ? 0.35 : 1 }} /><span>{d}</span></div>; })}</div>
          <div className="wnote">Les pics restent <b>le lundi et le week-end</b>. Les autres jours de la semaine sont fictifs.</div>
        </section>
        </>)}

        {(() => {
          const cx = state.tickets.filter((t) => t.status === 'cancelled');
          const outs = state.outs || [];
          if (!cx.length && !outs.length) return null;
          const nm = (id) => (state.staffAll || []).find((x) => x.id === id)?.name || '';
          return (<>
            <div className="sec"><h2>Annulations et sorties</h2><span>{cx.length + outs.length} aujourd'hui</span></div>
            <section className="jr">
              {cx.map((t) => <div key={'c' + t.n} className="jl off"><span className="lg" style={{ background: 'var(--card2)', color: 'var(--accT)' }}><Ic name="close" size={14} /></span><span className="t"><b>Nº {t.n} · {t.refunded ? 'encaissement annulé' : 'retiré de la file'}</b><em>{t.cancelReason}{t.cancelBy ? ' · ' + nm(t.cancelBy) : ''} · {clock(t.cancelledAt)}</em></span><span className="a">{money(total(t))} F</span></div>)}
              {outs.map((o, i) => <div key={'o' + i} className="jl out"><span className="lg"><Ic name="minus" size={14} /></span><span className="t"><b>Sortie · {o.reason}</b><em>{o.by ? nm(o.by) + ' · ' : ''}{clock(o.at)}</em></span><span className="a">− {money(o.amount)} F</span></div>)}
            </section>
          </>);
        })()}

        {seg !== 'rp' && (<>
          <div className="sec"><h2>Au fil de l'eau</h2><span>{SALON.name}</span></div>
          <section className="feed">
            {feed.map((t) => (
              <div key={t.n} className="f"><span className="lg" style={{ background: METHOD_STYLE[t.method][0] }}>{METHOD_STYLE[t.method][1]}</span><div className="t"><b>Nº {t.n} encaissé · {label(t)}</b><span>{barberName(t.barber)} · {METHODS.find((m) => m.id === t.method)?.name} · {now - t.paidAt < 1 ? "à l'instant" : now - t.paidAt < 90 ? `il y a ${Math.round(now - t.paidAt)} min` : clock(t.paidAt)}</span></div><div className="a">{money(total(t))} F</div></div>
            ))}
          </section>
        </>)}
      </main>
      <Nav items={[
        { icon: 'home', label: 'En direct', on: true, onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
        ...(pilot ? [
          { icon: 'till', label: 'Caisse', onClick: () => go('caisse') },
          { icon: 'book', label: 'Gestion', plus: true, onClick: () => go('gestion') },
        ] : [
          { icon: 'pin', label: 'Salons', onClick: () => document.querySelector('.cmp')?.scrollIntoView({ behavior: 'smooth' }) },
          { icon: 'chart', label: 'La semaine', plus: true, onClick: () => document.querySelector('.week')?.scrollIntoView({ behavior: 'smooth' }) },
        ]),
        { icon: 'user', label: 'Équipe', onClick: () => document.querySelector('.bars')?.scrollIntoView({ behavior: 'smooth' }) },
        { icon: 'swap', label: 'Changer de poste', onClick: () => go('accueil') },
      ]} />
      <Sheet open={carte} onClose={() => setCarte(false)}><PriceSheet toast={toast} close={() => setCarte(false)} /></Sheet>
      {toastNode}
    </div>
  );
}

function PriceSheet({ toast, close }) {
  const { state, dispatch } = useStore();
  const [fam, setFam] = useState('coupes');
  const set = (s, v) => { dispatch({ type: 'price', id: s.id, price: v }); buzz(); };
  return (<>
    <h3>La carte de {SALON.name}</h3><div className="sub">Ajuste par pas de 500 F. Seuls la coupe homme et la coupe enfant viennent de l'affiche du salon : les autres prix sont à confirmer.</div>
    <CatalogList compact fam={fam} setFam={setFam} right={(s, v) => (
      <span className="step" onClick={(e) => e.stopPropagation()}>
        <span role="button" tabIndex={0} className="press" style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--card2)', display: 'grid', placeItems: 'center' }} onClick={() => set(s, Math.max(0, v - 500))} aria-label="Baisser"><Ic name="minus" size={16} /></span>
        <b className={v !== s.price ? 'mod' : ''}>{money(v)} F</b>
        <span role="button" tabIndex={0} className="press" style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--card2)', display: 'grid', placeItems: 'center' }} onClick={() => set(s, v + 500)} aria-label="Augmenter"><Ic name="plus" size={16} /></span>
      </span>
    )} />
    <button type="button" className="cta press" onClick={() => { close(); toast('Carte à jour', 'Les nouveaux prix sont déjà sur tous les téléphones'); }}>C'est bon</button>
  </>);
}
