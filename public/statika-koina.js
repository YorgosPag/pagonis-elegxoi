// Στατικά: ο ΕΝΑΣ έλεγχος του αρχείου statika.json που βγαίνει από script από τα αποτελέσματα του στατικού προγράμματος (ADR-0034).
// Τον χρησιμοποιούν και η σελίδα (statika-fortotis.js) και το ανέβασμα (scripts/statika.mjs). Εδώ δεν λύνεται τίποτα: τιμές και κωδικοί είναι του
// προγράμματος, εκτός από τους ελέγχους που γράφουν άλλη πηγή (PIGES_ELEGXOU), και όποιο όριο δεν είναι δικό του γράφεται στις παραμέτρους με την πηγή του. Ελέγχεται μόνο ότι το αρχείο στέκει, και πρώτα
// ότι κανένα μέλος δεν φαίνεται καλύτερο απ' ό,τι είναι.
// Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο, χωρίς άλλα αρχεία.

export const EKDOSI_SXIMATOS = 1;
export const ORIO_JSON = 2_000_000;   // ίδιο με το database.rules.json (χαρακτήρες)
/** Πάντα πάνω, σε οθόνη και χαρτί. Σταθερά του κώδικα: δεν τη βγάζει κανένα αρχείο. */
export const SIMANSI = 'Προμελέτη, προς έλεγχο και υπογραφή από τον στατικό';

/** Οι καταστάσεις, από τη χειρότερη στην καλύτερη. Ίδιες λέξεις με τον φωτισμό και τον αερισμό (ADR-0030). */
export const KATASTASEIS = Object.freeze({
  ektos: Object.freeze({ etiketa: 'Εκτός ορίου', sima: 'sfalma', enas: 'κόκκινο', polla: 'κόκκινα' }),
  prosoxi: Object.freeze({ etiketa: 'Προσοχή', sima: 'prosoxi', enas: 'προσοχή', polla: 'προσοχή' }),
  den_elegxthike: Object.freeze({ etiketa: 'Δεν ελέγχθηκε', sima: 'gkri', enas: 'δεν ελέγχθηκε', polla: 'δεν ελέγχθηκαν' }),
  entaxei: Object.freeze({ etiketa: 'Εντάξει', sima: 'ok', enas: 'εντάξει', polla: 'εντάξει' }),
});
export const SEIRA = Object.freeze(Object.keys(KATASTASEIS));
export const xeiroteri = l => SEIRA.find(k => l.includes(k)) ?? 'den_elegxthike';

/**
 * Οι έλεγχοι. ti: τι σημαίνει με απλά λόγια όταν περνά το όριο. yperi: η κατάσταση πάνω από το όριο. Το (l/d) είναι συνθήκη απαλλαγής:
 * πάνω από αυτό θέλει υπολογισμό βέλους, δεν είναι αστοχία.
 */
export const ELEGXOI = Object.freeze({
  nd: { etiketa: 'Αξονικό φορτίο (νd)', ti: 'Σηκώνει πολύ βάρος για τη διατομή της', yperi: 'ektos' },
  kampsi: { etiketa: 'Κάμψη', ti: 'Δεν φτάνει σε κάμψη', yperi: 'ektos' },
  temnousa: { etiketa: 'Τέμνουσα', ti: 'Δεν φτάνει σε τέμνουσα', yperi: 'ektos' },
  temnousa_strepsi: { etiketa: 'Τέμνουσα και στρέψη', ti: 'Δεν φτάνει σε τέμνουσα μαζί με στρέψη', yperi: 'ektos' },
  velos: { etiketa: 'Βέλος', ti: 'Κατεβαίνει στη μέση περισσότερο από το όριο', yperi: 'ektos' },
  velos_diaxoristikon: { etiketa: 'Βέλος μετά τους τοίχους', ti: 'Κατεβαίνει, αφού χτιστούν οι τοίχοι, περισσότερο από το όριο', yperi: 'ektos' },
  velos_ld: { etiketa: 'Λόγος ανοίγματος προς πάχος (l/d)', ti: 'Λεπτό για το άνοιγμά του, θέλει υπολογισμό βέλους', yperi: 'prosoxi' },
  tasi_edafous: { etiketa: 'Τάση εδάφους', ti: 'Πατάει πολύ δυνατά στο έδαφος', yperi: 'ektos' },
  fer_ikanotita: { etiketa: 'Φέρουσα ικανότητα εδάφους', ti: 'Το έδαφος δεν σηκώνει το φορτίο', yperi: 'ektos' },
});

