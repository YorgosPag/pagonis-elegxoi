// Αυτόματο ανέβασμα (συγχρονισμός) των ελέγχων στο Firebase, για όλα τα έργα του config.json.
//   node scripts/sygxronismos.mjs          για τον Task Scheduler (κάθε 1'): ανεβάζει ΜΟΝΟ ό,τι άλλαξε, 30'' μετά
//                                          την τελευταία αλλαγή των αρχείων (να μην ανέβει μισή έκδοση)
//   node scripts/sygxronismos.mjs --tora   το κουμπί «Ανέβασμα ελέγχων»: τώρα (περιμένει έως 1' να ησυχάσουν τα αρχεία)
// Δεδομένα: με το anevasma.mjs (ανέβασμα + ανάγνωση πίσω + σύγκριση). Σελίδα: viewer.mjs + deploy ΜΟΝΟ του hosting.
// Μελέτες ακινήτων (αν το έργο έχει "meletes" στο config.json): *.json με το meletes.mjs (ίδια λογική: ανέβασμα +
// ανάγνωση πίσω + σύγκριση) και meleti.html με το meleti.mjs + deploy του hosting (σελίδα «Κάτοψη μελέτης»).
// Μοντέλο 3D (αν το έργο έχει "montela" στο config.json): montelo_3d_index.json + montelo_3d_*.glb και, αν υπάρχουν,
// fotismos.json / aerismos.json με το montela.mjs (ίδια λογική) στη βάση, /montela/<έργο>. Ποτέ στο Hosting.
// Σχέδια άδειας (αν το έργο έχει "sxedia" στο config.json): sxedia_index.json + *.svg με το sxedia.mjs (ίδια λογική) στη
// βάση, /sxedia/<έργο>. Αν ξεπεράσει το όριο χρόνου, το αν ανέβηκαν το κρίνει μια χωριστή επαλήθευση της βάσης (ADR-0040).
// Πολλά φύλλα: το sxedia.mjs σταματά μόνο του πριν από το όριο («συνεχίζεται, 6 από 13 παρτίδες») και ο επόμενος γύρος συνεχίζει, χωρίς
// τα 10' της αποτυχίας. Ως τότε η σελίδα (public/) δεν ανεβαίνει, όπως και σε αποτυχία των σχεδίων.
// Δεδομένα 3D, οι ιδιότητες του IFC για τις κάρτες (αν το έργο έχει "dedomena3d" στο config.json): με το dedomena3d.mjs στη βάση,
// /dedomena3d/<έργο>, αμέσως μετά το μοντέλο. Μοντέλο και δεδομένα από άλλο IFC: δεν ανεβαίνει κανένα (ADR-0042).
// Πρόχειρο 3D (αν το έργο έχει "proxeiro" με "energo": true): στο τέλος του γύρου, με το proxeiro.mjs, στο /montela/<έργο>/proxeiro (ADR-0044).
// Το «άλλαξε;» κρίνεται τοπικά, με αποτυπώματα sha256 του τελευταίου επιτυχημένου ανεβάσματος (.katastasi/), χωρίς να
// διαβάζεται η βάση: αλλιώς σε κάθε γύρο θα κατέβαιναν ~3 MB και θα πλησιάζαμε το μηνιαίο όριο του Spark.
// Αποτέλεσμα: .katastasi/istoriko.log και, για να το βλέπει και το Claude, _ANEVASMA_KATASTASI.txt στον φάκελο του έργου.
// ΚΑΘΕ σφάλμα (και πριν από το ανέβασμα, π.χ. χαλασμένο ergo.js ή αρχείο που λείπει) γράφεται ΚΑΙ στο αρχείο κατάστασης.
// Η σελίδα (public/index.html) είναι ΜΙΑ για όλα τα έργα: φτιάχνεται μόνο από το ΕΛΕΓΧΟΙ.html του έργου "selida" του
// config.json (αν υπάρχει ένα μόνο έργο, αυτό). Με πολλά έργα χωρίς "selida", η σελίδα δεν ανεβαίνει αυτόματα (μόνο τα δεδομένα).
// Χαλασμένο config.json: το σφάλμα γράφεται στο αρχείο κατάστασης των έργων του τελευταίου σωστού γύρου (.katastasi/fakeloi.json).
// Deploy της σελίδας που απέτυχε: μένει σημάδι «εκκρεμεί» στην κατάσταση και ξαναδοκιμάζεται (κάθε 10') ώσπου να πετύχει.
// Δίχτυ ασφαλείας: ΟΠΟΙΟΔΗΠΟΤΕ απρόβλεπτο σφάλμα γράφεται κι αυτό στο αρχείο κατάστασης των έργων — το ανέβασμα δεν
// σταματά ποτέ σιωπηλά.
// Πριν από το ΠΡΩΤΟ ανέβασμα ελέγχονται ΟΛΑ όσα άλλαξαν (--elegxos, χωρίς σύνδεση): αν το μοντέλο 3D δεν περνά, δεν
// ανεβαίνουν ούτε τα δεδομένα (17/12/2026 09:49: ανέβηκαν τα δεδομένα και μετά απέτυχε το 3D = μισή δημοσίευση).
// Αποτυχία με ΙΔΙΑ αρχεία ξαναδοκιμάζεται κάθε 10' (όχι κάθε 1': όριο λήψεων του Spark)· νέα αλλαγή ή κουμπί → αμέσως.
// Κάθε πρόγραμμα που ανοίγει έχει όριο χρόνου και στη λήξη κλείνει με όλο το δέντρο του (Κ-102, me_orio.mjs)· όλος ο
// γύρος τελειώνει πριν η κλειδαριά του θεωρηθεί κολλημένη (15'), ώστε να μην τρέξουν ποτέ δύο ανεβάσματα μαζί.
// Σελίδα = ΟΛΟ το public/ (ό,τι σερβίρει το Hosting): αλλαγή σε οποιοδήποτε αρχείο του (fortotis.js, fortotis.css, …) →
// deploy. Τα index.html / meleti.html παράγονται από ΕΛΕΓΧΟΙ.html / meleti.html, άρα για το «άλλαξε;» μετρούν οι πηγές
// τους· το αποτύπωμα ΟΛΩΝ των αρχείων (k.index) κρίνει αν χρειάζεται deploy, μετά την παραγωγή τους.
// Βιβλιοθήκη 3D: πηγή = elegxoi3d_three-0.170.0.js στον φάκελο "montela"· το public/ κρατά αντίγραφο ίδιο byte προς byte.
// Άλλο όνομα (νέα έκδοση three.js) → σφάλμα, όχι αυτόματη αλλαγή.
// Αρχείο μοντέλου στο public/ (.glb, .gltf, .bin, montelo_*) → σφάλμα πριν από κάθε ανέβασμα: δεν ανεβαίνει τίποτα.
// Μετά το deploy (και σε λήξη χρόνου του) κρίνει η ζωντανή σελίδα: sha256 του index.html / meleti.html ίδιο με το public/
// (ΣΥΓΧ-ΕΠΑΛ-01, epalithefsi_selidas.mjs).
// Αριθμός έκδοσης (ΕΚΔ-03): όταν ανεβαίνει νέος κώδικας και κανείς δεν έγραψε εγγραφή, προστίθεται μία στο ΕΚΔΟΣΕΙΣ.json
// πριν από τα δεδομένα (ekdosi_aftomati.mjs). Αν δεν γίνεται, το ανέβασμα συνεχίζει και η αιτία μπαίνει στο ιστορικό.
import { createHash } from 'node:crypto';
import {
  appendFileSync, closeSync, copyFileSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, rmSync,
  statSync, writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import {
  INDEX_MONTELOU, ORIO_FIREBASE_MS, RIZA, arxeiaFosAera, arxeiaMontelou, arxeiaSxedion, fakelosErgou, fakelosMeleton, fakelosMontelon, fakelosSxedion, firebase, glbArthroseisErgou, glbKlasiErgou,
  katopsiMontelouErgou, listaMeleton,
} from './koina.mjs';
import { meProairetika } from '../public/arxeia.js';
import { LIXI, trexeMeOrio } from './me_orio.mjs';
import { svisePalious } from './orfanoi_fakeloi.mjs';
import { anevainei } from './kanones_public.mjs';
import * as eidop from './eidopoiiseis_anevasmatos.mjs';
import * as synergates from './telegram_synergaton.mjs';
import { INDEX_DEDOMENON, SIMA_IDS_SVISTIKE, arxeiaDedomenon3d, fakelosDedomenon3d } from './dedomena3d.mjs';
import { SIMA_ASYMFONIAS } from './ekdosi_mia_pigi.mjs';
import { SIMA_XORIS_ARTHROSEIS } from './glb_arthroseis.mjs';
import { SIMA_XORIS_KLASI } from './glb_klasi.mjs';
import { SIMA_XORIS_MELETI } from './montela_etoimasia.mjs';
import { gyrosProxeirou } from './proxeiro_gyros.mjs';
import { proxeiroErgou } from './proxeiro_rythmiseis.mjs';
import { KODIKOS_SYNEXEIAS, ORIO_ENV } from './synexeia.mjs';
import { arxeiaXromaton } from './xromata_opseon_etoimasia.mjs';
import { arxeiaYlikon } from './ylika_etoimasia.mjs';
import { aftomatiEkdosi, selidaAnevike } from './ekdosi_aftomati.mjs';
import { ARXEIO_EKDOSIS, asfalesGrapseEkdosiKodika } from './ekdosi_kodika.mjs';
import { diavaseConfig } from './rythmiseis.mjs';
import { keimenoDiaforas, kleidiAllagis, oraAllagis } from './ora_allagis.mjs';

const KAT = join(RIZA, '.katastasi');
/** Τι μπορεί να λείπει από μοντέλο 3D που ανέβηκε: κλειδί της κατάστασης → σήμα στην έξοδο του montela.mjs και τι γράφεται
 *  στο ιστορικό όταν λυθεί. Κάθε έλλειψη ξαναδοκιμάζεται χωριστά (ΑΝΕΒ-ΑΡΘ-01), εκτός με xana: false: το λάθος είναι μέσα στο
 *  αρχείο, και η διόρθωσή του αλλάζει το αποτύπωμα του μοντέλου. */
const ELLEIPSEIS_MONTELOU = {
  xoris_klasi: { sima: SIMA_XORIS_KLASI, lysi: { simadi: '✓ glb-klasi', keimeno: 'glb-klasi: το μοντέλο 3D έχει πλέον κλάση IFC / τύπο / γονέα' } },
  xoris_arthroseis: { sima: SIMA_XORIS_ARTHROSEIS, lysi: { simadi: '✓ glb-arthroseis', keimeno: 'glb-arthroseis: το μοντέλο 3D έχει πλέον αρθρώσεις' } },
  xoris_meleti: { sima: SIMA_XORIS_MELETI, xana: false, lysi: { simadi: '', keimeno: 'φωτισμός και αερισμός: καμία μελέτη χώρων δεν μένει πια έξω' } },   // χωρίς το σήμα = λύθηκε
};
const HSYXIA_MS = 30_000;         // αυτόματο: τα αρχεία πρέπει να μην έχουν αλλάξει 30''
const ANAMONI_MS = 45_000;        // αυτόματο: περιμένει μέσα στον γύρο έως 45'', αλλιώς ο επόμενος (σε 1')
const XANA_MS = 10 * 60_000;      // ίδια αποτυχία με ίδια αρχεία: νέα δοκιμή (και νέα αναφορά) κάθε 10'
const BIMA_MS = 5_000;            // κάθε πόσο ξανακοιτά τα αρχεία όσο περιμένει
const ORIO_MELLONTOS_MS = 2 * 60_000; // ΣΥΓΧ-ΡΟΛΟΙ-01: αρχείο πιο μπροστά από τόσο στο μέλλον μετρά ως «άλλαξε τώρα»
const HSYXIA_TORA_MS = 15_000;    // κουμπί: 15''
const ANAMONI_TORA_MS = 60_000;   // κουμπί: περιμένει έως 1'
const KLEIDARIA_MS = 15 * 60_000; // κλειδαριά πιο παλιά από 15' = κόλλησε, αγνοείται
const ORIO_GYROU_MS = 13 * 60_000; // όλος ο γύρος· λιγότερο από την κλειδαριά
const ORIO_SCRIPT_MS = 5 * 60_000; // ένα script (ανέβασμα + ανάγνωση πίσω)
const ORIO_EPALITHEFSIS_MS = 60_000; // ΣΥΓΧ-ΕΠΑΛ-01: λήψη index.html + meleti.html από τη ζωντανή σελίδα
const ARXI = Date.now();
const TORA = process.argv.includes('--tora');
const PUBLIC = join(RIZA, 'public');
const PARAGOMENA = new Set(['index.html', 'meleti.html']);          // φτιάχνονται από viewer.mjs / meleti.mjs
const VIVLIOTHIKI = 'elegxoi3d_three-0.170.0.js';
const VIVLIOTHIKI_RE = /^elegxoi3d_three-.*\.js$/i;
const MONTELO_RE = /(^|\/)montelo_|(^|\/)(fotismos|aerismos|ylika_[^/]*|xromata_opseon)\.json$|\.(glb|gltf|bin)$/i;   // μοντέλα και μελέτες χώρων: ΠΟΤΕ στο Hosting

// μηνύματα Telegram (ΑΝΕΒ-03): μαζεύονται μέσα στον γύρο και στέλνονται στο τέλος, ΜΕΤΑ την κλειδαριά· αποτυχία τους δεν επηρεάζει το ανέβασμα
const MINYMATA = [];
const anakoinose = text => { if (!MINYMATA.includes(text)) MINYMATA.push(text); };

const sha = b => createHash('sha256').update(b).digest('hex');

/** Τα αρχεία του public/ (σχετικές διαδρομές με /, ταξινομημένα): όσα ανεβάζει το Hosting (hosting.ignore του
 *  firebase.json: firebase.json, κρυφά **\/.*, σελίδα-δοκιμή v3/dokimi.*). olaTa = όλα, και όσα δεν ανεβαίνουν. */
function arxeiaPublic(olaTa = false, f = PUBLIC, pro = '') {
  const ap = [];
  for (const e of readdirSync(f, { withFileTypes: true })) {
    const s = pro + e.name;
    if (!olaTa && !anevainei(s)) continue;
    if (e.isDirectory()) ap.push(...arxeiaPublic(olaTa, join(f, e.name), `${s}/`));
    else ap.push(s);
  }
  return ap.sort();
}

/** Αποτύπωμα των αρχείων του public/ που σερβίρει το Hosting· choris = χωρίς τα παραγόμενα (για το «άλλαξε;»). */
function hashPublic(choris = false) {
  // το ekdosi.json (ΕΚΔ-02) γράφεται σε κάθε deploy: αν μετρούσε, κάθε γύρος θα έβλεπε «άλλαξε» και θα ξανάκανε deploy
  const ap = arxeiaPublic().filter(a => a !== ARXEIO_EKDOSIS && !(choris && PARAGOMENA.has(a)));
  return { hash: sha(ap.map(a => `${a}:${sha(readFileSync(join(PUBLIC, a)))}`).join('\n')), n: ap.length, ap };
}

/** Δίχτυ: κανένα αρχείο μοντέλου στο public/ (ούτε κρυφό). Αλλιώς σφάλμα, πριν από κάθε ανέβασμα και πριν από το deploy. */
function elegxosPublic() {
  const kaka = arxeiaPublic(true).filter(a => MONTELO_RE.test(a));
  if (kaka.length) {
    throw new Error(`αρχείο μοντέλου στο public/: ${kaka.join(', ')} — τα μοντέλα ΠΟΤΕ στο Hosting· δεν ανέβηκε τίποτα. `
      + `Βγάλ' το από το ${PUBLIC} και ξαναπάτα το κουμπί`);
  }
}

/** Η πηγή της βιβλιοθήκης 3D στον φάκελο του μοντέλου. Άλλο όνομα (νέα έκδοση three.js), εκεί ή στο public/ → σφάλμα. */
function pigiVivliothikis(fMontelon) {
  const alla = f => readdirSync(f).filter(a => VIVLIOTHIKI_RE.test(a) && a !== VIVLIOTHIKI);
  const nea = [...alla(fMontelon).map(a => `ΜΟΝΤΕΛΟ_3D/${a}`), ...alla(PUBLIC).map(a => `public/${a}`)];
  if (nea.length) {
    throw new Error(`βρέθηκε άλλη έκδοση της βιβλιοθήκης 3D (${nea.join(', ')}) αντί για ${VIVLIOTHIKI}: `
      + 'δεν αλλάζει αυτόματα — ζήτα την αλλαγή από το VS Code');
  }
  const p = join(fMontelon, VIVLIOTHIKI);
  if (!existsSync(p)) throw new Error(`λείπει η βιβλιοθήκη 3D ${VIVLIOTHIKI} στον φάκελο του μοντέλου 3D`);
  return p;
}

/** Αντιγραφή της πηγής στο public/ (πρώτα σε κρυφό προσωρινό, μετά μετονομασία), με έλεγχο byte προς byte. */
function antigrafiVivliothikis(pigi, hashPigis) {
  const tmp = join(PUBLIC, `.${VIVLIOTHIKI}.tmp`);
  copyFileSync(pigi, tmp);
  if (sha(readFileSync(tmp)) !== hashPigis) { rmSync(tmp, { force: true }); throw new Error('η βιβλιοθήκη 3D άλλαξε την ώρα της αντιγραφής· θα ξαναγίνει στον επόμενο γύρο'); }
  renameSync(tmp, join(PUBLIC, VIVLIOTHIKI));
}
const ora = () => new Date().toLocaleString('el-GR');
const ypnos = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function log(m) {
  console.log(m);
  try { appendFileSync(join(KAT, 'istoriko.log'), `${new Date().toISOString()} ${m.replaceAll('\n', ' | ')}\n`, 'utf8'); } catch { /* χωρίς log */ }
}

function katastasi(ergo) {
  try { return JSON.parse(readFileSync(join(KAT, `${ergo}.json`), 'utf8')); } catch { return {}; }
}
const grapseKatastasi = (ergo, k) => writeFileSync(join(KAT, `${ergo}.json`), JSON.stringify(k, null, 1), 'utf8');

/** Τα αρχεία δεδομένων του έργου: ergo.js + η λίστα arxeia του + τα προαιρετικά που υπάρχουν (katopsi_montelo.js). */
function arxeiaDedomenon(fakelos) {
  const s = readFileSync(join(fakelos, 'ergo.js'), 'utf8').replace(/^\uFEFF/, '').trim();
  const m = /^ELEGXOI\.ergo\(([\s\S]*)\)\s*;?$/.exec(s);
  if (!m) throw new Error('ergo.js: δεν είναι μία κλήση ELEGXOI.ergo(…)');
  const { arxeia } = JSON.parse(m[1]);
  if (!Array.isArray(arxeia) || !arxeia.length) throw new Error('ergo.js: λείπει η λίστα arxeia');
  return ['ergo.js', ...meProairetika(arxeia, a => existsSync(join(fakelos, a)))];
}

/** meSelida: μόνο για το έργο-πηγή της σελίδας μετρά και το ΕΛΕΓΧΟΙ.html (αλλιώς html = null).
 *  fMeleton: ο φάκελος μελετών ακινήτων του έργου ή null· μετρά τα *.json (meletes) και, για το έργο-πηγή της σελίδας,
 *  το meleti.html (meleti_html). Χωρίς φάκελο μελετών και τα δύο null.
 *  fMontelon: ο φάκελος του μοντέλου 3D ή null· μετρά το montelo_3d_index.json + τα montelo_3d_*.glb (montela).
 *  fSxedion: ο φάκελος των σχεδίων άδειας ή null· μετρά το sxedia_index.json + τα *.svg (sxedia).
 *  fDedomenon3d: ο φάκελος των δεδομένων 3D ή null· μετρά το dedomena_3d_index.json, τους ορόφους και το ids_apotelesma.json (dedomena3d).
 *  glbKlasi: το "glb_klasi" του έργου (ΚΛΑΣΗ-02) ή null· μετρά στο montela οι ρυθμίσεις και το μέγεθος / η ώρα του IFC
 *  (όχι sha: 60 MB σε κάθε γύρο), ώστε νέα ρύθμιση ή νέο IFC να ξανανεβάζει το μοντέλο με τα νέα πεδία.
 *  glbArthroseis: το "glb_arthroseis" (ΑΝΕΒ-ΑΡΘ-01) ή null· μετρά μόνο μαζί με το glbKlasi (χωρίς αυτό δεν κάνει τίποτα). */
function apotypomata(fakelos, meSelida, fMeleton, fMontelon, glbKlasi = null, glbArthroseis = null, fSxedion = null, fDedomenon3d = null) {
  const ded = arxeiaDedomenon(fakelos);
  const ola = (meSelida ? [...ded, 'ΕΛΕΓΧΟΙ.html'] : ded).map(a => join(fakelos, a));
  for (const p of ola) if (!existsSync(p)) throw new Error(`λείπει το αρχείο ${p.slice(fakelos.length + 1)} στον φάκελο του έργου`);
  let meletes = null, meleti_html = null;
  if (fMeleton) {
    if (!existsSync(fMeleton)) throw new Error(`δεν βρέθηκε ο φάκελος μελετών ${fMeleton}`);
    const mel = listaMeleton(fMeleton).map(m => m.arxeio);
    meletes = sha(mel.map(a => `${a}:${sha(readFileSync(join(fMeleton, a)))}`).join('\n'));
    ola.push(...mel.map(a => join(fMeleton, a)));
    if (meSelida) {
      const p = join(fMeleton, 'meleti.html');
      if (!existsSync(p)) throw new Error('λείπει το meleti.html στον φάκελο μελετών');
      meleti_html = sha(readFileSync(p));
      ola.push(p);
    }
  }
  let montela = null;
  if (fMontelon) {
    if (!existsSync(fMontelon)) throw new Error(`δεν βρέθηκε ο φάκελος του μοντέλου 3D ${fMontelon}`);
    const mon = [...arxeiaMontelou(fMontelon), ...arxeiaFosAera(fMontelon), ...arxeiaYlikon(fMontelon), ...arxeiaXromaton(fMontelon)];   // ΦΩΣ-ΑΕΡΑΣ-01, 3D-ΚΑΤ-05: νέα μελέτη χώρων ή νέα υλικά = νέο ανέβασμα
    if (!existsSync(join(fMontelon, mon[0]))) throw new Error(`λείπει το ${mon[0]} στον φάκελο του μοντέλου 3D`);
    const gk = glbKlasi == null ? [] : [`glb_klasi:${JSON.stringify(glbKlasi)}:${statIfc(glbKlasi)}`,
      ...(glbArthroseis == null ? [] : [`glb_arthroseis:${JSON.stringify(glbArthroseis)}`])];
    montela = sha([...mon.map(a => `${a}:${sha(readFileSync(join(fMontelon, a)))}`), ...gk].join('\n'));
    ola.push(...mon.map(a => join(fMontelon, a)));
  }
  let dedomena3d = null;
  if (fDedomenon3d) {
    if (!existsSync(fDedomenon3d)) throw new Error(`δεν βρέθηκε ο φάκελος των δεδομένων 3D ${fDedomenon3d}`);
    const d3 = arxeiaDedomenon3d(fDedomenon3d);
    if (!existsSync(join(fDedomenon3d, d3[0]))) throw new Error(`λείπει το ${INDEX_DEDOMENON} στον φάκελο των δεδομένων 3D`);
    dedomena3d = sha(d3.map(a => `${a}:${sha(readFileSync(join(fDedomenon3d, a)))}`).join('\n'));
    ola.push(...d3.map(a => join(fDedomenon3d, a)));
  }
  let sxedia = null;
  if (fSxedion) {
    if (!existsSync(fSxedion)) throw new Error(`δεν βρέθηκε ο φάκελος των σχεδίων άδειας ${fSxedion}`);
    const sx = arxeiaSxedion(fSxedion);
    if (!existsSync(join(fSxedion, sx[0]))) throw new Error(`λείπει το ${sx[0]} στον φάκελο των σχεδίων άδειας`);
    sxedia = sha(sx.map(a => `${a}:${sha(readFileSync(join(fSxedion, a)))}`).join('\n'));
    ola.push(...sx.map(a => join(fSxedion, a)));
  }
  // Σελίδα (μόνο το έργο-πηγή της): τα αρχεία του public/ εκτός των παραγόμενων (μετρούν ήδη οι πηγές τους) και, αν
  // υπάρχει φάκελος μοντέλου, η πηγή της βιβλιοθήκης 3D μαζί με το αντίγραφό της στο public/.
  let selida = null, vivliothiki = null, vivliothiki_public = null, pigi = null;
  if (meSelida) {
    const p = hashPublic(true);
    selida = p.hash;
    ola.push(...p.ap.map(a => join(PUBLIC, a)));
    if (fMontelon) {
      pigi = pigiVivliothikis(fMontelon);
      vivliothiki = sha(readFileSync(pigi));
      const ant = join(PUBLIC, VIVLIOTHIKI);
      vivliothiki_public = existsSync(ant) ? sha(readFileSync(ant)) : null;
      ola.push(pigi);
    }
  }
  return {
    selida,
    vivliothiki,
    vivliothiki_public,
    pigi,
    dedomena: sha([...ded, ...(existsSync(join(fakelos, 'ΕΚΔΟΣΕΙΣ.json')) ? ['ΕΚΔΟΣΕΙΣ.json'] : [])].map(a => `${a}:${sha(readFileSync(join(fakelos, a)))}`).join('\n')),
    html: meSelida ? sha(readFileSync(join(fakelos, 'ΕΛΕΓΧΟΙ.html'))) : null,
    meletes,
    meleti_html,
    montela,
    dedomena3d,
    sxedia,
    ores: ola.map(p => ({ arxeio: p, ms: statSync(p).mtimeMs })),
  };
}

/** Μέγεθος και ώρα του IFC του glb-klasi, για το αποτύπωμα· ποτέ σφάλμα (λείπει → το glb_klasi.mjs προειδοποιεί). */
function statIfc(glbKlasi) {
  try { const s = statSync(glbKlasi.ifc); return `${s.size}:${Math.round(s.mtimeMs)}`; } catch { return 'λείπει'; }
}

/** Από ποιο έργο φτιάχνεται η (μία) σελίδα: "selida" του config.json, ή το μόνο έργο. null = κανένα (σελίδα όχι αυτόματα). */
function ergoSelidas(conf) {
  if (!conf || typeof conf.erga !== 'object' || conf.erga === null || Array.isArray(conf.erga) || !Object.keys(conf.erga).length) {
    throw new Error('λείπει ή είναι άδεια η λίστα "erga" (τα έργα και οι φάκελοί τους)');
  }
  const ids = Object.keys(conf.erga);
  if (conf.selida != null) {
    if (!ids.includes(conf.selida)) throw new Error(`το "selida": "${conf.selida}" δεν είναι έργο της λίστας erga`);
    return conf.selida;
  }
  return ids.length === 1 ? ids[0] : null;
}

/** Το όριο της επόμενης κλήσης: ό,τι δίνεται, ποτέ περισσότερο από όσο μένει στον γύρο. */
function orio(ms) {
  const menei = ARXI + ORIO_GYROU_MS - Date.now();
  if (menei <= 0) throw new Error(`ο γύρος ξεπέρασε τα ${ORIO_GYROU_MS / 60_000}'· ό,τι έμεινε θα ανέβει στην επόμενη δοκιμή`);
  return Math.min(ms, menei);
}

/** Κόπηκε από το όριο χρόνου; Από τον φύλακα (LIXI), ή από το δίχτυ όταν ο ίδιος ο φύλακας δεν πρόλαβε (ETIMEDOUT, χωρίς μήνυμα). */
const elixe = r => r.status === LIXI || r.error?.code === 'ETIMEDOUT';

/** Τρέχει ένα από τα υπάρχοντα scripts (anevasma.mjs, viewer.mjs) και επιστρέφει την έξοδό του, ή πετά σφάλμα. */
function script(onoma, ergo, ...epiloges) {
  const ms = orio(ORIO_SCRIPT_MS), r = trexeMeOrio(process.execPath, [join(RIZA, 'scripts', onoma), ergo, ...epiloges], ms, { cwd: RIZA, encoding: 'utf8', env: { ...process.env, [ORIO_ENV]: String(ms) } });
  if (elixe(r)) {   // χωρίς το stdout: ένα «✓» μέσα σε μήνυμα λάθους μπερδεύει. Αυτό που πρόλαβε να πει μένει στο ιστορικό
    if (r.stdout?.trim()) log(`${onoma}, ως τη λήξη χρόνου: ${r.stdout.trim()}`);
    const fylakas = (r.stderr || '').trim().split('\n').at(-1);
    throw Object.assign(new Error(`${onoma}: ξεπέρασε το όριο χρόνου (${Math.round(ms / 1000)}'')${fylakas ? ` · ${fylakas}` : ''}`), { lixi: true });
  }
  const exodos = `${r.stdout || ''}${r.stderr || ''}`.trim();
  if (r.status === KODIKOS_SYNEXEIAS) {   // όχι σφάλμα: ό,τι γράφτηκε έχει επαληθευτεί, μένουν κι άλλα
    log(exodos);
    throw Object.assign(new Error(`${onoma}: ${exodos.split('\n').at(-1)}`), { synexizetai: exodos.split('\n').at(-1) });
  }
  // ή κόπηκε μια κλήση του firebase μέσα στο script (koina.mjs)
  if (r.status !== 0 && /ΛΗΞΗ ΧΡΟΝΟΥ|ETIMEDOUT/.test(r.stderr || '')) throw Object.assign(new Error(`${onoma}: ξεπέρασε το όριο χρόνου · ${r.stderr.trim().split('\n').filter(Boolean).join(' / ')}`), { lixi: true });
  if (r.status !== 0) throw Object.assign(new Error(`${onoma}: ${exodos || `απέτυχε (κωδικός ${r.status ?? '—'}${r.signal ? `, σήμα ${r.signal}` : ''})`}`), { kodikos: r.status });
  return exodos;
}

/** Ανέβασμα με script που έχει --epalithefsi (σχέδια άδειας, δεδομένα 3D). Λήξη χρόνου δεν λέει αν ανέβηκαν: το κρίνει μια χωριστή επαλήθευση, που μόνο διαβάζει. Ίδια η βάση → ανέβηκαν·
 *  αλλιώς το αρχικό σφάλμα, και ο επόμενος γύρος συνεχίζει με ό,τι λείπει. */
function anevaseMeEpalithefsi(onoma, id) {
  try { return script(onoma, id); } catch (e) {
    if (!e.lixi) throw e;
    let epalithefsi;
    try { epalithefsi = script(onoma, id, '--epalithefsi'); } catch (e2) { throw new Error(`${e.message} · ${keimenoSfalmatos(e2)}`); }
    return `⚠ ${e.message}, αλλά η βάση είναι σωστή\n${epalithefsi}`;
  }
}

/** ΚΑΤ-ΜΟΝΤΕΛΟ-01: τρέχει το katopsi_montelou.mjs. Σφάλμα του ΔΕΝ σταματά το ανέβασμα των ελέγχων (μένει το παλιό
 *  katopsi_montelo.js)· γράφεται στο log και στο αρχείο κατάστασης μόνο όταν αλλάζει, όχι σε κάθε γύρο. */
function katopsiMontelou(id, k) {
  let m;
  try { m = script('katopsi_montelou.mjs', id); } catch (e) { m = `✗ ${keimenoSfalmatos(e)}`; }
  m = m.split('\n').filter(x => /^[✓⚠✗]/.test(x.trim())).join(' / ') || undefined;
  if (m === k.katopsi_montelou) return;
  if (m) log(`[${id}] κάτοψη μοντέλου: ${m}`);
  k.katopsi_montelou = m;
  try { grapseKatastasi(id, k); } catch { /* γράφεται στο τέλος του γύρου */ }
}

function anafora(fakelos, ergo, k) {
  const g = [
    `Αυτόματο ανέβασμα ελέγχων στο https://pagonis-elegxoi.web.app/?ergo=${ergo}  (C:\\pagonis-elegxoi\\scripts\\sygxronismos.mjs)`,
    `Τελευταίο επιτυχημένο ανέβασμα: ${k.teleytaio_ok || '—'}${k.ti ? `  (${k.ti})` : ''}`,
    `Αποτύπωμα δεδομένων: ${(k.dedomena || '—').slice(0, 16)}   σελίδας: ${(k.html || '—').slice(0, 16)}`
      + (k.meletes || k.meleti_html ? `   μελετών: ${(k.meletes || '—').slice(0, 16)}   σελίδας μελέτης: ${(k.meleti_html || '—').slice(0, 16)}` : ''),
    ...(k.montela ? [`Αποτύπωμα μοντέλων 3D: ${k.montela.slice(0, 16)}`] : []),
    ...(k.dedomena3d ? [`Αποτύπωμα δεδομένων 3D: ${k.dedomena3d.slice(0, 16)}`] : []),
    ...(k.sxedia ? [`Αποτύπωμα σχεδίων άδειας: ${k.sxedia.slice(0, 16)}`] : []),
    ...(k.katopsi_montelou ? [`Κάτοψη μοντέλου: ${k.katopsi_montelou}`] : []),
    ...(k.public_n ? [`Αποτύπωμα αρχείων σελίδας (public/): ${k.public_n} αρχεία, ${(k.index || '—').slice(0, 16)}`] : []),
    ...(k.synexizetai ? [`Σε εξέλιξη: ${k.synexizetai}`] : []),
    k.sfalma ? `ΣΦΑΛΜΑ ${k.sfalma_ora}: ${k.sfalma}` : 'Σφάλμα: κανένα',
  ];
  // γράφεται μόνο όταν διαφέρει: έτσι διορθώνεται και ένα παλιό μήνυμα που έμεινε (π.χ. από χαλασμένο .katastasi), χωρίς
  // να ξαναγράφεται το αρχείο σε κάθε γύρο
  const p = join(fakelos, '_ANEVASMA_KATASTASI.txt');
  const keimeno = g.join('\r\n') + '\r\n';
  try { if (!existsSync(p) || readFileSync(p, 'utf8') !== keimeno) writeFileSync(p, keimeno, 'utf8'); } catch { /* ο φάκελος του έργου ίσως δεν φαίνεται */ }
}

function keimenoSfalmatos(e) {
  const s = e.message.split('\n').filter(Boolean).slice(-3).join(' / ');
  return /credential|authenticat|firebase login|not logged/i.test(e.message)
    ? `${s} → ΛΥΣΗ: γραμμή εντολών → firebase login --reauth (μία φορά), μετά το κουμπί «Ανέβασμα ελέγχων».` : s;
}

/** Γράφει το σφάλμα στην κατάσταση. false = το ίδιο σφάλμα γράφτηκε πριν από λιγότερο από 10' (γύρος κάθε 1': να μη
 *  γεμίζει το ιστορικό και να μην ξαναγράφεται το αρχείο κατάστασης κάθε λεπτό). Το κουμπί γράφει πάντα. */
function grapseSfalma(k, e) {
  const s = keimenoSfalmatos(e);
  if (!TORA && k.sfalma === s && Date.now() - (k.sfalma_ms || 0) < XANA_MS) return false;
  k.sfalma = s;
  k.sfalma_ora = ora();
  k.sfalma_ms = Date.now();
  return true;
}
function svise(k) { for (const a of ['sfalma', 'sfalma_ora', 'sfalma_ms', 'apotyxia', 'synexizetai']) delete k[a]; }

/** Ένα αποτύπωμα για ΟΛΑ όσα μετρά το έργο: «ίδια αρχεία με την αποτυχία;» */
const synolo = a => sha(JSON.stringify([a.dedomena, a.html, a.meletes, a.meleti_html, a.montela, a.sxedia, a.selida, a.vivliothiki, ...(a.dedomena3d ? [a.dedomena3d] : [])]));

/** Ένα έργο: επιστρέφει τι ανέβηκε ([] = τίποτα· αν μένουν κι άλλα, το λέει το synexizetai της κατάστασης), null αν τα αρχεία αλλάζουν ακόμη, ή 'xana' αν τα ίδια αρχεία απέτυχαν
 *  πριν από λιγότερο από 10' (το σφάλμα μένει γραμμένο).
 *  Ό,τι κι αν πάει στραβά (από την πρώτη ανάγνωση ως το deploy), γράφεται στην κατάσταση και στο αρχείο κατάστασης. */
function ergo(id, meSelida) {
  const k = katastasi(id);
  let fakelos = null;
  let apotypoma = null;  // τι προσπαθήσαμε να ανεβάσουμε (null = δεν φτάσαμε σε ανέβασμα)
  let allaxe = false;    // γράφουμε κατάσταση μόνο όταν κάτι έγινε ή άλλαξε, όχι σε κάθε άδειο γύρο
  try {
    fakelos = fakelosErgou(id);
    const fMeleton = fakelosMeleton(id);
    const fMontelon = fakelosMontelon(id);
    const fSxedion = fakelosSxedion(id);
    const fDedomenon3d = fakelosDedomenon3d(id);
    const glbKlasi = fMontelon ? glbKlasiErgou(id) : null;
    const glbArthroseis = fMontelon ? glbArthroseisErgou(id) : null;
    const allagi = oraAllagis({ orio: ORIO_MELLONTOS_MS });
    let leipeiApo = null;   // πότε είδαμε πρώτη φορά σε αυτόν τον γύρο ότι λείπει μελέτη χώρων που είχε ανέβει
    const metra = () => {
      const x = apotypomata(fakelos, meSelida, fMeleton, fMontelon, glbKlasi, glbArthroseis, fSxedion, fDedomenon3d);
      Object.assign(x, allagi(x.ores));   // neotero, mellon
      // ΦΩΣ-ΑΕΡΑΣ-01: και η διαγραφή περιμένει την ησυχία, μήπως το αρχείο ξαναγράφεται. Όχι με την ώρα του φακέλου: στο FAT32 δεν
      // αλλάζει όταν σβήνεται αρχείο, και ώρα στο μέλλον θα κρατούσε έξω κάθε ανέβασμα
      const leipei = Boolean(fMontelon) && Boolean(k.meletes_xoron?.some(a => !arxeiaFosAera(fMontelon).includes(a)));
      leipeiApo = leipei ? leipeiApo ?? Date.now() : null;
      if (leipei) x.neotero = Math.max(x.neotero, leipeiApo);
      return x;
    };
    // αρχείο που γράφεται αυτή τη στιγμή (μισό ergo.js, λείπει για λίγο) δεν είναι σφάλμα: ξανά έως 30''. Σφάλμα που
    // είναι ήδη γραμμένο δεν περιμένει ξανά (να μην κρατά την κλειδαριά σε κάθε γύρο).
    const metraMeAnoxi = () => {
      for (const orio = Date.now() + HSYXIA_MS; ;) {
        try { return metra(); } catch (e) {
          if (Date.now() >= orio || keimenoSfalmatos(e) === k.sfalma) throw e;
          ypnos(BIMA_MS);
        }
      }
    };
    // ΚΑΤ-ΜΟΝΤΕΛΟ-01: πρώτα η κάτοψη του μοντέλου από τα DXF της τρέχουσας αναθεώρησης (ίδια πηγή → δεν γράφει
    // τίποτα)· μετά μετριέται μαζί με τα άλλα δεδομένα και ανεβαίνει από το ίδιο κανάλι.
    if (katopsiMontelouErgou(id)) katopsiMontelou(id, k);
    let a = metraMeAnoxi();
    // τι κάνει τη σελίδα «αλλαγμένη»: κενό = ίδια (το αντίγραφο της βιβλιοθήκης μετρά όταν διαφέρει από την πηγή)
    const aitiesSelidas = () => [
      a.html !== k.html && 'ΕΛΕΓΧΟΙ.html',
      a.meleti_html !== (k.meleti_html ?? null) && 'meleti.html',
      a.selida !== k.public && 'αρχεία του public/',
      a.vivliothiki !== a.vivliothiki_public && `πηγή της βιβλιοθήκης 3D (${VIVLIOTHIKI})`,
      k.ekkremei_selida && 'deploy που είχε αποτύχει',
    ].filter(Boolean);
    const selidaIdia = () => !aitiesSelidas().length;
    // ΑΝΕΒ-ΑΡΘ-01: μοντέλο που ανέβηκε ΧΩΡΙΣ κλάση IFC / τύπο / γονέα (το glb-klasi απέτυχε) → ξανά μετά από 10' (κουμπί: αμέσως),
    // αλλιώς θα έμενε χωρίς αυτά ώσπου να αλλάξει το ίδιο το μοντέλο
    // ΑΝΕΒ-ΑΡΘ-01: το ίδιο, χωριστά, για μοντέλο που ανέβηκε χωρίς αρθρώσεις (xoris_arthroseis)
    const xanaKlasi = () => Boolean(a.montela) && k.montela === a.montela && Object.keys(ELLEIPSEIS_MONTELOU).filter(e => ELLEIPSEIS_MONTELOU[e].xana !== false)
      .some(e => k[e]?.montela === a.montela && (TORA || Date.now() - k[e].ms >= XANA_MS));
    const idia = () => a.dedomena === k.dedomena && a.meletes === (k.meletes ?? null) && a.montela === (k.montela ?? null) && !xanaKlasi()
      && a.sxedia === (k.sxedia ?? null) && a.dedomena3d === (k.dedomena3d ?? null)
      && (!meSelida || selidaIdia());
    if (idia()) {
      if (k.sfalma || k.synexizetai) {             // το παλιό σφάλμα λύθηκε, ή τα αρχεία γύρισαν σε ό,τι είναι ήδη ανεβασμένο
        svise(k); allaxe = true;
        if (eidop.svise(k)) anakoinose(eidop.minymaAnakampsis());
      }
      else anafora(fakelos, id, k);                // το αρχείο κατάστασης να λέει την αλήθεια
      return [];
    }
    const prosfati = x => !TORA && k.apotyxia?.apotypoma === synolo(x) && Date.now() - k.apotyxia.ms < XANA_MS;
    if (prosfati(a)) return 'xana';
    allaxe = true;

    // μία γραμμή ανά αρχείο και ώρα του, όχι σε κάθε γύρο· γράφεται αμέσως, γιατί γύρος που τα παρατά στην αναμονή δεν γράφει κατάσταση
    const eidopoiiseMellon = () => {
      if (!a.mellon || k.mellon === kleidiAllagis(a.mellon)) return;
      k.mellon = kleidiAllagis(a.mellon);
      grapseKatastasi(id, { ...katastasi(id), mellon: k.mellon });
      const { arxeio, diafora, alla } = a.mellon;
      log(`⚠ [${id}] ${basename(arxeio)}: ώρα αρχείου στο μέλλον κατά ${keimenoDiaforas(diafora)}${alla ? ` (και άλλα: ${alla})` : ''}, πιθανόν λάθος ρολόι στον υπολογιστή που το έγραψε. Μετρά ως αλλαγή τώρα.`);
    };
    eidopoiiseMellon();
    const hsyxia = TORA ? HSYXIA_TORA_MS : HSYXIA_MS;
    const telos = Date.now() + (TORA ? ANAMONI_TORA_MS : ANAMONI_MS);
    while (Date.now() - a.neotero < hsyxia) {
      if (Date.now() >= telos) { allaxe = false; return null; }
      if (TORA) console.log('Τα αρχεία μόλις άλλαξαν, περιμένω να ολοκληρωθεί η αλλαγή…');
      ypnos(BIMA_MS);
      a = metraMeAnoxi();
      eidopoiiseMellon();
    }
    if (idia() || prosfati(a)) { allaxe = false; return idia() ? [] : 'xana'; }   // γύρισαν πίσω όσο περιμέναμε
    apotypoma = synolo(a);

    // όλοι οι έλεγχοι ΠΡΙΝ από το πρώτο ανέβασμα: ή όλα ή τίποτα
    if (a.dedomena !== k.dedomena) script('anevasma.mjs', id, '--elegxos');
    if (a.meletes && a.meletes !== k.meletes) script('meletes.mjs', id, '--elegxos');
    if (a.montela && (a.montela !== k.montela || xanaKlasi())) script('montela.mjs', id, '--elegxos');
    // και όταν άλλαξε μόνο το μοντέλο: το ζευγάρι πρέπει να είναι από το ίδιο IFC, αλλιώς δεν ανεβαίνει ούτε το μισό
    if (a.dedomena3d && (a.dedomena3d !== k.dedomena3d || a.montela !== (k.montela ?? null))) script('dedomena3d.mjs', id, '--elegxos');
    if (a.sxedia && a.sxedia !== k.sxedia) script('sxedia.mjs', id, '--elegxos-vasis');   // και απέναντι στη βάση: μήπως χάνονται λεπτομέρειες

    // ΕΚΔ-03: μετά τους ελέγχους (αποτυχία τους δεν καίει αριθμό) και πριν από τα δεδομένα, που πάνε τον αριθμό στη σελίδα
    if (meSelida && !selidaIdia() && thaAneveiSelida(id, k, a)) {
      if (metra().dedomena !== a.dedomena) throw new Error('τα δεδομένα άλλαξαν πριν από το ανέβασμα');
      const { v, aitia } = aftomatiEkdosi({ k, fakelos, publicF: PUBLIC, riza: RIZA });
      log(`[${id}] αριθμός έκδοσης: ${v ? `γράφτηκε αυτόματα η ${v}` : `δεν γράφτηκε αυτόματα (${aitia})`}`);
      if (v) {
        // μόνο τα δεδομένα: ό,τι άλλο άλλαξε στο μεταξύ το πιάνουν οι έλεγχοι «άλλαξε την ώρα του ανεβάσματος»
        a.dedomena = metra().dedomena;
        apotypoma = synolo(a);
        script('anevasma.mjs', id, '--elegxos');
      }
    }

    const ti = [];
    let synexizetai = null;   // σχέδια που δεν χώρεσαν σε αυτόν τον γύρο
    if (a.dedomena !== k.dedomena) {
      log(`[${id}] ανέβασμα δεδομένων…`);
      const exodosAnevasmatos = script('anevasma.mjs', id);
      log(exodosAnevasmatos);
      for (const g of exodosAnevasmatos.split('\n')) if (g.includes(SIMA_ASYMFONIAS)) anakoinose(`[${id}] ${g.replace(/^⚠\s*/, '')}`);   // όχι σιωπηλά, και στο Telegram
      const meta = metra();
      if (meta.dedomena !== a.dedomena) throw new Error('τα αρχεία άλλαξαν την ώρα του ανεβάσματος· θα ξαναγίνει στον επόμενο γύρο');
      k.dedomena = a.dedomena;
      ti.push('δεδομένα');
    }
    if (a.meletes !== (k.meletes ?? null)) {
      if (a.meletes) {   // χωρίς φάκελο μελετών (βγήκε από το config.json) δεν σβήνεται τίποτα από τη βάση
        log(`[${id}] ανέβασμα μελετών ακινήτων…`);
        log(script('meletes.mjs', id));
        const meta = metra();
        if (meta.meletes !== a.meletes) throw new Error('οι μελέτες άλλαξαν την ώρα του ανεβάσματος· θα ξαναγίνει στον επόμενο γύρο');
        ti.push('μελέτες');
      }
      k.meletes = a.meletes;
    }
    if (a.montela !== (k.montela ?? null) || xanaKlasi()) {
      if (a.montela) {   // χωρίς "montela" στο config.json δεν σβήνεται τίποτα από τη βάση
        const xana = xanaKlasi();
        log(`[${id}] ${xana ? 'νέα δοκιμή εμπλουτισμού και ' : ''}ανέβασμα μοντέλου 3D…`);
        const exodosMontelon = script('montela.mjs', id);
        log(exodosMontelon);
        const meta = metra();
        if (meta.montela !== a.montela) throw new Error('το μοντέλο 3D άλλαξε την ώρα του ανεβάσματος· θα ξαναγίνει στον επόμενο γύρο');
        ti.push('μοντέλο 3D');
        for (const [e, { sima, lysi, xana: xanadokimi = true }] of Object.entries(ELLEIPSEIS_MONTELOU)) {
          if (exodosMontelon.includes(sima)) {
            // μία ειδοποίηση ανά μοντέλο, όχι σε κάθε νέα δοκιμή
            if (k[e]?.montela !== a.montela) {
              const g = exodosMontelon.split('\n').find(x => x.includes(sima)) || '';
              anakoinose(`[${id}] ${g.replace(/^⚠\s*/, '')}${xanadokimi ? ` Νέα δοκιμή κάθε ${XANA_MS / 60_000}'.` : ''}`);
            }
            k[e] = { montela: a.montela, ms: Date.now() };
          } else {
            if (k[e] && exodosMontelon.includes(lysi.simadi)) log(`[${id}] ${lysi.keimeno}`);
            delete k[e];
          }
        }
        // ΦΩΣ-ΑΕΡΑΣ-01: μελέτη χώρων που υπήρχε στο προηγούμενο ανέβασμα και δεν υπάρχει πια έφυγε και από τη σελίδα: όχι σιωπηλά
        const xoron = arxeiaFosAera(fMontelon), efygan = (k.meletes_xoron ?? []).filter(x => !xoron.includes(x));
        if (efygan.length) {
          const m = `[${id}] ${efygan.join(', ')}: δεν υπάρχει πια στον φάκελο του μοντέλου 3D, και η μελέτη δεν φαίνεται πια στη σελίδα.`;
          log(m); anakoinose(m);
        }
        if (xoron.length) k.meletes_xoron = xoron; else delete k.meletes_xoron;
      } else for (const e of Object.keys(ELLEIPSEIS_MONTELOU)) delete k[e];
      k.montela = a.montela;
    }
    if (a.dedomena3d !== (k.dedomena3d ?? null)) {
      if (a.dedomena3d) {   // χωρίς "dedomena3d" στο config.json δεν σβήνεται τίποτα από τη βάση
        log(`[${id}] ανέβασμα δεδομένων 3D…`);
        const exodos = anevaseMeEpalithefsi('dedomena3d.mjs', id);
        log(exodos);
        for (const g of exodos.split('\n')) if (g.includes(SIMA_IDS_SVISTIKE)) log(`[${id}] ${g}`);   // δική του γραμμή στο ιστορικό
        const meta = metra();
        if (meta.dedomena3d !== a.dedomena3d) throw new Error('τα δεδομένα 3D άλλαξαν την ώρα του ανεβάσματος· θα ξαναγίνει στον επόμενο γύρο');
        ti.push('δεδομένα 3D');
      }
      k.dedomena3d = a.dedomena3d;
    }
    if (a.sxedia !== (k.sxedia ?? null)) {
      if (a.sxedia) {   // χωρίς "sxedia" στο config.json δεν σβήνεται τίποτα από τη βάση
        log(`[${id}] ανέβασμα σχεδίων άδειας…`);
        try { log(anevaseMeEpalithefsi('sxedia.mjs', id)); } catch (e) {
          if (!e.synexizetai) throw e;
          synexizetai = `σχέδια άδειας, ${e.synexizetai}`;
        }
        if (!synexizetai) {
          const meta = metra();
          if (meta.sxedia !== a.sxedia) throw new Error('τα σχέδια άδειας άλλαξαν την ώρα του ανεβάσματος· θα ξαναγίνει στον επόμενο γύρο');
          ti.push('σχέδια άδειας');
        }
      }
      if (!synexizetai) k.sxedia = a.sxedia;
    }
    if (!synexizetai && meSelida && !selidaIdia()) {
      const aities = aitiesSelidas();
      const ti_ekane = [];
      if (a.vivliothiki !== a.vivliothiki_public) {
        antigrafiVivliothikis(a.pigi, a.vivliothiki);
        ti_ekane.push(`βιβλιοθήκη 3D → public/${VIVLIOTHIKI}`);
      }
      ti_ekane.push(script('viewer.mjs', id));
      if (a.meleti_html) ti_ekane.push(script('meleti.mjs', id));
      log(`[${id}] ${k.public ? `άλλαξε: ${aities.join(', ')}` : 'πρώτος έλεγχος όλων των αρχείων της σελίδας'}: ${ti_ekane.join(' · ')}`);
      elegxosPublic();                       // δίχτυ ακριβώς πριν από το deploy
      const metaChoris = hashPublic(true);   // για το «άλλαξε;» του επόμενου γύρου
      const meta = hashPublic();             // ΟΛΑ τα αρχεία που θα ανέβουν, με τα παραγόμενα
      // deploy όταν το public/ διαφέρει από το τελευταίο που ανέβηκε· deploy που είχε αποτύχει: ξανά, ό,τι κι αν δείχνει
      if (k.ekkremei_selida || meta.hash !== k.index) {
        k.ekkremei_selida = true;            // μένει γραμμένο αν το deploy αποτύχει (finally)
        const { ekdosi: ek, sfalma: sfalmaEk } = asfalesGrapseEkdosiKodika(PUBLIC, RIZA);   // ΕΚΔ-02: ποιο commit ανεβαίνει, και πότε· αποτυχία ⇒ deploy χωρίς ένδειξη
        if (sfalmaEk) log(`[${id}] έκδοση κώδικα: η εγγραφή απέτυχε (${sfalmaEk})· deploy χωρίς ένδειξη`);
        else log(`[${id}] έκδοση κώδικα: ${ek ? `${ek.sha.slice(0, 7)} (${ek.kladi ?? 'χωρίς κλάδο'})` : 'άγνωστη (όχι repository git)· χωρίς ένδειξη'}`);
        deployMeEpalithefsi(id);
        delete k.ekkremei_selida;
        selidaAnevike(k, ek?.sha);
        ti.push('σελίδα');
        log(`[${id}] deploy hosting OK (${meta.n} αρχεία του public/)· ό,τι άλλαξε στο public/ θέλει commit`);
      }
      k.html = a.html;
      k.meleti_html = a.meleti_html;
      // αυτό που ΜΕΤΡΗΘΗΚΕ πριν από το deploy: αν κάτι άλλαξε στο μεταξύ, ο επόμενος γύρος το ξαναβλέπει και το ανεβάζει
      k.public = metaChoris.hash;
      k.index = meta.hash;
      k.public_n = meta.n;
    }
    // «η σελίδα ανέβηκε» μία φορά ανά έκδοση που φτάνει στη σελίδα (και με ανέβασμα μόνο δεδομένων)
    // όσο η σελίδα της έκδοσης εκκρεμεί (σχέδια που συνεχίζονται), το μήνυμα περιμένει: ο κώδικάς της δεν ανέβηκε ακόμη
    if (ti.includes('σελίδα') || (ti.includes('δεδομένα') && !(synexizetai && k.ekdosi_ekkremei))) {
      try {
        const ekdoseis = eidop.diavaseEkdoseis(fakelos);
        const ap = eidop.apofasiEpityxias(k, ti, ekdoseis);
        if (ap?.steile) anakoinose(eidop.minymaEpityxias({ rec: ap.rec, ergo: id, ekdoseis, anakampsi: eidop.svise(k) }));
      } catch (e3) { log(`⚠ [${id}] η ειδοποίηση ανεβάσματος δεν ετοιμάστηκε: ${e3.message}`); }
    }
    if (ti.length) {
      k.teleytaio_ok = ora();
      k.ti = ti.join(' + ');
      k.kathysterisi_s = Math.round((Date.now() - a.neotero) / 1000);   // εγγραφή τελευταίου αρχείου → ανεβασμένο και επαληθευμένο
    }
    svise(k);
    if (synexizetai) k.synexizetai = synexizetai;
    else if (eidop.svise(k)) anakoinose(eidop.minymaAnakampsis());   // (αν ανέβηκε και σελίδα, το «λειτουργεί ξανά» μπήκε ήδη στο μήνυμά της)
    return ti;
  } catch (e) {
    const neo = grapseSfalma(k, e);
    if (neo && eidop.grapseSfalma(k, keimenoSfalmatos(e))) anakoinose(eidop.minymaApotyxias(keimenoSfalmatos(e)));
    delete k.synexizetai;
    if (apotypoma) k.apotyxia = { apotypoma, ms: Date.now() };
    allaxe = neo || apotypoma !== null;
    e.siopi = !allaxe;
    throw e;
  } finally {
    if (allaxe) {
      try { grapseKatastasi(id, k); } catch (e2) { log(`✗ [${id}] η κατάσταση δεν γράφτηκε: ${e2.message}`); }
      if (fakelos) anafora(fakelos, id, k);
    }
  }
}

const FAKELOI = join(KAT, 'fakeloi.json');

/** ΣΥΓΧ-ΕΠΑΛ-01: επαλήθευση από τη ζωντανή σελίδα (epalithefsi_selidas.mjs). Επιστρέφει την έξοδό της ή πετά σφάλμα.
 *  Δικό της σταθερό όριο, έξω από το όριο του γύρου: τρέχει και όταν το deploy έφαγε όλο τον χρόνο του γύρου
 *  (ο γύρος, 13', + αυτό μένει κάτω από την κλειδαριά, 15'). */
function epalithefsi() {
  const r = trexeMeOrio(process.execPath, [join(RIZA, 'scripts', 'epalithefsi_selidas.mjs')], ORIO_EPALITHEFSIS_MS, { cwd: RIZA, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`επαλήθευση της ζωντανής σελίδας: ${(r.stderr || r.stdout || '').trim() || `κωδικός ${r.status}`}`);
  return (r.stdout || '').trim();
}

/** ΕΚΔ-03: θα γίνει deploy σε αυτόν τον γύρο; Φτιάχνει από τώρα τα παραγόμενα (ίδια εντολή, ίδιο αποτέλεσμα με το βήμα της σελίδας) και
 *  συγκρίνει: αλλαγή της πηγής που δεν αλλάζει τη σελίδα δεν παίρνει αριθμό. Αν η παραγωγή αποτύχει, το λέει το βήμα της σελίδας. */
function thaAneveiSelida(id, k, a) {
  if (k.ekkremei_selida || a.vivliothiki !== a.vivliothiki_public) return true;
  try {
    script('viewer.mjs', id);
    if (a.meleti_html) script('meleti.mjs', id);
    return hashPublic().hash !== k.index;
  } catch { return false; }
}

/** Deploy του hosting· την επιτυχία την κρίνει η ζωντανή σελίδα (ΣΥΓΧ-ΕΠΑΛ-01). Λήξη χρόνου του firebase με ζωντανή
 *  σελίδα ίδια με το public/ = ανέβηκαν (το firebase-tools άργησε να κλείσει μετά το release· το δέντρο του το έκλεισε ήδη
 *  ο φύλακας). Αλλιώς, και σε κάθε άλλη αποτυχία, σφάλμα όπως πριν. Και μετά από επιτυχές deploy, τελικός έλεγχος. */
function deployMeEpalithefsi(id) {
  try {
    firebase(['deploy', '--only', 'hosting', '--non-interactive'], orio(ORIO_FIREBASE_MS));
  } catch (e) {
    if (!/ΛΗΞΗ ΧΡΟΝΟΥ/.test(e?.message || '')) throw e;
    let ok;
    try { ok = epalithefsi(); } catch (e2) { throw new Error(`${e.message}\n${e2.message}`); }
    log(`[${id}] ✓ ανέβηκαν (το firebase άργησε να κλείσει, επαληθεύτηκε από τη ζωντανή σελίδα): ${ok}`);
    return;
  }
  log(`[${id}] επαλήθευση: ${epalithefsi()}`);
}

/** Οι φάκελοι των έργων του τελευταίου σωστού γύρου, για να φαίνεται εκεί και ένα σφάλμα του config.json. */
function thymisouFakelous(conf) {
  const f = {};
  for (const id of Object.keys(conf.erga)) { try { f[id] = fakelosErgou(id); } catch { /* γράφεται στον γύρο του έργου */ } }
  try { writeFileSync(FAKELOI, JSON.stringify(f, null, 1), 'utf8'); } catch { /* χωρίς μνήμη φακέλων */ }
}

/** Σφάλμα έξω από ένα συγκεκριμένο έργο (config.json ή απρόβλεπτο): log + αρχείο κατάστασης κάθε έργου του τελευταίου σωστού γύρου. */
function sfalmaGeniko(e, pou) {
  let f = {};
  try { f = JSON.parse(readFileSync(FAKELOI, 'utf8')); } catch {
    // χωρίς μνήμη φακέλων (πρώτη φορά ή χαλασμένο .katastasi): όσοι φάκελοι βγαίνουν από το config.json
    try {
      for (const id of Object.keys(diavaseConfig(RIZA).erga || {})) {
        try { f[id] = fakelosErgou(id); } catch { /* */ }
      }
    } catch { /* μόνο το log */ }
  }
  const ola = Object.entries(f).map(([id, fakelos]) => {
    const k = katastasi(id);
    const lathos = new Error(`${pou} (${RIZA}): ${e.message} → κανένα έργο δεν ανεβαίνει μέχρι να διορθωθεί`);
    const neo = grapseSfalma(k, lathos);
    if (neo && eidop.grapseSfalma(k, keimenoSfalmatos(lathos))) anakoinose(eidop.minymaApotyxias(keimenoSfalmatos(lathos)));
    return { id, fakelos, k, neo };
  });
  if (!ola.length || ola.some(x => x.neo)) log(`✗ ${pou}: ${e.message}`);
  for (const { id, fakelos, k } of ola.filter(x => x.neo)) {
    try { grapseKatastasi(id, k); } catch { /* */ }
    anafora(fakelos, id, k);
  }
}

function meKleidaria(fn) {
  mkdirSync(KAT, { recursive: true });
  const kl = join(KAT, 'lock');
  if (existsSync(kl) && Date.now() - statSync(kl).mtimeMs > KLEIDARIA_MS) rmSync(kl, { force: true });
  let fd;
  try { fd = openSync(kl, 'wx'); } catch (e) {
    // «τρέχει ήδη» ΜΟΝΟ όταν η κλειδαριά υπάρχει· κάθε άλλο σφάλμα (δικαιώματα, γεμάτος δίσκος) πάει στο δίχτυ ασφαλείας
    if (e.code !== 'EEXIST') throw new Error(`δεν φτιάχνεται η κλειδαριά ${kl}: ${e.message}`);
    console.log('Τρέχει ήδη ένα ανέβασμα (αυτόματο ή άλλο κουμπί). Ξαναδοκίμασε σε 1-2 λεπτά.');
    return 2;
  }
  try { return fn(); } finally { closeSync(fd); rmSync(kl, { force: true }); }
}

/** Ό,τι άφησαν στο Temp διεργασίες που έκοψε το χρονικό όριο. Παλιότεροι από έναν γύρο: κανένα βήμα δεν κρατά τόσο. */
function katharisePrososrina() {
  const { svistikan, emeinan } = svisePalious(ORIO_GYROU_MS);
  if (svistikan.length) log(`Προσωρινοί φάκελοι από ανεβάσματα που κόπηκαν, σβήστηκαν: ${svistikan.length}`);
  if (emeinan.length) console.log(`⚠ δεν σβήστηκαν προσωρινοί φάκελοι: ${emeinan.join(' · ')}`);
}

function gyros() {
  katharisePrososrina();
  let conf, selida;
  try {
    conf = diavaseConfig(RIZA);
    selida = ergoSelidas(conf);
  } catch (e) {
    sfalmaGeniko(e, 'config.json');
    return 1;
  }
  thymisouFakelous(conf);
  // μοντέλο στο public/ = κανένα ανέβασμα, ούτε δεδομένων: το σφάλμα γράφεται στο αρχείο κατάστασης κάθε έργου
  try { elegxosPublic(); } catch (e) { sfalmaGeniko(e, 'public/'); return 1; }
  if (selida === null) log('⚠ Πολλά έργα χωρίς "selida" στο config.json: η σελίδα ΔΕΝ ανεβαίνει αυτόματα, μόνο τα δεδομένα.');
  let lathos = 0;
  for (const id of Object.keys(conf.erga)) {
    try {
      const ti = ergo(id, id === selida), synexizetai = Array.isArray(ti) && katastasi(id).synexizetai;
      if (ti === null) console.log(`[${id}] τα αρχεία αλλάζουν ακόμη· ${TORA ? 'πάτα ξανά το κουμπί σε λίγο' : 'επόμενος γύρος σε 1 λεπτό'}.`);
      else if (ti === 'xana') console.log(`[${id}] ίδια αρχεία με την τελευταία αποτυχία· νέα δοκιμή κάθε 10 λεπτά, ή αμέσως με νέα αλλαγή ή με το κουμπί.`);
      else if (synexizetai) log(`… [${id}] ${ti.length ? `ανέβηκαν: ${ti.join(' + ')} · ` : ''}${synexizetai}. Συνεχίζει μόνο του στον επόμενο γύρο (σε 1').`);
      else if (ti.length) log(`✓ [${id}] ανέβηκαν: ${ti.join(' + ')} (${ora()}), ${katastasi(id).kathysterisi_s}'' μετά την τελευταία αλλαγή. Η σελίδα δείχνει πλέον την ίδια έκδοση με τα αρχεία.`);
      else if (TORA) console.log(`✓ [${id}] τίποτα νέο: η σελίδα είναι ήδη ενημερωμένη (τελευταίο ανέβασμα: ${katastasi(id).teleytaio_ok || 'πριν από την εγκατάσταση'}).`);
    } catch (e) {
      lathos++;
      if (!e.siopi) log(`✗ [${id}] ${katastasi(id).sfalma || e.message}`);
    }
  }
  // τελευταίο: το πρόχειρο κρίνεται πάνω στην έκδοση που μόλις ανέβηκε, και δεν την καθυστερεί (ADR-0044)
  for (const id of Object.keys(conf.erga)) {
    try {
      const fMontelon = fakelosMontelon(id);
      const r = proxeiroErgou(id);
      if (fMontelon) gyrosProxeirou({ id, r, kodikas: r?.pagonis_bim ?? glbKlasiErgou(id)?.pagonis_bim, indexMontelou: join(fMontelon, INDEX_MONTELOU), fakelosKatastasis: KAT, script: () => script('proxeiro.mjs', id), log });
    } catch (e) { log(`⚠ [${id}] πρόχειρο 3D: ${e.message}`); }
  }
  return lathos ? 1 : 0;
}

try {
  process.exitCode = meKleidaria(gyros);
} catch (e) {
  // δίχτυ ασφαλείας: ό,τι δεν προβλέφθηκε πιο πάνω (π.χ. δικαιώματα φακέλου, δίσκος γεμάτος, λάθος στον ίδιο τον κώδικα)
  try { sfalmaGeniko(e, 'απρόβλεπτο σφάλμα στο αυτόματο ανέβασμα'); } catch { console.error(e); }
  process.exitCode = 1;
}
await steileMinymata();

/** Στέλνει τα μηνύματα του γύρου: όλα στον Γιώργο· όσα είναι ανεβάσματος και στο bot των συνεργατών, αν έχει ρυθμιστεί
 *  (telegram_synergaton.mjs). Ποτέ δεν αλλάζει το exitCode και ποτέ δεν πετά σφάλμα. */
async function steileMinymata() {
  if (!MINYMATA.length) return;
  try {
    const arxeio = process.env.ANEVASMA_MINYMATA_ARXEIO;   // δοκιμές: γράφει εδώ αντί για Telegram
    const arxeioSyn = process.env.ANEVASMA_SYNERGATES_ARXEIO;   // δοκιμές: αρχείο-δέκτης του bot των συνεργατών
    let tg, tgSyn = null;
    if (arxeio) {
      tg = async t => appendFileSync(arxeio, `${t}\n---\n`, 'utf8');
      if (arxeioSyn) tgSyn = async t => appendFileSync(arxeioSyn, `${t}\n---\n`, 'utf8');
    } else if (process.env.NODE_TEST_CONTEXT) return;         // μέσα σε δοκιμή ΠΟΤΕ πραγματικό Telegram
    else {
      const m = await import('./egkriseis_telegram.mjs');
      tg = m.steileStonGiorgo;
      try { tgSyn = synergates.tgSynergaton(); } catch (e) { log(`⚠ Telegram συνεργατών: ${e.message} (το ανέβασμα δεν επηρεάστηκε)`); }
    }
    await synergates.steileMinymataAnevasmatos(MINYMATA, { tg, tgSyn, log });
  } catch (e) { log(`⚠ Telegram: ${e.message} (το ανέβασμα δεν επηρεάστηκε)`); }
  process.exit(process.exitCode ?? 0);   // ανοιχτή σύνδεση δικτύου δεν κρατά τη διεργασία
}
