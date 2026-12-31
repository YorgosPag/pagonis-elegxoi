// Λήψη των κουμπιών έγκρισης από το ΠΡΟΣΩΠΙΚΟ Telegram του Γιώργου (ΡΟΗ-01), στον υπολογιστή του γραφείου.
// Χωρίς Blaze και χωρίς εξωτερικό server: long polling (getUpdates) προς το Telegram, merge με το gh.
//   node scripts/egkriseis_telegram.mjs           τρέχει συνέχεια (Ctrl+C για τέλος)
//   node scripts/egkriseis_telegram.mjs --mia     ένας γύρος και τέλος
// Ρύθμιση μία φορά: powershell -ExecutionPolicy Bypass -File scripts\egkriseis_rythmisi.ps1
//   Το κλειδί του bot φυλάγεται κρυπτογραφημένο με DPAPI στο %LOCALAPPDATA%\Pagonis\egkriseis_telegram.xml
//   (όπως το eidopoiisi_ekdosis.ps1)· ΠΟΤΕ σε αρχείο του έργου ή σε συνομιλία.
// Κανόνες: δέχεται ΜΟΝΟ το chat id του Γιώργου. «Εγκρίνω» → merge μόνο με πράσινους ελέγχους, μόνο της έκδοσης (sha)
// που είδε στο μήνυμα και μόνο με την ετικέτα elegxthike-claude (ΠΥΛΗ-01· εκτός κλάδων kanonas/… που αλλάζουν ΜΟΝΟ mitroo/, ΠΥΛΗ-02)· «Απορρίπτω» → σχόλιο + ετικέτα, χωρίς merge. Διπλό πάτημα → «έχει ήδη αποφασιστεί».
// Μετά το merge κάθε βήμα του ίχνους έχει δικό του try + επαναλήψεις· κουμπιά και μήνυμα γίνονται πάντα (ΠΥΛΗ-03).
// ΠΥΛΗ-04: ένα «Εγκρίνω» φτάνει. Αν λείπει ο έλεγχος Claude ή τρέχουν έλεγχοι, η έγκριση ΚΑΤΑΓΡΑΦΕΤΑΙ (egkriseis_anamoni.mjs)
// και σε κάθε γύρο το bot ξανακοιτά: έτοιμα ⇒ merge μόνο του· κάθε άλλη κατάληξη ⇒ σαφές μήνυμα + εντολή-σχόλιο στο PR.
// Έγκριση παλαιότερη των 24 ωρών δεν κάνει ποτέ merge· κάθε «Απορρίπτω» (οποιασδήποτε έκδοσης) σβήνει την αναμονή· «αλλαγές» του
// Claude για το ίδιο sha κόβουν το merge ακόμη και με την ετικέτα· κάθε κλήση gh έχει όριο χρόνου.
// Το κουμπί αποκρίνεται ΑΜΕΣΑ, πριν από κάθε gh: «Ελήφθη — ελέγχω…» και κουμπιά «⏳ σε εξέλιξη»· στο τέλος η κατάληξη στη θέση τους
// («✅ συγχωνεύθηκε», «🔁 αντικαταστάθηκε από νέο»…) ή, σε αποτυχία / αναμονή, ξανά τα κουμπιά. Όριο gh: `orio_gh_s` στο
// egkriseis_telegram.json (προεπιλογή 60''), με μία επανάληψη των αναγνώσεων μετά από λήξη χρόνου.
// ΕΡΩΤ-01: κάθε 5′ μηνύματα στον Γιώργο για τις ερωτήσεις λωρίδων που τον χρειάζονται· η «Απάντηση» (reply) του σε τέτοιο
// μήνυμα γράφεται στο εισιτήριο της ερώτησης (erotiseis_loridon.mjs).
// ΡΟΗ-03: κάθε 5′ και τα σημεία ζωής των λωρίδων (lorides.mjs): Telegram για νέα δουλειά, «σταμάτησε», 30′ σιωπή.
// Μετά από κάθε έγκριση και κάθε 15': fast-forward του φακέλου στο origin/main (sygxronismos_fakelou.mjs).
// ΠΥΛΗ-Γ: κάθε 60'' η πύλη (pyli_g.mjs): status dekto-syntonisti, αφαίρεση elegxthike-claude σε νέο commit,
// μηνύματα «🔔 Έγκριση PR» και «✅ Ελέγχθηκε — έτοιμο για έγκριση» (πριν τα έκαναν τα workflows pull_request_target).
// TG-ΚΟΥΜΠΙΑ-01: τα πατήματα τα παίρνει και τα απαντά αμέσως ο δέκτης σε δικό του worker (telegram_paralavi.mjs)·
// κάθε μήνυμα με κουμπιά καταγράφεται (telegram_minymata.mjs) και, όταν το PR εγκριθεί / μπει / κλείσει, γίνεται «✅ Εγκρίθηκε» /
// «✅ Μπήκε» / «⛔ Κλειστό» χωρίς κουμπιά.
// ΘΕΜ-01: κάθε 60'' η γέφυρα θεμάτων 3D (gefyra_thematon.mjs): νέο θέμα της σελίδας → issue στο GitHub + Telegram.
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ghDiavase } from './anamoni_apofasis.mjs';
import { fakelosPagonis } from './fakelos_katastasis.mjs';
import { KATHE_ELEGXO_MS, apantisiGiorgou, elegxeErotiseis, ghErotiseis } from './erotiseis_loridon.mjs';
import { elegxeLorides, mnimiLoridon } from './lorides.mjs';
import { krisi, mnimiAnamononSeArxeio, mnimiAnamononStiMnimi, tiLeipei } from './egkriseis_anamoni.mjs';
import {
  APOTHETIRIA, ENTOLES, ERGASIA_TELEGRAM, ETIKETES, KLADOS_KANONA, REPO, diadromesArxeion, diavaseKoumpi, keimenoElegxon, onomaPR, ora,
  pliktrologio, simansiAkyrosis, simansiEntolis, synopsiElegxon, telegram, xreiazetaiElegxoClaude,
} from './egkriseis_koina.mjs';
import { RIZA } from './koina.mjs';
import { metriseEgkrisi, metriseisSeArxeio } from './metriseis_egkriseon.mjs';
import { ORIO_GYRON, ORIO_SEIRAS_MS, ghTrexon, kathariAlysida, leipounElegxoi, onomataElegxon, poioKrataSeira, sxolioMetaforas, trexonApoRythmiseis } from './trexon_main.mjs';
import {
  dosiApoRythmiseis, ergaApoConfig, fylakasSfalmatonGefyras, ghThemata, gyrosMeFylaka, mnimiSeArxeio,
  sfalmataApoRythmiseis, vasiFirebase,
} from './gefyra_thematon.mjs';
import { diavaseGrammiEkdosis } from './eidopoiiseis_anevasmatos.mjs';
import {
  KATHE_MS as KATHE_SYGX_MS, apotypomaKodika, diastimaMeta, fylakasKodika, metaKleidariaApoRythmiseis, mnimiArxeio, prepeiSygxronismos, sygxronise, xreiazetaiEpanekkinisi,
} from './sygxronismos_fakelou.mjs';
import { Worker } from 'node:worker_threads';
import { KATHE_MITROO_MS, enimeroseMitroo } from './mitroo_ergasion.mjs';
import { elegxeOura, mnimiOurasSeArxeio } from './oura_eidopoiisi.mjs';
import { KATHE_PYLI_MS, ergatisPylis, ghPylis, gyrosPylis, mnimiPylisSeArxeio } from './pyli_g.mjs';
import { prosorinoSfalma, trexeAsync } from './gh_async.mjs';
import { fylakasLixeon, metraLixeis } from './fylakas_lixeon.mjs';
import { stamatiseBot } from './bot_stamatima.mjs';
import { enimeroseMinymataPR, meKatagrafi, mitrooSeArxeio } from './telegram_minymata.mjs';
import { PLIROFORIA, endeixi, ergatisParalavis } from './telegram_paralavi.mjs';

export const FAKELOS = fakelosPagonis();
const CRED = join(FAKELOS, 'egkriseis_telegram.xml');
const RYTHMISEIS = join(FAKELOS, 'egkriseis_telegram.json');
/** ΠΥΛΗ-03: αναμονή πριν από κάθε επανάληψη ενός βήματος μετά το merge (1 προσπάθεια + έως 3 επαναλήψεις). */
/** ΠΥΛΗ-07 (εισιτήριο 708): τα μηνύματα «νέα έκδοση» δεν έχουν κουμπιά· τα φέρνει η πύλη (pyli_g.mjs) όταν είναι έτοιμο. */
export const NEA_KOUMPIA = 'ℹ️ Τα κουμπιά της νέας έκδοσης έρχονται με νέο μήνυμα, όταν οι έλεγχοι είναι πράσινοι και υπάρχει ΔΕΚΤΟ του Claude.';
export const ANAMONES_MS = Object.freeze([2_000, 5_000, 15_000]);
/** ΠΥΛΗ-04 (5): αναμονή πριν από κάθε επανάληψη του merge, ΜΟΝΟ για προσωρινά σφάλματα («GraphQL: Something went wrong»). */
export const ANAMONES_MERGE_MS = Object.freeze([5_000, 15_000, 45_000]);
/** Προσωρινό σφάλμα δικτύου / του GitHub: αξίζει επανάληψη. Κάθε άλλο (σύγκρουση, άλλη κεφαλή, δικαιώματα) = οριστικό. */
export { prosorinoSfalma };
/** Όριο κάθε κλήσης gh του ίχνους: μια κρεμασμένη σύνδεση δεν κρατά για πάντα τα κουμπιά και το μήνυμα. */
const ORIO_IXNOUS_MS = 120_000;
/** Όριο των κλήσεων gh που γίνονται σε ΚΑΘΕ γύρο (ανάγνωση PR, αρχεία, merge): μια κρεμασμένη κλήση δεν σταματά τον βρόχο
 *  και τα πατήματα. Λήξη = «ETIMEDOUT» ⇒ προσωρινό σφάλμα (το merge ελέγχει πρώτα αν τελικά έγινε). */
export const ORIO_GH_MS = 60_000;
export const ORIO_MERGE_MS = 120_000;

/** Η έξοδος του `gh api --paginate … --jq '.[] | {filename, previous_filename}'` (ένα αντικείμενο JSON ανά γραμμή)
 *  → οι διαδρομές του PR, ή null αν δεν διαβάζεται ή δεν καλύπτει το changed_files (ΠΥΛΗ-02: άγνωστο = έλεγχος). */
export function diadromesApoGhApi(stdout, plithos) {
  try {
    const arxeia = String(stdout || '').split('\n').filter(g => g.trim()).map(g => JSON.parse(g));
    return diadromesArxeion(arxeia, plithos);
  } catch { return null; }
}

/** Τα αρχεία ενός PR από το REST (με το παλιό όνομα στις μετονομασίες· το `gh pr view --json files` δεν το δίνει).
 *  Σφάλμα του gh → null, άρα η πύλη ζητά έλεγχο Claude (ποτέ εξαίρεση από αποτυχία). */
function arxeiaPR(repo, n, plithos, trexe = spawnSync, { orioMs = ORIO_GH_MS, epanalipseis = EPANALIPSEIS_GH } = {}) {
  const r = meEpanalipsi(trexe, ['api', '--paginate', `repos/${repo}/pulls/${Number(n)}/files?per_page=100`,
    '--jq', '.[] | {filename, previous_filename}'], orioMs, epanalipseis);
  return r.status === 0 ? diadromesApoGhApi(r.stdout, plithos) : null;
}

/** Επαναλήψεις μιας κλήσης ΑΝΑΓΝΩΣΗΣ του gh μετά από προσωρινό σφάλμα (λήξη χρόνου, δίκτυο). Οι εγγραφές (merge, σχόλιο,
 *  ετικέτα) έχουν δικές τους επαναλήψεις με έλεγχο «έγινε ήδη;» (kaneMerge, ixnos), ποτέ τυφλή δεύτερη κλήση. */
