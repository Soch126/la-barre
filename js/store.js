// Données : tout est gardé dans le navigateur de l'appareil (localStorage).
import { EXERCISES, slug } from './exercises.js?v=2';

const KEY = 'la-barre-v1';
const TYPES = ['wod', 'hyrox', 'autre'];
const FIELDS = ['r', 'k', 'm', 'c', 's', 'h'];
const empty = () => ({ sessions: [], custom: [], lastExport: null });

let db = empty();
try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* données illisibles : on repart à vide sans écraser */ }

export let saveError = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); saveError = false; } catch { saveError = true; }
  return !saveError;
}

const byId = new Map(EXERCISES.map(e => [e.id, e]));
export const allExercises = () => [...db.custom, ...EXERCISES];
export const getEx = id => byId.get(id) || db.custom.find(e => e.id === id) || { id, name: 'Exercice supprimé', fr: '', fields: 'rkms', muscles: '', fig: 'stand', gear: 'autre', fam: 'full' };
export function addCustom(name) {
  name = name.trim().slice(0, 60);
  const id = 'perso-' + (slug(name) || Date.now());
  if (!db.custom.some(e => e.id === id)) { db.custom.push({ id, name, fr: 'Exercice ajouté par toi', fields: 'rkms', muscles: '', fig: 'stand', gear: 'autre', fam: 'full', custom: true }); save(); }
  return id;
}

export const sessions = type => db.sessions.filter(s => !type || s.type === type).sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0));
export const getSession = id => db.sessions.find(s => s.id === id);
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export function putSession(s) {
  const i = db.sessions.findIndex(x => x.id === s.id);
  if (i >= 0) db.sessions[i] = s; else db.sessions.push({ ...s, at: Date.now() });
  return save();
}
export function removeSession(id) { db.sessions = db.sessions.filter(s => s.id !== id); return save(); }

/* ---------- saisies en cours ----------
   Une par nouvelle séance (clé = catégorie), plus une par séance modifiée ou refaite. */
const DK = `${KEY}-brouillon-`, OK = `${KEY}-ouvert`;
function readDraft(key) {
  try {
    const d = JSON.parse(localStorage.getItem(DK + key)); if (!d) return null;
    const x = d.s ? d : { mode: 'nouveau', s: d };           // ancien format : la séance seule
    if (!TYPES.includes(x.s.type) || !Array.isArray(x.s.entries)) return null;
    const s = x.s, any = x.mode !== 'nouveau' || s.entries.length || s.name || s.note || s.time || s.cap || s.rounds || s.extra || s.left || s.feel || s.done === false || (s.format && s.format !== 'fortime');
    return any ? { ...x, key } : null;
  } catch { return null; }
}
export const draft = {
  get: key => readDraft(key)?.s || null,
  set(key, s, mode, arg) { try { localStorage.setItem(DK + key, JSON.stringify({ mode, arg, s })); } catch { /* sans gravité */ } },
  clear(key) { localStorage.removeItem(DK + key); },
  list: () => Object.keys(localStorage).filter(k => k.startsWith(DK)).map(k => readDraft(k.slice(DK.length))).filter(d => d && (d.mode === 'nouveau' || getSession(d.arg))),
};
// Dernière saisie ouverte dans chaque catégorie, pour y revenir en changeant de section
const readOpen = () => { try { return JSON.parse(localStorage.getItem(OK)) || {}; } catch { return {}; } };
const writeOpen = o => { try { localStorage.setItem(OK, JSON.stringify(o)); } catch { /* sans gravité */ } };
export const openPage = {
  get: t => readOpen()[t], set: (t, h) => writeOpen({ ...readOpen(), [t]: h }),
  clear: t => { const o = readOpen(); delete o[t]; writeOpen(o); },
};

