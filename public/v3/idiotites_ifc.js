// ΣΥΓ-03 (#357, «ΣΥΓ-3D — ✅ ΕΓΚΡΙΘΗΚΕ»): ιδιότητες IFC στο 3D, όπως Autodesk Viewer Properties · Navisworks Find Items /
// Search Sets · BIMcollab Smart Views. Τρία μέρη, όλα καθαρή λογική πάνω στη μορφή του ΣΥΓ-Δ (pagonis-bim #53:
// `dedomena_3d_<όροφος>.json`, σχήμα dedomena_3d_orofos.schema.json, ekdosi_sxhmatos 1):
//   1. πίνακας ιδιοτήτων: ΟΛΑ τα Pset / Qto του στοιχείου, ανά ομάδα (pinakasIdiotiton, idiotitesEpipedes)·
//   2. αναζήτηση κατά ιδιότητα: κανόνες «ιδιότητα · τελεστής · τιμή», ΚΑΙ / Ή (anazitisi) → [{orofos, gid}] → στοιχεία
//      του 3D (stoixeiaApoGid) για το v3.epilogi.polla και το δέντρο·
//   3. αποθηκευμένες επιλογές: «αναζήτηση» (δυναμική, ξανατρέχει, Navisworks Search Set) ή «σταθερή» (λίστα GlobalId,
//      Navisworks Selection Set = BCF 3.0 Components/Selection). Η αποθήκη τη δίνει η σελίδα (localStorage σήμερα).
// Κ-099: η μόνη πηγή είναι το IFC μέσω του ΣΥΓ-Δ· τίποτα δεν συμπληρώνεται με το χέρι. Χωρίς DOM, χωρίς πλήκτρα (δεν
// συγκρούεται με ΣΥΓ-01 / ΣΥΓ-04), χωρίς καθολικά της σελίδας (ΟΡΟΣ του v3).
import { gidLista } from './logiki.js';

export const EKDOSI_SXHMATOS = 1;
const GID = /^[0-9A-Za-z_$]{22}$/;
const SHA = /^[0-9a-f]{64}$/;

// ─── 0. Δεδομένα ενός ορόφου ────────────────────────────────────────────────────────────────────────────────────────

/**
 * Ελάχιστος έλεγχος του JSON ενός ορόφου (το πλήρες σχήμα το επιβάλλει ήδη η εξαγωγή): ίδια έκδοση σχήματος, ίδιο IFC
 * με το index (md5) και, αν δοθεί, ίδιο sha256 με αυτό του index για τον όροφο. → {ok: true} ή {ok: false, sfalma}.
 * @param d το JSON του ορόφου · @param index το dedomena_3d_index.json (ή null) · @param sha το sha256 του κειμένου (ή null)
 */
export function elegxosOrofou(d, index = null, sha = null) {
  if (!d || typeof d !== 'object') return { ok: false, sfalma: 'όχι αντικείμενο' };
  if (d.ekdosi_sxhmatos !== EKDOSI_SXHMATOS) return { ok: false, sfalma: `έκδοση σχήματος ${d.ekdosi_sxhmatos} (αναμένεται ${EKDOSI_SXHMATOS})` };
  if (!d.stoixeia || typeof d.stoixeia !== 'object' || Array.isArray(d.stoixeia)) return { ok: false, sfalma: 'λείπουν τα stoixeia' };
  const id = String(d.orofos?.id ?? '');
  if (!id) return { ok: false, sfalma: 'λείπει ο όροφος' };
  if (index) {
    if (index.pigi_ifc?.md5 && d.pigi_ifc_md5 !== index.pigi_ifc.md5) return { ok: false, sfalma: `ο όροφος ${id} είναι από άλλο IFC (md5)` };
    const o = (index.orofoi || []).find(x => String(x?.id) === id);
    if (!o) return { ok: false, sfalma: `ο όροφος ${id} δεν είναι στο index` };
    if (sha != null && (!SHA.test(String(sha)) || o.sha256 !== sha)) return { ok: false, sfalma: `ο όροφος ${id}: το αρχείο δεν ταιριάζει με το αποτύπωμά του (sha256)` };
  }
  return { ok: true };
}