export const EPANALIPSEIS_GH = 1;
/** Η προεπιλογή του spawnSync (1 MB) κόβει τις μεγάλες διαφορές PR και η κλήση αποτυγχάνει· ίδιο όριο με το pyli_g.mjs. */
const MAX_BUFFER = 64 * 1024 * 1024;
/** Σφάλμα της ίδιας της κλήσης (λήξη, ENOBUFS) πρώτο: το stdout έχει τότε μισή απάντηση, όχι την αιτία. */
const aitiaSfalmatos = r => (r.error?.message || r.stderr || r.stdout || '').trim();
function meEpanalipsi(trexe, args, timeout, epanalipseis) {
  for (let i = 0; ; i++) {
    const r = trexe('gh', args, { encoding: 'utf8', timeout, windowsHide: true, maxBuffer: MAX_BUFFER });
    if ((r.status === 0 && !r.error) || i >= epanalipseis || !prosorinoSfalma(aitiaSfalmatos(r))) return r;
  }
}
/** Το όριο χρόνου των κλήσεων gh από τις ρυθμίσεις του bot (`orio_gh_s` στο egkriseis_telegram.json)· αλλιώς ORIO_GH_MS. */
export const orioGhApoRythmiseis = rythmiseis => {
  const s = Number(rythmiseis?.orio_gh_s);
  return Number.isFinite(s) && s >= 5 && s <= 600 ? Math.round(s * 1000) : ORIO_GH_MS;
};

/** Το gh CLI για ένα repository: ό,τι χρειάζεται η έγκριση. ΚΑΘΕ κλήση έχει όριο χρόνου (orioMs, προεπιλογή ORIO_GH_MS)·
 *  οι αναγνώσεις του PR ξαναδοκιμάζονται epanalipseis φορές μετά από προσωρινό σφάλμα. trexe = άλλο spawnSync μόνο για δοκιμές. */
export function ghCli(repo = REPO, trexe = spawnSync, { orioMs = ORIO_GH_MS, epanalipseis = EPANALIPSEIS_GH } = {}) {
  const gh = (args, timeout = orioMs, fores = 0) => {
    const r = meEpanalipsi(trexe, [...args, '-R', repo], timeout, fores);
    if (r.status !== 0) throw new Error(`gh ${args.slice(0, 2).join(' ')}: ${(r.stderr || r.stdout || r.error?.message || '').trim()}`);
    return r.stdout;
  };
  return {
    pr(n) {
      const j = JSON.parse(gh(['pr', 'view', String(n), '--json',
        'state,headRefOid,headRefName,title,url,labels,statusCheckRollup,changedFiles'], orioMs, epanalipseis));
      const klados = j.headRefName;
      return {
        state: j.state, sha: j.headRefOid, klados, titlos: j.title, url: j.url,
        etiketes: j.labels.map(l => l.name), elegxoi: j.statusCheckRollup || [],
        // ΠΥΛΗ-02: τα αρχεία χρειάζονται μόνο για την εξαίρεση των kanonas/…· αλλού η πύλη δεν τα κοιτά
        diadromes: klados?.startsWith(KLADOS_KANONA) ? arxeiaPR(repo, n, j.changedFiles, trexe, { orioMs, epanalipseis }) : null,
      };
    },
    merge: (n, sha) => gh(['pr', 'merge', String(n), '--merge', '--match-head-commit', sha], ORIO_MERGE_MS),
    /** ΠΥΛΗ-04 (5): εναλλακτικός δρόμος όταν αποτυγχάνει το GraphQL του `gh pr merge` — το REST, με τον ΙΔΙΟ έλεγχο κεφαλής (sha). */
    mergeRest(n, sha) {
      const r = trexe('gh', ['api', '-X', 'PUT', `repos/${repo}/pulls/${Number(n)}/merge`, '-f', `sha=${sha}`, '-f', 'merge_method=merge'],
        { encoding: 'utf8', timeout: ORIO_MERGE_MS, windowsHide: true });
      if (r.status !== 0) throw new Error(`gh api merge: ${(r.stderr || r.stdout || r.error?.message || '').trim()}`);
    },
    /** Η απόφαση του Claude για το τρέχον head (σήμανση στο σχόλιο ελέγχου του, ΡΟΗ-02): { eidos, sha, url }. */
    apofasiClaude: n => ghDiavase(repo, Number(n))(),
    sxolio: (n, keimeno) => gh(['pr', 'comment', String(n), '--body', keimeno], ORIO_IXNOUS_MS),
    /** Υπάρχει ήδη αυτό ακριβώς το σχόλιο; (μια κλήση που έληξε μπορεί να είχε φτάσει στο GitHub) */
    exeiSxolio: (n, keimeno) => JSON.parse(gh(['pr', 'view', String(n), '--json', 'comments'], ORIO_IXNOUS_MS))
      .comments.some(c => c.body.trim() === keimeno),
    etiketa: (n, prosthese, afairese) =>
      gh(['pr', 'edit', String(n), '--add-label', prosthese, '--remove-label', afairese], ORIO_IXNOUS_MS),
    prosthese: (n, etiketa) => gh(['pr', 'edit', String(n), '--add-label', etiketa], ORIO_IXNOUS_MS),
    /** ΠΥΛΗ-08: κλήσεις REST για το «τρέχον main» (trexon_main.mjs)· το `gh api` δεν δέχεται -R. */
    trexon: ghTrexon(repo, args => {
      const anagnosi = !args.includes('PUT');
      const r = anagnosi ? meEpanalipsi(trexe, args, orioMs, epanalipseis)
        : trexe('gh', args, { encoding: 'utf8', timeout: ORIO_MERGE_MS, windowsHide: true, maxBuffer: MAX_BUFFER });
      if (r.status !== 0 || r.error) throw new Error(`gh api: ${aitiaSfalmatos(r).slice(0, 300)}`);
      return r.stdout;
    }),
  };
}

/** Ένας πελάτης gh ανά repository, μόνο για όσα ξέρει το APOTHETIRIA. */
export function pelatesGh(ftiaxe = ghCli) {
  const pelates = new Map();
  return repo => {
    if (!Object.values(APOTHETIRIA).includes(repo)) throw new Error(`άγνωστο repository: ${repo}`);
    if (!pelates.has(repo)) pelates.set(repo, ftiaxe(repo));
    return pelates.get(repo);
  };
}

/** Ένα βήμα μετά το merge: δικό του try και έως 3 επαναλήψεις. Δεν πετά ποτέ· επιστρέφει null ή το μήνυμα σφάλματος.
 *  energeia(prospatheia): 0 = πρώτη φορά. */
async function vima(d, pr, onoma, energeia) {
  const perimene = d.perimene || (ms => new Promise(r => setTimeout(r, ms)));
  for (let i = 0; ; i++) {
    try { await energeia(i); return null; } catch (e) {
      const telos = i >= ANAMONES_MS.length;
      d.log(`✗ [PR ${pr}] ${onoma}, προσπάθεια ${i + 1}/${ANAMONES_MS.length + 1}${telos ? ' (τέλος)' : ''}: ${e.message}`);
      if (telos) return e.message;
      await perimene(ANAMONES_MS[i]);
    }
  }
}

/** ΠΥΛΗ-03: ό,τι ακολουθεί ένα επιτυχημένο merge. Κανένα βήμα δεν σταματά τα επόμενα (έχει συμβεί: timeout στο σχόλιο άφησε
 *  το PR χωρίς ετικέτα, τα κουμπιά ζωντανά και τον Γιώργο χωρίς μήνυμα). Τα κουμπιά φεύγουν πρώτα, γιατί το gh μπορεί
 *  να αργεί λεπτά· το μήνυμα τελευταίο, για να λέει τι απέτυχε. */
async function metaToMerge({ d, gh, k, pr, afaireseKoumpia, steile }) {
  await ixnos({ d, gh, k, pr, afaireseKoumpia, steile, apofasi: 'egkrisi' });
  // ΜΗΤΡ-ΕΡΓ-01: το μητρώο ολοκληρωμένων ξαναγράφεται μετά από κάθε merge· σφάλμα του δεν επηρεάζει ποτέ το merge.
  if (d.mitrooErgasion) await d.mitrooErgasion().catch(e => d.log?.(`μητρώο εργασιών: ${e.message}`));   // μόνο στον πραγματικό βρόχο· τα τεστ δεν καλούν GitHub
}

/** Το ίχνος μιας απόφασης (ΠΥΛΗ-03 για την έγκριση· ΠΥΛΗ-04 (1): το ίδιο και για την απόρριψη, ώστε αποτυχία του σχολίου
 *  να μην αφήνει το PR χωρίς ετικέτα και τα κουμπιά ζωντανά). apofasi = 'egkrisi' | 'aporripsi'. */
async function ixnos({ d, gh, k, pr, afaireseKoumpia, steile, apofasi, simeiosi = '' }) {
  const egkrisi = apofasi === 'egkrisi';
  const onoma = onomaPR(k);
  const apotyxies = [];
  const kane = async (ti, energeia) => {
    const sfalma = await vima(d, onoma, ti, energeia);
    if (sfalma) apotyxies.push({ ti, sfalma });
  };
  const keimeno = `${egkrisi ? 'Εγκρίθηκε' : 'Απορρίφθηκε'} από Γιώργο Παγώνη μέσω Telegram, ${ora()}.`;   // μία φορά: ίδιο σε κάθε επανάληψη
  await kane('αφαίρεση κουμπιών', () => afaireseKoumpia().catch(e => {
    if (!/message is not modified/.test(e.message)) throw e;               // είχαν ήδη φύγει
  }));
  await kane('σχόλιο', i => { if (i === 0 || !gh.exeiSxolio(k.n, keimeno)) gh.sxolio(k.n, keimeno); });
  await kane('ετικέτα', () => gh.etiketa(k.n, egkrisi ? ETIKETES.egkrithike : ETIKETES.aporrifthike, ETIKETES.anamoni));
  const lathi = apotyxies.map(a => `${a.ti} (${a.sfalma.slice(0, 200)})`).join(' · ');
  const kefali = egkrisi ? '✅ merge' : '❌ απόρριψη';
  const kanoniko = egkrisi ? '✅ Εγκρίθηκε και συγχωνεύτηκε το PR' : '❌ Απορρίφθηκε το PR';
  await kane('μήνυμα', () => steile(lathi
    ? `${kefali} — ⚠️ το ίχνος απέτυχε: ${lathi}\nPR ${onoma}: ${pr.titlos}${simeiosi}\n${pr.url}`
    : `${kanoniko} ${onoma}: ${pr.titlos}${simeiosi}\n${pr.url}`));
  const ti = apotyxies.map(a => a.ti).join(', ');
  d.log(`[PR ${onoma}] ${egkrisi ? `εγκρίθηκε, merge ${k.sha.slice(0, 7)}` : 'απορρίφθηκε'}${ti ? ` — ⚠️ απέτυχαν: ${ti}` : ''}`);
}

/** ΠΥΛΗ-04 (2)(5): το merge, με επανάληψη ΜΟΝΟ για προσωρινά σφάλματα (από τη 2η προσπάθεια μέσω REST, αν υπάρχει) και,
 *  πριν από κάθε «απέτυχε», έλεγχο αν τελικά έγινε (η απάντηση του GitHub μπορεί να χάθηκε). Πάντα με έλεγχο κεφαλής (sha).
 *  Δεν πετά ποτέ· επιστρέφει null (έγινε) ή το μήνυμα σφάλματος. */
async function kaneMerge(d, gh, k) {
  const perimene = d.perimene || (ms => new Promise(r => setTimeout(r, ms)));
  const onoma = onomaPR(k);
  for (let i = 0; ; i++) {
    try {
      if (i > 0 && gh.mergeRest) gh.mergeRest(k.n, k.sha); else gh.merge(k.n, k.sha);
      return null;
    } catch (e) {
      let egine = false;
      try { egine = gh.pr(k.n).state === 'MERGED'; } catch { /* δεν διαβάστηκε: μετρά ως «όχι ακόμη» */ }
      if (egine) { d.log(`[PR ${onoma}] το merge έγινε, αν και η κλήση απάντησε σφάλμα: ${e.message.slice(0, 200)}`); return null; }
      const telos = i >= ANAMONES_MERGE_MS.length || !prosorinoSfalma(e.message);
      d.log(`✗ [PR ${onoma}] merge, προσπάθεια ${i + 1}${telos ? ' (τέλος)' : ''}: ${e.message}`);
      if (telos) return e.message;
      await perimene(ANAMONES_MERGE_MS[i]);
    }
  }
}

