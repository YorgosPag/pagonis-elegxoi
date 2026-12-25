// ΘΕΜ-01 βήμα 4 (#61, #182): γέφυρα θεμάτων 3D → GitHub issue + μήνυμα Telegram, στον υπολογιστή του γραφείου.
// Κάθε νέο θέμα της βάσης (themata/<έργο>/<guid>) γίνεται ΕΝΑ issue με ετικέτα thema-3d και ΕΝΑ μήνυμα στον Γιώργο.
// Όταν το θέμα γίνει «Κλειστό» στη σελίδα, το issue παίρνει σχόλιο και κλείνει.
// ΘΕΜ-BCF (Γιώργος 21/12/2026, ροή BCF 3.0 / BIMcollab / ACC: ο διορθωτής βάζει «Προς έλεγχο», ο ελεγκτής κλείνει):
//   · issue που έκλεισε από ΣΥΓΧΩΝΕΥΜΕΝΟ PR («Closes #n»· ClosedEvent.closer = PullRequest με merged) ⇒ το θέμα γίνεται
//     «Προς έλεγχο» + σχόλιο «Διορθώθηκε με PR #n — προς έλεγχο». ΠΟΤΕ «Κλειστό» αυτόματα· issue που έκλεισε με το χέρι ή από
//     τη γέφυρα δεν μετρά. Μόνο από «Ανοιχτό» / «Σε εξέλιξη».
//   · ΘΕΜ-ΑΝΑΘ (Γιώργος 22/12/2026): οι αναθεωρήσεις του μοντέλου ΔΕΝ είναι PR. Δεύτερη αιτία, ίδια εγγραφή: issue κλειστό ως
//     COMPLETED που το ΤΕΛΕΥΤΑΙΟ του σχόλιο (από μέλος του repository) αρχίζει «Εφαρμόστηκε στην αναθεώρηση P10» ⇒ «Προς έλεγχο»
//     + σχόλιο «Εφαρμόστηκε στην P10 — προς έλεγχο», μία φορά ανά (θέμα, αναθεώρηση). NOT_PLANNED ή χωρίς σήμανση: τίποτα.
//   · Αυτή είναι η ΜΟΝΗ εγγραφή της γέφυρας στα θέματα (themata/· ο αριθμός, ΘΕΜ-ΑΡ, σε χωριστό κόμβο): ΕΝΑ multi-path update στο themata/<έργο>/<guid> με ΑΚΡΙΒΩΣ δύο κλειδιά,
//     katastasi = «Προς έλεγχο» και ένα σχόλιο sxolia/<guid>. Το ελέγχει ο πελάτης (vasiFirebase.prosElegxo) πριν από το CLI.
//   · Η σελίδα «↺ Επαναφορά (Ανοιχτό)» ⇒ το issue ξανανοίγει με σχόλιο· «✓ Επαλήθευση — Κλείσιμο» ⇒ σχόλιο στο (ήδη κλειστό) issue.
// Χωρίς Cloud Functions / Storage / Blaze (πλάνο Spark): το τρέχει το bot των εγκρίσεων (egkriseis_telegram.mjs).
// Οικονομία λήψεων (Spark: 10 GB/μήνα): σε κάθε γύρο ΜΟΝΟ λίστα κλειδιών (database:get --shallow)· για κάθε ΝΕΟ θέμα
// ΜΙΑ ανάγνωση του κόμβου του (ΓΕΦ-ΑΝΘ-01, #518: αντί για τρεις, μία ανά πεδίο· κάθε κλήση του CLI κοστίζει ≈7'' μόνο
// στο ξεκίνημα). Ο κόμβος έχει και το stigmiotypo (εικόνα έως 300 KB), που κατεβαίνει μία φορά ανά νέο θέμα και πετιέται
// αμέσως: κρατιούνται μόνο τα json, katastasi, ypefthynos· η εικόνα δεν φεύγει ποτέ προς GitHub / Telegram.
// Λογαριασμός Spark: ≤ 300 KB × νέα θέματα· ακόμη και 1.000 θέματα τον μήνα = 0,3 GB από τα 10 GB.
// ΓΕΦ-ΑΝΘ-01 (#518): οι ΑΝΑΓΝΩΣΕΙΣ ξαναδοκιμάζονται (EPANALIPSI_ANAGNOSIS: exponential backoff με full jitter, η πρακτική
// του AWS Architecture Blog / Google SRE)· οι ΕΓΓΡΑΦΕΣ γίνονται μία φορά, όπως πριν (όλα ή τίποτα). Κάθε αποτυχία γράφει
// κωδικό εξόδου + stderr του CLI στο log και στο μήνυμα του σφάλματος (άρα και στην ειδοποίηση του #488).
// Ένα issue ανά guid (idempotent): το σώμα έχει κρυφή σήμανση <!-- thema-3d guid=… -->· πριν από κάθε δημιουργία το bot
// διαβάζει τα issues της ετικέτας και, αν βρει τη σήμανση, κρατά το υπάρχον (π.χ. μετά από διακοπή ανάμεσα στα βήματα).
// ΘΕΜ-ΠΛΑΙΣΙΟ (Γιώργος 21/12/2026, BCF: το θέμα διαβάζεται χωρίς viewer): πίνακας «Πλαίσιο» στο issue και μία γραμμή στο Telegram
// (όροφος, χώρος, στοιχείο, αναθεώρηση μοντέλου · έκδοση σελίδας, προέλευση + σημείο). ΜΟΝΟ τεχνικά πεδία από το json του θέματος·
// καμία εικόνα στο GitHub (το στιγμιότυπο μένει στη σελίδα / βάση), κανένα όνομα πέρα από τον «Συντάκτη» που ήδη στέλνεται.
// Εδώ οι καθαρές συναρτήσεις και ο γύρος με δοσμένους πελάτες· οι πραγματικοί (firebase, gh) στο τέλος του αρχείου.
// ΘΕΜ-ΠΙΝΕΖΑ (#231): θέμα σε σημείο της κάτοψης χωρίς στοιχείο → γραμμή «Σημείο / Γραμμή κάτοψης» στο issue και «σημείο κάτοψης»
// αντί για «0 στοιχεία» στο Telegram.
// ΘΕΜ-ΑΡΙΘ (Γιώργος 22/12/2026): το Telegram ξεκινά με τον αριθμό του issue («🧩 Νέο θέμα 3D #336: …»)· το μήνυμα φεύγει αφού
// υπάρξει το issue, άρα ο αριθμός είναι γνωστός· αν λείπει, το μήνυμα φεύγει χωρίς αυτόν (ποτέ αποτυχία).
// ΘΕΜ-ΑΡ (Γιώργος 22/12/2026, «Εγκρίνω» την πρόταση themata_ar): ο αριθμός του issue γράφεται και στη βάση,
// themata_ar/<έργο>/<guid> = n, για την κάρτα και την καρφίτσα της σελίδας («#336»). ΔΕΥΤΕΡΗ και τελευταία εγγραφή της γέφυρας:
// ένας αριθμός, μία φορά ανά θέμα (η μνήμη κρατά ar = n), ΠΡΙΝ από το Telegram· για τα θέματα που υπήρχαν ήδη, συμπλήρωση
// ORIO_ARITHMON ανά γύρο από τη μνήμη. Αποτυχία = γραμμή στο log, ξανά στον επόμενο γύρο (ποτέ εμπόδιο για issue / Telegram).
// Για τη σελίδα ο κόμβος είναι μόνο ανάγνωσης (database.rules.json: .write false)· γράφει μόνο το Firebase CLI του διαχειριστή.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ERGO_ID } from '../public/arxeia.js';
import { GUID_RE } from '../public/v3/themata.js';
import { themaApoEggrafi } from '../public/v3/themata_vasi.js';
import { grammesPlaisiou, syntomoPlaisio } from '../public/v3/plaisio_thematos.js';
import { egkyroSimeioKatopsis, mikosKatopsis } from '../public/v3/themata_bcf.js';
import { REPO } from './egkriseis_koina.mjs';
import { RIZA, firebase, mePrososrino } from './koina.mjs';
import { LIXI } from './me_orio.mjs';
import { diavaseConfig } from './rythmiseis.mjs';
import { ETIKETA_LYTHIKE, gyrosLythike } from './gefyra_lythike.mjs';