/** Τα δεδομένα των ορόφων ως λίστα [{orofos, d}] από Map ή αντικείμενο {όροφος: d} ή λίστα από d. */
function orofoiApo(dedomena) {
  if (!dedomena) return [];
  if (dedomena instanceof Map) return [...dedomena].map(([orofos, d]) => ({ orofos: String(orofos), d }));
  if (Array.isArray(dedomena)) return dedomena.filter(Boolean).map(d => ({ orofos: String(d.orofos?.id ?? ''), d }));
  return Object.entries(dedomena).map(([orofos, d]) => ({ orofos, d }));
}

/** Το στοιχείο με αυτό το GlobalId σε όποιον όροφο είναι → {orofos, gid, stoixeio} ή null. */
export function vresStoixeio(dedomena, gid) {
  if (!GID.test(String(gid ?? ''))) return null;
  for (const { orofos, d } of orofoiApo(dedomena)) {
    const s = d?.stoixeia?.[gid];
    if (s) return { orofos, gid, stoixeio: s };
  }
  return null;
}

// ─── 1. Πίνακας ιδιοτήτων ───────────────────────────────────────────────────────────────────────────────────────────

/** Τα βασικά πεδία του στοιχείου (IFC attributes), πρώτη ομάδα του πίνακα, με τη σειρά τους. */
export const VASIKA_IFC = Object.freeze([['klasi', 'Κλάση IFC'], ['onoma', 'Όνομα'], ['typos', 'Τύπος']]);
const MONADES = Object.freeze({ m: 'm', m2: 'm²', m3: 'm³', kg: 'kg', count: 'τεμ.', s: 's', '': '' });

const fmtArithmou = n => (Number.isInteger(n) ? String(n) : String(Math.round(n * 1e4) / 1e4)).replace('.', ',').replace('-', '−');

/** Κείμενο μιας τιμής του IFC: λογική → Ναι / Όχι, αριθμός με κόμμα (έως 4 δεκαδικά), λίστα → «α, β», null → «—». */
export function morfiTimis(v) {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Ναι' : 'Όχι';
  if (typeof v === 'number') return Number.isFinite(v) ? fmtArithmou(v) : String(v);
  if (Array.isArray(v)) return v.length ? v.map(morfiTimis).join(', ') : '—';
  if (typeof v === 'object') {
    if ('timi' in v && 'monada' in v) return `${morfiTimis(v.timi)}${MONADES[v.monada] ? ` ${MONADES[v.monada]}` : ''}`;
    try { return JSON.stringify(v); } catch { return String(v); }
  }
  return String(v);
}

const katASCII = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const grammes = (omada, timesObj) => Object.keys(timesObj || {}).sort(katASCII)
  .map(onoma => ({ kleidi: `${omada}.${onoma}`, onoma, timi: timesObj[onoma], keimeno: morfiTimis(timesObj[onoma]) }));

/**
 * Ο πίνακας ιδιοτήτων ενός στοιχείου του ΣΥΓ-Δ: «Βασικά» (κλάση, όνομα, τύπος, ταξινόμηση), μετά κάθε Pset (αλφαβητικά),
 * μετά κάθε Qto, μετά οι υπολογισμένες ποσότητες (posotites) με τη μονάδα τους. Μόνο η πρώτη ομάδα ανοιχτή.
 * → [{onoma, eidos: 'vasika'|'pset'|'qto'|'posotites', anoixti, grammes: [{kleidi, onoma, timi, keimeno}]}]
 */