/** ΠΥΛΗ-04: εντολή = σχόλιο με σήμανση στο PR, για την έκδοση k.sha (τη διαβάζει το anamoni_apofasis.mjs της λωρίδας).
 *  Ίδιο κείμενο δεν γράφεται δεύτερη φορά. Δεν πετά ποτέ· επιστρέφει αν γράφτηκε (ή υπήρχε ήδη). */
function entoli(d, gh, k, ti, keimeno) {
  const soma = `${simansiEntolis(ti, k.sha)}\n${keimeno}`;
  try {
    if (!gh.exeiSxolio?.(k.n, soma)) gh.sxolio(k.n, soma);
    return true;
  } catch (e) { d.log(`✗ [PR ${onomaPR(k)}] εντολή «${ti}»: ${e.message}`); return false; }
}
const mnimiTou = d => d.anamones || (d.anamones = mnimiAnamononStiMnimi());
const toraTou = d => (d.tora || Date.now)();
const kleidiTou = e => `${e.repo}:${e.n}:${e.sha}`;
const ypenthymismenaTou = d => d.ypenthymismena || (d.ypenthymismena = new Set());
/** Αναμονές που έπρεπε να σβηστούν αλλά το αρχείο δεν γράφτηκε: όσο ζει η διεργασία ΔΕΝ ξανακρίνονται (ποτέ merge, ποτέ
 *  δεύτερο μήνυμα)· το σβήσιμο ξαναδοκιμάζεται σε κάθε γύρο. */
const akyromenaTou = d => d.akyromena || (d.akyromena = new Set());

/** Σβήσιμο της αναμονής ενός PR που ΔΕΝ πετά ποτέ (το γράψιμο του αρχείου μπορεί να αποτύχει, π.χ. EPERM από antivirus).
 *  Επιστρέφει { svistike: η αναμονή που έφυγε ή null, sfalma: null ή μήνυμα }. Σε αποτυχία η αναμονή «κλειδώνει» στη
 *  μνήμη της διεργασίας (akyromena), ώστε να μη φέρει merge ούτε δεύτερο μήνυμα. */
function sviseIsyxa(d, repo, n) {
  const anamones = mnimiTou(d);
  try { return { svistike: anamones.svise(repo, n), sfalma: null }; } catch (err) {
    let oles = []; try { oles = anamones.oles(); } catch { /* */ }
    for (const e of oles) if (e.repo === repo && e.n === n) akyromenaTou(d).add(kleidiTou(e));
    d.log(`✗ [${repo}#${n}] η έγκριση σε αναμονή δεν σβήστηκε από το αρχείο (κλειδώθηκε στη μνήμη): ${err.message}`);
    return { svistike: null, sfalma: err.message };
  }
}

/** Η απόφαση του Claude για το PR (ΡΟΗ-02), ΠΡΙΝ από κάθε merge: { a } ή { sfalma }. Δεν πετά ποτέ.
 *  Άγνωστη απόφαση (σφάλμα ανάγνωσης) = όχι merge σε αυτόν τον γύρο. */
async function apofasiTouClaude(d, gh, k) {
  if (!gh.apofasiClaude) return { a: null };
  try { return { a: await gh.apofasiClaude(k.n) }; } catch (err) {
    d.log(`✗ [PR ${onomaPR(k)}] ανάγνωση απόφασης Claude: ${err.message}`);
    return { sfalma: err.message };
  }
}
const zitaAllages = (c, sha) => c.a?.eidos === 'ALLAGES' && c.a.sha === sha;
/** Η έγκριση e έχει ακυρωθεί ΜΟΝΙΜΑ με σήμανση στο PR (simansiAkyrosis); */
const akyromeniStoPR = (c, e) => !!c.a?.akyromenes?.some(eos => eos >= Number(e.arxi));

/** ΠΥΛΗ-04: η ακύρωση γράφεται ΜΟΝΙΜΑ στο PR (σχόλιο με σήμανση), ώστε να ισχύει και μετά από επανεκκίνηση του bot
 *  ακόμη κι αν το αρχείο μνήμης δεν γράφτηκε. Δεν πετά· επιστρέφει αν γράφτηκε (ή υπήρχε ήδη). */
function grapseAkyrosi(d, gh, k, e, eos, giati) {
  const ti = e ? `Η έγκριση σε αναμονή για την έκδοση ${e.sha.slice(0, 7)}` : 'Κάθε έγκριση σε αναμονή μέχρι τώρα';
  const soma = `${simansiAkyrosis(eos)}\n${ti} ακυρώθηκε από Γιώργο Παγώνη μέσω Telegram (${giati}), ${ora()}.`;
  try {
    if (!gh.exeiSxolio?.(k.n, soma)) gh.sxolio(k.n, soma);
    return true;
  } catch (err) { d.log(`✗ [PR ${onomaPR(k)}] σχόλιο «ακύρωση αναμονής»: ${err.message}`); return false; }
}

/** Μία ενημέρωση του Telegram. d = { chatId, tg, gh: repo => πελάτης gh, apofasismena: Set, log, [perimene: ms => Promise] }.
 *  Το repository το λέει ο κωδικός του κουμπιού (APOTHETIRIA)· άγνωστος κωδικός = «Άγνωστο κουμπί», χωρίς κλήση. Επιστρέφει τι έγινε (για log και δοκιμές). */
export async function xeirisou(u, d) {
  if (u.message) {
    // ΕΡΩΤ-01: απάντηση του Γιώργου (reply) σε μήνυμα ερώτησης λωρίδας
    if (d.erotiseis) {
      const r = await apantisiGiorgou(u.message, { chatId: d.chatId, gh: d.erotiseis, tg: d.tg, log: d.log });
      if (r) return `erotisi-${r}`;
    }
    if (String(u.message.chat?.id) === d.chatId && /^\/start\b/.test(u.message.text || '')) {
      await d.tg('sendMessage', { chat_id: d.chatId, text: 'Το bot εγκρίσεων είναι ενεργό. Τα PR θα έρχονται εδώ.' });
    }
    return 'minima';
  }
  const cq = u.callback_query;
  if (!cq) return 'agnoeitai';
  // Το Telegram δέχεται απάντηση σε πάτημα μόνο για ~15'' («query is too old»). Απαντάμε ΑΜΕΣΩΣ, πριν από κάθε αργή κλήση
  // στο GitHub, και το αποτέλεσμα έρχεται ως κανονικό μήνυμα. Αν η απάντηση αποτύχει, η απόφαση ΔΕΝ σταματά στη μέση.
  // TG-ΚΟΥΜΠΙΑ-01: ο δέκτης (telegram_paralavi.mjs) έχει ήδη απαντήσει και βάλει «⏳» ⇒ εδώ καμία δεύτερη απάντηση
  const apanta = keimeno => (u.apantithike ? Promise.resolve()
    : d.tg('answerCallbackQuery', { callback_query_id: cq.id, text: keimeno.slice(0, 190) })
      .catch(e => d.log(`✗ απάντηση στο πάτημα: ${e.message}`)));
  if (String(cq.from?.id) !== d.chatId || String(cq.message?.chat?.id) !== d.chatId) {
    d.log(`✗ κουμπί από άγνωστο λογαριασμό ${cq.from?.id} (chat ${cq.message?.chat?.id}): αγνοήθηκε`);
    await apanta('Δεν επιτρέπεται.');
    return 'agnostos';
  }
  if (cq.data === PLIROFORIA) {        // το κουμπί-ένδειξη («⏳ σε εξέλιξη», «✅ συγχωνεύθηκε»…): καμία ενέργεια
    await apanta('Καμία ενέργεια: δες το τελευταίο μήνυμα του bot.');
    return 'pliroforia';
  }
  const k = diavaseKoumpi(cq.data);
  if (!k) {
    d.log(`✗ άγνωστο κουμπί: ${JSON.stringify(String(cq.data ?? '').slice(0, 64))}`);
    await apanta('Άγνωστο κουμπί.');
    return 'akyro';
  }
  await apanta(`Ελήφθη — ελέγχω… (${k.praxi === 'e' ? '«Εγκρίνω»' : '«Απορρίπτω»'} για το PR ${onomaPR(k)})`);
  // Αμέσως μετά (πάλι πριν από κάθε κλήση gh) τα κουμπιά απόφασης γίνονται «⏳ σε εξέλιξη»: ο Γιώργος βλέπει ότι το πάτημα
  // ελήφθη, ακόμη κι αν το GitHub αργεί λεπτά. Στο τέλος: η κατάληξη στη θέση τους, ή τα κουμπιά ξανά αν χρειάζονται.
  const koumpia = reply_markup => d.tg('editMessageReplyMarkup', { chat_id: d.chatId, message_id: cq.message.message_id, reply_markup })
    .catch(e => { if (!/message is not modified/.test(e.message)) d.log(`✗ [PR ${onomaPR(k)}] κουμπιά του μηνύματος: ${e.message}`); });
  if (!u.apantithike) await koumpia(endeixi(k.praxi === 'e' ? '⏳ σε εξέλιξη: «Εγκρίνω»' : '⏳ σε εξέλιξη: «Απορρίπτω»'));
  const apotyxia = { logos: null };
  let apotelesma;
  try { apotelesma = await ektelesePatima(cq, k, d, apotyxia); } catch (e) {
    await koumpia(meKoumpia(k, `✗ απέτυχε: ${e.message}`));
    throw e;
  }
  const katastasi = KATASTASI_APOTELESMATOS[apotelesma] || (apotelesma === 'idi' ? apotyxia.katastasi : null);
  // TG-ΚΟΥΜΠΙΑ-01: έγκριση σε αναμονή ⇒ «✅ Εγκρίθηκε» με μόνο το «❌ Απορρίπτω»· αν το μήνυμα δεν έχει κείμενο (παλιό), τα κουμπιά όπως πριν
  const egkrisiSeAnamoni = katastasi === 'egkrithike' && typeof cq.message?.text === 'string' && cq.message.text;
  if (KRATOUN_KOUMPIA.has(apotelesma) && !egkrisiSeAnamoni) await koumpia(meKoumpia(k, apotyxia.logos && `✗ απέτυχε: ${apotyxia.logos}`));
  if (katastasi) await enimeroseMinymata(d, k, katastasi, cq.message);
  return apotelesma;
}

/** Η κατάσταση που δείχνουν τα μηνύματα του PR μετά από ένα πάτημα (TG-ΚΟΥΜΠΙΑ-01). */
const KATASTASI_APOTELESMATOS = Object.freeze({
  egkrithike: 'mpike', aporrifthike: 'aporrifthike', 'trexon-main': 'egkrithike', 'anamoni-claude': 'egkrithike', 'xoris-elegxous': 'egkrithike',
});

/** Τα μηνύματα του PR (μητρώο + το μήνυμα του πατήματος, αν έχει κείμενο) γίνονται «✅ Εγκρίθηκε» / «✅ Μπήκε» / «⛔ Κλειστό» /
 *  «❌ Απορρίφθηκε» χωρίς κουμπιά. Δεν πετά ποτέ (enimeroseMinymataPR)· χωρίς μητρώο και χωρίς κείμενο δεν κάνει τίποτα. */
async function enimeroseMinymata(d, k, katastasi, minyma = null) {
  const m = minyma && typeof minyma.text === 'string' && minyma.text ? minyma : null;
  if (!d.mitroo && !m) return 0;
  // έγκριση / απόρριψη αφορούν την έκδοση του κουμπιού· «μπήκε» / «κλειστό» όλο το PR
  const sha = katastasi === 'egkrithike' || katastasi === 'aporrifthike' ? k.sha : null;
  return enimeroseMinymataPR(d, k.repo, k.n, katastasi, { minyma: m, k, sha });
}