export const ETIKETA = 'thema-3d';
export const SELIDA = 'https://pagonis-elegxoi.web.app/';
export const KLEISTO = 'Κλειστό';
export const PROS_ELEGXO = 'Προς έλεγχο';
/** Μόνο από αυτές τις καταστάσεις η γέφυρα βάζει «Προς έλεγχο» (ποτέ από «Κλειστό»). */
export const ANOIXTES = Object.freeze(['Ανοιχτό', 'Σε εξέλιξη']);
/** Ο «συγγραφέας» των σχολίων της γέφυρας στη βάση (όχι λογαριασμός: κανείς χρήστης δεν έχει αυτό το uid). */
export const UID_GEFYRAS = 'gefyra-thematon';
export const SYGGRAFEAS_GEFYRAS = 'Γέφυρα θεμάτων (GitHub)';
/** Κάθε πότε κοιτά για νέα θέματα (ο βρόχος του bot γυρίζει κάθε ≤ 50''). */
export const KATHE_THEMATA_MS = 60_000;
/** Κάθε πότε κοιτά αν έκλεισαν θέματα (μία μικρή ανάγνωση ανά ανοιχτό θέμα). */
export const KATHE_KLEISIMO_MS = 5 * 60_000;
/** Μετά από σφάλμα (π.χ. χωρίς δίκτυο) ξαναδοκιμάζει σε τόσο. */
export const ANAMONI_SFALMATOS_MS = 10 * 60_000;
/** BOT-ΕΠΑΝ-01 (#488): μετά από τόσα ΙΔΙΑ σφάλματα στη σειρά η γέφυρα στέλνει ΜΙΑ ειδοποίηση στο Telegram (με 10' ανάμεσα:
 *  3 = μισή ώρα). Αλλάζει με το `gefyra_sfalmata_eidopoiisi` (1–100) στο egkriseis_telegram.json. */
export const SFALMATA_PRIN_EIDOPOIISI = 3;
export const sfalmataApoRythmiseis = rythmiseis => {
  const n = Number(rythmiseis?.gefyra_sfalmata_eidopoiisi);
  return Number.isInteger(n) && n >= 1 && n <= 100 ? n : SFALMATA_PRIN_EIDOPOIISI;
};

/** BOT-ΕΠΑΝ-01 (#488): φύλακας σφαλμάτων της γέφυρας, ώστε η αποτυχία να μη μένει σιωπηλή μόνο στο log (#488: ENOENT config.json
 *  για μία ώρα). sfalma(minyma): μετρά τα ΙΔΙΑ συνεχόμενα σφάλματα· στο N-οστό στέλνει ΜΙΑ φορά· άλλο σφάλμα = νέα μέτρηση·
 *  epitychia() = μηδενισμός (και μήνυμα «ξανά εντάξει» αν είχε ειδοποιήσει). Αποτυχία του Telegram ⇒ ξαναδοκιμάζει στο επόμενο. */
export function fylakasSfalmatonGefyras({ N = SFALMATA_PRIN_EIDOPOIISI, steile, log = () => {} }) {
  let teleytaio = null, fores = 0, eidopoiithike = false;
  return {
    async sfalma(minyma) {
      const m = String(minyma ?? '').slice(0, 300);
      if (m === teleytaio) fores++; else { teleytaio = m; fores = 1; eidopoiithike = false; }
      if (fores < N || eidopoiithike) return false;
      try {
        await steile(`⚠️ Η γέφυρα θεμάτων αποτυγχάνει ${fores} φορές στη σειρά με το ίδιο σφάλμα· τα νέα θέματα δεν φτάνουν στο GitHub:\n${xorisEmail(m)}`);
        eidopoiithike = true;
      } catch (e) { log(`✗ ειδοποίηση γέφυρας: ${e.message}`); }
      return eidopoiithike;
    },
    async epitychia() {
      const eixe = eidopoiithike;
      teleytaio = null; fores = 0; eidopoiithike = false;
      if (eixe) await steile('✅ Η γέφυρα θεμάτων δουλεύει ξανά.').catch(e => log(`✗ ειδοποίηση γέφυρας: ${e.message}`));
    },
  };
}
/** TG-ΤΑΧ-01: έλεγχος κλεισίματος σε μικρές δόσεις. Το πολύ τόσα θέματα ανά γύρο, κυκλικά: πρώτα όσα δεν ελέγχθηκαν ποτέ ή
 *  ελέγχθηκαν παλαιότερα (πεδίο elegxos της μνήμης), και ανάμεσά τους τα νεότερα issues. Κανένα θέμα δεν διαβάζεται
 *  συχνότερα από μία φορά ανά KATHE_KLEISIMO_MS, άρα οι κλήσεις του Firebase δεν ξεπερνούν τις σημερινές.
 *  Αλλάζει με το `gefyra_dosi` (1–100) στο egkriseis_telegram.json. */
export const DOSI_KLEISIMATOS = 10;
export const dosiApoRythmiseis = rythmiseis => {
  const n = Number(rythmiseis?.gefyra_dosi);
  return Number.isInteger(n) && n >= 1 && n <= 100 ? n : DOSI_KLEISIMATOS;
};
/** Ανάμεσα σε δύο γύρους όταν μένουν θέματα της δόσης για έλεγχο (αλλιώς KATHE_THEMATA_MS). */
export const ANAMONI_DOSIS_MS = 5_000;
/** Το πολύ τόσα νέα θέματα ανά γύρο: τα υπόλοιπα στον επόμενο (όχι χείμαρρος μηνυμάτων). */
export const ORIO_GYROU = 5;
/** Τα μόνα πεδία που διαβάζει για ένα θέμα. ΠΟΤΕ stigmiotypo. */
export const PEDIA = Object.freeze(['json', 'katastasi', 'ypefthynos']);
/** Πόσοι αριθμοί θεμάτων γράφονται το πολύ ανά γύρο (συμπλήρωση των παλιών). */
export const ORIO_ARITHMON = 20;
export const RIZA_ARITHMON = 'themata_ar';
/** ΓΕΦ-ΛΥΘ-01: σελίδες των κλειστών issues ανά έλεγχο (50 η καθεμία)· περιθώριο του φίλτρου «από τότε». */
export const ORIO_SELIDON = 20;
export const PERITHORIO_KLEISTON_MS = 15 * 60_000;
export const ARXEIO_MNIMIS = join(RIZA, '.katastasi', 'gefyra_thematon.json');
const ORIO_GH_MS = 60_000;
/** ΓΕΦ-ΑΝΘ-01 (#518): όριο ανά κλήση του Firebase CLI (ήταν 60'': κάποιες αναγνώσεις κολλούσαν λίγο πάνω από αυτό). */
export const ORIO_FIREBASE_MS = 120_000;
/** ΓΕΦ-ΑΝΘ-01 (#518): επανάληψη ΜΟΝΟ των αναγνώσεων. Αναμονή πριν από την προσπάθεια i+1 (i = 0, 1, …):
 *  τυχαία στο [0, min(megistoMs, vasiMs · 2^i)] (full jitter). */
