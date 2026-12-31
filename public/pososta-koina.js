// Πίνακας ποσοστών: ο ΕΝΑΣ έλεγχος των δεδομένων που βγάζει το scripts/pososta.mjs (ADR-0035). Τον χρησιμοποιούν το ίδιο το
// script πριν γράψει, το ανέβασμα (scripts/xiliosta.mjs) και η σελίδα (xiliosta-fortotis.js). Εδώ δεν υπολογίζεται κανένα
// ποσοστό: συγκρίνονται μόνο αριθμοί του αρχείου. Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο.
//
// Κόμβος /xiliosta/<έργο>, τρία σχήματα:
//   1, 3  το αποτέλεσμα της εντολής `xiliosta` του pagonis-bim, σκέτο (ADR-0025): 1 ακέραια χιλιοστά, 3 με δεκαδικά.
//   2     πακέτο { ekdosi_sxhmatos: 2, xiliosta: <αυτούσιο το σχήμα 1 ή 3, ή null>, pinakas_epifaneion: <ο πίνακας ποσοστών> }.
//
// Κλειστό σχήμα: κάθε άγνωστο πεδίο είναι σφάλμα. Έτσι δεν περνά οικονομικό στοιχείο, ούτε κατά λάθος.
import { diavaseApotelesma } from './xiliosta-koina.js';

export const EKDOSI_PAKETOY = 2;
export const METHODOS = Object.freeze({ id: 'analogia_epifaneias', ekdosi: '1.0.0' });
export const FRASI_EPIFANEION = 'Αναλογία επιφάνειας. Δεν είναι τα χιλιοστά του οικοπέδου.';

/** Οι καταστάσεις του πίνακα, χωριστές από των χιλιοστών: ετικέτα και κλάση σήματος (.k-sima). */
export const KATASTASEIS_EPIFANEION = Object.freeze({
  pliris: Object.freeze({ etiketa: 'Πλήρης, από το μοντέλο', sima: 'plirof' }),
  me_paradoxi: Object.freeze({ etiketa: 'Με παραδοχές', sima: 'prosoxi' }),
  ellipis: Object.freeze({ etiketa: 'Ελλιπής, δεν βγαίνουν ποσοστά', sima: 'sfalma' }),
});
export const MOIRASMATA = Object.freeze({ orofos: 'στα ακίνητα του ορόφου', ktirio: 'σε όλο το κτίριο' });

/** «Ισόγειο», «1ος», «Υπόγειο», «2ο υπόγειο». */
export const onomaOrofoy = n => (n === 0 ? 'Ισόγειο' : n > 0 ? `${n}ος` : n === -1 ? 'Υπόγειο' : `${-n}ο υπόγειο`);
/** Μία ή περισσότερες στάθμες: «1ος», «5ος – 6ος». */
export const onomaOrofon = l => l.map(onomaOrofoy).join(' – ');

// ---------- κανένα οικονομικό στοιχείο ----------
const aploi = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replaceAll('ς', 'σ');
const GLOBAL_ID = /(?<![0-9A-Za-z_$])[0-9A-Za-z_$]{22}(?![0-9A-Za-z_$])/g;   // ένα GlobalId του IFC μπορεί να έχει μέσα «$»
const OIKONOMIKA = Object.freeze({ pedio: /kost|cost|kerd|profit|esod|revenue|income|eyro|evro|euro|price|axia|polisi|poliseis|^timi_|^poso$|^posa$/i, nomisma: /[€£]|\$\s?\d|\d\s?\$|(?<![a-z])eur(?![a-z])|(?<![α-ω])(?:ευρω|κοστ(?:οσ|η|ουσ|ων)|κερδ(?:οσ|η|ουσ|ων)|εσοδ(?:ο|α|ων|ου)|τιμη (?:πωλησησ|μοναδασ|ανα)|προυπολογισμ(?:οσ|ου))(?![α-ω])/, axia: /(?<![α-ω])αξι(?:α|ασ|εσ|ων)(?![α-ω])/ });

/** Οικονομικά στοιχεία μέσα σε δεδομένα: ονόματα πεδίων και κείμενα. → [«διαδρομή: τι βρέθηκε»].
 *  `mono_poso`: δεν ελέγχει τη λέξη που η εντολή των χιλιοστών γράφει για το βάρος κάθε ιδιοκτησίας (δεν είναι ποσό). */
