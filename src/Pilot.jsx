import { useEffect, useMemo, useState } from 'react';
import { sb } from './sb.js';
import { StoreProvider, reducer, useStore } from './store.jsx';
import { createPilotSync } from './pilot.js';
import { CATALOG_TYPE, LINKS, initials } from './data.js';
import { Ic, buzz, Field } from './ui.jsx';
import App from './App.jsx';
import { allowed, startRoute } from './PilotHome.jsx';

const ROLE_TXT = { gerant: 'Gérant', caisse: 'Caisse', coiffeur: 'Coiffeur' };

function Frame({ title, sub, children }) {
  return (
    <main className="app pl">
      <header className="top"><div className="logo">O’ BARBER</div><div className="hi"><small>Pilote</small><b>{title}</b></div></header>
      {sub && <p className="pl-sub">{sub}</p>}
      {children}
    </main>
  );
}


// 1. Le patron ou le gérant ouvre la session du salon sur le téléphone (une seule fois).
function Login() {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      if (mode === 'in') {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pw });
        if (error) throw error;
      } else {
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password: pw, options: { emailRedirectTo: location.origin + location.pathname } });
        if (error) throw error;
        if (!data.session) setMsg({ ok: true, t: 'Compte créé. Ouvre le lien reçu par e-mail pour le confirmer, puis reviens te connecter ici.' });
      }
    } catch (err) {
      const m = String(err.message || err);
      setMsg({ t: /Invalid login/i.test(m) ? 'E-mail ou mot de passe incorrect.' : /registered/i.test(m) ? 'Ce compte existe déjà : connecte-toi.' : /Password/i.test(m) ? 'Mot de passe trop court (6 caractères au moins).' : m });
    } finally { setBusy(false); }
  };
  return (
    <Frame title={mode === 'in' ? 'Ouvrir le salon' : 'Créer le compte du salon'} sub={mode === 'in' ? 'Le patron ou le gérant se connecte une fois sur chaque téléphone du salon. Ensuite, chacun entre avec son code à 4 chiffres.' : "Le compte du patron ou du gérant. C'est lui qui ajoute l'équipe, la carte et les prix."}>
      <form className="pl-card" onSubmit={submit}>
        <Field label="E-mail"><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Mot de passe"><input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        {msg && <p className={'pl-msg' + (msg.ok ? ' ok' : '')}>{msg.t}</p>}
        <button className="cta press" disabled={busy}>{busy ? '…' : mode === 'in' ? 'Se connecter' : 'Créer le compte'}</button>
      </form>
      <button type="button" className="linkbtn" style={{ width: '100%', marginTop: 8 }} onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }}>{mode === 'in' ? 'Première fois ? Créer le compte du salon' : "J'ai déjà un compte"}</button>
      <a className="linkbtn" style={{ display: 'block', textAlign: 'center', textDecoration: 'none', lineHeight: '40px' }} href="./?demo">Voir la démo avec des données fictives</a>
    </Frame>
  );
}

