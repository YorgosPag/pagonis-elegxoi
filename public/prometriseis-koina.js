// Προμετρήσεις: ο ΕΝΑΣ έλεγχος του αρχείου prometriseis.json που βγαίνει από script από τα μοντέλα IFC (ADR-0049).
// Τον χρησιμοποιούν και η σελίδα (prometriseis-fortotis.js) και το ανέβασμα (scripts/prometriseis.mjs). Εδώ δεν μετριέται και δεν αθροίζεται
// τίποτα. Ελέγχεται ότι ό,τι λείπει γράφεται «λείπει» με τον λόγο του, ποτέ ως αριθμός, και ότι δεν υπάρχει πουθενά ποσό.
// Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο, χωρίς άλλα αρχεία.

export const EKDOSI_SXIMATOS = 1;
export const ORIO_JSON = 4_000_000;   // ίδιο με το database.rules.json (χαρακτήρες)
/** Πάντα πάνω, σε οθόνη και χαρτί. Σταθερά του κώδικα: δεν τη βγάζει κανένα αρχείο. */
export const SIMANSI = 'Προμελέτη. Να μη δοθεί παραγγελία πριν εγκριθεί';

/** Οι καταστάσεις μιας ποσότητας, με τη σειρά που γράφονται. */
export const KATASTASEIS = Object.freeze({
  metrimeni: Object.freeze({ etiketa: 'Μετρημένη', sima: 'ok', enas: 'μετρημένη', polla: 'μετρημένες' }),
  endeiktiki: Object.freeze({ etiketa: 'Ενδεικτική', sima: 'prosoxi', enas: 'ενδεικτική', polla: 'ενδεικτικές' }),
  leipei: Object.freeze({ etiketa: 'Λείπει', sima: 'gkri', enas: 'λείπει', polla: 'λείπουν' }),
});
export const SEIRA = Object.freeze(Object.keys(KATASTASEIS));

const keimeno = v => typeof v === 'string' && v.trim() !== '' && v.length <= 5000;   // κενό κείμενο δεν είναι τιμή: το άγνωστο είναι null
const thetikos = v => typeof v === 'number' && Number.isFinite(v) && v > 0;
const i = f => v => v === null || f(v);
const antikeimeno = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const lista = f => v => Array.isArray(v) && v.every(f);
const gemati = v => Array.isArray(v) && v.length > 0;
const id = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v);
const ora = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(v) && !Number.isNaN(Date.parse(v));

const SXIMA = {
  arxeio: { ekdosi_sximatos: v => v === EKDOSI_SXIMATOS, paragogi: antikeimeno, montela: gemati, montela_leipoyn: lista(keimeno), ktiria: gemati, orofoi: gemati, synergeia: gemati, paradoxes: antikeimeno, grammes: gemati },
  paragogi: { ergaleio: keimeno, ekdosi: keimeno, ora },
  montelo: { arxeio: keimeno, perigrafi: keimeno, sha256: v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v) },
  onoma: { id, onoma: keimeno },
  synergeio: { id, onoma: keimeno, ergasies: gemati },
  paradoxi: { timi: v => typeof v === 'number' && Number.isFinite(v), monada: i(keimeno), perigrafi: keimeno, pigi: keimeno },
  // orofos null: ολόκληρο το κτίριο. Το σύνολο το βγάζει το script, η σελίδα δεν αθροίζει.
  grammi: { synergeio: id, ergasia: id, ktirio: id, orofos: i(id), onoma: keimeno, monada: keimeno, kathari: i(thetikos), paraggelia: i(antikeimeno), katastasi: v => typeof v === 'string' && Object.hasOwn(KATASTASEIS, v), logos: i(keimeno), to_dinei: i(keimeno), kanonas: i(keimeno) },
  paraggelia: { posotita: thetikos, monada: keimeno, syskevasia: i(keimeno), paradoxes: lista(id) },
};

