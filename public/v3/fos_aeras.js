// ΦΩΣ-ΑΕΡΑΣ-01 (ADR-0030): η μορφή «φωτισμός και αερισμός ανά χώρο». ΕΝΑΣ κώδικας για το ανέβασμα (scripts/montela_etoimasia.mjs)
// και για τις δύο σελίδες: έλεγχος αρχείου, ένωση των δύο μελετών, συνολική κατάσταση χώρου, σύγκριση έκδοσης με το 3D.
// Κλειδί κάθε χώρου: το GlobalId του IfcSpace (ISO 16739, IFC 4.3). Κάθε έλεγχος γράφει τιμή, όριο, διάταξη και παραδοχές,
// όπως τα «Requirements» του IDS και οι κανόνες του Solibri. Χωρίς DOM και χωρίς three.js, για να ελέγχεται με τεστ.
import { idioKtirio, kanonikopoiisi } from './idio_ktirio.js';

export const EKDOSI_SXIMATOS = 2;
/** Ανοχή στο εμβαδό του ίδιου χώρου ανάμεσα στα δύο αρχεία (m²). */
export const ANOXI_EMVADOU = 0.01;
const EPS = 1e-9;

const elegxos = (onoma, syntomo, monada, meleti, sygkrisi = 'min') => Object.freeze({ onoma, syntomo, monada, meleti, sygkrisi });
/** Οι έλεγχοι, με τη σειρά που φαίνονται. Η μονάδα και η φορά της σύγκρισης είναι σταθερές ανά κωδικό. */
export const EIDI_ELEGXOU = Object.freeze({
  fysikos_fotismos: elegxos('Φυσικός φωτισμός', 'Φυσικό φως', '%', 'fotismos'),
  fotismos_klimakostasiou: elegxos('Φυσικός φωτισμός κλιμακοστασίου', 'Φως σκάλας', 'm²', 'fotismos'),
  fysikos_aerismos: elegxos('Φυσικός αερισμός', 'Φυσικός αέρας', '%', 'aerismos'),
  aerismos_klimakostasiou: elegxos('Φυσικός αερισμός κλιμακοστασίου', 'Αέρας σκάλας', 'm²', 'aerismos'),
  stathmi_fotismou: elegxos('Στάθμη τεχνητού φωτισμού', 'Φωτιστικά', 'lx', 'fotismos'),
  isxys_fotismou: elegxos('Ισχύς φωτισμού ανά τ.μ.', 'Ισχύς', 'W/m²', 'fotismos', 'max'),
  nopos_aeras: elegxos('Νωπός αέρας', 'Νωπός', 'm³/h', 'aerismos'),
  apagogi: elegxos('Απαγωγή αέρα', 'Απαγωγή', 'm³/h', 'aerismos'),
});
/** Τι πρέπει να απαντά κάθε μελέτη για κάθε χώρο: ακριβώς ένας κωδικός από κάθε ομάδα (έλεγχος ή «δεν απαιτείται»). */
export const YPOXREOTIKES_OMADES = Object.freeze({
  fotismos: [['fysikos_fotismos', 'fotismos_klimakostasiou'], ['stathmi_fotismou'], ['isxys_fotismou']],
  aerismos: [['fysikos_aerismos', 'aerismos_klimakostasiou'], ['nopos_aeras'], ['apagogi']],
});
const PROTHEMA = Object.freeze({ fotismos: 'fot_', aerismos: 'aer_' });
export const MELETES = Object.freeze(['fotismos', 'aerismos']);
/** Από τη χειρότερη στην καλύτερη. leipei_* = ο χώρος έχει απαντήσεις μόνο της άλλης μελέτης: ποτέ πράσινος. */
export const SEIRA_KATASTASEON = Object.freeze(['ektos', 'prosoxi', 'den_elegxthike', 'leipei_fotismos', 'leipei_aerismos', 'entaxei', 'den_apaiteitai']);
const GRAPTES = new Set(['ektos', 'prosoxi', 'den_elegxthike', 'entaxei']);
export const GLOBAL_ID = /^[0-3][0-9A-Za-z_$]{21}$/;
const PEDIA_XOROU = ['orofos', 'akinito', 'koinoxristo', 'onoma', 'eidos'];

