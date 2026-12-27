// Πίνακας ποσοστών: ο υπολογισμός (ADR-0035). Καθαρές συναρτήσεις, χωρίς αρχεία και χωρίς δίκτυο· τα αρχεία τα διαβάζει το
// scripts/pososta.mjs. Καμία τιμή έργου εδώ: τα ακίνητα με τα τ.μ. τους έρχονται από την εντολή `xiliosta` του
// pagonis-bim, οι κοινόχρηστοι χώροι από το ίδιο IFC (ifc_xoroi.mjs), και ό,τι δεν το ξέρει το μοντέλο από το αρχείο
// παραδοχών του έργου, με την πηγή του.
//
//   S (μερίδιο κλιμακοστασίου) = Σ επιπέδων [ E επιπέδου × κοινά ορόφου ÷ ΣE ορόφου ]
//   M (μερίδιο κοινοχρήστων)   = (E + S) × κοινά κτιρίου ÷ Σ(E + S) κτιρίου
//   T (συνολική επιφάνεια)     = E + S + M,   ποσοστό = T ÷ ΣT
//
// Πράξεις με κλάσματα. Στρογγύλευση μόνο στο τέλος: τα τ.μ. ένα ένα, τα ποσοστά με μεγαλύτερο υπόλοιπο ώστε κάθε στήλη να
// κλείνει ακριβώς στο 100,00 (ίδια μέθοδος και ίδια σειρά ισοβαθμίας με την εντολή `xiliosta`).
import { METHODOS, onomaOrofoy } from '../public/pososta-koina.js';
import { POSOTITES } from './ifc_xoroi.mjs';

// ---------- κλάσματα ----------
const mkd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; };
const kl = (a, b = 1n) => { const d = mkd(a, b) || 1n; return { a: a / d, b: b / d }; };
const MIDEN = kl(0n);
const syn = (x, y) => kl(x.a * y.b + y.a * x.b, x.b * y.b), mion = (x, y) => syn(x, { a: -y.a, b: y.b });
const epi = (x, y) => kl(x.a * y.a, x.b * y.b), dia = (x, y) => { if (y.a <= 0n) throw new Error('διαίρεση με μηδέν ή αρνητικό'); return kl(x.a * y.b, x.b * y.a); };
const sygk = (x, y) => { const d = x.a * y.b - y.a * x.b; return d < 0n ? -1 : d > 0n ? 1 : 0; };
const athr = (l, f) => l.reduce((s, x) => syn(s, f(x)), MIDEN);
const apol = x => (x.a < 0n ? kl(-x.a, x.b) : x);
const EKATO = 100n;   // δύο δεκαδικά

/** Δεκαδικός αριθμός (αριθμός ή κείμενο) → ακριβές κλάσμα. */
export function klasma(x) {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(x));
  if (!m) throw new Error(`μη έγκυρος αριθμός: ${x}`);
  const d = m[3] ?? '';
  return kl(BigInt(m[1] + m[2] + d), 10n ** BigInt(d.length));
}
const deka = n => { const p = n < 0n ? '-' : '', s = String(n < 0n ? -n : n).padStart(3, '0'); return `${p}${s.slice(0, -2)}.${s.slice(-2)}`; };
/** Κλάσμα → κείμενο με δύο δεκαδικά, το μισό προς τα πάνω: 17,455 → «17.46». */
export function dyoDekadika(x) {
  const n = (x.a < 0n ? -x.a : x.a) * EKATO * 2n + x.b, r = n / (2n * x.b);
  return deka(x.a < 0n ? -r : r);
}
const m2 = x => (x === null ? null : dyoDekadika(x));
const keimenoM2 = x => dyoDekadika(x).replace('.', ',');

/** Ποσοστά με δύο δεκαδικά και άθροισμα ακριβώς 100,00: μεγαλύτερο υπόλοιπο. Ισοβαθμία: αλφαβητική σειρά κλειδιού.
 *  @param {[string, {a: bigint, b: bigint}][]} vari → Map κλειδί → εκατοστά του % (BigInt) */
