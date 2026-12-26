// Αναμονή της απόφασης του Claude σε ένα PR (ΡΟΗ-02, σύστημα «pull»): η λωρίδα του VS Code, μετά το ΣΤΟΠ, ρωτά το GitHub
// (μόνο REST, `gh api`) κάθε 60'' και μαθαίνει μόνη της τι ακολουθεί, χωρίς να της επικολλήσει κείμενο ο Γιώργος.
//   node scripts/anamoni_apofasis.mjs <repository> <PR> [λωρίδα]
//   π.χ. node scripts/anamoni_apofasis.mjs pagonis-bim 50 Α
//   node scripts/anamoni_apofasis.mjs <repository> <PR> [λωρίδα] --mia   μία ερώτηση, χωρίς αναμονή (ΡΟΗ-03)
// Τυπώνει ΜΙΑ γραμμή και τερματίζει μόνο του, το πολύ σε 9' (όριο του εργαλείου της λωρίδας· Κ-102):
//   ΔΕΚΤΟ sha=…                  ετικέτα elegxthike-claude ΚΑΙ σήμανση «dekto» του Claude για το ΤΡΕΧΟΝ head
//   ΑΛΛΑΓΕΣ sha=… σχόλιο=<url>   σήμανση «allages» του Claude για το τρέχον head (η πιο πρόσφατη σήμανση μετρά)
//   ΕΝΤΟΛΗ τι=… sha=… σχόλιο=<url>  εντολή του bot εγκρίσεων για το τρέχον head (ΠΥΛΗ-04): kokkinoi = κόκκινοι έλεγχοι,
//                                merge = το merge απέτυχε (π.χ. σύγκρουση) ⇒ διόρθωση κατά το σχόλιο → νέο commit
//   MERGED sha=…                 έγινε merge
//   ΚΛΕΙΣΤΟ                      έκλεισε χωρίς merge
//   ΑΝΑΜΟΝΗ                      τίποτα ακόμη: η λωρίδα ξανακαλεί
//   ΑΝΑΜΟΝΗ ΟΡΙΟ-60′ telegram=…  συνολικά πάνω από 60' για την ίδια έκδοση: ΕΝΑ μήνυμα Telegram στον Γιώργο, κωδικός εξόδου 2
//                                ⇒ η λωρίδα κάνει ΣΤΟΠ (όχι σιωπή)
// Η σήμανση είναι η πρώτη γραμμή κάθε σχολίου ελέγχου του Claude: <!-- elegxos-claude apofasi=dekto|allages sha=<40 ψηφία> -->
// Σήμανση για παλιό SHA αγνοείται (ο έλεγχος ισχύει μόνο για την έκδοση που είδε, όπως η ετικέτα στην ΠΥΛΗ-01).
// Μετράνε μόνο σχόλια μελών του repository (OWNER / MEMBER / COLLABORATOR).
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APOTHETIRIA, ENTOLES, ENTOLES_LORIDAS, ETIKETES, SIMANSI_AKYROSIS, SIMANSI_ENTOLIS, synopsiElegxon } from './egkriseis_koina.mjs';

export const KATHE_MS = 60_000;
export const ORIO_KLISIS_MS = 9 * 60_000;
export const ORIO_SYNOLIKO_MS = 60 * 60_000;
const ORIO_GH_MS = 60_000;
const MELI = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
const SIMANSI = /^\s*<!--\s*elegxos-claude\s+apofasi=(dekto|allages)\s+sha=([0-9a-f]{40})\s*-->/;
const SIMANSI_KATHE = /^\s*<!--\s*elegxos-claude\s+apofasi=([\w-]+)(?:\s+sha=([0-9a-f]{40})\b)?/;

/** «pagonis-bim» ή «YorgosPag/pagonis-bim» → το πλήρες όνομα· ΜΟΝΟ τα repositories του bot (APOTHETIRIA), αλλιώς null. */
export function plirisRepo(onoma) {
  const s = String(onoma || '');
  return Object.values(APOTHETIRIA).find(r => r === s || r.split('/')[1] === s) || null;
}

/** «Α» / «A» → «Α», «Β» / «B» → «Β» (ελληνικά στα αρχεία, λατινικά δεκτά στη γραμμή εντολών)· αλλιώς null. */
export const kanonikiLorida = l => ({ 'Α': 'Α', A: 'Α', 'Β': 'Β', B: 'Β' })[String(l || '').trim().toUpperCase()] || null;