/** callback_data του κουμπιού-ένδειξης και το κουμπί-ένδειξη: ζουν στο telegram_paralavi.mjs (τα χρησιμοποιεί και ο δέκτης). */
export { PLIROFORIA, endeixi };
/** Καταλήξεις όπου η απόφαση ΔΕΝ ολοκληρώθηκε και ο Γιώργος πρέπει να μπορεί να ξαναπατήσει (ή να απορρίψει). */
const KRATOUN_KOUMPIA = new Set(['kokkinoi', 'allages', 'trexon-main', 'anamoni-claude', 'xoris-elegxous', 'sfalma']);
/** Τα κουμπιά απόφασης της ΙΔΙΑΣ έκδοσης, με προαιρετική ένδειξη από πάνω (π.χ. «✗ απέτυχε: …»). */
const meKoumpia = (k, keimeno) => {
  const p = pliktrologio(k.n, k.sha, k.kod);
  return keimeno ? { inline_keyboard: [...endeixi(keimeno).inline_keyboard, ...p.inline_keyboard] } : p;
};

/** Ό,τι γίνεται μετά την άμεση απάντηση σε ένα έγκυρο πάτημα (οι κλήσεις gh). apotyxia.logos = γιατί απέτυχε (για την ένδειξη). */
async function ektelesePatima(cq, k, d, apotyxia) {
  const patithike = toraTou(d);
  const steile = text => d.tg('sendMessage', { chat_id: d.chatId, text, disable_web_page_preview: true });
  const telikoKoumpi = keimeno => d.tg('editMessageReplyMarkup', {
    chat_id: d.chatId, message_id: cq.message.message_id, reply_markup: endeixi(keimeno),
  });
  // ΠΥΛΗ-03: στο ίχνος το βήμα «αφαίρεση κουμπιών» ξαναδοκιμάζεται, άρα πρέπει να πετά· εδώ γράφει και την κατάληξη
  const afaireseKoumpia = () => telikoKoumpi(k.praxi === 'e' ? '✅ συγχωνεύθηκε' : '❌ απορρίφθηκε');
  const xoris_koumpia = keimeno => telikoKoumpi(keimeno).catch(() => { /* το μήνυμα ίσως είναι παλιό· δεν πειράζει */ });
  const patima = k.praxi === 'e' ? 'πάτημα «Εγκρίνω»' : 'πάτημα «Απορρίπτω»';

  const kleidi = `${k.repo}:${k.n}:${k.sha}`;
  const gh = d.gh(k.repo);
  // ΠΥΛΗ-04: ΚΑΘΕ «Απορρίπτω», για οποιαδήποτε έκδοση και πριν από κάθε κλήση στο GitHub, σβήνει την έγκριση σε αναμονή
  // του PR — αλλιώς ένα «Απορρίπτω» σε παλιότερο μήνυμα θα άφηνε την αναμονή ζωντανή και θα ακολουθούσε merge.
  let simeiosi = '';
  let akyrothike = null;        // η έγκριση σε αναμονή που ακυρώνει αυτό το «Απορρίπτω» (ακόμη κι αν το αρχείο δεν γράφτηκε)
  let arxeioOk = true;
  const eos = toraTou(d);       // η ώρα του «Απορρίπτω»: ακυρώνει κάθε έγκριση του PR που πατήθηκε έως τότε
  if (k.praxi === 'a') {
    let diavastike = true;
    try { akyrothike = mnimiTou(d).oles().find(e => e.repo === k.repo && e.n === k.n) || null; } catch { diavastike = false; }
    const r = sviseIsyxa(d, k.repo, k.n);
    akyrothike = r.svistike || akyrothike;
    arxeioOk = diavastike && !r.sfalma;
    if (!akyrothike && !arxeioOk) {
      simeiosi = '\n⚠️ Το αρχείο αναμονών δεν διαβάζεται· για ασφάλεια ακυρώνεται με σήμανση στο PR κάθε έγκριση σε αναμονή του PR μέχρι τώρα.';
    } else if (akyrothike) {
      simeiosi = arxeioOk ? `\n🗑 Η έγκρισή σου σε αναμονή (έκδοση ${akyrothike.sha.slice(0, 7)}) ακυρώθηκε.`
        : `\n🗑 Η έγκρισή σου σε αναμονή (έκδοση ${akyrothike.sha.slice(0, 7)}) ακυρώθηκε (το αρχείο μνήμης δεν γράφτηκε· η ακύρωση γράφεται στο PR).`;
      d.log(`[PR ${onomaPR(k)}] «Απορρίπτω»: ακυρώθηκε η έγκριση σε αναμονή της έκδοσης ${akyrothike.sha.slice(0, 7)}`);
    }
  }
  // Η ακύρωση γράφεται ΚΑΙ μόνιμα στο PR (μία φορά): χωρίς αυτήν, αρχείο που δεν γράφτηκε + επανεκκίνηση = merge.
  // Αν δεν γραφτεί ούτε εκεί ενώ το αρχείο απέτυχε, το μήνυμα το λέει ΡΗΤΑ (ποτέ ψευδής υπόσχεση).
  let monimi = null;
  const kataxorise = giati => {
    if ((!akyrothike && arxeioOk) || monimi !== null) return;     // τίποτα σε αναμονή, και το αρχείο το βεβαιώνει
    monimi = grapseAkyrosi(d, gh, k, akyrothike, eos, giati);
    if (!monimi && !arxeioOk) {
      simeiosi += '\n⚠️ Η ακύρωση ΔΕΝ γράφτηκε ούτε στο αρχείο ούτε στο PR: αν το bot ξαναξεκινήσει, η έγκριση θα ξαναζωντανέψει. Πάτα ξανά «Απορρίπτω».';
    }
  };
  let pr;
  try { pr = gh.pr(k.n); } catch (e) {
    kataxorise('«Απορρίπτω»');
    if (!simeiosi) throw e;
    await steile(`✗ PR ${onomaPR(k)}: δεν διαβάστηκε από το GitHub (${e.message.slice(0, 200)}). Πάτα ξανά «Απορρίπτω» σε λίγο.${simeiosi}`);
    throw e;
  }
  const idi = pr.state === 'MERGED' ? 'έχει ήδη συγχωνευθεί'
    : pr.state !== 'OPEN' ? 'είναι κλειστό'
      : pr.etiketes.includes(ETIKETES.egkrithike) || d.apofasismena.has(kleidi) ? 'έχει ήδη εγκριθεί'
        : pr.etiketes.includes(ETIKETES.aporrifthike) ? 'έχει ήδη απορριφθεί' : null;
  if (idi) {
    apotyxia.katastasi = pr.state === 'MERGED' ? 'mpike' : pr.state !== 'OPEN' ? 'kleisto' : null;
    kataxorise('«Απορρίπτω»');
    d.log(`[PR ${onomaPR(k)}] ${patima} χωρίς ενέργεια: ${idi}`);
    await steile(`ℹ️ Το PR ${onomaPR(k)} ${idi}.${simeiosi}`);
    await xoris_koumpia(`ℹ️ ${idi}`);
    return 'idi';
  }
  if (k.praxi === 'e' && pr.sha !== k.sha) {
    // ΠΥΛΗ-08: η νέα έκδοση είναι το main που έφερε το ίδιο το bot μετά την έγκριση: δεύτερο πάτημα δεν χρειάζεται
    let e = null;
    try { e = mnimiTou(d).oles().find(x => x.repo === k.repo && x.n === k.n && x.enimerosi && [x.sha, x.arxiko].includes(k.sha)); } catch { /* */ }
    if (e) {
      await steile(`⏳ PR ${onomaPR(k)}: ${KEIMENO_TREXON}\n${pr.url}`);
      return 'trexon-main';
    }
  }
  if (pr.sha !== k.sha) {
    // το PR άλλαξε μετά το μήνυμα: η έγκριση αφορά ΜΟΝΟ ό,τι είδε ο Γιώργος → νέο μήνυμα με την τρέχουσα έκδοση
    kataxorise('«Απορρίπτω» σε μήνυμα παλαιότερης έκδοσης');
    d.log(`[PR ${onomaPR(k)}] ${patima} χωρίς ενέργεια: παλιό μήνυμα (${k.sha.slice(0, 7)}, τώρα ${pr.sha.slice(0, 7)})· στέλνω νέο`);
    await xoris_koumpia('🔁 αντικαταστάθηκε από νέο');
    const s = synopsiElegxon(pr.elegxoi, [ERGASIA_TELEGRAM]);
    await d.tg('sendMessage', {
      // ΠΥΛΗ-07 (εισιτήριο 708): χωρίς κουμπιά· τα κουμπιά της νέας έκδοσης τα στέλνει η πύλη μόνο όταν είναι έτοιμη
      chat_id: d.chatId, disable_web_page_preview: true,
      text: `🔔 Το PR ${onomaPR(k)} άλλαξε μετά το μήνυμα· ${simeiosi ? 'η απόρριψη ΔΕΝ καταγράφηκε για τη νέα έκδοση' : 'δεν έγινε τίποτα'}. `
        + `Νέα έκδοση: ${pr.titlos}${simeiosi}\n${pr.url}\nΈλεγχοι: ${keimenoElegxon(s)}\n${NEA_KOUMPIA}`,
    });
    return 'nea-ekdosi';
  }
  const anamones = mnimiTou(d);
  if (k.praxi === 'a') {
    d.apofasismena.add(kleidi);        // η αναμονή σβήστηκε ήδη πιο πάνω (πριν από κάθε έλεγχο έκδοσης)
    kataxorise('«Απορρίπτω»');
    await ixnos({ d, gh, k, pr, afaireseKoumpia, steile, apofasi: 'aporripsi', simeiosi });
    // ΜΗΤΡ-ΕΡΓ-02: η απόρριψη κλείνει το PR ⇒ τα πλήθη / ανοιχτά αλλάζουν αμέσως· σφάλμα του μητρώου δεν επηρεάζει την απόρριψη.
    if (d.mitrooErgasion) await d.mitrooErgasion().catch(e => d.log?.(`μητρώο εργασιών: ${e.message}`));
    return 'aporrifthike';
  }
  const s = synopsiElegxon(pr.elegxoi, [ERGASIA_TELEGRAM]);
  if (s.katastasi === 'kokkino') {
    // κόκκινη έκδοση δεν γίνεται merge ποτέ: καμία αναμονή· η διόρθωση φέρνει νέα έκδοση και νέο μήνυμα
    sviseIsyxa(d, k.repo, k.n);
    const grafike = entoli(d, gh, k, ENTOLES.kokkinoi, `Οι έλεγχοι δεν πέρασαν: ${s.kokkina.join(', ')}. Ο Γιώργος πάτησε «Εγκρίνω»· χρειάζεται διόρθωση (νέο commit).`);
    await steile(`⚠️ PR ${onomaPR(k)}: Οι έλεγχοι δεν πέρασαν (${keimenoElegxon(s)}). Δεν έγινε merge.\n`
      + `${grafike ? '📌 Η εντολή διόρθωσης γράφτηκε στο PR για τη λωρίδα.' : '⚠️ Η εντολή διόρθωσης ΔΕΝ γράφτηκε στο PR.'} Η διόρθωση φέρνει νέα έκδοση και νέο μήνυμα.\n${pr.url}`);
    d.log(`[PR ${onomaPR(k)}] έγκριση χωρίς merge: ${keimenoElegxon(s)}`);
    return 'kokkinoi';
  }
  const thelei = xreiazetaiElegxoClaude(pr);
  // «αλλαγές» του Claude για ΑΥΤΗ την έκδοση κόβουν το merge ακόμη κι αν η ετικέτα υπάρχει (π.χ. δεν πρόλαβε να φύγει)
  const claude = s.katastasi === 'prasino' && !thelei ? await apofasiTouClaude(d, gh, k) : { a: null };
  if (zitaAllages(claude, k.sha)) {
    sviseIsyxa(d, k.repo, k.n);
    await steile(`🔎 PR ${onomaPR(k)}: ο Claude ζήτησε αλλαγές για αυτή την έκδοση. Δεν έγινε merge και η έγκρισή σου δεν καταγράφηκε· `
      + `η διόρθωση φέρνει νέα έκδοση και νέο μήνυμα.\n${claude.a.url || pr.url}`);
    d.log(`[PR ${onomaPR(k)}] έγκριση χωρίς merge: «αλλαγές» του Claude για την έκδοση ${k.sha.slice(0, 7)}`);
    return 'allages';
  }
  if (s.katastasi !== 'prasino' || thelei || claude.sfalma) {
    // ΠΥΛΗ-01: κανένα merge πριν από τον έλεγχο του Claude και τους πράσινους ελέγχους. ΠΥΛΗ-04: η έγκριση καταγράφεται
    // για ΑΥΤΗ την έκδοση και το merge γίνεται μόνο του όταν ετοιμαστούν όλα (elegxeAnamones). Τα κουμπιά μένουν (απόρριψη).
    const leipei = tiLeipei(s, thelei) || 'η ανάγνωση της απόφασης του Claude';
    let idi = false;
    try {
      idi = !akyromenaTou(d).has(kleidi) && anamones.oles().some(e => e.repo === k.repo && e.n === k.n && e.sha === k.sha);
      // ΚΑΘΕ πάτημα γράφεται με τη ΝΕΑ ώρα: νέο «Εγκρίνω» = νέα έγκριση, άρα μια παλιότερη ακύρωση στο PR δεν την πιάνει
      // (και οι 24 ώρες μετρούν από το τελευταίο πάτημα)
      anamones.vale({ repo: k.repo, kod: k.kod, n: k.n, sha: k.sha, arxi: toraTou(d), minima: cq.message.message_id, titlos: pr.titlos, url: pr.url });
      akyromenaTou(d).delete(kleidi);
    } catch (e) {
      // ποτέ μόνο το «⏳ ελέγχω…»: αν η καταγραφή αποτύχει, ο Γιώργος το μαθαίνει
      d.log(`✗ [PR ${onomaPR(k)}] η έγκριση ΔΕΝ καταγράφηκε σε αναμονή: ${e.message}`);
      await steile(`⚠️ PR ${onomaPR(k)}: η έγκρισή σου ΔΕΝ καταγράφηκε (σφάλμα στο αρχείο μνήμης: ${e.message.slice(0, 200)}). `
        + `Δεν έγινε merge και δεν θα γίνει μόνο του. Λείπει: ${leipei}. Πάτα ξανά «Εγκρίνω» όταν είναι όλα έτοιμα.\n${pr.url}`);
      apotyxia.logos = 'η έγκριση δεν καταγράφηκε';
      return 'sfalma';
    }
    if (!idi) {
      try {
        gh.sxolio(k.n, `Έγκριση σε αναμονή από Γιώργο Παγώνη μέσω Telegram, ${ora()}, για την έκδοση ${k.sha.slice(0, 7)}: `
          + `το merge θα γίνει αυτόματα μόλις είναι όλα έτοιμα (λείπει: ${leipei}· ΠΥΛΗ-04). Νέο commit ακυρώνει την έγκριση.`);
      } catch (e) { d.log(`✗ [PR ${onomaPR(k)}] σχόλιο «έγκριση σε αναμονή»: ${e.message}`); }
    }
    const kefali = s.katastasi === 'prasino' && !thelei ? 'δεν διαβάστηκε η απόφαση του Claude (ξαναδοκιμάζω μόνος μου)'
      : s.katastasi === 'prasino' ? 'περιμένει τον έλεγχο του Claude' : s.katastasi === 'trexei' ? 'οι έλεγχοι τρέχουν ακόμη' : 'δεν βρέθηκαν ακόμη έλεγχοι';
    await steile(`⏳ PR ${onomaPR(k)}: ${kefali}. Δεν έγινε merge.\n`
      + `📝 Η έγκρισή σου ${idi ? 'είναι ήδη καταγεγραμμένη' : 'καταγράφηκε'} για την έκδοση ${k.sha.slice(0, 7)}. Λείπει: ${leipei}. `
      + `Το merge θα γίνει μόνο του μόλις είναι όλα έτοιμα· δεν χρειάζεται να ξαναπατήσεις.\n${pr.url}`);
    d.log(`[PR ${onomaPR(k)}] έγκριση χωρίς merge: ${thelei && s.katastasi === 'prasino' ? `λείπει η ετικέτα ${ETIKETES.elegxthike}` : keimenoElegxon(s)}`
      + ` · ${idi ? 'ήδη σε αναμονή' : 'καταγράφηκε σε αναμονή'}`);
    return s.katastasi === 'prasino' ? 'anamoni-claude' : 'xoris-elegxous';
  }
  // ΠΥΛΗ-08: πίσω από το main, ή άλλο PR ελέγχεται ήδη ⇒ σε αναμονή· τα υπόλοιπα τα κάνει το elegxeAnamones με τη σειρά
  const perimenei = perimeneiTrexon(d, gh, k);
  if (perimenei) {
    try {
      anamones.vale({ repo: k.repo, kod: k.kod, n: k.n, sha: k.sha, arxi: toraTou(d), minima: cq.message.message_id, titlos: pr.titlos, url: pr.url, eipa: true });
      akyromenaTou(d).delete(kleidi);
    } catch (e) {
      d.log(`✗ [PR ${onomaPR(k)}] η έγκριση ΔΕΝ καταγράφηκε σε αναμονή: ${e.message}`);
      await steile(`⚠️ PR ${onomaPR(k)}: η έγκρισή σου ΔΕΝ καταγράφηκε (${e.message.slice(0, 200)}). Δεν έγινε merge· πάτα ξανά «Εγκρίνω».\n${pr.url}`);
      apotyxia.logos = 'η έγκριση δεν καταγράφηκε';
      return 'sfalma';
    }
    await steile(`⏳ PR ${onomaPR(k)}: ${KEIMENO_TREXON}${perimenei.meta ? ` Στη σειρά, μετά το ${onomaPR(perimenei.meta)}.` : ''}\n${pr.url}`);
    d.log(`[PR ${onomaPR(k)}] εγκρίθηκε· περιμένει τον έλεγχο με το τρέχον main (${perimenei.giati})`);
    return 'trexon-main';
  }
  const sfalma = await kaneMerge(d, gh, k);
  if (sfalma) {
    await steile(`✗ PR ${onomaPR(k)}: το merge απέτυχε — ${sfalma.slice(0, 300)}\n${pr.url}`);
    apotyxia.logos = sfalma;
    return 'sfalma';
  }
  d.apofasismena.add(kleidi);
  sviseIsyxa(d, k.repo, k.n);          // δεν πετά: το ίχνος του merge γράφεται ό,τι κι αν γίνει με το αρχείο
  await metaToMerge({ d, gh, k, pr, afaireseKoumpia, steile });
  await metrise(d, { ...k, arxi: patithike }, 'egkrithike');
  return 'egkrithike';   // και με ελλιπές ίχνος: το merge έγινε, άρα ακολουθεί συγχρονισμός του φακέλου
}

