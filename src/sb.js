import { createClient } from '@supabase/supabase-js';

// Client Supabase du pilote : la session du compte du salon reste ouverte sur le téléphone.
const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_KEY;
export const sb = URL && KEY ? createClient(URL, KEY, { auth: { persistSession: true, storageKey: 'obarber-pilote-auth' }, realtime: { params: { eventsPerSecond: 20 } } }) : null;

export const todayKey = () => new Date(Date.now()).toISOString().slice(0, 10); // Abidjan = UTC
export const midnight = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.getTime(); };
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const emptyDay = () => ({ v: 2, scenario: 'pilote', startMin: 0, resetAt: midnight(), tickets: [], appts: [], undo: {}, closure: null, prices: {}, outs: [] });
