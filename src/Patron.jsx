import { useState } from 'react';
import { useStore } from './store.jsx';
import { Icon, ProfileChip, Back } from './ui.jsx';
import { BARBERS, SALON2, MBADON_BASE, dayStats, money, clock } from './data.js';

const round50 = (x) => Math.round(x / 50) * 50;

export function Direct() {
  const { state, now, go } = useStore();
  const [salon, setSalon] = useState('mb');
  const d = dayStats(state);
  const waiting = state.tickets.filter((t) => t.status === 'waiting');
  const topay = state.tickets.filter((t) => t.status === 'topay').length;
  const busy = state.tickets.filter((t) => t.status === 'service');
  const wait = waiting.length ? Math.max(...waiting.map((t) => Math.floor(now - t.created))) : 0;
  const cl = state.closure;
  const s2 = salon === 's2';

  const head = s2 ? { rev: SALON2.today.rev, n: SALON2.today.n } : { rev: d.rev, n: d.n };
  const chairs = s2
    ? SALON2.chairs
    : BARBERS.map((b) => {
        const t = busy.find((x) => x.barber === b.id);
        return { name: b.name, ini: b.ini, label: t ? `#${t.n} · ${Math.floor(now - t.started)} min` : 'Libre' };
      });
  const shownWait = s2 ? SALON2.today.wait : wait;
  const hot = shownWait >= 20;

  return (
    <div className="screen">
      <div className="between">
        <button type="button" className="chip" onClick={() => setSalon(s2 ? 'mb' : 's2')} aria-label="Changer de salon">
          {s2 ? 'Salon 2' : "M'Badon"} <Icon name="down" size={14} width={2.2} />
        </button>
        <ProfileChip label="Patron" />
      </div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="row small mute" style={{ gap: 8 }}><span className="dot" style={{ background: '#5BC08A' }} />En direct · mercredi 2 décembre, {clock(now)}</span>
        <span className="bebas" style={{ fontSize: 84, lineHeight: 0.85 }}>{money(head.rev)}</span>
        <span className="small mute">FCFA encaissés · {head.n} clients · panier moyen {money(head.n ? round50(head.rev / head.n) : 0)}</span>
      </div>
      <div className="scroll">
        {!s2 && cl && (
          <div className={cl.gap ? 'alert' : 'okbox'}>
            <Icon name={cl.gap ? 'warn' : 'check'} color={cl.gap ? '#E8A33D' : '#5BC08A'} width={2} />
            <span className="grow">Caisse clôturée à {clock(cl.at)} · {cl.gap ? `écart ${cl.gap > 0 ? '+' : '−'}${money(Math.abs(cl.gap))} FCFA` : 'aucun écart'}{cl.note ? ` · « ${cl.note} »` : ''}</span>
          </div>
        )}
        <section className="stack" style={{ gap: 8 }}>
          <span className="eyebrow">Fauteuils · {s2 ? '1 occupé' : `${busy.length} occupé${busy.length > 1 ? 's' : ''} · ${topay} à encaisser`}</span>
          <div className="list" style={{ background: '#1A1B1F', border: 0 }}>
            {chairs.map((c) => (
              <div key={c.name} className="li" style={{ minHeight: 58 }}>
                <span className="avatar">{c.ini}</span>
                <span className="grow" style={{ fontWeight: 500 }}>{c.name}</span>
                <span className="small nowrap" style={{ color: c.label === 'Libre' ? '#5BC08A' : '#A9AEB8' }}>{c.label}</span>
              </div>
            ))}
          </div>
        </section>
        <div className="row card" style={{ flexDirection: 'row', padding: 14, borderRadius: 14 }}>
          <span className="dot" style={{ background: hot ? '#E8A33D' : '#5BC08A' }} />
          <span className="grow">Attente à l'accueil</span>
          <span className="nowrap" style={{ fontWeight: 600, color: hot ? '#E8A33D' : undefined }}>{shownWait ? `${shownWait} min` : 'personne'}</span>
        </div>
      </div>
      <button type="button" className="primary" style={{ height: 56 }} onClick={() => go('patron-comparer')}>Comparer les salons</button>
      <span className="small mute" style={{ textAlign: 'center', marginTop: -8 }}>Données de démonstration{s2 ? '. Salon 2 est fictif.' : ''}</span>
    </div>
  );
}

