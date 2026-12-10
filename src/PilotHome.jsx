import { useStore } from './store.jsx';
import { Ic, NetBadge } from './ui.jsx';
import { SALON, SCENES, LINKS, dayStats, money } from './data.js';

// Qui a le droit d'ouvrir quoi, selon la personne qui a tapé son code sur ce téléphone.
export const isManager = (a) => a?.role === 'gerant';
export const canCash = (a) => a && (a.role === 'gerant' || a.role === 'caisse' || a.can_cash);
export const hasChair = (a) => a && (a.role === 'coiffeur' || (a.role === 'gerant' && a.chair));

export function allowed(actor, route) {
  if (!actor) return false;
  const base = route.split('-')[0];
  if (['accueil', 'carte', 'ticket'].includes(base)) return true;
  if (isManager(actor)) return true;
  if (base === 'caisse') return !!canCash(actor);
  if (base === 'coiffeur') return route === 'coiffeur-' + actor.id;
  return false;
}

export function startRoute(actor) {
  if (!actor) return 'accueil';
  if (actor.role === 'caisse') return 'caisse';
  if (actor.role === 'coiffeur' && !actor.can_cash) return 'coiffeur-' + actor.id;
  return 'accueil';
}

const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir'; };

// Accueil du pilote : les postes que cette personne peut ouvrir, rien de plus.
export default function PilotHome() {
  const { go, actor, setActor, state } = useStore();
  const st = dayStats(state);
  const waiting = state.tickets.filter((t) => t.status === 'waiting').length;
  const tiles = [];
  if (canCash(actor)) tiles.push({ to: 'caisse', icon: 'till', title: 'Caisse', sub: "La file, l'encaissement, la clôture" });
  if (hasChair(actor)) tiles.push({ to: 'coiffeur-' + actor.id, icon: 'scissors', title: 'Mon fauteuil', sub: 'Mon client, Terminé, mon registre' });
  if (isManager(actor)) {
    tiles.push({ to: 'patron', icon: 'chart', title: 'Le salon en direct', sub: 'Recette, équipe, attente' });
    tiles.push({ to: 'gestion', icon: 'book', title: 'Gestion', sub: 'Équipe, carte et prix, réglages' });
  }
  return (
    <main className="app">
      <header className="top"><div className="logo">O’ BARBER</div><div className="hi"><small><NetBadge /></small><b>{SALON.name} · {SALON.space}</b></div></header>
      <section className="hero swap" style={{ height: 220 }}>
        <img src={SCENES[0]} alt="" />
        <div className="tx">
          <span className="chip acc">{waiting} en attente</span> {isManager(actor) && <span className="chip">{money(st.rev)} F aujourd'hui</span>}
          <h1>{hello()}, <span>{actor.name.split(' ')[0]}</span>.</h1>
          <div className="sub">Que fais-tu sur ce téléphone ?</div>
        </div>
      </section>
      <section className="roles">
        {tiles.map((r) => (
          <button key={r.to} type="button" className="role press" onClick={() => go(r.to)}>
            <span className="ic"><Ic name={r.icon} /></span>
            <span style={{ flex: 1 }}><b>{r.title}</b><span>{r.sub}</span></span>
            <Ic name="arrow" style={{ color: 'var(--mute)' }} />
          </button>
        ))}
      </section>
      <p className="note" style={{ fontSize: 13 }}>Le client n'installe rien : il scanne le QR de l'entrée et prend son ticket sur <a href={LINKS.carte()} style={{ color: 'var(--accT)' }}>la carte</a>.</p>
      <button type="button" className="btn ghost press" style={{ width: '100%', marginTop: 22 }} onClick={() => setActor(null)}><Ic name="swap" /> Changer d'utilisateur</button>
    </main>
  );
}