/** Η απόφαση από το PR του REST (`pulls/{n}`) και τα σχόλια ([{body, html_url, created_at, author_association}]).
 *  elegxoi (προαιρετικά) = τα check-runs του head: αν δοθούν και ΔΕΝ είναι πια κόκκινα, η εντολή «kokkinoi» έχει
 *  μπαγιατέψει (οι έλεγχοι ξανάτρεξαν στο ίδιο sha) και αγνοείται. Χωρίς αυτά: η εντολή ισχύει (όπως πριν). */
export function apofasi(pr, sxolia = [], elegxoi = null) {
  const sha = pr?.head?.sha || null;
  if (pr?.merged || pr?.merged_at) return { eidos: 'MERGED', sha };
  if (pr?.state === 'closed') return { eidos: 'KLEISTO', sha };
  const melon = (sxolia || []).filter(s => MELI.has(String(s?.author_association || '').toUpperCase()));
  const teleytaiaMe = regex => melon
    .map(s => ({ m: regex.exec(String(s?.body || '')), s }))
    .filter(({ m }) => m && m[2] === sha)
    .sort((a, b) => String(a.s.created_at || '').localeCompare(String(b.s.created_at || '')))
    .at(-1);
  const teleytaia = teleytaiaMe(SIMANSI);
  if (teleytaia?.m[1] === 'allages') return { eidos: 'ALLAGES', sha, url: teleytaia.s.html_url || '' };
  // ΠΥΛΗ-04: εντολή του bot εγκρίσεων για το ΤΡΕΧΟΝ head (κόκκινοι έλεγχοι, merge που απέτυχε)· μετά τις «αλλαγές» του Claude
  const entoli = teleytaiaMe(SIMANSI_ENTOLIS);
  const mpagiatiki = entoli?.m[1] === ENTOLES.kokkinoi && Array.isArray(elegxoi) && synopsiElegxon(elegxoi).katastasi !== 'kokkino';
  if (entoli && ENTOLES_LORIDAS.includes(entoli.m[1]) && !mpagiatiki) return { eidos: 'ENTOLI', ti: entoli.m[1], sha, url: entoli.s.html_url || '' };
  if (!teleytaia) return { eidos: 'ANAMONI', sha };
  const etiketa = (pr.labels || []).some(l => (l?.name ?? l) === ETIKETES.elegxthike);
  return { eidos: etiketa ? 'DEKTO' : 'ANAMONI', sha };
}

/** ΠΥΛΗ-04: οι μόνιμες ακυρώσεις εγκρίσεων σε αναμονή («Απορρίπτω») από τα σχόλια μελών: οι ώρες eos (ms). */
export function akyromenesAnamones(sxolia = []) {
  return (sxolia || [])
    .filter(s => MELI.has(String(s?.author_association || '').toUpperCase()))
    .map(s => SIMANSI_AKYROSIS.exec(String(s?.body || '')))
    .filter(Boolean)
    .map(m => Number(m[1]));
}

/** ΡΟΗ-03: η απόφαση της ΤΕΛΕΥΤΑΙΑΣ σήμανσης «elegxos-claude» μέλους, για οποιοδήποτε sha και οποιαδήποτε απόφαση
 *  (και «anamoni» = κρατημένο για τον Γιώργο)· null αν δεν υπάρχει. Το χρησιμοποιεί το όριο ανοιχτών PR των λωρίδων. */
const teleytaia = sxolia => {
  const t = (sxolia || [])
    .filter(s => MELI.has(String(s?.author_association || '').toUpperCase()))
    .map(s => ({ m: SIMANSI_KATHE.exec(String(s?.body || '')), s }))
    .filter(({ m }) => m)
    .sort((a, b) => String(a.s.created_at || '').localeCompare(String(b.s.created_at || '')))
    .at(-1);
  return { ti: t?.m[1] ?? null, sha: t?.m[2] ?? null };
};
export const teleytaiaSimansi = (sxolia = []) => teleytaia(sxolia).ti;
/** Για ποιο sha γράφτηκε η τελευταία σήμανση· null = άγνωστο, άρα δεν μεταφέρεται (ΠΥΛΗ-08, εισιτήριο 951). */
export const shaTeleytaiasSimansis = (sxolia = []) => teleytaia(sxolia).sha;