/** Από πού έρχεται ένας έλεγχος που δεν τον έβγαλε το στατικό πρόγραμμα. Έλεγχος χωρίς πηγή = του προγράμματος. */
export const PIGES_ELEGXOU = Object.freeze({ diki_mas_praxi: 'δική μας πράξη' });

/** Τα είδη μελών, και ποιοι έλεγχοι πρέπει να έχουν κριθεί (τιμή και όριο) για να είναι πράσινο. Μέσα σε κάθε ομάδα αρκεί ένας. */
export const EIDI = Object.freeze({
  kolona: { etiketa: 'Κολόνα', polla: 'Κολόνες', apaitei: [['nd'], ['kampsi'], ['temnousa']] },
  toixio: { etiketa: 'Τοιχίο', polla: 'Τοιχία', apaitei: [['nd'], ['kampsi'], ['temnousa']] },
  dokos: { etiketa: 'Δοκάρι', polla: 'Δοκάρια', apaitei: [['kampsi'], ['temnousa_strepsi']] },
  plaka: { etiketa: 'Πλάκα', polla: 'Πλάκες', apaitei: [['temnousa'], ['velos', 'velos_ld']] },
  themeliosi: { etiketa: 'Θεμελίωση', polla: 'Θεμελίωση', apaitei: [['tasi_edafous'], ['fer_ikanotita']] },
});
export const TAIRIASMATA = Object.freeze({ nai: 1, meriko: 1, oxi: 1 });
export const GLOBAL_ID = /^[0-3][0-9A-Za-z_$]{21}$/;   // IFC GlobalId· μπορεί να έχει $ και _

const keimeno = v => typeof v === 'string' && v.trim() !== '' && v.length <= 5000;   // κενό κείμενο δεν είναι τιμή: το άγνωστο είναι null
const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const logos = v => arithmos(v) && v > 0 && v <= 1;
const i = f => v => v === null || f(v);
const antikeimeno = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const ena = o => v => typeof v === 'string' && Object.hasOwn(o, v);
const lista = f => v => Array.isArray(v) && v.every(f);
const ora = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(v) && !Number.isNaN(Date.parse(v));
const sha = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const kodikos = v => typeof v === 'string' && /^[EWI]\d{1,6}$/.test(v);
/** Τιμή παραμέτρου: αριθμός, κείμενο, λίστα κειμένων, ή αντικείμενο από αυτά. */
const timi = v => arithmos(v) || keimeno(v) || lista(keimeno)(v) || (antikeimeno(v) && Object.values(v).every(x => arithmos(x) || keimeno(x) || lista(keimeno)(x)));

