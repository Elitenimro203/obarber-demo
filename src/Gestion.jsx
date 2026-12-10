import { useState } from 'react';
import { sb, uid } from './sb.js';
import { useStore } from './store.jsx';
import { FAMILIES_ALL, ALL_METHODS, LINKS, initials, famIcon, money } from './data.js';
import { Ic, Sheet, useToast, NetBadge, buzz, Field } from './ui.jsx';
import { Qr } from './Caisse.jsx';
import Bilan from './Bilan.jsx';

const ROLES = [['coiffeur', 'Coiffeur'], ['caisse', 'Caisse'], ['gerant', 'Gérant']];
const ROLE_TXT = Object.fromEntries(ROLES);

async function must(p) { const r = await p; if (r.error) throw r.error; return r.data; }

// Photo réduite sur le téléphone avant l'envoi (≈ 900 px, JPEG) : rapide même en 3G.
async function uploadPhoto(sid, file) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.8));
  const path = `${sid}/${uid()}.jpg`;
  await must(sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }));
  return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
}

function PhotoPick({ value, onChange, sid, round, note }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  return (
    <div className="g-photo">
      <label className={'press' + (round ? ' round' : '')}>
        {value ? <img src={value} alt="" /> : <Ic name="plus" size={26} />}
        <input type="file" accept="image/*" hidden onChange={async (e) => {
          const f = e.target.files[0]; if (!f) return;
          setBusy(true); setErr(null);
          try { onChange(await uploadPhoto(sid, f)); } catch (x) { setErr("La photo n'est pas partie. Réessaie."); }
          setBusy(false);
        }} />
      </label>
      <div><b>{busy ? 'Envoi…' : value ? 'Changer la photo' : 'Ajouter une photo'}</b><em>{err || note}</em>{value && <button type="button" className="linkbtn" onClick={() => onChange(null)}>Retirer</button>}</div>
    </div>
  );
}

function Seg({ value, options, onChange }) {
  return <div className="g-seg">{options.map(([k, l]) => <button type="button" key={k} className={value === k ? 'on' : ''} onClick={() => { onChange(k); buzz(6); }}>{l}</button>)}</div>;
}

function Toggle({ on, onChange, title, sub }) {
  return (
    <button type="button" className="g-tg press" onClick={() => onChange(!on)} aria-pressed={on}>
      <span><b>{title}</b>{sub && <em>{sub}</em>}</span><i className={on ? 'on' : ''} />
    </button>
  );
}

