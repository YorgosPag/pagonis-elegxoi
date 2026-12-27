// Χιλιοστά: ο ΕΝΑΣ έλεγχος του αποτελέσματος που βγάζει η εντολή `xiliosta` του pagonis-bim (ADR-0011 εκεί, ADR-0025 εδώ).
// Τον χρησιμοποιούν και η σελίδα (xiliosta-fortotis.js) και το ανέβασμα (scripts/xiliosta.mjs). Εδώ δεν υπολογίζεται κανένα
// χιλιοστό: ελέγχεται μόνο ότι το αποτέλεσμα στέκει. Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο.

export const EKDOSI_SXHMATOS = 1;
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
const PINAKAS = { kodikos: v => typeof v === 'string' && /^(?:P1|P[23]-.+)$/.test(v), titlos: keimeno, n: v => plithos(v) && v > 0, athroisma_varon: thetikos, athroisma: plithos, grammes: Array.isArray };
const GRAMMI = { kodikos, ktirio: kodikos, varos: thetikos, akrives: thetikos, akeraio: plithos, ypoloipo: thetikos, xiliosta: plithos };
const GRAMMI_AXIAS = { ...GRAMMI, eidos: ena({ katoikia: 1, apothiki: 1 }), demeni_me: i(kodikos), w0: i(thetikos), w_apothikon: thetikos, w_theseon: thetikos };
const GRAMMI_ANELKYSTIRA = { ...GRAMMI, kleisto_m2: thetikos, orofos_anelkystira: i(Number.isInteger), k_anelkystira: thetikos, k_anelkystira_pigi: keimeno };
const DIANOMI = { ktirio: kodikos, emvado_m2: i(thetikos), s_min_m2: thetikos, exairountai: kodikoi, grammes: Array.isArray };
const GRAMMI_DIANOMIS = { katoikia: kodikos, w0: i(thetikos), stoxos_m2: i(thetikos), sxediou_m2: i(thetikos), apoklisi_m2: i(arithmos) };
const APOTELESMA = {
  simansi: kodikos, katastasi: ena(KATASTASEIS), ergo: keimeno, vasi_emvadou: antikeimeno, evrimata: Array.isArray, parametroi: antikeimeno,
  ktiria: Array.isArray, katoikies: v => Array.isArray(v) && v.length > 0, apothikes: Array.isArray, katoikies_xoris_apothiki: kodikoi, theseis: Array.isArray,
  thesi_metra: antikeimeno, pinakes: Array.isArray, simeiosi_p2a: keimeno, simeiosi_p4: keimeno, dianomes_apothikon: Array.isArray,
  sygkrisi_me_emvado: i(antikeimeno), piges: Array.isArray,
};