// 2. Premier passage : le salon, le gérant et son code, la carte de départ.
function Setup({ onDone, signOut }) {
  const [name, setName] = useState("M'Badon");
  const [space, setSpace] = useState('Espace hommes');
  const [me, setMe] = useState('');
  const [pin, setPin] = useState('');
  const [seedCarte, setSeedCarte] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const ok = name.trim() && me.trim() && /^\d{4}$/.test(pin);
  const go = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const r = await sb.rpc('create_salon', { p_name: name.trim() });
      if (r.error) throw r.error;
      const sid = r.data;
      await must(sb.from('salons').update({ space: space.trim() || 'Espace hommes' }).eq('id', sid));
      const st = await must(sb.from('staff').insert({ salon_id: sid, name: me.trim(), role: 'gerant', can_cash: true, sort: 0 }).select().single());
      await must(sb.rpc('set_pin', { p_staff: st.id, p_pin: pin }));
      if (seedCarte) {
        const rows = CATALOG_TYPE.map((x, i) => ({ salon_id: sid, fam: x.fam, name: x.name, descr: x.desc, price: x.price, from_price: !!x.from, dur: x.dur, icon: x.icon, photo_url: x.img || null, poster: !!x.poster, sort: i }));
        await must(sb.from('services').insert(rows));
      }
      onDone(sid);
    } catch (e2) { setErr(String(e2.message || e2)); setBusy(false); }
  };
  return (
    <Frame title="Créer le salon" sub="Trois réponses, et le salon est prêt. Tout se modifie ensuite dans Gestion.">
      <form className="pl-card" onSubmit={go}>
        <Field label="Nom du salon"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Espace" hint="Pour un salon mixte : Espace hommes ou Espace femmes."><input value={space} onChange={(e) => setSpace(e.target.value)} /></Field>
        <Field label="Ton prénom (gérant)"><input value={me} autoComplete="given-name" onChange={(e) => setMe(e.target.value)} /></Field>
        <Field label="Ton code à 4 chiffres" hint="Tu le taperas pour entrer. Garde-le pour toi."><input inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} /></Field>
        <label className="tg"><input type="checkbox" checked={seedCarte} onChange={(e) => setSeedCarte(e.target.checked)} /><span><b>Partir de la carte type</b><em>18 prestations avec photos. Corrige ensuite les prix avec ceux du salon.</em></span></label>
        {err && <p className="pl-msg">{err}</p>}
        <button className="cta press" disabled={!ok || busy}>{busy ? 'Création…' : 'Créer le salon'}</button>
      </form>
      <button type="button" className="linkbtn" style={{ width: '100%', marginTop: 8 }} onClick={signOut}>Se déconnecter</button>
    </Frame>
  );
}

async function must(p) { const r = await p; if (r.error) throw r.error; return r.data; }

// 3. Sur le téléphone du salon : chacun touche son nom et tape son code.
function WhoAmI() {
  const { state, setActor, account } = useStore();
  const [who, setWho] = useState(null);
  const [pin, setPin] = useState('');
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const staff = (state.staffAll || []).filter((s) => s.active && (state.pins || []).includes(s.id));
  const press = async (d) => {
    buzz(8);
    if (busy) return;
    const next = d === 'del' ? pin.slice(0, -1) : (pin + d).slice(0, 4);
    setPin(next); setBad(false);
    if (next.length === 4) {
      setBusy(true);
      const r = await sb.rpc('check_pin', { p_staff: who.id, p_pin: next });
      setBusy(false);
      if (r.data === true) { buzz(20); setActor(who); }
      else { buzz([30, 40, 30]); setBad(true); setTimeout(() => setPin(''), 450); }
    }
  };
  if (!who) return (
    <Frame title="Qui es-tu ?" sub="Touche ton nom, puis tape ton code.">
      <div className="pl-who">
        {staff.map((s) => (
          <button type="button" key={s.id} className="press" onClick={() => { setWho(s); setPin(''); }}>
            {s.photo_url ? <img src={s.photo_url} alt="" /> : <i>{initials(s.name)}</i>}
            <b>{s.name}</b><span>{ROLE_TXT[s.role]}{s.chair ? ' · fauteuil ' + s.chair : ''}</span>
          </button>
        ))}
      </div>
      {!staff.length && <p className="empty">Personne n'a encore de code. Le gérant en donne un dans Gestion.</p>}
      <button type="button" className="linkbtn" style={{ width: '100%', marginTop: 18 }} onClick={account.signOut}>Fermer la session du salon</button>
    </Frame>
  );
  return (
    <Frame title={who.name} sub="Ton code à 4 chiffres">
      <div className={'pl-dots' + (bad ? ' bad' : '')}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}</div>
      <p className="pl-msg" style={{ textAlign: 'center', visibility: bad ? 'visible' : 'hidden' }}>Ce n'est pas le bon code.</p>
      <div className="pl-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'del'].map((k) => (
          k === 'back' ? <button type="button" key={k} className="press sm" onClick={() => setWho(null)}>Retour</button>
            : <button type="button" key={k} className={'press' + (k === 'del' ? ' sm' : '')} onClick={() => press(k)} aria-label={k === 'del' ? 'Effacer' : k}>{k === 'del' ? <Ic name="undo" /> : k}</button>
        ))}
      </div>
    </Frame>
  );
}