const SXIMA = {
  arxeio: { ekdosi_sximatos: v => v === EKDOSI_SXIMATOS, paragogi: antikeimeno, parametroi: antikeimeno, paradoxes: antikeimeno, ktiria: v => Array.isArray(v) && v.length > 0, meli: v => Array.isArray(v) && v.length > 0 },
  paragogi: { ergaleio: keimeno, ekdosi: keimeno, ora },
  parametros: { timi, monada: keimeno, pigi: keimeno },
  ktirio: { ktirio: keimeno, lysi: antikeimeno, montelo: antikeimeno, stathmes: v => Array.isArray(v) && v.length > 0 },
  lysi: { onoma: keimeno, programma: keimeno, ekdosi_programmatos: i(keimeno), epilythike: i(ora), pigi_oras: keimeno, tek_sha256: sha, apotelesmata_sha256: sha },
  montelo: { arxeio: keimeno, sha256: sha },
  stathmi: { stathmi: Number.isInteger, onoma: keimeno, z_kato_m: arithmos, z_ano_m: arithmos },
  melos: {
    id: v => typeof v === 'string' && /^\S{1,80}$/.test(v), ktirio: keimeno, melos: keimeno, eidos: ena(EIDI), stathmi: Number.isInteger, voithitiko: v => typeof v === 'boolean',
    diatomi_cm: i(keimeno), skyrodema: i(keimeno), oplismos: Array.isArray, elegxoi: Array.isArray, minymata: Array.isArray, katastasi: ena(KATASTASEIS), logos: i(keimeno),
    tairiasma: ena(TAIRIASMATA), kalypsi: i(v => arithmos(v) && v >= 0 && v <= 1), global_id: lista(v => typeof v === 'string' && GLOBAL_ID.test(v)),
  },
  // Μέλος χωρίς δικό του στοιχείο, π.χ. λωρίδα μέσα σε πλάκα: ποιο στοιχείο το περιέχει, και δύο απέναντι γωνίες του κουτιού του
  // [x, y, z, x, y, z], σε μέτρα και στους άξονες του IFC όπου ανήκει το GlobalId (όπως το v3/thesi_syndesmou.js). akra null = δεν είναι γνωστά.
  mesa_se: { global_id: v => typeof v === 'string' && GLOBAL_ID.test(v), akra: i(v => lista(arithmos)(v) && v.length === 6 && v.every(x => Math.abs(x) < 1e6) && [0, 1, 2].some(k => v[k] !== v[k + 3])) },
  oplismos: { thesi: keimeno, keimeno: i(keimeno) },
  elegxos: { kodikos: ena(ELEGXOI), timi: i(v => arithmos(v) && v >= 0), orio: i(v => arithmos(v) && v > 0), monada: keimeno, syndyasmos: i(keimeno), katastasi: ena(KATASTASEIS), paradoxi: i(keimeno) },
  minyma: { kodikos, keimeno },
};
/** Πεδία που μπορεί να λείπουν: παλιό αρχείο χωρίς αυτά διαβάζεται όπως πάντα. */
const PROAIRETIKA = { melos: { mesa_se: antikeimeno }, elegxos: { pigi: ena(PIGES_ELEGXOU) } };
/** Οι παράμετροι που χρειάζεται ο ίδιος ο έλεγχος· οι υπόλοιπες μόνο φαίνονται, με την πηγή τους. */
const PARAMETROI = { kalypsi_nai: logos, kalypsi_min: logos, kodikoi_xoris_elegxo: lista(kodikos) };

/** Κρίθηκε ο έλεγχος; Μόνο όταν έχει και τιμή και όριο: χωρίς όριο κανείς δεν ξέρει αν η τιμή είναι μέσα. */
export const krithike = e => e.timi !== null && e.orio !== null;
/** Η κατάσταση που βγαίνει από μία τιμή και το όριό της· ό,τι δεν κρίθηκε δεν ελέγχθηκε. */
export const katastasiElegxou = e => (!krithike(e) ? 'den_elegxthike' : e.timi > e.orio ? ELEGXOI[e.kodikos].yperi : 'entaxei');
/** Ποιοι υποχρεωτικοί έλεγχοι δεν κρίθηκαν από το πρόγραμμα σε ένα μέλος. Δική μας πράξη δεν καλύπτει έλεγχο που λείπει. → ετικέτες */
export function leipoun(m) {
  const exei = new Set(m.elegxoi.filter(e => !e.pigi && krithike(e)).map(e => e.kodikos));
  return EIDI[m.eidos].apaitei.filter(o => !o.some(k => exei.has(k))).map(o => ELEGXOI[o[0]].etiketa);
}
const KATASTASI_KODIKOU = { E: 'ektos', W: 'prosoxi' };
/**
 * Η κατάσταση ενός μέλους, από την αρχή: το χειρότερο από τις τιμές (του προγράμματος και δικές μας), τους κωδικούς του προγράμματος και ό,τι λείπει. xoris: οι κωδικοί Ε που
 * σημαίνουν «δεν το έλεγξα» και όχι «δεν αντέχει».
 */
export function katastasiMelous(m, xoris) {
  return xeiroteri([
    ...m.elegxoi.filter(krithike).map(katastasiElegxou),
    ...m.minymata.map(x => (xoris.includes(x.kodikos) ? 'den_elegxthike' : KATASTASI_KODIKOU[x.kodikos[0]] ?? 'entaxei')),
    leipoun(m).length ? 'den_elegxthike' : 'entaxei',
  ]);
}

