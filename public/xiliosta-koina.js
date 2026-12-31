// Χιλιοστά: ο ΕΝΑΣ έλεγχος του αποτελέσματος που βγάζει η εντολή `xiliosta` του pagonis-bim (ADR-0011 εκεί, ADR-0025 εδώ).
// Τον χρησιμοποιούν και η σελίδα (xiliosta-fortotis.js) και το ανέβασμα (scripts/xiliosta.mjs). Εδώ δεν υπολογίζεται κανένα
// χιλιοστό: ελέγχεται μόνο ότι το αποτέλεσμα στέκει. Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο.

// 1: ακέραια χιλιοστά. 3: δεκαδικά, με `dekadika` (0, 1, 2) σε κάθε πίνακα. Το 2 είναι το πακέτο του pososta-koina.js.
export const EKDOSEIS_SXHMATOS = Object.freeze([1, 3]);
export const ORIO_JSON = 2_000_000;   // ίδιο με το database.rules.json (χαρακτήρες)
export const SIMANSI = 'ΣΧΕΔΙΟ. Ισχύει μόνο ό,τι υπογραφεί στον συμβολαιογράφο';

/** Οι καταστάσεις της εντολής: ετικέτα και κλάση σήματος (.k-sima). Καμία δεν λέγεται «τελικό». */
export const KATASTASEIS = Object.freeze({
  protasi: Object.freeze({ etiketa: 'Πρόταση προς έλεγχο', sima: 'plirof' }),
  prosorino: Object.freeze({ etiketa: 'Προσωρινό, με καθαρά εμβαδά', sima: 'prosoxi' }),
  provlima: Object.freeze({ etiketa: 'Πρόβλημα, δεν χρησιμοποιείται', sima: 'sfalma' }),
  ellipes: Object.freeze({ etiketa: 'Ελλιπές, δεν βγαίνουν χιλιοστά', sima: 'sfalma' }),
});
export const EIDI_EVRIMATON = Object.freeze({ leipei: 'Τι λείπει', provlima: 'Προβλήματα', proeidopoiisi: 'Προσοχή' });

const keimeno = v => typeof v === 'string' && v.length <= 5000;
const kodikos = v => keimeno(v) && v.trim() !== '';
const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const thetikos = v => arithmos(v) && v >= 0;
const plithos = v => Number.isInteger(v) && v >= 0;
const logiko = v => typeof v === 'boolean';
const kodikoi = v => Array.isArray(v) && v.every(kodikos);
const i = f => v => v === null || f(v);
const antikeimeno = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const ena = o => v => typeof v === 'string' && Object.hasOwn(o, v);
/** Τιμή παραμέτρου: αριθμός, κείμενο, ή πίνακας έως δύο επιπέδων (π.χ. συντελεστής ορόφου ανά εμπορικότητα). */
const timi = (v, foliasma = 2) => arithmos(v) || keimeno(v) || logiko(v) || (foliasma > 0 && antikeimeno(v) && Object.values(v).every(x => timi(x, foliasma - 1)));

