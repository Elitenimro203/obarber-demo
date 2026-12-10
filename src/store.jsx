import { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { seed } from './data.js';
import { createSync } from './sync.js';

// L'état de la journée = la suite des actions de tous les téléphones, rejouées dans l'ordre.
// Chaque téléphone envoie ses actions à Supabase et reçoit celles des autres en direct.
// Sans réseau, les actions attendent dans le téléphone et partent au retour du réseau.
// Sans Supabase configuré, la démo tourne seule dans ce navigateur (mode local).

export const nowOf = (s) => s.startMin + (Date.now() - s.resetAt) / 60000;

export function reducer(s, a) {
  const now = a.now;
  const find = (n) => s.tickets.find((t) => t.n === n);
  const upd = (n, f) => ({ ...s, tickets: s.tickets.map((t) => (t.n === n ? { ...t, ...f(t) } : t)) });
  const nextN = () => s.tickets.reduce((m, t) => Math.max(m, t.n), 0) + 1;
  const undo = (patch) => ({ ...(s.undo || {}), ...patch });
  switch (a.type) {
    case 'reset':
      return { ...seed(a.scenario, a.resetAt), prices: (s && s.prices) || {} };
    case 'add':
      return { ...s, tickets: [...s.tickets, { n: nextN(), lid: a.lid, name: a.name || '', items: a.items, pref: a.pref || 'any', status: 'waiting', created: now, src: a.src || 'caisse' }] };
    case 'arrive': {
      const ap = s.appts.find((x) => x.id === a.id);
      if (!ap) return s;
      return {
        ...s,
        appts: s.appts.filter((x) => x.id !== a.id),
        tickets: [...s.tickets, { n: nextN(), name: ap.name, items: ap.items, pref: ap.barber, status: 'waiting', created: now }],
      };
    }
    case 'take': {
      // Deux coiffeurs touchent le même client : le premier arrivé au serveur le garde.
      const t = find(a.n);
      if (!t || t.status !== 'waiting') return s;
      if (s.tickets.some((x) => x.status === 'service' && x.barber === a.barber)) return s;
      return { ...upd(a.n, () => ({ status: 'service', barber: a.barber, started: now })), undo: undo({ [a.barber]: null }) };
    }
    case 'addItem':
      return find(a.n) ? upd(a.n, (t) => ({ items: [...t.items, a.item] })) : s;
    case 'removeItem':
      return find(a.n) && find(a.n).items.length > 1 ? upd(a.n, (t) => ({ items: t.items.filter((_, i) => i !== a.index) })) : s;
    case 'finish': {
      const t = find(a.n);
      if (!t || t.status !== 'service') return s;
      return { ...upd(a.n, () => ({ status: 'topay', finished: now })), undo: undo({ [a.barber]: a.n }) };
    }
    case 'undoFinish': {
      const t = find(a.n);
      if (!t || t.status !== 'topay') return s;
      return { ...upd(a.n, () => ({ status: 'service', finished: null })), undo: undo({ [t.barber]: null }) };
    }
    case 'pay': {
      const t = find(a.n);
      if (!t || t.status !== 'topay') return s;
      return { ...upd(a.n, () => ({ status: 'paid', method: a.method, paidAt: now, loyalty: false })), undo: undo({ [t.barber]: null }) };
    }
    case 'loyalty':
      return find(a.n) ? upd(a.n, () => ({ loyalty: a.value })) : s;
    case 'price':
      return { ...s, prices: { ...(s.prices || {}), [a.id]: Math.max(0, Math.round(a.price)) } };
    case 'cancel': {
      // Client parti avant son tour, ou erreur de saisie : le ticket reste visible, barré.
      const t = find(a.n);
      if (!t || !['waiting', 'service', 'topay'].includes(t.status)) return s;
      return upd(a.n, () => ({ status: 'cancelled', cancelReason: a.reason || '', cancelledAt: now, cancelBy: a.by }));
    }
    case 'refund': {
      // Annuler un encaissement : jamais effacé, le patron voit qui, quand et pourquoi.
      const t = find(a.n);
      if (!t || t.status !== 'paid') return s;
      return upd(a.n, () => ({ status: 'cancelled', refunded: true, cancelReason: a.reason || '', cancelledAt: now, cancelBy: a.by }));
    }
    case 'out':
      return { ...s, outs: [...(s.outs || []), { at: now, amount: Math.max(0, Math.round(a.amount)), reason: a.reason || '', by: a.by }] };
    case 'close':
      return s.closure ? s : { ...s, closure: { at: now, ...a.data } };
    default:
      return s;
  }
}

const Ctx = createContext(null);

function readRoute() {
  const h = decodeURIComponent(location.hash.replace(/^#/, ''));
  return h || 'accueil';
}

export function StoreProvider({ children, sync: given, mode = 'demo', actor = null, setActor = () => {}, account = null }) {
  const sync = useMemo(() => given || createSync(reducer), [given]);
  const [snap, setSnap] = useState(() => sync.snapshot());
  useEffect(() => sync.subscribe(setSnap), [sync]);

  const state = snap.state;
  const ref = useRef(state);
  ref.current = state;
  const dispatch = useCallback((a) => sync.dispatch({ ...a, now: nowOf(ref.current), ...(actor && !a.by ? { by: actor.id } : {}) }), [sync, actor]);

  // Horloge de la démo : minutes d'attente, chronomètre, heures estimées.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => { setRoute(readRoute()); window.scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((r) => { if (location.hash !== '#' + r) location.hash = r; }, []);

  // Le poste affiché sur ce téléphone, visible des autres (« 3 téléphones connectés »).
  const poste = route.startsWith('caisse') ? 'caisse' : route.startsWith('coiffeur') ? 'coiffeur' : route.startsWith('patron') ? 'patron' : 'accueil';
  useEffect(() => { sync.setPoste(poste); }, [sync, poste]);

  const value = { state, dispatch, now: nowOf(state), route, go, net: snap.net, sync, mode, actor, setActor, account, ready: snap.ready !== false };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