const antikeimeno = x => !!x && typeof x === 'object' && !Array.isArray(x);
const keimeno = x => typeof x === 'string' && x.trim() !== '';
const arithmos = x => typeof x === 'number' && Number.isFinite(x);
const lista = x => (Array.isArray(x) ? x : []);
/** Μόνο ό,τι γράφει το ίδιο το αντικείμενο: όνομα όπως «constructor» δεν βρίσκει τα κληρονομημένα του Object.prototype. */
const diko = (o, k) => (antikeimeno(o) && Object.hasOwn(o, k) ? o[k] : undefined);

/** Τηρεί η τιμή το όριο; */
export const tirei = ({ timi, orio, sygkrisi }) => (sygkrisi === 'max' ? timi <= orio + EPS : timi >= orio - EPS);
/** Σχετικό περιθώριο ως το όριο: αρνητικό = δεν τηρείται· το μικρότερο είναι το δυσμενέστερο. */
const perithorio = (timi, orio, sygkrisi) => (sygkrisi === 'max' ? orio - timi : timi - orio) / (Math.abs(orio) || 1);

function elegxeElegxo(c, d, pou, lathos) {
  const o = diko(EIDI_ELEGXOU, c?.kodikos);
  if (!o) { lathos(`${pou}: άγνωστος κωδικός ελέγχου «${c?.kodikos}»`); return; }
  const p = `${pou}, ${c.kodikos}`;
  if (o.meleti !== d.meleti) lathos(`${p}: τον κωδικό τον γράφει η άλλη μελέτη (${o.meleti})`);
  if (c.monada !== o.monada) lathos(`${p}: μονάδα «${c.monada}» αντί για «${o.monada}»`);
  if (c.sygkrisi !== o.sygkrisi) lathos(`${p}: sygkrisi «${c.sygkrisi}» αντί για «${o.sygkrisi}»`);
  if (!GRAPTES.has(c.katastasi)) { lathos(`${p}: άγνωστη κατάσταση «${c.katastasi}»`); return; }
  const t = diko(d.diataxeis, c.diataxi);
  if (!t) lathos(`${p}: η διάταξη «${c.diataxi}» δεν υπάρχει στο diataxeis`);
  if (!Array.isArray(c.paradoxes)) lathos(`${p}: λείπει η λίστα paradoxes (κενή αν δεν υπάρχουν)`);
  for (const k of lista(c.paradoxes)) if (!keimeno(d.paradoxes?.[k])) lathos(`${p}: η παραδοχή «${k}» δεν υπάρχει στο paradoxes`);
  for (const k of ['timi', 'orio']) if (c[k] !== null && !arithmos(c[k])) lathos(`${p}: το ${k} δεν είναι αριθμός ούτε null`);
  if ((c.katastasi === 'prosoxi' || c.katastasi === 'den_elegxthike') && !keimeno(c.simeiosi)) lathos(`${p}: η κατάσταση ${c.katastasi} θέλει simeiosi`);
  const metrimeno = arithmos(c.timi) && arithmos(c.orio);
  if (c.katastasi === 'den_elegxthike') {
    if (metrimeno) lathos(`${p}: έχει τιμή και όριο, άρα δεν είναι den_elegxthike`);
  } else if (!metrimeno) lathos(`${p}: η κατάσταση ${c.katastasi} θέλει τιμή και όριο`);
  else if (tirei({ ...c, sygkrisi: o.sygkrisi })) {
    if (c.katastasi === 'ektos') lathos(`${p}: η τιμή ${c.timi} τηρεί το όριο ${c.orio}, δεν είναι ektos`);
  } else {
    // Κόκκινο μόνο για υποχρεωτική διάταξη· σύσταση που δεν τηρείται = το πολύ κίτρινο
    const prepei = t?.ypoxreotiki === false ? 'prosoxi' : 'ektos';
    if (t && c.katastasi !== prepei) lathos(`${p}: η τιμή ${c.timi} δεν τηρεί το όριο ${c.orio} και η διάταξη ${t.ypoxreotiki === false ? 'είναι σύσταση' : 'είναι υποχρεωτική'}, άρα ${prepei} και όχι ${c.katastasi}`);
  }
  if (o.monada === '%' && arithmos(c.orio) && c.orio > 0 && c.orio < 1) lathos(`${p}: όριο ${c.orio} %· τα ποσοστά γράφονται 10 και όχι 0.10`);
  if (c.analysi !== undefined) elegxeAnalysi(c, o, p, metrimeno, lathos);
}