const KEIMENO_TREXON = 'εγκρίθηκε και ελέγχεται με το τρέχον main. Μπαίνει μόνο του μόλις περάσουν οι έλεγχοι· δεν χρειάζεται να ξαναπατήσεις.';

/** ΠΥΛΗ-08: ο διακόπτης των ρυθμίσεων, διαβασμένος κάθε φορά (αλλάζει χωρίς επανεκκίνηση). Δεν διαβάζεται = ανοιχτός. */
function elegxosTrexon(d) {
  if (!d.elegxosTrexon) return true;
  try { return d.elegxosTrexon(); } catch (e) { d.log(`✗ διακόπτης «τρέχον main»: ${e.message}`); return true; }
}

/** ΠΥΛΗ-08: εμποδίζει κάτι το άμεσο merge ενός έτοιμου PR; null, ή { giati, meta?, piso?, vasi? }. Άγνωστο = περιμένει. */
function perimeneiTrexon(d, gh, k) {
  if (!gh.trexon) return null;           // ψεύτικο gh παλιότερων δοκιμών· το ghCli το έχει πάντα
  if (!elegxosTrexon(d)) return null;     // κλειστός διακόπτης: merge μόλις είναι έτοιμο, όπως πριν
  try {
    // πρώτα αν είναι πίσω: κλάδος που έχει ήδη όλο το main μπαίνει αμέσως, ό,τι κι αν ελέγχεται εκείνη την ώρα
    const vasi = gh.trexon.vasi(k.n);
    const piso = gh.trexon.piso(vasi, k.sha);
    if (piso === 0) return null;
    const meta = poioKrataSeira(mnimiTou(d).oles(), k, toraTou(d));
    if (meta) return { giati: `σειρά μετά το ${onomaPR({ n: meta.n, kod: meta.kod || '' })}`, meta: { n: meta.n, kod: meta.kod || '' } };
    return { giati: `πίσω κατά ${piso} commit`, piso, vasi };
  } catch (e) { return { giati: `δεν διαβάστηκε: ${e.message.slice(0, 200)}` }; }
}

/** ΠΥΛΗ-08: ξεκινά τον έλεγχο με το τρέχον main. Το σημάδι γράφεται ΠΡΙΝ από την κλήση: αν χαθεί η απάντηση, ο επόμενος
 *  γύρος ξέρει ότι το νέο commit ήταν δικό του. Επιστρέφει null, ή το μήνυμα μόνιμου σφάλματος (π.χ. συγκρούσεις). */
async function xekinaTrexon({ d, gh, e, pr, vasi, piso, steile }) {
  const onoma = onomaPR({ n: e.n, kod: e.kod || '' });
  mnimiTou(d).vale({ ...e, merge: undefined, eipa: true, arxiko: e.arxiko || e.sha,
    enimerosi: { apo: e.sha, vasi, elegxoi: onomataElegxon(pr.elegxoi),
      // επανάληψη για την ίδια έκδοση (χάθηκε η απάντηση) δεν είναι νέος γύρος και δεν ανανεώνει το όριο της σειράς
      ora: e.enimerosi?.apo === e.sha ? e.enimerosi.ora : toraTou(d),
      gyroi: (e.enimerosi?.gyroi || 0) + (e.enimerosi?.apo === e.sha ? 0 : 1) } });
  try { gh.trexon.enimerose(e.n, e.sha); } catch (err) {
    // το GitHub ενημερώνει ασύγχρονα: αν το head άλλαξε ήδη, η άρνηση δεν είναι σφάλμα· το νέο commit κρίνεται στον επόμενο γύρο
    let allaxe = false;
    try { allaxe = gh.pr(e.n).sha !== e.sha; } catch { /* άγνωστο: κρίνει το μήνυμα */ }
    if (!allaxe && !prosorinoSfalma(err.message)) return err.message;
    d.log(`✗ [PR ${onoma}] ενημέρωση από το ${vasi} (ξαναδοκιμάζω): ${err.message}`);
    return null;
  }
  d.log(`[PR ${onoma}] εγκεκριμένο, πίσω κατά ${piso} commit: ενημερώθηκε από το ${vasi}, ελέγχεται ξανά`);
  if (!e.eipa) await steile(`⏳ PR ${onoma}: ${KEIMENO_TREXON}\n${pr.url}`);
  return null;
}

/** ΠΥΛΗ-08: το νέο commit είναι το καθαρό merge που ζήτησε το bot; Τότε ΔΕΚΤΟ και έγκριση περνούν στο νέο sha (η ώρα της
 *  έγκρισης μένει, άρα και το όριο των 24 ωρών). Επιστρέφει null ή τον λόγο που δεν περνούν. Προσωρινό σφάλμα = πετά. */
