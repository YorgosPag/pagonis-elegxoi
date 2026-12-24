// ΜΗΤΡ-ΕΡΓ-01 (#688): μητρώο ολοκληρωμένων PR / εισιτηρίων, παραγόμενο από το GitHub (η μία πηγή αλήθειας).
// Δεν κρατιέται χειροποίητη λίστα και δεν γράφεται τίποτα στο git: το body ενός καρφιτσωμένου εισιτηρίου
// (ετικέτα `mitroo-ergasion`) ξαναγράφεται ολόκληρο, idempotent, όπως το «Dependency Dashboard» του Renovate.
// Στο body μπαίνουν ΜΟΝΟ αριθμοί και τίτλοι PR (κανένα δεδομένο έργου).
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { trexeAsync } from './gh_async.mjs';

export const REPOS = ['YorgosPag/pagonis-elegxoi', 'YorgosPag/pagonis-bim'];
export const REPO_MITROO = 'YorgosPag/pagonis-elegxoi';
export const ETIKETA_MITROO = 'mitroo-ergasion';
export const TITLOS_MITROO = 'ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ';
export const PLITHOS_PR = 200;
/** Όριο μεγέθους του body (το GitHub δέχεται έως 65.536 χαρακτήρες). */
export const ORIO_BODY = 60_000;
/** Κάθε πότε ξαναγράφεται το μητρώο από τον βρόχο του bot (για τα merge από το web)· idempotent. */
export const KATHE_MITROO_MS = 15 * 60_000;
const ONOMA = repo => (repo === 'YorgosPag/pagonis-bim' ? 'bim' : 'elegxoi');