export function posostaMeYpoloipo(vari) {
  const synolo = athr(vari, v => v[1]), ola = kl(100n * EKATO);
  const l = vari.map(([k, w]) => { const x = dia(epi(ola, w), synolo), akeraio = x.a / x.b; return { k, akeraio, ypoloipo: mion(x, kl(akeraio)) }; });
  let menoun = ola.a - l.reduce((s, x) => s + x.akeraio, 0n);
  const seira = [...l].sort((x, y) => sygk(y.ypoloipo, x.ypoloipo) || (x.k < y.k ? -1 : 1)), ap = new Map(l.map(x => [x.k, x.akeraio]));
  for (const x of seira) { if (menoun <= 0n) break; ap.set(x.k, x.akeraio + 1n); menoun--; }
  return ap;
}

// ---------- παραδοχές ----------
/** Παράμετροι με προεπιλογή. Κάθε έργο τις αλλάζει στο αρχείο παραδοχών του, πάντα με πηγή. */
export const PROEPILOGES = Object.freeze({
  vasi_epifaneias: Object.freeze({ timi: 'mikto_axonas', perigrafi: 'πώς μετριέται η επιφάνεια ιδιοκτησίας', pigi: 'ως τον άξονα των μεσοτοιχιών, με όλο τον τοίχο προς το κλιμακοστάσιο, χωρίς θερμοπρόσοψη· προεπιλογή, χωρίς πηγή σε νόμο' }),
  koina_orofoy_apo: Object.freeze({ timi: 1, perigrafi: 'από ποιον όροφο και πάνω τα κοινόχρηστα μοιράζονται στον όροφό τους· τα πιο κάτω σε όλο το κτίριο', pigi: 'προεπιλογή: είσοδος και υπόγειο εξυπηρετούν όλο το κτίριο· χωρίς πηγή σε νόμο' }),
  posotita_koinon: Object.freeze({ timi: 'NetFloorArea', perigrafi: 'ποιο εμβαδόν του μοντέλου μετρά για τα κοινόχρηστα: NetFloorArea χωρίς τους τοίχους τους, GrossFloorArea με τους τοίχους', pigi: 'προεπιλογή: τα μοντέλα δεν γράφουν ακόμη χωριστό εμβαδόν με τοίχους στα κοινόχρηστα' }),
  anochi_m2: Object.freeze({ timi: 0.05, perigrafi: 'ανοχή στους ελέγχους με άλλη πηγή, σε τ.μ.', pigi: 'προεπιλογή, χωρίς πηγή' }),
});
/** Οι βάσεις επιφάνειας: ποια βάση εμβαδών της εντολής `xiliosta` τους αντιστοιχεί. */
export const VASEIS = Object.freeze({
  mikto_axonas: Object.freeze({ xiliosta: 'mikto', perigrafi: 'κλειστή επιφάνεια με τους τοίχους, ως τον άξονα των μεσοτοιχιών, χωρίς θερμοπρόσοψη' }),
  katharo: Object.freeze({ xiliosta: 'katharo', perigrafi: 'καθαρή επιφάνεια δαπέδου, χωρίς τοίχους' }),
});
/** Τι μπορεί να είναι ένας χώρος που δεν ανήκει σε ακίνητο. Μόνο ο `koino` μοιράζεται. */
export const EIDI_XORON = Object.freeze(['koino', 'apothiki', 'thesi', 'den_metra']);
/** Σε ποιο πεδίο του χώρου κοιτά ένας κανόνας: όνομα, περιγραφή (LongName), είδος (ObjectType) ή όνομα ζώνης. */
const PEDIA_XOROY = { onoma: x => [x.onoma], perigrafi: x => [x.perigrafi], typos: x => [x.typos], zoni: x => x.zones };
const MOIRASMATA = ['orofos', 'ktirio'];

const antikeimeno = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const keimeno = v => typeof v === 'string' && v.trim() !== '';
const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const lista = v => Array.isArray(v);
const PARADOXES = {
  ekdosi_sxhmatos: v => v === 1, ergo: keimeno, xiliosta: keimeno, ktiria: v => lista(v) && v.length > 0, parametroi: antikeimeno, xoroi: lista, koinochrista: lista, akinita: lista,
  elegxos_emvadon: v => v === null || antikeimeno(v), perigrammata: lista,
};
const PROAIRETIKA = { parametroi: {}, koinochrista: [], akinita: [], elegxos_emvadon: null, perigrammata: [] };

