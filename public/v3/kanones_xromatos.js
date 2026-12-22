// ΣΥΓ-02 (#379): χρωματισμός και φίλτρα κατά κανόνα, με υπόμνημα (Navisworks Appearance Profiler · Revit View Filters ·
// BIMcollab Smart Views). Ένα «σύνολο κανόνων» = λίστα κανόνων «συνθήκες → χρώμα ή απόκρυψη»· ισχύει ο ΠΡΩΤΟΣ κανόνας που
// ταιριάζει (όπως το Navisworks), και ό,τι δεν ταιριάζει πουθενά πάει στα «Λοιπά» (κανένα χρώμα / γκρι / κρυφό).
//
// Οι συνθήκες είναι οι κανόνες του idiotites_ifc.js (tairiazeiKanonas: ίδιες διαδρομές, ίδιοι τελεστές)· ΚΑΜΙΑ δεύτερη μηχανή.
// Το στοιχείο των κανόνων φτιάχνεται στο σχήμα ΣΥΓ-Δ: βασικά (klasi / onoma / typos) + psets. Μέχρι να φτάσουν τα δεδομένα
// ΣΥΓ-Δ (#360) τα γεμίζουν τα πεδία του GLB (ifc, typos, n / kod, και η ομάδα «Μοντέλο»: ly, mat, όροφος, κωδικός)· όταν
// φτάσουν (v3.kanones.dedomena), τα βασικά του IFC υπερισχύουν και μπαίνουν όλα τα Pset / Qto. Ό,τι ξέρει μόνο η σελίδα
// (διαμέρισμα, κατάσταση πώλησης, κατάσταση ΔΟΚΙΜΗΣ) έρχεται από τη σελίδα με v3.kanones.prosthetes(fn): μία πηγή, ο πίνακάς της.
//
// Το χρώμα γράφεται στο κανάλι A της κατάστασης ανά στοιχείο στη GPU (ylika.js: θέση στην παλέτα uPaleta του ορόφου)·
// καμία νέα γεωμετρία, κανένα νέο υλικό. Η απόκρυψη περνά από την ΚΟΙΝΗ ορατότητα (oratotita.js), ώστε δέντρο, «Δείξε όλα»
// και BCF να βλέπουν το ίδιο· όταν ο κανόνας φύγει, ξαναφαίνονται μόνο όσα έκρυψε ο ίδιος.
// Το module δεν αγγίζει καθολικά της σελίδας (DOM, localStorage, URL): η σελίδα δίνει αποθήκη και κείμενο του URL.
import { onomaKlasis } from './onomata_ifc.js';
import { egkyrosKanonas, tairiazeiKanonas, timiDiadromis, morfiTimis, diathesimesIdiotites } from './idiotites_ifc.js';
import { gidLista, kanonikopoiisi } from './logiki.js';
import { KANALI, PALETA_KANONON } from './ylika.js';

/** Το πολύ τόσοι κανόνες σε ένα σύνολο· η τελευταία θέση της παλέτας κρατιέται για το γκρι των «Λοιπών». */
export const MEGISTOI_KANONES = PALETA_KANONON - 1;
export const THESI_LOIPON = PALETA_KANONON;
export const ORIO_SYNTHIKON = 20;
/** Γκρι των «Λοιπών» (όπως το «ghost» του Appearance Profiler, χωρίς διαφάνεια· ίδιο σε φωτεινό και σκοτεινό θέμα). */
export const XROMA_LOIPON = '#a0a4a8';
/**
 * Παλέτα για αχρωματοψία: Okabe-Ito (2008) και Paul Tol «muted» (2021)· διακρίνονται με πρωτανωπία / δευτερανωπία.
 * Το υπόμνημα δεν βασίζεται μόνο στο χρώμα (WCAG 1.4.1): κάθε γραμμή έχει κείμενο και πλήθος.
 */
export const PALETA = Object.freeze(['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#56b4e9', '#d55e00', '#f0e442', '#882255',
  '#44aa99', '#999933', '#332288', '#aa4499', '#117733', '#ddcc77', '#661100']);
export const YPOLOIPA = Object.freeze(['kanena', 'gkri', 'krypse']);
export const ETIKETA_LOIPON = 'Λοιπά';
const XROMA = /^#[0-9a-f]{6}$/i;