async function metaferePouEgkrithike(d, gh, k, e, pr) {
  const claude = await apofasiTouClaude(d, gh, k);
  if (claude.sfalma) throw new Error('δεν διαβάστηκε η απόφαση του Claude');
  if (akyromeniStoPR(claude, e)) return 'η έγκριση ακυρώθηκε με «Απορρίπτω»';
  const thelei = xreiazetaiElegxoClaude({ klados: pr.klados, etiketes: [], diadromes: pr.diadromes });
  if (thelei && claude.a.simansi !== 'dekto') return 'ο τελευταίος έλεγχος του Claude δεν είναι ΔΕΚΤΟ';
  // το sha του ίδιου του νέου commit μετρά κι αυτό: το bot είχε γράψει το σχόλιο της μεταφοράς και έπεσε πριν τη μνήμη
  if (thelei && ![e.sha, pr.sha].includes(claude.a.simansiSha)) return 'το τελευταίο ΔΕΚΤΟ γράφτηκε για άλλη έκδοση';
  let kr;
  try { kr = kathariAlysida(gh.trexon, { vasi: e.enimerosi.vasi, palio: e.sha, neo: pr.sha }); } catch (err) {
    if (prosorinoSfalma(err.message)) throw err;
    return `δεν επιβεβαιώθηκε ότι η διαφορά έμεινε ίδια (${err.message.slice(0, 150)})`;
  }
  if (!kr.katharo) return kr.giati;
  if (thelei) {
    const sxolio = sxolioMetaforas(e.sha, pr.sha, kr.main);
    if (!gh.exeiSxolio(e.n, sxolio)) gh.sxolio(e.n, sxolio);
    gh.prosthese(e.n, ETIKETES.elegxthike);
  }
  mnimiTou(d).vale({ ...e, sha: pr.sha, enimerosi: { ...e.enimerosi, apo: null } });
  d.log(`[PR ${onomaPR(k)}] καθαρό merge του main: ΔΕΚΤΟ και έγκριση από ${e.sha.slice(0, 7)} σε ${pr.sha.slice(0, 7)}`);
  return null;
}

/** ΠΥΛΗ-04: μία έγκριση σε αναμονή, σε έναν γύρο. Το μήνυμα φεύγει ΠΡΙΝ σβηστεί η αναμονή: αν το Telegram αποτύχει, ο
 *  επόμενος γύρος ξαναδοκιμάζει (ποτέ σιωπηλή κατάληξη). Εξαίρεση το merge: η αναμονή σβήνει αμέσως (ποτέ δεύτερο merge). */
async function miaAnamoni(e, d) {
  const k = { n: e.n, sha: e.sha, kod: e.kod || '', repo: e.repo };
  const onoma = onomaPR(k);
  const anamones = mnimiTou(d);
  const kleidi = kleidiTou(e);
  if (akyromenaTou(d).has(kleidi)) {
    // έχει ήδη καταλήξει (ή ακυρωθεί), αλλά το αρχείο δεν γράφτηκε: μόνο νέα προσπάθεια σβησίματος, τίποτε άλλο
    try { anamones.svise(e.repo, e.n); akyromenaTou(d).delete(kleidi); } catch { /* στον επόμενο γύρο */ }
    return 'akyromeni';
  }
  const gh = d.gh(e.repo);
  const pr = gh.pr(e.n);
  const steile = text => d.tg('sendMessage', { chat_id: d.chatId, text, disable_web_page_preview: true });
  const afaireseKoumpia = () => (e.minima == null ? Promise.resolve() : d.tg('editMessageReplyMarkup', {
    chat_id: d.chatId, message_id: e.minima, reply_markup: { inline_keyboard: [] },
  }));
  const xorisKoumpia = () => afaireseKoumpia().catch(() => { /* παλιό μήνυμα ή είχαν ήδη φύγει */ });
  const telos = async (eidos, keimeno, { koumpia = true } = {}) => {
    if (keimeno) await steile(keimeno);
    sviseIsyxa(d, e.repo, e.n);        // το μήνυμα έφυγε: αποτυχία του αρχείου δεν το ξαναστέλνει (κλείδωμα στη μνήμη)
    if (koumpia) await xorisKoumpia();
    d.log(`[PR ${onoma}] έγκριση σε αναμονή (${e.sha.slice(0, 7)}): ${eidos}`);
    return eidos;
  };
  const kr = krisi(e, pr, toraTou(d));
  if (kr.eidos === 'idi-merged') {
    // Το merge το έκανε το ίδιο το bot; (ίχνος στο PR ή στη μνήμη της διεργασίας) ⇒ σιωπηλό κλείσιμο, όχι «με άλλον τρόπο».
    if ((pr.etiketes || []).includes(ETIKETES.egkrithike) || d.apofasismena.has(kleidi)) return telos('idi', null);
    if (e.merge && pr.sha === e.sha) {
      // το bot είχε ξεκινήσει το merge αυτής της έκδοσης και έπεσε πριν γράψει το ίχνος: το ολοκληρώνει τώρα
      d.apofasismena.add(kleidi);
      sviseIsyxa(d, e.repo, e.n);
      d.log(`[PR ${onoma}] έγκριση σε αναμονή (${e.sha.slice(0, 7)}): το merge είχε γίνει από το bot χωρίς ίχνος → γράφεται τώρα`);
      await metaToMerge({ d, gh, k, pr, afaireseKoumpia, steile });
      return 'egkrithike';
    }
    return telos('idi', `ℹ️ Το PR ${onoma} συγχωνεύτηκε με άλλον τρόπο (όχι από το bot)· η έγκρισή σου σε αναμονή έκλεισε.\n${pr.url}`);
  }
  if (kr.eidos === 'kleisto') return telos('kleisto', `⚠️ Το PR ${onoma} έκλεισε χωρίς merge· η έγκρισή σου σε αναμονή ακυρώθηκε.\n${pr.url}`);
  if (kr.eidos === 'aporrifthike') return telos('aporrifthike-idi', null);
  let giatiOxiMetafora = null;
  if (kr.eidos === 'nea-ekdosi' && gh.trexon && e.enimerosi?.apo === e.sha) {
    giatiOxiMetafora = await metaferePouEgkrithike(d, gh, k, e, pr);
    if (!giatiOxiMetafora) return 'metafora';
  }
  if (kr.eidos === 'nea-ekdosi') {
    // η έγκριση αφορά ΜΟΝΟ ό,τι είδε ο Γιώργος → ακυρώνεται, και νέο μήνυμα με κουμπιά της τρέχουσας έκδοσης
    const s = synopsiElegxon(pr.elegxoi, [ERGASIA_TELEGRAM]);
    await d.tg('sendMessage', {
      // ΠΥΛΗ-07 (εισιτήριο 708): χωρίς κουμπιά· τα κουμπιά της νέας έκδοσης τα στέλνει η πύλη μόνο όταν είναι έτοιμη
      chat_id: d.chatId, disable_web_page_preview: true,
      text: `🔔 Το PR ${onoma} πήρε νέο commit· η έγκρισή σου για την έκδοση ${e.sha.slice(0, 7)} ακυρώθηκε (${giatiOxiMetafora || 'ισχύει μόνο για ό,τι είδες'}). `
        + `Νέα έκδοση ${String(pr.sha).slice(0, 7)}: ${pr.titlos}\n${pr.url}\nΈλεγχοι: ${keimenoElegxon(s)}`
        + (xreiazetaiElegxoClaude(pr) ? '\n🔎 Χρειάζεται νέο έλεγχο Claude.' : '') + `\n${NEA_KOUMPIA}`,
    });
    return telos('nea-ekdosi', null);
  }
  if (kr.eidos === 'kokkinoi') {
    const grafike = entoli(d, gh, k, ENTOLES.kokkinoi, `Οι έλεγχοι δεν πέρασαν: ${kr.s.kokkina.join(', ')}. Ο Γιώργος έχει πατήσει «Εγκρίνω»· χρειάζεται διόρθωση (νέο commit).`);
    return telos('kokkinoi', `⚠️ PR ${onoma}: Οι έλεγχοι δεν πέρασαν${e.enimerosi ? ' με το τρέχον main' : ''} (${keimenoElegxon(kr.s)}). Η έγκρισή σου σε αναμονή ακυρώθηκε· δεν έγινε merge.\n`
      + `${grafike ? '📌 Η εντολή διόρθωσης γράφτηκε στο PR για τη λωρίδα.' : '⚠️ Η εντολή διόρθωσης ΔΕΝ γράφτηκε στο PR.'} Η διόρθωση φέρνει νέα έκδοση και νέο μήνυμα.\n${pr.url}`);
  }
  if (kr.eidos === 'lixi') {
    // η λήξη κρίνεται ΠΡΩΤΗ (krisi): έγκριση παλαιότερη των 24 ωρών δεν κάνει ποτέ merge, ακόμη κι αν όλα είναι έτοιμα
    const giati = kr.mellon ? 'η ώρα του πατήματος στο αρχείο είναι στο μέλλον'
      : kr.leipei ? `έλειπε: ${kr.leipei}` : 'όλα είναι πια έτοιμα, αλλά πέρασαν πάνω από 24 ώρες από το πάτημα';
    return telos('lixi', `⌛ PR ${onoma}: η έγκρισή σου σε αναμονή έληξε μετά από 24 ώρες (${giati}). Δεν έγινε merge· πάτα ξανά «Εγκρίνω» όταν θέλεις.\n${pr.url}`,
      { koumpia: false });
  }
  // Η απόφαση του Claude διαβάζεται ΚΑΙ πριν από το merge: «αλλαγές» για το ίδιο sha το κόβουν ακόμη κι αν η ετικέτα υπάρχει.
  const claude = kr.eidos === 'etoimo' || kr.thelei ? await apofasiTouClaude(d, gh, k) : { a: null };
  if (akyromeniStoPR(claude, e)) {
    // ακυρώθηκε με «Απορρίπτω» (σήμανση στο PR), αλλά το αρχείο δεν είχε γραφτεί: κλείνει σιωπηλά, ΠΟΤΕ merge
    return telos('akyromeni', null, { koumpia: false });
  }
  // μετά τη μεταφορά, «αλλαγές» που γράφτηκαν για την παλιά έκδοση μετρούν και για τη νέα (είναι ο ίδιος κώδικας)
  const metaferthike = !!e.enimerosi && e.enimerosi.apo === null;
  if (zitaAllages(claude, e.sha) || (metaferthike && claude.a?.simansi === 'allages')) {
    return telos('allages', `🔎 PR ${onoma}: ο Claude ζήτησε αλλαγές. Η λωρίδα το βλέπει μόνη της και διορθώνει· η έγκρισή σου σε αναμονή ακυρώθηκε `
      + `και θα έρθει νέο μήνυμα για τη νέα έκδοση.\n${claude.a.url || pr.url}`);
  }
  if (metaferthike && kr.thelei && claude.a?.simansi === 'dekto') {
    // η πύλη είδε το νέο commit πριν από το σχόλιο της μεταφοράς και έβγαλε την ετικέτα: ξαναμπαίνει
    gh.prosthese(e.n, ETIKETES.elegxthike);
    return 'anamoni';
  }
  if (kr.eidos === 'etoimo') {
    if (claude.sfalma) return 'anamoni';   // άγνωστη απόφαση = όχι merge τώρα· ο επόμενος γύρος ξαναδοκιμάζει
    // οι έλεγχοι της νέας έκδοσης εμφανίζονται ένας-ένας: πράσινο μετρά μόνο όταν φάνηκαν όλοι όσοι είχε η εγκεκριμένη
    const leipoun = metaferthike ? leipounElegxoi(e, pr.elegxoi) : [];
    if (leipoun.length) {
      // έλεγχος που μετονομάστηκε ή αφαιρέθηκε στο main δεν θα φανεί ποτέ: ένα μήνυμα με το όνομά του, αντί για 24 ώρες σιωπή
      if (!e.enimerosi.eipaLeipoun && toraTou(d) - e.enimerosi.ora >= ORIO_SEIRAS_MS) {
        await steile(`⚠️ PR ${onoma}: δεν φάνηκε ${leipoun.length === 1 ? 'ο έλεγχος' : 'οι έλεγχοι'} ${leipoun.join(', ')} που είχε η εγκεκριμένη έκδοση. `
          + 'Δεν γίνεται merge χωρίς αυτό. Αν μετονομάστηκε ή αφαιρέθηκε στο main, η λωρίδα χρειάζεται να ανεβάσει νέο commit· '
          + `αλλιώς η έγκρισή σου λήγει 24 ώρες μετά το πάτημα.\n${pr.url}`);
        anamones.vale({ ...e, enimerosi: { ...e.enimerosi, eipaLeipoun: true } });
      }
      return 'anamoni';
    }
    const perimenei = perimeneiTrexon(d, gh, k);
    if (perimenei) {
      if (!perimenei.piso) return 'anamoni';
      if (metaferthike && (e.enimerosi.gyroi || 0) >= ORIO_GYRON) {
        return telos('gyroi', `⚠️ PR ${onoma}: ενημερώθηκε ${ORIO_GYRON} φορές και το main προχώρησε πάλι πριν μπει. Δεν έγινε merge· η έγκρισή σου έκλεισε, `
          + `το ΔΕΚΤΟ μένει. ${NEA_KOUMPIA}\n${pr.url}`);
      }
      const sfalma = await xekinaTrexon({ d, gh, e, pr, vasi: perimenei.vasi, piso: perimenei.piso, steile });
      if (!sfalma) return 'trexon-main';
      const grafike = entoli(d, gh, k, ENTOLES.merge, `Ο κλάδος δεν ενημερώθηκε από το ${perimenei.vasi}: ${sfalma.slice(0, 300)}. Χρειάζεται merge του ${perimenei.vasi} στον κλάδο (πιθανότατα συγκρούσεις).`);
      return telos('sfalma', `✗ PR ${onoma}: δεν ενημερώθηκε με το τρέχον main — ${sfalma.slice(0, 300)}\nΗ έγκρισή σου σε αναμονή ακυρώθηκε· δεν έγινε merge. `
        + `${grafike ? '📌 Η εντολή γράφτηκε στο PR για τη λωρίδα.' : '⚠️ Η εντολή ΔΕΝ γράφτηκε στο PR.'}\n${pr.url}`, { koumpia: false });
    }
    // Σημάδι ΠΡΙΝ από το merge: αν το bot πέσει ακριβώς μετά, ο επόμενος γύρος ξέρει ότι το merge ήταν δικό του.
    if (!e.merge) { try { anamones.vale({ ...e, merge: toraTou(d) }); } catch (err) { d.log(`✗ [PR ${onoma}] σημάδι «merge» στην αναμονή: ${err.message}`); } }
    const sfalma = await kaneMerge(d, gh, k);
    if (sfalma) {
      const grafike = entoli(d, gh, k, ENTOLES.merge, `Το merge της εγκεκριμένης έκδοσης απέτυχε: ${sfalma.slice(0, 300)}. Χρειάζεται ενέργεια στον κλάδο (π.χ. ενημέρωση από το main).`);
      return telos('sfalma', `✗ PR ${onoma}: το merge απέτυχε — ${sfalma.slice(0, 300)}\nΗ έγκρισή σου σε αναμονή ακυρώθηκε. `
        + `${grafike ? '📌 Η εντολή γράφτηκε στο PR για τη λωρίδα.' : '⚠️ Η εντολή ΔΕΝ γράφτηκε στο PR.'}\n${pr.url}`, { koumpia: false });
    }
    d.apofasismena.add(kleidi);
    sviseIsyxa(d, e.repo, e.n);          // δεν πετά: το ίχνος και το «✅» γράφονται ό,τι κι αν γίνει με το αρχείο
    d.log(`[PR ${onoma}] έγκριση σε αναμονή (${e.sha.slice(0, 7)}): όλα έτοιμα → merge`);
    await metaToMerge({ d, gh, k, pr, afaireseKoumpia, steile });
    return 'egkrithike';
  }
  if (kr.argei && !e.ypenthymisi && !ypenthymismenaTou(d).has(kleidi)) {
    const grafike = entoli(d, gh, k, ENTOLES.elegxos, `Ζητείται έλεγχος Claude: ο Γιώργος έχει ήδη εγκρίνει την έκδοση ${e.sha.slice(0, 7)} και το merge περιμένει μόνο την ετικέτα ${ETIKETES.elegxthike}.`);
    await steile(`⏰ PR ${onoma}: το έχεις εγκρίνει, αλλά ο έλεγχος του Claude δεν έχει γίνει εδώ και 30′. `
      + `${grafike ? 'Το αίτημα ελέγχου γράφτηκε στο PR.' : '⚠️ Το αίτημα ελέγχου ΔΕΝ γράφτηκε στο PR.'} Η έγκρισή σου μένει σε αναμονή.\n${pr.url}`);
    // μία υπενθύμιση ακόμη κι αν το αρχείο δεν γράφεται (αλλιώς θα ξαναερχόταν σε κάθε γύρο)
    ypenthymismenaTou(d).add(kleidi);
    try { anamones.vale({ ...e, ypenthymisi: true }); } catch (err) { d.log(`✗ [PR ${onoma}] σημάδι υπενθύμισης στην αναμονή: ${err.message}`); }
    d.log(`[PR ${onoma}] έγκριση σε αναμονή (${e.sha.slice(0, 7)}): υπενθύμιση ελέγχου Claude`);
    return 'ypenthymisi';
  }
  return 'anamoni';
}