/* ---------- sauvegarde ---------- */
export function exportData() {
  db.lastExport = { at: Date.now(), count: db.sessions.length }; save();
  return JSON.stringify({ app: 'la-barre', version: 1, sessions: db.sessions, custom: db.custom }, null, 1);
}
export const unsavedCount = () => db.sessions.length - (db.lastExport?.count || 0);
export const lastExport = () => db.lastExport;

const num = v => { const n = Number(v); return v !== null && v !== '' && v !== undefined && Number.isFinite(n) && n >= 0 ? n : undefined; };
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
function cleanSession(s) {
  if (!s || !TYPES.includes(s.type) || !/^\d{4}-\d{2}-\d{2}$/.test(s.date) || !Array.isArray(s.entries)) return null;
  return {
    id: /^[a-z0-9]{4,40}$/.test(s.id) ? s.id : newId(), type: s.type, date: s.date, name: str(s.name, 80), format: str(s.format, 20), at: num(s.at),
    cap: num(s.cap), time: num(s.time), done: s.done !== false, rounds: num(s.rounds), extra: num(s.extra), left: str(s.left, 200), feel: num(s.feel), note: str(s.note, 2000), division: str(s.division, 30),
    entries: s.entries.slice(0, 80).filter(e => e && typeof e.ex === 'string').map(e => ({
      ex: slug(e.ex).slice(0, 80),
      sets: (Array.isArray(e.sets) ? e.sets : []).slice(0, 60).map(x => Object.fromEntries(FIELDS.map(f => [f, num(x?.[f])]).filter(([, v]) => v !== undefined))),
    })),
  };
}
export function importData(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('Ce fichier n’est pas une sauvegarde de La Barre.'); }
  if (d?.app !== 'la-barre' || !Array.isArray(d.sessions)) throw new Error('Ce fichier n’est pas une sauvegarde de La Barre.');
  let n = 0;
  for (const c of Array.isArray(d.custom) ? d.custom : []) if (typeof c?.name === 'string') addCustom(c.name);
  for (const raw of d.sessions) {
    const s = cleanSession(raw); if (!s) continue;
    const i = db.sessions.findIndex(x => x.id === s.id);
    if (i >= 0) db.sessions[i] = s; else { db.sessions.push(s); n++; }
  }
  if (!save()) throw new Error('L’espace de stockage de ce navigateur est plein.');
  return n;
}

/* ---------- calculs ---------- */
export const roundsOf = s => s.type !== 'wod' ? 1 : s.format === 'amrap' ? (s.rounds || 0) : (s.rounds || 1);
export const durationOf = s => s.time || (s.type === 'wod' && ['amrap', 'emom'].includes(s.format) ? s.cap : 0) || (s.done === false ? s.cap : 0) || s.entries.reduce((t, e) => t + e.sets.reduce((a, x) => a + (x.s || 0), 0), 0) || 0;
export const volumeOf = s => roundsOf(s) * s.entries.reduce((t, e) => t + e.sets.reduce((a, x) => a + (x.r || 0) * (x.k || 0), 0), 0);
export const distanceOf = s => roundsOf(s) * s.entries.reduce((t, e) => t + e.sets.reduce((a, x) => a + (x.m || 0), 0), 0);

export function historyOf(ex) {
  return sessions().filter(s => s.entries.some(e => e.ex === ex)).map(s => ({ s, sets: s.entries.filter(e => e.ex === ex).flatMap(e => e.sets) })).reverse();
}
// Charge la plus lourde par exercice, avec la date où elle a été atteinte
export function records() {
  const best = new Map();
  for (const s of sessions().reverse()) for (const e of s.entries) for (const x of e.sets) {
    if (!x.k || (!x.r && !x.m)) continue;
    const b = best.get(e.ex);
    if (!b || x.k > b.k) best.set(e.ex, { ex: e.ex, k: x.k, r: x.r, m: x.m, date: s.date, id: s.id, prev: b?.k });
  }
  return [...best.values()].sort((a, b) => b.date.localeCompare(a.date) || b.k - a.k);
}
