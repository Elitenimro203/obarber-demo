// La carte du salon. Coupe homme 2 000 F et coupe enfant 1 000 F : affiche d'O'Barber.
// Tous les autres prix et durées sont des HYPOTHÈSES : le patron les corrige depuis son écran.
export const FAMILIES = [
  { id: 'coupes', name: 'Coupes', icon: 'scissors' },
  { id: 'barbe', name: 'Barbe', icon: 'beard' },
  { id: 'locks', name: 'Locks', icon: 'locks' },
  { id: 'tresses', name: 'Tresses et twists', icon: 'braid' },
  { id: 'couleur', name: 'Couleur et soins', icon: 'drop' },
];
// Photos provisoires sous licence Pexels (libres, sans attribution obligatoire), à remplacer par les coupes du salon.
export const px = (id, w = 480) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const CATALOG = [
  { id: 'coupe', fam: 'coupes', name: 'Coupe homme', price: 2000, dur: 30, icon: 'scissors', desc: 'Tondeuse et ciseaux, finitions comprises', poster: true, img: px(7447146) },
  { id: 'degrade', fam: 'coupes', name: 'Dégradé', price: 2500, dur: 35, icon: 'clipper', desc: 'Bas, moyen ou haut, contours nets', img: px(12074386) },
  { id: 'cb', fam: 'coupes', name: 'Coupe + barbe', price: 3000, dur: 40, icon: 'combo', desc: 'La coupe et la barbe taillée', img: px(39559324) },
  { id: 'crane', fam: 'coupes', name: 'Crâne rasé', price: 1500, dur: 20, icon: 'clipper', desc: 'Rasé à la lame ou à la tondeuse', img: px(13450758) },
  { id: 'enfant', fam: 'coupes', name: 'Coupe enfant', price: 1000, dur: 20, icon: 'kid', desc: 'Jusqu\'à 12 ans', poster: true, img: px(7697358) },
  { id: 'barbe', fam: 'barbe', name: 'Barbe', price: 1000, dur: 20, icon: 'beard', desc: 'Taille et contours', img: px(7697316) },
  { id: 'rasage', fam: 'barbe', name: 'Rasage complet', price: 1500, dur: 20, icon: 'beard', desc: 'À la lame, serviette chaude', img: px(7697476) },
  { id: 'contours', fam: 'barbe', name: 'Contours', price: 500, dur: 10, icon: 'clipper', desc: 'Ligne du front, nuque et barbe', img: px(7447151) },
  { id: 'soin', fam: 'barbe', name: 'Soin barbe', price: 1000, dur: 10, icon: 'drop', desc: 'Huile et baume', img: px(7447149) },
  { id: 'locks', fam: 'locks', name: 'Création de locks', price: 15000, from: true, dur: 180, icon: 'locks', desc: 'Selon la longueur et l\'épaisseur', img: px(38256804) },
  { id: 'retwist', fam: 'locks', name: 'Entretien de locks', price: 5000, from: true, dur: 90, icon: 'locks', desc: 'Retwist des racines', img: px(9374359) },
  { id: 'lockscol', fam: 'locks', name: 'Couleur sur locks', price: 7000, from: true, dur: 90, icon: 'drop', desc: 'Pointes ou totale', img: px(4275692) },
  { id: 'nattes', fam: 'tresses', name: 'Nattes plaquées', price: 3000, from: true, dur: 60, icon: 'braid', desc: 'Selon le modèle', img: px(34443845) },
  { id: 'twists', fam: 'tresses', name: 'Twists', price: 5000, from: true, dur: 90, icon: 'braid', desc: 'Vanilles sur cheveux naturels', img: px(29446508) },
  { id: 'teinture', fam: 'couleur', name: 'Teinture noire', price: 3000, dur: 40, icon: 'drop', desc: 'Raviver la couleur', img: px(7781852) },
  { id: 'deco', fam: 'couleur', name: 'Décoloration', price: 5000, from: true, dur: 60, icon: 'drop', desc: 'Blond, platine ou couleur', img: px(38012187) },
  { id: 'shampoing', fam: 'couleur', name: 'Shampoing', price: 500, dur: 10, icon: 'drop', desc: 'Avant ou après la coupe' },
  { id: 'produit', fam: 'couleur', name: 'Cire coiffante', price: 3000, dur: 0, icon: 'combo', desc: 'Produit à emporter' },
];
export const SERVICES = CATALOG;
// Copie figée de la carte type : sert à pré-remplir la carte d'un nouveau salon.
export const CATALOG_TYPE = CATALOG.map((x) => ({ ...x }));
export const EXTRAS = CATALOG.filter((s) => ['barbe', 'contours', 'soin', 'shampoing', 'teinture', 'produit'].includes(s.id));
export const FAMILIES_ALL = FAMILIES.slice();
export const priceOf = (state, s) => (state && state.prices && state.prices[s.id] != null ? state.prices[s.id] : s.price);
export const item = (state, s) => ({ id: s.id, name: s.name, price: priceOf(state, s), dur: s.dur, icon: s.icon });

