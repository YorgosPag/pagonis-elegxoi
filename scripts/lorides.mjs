// Λωρίδες που δεν μένουν σταματημένες (ΡΟΗ-03). Το καλούν τα hooks του Claude Code κάθε λωρίδας (.claude/settings.json
// στο pagonis-bim = Α, στο pagonis-elegxoi = Β) και το bot εγκρίσεων. ΠΟΤΕ δεν γράφει στο _CLAUDE (μόνο ανάγνωση της σειράς).
//   node scripts/lorides.mjs stop <Α|Β>      hook Stop: η λωρίδα πάει να σταματήσει ⇒ της λέει τι κάνει μετά (decision: block)
//   node scripts/lorides.mjs zoi <Α|Β>       hook PostToolUse: σημείο ζωής («δουλεύει»)
//   node scripts/lorides.mjs sfalma <Α|Β>    hook StopFailure: σφάλμα API / όριο χρήσης ⇒ «σταμάτησε» (το bot στέλνει Telegram)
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
// Σημείο ζωής: %LOCALAPPDATA%\Pagonis\lorides\<A|B>.json = { lorida, ora, katastasi, logos, grammi }
//   katastasi: douleyei | anamoni | pausi | stamatise | anamoni-orio (συνεχής άπρακτη αναμονή > 60′ ⇒ σταματά).
//   «σταμάτα» / «στοπ» / «παύση» στην αρχή μηνύματος του Γιώργου ⇒ παύση από το hook UserPromptSubmit.
//   Το bot (κάθε 5′) στέλνει Telegram: νέα γραμμή · «σταμάτησε» · «τίποτα εφικτό για 60′» ·
//   κανένα σημείο ζωής για 30′ (κλειστό VS Code, όριο χρήσης, κρέμασμα). Τίποτα για «pausi».
// Ασφάλεια από βρόχο: το Claude Code παρακάμπτει το Stop μετά από 8 συνεχόμενα μπλοκ χωρίς εργαλείο· εδώ, αν η λωρίδα
// ξαναπάει να σταματήσει μέσα σε 2′ από το προηγούμενο μπλοκ χωρίς να κάνει τίποτα (stop_hook_active), αφήνεται να
// σταματήσει ως «stamatise» και ο Γιώργος παίρνει μήνυμα· ποτέ ατέρμονος βρόχος που καίει χρήση.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anamene, apofasi as apofasiPR, ghDiavase, grammi as grammiPR, kanonikiLorida } from './anamoni_apofasis.mjs';
import { ghErotiseis, katastasi as katastasiErotisis, SIMANSI_EROTISIS } from './erotiseis_loridon.mjs';
import { ARXEIO_SEIRAS, epomeni, fakelosClaude, grammesLoridas } from './synexeia_loridas.mjs';

export const FAKELOS_LORIDON = join(process.env.LOCALAPPDATA || '.', 'Pagonis', 'lorides');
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
/** Το repository κάθε λωρίδας. Τα PR με κλάδο claude/… είναι συνεδριών του cloud, όχι της λωρίδας. */
export const REPO_LORIDAS = Object.freeze({ 'Α': 'YorgosPag/pagonis-bim', 'Β': 'YorgosPag/pagonis-elegxoi' });
export const MEGISTA_ANOIXTA_PR = 2;
/** Εγκεκριμένη δουλειά ως εισιτήριο (ΡΟΗ-03): ανοιχτό εισιτήριο στο repository της λωρίδας με ΚΑΙ τις δύο ετικέτες.
 *  Την ετικέτα έγκρισης τη βάζει ο Claude-συντονιστής όταν η προδιαγραφή ακολουθεί πρότυπα / πρακτική των μεγάλων με
 *  πηγές και δεν αγγίζει κόστος, στόχο, τρίτους (κανόνας του Γιώργου 18/12/2026), αλλιώς ο Γιώργος (ΕΡΩΤ-01). */