export function Comparer() {
  const { state } = useStore();
  const [period, setPeriod] = useState('week');
  const d = dayStats(state);
  const mb =
    period === 'today'
      ? { rev: d.rev, n: d.n, wait: MBADON_BASE.todayWait }
      : { rev: MBADON_BASE[period].rev + d.rev, n: MBADON_BASE[period].n + d.n, wait: MBADON_BASE[period].wait };
  const s2 = SALON2[period];
  const unit = { today: "aujourd'hui", week: 'cette semaine', month: 'ce mois' }[period];
  const ratio = s2.wait / mb.wait;
  const ratioTxt = ratio >= 1.8 && ratio < 2 ? 'presque 2 fois' : ratio >= 2 ? `${ratio.toFixed(1).replace('.', ',')} fois` : `${Math.round((ratio - 1) * 100)} %`;
  const rows = [
    ['Clients', mb.n, s2.n],
    ['Panier moyen', money(mb.n ? round50(mb.rev / mb.n) : 0), money(round50(s2.rev / s2.n))],
  ];

  return (
    <div className="screen">
      <div className="between">
        <div className="row">
          <Back to="patron" label="Retour au direct" />
          <span className="bebas" style={{ fontSize: 40, lineHeight: 1 }}>Comparer</span>
        </div>
        <ProfileChip label="Patron" />
      </div>
      <div className="tabs light">
        {[['today', "Aujourd'hui"], ['week', 'Semaine'], ['month', 'Mois']].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={period === k} style={{ fontSize: 14 }} onClick={() => setPeriod(k)}>{l}</button>
        ))}
      </div>
      <div className="card" style={{ flexDirection: 'row', padding: 14, borderRadius: 14 }}>
        <span style={{ lineHeight: 1.4 }}>
          {ratio > 1.1
            ? <>Salon 2 fait attendre ses clients <b>{ratio >= 1.8 ? ratioTxt + ' plus longtemps' : ratioTxt + ' de plus'}</b> que M'Badon ({s2.wait} min contre {mb.wait}).</>
            : <>Les deux salons font attendre leurs clients à peu près autant ({mb.wait} et {s2.wait} min).</>}
        </span>
      </div>
      <div className="grid2">
        <div className="stack" style={{ padding: 14, borderRadius: 16, background: '#F4F3EF', color: '#0F0F11', gap: 4 }}>
          <span className="small" style={{ fontWeight: 600 }}>M'Badon</span>
          <span className="bebas" style={{ fontSize: 'clamp(34px,11vw,44px)', lineHeight: 0.9 }}>{money(mb.rev)}</span>
          <span className="small" style={{ color: '#434B5A' }}>FCFA {unit}</span>
        </div>
        <div className="stack" style={{ padding: 14, borderRadius: 16, background: '#1A1B1F', border: '1px solid #6B7383', gap: 4 }}>
          <span className="small" style={{ fontWeight: 600 }}>Salon 2</span>
          <span className="bebas" style={{ fontSize: 'clamp(34px,11vw,44px)', lineHeight: 0.9 }}>{money(s2.rev)}</span>
          <span className="small mute">FCFA {unit}</span>
        </div>
      </div>
      <div className="stack" style={{ borderTop: '1px solid #2A2C32' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', padding: '12px 0', borderBottom: '1px solid #2A2C32' }} className="small mute"><span /><span>M'Badon</span><span>Salon 2</span></div>
        {rows.map(([k, a, b]) => (
          <div key={k} style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', padding: '12px 0', borderBottom: '1px solid #2A2C32' }}><span className="mute">{k}</span><span>{a}</span><span>{b}</span></div>
        ))}
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', padding: '12px 0', borderBottom: '1px solid #2A2C32' }}>
          <span className="mute">Attente moyenne</span><span>{mb.wait} min</span>
          <span style={{ color: s2.wait > mb.wait * 1.3 ? '#E8A33D' : undefined, fontWeight: 600 }}>{s2.wait} min</span>
        </div>
      </div>
      <span className="small mute" style={{ marginTop: 'auto' }}>Données de démonstration. Salon 2 est fictif. M'Badon inclut les tickets de la démo.</span>
    </div>
  );
}