export function oikonomika(x, { mono_poso = false } = {}, pou = 'δεδομένα') {
  if (typeof x === 'string') {
    const t = aploi(x.replace(GLOBAL_ID, '')), v = OIKONOMIKA.nomisma.exec(t) ?? (mono_poso ? null : OIKONOMIKA.axia.exec(t));
    return v ? [`${pou}: «${v[0]}»`] : [];
  }
  if (typeof x !== 'object' || x === null) return [];
  return Object.entries(x).flatMap(([k, v]) => {
    const edo = `${pou}.${k}`;
    return [...(!Array.isArray(x) && OIKONOMIKA.pedio.test(k) ? [`${edo}: οικονομικό πεδίο`] : []), ...oikonomika(v, { mono_poso }, edo)];
  });
}

// ---------- σχήμα ----------
const keimeno = v => typeof v === 'string' && v.length <= 2000;
const kodikos = v => keimeno(v) && v.trim() !== '';
const orofos = v => Number.isInteger(v) && Math.abs(v) < 200;
const plithos = v => Number.isInteger(v) && v >= 0;
const lista = v => Array.isArray(v);
const gemati = v => lista(v) && v.length > 0;
const antikeimeno = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const ena = o => v => typeof v === 'string' && Object.hasOwn(o, v);
const i = f => v => v === null || f(v);
const m2 = v => typeof v === 'string' && /^\d{1,7}\.\d{2}$/.test(v);
const pososto = v => typeof v === 'string' && /^\d{1,3}\.\d{2}$/.test(v);
const sha = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

const ATHROISMATA = { E: i(m2), S: i(m2), M: i(m2), T: i(m2) };
const PINAKAS = {
  ergo: kodikos, katastasi: ena(KATASTASEIS_EPIFANEION), methodos: antikeimeno, vasi: antikeimeno, piges: gemati, parametroi: gemati, paradoxes: lista, leipei: lista,
  elegxoi_pigis: lista, koinochrista: lista, orofoi: gemati, grammes: gemati, omades: gemati, ktiria: gemati, geniko: antikeimeno,
};
const PIGI = { arxeio: kodikos, sha256: sha, rolos: kodikos };
const PARAMETROS = { id: kodikos, timi: v => keimeno(v) || (typeof v === 'number' && Number.isFinite(v)), perigrafi: keimeno, pigi: keimeno };
const LEIPEI = { antikeimeno: kodikos, keimeno: kodikos, diorthosi: keimeno };
const ELEGXOS = { onoma: kodikos, ok: v => v === null || typeof v === 'boolean', keimeno };
const KOINO = { guid: kodikos, kodikos: keimeno, onoma: keimeno, ktirio: kodikos, orofos, m2: i(m2), moirasma: ena(MOIRASMATA), pigi: keimeno };
const OROFOS = { ktirio: kodikos, orofos, E: i(m2), koina: i(m2) };
const EPIPEDO = { orofos, E: i(m2), S: i(m2) };
const ENIMEROSI = { katharo_m2: i(m2), hmiypaithrioi_m2: i(m2), exostes_m2: i(m2), apothikes: lista, theseis: v => lista(v) && v.every(kodikos) };
const APOTHIKI = { kodikos, m2: i(m2) };
const GRAMMI = {
  kodikos, ktirio: kodikos, eidos: kodikos, epipeda: gemati, ...ATHROISMATA, pososto_ktirioy: i(pososto), pososto_synoloy: i(pososto),
  simeioseis: v => lista(v) && v.every(kodikos), enimerosi: antikeimeno,
};
const OMADA = { ktirio: kodikos, orofoi: v => gemati(v) && v.every(orofos), plithos, ...ATHROISMATA, pososto_ktirioy: i(pososto), pososto_synoloy: i(pososto) };
const KTIRIO = { ktirio: kodikos, plithos, ...ATHROISMATA, pososto_ktirioy: i(pososto), pososto_synoloy: i(pososto) };
const GENIKO = { plithos, ...ATHROISMATA, pososto_synoloy: i(pososto) };