function elegxeAnalysi(c, o, p, metrimeno, lathos) {
  if (!Array.isArray(c.analysi) || !c.analysi.length) { lathos(`${p}: το analysi είναι λίστα με τουλάχιστον ένα στοιχείο, αλλιώς παραλείπεται`); return; }
  if (!c.analysi.every(a => keimeno(a?.onoma) && arithmos(a.timi) && arithmos(a.orio))) { lathos(`${p}: κάθε στοιχείο του analysi έχει onoma, timi, orio`); return; }
  if (!metrimeno) return;
  if (!c.analysi.some(a => Math.abs(a.timi - c.timi) < EPS && Math.abs(a.orio - c.orio) < EPS)) lathos(`${p}: το timi / orio δεν είναι κανένα από τα στοιχεία του analysi`);
  const xeirotero = Math.min(...c.analysi.map(a => perithorio(a.timi, a.orio, o.sygkrisi)));
  if (perithorio(c.timi, c.orio, o.sygkrisi) > xeirotero + EPS) lathos(`${p}: το timi / orio δεν είναι το δυσμενέστερο του analysi`);
}

function elegxeXoro(gid, x, d, ktiria, lathos) {
  const pou = `${gid} «${x?.onoma ?? '?'}»`;
  if (!GLOBAL_ID.test(gid)) lathos(`${pou}: το κλειδί δεν είναι GlobalId IFC (22 χαρακτήρες)`);
  if (!antikeimeno(x)) { lathos(`${pou}: δεν είναι αντικείμενο`); return; }
  if (!ktiria.has(kanonikopoiisi(x.ktirio))) lathos(`${pou}: το κτίριο «${x.ktirio}» δεν υπάρχει στο pigi.ktiria`);
  if (typeof x.orofos !== 'string' || !/^[A-Za-z0-9_-]{1,20}$/.test(x.orofos)) lathos(`${pou}: ο όροφος είναι κείμενο, π.χ. "1" ή "-1"`);
  if (typeof x.koinoxristo !== 'boolean' || (x.akinito !== null && !keimeno(x.akinito)) || x.koinoxristo !== (x.akinito === null)) {
    lathos(`${pou}: κοινόχρηστο ακριβώς όταν το akinito είναι null`);
  }
  if (!keimeno(x.onoma)) lathos(`${pou}: λείπει το όνομα`);
  if (x.eidos !== 'kyrios' && x.eidos !== 'voithitikos') lathos(`${pou}: eidos «${x.eidos}» αντί για kyrios ή voithitikos`);
  if (!arithmos(x.emvado_m2) || x.emvado_m2 <= 0) lathos(`${pou}: μη έγκυρο emvado_m2`);
  if (!Array.isArray(x.elegxoi)) lathos(`${pou}: λείπει η λίστα elegxoi`);
  if (x.den_apaitountai !== undefined && !Array.isArray(x.den_apaitountai)) lathos(`${pou}: το den_apaitountai είναι λίστα`);
  for (const c of lista(x.elegxoi)) elegxeElegxo(c, d, pou, lathos);
  for (const c of lista(x.den_apaitountai)) {
    const o = diko(EIDI_ELEGXOU, c?.kodikos), p = `${pou}, ${c?.kodikos} (δεν απαιτείται)`;
    if (!o) { lathos(`${p}: άγνωστος κωδικός ελέγχου`); continue; }
    if (o.meleti !== d.meleti) lathos(`${p}: τον κωδικό τον γράφει η άλλη μελέτη (${o.meleti})`);
    if (!keimeno(c.logos)) lathos(`${p}: λείπει ο λόγος`);
    if (c.diataxi !== undefined && !diko(d.diataxeis, c.diataxi)) lathos(`${p}: η διάταξη «${c.diataxi}» δεν υπάρχει στο diataxeis`);
    if ((c.timi === undefined) !== (c.monada === undefined)) lathos(`${p}: timi και monada πάνε μαζί`);
    else if (c.timi !== undefined && (!arithmos(c.timi) || c.monada !== o.monada)) lathos(`${p}: θέλει αριθμό σε «${o.monada}»`);
  }
  const kodikoi = [...lista(x.elegxoi), ...lista(x.den_apaitountai)].map(c => c?.kodikos);
  for (const omada of YPOXREOTIKES_OMADES[d.meleti] ?? []) {
    const n = kodikoi.filter(k => omada.includes(k)).length;
    if (n !== 1) lathos(`${pou}: ${n ? 'πάνω από μία' : 'καμία'} απάντηση για ${omada.join(' ή ')} (ένας έλεγχος ή ένα «δεν απαιτείται»)`);
  }
}