/** Οι αντιφάσεις ενός μέλους που στέκει ως σχήμα. */
function lathiMelous(m, r, stathmes) {
  const l = [], P = r.parametroi, xoris = P.kodikoi_xoris_elegxo.timi, vale = k => l.push(`${m.id}: ${k}`);
  if (!stathmes.get(m.ktirio)?.has(m.stathmi)) vale(`άγνωστο κτίριο ή στάθμη (${m.ktirio}, ${m.stathmi})`);
  for (const e of m.elegxoi) if (e.katastasi !== katastasiElegxou(e)) vale(`${e.kodikos}: η κατάσταση «${e.katastasi}» δεν βγαίνει από την τιμή`);
  for (const e of m.elegxoi) if (e.pigi && !krithike(e)) vale(`${e.kodikos}: ${PIGES_ELEGXOU[e.pigi]} χωρίς τιμή ή όριο`);
  const k = katastasiMelous(m, xoris), leipei = leipoun(m).length > 0 || m.minymata.some(x => xoris.includes(x.kodikos));
  if (m.katastasi !== k) vale(`η κατάσταση «${m.katastasi}» δεν βγαίνει από τους ελέγχους, βγαίνει «${k}»`);
  if (leipei && m.logos === null) vale('κάτι δεν ελέγχθηκε και δεν γράφει τον λόγο');
  if ((m.tairiasma === 'oxi') !== (m.global_id.length === 0)) vale('στοιχεία στο 3D μόνο όταν υπάρχει ταίριασμα');
  if (m.mesa_se && m.tairiasma !== 'oxi') vale('«μέσα στο στοιχείο» μόνο για μέλος χωρίς δικό του στοιχείο');
  if (new Set(m.global_id).size !== m.global_id.length) vale('διπλό στοιχείο στο 3D');
  if (m.tairiasma !== 'oxi' && !(m.kalypsi >= (m.tairiasma === 'nai' ? P.kalypsi_nai.timi : P.kalypsi_min.timi) && (m.tairiasma === 'nai' || m.kalypsi < P.kalypsi_nai.timi))) vale(`ταίριασμα «${m.tairiasma}» με κάλυψη ${m.kalypsi}`);
  return l;
}