/** Τα λάθη του σχήματος (κενό = δεκτό). Πεδίο που λείπει, που δεν στέκει ή που είναι άγνωστο ονομάζεται. */
export function lathiSximatosEpifaneion(p) {
  const lathi = [];
  const des = (pou, x, sxhma) => {
    if (!antikeimeno(x)) { lathi.push(`${pou}: δεν είναι αντικείμενο`); return false; }
    const kaka = Object.entries(sxhma).filter(([k, f]) => !Object.hasOwn(x, k) || !f(x[k])).map(([k]) => k), agnosta = Object.keys(x).filter(k => !Object.hasOwn(sxhma, k));
    if (kaka.length) lathi.push(`${pou}: λείπει ή δεν στέκει: ${kaka.join(', ')}`);
    if (agnosta.length) lathi.push(`${pou}: άγνωστο πεδίο: ${agnosta.join(', ')}`);
    return !kaka.length;
  };
  const kathe = (pou, l, sxhma, meta = () => {}) => l.forEach((x, n) => { if (des(`${pou}[${n}]`, x, sxhma)) meta(x, `${pou}[${n}]`); });
  if (!des('pinakas_epifaneion', p, PINAKAS)) return lathi;
  if (des('methodos', p.methodos, { id: kodikos, ekdosi: kodikos }) && (p.methodos.id !== METHODOS.id || p.methodos.ekdosi.split('.')[0] !== METHODOS.ekdosi.split('.')[0])) lathi.push(`methodos: άγνωστη μέθοδος ${p.methodos.id} ${p.methodos.ekdosi}`);
  des('vasi', p.vasi, { kodikos, perigrafi: kodikos });
  kathe('piges', p.piges, PIGI);
  kathe('parametroi', p.parametroi, PARAMETROS);
  if (!p.paradoxes.every(kodikos)) lathi.push('paradoxes: μόνο κείμενα');
  kathe('leipei', p.leipei, LEIPEI);
  kathe('elegxoi_pigis', p.elegxoi_pigis, ELEGXOS);
  kathe('koinochrista', p.koinochrista, KOINO);
  kathe('orofoi', p.orofoi, OROFOS);
  kathe('grammes', p.grammes, GRAMMI, (g, pou) => {
    kathe(`${pou}.epipeda`, g.epipeda, EPIPEDO);
    if (des(`${pou}.enimerosi`, g.enimerosi, ENIMEROSI)) kathe(`${pou}.enimerosi.apothikes`, g.enimerosi.apothikes, APOTHIKI);
  });
  kathe('omades', p.omades, OMADA);
  kathe('ktiria', p.ktiria, KTIRIO);
  des('geniko', p.geniko, GENIKO);
  return lathi;
}

// ---------- έλεγχοι: μόνο συγκρίσεις αριθμών του ίδιου του αρχείου ----------
const ek = s => Math.round(Number(s) * 100);   // εκατοστά της μονάδας, ακέραια: «26.18» → 2618
const athr = (l, f) => l.reduce((s, x) => s + f(x), 0);
const STILES = ['E', 'S', 'M', 'T'], PEDIA_APOTELESMATOS = ['S', 'M', 'T'], OLA_100 = 10000;
const idioiOrofoi = (a, b) => a.length === b.length && a.every((x, n) => x === b[n]);
/** Κάθε αριθμός είναι στρογγυλεμένος μόνος του: ένα άθροισμα n αριθμών απέχει το πολύ μισό εκατοστό για τον καθένα. */
const stekei = (a, b, n) => Math.abs(a - b) <= (n + 1) / 2 + 1e-6;
/** a × β ÷ γ από στρογγυλεμένους αριθμούς: { timi, anochi }. `n…`: πόσοι στρογγυλεμένοι όροι αθροίστηκαν στον καθένα (μισό εκατοστό ο
 *  καθένας), και μισό για το ίδιο το αποτέλεσμα. Σταθερή ανοχή θα απέρριπτε σωστούς πίνακες μικρών κτιρίων. */
const analogia = (a, b, g, na, nb, ng) => ({ timi: a * b / g, anochi: 0.005 * (1 + na * b / g + nb * a / g + ng * a * b / (g * g)) * 1.001 + 1e-6 });