/** Τα λάθη του σχήματος (κενό = δεκτό). Και αντιφάσεις ανάμεσα στην κατάσταση και στο περιεχόμενο: ελλιπές με χιλιοστά δεν περνά. */
export function lathiSximatos(r) {
  if (!antikeimeno(r)) return ['το αποτέλεσμα δεν είναι αντικείμενο JSON'];
  if (r.ekdosi_sxhmatos !== EKDOSI_SXHMATOS) return [`ekdosi_sxhmatos: περίμενα ${EKDOSI_SXHMATOS}, βρήκα ${JSON.stringify(r.ekdosi_sxhmatos) ?? 'τίποτα'}`];
  const lathi = [];
  const des = (pou, x, sxhma) => {
    if (!antikeimeno(x)) { lathi.push(`${pou}: δεν είναι αντικείμενο`); return false; }
    const kaka = Object.entries(sxhma).filter(([k, f]) => !Object.hasOwn(x, k) || !f(x[k])).map(([k]) => k);
    if (kaka.length) lathi.push(`${pou}: λείπει ή δεν στέκει: ${kaka.join(', ')}`);
    return !kaka.length;
  };
  const lista = (pou, l, sxhma, meta = () => {}) => l.forEach((x, n) => { if (des(`${pou}[${n}]`, x, sxhma)) meta(x, `${pou}[${n}]`); });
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
  lista('pinakes', r.pinakes, PINAKAS, (p, pou) => lista(`${pou}.grammes`, p.grammes, p.kodikos.startsWith('P3-') ? GRAMMI_ANELKYSTIRA : GRAMMI_AXIAS));
  lista('dianomes_apothikon', r.dianomes_apothikon, DIANOMI, (d, pou) => lista(`${pou}.grammes`, d.grammes, GRAMMI_DIANOMIS));
  if (r.sygkrisi_me_emvado) des('sygkrisi_me_emvado', r.sygkrisi_me_emvado, { titlos: keimeno, xiliosta: v => antikeimeno(v) && Object.values(v).every(plithos) });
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

/** Οι έλεγχοι που βλέπει ο χρήστης: [{ onoma, ok: true | false | null, keimeno }]. null = δεν κρίνεται ή θέλει προσοχή. */
export function elegxoi(r) {
  const ap = [], vale = (onoma, ok, k) => ap.push({ onoma, ok, keimeno: k });
  const p1 = r.pinakes.find(p => p.kodikos === 'P1'), xoris = 'Δεν υπάρχει πίνακας, γιατί λείπουν δεδομένα.';
  const kat = r.katoikies.map(k => k.kodikos), apo = r.apothikes.map(a => a.kodikos);
  const athr = g => g.reduce((s, x) => s + x.xiliosta, 0);
  if (!p1) for (const o of ['Άθροισμα κάθε πίνακα', 'Κάθε ιδιοκτησία μία φορά', 'Ίση αξία, ίσα χιλιοστά']) vale(o, null, xoris);
  else {
    const lathos = r.pinakes.filter(p => athr(p.grammes) !== p.n || p.athroisma !== p.n);
    vale('Άθροισμα κάθε πίνακα', !lathos.length, lathos.length ? `Δεν βγαίνει στο σύνολο: ${lathos.map(p => p.titlos).join(', ')}.`
      : `Ακριβώς ${p1.n} και στους ${r.pinakes.length} πίνακες.`);
    const xorista = r.parametroi.apothikes_xiliosta?.timi === 'xorista', sosta = idia(p1.grammes.map(g => g.kodikos), xorista ? [...kat, ...apo] : kat);
    const ktiria = r.pinakes.filter(p => p.kodikos.startsWith('P2-'))
      .every(p => idia(p.grammes.map(g => g.kodikos), p1.grammes.filter(g => `P2-${g.ktirio}` === p.kodikos).map(g => g.kodikos)));
    vale('Κάθε ιδιοκτησία μία φορά', sosta && ktiria, sosta && ktiria ? `${p1.grammes.length} γραμμές στον Π1, καθεμία μία φορά και στο κτίριό της.` : 'Ιδιοκτησία λείπει, περισσεύει ή είναι διπλή.');
    const d = r.evrimata.filter(e => e.eidos === 'proeidopoiisi' && e.pedio === 'xiliosta');
    vale('Ίση αξία, ίσα χιλιοστά', d.length ? null : true, d.length ? d.map(e => `${e.antikeimeno}: ${e.keimeno}`).join(' · ') : 'Καμία διαφορά από τη στρογγυλοποίηση.');
  }
  const ktirioTou = new Map(r.katoikies.map(k => [k.kodikos, k.ktirio]));
  const orfanes = r.apothikes.filter(a => !ktirioTou.has(a.katoikia) || (ktirioTou.get(a.katoikia) ?? a.ktirio) !== a.ktirio).map(a => a.kodikos);
  vale('Κάθε αποθήκη δεμένη με κατοικία του κτιρίου της', !orfanes.length, orfanes.length ? `Όχι: ${orfanes.join(', ')}.` : `${apo.length} αποθήκες.`);
  const kakes = r.theseis.filter(t => t.katoikia !== null && !ktirioTou.has(t.katoikia)).map(t => t.kodikos), eleftheres = r.theseis.filter(t => t.katoikia === null).length;
  vale('Καμία θέση στάθμευσης σε αποθήκη', !kakes.length, kakes.length ? `Δεν ανήκουν σε κατοικία: ${kakes.join(', ')}.` : `${r.theseis.length} θέσεις${eleftheres ? `, ${eleftheres} χωρίς κατοικία` : ''}.`);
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
