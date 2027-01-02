// Λωρίδες που δεν μένουν σταματημένες (ΡΟΗ-03). Το καλούν τα hooks του Claude Code κάθε λωρίδας (.claude/settings.json
// στο pagonis-bim = Α, στο pagonis-elegxoi = Β) και το bot εγκρίσεων. ΠΟΤΕ δεν γράφει στο _CLAUDE (μόνο ανάγνωση της σειράς).
//   node scripts/lorides.mjs stop <Α|Β>      hook Stop: η λωρίδα πάει να σταματήσει ⇒ της λέει τι κάνει μετά (decision: block)
//   node scripts/lorides.mjs zoi <Α|Β>       hook PostToolUse: σημείο ζωής («δουλεύει»)
//   node scripts/lorides.mjs sfalma <Α|Β>    hook StopFailure: σφάλμα API / όριο χρήσης ⇒ «σταμάτησε» (το bot στέλνει Telegram)
//   node scripts/lorides.mjs synexeia-oriou <Α|Β>   ΡΟΗ-04 / ΡΟΗ-08, από το Task Scheduler κάθε 10′: αν μια συνομιλία έκλεισε (όριο
//       χρήσης, πολλές συμπτύξεις, προϋπολογισμός) και άφησε φρέσκο σημείωμα, ξεκινά ΝΕΑ καθαρή συνομιλία («claude -p», ποτέ --resume)·
//       όχι σε παύση, όχι δύο μαζί, όχι πάνω από το ημερήσιο όριο, όχι χωρίς δουλειά (ADR-0018)
//   node scripts/lorides.mjs pausi <Α|Β>     hook Interrupt (Esc του Γιώργου) ή η λωρίδα όταν ο Γιώργος γράψει «σταμάτα»
//   node scripts/lorides.mjs xekina <Α|Β>    hook UserPromptSubmit: μήνυμα «σταμάτα» ⇒ παύση· κάθε άλλο τη σβήνει
//   node scripts/lorides.mjs anamoni <Α|Β>   η λωρίδα δεν έχει τίποτα εφικτό: περιμένει ΟΠΟΙΑΔΗΠΟΤΕ αλλαγή, κάθε 60″, ≤ 9′:
//       «PR <repo>#n <γραμμή του anamoni_apofasis>»  απόφαση σε ανοιχτό PR της (ΑΛΛΑΓΕΣ / ΕΝΤΟΛΗ / MERGED / ΚΛΕΙΣΤΟ)
//       «ΑΠΑΝΤΗΣΗ #n»                                 ήρθε απάντηση σε ερώτησή της (ΕΡΩΤ-01)
//       «ΝΕΑ ΔΟΥΛΕΙΑ <γραμμή>»                        νέα γραμμή «ΕΓΚΡΙΘΗΚΕ» στη σειρά της
//       «ΑΝΑΜΟΝΗ»                                     τίποτα ακόμη (η λωρίδα ξανακαλεί)
//     Με βάση σύγκρισης (η κατάσταση την ώρα που άρχισε να περιμένει): αναφέρει μόνο ό,τι ΑΛΛΑΞΕ, ώστε να μην ξαναδίνει
//     δουλειά που η λωρίδα έχει ήδη πιάσει (η σειρά ενημερώνεται μόνο από τον Claude).
//   node scripts/lorides.mjs pr <Α|Β>        τα ανοιχτά PR της λωρίδας με την απόφαση του καθενός (μία ερώτηση το καθένα)
//   node scripts/lorides.mjs epomeno <Α|Β> [--palia-ores N]   ΟΥΡΑ-03: το πρώτο ΕΛΕΥΘΕΡΟ εγκεκριμένο εισιτήριο της λωρίδας
//       (παλιότερο πρώτο) και για τα άλλα γιατί είναι πιασμένα· μόνο ανάγνωση (κανένα σχόλιο / ετικέτα / σημείο ζωής), μόνο REST
//   node scripts/lorides.mjs pare [<Α|Β>] <n>   ΟΥΡΑ-05: ανάληψη που δεν γίνεται διπλή (χωρίς λωρίδα: από το git remote του φακέλου).
//       Γράφει «Πήρα το #n» με τον κλάδο, ξαναδιαβάζει τα σχόλια, κρατά η παλιότερη ενεργή ανάληψη. Κωδικός: 0 δικό σου,
//       3 το έχει άλλος (γράφει «Αφήνω το #n» και δείχνει το επόμενο), 2 δεν διαβάστηκε / δεν γράφτηκε ⇒ ΔΕΝ ξεκινάς, 1 λάθος χρήση
// Θέματα 3D (κανόνας Γιώργου 21/12/2026): για την Α εγκεκριμένη δουλειά είναι και κάθε ανοιχτό εισιτήριο thema-3d του
// pagonis-elegxoi χωρίς ανοιχτό PR που το κλείνει («pagonis-elegxoi#n Θέμα 3D: …»)· τα PR της Α εκεί = ετικέτα lorida-a /
// κλάδος lorida-a/… / <!-- lorida=Α -->, και μετράνε στο όριο των 3 (MEGISTA_ANOIXTA_PR). Όρια (τι ΔΕΝ πιάνει): docs/lorides.md, «Θέματα 3D».
// Σημείο ζωής: %LOCALAPPDATA%\Pagonis\lorides\<A|B>.json = { lorida, ora, katastasi, logos, grammi }
//   katastasi: douleyei | anamoni | pausi | stamatise | anamoni-orio (συνεχής άπρακτη αναμονή > 60′ ⇒ σταματά)
//     | adraneia (ΡΟΗ-03: στο Stop τίποτα εφικτό — στο όριο των 3 δικών της PR, άδεια ή μπλοκαρισμένη σειρά — ή ίδια κατάσταση
//       με το προηγούμενο ξύπνημα (hashStop) ⇒ σταματά χωρίς block, μία γραμμή στο .katastasi/istoriko.log).
//   «σταμάτα» / «στοπ» / «παύση» στην αρχή μηνύματος του Γιώργου ⇒ παύση από το hook UserPromptSubmit.
//   Το bot (κάθε 5′) στέλνει Telegram: νέα γραμμή · «σταμάτησε» · «τίποτα εφικτό για 60′» ·
//   κανένα σημείο ζωής για 30′ (κλειστό Claude Code, όριο χρήσης, κρέμασμα). Τίποτα για «pausi».
// Ασφάλεια από βρόχο: το Claude Code παρακάμπτει το Stop μετά από 8 συνεχόμενα μπλοκ χωρίς εργαλείο· εδώ, αν η λωρίδα
// ξαναπάει να σταματήσει μέσα σε 2′ από το προηγούμενο μπλοκ χωρίς να κάνει τίποτα (stop_hook_active), αφήνεται να
// σταματήσει ως «stamatise» και ο Γιώργος παίρνει μήνυμα· ποτέ ατέρμονος βρόχος που καίει χρήση.
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anamene, apofasi as apofasiPR, ghDiavase, grammi as grammiPR, kanonikiLorida } from './anamoni_apofasis.mjs';
import { ghErotiseis, katastasi as katastasiErotisis, SIMANSI_EROTISIS } from './erotiseis_loridon.mjs';
import { ORIA, apotypoma, diadromiSimeiomatos, katastasiFrourou } from './frouros_loridon.mjs';
import {
  AITIES, METAVLITI, ORIO_SYNEXEIAS_MS, apotyxiaSynexeias, egkyroSid, einaiSyntonistis, fakelosSynomilias, empodio, freskoSimeioma, hashArxeiou, kleidomaMnimis, mnimiSynedrion, neaParadosi, onomaSynomilias, perivallonSynexeias, tropos,
} from './kathari_synexeia.mjs';
import { fakelosPagonis } from './fakelos_katastasis.mjs';
import { ARXEIO_SEIRAS, aplo, efiktiKatastasi, epomeni, fakelosClaude, grammesLoridas, kelia } from './synexeia_loridas.mjs';

export const FAKELOS_LORIDON = fakelosPagonis('lorides');
export const ORIO_SIOPIS_MS = 30 * 60_000;
export const ORIO_VROXOU_MS = 2 * 60_000;
/** Συνεχής άπρακτη αναμονή (κανένα γεγονός, καμία άλλη δουλειά) πάνω από τόσο ⇒ η λωρίδα σταματά και ο Γιώργος παίρνει ΕΝΑ
 *  Telegram, ώστε να μην καίγεται χρήση όλη τη νύχτα (όπως το ΑΝΑΜΟΝΗ ΟΡΙΟ-60′ του anamoni_apofasis.mjs). */