/** Έλεγχος ενός αρχείου μελέτης (fotismos.json ή aerismos.json). → λίστα σφαλμάτων, κενή όταν είναι σωστό. */
export function elegxeArxeio(d) {
  const sf = [], lathos = m => sf.push(m);
  if (!antikeimeno(d)) return ['δεν είναι αντικείμενο JSON'];
  if (d.ekdosi_sximatos !== EKDOSI_SXIMATOS) lathos(`ekdosi_sximatos ${d.ekdosi_sximatos} αντί για ${EKDOSI_SXIMATOS}`);
  if (!MELETES.includes(d.meleti)) return [...sf, `meleti «${d.meleti}» αντί για fotismos ή aerismos`];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.imerominia))) lathos('imerominia σε μορφή 2026-01-31');
  const kt = lista(d.pigi?.ktiria);
  if (!kt.length) lathos('λείπει το pigi.ktiria');
  for (const k of kt) if (!keimeno(k?.ktirio) || !keimeno(k?.arxeio) || !/^[0-9a-f]{64}$/.test(String(k?.sha256))) lathos(`pigi.ktiria: μη έγκυρη εγγραφή «${k?.ktirio}»`);
  const ktiria = new Set(kt.map(k => kanonikopoiisi(k?.ktirio)));
  if (ktiria.size !== kt.length) lathos('pigi.ktiria: το ίδιο κτίριο δύο φορές');
  for (const pedio of ['diataxeis', 'paradoxes', 'xoroi']) if (!antikeimeno(d[pedio])) lathos(`λείπει το ${pedio}`);
  for (const k of [...Object.keys(d.diataxeis ?? {}), ...Object.keys(d.paradoxes ?? {})]) {
    if (!/^[a-z0-9_]+$/.test(k) || !k.startsWith(PROTHEMA[d.meleti])) lathos(`κλειδί «${k}»: μικρά λατινικά με πρόθεμα ${PROTHEMA[d.meleti]}`);
  }
  for (const [k, t] of Object.entries(d.diataxeis ?? {})) {
    if (!keimeno(t?.arthro) || !keimeno(t?.pigi)) lathos(`διάταξη ${k}: θέλει arthro και pigi`);
    if (typeof t?.diavastike !== 'boolean' || typeof t?.ypoxreotiki !== 'boolean') lathos(`διάταξη ${k}: diavastike και ypoxreotiki είναι true ή false`);
    if (t?.url != null && !/^https:\/\//.test(t.url)) lathos(`διάταξη ${k}: το url αρχίζει με https:// ή είναι null`);
  }
  for (const [gid, x] of Object.entries(d.xoroi ?? {})) elegxeXoro(gid, x, d, ktiria, lathos);
  if (antikeimeno(d.xoroi) && !Object.keys(d.xoroi).length) lathos('κανένας χώρος');
  return sf;
}

/** Τα κτίρια των μελετών μαζί, και όσα δηλώνονται με άλλο sha256 IFC στις δύο: { ktiria, diafora: [κτίριο] }. */
function enoseKtiria(meres) {
  const ktiria = [], diafora = [];
  for (const k of meres.flatMap(d => d.pigi.ktiria)) {
    const y = ktiria.find(t => idioKtirio(t.ktirio, k.ktirio));
    if (!y) ktiria.push(k); else if (y.sha256 !== k.sha256) diafora.push(y.ktirio);
  }
  return { ktiria, diafora };
}

/**
 * Ένωση ελεγμένων μελετών κατά GlobalId. Χώρος που οι δύο περιγράφουν αλλιώς (όροφος, όνομα, εμβαδό…) κρατά μόνο την πρώτη
 * μελέτη και γράφεται στις `diafores`: δεν ξέρουμε ότι οι αριθμοί μιλούν για τον ίδιο χώρο.
 */