function lathiKatastasis(p) {
  const l = [], seires = [...p.grammes, ...p.omades, ...p.ktiria, p.geniko], exei = x => PEDIA_APOTELESMATOS.some(k => x[k] !== null) || (x.pososto_ktirioy ?? null) !== null || x.pososto_synoloy !== null;
  if ((p.katastasi === 'ellipis') !== (p.leipei.length > 0)) l.push('ελλιπής ακριβώς όταν λείπει κάτι');
  if (p.katastasi !== 'ellipis' && p.elegxoi_pigis.some(e => e.ok === false)) l.push('δεν κλείνει έλεγχος της πηγής, ενώ δεν δηλώνεται ελλιπής');
  if (p.katastasi === 'pliris' && p.paradoxes.length) l.push('πλήρης, ενώ υπάρχουν παραδοχές');
  if (p.katastasi === 'me_paradoxi' && !p.paradoxes.length) l.push('με παραδοχές, χωρίς καμία παραδοχή');
  if (p.katastasi === 'ellipis') {
    if (seires.some(exei) || p.grammes.some(g => g.epipeda.some(e => e.S !== null))) l.push('ελλιπής πίνακας με μερίδια ή ποσοστά');
  } else if (seires.some(x => STILES.some(k => x[k] === null) || x.pososto_synoloy === null || x.pososto_ktirioy === null)
    || p.grammes.some(g => g.epipeda.some(e => e.E === null || e.S === null)) || p.koinochrista.some(k => k.m2 === null) || p.orofoi.some(o => o.E === null || o.koina === null)) l.push('λείπει αριθμός, ενώ δεν δηλώνεται ελλιπής');
  return l;
}

function lathiSynthesis(p) {
  const l = [], kod = p.grammes.map(g => g.kodikos), kt = p.ktiria.map(k => k.ktirio);
  if (new Set(kod).size !== kod.length) l.push('διπλός κωδικός ακινήτου');
  if (new Set(kt).size !== kt.length || [...p.grammes, ...p.omades, ...p.orofoi, ...p.koinochrista].some(x => !kt.includes(x.ktirio))) l.push('κτίριο διπλό ή άγνωστο');
  if (new Set(p.koinochrista.map(k => k.guid)).size !== p.koinochrista.length) l.push('διπλός κοινόχρηστος χώρος');
  const tis = o => p.grammes.filter(g => g.ktirio === o.ktirio && idioiOrofoi(g.epipeda.map(e => e.orofos), o.orofoi));
  if (p.omades.some(o => tis(o).length !== o.plithos || !o.plithos) || athr(p.omades, o => o.plithos) !== p.grammes.length) l.push('οι ομάδες δεν έχουν κάθε ακίνητο μία φορά');
  if (p.ktiria.some(k => p.grammes.filter(g => g.ktirio === k.ktirio).length !== k.plithos || !k.plithos) || p.geniko.plithos !== p.grammes.length) l.push('το πλήθος των ακινήτων');
  return l;
}

function lathiArithmon(p) {
  const l = [], tou = k => p.grammes.filter(g => g.ktirio === k.ktirio);
  for (const g of p.grammes) {
    if (!stekei(ek(g.E), athr(g.epipeda, e => ek(e.E)), g.epipeda.length) || !stekei(ek(g.S), athr(g.epipeda, e => ek(e.S)), g.epipeda.length) || !stekei(ek(g.T), ek(g.E) + ek(g.S) + ek(g.M), 3)) l.push(`${g.kodikos}: τα τ.μ. της γραμμής`);
  }
  const synola = [...p.omades.map(o => [`${o.ktirio} ${onomaOrofon(o.orofoi)}`, o, tou(o).filter(g => idioiOrofoi(g.epipeda.map(e => e.orofos), o.orofoi))]), ...p.ktiria.map(k => [k.ktirio, k, tou(k)]), ['γενικό', p.geniko, p.grammes]];
  for (const [onoma, s, gr] of synola) for (const k of STILES) if (!stekei(ek(s[k]), athr(gr, g => ek(g[k])), gr.length)) l.push(`σύνολο ${onoma}, ${k}`);
  return l;
}