/** Η ομάδα ιδιοτήτων του GLB (μέχρι να φτάσει το ΣΥΓ-Δ) και τα ονόματά της, ίδια με την κάρτα του στοιχείου. */
export const OMADA_MONTELOU = 'Μοντέλο';
export const PEDIA_MONTELOU = Object.freeze({ epipedo: 'Επίπεδο', yliko: 'Υλικό', orofos: 'Όροφος', kodikos: 'Κωδικός' });

/**
 * Έτοιμα σύνολα: χρώμα ανά τιμή μιας ιδιότητας. pigi 'glb' = από το μοντέλο τώρα· 'selida' = θέλει τα δεδομένα της σελίδας
 * (v3.kanones.prosthetes) με τις ίδιες ομάδες: «Ακίνητο.Κωδικός», «Ακίνητο.Κατάσταση πώλησης», «ΔΟΚΙΜΗ.Κατάσταση».
 */
export const ETOIMA = Object.freeze([
  { id: 'klasi', onoma: 'Κλάση IFC', diadromi: 'klasi', pigi: 'glb', onomata: 'klasi' },
  { id: 'orofos', onoma: 'Όροφος', diadromi: `${OMADA_MONTELOU}.${PEDIA_MONTELOU.orofos}`, pigi: 'glb', onomata: 'orofos' },
  { id: 'epipedo', onoma: 'Επίπεδο', diadromi: `${OMADA_MONTELOU}.${PEDIA_MONTELOU.epipedo}`, pigi: 'glb' },
  { id: 'yliko', onoma: 'Υλικό', diadromi: `${OMADA_MONTELOU}.${PEDIA_MONTELOU.yliko}`, pigi: 'glb' },
  { id: 'diamerisma', onoma: 'Διαμέρισμα', diadromi: 'Ακίνητο.Κωδικός', pigi: 'selida' },
  { id: 'polisi', onoma: 'Κατάσταση πώλησης', diadromi: 'Ακίνητο.Κατάσταση πώλησης', pigi: 'selida' },
  { id: 'dokimi', onoma: 'Κατάσταση ΔΟΚΙΜΗΣ', diadromi: 'ΔΟΚΙΜΗ.Κατάσταση', pigi: 'selida' },
].map(Object.freeze));

const keno = v => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
const prwto = v => (Array.isArray(v) ? v.find(x => !keno(x)) : v);

// ─── 1. Το στοιχείο των κανόνων ──────────────────────────────────────────────────────────────────────────────────────

/** Το στοιχείο του ΣΥΓ-Δ για ένα feature του GLB: μέσω GlobalId (και λίστα, #46), πρώτα στον ίδιο όροφο. */
function stoixeioSygD(dedomena, orofos, f) {
  if (!dedomena || !f) return null;
  const gids = gidLista(f.gid);
  if (!gids.length) return null;
  const d = dedomena instanceof Map ? dedomena.get(String(orofos)) : dedomena[orofos];
  for (const g of gids) if (d?.stoixeia?.[g]) return d.stoixeia[g];
  const oloi = dedomena instanceof Map ? [...dedomena.values()] : Object.values(dedomena);
  for (const g of gids) for (const x of oloi) if (x?.stoixeia?.[g]) return x.stoixeia[g];
  return null;
}

/**
 * Το στοιχείο σε σχήμα ΣΥΓ-Δ ({klasi, onoma, typos, psets, qtos, posotites}) για το tairiazeiKanonas.
 * @param f feature του GLB · orofos id ορόφου · onomaOrofou το όνομά του · dedomena Map(όροφος → δεδομένα ΣΥΓ-Δ) ή null
 * · prosthetes(f, orofos) → {ομάδα: {ιδιότητα: τιμή}} από τη σελίδα (π.χ. «Ακίνητο»), ή null
 */