function syndyase(meres) {
  const xoroi = {}, diafores = [], leipoun = [];
  for (const d of meres) for (const [gid, x] of Object.entries(d.xoroi)) {
    const y = xoroi[gid];
    if (!y) { xoroi[gid] = { ...x, elegxoi: [...x.elegxoi], den_apaitountai: [...lista(x.den_apaitountai)] }; continue; }
    const l = PEDIA_XOROU.filter(p => y[p] !== x[p]).map(p => `διαφέρει το ${p} (${y[p]} / ${x[p]})`);
    if (!idioKtirio(y.ktirio, x.ktirio)) l.push(`διαφέρει το ktirio (${y.ktirio} / ${x.ktirio})`);
    if (Math.abs(y.emvado_m2 - x.emvado_m2) > ANOXI_EMVADOU + EPS) l.push(`διαφέρει το εμβαδό (${y.emvado_m2} / ${x.emvado_m2} m²)`);
    if (l.length) { diafores.push(`${gid} «${y.onoma}»: ${l.join(', ')}`); continue; }
    y.elegxoi.push(...x.elegxoi); y.den_apaitountai.push(...lista(x.den_apaitountai));
  }
  if (meres.length === 2) for (const [gid, x] of Object.entries(xoroi)) for (const d of meres) if (!d.xoroi[gid]) leipoun.push(`${gid} «${x.onoma}»: λείπει από τη μελέτη ${d.meleti}`);
  const dedomena = {
    ekdosi_sximatos: EKDOSI_SXIMATOS, meletes: Object.fromEntries(meres.map(d => [d.meleti, d.imerominia])), pigi: { ktiria: enoseKtiria(meres).ktiria },
    diataxeis: Object.assign({}, ...meres.map(d => d.diataxeis)), paradoxes: Object.assign({}, ...meres.map(d => d.paradoxes)), xoroi,
  };
  return { dedomena, diafores, leipoun };
}

/**
 * Αυστηρή ένωση των δύο μελετών, για τον έλεγχο πριν από την παράδοση: κάθε διαφωνία είναι σφάλμα. Κάθε μία μπορεί να λείπει
 * (null) όσο δεν έχει παραδοθεί. → { dedomena, sfalmata, proeidopoiiseis }· με σφάλματα το dedomena είναι null.
 */
export function enose(fotismos, aerismos) {
  const meres = [fotismos, aerismos].filter(Boolean), sf = [], pr = [];
  if (!meres.length) return { dedomena: null, sfalmata: ['καμία μελέτη'], proeidopoiiseis: [] };
  for (const d of meres) for (const m of elegxeArxeio(d)) sf.push(`${d.meleti ?? '?'}: ${m}`);
  if (fotismos && fotismos.meleti !== 'fotismos') sf.push('το πρώτο αρχείο δεν είναι η μελέτη φωτισμού');
  if (aerismos && aerismos.meleti !== 'aerismos') sf.push('το δεύτερο αρχείο δεν είναι η μελέτη αερισμού');
  if (sf.length) return { dedomena: null, sfalmata: sf, proeidopoiiseis: pr };
  const { diafora } = enoseKtiria(meres);
  if (diafora.length) sf.push(`οι δύο μελέτες βγήκαν από άλλα αρχεία IFC (sha256), κτίριο ${diafora.join(', ')}`);
  const { dedomena, diafores, leipoun } = syndyase(meres);
  sf.push(...diafores); pr.push(...leipoun);
  return { dedomena: sf.length ? null : dedomena, sfalmata: sf, proeidopoiiseis: pr };
}

/**
 * Ένωση για το ανέβασμα (scripts/montela_etoimasia.mjs): ό,τι φταίει μένει έξω και γράφεται, τα υπόλοιπα ανεβαίνουν.
 * `meletes` = { fotismos?, aerismos? }, όπως διαβάστηκαν (κλειδί που λείπει = δεν υπάρχει αρχείο)· `euretirio` = το ευρετήριο του 3D.
 * Οι δύο από άλλο IFC → μένει μόνο όποια βγήκε από το IFC του 3D. → { dedomena | null, ekso: [{ meleti, sfalmata }], proeidopoiiseis }
 */
export function enoseGiaAnevasma(meletes, euretirio) {
  const ekso = [];
  let meres = [];
  for (const m of MELETES) {
    if (!Object.hasOwn(meletes, m)) continue;
    const d = meletes[m], sf = elegxeArxeio(d);
    if (!sf.length && d.meleti !== m) sf.push(`περιέχει τη μελέτη «${d.meleti}»`);
    if (sf.length) ekso.push({ meleti: m, sfalmata: sf }); else meres.push(d);
  }
  if (enoseKtiria(meres).diafora.length) {
    const tou3d = meres.filter(d => elegxosEkdosisFosAera(d, euretirio).katastasi === 'idia');
    for (const d of meres) if (!tou3d.includes(d)) ekso.push({ meleti: d.meleti, sfalmata: ['οι δύο μελέτες βγήκαν από άλλα αρχεία IFC (sha256), και αυτή δεν ταιριάζει με το IFC του 3D'] });
    meres = tou3d;
  }
  if (!meres.length) return { dedomena: null, ekso, proeidopoiiseis: [] };
  const { dedomena, diafores, leipoun } = syndyase(meres);
  return { dedomena, ekso, proeidopoiiseis: [...diafores.map(m => `${m}· ο χώρος μένει μόνο με τη μελέτη ${meres[0].meleti}`), ...leipoun] };
}

