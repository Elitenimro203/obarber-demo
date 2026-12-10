import { useMemo, useState } from 'react';
import { useStore } from './store.jsx';
import { Icon, ProfileChip, Back, Toast, flash, useFlash } from './ui.jsx';
import { SERVICES, EXTRAS, BARBERS, METHODS, total, duration, label, who, barberName, methodName, money, clock, roundUp5, plan, dayStats } from './data.js';

function CaisseHeader({ title }) {
  const { now, go, route } = useStore();
  const tab = route.startsWith('caisse-journal') ? 'journal' : 'file';
  return (
    <>
      <div className="between">
        <div className="stack">
          <span className="small mute">M'Badon · {clock(now)}</span>
          <span className="h1">{title}</span>
        </div>
        <ProfileChip label="Caisse" />
      </div>
      <div className="tabs" role="tablist" aria-label="Caisse">
        <button type="button" aria-pressed={tab === 'file'} onClick={() => go('caisse')}>File</button>
        <button type="button" aria-pressed={tab === 'journal'} onClick={() => go('caisse-journal')}>Journal</button>
      </div>
    </>
  );
}

// ---------- File du jour ----------
export function File() {
  const { state, now, go, dispatch } = useStore();
  const [toast, clear] = useFlash();
  const p = plan(state, now);
  const topay = state.tickets.filter((t) => t.status === 'topay').sort((a, b) => a.finished - b.finished);
  const waiting = state.tickets.filter((t) => t.status === 'waiting').sort((a, b) => a.n - b.n);
  const appts = state.appts;
  const empty = !topay.length && !waiting.length;

  return (
    <div className="screen">
      <CaisseHeader title="File du jour" />
      {empty ? (
        <div className="empty">
          <span className="ring"><Icon name="scissors" size={36} color="#A9AEB8" width={1.5} /></span>
          <span className="bebas" style={{ fontSize: 36, lineHeight: 1 }}>Personne en attente</span>
          <span className="mute" style={{ lineHeight: 1.5 }}>
            {freeNames(state)} {freeCount(state) > 1 ? 'sont prêts' : freeCount(state) === 1 ? 'est prêt' : ''}. Ajoutez le client dès son arrivée.
          </span>
        </div>
      ) : (
        <div className="scroll">
          <button type="button" className="li card" style={{ flexDirection: 'row', padding: '0 14px', minHeight: 52, borderRadius: 14, gap: 12 }} onClick={() => go('caisse-heure')}>
            <Icon name="phone" color="#A9AEB8" />
            <span className="grow">Un client appelle ?</span>
            <span className="nowrap" style={{ fontWeight: 600 }}>vers {clock(roundUp5(p.firstAt))}</span>
            <Icon name="next" size={18} color="#A9AEB8" width={2} />
          </button>

          {topay.length > 0 && (
            <section className="stack" style={{ gap: 8 }}>
              <span className="eyebrow">À encaisser · {topay.length}</span>
              {topay.map((t) => (
                <button key={t.n} type="button" className="paper" onClick={() => go('caisse-encaisser-' + t.n)}>
                  <span className="num" style={{ color: '#434B5A' }}>#{t.n}</span>
                  <span className="stack grow">
                    <span style={{ fontWeight: 600 }}>{who(t)}</span>
                    <span className="sub">{label(t)} · {barberName(t.barber)}</span>
                  </span>
                  <span className="bebas nowrap" style={{ fontSize: 26 }}>{money(total(t))}</span>
                  <Icon name="next" size={18} width={2} />
                </button>
              ))}
            </section>
          )}

          <section className="stack" style={{ gap: 8 }}>
            <span className="eyebrow">En attente · {waiting.length}</span>
            {waiting.length === 0 ? (
              <span className="small mute">Personne n'attend.</span>
            ) : (
              <div className="list">
                {waiting.map((t) => {
                  const e = p.eta[t.n];
                  return (
                    <div key={t.n} className="li">
                      <span className="num">#{t.n}</span>
                      <span className="stack grow">
                        <span style={{ fontWeight: 500 }}>{who(t)}</span>
                        <span className="small mute">{label(t)} · {t.pref === 'any' ? 'premier libre' : 'demande ' + barberName(t.pref)}</span>
                      </span>
                      <span className="stack" style={{ alignItems: 'flex-end' }}>
                        <span className="small nowrap" style={{ fontWeight: 600 }}>{e ? clock(roundUp5(e.at)) : ''}</span>
                        <span className="small mute nowrap">attend {Math.max(0, Math.floor(now - t.created))} min</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {appts.length > 0 && (
            <section className="stack" style={{ gap: 8 }}>
              <span className="eyebrow">Prévu aujourd'hui</span>
              {appts.map((a) => (
                <div key={a.id} className="li card" style={{ flexDirection: 'row', borderRadius: 14, padding: '10px 10px 10px 14px', gap: 12 }}>
                  <span className="stack grow">
                    <span style={{ fontWeight: 500 }}>{a.name} · {a.items.map((i) => i.name).join(' + ')}</span>
                    <span className="small mute">Heure indiquée {clock(a.at)} · {barberName(a.barber)}</span>
                  </span>
                  <button type="button" className="ghost" onClick={() => { dispatch({ type: 'arrive', id: a.id }); }}>Il est là</button>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
      {empty && appts.length > 0 && (
        <section className="stack" style={{ gap: 8 }}>
          <span className="eyebrow">Prévu aujourd'hui</span>
          {appts.map((a) => (
            <div key={a.id} className="li card" style={{ flexDirection: 'row', borderRadius: 14, padding: '10px 10px 10px 14px', gap: 12 }}>
              <span className="stack grow">
                <span style={{ fontWeight: 500 }}>{a.name} · {a.items.map((i) => i.name).join(' + ')}</span>
                <span className="small mute">Heure indiquée {clock(a.at)} · {barberName(a.barber)}</span>
              </span>
              <button type="button" className="ghost" onClick={() => dispatch({ type: 'arrive', id: a.id })}>Il est là</button>
            </div>
          ))}
        </section>
      )}
      <button type="button" className="primary" onClick={() => go('caisse-nouveau')}>
        <Icon name="plus" color="#fff" width={2} />
        Nouveau client
      </button>
      <Toast text={toast} onDone={clear} />
    </div>
  );
}

const busy = (s, id) => s.tickets.some((t) => t.status === 'service' && t.barber === id);
const freeCount = (s) => BARBERS.filter((b) => !busy(s, b.id)).length;
function freeNames(s) {
  const n = BARBERS.filter((b) => !busy(s, b.id)).map((b) => b.name);
  if (!n.length) return 'Les trois coiffeurs sont occupés';
  return n.length === 1 ? n[0] : n.slice(0, -1).join(', ') + ' et ' + n[n.length - 1];
}

// ---------- Nouveau client ----------
export function Nouveau() {
  const { state, now, go, dispatch } = useStore();
  const [svc, setSvc] = useState('coupe');
  const [other, setOther] = useState({ name: '', price: '' });
  const [pref, setPref] = useState('any');
  const [name, setName] = useState('');
  const p = plan(state, now);
  const n = state.tickets.reduce((m, t) => Math.max(m, t.n), 0) + 1;
  const at = roundUp5(pref === 'any' ? p.firstAt : p.free[pref]);
  const price = parseInt(String(other.price).replace(/\D/g, ''), 10) || 0;
  const items = svc === 'autre' ? [{ id: 'autre', name: other.name.trim() || 'Autre prestation', price, dur: 30 }] : [{ ...SERVICES.find((s) => s.id === svc) }];
  const valid = svc !== 'autre' || (other.name.trim() && price > 0);

  function add() {
    dispatch({ type: 'add', name: name.trim(), items, pref });
    flash(`#${n} ajouté · passage vers ${clock(at)}`);
    go('caisse');
  }

  return (
    <div className="screen">
      <div className="between">
        <Back to="caisse" label="Fermer sans ajouter" icon="close" />
        <span className="small mute">Ticket #{n} · {clock(now)}</span>
      </div>
      <span className="h1">Nouveau client</span>
      <div className="scroll">
        <section className="stack" style={{ gap: 10 }}>
          <span style={{ fontWeight: 600 }}>1. Prestation</span>
          <div className="grid2">
            {SERVICES.map((s) => (
              <button key={s.id} type="button" className="tile" aria-pressed={svc === s.id} onClick={() => setSvc(s.id)}>
                <span style={{ fontWeight: svc === s.id ? 600 : 500 }}>{s.name}</span>
                <span className="small mute">{money(s.price)} · {s.dur} min</span>
              </button>
            ))}
            <button type="button" className="tile" aria-pressed={svc === 'autre'} style={svc === 'autre' ? null : { background: 'none', borderStyle: 'dashed', borderColor: '#434B5A' }} onClick={() => setSvc('autre')}>
              <span style={{ fontWeight: 500 }}>Autre…</span>
            </button>
          </div>
          {svc === 'autre' && (
            <div className="grid2">
              <input id="autre-nom" className="field" placeholder="Prestation" value={other.name} onChange={(e) => setOther({ ...other, name: e.target.value })} aria-label="Nom de la prestation" />
              <input id="autre-prix" className="field" placeholder="Prix FCFA" inputMode="numeric" value={other.price} onChange={(e) => setOther({ ...other, price: e.target.value })} aria-label="Prix en FCFA" />
            </div>
          )}
        </section>
        <section className="stack" style={{ gap: 10 }}>
          <span style={{ fontWeight: 600 }}>2. Coiffeur</span>
          <div className="list">
            {[{ id: 'any', name: 'Premier libre' }, ...BARBERS].map((b) => {
              const t = roundUp5(b.id === 'any' ? p.firstAt : p.free[b.id]);
              const on = pref === b.id;
              return (
                <button key={b.id} type="button" className="li" aria-pressed={on} style={{ minHeight: 50 }} onClick={() => setPref(b.id)}>
                  <span className={'radio' + (on ? ' on' : '')} />
                  <span className="grow" style={{ fontWeight: on ? 600 : 400 }}>{b.name}</span>
                  <span className={'small nowrap' + (on ? '' : ' mute')} style={{ fontWeight: on ? 600 : 400 }}>{t <= now + 2 ? 'tout de suite' : 'vers ' + clock(t)}</span>
                </button>
              );
            })}
          </div>
        </section>
        <div className="stack" style={{ gap: 6 }}>
          <label htmlFor="prenom" className="small mute">Prénom pour l'appeler (facultatif)</label>
          <input id="prenom" className="field" placeholder="Ex. Karim" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </div>
      </div>
      <button type="button" className="primary" disabled={!valid} onClick={add}>
        {at <= now + 2 ? `Ajouter #${n} · passe tout de suite` : `Ajouter #${n} · passage vers ${clock(at)}`}
      </button>
    </div>
  );
}

// ---------- Un client appelle ----------
export function Heure() {
  const { state, now, go } = useStore();
  const p = plan(state, now);
  const at = roundUp5(p.firstAt);
  const order = [...BARBERS].sort((a, b) => p.free[a.id] - p.free[b.id]);
  return (
    <div className="screen">
      <div className="between">
        <Back to="caisse" label="Retour à la file" />
        <span className="small mute">M'Badon · {clock(now)}</span>
      </div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="mute" style={{ fontSize: 16 }}>Un client appelle. Dites-lui de passer</span>
        <span className="bebas" style={{ fontSize: 'clamp(72px,26vw,104px)', lineHeight: 0.85 }}>{at <= now + 2 ? 'maintenant' : 'vers ' + clock(at)}</span>
        <span className="mute">Avec le premier coiffeur libre.</span>
      </div>
      <div className="scroll">
        <section className="stack" style={{ gap: 8 }}>
          <span style={{ fontWeight: 600 }}>Quand chaque fauteuil se libère</span>
          <div className="list">
            {order.map((b, i) => {
              const cur = state.tickets.find((t) => t.status === 'service' && t.barber === b.id);
              const queue = state.tickets.filter((t) => t.status === 'waiting' && p.eta[t.n]?.barber === b.id).map((t) => '#' + t.n + (t.name ? ' ' + t.name : ''));
              const desc = (cur ? `#${cur.n} en cours` : 'Libre') + (queue.length ? ', puis ' + queue.join(', ') : '');
              return (
                <div key={b.id} className="li">
                  <span className="avatar">{b.ini}</span>
                  <span className="stack grow">
                    <span style={{ fontWeight: i === 0 ? 600 : 500 }}>{b.name}</span>
                    <span className="small mute">{desc}</span>
                  </span>
                  <span className={'nowrap' + (i === 0 ? '' : ' mute')} style={{ fontWeight: i === 0 ? 600 : 400 }}>{clock(roundUp5(p.free[b.id]))}</span>
                </div>
              );
            })}
          </div>
          <span className="small mute">Calculé avec la durée habituelle de chaque prestation. Le chiffre s'ajuste tout seul.</span>
        </section>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <button type="button" className="primary" onClick={() => go('caisse-nouveau')}>Noter le client pour {clock(at)}</button>
        <button type="button" className="secondary" onClick={() => go('caisse')}>Juste renseigner, ne rien noter</button>
      </div>
    </div>
  );
}

// ---------- Encaissement ----------
const MICON = { cash: 'cash', wave: 'qr', om: 'mobile', mtn: 'mobile' };
export function Encaisser({ n }) {
  const { state, go, dispatch } = useStore();
  const t = state.tickets.find((x) => x.n === n);
  const [method, setMethod] = useState(null);
  const [adding, setAdding] = useState(false);
  if (!t || t.status !== 'topay') return <Gone />;
  const sum = total(t);
  function pay() {
    dispatch({ type: 'pay', n, method });
    go('caisse-paye-' + n);
  }
  return (
    <div className="screen">
      <div className="between">
        <Back to="caisse" label="Retour à la file" />
        <ProfileChip label="Caisse" />
      </div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="mute">Ticket #{t.n} · {who(t)} · avec {barberName(t.barber)}</span>
        <span className="bebas" style={{ fontSize: 80, lineHeight: 0.9 }}>{money(sum)} <span style={{ fontSize: 32, color: '#A9AEB8' }}>FCFA</span></span>
      </div>
      <div className="scroll">
        <div className="stack" style={{ borderTop: '1px solid #2A2C32' }}>
          {t.items.map((i, k) => (
            <div key={k} className="between" style={{ padding: '10px 0', borderBottom: '1px solid #2A2C32' }}>
              <span>{i.name}</span>
              <span className="row" style={{ gap: 6 }}>
                <span className="mute nowrap">{money(i.price)}</span>
                {t.items.length > 1 && (
                  <button type="button" aria-label={'Retirer ' + i.name} onClick={() => dispatch({ type: 'removeItem', n, index: k })} style={{ width: 36, height: 36, border: 0, background: 'none', color: '#A9AEB8', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="close" size={14} />
                  </button>
                )}
              </span>
            </div>
          ))}
          {adding ? (
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, paddingTop: 10 }}>
              {EXTRAS.map((x) => (
                <button key={x.id} type="button" className="pill" onClick={() => { dispatch({ type: 'addItem', n, item: { ...x } }); setAdding(false); }}>
                  {x.name} <span className="mute small">{money(x.price)}</span>
                </button>
              ))}
            </div>
          ) : (
            <button type="button" className="row mute small" style={{ minHeight: 44, padding: 0, background: 'none', border: 0, gap: 8 }} onClick={() => setAdding(true)}>
              <Icon name="plus" size={18} /> Ajouter une prestation ou un produit
            </button>
          )}
        </div>
        <section className="stack" style={{ gap: 10 }}>
          <span className="eyebrow">Moyen de paiement</span>
          <div className="grid2">
            {METHODS.map((m) => (
              <button key={m.id} type="button" className="tile" aria-pressed={method === m.id} style={{ height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 10 }} onClick={() => setMethod(m.id)}>
                <Icon name={MICON[m.id]} />
                <span style={{ fontWeight: method === m.id ? 600 : 500 }}>{m.id === 'wave' ? 'Wave (QR)' : m.name}</span>
              </button>
            ))}
          </div>
          {method && method !== 'cash' && <span className="small mute">Vérifiez la réception sur le téléphone du salon avant de valider.</span>}
        </section>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <button type="button" className="primary" disabled={!method} onClick={pay}>
          {method ? `Encaisser ${money(sum)} FCFA · ${methodName(method)}` : 'Choisissez le moyen de paiement'}
        </button>
        <span className="small mute" style={{ textAlign: 'center' }}>La carte fidélité se propose après le paiement.</span>
      </div>
    </div>
  );
}

function Gone() {
  const { go } = useStore();
  return (
    <div className="screen">
      <div className="empty">
        <span className="bebas" style={{ fontSize: 36 }}>Ticket déjà traité</span>
        <span className="mute">Il a peut-être été encaissé sur un autre écran.</span>
      </div>
      <button type="button" className="primary" onClick={() => go('caisse')}>Revenir à la file</button>
    </div>
  );
}

// ---------- Payé + fidélité ----------
export function Paye({ n }) {
  const { state, go, dispatch } = useStore();
  const t = state.tickets.find((x) => x.n === n);
  const [ok, setOk] = useState(false);
  if (!t) return <Gone />;
  function done() {
    if (ok) dispatch({ type: 'loyalty', n, value: true });
    flash(ok ? `Carte fidélité créée pour ${who(t)}` : `#${n} encaissé`);
    go('caisse');
  }
  return (
    <div className="screen">
      <div className="between" style={{ justifyContent: 'flex-end' }}><ProfileChip label="Caisse" /></div>
      <div className="stack" style={{ alignItems: 'center', gap: 14, textAlign: 'center', paddingTop: 24 }}>
        <span style={{ width: 96, height: 96, borderRadius: 48, border: '2px solid #5BC08A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" size={44} color="#5BC08A" width={2} />
        </span>
        <span className="bebas" style={{ fontSize: 56, lineHeight: 0.9 }}>Payé</span>
        <span className="mute" style={{ fontSize: 16 }}>{money(total(t))} FCFA reçus · {methodName(t.method)} · Ticket #{t.n}{t.name ? ' · ' + t.name : ''}</span>
      </div>
      <div className="card">
        <span style={{ fontSize: 16, fontWeight: 600 }}>Proposer la carte fidélité ?</span>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <input id="fid" type="checkbox" className="check" style={{ width: 22, height: 22, marginTop: 1 }} checked={ok} onChange={(e) => setOk(e.target.checked)} />
          <label htmlFor="fid" className="stack" style={{ gap: 4, lineHeight: 1.4 }}>
            <span>{t.name ? t.name + ' accepte' : 'Le client accepte'} la carte fidélité</span>
            <span className="small mute">Sans son accord, rien n'est enregistré à son nom.</span>
          </label>
        </div>
      </div>
      <button type="button" className="primary" style={{ marginTop: 'auto' }} onClick={done}>Valider et revenir à la file</button>
    </div>
  );
}

// ---------- Journal ----------
export function Journal() {
  const { state, go } = useStore();
  const d = dayStats(state);
  const list = [...d.paid].sort((a, b) => b.paidAt - a.paidAt);
  return (
    <div className="screen">
      <CaisseHeader title="Journal" />
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div className="stack">
          <span className="small mute">Encaissé aujourd'hui</span>
          <span className="bebas" style={{ fontSize: 56, lineHeight: 0.9 }}>{money(d.rev)} <span style={{ fontSize: 24, color: '#A9AEB8' }}>FCFA</span></span>
        </div>
        <span className="small mute" style={{ paddingBottom: 6 }}>{d.n} ticket{d.n > 1 ? 's' : ''}</span>
      </div>
      <div className="scroll">
        {list.length === 0 ? (
          <span className="small mute">Aucun ticket encaissé pour l'instant.</span>
        ) : (
          <div className="list">
            {list.map((t) => (
              <div key={t.n} className="li">
                <span className="num mute" style={{ fontSize: 24 }}>#{t.n}</span>
                <span className="stack grow">
                  <span style={{ fontWeight: 500 }}>{label(t)}</span>
                  <span className="small mute">{methodName(t.method)} · {clock(t.paidAt)} · {barberName(t.barber)}{t.loyalty ? ' · fidélité' : ''}</span>
                </span>
                <span className="bebas nowrap" style={{ fontSize: 24 }}>{money(total(t))}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <button type="button" className="primary" onClick={() => go('caisse-cloture')}>{state.closure ? 'Voir la clôture du jour' : 'Clôturer la journée'}</button>
    </div>
  );
}

// ---------- Clôture ----------
export function Cloture() {
  const { state, now, go, dispatch } = useStore();
  const d = dayStats(state);
  const [counted, setCounted] = useState('');
  const [note, setNote] = useState('');
  const [explain, setExplain] = useState(false);
  const [checks, setChecks] = useState({});
  const topay = state.tickets.filter((t) => t.status === 'topay').length;
  const c = parseInt(counted.replace(/\D/g, ''), 10);
  const hasCount = !Number.isNaN(c);
  const gap = hasCount ? c - d.byMethod.cash : 0;
  const momo = METHODS.filter((m) => m.id !== 'cash');
  const allChecked = momo.every((m) => checks[m.id] || d.byMethod[m.id] === 0);
  const cl = state.closure;

  if (cl) {
    return (
      <div className="screen">
        <div className="between"><Back to="caisse-journal" label="Retour au journal" /><ProfileChip label="Caisse" /></div>
        <div className="stack" style={{ alignItems: 'center', gap: 14, textAlign: 'center', paddingTop: 24 }}>
          <span style={{ width: 96, height: 96, borderRadius: 48, border: '2px solid #5BC08A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={44} color="#5BC08A" width={2} />
          </span>
          <span className="bebas" style={{ fontSize: 52, lineHeight: 0.9 }}>Journée clôturée</span>
          <span className="mute" style={{ fontSize: 16 }}>À {clock(cl.at)} · {money(cl.rev)} FCFA · {cl.n} clients. Le patron l'a reçue.</span>
        </div>
        <div className="card">
          <div className="between"><span className="mute">Espèces attendues</span><span style={{ fontWeight: 600 }}>{money(cl.expected)}</span></div>
          <div className="between"><span className="mute">Espèces comptées</span><span style={{ fontWeight: 600 }}>{money(cl.counted)}</span></div>
          <div className="between"><span className="mute">Écart</span><span style={{ fontWeight: 600, color: cl.gap ? '#E8A33D' : '#5BC08A' }}>{cl.gap ? (cl.gap > 0 ? '+' : '−') + money(Math.abs(cl.gap)) : 'aucun'}</span></div>
          {cl.note && <span className="small mute">« {cl.note} »</span>}
        </div>
        <button type="button" className="primary" style={{ marginTop: 'auto' }} onClick={() => go('accueil')}>Terminer</button>
      </div>
    );
  }

  function close() {
    dispatch({ type: 'close', data: { rev: d.rev, n: d.n, expected: d.byMethod.cash, counted: c, gap, note: note.trim(), byMethod: d.byMethod } });
  }

  return (
    <div className="screen">
      <div className="between">
        <Back to="caisse-journal" label="Retour au journal" />
        <span className="small mute">M'Badon · {clock(now)}</span>
      </div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="h1">Clôture du jour</span>
        <span className="mute">{money(d.rev)} FCFA · {d.n} clients · M'Badon</span>
      </div>
      <div className="scroll">
        {topay > 0 && (
          <button type="button" className="alert" style={{ color: 'inherit', textAlign: 'left' }} onClick={() => go('caisse')}>
            <Icon name="warn" color="#E8A33D" width={2} />
            <span className="grow">{topay} ticket{topay > 1 ? 's restent' : ' reste'} à encaisser</span>
            <Icon name="next" size={18} />
          </button>
        )}
        <div className="card">
          <span style={{ fontWeight: 600 }}>Espèces</span>
          <div className="between"><span className="mute">Attendues d'après le journal</span><span style={{ fontWeight: 600 }}>{money(d.byMethod.cash)}</span></div>
          <div className="stack" style={{ gap: 6 }}>
            <label htmlFor="compte" className="small mute">Comptées dans la caisse</label>
            <input id="compte" className="big-field" inputMode="numeric" placeholder="0" value={counted} onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); setCounted(v ? money(+v) : ''); }} autoComplete="off" />
          </div>
          {hasCount && gap !== 0 && (
            <div className="alert">
              <Icon name="warn" color="#E8A33D" width={2} />
              <span className="grow">Écart de <b>{money(Math.abs(gap))} FCFA</b> en {gap < 0 ? 'moins' : 'trop'}</span>
              {!explain && <button type="button" className="ghost" onClick={() => setExplain(true)}>Expliquer</button>}
            </div>
          )}
          {hasCount && gap !== 0 && explain && (
            <textarea id="note" aria-label="Explication de l'écart" placeholder="Ex. monnaie rendue en trop au #14" value={note} onChange={(e) => setNote(e.target.value)} />
          )}
          {hasCount && gap === 0 && (
            <div className="okbox"><Icon name="check" color="#5BC08A" width={2} /><span>Le compte est bon.</span></div>
          )}
        </div>
        <section className="stack" style={{ gap: 8 }}>
          <span style={{ fontWeight: 600 }}>Mobile Money · à vérifier sur les téléphones du salon</span>
          <div className="list">
            {momo.map((m) => (
              <label key={m.id} className="li" style={{ minHeight: 48, cursor: 'pointer' }}>
                <input type="checkbox" className="check" checked={!!checks[m.id]} onChange={(e) => setChecks({ ...checks, [m.id]: e.target.checked })} />
                <span className="grow">{m.name}</span>
                <span className="nowrap" style={{ fontWeight: 600 }}>{money(d.byMethod[m.id])}</span>
              </label>
            ))}
          </div>
        </section>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <button type="button" className="primary" disabled={!hasCount || !allChecked} onClick={close}>
          {!hasCount ? 'Comptez les espèces pour clôturer' : !allChecked ? 'Cochez chaque Mobile Money vérifié' : 'Clôturer et envoyer au patron'}
        </button>
        <span className="small mute" style={{ textAlign: 'center' }}>Prix et montants de démonstration</span>
      </div>
    </div>
  );
}