export const EPANALIPSI_ANAGNOSIS = Object.freeze({ prospatheies: 3, vasiMs: 5_000, megistoMs: 30_000 });
export const kathysterisi = (i, tyxaio = Math.random, { vasiMs, megistoMs } = EPANALIPSI_ANAGNOSIS) =>
  Math.round(Math.min(1, Math.max(0, tyxaio())) * Math.min(megistoMs, vasiMs * 2 ** i));

const mianGrammi = s => String(s ?? '').replace(/\s+/g, ' ').trim();
/** ΓΕΦ-ΑΝΘ-01 (#518): σφάλμα του Firebase CLI σε μία γραμμή: «κωδικός 124 (λήξη χρόνου) · <stderr>». Πάντα με κωδικό,
 *  και «κενό stderr» όταν το CLI δεν είπε τίποτα (πριν έβγαινε κενό μήνυμα). Χωρίς email (πάει και στο Telegram). */
export function perigrafiSfalmatosFirebase(e) {
  const k = e?.kodikos;
  const kodikos = Number.isInteger(k) ? `κωδικός ${k}${k === LIXI ? ' (λήξη χρόνου)' : ''}` : e?.sima ? `σήμα ${e.sima}` : 'χωρίς κωδικό εξόδου';
  const keimeno = 'stderr' in Object(e)
    ? mianGrammi(e.stderr) || mianGrammi(e.stdout)
    : mianGrammi(String(e?.message ?? '').replace(/^firebase \S+ απέτυχε:/, ''));
  return xorisEmail(`${kodikos} · ${keimeno ? kopse(keimeno, 200) : 'κενό stderr'}`);
}

export const simansi = guid => `<!-- thema-3d guid=${guid} -->`;
export const SIMANSI = /<!--\s*thema-3d\s+guid=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\s*-->/;

export const syndesmos = (ergo, guid) => `${SELIDA}?ergo=${encodeURIComponent(ergo)}#thema=${guid}`;

const EMAIL = /[^\s@<>()[\]"',;:]+@[^\s@<>()[\]"',;:]+\.[^\s@<>()[\]"',;:]+/g;
/** Κανένα email σε issue ή μήνυμα (το repository είναι δημόσιο). */
export const xorisEmail = s => String(s ?? '').replace(EMAIL, '(email κρυμμένο)');

