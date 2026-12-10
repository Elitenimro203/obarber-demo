import { sb, todayKey, emptyDay, uid } from './sb.js';
import { setConfig } from './data.js';

// Synchronisation du pilote.
// La configuration (salon, équipe, carte) vient des tables ; la journée = le journal « ops » du jour, rejoué.
// Une action faite sans réseau attend dans le téléphone et part au retour du réseau.

export function createPilotSync(reducer, salonId, actor) {
  const LS = 'obarber-pilote:' + salonId;
  const read = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
  const write = (o) => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch {} };
  const saved = read();
  const cid = saved.cid || uid();
  let day = todayKey();
  let server = saved.day === day ? saved.server || [] : [];
  let pending = (saved.pending || []).filter((p) => p.day === day);
  let config = saved.config || null;
  let net = 'connecting';
  let peers = { total: 1, caisse: 0, coiffeur: 0, patron: 0 };
  let poste = 'accueil';
  const listeners = new Set();
  let state;

  function replay() {
    let s = { ...emptyDay() };
    for (const a of [...server.map((e) => e.action), ...pending]) s = reducer(s, a) || s;
    if (config) {
      s.salon = config.salon; s.fond = config.salon?.fond; s.staffAll = config.staff; s.servicesAll = config.services; s.pins = config.pins;
    }
    return s;
  }
  function emit() {
    if (config) setConfig(config);
    state = replay();
    write({ cid, day, server, pending, config });
    const snap = { state, net: { status: net, pending: pending.length, peers }, ready: !!config };
    listeners.forEach((f) => f(snap));
  }
  const snapshot = () => { if (!state) { if (config) setConfig(config); state = replay(); } return { state, net: { status: net, pending: pending.length, peers }, ready: !!config }; };
  const setNet = (n) => { if (n !== net) { net = n; emit(); } };

  async function loadConfig() {
    const [a, b, c, d] = await Promise.all([
      sb.from('salons').select('*').eq('id', salonId).single(),
      sb.from('staff').select('*').eq('salon_id', salonId).order('sort'),
      sb.from('services').select('*').eq('salon_id', salonId).order('sort'),
      sb.rpc('has_pin', { p_salon: salonId }),
    ]);
    for (const r of [a, b, c, d]) if (r.error) throw r.error;
    config = { salon: a.data, staff: b.data, services: c.data, pins: (d.data || []).map((x) => (typeof x === 'string' ? x : Object.values(x)[0])) };
    emit();
  }

  function accept(row) {
    if (server.some((e) => e.id === row.id)) return false;
    server.push({ id: row.id, action: row.action });
    server.sort((x, y) => x.id - y.id);
    pending = pending.filter((p) => p.lid !== row.action.lid);
    return true;
  }

  let fetching = null;
  async function catchUp() {
    if (fetching) return fetching;
    fetching = (async () => {
      if (todayKey() !== day) { day = todayKey(); server = []; pending = pending.filter((p) => p.day === day); }
      const last = server.length ? server[server.length - 1].id : 0;
      const q = await sb.from('ops').select('id,kind,action').eq('salon_id', salonId).eq('day', day).gt('id', last).order('id').limit(5000);
      if (q.error) throw q.error;
      q.data.forEach(accept);
      emit();
    })().finally(() => { fetching = null; });
    return fetching;
  }

  let flushing = false;
  async function flush() {
    if (flushing) return;
    flushing = true;
    try {
      while (pending.length) {
        const a = pending[0];
        if (a.day !== todayKey()) { pending.shift(); continue; }
        const { day: _d, ...action } = a;
        const res = await sb.from('ops').insert({ salon_id: salonId, staff_id: a.by || null, client_id: cid, kind: a.type, action }).select('id,kind,action').single();
        if (res.error) throw res.error;
        accept(res.data);
        emit();
      }
      if (channelUp) setNet('live');
    } catch {
      setNet('offline');
      retry();
    } finally { flushing = false; }
  }

  let timer = null;
  function retry() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try { await loadConfig(); await catchUp(); await flush(); if (channelUp) setNet('live'); } catch { retry(); }
    }, 4000);
  }

  function dispatch(a) {
    pending.push({ ...a, lid: a.lid || uid(), by: a.by || actor()?.id || null, day: todayKey() });
    emit();
    flush();
  }

  let channelUp = false;
  const ch = sb.channel('salon:' + salonId, { config: { presence: { key: cid } } });
  ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ops', filter: 'salon_id=eq.' + salonId }, (p) => {
    if (p.new.day !== day) return;
    const last = server.length ? server[server.length - 1].id : 0;
    if (server.length && p.new.id > last + 1) { catchUp().catch(() => {}); return; }
    if (accept(p.new)) emit();
  });
  for (const t of ['staff', 'services'])
    ch.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: 'salon_id=eq.' + salonId }, () => loadConfig().catch(() => {}));
  ch.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'salons', filter: 'id=eq.' + salonId }, () => loadConfig().catch(() => {}));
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
      try { await loadConfig(); await catchUp(); setNet('live'); flush(); } catch { setNet('offline'); retry(); }
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
      channelUp = false;
      setNet('offline');
      retry();
    }
  });
  addEventListener('online', () => retry());
  addEventListener('offline', () => setNet('offline'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) catchUp().then(flush).catch(() => {}); });
  setInterval(() => { if (todayKey() !== day) catchUp().catch(() => {}); }, 60000);

  return {
    snapshot,
    subscribe: (f) => (listeners.add(f), () => listeners.delete(f)),
    dispatch,
    reloadConfig: loadConfig,
    setPoste(p) { if (p !== poste) { poste = p; if (channelUp) ch.track({ poste }).catch(() => {}); } },
    close() { sb.removeChannel(ch); },
    room: salonId,
    salonId,
  };
}