const KATALIXEIS = { egkrithike: 'mpike', kokkinoi: 'kokkinoi', 'nea-ekdosi': 'nea-ekdosi', allages: 'allages', gyroi: 'gyroi', sfalma: 'sfalma', lixi: 'lixi' };
/** ΠΥΛΗ-08: μία εγγραφή ανά έγκριση που κατέληξε, μόνο με ανοιχτό διακόπτη (για να συγκρίνονται όμοια). */
async function metrise(d, e, r) {
  if (!KATALIXEIS[r] || !d.metriseis || !elegxosTrexon(d)) return;
  await metriseEgkrisi({ mnimi: d.metriseis, log: d.log, steile: text => d.tg('sendMessage', { chat_id: d.chatId, text, disable_web_page_preview: true }) }, {
    pr: `${e.repo}#${e.n}`, telos: KATALIXEIS[r], patima: e.arxi, ms: Math.max(0, toraTou(d) - e.arxi),
    gyroi: e.enimerosi?.gyroi || 0, xathikeDekto: r === 'nea-ekdosi' && e.enimerosi?.apo === e.sha,   // η ενημέρωση, όχι νέα δουλειά στον κλάδο
  });
}

/** ΠΥΛΗ-04: όλες οι εγκρίσεις σε αναμονή, μία-μία· σφάλμα σε μία δεν σταματά τις άλλες (ξαναδοκιμάζεται στον επόμενο γύρο).
 *  Επιστρέφει τι έγινε με καθεμία («egkrithike» ⇒ ακολουθεί συγχρονισμός του φακέλου, όπως μετά από πάτημα). */
export async function elegxeAnamones(d) {
  const apotelesmata = [];
  let oles;
  try { oles = mnimiTou(d).oles(); } catch (err) {
    d.log(`✗ εγκρίσεις σε αναμονή: ${err.message}`);   // αρχείο που δεν διαβάζεται: καμία κρίση, κανένα merge σε αυτόν τον γύρο
    return ['sfalma'];
  }
  // ΠΥΛΗ-08: με τη σειρά των εγκρίσεων· όποιο ελέγχεται ήδη με το τρέχον main κρατά τη σειρά (poioKrataSeira)
  for (const e of [...oles].sort((a, b) => a.arxi - b.arxi)) {
    try {
      const r = await miaAnamoni(e, d);
      apotelesmata.push(r);
      await metrise(d, e, r);
      // TG-ΚΟΥΜΠΙΑ-01: τα μηνύματα του PR στο μητρώο δείχνουν την κατάληξη, χωρίς κουμπιά
      const katastasi = { egkrithike: 'mpike', idi: 'mpike', kleisto: 'kleisto', 'aporrifthike-idi': 'aporrifthike', kokkinoi: 'akyrothike', 'nea-ekdosi': 'akyrothike', gyroi: 'akyrothike' }[r];
      if (katastasi && d.mitroo) {
        await enimeroseMinymataPR(d, e.repo, e.n, katastasi, { sha: katastasi === 'akyrothike' ? e.sha : null });
        if (katastasi === 'akyrothike' && e.arxiko && e.arxiko !== e.sha) await enimeroseMinymataPR(d, e.repo, e.n, katastasi, { sha: e.arxiko });
      }
    } catch (err) {
      d.log(`✗ έγκριση σε αναμονή ${e.repo}#${e.n}: ${err.message}`);
      apotelesmata.push('sfalma');
    }
  }
  return apotelesmata;
}

/** Ένας γύρος long polling. offset = η πρώτη ενημέρωση που δεν έχει διαβαστεί· επιστρέφει το νέο.
 *  TG-ΚΟΥΜΠΙΑ-01: με ζωντανό δέκτη (d.paralavi, worker) οι ενημερώσεις έρχονται από την ουρά του, ήδη απαντημένες·
 *  getUpdates εδώ ΜΟΝΟ χωρίς δέκτη (--mia, ή ο worker έπεσε), από μετά την τελευταία που ήρθε από αυτόν. */
export async function gyros(d, offset, timeoutS = 50) {
  const p = d.paralavi;
  if (p) offset = Math.max(offset, p.offset());
  const ens = p && (p.zei() || p.ekkremi()) ? await p.pare(timeoutS * 1000)
    : await d.tg('getUpdates', { offset, timeout: timeoutS, allowed_updates: ['callback_query', 'message'] });
  const apotelesmata = [];
  for (const u of ens) {
    try { apotelesmata.push(await xeirisou(u, d)); } catch (e) {
      const k = diavaseKoumpi(u.callback_query?.data);
      d.log(`✗ ενημέρωση ${u.update_id}${k ? ` (${k.repo}#${k.n})` : ''}: ${e.message}`);
      apotelesmata.push('sfalma');
    }
    offset = Math.max(offset, u.update_id + 1);
    d.grapseOffset?.(offset);
  }
  return { offset, apotelesmata };
}

function diavaseKleidi() {
  if (!existsSync(CRED)) throw new Error('Δεν έχει γίνει ρύθμιση: τρέξε scripts\\egkriseis_rythmisi.ps1');
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    "$s = Import-Clixml -LiteralPath $env:EGK_CRED; [Console]::Out.Write((New-Object Net.NetworkCredential('x', $s)).Password)"],
  { encoding: 'utf8', env: { ...process.env, EGK_CRED: CRED }, windowsHide: true });
  if (r.status !== 0 || !r.stdout) throw new Error('Το κλειδί δεν διαβάστηκε (DPAPI): ξανατρέξε τη ρύθμιση');
  return r.stdout.trim();
}

function diavaseRythmiseis() {
  const rythmiseis = JSON.parse(readFileSync(RYTHMISEIS, 'utf8'));
  if (!/^\d+$/.test(String(rythmiseis.chat_id || ''))) throw new Error('Λείπει το chat id του Γιώργου: ξανατρέξε τη ρύθμιση');
  return rythmiseis;
}

/** Ένα μήνυμα στο προσωπικό Telegram του Γιώργου, με το ΙΔΙΟ κλειδί και chat id του bot (ΡΟΗ-02: όριο αναμονής). */
export async function steileStonGiorgo(text) {
  const { chat_id } = diavaseRythmiseis();
  return telegram(diavaseKleidi(), undefined, { grammi: diavaseGrammiEkdosis })('sendMessage', { chat_id: String(chat_id), text, disable_web_page_preview: true });
}

/** Πόσες αναμονές υπάρχουν· αρχείο που δεν διαβάζεται μετρά ως «υπάρχουν» (γρήγοροι γύροι), ΠΟΤΕ ως σφάλμα που
 *  σταματά τον βρόχο και τα πατήματα. */
function plithosAnamonon(d) {
  try { return d.anamones.oles().length; } catch { return 1; }
}

