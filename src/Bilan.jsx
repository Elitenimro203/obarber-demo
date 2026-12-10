import { useEffect, useMemo, useState } from 'react';
import { sb, emptyDay } from './sb.js';
import { useStore, reducer } from './store.jsx';
import { ALL_METHODS, METHOD_STYLE, SALON, total, label, money, clock } from './data.js';
import { Ic } from './ui.jsx';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const ym = (d) => d.toISOString().slice(0, 7);
const addMonth = (key, k) => { const [y, m] = key.split('-').map(Number); return ym(new Date(Date.UTC(y, m - 1 + k, 1))); };
const monthName = (key) => { const [y, m] = key.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const dayName = (day) => new Date(day + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });

// Toutes les actions du mois, page par page (le serveur en rend 1 000 à la fois).
async function loadMonth(sid, key) {
  const from = key + '-01', to = addMonth(key, 1) + '-01';
  const rows = [];
  for (let i = 0; ; i += 1000) {
    const r = await sb.from('ops').select('id,day,action').eq('salon_id', sid).gte('day', from).lt('day', to).order('id').range(i, i + 999);
    if (r.error) throw r.error;
    rows.push(...r.data);
    if (r.data.length < 1000) break;
  }
  return rows;
}

// Rejoue chaque journée comme les téléphones l'ont vécue, puis additionne.
function compute(rows, staffAll) {
  const byDay = {};
  for (const r of rows) (byDay[r.day] = byDay[r.day] || []).push(r.action);
  const name = (id) => staffAll.find((s) => s.id === id)?.name || '—';
  const days = [], tickets = [], outs = [], bar = {}, svc = {};
  const meth = Object.fromEntries(ALL_METHODS.map((m) => [m.id, 0]));
  for (const day of Object.keys(byDay).sort()) {
    let s = emptyDay();
    for (const a of byDay[day]) s = reducer(s, a) || s;
    const paid = s.tickets.filter((t) => t.status === 'paid');
    const rev = paid.reduce((x, t) => x + total(t), 0);
    const cx = s.tickets.filter((t) => t.status === 'cancelled');
    const o = (s.outs || []).reduce((x, y) => x + y.amount, 0);
    days.push({ day, n: paid.length, rev, cancelled: cx.filter((t) => !t.refunded).length, refunds: cx.filter((t) => t.refunded).length, outs: o, closure: s.closure });
    for (const t of paid) {
      const b = (bar[t.barber] = bar[t.barber] || { id: t.barber, name: name(t.barber), n: 0, rev: 0, min: 0 });
      b.n++; b.rev += total(t); b.min += Math.max(0, (t.finished || 0) - (t.started || 0));
      meth[t.method] = (meth[t.method] || 0) + total(t);
      for (const it of t.items) { const v = (svc[it.name] = svc[it.name] || { name: it.name, n: 0, rev: 0 }); v.n++; v.rev += it.price; }
    }
    for (const t of s.tickets) tickets.push({ day, ...t });
    for (const x of s.outs || []) outs.push({ day, ...x });
  }
  const rev = days.reduce((x, d) => x + d.rev, 0), n = days.reduce((x, d) => x + d.n, 0);
  const gaps = days.filter((d) => d.closure && d.closure.diff);
  return { days, tickets, outs, rev, n, meth, bars: Object.values(bar).sort((a, b) => b.rev - a.rev), svcs: Object.values(svc).sort((a, b) => b.rev - a.rev), gaps, name };
}

const STATUS = { waiting: 'En attente', service: 'Au fauteuil', topay: 'À encaisser', paid: 'Encaissé', cancelled: 'Annulé' };