function lathiKoinochriston(p) {
  const l = [];
  for (const k of p.ktiria) {
    const koina = m => p.koinochrista.filter(x => x.ktirio === k.ktirio && x.moirasma === m), gr = p.grammes.filter(g => g.ktirio === k.ktirio), orofoi = p.orofoi.filter(o => o.ktirio === k.ktirio);
    for (const [m, st] of [['orofos', 'S'], ['ktirio', 'M']]) if (!stekei(ek(k[st]), athr(koina(m), x => ek(x.m2)), koina(m).length)) l.push(`${k.ktirio}: δεν μοιράστηκαν ακριβώς όσα κοινόχρηστα πάνε ${MOIRASMATA[m]}`);
    for (const o of orofoi) {
      const tou = koina('orofos').filter(x => x.orofos === o.orofos);
      if (!stekei(ek(o.koina), athr(tou, x => ek(x.m2)), tou.length)) l.push(`${k.ktirio} ${onomaOrofoy(o.orofos)}: τα κοινόχρηστα του ορόφου`);
    }
    for (const x of koina('orofos')) if (!orofoi.some(o => o.orofos === x.orofos)) l.push(`${k.ktirio} ${onomaOrofoy(x.orofos)}: κοινόχρηστο ορόφου χωρίς όροφο`);
    const vasi = Number(k.E) + Number(k.S), mer = athr(koina('ktirio'), x => Number(x.m2));
    for (const g of gr) {
      for (const e of g.epipeda) {
        const o = orofoi.find(x => x.orofos === e.orofos), s = o && Number(o.E) ? analogia(Number(e.E), Number(o.koina), Number(o.E), 1, 1, 1) : { timi: 0, anochi: 0 };
        if (ek(e.S) !== 0 && Math.abs(Number(e.S) - s.timi) > s.anochi) l.push(`${g.kodikos}: το μερίδιο κλιμακοστασίου`);
      }
      const m = analogia(Number(g.E) + Number(g.S), mer, vasi, 2, koina('ktirio').length, 2);
      if (Math.abs(Number(g.M) - m.timi) > m.anochi) l.push(`${g.kodikos}: το μερίδιο κοινοχρήστων`);
    }
  }
  return l;
}

function lathiPososton(p) {
  // Μία μονάδα από το μεγαλύτερο υπόλοιπο, και ό,τι αλλάζουν στο πηλίκο τα δύο στρογγυλεμένα τ.μ.
  const l = [], monada = (g, T, k) => Math.abs(ek(g[k]) - OLA_100 * Number(g.T) / T) > 1 + OLA_100 * 0.005 * (1 + Number(g.T) / T) / T * 1.001 + 1e-6;
  for (const k of p.ktiria) {
    const gr = p.grammes.filter(g => g.ktirio === k.ktirio);
    if (athr(gr, g => ek(g.pososto_ktirioy)) !== OLA_100 || ek(k.pososto_ktirioy) !== OLA_100) l.push(`${k.ktirio}: το ποσοστό κτιρίου δεν βγαίνει 100,00`);
    if (athr(gr, g => ek(g.pososto_synoloy)) !== ek(k.pososto_synoloy)) l.push(`${k.ktirio}: το ποσοστό στο σύνολο`);
    for (const g of gr) if (monada(g, Number(k.T), 'pososto_ktirioy')) l.push(`${g.kodikos}: το ποσοστό κτιρίου δεν ταιριάζει με τα τ.μ.`);
  }
  if (athr(p.grammes, g => ek(g.pososto_synoloy)) !== OLA_100 || ek(p.geniko.pososto_synoloy) !== OLA_100) l.push('το ποσοστό στο σύνολο δεν βγαίνει 100,00');
  for (const g of p.grammes) if (monada(g, Number(p.geniko.T), 'pososto_synoloy')) l.push(`${g.kodikos}: το ποσοστό στο σύνολο δεν ταιριάζει με τα τ.μ.`);
  for (const o of p.omades) {
    const gr = p.grammes.filter(g => g.ktirio === o.ktirio && idioiOrofoi(g.epipeda.map(e => e.orofos), o.orofoi));
    for (const k of ['pososto_ktirioy', 'pososto_synoloy']) if (athr(gr, g => ek(g[k])) !== ek(o[k])) l.push(`${o.ktirio} ${onomaOrofon(o.orofoi)}: άθροισμα ποσοστών`);
  }
  return l;
}