// --- Εμφάνιση: κοινή λογική για τον πίνακα της μελέτης (fos_aeras_ui.js) και για το 3D (fos_aeras_3d.js)

/** Κατάσταση → λέξη, σήμα (.k-sima του koino.css) και χρώμα στο 3D (rgb 0…1) με την αδιαφάνειά του. Ποτέ μόνο χρώμα. */
const kat = (onoma, sima, xroma, adiafaneia) => Object.freeze({ onoma, sima, xroma, adiafaneia });
export const KATASTASEIS = Object.freeze({
  ektos: kat('Εκτός ορίου', 'sfalma', '#d32f2f', 0.7),
  prosoxi: kat('Προσοχή', 'prosoxi', '#f0b400', 0.65),
  den_elegxthike: kat('Δεν ελέγχθηκε', '', '#8a8f98', 0.5),
  leipei_fotismos: kat('Λείπει ο φωτισμός', '', '#8e7cc3', 0.5),
  leipei_aerismos: kat('Λείπει ο αερισμός', '', '#8e7cc3', 0.5),
  entaxei: kat('Εντάξει', 'ok', '#1a9e6b', 0.5),
  den_apaiteitai: kat('Δεν απαιτείται', '', '#7fa6c9', 0.3),
  xoris_stoixeia: kat('Χωρίς στοιχεία', '', '#c9ccd1', 0.25),
});

/** Οι χρωματισμοί των χώρων, όπως τα «color schemes» των δωματίων στο Revit. Ο πρώτος = όλοι οι έλεγχοι μαζί. */
const sximaXromaton = (id, onoma, kodikoi) => Object.freeze({ id, onoma, kodikoi: Object.freeze(kodikoi) });
export const SXIMATA = Object.freeze([
  sximaXromaton('ola', 'Φωτισμός και αερισμός: όλα', Object.keys(EIDI_ELEGXOU)),
  sximaXromaton('fysiko_fos', 'Φυσικός φωτισμός', ['fysikos_fotismos', 'fotismos_klimakostasiou']),
  sximaXromaton('fysikos_aeras', 'Φυσικός αερισμός', ['fysikos_aerismos', 'aerismos_klimakostasiou']),
  sximaXromaton('stathmi_fotismou', 'Στάθμη τεχνητού φωτισμού', ['stathmi_fotismou']),
  sximaXromaton('isxys_fotismou', 'Ισχύς φωτισμού ανά τ.μ.', ['isxys_fotismou']),
  sximaXromaton('nopos_aeras', 'Νωπός αέρας', ['nopos_aeras']),
  sximaXromaton('apagogi', 'Απαγωγή αέρα', ['apagogi']),
]);

/** Τα σχήματα που έχουν δεδομένα: με μία μόνο μελέτη παραδοτέα, τα σχήματα της άλλης δεν προσφέρονται. */
export const sximataMeDedomena = d => SXIMATA.filter(s => s.kodikoi.some(k => d?.meletes?.[EIDI_ELEGXOU[k].meleti]));

/** Ποιες μελέτες δεν απαντούν για τον χώρο σε κάποια ομάδα ελέγχων του σχήματος: ['aerismos'] = λείπει ο αερισμός. */
export function leipounMeletes(x, kodikoi = Object.keys(EIDI_ELEGXOU)) {
  const exei = new Set([...lista(x?.elegxoi), ...lista(x?.den_apaitountai)].map(c => c.kodikos));
  return MELETES.filter(m => YPOXREOTIKES_OMADES[m].some(o => o.some(c => kodikoi.includes(c)) && !o.some(c => exei.has(c))));
}

/**
 * Η κατάσταση ενός χώρου για τους κωδικούς ενός σχήματος: η χειρότερη. Χωρίς καμία απάντηση → 'xoris_stoixeia'· με απαντήσεις
 * μόνο της μίας μελέτης → το πολύ 'leipei_<μελέτη>', ποτέ «Εντάξει» για κάτι που δεν ελέγχθηκε.
 */
export function katastasiXorou(x, kodikoi = Object.keys(EIDI_ELEGXOU)) {
  const k = new Set(kodikoi), ap = new Set(lista(x?.elegxoi).filter(c => k.has(c.kodikos)).map(c => c.katastasi));
  if (lista(x?.den_apaitountai).some(c => k.has(c.kodikos))) ap.add('den_apaiteitai');
  if (ap.size) for (const m of leipounMeletes(x, kodikoi)) ap.add(`leipei_${m}`);
  return SEIRA_KATASTASEON.find(s => ap.has(s)) ?? 'xoris_stoixeia';
}