// Photos : Unsplash, en attendant celles du salon (avec l'accord des coiffeurs).
export const photo = (id, w = 400) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
export const BARBERS = [
  { id: 'ib', name: 'Ibrahim', chair: 2, ini: 'IB', img: photo('1657815695620-2a0171bf2cf2', 200) },
  { id: 'ya', name: 'Yao', chair: 3, ini: 'YA', img: photo('1744636574936-9b3de5c85d0d', 200) },
  { id: 'se', name: 'Serge', chair: 1, ini: 'SE', img: photo('1630541641285-dc0e4a454846', 200) },
];
export const SCENES = ['1567894340315-735d7c361db0', '1512864084360-7c0c4d0a0845', '1653758265969-b048bb0b328a', '1686671805337-7d8aa64b965f', '1699641975121-5c3f55a553e5'].map((id) => photo(id, 900));
export const METHOD_STYLE = { cash: ['#E9E4DA', 'F'], wave: ['#1DC8F2', 'W'], om: ['#FF7900', 'OM'], mtn: ['#FFCB05', 'M'] };
export const FOND = 10000;
export const SALON = { name: "M'Badon", space: 'espace hommes', id: null };
// Liens client : la démo garde ses adresses courtes, le pilote ajoute le salon.
export const LINKS = { carte: () => '#carte', ticket: (t) => '#ticket-' + t.n };
const avatar = (name) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#26262A'/><text x='50' y='62' text-anchor='middle' font-family='Arial,sans-serif' font-weight='700' font-size='38' fill='#F2F2F2'>${initials(name)}</text></svg>`);
export const fondOf = (state) => (state && state.fond != null ? state.fond : FOND);

export const ALL_METHODS = [
  { id: 'cash', name: 'Espèces' },
  { id: 'wave', name: 'Wave' },
  { id: 'om', name: 'Orange Money' },
  { id: 'mtn', name: 'MTN MoMo' },
];
export const METHODS = ALL_METHODS.slice();

// Pilote : la configuration du salon (équipe, carte, moyens de paiement) vient de la base.
// Les tableaux exportés sont remplis sur place pour que tous les écrans les voient.
const fill = (arr, items) => { arr.splice(0, arr.length, ...items); };
export const initials = (name) => (name || '?').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
export const famIcon = (fam) => (FAMILIES_ALL.find((f) => f.id === fam) || FAMILIES_ALL[0]).icon;
export function setConfig({ staff, services, salon }) {
  const bar = staff.filter((x) => x.active && (x.role === 'coiffeur' || (x.role === 'gerant' && x.chair)))
    .sort((a, b) => (a.chair || 99) - (b.chair || 99) || a.sort - b.sort)
    .map((x) => ({ id: x.id, name: x.name, chair: x.chair, ini: initials(x.name), img: x.photo_url || avatar(x.name) }));
  fill(BARBERS, bar);
  const cat = services.filter((x) => x.active).sort((a, b) => a.sort - b.sort || a.price - b.price)
    .map((x) => ({ id: x.id, fam: x.fam, name: x.name, price: x.price, dur: x.dur, icon: x.icon || famIcon(x.fam), desc: x.descr || '', from: x.from_price, poster: x.poster, img: x.photo_url || undefined }));
  fill(CATALOG, cat);
  fill(EXTRAS, cat.filter((x) => x.fam !== 'coupes' && !x.from));
  fill(FAMILIES, FAMILIES_ALL.filter((f) => cat.some((x) => x.fam === f.id)));
  fill(METHODS, ALL_METHODS.filter((m) => (salon?.methods || ['cash']).includes(m.id)));
  if (salon) { SALON.name = salon.name; SALON.space = (salon.space || '').toLowerCase(); SALON.id = salon.id; }
}

const S = Object.fromEntries(CATALOG.map((s) => [s.id, s]));
const it = (...ids) => ids.map((id) => item(null, S[id]));
const hm = (h, m) => h * 60 + m;

function paid(n, items, method, at, barber) {
  return { n, name: '', items, pref: barber, barber, status: 'paid', created: at - 50, started: at - 40, finished: at - 5, paidAt: at, method, loyalty: false };
}

