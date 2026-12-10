import { createClient } from '@supabase/supabase-js';
import { seed } from './data.js';

// Synchronisation des téléphones du salon.
// Supabase garde la suite des actions de la journée (table demo_events) ; chaque téléphone la rejoue.
// Une action faite sans réseau est gardée dans le téléphone (file d'attente) et envoyée au retour du réseau.

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_KEY;
const ROOM = import.meta.env.VITE_ROOM || 'obarber';
const LS = 'obarber-live-v2:' + ROOM;
const STALE = 4 * 3600 * 1000; // après 4 h, la démo repart d'une journée neuve

const read = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
const write = (o) => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch {} };
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function createSync(reducer) {
  const saved = read();
  const cid = saved.cid || uid();
  let server = saved.server || []; // actions confirmées depuis la dernière remise à zéro : [{ id, action }]
  let lastId = saved.lastId || 0;
  let pending = saved.pending || []; // actions de ce téléphone pas encore confirmées
  let net = URL && KEY ? 'connecting' : 'local';
  let peers = { total: 1, caisse: 0, coiffeur: 0, patron: 0 };
  let poste = 'accueil';
  const boot = Date.now();
  const listeners = new Set();
  let state;

  function replay() {
    let s = null;
    for (const a of [...server.map((e) => e.action), ...pending]) {
      if (a.type === 'reset') s = reducer(null, a);
      else s = reducer(s || seed('live', boot), a);
    }
    return s || seed('live', boot);
  }
  function emit() {
    state = replay();
    write({ cid, server, lastId, pending });
    const snap = { state, net: { status: net, pending: pending.length, peers } };
    listeners.forEach((f) => f(snap));
  }
  const snapshot = () => ({ state: state || (state = replay()), net: { status: net, pending: pending.length, peers } });
  const setNet = (n) => { if (n !== net) { net = n; emit(); } };

  function dispatch(a) {
    pending.push({ ...a, lid: uid(), by: cid });
    if (net === 'local') { server = server.concat(pending.map((x) => ({ id: ++lastId, action: x }))); pending = []; compactLocal(); }
    emit();
    flush();
  }
  function compactLocal() {
    const i = server.map((e) => e.action.type).lastIndexOf('reset');
    if (i > 0) server = server.slice(i);
  }

  // ---------- mode local (pas de Supabase) : les onglets du même navigateur se suivent ----------
  if (net === 'local') {
    addEventListener('storage', (e) => {
      if (e.key !== LS || !e.newValue) return;
      try { const o = JSON.parse(e.newValue); server = o.server || []; lastId = o.lastId || 0; state = replay(); listeners.forEach((f) => f(snapshot())); } catch {}
    });
    const s = replay();
    if (!server.length || Date.now() - s.resetAt > STALE) dispatch({ type: 'reset', scenario: 'live', resetAt: Date.now(), now: 0 });
    return { snapshot, subscribe: (f) => (listeners.add(f), () => listeners.delete(f)), dispatch, setPoste() {}, room: ROOM };
  }

  // ---------- mode connecté ----------
  const sb = createClient(URL, KEY, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 20 } } });

  function accept(row) {
    if (row.id <= lastId && server.some((e) => e.id === row.id)) return false;
    if (row.kind === 'reset') server = [{ id: row.id, action: row.action }];
    else if (row.id > (server[0]?.id || 0)) server.push({ id: row.id, action: row.action });
    server.sort((x, y) => x.id - y.id);
    lastId = Math.max(lastId, row.id);
    pending = pending.filter((p) => p.lid !== row.action.lid);
    return true;
  }

  let ready = false; // vrai une fois la journée chargée depuis le serveur
  let fetching = null;
  async function catchUp() {
    if (fetching) return fetching;
    fetching = (async () => {
      // Dernière remise à zéro de la salle, puis tout ce qui a suivi.
      const r = await sb.from('demo_events').select('id').eq('room', ROOM).eq('kind', 'reset').order('id', { ascending: false }).limit(1);
      if (r.error) throw r.error;
      const from = r.data[0]?.id || 0;
      const fresh = from && from === server[0]?.id;
      const q = await sb.from('demo_events').select('id,kind,action').eq('room', ROOM).gte('id', fresh ? lastId + 1 : from).order('id').limit(2000);
      if (q.error) throw q.error;
      if (!fresh) { server = []; lastId = 0; }
      q.data.forEach(accept);
      const s = replay();
      const needReset = !from || Date.now() - s.resetAt > STALE;
      if (needReset && !pending.some((p) => p.type === 'reset')) pending.unshift({ type: 'reset', scenario: 'live', resetAt: Date.now(), now: 0, lid: uid(), by: cid });
      ready = true;
      emit();
    })().finally(() => { fetching = null; });
    return fetching;
  }

  let flushing = false;
  async function flush() {
    if (flushing || !ready) return;
    flushing = true;
    try {
      while (pending.length) {
        const a = pending[0];
        const res = await sb.from('demo_events').insert({ room: ROOM, client_id: cid, kind: a.type, action: a }).select('id,kind,action').single();
        if (res.error) throw res.error;
        accept(res.data);
        emit();
      }
      if (net !== 'live' && channelUp) setNet('live');
    } catch {
      setNet('offline');
      retry();
    } finally { flushing = false; }
  }

  let timer = null;
  function retry() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try { await catchUp(); await flush(); if (channelUp) setNet('live'); } catch { retry(); }
    }, 4000);
  }

  let channelUp = false;
  const ch = sb.channel('salle:' + ROOM, { config: { presence: { key: cid } } });
  ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'demo_events', filter: 'room=eq.' + ROOM }, (p) => {
    const row = p.new;
    if (row.kind !== 'reset' && server.length && row.id > lastId + 1) { catchUp().catch(() => {}); return; } // un trou : on recharge
    if (accept(row)) emit();
  });
  ch.on('presence', { event: 'sync' }, () => {
    const st = ch.presenceState();
    const c = { total: 0, caisse: 0, coiffeur: 0, patron: 0 };
    for (const k in st) { c.total++; const p = st[k][0]?.poste; if (c[p] !== undefined) c[p]++; }
    peers = c;
    emit();
  });
  ch.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      channelUp = true;
      ch.track({ poste }).catch(() => {});
      try { await catchUp(); setNet('live'); flush(); } catch { setNet('offline'); retry(); }
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
      channelUp = false;
      setNet('offline');
      retry();
    }
  });

  addEventListener('online', () => retry());
  addEventListener('offline', () => setNet('offline'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) catchUp().then(flush).catch(() => {}); });

  emit();
  return {
    snapshot,
    subscribe: (f) => (listeners.add(f), () => listeners.delete(f)),
    dispatch,
    setPoste(p) { if (p !== poste) { poste = p; if (channelUp) ch.track({ poste }).catch(() => {}); } },
    room: ROOM,
  };
}