const EVRIMA = { eidos: ena(EIDI_EVRIMATON), antikeimeno: keimeno, pedio: keimeno, keimeno };
const PARAMETROS = { timi: v => timi(v), pigi: keimeno, perigrafi: keimeno, allaxe: logiko };
const KTIRIO = { kodikos, se: i(thetikos) };
const EPIPEDO = { orofos: Number.isInteger, kleisto_m2: i(thetikos), k_orofou: i(thetikos), k_orofou_pigi: keimeno, ginomeno: i(thetikos) };
const KATOIKIA = {
  kodikos, ktirio: i(kodikos), epipeda: Array.isArray, kleisto_m2: i(thetikos), k_mesos: i(thetikos), hmiypaithrioi_m2: i(thetikos),
  exostes_m2: i(thetikos), anoixtoi_isodynamo_m2: i(thetikos), prosopsi: i(keimeno), k_prosopsis: i(thetikos), k_megethous: thetikos,
  k_megethous_pigi: keimeno, k_poiotitas: thetikos, k_poiotitas_pigi: keimeno, w0: i(thetikos),
};
const APOTHIKI = { kodikos, ktirio: kodikos, katoikia: kodikos, emvado_m2: i(thetikos), se: i(thetikos), k_apothikis: i(thetikos), k_apothikis_pigi: keimeno, w: i(thetikos) };
const THESI = { kodikos, katoikia: i(kodikos), eidos: kodikos, oximata: i(plithos), emvado_m2: i(thetikos), k_thesis: thetikos, k_thesis_pigi: keimeno, w: i(thetikos) };
const THESI_METRA = { metroun: logiko, logos: keimeno, katoikies_xoris_thesi: kodikoi };
const PINAKAS_AKERAION = { kodikos: v => typeof v === 'string' && /^(?:P1|P[23]-.+)$/.test(v), titlos: keimeno, n: v => plithos(v) && v > 0, athroisma_varon: thetikos, athroisma: plithos, grammes: v => Array.isArray(v) && v.length > 0 };
/** Μερίδιο με το πολύ `d` δεκαδικά. Τα αθροίσματα γίνονται σε ακέραιες μονάδες (0,35 → 35), ποτέ σε δεκαδικούς. */
export const monades = (v, d) => Math.round(v * 10 ** d);
const meridio = d => v => thetikos(v) && monades(v, d) / 10 ** d === v;
/** Τα δεκαδικά των μεριδίων ενός πίνακα· το σχήμα 1 είχε μόνο ακέραια. */
export const dekadikaTou = p => p?.dekadika ?? 0;
const dekadikaOk = v => [0, 1, 2].includes(v);
const sxhmaPinaka = ekdosi => p => {
  const m = meridio(dekadikaOk(p?.dekadika) ? p.dekadika : 0);
  return { ...PINAKAS_AKERAION, athroisma: m, ...(ekdosi === 1 ? {} : { dekadika: dekadikaOk }), ...(p?.kodikos === 'P1' ? { ana_ktirio: v => antikeimeno(v) && Object.values(v).every(m) } : {}) };
};
const GRAMMI = { kodikos, ktirio: kodikos, varos: thetikos, akrives: thetikos, akeraio: thetikos, ypoloipo: thetikos, xiliosta: thetikos };
const sxhmaGrammis = p => {
  const m = meridio(dekadikaTou(p));
  return { ...(p.kodikos.startsWith('P3-') ? GRAMMI_ANELKYSTIRA : GRAMMI_VAROYS), akeraio: m, xiliosta: m };
};
const GRAMMI_VAROYS = { ...GRAMMI, eidos: ena({ katoikia: 1, apothiki: 1 }), demeni_me: i(kodikos), w0: i(thetikos), w_apothikon: thetikos, w_theseon: thetikos };
const GRAMMI_ANELKYSTIRA = { ...GRAMMI, eidos: ena({ katoikia: 1 }), kleisto_m2: thetikos, orofos_anelkystira: i(Number.isInteger), k_anelkystira: thetikos, k_anelkystira_pigi: keimeno };
const DIANOMI = { ktirio: kodikos, emvado_m2: i(thetikos), s_min_m2: thetikos, exairountai: kodikoi, grammes: Array.isArray };
const GRAMMI_DIANOMIS = { katoikia: kodikos, w0: i(thetikos), stoxos_m2: i(thetikos), sxediou_m2: i(thetikos), apoklisi_m2: i(arithmos) };
const APOTELESMA = {
  ekdosi_sxhmatos: v => EKDOSEIS_SXHMATOS.includes(v), simansi: kodikos, katastasi: ena(KATASTASEIS), ergo: keimeno, vasi_emvadou: antikeimeno, evrimata: Array.isArray, parametroi: antikeimeno,
  ktiria: Array.isArray, katoikies: v => Array.isArray(v) && v.length > 0, apothikes: Array.isArray, katoikies_xoris_apothiki: kodikoi, theseis: Array.isArray,
  thesi_metra: antikeimeno, pinakes: Array.isArray, simeiosi_p2a: keimeno, simeiosi_p4: keimeno, dianomes_apothikon: Array.isArray,
  sygkrisi_me_emvado: i(antikeimeno), piges: Array.isArray,
};