export function seed(scenario = 'live', resetAt = Date.now()) {
  const appts = [{ id: 'herve', name: 'Hervé', items: it('cb'), barber: 'ib', at: hm(16, 30) }];
  if (scenario === 'morning') {
    return { v: 1, scenario, startMin: hm(8, 30), resetAt, tickets: [], appts, undo: {}, closure: null, prices: {} };
  }
  const tickets = [
    paid(1, it('cb'), 'cash', hm(9, 10), 'ib'),
    paid(2, it('degrade', 'barbe'), 'wave', hm(9, 40), 'ya'),
    paid(3, it('cb'), 'cash', hm(10, 15), 'se'),
    paid(4, it('degrade', 'barbe', 'soin'), 'wave', hm(11, 0), 'ib'),
    paid(5, it('coupe', 'enfant', 'enfant', 'barbe'), 'cash', hm(12, 20), 'ya'),
    paid(6, it('enfant'), 'cash', hm(13, 40), 'se'),
    paid(7, it('cb'), 'cash', hm(14, 5), 'ib'),
    paid(8, it('degrade'), 'wave', hm(14, 31), 'ya'),
    paid(9, it('coupe'), 'mtn', hm(14, 46), 'se'),
    paid(10, it('barbe'), 'om', hm(14, 58), 'ib'),
    { n: 11, name: 'Moussa', items: it('coupe', 'barbe'), pref: 'any', barber: 'ib', status: 'topay', created: hm(14, 20), started: hm(14, 30), finished: hm(15, 12) },
    { n: 12, name: '', items: it('degrade'), pref: 'any', barber: 'ya', status: 'topay', created: hm(14, 25), started: hm(14, 40), finished: hm(15, 15) },
    { n: 13, name: '', items: it('coupe'), pref: 'any', barber: 'ib', status: 'service', created: hm(14, 35), started: hm(15, 2) },
    { n: 14, name: '', items: it('degrade'), pref: 'any', barber: 'ya', status: 'service', created: hm(14, 50), started: hm(15, 16) },
    { n: 15, name: '', items: it('coupe'), pref: 'any', barber: 'se', status: 'service', created: hm(14, 58), started: hm(15, 17) },
    { n: 16, name: '', items: it('coupe'), pref: 'any', status: 'waiting', created: hm(15, 8) },
    { n: 17, name: 'Arnaud', items: it('barbe'), pref: 'se', status: 'waiting', created: hm(15, 12) },
    { n: 18, name: '', items: it('enfant'), pref: 'any', status: 'waiting', created: hm(15, 15) },
  ];
  return { v: 1, scenario, startMin: hm(15, 20), resetAt, tickets, appts, undo: {}, closure: null, prices: {} };
}

// Riviera Palmeraie : chiffres fictifs, figés pour la comparaison.
export const SALON2 = {
  name: 'Riviera Palmeraie',
  today: { rev: 47000, n: 18, wait: 14 },
  week: { rev: 601800, n: 118, wait: 27 },
  month: { rev: 2412500, n: 472, wait: 25 },
  chairs: [
    { name: 'Koffi', ini: 'KO', label: '#9 · 12 min' },
    { name: 'Didier', ini: 'DI', label: 'Libre' },
  ],
};
// Jours précédents de M'Badon, auxquels s'ajoute la journée en cours.
export const MBADON_BASE = {
  week: { rev: 700100, n: 132, wait: 14 },
  month: { rev: 2846000, n: 540, wait: 15 },
  todayWait: 14,
};

// ---------- calculs ----------
export const total = (t) => t.items.reduce((s, i) => s + i.price, 0);
export const duration = (t) => Math.max(10, t.items.reduce((s, i) => s + i.dur, 0));
export const label = (t) => t.items.map((i) => i.name).join(' + ');
export const who = (t) => t.name || 'Client de passage';
export const barberName = (id) => BARBERS.find((b) => b.id === id)?.name || '';
export const methodName = (id) => METHODS.find((m) => m.id === id)?.name || '';

export const money = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, ' ');
export function clock(min) {
  const m = Math.floor(min);
  const h = Math.floor(m / 60) % 24;
  const mm = m % 60;
  return `${h} h ${String(mm).padStart(2, '0')}`;
}
export const roundUp5 = (min) => Math.ceil(min / 5) * 5;

// Quand chaque fauteuil se libère, en tenant compte de la file.
export function plan(state, now) {
  const free = {};
  for (const b of BARBERS) {
    const cur = state.tickets.find((t) => t.status === 'service' && t.barber === b.id);
    // Un fauteuil occupé, même en retard, passe après un fauteuil vraiment libre.
    free[b.id] = cur ? Math.max(now + 1, cur.started + duration(cur)) : now;
  }
  const eta = {};
  const waiting = state.tickets.filter((t) => t.status === 'waiting').sort((a, b) => a.n - b.n);
  for (const t of waiting) {
    const bid = t.pref !== 'any' && t.pref in free ? t.pref : earliest(free);
    if (free[bid] == null) free[bid] = now;
    eta[t.n] = { barber: bid, at: free[bid] };
    free[bid] += duration(t);
  }
  const first = earliest(free);
  return { free, eta, first, firstAt: free[first] ?? now };
}
function earliest(free) {
  const k = Object.keys(free);
  if (!k.length) return 'any';
  return k.reduce((a, b) => (free[b] < free[a] ? b : a));
}

export function dayStats(state) {
  const paidT = state.tickets.filter((t) => t.status === 'paid');
  const rev = paidT.reduce((s, t) => s + total(t), 0);
  const byMethod = Object.fromEntries(ALL_METHODS.map((m) => [m.id, 0]));
  for (const t of paidT) byMethod[t.method] = (byMethod[t.method] || 0) + total(t);
  const outs = (state.outs || []).reduce((a, o) => a + o.amount, 0);
  return { rev, n: paidT.length, avg: paidT.length ? rev / paidT.length : 0, byMethod, paid: paidT, outs };
}