export function grammi(a) {
  if (a.eidos === 'DEKTO') return `ΔΕΚΤΟ sha=${a.sha}`;
  if (a.eidos === 'ALLAGES') return `ΑΛΛΑΓΕΣ sha=${a.sha} σχόλιο=${a.url}`;
  if (a.eidos === 'ENTOLI') return `ΕΝΤΟΛΗ τι=${a.ti} sha=${a.sha} σχόλιο=${a.url}`;
  if (a.eidos === 'MERGED') return `MERGED sha=${a.sha}`;
  if (a.eidos === 'KLEISTO') return 'ΚΛΕΙΣΤΟ';
  return 'ΑΝΑΜΟΝΗ';
}

/** Ρωτά κάθε `kathe` ms ώσπου να υπάρξει απόφαση ή να μη χωρά άλλος γύρος στο `orio`. Σφάλμα ανάγνωσης = ΑΝΑΜΟΝΗ
 *  (ξαναδοκιμάζει στον επόμενο γύρο). Δεν αφήνει χρονόμετρο ανοιχτό: τελειώνει ⇒ η διεργασία μπορεί να βγει. */
export async function anamene({ diavase, tora = Date.now, kimisou = ms => new Promise(r => setTimeout(r, ms)),
  kathe = KATHE_MS, orio = ORIO_KLISIS_MS, log = () => {} }) {
  const arxi = tora();
  for (;;) {
    let a;
    try { a = await diavase(); } catch (e) { log(`ανάγνωση GitHub: ${e.message}`); a = { eidos: 'ANAMONI', sha: null }; }
    if (a.eidos !== 'ANAMONI' || tora() - arxi + kathe > orio) return a;
    await kimisou(kathe);
  }
}

/** Μία κλήση: αναμονή έως 9', και μέτρηση του ΣΥΝΟΛΙΚΟΥ χρόνου ανάμεσα στις κλήσεις μέσω μνήμης ({sha, arxi, eidopoiithike}).
 *  Νέα έκδοση (άλλο sha) ⇒ νέα μέτρηση. Απόφαση ⇒ η μνήμη σβήνει. */
export async function kyrio({ repo, n, lorida, diavase, mnimi, steile, tora = Date.now, kimisou, kathe = KATHE_MS,
  orioKlisis = ORIO_KLISIS_MS, orioSynoliko = ORIO_SYNOLIKO_MS, log = () => {} }) {
  const t0 = tora();
  const m = mnimi.diavase();
  const ypoloipo = m ? Math.max(0, m.arxi + orioSynoliko - t0) : orioSynoliko;
  const a = await anamene({ diavase, tora, kimisou, kathe, orio: Math.min(orioKlisis, ypoloipo), log });
  if (a.eidos !== 'ANAMONI') { mnimi.svise(); return { grammi: grammi(a), kodikos: 0 }; }
  const idia = m && (!a.sha || !m.sha || a.sha === m.sha);
  const neo = { sha: a.sha || m?.sha || null, arxi: idia ? m.arxi : t0, eidopoiithike: idia ? !!m.eidopoiithike : false };
  if (tora() - neo.arxi < orioSynoliko) { mnimi.grapse(neo); return { grammi: 'ΑΝΑΜΟΝΗ', kodikos: 0 }; }
  let telegram = 'ήδη';
  if (!neo.eidopoiithike) {
    const lept = Math.round(orioSynoliko / 60_000);
    try {
      await steile(`⏰ Λωρίδα ${lorida || '?'}: περιμένω έλεγχο Claude στο PR #${n} (${repo.split('/')[1]}) πάνω από ${lept}′.\nhttps://github.com/${repo}/pull/${n}`);
      neo.eidopoiithike = true;
      telegram = 'στάλθηκε';
    } catch (e) { log(`Telegram: ${e.message}`); telegram = 'απέτυχε'; }
  }
  mnimi.grapse(neo);
  return { grammi: `ΑΝΑΜΟΝΗ ΟΡΙΟ-60′ telegram=${telegram}`, kodikos: 2 };
}

