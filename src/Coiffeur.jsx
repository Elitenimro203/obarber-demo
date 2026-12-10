import { useStore } from './store.jsx';
import { Icon, ProfileChip, Back } from './ui.jsx';
import { BARBERS, EXTRAS, duration, label, who, clock, money, total } from './data.js';

export function Choix() {
  const { state, go } = useStore();
  return (
    <div className="screen">
      <div className="between">
        <Back to="accueil" label="Retour aux profils" />
        <span className="small mute">M'Badon</span>
      </div>
      <span className="h1">Qui êtes-vous ?</span>
      <div className="stack" style={{ gap: 12 }}>
        {BARBERS.map((b) => {
          const cur = state.tickets.find((t) => t.status === 'service' && t.barber === b.id);
          return (
            <button key={b.id} type="button" className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, textAlign: 'left', padding: 18 }} onClick={() => go('coiffeur-' + b.id)}>
              <span className="avatar" style={{ width: 48, height: 48, borderRadius: 24, fontSize: 15 }}>{b.ini}</span>
              <span className="stack grow">
                <span className="bebas" style={{ fontSize: 28, lineHeight: 1 }}>{b.name}</span>
                <span className="small mute">Fauteuil {b.chair} · {cur ? `#${cur.n} en cours` : 'disponible'}</span>
              </span>
              <Icon name="next" color="#A9AEB8" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

const mine = (t, id) => t.status === 'waiting' && (t.pref === id || t.pref === 'any');

export function MaFile({ id }) {
  const { state, now, go, dispatch } = useStore();
  const b = BARBERS.find((x) => x.id === id);
  if (!b) return <Choix />;
  const cur = state.tickets.find((t) => t.status === 'service' && t.barber === id);
  const queue = state.tickets.filter((t) => mine(t, id)).sort((a, c) => a.n - c.n);
  const next = queue[0];
  const appts = state.appts.filter((a) => a.barber === id);
  const un = (state.undo || {})[id]; const undo = un ? state.tickets.find((t) => t.n === un && t.status === 'topay') : null;
  const done = state.tickets.filter((t) => t.barber === id && (t.status === 'paid' || t.status === 'topay')).length;

  function take() {
    dispatch({ type: 'take', n: next.n, barber: id });
    go(`coiffeur-${id}-prestation`);
  }

  return (
    <div className="screen">
      <div className="between">
        <div className="stack">
          <span className="small mute">Fauteuil {b.chair} · {done} client{done > 1 ? 's' : ''} aujourd'hui</span>
          <span className="h1">{b.name}</span>
        </div>
        <ProfileChip label="Coiffeur" />
      </div>

      {undo && (
        <div className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: '10px 10px 10px 14px', borderRadius: 14 }}>
          <span className="grow">Prestation terminée. #{undo.n}{undo.name ? ' ' + undo.name : ''} est à la caisse.</span>
          <button type="button" className="ghost" onClick={() => { dispatch({ type: 'undoFinish', n: undo.n }); go(`coiffeur-${id}-prestation`); }}>Annuler</button>
        </div>
      )}

      <div className="scroll">
        {cur ? (
          <div className="stack" style={{ gap: 14, padding: 20, borderRadius: 24, background: '#F4F3EF', color: '#0F0F11' }}>
            <div className="between"><span style={{ fontWeight: 600, color: '#434B5A' }}>En cours</span><span className="small" style={{ color: '#434B5A' }}>depuis {Math.floor(now - cur.started)} min</span></div>
            <div className="stack" style={{ gap: 6 }}>
              <span className="bebas" style={{ fontSize: 96, lineHeight: 0.8 }}>#{cur.n}</span>
              <span style={{ fontSize: 20, fontWeight: 600 }}>{label(cur)}</span>
              <span style={{ color: '#434B5A' }}>{who(cur)}</span>
            </div>
            <button type="button" className="primary" onClick={() => go(`coiffeur-${id}-prestation`)}>Ouvrir la prestation</button>
          </div>
        ) : next ? (
          <div className="stack" style={{ gap: 14, padding: 20, borderRadius: 24, background: '#F4F3EF', color: '#0F0F11' }}>
            <div className="between"><span style={{ fontWeight: 600, color: '#434B5A' }}>Client suivant</span><span className="small" style={{ color: '#434B5A' }}>attend depuis {Math.max(0, Math.floor(now - next.created))} min</span></div>
            <div className="stack" style={{ gap: 6 }}>
              <span className="bebas" style={{ fontSize: 96, lineHeight: 0.8 }}>#{next.n}</span>
              <span style={{ fontSize: 20, fontWeight: 600 }}>{label(next)}</span>
              <span style={{ color: '#434B5A' }}>{who(next)} · {next.pref === id ? 'vous a demandé' : 'premier coiffeur libre'}</span>
            </div>
            <button type="button" className="primary" style={{ justifyContent: 'space-between', padding: '0 8px 0 20px' }} onClick={take}>
              Prendre ce client
              <span style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(0,0,0,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="next" color="#fff" width={2} /></span>
            </button>
          </div>
        ) : (
          <div className="card" style={{ alignItems: 'center', textAlign: 'center', padding: 28 }}>
            <span className="bebas" style={{ fontSize: 32, lineHeight: 1 }}>Personne pour vous</span>
            <span className="mute">Le prochain client ajouté à la caisse apparaîtra ici.</span>
          </div>
        )}

        {(queue.length > (cur ? 0 : 1) || appts.length > 0) && (
          <section className="stack" style={{ gap: 8 }}>
            <span className="eyebrow">Ensuite</span>
            {queue.slice(cur ? 0 : 1, 4).map((t) => (
              <div key={t.n} className="row" style={{ padding: '12px 14px', borderRadius: 14, background: '#1A1B1F' }}>
                <span className="num">#{t.n}</span>
                <span className="stack grow">
                  <span style={{ fontWeight: 500 }}>{label(t)}</span>
                  <span className="small mute">{t.pref === id ? `${who(t)} · vous a demandé` : `${who(t)} · premier libre`}</span>
                </span>
                <span className="small mute nowrap">{Math.max(0, Math.floor(now - t.created))} min</span>
              </div>
            ))}
            {appts.map((a) => (
              <div key={a.id} className="row" style={{ padding: '12px 14px', borderRadius: 14, background: '#1A1B1F' }}>
                <span className="num mute">—</span>
                <span className="stack grow">
                  <span style={{ fontWeight: 500 }}>{a.name} · {a.items.map((i) => i.name).join(' + ')}</span>
                  <span className="small mute">Heure indiquée {clock(a.at)}, pour vous</span>
                </span>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}

export function Prestation({ id }) {
  const { state, now, go, dispatch } = useStore();
  const t = state.tickets.find((x) => x.status === 'service' && x.barber === id);
  if (!t) return <MaFile id={id} />;
  const planned = duration(t);
  const el = Math.max(0, now - t.started);
  const mm = Math.floor(el);
  const ss = Math.floor((el - mm) * 60);
  const over = el > planned;
  const R = 116, C = 2 * Math.PI * R;
  const frac = Math.min(1, el / planned);
  const has = (x) => t.items.some((i) => i.id === x.id && i.name === x.name);

  function toggle(x) {
    const idx = t.items.findIndex((i) => i.id === x.id && i.name === x.name);
    if (idx >= 0 && t.items.length > 1) dispatch({ type: 'removeItem', n: t.n, index: idx });
    else if (idx < 0) dispatch({ type: 'addItem', n: t.n, item: { ...x } });
  }
  function finish() {
    dispatch({ type: 'finish', n: t.n, barber: id });
    go('coiffeur-' + id);
  }

  return (
    <div className="screen">
      <div className="between">
        <Back to={'coiffeur-' + id} label="Retour à ma file" />
        <ProfileChip label="Coiffeur" />
      </div>
      <div className="row" style={{ justifyContent: 'center', padding: '4px 0' }}>
        <div style={{ position: 'relative', width: 248, height: 248 }}>
          <svg width="248" height="248" viewBox="0 0 248 248" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
            <circle cx="124" cy="124" r={R} fill="none" stroke="#2A2C32" strokeWidth="3" />
            <circle cx="124" cy="124" r={R} fill="none" stroke={over ? '#E8A33D' : '#F4F3EF'} strokeWidth="3" strokeLinecap="round" strokeDasharray={`${C * frac} ${C}`} transform="rotate(-90 124 124)" />
          </svg>
          <div className="stack" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <span className="bebas" style={{ fontSize: 84, lineHeight: 0.9, fontVariantNumeric: 'tabular-nums' }}>{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</span>
            <span className="small" style={{ color: over ? '#E8A33D' : '#A9AEB8' }}>{over ? `${Math.floor(el - planned)} min de plus que prévu` : `sur ${planned} min prévues`}</span>
          </div>
        </div>
      </div>
      <div className="stack" style={{ gap: 4, textAlign: 'center' }}>
        <span className="bebas" style={{ fontSize: 36, lineHeight: 1 }}>#{t.n} · {label(t)}</span>
        <span className="mute">{who(t)} · commencé à {clock(t.started)}</span>
      </div>
      <section className="stack" style={{ gap: 10 }}>
        <span className="eyebrow">Le client ajoute</span>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {EXTRAS.map((x) => (
            <button key={x.id} type="button" className="pill" aria-pressed={has(x)} onClick={() => toggle(x)}>
              {has(x) && <Icon name="check" size={16} width={2.4} />}{x.name}
            </button>
          ))}
        </div>
      </section>
      <div className="stack" style={{ gap: 10, marginTop: 'auto' }}>
        <button type="button" className="primary" onClick={finish}>Terminer · {money(total(t))} FCFA</button>
        <span className="small mute" style={{ textAlign: 'center' }}>La caisse reçoit le client dès que vous terminez. Vous pourrez annuler.</span>
      </div>
    </div>
  );
}