/** Ελέγχει το αρχείο παραδοχών και συμπληρώνει ό,τι είναι προαιρετικό. Άγνωστο πεδίο ή τιμή χωρίς πηγή = σφάλμα. */
export function diavaseParadoxes(d) {
  const lathi = [];
  const des = (pou, x, sxhma, proairetika = []) => {
    if (!antikeimeno(x)) { lathi.push(`${pou}: δεν είναι αντικείμενο`); return; }
    for (const k of Object.keys(x)) if (!Object.hasOwn(sxhma, k)) lathi.push(`${pou}: άγνωστο πεδίο «${k}»`);
    for (const [k, f] of Object.entries(sxhma)) if (Object.hasOwn(x, k) ? !f(x[k]) : !proairetika.includes(k)) lathi.push(`${pou}: λείπει ή δεν στέκει το «${k}»`);
  };
  if (!antikeimeno(d)) throw new Error('παραδοχές: δεν είναι αντικείμενο JSON');
  const p = { ...PROAIRETIKA, ...d };
  des('παραδοχές', p, PARADOXES);
  if (lathi.length) throw new Error(lathi.join(' · '));
  p.ktiria.forEach((k, n) => des(`ktiria[${n}]`, k, { kodikos: keimeno, ifc: keimeno, orofoi: v => antikeimeno(v) && Object.values(v).every(Number.isInteger) }));
  for (const [k, v] of Object.entries(p.parametroi)) {
    if (!Object.hasOwn(PROEPILOGES, k)) lathi.push(`parametroi: άγνωστη παράμετρος «${k}»`);
    else des(`parametroi.${k}`, v, { timi: t => typeof t === typeof PROEPILOGES[k].timi, pigi: keimeno });
  }
  p.xoroi.forEach((x, n) => {
    des(`xoroi[${n}]`, x, { pedio: v => typeof v === 'string' && Object.hasOwn(PEDIA_XOROY, v), protypo: keimeno, eidos: v => EIDI_XORON.includes(v), pigi: keimeno });
    try { new RegExp(x.protypo, 'u'); } catch { lathi.push(`xoroi[${n}]: το πρότυπο δεν είναι έγκυρη κανονική έκφραση`); }
  });
  p.koinochrista.forEach((x, n) => des(`koinochrista[${n}]`, x, { guid: keimeno, moirasma: v => MOIRASMATA.includes(v), m2: v => arithmos(v) && v > 0, pigi: keimeno }, ['moirasma', 'm2']));
  p.akinita.forEach((x, n) => des(`akinita[${n}]`, x, { kodikos: keimeno, eidos: keimeno, xoris_meridio_orofoy: keimeno }, ['eidos', 'xoris_meridio_orofoy']));
  if (p.elegxos_emvadon) des('elegxos_emvadon', p.elegxos_emvadon, { pigi: keimeno, m2: v => antikeimeno(v) && Object.values(v).every(arithmos), dektes_diafores: v => antikeimeno(v) && Object.values(v).every(keimeno) }, ['dektes_diafores']);
  p.perigrammata.forEach((x, n) => des(`perigrammata[${n}]`, x, { ktirio: keimeno, orofos: Number.isInteger, m2: v => arithmos(v) && v > 0, pigi: keimeno }));
  if (lathi.length) throw new Error(lathi.join(' · '));
  return p;
}
const parametroi = p => Object.entries(PROEPILOGES).map(([id, x]) => ({ id, timi: x.timi, perigrafi: x.perigrafi, pigi: x.pigi, ...p.parametroi[id] }));

// ---------- είσοδος από το μοντέλο ----------
/** Τα πεδία των ευρημάτων «λείπει» της εντολής `xiliosta` που αφορούν την επιφάνεια. Τα άλλα (πρόσοψη κ.ά.) δεν χρειάζονται εδώ. */
const PEDIA_EMVADOY = new Set(['ifc.eidi_xoron', 'orofoi_ifc', 'emvado', 'kleisto_m2', 'epipeda', 'ktirio']);
const ZONI_DOMATION = 'ΔΩΜΑΤΙΑ';   // η ζώνη με τα δωμάτια ενός ακινήτου, όπως τη γράφει το pagonis-bim: «ΔΩΜΑΤΙΑ <κωδικός>»
/** Ανήκει ο χώρος σε ακίνητο; Όταν το όνομά του ή μια ζώνη του έχει μέσα ολόκληρο τον κωδικό («Χ-01», «Χ-01 ΑΠ-1», «ΔΩΜΑΤΙΑ Χ-01», όχι «Χ-011»). */
function anhkeiSeAkinito(kodikoi) {
  const kodikas = kodikoi.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), re = new RegExp(`(?<![\\p{L}\\d.-])(?:${kodikas})(?![\\p{L}\\d]|\\.\\d)`, 'u');
  return x => [x.onoma, ...x.zones].some(o => re.test(o));
}

