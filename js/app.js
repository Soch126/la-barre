import { FAMILIES, GEAR, STATIONS } from './exercises.js?v=2';
import { still, animate, cueOf, frames } from './figures.js?v=2';
import * as db from './store.js?v=2';

const $ = (s, r = document) => r.querySelector(s);
const main = $('#main'), picker = $('#picker'), confirmBox = $('#confirm'), toastBox = $('#toast');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDate = (iso, o = { weekday: 'long', day: 'numeric', month: 'long' }) => dateOf(iso).toLocaleDateString('fr-FR', o);
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, a, b = a + 's') => `${nf.format(n)} ${n >= 2 ? b : a}`;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/-/g, ' ');

const TYPE = {
  wod: { name: 'WOD', add: 'Nouveau WOD', empty: 'Aucun WOD pour l’instant', emptyText: 'Après ta séance, note le temps imparti, tes exercices et ton résultat.' },
  hyrox: { name: 'HYROX', add: 'Nouvel HYROX', empty: 'Aucun HYROX pour l’instant', emptyText: 'Note une course entière ou seulement quelques stations travaillées.' },
  autre: { name: 'Autre entraînement', add: 'Nouvel entraînement', empty: 'Aucune autre séance pour l’instant', emptyText: 'Musculation, course, mobilité : choisis tes exercices dans la bibliothèque et note tes séries.' },
};
const FORMATS = {
  fortime: ['Contre la montre', 'Tout faire le plus vite possible, dans le temps imparti.'],
  amrap: ['AMRAP', 'Faire le plus de tours possible pendant la durée donnée.'],
  emom: ['EMOM', 'Un travail à faire au début de chaque minute.'],
  libre: ['Libre', 'Pas de chrono particulier.'],
};
const KINDS = ['Musculation', 'Force', 'Cardio', 'Technique', 'Mobilité', 'Cours collectif'];
const FEEL = ['Facile', 'Correct', 'Dur', 'Très dur', 'Au maximum'];
const UNIT = { r: 'reps', k: 'kg', m: 'mètres', c: 'cal', h: 'cm', s: 'temps' };

/* ---------- mise en forme ---------- */
function fmtTime(s) {
  if (!s && s !== 0) return '';
  s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return h ? `${h} h ${pad(m)}${x ? ' min ' + pad(x) : ''}` : `${m}:${pad(x)}`;
}
const fmtLong = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${pad(m % 60)}`; };
const fmtDist = m => m >= 1000 ? `${nf.format(Math.round(m / 100) / 10)} km` : `${nf.format(m)} m`;
const fmtMass = k => k >= 10000 ? `${nf.format(Math.round(k / 100) / 10)} t` : `${nf.format(Math.round(k))} kg`;
function setText(x) {
  const a = [];
  if (x.r) a.push(plural(x.r, 'rep'));
  if (x.m) a.push(fmtDist(x.m));
  if (x.c) a.push(`${nf.format(x.c)} cal`);
  if (x.k) a.push(a.length ? `à ${nf.format(x.k)} kg` : `${nf.format(x.k)} kg`);
  if (x.h) a.push(`box ${nf.format(x.h)} cm`);
  if (x.s) a.push(a.length ? `en ${fmtTime(x.s)}` : fmtTime(x.s));
  return a.join(' ');
}
function setsText(sets) {
  const f = sets.filter(x => Object.values(x).some(Boolean));
  if (!f.length) return '';
  const all = f.map(setText);
  if (all.every(t => t === all[0])) return f.length > 1 ? `${f.length} × ${all[0]}` : all[0];
  const rest = f.map(({ r, ...o }) => JSON.stringify(o));
  if (f.every(x => x.r) && rest.every(t => t === rest[0])) {
    const { r, ...o } = f[0], tail = setText({ ...o, r: 1 }).replace(/^1 rep ?/, '');
    return `${f.map(x => nf.format(x.r)).join('-')} reps${tail ? ' ' + tail : ''}`;
  }
  return all.join(', ');
}
function resultOf(s) {
  if (s.type === 'wod' && s.format === 'amrap') return s.rounds || s.extra ? `${plural(s.rounds || 0, 'tour')}${s.extra ? ` + ${s.extra}` : ''}` : fmtTime(s.cap);
  if (s.type === 'wod' && s.format === 'emom') return s.cap ? fmtLong(s.cap) : '';
  if (s.done === false) return 'Non terminé';
  return fmtTime(s.time) || '';
}
const nameOf = s => s.name || (s.type === 'autre' ? s.format || 'Entraînement' : s.type === 'hyrox' ? 'HYROX' : 'WOD');
const exNames = s => [...new Set(s.entries.map(e => db.getEx(e.ex).name))];

/* ---------- morceaux d'interface ---------- */
const thumb = (ex, cls = '') => `<span class="thumb ${cls}">${still(ex.fig)}</span>`;
const plateH = sec => { const m = Math.max(4, Math.min(100, (sec || 1500) / 60)); return Math.round(34 + 66 * Math.sqrt(m / 100)); };

function sessionRow(s) {
  const names = exNames(s), res = resultOf(s);
  const late = s.type !== 'autre' && s.done === false;
  return `<li><a class="row" href="#/seance/${s.id}">
    <span class="plate ${s.type}" style="--h:${plateH(db.durationOf(s))}%"></span>
    <span class="row-main"><strong>${esc(nameOf(s))}</strong><span class="row-sub">${esc(names.slice(0, 4).join(', '))}${names.length > 4 ? ` et ${plural(names.length - 4, 'autre')}` : ''}</span></span>
    <span class="row-end"><span class="row-res${late ? ' late' : ''}">${esc(res)}</span><time datetime="${s.date}">${esc(fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</time></span>
  </a></li>`;
}
const emptyBlock = (t, p, btn = '') => `<div class="empty"><h2>${t}</h2><p>${p}</p>${btn}</div>`;

let toastT;
function toast(msg) { toastBox.textContent = msg; toastBox.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastBox.classList.remove('on'), 4200); }
function ask(title, text, yes, cb) {
  confirmBox.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="btns"><button class="btn danger" data-yes>${esc(yes)}</button><button class="btn" data-no>Annuler</button></div>`;
  confirmBox.showModal();
  $('[data-yes]', confirmBox).onclick = () => { confirmBox.close(); cb(); };
  $('[data-no]', confirmBox).onclick = () => confirmBox.close();
}

/* ---------- saisies en cours ---------- */
const draftHash = d => `#/${d.mode}/${d.mode === 'nouveau' ? d.s.type : d.arg}`;
function draftBlock(type) {
  return db.draft.list().filter(d => !type || d.s.type === type).map(d => {
    const n = d.s.entries.length;
    return `<div class="resume ${d.s.type}"><div><strong>${esc(nameOf(d.s))}</strong><span>${d.mode === 'modifier' ? 'Modification pas' : 'Pas encore'} enregistrée${n ? ', ' + plural(n, 'exercice') : ''}</span></div><a class="btn primary" href="${draftHash(d)}">Reprendre</a><button class="icon-btn" data-act="drop" data-k="${esc(d.key)}" aria-label="Effacer cette saisie">${cross}</button></div>`;
  }).join('');
}
function markDrafts() {
  const on = new Set(db.draft.list().map(d => d.s.type));
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('has-draft', on.has(a.dataset.nav)));
}