/** Ανάγνωση από το GitHub (μόνο REST, μέσω `gh api`, με όριο χρόνου σε κάθε κλήση). */
export function ghDiavase(repo, n, trexe = spawnSync) {
  const api = args => {
    const r = trexe('gh', ['api', ...args], { encoding: 'utf8', timeout: ORIO_GH_MS, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`gh api ${args.at(-1)}: ${(r.stderr || r.error?.message || '').trim().slice(0, 200)}`);
    return JSON.parse(r.stdout);
  };
  return () => {
    const pr = api([`repos/${repo}/pulls/${n}`]);
    const sxolia = api(['--paginate', '--slurp', `repos/${repo}/issues/${n}/comments?per_page=100`]).flat();
    const kritikes = api(['--paginate', '--slurp', `repos/${repo}/pulls/${n}/reviews?per_page=100`]).flat()
      .map(k => ({ body: k.body, html_url: k.html_url, created_at: k.submitted_at, author_association: k.author_association }));
    // το bot εγκρίσεων κοιτά και τις μόνιμες ακυρώσεις (η λωρίδα αγνοεί το πεδίο)
    const akyromenes = akyromenesAnamones(sxolia);
    // ΡΟΗ-03: και η τελευταία σήμανση του Claude + οι ετικέτες (όριο ανοιχτών PR: τα κρατημένα για τον Γιώργο δεν μετρούν)
    const extra = { akyromenes, simansi: teleytaiaSimansi([...sxolia, ...kritikes]), simansiSha: shaTeleytaiasSimansis([...sxolia, ...kritikes]), etiketes: (pr.labels || []).map(l => l?.name ?? l) };
    const a = { ...apofasi(pr, [...sxolia, ...kritikes]), ...extra };
    if (a.eidos !== 'ENTOLI' || a.ti !== ENTOLES.kokkinoi) return a;
    // μόνο τότε μία κλήση ακόμη: ισχύει ακόμη το «κόκκινοι»; (άγνωστο = ισχύει)
    let elegxoi = null;
    try { elegxoi = api(['--paginate', '--slurp', `repos/${repo}/commits/${a.sha}/check-runs?per_page=100`]).flatMap(s => s.check_runs || []); } catch { /* */ }
    return { ...apofasi(pr, [...sxolia, ...kritikes], elegxoi), ...extra };
  };
}

/** Η μνήμη του συνολικού χρόνου, ανά repository και PR, στο %LOCALAPPDATA%\Pagonis\anamoni (ποτέ στο repository). */
export function mnimiAnamonis(fakelos, repo, n) {
  const arxeio = join(fakelos, `${repo.replace('/', '_')}_${n}.json`);
  return {
    diavase: () => { try { return JSON.parse(readFileSync(arxeio, 'utf8')); } catch { return null; } },
    grapse: s => { mkdirSync(fakelos, { recursive: true }); writeFileSync(arxeio, JSON.stringify(s)); },
    svise: () => rmSync(arxeio, { force: true }),
  };
}

/** ΡΟΗ-03: `--mia` = μία ερώτηση, μία γραμμή, έξοδος σε δευτερόλεπτα (χωρίς αναμονή, χωρίς μέτρηση 60′): η λωρίδα
 *  κοιτά τα ανοιχτά PR της σε φυσικά σημεία και δεν περιμένει. Σφάλμα ανάγνωσης = ΑΝΑΜΟΝΗ (όπως στον βρόχο). */
export function miaFora(diavase, log = () => {}) {
  try { return grammi(diavase()); } catch (e) { log(`ανάγνωση GitHub: ${e.message}`); return 'ΑΝΑΜΟΝΗ'; }
}

async function cli(args) {
  const mia = args.includes('--mia');
  const [onoma, arithmos, l] = args.filter(a => a !== '--mia');
  const repo = plirisRepo(onoma);
  const n = Number(arithmos);
  if (!repo || !Number.isInteger(n) || n < 1 || (l != null && !kanonikiLorida(l))) {
    console.error('Χρήση: node scripts/anamoni_apofasis.mjs <pagonis-elegxoi|pagonis-bim> <αριθμός PR> [Α|Β] [--mia]');
    return 1;
  }
  if (mia) { console.log(miaFora(ghDiavase(repo, n), m => console.error(m))); return 0; }
  const { FAKELOS, steileStonGiorgo } = await import('./egkriseis_telegram.mjs');
  const { grammi: g, kodikos } = await kyrio({
    repo, n, lorida: kanonikiLorida(l), diavase: ghDiavase(repo, n), steile: steileStonGiorgo,
    mnimi: mnimiAnamonis(join(FAKELOS, 'anamoni'), repo, n), log: m => console.error(m),
  });
  console.log(g);
  return kodikos;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  cli(process.argv.slice(2)).then(k => { process.exitCode = k; }, e => { console.error(`✗ ${e.message}`); process.exitCode = 1; });
}