/** Τα λάθη του σχήματος (κενό = δεκτό). Και αντιφάσεις ανάμεσα στην κατάσταση και στο περιεχόμενο: ελλιπές με χιλιοστά δεν περνά. */
export function lathiSximatos(r) {
  if (!antikeimeno(r)) return ['το αποτέλεσμα δεν είναι αντικείμενο JSON'];
  if (!EKDOSEIS_SXHMATOS.includes(r.ekdosi_sxhmatos)) return [`ekdosi_sxhmatos: περίμενα ${EKDOSEIS_SXHMATOS.join(' ή ')}, βρήκα ${JSON.stringify(r.ekdosi_sxhmatos) ?? 'τίποτα'}`];
  const lathi = [];
  const des = (pou, x, sxhma) => {
    if (!antikeimeno(x)) { lathi.push(`${pou}: δεν είναι αντικείμενο`); return false; }
    const kaka = Object.entries(sxhma).filter(([k, f]) => !Object.hasOwn(x, k) || !f(x[k])).map(([k]) => k);
    const agnosta = Object.keys(x).filter(k => !Object.hasOwn(sxhma, k));   // κλειστό σχήμα (ADR-0035): άγνωστο πεδίο δεν φτάνει στη σελίδα
    if (kaka.length) lathi.push(`${pou}: λείπει ή δεν στέκει: ${kaka.join(', ')}`);
    if (agnosta.length) lathi.push(`${pou}: άγνωστο πεδίο: ${agnosta.join(', ')}`);
    return !kaka.length;
  };
  const lista = (pou, l, sxhma, meta = () => {}) => l.forEach((x, n) => { if (des(`${pou}[${n}]`, x, typeof sxhma === 'function' ? sxhma(x) : sxhma)) meta(x, `${pou}[${n}]`); });
  if (!des('αποτέλεσμα', r, APOTELESMA)) return lathi;
  des('vasi_emvadou', r.vasi_emvadou, { kodikos: ena({ mikto: 1, katharo: 1 }), perigrafi: keimeno });
  des('thesi_metra', r.thesi_metra, THESI_METRA);
  lista('evrimata', r.evrimata, EVRIMA);
  lista('piges', r.piges, { arxeio: keimeno, sha256: v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v) });
  for (const [k, p] of Object.entries(r.parametroi)) des(`parametroi.${k}`, p, PARAMETROS);
  lista('ktiria', r.ktiria, KTIRIO);
  lista('katoikies', r.katoikies, KATOIKIA, (k, pou) => lista(`${pou}.epipeda`, k.epipeda, EPIPEDO));
  lista('apothikes', r.apothikes, APOTHIKI);
  lista('theseis', r.theseis, THESI);
  lista('pinakes', r.pinakes, sxhmaPinaka(r.ekdosi_sxhmatos), (p, pou) => { const s = sxhmaGrammis(p); lista(`${pou}.grammes`, p.grammes, () => s); });
  lista('dianomes_apothikon', r.dianomes_apothikon, DIANOMI, (d, pou) => lista(`${pou}.grammes`, d.grammes, GRAMMI_DIANOMIS));
  if (r.sygkrisi_me_emvado) des('sygkrisi_me_emvado', r.sygkrisi_me_emvado, { titlos: keimeno, xiliosta: v => antikeimeno(v) && Object.values(v).every(meridio(dekadikaTou(r.pinakes[0]))) });
  if (lathi.length) return lathi;

  const exei = eidos => r.evrimata.some(e => e.eidos === eidos), P = r.pinakes.map(p => p.kodikos);
  if (exei('leipei') !== (r.katastasi === 'ellipes')) lathi.push('κατάσταση: «ellipes» ακριβώς όταν υπάρχει εύρημα «leipei»');
  if (r.katastasi === 'ellipes' && (P.length || r.sygkrisi_me_emvado)) lathi.push('κατάσταση: ελλιπές αποτέλεσμα δεν έχει χιλιοστά');
  if (r.katastasi !== 'ellipes' && P.filter(k => k === 'P1').length !== 1) lathi.push('πίνακες: λείπει ο P1');
  if (exei('provlima') && !['provlima', 'ellipes'].includes(r.katastasi)) lathi.push('κατάσταση: υπάρχει εύρημα «provlima» αλλά δεν δηλώνεται');
  if (r.katastasi === 'protasi' && r.vasi_emvadou.kodikos !== 'mikto') lathi.push('κατάσταση: πρόταση μόνο με μικτά εμβαδά');
  if (new Set(P).size !== P.length) lathi.push('πίνακες: διπλός κωδικός');
  return lathi;
}