/* ---------- accueil ---------- */
let monthShift = 0;
function home() {
  const now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth() + monthShift, 1);
  const key = isoOf(m0).slice(0, 7), all = db.sessions();
  const list = all.filter(s => s.date.startsWith(key)).reverse();
  const label = m0.toLocaleDateString('fr-FR', { month: 'long', ...(m0.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
  const sum = f => list.reduce((t, s) => t + f(s), 0);
  const time = sum(db.durationOf), vol = sum(db.volumeOf), dist = sum(db.distanceOf);
  const count = t => list.filter(s => s.type === t).length;
  const recs = db.records().slice(0, 5), due = db.unsavedCount();

  main.innerHTML = `${draftBlock()}
  <section class="hero" aria-labelledby="h-mois">
    <div class="hero-head">
      <h1 id="h-mois">${cap1(label)}<span class="hero-count">${list.length ? plural(list.length, 'séance') : 'aucune séance'}</span></h1>
      <div class="month-nav"><button class="icon-btn" data-act="month" data-v="-1" aria-label="Mois précédent">${chev('l')}</button><button class="icon-btn" data-act="month" data-v="1" aria-label="Mois suivant" ${monthShift >= 0 ? 'disabled' : ''}>${chev('r')}</button></div>
    </div>
    <div class="barbell" style="--n:${Math.max(list.length, 1)}">
      <span class="shaft"></span><span class="collar"></span>
      <ol class="plates">${list.map(s => `<li><a class="bar-plate ${s.type}" href="#/seance/${s.id}" style="--h:${plateH(db.durationOf(s))}%" aria-label="${esc(`${fmtDate(s.date)}, ${TYPE[s.type].name}, ${nameOf(s)}`)}" data-tip="${esc(`${nameOf(s)}|${fmtDate(s.date)}${db.durationOf(s) ? ', ' + fmtLong(db.durationOf(s)) : ''}`)}"></a><span aria-hidden="true">${Number(s.date.slice(8))}</span></li>`).join('')}</ol>
      ${list.length ? '<span class="clip"></span>' : '<p class="bar-empty">La barre est vide. Chaque séance y ajoute un disque.</p>'}
    </div>
    ${list.length ? `<div class="hero-foot">
      <ul class="legend">${Object.keys(TYPE).map(t => `<li><i class="${t}"></i>${t === 'autre' ? 'Autre' : TYPE[t].name} <b>${count(t)}</b></li>`).join('')}<li class="hint">Plus le disque est grand, plus la séance a duré.</li></ul>
      <dl class="totals">${time ? `<div><dt>Temps d’effort</dt><dd>${fmtLong(time)}</dd></div>` : ''}${vol ? `<div><dt>Poids soulevé</dt><dd>${fmtMass(vol)}</dd></div>` : ''}${dist ? `<div><dt>Distance</dt><dd>${fmtDist(dist)}</dd></div>` : ''}</dl>
    </div>` : ''}
  </section>

  <section class="adds" aria-label="Ajouter une séance">
    ${Object.keys(TYPE).map(t => `<a class="add ${t}" href="#/nouveau/${t}" aria-label="${TYPE[t].add}"><span class="disc" aria-hidden="true"></span><span class="long">${TYPE[t].add}</span><span class="short">+ ${t === 'autre' ? 'Autre' : TYPE[t].name}</span></a>`).join('')}
  </section>
  ${due >= 10 ? `<p class="notice">${plural(due, 'séance')} pas encore dans une sauvegarde. <a href="#/sauvegarde">Faire une sauvegarde</a></p>` : ''}

  ${all.length ? `<div class="cols">
    <section aria-labelledby="h-last"><h2 id="h-last">Dernières séances</h2><ul class="sheet">${all.slice(0, 6).map(sessionRow).join('')}</ul></section>
    <div class="stack">
      <section aria-labelledby="h-weeks"><h2 id="h-weeks">Séances par semaine</h2>${weeksChart(all)}</section>
      <section aria-labelledby="h-rec"><h2 id="h-rec">Charges records</h2>${recs.length ? `<ul class="sheet">${recs.map(r => { const ex = db.getEx(r.ex); return `<li><a class="row rec" href="#/exercice/${ex.id}">${thumb(ex)}<span class="row-main"><strong>${esc(ex.name)}</strong><span class="row-sub">${r.r ? plural(r.r, 'rep') : fmtDist(r.m)}, le ${esc(fmtDate(r.date, { day: 'numeric', month: 'long' }))}</span></span><span class="row-end"><span class="row-res">${nf.format(r.k)} kg</span>${r.prev ? `<span class="up">+${nf.format(r.k - r.prev)} kg</span>` : ''}</span></a></li>`; }).join('')}</ul>` : '<p class="muted">Tes charges les plus lourdes s’afficheront ici dès que tu noteras un poids.</p>'}</section>
    </div>
  </div>` : ''}`;
}
const chev = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d === 'l' ? 'M15 5l-7 7 7 7' : d === 'r' ? 'M9 5l7 7-7 7' : d === 'u' ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}"/></svg>`;

function weeksChart(all) {
  const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
  const weeks = [...Array(12)].map((_, i) => { const a = new Date(mon); a.setDate(a.getDate() - 7 * (11 - i)); const b = new Date(a); b.setDate(b.getDate() + 6); return { a: isoOf(a), b: isoOf(b), wod: 0, hyrox: 0, autre: 0 }; });
  for (const s of all) { const w = weeks.find(w => s.date >= w.a && s.date <= w.b); if (w) w[s.type]++; }
  const tot = w => w.wod + w.hyrox + w.autre, max = Math.max(4, ...weeks.map(tot)), top = max % 2 ? max + 1 : max;
  const lab = iso => fmtDate(iso, { day: 'numeric', month: 'short' });
  const det = w => ['wod', 'hyrox', 'autre'].filter(t => w[t]).map(t => `${TYPE[t].name} : ${w[t]}`).join(', ') || 'aucune séance';
  return `<div class="panel"><div class="weeks" role="img" aria-label="Séances par semaine sur 12 semaines, ${tot(weeks[11])} cette semaine">
    <div class="grid" aria-hidden="true">${[top, top / 2, 0].map(v => `<span style="bottom:${v / top * 100}%"><b>${v}</b></span>`).join('')}</div>
    <div class="wcols">${weeks.map((w, i) => `<div class="wcol" tabindex="0" data-tip="${esc(`Semaine du ${lab(w.a)}|${det(w)}`)}"><div class="wbar" style="height:${tot(w) / top * 100}%">${['autre', 'hyrox', 'wod'].filter(t => w[t]).map(t => `<i class="${t}" style="flex:${w[t]}"></i>`).join('')}</div></div>`).join('')}</div>
    <div class="wlabs" aria-hidden="true"><span>${lab(weeks[0].a)}</span><span>${lab(weeks[6].a)}</span><span>Cette semaine</span></div></div>
    <ul class="legend">${Object.keys(TYPE).map(t => `<li><i class="${t}"></i>${TYPE[t].name}</li>`).join('')}</ul>
    <details><summary>Voir en tableau</summary><table><thead><tr><th>Semaine du</th><th>WOD</th><th>HYROX</th><th>Autre</th></tr></thead><tbody>${weeks.map(w => `<tr><td>${lab(w.a)}</td><td>${w.wod}</td><td>${w.hyrox}</td><td>${w.autre}</td></tr>`).join('')}</tbody></table></details></div>`;
}

/* ---------- listes par catégorie ---------- */
function category(type) {
  const list = db.sessions(type), t = TYPE[type];
  const groups = new Map();
  for (const s of list) { const k = s.date.slice(0, 7); groups.has(k) ? groups.get(k).push(s) : groups.set(k, [s]); }
  main.innerHTML = `
  <div class="page-head"><h1>${t.name}</h1><a class="btn primary ${type}" href="#/nouveau/${type}">${t.add}</a></div>
  ${draftBlock(type)}
  ${list.length > 8 ? `<label class="search"><span class="sr">Chercher une séance</span><input type="search" id="q-sessions" placeholder="Chercher une séance ou un exercice" autocomplete="off"></label>` : ''}
  <div id="groups">${list.length ? [...groups].map(([k, g]) => `<section class="month"><h2>${cap1(dateOf(k + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}<span>${plural(g.length, 'séance')}</span></h2><ul class="sheet">${g.map(sessionRow).join('')}</ul></section>`).join('') : emptyBlock(t.empty, t.emptyText)}</div>
  ${type === 'hyrox' ? stationsBlock() : ''}`;
  $('#q-sessions')?.addEventListener('input', ev => {
    const q = norm(ev.target.value.trim());
    main.querySelectorAll('.month').forEach(m => { let any = false; m.querySelectorAll('li').forEach(li => { const s = db.getSession(li.firstElementChild.hash.split('/').pop()); const ok = !q || norm([nameOf(s), ...exNames(s), s.note].join(' ')).includes(q); li.hidden = !ok; any ||= ok; }); m.hidden = !any; });
  });
}
function stationsBlock() {
  return `<section aria-labelledby="h-st"><h2 id="h-st">Les 8 stations</h2><ol class="stations">${Object.entries(STATIONS).map(([id, std]) => {
    const ex = db.getEx(id), h = db.historyOf(id);
    const times = h.flatMap(x => x.sets).filter(x => x.s && (std.m ? x.m === std.m : x.r === std.r)).map(x => x.s);
    return `<li><a href="#/exercice/${id}">${thumb(ex, 'big')}<strong>${esc(ex.name)}</strong><span>${times.length ? `Meilleur : <b>${fmtTime(Math.min(...times))}</b>` : h.length ? `Faite ${h.length} fois` : 'Pas encore faite'}</span></a></li>`;
  }).join('')}</ol></section>`;
}
/* ---------- une séance ---------- */
function sessionPage(id) {
  const s = db.getSession(id);
  if (!s) return notFound();
  const wod = s.type === 'wod', timed = s.type !== 'autre' && !(wod && ['amrap', 'emom'].includes(s.format));
  const vol = db.volumeOf(s), dist = db.distanceOf(s);
  const same = s.name ? db.sessions(s.type).filter(x => x.id !== s.id && norm(x.name) === norm(s.name)) : [];
  const pct = s.cap && s.time ? Math.min(100, s.time / s.cap * 100) : 0, over = s.cap && s.time > s.cap;
  let verdict = '';
  if (timed && s.done === false) verdict = `Pas terminé${s.cap ? ` dans les ${fmtTime(s.cap)}` : ''}.${s.left ? ` Il restait : ${esc(s.left)}` : ''}`;
  else if (timed && s.cap && s.time) verdict = over ? `${fmtTime(s.time - s.cap)} de plus que le temps imparti (${fmtTime(s.cap)}).` : `Terminé avec ${fmtTime(s.cap - s.time)} d’avance sur les ${fmtTime(s.cap)} imparties.`.replace('imparties', 'impartis');
  else if (wod && s.format === 'amrap' && s.cap) verdict = `En ${fmtLong(s.cap)}.`;
  const facts = [wod && FORMATS[s.format] && ['Format', FORMATS[s.format][0]], s.type === 'hyrox' && s.division && ['Catégorie', s.division], s.type === 'autre' && s.name && s.format && ['Type', s.format], wod && s.format !== 'amrap' && s.rounds > 1 && ['Tours', s.rounds], vol && ['Poids soulevé', fmtMass(vol)], dist && ['Distance', fmtDist(dist)], s.feel && ['Ressenti', FEEL[s.feel - 1]]].filter(Boolean);
  main.innerHTML = `
  <a class="back" href="#/${s.type}">${chev('l')}${TYPE[s.type].name}</a>
  <article class="board ${s.type}">
    <header><div><h1>${esc(nameOf(s))}</h1><p class="muted">${cap1(esc(fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })))}</p></div>
    ${resultOf(s) ? `<p class="score${timed && s.done === false ? ' late' : ''}">${esc(resultOf(s))}</p>` : ''}</header>
    ${pct && s.done !== false ? `<div class="capbar${over ? ' over' : ''}" aria-hidden="true"><i style="width:${pct}%"></i></div>` : ''}
    ${verdict ? `<p class="verdict">${verdict}</p>` : ''}
    ${facts.length ? `<dl class="facts">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}
    ${wod && s.rounds > 1 && s.format !== 'amrap' ? `<p class="rounds">${s.rounds} tours de :</p>` : wod && s.format === 'amrap' ? '<p class="rounds">Un tour :</p>' : ''}
    <ol class="moves">${s.entries.map(e => { const ex = db.getEx(e.ex); return `<li><a href="#/exercice/${ex.id}">${thumb(ex)}<span class="row-main"><strong>${esc(ex.name)}</strong><span class="row-sub">${esc(setsText(e.sets)) || 'Pas de détail noté'}</span></span></a></li>`; }).join('') || '<li class="muted">Aucun exercice noté.</li>'}</ol>
    ${s.note ? `<div class="note"><h2>Note</h2><p>${esc(s.note)}</p></div>` : ''}
  </article>
  ${same.length ? `<section><h2>Les autres fois</h2><ul class="sheet">${same.map(sessionRow).join('')}</ul></section>` : ''}
  <div class="btns"><a class="btn primary ${s.type}" href="#/refaire/${s.id}">Refaire cette séance</a><a class="btn" href="#/modifier/${s.id}">Modifier</a><button class="btn quiet" data-act="del" data-id="${s.id}">Supprimer</button></div>`;
}
const notFound = () => { main.innerHTML = emptyBlock('Page introuvable', 'Cette séance ou cet exercice n’existe pas sur cet appareil.', '<a class="btn" href="#/">Retour à l’accueil</a>'); };

/* ---------- saisie ---------- */
let ed = null, edMode = 'nouveau', edArg, edSaved = false;
const edKey = (mode, type, arg) => mode === 'nouveau' ? type : `${mode}-${arg}`;
const blank = type => ({ id: db.newId(), type, date: isoOf(new Date()), name: '', format: type === 'wod' ? 'fortime' : '', done: true, entries: [] });
const clone = x => JSON.parse(JSON.stringify(x));

function editor(type, mode, arg) {
  const src = mode === 'nouveau' ? null : db.getSession(arg);
  if (mode !== 'nouveau' && !src) return notFound();
  edMode = mode; edArg = arg; edSaved = false;
  const d = db.draft.get(edKey(mode, type, arg)), resumed = !!d;
  if (d) ed = d;
  else if (mode === 'modifier') ed = clone(src);
  else if (mode === 'refaire') {
    ed = { ...clone(src), id: db.newId(), date: isoOf(new Date()), time: undefined, feel: undefined, note: '', left: '', done: true };
    delete ed.at; if (src.format === 'amrap') { ed.rounds = undefined; ed.extra = undefined; }
    if (src.type === 'hyrox') ed.entries.forEach(e => e.sets.forEach(x => { if (x.m || x.r) delete x.s; }));
  } else ed = blank(type);
  db.openPage.set(ed.type, location.hash);
  const t = ed.type;
  main.innerHTML = `
  <div class="edbar"><a class="back" data-act="leave" href="#/${mode === 'nouveau' ? t : 'seance/' + arg}" aria-label="Retour, ta saisie reste gardée">${chev('l')}<span>${mode === 'nouveau' ? TYPE[t].name : 'Retour à la séance'}</span></a><h1>${mode === 'modifier' ? 'Modifier la séance' : TYPE[t].add}</h1><button class="btn save" form="ed">Enregistrer</button></div>
  ${resumed ? `<p class="notice">On reprend là où tu en étais. <button class="link" data-act="reset">${mode === 'modifier' ? 'Annuler mes changements' : 'Repartir de zéro'}</button></p>` : ''}
  <form id="ed" class="ed ${t}" autocomplete="off" novalidate>
    <section class="panel fields">
      <label class="f wide"><span>${t === 'autre' ? 'Nom de la séance' : t === 'hyrox' ? 'Nom de l’entraînement' : 'Nom du WOD'} <small>facultatif</small></span><input data-p="name" maxlength="80" value="${esc(ed.name)}" placeholder="${t === 'wod' ? 'Fran, WOD du mardi…' : t === 'hyrox' ? 'Simulation, HYROX Paris…' : 'Jambes, sortie longue…'}"></label>
      <label class="f"><span>Date</span><input type="date" data-p="date" required value="${ed.date}" max="${isoOf(new Date(Date.now() + 864e5))}"></label>
      <div id="ed-format" class="wide"></div>
    </section>
    <section aria-labelledby="h-ex"><h2 id="h-ex">Exercices</h2>
      <ol id="ed-list" class="ed-list"></ol>
      <button type="button" class="btn add-ex" data-act="pick">Ajouter des exercices</button>
    </section>
    <section class="panel fields" id="ed-result"></section>
    <section class="panel fields">
      <fieldset class="wide seg"><legend>Ressenti</legend>${FEEL.map((f, i) => `<label><input type="radio" name="feel" data-p="feel" value="${i + 1}" ${ed.feel === i + 1 ? 'checked' : ''}><span>${f}</span></label>`).join('')}</fieldset>
      <label class="f wide"><span>Note</span><textarea data-p="note" rows="3" maxlength="2000" placeholder="Sensations, adaptations, ce qu’il faut retenir">${esc(ed.note)}</textarea></label>
    </section>
    <p class="err" id="ed-err" role="alert"></p>
    <div class="savebar"><button class="btn primary ${t}">Enregistrer la séance</button></div>
  </form>`;
  drawFormat(); drawResult(); drawEntries();
  $('#ed').addEventListener('submit', saveSession);
}

const timeInput = (p, v, label, cell) => cell ? timeInput(p, v, label).replace('class="time"', 'class="time cell"').replace(/<b>.*?<\/b>/g, '') : `<span class="time" role="group" aria-label="${esc(label)}"><input inputmode="numeric" data-p="${p}" data-t="m" maxlength="3" value="${v || v === 0 ? Math.floor(v / 60) : ''}" aria-label="${esc(label)}, minutes" placeholder="0"><b>min</b><input inputmode="numeric" data-p="${p}" data-t="s" maxlength="2" value="${v || v === 0 ? pad(Math.round(v % 60)) : ''}" aria-label="${esc(label)}, secondes" placeholder="00"><b>s</b></span>`;
const numInput = (p, v, label, ph = '') => `<input class="num" inputmode="decimal" data-p="${p}" data-n value="${String(v ?? '').replace('.', ',')}" aria-label="${esc(label)}" placeholder="${ph}">`;

function drawFormat() {
  const box = $('#ed-format'), t = ed.type;
  if (t === 'wod') box.innerHTML = `<fieldset class="seg"><legend>Format</legend>${Object.entries(FORMATS).map(([k, [n]]) => `<label><input type="radio" name="format" data-p="format" value="${k}" ${ed.format === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset><p class="muted">${FORMATS[ed.format]?.[1] || ''}</p>
    <div class="fields inner">${ed.format !== 'libre' ? `<div class="f"><span>${ed.format === 'fortime' ? 'Temps imparti' : 'Durée'}</span>${timeInput('cap', ed.cap, ed.format === 'fortime' ? 'Temps imparti' : 'Durée')}</div>` : ''}
    ${ed.format !== 'amrap' ? `<label class="f"><span>Nombre de tours</span>${numInput('rounds', ed.rounds, 'Nombre de tours', '1')}</label>` : ''}</div>`;
  else if (t === 'autre') box.innerHTML = `<fieldset class="seg"><legend>Type de séance</legend>${KINDS.map(k => `<label><input type="radio" name="format" data-p="format" value="${k}" ${ed.format === k ? 'checked' : ''}><span>${k}</span></label>`).join('')}</fieldset>`;
  else box.innerHTML = `<div class="fields inner"><div class="f"><span>Temps visé ou imparti <small>facultatif</small></span>${timeInput('cap', ed.cap, 'Temps visé')}</div></div>`;
}
function drawResult() {
  const box = $('#ed-result'), t = ed.type, f = ed.format;
  if (t === 'wod' && f === 'amrap') box.innerHTML = `<h2 class="wide">Résultat</h2><label class="f"><span>Tours complets</span>${numInput('rounds', ed.rounds, 'Tours complets', '0')}</label><label class="f"><span>Reps en plus</span>${numInput('extra', ed.extra, 'Répétitions en plus', '0')}</label>`;
  else if (t === 'wod' && f === 'emom') box.innerHTML = `<h2 class="wide">Résultat</h2>${doneSeg()}`;
  else box.innerHTML = `<h2 class="wide">Résultat</h2>${t !== 'autre' ? doneSeg() : ''}${t !== 'autre' && ed.done === false ? `<label class="f wide"><span>Ce qu’il restait à faire</span><input data-p="left" maxlength="200" value="${esc(ed.left)}" placeholder="12 tractions"></label>` : `<div class="f"><span>${t === 'autre' ? 'Durée de la séance' : 'Ton temps'}</span>${timeInput('time', ed.time, t === 'autre' ? 'Durée de la séance' : 'Ton temps')}</div>`}${t === 'hyrox' ? '<p class="muted wide" id="ed-sum"></p>' : ''}`;
  drawSum();
}
const doneSeg = () => `<fieldset class="wide seg"><legend>As-tu tout terminé ?</legend><label><input type="radio" name="done" data-p="done" value="1" ${ed.done !== false ? 'checked' : ''}><span>Oui, terminé</span></label><label><input type="radio" name="done" data-p="done" value="0" ${ed.done === false ? 'checked' : ''}><span>Non, pas jusqu’au bout</span></label></fieldset>`;
function drawSum() {
  const el = $('#ed-sum'); if (!el) return;
  const t = ed.entries.reduce((a, e) => a + e.sets.reduce((b, x) => b + (x.s || 0), 0), 0);
  el.innerHTML = t ? `Total des chronos par étape : <b>${fmtTime(t)}</b>${ed.time === t || ed.done === false ? '' : ' <button type="button" class="link" data-act="sum">Utiliser ce temps</button>'}` : '';
}
function drawEntries() {
  $('#ed-list').innerHTML = ed.entries.map((e, i) => {
    const ex = db.getEx(e.ex), fs = [...ex.fields].filter(f => !(ed.type === 'hyrox' && f === 'c'));
    if (ed.type === 'hyrox' && !fs.includes('s')) fs.push('s');
    for (const x of e.sets) for (const k in x) if (!fs.includes(k)) fs.push(k);
    return `<li class="entry"><div class="entry-head">${thumb(ex)}<div class="row-main"><strong>${esc(ex.name)}</strong><span class="row-sub">${esc(ex.fr)}</span></div>
      <div class="tools"><button type="button" class="icon-btn" data-act="mv" data-i="${i}" data-v="-1" aria-label="Monter ${esc(ex.name)}" ${i ? '' : 'disabled'}>${chev('u')}</button><button type="button" class="icon-btn" data-act="mv" data-i="${i}" data-v="1" aria-label="Descendre ${esc(ex.name)}" ${i < ed.entries.length - 1 ? '' : 'disabled'}>${chev('d')}</button><button type="button" class="icon-btn" data-act="rm" data-i="${i}" aria-label="Retirer ${esc(ex.name)}">${cross}</button></div></div>
      <div class="sets${e.sets.length > 1 ? '' : ' solo'}" style="--f:${fs.length + (fs.includes('s') ? 1 : 0)}">
      <div class="set set-h" aria-hidden="true"><span class="n"></span>${fs.map(f => f === 's' ? '<span>min</span><span>s</span>' : `<span>${UNIT[f]}</span>`).join('')}</div>
      ${e.sets.map((x, j) => `<div class="set"><span class="n" aria-label="Série ${j + 1}">${j + 1}</span>${fs.map(f => f === 's' ? timeInput(`entries.${i}.sets.${j}.s`, x.s, `${ex.name}, temps`, true) : numInput(`entries.${i}.sets.${j}.${f}`, x[f], `${ex.name}, ${UNIT[f]}`)).join('')}<button type="button" class="icon-btn x" data-act="rmset" data-i="${i}" data-j="${j}" aria-label="Retirer la série ${j + 1}">${minus}</button></div>`).join('')}
      <button type="button" class="link add-set" data-act="addset" data-i="${i}">Ajouter une série</button></div></li>`;
  }).join('');
  drawSum();
}
const minus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>';
const cross = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

function onEdit(ev) {
  const el = ev.target, p = el.dataset.p; if (!p || !ed || !el.closest('#ed')) return;
  const keys = p.split('.'), last = keys.pop(), o = keys.reduce((a, k) => a[k], ed);
  if (el.dataset.t) {
    const [m, s] = [...el.closest('.time').querySelectorAll('input')].map(i => i.value.replace(/\D/g, ''));
    o[last] = m === '' && s === '' ? undefined : Number(m || 0) * 60 + Number(s || 0);
    drawSum();
  } else if ('n' in el.dataset) {
    const v = el.value.replace(',', '.').replace(/[^\d.]/g, ''); o[last] = v === '' || isNaN(v) ? undefined : Number(v);
  } else if (p === 'done') { ed.done = el.value === '1'; drawResult(); }
  else if (p === 'feel') ed.feel = Number(el.value);
  else o[last] = el.value;
  if (p === 'format' && ed.type === 'wod') { drawFormat(); drawResult(); $(`input[value="${ed.format}"]`, $('#ed-format'))?.focus(); }
  if (p === 'done') $(`input[name=done][value="${el.value}"]`)?.focus();
  keepDraft();
}
const keepDraft = () => { if (ed && !edSaved) { db.draft.set(edKey(edMode, ed.type, edArg), ed, edMode, edArg); markDrafts(); } };

function saveSession(ev) {
  ev.preventDefault();
  const err = $('#ed-err');
  if (!ed.date) { err.textContent = 'Choisis la date de la séance.'; return $('[data-p=date]').focus(); }
  if (!ed.entries.length && !ed.name && !ed.time) { err.textContent = 'Ajoute au moins un exercice, un nom ou un temps avant d’enregistrer.'; return; }
  const before = new Map(db.records().map(r => [r.ex, r.k]));
  const s = clone(ed);
  s.name = s.name.trim();
  s.entries.forEach(e => { const f = e.sets.filter(x => Object.values(x).some(v => v || v === 0)); e.sets = f.length ? f : [{}]; });
  if (s.done === false && s.type !== 'autre') delete s.time; else delete s.left;
  if (!db.putSession(s)) { err.textContent = 'Impossible d’enregistrer : le stockage de ce navigateur est plein ou bloqué (navigation privée ?).'; return; }
  edSaved = true; db.draft.clear(edKey(edMode, s.type, edArg)); db.openPage.clear(s.type); markDrafts();
  navigator.storage?.persist?.();
  const pr = edMode !== 'modifier' ? db.records().filter(r => r.id === s.id && before.has(r.ex) && r.k > before.get(r.ex)) : [];
  toast(pr.length ? `Séance enregistrée. Nouveau record : ${db.getEx(pr[0].ex).name} à ${nf.format(pr[0].k)} kg` : 'Séance enregistrée.');
  location.replace('#/seance/' + s.id);
}

/* ---------- choix d'exercices ---------- */
let pk = null;
function openPicker() {
  pk = { q: '', fam: '', sel: [] };
  picker.innerHTML = `<div class="pk-head"><h2 id="picker-title">Ajouter des exercices</h2><button class="icon-btn" data-act="pk-close" aria-label="Fermer">${cross}</button></div>
    <div class="pk-tools"><label class="search"><span class="sr">Chercher un exercice</span><input type="search" id="pk-q" placeholder="Chercher : squat, corde, épaules…" autocomplete="off"></label><div class="chips" id="pk-fam">${famChips('')}</div></div>
    <div class="pk-list" id="pk-list"></div>
    <div class="pk-foot"><button class="btn primary ${ed.type}" data-act="pk-ok" disabled>Choisis un exercice</button></div>`;
  drawPicker(); picker.showModal();
  $('#pk-q').addEventListener('input', ev => { pk.q = ev.target.value; drawPicker(); });
}
const famChips = cur => [['', 'Tous'], ...Object.entries(FAMILIES)].map(([k, n]) => `<button type="button" class="chip" data-act="fam" data-v="${k}" aria-pressed="${k === cur}">${n}</button>`).join('');
function findEx(q, fam, gear) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  const hit = db.allExercises().filter(e => (!fam || e.fam === fam) && (!gear || e.gear === gear)).map(e => {
    const n = norm(e.name), all = norm(`${e.name} ${e.fr} ${e.muscles} ${GEAR[e.gear] || ''} ${FAMILIES[e.fam]}`) + ' ' + n.replace(/ /g, '');
    if (!words.every(w => all.includes(w))) return null;
    return { e, score: !words.length ? 0 : n === words.join(' ') ? 0 : n.startsWith(words[0]) ? 1 : words.every(w => n.includes(w)) ? 2 : norm(e.fr).includes(words[0]) ? 3 : 4 };
  }).filter(Boolean);
  return hit.sort((a, b) => a.score - b.score).map(h => h.e);
}
function drawPicker() {
  let list = findEx(pk.q, pk.fam), head = '';
  if (!pk.q && !pk.fam) {
    const freq = new Map(); db.sessions().slice(0, 40).forEach(s => s.entries.forEach(e => freq.set(e.ex, (freq.get(e.ex) || 0) + 1)));
    const fav = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => db.getEx(id));
    if (ed.type === 'hyrox') head = `<h3>Course et stations HYROX</h3><ul>${['run', ...Object.keys(STATIONS)].map(id => pkRow(db.getEx(id))).join('')}</ul><h3>Tous les exercices</h3>`;
    else if (fav.length) { head = `<h3>Tes habituels</h3><ul>${fav.map(pkRow).join('')}</ul><h3>Tous les exercices</h3>`; }
  }
  const q = pk.q.trim(), exact = list.some(e => norm(e.name) === norm(q));
  $('#pk-list').innerHTML = head + `<ul>${list.map(pkRow).join('')}</ul>` + (q.length > 1 && !exact ? `<div class="pk-new">${list.length ? '' : '<p>Aucun exercice trouvé.</p>'}<button type="button" class="btn" data-act="pk-new">Créer « ${esc(q)} »</button></div>` : '');
  const b = $('[data-act=pk-ok]', picker), n = pk.sel.length;
  b.disabled = !n; b.textContent = n ? `Ajouter ${plural(n, 'exercice')}` : 'Choisis un exercice';
}
const pkRow = e => `<li><button type="button" class="pk-row" data-act="pk-tog" data-id="${esc(e.id)}" aria-pressed="${pk.sel.includes(e.id)}">${thumb(e)}<span class="row-main"><strong>${esc(e.name)}</strong><span class="row-sub">${esc(e.fr)}</span></span><span class="tick" aria-hidden="true"></span></button></li>`;

/* ---------- bibliothèque ---------- */
const lib = { q: '', fam: '', gear: '' };
function library() {
  main.innerHTML = `<div class="page-head"><h1>Exercices</h1></div>
  <div class="lib-tools"><label class="search"><span class="sr">Chercher un exercice</span><input type="search" id="lib-q" value="${esc(lib.q)}" placeholder="Chercher : squat, corde, épaules…" autocomplete="off"></label>
  <label class="gear-sel"><span class="sr">Matériel</span><select id="lib-gear"><option value="">Tout le matériel</option>${Object.entries(GEAR).map(([k, n]) => `<option value="${k}" ${lib.gear === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="chips" id="lib-fam">${famChips(lib.fam)}</div><p class="muted" id="lib-n" aria-live="polite"></p><ul class="lib" id="lib-list"></ul>`;
  $('#lib-q').addEventListener('input', e => { lib.q = e.target.value; drawLib(); });
  $('#lib-gear').addEventListener('change', e => { lib.gear = e.target.value; drawLib(); });
  drawLib();
}
function drawLib() {
  const l = findEx(lib.q, lib.fam, lib.gear);
  $('#lib-n').textContent = l.length ? plural(l.length, 'exercice') : 'Aucun exercice trouvé. Essaie un autre mot ou enlève un filtre.';
  $('#lib-list').innerHTML = l.map(e => `<li><a href="#/exercice/${e.id}">${thumb(e, 'big')}<strong>${esc(e.name)}</strong><span>${esc(e.fr)}</span></a></li>`).join('');
}

/* ---------- fiche exercice ---------- */
function exercisePage(id) {
  const ex = db.getEx(id);
  if (ex.name === 'Exercice supprimé') return notFound();
  const h = db.historyOf(id), n = frames(ex.fig);
  const metric = pickMetric(h);
  main.innerHTML = `<a class="back" href="#/exercices">${chev('l')}Exercices</a>
  <div class="ex"><div class="ex-fig"><div class="stage" id="stage"></div>${n > 1 ? `<div class="steps" aria-hidden="true">${[...Array(Math.min(n, 6))].map((_, i) => `<span class="thumb">${still(ex.fig, i)}</span>`).join('')}</div>` : ''}</div>
  <div class="ex-info"><h1>${esc(ex.name)}</h1><p class="lead">${esc(ex.fr)}</p>${cueOf(ex.fig) ? `<p>${esc(cueOf(ex.fig))}</p>` : ''}
    <dl class="facts">${ex.muscles ? `<div><dt>Travaille</dt><dd>${esc(ex.muscles)}</dd></div>` : ''}<div><dt>Matériel</dt><dd>${esc(GEAR[ex.gear])}</dd></div><div><dt>Famille</dt><dd>${esc(FAMILIES[ex.fam])}</dd></div></dl></div></div>
  <section><h2>Ton suivi</h2>${h.length ? `${metric && metric.pts.length > 1 ? `<div class="panel"><h3>${metric.title}</h3><div class="line" id="line"></div></div>` : ''}
    <ul class="sheet">${[...h].reverse().map(({ s, sets }) => `<li><a class="row" href="#/seance/${s.id}"><span class="plate ${s.type}" style="--h:60%"></span><span class="row-main"><strong>${esc(setsText(sets)) || 'Pas de détail noté'}</strong><span class="row-sub">${esc(nameOf(s))}</span></span><span class="row-end"><time datetime="${s.date}">${esc(fmtDate(s.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</time></span></a></li>`).join('')}</ul>` : '<p class="muted">Tu n’as pas encore noté cet exercice. Ta progression s’affichera ici.</p>'}</section>`;
  animate($('#stage'), ex.fig);
  if (metric && metric.pts.length > 1) { lineChart($('#line'), metric); }
}
function pickMetric(h) {
  const pts = f => h.map(x => ({ d: x.s.date, v: f(x.sets) })).filter(p => p.v);
  const k = pts(s => Math.max(0, ...s.map(x => x.k || 0)));
  if (k.length > 1 && new Set(k.map(p => p.v)).size > 1) return { title: 'Charge la plus lourde, en kg', pts: k, f: v => nf.format(v) + ' kg' };
  const cnt = {}; h.forEach(x => x.sets.forEach(s => { if (s.m && s.s) cnt[s.m] = (cnt[s.m] || 0) + 1; }));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] > 1) return { title: `Meilleur temps sur ${fmtDist(+top[0])}, plus bas est mieux`, pts: pts(s => Math.min(...s.filter(x => x.m == top[0] && x.s).map(x => x.s).concat(1e9)) % 1e9), f: fmtTime, time: 1 };
  if (k.length > 1) return { title: 'Charge la plus lourde, en kg', pts: k, f: v => nf.format(v) + ' kg' };
  const r = pts(s => s.reduce((a, x) => a + (x.r || 0), 0));
  return r.length > 1 ? { title: 'Répétitions notées par séance', pts: r, f: v => plural(v, 'rep') } : null;
}
function lineChart(el, { pts, f, time }) {
  const W = Math.max(280, el.clientWidth), H = 190, L = 46, Rr = 58, T = 14, B = 26;
  const vs = pts.map(p => p.v); let lo = Math.min(...vs), hi = Math.max(...vs);
  const raw = (hi - lo || hi * .2 || 1) / 3, steps = time ? [5, 10, 15, 30, 60, 120, 300, 600] : [.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
  const st = steps.find(x => x >= raw) || raw; lo = Math.max(0, Math.floor(lo / st) * st); hi = Math.ceil(hi / st) * st; if (hi === lo) hi = lo + st;
  const t0 = +dateOf(pts[0].d), t1 = +dateOf(pts.at(-1).d);
  const X = (p, i) => L + (W - L - Rr) * (t1 > t0 ? (dateOf(p.d) - t0) / (t1 - t0) : i / (pts.length - 1)), Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const P = pts.map((p, i) => [X(p, i), Y(p.v)]), ticks = []; for (let v = lo; v <= hi + 1e-9; v += st) ticks.push(v);
  const day = d => fmtDate(d, { day: 'numeric', month: 'short' });
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="De ${f(pts[0].v)} le ${day(pts[0].d)} à ${f(pts.at(-1).v)} le ${day(pts.at(-1).d)}">
    ${ticks.map(v => `<line x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}" class="g"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${time ? fmtTime(v) : nf.format(v)}</text>`).join('')}
    <text x="${L}" y="${H - 6}">${day(pts[0].d)}</text>${t1 > t0 ? `<text x="${W - Rr}" y="${H - 6}" text-anchor="end">${day(pts.at(-1).d)}</text>` : ''}
    <polyline points="${P.map(p => p.join()).join(' ')}" class="l"/>${P.map((p, i) => `<g class="pt" tabindex="0" data-tip="${esc(`${f(pts[i].v)}|${fmtDate(pts[i].d)}`)}"><circle cx="${p[0]}" cy="${p[1]}" r="14" fill="transparent"/><circle cx="${p[0]}" cy="${p[1]}" r="4.5" class="dot"/></g>`).join('')}
    <text x="${P.at(-1)[0] + 9}" y="${P.at(-1)[1] + 4}" class="end">${f(pts.at(-1).v)}</text></svg>`;
}

/* ---------- sauvegarde ---------- */
function backupPage() {
  const n = db.sessions().length, l = db.lastExport();
  main.innerHTML = `<h1>Sauvegarde</h1><div class="prose"><p>Tes séances sont enregistrées <b>sur cet appareil, dans ce navigateur</b>. Personne d’autre ne peut les voir. En contrepartie, elles n’apparaissent pas toutes seules sur un autre téléphone ou ordinateur.</p>
  <h2>Garder une copie</h2><p>${n ? `${plural(n, 'séance enregistrée', 'séances enregistrées')}. ` : 'Aucune séance pour l’instant. '}${l ? `Dernière sauvegarde le ${new Date(l.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Aucune sauvegarde faite.'}</p>
  <button class="btn primary" data-act="export" ${n ? '' : 'disabled'}>Télécharger une sauvegarde</button>
  <h2>Récupérer ou changer d’appareil</h2><p>Ouvre ici le fichier téléchargé sur l’autre appareil. Tes séances s’ajoutent à celles déjà présentes.</p>
  <label class="btn file"><input type="file" id="imp" accept=".json,application/json">Ouvrir une sauvegarde</label><p class="err" id="imp-err" role="alert"></p>
  <h2>Installer sur le téléphone</h2><p>Sur iPhone, ouvre le site dans Safari, touche Partager puis « Sur l’écran d’accueil ». Sur Android, ouvre le menu de Chrome puis « Ajouter à l’écran d’accueil ». Le carnet s’ouvre alors comme une application, même sans réseau.</p>
  <p>Sur iPhone, fais-le avant de noter ta première séance : Safari peut effacer les données d’un site resté une semaine sans visite, et l’application installée a son propre carnet.</p></div>`;
  $('#imp').addEventListener('change', async ev => {
    const file = ev.target.files[0]; if (!file) return;
    try { const k = db.importData(await file.text()); backupPage(); toast(k ? `${plural(k, 'séance ajoutée', 'séances ajoutées')}.` : 'Tout était déjà là, rien de nouveau.'); } catch (e) { $('#imp-err').textContent = e.message; ev.target.value = ''; }
  });
}

/* ---------- actions ---------- */
const ACT = {
  month: b => { monthShift = Math.min(0, monthShift + Number(b.dataset.v)); home(); $(`[data-act=month][data-v="${b.dataset.v}"]:not(:disabled)`)?.focus(); },
  del: b => { const s = db.getSession(b.dataset.id); ask('Supprimer cette séance ?', `« ${nameOf(s)} » du ${fmtDate(s.date)} sera effacée définitivement.`, 'Supprimer', () => { db.removeSession(s.id); db.draft.clear('modifier-' + s.id); db.draft.clear('refaire-' + s.id); toast('Séance supprimée.'); location.replace('#/' + s.type); }); },
  reset: () => { db.draft.clear(edKey(edMode, ed.type, edArg)); markDrafts(); editor(ed.type, edMode, edArg); scrollTo(0, 0); },
  leave: () => db.openPage.clear(ed.type),
  drop: b => ask('Effacer cette saisie ?', 'Ce que tu as commencé à noter sera perdu.', 'Effacer', () => { db.draft.clear(b.dataset.k); markDrafts(); route(); }),
  sum: () => { ed.time = ed.entries.reduce((a, e) => a + e.sets.reduce((c, x) => c + (x.s || 0), 0), 0); drawResult(); keepDraft(); },
  pick: openPicker,
  mv: b => { const i = +b.dataset.i, j = i + +b.dataset.v;[ed.entries[i], ed.entries[j]] = [ed.entries[j], ed.entries[i]]; drawEntries(); keepDraft(); $(`[data-act=mv][data-i="${j}"][data-v="${b.dataset.v}"]:not(:disabled)`)?.focus(); },
  rm: b => { ed.entries.splice(+b.dataset.i, 1); drawEntries(); keepDraft(); },
  addset: b => { const s = ed.entries[+b.dataset.i].sets, { s: _, ...copy } = s.at(-1) || {}; s.push(copy); drawEntries(); keepDraft(); const row = $('#ed-list').children[+b.dataset.i].querySelectorAll('.set'); const inp = $('input', row[row.length - 1]); inp?.focus(); inp?.select(); },
  rmset: b => { ed.entries[+b.dataset.i].sets.splice(+b.dataset.j, 1); drawEntries(); keepDraft(); },
  fam: b => { if (picker.open) { pk.fam = b.dataset.v; [...$('#pk-fam').children].forEach(c => c.setAttribute('aria-pressed', c === b)); drawPicker(); $('#pk-list').scrollTop = 0; } else { lib.fam = b.dataset.v; [...$('#lib-fam').children].forEach(c => c.setAttribute('aria-pressed', c === b)); drawLib(); } },
  'pk-close': () => picker.close(),
  'pk-tog': b => { const id = b.dataset.id, i = pk.sel.indexOf(id); i < 0 ? pk.sel.push(id) : pk.sel.splice(i, 1); picker.querySelectorAll('.pk-row').forEach(r => { if (r.dataset.id === id) r.setAttribute('aria-pressed', i < 0); }); const o = $('[data-act=pk-ok]', picker), n = pk.sel.length; o.disabled = !n; o.textContent = n ? `Ajouter ${plural(n, 'exercice')}` : 'Choisis un exercice'; },
  'pk-new': () => { const id = db.addCustom(pk.q); if (!pk.sel.includes(id)) pk.sel.push(id); ACT['pk-ok'](); },
  'pk-ok': () => { const at = ed.entries.length; pk.sel.forEach(ex => ed.entries.push({ ex, sets: [{}] })); picker.close(); drawEntries(); keepDraft(); $('#ed-list').children[at]?.querySelector('input')?.focus(); },
  export: () => { const url = URL.createObjectURL(new Blob([db.exportData()], { type: 'application/json' })), a = document.createElement('a'); a.href = url; a.download = `la-barre-${isoOf(new Date())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); backupPage(); toast('Sauvegarde téléchargée.'); },
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(b); });
document.addEventListener('input', onEdit);
picker.addEventListener('click', e => { if (e.target === picker) picker.close(); });

/* ---------- infobulle ---------- */
const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; document.body.append(tip);
function showTip(el) {
  const [a, b] = el.dataset.tip.split('|'); tip.innerHTML = `<strong>${esc(a)}</strong><span>${esc(b)}</span>`; tip.hidden = false;
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  tip.style.top = (r.top - h - 8 < 4 ? r.bottom + 8 : r.top - h - 8) + 'px';
}
for (const [on, off] of [['pointerover', 'pointerout'], ['focusin', 'focusout']]) {
  document.addEventListener(on, e => { const t = e.target.closest?.('[data-tip]'); if (t) showTip(t); });
  document.addEventListener(off, e => { if (e.target.closest?.('[data-tip]')) tip.hidden = true; });
}
addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

/* ---------- navigation ---------- */
const pos = new Map(); let here = '', herePage = '';
// Le navigateur remonte la page avant de prévenir du changement : on fige la position dès le clic
let frozen = 0;
addEventListener('scroll', () => { if (Date.now() > frozen) pos.set(here, scrollY); }, { passive: true });
document.addEventListener('click', e => { if (e.target.closest('a[href^="#/"]')) { pos.set(here, scrollY); frozen = Date.now() + 300; } }, true);
function route(first) {
  const hash = location.hash || '#/';
  const [p = '', a, b] = hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  if (picker.open) picker.close(); if (confirmBox.open) confirmBox.close();
  tip.hidden = true;
  if (hash === '#main') return main.focus();
  const back = pos.get(hash) || 0, from = herePage;
  here = hash; herePage = p;
  const editing = ['nouveau', 'modifier', 'refaire'].includes(p);
  document.body.classList.toggle('editing', editing);
  let nav = p || 'accueil';
  if (!p) { home(); }
  else if (TYPE[p]) category(p);
  else if (p === 'nouveau' && TYPE[a]) { editor(a, p); nav = a; }
  else if (p === 'modifier' || p === 'refaire') { editor(null, p, a); nav = db.getSession(a)?.type; }
  else if (p === 'seance') { sessionPage(a); nav = db.getSession(a)?.type; }
  else if (p === 'exercices') library();
  else if (p === 'exercice') { exercisePage(a); nav = 'exercices'; }
  else if (p === 'sauvegarde') backupPage();
  else notFound();
  document.querySelectorAll('[data-nav]').forEach(l => l.dataset.nav === nav ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
  const h = $('h1', main); document.title = (p && h ? h.textContent + ', ' : '') + 'La Barre';
  markDrafts();
  scrollTo(0, editing || (['seance', 'exercice'].includes(from) && !['seance', 'exercice'].includes(p)) ? back : 0); if (first !== true) main.focus({ preventScroll: true });
}
// Revenir dans une section où une saisie est en cours rouvre cette saisie
document.querySelector('.top').addEventListener('click', ev => {
  const a = ev.target.closest('[data-nav]'); if (!a) return;
  const t = a.dataset.nav, inside = a.hasAttribute('aria-current');
  if (inside) { if (TYPE[t]) db.openPage.clear(t); if (a.hash === location.hash) scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const h = TYPE[t] && db.openPage.get(t);
  if (h && db.draft.list().some(d => draftHash(d) === h)) { ev.preventDefault(); location.hash = h; }
});
addEventListener('hashchange', route);
route(true);

if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