/** Εισιτήρια που κλείνει ένα PR («Closes #n», «Fixes #n», «Resolves #n»), μοναδικά και ταξινομημένα. */
export function eisitiria(soma) {
  const s = new Set();
  for (const m of String(soma || '').matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s*#(\d+)/gi)) s.add(Number(m[1]));
  return [...s].sort((a, b) => a - b);
}

const lorida = etiketes => (etiketes || []).map(e => (typeof e === 'string' ? e : e.name)).find(e => /^lorida-/.test(e))?.replace('lorida-', '').toUpperCase() ?? '—';
/** Τίτλος PR με ασφάλεια: χωρίς `|` (πίνακας), `<` (σχόλιο HTML), `@` (ειδοποίηση) και `#n` (αυτόματος σύνδεσμος). */
const kelia = t => String(t || '').replace(/\|/g, '/').replace(/</g, '&lt;').replace(/@/g, '@\u200b').replace(/#(?=\d)/g, '#\u200b')
  .replace(/\s+/g, ' ').trim();
/** Αριθμός σε backticks, χωρίς αυτόματο σύνδεσμο: `elegxoi#n` / `bim#n`. */
const arithmos = (repo, n) => `\`${ONOMA(repo)}#${n}\``;

/** Καθαρή συνάρτηση: λίστα merged PR (και των δύο repos) → κείμενο Markdown, ανά μήνα, νεότερα πρώτα. */
export function ftiaxeBody(prs, { orio = ORIO_BODY } = {}) {
  const list = (prs || []).filter(p => p && p.mergedAt).sort((a, b) =>
    b.mergedAt.localeCompare(a.mergedAt) || a.repo.localeCompare(b.repo) || b.number - a.number);
  const anazitisi = REPOS.map(r => `[${ONOMA(r)}](https://github.com/${r}/pulls?q=${encodeURIComponent('is:pr is:merged')})`).join(' · ');
  const kefalida = ['<!-- Παράγεται από scripts/mitroo_ergasion.mjs. Μην το αλλάζεις με το χέρι: ξαναγράφεται μετά από κάθε merge. -->',
    `Αναζήτηση όλων των merged PR: ${anazitisi}.`];
  // Όριο μεγέθους: κρατιούνται τα νεότερα· το πλήθος λέει πάντα την αλήθεια («τελευταία N»).
  const kratise = [];
  let megethos = kefalida.join('\n').length + 300;
  let n = 0;
  let minas = '';
  for (const p of list) {
    const m = p.mergedAt.slice(0, 7);
    const ei = eisitiria(p.body);
    const grammi = `| ${ONOMA(p.repo)} | ${arithmos(p.repo, p.number)} | ${p.mergedAt.slice(0, 10)} | ${ei.length ? ei.map(x => arithmos(p.repo, x)).join(', ') : '—'} | ${lorida(p.labels)} | ${kelia(p.title)} |`;
    const kefalidaMina = m !== minas ? ['', `## ${m}`, '', '| Repo | PR | Ημ/νία | Εισιτήρια | Λωρίδα | Τίτλος |', '|---|---|---|---|---|---|'] : [];
    const kostos = [...kefalidaMina, grammi].join('\n').length + 1;
    if (megethos + kostos > orio) break;
    megethos += kostos;
    kratise.push(...kefalidaMina, grammi);
    minas = m;
    n += 1;
  }
  const synolo = list.length;
  const plithos = n === synolo ? `Ολοκληρωμένα PR: ${n}.` : `Ολοκληρωμένα PR: τελευταία ${n} από ${synolo} (παλαιότερα: αναζήτηση παραπάνω).`;
  return [...kefalida, plithos, ...kratise].join('\n').trimEnd() + '\n';
}

async function gh(trexe, args) {
  const r = await trexe('gh', args, { windowsHide: true, timeout: 60_000 });
  if (r.status !== 0) throw new Error(`gh ${args.slice(0, 2).join(' ')}: ${(r.stderr || r.error?.message || '').trim()}`);
  return r.stdout;
}

/** Τα merged PR όλων των repos. */
export async function diavasePR(trexe = trexeAsync, repos = REPOS) {
  const out = [];
  for (const repo of repos) {
    const j = JSON.parse(await gh(trexe, ['pr', 'list', '-R', repo, '--state', 'merged', '--limit', String(PLITHOS_PR),
      '--json', 'number,title,mergedAt,body,labels']));
    for (const p of j) out.push({ ...p, repo });
  }
  return out;
}

/** Γράφει το body σε προσωρινό αρχείο (--body-file): ως όρισμα θα ξεπερνούσε το όριο των 32.767 χαρακτήρων των Windows. */
async function meBodyFile(body, xrisi) {
  const fakelos = mkdtempSync(join(tmpdir(), 'mitroo-'));
  try {
    const arxeio = join(fakelos, 'body.md');
    writeFileSync(arxeio, body, 'utf8');
    return await xrisi(arxeio);
  } finally { rmSync(fakelos, { recursive: true, force: true }); }
}

/** Ξαναγράφει το body του εισιτηρίου του μητρώου (το δημιουργεί αν λείπει). Δεν πετά ποτέ: { ok, ... }·
 *  σφάλμα ⇒ { ok: false, sfalma }, ώστε ένα merge να μη στέκεται ποτέ εξαιτίας του μητρώου. */
export async function enimeroseMitroo({ trexe = trexeAsync, log = () => {} } = {}) {
  try {
    const body = ftiaxeBody(await diavasePR(trexe));
    const lista = JSON.parse(await gh(trexe, ['issue', 'list', '-R', REPO_MITROO, '--label', ETIKETA_MITROO, '--state', 'open',
      '--json', 'number,title,body', '--limit', '20']));
    const iparxon = lista.find(i => i.title === TITLOS_MITROO);   // ετικέτα ΚΑΙ τίτλος
    if (!iparxon) {
      // Αν η ετικέτα υπάρχει ήδη, το `label create` αποτυγχάνει· αγνοείται σκόπιμα και το `issue create` είναι αυτό που μετρά.
      await trexe('gh', ['label', 'create', ETIKETA_MITROO, '-R', REPO_MITROO, '--color', 'ededed',
        '--description', 'Παραγόμενο μητρώο ολοκληρωμένων (όχι με το χέρι)'], { windowsHide: true, timeout: 60_000 });
      const url = (await meBodyFile(body, arxeio => gh(trexe, ['issue', 'create', '-R', REPO_MITROO, '--title', TITLOS_MITROO,
        '--label', ETIKETA_MITROO, '--body-file', arxeio]))).trim();
      log(`μητρώο εργασιών: δημιουργήθηκε ${url}`);
      return { ok: true, allage: 'dimiourgia', url };
    }
    const { number, body: palio } = iparxon;
    if ((palio || '').replace(/\r\n/g, '\n').trimEnd() === body.trimEnd()) return { ok: true, allage: 'kamia', number };
    await meBodyFile(body, arxeio => gh(trexe, ['issue', 'edit', String(number), '-R', REPO_MITROO, '--body-file', arxeio]));
    return { ok: true, allage: 'enimerosi', number };
  } catch (e) {
    log(`μητρώο εργασιών: ${e.message}`);
    return { ok: false, sfalma: e.message };
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (process.argv[2] === 'body') console.log(ftiaxeBody(await diavasePR()));
  else {
    const r = await enimeroseMitroo({ log: m => console.error(m) });
    console.log(JSON.stringify(r));
    process.exitCode = r.ok ? 0 : 1;
  }
}