// La personne entrée garde la main toute la journée, puis le téléphone redemande le code.
function Gate() {
  const { ready, actor, route, go, state } = useStore();
  const fresh = actor && (state.staffAll || []).find((s) => s.id === actor.id && s.active);
  useEffect(() => {
    if (fresh && !allowed(fresh, route)) go(startRoute(fresh));
  }, [fresh, route, go]);
  if (!ready) return <Frame title="Ouverture…" sub="On récupère le salon et la journée." />;
  if (!fresh) return <WhoAmI />;
  if (!allowed(fresh, route)) return null;
  return <App />;
}

function Salon({ sid, account }) {
  const KEY = 'obarber-actor:' + sid;
  const [actor, setActorS] = useState(() => {
    try { const a = JSON.parse(localStorage.getItem(KEY)); return a && a.until > Date.now() ? a.who : null; } catch { return null; }
  });
  const actorRef = useMemo(() => ({ current: actor }), []);
  actorRef.current = actor;
  const sync = useMemo(() => createPilotSync(reducer, sid, () => actorRef.current), [sid, actorRef]);
  useEffect(() => () => sync.close(), [sync]);
  LINKS.carte = () => '#carte-' + sid;
  LINKS.ticket = (t) => '#ticket-' + sid + '-' + t.lid;
  const setActor = (who) => {
    try { who ? localStorage.setItem(KEY, JSON.stringify({ who, until: Date.now() + 14 * 3600e3 })) : localStorage.removeItem(KEY); } catch {}
    setActorS(who);
    if (who) location.hash = startRoute(who); else location.hash = 'accueil';
  };
  return (
    <StoreProvider sync={sync} mode="pilot" actor={actor} setActor={setActor} account={{ ...account, sid }}>
      <Gate />
    </StoreProvider>
  );
}

export default function PilotRoot() {
  const [session, setSession] = useState(undefined);
  const [salons, setSalons] = useState(null);
  const [sid, setSid] = useState(() => { try { return localStorage.getItem('obarber-salon'); } catch { return null; } });
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  const uidv = session?.user?.id;
  const load = async () => {
    const r = await sb.from('salon_members').select('salon_id, role, salons(id, name, space)').eq('user_id', uidv);
    setSalons(r.error ? [] : r.data.filter((m) => m.salons));
  };
  useEffect(() => { if (uidv) load(); else setSalons(null); }, [uidv]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (id) => { try { id ? localStorage.setItem('obarber-salon', id) : localStorage.removeItem('obarber-salon'); } catch {} setSid(id); };
  const signOut = async () => {
    try { Object.keys(localStorage).filter((k) => k.startsWith('obarber-actor:')).forEach((k) => localStorage.removeItem(k)); } catch {}
    choose(null);
    await sb.auth.signOut();
    location.hash = '';
  };

  if (session === undefined) return <Frame title="Ouverture…" />;
  if (!session) return <Login />;
  if (!salons) return <Frame title="Ouverture…" />;
  if (!salons.length) return <Setup signOut={signOut} onDone={async (id) => { choose(id); await load(); }} />;
  const mine = salons.find((m) => m.salon_id === sid);
  if (!mine && salons.length > 1) return (
    <Frame title="Quel salon ?" sub="Ce téléphone restera sur le salon choisi.">
      <section className="roles">
        {salons.map((m) => (
          <button type="button" key={m.salon_id} className="role press" onClick={() => choose(m.salon_id)}>
            <span className="ic"><Ic name="pin" /></span><span style={{ flex: 1 }}><b>{m.salons.name}</b><span>{m.salons.space}</span></span><Ic name="arrow" style={{ color: 'var(--mute)' }} />
          </button>
        ))}
      </section>
    </Frame>
  );
  const cur = mine || salons[0];
  const account = { email: session.user.email, role: cur.role, signOut, salons, switchSalon: salons.length > 1 ? () => choose(null) : null };
  return <Salon key={cur.salon_id} sid={cur.salon_id} account={account} />;
}