/** Ο κανόνας των παραδοχών που λέει τι είναι ένας χώρος. */
const kanonasXorou = (p, x) => p.xoroi.find(r => PEDIA_XOROY[r.pedio](x).some(v => new RegExp(r.protypo, 'u').test(v)));
/** Οι αποθήκες ενός ακινήτου: της εντολής `xiliosta` αν τις έχει, αλλιώς οι χώροι του μοντέλου που έχουν τον κωδικό του και κανόνα
 *  «apothiki». Δωμάτιο μέσα στο ακίνητο που λέγεται αποθήκη δεν είναι τέτοια: μετρά ήδη στα δωμάτιά του. Μόνο για ενημέρωση. */
function apothikesAkinitoy(kod, dilomenes, xoroi, p) {
  if (dilomenes.length) return dilomenes.map(a => ({ kodikos: a.kodikos, m2: a.emvado_m2 === null ? null : m2(klasma(a.emvado_m2)) }));
  const diko = anhkeiSeAkinito([kod]);
  return xoroi.filter(x => diko(x) && !x.zones.includes(`${ZONI_DOMATION} ${kod}`) && kanonasXorou(p, x)?.eidos === 'apothiki')
    .map(x => ({ kodikos: x.onoma || x.guid, m2: x.emvada.NetFloorArea === null ? null : m2(klasma(x.emvada.NetFloorArea)) })).sort((a, b) => (a.kodikos < b.kodikos ? -1 : 1));
}

/** Οι κοινόχρηστοι χώροι ενός κτιρίου, και ό,τι δεν μπόρεσε να κριθεί. */
function koinochristaKtirioy(k, xoroi, p, { orofoiMeAkinita, koinaApo, posotita, einaiAkinitoy, leipei }) {
  const ap = [];
  for (const x of xoroi.filter(y => !einaiAkinitoy(y))) {
    const onoma = [x.onoma, x.perigrafi].filter(Boolean).join(' · ') || x.guid, kanonas = kanonasXorou(p, x);
    const lathos = (keim, diorthosi) => leipei.push({ antikeimeno: `${k.kodikos}, χώρος ${onoma}`, keimeno: keim, diorthosi });
    if (!kanonas) { lathos('δεν ανήκει σε ακίνητο και κανένας κανόνας δεν λέει τι είναι', 'παραδοχές, «xoroi»'); continue; }
    if (kanonas.eidos !== 'koino') continue;
    if (!Object.hasOwn(k.orofoi, x.orofos ?? '')) { lathos(`ο όροφος «${x.orofos}» δεν έχει αριθμό`, 'παραδοχές, «ktiria.orofoi»'); continue; }
    const orofos = k.orofoi[x.orofos], dilosi = p.koinochrista.find(d => d.guid === x.guid), emvado = dilosi?.m2 ?? x.emvada[posotita];
    if (emvado === null) lathos('λείπει το εμβαδόν', `μοντέλο, ${posotita} του χώρου`);
    const proepilogi = orofos >= koinaApo && orofoiMeAkinita.has(orofos) ? 'orofos' : 'ktirio';
    ap.push({
      guid: x.guid, kodikos: x.onoma, onoma: x.perigrafi, ktirio: k.kodikos, orofos, emvado: emvado === null ? null : klasma(emvado), moirasma: dilosi?.moirasma ?? proepilogi,
      pigi: dilosi ? `παραδοχή: ${dilosi.pigi}` : `μοντέλο, ${posotita}`, apoMontelo: dilosi?.m2 === undefined,
    });
  }
  return ap.sort((x, y) => x.orofos - y.orofos || (x.kodikos < y.kodikos ? -1 : x.kodikos > y.kodikos ? 1 : x.guid < y.guid ? -1 : 1));
}

const kleidiOrofon = g => g.epipeda.map(e => e.orofos).join(',');
const sygkriseOrofoys = (x, y) => Math.max(...x) - Math.max(...y) || x[0] - y[0];