export function stoixeioKanonon(f, { orofos = null, onomaOrofou = null, dedomena = null, prosthetes = null } = {}) {
  const s = { klasi: keno(f?.ifc) ? undefined : f.ifc, onoma: f?.n || f?.kod || undefined, typos: f?.typos || undefined, psets: {} };
  const m = {};
  if (!keno(f?.ly)) m[PEDIA_MONTELOU.epipedo] = f.ly;
  if (!keno(f?.mat)) m[PEDIA_MONTELOU.yliko] = f.mat;
  if (!keno(onomaOrofou ?? orofos)) m[PEDIA_MONTELOU.orofos] = String(onomaOrofou ?? orofos);
  if (!keno(f?.kod)) m[PEDIA_MONTELOU.kodikos] = f.kod;
  if (Object.keys(m).length) s.psets[OMADA_MONTELOU] = m;
  const ifc = stoixeioSygD(dedomena, orofos, f);
  if (ifc) {   // μία πηγή αλήθειας (Κ-099): το IFC υπερισχύει του GLB
    for (const p of ['klasi', 'onoma', 'typos']) if (!keno(ifc[p])) s[p] = ifc[p];
    Object.assign(s.psets, ifc.psets || {});
    if (ifc.qtos) s.qtos = ifc.qtos;
    if (ifc.posotites) s.posotites = ifc.posotites;
  }
  if (typeof prosthetes === 'function') {
    let x = null;
    try { x = prosthetes(f, orofos); } catch (e) { console.error(e); }
    for (const [omada, o] of Object.entries(x && typeof x === 'object' ? x : {})) {
      if (o && typeof o === 'object' && omada !== OMADA_MONTELOU) s.psets[omada] = { ...(s.psets[omada] || {}), ...o };
    }
  }
  return s;
}

// ─── 2. Σύνολα κανόνων ───────────────────────────────────────────────────────────────────────────────────────────────

/** Κανονικός κανόνας χρώματος ή null: χωρίς έγκυρη συνθήκη, ή χωρίς χρώμα και χωρίς απόκρυψη. */
export function egkyrosKanonasXromatos(k) {
  if (!k || typeof k !== 'object') return null;
  const synthikes = (Array.isArray(k.synthikes) ? k.synthikes : []).slice(0, ORIO_SYNTHIKON).map(egkyrosKanonas).filter(Boolean);
  const krypse = k.krypse === true, xroma = !krypse && XROMA.test(String(k.xroma ?? '')) ? String(k.xroma).toLowerCase() : null;
  if (!synthikes.length || (!krypse && !xroma)) return null;
  const etiketa = String(k.etiketa ?? '').trim().slice(0, 120) || synthikes.map(x => `${x.idiotita} ${x.timi}`.trim()).join(' · ');
  return { etiketa, synthikes, syndesmos: k.syndesmos === 'i' ? 'i' : 'kai', xroma, krypse };
}

/** Κανονικό σύνολο {onoma, kanones, ypoloipa} ή null (κανένας έγκυρος κανόνας). Πάνω από MEGISTOI_KANONES: κόβονται. */
export function egkyroSynolo(s) {
  if (!s || typeof s !== 'object') return null;
  const kanones = (Array.isArray(s.kanones) ? s.kanones : []).map(egkyrosKanonasXromatos).filter(Boolean).slice(0, MEGISTOI_KANONES);
  if (!kanones.length) return null;
  return { onoma: String(s.onoma ?? '').trim().slice(0, 80) || 'Χωρίς όνομα', kanones, ypoloipa: YPOLOIPA.includes(s.ypoloipa) ? s.ypoloipa : 'kanena' };
}

/** Ο πρώτος κανόνας του συνόλου που ταιριάζει στο στοιχείο (δείκτης), ή -1. */
export function kanonasStoixeiou(s, synolo) {
  const l = synolo?.kanones || [];
  for (let i = 0; i < l.length; i++) {
    const k = l[i];
    if (k.syndesmos === 'i' ? k.synthikes.some(x => tairiazeiKanonas(s, x)) : k.synthikes.every(x => tairiazeiKanonas(s, x))) return i;
  }
  return -1;
}

/** Τι γίνεται με το στοιχείο: {kanonas (δείκτης ή -1), thesi (0 = κανένα χρώμα, 1…16 στην παλέτα), krypse}. */
export function apotelesma(s, synolo) {
  const i = kanonasStoixeiou(s, synolo);
  if (i >= 0) { const k = synolo.kanones[i]; return { kanonas: i, thesi: k.krypse ? 0 : i + 1, krypse: k.krypse }; }
  const y = synolo?.ypoloipa;
  return { kanonas: -1, thesi: y === 'gkri' ? THESI_LOIPON : 0, krypse: y === 'krypse' };
}