async function exportXlsx(key, b) {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const H = (v) => ({ value: v, fontWeight: 'bold' });
  const sheets = [
    { sheet: 'Par coiffeur', data: [[H('Coiffeur'), H('Clients'), H('Recette (F CFA)'), H('Panier moyen'), H('Heures au fauteuil')], ...b.bars.map((x) => [x.name, x.n, x.rev, Math.round(x.rev / Math.max(1, x.n)), Math.round(x.min / 6) / 10]), [H('Total'), b.n, b.rev, Math.round(b.rev / Math.max(1, b.n)), null]], columns: [{ width: 20 }, { width: 10 }, { width: 16 }, { width: 14 }, { width: 18 }] },
    { sheet: 'Par jour', data: [[H('Jour'), H('Clients'), H('Recette'), H('Retirés de la file'), H('Encaissements annulés'), H('Sorties de caisse'), H('Écart à la clôture')], ...b.days.map((d) => [d.day, d.n, d.rev, d.cancelled, d.refunds, d.outs, d.closure ? d.closure.diff : 'non clôturée'])], columns: [{ width: 12 }, { width: 9 }, { width: 11 }, { width: 18 }, { width: 21 }, { width: 17 }, { width: 18 }] },
    { sheet: 'Paiements', data: [[H('Moyen'), H('Montant')], ...ALL_METHODS.map((m) => [m.name, b.meth[m.id] || 0])], columns: [{ width: 16 }, { width: 12 }] },
    { sheet: 'Prestations', data: [[H('Prestation'), H('Nombre'), H('Recette')], ...b.svcs.map((s) => [s.name, s.n, s.rev])], columns: [{ width: 24 }, { width: 9 }, { width: 11 }] },
    { sheet: 'Tickets', data: [[H('Jour'), H('Nº'), H('Prestations'), H('Coiffeur'), H('Montant'), H('Paiement'), H('Statut'), H('Motif'), H('Par'), H('Source')], ...b.tickets.map((t) => [t.day, t.n, label(t), t.barber ? b.name(t.barber) : '', total(t), ALL_METHODS.find((m) => m.id === t.method)?.name || '', t.refunded ? 'Encaissement annulé' : STATUS[t.status] || t.status, t.cancelReason || '', t.cancelBy ? b.name(t.cancelBy) : '', t.src === 'qr' ? 'QR client' : 'Caisse'])], columns: [{ width: 12 }, { width: 6 }, { width: 28 }, { width: 14 }, { width: 10 }, { width: 14 }, { width: 20 }, { width: 24 }, { width: 12 }, { width: 10 }] },
    { sheet: 'Sorties de caisse', data: [[H('Jour'), H('Heure'), H('Montant'), H('Motif'), H('Par')], ...b.outs.map((o) => [o.day, clock(o.at), o.amount, o.reason, o.by ? b.name(o.by) : ''])], columns: [{ width: 12 }, { width: 8 }, { width: 10 }, { width: 24 }, { width: 14 }] },
  ];
  const blob = await writeExcelFile(sheets).toBlob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `OBarber-${SALON.name}-bilan-${key}.xlsx`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-');
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export default function Bilan({ toast }) {
  const { account, state } = useStore();
  const [key, setKey] = useState(() => ym(new Date()));
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let off = false;
    setRows(null); setErr(null);
    loadMonth(account.sid, key).then((r) => !off && setRows(r)).catch((e) => !off && setErr(String(e.message || e)));
    return () => { off = true; };
  }, [account.sid, key]);
  const b = useMemo(() => (rows ? compute(rows, state.staffAll || []) : null), [rows, state.staffAll]);
  const cur = ym(new Date());
  const top = b && b.bars.length ? b.bars[0].rev : 1;
  const mt = b ? Object.values(b.meth).reduce((x, y) => x + y, 0) || 1 : 1;
  return (
    <div className="bl">
      <div className="bl-m">
        <button type="button" className="rb press" aria-label="Mois précédent" onClick={() => setKey(addMonth(key, -1))}><Ic name="arrow" style={{ transform: 'scaleX(-1)' }} /></button>
        <b>{monthName(key)}</b>
        <button type="button" className="rb press" aria-label="Mois suivant" disabled={key >= cur} style={{ opacity: key >= cur ? 0.3 : 1 }} onClick={() => setKey(addMonth(key, 1))}><Ic name="arrow" /></button>
      </div>
      {err && <p className="empty">Le bilan n'a pas pu être chargé. Vérifie la connexion.</p>}
      {!b && !err && <p className="empty">Calcul du mois…</p>}
      {b && (<>
        <section className="bl-hero">
          <small>Recette du mois</small>
          <div className="big">{money(b.rev)}<small> F</small></div>
          <div className="bl-k"><div><b>{b.n}</b><span>clients</span></div><div><b>{money(Math.round(b.rev / Math.max(1, b.n) / 50) * 50)} F</b><span>panier moyen</span></div><div><b>{b.days.filter((d) => d.n).length}</b><span>jours ouverts</span></div></div>
        </section>

        <div className="sec"><h2>Par coiffeur</h2><span>recette encaissée</span></div>
        <section className="jr">
          {b.bars.map((x) => (
            <div key={x.id} className="bl-bar"><div className="t"><b>{x.name}</b><em>{x.n} clients · {Math.round(x.min / 60)} h au fauteuil</em></div><div className="a">{money(x.rev)} F</div><i style={{ width: `${(x.rev / top) * 100}%` }} /></div>
          ))}
          {!b.bars.length && <div className="empty">Aucun encaissement ce mois-ci.</div>}
        </section>

        <div className="sec"><h2>Comment ils paient</h2><span>{monthName(key).split(' ')[0]}</span></div>
        <section className="mix">
          <div className="mixbar">{ALL_METHODS.map((m) => <span key={m.id} style={{ flexGrow: b.meth[m.id] || 0, background: METHOD_STYLE[m.id][0] }} />)}</div>
          <div className="mixl">{ALL_METHODS.filter((m) => b.meth[m.id]).map((m) => <div key={m.id}><i style={{ background: METHOD_STYLE[m.id][0] }} />{m.name}<b>{money(b.meth[m.id])} F · {Math.round(b.meth[m.id] / mt * 100)} %</b></div>)}</div>
        </section>

        <div className="sec"><h2>Contrôles</h2><span>à vérifier avec l'équipe</span></div>
        <section className="jr">
          <div className="jl"><span className="lg" style={{ background: 'var(--card2)', color: 'var(--accT)' }}><Ic name="close" size={14} /></span><span className="t"><b>{b.tickets.filter((t) => t.refunded).length} encaissements annulés</b><em>{b.tickets.filter((t) => t.status === 'cancelled' && !t.refunded).length} clients retirés de la file</em></span></div>
          <div className="jl"><span className="lg" style={{ background: 'var(--card2)', color: 'var(--accT)' }}><Ic name="minus" size={14} /></span><span className="t"><b>{money(b.outs.reduce((x, o) => x + o.amount, 0))} F de sorties de caisse</b><em>{b.outs.length} sorties</em></span></div>
          <div className="jl"><span className="lg" style={{ background: b.gaps.length ? 'var(--acc)' : 'var(--green)', color: '#111' }}><Ic name={b.gaps.length ? 'bell' : 'check'} size={14} /></span><span className="t"><b>{b.gaps.length ? `${b.gaps.length} clôture${b.gaps.length > 1 ? 's' : ''} avec écart` : 'Aucun écart à la clôture'}</b><em>{b.gaps.length ? b.gaps.map((d) => `${dayName(d.day)} : ${d.closure.diff > 0 ? '+' : ''}${money(d.closure.diff)} F`).join(' · ') : `${b.days.filter((d) => d.closure).length} journées clôturées sur ${b.days.length}`}</em></span></div>
        </section>

        <div className="sec"><h2>Jour par jour</h2><span>clients · recette</span></div>
        <section className="bl-days">
          {b.days.map((d) => <div key={d.day}><span>{dayName(d.day)}</span><i style={{ width: `${(d.rev / Math.max(1, ...b.days.map((x) => x.rev))) * 100}%` }} /><b>{d.n} · {money(d.rev)} F</b></div>)}
          {!b.days.length && <div className="empty">Pas encore de journée ce mois-ci.</div>}
        </section>

        <button type="button" className="cta press" disabled={busy || !b.tickets.length} onClick={async () => { setBusy(true); try { await exportXlsx(key, b); toast('Bilan exporté', 'Fichier Excel téléchargé'); } catch { toast("L'export a échoué", 'Réessaie'); } setBusy(false); }}><Ic name="book" /> {busy ? 'Préparation…' : 'Exporter en Excel'}</button>
        <p className="note">Le fichier contient tous les tickets du mois, les annulations avec leur motif et les sorties de caisse. Garde-le aussi comme sauvegarde.</p>
      </>)}
    </div>
  );
}