export const ETIKETA_LORIDAS = Object.freeze({ 'Α': 'lorida-a', 'Β': 'lorida-b' });
export const ETIKETA_EGKRISIS = 'egkekrimeni-doulia';
const ORIO_GH_MS = 30_000;

/** Μνήμη σημείων ζωής σε φάκελο (στο %LOCALAPPDATA%· ΠΟΤΕ στο repository ή στο _CLAUDE). */
export function mnimiLoridon(fakelos = FAKELOS_LORIDON) {
  const arxeio = L => join(fakelos, `${latiniko(L)}.json`);
  return {
    diavase: L => { try { return JSON.parse(readFileSync(arxeio(L), 'utf8')); } catch { return null; } },
    grapse: (L, s) => { mkdirSync(fakelos, { recursive: true }); writeFileSync(arxeio(L), JSON.stringify(s)); },
    pausi: L => existsSync(join(fakelos, `${latiniko(L)}.pausi`)),
    valePausi: (L, nai) => {
      const f = join(fakelos, `${latiniko(L)}.pausi`);
      if (nai) { mkdirSync(fakelos, { recursive: true }); writeFileSync(f, new Date().toISOString()); } else rmSync(f, { force: true });
    },
    oles: () => {
      let ar = [];
      try { ar = readdirSync(fakelos); } catch { return []; }
      return ar.filter(f => /^[AB]\.json$/.test(f)).map(f => ELLINIKO[f[0]]).map(L => ({ L, s: (() => { try { return JSON.parse(readFileSync(arxeio(L), 'utf8')); } catch { return null; } })() }))
        .filter(x => x.s);
    },
  };
}

/** Το κείμενο που παίρνει η λωρίδα αντί να σταματήσει (ΡΟΗ-03: καμία λωρίδα δεν στέκεται· όταν περιμένει άλλον πράκτορα ή
 *  διεργασία, πιάνει την επόμενη εφικτή δουλειά και γυρίζει όταν έρθει η απάντηση). Σειρά προτεραιότητας του #40. */