/** Πλήθη ανά κατάσταση, με τη σειρά «χειρότερη πρώτα»: [{katastasi, plithos}], μόνο όσες υπάρχουν. */
export function plithiKatastaseon(katastaseis) {
  const m = new Map();
  for (const k of katastaseis) m.set(k, (m.get(k) ?? 0) + 1);
  return [...SEIRA_KATASTASEON, 'xoris_stoixeia'].filter(k => m.has(k)).map(katastasi => ({ katastasi, plithos: m.get(katastasi) }));
}

const ARITHMOS = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 2 });
/** «8,8 %» · χωρίς τιμή «—» */
export const keimenoTimis = (timi, monada = '') => (arithmos(timi) ? `${ARITHMOS.format(timi)}${monada ? ` ${monada}` : ''}` : '—');
/** «τουλάχιστον 10 %» / «έως 6 W/m²» · χωρίς όριο «—» */
export const keimenoOriou = (orio, monada, sygkrisi) => (arithmos(orio) ? `${sygkrisi === 'max' ? 'έως' : 'τουλάχιστον'} ${keimenoTimis(orio, monada)}` : '—');

const diataxiGia = (d, k) => {
  const t = k == null ? null : d?.diataxeis?.[k];
  return t ? { arthro: t.arthro, pigi: t.pigi, url: t.url ?? null, sistasi: t.ypoxreotiki === false, epivevaiosi: t.diavastike !== true } : null;
};

/**
 * Οι γραμμές ενός χώρου, με τη σειρά του EIDI_ELEGXOU, έτοιμες για εμφάνιση (κείμενα, όχι DOM):
 * [{kodikos, onoma, syntomo, katastasi, lexi, timi, orio, diataxi, simeiosi, paradoxes: [κείμενο], analysi: [{onoma, timi, orio}]}]
 */
export function grammesXorou(x, d) {
  const g = [];
  for (const c of lista(x?.elegxoi)) {
    const o = EIDI_ELEGXOU[c.kodikos]; if (!o) continue;
    const diataxi = diataxiGia(d, c.diataxi);
    // Σύσταση που δεν τηρείται: κίτρινο ΜΕ τη λέξη, ώστε να μη διαβάζεται ως παράβαση
    const sistasi = c.katastasi === 'prosoxi' && !!diataxi?.sistasi && !tirei({ ...c, sygkrisi: o.sygkrisi });
    g.push({
      kodikos: c.kodikos, onoma: o.onoma, syntomo: o.syntomo, katastasi: c.katastasi, lexi: KATASTASEIS[c.katastasi].onoma + (sistasi ? ' (σύσταση)' : ''),
      timi: keimenoTimis(c.timi, o.monada), orio: keimenoOriou(c.orio, o.monada, o.sygkrisi), diataxi, simeiosi: c.simeiosi ?? '',
      paradoxes: lista(c.paradoxes).map(k => d?.paradoxes?.[k]).filter(Boolean),
      analysi: lista(c.analysi).map(a => ({ onoma: a.onoma, timi: keimenoTimis(a.timi, o.monada), orio: keimenoOriou(a.orio, o.monada, o.sygkrisi) })),
    });
  }
  for (const c of lista(x?.den_apaitountai)) {
    const o = EIDI_ELEGXOU[c.kodikos]; if (!o) continue;
    g.push({ kodikos: c.kodikos, onoma: o.onoma, syntomo: o.syntomo, katastasi: 'den_apaiteitai', lexi: KATASTASEIS.den_apaiteitai.onoma,
      timi: keimenoTimis(c.timi, o.monada), orio: '—', diataxi: diataxiGia(d, c.diataxi), simeiosi: c.logos, paradoxes: [], analysi: [] });
  }
  const seira = Object.keys(EIDI_ELEGXOU);
  return g.sort((a, b) => seira.indexOf(a.kodikos) - seira.indexOf(b.kodikos));
}