// ——— Équipe ———
function StaffForm({ init, close, done }) {
  const { account, state } = useStore();
  const [f, setF] = useState(() => ({ name: '', role: 'coiffeur', chair: '', can_cash: false, active: true, photo_url: null, ...init, chair: init?.chair ?? '' }));
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const hasPin = init?.id && (state.pins || []).includes(init.id);
  const usedChairs = (state.staffAll || []).filter((s) => s.active && s.id !== init?.id && s.chair).map((s) => s.chair);
  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const chair = f.role === 'caisse' || f.chair === '' ? null : +f.chair;
      if (chair && usedChairs.includes(chair)) throw new Error(`Le fauteuil ${chair} est déjà pris.`);
      const row = { name: f.name.trim(), role: f.role, chair, can_cash: f.role !== 'coiffeur' || f.can_cash, active: f.active, photo_url: f.photo_url };
      const saved = init?.id
        ? await must(sb.from('staff').update(row).eq('id', init.id).select().single())
        : await must(sb.from('staff').insert({ ...row, salon_id: account.sid, sort: (state.staffAll || []).length }).select().single());
      if (pin) await must(sb.rpc('set_pin', { p_staff: saved.id, p_pin: pin }));
      done(init?.id ? `${row.name} est à jour` : `${row.name} rejoint l'équipe`);
    } catch (x) { setErr(String(x.message || x)); setBusy(false); }
  };
  const ok = f.name.trim() && (pin === '' || /^\d{4}$/.test(pin)) && (init?.id || /^\d{4}$/.test(pin));
  return (<>
    <h3>{init?.id ? f.name || 'Modifier' : 'Ajouter une personne'}</h3>
    <div className="g-form">
      <PhotoPick sid={account.sid} round value={f.photo_url} onChange={set('photo_url')} note="Seulement avec son accord : la photo apparaît sur la carte du client." />
      <Field label="Prénom ou surnom"><input value={f.name} onChange={(e) => set('name')(e.target.value)} /></Field>
      <Field label="Rôle"><Seg value={f.role} options={ROLES} onChange={set('role')} /></Field>
      {f.role !== 'caisse' && <Field label="Fauteuil" hint={f.role === 'gerant' ? 'Laisse vide si le gérant ne coupe pas.' : 'Le numéro de son fauteuil cette semaine.'}><input inputMode="numeric" value={f.chair} onChange={(e) => set('chair')(e.target.value.replace(/\D/g, '').slice(0, 2))} /></Field>}
      {f.role === 'coiffeur' && <Toggle on={f.can_cash} onChange={set('can_cash')} title="Peut tenir la caisse" sub="Responsable du jour quand la caissière est absente." />}
      <Field label={hasPin ? 'Nouveau code (laisser vide pour garder)' : 'Code à 4 chiffres'} hint="Donne-le de vive voix. Personne ne le revoit ensuite, même pas toi."><input inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} /></Field>
      {init?.id && <Toggle on={f.active} onChange={set('active')} title="Travaille au salon" sub="Désactive au lieu de supprimer : son historique reste." />}
      {err && <p className="pl-msg">{err}</p>}
      <button type="button" className="cta press" disabled={!ok || busy} onClick={save}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      <button type="button" className="linkbtn" onClick={close}>Annuler</button>
    </div>
  </>);
}

function Equipe({ open }) {
  const { state } = useStore();
  const staff = [...(state.staffAll || [])].sort((a, b) => (b.active - a.active) || (a.chair || 99) - (b.chair || 99) || a.sort - b.sort);
  return (<>
    <div className="g-list">
      {staff.map((s) => (
        <button type="button" key={s.id} className={'g-row press' + (s.active ? '' : ' off')} onClick={() => open(s)}>
          {s.photo_url ? <img src={s.photo_url} alt="" /> : <i>{initials(s.name)}</i>}
          <span className="t"><b>{s.name}</b><em>{ROLE_TXT[s.role]}{s.chair ? ' · fauteuil ' + s.chair : ''}{s.role === 'coiffeur' && s.can_cash ? ' · caisse' : ''}{s.active ? '' : ' · ne travaille plus ici'}</em></span>
          {!(state.pins || []).includes(s.id) && s.active ? <span className="g-warn">sans code</span> : <Ic name="arrow" style={{ color: 'var(--dim)' }} />}
        </button>
      ))}
    </div>
    <button type="button" className="btn press g-add" onClick={() => open({})}><Ic name="plus" /> Ajouter une personne</button>
  </>);
}