export function odigies(L, e) {
  const g = e ? `Πρώτη ανοιχτή γραμμή της σειράς: ${e.grammi}\nΚατάσταση: ${e.katastasi}` : 'Καμία γραμμή που να μην είναι «ΕΓΙΝΕ».';
  return [
    `ΡΟΗ-03: μη μένεις σταματημένη. ${g}`,
    'Κάνε ΤΩΡΑ το πρώτο που ισχύει (κανόνες: C:\\pagonis-elegxoi\\AGENTS.md, ΡΟΗ-03 και ΕΡΩΤ-01):',
    `1. Κοίτα με ΜΙΑ ερώτηση τα ανοιχτά PR σου και τις εγκεκριμένες δουλειές: node ${SC}\\lorides.mjs pr ${L}. ΑΛΛΑΓΕΣ / ΕΝΤΟΛΗ ⇒ commit ό,τι έχεις στο τρέχον, διόρθωσε το PR, γύρνα πίσω. MERGED ⇒ τα βήματα «μετά το merge».`,
    '2. Υπάρχει εφικτή δουλειά (γραμμή «ΕΓΚΡΙΘΗΚΕ» ή εισιτήριο με ετικέτα ' + ETIKETA_EGKRISIS + ' που δεν έχεις πιάσει και δεν εξαρτάται από PR σε αναμονή, ή μισοτελειωμένη δουλειά που δεν περιμένει κανέναν) ⇒ κάν\' την, σε νέο κλάδο και worktree από το origin/main. Ως ' + MEGISTA_ANOIXTA_PR + ' ανοιχτά PR ανά λωρίδα.',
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

/** Η απόφαση του hook Stop. Επιστρέφει { exodos (JSON για το Claude Code ή null = σταματά), simeio (σημείο ζωής) }. */
export function apofasiStop({ L, seira, eisodos = {}, proigoumeno = null, pausi = false, tora = Date.now() }) {
  const e = seira != null && grammesLoridas(seira, L) != null ? epomeni(seira, L) : null;
  const grammi = e?.grammi || proigoumeno?.grammi || '';
  const ora = new Date(tora).toISOString();
  if (pausi) return { exodos: null, simeio: { lorida: L, ora, katastasi: 'pausi', logos: 'παύση από τον Γιώργο', grammi } };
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
  const logos = seira == null ? `δεν διαβάστηκε το ${ARXEIO_SEIRAS}` : '';
  return {
    exodos: { decision: 'block', reason: odigies(L, e) },
    simeio: { lorida: L, ora, katastasi: 'douleyei', logos, grammi, mplok: true, ...(proigoumeno?.anamoniApo ? { anamoniApo: proigoumeno.anamoniApo } : {}) },
  };
}

/** Οι γραμμές «ΕΓΚΡΙΘΗΚΕ» της λωρίδας (όλες, όχι μόνο η πρώτη: ΡΟΗ-03 = πιάνει και την επόμενη ανεξάρτητη). */
export const egkekrimenes = (seira, L) =>
  (seira != null ? grammesLoridas(seira, L) || [] : []).map(g => g.trim()).filter(g => /\|\s*ΕΓΚΡΙΘΗΚΕ[^|]*\|?\s*$/.test(g));

/** Η εικόνα της λωρίδας που συγκρίνεται: { egkekrimenes: [γραμμή], pr: { n: γραμμή απόφασης }, erotiseis: { n: eidos } }. */
export function eikona({ seira, L, pr = [], erotiseis = [], doulies = [] }) {
  return {
    egkekrimenes: [...egkekrimenes(seira, L), ...doulies.map(d => `#${d.n} ${d.titlos}`)],
    pr: Object.fromEntries(pr.map(p => [p.n, p.grammi])),
    erotiseis: Object.fromEntries(erotiseis.map(q => [q.n, q.eidos])),
  };
}

/** Τι άλλαξε από τη βάση, με σειρά προτεραιότητας (ΡΟΗ-03: πρώτα οι απαντήσεις στα PR, μετά οι ερωτήσεις, μετά νέα δουλειά).
 *  null = τίποτα. Μια απόφαση ΔΕΚΤΟ / ΑΝΑΜΟΝΗ δεν είναι γεγονός για τη λωρίδα (το merge το κάνει το bot). */
export function allagi(vasi, tora, repo) {
  for (const [n, g] of Object.entries(tora.pr)) {
    if (/^(ΑΛΛΑΓΕΣ|ΕΝΤΟΛΗ|MERGED|ΚΛΕΙΣΤΟ)/.test(g) && g !== vasi.pr?.[n]) return `PR ${repo}#${n} ${g}`;
  }
  for (const n of Object.keys(vasi.pr || {})) if (!(n in tora.pr)) return `PR ${repo}#${n} έκλεισε (MERGED ή ΚΛΕΙΣΤΟ: node ${SC}\\anamoni_apofasis.mjs ${repo.split('/')[1]} ${n} --mia)`;
  for (const [n, eidos] of Object.entries(tora.erotiseis)) if (eidos === 'APANTISI' && vasi.erotiseis?.[n] !== 'APANTISI') return `ΑΠΑΝΤΗΣΗ #${n}`;
  for (const n of Object.keys(vasi.erotiseis || {})) if (!(n in tora.erotiseis)) return `ΑΠΑΝΤΗΣΗ #${n}`;
  const nea = tora.egkekrimenes.find(g => !(vasi.egkekrimenes || []).includes(g));
  return nea ? `ΝΕΑ ΔΟΥΛΕΙΑ ${nea}` : null;
}

/** Το gh για τη λωρίδα: μόνο REST, με όριο χρόνου. trexe = άλλο spawnSync μόνο για δοκιμές. */
export function ghLoridas(L, trexe = spawnSync) {
  const repo = REPO_LORIDAS[L];
  const api = path => {
    const r = trexe('gh', ['api', path], { encoding: 'utf8', timeout: ORIO_GH_MS, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`gh api ${path}: ${(r.stderr || r.error?.message || '').trim().slice(0, 200)}`);
    return JSON.parse(r.stdout);
  };
  return {
    repo,
    /** Οι εγκεκριμένες δουλειές-εισιτήρια της λωρίδας (ετικέτες ${ETIKETA_LORIDAS} + ${ETIKETA_EGKRISIS}). */
    doulies: () => api(`repos/${repo}/issues?state=open&labels=${ETIKETA_LORIDAS[L]},${ETIKETA_EGKRISIS}&per_page=100`)
      .filter(i => !i.pull_request).map(i => ({ n: i.number, titlos: i.title, url: i.html_url })),
    /** Τα ανοιχτά PR της λωρίδας (όχι πρόχειρα, όχι κλάδοι claude/… του cloud) με τη γραμμή απόφασης του καθενός. */
    anoixtaPR: () => api(`repos/${repo}/pulls?state=open&per_page=100`)
      .filter(p => !p.draft && !String(p.head?.ref || '').startsWith('claude/'))
      .map(p => ({ n: p.number, titlos: p.title, klados: p.head?.ref, grammi: grammiPR(ghDiavase(repo, p.number)()) })),
    /** Οι ανοιχτές ερωτήσεις ΕΡΩΤ-01 της λωρίδας με την κατάστασή τους. */
    erotiseis: () => {
      const gh = ghErotiseis(undefined, trexe);
      return gh.anoixtes().filter(i => SIMANSI_EROTISIS.exec(String(i.body || ''))?.[1] === L)
        .map(i => ({ n: i.number, eidos: katastasiErotisis(i, gh.sxolia(i.number)).eidos }));
    },
  };
}

/** Bot εγκρίσεων: τα μηνύματα προς τον Γιώργο από τα σημεία ζωής. eidomena = Map(L → { grammi, kleidi }) της μνήμης του bot.
 *  Ένα μήνυμα ανά γεγονός (kleidi = κατάσταση + ώρα). Η πρώτη ανάγνωση μιας λωρίδας δεν βγάζει «νέα γραμμή». */
export function minymataLoridon(oles, eidomena, tora = Date.now()) {
  const out = [];
  for (const { L, s } of oles) {
    const prin = eidomena.get(L);
    const telos = s.katastasi === 'stamatise' || s.katastasi === 'anamoni-orio';
    const siopi = s.katastasi !== 'pausi' && !telos && tora - Date.parse(s.ora) > ORIO_SIOPIS_MS;
    const kleidi = telos ? `${s.katastasi}:${s.ora}` : siopi ? `siopi:${s.ora}` : '';
    if (prin && s.grammi && s.grammi !== prin.grammi) out.push(`▶️ Λωρίδα ${L}: νέα δουλειά\n${s.grammi}`);
    if (kleidi && kleidi !== prin?.kleidi) {
      out.push(s.katastasi === 'anamoni-orio'
        ? `💤 Λωρίδα ${L}: τίποτα εφικτό για ${Math.round(ORIO_ANAMONIS_MS / 60_000)}′, σταμάτησε για να μην καίει χρήση.\nΓράψτε «συνέχισε» στο VS Code της λωρίδας όταν υπάρχει δουλειά.`
        : s.katastasi === 'stamatise'
        ? `⛔ Λωρίδα ${L}: σταμάτησε (${s.logos || 'χωρίς αιτία'}).\nΑνοίξτε το VS Code της λωρίδας και γράψτε «συνέχισε».`
        : `⚠️ Λωρίδα ${L}: κανένα σημείο ζωής εδώ και ${Math.round((tora - Date.parse(s.ora)) / 60_000)}′ (κλειστό VS Code, όριο χρήσης ή κόλλημα;).`);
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
  try { minymata = minymataLoridon(d.mnimi.oles(), dokimi, (d.tora || Date.now)()); } catch (e) { d.log(`✗ λωρίδες: ${e.message}`); return ['sfalma']; }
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

async function cli([entoli, l], m = mnimiLoridon()) {
  const L = kanonikiLorida(l);
  if (!L) { console.error('Χρήση: node scripts/lorides.mjs stop|zoi|sfalma|pausi|xekina|anamoni|pr <Α|Β>'); return 1; }
  const prin = m.diavase(L);
  const ora = new Date().toISOString();
  const grammi = prin?.grammi || '';
  if (entoli === 'stop') {
    const { exodos, simeio } = apofasiStop({ L, seira: diavaseSeira(), eisodos: diavaseStdin(), proigoumeno: prin, pausi: m.pausi(L) });
    m.grapse(L, { ...simeio, vasi: simeio.katastasi === 'douleyei' ? prin?.vasi : undefined });   // η βάση της αναμονής μένει ως το επόμενο γεγονός
    if (exodos) process.stdout.write(JSON.stringify(exodos));
    return 0;
  }
  if (entoli === 'zoi') {
    // έλεγχοι και αναγνώσεις δεν είναι δουλειά: κρατούν τη βάση και τη μέτρηση της αναμονής· μόνο πραγματική δουλειά τις σβήνει
    const elegxos = ergaleioAnamonis(diavaseStdin());
    m.grapse(L, { lorida: L, ora, katastasi: elegxos && prin?.anamoniApo ? 'anamoni' : 'douleyei', logos: '', grammi,
      ...(elegxos ? { vasi: prin?.vasi, anamoniApo: prin?.anamoniApo } : {}) });
    return 0;
  }
  if (entoli === 'sfalma') {
    const e = diavaseStdin();
    m.grapse(L, { lorida: L, ora, katastasi: 'stamatise', logos: `σφάλμα: ${String(e.error || e.error_type || 'API / όριο χρήσης').slice(0, 200)}`, grammi });
    return 0;
  }
  if (entoli === 'pausi') { m.valePausi(L, true); m.grapse(L, { lorida: L, ora, katastasi: 'pausi', logos: 'παύση', grammi }); return 0; }
  if (entoli === 'xekina') {
    // «σταμάτα» / «στοπ» / «παύση» ⇒ παύση ΑΠΟ ΤΟ HOOK (όχι από την υπακοή του μοντέλου)· κάθε άλλο μήνυμα τη σβήνει
    const stamata = LEXI_DIAKOPIS.test(String(diavaseStdin().prompt || ''));
    m.valePausi(L, stamata);
    m.grapse(L, { lorida: L, ora, katastasi: stamata ? 'pausi' : 'douleyei', logos: stamata ? 'παύση από τον Γιώργο' : '', grammi });
    return 0;
  }
  const gh = ghLoridas(L);
  if (entoli === 'pr') {
    const pr = gh.anoixtaPR();
    console.log(pr.length ? pr.map(p => `#${p.n} (${p.klados}) ${p.grammi}`).join('\n') : `κανένα ανοιχτό PR της λωρίδας στο ${gh.repo}`);
    if (pr.length >= MEGISTA_ANOIXTA_PR) console.log(`ΟΡΙΟ: ${pr.length} ανοιχτά PR (όριο ${MEGISTA_ANOIXTA_PR}) ⇒ όχι νέο PR, μόνο διορθώσεις ή αναμονή.`);
    const doulies = gh.doulies();
    console.log(doulies.length ? `Εγκεκριμένες δουλειές (εισιτήρια):\n${doulies.map(d => `#${d.n} ${d.titlos} ${d.url}`).join('\n')}` : 'καμία εγκεκριμένη δουλειά-εισιτήριο');
    return 0;
  }
  if (entoli === 'anamoni') {
    let gegonos = null;
    let vasi = prin?.vasi || null;
    const anamoniApo = new Date().toISOString();
    await anamene({
      diavase: () => {
        const tora = eikona({ seira: diavaseSeira(), L, pr: gh.anoixtaPR(), erotiseis: gh.erotiseis(), doulies: gh.doulies() });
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