/** Κείμενο χρήστη για το GitHub: χωρίς email, χωρίς HTML (ούτε ψεύτικη σήμανση), χωρίς @αναφορές που ειδοποιούν. */
export const katharoGh = s => xorisEmail(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('@', '＠');

/** Ο συντάκτης: μόνο το όνομα που φαίνεται· αν η σελίδα έγραψε email (χρήστης χωρίς όνομα), ουδέτερη λέξη. */
export const onomaSyntakti = s => {
  const x = String(s ?? '').trim();
  return !x || x.includes('@') ? 'μέλος της ομάδας' : x;
};

const kopse = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Κελί πίνακα Markdown: όπως katharoGh, και το «|» δεν σπάει τον πίνακα. */
const keli = s => katharoGh(s).replaceAll('|', '\\|');

/** Ο πίνακας «Πλαίσιο» του issue (κενός αν το θέμα δεν έχει πλαίσιο: παλιά θέματα). */
export function pinakasPlaisiou(plaisio) {
  const g = grammesPlaisiou(plaisio, { orio: 10 });
  return g.length ? ['**Πλαίσιο** (αυτόματο, τη στιγμή της δημιουργίας)', '', '| | |', '|---|---|', ...g.map(({ k, v }) => `| ${keli(k)} | ${keli(v)} |`), ''] : [];
}

const arith = v => v.toFixed(2).replace('-', '−').replace('.', ',');

/**
 * ΘΕΜ-ΠΙΝΕΖΑ (#231): το σημείο κάτοψης του θέματος σε κείμενο: «x 12,35 · y −3,21 μ. · όροφος 2» ή, με δεύτερο άκρο,
 * «x … · y … → x … · y … μ. (μήκος 4,00 μ.) · όροφος 2». Κενό αν το θέμα δεν έχει σημείο κάτοψης.
 */
export function keimenoKatopsis(katopsi) {
  const k = egkyroSimeioKatopsis(katopsi);
  if (!k) return '';
  const xy = p => `x ${arith(p.x)} · y ${arith(p.y)}`;
  return (k.b ? `${xy(k)} → ${xy(k.b)} μ. (μήκος ${arith(mikosKatopsis(k))} μ.)` : `${xy(k)} μ.`) + ` · όροφος ${k.orofos}`;
}

/** Τίτλος του issue (όριο GitHub 256). */
export const titlosIssue = t => kopse(`Θέμα 3D: ${xorisEmail(t.thema.titlos).replaceAll('@', '＠')}`, 250);

/** Το σώμα του issue. t = θέμα 3D (themaApoEggrafi). */
export function somaIssue({ ergo, guid, t }) {
  const th = t.thema, st = th.stoixeia || [], ORIO = 50;
  const entoli = th.perigrafi ? th.perigrafi.split('\n').map(g => `> ${katharoGh(g)}`).join('\n') : '_(χωρίς κείμενο εντολής)_';
  return [
    simansi(guid),
    `**${katharoGh(th.titlos)}**`,
    '',
    '**Εντολή διόρθωσης**',
    entoli,
    '',
    '| | |',
    '|---|---|',
    `| Σοβαρότητα | ${katharoGh(th.sovarotita)} |`,
    `| Κατάσταση | ${katharoGh(th.katastasi)} |`,
    `| Υπεύθυνος | ${katharoGh(th.ypefthynos)} |`,
    `| Συντάκτης | ${katharoGh(onomaSyntakti(th.syggrafeas))} |`,
    `| Ημερομηνία | ${katharoGh(th.dimiourgia)} |`,
    `| Έργο | ${katharoGh(ergo)} |`,
    ...(t.akinito ? [`| Ακίνητο | ${katharoGh(t.akinito)} |`] : []),
    ...(t.katopsi ? [`| ${t.katopsi.b ? 'Γραμμή κάτοψης' : 'Σημείο κάτοψης'} | ${keli(keimenoKatopsis(t.katopsi))} |`] : []),
    `| Guid | \`${guid}\` |`,
    '',
    ...pinakasPlaisiou(t.plaisio),
    `**Στοιχεία (GlobalId)**: ${st.length || (t.katopsi ? 'κανένα — θέμα σε σημείο της κάτοψης' : 0)}`,
    ...st.slice(0, ORIO).map(g => `- \`${g}\``),
    ...(st.length > ORIO ? [`- … και άλλα ${st.length - ORIO}`] : []),
    '',
    `**Άνοιγμα στη σελίδα**: ${syndesmos(ergo, guid)}`,
    '',
    '_Δημιουργήθηκε αυτόματα από τη γέφυρα θεμάτων (ΘΕΜ-01)._',
  ].join('\n');
}

/** Πόσα στοιχεία, ή (θέμα σε σημείο της κάτοψης χωρίς στοιχείο) «σημείο κάτοψης» / «γραμμή κάτοψης 4,00 μ.». */
const posa = t => {
  const n = (t.thema.stoixeia || []).length;
  if (n || !t.katopsi) return `${n} στοιχεία`;
  const m = mikosKatopsis(t.katopsi);
  return m != null ? `γραμμή κάτοψης ${arith(m)} μ.` : 'σημείο κάτοψης';
};

/** «#336» αν ο αριθμός του issue είναι γνωστός, αλλιώς κενό (το μήνυμα φεύγει και χωρίς αυτόν). */
export const arithmosIssue = issue => (Number.isInteger(issue?.n) && issue.n > 0 ? `#${issue.n}` : '');

/** Σύντομο μήνυμα Telegram (απλό κείμενο). Πρώτη γραμμή: «🧩 Νέο θέμα 3D #336: <τίτλος>». */
export function keimenoTelegram({ ergo, guid, t, issue }) {
  const th = t.thema, n = arithmosIssue(issue);
  const entoli = th.perigrafi ? `\n${kopse(xorisEmail(th.perigrafi), 300)}` : '';
  const pl = syntomoPlaisio(t.plaisio), plaisio = pl ? `📍 ${kopse(xorisEmail(pl), 300)}\n` : '';
  const gh = issue?.url || (n ? `GitHub ${n}` : '');
  return `🧩 Νέο θέμα 3D${n ? ` ${n}` : ''}: ${kopse(xorisEmail(th.titlos), 150)}${entoli}\n`
    + `${th.sovarotita} · ${th.ypefthynos} · ${onomaSyntakti(th.syggrafeas)} · ${posa(t)}\n`
    + plaisio
    + `${gh ? `${gh}\n` : ''}${syndesmos(ergo, guid)}`;
}

export const keimenoKleisimatos = (meEpalitheusi = false) => (meEpalitheusi
  ? '✓ Η διόρθωση επαληθεύτηκε στη σελίδα: το θέμα έγινε «Κλειστό».'
  : 'Το θέμα έγινε «Κλειστό» στη σελίδα· το issue κλείνει αυτόματα.');
export const keimenoProsElegxo = pr => `Διορθώθηκε με PR #${pr} — προς έλεγχο`;
export const keimenoAnatheorisis = an => `Εφαρμόστηκε στην ${an} — προς έλεγχο`;
/** Η σταθερή σήμανση στην αρχή του τελευταίου σχολίου ενός issue που κλείνει με αναθεώρηση μοντέλου (όχι PR). */
export const SIMANSI_ANATHEORISIS = /^Εφαρμόστηκε στην αναθεώρηση (P\d{2})\b/;
const ANATHEORISI = /^P\d{2}$/;
/** Μόνο σχόλια μελών του repository μετρούν (ο ξένος δεν αλλάζει κατάσταση θέματος). */
export const MELI = Object.freeze(['OWNER', 'MEMBER', 'COLLABORATOR']);
export const keimenoEpanaforas = () => '↺ Η επαλήθευση στη σελίδα δεν πέρασε: το θέμα ξανάνοιξε («Ανοιχτό»)· χρειάζεται νέα διόρθωση.';

/** Σταθερό guid σχολίου ανά (θέμα, PR) ή (θέμα, αναθεώρηση): μια επανάληψη γράφει το ΙΔΙΟ κλειδί (idempotent). */
export function guidSxoliou(guid, pr, eidos = 'pr') {
  const h = createHash('sha256').update(`thema-3d/${guid}/${eidos}/${pr}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${(8 + (parseInt(h[16], 16) & 3)).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * Η ΜΟΝΗ εγγραφή της γέφυρας στο themata/: { katastasi: «Προς έλεγχο», "sxolia/<guid>": σχόλιο } (σχήμα = database.rules.json).
 * Αιτία: ΕΙΤΕ pr (συγχωνευμένο PR) ΕΙΤΕ anatheorisi («P10», αναθεώρηση μοντέλου).
 */
export function enimerosiProsElegxo({ guid, pr, anatheorisi, tora }) {
  if (!GUID_RE.test(guid || '')) throw new Error('άκυρο θέμα για «Προς έλεγχο»');
  const mePr = pr !== undefined;
  if (mePr === (anatheorisi !== undefined)) throw new Error('«Προς έλεγχο»: ή PR ή αναθεώρηση, ακριβώς ένα');
  if (mePr ? !Number.isInteger(pr) || pr <= 0 : !ANATHEORISI.test(String(anatheorisi))) throw new Error('άκυρο PR ή αναθεώρηση για «Προς έλεγχο»');
  const sx = mePr ? guidSxoliou(guid, pr) : guidSxoliou(guid, anatheorisi, 'anatheorisi');
  return {
    katastasi: PROS_ELEGXO,
    [`sxolia/${sx}`]: { uid: UID_GEFYRAS, syggrafeas: SYGGRAFEAS_GEFYRAS, keimeno: mePr ? keimenoProsElegxo(pr) : keimenoAnatheorisis(anatheorisi), imerominia: new Date(tora).toISOString() },
  };
}

/** Ελέγχει ότι μια εγγραφή είναι ΑΚΡΙΒΩΣ το σχήμα της enimerosiProsElegxo (αλλιώς σφάλμα: τίποτα δεν γράφεται). */
export function elegxosEnimerosis(guid, e) {
  const k = Object.keys(e || {});
  const sx = k.find(x => x.startsWith('sxolia/'));
  const c = sx && e[sx];
  const ok = k.length === 2 && k.includes('katastasi') && e.katastasi === PROS_ELEGXO && sx && GUID_RE.test(sx.slice(7))
    && c && typeof c === 'object' && Object.keys(c).sort().join() === 'imerominia,keimeno,syggrafeas,uid'
    && c.uid === UID_GEFYRAS && c.syggrafeas === SYGGRAFEAS_GEFYRAS && /^(Διορθώθηκε με PR #\d+|Εφαρμόστηκε στην P\d{2}) — προς έλεγχο$/.test(c.keimeno)
    && typeof c.imerominia === 'string' && c.imerominia.length <= 40 && GUID_RE.test(guid || '');
  if (!ok) throw new Error('η γέφυρα γράφει ΜΟΝΟ katastasi = «Προς έλεγχο» και ένα σχόλιο');
  return e;
}

/**
 * Από την απάντηση GraphQL: αριθμός issue → αιτία «Προς έλεγχο»:
 *   { pr }          · το έκλεισε ΣΥΓΧΩΝΕΥΜΕΝΟ PR (τελευταίο ClosedEvent)· προηγείται·
 *   { anatheorisi } · κλειστό ως COMPLETED και το ΤΕΛΕΥΤΑΙΟ σχόλιο, από μέλος, αρχίζει «Εφαρμόστηκε στην αναθεώρηση P10».
 * Κλειστό ως NOT_PLANNED / DUPLICATE ή χωρίς σήμανση: δεν μπαίνει.
 */
export function kleistaApo(apantisi) {
  const m = new Map();
  for (const i of apantisi?.data?.repository?.issues?.nodes || []) {
    if (!Number.isInteger(i?.number)) continue;
    const c = i.timelineItems?.nodes?.at(-1)?.closer;
    if (c?.__typename === 'PullRequest' && c.merged === true && Number.isInteger(c.number)) { m.set(i.number, { pr: c.number }); continue; }
    const s = i.comments?.nodes?.at(-1);
    const an = i.stateReason === 'COMPLETED' && MELI.includes(s?.authorAssociation) && SIMANSI_ANATHEORISIS.exec(String(s?.body ?? '').trimStart())?.[1];
    if (an) m.set(i.number, { anatheorisi: an });
  }
  return m;
}

/** ΓΕΦ-ΛΥΘ-01: όπως το kleistaApo, και κάθε άλλο κλειστό issue (με το χέρι, NOT_PLANNED, χωρίς σήμανση) → { xeiro: true }. */
export function kleistaOlaApo(apantisi) {
  const m = kleistaApo(apantisi);
  for (const i of apantisi?.data?.repository?.issues?.nodes || []) if (Number.isInteger(i?.number) && !m.has(i.number)) m.set(i.number, { xeiro: true });
  return m;
}

/** Μόνο τα συγχωνευμένα PR: αριθμός issue → αριθμός PR. */
export const kleistaMePrApo = apantisi => new Map([...kleistaApo(apantisi)].filter(([, a]) => a.pr).map(([n, a]) => [n, a.pr]));

/** Από τα σώματα των issues της ετικέτας: guid → αριθμός issue (ο μικρότερος, αν κάποτε βρεθούν δύο). */
export function issuesAnaGuid(issues) {
  const m = new Map();
  for (const i of issues || []) {
    const g = SIMANSI.exec(String(i?.body || ''))?.[1];
    if (g && Number.isInteger(i.number) && !(m.get(g)?.n < i.number)) m.set(g, { n: i.number, url: i.url || null });
  }
  return m;
}

/** Μνήμη της γέφυρας: { themata: { "<έργο>/<guid>": { n, url, telegram, kleisto, akyro, ar, elegxos } }, kleisimo, kleistaMexri }.
 *  elegxos = πότε διαβάστηκε τελευταία φορά η κατάσταση του θέματος (TG-ΤΑΧ-01).
 *  kleistaMexri = ως πότε έχουν περαστεί ΟΛΑ τα κλειστά issues (ΓΕΦ-ΛΥΘ-01): το επόμενο ερώτημα ζητά μόνο όσα άλλαξαν μετά.
 *  lythike = { <έργο>: { sha, ids } }: η τελευταία δημοσίευση του 3D που είδε η ένδειξη «λύθηκε;» (ΓΕΦ-ΛΥΘ-01). */
function mnimi(diavase, grapse) {
  return {
    ola: () => diavase(),
    pare: k => diavase().themata[k] || null,
    vale(k, e) { const x = diavase(); x.themata[k] = { ...(x.themata[k] || {}), ...e }; grapse(x); },
    kleisimo: () => Number(diavase().kleisimo) || 0,
    valeKleisimo(t) { const x = diavase(); x.kleisimo = t; grapse(x); },
    kleistaMexri: () => Number(diavase().kleistaMexri) || 0,
    valeKleistaMexri(t) { const x = diavase(); x.kleistaMexri = t; grapse(x); },
    lythike: ergo => diavase().lythike?.[ergo] || null,
    valeLythike(ergo, sha, ids) { const x = diavase(); x.lythike = { ...(x.lythike || {}), [ergo]: { sha, ids } }; grapse(x); },
  };
}
const kenh = () => ({ themata: {}, kleisimo: 0 });
const kanonikh = x => (x && typeof x === 'object' && x.themata && typeof x.themata === 'object' ? x : kenh());

/** Αρχείο στο .katastasi/ (εκτός git), γράψιμο μέσω προσωρινού + rename. Αρχείο που δεν διαβάζεται = σφάλμα. */
export function mnimiSeArxeio(arxeio = ARXEIO_MNIMIS) {
  return mnimi(
    () => {
      let k;
      try { k = readFileSync(arxeio, 'utf8'); } catch (e) {
        if (e.code === 'ENOENT') return kenh();
        throw new Error(`η μνήμη της γέφυρας δεν διαβάζεται (${e.code || e.message})`);
      }
      try { return kanonikh(JSON.parse(k)); } catch { return kenh(); }
    },
    x => { mkdirSync(dirname(arxeio), { recursive: true }); writeFileSync(`${arxeio}.tmp`, JSON.stringify(x)); renameSync(`${arxeio}.tmp`, arxeio); },
  );
}

export function mnimiStiMnimi() {
  let x = kenh();
  return mnimi(() => structuredClone(x), n => { x = structuredClone(n); });
}

/** Τα θέματα που έχουν issue και μπορεί ακόμη να αλλάξουν (όχι κλειστά, όχι άκυρα), για τα έργα του γύρου. */
const egkyraThemata = (mnimi, erga) => Object.entries(mnimi.ola().themata).filter(([k, e]) => {
  const [ergo, guid] = k.split('/');
  return e.n && !e.kleisto && !e.akyro && erga.includes(ergo) && GUID_RE.test(guid || '');
});

/** TG-ΤΑΧ-01: η σειρά ελέγχου κλεισίματος. Όσα πέρασε KATHE_KLEISIMO_MS από τον τελευταίο έλεγχο, πρώτα τα παλαιότερα
 *  (ποτέ = 0) και ανάμεσά τους το μεγαλύτερο issue. Κυκλικό: κάθε έλεγχος στέλνει το θέμα στο τέλος. */
export function seiraKleisimatos(mnimi, erga, tora) {
  const pote = e => Number(e.elegxos) || 0;
  return egkyraThemata(mnimi, erga).filter(([, e]) => tora - pote(e) >= KATHE_KLEISIMO_MS)
    .sort(([, a], [, b]) => pote(a) - pote(b) || b.n - a.n);
}

/**
 * Ένας γύρος της γέφυρας.
 * d = { vasi: { lista(ergo) → guid[], thema(ergo, guid) → { json, katastasi, ypefthynos }, pedio(ergo, guid, onoma) → τιμή },
 *       gh: { issues() → [{number, url, body}], dimiourgise({titlos, soma}) → {n, url}, kleise(n, sxolio) },
 *       steile(text), mnimi, erga: string[], log, tora: () => ms }
 *       vasi.prosElegxo(ergo, guid, enimerosi) · gh.kleista({ since }) → Map(issue → {pr} | {anatheorisi} | {xeiro})
 *       · gh.anoixe(n, sxolio)
 *       vasi.arithmos(ergo, guid, n) (ΘΕΜ-ΑΡ· προαιρετικό) · dosi (TG-ΤΑΧ-01, προεπιλογή DOSI_KLEISIMATOS)
 * Επιστρέφει { nea, kleistikan, prosElegxo, arithmoi } (πόσα issues άνοιξαν / έκλεισαν, πόσα θέματα έγιναν «Προς έλεγχο»,
 * πόσοι αριθμοί γράφτηκαν).
 */
export async function gyrosGefyras(d) {
  const tora = (d.tora || Date.now)();
  const log = d.log || (() => {});
  const dosi = Number.isInteger(d.dosi) && d.dosi >= 1 ? d.dosi : DOSI_KLEISIMATOS;
  let nea = 0, kleistikan = 0, prosElegxo = 0, arithmoi = 0, issues = null;
  const grapseArithmo = async (k, e) => {   // ΘΕΜ-ΑΡ: μία φορά ανά θέμα· αποτυχία = log, ξανά στον επόμενο γύρο
    if (!d.vasi.arithmos || !Number.isInteger(e?.n) || e.ar === e.n) return;
    const [ergo, guid] = k.split('/');
    try { await d.vasi.arithmos(ergo, guid, e.n); d.mnimi.vale(k, { ar: e.n }); arithmoi++; }
    catch (er) { log(`✗ θέμα ${k}: ο αριθμός #${e.n} δεν γράφτηκε στη βάση (${er.message})`); }
  };
  for (const ergo of d.erga.filter(e => ERGO_ID.test(e))) {
    const guids = (await d.vasi.lista(ergo)).filter(g => GUID_RE.test(g)).sort();
    const ekremi = guids.filter(g => { const e = d.mnimi.pare(`${ergo}/${g}`); return !e || (!e.akyro && !e.telegram); });
    for (const guid of ekremi.slice(0, ORIO_GYROU)) {
      const k = `${ergo}/${guid}`;
      const t = themaApoEggrafi(guid, await d.vasi.thema(ergo, guid));   // ΓΕΦ-ΑΝΘ-01: μία ανάγνωση, όχι μία ανά πεδίο
      if (!t) { log(`✗ θέμα ${k}: δεν διαβάζεται, το προσπερνώ`); d.mnimi.vale(k, { akyro: true }); continue; }
      let e = d.mnimi.pare(k) || {};
      if (!e.n) {
        issues ??= issuesAnaGuid(await d.gh.issues());
        const idi = issues.get(guid);
        const issue = idi || await d.gh.dimiourgise({ titlos: titlosIssue(t), soma: somaIssue({ ergo, guid, t }) });
        issues.set(guid, issue);
        d.mnimi.vale(k, { n: issue.n, url: issue.url || null });
        if (!idi) nea++;
        log(`θέμα ${k} → issue #${issue.n}${idi ? ' (υπήρχε ήδη)' : ''}`);
        e = d.mnimi.pare(k);
      }
      await grapseArithmo(k, e);
      await d.steile(keimenoTelegram({ ergo, guid, t, issue: { n: e.n, url: e.url } }));
      d.mnimi.vale(k, { telegram: true, elegxos: tora });   // η κατάσταση μόλις διαβάστηκε: ο έλεγχος κλεισίματος περιμένει τη σειρά του
    }
  }
  // ΘΕΜ-ΑΡ: συμπλήρωση των θεμάτων που έχουν issue αλλά όχι ακόμη αριθμό στη βάση (π.χ. όσα υπήρχαν πριν)
  const xorisAr = Object.entries(d.mnimi.ola().themata).filter(([k, e]) => {
    const [ergo, guid] = k.split('/');
    return Number.isInteger(e.n) && e.ar !== e.n && !e.akyro && d.erga.includes(ergo) && GUID_RE.test(guid || '');
  });
  for (const [k, e] of xorisAr.slice(0, ORIO_ARITHMON)) await grapseArithmo(k, e);
  if (tora - d.mnimi.kleisimo() >= KATHE_KLEISIMO_MS) {
    // 1) issues που έκλεισαν από συγχωνευμένο PR ή με αναθεώρηση μοντέλου → «Προς έλεγχο» (μία φορά ανά PR / αναθεώρηση).
    //    Το πολύ dosi θέματα· τα υπόλοιπα (χωρίς pr / anatheorisi στη μνήμη) ξανά στον επόμενο έλεγχο.
    //    ΓΕΦ-ΛΥΘ-01: μόνο όσα άλλαξαν μετά το kleistaMexri (με περιθώριο), σε σελίδες· issue κλειστό με το χέρι →
    //    kleisto στη μνήμη, χωρίς ανάγνωση της βάσης, ώστε να βγει από τη σειρά ελέγχου (όχι αν είναι «Προς έλεγχο»).
    let kleista = new Map(), diavastikan = false;
    const apo = d.mnimi.kleistaMexri();
    try {
      kleista = await d.gh.kleista({ since: apo ? new Date(apo - PERITHORIO_KLEISTON_MS).toISOString() : null });
      diavastikan = true;
    } catch (er) { log(`✗ γέφυρα: τα κλεισμένα issues δεν διαβάστηκαν (${er.message})`); }
    let egine = 0, kopike = false;
    for (const [k, e] of egkyraThemata(d.mnimi, d.erga)) {
      const { pr, anatheorisi, xeiro } = kleista.get(e.n) || {};
      if (xeiro) {
        if (!e.prosElegxo) { d.mnimi.vale(k, { kleisto: true, kleistoGh: true }); log(`θέμα ${k}: issue #${e.n} κλειστό στο GitHub → εκτός ελέγχου`); }
        continue;
      }
      if (pr ? e.pr === pr : !anatheorisi || e.anatheorisi === anatheorisi) continue;
      if (egine++ >= dosi) { kopike = true; break; }
      const [ergo, guid] = k.split('/');
      const kat = await d.vasi.pedio(ergo, guid, 'katastasi');
      if (ANOIXTES.includes(kat)) {
        await d.vasi.prosElegxo(ergo, guid, enimerosiProsElegxo(pr ? { guid, pr, tora } : { guid, anatheorisi, tora }));
        prosElegxo++;
        log(`θέμα ${k}: issue #${e.n} έκλεισε ${pr ? `με PR #${pr}` : `με την αναθεώρηση ${anatheorisi}`} → «Προς έλεγχο»`);
      }
      d.mnimi.vale(k, { ...(pr ? { pr } : { anatheorisi }), prosElegxo: kat !== KLEISTO });
    }
    d.mnimi.valeKleisimo(tora);
    if (diavastikan && !kopike) d.mnimi.valeKleistaMexri(tora);   // κομμένη δόση: τα υπόλοιπα ξαναζητούνται
  }
  // 2) TG-ΤΑΧ-01: κατάσταση στη σελίδα, σε δόση. «Κλειστό» → σχόλιο + κλείσιμο· επαναφορά από «Προς έλεγχο» → το issue
  //    ξανανοίγει. Κάθε θέμα γράφει elegxos μόλις ελεγχθεί, οπότε μετά από επανεκκίνηση στη μέση η δόση συνεχίζει από
  //    τα υπόλοιπα· θέμα που αποτυγχάνει πάει στο τέλος της σειράς, για να μην κρατά πίσω τα άλλα.
  for (const [k] of seiraKleisimatos(d.mnimi, d.erga, tora).slice(0, dosi)) {
    const e = d.mnimi.pare(k);
    const [ergo, guid] = k.split('/');
    try {
      const kat = await d.vasi.pedio(ergo, guid, 'katastasi');
      if (kat === KLEISTO) {
        await d.gh.kleise(e.n, keimenoKleisimatos(!!e.prosElegxo));
        d.mnimi.vale(k, { kleisto: true });
        kleistikan++;
        log(`θέμα ${k} κλειστό → issue #${e.n} έκλεισε`);
      } else if (e.prosElegxo && ANOIXTES.includes(kat)) {
        await d.gh.anoixe(e.n, keimenoEpanaforas());
        d.mnimi.vale(k, { prosElegxo: false });
        log(`θέμα ${k}: επαναφορά στη σελίδα → issue #${e.n} ξανάνοιξε`);
      }
    } finally { d.mnimi.vale(k, { elegxos: tora }); }
  }
  // 3. ΓΕΦ-ΛΥΘ-01: «λύθηκε;» όταν αλλάζει η δημοσίευση του 3D (κάθε γύρο ΜΟΝΟ το sha του index). Ποτέ κλείσιμο.
  //    Σφάλμα εδώ = log· δεν σταματά τη γέφυρα και η ίδια δημοσίευση ξαναδοκιμάζεται στον επόμενο γύρο.
  let lythike = 0;
  if (d.vasi.dedomenaSha && d.gh.anoixta) {
    let anoixta = null;
    const gh = { ...d.gh, anoixta: async () => (anoixta ??= await d.gh.anoixta()) };
    for (const ergo of d.erga.filter(e => ERGO_ID.test(e))) {
      const arithmoi = new Set(Object.entries(d.mnimi.ola().themata)
        .filter(([k, e]) => k.startsWith(`${ergo}/`) && e.n && !e.kleisto && !e.akyro).map(([, e]) => e.n));
      try {
        const r = await gyrosLythike({ ergo, pigi: { sha: x => d.vasi.dedomenaSha(x), orofoi: x => d.vasi.dedomenaOrofoi(x) }, gh, arithmoi, mnimi: d.mnimi, log });
        lythike += r?.mpikan || 0;
      } catch (e) { log(`✗ λύθηκε; ${ergo}: ${String(e?.message ?? e).slice(0, 200)}`); }
    }
  }
  return { nea, kleistikan, prosElegxo, arithmoi, ...(d.vasi.dedomenaSha && d.gh.anoixta ? { lythike } : {}) };
}

/**
 * TG-ΤΑΧ-01: ένας γύρος με τον φύλακα σφαλμάτων (BOT-ΕΠΑΝ-01). Δεν ρίχνει ποτέ. Επιστρέφει σε πόσα ms ο επόμενος γύρος:
 * ANAMONI_SFALMATOS_MS μετά από σφάλμα, ANAMONI_DOSIS_MS όσο μένουν θέματα της δόσης, αλλιώς KATHE_THEMATA_MS.
 * g = { gefyra (όπως το d του gyrosGefyras, χωρίς erga), erga: () => string[], fylakas, log }.
 */
export async function gyrosMeFylaka({ gefyra, erga, fylakas, log }) {
  try {
    const ola = erga();
    await gyrosGefyras({ ...gefyra, erga: ola });
    await fylakas.epitychia().catch(() => {});
    const tora = (gefyra.tora || Date.now)();
    return seiraKleisimatos(gefyra.mnimi, ola, tora).length ? ANAMONI_DOSIS_MS : KATHE_THEMATA_MS;
  } catch (e) {
    const m = String(e?.message ?? e);
    try { log(`✗ γέφυρα θεμάτων: ${m.slice(0, 300)}`); } catch { /* */ }
    await fylakas.sfalma(m).catch(() => {});
    return ANAMONI_SFALMATOS_MS;
  }
}

/** TG-ΤΑΧ-01: ο βρόχος της γέφυρας στο δικό της νήμα (gefyra_thematon_ergatis.mjs). Ένας γύρος τη φορά, ποτέ δύο μαζί. */
export async function vroxosGefyras(g, { perimene = ms => new Promise(r => setTimeout(r, ms)), synexise = () => true } = {}) {
  while (synexise()) {
    const ms = await gyrosMeFylaka(g);
    if (!synexise()) break;
    await perimene(ms);
  }
}

// ---- Πραγματικοί πελάτες (υπολογιστής γραφείου) ----

/**
 * Η βάση μέσω Firebase CLI (λογαριασμός του Γιώργου, όπως prosvasi.mjs / sygxronismos.mjs). fb = άλλο firebase για δοκιμές.
 * ΓΕΦ-ΑΝΘ-01 (#518): οι αναγνώσεις (lista, thema, pedio) είναι ασύγχρονες και ξαναδοκιμάζονται έως
 * epanalipsi.prospatheies φορές· κάθε αποτυχημένη προσπάθεια = γραμμή στο log με κωδικό + stderr. Οι εγγραφές μία φορά.
 * koimisou / tyxaio: για δοκιμές (χωρίς πραγματική αναμονή, χωρίς τύχη).
 */
const OROFOS_DEDOMENON = /^[A-Za-z0-9_-]{1,20}$/;   // όπως στο dedomena3d.mjs

export function vasiFirebase(fb = firebase, {
  log = () => {}, orioMs = ORIO_FIREBASE_MS, epanalipsi = EPANALIPSI_ANAGNOSIS,
  koimisou = ms => new Promise(r => setTimeout(r, ms)), tyxaio = Math.random,
} = {}) {
  const miaAnagnosi = orismata => mePrososrino(f => {
    const ex = join(f, 'timi.json');
    fb(['database:get', ...orismata, '--output', ex], orioMs);
    const k = readFileSync(ex, 'utf8').trim();
    return k ? JSON.parse(k) : null;
  });
  const diavase = async orismata => {
    const n = Math.max(1, epanalipsi.prospatheies | 0);
    let teleytaio;
    for (let i = 0; i < n; i++) {
      if (i) await koimisou(kathysterisi(i - 1, tyxaio, epanalipsi));
      try { return miaAnagnosi(orismata); } catch (e) {
        teleytaio = e;
        log(`✗ firebase database:get ${orismata[0]} (προσπάθεια ${i + 1}/${n}): ${perigrafiSfalmatosFirebase(e)}`);
      }
    }
    // σταθερό κείμενο (χωρίς χρόνους / προσπάθειες): ο φύλακας του #488 μετρά τα ΙΔΙΑ σφάλματα στη σειρά
    throw Object.assign(new Error(`firebase database:get ${orismata[0]} απέτυχε ${n} φορές· ${perigrafiSfalmatosFirebase(teleytaio)}`), { aitia: teleytaio });
  };
  return {
    async lista(ergo) {
      if (!ERGO_ID.test(ergo)) throw new Error(`άκυρο έργο: ${ergo}`);
      const x = await diavase([`/themata/${ergo}`, '--shallow']);
      return x && typeof x === 'object' ? Object.keys(x) : [];
    },
    /** ΜΙΑ ανάγνωση του κόμβου ενός θέματος → { json, katastasi, ypefthynos } (μόνο τα PEDIA· το stigmiotypo πετιέται). */
    async thema(ergo, guid) {
      if (!ERGO_ID.test(ergo) || !GUID_RE.test(guid)) throw new Error(`άκυρη διαδρομή θέματος: ${ergo}/${guid}`);
      const x = await diavase([`/themata/${ergo}/${guid}`]);
      return Object.fromEntries(PEDIA.map(p => [p, x && typeof x === 'object' ? x[p] ?? null : null]));
    },
    async pedio(ergo, guid, onoma) {
      if (!ERGO_ID.test(ergo) || !GUID_RE.test(guid) || !PEDIA.includes(onoma)) throw new Error(`άκυρη διαδρομή θέματος: ${ergo}/${guid}/${onoma}`);
      return diavase([`/themata/${ergo}/${guid}/${onoma}`]);
    },
    /** Η ΜΟΝΗ εγγραφή στο themata/: katastasi = «Προς έλεγχο» + ένα σχόλιο, σε ΕΝΑ update (ή όλα ή τίποτα). Υπάρχον θέμα μόνο. */
    async prosElegxo(ergo, guid, enimerosi) {
      if (!ERGO_ID.test(ergo) || !GUID_RE.test(guid)) throw new Error(`άκυρη διαδρομή θέματος: ${ergo}/${guid}`);
      elegxosEnimerosis(guid, enimerosi);
      // ξανά η κατάσταση ακριβώς πριν: θέμα που σβήστηκε ή άλλαξε στο μεταξύ δεν αγγίζεται (ούτε φτιάχνεται ορφανός κόμβος)
      const kat = await diavase([`/themata/${ergo}/${guid}/katastasi`]);
      if (!ANOIXTES.includes(kat)) throw new Error(`το θέμα ${ergo}/${guid} δεν είναι πια ανοιχτό (${kat ?? 'δεν υπάρχει'})`);
      mePrososrino(f => {
        const arxeio = join(f, 'prosElegxo.json');
        writeFileSync(arxeio, JSON.stringify(enimerosi));
        fb(['database:update', `/themata/${ergo}/${guid}`, arxeio, '--force'], orioMs);   // μία φορά: όχι επανάληψη
      });
    },
    /** ΓΕΦ-ΛΥΘ-01: ΜΟΝΟ το πεδίο sha του /dedomena3d/<έργο>/index (64 χαρακτήρες), όχι το index. null = δεν υπάρχει. */
    async dedomenaSha(ergo) {
      if (!ERGO_ID.test(ergo)) throw new Error(`άκυρο έργο: ${ergo}`);
      const x = await diavase([`/dedomena3d/${ergo}/index/sha`]);
      return typeof x === 'string' && x ? x : null;
    },
    /** ΓΕΦ-ΛΥΘ-01: το JSON ΚΑΘΕ ορόφου του index (μόνο όταν άλλαξε το sha). Όροφος που λείπει = σφάλμα, όχι μισό σύνολο. */
    async dedomenaOrofoi(ergo) {
      if (!ERGO_ID.test(ergo)) throw new Error(`άκυρο έργο: ${ergo}`);
      const k = await diavase([`/dedomena3d/${ergo}/index/json`]);
      let ix;
      try { ix = JSON.parse(k); } catch { throw new Error(`dedomena3d/${ergo}: μη έγκυρο index`); }
      if (!Array.isArray(ix?.orofoi) || !ix.orofoi.length) throw new Error(`dedomena3d/${ergo}: το index δεν έχει ορόφους`);
      const keimena = [];
      for (const o of ix.orofoi) {
        const id = String(o?.id ?? '');
        if (!OROFOS_DEDOMENON.test(id)) throw new Error(`dedomena3d/${ergo}: άκυρος όροφος «${id}»`);
        const j = await diavase([`/dedomena3d/${ergo}/orofoi/${id}/json`]);
        if (typeof j !== 'string' || !j) throw new Error(`dedomena3d/${ergo}: λείπει ο όροφος «${id}»`);
        keimena.push(j);
      }
      return keimena;
    },
    /** ΘΕΜ-ΑΡ: themata_ar/<έργο>/<guid> = n (ένας θετικός ακέραιος· τίποτε άλλο). */
    arithmos(ergo, guid, n) {
      if (!ERGO_ID.test(ergo) || !GUID_RE.test(guid) || !Number.isInteger(n) || n <= 0) throw new Error(`άκυρος αριθμός θέματος: ${ergo}/${guid} = ${n}`);
      mePrososrino(f => {
        const arxeio = join(f, 'arithmos.json');
        writeFileSync(arxeio, JSON.stringify(n));
        fb(['database:set', `/${RIZA_ARITHMON}/${ergo}/${guid}`, arxeio, '--force'], orioMs);   // μία φορά: όχι επανάληψη
      });
    },
  };
}

const ERWTIMA_KLEISTON = `query($owner: String!, $name: String!, $after: String, $since: DateTime) { repository(owner: $owner, name: $name) {
  issues(first: 50, after: $after, states: CLOSED, labels: ["${ETIKETA}"], filterBy: {since: $since}, orderBy: {field: UPDATED_AT, direction: DESC}) { pageInfo { hasNextPage endCursor } nodes { number stateReason
    comments(last: 1) { nodes { body authorAssociation } }
    timelineItems(last: 1, itemTypes: [CLOSED_EVENT]) { nodes { ... on ClosedEvent { closer { __typename ... on PullRequest { number merged } } } } } } } } }`;

/** Τα issues μέσω gh. trexe = άλλο spawnSync για δοκιμές. */
export function ghThemata(repo = REPO, trexe = spawnSync) {
  const gh = (args, input, meRepo = true) => {
    const r = trexe('gh', meRepo ? [...args, '-R', repo] : args, { encoding: 'utf8', timeout: ORIO_GH_MS, input, windowsHide: true });
    if (r.status !== 0) throw new Error(`gh ${args.slice(0, 2).join(' ')}: ${(r.stderr || r.stdout || r.error?.message || '').trim()}`);
    return r.stdout;
  };
  let etiketa = false, lythikeEtiketa = false;
  return {
    issues: () => JSON.parse(gh(['issue', 'list', '--label', ETIKETA, '--state', 'all', '--limit', '1000', '--json', 'number,url,body'])),
    dimiourgise({ titlos, soma }) {
      if (!etiketa) {
        gh(['label', 'create', ETIKETA, '--color', '5319e7', '--description', 'Θέμα 3D από τη σελίδα (ΘΕΜ-01)', '--force']);
        etiketa = true;
      }
      const out = gh(['issue', 'create', '--title', titlos, '--body-file', '-', '--label', ETIKETA], soma);
      const m = /https:\/\/github\.com\/\S+\/issues\/(\d+)/.exec(out);
      if (!m) throw new Error(`gh issue create: δεν βρέθηκε αριθμός issue στην έξοδο`);
      return { n: Number(m[1]), url: m[0] };
    },
    /** ΓΕΦ-ΛΥΘ-01: τα ανοιχτά issues της ετικέτας με σώμα και ετικέτες. */
    anoixta: () => JSON.parse(gh(['issue', 'list', '--label', ETIKETA, '--state', 'open', '--limit', '1000', '--json', 'number,body,labels'])),
    sxolio(n, keimeno) { gh(['issue', 'comment', String(n), '--body-file', '-'], keimeno); },
    /** ΓΕΦ-ΛΥΘ-01: βάζει / βγάζει ΜΟΝΟ την ετικέτα «λύθηκε;» (τίποτε άλλο). */
    etiketa(n, onoma, nai) {
      if (onoma !== ETIKETA_LYTHIKE) throw new Error(`άγνωστη ετικέτα: ${onoma}`);
      if (nai && !lythikeEtiketa) {
        gh(['label', 'create', ETIKETA_LYTHIKE, '--color', 'c2e0c6', '--description', 'Λείπει από το δημοσιευμένο 3D, ίσως λύθηκε (ΓΕΦ-ΛΥΘ-01)', '--force']);
        lythikeEtiketa = true;
      }
      gh(['issue', 'edit', String(n), nai ? '--add-label' : '--remove-label', ETIKETA_LYTHIKE]);
    },
    /** Σχόλιο ΚΑΙ σε ήδη κλειστό issue (το gh issue close --comment το παραλείπει όταν είναι κλειστό), μετά κλείσιμο. */
    kleise(n, sxolio) {
      gh(['issue', 'comment', String(n), '--body-file', '-'], sxolio);
      try { gh(['issue', 'close', String(n)]); } catch (e) {
        if (!/already closed/i.test(e.message)) throw e;
      }
    },
    anoixe(n, sxolio) {
      try { gh(['issue', 'reopen', String(n)]); } catch (e) {
        if (!/already open/i.test(e.message)) throw e;
      }
      gh(['issue', 'comment', String(n), '--body-file', '-'], sxolio);
    },
    /** Τα κλεισμένα issues της ετικέτας που άλλαξαν μετά το since (null = όλα), σε σελίδες των 50 (ΓΕΦ-ΛΥΘ-01):
     *  αριθμός → { pr } | { anatheorisi } | { xeiro } (kleistaOlaApo). Πέρα από ORIO_SELIDON σελίδες = σφάλμα, όχι σιωπηλή περικοπή. */
    kleista({ since = null } = {}) {
      const [owner, name] = repo.split('/');
      const m = new Map();
      let after = null;
      for (let s = 0; s < ORIO_SELIDON; s++) {
        const args = ['api', 'graphql', '-f', `query=${ERWTIMA_KLEISTON}`, '-F', `owner=${owner}`, '-F', `name=${name}`];
        if (since) args.push('-f', `since=${since}`);
        if (after) args.push('-f', `after=${after}`);
        const ap = JSON.parse(gh(args, undefined, false));
        for (const [n, a] of kleistaOlaApo(ap)) if (!m.has(n)) m.set(n, a);
        const p = ap?.data?.repository?.issues?.pageInfo;
        if (!p?.hasNextPage) return m;
        after = p.endCursor;
      }
      throw new Error(`πάνω από ${ORIO_SELIDON * 50} κλειστά issues σε ένα ερώτημα`);
    },
  };
}

/** Τα έργα του config.json (ΜΙΑ πηγή). */
export const ergaApoConfig = (riza = RIZA) =>
  Object.keys(diavaseConfig(riza).erga || {}).filter(e => ERGO_ID.test(e));