function elegxoiArxeiou(p) {
  const ap = [], krine = (onoma, l, entaxei) => ap.push({ onoma, ok: !l.length, keimeno: l.length ? `Δεν στέκει: ${[...new Set(l)].join(' · ')}.` : entaxei });
  krine('Κατάσταση', lathiKatastasis(p), KATASTASEIS_EPIFANEION[p.katastasi].etiketa + '.');
  krine('Κάθε ακίνητο μία φορά', lathiSynthesis(p), `${p.grammes.length} ακίνητα σε ${p.ktiria.length === 1 ? 'ένα κτίριο' : `${p.ktiria.length} κτίρια`}.`);
  if (p.katastasi === 'ellipis' || ap.some(e => e.ok === false)) {
    for (const onoma of ['Τετραγωνικά', 'Κοινόχρηστα', 'Ποσοστά']) ap.push({ onoma, ok: null, keimeno: 'Δεν κρίνεται, γιατί λείπουν δεδομένα.' });
  } else {
    krine('Τετραγωνικά', lathiArithmon(p), 'Κάθε γραμμή και κάθε σύνολο βγαίνει, με τη στρογγύλευση στο εκατοστό.');
    krine('Κοινόχρηστα', lathiKoinochriston(p), `Και οι ${p.koinochrista.length} χώροι μοιράστηκαν ακριβώς μία φορά.`);
    krine('Ποσοστά', lathiPososton(p), 'Ακριβώς 100,00 σε κάθε κτίριο και στο σύνολο.');
    const isa = [...new Set(p.grammes.map(g => `${g.ktirio}|${g.T}`))].map(k => p.grammes.filter(g => `${g.ktirio}|${g.T}` === k)).filter(l => new Set(l.map(g => g.pososto_ktirioy)).size > 1 || new Set(l.map(g => g.pososto_synoloy)).size > 1);
    if (isa.length) ap.push({ onoma: 'Ίδια επιφάνεια, ίδιο ποσοστό', ok: null, keimeno: `Διαφέρουν κατά 0,01 από τη στρογγύλευση, για να βγει ακριβώς 100,00: ${isa.map(l => l.map(g => g.kodikos).join(', ')).join(' · ')}.` });
  }
  return ap;
}
/** Οι έλεγχοι που βλέπει ο χρήστης, μαζί με όσους έκανε το script πάνω στην πηγή: [{ onoma, ok: true | false | null, keimeno }].
 *  null = δεν κρίνεται ή θέλει προσοχή. */
export const elegxoiEpifaneion = p => [...elegxoiArxeiou(p), ...p.elegxoi_pigis];

function apaitise(lathi) {
  if (lathi.length) throw new Error(lathi.slice(0, 12).join(' · ') + (lathi.length > 12 ? ` · και άλλα ${lathi.length - 12}` : ''));
}

/** Διαβάζει και ελέγχει ό,τι έχει ο κόμβος. → { xiliosta: αποτέλεσμα ή null, epifaneies: πίνακας ή null }, ή σφάλμα με όλα τα λάθη. */
export function diavasePaketo(json) {
  let r;
  try { r = JSON.parse(json); } catch (e) { throw new Error(`μη έγκυρο JSON (${e.message})`); }
  if (r?.ekdosi_sxhmatos !== EKDOSI_PAKETOY) {
    apaitise(oikonomika(r, { mono_poso: true }));
    return { xiliosta: diavaseApotelesma(json), epifaneies: null };
  }
  const agnosta = Object.keys(r).filter(k => !['ekdosi_sxhmatos', 'xiliosta', 'pinakas_epifaneion'].includes(k));
  apaitise([
    ...agnosta.map(k => `πακέτο: άγνωστο πεδίο: ${k}`), ...(Object.hasOwn(r, 'xiliosta') ? [] : ['πακέτο: λείπει το xiliosta (γράψε null αν δεν υπάρχει)']),
    ...oikonomika(r.pinakas_epifaneion, {}, 'pinakas_epifaneion'), ...oikonomika(r.xiliosta, { mono_poso: true }, 'xiliosta'), ...lathiSximatosEpifaneion(r.pinakas_epifaneion),
  ]);
  apaitise(elegxoiArxeiou(r.pinakas_epifaneion).filter(e => e.ok === false).map(e => `${e.onoma}: ${e.keimeno}`));
  return { xiliosta: r.xiliosta === null ? null : diavaseApotelesma(JSON.stringify(r.xiliosta)), epifaneies: r.pinakas_epifaneion };
}