/** Τα χρώματα της παλέτας του shader για το σύνολο: θέση i+1 = κανόνας i, θέση 16 = «Λοιπά». */
export function paletaSynolou(synolo) {
  const p = Array.from({ length: PALETA_KANONON }, () => XROMA_LOIPON);
  (synolo?.kanones || []).forEach((k, i) => { if (k.xroma) p[i] = k.xroma; });
  p[THESI_LOIPON - 1] = XROMA_LOIPON;
  return p;
}

/** Πόσα στοιχεία ανά κανόνα: {ana: [n ανά κανόνα], loipa: n}. */
export function aksiologisi(stoixeia, synolo) {
  const ana = (synolo?.kanones || []).map(() => 0);
  let loipa = 0;
  for (const s of stoixeia) { const i = kanonasStoixeiou(s, synolo); if (i >= 0) ana[i]++; else loipa++; }
  return { ana, loipa };
}

/** Οι γραμμές του υπομνήματος: [{thesi, etiketa, xroma, krypse, plithos}], και τελευταία τα «Λοιπά» (thesi -1). */
export function ypomnima(synolo, { ana = [], loipa = 0 } = {}) {
  if (!synolo) return [];
  const g = synolo.kanones.map((k, i) => ({ thesi: i, etiketa: k.etiketa, xroma: k.xroma, krypse: k.krypse, plithos: ana[i] || 0 }));
  g.push({ thesi: -1, etiketa: ETIKETA_LOIPON, xroma: synolo.ypoloipa === 'gkri' ? XROMA_LOIPON : null, krypse: synolo.ypoloipa === 'krypse', plithos: loipa });
  return g;
}

/**
 * Σύνολο «ένα χρώμα ανά τιμή» μιας ιδιότητας (Appearance Profiler «by property»): οι τιμές κατά πλήθος (ισοπαλία: αλφαβητικά),
 * οι πρώτες MEGISTOI_KANONES με χρώμα, οι υπόλοιπες στα «Λοιπά» (γκρι). Λίστα τιμών (π.χ. πολλές κλάσεις, #46): μετρά η πρώτη.
 * xromata = {τιμή: '#rrggbb'} από τη σελίδα (π.χ. τα χρώματα του πίνακα πωλήσεων)· αλλιώς η PALETA.
 */
export function synoloKataTimi(stoixeia, diadromi, { onoma = diadromi, xromata = null, metafrasi = null, seira = null } = {}) {
  const m = new Map();
  for (const s of stoixeia) {
    const v = prwto(timiDiadromis(s, diadromi));
    if (keno(v)) continue;
    const kl = typeof v === 'object' ? morfiTimis(v) : String(v);
    const x = m.get(kl) || { timi: typeof v === 'object' ? kl : v, plithos: 0 };
    x.plithos++; m.set(kl, x);
  }
  const times = [...m.values()].sort((a, b) => (seira ? seira(a.timi, b.timi) : 0) || b.plithos - a.plithos || String(a.timi).localeCompare(String(b.timi), 'el', { numeric: true }));
  const xr = new Map(Object.entries(xromata && typeof xromata === 'object' ? xromata : {}).map(([k, v]) => [kanonikopoiisi(k), v]));
  const kanones = times.slice(0, MEGISTOI_KANONES).map((t, i) => {
    const dosmeno = xr.get(kanonikopoiisi(t.timi));
    return { etiketa: typeof t.timi === 'boolean' ? (t.timi ? 'Ναι' : 'Όχι') : (metafrasi ? String(metafrasi(t.timi)) : String(t.timi)), synthikes: [{ idiotita: diadromi, telestis: 'isa', timi: typeof t.timi === 'boolean' ? String(t.timi) : t.timi }], xroma: XROMA.test(String(dosmeno ?? '')) ? dosmeno : PALETA[i % PALETA.length] };
  });
  return egkyroSynolo({ onoma, kanones, ypoloipa: times.length > MEGISTOI_KANONES ? 'gkri' : 'kanena' });
}

// ─── 3. URL και αποθηκευμένα σύνολα ──────────────────────────────────────────────────────────────────────────────────