export function pinakasIdiotiton(s) {
  if (!s || typeof s !== 'object') return [];
  const vasika = VASIKA_IFC.filter(([p]) => s[p] != null && s[p] !== '')
    .map(([p, onoma]) => ({ kleidi: p, onoma, timi: s[p], keimeno: morfiTimis(s[p]) }));
  (Array.isArray(s.taxinomisi) ? s.taxinomisi : []).forEach((t, i) => {
    const k = [t?.kodikos, t?.titlos].filter(Boolean).join(' · ');
    if (k) vasika.push({ kleidi: `taxinomisi.${i}`, onoma: `Ταξινόμηση${t.systima ? ` (${t.systima})` : ''}`, timi: k, keimeno: k });
  });
  const ap = [];
  if (vasika.length) ap.push({ onoma: 'Βασικά', eidos: 'vasika', grammes: vasika });
  for (const [eidos, pedio] of [['pset', 'psets'], ['qto', 'qtos'], ['posotites', 'posotites']]) {
    for (const omada of Object.keys(s[pedio] || {}).sort(katASCII)) {
      const g = grammes(omada, s[pedio][omada]);
      if (g.length) ap.push({ onoma: omada, eidos, grammes: g });
    }
  }
  return ap.map((o, i) => ({ ...o, anoixti: i === 0 }));
}

/**
 * Ο ίδιος πίνακας ως επίπεδες ιδιότητες [[«Pset_WallCommon.IsExternal», κείμενο], …]: ταιριάζει με το διαταξη.omadesIdiotiton
 * (ομάδα = πρόθεμα πριν την τελεία) και το διαταξη.tairiazei (φίλτρο του πάνελ «Ιδιότητες»). Τα βασικά με το ελληνικό όνομα.
 */
export function idiotitesEpipedes(s) {
  return pinakasIdiotiton(s).flatMap(o => o.grammes.map(g => [o.eidos === 'vasika' ? g.onoma : g.kleidi, g.keimeno]));
}

// ─── 2. Αναζήτηση κατά ιδιότητα ─────────────────────────────────────────────────────────────────────────────────────

/** Οι τελεστές της αναζήτησης (Navisworks Find Items: =, ≠, περιέχει, <, >, «ορίστηκε» / «δεν ορίστηκε»). */
export const TELESTES = Object.freeze([
  Object.freeze({ id: 'isa', etiketa: '=' }),
  Object.freeze({ id: 'diaforo', etiketa: '≠' }),
  Object.freeze({ id: 'periexei', etiketa: 'περιέχει' }),
  Object.freeze({ id: 'den_periexei', etiketa: 'δεν περιέχει' }),
  Object.freeze({ id: 'megalytero', etiketa: '>' }),
  Object.freeze({ id: 'megalytero_isa', etiketa: '≥' }),
  Object.freeze({ id: 'mikrotero', etiketa: '<' }),
  Object.freeze({ id: 'mikrotero_isa', etiketa: '≤' }),
  Object.freeze({ id: 'yparxei', etiketa: 'υπάρχει' }),
  Object.freeze({ id: 'den_yparxei', etiketa: 'δεν υπάρχει' }),
]);
const ID_TELESTON = TELESTES.map(t => t.id);
const XORIS_TIMI = new Set(['yparxei', 'den_yparxei']);
const ARITHMITIKOI = new Set(['megalytero', 'megalytero_isa', 'mikrotero', 'mikrotero_isa']);

/**
 * Η τιμή μιας ιδιότητας του στοιχείου από τη διαδρομή της: «klasi» / «onoma» / «typos» (βασικά), ή «<ομάδα>.<ιδιότητα>»
 * σε psets, qtos ή posotites (στις posotites η αριθμητική τιμή). Η ομάδα είναι ως την ΠΡΩΤΗ τελεία. Λείπει → undefined.
 */
export function timiDiadromis(s, diadromi) {
  if (!s || typeof diadromi !== 'string' || !diadromi) return undefined;
  if (VASIKA_IFC.some(([p]) => p === diadromi)) return s[diadromi] ?? undefined;
  const i = diadromi.indexOf('.');
  if (i <= 0 || i === diadromi.length - 1) return undefined;
  const omada = diadromi.slice(0, i), onoma = diadromi.slice(i + 1);
  for (const pedio of ['psets', 'qtos', 'posotites']) {
    const o = s[pedio]?.[omada];
    if (o && Object.hasOwn(o, onoma)) { const v = o[onoma]; return pedio === 'posotites' && v && typeof v === 'object' ? v.timi : v; }
  }
  return undefined;
}