// ——— Carte et prix ———
function ServiceForm({ init, close, done }) {
  const { account, state } = useStore();
  const [f, setF] = useState(() => ({ name: '', fam: 'coupes', price: '', from_price: false, dur: 30, descr: '', photo_url: null, poster: false, active: true, ...init }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const ok = f.name.trim() && String(f.price) !== '' && +f.price >= 0;
  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const row = { name: f.name.trim(), fam: f.fam, price: Math.round(+f.price), from_price: f.from_price, dur: Math.max(0, Math.round(+f.dur || 0)), descr: f.descr.trim(), photo_url: f.photo_url, poster: f.poster, active: f.active, icon: init?.icon && init.fam === f.fam ? init.icon : famIcon(f.fam) };
      if (init?.id) await must(sb.from('services').update(row).eq('id', init.id));
      else await must(sb.from('services').insert({ ...row, salon_id: account.sid, sort: (state.servicesAll || []).length }));
      done(init?.id ? `${row.name} : ${money(row.price)} F` : `${row.name} ajouté à la carte`);
    } catch (x) { setErr(String(x.message || x)); setBusy(false); }
  };
  return (<>
    <h3>{init?.id ? 'Modifier la prestation' : 'Nouvelle prestation'}</h3>
    <div className="g-form">
      <PhotoPick sid={account.sid} value={f.photo_url} onChange={set('photo_url')} note="Idéal : une vraie coupe du salon, avec l'accord du client." />
      <Field label="Nom"><input value={f.name} onChange={(e) => set('name')(e.target.value)} placeholder="Ex. Dégradé américain" /></Field>
      <Field label="Famille"><select value={f.fam} onChange={(e) => set('fam')(e.target.value)}>{FAMILIES_ALL.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      <div className="g-2">
        <Field label="Prix (F CFA)"><input inputMode="numeric" value={f.price} onChange={(e) => set('price')(e.target.value.replace(/\D/g, '').slice(0, 7))} /></Field>
        <Field label="Durée (min)"><input inputMode="numeric" value={f.dur} onChange={(e) => set('dur')(e.target.value.replace(/\D/g, '').slice(0, 3))} /></Field>
      </div>
      <Toggle on={f.from_price} onChange={set('from_price')} title="Prix « à partir de »" sub="Le coiffeur confirme le prix avant de commencer (locks, tresses…)." />
      <Toggle on={f.poster} onChange={set('poster')} title="Prix affiché au salon" sub="Le même que sur l'affiche du mur." />
      <Field label="Description courte"><input value={f.descr} onChange={(e) => set('descr')(e.target.value)} placeholder="Ex. Tondeuse et ciseaux, finitions comprises" /></Field>
      {init?.id && <Toggle on={f.active} onChange={set('active')} title="Sur la carte" sub="Retire-la au lieu de la supprimer : les anciens tickets la gardent." />}
      {err && <p className="pl-msg">{err}</p>}
      <button type="button" className="cta press" disabled={!ok || busy} onClick={save}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      <button type="button" className="linkbtn" onClick={close}>Annuler</button>
    </div>
  </>);
}

function Carte({ open }) {
  const { state } = useStore();
  const all = state.servicesAll || [];
  return (<>
    {FAMILIES_ALL.filter((fa) => all.some((s) => s.fam === fa.id)).map((fa) => (
      <div key={fa.id}>
        <div className="sec"><h2>{fa.name}</h2><span>{all.filter((s) => s.fam === fa.id && s.active).length}</span></div>
        <div className="g-list">
          {all.filter((s) => s.fam === fa.id).sort((a, b) => (b.active - a.active) || a.sort - b.sort).map((s) => (
            <button type="button" key={s.id} className={'g-row sq press' + (s.active ? '' : ' off')} onClick={() => open(s)}>
              {s.photo_url ? <img src={s.photo_url} alt="" /> : <i><Ic name={s.icon || famIcon(s.fam)} /></i>}
              <span className="t"><b>{s.name}</b><em>{s.dur ? s.dur + ' min' : 'À emporter'}{s.active ? '' : ' · retirée de la carte'}</em></span>
              <span className="g-pr">{s.from_price && <small>dès </small>}{money(s.price)} F</span>
            </button>
          ))}
        </div>
      </div>
    ))}
    {!all.length && <p className="empty">La carte est vide. Ajoute la première prestation.</p>}
    <button type="button" className="btn press g-add" onClick={() => open({})}><Ic name="plus" /> Ajouter une prestation</button>
  </>);
}

// ——— Salon ———
function Reglages({ toast }) {
  const { state, sync, account } = useStore();
  const s = state.salon || {};
  const [f, setF] = useState({ name: s.name || '', space: s.space || '', fond: String(s.fond ?? 10000), methods: s.methods || ['cash'] });
  const [busy, setBusy] = useState(false);
  const url = location.origin + location.pathname + LINKS.carte();
  const save = async () => {
    setBusy(true);
    try {
      await must(sb.from('salons').update({ name: f.name.trim(), space: f.space.trim(), fond: Math.round(+f.fond || 0), methods: f.methods.length ? f.methods : ['cash'] }).eq('id', account.sid));
      await sync.reloadConfig();
      toast('Réglages enregistrés', f.name);
    } catch (x) { toast("Pas enregistré", String(x.message || x)); }
    setBusy(false);
  };
  const flip = (id) => setF((x) => ({ ...x, methods: x.methods.includes(id) ? x.methods.filter((m) => m !== id) : [...x.methods, id] }));
  return (
    <div className="g-form">
      <Field label="Nom du salon"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Espace"><input value={f.space} onChange={(e) => setF({ ...f, space: e.target.value })} /></Field>
      <Field label="Fond de caisse du matin (F CFA)" hint="Compté dans la clôture du soir."><input inputMode="numeric" value={f.fond} onChange={(e) => setF({ ...f, fond: e.target.value.replace(/\D/g, '') })} /></Field>
      <Field label="Moyens de paiement acceptés">
        <div className="g-chips">{ALL_METHODS.map((m) => <button type="button" key={m.id} className={'press' + (f.methods.includes(m.id) ? ' on' : '')} onClick={() => flip(m.id)}>{f.methods.includes(m.id) && <Ic name="check" size={14} />}{m.name}</button>)}</div>
      </Field>
      <button type="button" className="cta press" disabled={busy || !f.name.trim()} onClick={save}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>

      <div className="sec"><h2>QR de l'entrée</h2><span>à imprimer</span></div>
      <div className="g-qr"><Qr text={url} /><div><b>La carte du salon</b><em>Le client scanne, choisit sa coupe, prend son ticket. Sans installer d'appli.</em><a href={LINKS.carte()} className="linkbtn" style={{ color: 'var(--accT)' }}>Ouvrir la carte</a></div></div>

      <div className="sec"><h2>Session du salon</h2><span>{account.email}</span></div>
      {account.switchSalon && <button type="button" className="btn ghost press" onClick={account.switchSalon}><Ic name="swap" /> Changer de salon</button>}
      <button type="button" className="btn ghost press" style={{ marginTop: 8 }} onClick={account.signOut}>Fermer la session sur ce téléphone</button>
    </div>
  );
}

export default function Gestion() {
  const { go, route, sync } = useStore();
  const [toastNode, toast] = useToast();
  const tab = route.split('-')[1] || 'equipe';
  const [edit, setEdit] = useState(null);
  const close = () => setEdit(null);
  const done = async (msg) => { setEdit(null); await sync.reloadConfig().catch(() => {}); toast(msg, 'Tous les téléphones sont à jour'); };
  return (
    <div className="pg-gest">
      <main className="app">
        <header className="top">
          <button type="button" className="logo press" onClick={() => go('accueil')}>O’ BARBER</button>
          <div className="hi"><small><NetBadge /></small><b>Gestion</b></div>
        </header>
        <Seg value={tab} options={[['equipe', 'Équipe'], ['carte', 'Carte'], ['bilan', 'Bilan'], ['salon', 'Salon']]} onChange={(k) => go('gestion-' + k)} />
        {tab === 'equipe' && <Equipe open={(s) => setEdit({ kind: 'staff', s })} />}
        {tab === 'carte' && <Carte open={(s) => setEdit({ kind: 'service', s })} />}
        {tab === 'bilan' && <Bilan toast={toast} />}
        {tab === 'salon' && <Reglages toast={toast} />}
      </main>
      <Sheet open={!!edit} onClose={close}>
        {edit?.kind === 'staff' && <StaffForm key={edit.s.id || 'new'} init={edit.s} close={close} done={done} />}
        {edit?.kind === 'service' && <ServiceForm key={edit.s.id || 'new'} init={edit.s} close={close} done={done} />}
      </Sheet>
      {toastNode}
    </div>
  );
}