export const ORIO_KEIMENOU = 6000;
/** Το σύνολο ως κείμενο για το URL (JSON με encodeURIComponent)· null αν είναι άκυρο ή πολύ μεγάλο. */
export function synoloSeKeimeno(synolo) {
  const s = egkyroSynolo(synolo);
  if (!s) return null;
  const t = encodeURIComponent(JSON.stringify({ o: s.onoma, y: s.ypoloipa, k: s.kanones.map(k => ({ e: k.etiketa, s: k.synthikes.map(x => [x.idiotita, x.telestis, x.timi]), ...(k.syndesmos === 'i' ? { i: 1 } : {}), ...(k.krypse ? { h: 1 } : { x: k.xroma }) })) }));
  return t.length <= ORIO_KEIMENOU ? t : null;
}
/** Από το κείμενο του URL στο σύνολο, ή null (άκυρο, πολύ μεγάλο, χαλασμένο). */
export function synoloApoKeimeno(t) {
  if (typeof t !== 'string' || !t || t.length > ORIO_KEIMENOU) return null;
  try {
    const j = JSON.parse(decodeURIComponent(t));
    return egkyroSynolo({ onoma: j?.o, ypoloipa: j?.y, kanones: (Array.isArray(j?.k) ? j.k : []).map(k => ({ etiketa: k?.e, synthikes: (Array.isArray(k?.s) ? k.s : []).map(x => (Array.isArray(x) ? { idiotita: x[0], telestis: x[1], timi: x[2] } : null)), syndesmos: k?.i ? 'i' : 'kai', krypse: k?.h === 1, xroma: k?.x })) });
  } catch { return null; }
}

export const KLEIDI_SYNOLON = 'v3-synola-kanonon';
export const ORIO_SYNOLON = 50;
const idio = (a, b) => kanonikopoiisi(a).trim() === kanonikopoiisi(b).trim();

function diavaseSynola(apothiki) {
  try {
    const l = JSON.parse(apothiki?.getItem?.(KLEIDI_SYNOLON) ?? '[]');
    return Array.isArray(l) ? l.map(egkyroSynolo).filter(Boolean).slice(0, ORIO_SYNOLON) : [];
  } catch { return []; }
}

/**
 * Τα αποθηκευμένα σύνολα κανόνων, με ακροατές (όπως το neesEpiloges του idiotites_ifc.js). apothiki = {getItem, setItem}
 * (localStorage από τη σελίδα) ή null = μόνο στη μνήμη. Ίδιο όνομα (χωρίς τόνους / κεφαλαία) = αντικατάσταση.
 */
export function neaSynola({ apothiki: arxiki = null } = {}) {
  let apothiki = arxiki, l = diavaseSynola(apothiki);
  const akroates = new Set();
  const antigrafo = s => structuredClone(s);
  const allaxe = neo => {
    l = neo;
    try { apothiki?.setItem?.(KLEIDI_SYNOLON, JSON.stringify(l)); } catch { /* γεμάτη ή απαγορευμένη αποθήκη: μένει στη μνήμη */ }
    for (const a of [...akroates]) { try { a(api.lista()); } catch (e) { console.error(e); } }
  };
  const api = {
    lista: () => l.map(antigrafo),
    pare: onoma => { const s = l.find(x => idio(x.onoma, onoma)); return s ? antigrafo(s) : null; },
    apothikefse(s) {
      const k = egkyroSynolo(s);
      if (!k) return null;
      const allo = l.filter(x => !idio(x.onoma, k.onoma));
      if (allo.length >= ORIO_SYNOLON) return null;
      allaxe([...allo, k].sort((a, b) => a.onoma.localeCompare(b.onoma, 'el')));
      return api.pare(k.onoma);
    },
    diagrafi(onoma) { const n = l.filter(x => !idio(x.onoma, onoma)); if (n.length === l.length) return false; allaxe(n); return true; },
    syndeseApothiki(a) { apothiki = a ?? null; allaxe(diavaseSynola(apothiki)); },
    on(fn) { akroates.add(fn); return () => akroates.delete(fn); },
  };
  return api;
}

// ─── 4. Ο ελεγκτής πάνω στο 3D ───────────────────────────────────────────────────────────────────────────────────────

/**
 * Χρωματισμός κατά κανόνα πάνω στον πυρήνα (pyrinas.js): ctx.FL, ctx.flo, ctx.oratoi, ctx.oratotita, ctx.anaFortosi, ctx.ev, ctx.seiraOrofon (προαιρετικό: σύγκριση ορόφων κατά στάθμη, onomata_ifc.sygkrisiOrofon(index)).
 * Γεγονός «kanones» → {synolo, ypomnima} σε κάθε αλλαγή (και όταν αλλάζουν οι όροφοι που φαίνονται: τα πλήθη μετρούν μόνο εκεί).
 */