const idia = (a, b) => a.length === b.length && new Set(a).size === a.length && a.every(x => b.includes(x));
const OLA6 = 2e-6;   // η εντολή γράφει έξι δεκαδικά: δύο στρογγυλεμένοι αριθμοί διαφέρουν το πολύ τόσο
const konta = (a, b, anochi = OLA6) => Math.abs(a - b) <= anochi;
const pin = p => p.kodikos.replace('P', 'Π');
const athr = (l, f) => l.reduce((s, x) => s + f(x), 0);

/** Τα αθροίσματα: κάθε πίνακας, τα βάρη του, τα μερικά ανά κτίριο και η σύγκριση με το εμβαδόν. → τι δεν βγαίνει. */
function lathiAthroismaton(r, p1) {
  const l = [];
  const d = dekadikaTou(p1), m = v => monades(v, d), ola = m(p1.n);
  if (r.parametroi.n?.timi !== p1.n) l.push(`η παράμετρος n δεν είναι ${p1.n}`);
  if ((r.parametroi.dekadika?.timi ?? 0) !== d) l.push(`η παράμετρος dekadika δεν είναι ${d}`);
  for (const p of r.pinakes) {
    if (p.n !== p1.n) l.push(`${pin(p)}: σύνολο ${p.n}, ενώ ο Π1 έχει ${p1.n}`);
    if (dekadikaTou(p) !== d) l.push(`${pin(p)}: ${dekadikaTou(p)} δεκαδικά, ενώ ο Π1 έχει ${d}`);
    if (athr(p.grammes, g => m(g.xiliosta)) !== m(p.n) || p.athroisma !== p.n) l.push(`${pin(p)}: δεν βγαίνει στο σύνολο ${p.n}`);
    if (!konta(athr(p.grammes, g => g.varos), p.athroisma_varon, OLA6 * (p.grammes.length + 1))) l.push(`${pin(p)}: το άθροισμα των βαρών`);
  }
  const ana = Object.entries(p1.ana_ktirio);
  if (!idia(ana.map(([k]) => k), r.ktiria.map(k => k.kodikos)) || ana.some(([k, v]) => athr(p1.grammes.filter(g => g.ktirio === k), g => m(g.xiliosta)) !== m(v))) l.push('τα μερικά αθροίσματα ανά κτίριο');
  const syg = r.sygkrisi_me_emvado?.xiliosta;
  if (syg && (!idia(Object.keys(syg), r.katoikies.map(k => k.kodikos)) || athr(Object.values(syg), m) !== ola)) l.push('η σύγκριση με το εμβαδόν');
  return l;
}