/** Ποσά δεν υπάρχουν εδώ: ούτε σύμβολο, ούτε λέξη. Ολόκληρη λέξη με \p{L}: το \b δεν ξέρει ελληνικά, και το «πλευρών» έχει μέσα του «ευρώ». */
const POSO = /€|(?<!\p{L})(?:ευρώ|EUR)(?!\p{L})|τιμή μονάδας|τιμοκατάλογ|προσφορά/iu;
/** Κάθε κείμενο μέσα σε μια τιμή, όσο βαθιά κι αν είναι. */
function* keimena(v) {
  if (typeof v === 'string') yield v;
  else if (typeof v === 'object' && v !== null) for (const x of Object.values(v)) yield* keimena(x);
}

/** Οι αντιφάσεις μιας γραμμής που στέκει ως σχήμα. */
function lathiGrammis(g, E) {
  const l = [];
  if (!E.ergasies.has(`${g.synergeio}/${g.ergasia}`)) l.push(`άγνωστη εργασία ${g.synergeio}/${g.ergasia}`);
  if (!E.ktiria.has(g.ktirio)) l.push(`άγνωστο κτίριο ${g.ktirio}`);
  if (g.orofos !== null && !E.orofoi.has(g.orofos)) l.push(`άγνωστος όροφος ${g.orofos}`);
  if ((g.katastasi === 'leipei') !== (g.kathari === null)) l.push(`«${KATASTASEIS[g.katastasi].etiketa}» με ποσότητα ${g.kathari}`);
  if (g.kathari === null && g.paraggelia !== null) l.push('παραγγελία χωρίς μετρημένη ποσότητα');
  if (g.katastasi !== 'metrimeni' && g.logos === null) l.push('δεν γράφει τον λόγο');
  if (g.katastasi === 'leipei' && g.to_dinei === null) l.push('δεν γράφει ποιος το δίνει');
  if (g.paraggelia?.monada === g.monada && g.paraggelia.posotita < g.kathari) l.push(`παραγγελία ${g.paraggelia.posotita} κάτω από τη μετρημένη ${g.kathari}`);
  for (const p of g.paraggelia?.paradoxes ?? []) if (!E.paradoxes.has(p)) l.push(`άγνωστη παραδοχή ${p}`);
  return l;
}