async function trexe() {
  const rythmiseis = diavaseRythmiseis();
  mkdirSync(FAKELOS, { recursive: true });
  const kl = join(FAKELOS, 'egkriseis_telegram.lock');
  let fd;
  try { fd = openSync(kl, 'wx'); } catch {
    let pid = 0; try { pid = Number(readFileSync(kl, 'utf8')); } catch { /* */ }
    let zei = false; try { if (pid) { process.kill(pid, 0); zei = true; } } catch { /* δεν ζει */ }
    if (zei) { console.log(`Τρέχει ήδη (διεργασία ${pid}).`); return; }
    rmSync(kl, { force: true }); fd = openSync(kl, 'wx');
  }
  writeFileSync(kl, String(process.pid));
  const fOffset = join(FAKELOS, 'egkriseis_offset.json');
  // TG-ΚΟΥΜΠΙΑ-01: κάθε μήνυμα με κουμπιά καταγράφεται, ώστε να ενημερώνεται όταν το PR εγκριθεί / μπει / κλείσει
  const mitroo = mitrooSeArxeio(join(FAKELOS, 'telegram_minymata.json'));
  const mnimiOuras = mnimiOurasSeArxeio(join(FAKELOS, 'oura_xoris_anathesi.json'));   // ADR-0016
  // BOT-ΦΟΡΤΟΣ-01: κάθε κλήση gh, από όποιο νήμα, λέει στον ίδιο φύλακα αν έληξε
  const lixeis = fylakasLixeon({
    steile: text => d.tg('sendMessage', { chat_id: d.chatId, text, disable_web_page_preview: true }), log: m => d.log(m),
  });
  const metrimeno = trexe => metraLixeis(trexe, lixeis.pes);
  const d = {
    mitroo,
    chatId: String(rythmiseis.chat_id), tg: meKatagrafi(telegram(diavaseKleidi(), undefined, { grammi: diavaseGrammiEkdosis }), mitroo), gh: pelatesGh(repo => ghCli(repo, metrimeno(spawnSync), { orioMs: orioGhApoRythmiseis(rythmiseis) })), apofasismena: new Set(),
    elegxosTrexon: () => trexonApoRythmiseis(JSON.parse(readFileSync(RYTHMISEIS, 'utf8'))),   // ΠΥΛΗ-08: ο διακόπτης
    metriseis: metriseisSeArxeio(join(FAKELOS, 'egkriseis_metriseis.json')),
    anamones: mnimiAnamononSeArxeio(join(FAKELOS, 'egkriseis_anamoni.json')),   // ΠΥΛΗ-04: επιζεί επανεκκίνησης
    erotiseis: ghErotiseis(undefined, metrimeno(spawnSync)),                                                     // ΕΡΩΤ-01
    mitrooErgasion: () => enimeroseMitroo({ trexe: metrimeno(trexeAsync), log: m => d.log(m), oura: x => elegxeOura(x, { gh: d.erotiseis, mnimi: mnimiOuras, log: m => d.log(m) }) }),
    log: m => { console.log(`${ora()} ${m}`); try { writeFileSync(join(FAKELOS, 'egkriseis_telegram.log'), `${new Date().toISOString()} ${m}\n`, { flag: 'a' }); } catch { /* */ } },
    grapseOffset: o => writeFileSync(fOffset, JSON.stringify({ offset: o })),
  };
  let offset = 0; try { offset = JSON.parse(readFileSync(fOffset, 'utf8')).offset || 0; } catch { /* πρώτη φορά */ }
  const mia = process.argv.includes('--mia');
  d.log(`Εγκρίσεις Telegram: σε αναμονή κουμπιών (${mia ? 'ένας γύρος' : 'συνεχώς'})`);
  const fakelos = {
    riza: RIZA, mnimi: mnimiArxeio(join(FAKELOS, 'egkriseis_sygxronismos.json')), log: d.log,
    steile: text => d.tg('sendMessage', { chat_id: d.chatId, text, disable_web_page_preview: true }),
  };
  let teleytaioSygx = 0, diastimaSygx = KATHE_SYGX_MS;
  let teleytaioErotiseon = 0;
  let epomenoThematon = 0;
  let epomenoMitroo = 0;
  let epomeniPyli = 0;
  const pelatesPylis = new Map();
  // ΠΥΛΗ-Γ: η πύλη σε δικό της worker thread, ώστε τα spawnSync της γέφυρας / του συγχρονισμού να μην τη
  // σταματούν για λεπτά. Το κλειδί περνά μόνο στη μνήμη (workerData). Με --mia, ή αν ο worker πέσει, τρέχει στον βρόχο.
  const ergatisPyl = mia ? { zei: () => false, stamata: async () => {} } : ergatisPylis({
    ftiaxe: () => new Worker(new URL('./pyli_g_ergatis.mjs', import.meta.url),
      { workerData: { kleidi: diavaseKleidi(), chatId: d.chatId, fakelos: FAKELOS } }),
    log: d.log, pesLixi: lixeis.pes,
  });
  // TG-ΚΟΥΜΠΙΑ-01: ο δέκτης των πατημάτων σε δικό του worker: απάντηση σε δευτερόλεπτα, όσο κι αν μπλοκάρει ο βρόχος.
  // Με --mia, ή αν ο worker πέσει, το gyros ξαναπαίρνει τις ενημερώσεις μόνο του (όπως πριν).
  d.paralavi = mia ? null : ergatisParalavis({
    ftiaxe: () => new Worker(new URL('./telegram_paralavi_ergatis.mjs', import.meta.url),
      { workerData: { kleidi: diavaseKleidi(), chatId: d.chatId, fakelos: FAKELOS } }),
    log: d.log,
  });
  // TG-ΤΑΧ-01: η γέφυρα θεμάτων σε δικό της worker, σε μικρές δόσεις: οι κλήσεις του Firebase δεν καθυστερούν πια
  // εγκρίσεις και συγχρονισμό. Με --mia, ή αν ο worker πέσει, τρέχει στον βρόχο (ένας γύρος τη φορά, όπως πριν).
  const ergatisGef = mia ? { zei: () => false, stamata: async () => {} } : ergatisPylis({
    ftiaxe: () => new Worker(new URL('./gefyra_thematon_ergatis.mjs', import.meta.url), { workerData: {
      kleidi: diavaseKleidi(), chatId: d.chatId, dosi: dosiApoRythmiseis(rythmiseis), sfalmata: sfalmataApoRythmiseis(rythmiseis),
    } }),
    log: d.log, onoma: 'γέφυρα θεμάτων', pesLixi: lixeis.pes,
  });
  // όλοι οι workers τελειώνουν πριν φύγει η κλειδαριά (κανένα διπλό μήνυμα, κανένα δεύτερο getUpdates, καμία διπλή εγγραφή)
  const ergatis = { zei: ergatisPyl.zei, stamata: () => Promise.all([ergatisPyl.stamata(), ergatisGef.stamata(), d.paralavi?.stamata()]) };
  const pyli = {
    gh: repo => pelatesPylis.get(repo) || pelatesPylis.set(repo, ghPylis(repo, metrimeno(trexeAsync))).get(repo),
    tg: d.tg, chatId: d.chatId, mnimi: null, log: d.log, minymata: mitroo, anamones: d.anamones,   // mnimi: διαβάζεται όταν τρέξει εδώ (μετά τον worker)
  };
  const gefyra = { vasi: vasiFirebase(undefined, { log: d.log }), gh: ghThemata(undefined, metrimeno(spawnSync)), steile: fakelos.steile, mnimi: mnimiSeArxeio(), log: d.log, dosi: dosiApoRythmiseis(rythmiseis) };
  // BOT-ΕΠΑΝ-01: ίδιο σφάλμα της γέφυρας N φορές ⇒ ΜΙΑ ειδοποίηση· νέος κώδικας στον δίσκο ⇒ επανεκκίνηση, όποιος κι αν τον έφερε
  const sfalmataGefyras = fylakasSfalmatonGefyras({ N: sfalmataApoRythmiseis(rythmiseis), steile: fakelos.steile, log: d.log });
  const kodikas = fylakasKodika({ apotypoma: () => apotypomaKodika(RIZA) });
  const eidomenaLoridon = new Map();   // ΡΟΗ-03: τι έχει ήδη ειπωθεί στον Γιώργο για κάθε λωρίδα
  let epanekkinisi = false;
  try {
    do {
      try {
        let apotelesmata;
        // ΠΥΛΗ-04: όσο υπάρχει έγκριση σε αναμονή, ο γύρος κρατά 20'' αντί 50'', ώστε το merge να μην αργεί
        ({ offset, apotelesmata } = await gyros(d, offset, mia ? 0 : plithosAnamonon(d) ? 20 : 50));
        apotelesmata.push(...await elegxeAnamones(d));
        if (Date.now() - teleytaioErotiseon >= KATHE_ELEGXO_MS) {   // ΕΡΩΤ-01: δεν σταματά ποτέ τον βρόχο
          teleytaioErotiseon = Date.now();
          await elegxeErotiseis({ gh: d.erotiseis, steile: fakelos.steile, log: d.log }).catch(e => d.log(`✗ ερωτήσεις λωρίδων: ${e.message}`));
          await elegxeLorides({ mnimi: mnimiLoridon(), eidomena: eidomenaLoridon, steile: fakelos.steile, log: d.log }).catch(e => d.log(`✗ λωρίδες: ${e.message}`));
        }
        if (!ergatis.zei() && Date.now() >= epomeniPyli) {   // ΠΥΛΗ-Γ: σφάλμα της πύλης δεν σταματά ποτέ τον βρόχο
          epomeniPyli = Date.now() + KATHE_PYLI_MS;
          pyli.mnimi ||= mnimiPylisSeArxeio(join(FAKELOS, 'pyli_g.json'));   // ό,τι έγραψε ο worker: κανένα διπλό μήνυμα
          await gyrosPylis(pyli).catch(e => d.log(`✗ πύλη: ${e.message.slice(0, 300)}`));
        }
        if (Date.now() >= epomenoMitroo) {   // ΜΗΤΡ-ΕΡΓ-01: και τα merge από το web· idempotent (χωρίς αλλαγή δεν γίνεται edit)
          epomenoMitroo = Date.now() + KATHE_MITROO_MS;
          await d.mitrooErgasion().catch(e => d.log(`μητρώο εργασιών: ${e.message.slice(0, 300)}`));
        }
        if (!ergatisGef.zei() && Date.now() >= epomenoThematon) {   // ΘΕΜ-01: μόνο όταν δεν ζει ο worker· σφάλμα δεν σταματά τον βρόχο
          epomenoThematon = Date.now() + await gyrosMeFylaka({ gefyra, erga: ergaApoConfig, fylakas: sfalmataGefyras, log: d.log });
        }
        if (prepeiSygxronismos(apotelesmata, teleytaioSygx, Date.now(), diastimaSygx)) {
          teleytaioSygx = Date.now();
          const s = await sygxronise(fakelos).catch(e => { d.log(`✗ συγχρονισμός φακέλου: ${e.message}`); return null; });
          diastimaSygx = diastimaMeta(s, metaKleidariaApoRythmiseis(rythmiseis));   // κλειδαριά: ξανά στον επόμενο γύρο, όχι σε 15'
          if (s?.apotelesma === 'enimerothike' && xreiazetaiEpanekkinisi(s.allaxan)) {
            d.log('ήρθε νέος κώδικας των scripts: επανεκκίνηση για να τρέξει ο νέος');
            epanekkinisi = !mia;
            break;
          }
        }
        if (!mia && kodikas.allaxe()) {   // BOT-ΕΠΑΝ-01: τον φάκελο τον προώθησε άλλη διεργασία (ή το χέρι)
          d.log('ο κώδικας των scripts στον δίσκο άλλαξε: επανεκκίνηση για να τρέξει ο νέος');
          epanekkinisi = true;
          break;
        }
      } catch (e) {
        d.log(`✗ ${e.message}`);
        if (mia) throw e;
        await new Promise(r => setTimeout(r, 30_000));   // χωρίς δίκτυο: ξαναδοκιμάζει σε 30''
      }
    } while (!mia);
  } finally { await ergatis.stamata(); closeSync(fd); rmSync(kl, { force: true }); }
  // ΜΕΤΑ την απελευθέρωση της κλειδαριάς, αλλιώς το νέο αντίγραφο θα έβλεπε «τρέχει ήδη» και θα έφευγε
  if (epanekkinisi) {
    spawn(process.execPath, process.argv.slice(1), { cwd: RIZA, detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href && process.argv.includes('--stamata')) {
  // Το Stop-ScheduledTask κλείνει μόνο το wscript· αυτό κλείνει το ίδιο το node από την κλειδαριά (αρχείο PID)
  const r = stamatiseBot(join(FAKELOS, 'egkriseis_telegram.lock'));
  console.log(r.minyma);
  if (!r.stamatise && r.pid) process.exitCode = 1;
} else if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  trexe().catch(e => { console.error(`✗ ${e.message}`); process.exitCode = 1; });
}