/** Κάθε γραμμή: το ακριβές ταιριάζει με το βάρος της (το βήμα «Μερίδιο») και είναι κομμένο μέρος + υπόλοιπο, και η μονάδα (1, 0,1 ή 0,01) που περισσεύει μόνο στα μεγαλύτερα υπόλοιπα. → οι γραμμές που δεν στέκουν. */
function lathiStroggylopoiisis(r) {
  return r.pinakes.flatMap(p => {
    const meridioOk = g => konta(g.akrives * p.athroisma_varon, p.n * g.varos, OLA6 * (p.n + p.athroisma_varon));
    const d = dekadikaTou(p), monada = 1 / 10 ** d;
    const kakes = p.grammes.filter(g => !meridioOk(g) || !konta(g.akrives, g.akeraio + g.ypoloipo) || g.ypoloipo > monada || ![0, 1].includes(monades(g.xiliosta, d) - monades(g.akeraio, d))).map(g => g.kodikos);
    const pire = p.grammes.filter(g => g.xiliosta > g.akeraio).map(g => g.ypoloipo), emeine = p.grammes.filter(g => g.xiliosta === g.akeraio).map(g => g.ypoloipo);
    if (!kakes.length && Math.min(...pire) < Math.max(...emeine) - OLA6) kakes.push('όχι στα μεγαλύτερα υπόλοιπα');
    return kakes.length ? [`${pin(p)}: ${kakes.join(', ')}`] : [];
  });
}

/** Ποιος είναι σε ποιον πίνακα, και αν κάθε γραμμή συμφωνεί με τα στοιχεία της ιδιοκτησίας της. → τι λείπει ή περισσεύει. */
function lathiIdioktision(r, p1) {
  const l = [], xorista = r.parametroi.apothikes_xiliosta?.timi === 'xorista', kodikoiTou = p => p.grammes.map(g => g.kodikos);
  const kat = new Map(r.katoikies.map(k => [k.kodikos, k])), apo = new Map(r.apothikes.map(a => [a.kodikos, a]));
  if (!idia(kodikoiTou(p1), [...r.katoikies, ...(xorista ? r.apothikes : [])].map(x => x.kodikos))) l.push('Π1: ιδιοκτησία λείπει, περισσεύει ή είναι διπλή');
  for (const g of p1.grammes) {
    const x = g.eidos === 'katoikia' ? kat.get(g.kodikos) : apo.get(g.kodikos);
    if (!x || x.ktirio !== g.ktirio || (g.eidos === 'katoikia' ? x.w0 !== g.w0 : x.w !== g.varos || x.katoikia !== g.demeni_me)) l.push(`Π1: η γραμμή ${g.kodikos} δεν συμφωνεί με τα στοιχεία της`);
  }
  const tou1 = new Map(p1.grammes.map(g => [g.kodikos, g]));
  const varosOk = g => g.eidos !== 'katoikia' || konta(g.w0 + g.w_apothikon + g.w_theseon, g.varos, 2 * OLA6);
  const idiaMe1 = g => ['varos', 'w0', 'w_apothikon', 'w_theseon', 'eidos', 'demeni_me'].every(f => g[f] === tou1.get(g.kodikos)?.[f]);
  // Ο όροφος χρήσης είναι στάθμη της κατοικίας. Χωρίς όροφο νόμιμα μόνο η εξαίρεση, και κατοικία σε πολλές στάθμες με δηλωμένο συντελεστή.
  const orofosOk = g => {
    const e = (kat.get(g.kodikos)?.epipeda ?? []).map(x => x.orofos);
    return g.orofos_anelkystira !== null ? e.includes(g.orofos_anelkystira) : e.length > 1 || (g.k_anelkystira === 0 && g.k_anelkystira_pigi.startsWith('εξαίρεση:'));
  };
  const anelkystiraOk = g => orofosOk(g) && g.kleisto_m2 === kat.get(g.kodikos)?.kleisto_m2 && konta(g.kleisto_m2 * g.k_anelkystira, g.varos, OLA6 * (1 + g.kleisto_m2 + g.k_anelkystira));
  for (const p of r.pinakes) {
    const stekei = p === p1 ? varosOk : p.kodikos.startsWith('P2-') ? g => idiaMe1(g) && varosOk(g) : anelkystiraOk;
    const kakes = p.grammes.filter(g => !stekei(g)).map(g => g.kodikos);
    if (kakes.length) l.push(`${pin(p)}: το βάρος δεν ταιριάζει με την ιδιοκτησία: ${kakes.join(', ')}`);
  }
  const ktiria = [...new Set(p1.grammes.map(g => g.ktirio))], p2 = r.pinakes.filter(p => p.kodikos.startsWith('P2-'));
  if (!idia(p2.map(p => p.kodikos), ktiria.map(k => `P2-${k}`))) l.push('Π2: όχι ένας για κάθε κτίριο με ιδιοκτησίες');
  for (const p of p2) if (!idia(kodikoiTou(p), p1.grammes.filter(g => `P2-${g.ktirio}` === p.kodikos).map(g => g.kodikos))) l.push(`${pin(p)}: όχι ακριβώς οι ιδιοκτησίες του κτιρίου`);
  for (const p of r.pinakes.filter(x => x.kodikos.startsWith('P3-'))) {
    const kt = p.grammes[0]?.ktirio;
    if (p.grammes.some(g => g.ktirio !== kt) || !idia(kodikoiTou(p), r.katoikies.filter(k => k.ktirio === kt).map(k => k.kodikos))) l.push(`${pin(p)}: όχι ακριβώς οι κατοικίες ενός κτιρίου`);
  }
  return l;
}