export function kanonesXromatos(ctx) {
  let synolo = null, dedomena = null, prosthetes = null;
  const kryfaMou = new Map();          // όροφος → Set(id): όσα έκρυψε ο κανόνας (και ήταν ορατά πριν)
  const cache = new WeakMap();         // rec → [στοιχεία κανόνων]· άδειασμα όταν αλλάζουν δεδομένα / πρόσθετα
  let ekdosi = 0;
  const apotelesmata = new WeakMap();  // rec → [{kanonas, thesi, krypse}]

  function stoixeia(r) {
    const c = cache.get(r);
    if (c && c.ekdosi === ekdosi) return c.l;
    const fo = ctx.flo?.(r.id), onomaOrofou = (typeof fo === 'string' ? fo : fo?.onoma) || r.id;   // ο πυρήνας δίνει {id, onoma, …}
    const l = (r.feats || []).map(f => stoixeioKanonon(f, { orofos: r.id, onomaOrofou, dedomena, prosthetes }));
    cache.set(r, { ekdosi, l });
    return l;
  }
  const fortomenoi = () => [...ctx.FL.values()].filter(r => r.kat && r.feats);

  /** Βάφει έναν όροφο· → τα στοιχεία που πρέπει να κρυφτούν [{orofos, id}]. */
  function vapse(r) {
    const pal = r.kat.uniforms.uPaleta?.value, xr = paletaSynolou(synolo), ap = [];
    if (pal) pal.forEach((c, i) => c.set(xr[i]));
    const kryfa = [];
    stoixeia(r).forEach((s, i) => {
      const a = synolo ? apotelesma(s, synolo) : { kanonas: -1, thesi: 0, krypse: false };
      ap.push(a);
      r.kat.valeXroma(i, a.thesi);
      if (a.krypse) kryfa.push({ orofos: r.id, id: i });
    });
    apotelesmata.set(r, ap);
    return kryfa;
  }

  /** Κρύβει όσα θέλει ο κανόνας και ξαναδείχνει όσα είχε κρύψει ο ίδιος και δεν τα θέλει πια κρυφά. */
  function oratotita(nea, orofoi = null) {
    const thelo = new Set(nea.map(k => `${k.orofos}#${k.id}`)), deixe = [], krypse = [];
    for (const [orofos, ids] of kryfaMou) {
      if (orofoi && !orofoi.has(orofos)) continue;
      for (const id of ids) if (!thelo.has(`${orofos}#${id}`)) { deixe.push({ orofos, id }); ids.delete(id); }
    }
    for (const k of nea) {
      const r = ctx.FL.get(k.orofos);
      if (!r?.kat || r.kat.get(k.id, KANALI.kryfo)) continue;   // ήδη κρυφό (από τον χρήστη): δεν το παίρνει ο κανόνας
      krypse.push(k);
      if (!kryfaMou.has(k.orofos)) kryfaMou.set(k.orofos, new Set());
      kryfaMou.get(k.orofos).add(k.id);
    }
    if (deixe.length) ctx.oratotita?.vale(deixe, true);
    if (krypse.length) ctx.oratotita?.vale(krypse, false);
  }

  function metrisi() {
    const oratoi = new Set(ctx.oratoi?.() ?? [...ctx.FL.keys()]), ana = (synolo?.kanones || []).map(() => 0);
    let loipa = 0;
    for (const r of fortomenoi()) {
      if (!oratoi.has(r.id)) continue;
      for (const a of apotelesmata.get(r) || []) { if (a.kanonas >= 0) ana[a.kanonas]++; else loipa++; }
    }
    return { ana, loipa };
  }
  const grammes = () => ypomnima(synolo, metrisi());
  const pes = () => ctx.ev?.emit('kanones', { synolo: synolo && structuredClone(synolo), ypomnima: grammes() });

  function efarmogi() {
    const kryfa = [];
    for (const r of fortomenoi()) kryfa.push(...vapse(r));
    oratotita(kryfa);
    ctx.zitaSxediasi?.();
    pes();
  }

  const fortosi = r => {
    if (!r?.kat) return;
    kryfaMou.delete(r.id);   // νέος όροφος = νέα κατάσταση· όσα έκρυβε ο κανόνας στον παλιό δεν υπάρχουν πια
    const kryfa = vapse(r);
    if (synolo) { oratotita(kryfa, new Set([r.id])); pes(); }
  };
  ctx.anaFortosi?.push(fortosi);
  const offOrofoi = ctx.ev?.on?.('orofoi', () => { if (synolo) pes(); });

  const etoimaStoixeia = () => fortomenoi().flatMap(r => stoixeia(r));

  const api = {
    /** Εφαρμόζει σύνολο κανόνων· → το κανονικό σύνολο, ή null αν ήταν άκυρο (τότε δεν αλλάζει τίποτα). */
    vale(s) {
      const k = egkyroSynolo(s);
      if (!k) return null;
      synolo = k; efarmogi();
      return structuredClone(k);
    },
    /** Κανένας κανόνας: φεύγουν τα χρώματα, ξαναφαίνονται όσα έκρυψε ο κανόνας. */
    katharise() { synolo = null; efarmogi(); },
    synolo: () => (synolo ? structuredClone(synolo) : null),
    ypomnima: grammes,
    /** Έτοιμο σύνολο από τα φορτωμένα στοιχεία (ETOIMA.id)· xromata = {τιμή: χρώμα} από τη σελίδα. → το σύνολο ή null. */
    etoimo(id, { xromata = null } = {}) {
      const e = ETOIMA.find(x => x.id === id);
      if (!e) return null;
      // ΙΔΙΟΤ-ΟΝΟΜΑΤΑ-01 (#400): ελληνικά ονόματα κλάσεων· όροφοι κατά στάθμη (ctx.seiraOrofon = (α, β) → σύγκριση, από το index)
      const ex = e.onomata === 'klasi' ? { metafrasi: onomaKlasis } : e.onomata === 'orofos' && typeof ctx.seiraOrofon === 'function' ? { seira: ctx.seiraOrofon } : {};
      return api.vale(synoloKataTimi(etoimaStoixeia(), e.diadromi, { onoma: e.onoma, xromata, ...ex }));
    },
    /** Οι ιδιότητες που υπάρχουν στα φορτωμένα στοιχεία, για τη λίστα «ιδιότητα» (ίδια μορφή με του idiotites_ifc.js). */
    diathesimes() {
      return diathesimesIdiotites(new Map(fortomenoi().map(r => [r.id, { stoixeia: Object.fromEntries(stoixeia(r).map((s, i) => [String(i), s])) }])));
    },
    /** Τα στοιχεία ενός κανόνα (θέση στο υπόμνημα· -1 = «Λοιπά») στους ορόφους που φαίνονται: [{orofos, id}] για το v3.epilogi.polla. */
    stoixeiaKanona(thesi) {
      const oratoi = new Set(ctx.oratoi?.() ?? [...ctx.FL.keys()]), l = [];
      for (const r of fortomenoi()) if (oratoi.has(r.id)) (apotelesmata.get(r) || []).forEach((a, id) => { if (a.kanonas === thesi) l.push({ orofos: r.id, id }); });
      return l;
    },
    /** Τα δεδομένα ΣΥΓ-Δ (Map όροφος → δεδομένα, όπως στο idiotites_ifc.js) ή null. */
    dedomena(d) { dedomena = d ?? null; ekdosi++; if (synolo) efarmogi(); },
    /** Τα δεδομένα της σελίδας: fn(feature, orofos) → {ομάδα: {ιδιότητα: τιμή}} ή null. */
    prosthetes(fn) { prosthetes = typeof fn === 'function' ? fn : null; ekdosi++; if (synolo) efarmogi(); },
    /** Σειρά ορόφων στο έτοιμο «Όροφος»: (α, β) → σύγκριση (onomata_ifc.sygkrisiOrofon(index) της σελίδας) ή null. */
    seiraOrofon(fn) { ctx.seiraOrofon = typeof fn === 'function' ? fn : null; },   // ισχύει από το επόμενο etoimo('orofos')
  };

  return {
    api,
    katastrofi() {
      const j = ctx.anaFortosi?.indexOf(fortosi) ?? -1; if (j >= 0) ctx.anaFortosi.splice(j, 1);
      offOrofoi?.();
    },
  };
}