/** Τα λάθη του αρχείου (κενό = δεκτό): σχήμα, και μετά κάθε αντίφαση ανάμεσα στις τιμές και στην κατάσταση. */
export function lathiSximatos(r) {
  if (!antikeimeno(r)) return ['το αρχείο δεν είναι αντικείμενο JSON'];
  if (r.ekdosi_sximatos !== EKDOSI_SXIMATOS) return [`ekdosi_sximatos: περίμενα ${EKDOSI_SXIMATOS}, βρήκα ${JSON.stringify(r.ekdosi_sximatos) ?? 'τίποτα'}`];
  const lathi = [];
  const des = (pou, x, sxima, proairetika = {}) => {
    if (!antikeimeno(x)) { lathi.push(`${pou}: δεν είναι αντικείμενο`); return false; }
    const kaka = Object.entries(sxima).filter(([k, f]) => !Object.hasOwn(x, k) || !f(x[k])).map(([k]) => k), xena = Object.keys(x).filter(k => !Object.hasOwn(sxima, k) && !Object.hasOwn(proairetika, k));
    kaka.push(...Object.entries(proairetika).filter(([k, f]) => Object.hasOwn(x, k) && !f(x[k])).map(([k]) => k));
    if (kaka.length) lathi.push(`${pou}: λείπει ή δεν στέκει: ${kaka.join(', ')}`);
    if (xena.length) lathi.push(`${pou}: άγνωστο πεδίο: ${xena.join(', ')}`);
    return !kaka.length && !xena.length;
  };
  if (!des('αρχείο', r, SXIMA.arxeio)) return lathi;
  des('paragogi', r.paragogi, SXIMA.paragogi);
  for (const [k, p] of Object.entries(r.parametroi)) des(`parametroi.${k}`, p, SXIMA.parametros);
  for (const [k, f] of Object.entries(PARAMETROI)) if (!f(r.parametroi[k]?.timi)) lathi.push(`parametroi.${k}: λείπει ή δεν στέκει`);
  for (const [k, v] of Object.entries(r.paradoxes)) if (!keimeno(v)) lathi.push(`paradoxes.${k}: δεν είναι κείμενο`);
  r.ktiria.forEach((k, n) => {
    if (!des(`ktiria[${n}]`, k, SXIMA.ktirio)) return;
    des(`ktiria[${n}].lysi`, k.lysi, SXIMA.lysi);
    des(`ktiria[${n}].montelo`, k.montelo, SXIMA.montelo);
    k.stathmes.forEach((s, j) => des(`ktiria[${n}].stathmes[${j}]`, s, SXIMA.stathmi));
  });
  r.meli.forEach((m, n) => {
    const pou = `meli[${n}]${keimeno(m?.id) ? ` ${m.id}` : ''}`;
    if (!des(pou, m, SXIMA.melos, PROAIRETIKA.melos)) return;
    if (m.mesa_se) des(`${pou}.mesa_se`, m.mesa_se, SXIMA.mesa_se);
    m.oplismos.forEach((x, j) => des(`${pou}.oplismos[${j}]`, x, SXIMA.oplismos));
    m.elegxoi.forEach((x, j) => des(`${pou}.elegxoi[${j}]`, x, SXIMA.elegxos, PROAIRETIKA.elegxos));
    m.minymata.forEach((x, j) => des(`${pou}.minymata[${j}]`, x, SXIMA.minyma));
  });
  if (lathi.length) return lathi;

  if (r.parametroi.kalypsi_min.timi > r.parametroi.kalypsi_nai.timi) lathi.push('parametroi: kalypsi_min πάνω από kalypsi_nai');
  const stathmes = new Map(r.ktiria.map(k => [k.ktirio, new Set(k.stathmes.map(s => s.stathmi))])), ids = new Set();
  if (stathmes.size !== r.ktiria.length) lathi.push('ktiria: διπλό κτίριο');
  for (const k of r.ktiria) if (new Set(k.stathmes.map(s => s.stathmi)).size !== k.stathmes.length) lathi.push(`${k.ktirio}: διπλή στάθμη`);
  for (const m of r.meli) {
    if (ids.has(m.id)) lathi.push(`${m.id}: διπλό μέλος`);
    ids.add(m.id);
    lathi.push(...lathiMelous(m, r, stathmes));
  }
  for (const k of r.ktiria) if (!r.meli.some(m => m.ktirio === k.ktirio)) lathi.push(`${k.ktirio}: κτίριο χωρίς μέλη`);
  return lathi;
}

/** Διαβάζει και ελέγχει το κείμενο JSON. → το αρχείο, ή σφάλμα με τα λάθη. */
export function diavaseStatika(json) {
  let r;
  try { r = JSON.parse(json); } catch (e) { throw new Error(`μη έγκυρο JSON (${e.message})`); }
  const lathi = lathiSximatos(r);
  if (lathi.length) throw new Error(lathi.slice(0, 12).join(' · ') + (lathi.length > 12 ? ` · και άλλα ${lathi.length - 12}` : ''));
  return r;
}

const metra = l => Object.fromEntries(SEIRA.map(k => [k, l.filter(m => m.katastasi === k).length]));
/** Πόσα μέλη σε κάθε κατάσταση για ένα κτίριο: η ανωδομή, η θεμελίωση και τα βοηθητικά κομμάτια χωριστά. */
export function perilipsi(r, ktirio) {
  const l = r.meli.filter(m => m.ktirio === ktirio);
  return {
    anodomi: metra(l.filter(m => m.eidos !== 'themeliosi' && !m.voithitiko)),
    themeliosi: metra(l.filter(m => m.eidos === 'themeliosi' && !m.voithitiko)),
    voithitika: metra(l.filter(m => m.voithitiko)),
  };
}

/** «2 κόκκινα · 8 δεν ελέγχθηκαν · 5 προσοχή · 210 εντάξει»: πρώτα ό,τι θέλει δουλειά, και μόνο όσα υπάρχουν. */
const SEIRA_METRISIS = Object.freeze(['ektos', 'den_elegxthike', 'prosoxi', 'entaxei']);
export const metrisi = n => SEIRA_METRISIS.filter(k => n[k]).map(k => `${n[k]} ${n[k] === 1 ? KATASTASEIS[k].enas : KATASTASEIS[k].polla}`).join(' · ') || 'κανένα μέλος';