/** Μερίδιο με σταθερά δεκαδικά και κόμμα: (45.3, 2) → «45,30». */
export const grafiMeridio = (v, d) => v.toFixed(d).replace('.', ',');

/** Γραμμές του ίδιου πίνακα με ίδιο βάρος και άλλα χιλιοστά: [«P2-Β: Β-1 = 275, Β-2 = 274»]. */
function anisaIsa(r) {
  return r.pinakes.flatMap(p => [...new Set(p.grammes.map(g => g.varos))].map(v => p.grammes.filter(g => g.varos === v))
    .filter(l => new Set(l.map(g => g.xiliosta)).size > 1).map(l => `${pin(p)}: ${l.map(g => `${g.kodikos} = ${grafiMeridio(g.xiliosta, dekadikaTou(p))}`).join(', ')}`));
}

/** Οι έλεγχοι που βλέπει ο χρήστης: [{ onoma, ok: true | false | null, keimeno }]. null = δεν κρίνεται ή θέλει προσοχή.
 *  Το κείμενο του «Εντάξει» λέει μόνο ό,τι ελέγχθηκε. Κανένα χιλιοστό δεν υπολογίζεται: συγκρίνονται αριθμοί του αποτελέσματος. */
export function elegxoi(r) {
  const ap = [], vale = (onoma, ok, k) => ap.push({ onoma, ok, keimeno: k });
  const krine = (onoma, lathi, entaxei) => vale(onoma, !lathi.length, lathi.length ? `Δεν στέκει: ${lathi.join(' · ')}.` : entaxei);
  const p1 = r.pinakes.find(p => p.kodikos === 'P1');
  if (!p1) for (const o of ['Αθροίσματα', 'Στρογγυλοποίηση', 'Κάθε ιδιοκτησία μία φορά', 'Ίσο βάρος, ίσα χιλιοστά']) vale(o, null, 'Δεν υπάρχει πίνακας, γιατί λείπουν δεδομένα.');
  else {
    const plithosP = arxi => r.pinakes.filter(p => p.kodikos.startsWith(arxi)).length;
    krine('Αθροίσματα', lathiAthroismaton(r, p1), `Ακριβώς ${grafiMeridio(p1.n, dekadikaTou(p1))} σε καθέναν από τους ${r.pinakes.length} πίνακες. Βγαίνουν και τα βάρη, τα μερικά ανά κτίριο και η σύγκριση με το εμβαδόν.`);
    krine('Στρογγυλοποίηση', lathiStroggylopoiisis(r), 'Σε κάθε γραμμή το ακριβές ταιριάζει με το βάρος και χωρίζεται σωστά σε κομμένο μέρος και υπόλοιπο. Μία μονάδα παραπάνω πήραν μόνο τα μεγαλύτερα υπόλοιπα.');
    krine('Κάθε ιδιοκτησία μία φορά', lathiIdioktision(r, p1), `${p1.grammes.length} στον Π1. Π2 για καθένα από τα ${plithosP('P2-')} κτίρια με ιδιοκτησίες. ${plithosP('P3-')
      ? `Οι Π3 (${plithosP('P3-')}) έχουν όλες τις κατοικίες του κτιρίου τους.` : 'Κανένας Π3.'} Αν λείπει ολόκληρος Π3 δεν ελέγχεται: το αποτέλεσμα δεν γράφει ποιοι ανελκυστήρες υπάρχουν.`);
    const d = anisaIsa(r);
    vale('Ίσο βάρος, ίσα χιλιοστά', d.length ? null : true, d.length ? `Ίδιο βάρος αλλά άλλα χιλιοστά, από τη στρογγυλοποίηση. ${d.join(' · ')}.` : 'Σε κάθε πίνακα, γραμμές με ίδιο βάρος έχουν ίδια χιλιοστά.');
  }
  const ktirioTou = new Map(r.katoikies.map(k => [k.kodikos, k.ktirio]));
  const orfanes = r.apothikes.filter(a => !ktirioTou.has(a.katoikia) || ![null, a.ktirio].includes(ktirioTou.get(a.katoikia))).map(a => a.kodikos);
  const agnostes = r.apothikes.filter(a => ktirioTou.get(a.katoikia) === null).map(a => a.kodikos);
  vale('Κάθε αποθήκη δεμένη με κατοικία του κτιρίου της', orfanes.length ? false : agnostes.length ? null : true, orfanes.length ? `Όχι: ${orfanes.join(', ')}.`
    : agnostes.length ? `Δεν κρίνεται, γιατί λείπει το κτίριο της κατοικίας: ${agnostes.join(', ')}.` : r.apothikes.length ? `${r.apothikes.length} αποθήκες.` : 'Δεν υπάρχει αποθήκη.');
  const kakes = r.theseis.filter(t => t.katoikia !== null && !ktirioTou.has(t.katoikia)).map(t => t.kodikos), eleftheres = r.theseis.filter(t => t.katoikia === null).length;
  vale('Καμία θέση στάθμευσης σε αποθήκη', !kakes.length, kakes.length ? `Δεν ανήκουν σε κατοικία: ${kakes.join(', ')}.`
    : r.theseis.length ? `${r.theseis.length} θέσεις${eleftheres ? `, ${eleftheres} χωρίς κατοικία` : ''}.` : 'Δεν υπάρχει θέση.');
  return ap;
}

/** Διαβάζει και ελέγχει το κείμενο JSON. → το αποτέλεσμα, ή σφάλμα με όλα τα λάθη. */
export function diavaseApotelesma(json) {
  let r;
  try { r = JSON.parse(json); } catch (e) { throw new Error(`μη έγκυρο JSON (${e.message})`); }
  const lathi = lathiSximatos(r);
  if (!lathi.length) lathi.push(...elegxoi(r).filter(e => e.ok === false).map(e => `${e.onoma}: ${e.keimeno}`));
  if (lathi.length) throw new Error(lathi.slice(0, 12).join(' · ') + (lathi.length > 12 ? ` · και άλλα ${lathi.length - 12}` : ''));
  return r;
}