const FYSIKI = new Intl.Collator('el', { numeric: true, sensitivity: 'base' });
/** Οι χώροι ενός ακινήτου, [{gid, x}] κατά όνομα. gids = και όσα GlobalId δηλώνει η ίδια η μελέτη (rooms[].global_id). */
export function xoroiAkinitou(d, akinito, gids = []) {
  const s = new Set(gids), k = String(akinito ?? '').trim();
  return Object.entries(d?.xoroi ?? {}).filter(([gid, x]) => s.has(gid) || (k !== '' && x.akinito === k))
    .map(([gid, x]) => ({ gid, x })).sort((a, b) => FYSIKI.compare(a.x.orofos, b.x.orofos) || FYSIKI.compare(a.x.onoma, b.x.onoma));
}

/**
 * Βγήκε η μελέτη από το ίδιο IFC με το 3D; Ανά κτίριο (`ktiria`, προεπιλογή όλα της μελέτης), με το sha256 του ευρετηρίου.
 * → { katastasi: 'idia' | 'alli' | 'agnosti', ktiria: [όσα διαφέρουν ή δεν ελέγχονται], minima: '' | κείμενο }
 */
export function elegxosEkdosisFosAera(d, euretirio, ktiria = null) {
  const tou3d = lista(euretirio?.pigi?.ktiria), alla = [], agnosta = [];
  for (const k of lista(d?.pigi?.ktiria)) {
    if (ktiria && !ktiria.some(t => idioKtirio(t, k.ktirio))) continue;
    const y = tou3d.filter(t => idioKtirio(t?.ktirio, k.ktirio) && /^[0-9a-f]{64}$/i.test(String(t?.sha256)));
    if (y.length !== 1) agnosta.push(k.ktirio);
    else if (y[0].sha256.toLowerCase() !== k.sha256) alla.push(k.ktirio);
  }
  const lex = l => `${l.length === 1 ? 'κτίριο' : 'κτίρια'} ${l.join(', ')}`;
  if (alla.length) return { katastasi: 'alli', ktiria: alla, minima: `Η μελέτη φωτισμού και αερισμού βγήκε από άλλη έκδοση του μοντέλου (${lex(alla)}). Οι τιμές μπορεί να μην ισχύουν.` };
  if (agnosta.length) return { katastasi: 'agnosti', ktiria: agnosta, minima: `Δεν επιβεβαιώνεται ότι η μελέτη φωτισμού και αερισμού βγήκε από αυτό το μοντέλο (${lex(agnosta)}).` };
  return { katastasi: 'idia', ktiria: [], minima: '' };
}

/** Κλειδί στη βάση, κάτω από το /montela/<έργο> (ίδιοι κανόνες πρόσβασης με το μοντέλο 3D). */
export const KLEIDI_FOS_AERA = 'fos_aeras';

/**
 * Τα δεδομένα από τη βάση ({sha, json}, γραμμένα από το montela_etoimasia.mjs). null όταν το έργο δεν έχει μελέτη·
 * σφάλμα όταν ήρθαν αλλοιωμένα, σε άλλη έκδοση σχήματος, ή νεότερα από το ευρετήριο που έχει ανοιχτό η σελίδα. `sha256` = bytes → hex (bytes_glb.js), null χωρίς ασφαλές
 * πλαίσιο· `shaEuretiriou` = το αποτύπωμα του ευρετηρίου του 3D, όταν η σελίδα το έχει.
 */
export async function fortoseFosAera(pigi, { sha256 = null, shaEuretiriou = null } = {}) {
  let t;
  try { t = await pigi(KLEIDI_FOS_AERA); } catch (e) { 
    if (/λείπει από τη βάση/.test(String(e?.message))) return null;
    throw Object.assign(new Error(String(e?.message ?? e), { cause: e }), { diktyo: !(e instanceof SyntaxError) });   // diktyo: η βάση δεν απάντησε, δεν ξέρουμε καν αν υπάρχει μελέτη
  }
  if (typeof t?.json !== 'string') throw new Error('φωτισμός και αερισμός: άγνωστη μορφή στη βάση');
  const h = await sha256?.(new TextEncoder().encode(t.json));
  if (h && h !== t.sha) throw new Error('φωτισμός και αερισμός: τα δεδομένα δεν ήρθαν ακέραια (sha256)');
  if (shaEuretiriou && shaEuretiriou !== t.sha) throw new Error('ανέβηκε νέα έκδοση όσο ήταν ανοιχτή η σελίδα, ανανέωσε τη σελίδα');
  const d = JSON.parse(t.json);
  if (d?.ekdosi_sximatos !== EKDOSI_SXIMATOS || !antikeimeno(d.xoroi)) throw new Error(`φωτισμός και αερισμός: άγνωστη έκδοση σχήματος ${d?.ekdosi_sximatos}`);
  return d;
}