/** Τα λάθη του αρχείου (κενό = δεκτό): σχήμα, και μετά κάθε αντίφαση ανάμεσα στην ποσότητα και στην κατάσταση. */
export function lathiSximatos(r) {
  if (!antikeimeno(r)) return ['το αρχείο δεν είναι αντικείμενο JSON'];
  if (r.ekdosi_sximatos !== EKDOSI_SXIMATOS) return [`ekdosi_sximatos: περίμενα ${EKDOSI_SXIMATOS}, βρήκα ${JSON.stringify(r.ekdosi_sximatos) ?? 'τίποτα'}`];
  const lathi = [];
  const des = (pou, x, sxima) => {
    if (!antikeimeno(x)) { lathi.push(`${pou}: δεν είναι αντικείμενο`); return false; }
    const kaka = Object.entries(sxima).filter(([k, f]) => !Object.hasOwn(x, k) || !f(x[k])).map(([k]) => k), xena = Object.keys(x).filter(k => !Object.hasOwn(sxima, k));
    if (kaka.length) lathi.push(`${pou}: λείπει ή δεν στέκει: ${kaka.join(', ')}`);
    if (xena.length) lathi.push(`${pou}: άγνωστο πεδίο: ${xena.join(', ')}`);
    return !kaka.length && !xena.length;
  };
  if (!des('αρχείο', r, SXIMA.arxeio)) return lathi;
  des('paragogi', r.paragogi, SXIMA.paragogi);
  r.montela.forEach((x, n) => des(`montela[${n}]`, x, SXIMA.montelo));
  r.ktiria.forEach((x, n) => des(`ktiria[${n}]`, x, SXIMA.onoma));
  r.orofoi.forEach((x, n) => des(`orofoi[${n}]`, x, SXIMA.onoma));
  r.synergeia.forEach((x, n) => { if (des(`synergeia[${n}]`, x, SXIMA.synergeio)) x.ergasies.forEach((y, j) => des(`synergeia[${n}].ergasies[${j}]`, y, SXIMA.onoma)); });
  for (const [k, p] of Object.entries(r.paradoxes)) des(`paradoxes.${k}`, p, SXIMA.paradoxi);
  r.grammes.forEach((g, n) => {
    if (des(`grammes[${n}]`, g, SXIMA.grammi) && g.paraggelia !== null) des(`grammes[${n}].paraggelia`, g.paraggelia, SXIMA.paraggelia);
  });
  if (lathi.length) return lathi;

  for (const x of keimena(r)) if (POSO.test(x)) lathi.push(`ποσό ή προσφορά μέσα σε κείμενο: «${x.slice(0, 60)}»`);
  const monadika = (onoma, l) => { if (new Set(l).size !== l.length) lathi.push(`${onoma}: διπλή εγγραφή`); return new Set(l); };
  const E = {
    ktiria: monadika('ktiria', r.ktiria.map(x => x.id)), orofoi: monadika('orofoi', r.orofoi.map(x => x.id)), paradoxes: new Set(Object.keys(r.paradoxes)),
    ergasies: monadika('ergasies', r.synergeia.flatMap(s => s.ergasies.map(e => `${s.id}/${e.id}`))),
  };
  monadika('synergeia', r.synergeia.map(x => x.id));
  // Η σελίδα ανοίγει με τις γραμμές «Όλο το κτίριο»: υλικό που υπάρχει μόνο ανά όροφο δεν θα φαινόταν ούτε θα μετριόταν εκεί.
  const yliko = g => JSON.stringify([g.synergeio, g.ergasia, g.ktirio, g.onoma, g.monada]), olo = r.grammes.filter(g => g.orofos === null), synola = new Set(olo.map(yliko));
  // Για τον ίδιο λόγο, όροφος που λείπει φαίνεται και στο σύνολο: μία γραμμή του τουλάχιστον είναι ενδεικτική ή «λείπει», με τον λόγο της.
  const elliph = new Set(olo.filter(g => g.katastasi !== 'metrimeni').map(yliko));
  const idies = new Set();
  r.grammes.forEach((g, n) => {
    const pou = `grammes[${n}] ${g.onoma}`, kleidi = JSON.stringify([g.synergeio, g.ergasia, g.ktirio, g.orofos, g.onoma, g.monada, g.logos]);
    if (idies.has(kleidi)) lathi.push(`${pou}: διπλή γραμμή`);
    idies.add(kleidi);
    if (!synola.has(yliko(g))) lathi.push(`${pou}: έχει γραμμή ορόφου χωρίς γραμμή για όλο το κτίριο`);
    else if (g.orofos !== null && g.katastasi === 'leipei' && !elliph.has(yliko(g))) lathi.push(`${pou}: λείπει στον όροφο ${g.orofos}, αλλά το σύνολο του κτιρίου γράφεται μόνο «Μετρημένη»`);
    lathi.push(...lathiGrammis(g, E).map(x => `${pou}: ${x}`));
  });
  return lathi;
}

/** Διαβάζει και ελέγχει το κείμενο JSON. → το αρχείο, ή σφάλμα με τα λάθη. */
export function diavasePrometriseis(json) {
  let r;
  try { r = JSON.parse(json); } catch (e) { throw new Error(`μη έγκυρο JSON (${e.message})`); }
  const lathi = lathiSximatos(r);
  if (lathi.length) throw new Error(lathi.slice(0, 12).join(' · ') + (lathi.length > 12 ? ` · και άλλα ${lathi.length - 12}` : ''));
  return r;
}

/** «12 μετρημένες · 3 ενδεικτικές · 2 λείπουν», μόνο όσα υπάρχουν. */
export function metrisi(grammes) {
  const n = k => grammes.filter(g => g.katastasi === k).length;
  return SEIRA.filter(n).map(k => `${n(k)} ${n(k) === 1 ? KATASTASEIS[k].enas : KATASTASEIS[k].polla}`).join(' · ') || 'καμία ποσότητα';
}