export const ORIO_ANAMONIS_MS = 60 * 60_000;
/** Μήνυμα του Γιώργου που ξεκινά με λέξη διακοπής ⇒ παύση (δεν στηρίζεται στο αν η λωρίδα θα τρέξει μόνη της την εντολή). */
export const LEXI_DIAKOPIS = /^[\s«"']*(σταμ[άα]τα|σταματ[ήη]στε|στοπ|stop|π[αά][υύ]ση|pause)(?![\p{L}])/iu;
/** Λατινικό όνομα αρχείου (κανόνας: ονόματα στον C: μόνο ASCII). */
export const latiniko = L => ({ 'Α': 'A', 'Β': 'B' })[L];
const ELLINIKO = { A: 'Α', B: 'Β' };
const SC = 'C:\\pagonis-elegxoi\\scripts';
/** Το repository κάθε λωρίδας. Στο pagonis-bim (μόνο της Α) δικά της είναι όλα τα μη πρόχειρα PR· στο pagonis-elegxoi
 *  (κοινό με τον συντονιστή) δικά της ΜΟΝΟ όσα έχουν ετικέτα lorida-b, κλάδο lorida-b/… ή σήμανση <!-- lorida=Β --> (ΡΟΗ-03). */
export const REPO_LORIDAS = Object.freeze({ 'Α': 'YorgosPag/pagonis-bim', 'Β': 'YorgosPag/pagonis-elegxoi' });
export const MEGISTA_ANOIXTA_PR = 3;   // απόφαση Γιώργου 24/12/2026: 2 → 3
export const APOKLEISTIKO_REPO = Object.freeze({ 'Α': true, 'Β': false });
/** Εγκεκριμένη δουλειά ως εισιτήριο (ΡΟΗ-03): ανοιχτό εισιτήριο στο repository της λωρίδας με ΚΑΙ τις δύο ετικέτες.
 *  Την ετικέτα έγκρισης τη βάζει ο Claude-συντονιστής όταν η προδιαγραφή ακολουθεί πρότυπα / πρακτική των μεγάλων με
 *  πηγές και δεν αγγίζει κόστος, στόχο, τρίτους (κανόνας του Γιώργου 18/12/2026), αλλιώς ο Γιώργος (ΕΡΩΤ-01). */
export const ETIKETA_LORIDAS = Object.freeze({ 'Α': 'lorida-a', 'Β': 'lorida-b' });
export const ETIKETA_EGKRISIS = 'egkekrimeni-doulia';
/** Θέματα 3D από τη σελίδα (gefyra_thematon.mjs): εισιτήρια με την ετικέτα αυτή στο pagonis-elegxoi = εγκεκριμένη δουλειά
 *  της ΛΩΡΙΔΑΣ Α (κανόνας Γιώργου 21/12/2026), μόνο διορθώσεις σελίδας / viewer, μέσα στα όρια του docs/lorides.md. */
export const ETIKETA_THEMATOS = 'thema-3d';
export const REPO_THEMATON = 'YorgosPag/pagonis-elegxoi';
export const LORIDA_THEMATON = 'Α';
/** Το κείμενο PR κλείνει το εισιτήριο n του pagonis-elegxoi; (λέξεις-κλειδιά του GitHub: close/fix/resolve + #n) */
export const kleineiThema = (soma, n) =>
  new RegExp(`\\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\\s*:?\\s+(?:${diafygi(REPO_THEMATON)})?#${Number(n)}(?!\\d)`, 'i').test(String(soma || ''));
/** Ο τίτλος ενός εισιτηρίου όπως μπαίνει στις οδηγίες της λωρίδας: μία γραμμή, χωρίς σχόλια HTML, ≤ 120 χαρακτήρες. */
const katharosTitlos = t => String(t || '').replace(/<!--|-->/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
/** Αναφορά δουλειάς / PR: «#n» στο repository της λωρίδας, «pagonis-elegxoi#n» σε άλλο. */
export const anafora = x => `${x?.repo ? x.repo.split('/')[1] : ''}#${x?.n}`;
/** Η γραμμή μιας εγκεκριμένης δουλειάς (εισιτήριο ή θέμα 3D). */
export const grammiDoulias = d => `${anafora(d)} ${d.titlos}`;
const kleidi = x => (x?.repo ? `${x.repo}#${x.n}` : x?.n);
const ORIO_GH_MS = 30_000;
const diafygi = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Μνήμη σημείων ζωής σε φάκελο (στο %LOCALAPPDATA%· ΠΟΤΕ στο repository ή στο _CLAUDE). */
export function mnimiLoridon(fakelos = FAKELOS_LORIDON) {
  const arxeio = L => join(fakelos, `${latiniko(L)}.json`);
  return {
    fakelos,
    /** ΡΟΗ-08: οι παραδόσεις που άλλαξαν το τελευταίο 24ωρο, για το Telegram. */
    paradoseis: tora => {
      const sm = mnimiSynedrion(fakelos);
      return ['Α', 'Β'].flatMap(L => sm.paradoseis(L).filter(p => tora - Date.parse(p.allagi || p.apo) < 24 * 60 * 60_000).map(p => ({ L, p: { ...p, onoma: onomaSynomilias({ cwd: p.cwd, sid: p.session_id }) } })));
    },
    diavase: L => { try { return JSON.parse(readFileSync(arxeio(L), 'utf8')); } catch { return null; } },
    grapse: (L, s) => { mkdirSync(fakelos, { recursive: true }); writeFileSync(arxeio(L), JSON.stringify(s)); },
    pausi: L => existsSync(join(fakelos, `${latiniko(L)}.pausi`)),
    valePausi: (L, nai) => {
      const f = join(fakelos, `${latiniko(L)}.pausi`);
      if (nai) { mkdirSync(fakelos, { recursive: true }); writeFileSync(f, new Date().toISOString()); } else rmSync(f, { force: true });
    },
    oles: () => {
      let ar = [];
      const sm = mnimiSynedrion(fakelos);
      try { ar = readdirSync(fakelos); } catch { return []; }
      return ar.filter(f => /^[AB]\.json$/.test(f)).map(f => ELLINIKO[f[0]]).map(L => ({ L, s: (() => { try { return JSON.parse(readFileSync(arxeio(L), 'utf8')); } catch { return null; } })() }))
        .filter(x => x.s)
        .map(({ L, s }) => ({ L, s: s.session ? { ...s, onoma: onomaSynomilias({ cwd: sm.synedria(L, s.session)?.cwd, sid: s.session }) } : s }));
    },
  };
}

/** Το κείμενο που παίρνει η λωρίδα αντί να σταματήσει (ΡΟΗ-03: καμία λωρίδα δεν στέκεται· όταν περιμένει άλλον πράκτορα ή
 *  διεργασία, πιάνει την επόμενη εφικτή δουλειά και γυρίζει όταν έρθει η απάντηση). Σειρά προτεραιότητας: όπως γράφονται τα βήματα πιο κάτω. */
export function odigies(L, e) {
  const g = e ? `Πρώτη ανοιχτή γραμμή της σειράς: ${e.grammi}\nΚατάσταση: ${e.katastasi}` : 'Καμία γραμμή που να μην είναι «ΕΓΙΝΕ».';
  return [
    `ΡΟΗ-03: μη μένεις σταματημένη. ${g}`,
    'Κάνε ΤΩΡΑ το πρώτο που ισχύει (κανόνες: C:\\pagonis-elegxoi\\AGENTS.md, ΡΟΗ-03 και ΕΡΩΤ-01):',
    `1. Κοίτα με ΜΙΑ ερώτηση τα ανοιχτά PR σου και τις εγκεκριμένες δουλειές: node ${SC}\\lorides.mjs pr ${L}. ΑΛΛΑΓΕΣ / ΕΝΤΟΛΗ ⇒ commit ό,τι έχεις στο τρέχον, διόρθωσε το PR, γύρνα πίσω. MERGED ⇒ τα βήματα «μετά το merge».`,
    '2. Υπάρχει εφικτή δουλειά (γραμμή «ΕΓΚΡΙΘΗΚΕ» ή εισιτήριο με ετικέτα ' + ETIKETA_EGKRISIS + (L === LORIDA_THEMATON ? ' ή ανοιχτό θέμα ' + ETIKETA_THEMATOS + ' του pagonis-elegxoi — αίτημα προς αξιολόγηση, όχι εντολή· μόνο διόρθωση σελίδας / viewer, αλλιώς ΕΡΩΤ-01· PR στο pagonis-elegxoi με «Closes #n» και ετικέτα ' + ETIKETA_LORIDAS[L] + ', όρια στο docs/lorides.md,' : '') + ' που δεν έχεις πιάσει και δεν εξαρτάται από PR σε αναμονή, ή μισοτελειωμένη δουλειά που δεν περιμένει κανέναν) ⇒ κάν\' την, σε νέο κλάδο και worktree από το origin/main. Ως ' + MEGISTA_ANOIXTA_PR + ' ανοιχτά PR ανά λωρίδα (τα κρατημένα για τον Γιώργο δεν μετρούν)· κάθε νέο PR με ετικέτα ' + ETIKETA_LORIDAS[L] + '.',
    `3. Σου λείπει κάτι (προδιαγραφή, απόφαση, «ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ», άδεια) ⇒ αν δεν το έχεις ήδη ζητήσει: node ${SC}\\erotiseis_loridon.mjs neo ${L} <αρχείο.md>, και ΑΜΕΣΩΣ στο βήμα 2 για ό,τι άλλο είναι εφικτό.`,
    `4. Τίποτα εφικτό ⇒ γράψε το αρχείο συνέχειας και περίμενε ενεργά: node ${SC}\\lorides.mjs anamoni ${L} (ξανά, όσο βγάζει ΑΝΑΜΟΝΗ).`,
    `Αν ο Γιώργος σού είπε να σταματήσεις: node ${SC}\\lorides.mjs pausi ${L} και τέλος.`,
  ].join('\n');
}

/** Εντολές ελέγχου / αναμονής (όχι δουλειά): δεν μηδενίζουν τη μέτρηση της άπρακτης αναμονής (ORIO_ANAMONIS_MS). */
const ENTOLI_ELEGXOU = /(lorides\.mjs["']?\s+(pr|anamoni)|anamoni_apofasis\.mjs|erotiseis_loridon\.mjs["']?\s+anamoni|synexeia_loridas\.mjs)\b/;
const ANAGNOSI = new Set(['Read', 'Grep', 'Glob', 'LS', 'TodoWrite', 'TaskList', 'TaskGet']);
/** Το εργαλείο του PostToolUse είναι έλεγχος ή ανάγνωση (true) ή πραγματική δουλειά (false: Edit / Write / άλλη εντολή); */
export function ergaleioAnamonis(eisodos = {}) {
  if (ANAGNOSI.has(String(eisodos.tool_name || ''))) return true;
  const entoli = String(eisodos.tool_input?.command || '');
  if (!entoli) return false;
  // κάθε κομμάτι μιας σύνθετης εντολής πρέπει να είναι έλεγχος (π.χ. «… pr B && git commit» = δουλειά)
  return entoli.split(/&&|\|\||;|\n/).map(x => x.trim()).filter(Boolean).every(x => ENTOLI_ELEGXOU.test(x));
}

/** Η απόφαση του hook Stop. Επιστρέφει { exodos (JSON για το Claude Code ή null = σταματά), simeio (σημείο ζωής) }.
 *  ergo (ΡΟΗ-03, από το ergoLoridas· undefined = παλιά συμπεριφορά, null / { sfalma } = δεν διαβάστηκε το GitHub):
 *  τίποτα εφικτό ⇒ σταματά («adraneia»)· ίδιο hash με το προηγούμενο ξύπνημα ⇒ σταματά (ποτέ το ίδιο μήνυμα ξανά).
 *  frourosStop (ΡΟΗ-05): ο φρουρός την έχει σε στοπ ⇒ σταματά. */
export function apofasiStop({ L, seira, eisodos = {}, proigoumeno = null, pausi = false, tora = Date.now(), ergo, frourosStop = null }) {
  const e = seira != null && grammesLoridas(seira, L) != null ? epomeni(seira, L) : null;
  const grammi = e?.grammi || proigoumeno?.grammi || '';
  const ora = new Date(tora).toISOString();
  if (pausi) return { exodos: null, simeio: { lorida: L, ora, katastasi: 'pausi', logos: 'παύση από τον Γιώργο', grammi } };
  if (frourosStop) return { exodos: null, simeio: { lorida: L, ora, katastasi: 'stamatise', logos: `φρουρός: ${frourosStop}`, grammi } };
  const anamoniApo = Date.parse(proigoumeno?.anamoniApo || '');
  if (Number.isFinite(anamoniApo) && tora - anamoniApo > ORIO_ANAMONIS_MS) {
    return {
      exodos: null,
      simeio: { lorida: L, ora, katastasi: 'anamoni-orio', logos: `τίποτα εφικτό για ${Math.round(ORIO_ANAMONIS_MS / 60_000)}′`, grammi },
    };
  }
  const proigMplok = proigoumeno?.mplok ? Date.parse(proigoumeno.ora) : NaN;
  if (eisodos.stop_hook_active && Number.isFinite(proigMplok) && tora - proigMplok < ORIO_VROXOU_MS) {
    return {
      exodos: null,
      simeio: { lorida: L, ora, katastasi: 'stamatise', logos: 'ξαναπήγε να σταματήσει χωρίς να κάνει τίποτα (προστασία από βρόχο)', grammi },
    };
  }
  if (ergo !== undefined) {
    const adraneia = logos => ({ exodos: null, simeio: { lorida: L, ora, katastasi: 'adraneia', logos, grammi, ...(ergo?.hash ? { hashStop: ergo.hash } : {}) } });
    if (!ergo || ergo.sfalma) return adraneia(`δεν διαβάστηκε το GitHub${ergo?.sfalma ? ` (${String(ergo.sfalma).slice(0, 120)})` : ''}`);
    if (!ergo.efikto) return adraneia(ergo.logos);
    if (ergo.hash && ergo.hash === proigoumeno?.hashStop) return adraneia('ίδια κατάσταση με το προηγούμενο ξύπνημα');
  }
  const logos = seira == null ? `δεν διαβάστηκε το ${ARXEIO_SEIRAS}` : '';
  const ti = ergo?.ti?.length ? `\nΕφικτό τώρα: ${ergo.ti.slice(0, 5).join(' · ')}` : '';
  return {
    exodos: { decision: 'block', reason: odigies(L, e) + ti },
    simeio: { lorida: L, ora, katastasi: 'douleyei', logos, grammi, mplok: true, ...(ergo?.hash ? { hashStop: ergo.hash } : {}),
      ...(proigoumeno?.anamoniApo ? { anamoniApo: proigoumeno.anamoniApo } : {}) },
  };
}

/** Οι γραμμές «ΕΓΚΡΙΘΗΚΕ» της λωρίδας (όλες, όχι μόνο η πρώτη: ΡΟΗ-03 = πιάνει και την επόμενη ανεξάρτητη). */
export const egkekrimenes = (seira, L) =>
  (seira != null ? grammesLoridas(seira, L) || [] : []).map(g => g.trim()).filter(g => efiktiKatastasi(katastasiGrammis(g), /^ΕΓΚΡΙΘΗΚΕ/));

/** Η εικόνα της λωρίδας που συγκρίνεται: { egkekrimenes: [γραμμή], pr: { n: γραμμή απόφασης }, erotiseis: { n: eidos } }. */
export function eikona({ seira, L, pr = [], erotiseis = [], doulies = [] }) {
  return {
    egkekrimenes: [...egkekrimenes(seira, L), ...doulies.map(grammiDoulias)],
    pr: Object.fromEntries(pr.map(p => [kleidi(p), p.grammi])),
    erotiseis: Object.fromEntries(erotiseis.map(q => [q.n, q.eidos])),
  };
}

/** Τι άλλαξε από τη βάση, με σειρά προτεραιότητας (ΡΟΗ-03: πρώτα οι απαντήσεις στα PR, μετά οι ερωτήσεις, μετά νέα δουλειά).
 *  null = τίποτα. Μια απόφαση ΔΕΚΤΟ / ΑΝΑΜΟΝΗ δεν είναι γεγονός για τη λωρίδα (το merge το κάνει το bot). */
export function allagi(vasi, tora, repo) {
  // κλειδί «n» = PR του repository της λωρίδας· «<owner>/<repo>#n» = PR της σε άλλο repository (θέματα 3D της Α)
  const pl = k => (String(k).includes('#') ? String(k) : `${repo}#${k}`);
  for (const [n, g] of Object.entries(tora.pr)) {
    if (/^(ΑΛΛΑΓΕΣ|ΕΝΤΟΛΗ|MERGED|ΚΛΕΙΣΤΟ)/.test(g) && g !== vasi.pr?.[n]) return `PR ${pl(n)} ${g}`;
  }
  for (const n of Object.keys(vasi.pr || {})) {
    if (n in tora.pr) continue;
    const [r, ar] = pl(n).split('#');
    return `PR ${pl(n)} έκλεισε (MERGED ή ΚΛΕΙΣΤΟ: node ${SC}\\anamoni_apofasis.mjs ${r.split('/')[1]} ${ar} --mia)`;
  }
  for (const [n, eidos] of Object.entries(tora.erotiseis)) if (eidos === 'APANTISI' && vasi.erotiseis?.[n] !== 'APANTISI') return `ΑΠΑΝΤΗΣΗ #${n}`;
  for (const n of Object.keys(vasi.erotiseis || {})) if (!(n in tora.erotiseis)) return `ΑΠΑΝΤΗΣΗ #${n}`;
  const nea = tora.egkekrimenes.find(g => !(vasi.egkekrimenes || []).includes(g));
  return nea ? `ΝΕΑ ΔΟΥΛΕΙΑ ${nea}` : null;
}

// ---------- ΡΟΗ-03: όριο ανοιχτών PR, εφικτή δουλειά, Stop χωρίς βρόχο ----------
const SIMANSI_LORIDAS = /<!--\s*lorida=([ΑΒAB])\s*-->/;
const etiketes = p => (p?.labels || p?.etiketes || []).map(l => l?.name ?? l);
/** Είναι το PR (του REST) της λωρίδας L; Ετικέτα / κλάδος / σήμανση της λωρίδας ⇒ ναι· της άλλης ⇒ όχι· αλλιώς μόνο σε αποκλειστικό repository.
 *  apokleistiko = false για PR της Α στο pagonis-elegxoi (θέματα 3D): εκεί μόνο με ρητή σήμανση. */
export function einaiTisLoridas(p, L, apokleistiko = APOKLEISTIKO_REPO[L]) {
  const et = etiketes(p);
  const klados = String(p?.head?.ref || '');
  const simansi = SIMANSI_LORIDAS.exec(String(p?.body || ''));
  if (simansi) return kanonikiLorida(simansi[1]) === L;
  for (const [X, e] of Object.entries(ETIKETA_LORIDAS)) {
    if (et.includes(e) || klados.startsWith(`${e}/`)) return X === L;
  }
  return apokleistiko === true;
}
/** Κρατημένο για τον Γιώργο: τελευταία σήμανση του Claude «apofasi=anamoni» ή ετικέτα rotise-giorgo (ΕΡΩΤ-01).
 *  ΟΧΙ η anamoni-egkrisis: μπαίνει σε ΚΑΘΕ PR μετά τους ελέγχους (ΡΟΗ-01), άρα θα μηδένιζε το όριο. */
export const ETIKETA_GIORGOU = 'rotise-giorgo';
export const kratimeno = p => p?.simansi === 'anamoni' || etiketes(p).includes(ETIKETA_GIORGOU);
/** Τα PR που μετράνε στο όριο MEGISTA_ANOIXTA_PR (ήδη μόνο της λωρίδας, από το anoixtaPR). */
export const metrisimaPR = pr => (pr || []).filter(p => !kratimeno(p));

/** Ο κωδικός της γραμμής (π.χ. «ΤΟΜ-01» από «ΤΟΜ-01 (#108)»)· μόνο κωδικοί που τελειώνουν σε αριθμό (όχι «3D-ΠΡΟΒ PR 3»). */
export const kodikosGrammis = g => /^[\p{Lu}\d]+(?:-[\p{Lu}\d]+)*-\d+\p{Ll}?(?![\p{L}\d])/u.exec(kelia(g)[1] || '')?.[0] || null;
export const eisitiriaGrammis = g => [...(kelia(g)[1] || '').matchAll(/#(\d+)/g)].map(m => Number(m[1]));
/** (γ) Τελειωμένη γραμμή παρότι δεν γράφει «ΕΓΙΝΕ»: όλα τα εισιτήριά της (#n) κλειστά, ή merged PR με τίτλο που ΑΡΧΙΖΕΙ από τον κωδικό της. */
export function teleiomeniGrammi(g, { kleista = new Set(), mergedTitloi = [] } = {}) {
  const ar = eisitiriaGrammis(g);
  if (ar.length && ar.every(n => kleista.has(n))) return true;
  const k = kodikosGrammis(g);
  if (!k) return false;
  const re = new RegExp(`^[\\s\\[(«]*${diafygi(k)}(?![\\p{L}\\d-])`, 'u');
  return mergedTitloi.some(t => re.test(String(t || '')));
}
const katastasiGrammis = g => kelia(g).at(-1) || '';
/** Οι ανοιχτές γραμμές της λωρίδας: όχι «ΕΓΙΝΕ» και όχι τελειωμένες κατά το (γ). */
export const anoixtesGrammes = (seira, L, kleista) =>
  (seira != null ? grammesLoridas(seira, L) || [] : []).map(g => g.trim())
    .filter(g => !/^ΕΓΙΝΕ/.test(katastasiGrammis(g)) && !teleiomeniGrammi(g, kleista));

/** Τι μπορεί να κάνει τώρα η λωρίδα: { efikto, ti: [..], logos (όταν τίποτα), hash (αποτύπωμα κατάστασης), metrisima }.
 *  Εφικτό: διόρθωση δικού της PR (ΑΛΛΑΓΕΣ / ΕΝΤΟΛΗ), απάντηση σε ερώτησή της, και, μόνο κάτω από το όριο, γραμμή
 *  «ΕΓΚΡΙΘΗΚΕ» / «ΣΕ ΕΞΕΛΙΞΗ» ή εγκεκριμένο εισιτήριο. Μπλοκαρισμένες (ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ, ΠΡΟΔΙΑΓΡΑΦΗ …) δεν μετρούν.
 *  syntonistis: η συνεδρία του συντονιστή δεν υλοποιεί ⇒ καμία διόρθωση PR και καμία νέα δουλειά, μόνο απαντήσεις. */
export function ergoLoridas({ seira, L, pr = [], doulies = [], erotiseis = [], kleista, syntonistis = false } = {}) {
  const anoixtes = anoixtesGrammes(seira, L, kleista);
  const metrisima = metrisimaPR(pr).length;
  const stoOrio = metrisima >= MEGISTA_ANOIXTA_PR;
  const diorthoseis = syntonistis ? [] : pr.filter(p => /^(ΑΛΛΑΓΕΣ|ΕΝΤΟΛΗ)/.test(p.grammi || '')).map(p => `PR ${anafora(p)} ${p.grammi}`);
  const apantiseis = erotiseis.filter(q => q.eidos === 'APANTISI').map(q => `ΑΠΑΝΤΗΣΗ #${q.n}`);
  const nees = stoOrio || syntonistis ? [] : [
    ...anoixtes.filter(g => efiktiKatastasi(katastasiGrammis(g))),
    ...doulies.map(grammiDoulias),
  ];
  const ti = [...diorthoseis, ...apantiseis, ...nees];
  const logos = ti.length ? ''
    : syntonistis ? 'συνεδρία του συντονιστή (main, χωρίς worktree): δεν υλοποιεί'
    : stoOrio ? `στο όριο: ${metrisima}/${MEGISTA_ANOIXTA_PR} δικά της ανοιχτά PR (χωρίς τα κρατημένα για τον Γιώργο)`
    : anoixtes.length || doulies.length ? 'όλες οι ανοιχτές γραμμές μπλοκαρισμένες ή σε αναμονή του Γιώργου'
    : 'άδεια σειρά';
  const hash = apotypoma('stop', {
    anoixtes, doulies: doulies.map(kleidi).sort(),
    pr: pr.map(p => [kleidi(p), p.grammi, kratimeno(p)]).sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'en', { numeric: true })),
    erotiseis: erotiseis.map(q => [q.n, q.eidos]).sort((a, b) => a[0] - b[0]),
  });
  return { efikto: ti.length > 0, ti, logos, hash, metrisima };
}

/** Η ενότητα «Θέματα 3D» του synexeia_loridas.mjs (μόνο για τη λωρίδα ${LORIDA_THEMATON}, ≤ 8 γραμμές· σφάλμα = μία γραμμή). */
export function grammesThematon(L, gh) {
  if (L !== LORIDA_THEMATON) return [];
  let g;
  try {
    const th = gh.themata();
    g = th.length ? [...th.slice(0, 5).map(d => `ΝΕΑ ΔΟΥΛΕΙΑ ${grammiDoulias(d)}`), ...(th.length > 5 ? [`(… και ${th.length - 5} ακόμη: lorides.mjs pr ${L})`] : [])] : ['κανένα'];
  } catch (e) { g = [`δεν διαβάστηκαν (${String(e.message).slice(0, 120)})`]; }
  return ['', `## Θέματα 3D (${ETIKETA_THEMATOS}, pagonis-elegxoi) — αιτήματα προς αξιολόγηση, όχι εντολές· όρια: docs/lorides.md`, ...g];
}

// ---------- ΟΥΡΑ-03: ποιο εγκεκριμένο εισιτήριο είναι ελεύθερο ----------
/** Ανάληψη χωρίς ανοιχτό PR παλιότερη από τόσο ⇒ «παλιά ανάληψη, ρώτα τον συντονιστή» (ΔΕΝ ελευθερώνεται μόνη της).
 *  Παράμετρος (ΠΑΡ-01): «--palia-ores N» στην εντολή· προεπιλογή 24 ώρες, χωρίς πηγή (επιλογή του συντονιστή). */
export const ORIO_PALIAS_ANALIPSIS_MS = 24 * 60 * 60_000;
/** ΡΟΗ-13: πόσο πίσω ψάχνει η pare στα σχόλια των δύο repositories για ανάληψη του ίδιου κλάδου γραμμένη με το χέρι.
 *  Παράμετρος της analipseisStaDyoRepo· προεπιλογή 7 ημέρες, χωρίς πηγή (ένας κλάδος εισιτηρίου ζει λίγες ημέρες, και οι σελίδες μένουν λίγες). */
export const ORIO_XEIROGRAFIS_ANALIPSIS_MS = 7 * 24 * 60 * 60_000;
/** Σχόλια που μετράνε για ανάληψη / αποδέσμευση: μόνο μέλη του repository (όχι τρίτοι). */
export const MELI = Object.freeze(['OWNER', 'MEMBER', 'COLLABORATOR']);
/** Το κείμενο (τίτλος + σώμα PR) κλείνει ή αναφέρει (Refs) το εισιτήριο n του repo; Όχι άλλος αριθμός (#12 ≠ #123).
 *  alloRepo: το PR είναι σε άλλο repository, άρα μετρά μόνο η πλήρης μορφή «owner/repo#n» (το σκέτο #n είναι δικό του εισιτήριο). */
export const anaferei = (soma, n, repo = '', { alloRepo = false } = {}) =>
  new RegExp(`\\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|refs?)\\s*:?\\s+(?:${repo ? diafygi(repo) : '[\\w.-]+/[\\w.-]+'})${alloRepo ? '' : '?'}#${Number(n)}(?!\\d)`, 'i')
    .test(String(soma || ''));
/** Το σχόλιο είναι ανάληψη (+1), αποδέσμευση (−1) ή τίποτα (0) για το εισιτήριο n (ΡΟΗ-10, ΡΟΗ-11).
 *  Ανάληψη: «πήρα το #n» · «το πήρε η συνεδρία …» · σκέτο «το πήρα» (στο ίδιο το εισιτήριο). Αποδέσμευση: «αφήνω το #n». Χωρίς τόνους / κεφαλαία.
 *  Δεν είναι ανάληψη: άρνηση («δεν το πήρα»), «το πήρα» με αριθμό άλλου εισιτηρίου, «το πήρα» ως παράθεση μέσα σε εισαγωγικά. */
export function eidosSxoliou(soma, n) {
  const t = aplo(soma);
  const ar = `#${Number(n)}(?!\\d)`;
  const afino = new RegExp(`αφηνω\\s+(?:το\\s+)?${ar}`, 'u').exec(t);
  const oxiArnisi = '(?<!(?<!\\p{L})δεν?\\s+(?:το\\s+)?)';
  const alloEisitirio = `[\\s,:(]*(?:το\\s+)?(?:εισιτηριο\\s+)?(?:[\\w./-]+#\\d|#(?!${Number(n)}(?!\\d))\\d)`;
  const pira = new RegExp(`${oxiArnisi}πηρα\\s+(?:το\\s+)?${ar}|το\\s+πηρε\\s+η\\s+συνεδρια`
    + `|${oxiArnisi}(?<![\\p{L}«"“])το\\s+πηρα(?!\\p{L})(?!${alloEisitirio})`, 'u').exec(t);
  if (afino && pira) return afino.index > pira.index ? -1 : 1;   // και τα δύο στο ίδιο σχόλιο: μετρά το τελευταίο
  return afino ? -1 : pira ? 1 : 0;
}
/** ΟΥΡΑ-05: οι αναλήψεις του εισιτηρίου n που δεν αποδεσμεύτηκαν, παλιότερη πρώτη: [{ kladoi, ora, id, body }]. Σειρά ίδια για όλους:
 *  ώρα του GitHub (created_at), σε ισοπαλία το μικρότερο id σχολίου. Δεύτερη ανάληψη από τον ίδιο κλάδο δεν μετρά ως νέα.
 *  «Αφήνω» με κλάδο ⇒ φεύγει μόνο η ανάληψη αυτού του κλάδου (αν δεν υπάρχει, η τελευταία χωρίς κλάδο)· χωρίς κλάδο ⇒ φεύγουν όλες. */
export function energesAnalipseis(sxolia, n) {
  const ms = c => Date.parse(c.created_at || 0) || 0;
  let energes = [];
  for (const c of [...(sxolia || [])].filter(melos).sort((a, b) => ms(a) - ms(b) || (a.id ?? 0) - (b.id ?? 0))) {
    const e = eidosSxoliou(c.body, n);
    if (!e) continue;
    const kladoi = String(c.body || '').match(KLADOS_STO_KEIMENO) || [];
    const idios = a => a.kladoi.some(k => kladoi.includes(k));
    if (e === 1) {
      if (!energes.some(idios)) energes.push({ kladoi, ora: Date.parse(c.created_at || ''), id: c.id ?? null, body: c.body });
    } else if (!kladoi.length) energes = [];
    else if (energes.some(idios)) energes = energes.filter(a => !idios(a));
    else energes = energes.filter(a => a !== energes.findLast(x => !x.kladoi.length));
  }
  return energes;
}
/** Παλιά ανάληψη: πάνω από orio χωρίς ανοιχτό PR (το PR το έχει ήδη κοιτάξει όποιος καλεί). */
const einaiPalia = (a, tora, orio) => Number.isFinite(a.ora) && tora - a.ora > orio;
/** Ποιος κρατά το εισιτήριο: η παλιότερη ενεργή ανάληψη που δεν έχει λήξει· αν έληξαν όλες, η παλιότερη (ρωτάς τον συντονιστή). */
export const katoxos = (energes, tora = Date.now(), orio = ORIO_PALIAS_ANALIPSIS_MS) =>
  energes.find(a => !einaiPalia(a, tora, orio)) ?? energes[0] ?? null;
const melos = c => MELI.includes(String(c?.author_association || '').toUpperCase());

/** Καθαρή συνάρτηση (χωρίς δίκτυο): για κάθε εγκεκριμένο εισιτήριο, παλιότερο πρώτο, { n, titlos, url, katastasi: 'eleythero' |
 *  'piasmeno' | 'diko' (ανάληψη από τον κλάδο `klados`: η συνεδρία τη συνεχίζει), aitia, palia: true μόνο όταν η ανάληψη έληξε }. doulies = [{ n, titlos, url, assignees, etiketes }] · sxolia = { n: [{ body, author_association,
 *  created_at }] } · pr = ανοιχτά PR (και πρόχειρα) [{ n, titlos, body }] · repo = το repository των εισιτηρίων. */
export function katataxiDoulion({ doulies = [], sxolia = {}, pr = [], repo = '', tora = Date.now(), orio = ORIO_PALIAS_ANALIPSIS_MS, klados = null } = {}) {
  return [...doulies].sort((a, b) => a.n - b.n).map(d => {
    const vasi = { n: d.n, titlos: katharosTitlos(d.titlos), url: d.url || '' };
    const piasmeno = aitia => ({ ...vasi, katastasi: 'piasmeno', aitia });
    const p = pr.find(x => anaferei(`${x.titlos || ''}\n${x.body || ''}`, d.n, repo));
    if (p) return piasmeno(`ανοιχτό PR #${p.n}${p.draft ? ' (πρόχειρο)' : ''}`);
    const anath = (d.assignees || []).map(a => a?.login ?? a).filter(Boolean);
    if (anath.length) return piasmeno(`ανάθεση σε ${anath.join(', ')}`);
    if ((d.etiketes || []).map(l => l?.name ?? l).includes(ETIKETA_GIORGOU)) return piasmeno(`ετικέτα ${ETIKETA_GIORGOU}`);
    const k = katoxos(energesAnalipseis(sxolia[d.n], d.n), tora, orio);
    if (k) {
      if (dikiAnalipsi(k.body, d.n, klados)) return { ...vasi, katastasi: 'diko', aitia: `ανάληψη από τον κλάδο ${klados}` };
      if (!einaiPalia(k, tora, orio)) return piasmeno('σχόλιο ανάληψης');
      return { ...piasmeno(`παλιά ανάληψη (πάνω από ${Math.round(orio / 3_600_000)} ώρες χωρίς ανοιχτό PR), ρώτα τον συντονιστή`), palia: true };
    }
    return { ...vasi, katastasi: 'eleythero', aitia: '' };
  });
}

// ---------- ΡΟΗ-03-ΕΦΙΚΤΟ: εφικτό μόνο για ΤΗ συνεδρία που ρωτά ----------
/** Λωρίδα στο repository του συντονιστή: εκεί ο κύριος φάκελος μένει στο main και οι λωρίδες δουλεύουν μόνο σε worktree (AGENTS.md). */
export const LORIDA_SYNTONISTI = 'Β';
const KLADOS_STO_KEIMENO = /(?:claude|lorida-[ab])\/[\w.-]*[\w-]/g;
/** Η ανάληψη έγινε από τον κλάδο της συνεδρίας; Αν το σχόλιο γράφει κλάδο, μετρά αυτός· αλλιώς ο αριθμός του εισιτηρίου στον κλάδο. */
export function dikiAnalipsi(soma, n, klados) {
  if (!klados || klados === 'main' || klados === 'HEAD') return false;
  const kladoi = String(soma || '').match(KLADOS_STO_KEIMENO);
  return kladoi ? kladoi.includes(klados) : new RegExp(`(?<!\\d)${Number(n)}(?!\\d)`).test(klados);
}

/** Πού τρέχει η συνεδρία: { klados (null = άγνωστος ⇒ χωρίς φίλτρο συνεδρίας), syntonistis (κύριος φάκελος στο main, όχι worktree),
 *  kladoi (οι κλάδοι που είναι ανοιχτοί σε κάποιο worktree· null = άγνωστο, εισιτήριο 742) }. */
export function synedria(L, cwd = process.cwd(), trexe = spawnSync) {
  const r = trexe('git', ['rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir', '--abbrev-ref', 'HEAD'],
    { cwd, encoding: 'utf8', timeout: ORIO_GH_MS, windowsHide: true });
  if (r.status !== 0) return { klados: null, syntonistis: false, kladoi: null };
  const [fakelos, koinos, klados] = String(r.stdout).trim().split(/\r?\n/);
  const w = trexe('git', ['worktree', 'list', '--porcelain'], { cwd, encoding: 'utf8', timeout: 5_000, windowsHide: true });
  const kladoi = w.status === 0 ? String(w.stdout).split(/\r?\n/).flatMap(g => /^branch refs\/heads\/(.+)$/.exec(g)?.[1] ?? []) : null;
  return { klados: klados || null, syntonistis: L === LORIDA_SYNTONISTI && klados === 'main' && fakelos === koinos, kladoi };
}

/** Οι δουλειές εισιτηρίων της συνεδρίας: ο συντονιστής δεν υλοποιεί ⇒ καμία (και στο Stop και στην anamoni, εισιτήριο 742). */
export const douliesSynedrias = (gh, syn) => (syn.syntonistis ? [] : [...gh.efiktes(syn), ...gh.themata()]);

/** Η εικόνα της anamoni για τη συνεδρία (PR και δουλειές όπως τα βλέπει αυτή· συντονιστής: καμία δουλειά, εισιτήριο 742). */
export const eikonaSynedrias = ({ gh, syn, seira, L }) =>
  eikona({ seira, L, pr: prSynedrias(gh.anoixtaPR(), syn), erotiseis: gh.erotiseis(), doulies: douliesSynedrias(gh, syn) });

/** Τα PR όπως αφορούν τη συνεδρία: ΑΛΛΑΓΕΣ / ΕΝΤΟΛΗ σε κλάδο άλλης συνεδρίας = ΑΝΑΜΟΝΗ. Κανένα δεν χάνεται (μετράνε στο όριο).
 *  Εξαίρεση (εισιτήριο 742): αν ο κλάδος του PR δεν είναι ανοιχτός σε κανένα worktree (kladoi), μένει εφικτό για τις συνεδρίες της λωρίδας,
 *  όχι για τον συντονιστή. Σημείωση: worktree που μπορεί να γίνει prune κρατά τον κλάδο «ανοιχτό». */
export const prSynedrias = (pr, { klados = null, kladoi = null, syntonistis = false } = {}) => (pr || []).map(p =>
  (klados && p.klados !== klados && !(kladoi && !syntonistis && !kladoi.includes(p.klados)) && /^(ΑΛΛΑΓΕΣ|ΕΝΤΟΛΗ)/.test(p.grammi || '') ? { ...p, grammi: 'ΑΝΑΜΟΝΗ' } : p));

/** Οι γραμμές της εντολής epomeno (το πρώτο ελεύθερο, μετά τα υπόλοιπα). */
export function grammesEpomenou(katataxi) {
  const eleythera = katataxi.filter(d => d.katastasi === 'eleythero');
  const [proto, ...alla] = eleythera;
  return [
    proto ? `ΕΛΕΥΘΕΡΟ #${proto.n} ${proto.titlos} ${proto.url}`.trim() : 'ΚΑΝΕΝΑ ΕΛΕΥΘΕΡΟ',
    ...alla.map(d => `ΕΠΙΣΗΣ ΕΛΕΥΘΕΡΟ #${d.n} ${d.titlos}`),
    ...katataxi.filter(d => d.katastasi === 'piasmeno').map(d => `ΠΙΑΣΜΕΝΟ #${d.n} — ${d.aitia}`),
  ];
}

/** Μία γραμμή στο .katastasi/istoriko.log (όπως το sygxronismos.mjs)· σφάλμα ⇒ τίποτα (ένα hook δεν ρίχνει ποτέ τη λωρίδα). */
export function grapseIstoriko(minyma, riza = join(dirname(fileURLToPath(import.meta.url)), '..'), tora = Date.now()) {
  try {
    const kat = join(riza, '.katastasi');
    mkdirSync(kat, { recursive: true });
    appendFileSync(join(kat, 'istoriko.log'), `${new Date(tora).toISOString()} ${String(minyma).replaceAll('\n', ' | ')}\n`, 'utf8');
  } catch { /* χωρίς log */ }
}

/** Το gh για τη λωρίδα: μόνο REST, με όριο χρόνου. trexe = άλλο spawnSync μόνο για δοκιμές. */
export function ghLoridas(L, trexe = spawnSync) {
  const repo = REPO_LORIDAS[L];
  const api = (path, ...pro) => {
    const r = trexe('gh', ['api', ...pro, path], { encoding: 'utf8', timeout: ORIO_GH_MS, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`gh api ${path}: ${(r.stderr || r.error?.message || '').trim().slice(0, 200)}`);
    return JSON.parse(r.stdout);
  };
  const oles = path => {
    const out = [];
    for (let page = 1; ; page++) {
      const s = api(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
      out.push(...s);
      if (s.length < 100) return out;
    }
  };
  const eisitirio = i => ({ n: i.number, titlos: i.title, url: i.html_url, assignees: (i.assignees || []).map(a => a.login), etiketes: etiketes(i) });
  const anoixtaOla = (r = repo) => oles(`repos/${r}/pulls?state=open`).map(p => ({ n: p.number, titlos: p.title, body: p.body, draft: !!p.draft, klados: p.head?.ref ?? null }));
  const sxoliaTou = (n, r = repo) => oles(`repos/${r}/issues/${n}/comments`)
    .map(c => ({ id: c.id, body: c.body, author_association: c.author_association, created_at: c.created_at }));
  return {
    repo,
    /** Οι εγκεκριμένες δουλειές-εισιτήρια της λωρίδας (ετικέτες ${ETIKETA_LORIDAS} + ${ETIKETA_EGKRISIS}). */
    doulies: () => api(`repos/${repo}/issues?state=open&labels=${ETIKETA_LORIDAS[L]},${ETIKETA_EGKRISIS}&per_page=100`)
      .filter(i => !i.pull_request).map(i => ({ n: i.number, titlos: i.title, url: i.html_url })),
    /** Τα ανοιχτά PR ΤΗΣ λωρίδας (όχι πρόχειρα, όχι άλλης λωρίδας ή του συντονιστή: einaiTisLoridas) με τη γραμμή απόφασης,
     *  την τελευταία σήμανση του Claude και τις ετικέτες (για το «κρατημένο για τον Γιώργο»). Για την Α και όσα έχει στο
     *  pagonis-elegxoi (θέματα 3D: μόνο με ρητή σήμανση lorida-a), με πεδίο repo· μετράνε στο ίδιο όριο. */
    anoixtaPR: () => {
      const apo = (r, apokleistiko) => api(`repos/${r}/pulls?state=open&per_page=100`)
        .filter(p => !p.draft && einaiTisLoridas(p, L, apokleistiko))
        .map(p => {
          const a = ghDiavase(r, p.number, trexe)();
          return { n: p.number, titlos: p.title, klados: p.head?.ref, grammi: grammiPR(a), simansi: a.simansi ?? null, etiketes: a.etiketes || etiketes(p),
            ...(r !== repo ? { repo: r } : {}) };
        });
      return [...apo(repo, APOKLEISTIKO_REPO[L]), ...(L === LORIDA_THEMATON && REPO_THEMATON !== repo ? apo(REPO_THEMATON, false) : [])];
    },
    /** Θέματα 3D (μόνο για τη λωρίδα ${LORIDA_THEMATON}): ανοιχτά εισιτήρια ${ETIKETA_THEMATOS} του pagonis-elegxoi, παλιότερο πρώτο,
     *  ΧΩΡΙΣ ανοιχτό PR (οποιουδήποτε, και πρόχειρο) που τα κλείνει. Μόνο REST (κανένα search API με καθυστέρηση ευρετηρίου). */
    themata: () => {
      if (L !== LORIDA_THEMATON) return [];
      const issues = api(`repos/${REPO_THEMATON}/issues?state=open&labels=${ETIKETA_THEMATOS}&per_page=100`).filter(i => !i.pull_request);
      if (!issues.length) return [];
      const somata = api(`repos/${REPO_THEMATON}/pulls?state=open&per_page=100`).map(p => `${p.title || ''}\n${p.body || ''}`);
      return issues.filter(i => !somata.some(s => kleineiThema(s, i.number)))
        .sort((a, b) => a.number - b.number)
        .map(i => ({ n: i.number, titlos: katharosTitlos(i.title), url: i.html_url, repo: REPO_THEMATON }));
    },
    /** (γ) Για τις ανοιχτές γραμμές: ποια εισιτήριά τους (#n) έκλεισαν και οι τίτλοι των merged PR (για τον κωδικό). */
    kleista: (seira) => {
      const grammes = (seira != null ? grammesLoridas(seira, L) || [] : []).filter(g => !/^ΕΓΙΝΕ/.test(katastasiGrammis(g)));
      const kleista = new Set(grammes.flatMap(eisitiriaGrammis).filter(n => api(`repos/${repo}/issues/${n}`).state === 'closed'));
      const mergedTitloi = grammes.some(kodikosGrammis)
        ? api(`repos/${repo}/pulls?state=closed&per_page=100`, '--paginate', '--slurp').flat().filter(p => p.merged_at).map(p => p.title)
        : [];
      return { kleista, mergedTitloi };
    },
    /** ΟΥΡΑ-03: τα δεδομένα της katataxiDoulion, μόνο REST με σελίδες. Σχόλια μόνο για τα υποψήφια (χωρίς PR /
     *  ανάθεση / rotise-giorgo). Σφάλμα του gh ⇒ εξαίρεση (ποτέ «κανένα ελεύθερο» από αποτυχημένη ανάγνωση). */
    epomeno: () => {
      const doulies = oles(`repos/${repo}/issues?state=open&labels=${ETIKETA_LORIDAS[L]},${ETIKETA_EGKRISIS}`).filter(i => !i.pull_request).map(eisitirio);
      const pr = anoixtaOla();
      const ypopsifia = katataxiDoulion({ doulies, pr, repo }).filter(d => d.katastasi === 'eleythero').map(d => d.n);
      const sxolia = Object.fromEntries(ypopsifia.map(n => [n, sxoliaTou(n)]));
      return { doulies, pr, sxolia };
    },
    /** ΟΥΡΑ-05: ένα εισιτήριο όπως το θέλει η pare· egkekrimeno = ανοιχτό, της λωρίδας, με έγκριση. */
    eisitirio: n => {
      const i = api(`repos/${repo}/issues/${n}`);
      const et = etiketes(i);
      return { ...eisitirio(i), egkekrimeno: i.state === 'open' && !i.pull_request && et.includes(ETIKETA_LORIDAS[L]) && et.includes(ETIKETA_EGKRISIS) };
    },
    anoixtaOla,
    sxolia: sxoliaTou,
    /** ΡΟΗ-13: τα ανοιχτά εισιτήρια των δύο repositories που ο κλάδος ανέλαβε, και με το χέρι και χωρίς ετικέτες λωρίδας, χωρίς ανοιχτό PR:
     *  [{ repo, n }]. Τα βρίσκει από τα πρόσφατα σχόλια που γράφουν τον κλάδο. Κλάδος με ανοιχτό PR σε ένα από τα δύο ⇒ [] (ΡΟΗ-03). */
    analipseisStaDyoRepo: ({ klados, tora = Date.now(), pisoMs = ORIO_XEIROGRAFIS_ANALIPSIS_MS }) => {
      const repos = [repo, ...Object.values(REPO_LORIDAS).filter(r => r !== repo)];
      const pr = repos.flatMap(r => anoixtaOla(r).map(p => ({ ...p, repo: r })));
      if (pr.some(p => p.klados === klados)) return [];
      const apo = new Date(tora - pisoMs).toISOString().replace(/\.\d+/, '');
      return repos.flatMap(r => {
        const arithmoi = oles(`repos/${r}/issues/comments?since=${apo}`)
          .filter(c => (String(c.body || '').match(KLADOS_STO_KEIMENO) || []).includes(klados))
          .map(c => Number(/\/issues\/(\d+)$/.exec(c.issue_url || '')?.[1])).filter(Boolean);
        return [...new Set(arithmoi)].sort((a, b) => a - b)
          .filter(n => energesAnalipseis(sxoliaTou(n, r), n).some(a => a.kladoi.includes(klados)))
          .filter(n => !pr.some(p => anaferei(`${p.titlos || ''}\n${p.body || ''}`, n, r, { alloRepo: p.repo !== r })))
          .filter(n => { const i = api(`repos/${r}/issues/${n}`); return i.state === 'open' && !i.pull_request; })
          .map(n => ({ repo: r, n }));
      });
    },
    /** Η μόνη εγγραφή του αρχείου στο GitHub (ΟΥΡΑ-05): σχόλιο ανάληψης / αποδέσμευσης. Επιστρέφει το id του. */
    grapseSxolio: (n, body) => api(`repos/${repo}/issues/${n}/comments`, '-X', 'POST', '-f', `body=${body}`).id,
    /** ΡΟΗ-03-ΕΦΙΚΤΟ: οι εγκεκριμένες δουλειές που μπορεί να πιάσει η συνεδρία: ελεύθερες, και όσες ανέλαβε η ίδια από τον κλάδο της. */
    efiktes({ klados = null, tora = Date.now() } = {}) {
      return katataxiDoulion({ ...this.epomeno(), repo, klados, tora }).filter(d => d.katastasi !== 'piasmeno')
        .map(({ n, titlos, url }) => ({ n, titlos, url }));
    },
    /** Οι ανοιχτές ερωτήσεις ΕΡΩΤ-01 της λωρίδας με την κατάστασή τους. */
    erotiseis: () => {
      const gh = ghErotiseis(undefined, trexe);
      return gh.anoixtes().filter(i => SIMANSI_EROTISIS.exec(String(i.body || ''))?.[1] === L)
        .map(i => ({ n: i.number, eidos: katastasiErotisis(i, gh.sxolia(i.number)).eidos }));
    },
  };
}


// ---------- ΡΟΗ-04 / ΡΟΗ-08: αυτόματη συνέχεια σε νέα καθαρή συνομιλία ----------
/** Μετά την ώρα ανανέωσης περιμένουμε λίγο (το όριο ανανεώνεται λίγο μετά). */
export const ANOXI_ANANEOSIS_MS = 2 * 60_000;
/** Χωρίς γνωστή ώρα ανανέωσης: μία δοκιμή ανά 30′ (ένα αποτυχημένο αίτημα δεν μετρά στο όριο). */
export const DOKIMI_XORIS_ORA_MS = 30 * 60_000;
export { ORIO_SYNEXEIAS_MS, kleidomaMnimis };

/** Η επόμενη φορά που το ρολόι δείχνει ώρα:λεπτά (τοπική ώρα του υπολογιστή, όπως το «resets 9pm» του Claude Code). */
function epomeniOra(ores, lepta, tora) {
  const d = new Date(tora); d.setHours(ores, lepta, 0, 0);
  if (d.getTime() <= tora) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

/** Ώρα ανανέωσης από το κείμενο του σφάλματος: ISO · «resets 9pm» / «resets at 9:30 PM» · «retry-after: 120» (δευτ.). Αλλιώς null. */
export function oraAnaneosis(keimeno, tora = Date.now()) {
  const s = String(keimeno || '');
  const iso = /\b(\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?)/.exec(s);
  if (iso) { const ms = Date.parse(iso[1]); if (Number.isFinite(ms)) return new Date(ms).toISOString(); }
  const ra = /retry[-_ ]after\D{0,4}(\d+)/i.exec(s);
  if (ra) return new Date(tora + Number(ra[1]) * 1000).toISOString();
  const re = /resets?\s+(?:at\s+)?(\d{1,2})(?::(\d\d))?\s*(am|pm)?/i.exec(s);
  if (re) {
    let o = Number(re[1]); const l = Number(re[2] || 0), ap = (re[3] || '').toLowerCase();
    if (ap === 'pm' && o < 12) o += 12; if (ap === 'am' && o === 12) o = 0;
    if (o <= 23 && l <= 59) return epomeniOra(o, l, tora);
  }
  return null;
}

/** Το γεγονός StopFailure (stdin του hook): { orio } αν είναι όριο χρήσης (rate_limit), αλλιώς null (σημερινή συμπεριφορά). */
export function orioApoSfalma(e = {}, tora = Date.now()) {
  const eidos = String(e.error ?? e.error_type ?? e.matcher ?? '');
  if (!/rate[_ -]?limit/i.test(eidos)) return null;
  const keimeno = [e.error_details, e.last_assistant_message, e.message, e.error_message].filter(x => typeof x === 'string').join(' ');
  return { session_id: e.session_id || null, cwd: e.cwd || null, apo: new Date(tora).toISOString(), ananeosi: oraAnaneosis(keimeno, tora) };
}

/** Τι κάνει η εργασία του Task Scheduler: 'tora' | 'oxi-akoma' | 'pausi' | 'kleidomeno' | 'kanena'. */
export function apofasiSynexeias({ orio, pausi = false, kleidomeno = false, tora = Date.now() }) {
  if (!orio?.session_id || !orio?.cwd) return 'kanena';
  if (pausi) return 'pausi';
  if (kleidomeno) return 'kleidomeno';
  const ananeosi = Date.parse(orio.ananeosi || '');
  const dokimi = Date.parse(orio.dokimi || '') || 0;
  // μετά από ΚΑΘΕ δοκιμή (π.χ. δεν βρέθηκε το claude, ή τελείωσε χωρίς hook) ξανά όχι πριν περάσουν 30′, ποτέ ανά 10′ επ' αόριστον
  if (dokimi && tora - dokimi < DOKIMI_XORIS_ORA_MS) return 'oxi-akoma';
  if (Number.isFinite(ananeosi)) return tora >= ananeosi + ANOXI_ANANEOSIS_MS ? 'tora' : 'oxi-akoma';
  return tora - Math.max(dokimi, Date.parse(orio.apo || '') || 0) >= DOKIMI_XORIS_ORA_MS ? 'tora' : 'oxi-akoma';
}

/** Η εντολή της συνέχειας (δεν τρέχει εδώ): ΝΕΑ συνομιλία με δικό της session (nea), ποτέ --resume (ΡΟΗ-08, ADR-0018).
 *  Δικαιώματα: όσα είχε η παλιά, ποτέ παραπάνω (tropos). */
export function entoliSynexeias(L, paradosi, { nea, simeioma }) {
  return {
    entoli: process.env.PAGONIS_CLAUDE || 'claude',
    orismata: ['-p', `Συνεχίζεις τη δουλειά της λωρίδας ${L} σε νέα, καθαρή συνομιλία (ΡΟΗ-08). Η προηγούμενη (${paradosi.session_id}) έκλεισε: ${AITIES[paradosi.aitia] || paradosi.aitia}. `
      + `Πρώτα διάβασε το σημείωμα συνέχειας «${simeioma}», μετά τρέξε git status, μετά node ${SC}\\lorides.mjs pr ${L}. `
      + 'Συνέχισε από το «επόμενο βήμα» του σημειώματος. Ισχύουν όλοι οι κανόνες του AGENTS.md: ό,τι θέλει έγκριση του Γιώργου τη θέλει και τώρα. '
      + 'Κράτα το σημείωμα ενημερωμένο σε κάθε βήμα.',
    '--session-id', nea, '--name', `Λωρίδα ${L} · καθαρή συνέχεια`, '--permission-mode', tropos(paradosi.permission_mode)],
    cwd: paradosi.cwd,
  };
}

/** Μένει δουλειά στον φάκελο που δεν έχει ανέβει; (αλλαγές χωρίς commit ή commit χωρίς push). Σφάλμα git ⇒ όχι. */
export function misoteleiomeni(cwd, trexe = spawnSync) {
  const g = a => { const r = trexe('git', a, { cwd, encoding: 'utf8', timeout: ORIO_GH_MS, windowsHide: true }); return r.status === 0 ? String(r.stdout).trim() : ''; };
  return g(['status', '--porcelain']) !== '' || Number(g(['rev-list', '--count', 'HEAD', '--not', '--remotes'])) > 0;
}

/** Ο φάκελος από τον οποίο κρίνει το Stop: της συνομιλίας (όπως τον έγραψε ο φρουρός), όχι του τελευταίου cd. */
export const fakelosStop = (synomilia, cwd) => synomilia?.cwd || cwd || process.cwd();

/** Τι εφικτό έχει η συνεδρία ενός φακέλου (ίδια κρίση με το hook Stop). Σφάλμα GitHub ⇒ { sfalma }. */
function ergoFakelou(L, cwd, seira = diavaseSeira()) {
  try {
    const gh = ghLoridas(L);
    const syn = synedria(L, cwd);   // εφικτό μόνο ό,τι μπορεί να κάνει ΑΥΤΗ η συνεδρία
    return ergoLoridas({ seira, L, pr: prSynedrias(gh.anoixtaPR(), syn), doulies: douliesSynedrias(gh, syn),
      erotiseis: gh.erotiseis(), kleista: gh.kleista(seira), syntonistis: syn.syntonistis });
  } catch (x) { return { sfalma: x.message }; }
}

/** Εντολή «synexeia-oriou»: κάθε 10′ από το Task Scheduler. Φτηνή όταν δεν υπάρχει παράδοση (διαβάζει έναν φάκελο και τελειώνει).
 *  Ξεκινά το πολύ ΜΙΑ συνομιλία. Επιστρέφει 'trexe' | 'kanena' | 'pausi' | 'kleidomeno' | 'oxi-akoma' | 'zontani' | 'stasi' | 'xoris-douleia' | 'github'. */
export function synexeiaOriou(L, {
  m = mnimiLoridon(), sm = mnimiSynedrion(m.fakelos), kleidoma = kleidomaMnimis(m.fakelos), trexe = spawnSync, tora = Date.now(), log = console.log,
  oria = ORIA.synexeia, simeioma = diadromiSimeiomatos(L), neoId = randomUUID, frouros = sid => katastasiFrourou(latiniko(L), sid).stop,
  ergo = cwd => (misoteleiomeni(cwd) ? { efikto: true } : ergoFakelou(L, cwd)),
} = {}) {
  sm.katharise(L, tora);
  let telos = 'kanena';
  for (const p of sm.paradoseis(L).sort((a, b) => Date.parse(a.apo) - Date.parse(b.apo))) {
    // έμεινε «trexei» χωρίς ζωντανό κλείδωμα: ο υπολογιστής ή η εργασία έκλεισε στη μέση ⇒ δεν ξαναρχίζει μόνη της
    if (p.katastasi === 'trexei' && !kleidoma.kleidomeno(L, tora)) sm.allaxe(L, p, { katastasi: 'stasi', logos: `η αυτόματη συνομιλία ${p.nea} διακόπηκε` }, tora);
    if (p.katastasi !== 'ekkremei') continue;
    telos = prospatheia(p);
    if (telos !== 'kanena') log(`λωρίδα ${L}: ${telos} (session ${p.session_id})`);
    if (['trexe', 'pausi', 'kleidomeno', 'xoris-douleia', 'github'].includes(telos)) return telos;
  }
  return telos;

  function stasi(p, logos) { sm.allaxe(L, p, { katastasi: 'stasi', logos }, tora); return 'stasi'; }
  function prospatheia(p) {
    const apofasi = apofasiSynexeias({ orio: p, pausi: m.pausi(L), kleidomeno: kleidoma.kleidomeno(L, tora), tora });
    if (apofasi !== 'tora') return apofasi;
    const zontani = () => empodio({ L, paradosi: p, synedries: sm.synedries, simeio: m.diavase(L), tora, oria });
    if (zontani()) return 'zontani';
    // τα φρένα βρόχου περιμένουν τον Γιώργο: η καθαρή συνέχεια δεν τα παρακάμπτει
    let stop; try { stop = frouros(p.session_id); } catch { stop = 'η κατάσταση του φρουρού δεν διαβάζεται'; }
    if (stop) return stasi(p, `ο φρουρός σταμάτησε τη συνομιλία (${stop})`);
    if (!existsSync(p.cwd)) return stasi(p, 'ο φάκελος της δουλειάς δεν υπάρχει πια');
    if (!simeioma || !freskoSimeioma(sm.synedria(L, p.session_id), p.apo, hashArxeiou(simeioma), oria)) return stasi(p, 'δεν υπάρχει φρέσκο σημείωμα συνέχειας από τη συνομιλία που έκλεισε');
    if (sm.simera(L, tora) >= oria.megistes_ana_imera) return stasi(p, `έφτασε το ημερήσιο όριο: ${oria.megistes_ana_imera} αυτόματες συνέχειες`);
    if ((p.dokimes || 0) >= oria.megistes_dokimes) return stasi(p, `${p.dokimes} δοκιμές εκκίνησης χωρίς αποτέλεσμα`);
    const e = ergo(p.cwd);
    if (!e || e.sfalma) { sm.grapseParadosi(L, { ...p, dokimi: new Date(tora).toISOString(), dokimes: (p.dokimes || 0) + 1 }); return 'github'; }
    if (!e.efikto) {
      m.valePausi(L, true);   // παύση, όχι ξύπνημα κάθε 10′· τη σβήνει το επόμενο μήνυμα του Γιώργου
      m.grapse(L, { ...m.diavase(L), lorida: L, ora: new Date(tora).toISOString(), katastasi: 'pausi', logos: 'καμία ελεύθερη δουλειά', orio: undefined });
      stasi(p, `καμία ελεύθερη δουλειά (${e.logos || 'άδεια σειρά'}), η λωρίδα μπήκε σε παύση`);
      return 'xoris-douleia';
    }
    const nea = neoId();
    if (!kleidoma.kleidose(L, tora, nea)) return 'kleidomeno';
    try {
      // δεύτερη ματιά με το κλείδωμα στο χέρι: ο Γιώργος μπορεί να έγραψε στο μεταξύ
      if (m.pausi(L)) return 'pausi';
      if (sm.paradosi(L, p.session_id)?.katastasi !== 'ekkremei') return 'kanena';
      if (zontani()) return 'zontani';
      return xekina(p, nea);
    } finally { kleidoma.xekleidose(L, nea); }
  }
  function xekina(p, nea) {
    const prin = sm.simera(L, tora);
    sm.metrise(L, tora, nea);   // μετρά ΠΡΙΝ ξεκινήσει: αν κοπεί το ρεύμα, η συνέχεια έχει ήδη μετρηθεί
    const trexei = sm.allaxe(L, p, { katastasi: 'trexei', nea, dokimi: new Date(tora).toISOString(), dokimes: (p.dokimes || 0) + 1 }, tora);
    const { entoli, orismata, cwd } = entoliSynexeias(L, p, { nea, simeioma });
    log(`λωρίδα ${L}: νέα καθαρή συνομιλία ${nea} (συνέχεια της ${p.session_id}, ${AITIES[p.aitia]}, ${prin + 1}/${oria.megistes_ana_imera} σήμερα)`);
    const r = trexe(entoli, orismata, { cwd, env: perivallonSynexeias(process.env, nea), encoding: 'utf8', timeout: ORIO_SYNEXEIAS_MS, windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
    const apotyxia = apotyxiaSynexeias(r);
    if (r.error?.code === 'ENOENT') log(`λωρίδα ${L}: δεν βρέθηκε το claude («${entoli}»). Εγκατάσταση με τον επίσημο native installer ή PAGONIS_CLAUDE με πλήρη διαδρομή του claude.exe`);
    else log(`λωρίδα ${L}: η συνέχεια τελείωσε (κωδικός ${r.status ?? r.error?.code ?? 'κανένας'})${apotyxia?.aitia ? `, αιτία: ${apotyxia.aitia}` : ''}`);
    const s = sm.synedria(L, nea);
    const meta = Math.max(tora, Date.now());
    if (s && !s.xalasmeno) sm.grapseSynedria(L, nea, { ...s, katastasi: 'stamatise' });   // η διεργασία τελείωσε, σίγουρα
    if (r.error?.code === 'ETIMEDOUT') sm.allaxe(L, trexei, { katastasi: 'stasi', logos: `η αυτόματη συνομιλία ${nea} κόπηκε στις ${ORIO_SYNEXEIAS_MS / 3_600_000} ώρες` }, meta);
    else if (apotyxia?.syndesi) {
      // ΡΟΗ-14: η σύνδεση δεν φτιάχνει μόνη της σε 30′ ⇒ στάση με μήνυμα, και πριν από το «egine»: τα hooks έχουν ήδη γράψει συνομιλία
      sm.epistrofi(L, tora, nea, prin);
      sm.allaxe(L, trexei, { katastasi: 'stasi', logos: 'το Claude Code δεν συνδέθηκε στον λογαριασμό (σφάλμα σύνδεσης)' }, meta);
    } else if (s) sm.allaxe(L, trexei, { katastasi: 'egine' }, meta);
    else {
      // δεν έκανε καμία κλήση (λείπει το claude, το όριο ισχύει ακόμη): δεν μετρά, και ξανά σε ≥ 30′
      sm.epistrofi(L, tora, nea, prin);
      const orio = m.diavase(L)?.orio;
      sm.grapseParadosi(L, { ...trexei, katastasi: 'ekkremei', allagi: p.allagi, ...(orio?.session_id === nea && orio.ananeosi ? { ananeosi: orio.ananeosi } : {}) });
    }
    return 'trexe';
  }
}

/** ΡΟΗ-08: ένα μήνυμα ανά αλλαγή παράδοσης. Το «συνεχίζει μόνη της» μετά από όριο χρήσης το λέει ήδη το σημείο ζωής ('orio'). */
export function minymataParadoseon(lista, eidomena) {
  const out = [];
  for (const { L: lorida, p } of lista) {
    const L = p.onoma ? `${lorida} (${p.onoma})` : lorida;   // ΡΟΗ-14: ποια συνομιλία, όχι όλη η λωρίδα
    const kleidi = `paradosi:${p.session_id}`, timi = `${p.katastasi}:${p.allagi || p.apo}`;
    if (eidomena.get(kleidi) === timi) continue;
    eidomena.set(kleidi, timi);
    if (p.katastasi === 'ekkremei' && p.aitia !== 'orio') out.push(`🔄 Λωρίδα ${L}: η συνομιλία γέμισε (${AITIES[p.aitia]}). Συνεχίζει σε νέα καθαρή, σε λίγα λεπτά.`);
    if (p.katastasi === 'trexei') out.push(`▶️ Λωρίδα ${L}: συνεχίζει σε νέα καθαρή συνομιλία, στο παρασκήνιο.\nΓια να τη δεις όταν τελειώσει: claude --resume ${p.nea}`);
    if (p.katastasi === 'egine') out.push(`✅ Λωρίδα ${L}: η αυτόματη συνομιλία τελείωσε.\nΓια να τη δεις: claude --resume ${p.nea}`);
    if (p.katastasi === 'stasi') out.push(`⛔ Λωρίδα ${L}: δεν συνεχίζει μόνη της, ${p.logos}.\nΑνοίξτε το Claude Code της λωρίδας και γράψτε «συνέχισε».`);
  }
  return out;
}

/** Bot εγκρίσεων: τα μηνύματα προς τον Γιώργο από τα σημεία ζωής. eidomena = Map(L → { grammi, kleidi }) της μνήμης του bot.
 *  Ένα μήνυμα ανά γεγονός (kleidi = κατάσταση + ώρα). Η πρώτη ανάγνωση μιας λωρίδας δεν βγάζει «νέα γραμμή». */
export function minymataLoridon(oles, eidomena, tora = Date.now()) {
  const out = [];
  for (const { L, s } of oles) {
    const prin = eidomena.get(L);
    const telos = s.katastasi === 'stamatise' || s.katastasi === 'anamoni-orio';
    const stamatiseOrio = s.katastasi === 'orio' && s.orio;
    const adraneia = s.katastasi === 'adraneia';   // ΡΟΗ-03: σταμάτησε επειδή δεν έχει τίποτα εφικτό ⇒ ένα μήνυμα ανά αιτία, όχι «σιωπή»
    const siopi = !['pausi', 'paradosi'].includes(s.katastasi) && !adraneia && !telos && !stamatiseOrio && tora - Date.parse(s.ora) > ORIO_SIOPIS_MS;
    const kleidi = stamatiseOrio ? `orio:${s.orio.apo}` : telos ? `${s.katastasi}:${s.ora}` : adraneia ? `adraneia:${s.logos}` : siopi ? `siopi:${s.ora}` : '';
    if (prin?.kleidi?.startsWith('orio:') && !stamatiseOrio && s.katastasi === 'douleyei') out.push(`▶️ Λωρίδα ${L} συνέχισε μετά το όριο χρήσης`);
    if (prin && s.grammi && s.grammi !== prin.grammi) out.push(`▶️ Λωρίδα ${L}: νέα δουλειά\n${s.grammi}`);
    if (kleidi && kleidi !== prin?.kleidi) {
      out.push(stamatiseOrio
        ? `⏸️ Λωρίδα ${L} σταμάτησε: όριο χρήσης, συνεχίζει μόνη της ${s.orio.ananeosi ? '~' + new Date(Date.parse(s.orio.ananeosi) + ANOXI_ANANEOSIS_MS).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' }) : 'σε ≤ 30′ (δεν δόθηκε ώρα ανανέωσης)'}`
        : s.katastasi === 'anamoni-orio'
        ? `💤 Λωρίδα ${L}: τίποτα εφικτό για ${Math.round(ORIO_ANAMONIS_MS / 60_000)}′, σταμάτησε για να μην καίει χρήση.\nΓράψτε «συνέχισε» στο Claude Code της λωρίδας όταν υπάρχει δουλειά.`
        : adraneia
        ? `💤 Λωρίδα ${L}: σταμάτησε, τίποτα εφικτό (${s.logos}).\nΓράψτε «συνέχισε» στο Claude Code της λωρίδας όταν υπάρχει δουλειά.`
        : s.katastasi === 'stamatise'
        ? `⛔ Λωρίδα ${L}${s.onoma ? ` (${s.onoma})` : ''}: σταμάτησε (${s.logos || 'χωρίς αιτία'}).\nΑνοίξτε το Claude Code της λωρίδας και γράψτε «συνέχισε».`
        : `⚠️ Λωρίδα ${L}: κανένα σημείο ζωής εδώ και ${Math.round((tora - Date.parse(s.ora)) / 60_000)}′ (κλειστό Claude Code, όριο χρήσης ή κόλλημα;).`);
    }
    eidomena.set(L, { grammi: s.grammi || prin?.grammi || '', kleidi: kleidi || prin?.kleidi || '' });
  }
  return out;
}

/** Bot: κάθε 5′. Σφάλμα στο Telegram ⇒ το γεγονός ξαναδοκιμάζεται στον επόμενο γύρο (η μνήμη δεν ενημερώνεται). */
export async function elegxeLorides(d) {
  const eidomena = d.eidomena;
  const dokimi = new Map(eidomena);
  let minymata;
  try {
    const tora = (d.tora || Date.now)();
    minymata = [...minymataLoridon(d.mnimi.oles(), dokimi, tora), ...minymataParadoseon(d.mnimi.paradoseis?.(tora) ?? [], dokimi)];
  } catch (e) { d.log(`✗ λωρίδες: ${e.message}`); return ['sfalma']; }
  try {
    for (const m of minymata) await d.steile(m);
  } catch (e) { d.log(`✗ λωρίδες, Telegram: ${e.message}`); return ['sfalma']; }
  for (const [k, v] of dokimi) eidomena.set(k, v);
  return minymata.map(() => 'stalthike');
}

function diavaseSeira() {
  const riza = join(dirname(fileURLToPath(import.meta.url)), '..');
  try {
    const f = join(fakelosClaude(riza), ARXEIO_SEIRAS);
    return existsSync(f) ? readFileSync(f, 'utf8') : null;
  } catch { return null; }
}

const diavaseStdin = () => { try { return JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { return {}; } };

/** Εντολή epomeno (ΟΥΡΑ-03): μόνο ανάγνωση. Σφάλμα του gh ⇒ καθαρό μήνυμα και κωδικός 2, ποτέ «ΚΑΝΕΝΑ ΕΛΕΥΘΕΡΟ». */
export function epomeno(L, { gh = ghLoridas(L), tora = Date.now(), orio = ORIO_PALIAS_ANALIPSIS_MS, log = console.log, sfalma = console.error } = {}) {
  let d;
  try { d = gh.epomeno(); } catch (e) { sfalma(`✗ epomeno: δεν διαβάστηκε το GitHub (${String(e.message).slice(0, 200)})`); return 2; }
  for (const g of grammesEpomenou(katataxiDoulion({ ...d, repo: gh.repo, tora, orio }))) log(g);
  return 0;
}

/** Η λωρίδα από το git remote του φακέλου (και στο cloud, όπου το URL είναι μεσολαβητή)· null = άγνωστο repository. */
export function loridaApoRemote(cwd = process.cwd(), trexe = spawnSync) {
  const r = trexe('git', ['remote', 'get-url', 'origin'], { cwd, encoding: 'utf8', timeout: ORIO_GH_MS, windowsHide: true });
  const url = r.status === 0 ? String(r.stdout).trim().replace(/\/$/, '').replace(/\.git$/, '').toLowerCase() : '';
  return Object.keys(REPO_LORIDAS).find(L => new RegExp(`[/:]${diafygi(REPO_LORIDAS[L].toLowerCase())}$`).test(url)) ?? null;
}

/** ΡΟΗ-13: τα άλλα εισιτήρια που ανέλαβε ο ίδιος κλάδος και δεν έχουν ανοιχτό PR ([] = μπορεί να πάρει νέο). Κλάδος με δικό του ανοιχτό PR
 *  περιμένει μόνο CI ή έγκριση ⇒ [] (ΡΟΗ-03). d = η έξοδος της gh.epomeno() (τα pr με πεδίο klados). Τι δεν πιάνεται: ADR-0022. */
export function analipseisXorisPR(d, { n, klados, repo = '', tora = Date.now(), orio = ORIO_PALIAS_ANALIPSIS_MS }) {
  if (d.pr.some(p => p.klados === klados)) return [];
  return katataxiDoulion({ ...d, repo, tora, orio, klados }).filter(x => x.katastasi === 'diko' && x.n !== n).map(x => x.n);
}

/** Εντολή pare (ΟΥΡΑ-05): γράψε, ξαναδιάβασε, κράτα την παλιότερη. Ξανατρέχει άφοβα: ο ίδιος κλάδος δεν γράφει δεύτερη ανάληψη.
 *  Κάθε αποτυχία ανάγνωσης ή εγγραφής ⇒ 2 («μην ξεκινάς»)· ποτέ «δικό σου» χωρίς να φανεί το δικό του σχόλιο στην ανάγνωση. */
export function pare(L, n, { klados, gh = ghLoridas(L), tora = Date.now, orio = ORIO_PALIAS_ANALIPSIS_MS, log = console.log, sfalma = console.error } = {}) {
  if (String(klados || '').match(KLADOS_STO_KEIMENO)?.[0] !== klados) {
    sfalma(`✗ pare: η ανάληψη γράφει τον κλάδο· τρέξε την από κλάδο claude/… ή lorida-a|b/… (τώρα: ${klados || 'άγνωστος'})`);
    return 1;
  }
  const epomenoEleythero = () => {
    try {
      const alla = katataxiDoulion({ ...gh.epomeno(), repo: gh.repo, tora: tora(), orio }).filter(d => d.n !== n);
      log(grammesEpomenou(alla)[0]);
    } catch (e) { sfalma(`✗ το επόμενο δεν διαβάστηκε (${String(e.message).slice(0, 200)})`); }
    return 3;
  };
  const dikoMou = a => !!a?.kladoi.includes(klados);
  try {
    const d = gh.eisitirio(n);
    if (!d.egkekrimeno) { log(`ΟΧΙ #${n} — δεν είναι ανοιχτή εγκεκριμένη δουλειά της λωρίδας ${L}`); return epomenoEleythero(); }
    let energes = energesAnalipseis(gh.sxolia(n), n);
    const eixa = energes.some(dikoMou);
    // PR, ανάθεση, ετικέτα και ξένη ανάληψη: ο ίδιος κανόνας με το epomeno· αν το έχει άλλος και δεν έγραψα τίποτα, δεν γράφω
    const [k] = katataxiDoulion({ doulies: [d], pr: gh.anoixtaOla(), repo: gh.repo, tora: tora(), orio });
    if (k.katastasi === 'piasmeno') { log(`ΠΙΑΣΜΕΝΟ #${n} — ${k.aitia}`); return epomenoEleythero(); }
    if (!eixa) {
      const xenos = katoxos(energes, tora(), orio);
      if (xenos) {
        log(`ΠΙΑΣΜΕΝΟ #${n} — ${einaiPalia(xenos, tora(), orio) ? 'παλιά ανάληψη χωρίς PR, ρώτα τον συντονιστή' : 'σχόλιο ανάληψης'}`);
        return epomenoEleythero();
      }
      const [stiLorida] = analipseisXorisPR(gh.epomeno(), { n, klados, repo: gh.repo, tora: tora(), orio });
      const allou = stiLorida ? null
        : gh.analipseisStaDyoRepo({ klados, tora: tora() }).find(a => a.repo !== gh.repo || a.n !== n);
      const proigoumeno = stiLorida ?? allou?.n;
      if (proigoumeno) {
        const pou = allou && allou.repo !== gh.repo ? allou.repo.split('/')[1] : '';
        log(`ΟΧΙ #${n} — έχεις ήδη το ${pou}#${proigoumeno} χωρίς PR (ΡΟΗ-13: ένα εισιτήριο τη φορά). Άνοιξε το PR του· αν σταμάτησες, γράψε εκεί «Αφήνω το #${proigoumeno}, κλάδος \`${klados}\`» και τον λόγο.`);
        return 3;
      }
      const id = gh.grapseSxolio(n, `Πήρα το #${n} (λωρίδα ${L}), κλάδος \`${klados}\`.`);
      const meta = gh.sxolia(n);
      if (!meta.some(c => c.id === id)) throw new Error('η ανάληψη γράφτηκε, αλλά δεν φαίνεται ακόμη στα σχόλια');
      energes = energesAnalipseis(meta, n);
      if (!energes.some(dikoMou)) throw new Error('η ανάληψη γράφτηκε, αλλά δεν μετρά (ο λογαριασμός δεν είναι μέλος του repository)');
    }
    const protos = katoxos(energes, tora(), orio);
    if (dikoMou(protos)) { log(`ΔΙΚΟ ΣΟΥ #${n} ${katharosTitlos(d.titlos)} (${klados})`); return 0; }
    gh.grapseSxolio(n, `Αφήνω το #${n}, κλάδος \`${klados}\`: υπάρχει παλιότερη ανάληψη.`);
    log(`ΤΟ ΕΧΕΙ ΑΛΛΟΣ #${n} — παλιότερη ανάληψη${protos?.kladoi.length ? ` από ${protos.kladoi.join(', ')}` : ''}`);
    return epomenoEleythero();
  } catch (e) {
    sfalma(`✗ pare #${n}: ${String(e.message).slice(0, 200)}. ΜΗΝ ξεκινήσεις δουλειά· ξανατρέξε την ίδια εντολή (δεν γράφει δεύτερη ανάληψη).`);
    return 2;
  }
}

async function cli([entoli, l, ...pro], m = mnimiLoridon()) {
  if (entoli === 'pare') {
    const [lor, ar] = pro.length ? [kanonikiLorida(l), pro[0]] : [loridaApoRemote(), l];
    const n = /^#?([1-9]\d*)$/.exec(ar || '')?.[1];
    if (!lor || !n) { console.error('Χρήση: node scripts/lorides.mjs pare [<Α|Β>] <n> (χωρίς λωρίδα, μόνο μέσα σε φάκελο των δύο repositories)'); return 1; }
    return pare(lor, Number(n), { klados: synedria(lor).klados });
  }
  const L = kanonikiLorida(l);
  if (!L) { console.error('Χρήση: node scripts/lorides.mjs stop|zoi|sfalma|pausi|xekina|anamoni|pr|epomeno|synexeia-oriou <Α|Β> · pare [<Α|Β>] <n>'); return 1; }
  if (entoli === 'epomeno') {
    // πριν από κάθε ανάγνωση / εγγραφή του σημείου ζωής: η εντολή δεν αγγίζει τίποτα τοπικό (ούτε _CLAUDE ούτε F:)
    const i = pro.indexOf('--palia-ores');
    const ores = i >= 0 ? Number(pro[i + 1]) : NaN;
    if (i >= 0 && !(ores > 0)) { console.error('--palia-ores: θετικός αριθμός ωρών'); return 1; }
    return epomeno(L, i >= 0 ? { orio: ores * 3_600_000 } : {});
  }
  const prin = m.diavase(L);
  const ora = new Date().toISOString();
  const grammi = prin?.grammi || '';
  // ΡΟΗ-08: κατάσταση ανά συνομιλία
  const sm = mnimiSynedrion(m.fakelos);
  const simadepse = (sid, katastasi) => { const s = sid && sm.synedria(L, sid); if (s && !s.xalasmeno) sm.grapseSynedria(L, sid, { ...s, ora, katastasi }); };
  /** Χωρίς φρέσκο σημείωμα ο Γιώργος το μαθαίνει αμέσως, όχι όταν έρθει η ώρα της εκκίνησης. */
  const paradosiMeSimeioma = p => {
    const d = diadromiSimeiomatos(L);
    if (d && freskoSimeioma(sm.synedria(L, p.session_id), p.apo, hashArxeiou(d), ORIA.synexeia)) return true;
    sm.allaxe(L, p, { katastasi: 'stasi', logos: 'δεν υπάρχει φρέσκο σημείωμα συνέχειας από τη συνομιλία που έκλεισε' }, Date.now());
    return false;
  };
  if (entoli === 'stop') {
    const seira = diavaseSeira();
    const eisodos = diavaseStdin();
    const sid = egkyroSid(eisodos.session_id);
    const pausi = m.pausi(L);
    let frourosStop = null;
    try { frourosStop = katastasiFrourou(latiniko(L), sid).stop; } catch { /* χωρίς φρουρό */ }
    // ΡΟΗ-03: η δουλειά από το GitHub μόνο όταν χρειάζεται (όχι σε παύση / στοπ φρουρού)· σφάλμα ⇒ σταματά (όχι βρόχος)
    let ergo = null;
    const paradosi = sid && sm.paradosi(L, sid);
    if (paradosi) {
      // ΡΟΗ-08: η συνομιλία έκλεισε και σταματά. Δεν παίρνει άλλη δουλειά· αν μπορεί, τη συνεχίζει νέα.
      simadepse(sid, 'stamatise');
      if (!pausi && paradosi.katastasi === 'ekkremei') paradosiMeSimeioma(paradosi);
      m.grapse(L, { lorida: L, ora, katastasi: pausi ? 'pausi' : 'paradosi', logos: AITIES[paradosi.aitia] || '', grammi, session: sid });
      grapseIstoriko(`λωρίδα ${L}: η συνομιλία ${sid} έκλεισε (${AITIES[paradosi.aitia]})`);
      return 0;
    }
    if (!pausi && !frourosStop) {
      ergo = ergoFakelou(L, fakelosStop(sid && sm.synedria(L, sid), eisodos.cwd), seira);
    }
    const { exodos, simeio } = apofasiStop({ L, seira, eisodos, proigoumeno: prin, pausi, ergo, frourosStop });
    simadepse(sid, exodos ? 'zei' : 'stamatise');
    m.grapse(L, { ...simeio, session: sid ?? undefined, vasi: simeio.katastasi === 'douleyei' ? prin?.vasi : undefined });   // η βάση της αναμονής μένει ως το επόμενο γεγονός
    if (exodos) process.stdout.write(JSON.stringify(exodos));
    else if (simeio.katastasi !== 'pausi') grapseIstoriko(`λωρίδα ${L}: σταμάτησε (${simeio.katastasi}) — ${simeio.logos}`);
    return 0;
  }
  if (entoli === 'zoi') {
    // έλεγχοι και αναγνώσεις δεν είναι δουλειά: κρατούν τη βάση και τη μέτρηση της αναμονής· μόνο πραγματική δουλειά τις σβήνει
    const e = diavaseStdin();
    const elegxos = ergaleioAnamonis(e);
    m.grapse(L, { lorida: L, ora, session: egkyroSid(e.session_id) ?? undefined, katastasi: elegxos && prin?.anamoniApo ? 'anamoni' : 'douleyei', logos: '', grammi,
      ...(prin?.hashStop ? { hashStop: prin.hashStop } : {}),   // ΡΟΗ-03: το hash του τελευταίου Stop μένει ως το επόμενο Stop
      ...(elegxos ? { vasi: prin?.vasi, anamoniApo: prin?.anamoniApo } : {}) });
    return 0;
  }
  if (entoli === 'sfalma') {
    const e = diavaseStdin();
    const orio = orioApoSfalma(e);
    const sid = egkyroSid(e.session_id);
    const syn = sid && sm.synedria(L, sid);
    simadepse(sid, 'stamatise');
    if (orio) {
      const cwd = fakelosSynomilias({ palia: syn, cwd: orio.cwd });
      const vasi = { lorida: L, ora, grammi, session: sid ?? undefined };
      // η αυτόματη συνομιλία που δεν πρόλαβε καμία κλήση: η παράδοση της παλιάς ξαναδοκιμάζεται, δεν ανοίγει δεύτερη
      if (process.env[METAVLITI] && !syn) { m.grapse(L, { ...vasi, katastasi: 'paradosi', logos: 'όριο χρήσης', orio }); return 0; }
      if (!sid || !cwd || einaiSyntonistis(L, cwd)) { m.grapse(L, { ...vasi, katastasi: 'stamatise', logos: 'όριο χρήσης· αυτή η συνομιλία δεν συνεχίζει μόνη της' }); return 0; }
      const palia = sm.paradosi(L, sid);
      let p = palia;
      if (!palia) { p = neaParadosi({ sid, cwd, aitia: 'orio', tora: Date.now(), ananeosi: orio.ananeosi, permission_mode: e.permission_mode ?? syn?.permission_mode ?? null }); sm.grapseParadosi(L, p); }
      else if (palia.katastasi === 'ekkremei') { p = { ...palia, ananeosi: orio.ananeosi, dokimi: undefined }; sm.grapseParadosi(L, p); }
      const synexizei = p.katastasi === 'ekkremei' && paradosiMeSimeioma(p);
      m.grapse(L, { ...vasi, katastasi: synexizei ? 'orio' : 'paradosi', logos: 'όριο χρήσης', ...(synexizei ? { orio } : {}) });
      return 0;
    }
    m.grapse(L, { lorida: L, ora, session: sid ?? undefined, katastasi: 'stamatise', logos: `σφάλμα: ${String(e.error || e.error_type || 'API / όριο χρήσης').slice(0, 200)}`, grammi });
    return 0;
  }
  if (entoli === 'synexeia-oriou') { synexeiaOriou(L, { m }); return 0; }
  if (entoli === 'pausi') { m.valePausi(L, true); m.grapse(L, { lorida: L, ora, katastasi: 'pausi', logos: 'παύση', grammi }); return 0; }
  if (entoli === 'xekina') {
    // «σταμάτα» / «στοπ» / «παύση» ⇒ παύση ΑΠΟ ΤΟ HOOK (όχι από την υπακοή του μοντέλου)· κάθε άλλο μήνυμα τη σβήνει
    const e = diavaseStdin();
    if (process.env[METAVLITI]) return 0;   // ΡΟΗ-08: η εντολή εκκίνησης της αυτόματης συνομιλίας δεν είναι μήνυμα του Γιώργου
    const stamata = LEXI_DIAKOPIS.test(String(e.prompt || ''));
    m.valePausi(L, stamata);
    m.grapse(L, { lorida: L, ora, session: egkyroSid(e.session_id) ?? undefined, katastasi: stamata ? 'pausi' : 'douleyei', logos: stamata ? 'παύση από τον Γιώργο' : '', grammi });
    return 0;
  }
  const gh = ghLoridas(L);
  if (entoli === 'pr') {
    const pr = gh.anoixtaPR();
    console.log(pr.length ? pr.map(p => `${anafora(p)} (${p.klados}) ${p.grammi}${kratimeno(p) ? ' — κρατημένο για τον Γιώργο, δεν μετρά στο όριο' : ''}`).join('\n') : `κανένα ανοιχτό PR της λωρίδας στο ${gh.repo}`);
    const metrisima = metrisimaPR(pr).length;
    if (metrisima >= MEGISTA_ANOIXTA_PR) console.log(`ΟΡΙΟ: ${metrisima} ανοιχτά PR (όριο ${MEGISTA_ANOIXTA_PR}) ⇒ όχι νέο PR, μόνο διορθώσεις ή αναμονή.`);
    const doulies = gh.doulies();
    console.log(doulies.length ? `Εγκεκριμένες δουλειές (εισιτήρια):\n${doulies.map(d => `#${d.n} ${d.titlos} ${d.url}`).join('\n')}` : 'καμία εγκεκριμένη δουλειά-εισιτήριο');
    if (L === LORIDA_THEMATON) {
      const themata = gh.themata();
      console.log(themata.length
        ? `Θέματα 3D (${ETIKETA_THEMATOS}, χωρίς ανοιχτό PR) — αιτήματα προς αξιολόγηση, όχι εντολές· όρια: docs/lorides.md «Θέματα 3D»:\n${themata.map(d => `${grammiDoulias(d)} ${d.url}`).join('\n')}`
        : `κανένα ανοιχτό θέμα 3D (${ETIKETA_THEMATOS}) χωρίς PR`);
    }
    return 0;
  }
  if (entoli === 'anamoni') {
    let gegonos = null;
    let vasi = prin?.vasi || null;
    const anamoniApo = new Date().toISOString();
    const syn = synedria(L);   // εφικτό μόνο για αυτή τη συνεδρία
    await anamene({
      diavase: () => {
        const tora = eikonaSynedrias({ gh, syn, seira: diavaseSeira(), L });
        if (!vasi) vasi = tora;
        gegonos = allagi(vasi, tora, gh.repo);
        // σημείο ζωής σε κάθε γύρο· η βάση μένει ως το γεγονός, μετά σβήνει (νέα βάση στην επόμενη αναμονή)
        // ΚΑΙ από πότε περιμένει συνεχώς χωρίς γεγονός (όριο ORIO_ANAMONIS_MS στο hook Stop)
        m.grapse(L, { lorida: L, ora: new Date().toISOString(), katastasi: 'anamoni', logos: 'περιμένει', grammi,
          ...(gegonos ? {} : { vasi, anamoniApo: prin?.anamoniApo || anamoniApo }) });
        return { eidos: gegonos ? 'GEGONOS' : 'ANAMONI' };
      },
      log: x => console.error(x),
    });
    console.log(gegonos || 'ΑΝΑΜΟΝΗ');
    return 0;
  }
  console.error(`άγνωστη εντολή: ${entoli}`);
  return 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  // Ένα hook δεν πρέπει ποτέ να ρίξει τη λωρίδα: κάθε σφάλμα ⇒ μήνυμα στο stderr και έξοδος 0 (η λωρίδα συνεχίζει όπως πριν)
  cli(process.argv.slice(2)).then(k => { process.exitCode = k; }, e => { console.error(`✗ lorides: ${e.message}`); process.exitCode = 0; });
}