/** Για σύγκριση κειμένου: πεζά, χωρίς τόνους, τελικό σίγμα = σ (όπως το φίλτρο του πάνελ). */
const kan = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').trim();
/** Αριθμός από κείμενο του χρήστη («1,20» = 1.2) ή null. */
export function arithmos(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = String(v ?? '').trim().replace(/\s/g, '').replace('−', '-').replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
/** Λογική από κείμενο («ναι» / «true» / «1» …) ή null. */
const logiki = v => { const k = kan(v); return ['ναι', 'true', '1', 'αληθεσ'].includes(k) ? true : ['οχι', 'false', '0', 'ψευδεσ'].includes(k) ? false : null; };

/** Ίδια τιμή: λογική με λογική, αριθμός με αριθμό (ανοχή 1e-9), αλλιώς κείμενο χωρίς τόνους / κεφαλαία· λίστα = κάποιο μέλος. */
function isa(v, q) {
  if (Array.isArray(v)) return v.some(x => isa(x, q));
  if (typeof v === 'boolean') return logiki(q) === v;
  if (typeof v === 'number') { const n = arithmos(q); return n !== null && Math.abs(v - n) <= 1e-9 * Math.max(1, Math.abs(n)); }
  return kan(v === null || v === undefined ? '' : typeof v === 'object' ? morfiTimis(v) : v) === kan(q);
}

/** Κανονικός κανόνας {idiotita, telestis, timi} ή null (άκυρος: χωρίς ιδιότητα, άγνωστος τελεστής, αριθμητικός χωρίς αριθμό). */
export function egkyrosKanonas(k) {
  const idiotita = String(k?.idiotita ?? '').trim(), telestis = String(k?.telestis ?? '');
  if (!idiotita || idiotita.length > 200 || !ID_TELESTON.includes(telestis)) return null;
  if (XORIS_TIMI.has(telestis)) return { idiotita, telestis, timi: '' };
  const timi = typeof k.timi === 'number' ? k.timi : String(k?.timi ?? '').trim();
  if (ARITHMITIKOI.has(telestis) && arithmos(timi) === null) return null;
  return { idiotita, telestis, timi };
}

/** Το στοιχείο περνά τον κανόνα. Ιδιότητα που λείπει: περνά μόνο το «δεν υπάρχει» (και το «≠», όπως το Navisworks). */
export function tairiazeiKanonas(s, kanonas) {
  const k = egkyrosKanonas(kanonas);
  if (!k || !s) return false;
  const v = timiDiadromis(s, k.idiotita), yparxei = v !== undefined && v !== null && v !== '';
  switch (k.telestis) {
    case 'yparxei': return yparxei;
    case 'den_yparxei': return !yparxei;
    case 'isa': return yparxei && isa(v, k.timi);
    case 'diaforo': return !yparxei || !isa(v, k.timi);
    case 'periexei': return yparxei && kan(morfiTimis(v)).includes(kan(k.timi));
    case 'den_periexei': return !yparxei || !kan(morfiTimis(v)).includes(kan(k.timi));
    default: {
      const a = typeof v === 'number' ? v : typeof v === 'string' ? arithmos(v) : null, b = arithmos(k.timi);
      if (a === null || b === null) return false;
      return k.telestis === 'megalytero' ? a > b : k.telestis === 'megalytero_isa' ? a >= b : k.telestis === 'mikrotero' ? a < b : a <= b;
    }
  }
}

/**
 * Αναζήτηση σε όλους τους ορόφους που δόθηκαν: κανόνες με ΚΑΙ (syndesmos 'kai', προεπιλογή) ή Ή ('i'). Κανένας έγκυρος
 * κανόνας → κανένα αποτέλεσμα (ποτέ «όλα» κατά λάθος). orofoi = λίστα ορόφων για περιορισμό (προαιρετικά).
 * → [{orofos, gid}] με σειρά ορόφου και GlobalId (σταθερή).
 */
export function anazitisi(dedomena, { kanones = [], syndesmos = 'kai', orofoi = null } = {}) {
  const k = (kanones || []).map(egkyrosKanonas).filter(Boolean);
  if (!k.length) return [];
  const periorismos = Array.isArray(orofoi) && orofoi.length ? new Set(orofoi.map(String)) : null;
  const ap = [];
  for (const { orofos, d } of orofoiApo(dedomena)) {
    if (periorismos && !periorismos.has(orofos)) continue;
    for (const gid of Object.keys(d?.stoixeia || {}).sort(katASCII)) {
      const s = d.stoixeia[gid];
      const ok = syndesmos === 'i' ? k.some(x => tairiazeiKanonas(s, x)) : k.every(x => tairiazeiKanonas(s, x));
      if (ok) ap.push({ orofos, gid });
    }
  }
  return ap;
}

/**
 * Οι ιδιότητες που υπάρχουν στα δεδομένα, για τη λίστα «ιδιότητα» της αναζήτησης: [{diadromi, omada, onoma, eidos, plithos}]
 * με eidos 'arithmos' | 'logiki' | 'keimeno' (ο τύπος των περισσότερων τιμών). Βασικά πρώτα, μετά αλφαβητικά.
 */
export function diathesimesIdiotites(dedomena) {
  const m = new Map();
  const vale = (diadromi, omada, onoma, v) => {
    const x = m.get(diadromi) || { diadromi, omada, onoma, plithos: 0, typoi: { arithmos: 0, logiki: 0, keimeno: 0 } };
    x.plithos++;
    x.typoi[typeof v === 'number' ? 'arithmos' : typeof v === 'boolean' ? 'logiki' : 'keimeno']++;
    m.set(diadromi, x);
  };
  for (const { d } of orofoiApo(dedomena)) {
    for (const s of Object.values(d?.stoixeia || {})) {
      for (const [p, onoma] of VASIKA_IFC) if (s?.[p] != null && s[p] !== '') vale(p, 'Βασικά', onoma, s[p]);
      for (const pedio of ['psets', 'qtos', 'posotites']) {
        for (const [omada, o] of Object.entries(s?.[pedio] || {})) {
          for (const [onoma, v] of Object.entries(o || {})) vale(`${omada}.${onoma}`, omada, onoma, pedio === 'posotites' && v && typeof v === 'object' ? v.timi : v);
        }
      }
    }
  }
  const vasiko = x => VASIKA_IFC.findIndex(([p]) => p === x.diadromi);
  return [...m.values()].sort((a, b) => {
    const va = vasiko(a), vb = vasiko(b);
    if (va >= 0 || vb >= 0) return va < 0 ? 1 : vb < 0 ? -1 : va - vb;
    return katASCII(a.diadromi, b.diadromi);
  }).map(({ typoi, ...x }) => ({ ...x, eidos: Object.entries(typoi).sort((a, b) => b[1] - a[1])[0][0] }));
}

/**
 * Από τα αποτελέσματα (GlobalId) στα στοιχεία του 3D: [{orofos, id}] για το v3.epilogi.polla και το δέντρο. Ένα στοιχείο
 * της προβολής μπορεί να έχει gid = λίστα (#46): επιλέγεται αν ΕΝΑ από τα GlobalId του είναι στα αποτελέσματα.
 * @param featsOrofou (orofos) → τα features του GLB του ορόφου (v3.stoixeia) · @param apotelesmata [{orofos, gid}] ή [gid]
 * @param oloiOrofoi οι όροφοι όπου ψάχνεται GlobalId χωρίς όροφο (π.χ. σταθερή επιλογή με στοιχείο που δεν βρέθηκε)
 * → {stoixeia: [{orofos, id}], xoris3d: [gid]} (xoris3d = GlobalId χωρίς στοιχείο στους ορόφους που δόθηκαν)
 */
export function stoixeiaApoGid(featsOrofou, apotelesmata, oloiOrofoi = []) {
  const ana = new Map();
  for (const a of apotelesmata || []) {
    const gid = typeof a === 'string' ? a : a?.gid, orofos = typeof a === 'string' ? null : (a?.orofos == null ? null : String(a.orofos));
    if (!GID.test(String(gid ?? ''))) continue;
    if (!ana.has(orofos)) ana.set(orofos, new Set());
    ana.get(orofos).add(gid);
  }
  const stoixeia = [], vrethikan = new Set(), oloi = new Set(), eida = new Set();
  const psakse = (o, gids) => (featsOrofou?.(o) || []).forEach((f, id) => {
    const tou = gidLista(f?.gid).filter(g => gids.has(g));
    if (!tou.length) return;
    tou.forEach(g => vrethikan.add(g));
    const k = `${o}|${id}`;
    if (!eida.has(k)) { eida.add(k); stoixeia.push({ orofos: o, id }); }
  });
  for (const [orofos, gids] of ana) {
    gids.forEach(g => oloi.add(g));
    if (orofos !== null) psakse(orofos, gids);
    else for (const o of oloiOrofoi || []) psakse(String(o), gids);   // GlobalId χωρίς όροφο: σε όλους τους ορόφους που δόθηκαν
  }
  return { stoixeia, xoris3d: [...oloi].filter(g => !vrethikan.has(g)).sort(katASCII) };
}

// ─── 3. Αποθηκευμένες επιλογές ──────────────────────────────────────────────────────────────────────────────────────

export const KLEIDI_EPILOGON = 'v3-apothikevmenes-epiloges';
export const ORIO_EPILOGON = 200;
export const ORIO_GID = 5000;

/**
 * Κανονική αποθηκευμένη επιλογή ή null. Δύο είδη, όπως το Navisworks:
 *  - {onoma, eidos: 'anazitisi', kanones, syndesmos}: ξανατρέχει πάνω στα τρέχοντα δεδομένα (Search Set / Smart View)·
 *  - {onoma, eidos: 'statheri', gids}: σταθερή λίστα GlobalId (Selection Set = BCF 3.0 Components/Selection/Component/IfcGuid).
 * Όνομα 1–80 χαρακτήρες· ημερομηνία ISO (προαιρετική).
 */
export function egkyriEpilogi(e) {
  const onoma = String(e?.onoma ?? '').trim();
  if (!onoma || onoma.length > 80) return null;
  const imerominia = typeof e.imerominia === 'string' && !Number.isNaN(Date.parse(e.imerominia)) ? e.imerominia : null;
  if (e.eidos === 'anazitisi') {
    const kanones = (Array.isArray(e.kanones) ? e.kanones : []).map(egkyrosKanonas).filter(Boolean);
    if (!kanones.length || kanones.length !== (e.kanones || []).length) return null;
    return { onoma, eidos: 'anazitisi', kanones, syndesmos: e.syndesmos === 'i' ? 'i' : 'kai', imerominia };
  }
  if (e.eidos === 'statheri') {
    const gids = [...new Set((Array.isArray(e.gids) ? e.gids : []).filter(g => GID.test(String(g))))].sort(katASCII);
    if (!gids.length || gids.length > ORIO_GID) return null;
    return { onoma, eidos: 'statheri', gids, imerominia };
  }
  return null;
}

/** Τα GlobalId μιας αποθηκευμένης επιλογής πάνω στα τρέχοντα δεδομένα → [{orofos, gid}] (σταθερή: orofos από τα δεδομένα ή null). */
export function apotelesmataEpilogis(epilogi, dedomena) {
  const e = egkyriEpilogi(epilogi);
  if (!e) return [];
  if (e.eidos === 'anazitisi') return anazitisi(dedomena, e);
  return e.gids.map(gid => ({ orofos: vresStoixeio(dedomena, gid)?.orofos ?? null, gid }));
}

/** BCF 3.0 Components/Selection από GlobalId (μία μορφή με τις όψεις / θέματα: ifc_guid του BCF API). */
export const bcfSelection = gids => [...new Set((gids || []).map(g => (typeof g === 'string' ? g : g?.gid)).filter(g => GID.test(String(g ?? ''))))]
  .sort(katASCII).map(ifc_guid => ({ ifc_guid }));

/** Οι αποθηκευμένες επιλογές από την αποθήκη (άκυρες εγγραφές πετιούνται)· αποθήκη που λείπει / αρνείται = []. */
export function diavaseEpiloges(apothiki) {
  try {
    const l = JSON.parse(apothiki?.getItem?.(KLEIDI_EPILOGON) ?? '[]');
    return Array.isArray(l) ? l.map(egkyriEpilogi).filter(Boolean).slice(0, ORIO_EPILOGON) : [];
  } catch { return []; }
}

function grapseEpiloges(apothiki, l) {
  try { apothiki?.setItem?.(KLEIDI_EPILOGON, JSON.stringify(l)); return true; } catch { return false; }
}

/**
 * Οι αποθηκευμένες επιλογές με ακροατές. apothiki = {getItem, setItem} (localStorage από τη σελίδα, ή null = μόνο μνήμη).
 * Ίδιο όνομα (χωρίς κεφαλαία / τόνους) = αντικατάσταση, όπως το «Save Search» του Navisworks.
 */
export function neesEpiloges({ apothiki: arxiki = null, tora = () => new Date().toISOString() } = {}) {
  let apothiki = arxiki, l = diavaseEpiloges(apothiki);
  const akroates = new Set();
  const idio = (a, b) => kan(a) === kan(b);
  const allaxe = neo => {
    l = neo;
    grapseEpiloges(apothiki, l);
    for (const a of [...akroates]) { try { a(api.lista()); } catch (e) { console.error(e); } }
  };
  const api = {
    lista: () => l.map(e => ({ ...e, ...(e.kanones ? { kanones: e.kanones.map(k => ({ ...k })) } : {}), ...(e.gids ? { gids: [...e.gids] } : {}) })),
    pare: onoma => api.lista().find(e => idio(e.onoma, onoma)) ?? null,
    /** Αποθηκεύει (ή αντικαθιστά με ίδιο όνομα). → η κανονική επιλογή ή null αν είναι άκυρη / πάνω από το όριο. */
    apothikefse(e) {
      const k = egkyriEpilogi({ ...e, imerominia: e?.imerominia ?? tora() });
      if (!k) return null;
      const allo = l.filter(x => !idio(x.onoma, k.onoma));
      if (allo.length >= ORIO_EPILOGON) return null;
      allaxe([...allo, k].sort((a, b) => a.onoma.localeCompare(b.onoma, 'el')));
      return api.pare(k.onoma);
    },
    diagrafi(onoma) { const n = l.filter(x => !idio(x.onoma, onoma)); if (n.length === l.length) return false; allaxe(n); return true; },
    metonomasia(palio, neo) {
      const e = l.find(x => idio(x.onoma, palio)), k = e && egkyriEpilogi({ ...e, onoma: neo });
      if (!k || (l.some(x => idio(x.onoma, neo)) && !idio(palio, neo))) return false;
      allaxe([...l.filter(x => x !== e), k].sort((a, b) => a.onoma.localeCompare(b.onoma, 'el')));
      return true;
    },
    /** Η σελίδα δίνει την αποθήκη (localStorage): διαβάζονται οι αποθηκευμένες. */
    syndeseApothiki(a) { apothiki = a ?? null; allaxe(diavaseEpiloges(apothiki)); },
    on(fn) { akroates.add(fn); return () => akroates.delete(fn); },
  };
  return api;
}