// Côté client, sans compte : la carte et la file du jour, rafraîchies toutes les 10 secondes.
export function createPublicSync(reducer, salonId) {
  let day = todayKey();
  let ops = [];
  let config = null;
  let net = 'connecting';
  const listeners = new Set();
  let state;
  const mine = []; // tickets pris sur ce téléphone, en attente de confirmation
  function replay() {
    let s = { ...emptyDay() };
    for (const a of [...ops.map((o) => o.action), ...mine]) s = reducer(s, a) || s;
    if (config) {
      // La file publique ne contient que l'identifiant des prestations : on remet nom, prix et icône.
      const byId = Object.fromEntries(config.services.map((x) => [x.id, x]));
      const fill = (it) => { const x = byId[it.id]; return x ? { name: x.name, price: x.price, icon: x.icon, ...it } : { name: 'Prestation', price: 0, ...it }; };
      s = { ...s, tickets: s.tickets.map((t) => ({ ...t, items: (t.items || []).map(fill) })), salon: config.salon, fond: config.salon?.fond, public: true };
    }
    return s;
  }
  function emit() {
    if (config) setConfig(config);
    state = replay();
    const snap = { state, net: { status: net, pending: mine.length, peers: { total: 1 } }, ready: !!config };
    listeners.forEach((f) => f(snap));
  }
  const snapshot = () => { if (!state) state = replay(); return { state, net: { status: net, pending: 0, peers: { total: 1 } }, ready: !!config }; };
  async function load() {
    try {
      if (!config) {
        const [a, b, c] = await Promise.all([
          sb.rpc('public_salon', { p_salon: salonId }),
          sb.from('services').select('*').eq('salon_id', salonId).order('sort'),
          sb.rpc('public_staff', { p_salon: salonId }),
        ]);
        for (const r of [a, b, c]) if (r.error) throw r.error;
        config = { salon: a.data, services: b.data, staff: (c.data || []).map((x) => ({ ...x, role: 'coiffeur', active: true })) };
      }
      if (todayKey() !== day) { day = todayKey(); ops = []; }
      const d = await sb.rpc('public_day', { p_salon: salonId });
      if (d.error) throw d.error;
      ops = d.data;
      for (let i = mine.length - 1; i >= 0; i--) if (ops.some((o) => o.action.lid === mine[i].lid)) mine.splice(i, 1);
      net = 'live';
    } catch { net = 'offline'; }
    emit();
  }
  load();
  setInterval(load, 10000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  return {
    snapshot,
    subscribe: (f) => (listeners.add(f), () => listeners.delete(f)),
    dispatch() {},
    async take(service, pref, now) {
      const lid = uid();
      const r = await sb.rpc('take_ticket', { p_salon: salonId, p_service: service.id, p_pref: pref, p_lid: lid, p_now: now });
      if (r.error) throw r.error;
      mine.push({ type: 'add', lid, name: '', pref, src: 'qr', now, items: [{ id: service.id, dur: service.dur }] });
      await load();
      return lid;
    },
    setPoste() {},
    room: salonId,
    salonId,
  };
}