/**
 * Ο πίνακας από τα δεδομένα.
 * @param {{ paradoxes: object, xiliosta: object, montela: Map<string, object>, piges: object[] }} d
 *   paradoxes: από τη diavaseParadoxes · xiliosta: το JSON της εντολής `xiliosta` · montela: κωδικός κτιρίου → οι χώροι του IFC (xoroiIfc)
 */
export function ypologise({ paradoxes: p, xiliosta: x, montela, piges }) {
  const par = parametroi(p), timi = id => par.find(r => r.id === id).timi, vasi = VASEIS[timi('vasi_epifaneias')];
  if (!vasi) throw new Error(`vasi_epifaneias: άγνωστη βάση «${timi('vasi_epifaneias')}»`);
  if (x.vasi_emvadou.kodikos !== vasi.xiliosta) throw new Error(`τα εμβαδά του xiliosta είναι «${x.vasi_emvadou.kodikos}», ενώ η βάση ζητά «${vasi.xiliosta}»: δεν ανακατεύονται`);
  const kodikoiKt = p.ktiria.map(k => k.kodikos), xena = [...new Set(x.katoikies.map(k => k.ktirio))].filter(k => k !== null && !kodikoiKt.includes(k));
  if (new Set(kodikoiKt).size !== kodikoiKt.length || xena.length) throw new Error(`κτίρια διπλά ή χωρίς παραδοχές: ${xena.join(', ') || kodikoiKt.join(', ')}`);
  const posotita = timi('posotita_koinon');
  if (!POSOTITES.includes(posotita)) throw new Error(`posotita_koinon: άγνωστο εμβαδόν «${posotita}»`);
  for (const [k, m] of montela) if (!x.piges.some(g => g.sha256 === m.sha256)) throw new Error(`κτίριο ${k}: τα κοινόχρηστα βγαίνουν από άλλο μοντέλο από αυτό των ακινήτων. Ξανατρέξε την εντολή xiliosta στο ίδιο IFC.`);
  const gnosta = new Set(x.katoikies.map(k => k.kodikos)), agnosta = [...p.akinita.map(a => a.kodikos), ...Object.keys(p.elegxos_emvadon?.m2 ?? {}), ...Object.keys(p.elegxos_emvadon?.dektes_diafores ?? {})].filter(k => !gnosta.has(k));
  if (agnosta.length) throw new Error(`παραδοχές για ακίνητα που δεν υπάρχουν στο μοντέλο: ${[...new Set(agnosta)].join(', ')}`);

  const leipei = [], paradoxes = [], elegxoi = [], anochi = klasma(timi('anochi_m2'));
  for (const e of x.evrimata.filter(y => y.eidos === 'leipei' && PEDIA_EMVADOY.has(y.pedio))) leipei.push({ antikeimeno: e.antikeimeno, keimeno: e.keimeno, diorthosi: 'μοντέλο ή είσοδος της εντολής xiliosta' });

  // Ακίνητα: E ανά επίπεδο, από το μοντέλο.
  const grammes = x.katoikies.filter(k => k.ktirio !== null).map(k => {
    const dil = p.akinita.find(a => a.kodikos === k.kodikos), epipeda = [...k.epipeda].sort((a, b) => a.orofos - b.orofos).map(e => ({ orofos: e.orofos, E: e.kleisto_m2 === null ? null : klasma(e.kleisto_m2), S: MIDEN }));
    if (!epipeda.length && !leipei.some(l => l.antikeimeno === k.kodikos)) leipei.push({ antikeimeno: k.kodikos, keimeno: 'δεν έχει κανέναν χώρο με εμβαδόν', diorthosi: 'μοντέλο' });
    for (const e of epipeda) if (e.E === null && !leipei.some(l => l.antikeimeno === k.kodikos)) leipei.push({ antikeimeno: k.kodikos, keimeno: `${onomaOrofoy(e.orofos)}: λείπει το εμβαδόν`, diorthosi: 'μοντέλο' });
    const katharo = montela.get(k.ktirio).xoroi.filter(y => y.zones.includes(`${ZONI_DOMATION} ${k.kodikos}`)).map(y => y.emvada.NetFloorArea);
    return {
      kodikos: k.kodikos, ktirio: k.ktirio, eidos: dil?.eidos ?? (epipeda.length > 1 ? 'μεζονέτα' : 'διαμέρισμα'), epipeda, exairesi: dil?.xoris_meridio_orofoy ?? null, simeioseis: [],
      enimerosi: {
        katharo_m2: katharo.length && katharo.every(v => v !== null) ? m2(athr(katharo, klasma)) : null, hmiypaithrioi_m2: k.hmiypaithrioi_m2 === null ? null : m2(klasma(k.hmiypaithrioi_m2)), exostes_m2: k.exostes_m2 === null ? null : m2(klasma(k.exostes_m2)),
        apothikes: apothikesAkinitoy(k.kodikos, x.apothikes.filter(a => a.katoikia === k.kodikos), montela.get(k.ktirio).xoroi, p), theseis: x.theseis.filter(t => t.katoikia === k.kodikos).map(t => t.kodikos),
      },
    };
  });
  for (const k of x.katoikies.filter(y => y.ktirio === null)) if (!leipei.some(l => l.antikeimeno === k.kodikos)) leipei.push({ antikeimeno: k.kodikos, keimeno: 'λείπει το κτίριο', diorthosi: 'μοντέλο' });
  if (!grammes.length) throw new Error('κανένα ακίνητο με κτίριο');
  const adeia = kodikoiKt.filter(k => !grammes.some(g => g.ktirio === k));
  if (adeia.length) throw new Error(`κτίριο χωρίς ακίνητα στις παραδοχές: ${adeia.join(', ')}`);

  // Έλεγχος με άλλη πηγή: το ίδιο ακίνητο δεν γράφεται με άλλα τ.μ. σε άλλη καρτέλα.
  const el = p.elegxos_emvadon;
  if (!el) elegxoi.push({ onoma: 'Ίδια τ.μ. με τους Ελέγχους', ok: null, keimeno: 'Δεν δόθηκαν τα εμβαδά των Ελέγχων, δεν συγκρίθηκε.' });
  else {
    const kakes = [], xoris = grammes.filter(g => !Object.hasOwn(el.m2, g.kodikos)).map(g => g.kodikos);
    for (const g of grammes.filter(y => Object.hasOwn(el.m2, y.kodikos) && y.epipeda.every(e => e.E !== null))) {
      const E = athr(g.epipeda, e => e.E), d = mion(E, klasma(el.m2[g.kodikos]));
      if (sygk(apol(d), anochi) <= 0) continue;
      const keim = `το μοντέλο γράφει ${keimenoM2(E)} τ.μ., οι Έλεγχοι ${keimenoM2(klasma(el.m2[g.kodikos]))}`, logos = el.dektes_diafores?.[g.kodikos];
      kakes.push(g.kodikos);
      if (logos) { paradoxes.push(`${g.kodikos}: ${keim}. Δεκτό: ${logos}`); g.simeioseis.push(`${keim}. ${logos}`); } else leipei.push({ antikeimeno: g.kodikos, keimeno: keim, diorthosi: 'μοντέλο, ή δεκτή διαφορά στις παραδοχές, με λόγο' });
    }
    const apla = kakes.filter(k => !el.dektes_diafores?.[k]);
    elegxoi.push({ onoma: 'Ίδια τ.μ. με τους Ελέγχους', ok: apla.length ? false : kakes.length || xoris.length ? null : true, keimeno: `${kakes.length ? `Διαφέρουν: ${kakes.join(', ')}.` : 'Καμία διαφορά.'}${xoris.length ? ` Χωρίς σύγκριση: ${xoris.join(', ')}.` : ''} Πηγή: ${el.pigi}` });
  }

  // Κοινόχρηστα: από το μοντέλο, με το μοίρασμα της προεπιλογής ή της παραδοχής.
  const koina = p.ktiria.flatMap(k => koinochristaKtirioy(k, montela.get(k.kodikos).xoroi, p, {
    orofoiMeAkinita: new Set(grammes.filter(g => g.ktirio === k.kodikos && !g.exairesi).flatMap(g => g.epipeda.map(e => e.orofos))), koinaApo: timi('koina_orofoy_apo'), posotita, einaiAkinitoy: anhkeiSeAkinito([...gnosta]), leipei,
  }));
  const xenaGuid = p.koinochrista.filter(d => !koina.some(k => k.guid === d.guid)).map(d => d.guid);
  if (xenaGuid.length) throw new Error(`παραδοχή για χώρο που δεν είναι κοινόχρηστος του μοντέλου: ${xenaGuid.join(', ')}`);
  if (vasi.xiliosta === 'mikto' && posotita === 'NetFloorArea' && koina.some(k => k.apoMontelo)) paradoxes.push('Τα κοινόχρηστα του μοντέλου μετρήθηκαν χωρίς τους τοίχους τους, ενώ τα ακίνητα με τους τοίχους.');
  for (const d of p.koinochrista) { const k = koina.find(y => y.guid === d.guid); paradoxes.push(`${k.ktirio}, ${k.onoma || k.kodikos}: ${d.pigi}`); }
  const dilomena = x.evrimata.filter(y => y.eidos === 'proeidopoiisi' && PEDIA_EMVADOY.has(y.pedio));
  for (const k of new Set(dilomena.map(y => y.keimeno))) paradoxes.push(`${[...new Set(dilomena.filter(y => y.keimeno === k).map(y => y.antikeimeno))].join(', ')}: ${k}`);

  for (const o of p.perigrammata) {
    const mesa = [...grammes.filter(g => g.ktirio === o.ktirio).flatMap(g => g.epipeda.filter(e => e.orofos === o.orofos).map(e => e.E)), ...koina.filter(k => k.ktirio === o.ktirio && k.orofos === o.orofos).map(k => k.emvado)];
    const onoma = `Περίγραμμα ορόφου, ${o.ktirio} ${onomaOrofoy(o.orofos)}`;
    if (!mesa.length || mesa.includes(null)) { elegxoi.push({ onoma, ok: null, keimeno: 'Δεν κρίνεται, γιατί λείπει εμβαδόν.' }); continue; }
    const s = athr(mesa, v => v), d = mion(s, klasma(o.m2)), ok = sygk(apol(d), anochi) <= 0;
    const keim = `ακίνητα και κοινόχρηστα ${keimenoM2(s)} τ.μ., περίγραμμα ${keimenoM2(klasma(o.m2))}`;
    elegxoi.push({ onoma, ok, keimeno: `${ok ? 'Κλείνει' : 'Δεν κλείνει'}: ${keim}. Πηγή: ${o.pigi}` });
    if (!ok) leipei.push({ antikeimeno: `${o.ktirio}, ${onomaOrofoy(o.orofos)}`, keimeno: `δεν κλείνει ο όροφος: ${keim}`, diorthosi: 'μοντέλο' });
  }

  // Μοίρασμα. Με έστω ένα εμβαδόν να λείπει αλλάζει ο παρονομαστής όλων, άρα δεν βγαίνει κανένα μερίδιο.
  const ok = !leipei.length, tou = k => grammes.filter(g => g.ktirio === k), koinaTou = (k, m) => koina.filter(y => y.ktirio === k && y.moirasma === m);
  const orofoi = p.ktiria.flatMap(({ kodikos: k }) => [...new Set(tou(k).flatMap(g => g.epipeda.map(e => e.orofos)))].sort((a, b) => a - b).map(o => {
    const mesa = tou(k).filter(g => !g.exairesi).flatMap(g => g.epipeda.filter(e => e.orofos === o)), k2 = koinaTou(k, 'orofos').filter(y => y.orofos === o);
    return { ktirio: k, orofos: o, E: mesa.some(e => e.E === null) ? null : athr(mesa, e => e.E), koina: k2.some(y => y.emvado === null) ? null : athr(k2, y => y.emvado) };
  }));
  for (const y of koina.filter(k => k.moirasma === 'orofos')) if (!orofoi.some(o => o.ktirio === y.ktirio && o.orofos === y.orofos && (o.E === null || o.E.a > 0n))) throw new Error(`${y.ktirio}, ${y.onoma || y.kodikos}: μοιράζεται στον όροφο, αλλά κανένα ακίνητο του ορόφου δεν παίρνει μερίδιο`);
  if (ok) {
    for (const { kodikos: k } of p.ktiria) {
      for (const g of tou(k)) {
        for (const e of g.epipeda) { const o = orofoi.find(y => y.ktirio === k && y.orofos === e.orofos); e.S = g.exairesi || !o.koina.a ? MIDEN : dia(epi(e.E, o.koina), o.E); }
        g.E = athr(g.epipeda, e => e.E); g.S = athr(g.epipeda, e => e.S);
      }
      const M = athr(koinaTou(k, 'ktirio'), y => y.emvado), vasiM = athr(tou(k), g => syn(g.E, g.S));
      for (const g of tou(k)) { g.M = dia(epi(syn(g.E, g.S), M), vasiM); g.T = syn(syn(g.E, g.S), g.M); }
    }
    const moirasmena = athr(grammes, g => syn(g.S, g.M)), ola = athr(koina, y => y.emvado);
    if (sygk(moirasmena, ola) !== 0) throw new Error('σφάλμα υπολογισμού: δεν μοιράστηκαν ακριβώς όλα τα κοινόχρηστα');
  }
  for (const g of grammes) {
    if (g.exairesi) { g.simeioseis.push(`Χωρίς μερίδιο κλιμακοστασίου: ${g.exairesi}`); paradoxes.push(`${g.kodikos}: χωρίς μερίδιο κλιμακοστασίου. ${g.exairesi}`); }
    else if (ok && !g.S.a) g.simeioseis.push('Στη στάθμη του δεν μοιράζονται κοινόχρηστα ορόφου. Παίρνει μόνο μερίδιο κτιρίου.');
  }

  // Ποσοστά και σύνολα.
  const pk = new Map(), ps = new Map();
  if (ok) {
    for (const { kodikos: k } of p.ktiria) for (const [kod, v] of posostaMeYpoloipo(tou(k).map(g => [g.kodikos, g.T]))) pk.set(kod, v);
    for (const [kod, v] of posostaMeYpoloipo(grammes.map(g => [g.kodikos, g.T]))) ps.set(kod, v);
  }
  const pos = (gr, m) => (ok ? deka(gr.reduce((s, g) => s + m.get(g.kodikos), 0n)) : null);
  const synola = gr => ({ E: gr.every(g => g.epipeda.length && g.epipeda.every(e => e.E !== null)) ? m2(athr(gr, g => athr(g.epipeda, e => e.E))) : null, S: ok ? m2(athr(gr, g => g.S)) : null, M: ok ? m2(athr(gr, g => g.M)) : null, T: ok ? m2(athr(gr, g => g.T)) : null });
  const omades = [], seira = [];
  for (const { kodikos: k } of p.ktiria) {
    const kleidia = [...new Set(tou(k).map(kleidiOrofon))].map(s => (s === '' ? [] : s.split(',').map(Number))).filter(l => l.length).sort(sygkriseOrofoys);
    for (const l of kleidia) {
      const gr = tou(k).filter(g => kleidiOrofon(g) === l.join(',')).sort((a, b) => (a.kodikos < b.kodikos ? -1 : 1));
      omades.push({ ktirio: k, orofoi: l, plithos: gr.length, ...synola(gr), pososto_ktirioy: pos(gr, pk), pososto_synoloy: pos(gr, ps) });
      seira.push(...gr);
    }
  }
  if (seira.length !== grammes.length) throw new Error(`ακίνητα χωρίς όροφο: ${grammes.filter(g => !g.epipeda.length).map(g => g.kodikos).join(', ')}`);

  return {
    ergo: p.ergo, katastasi: !ok ? 'ellipis' : paradoxes.length ? 'me_paradoxi' : 'pliris', methodos: { ...METHODOS }, vasi: { kodikos: timi('vasi_epifaneias'), perigrafi: vasi.perigrafi },
    piges, parametroi: par, paradoxes, leipei, elegxoi_pigis: elegxoi,
    koinochrista: koina.map(({ emvado, apoMontelo, ...y }) => ({ ...y, m2: m2(emvado) })),
    orofoi: orofoi.map(o => ({ ...o, E: m2(o.E), koina: m2(o.koina) })),
    grammes: seira.map(g => ({
      kodikos: g.kodikos, ktirio: g.ktirio, eidos: g.eidos, epipeda: g.epipeda.map(e => ({ orofos: e.orofos, E: m2(e.E), S: ok ? m2(e.S) : null })), ...synola([g]),
      pososto_ktirioy: pos([g], pk), pososto_synoloy: pos([g], ps), simeioseis: g.simeioseis, enimerosi: g.enimerosi,
    })),
    omades,
    ktiria: p.ktiria.map(({ kodikos: k }) => ({ ktirio: k, plithos: tou(k).length, ...synola(tou(k)), pososto_ktirioy: pos(tou(k), pk), pososto_synoloy: pos(tou(k), ps) })),
    geniko: { plithos: grammes.length, ...synola(grammes), pososto_synoloy: pos(grammes, ps) },
  };
}
