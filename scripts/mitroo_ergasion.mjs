// ΜΗΤΡ-ΕΡΓ-01 (#688): μητρώο ολοκληρωμένων PR / εισιτηρίων, παραγόμενο από το GitHub (η μία πηγή αλήθειας).
// Δεν κρατιέται χειροποίητη λίστα και δεν γράφεται τίποτα στο git: το body ενός καρφιτσωμένου εισιτηρίου
// (ετικέτα `mitroo-ergasion`) ξαναγράφεται ολόκληρο, idempotent, όπως το «Dependency Dashboard» του Renovate.
// Στο body μπαίνουν ΜΟΝΟ αριθμοί και τίτλοι PR (κανένα δεδομένο έργου).
import { pathToFileURL } from 'node:url';
import { trexeAsync } from './gh_async.mjs';

export const REPOS = ['YorgosPag/pagonis-elegxoi', 'YorgosPag/pagonis-bim'];
export const REPO_MITROO = 'YorgosPag/pagonis-elegxoi';
export const ETIKETA_MITROO = 'mitroo-ergasion';
export const TITLOS_MITROO = 'ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ';
export const PLITHOS_PR = 200;

/** Εισιτήρια που κλείνει ένα PR («Closes #n», «Fixes #n», «Resolves #n»), μοναδικά και ταξινομημένα. */
export function eisitiria(soma) {
  const s = new Set();
  for (const m of String(soma || '').matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s*#(\d+)/gi)) s.add(Number(m[1]));
  return [...s].sort((a, b) => a - b);
}

const lorida = etiketes => (etiketes || []).map(e => (typeof e === 'string' ? e : e.name)).find(e => /^lorida-/.test(e))?.replace('lorida-', '').toUpperCase() ?? '—';
const kelia = t => String(t || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

/** Καθαρή συνάρτηση: λίστα merged PR (και των δύο repos) → κείμενο Markdown, ανά μήνα, νεότερα πρώτα. */
export function ftiaxeBody(prs) {
  const list = (prs || []).filter(p => p && p.mergedAt).sort((a, b) =>
    b.mergedAt.localeCompare(a.mergedAt) || a.repo.localeCompare(b.repo) || b.number - a.number);
  const out = ['<!-- Παράγεται από scripts/mitroo_ergasion.mjs. Μην το αλλάζεις με το χέρι: ξαναγράφεται μετά από κάθε merge. -->',
    `Ολοκληρωμένα PR: ${list.length}.`];
  let minas = '';
  for (const p of list) {
    const m = p.mergedAt.slice(0, 7);
    if (m !== minas) {
      minas = m;
      out.push('', `## ${m}`, '', '| Repo | PR | Ημ/νία | Εισιτήρια | Λωρίδα | Τίτλος |', '|---|---|---|---|---|---|');
    }
    const ei = eisitiria(p.body);
    out.push(`| ${p.repo.split('/').pop()} | #${p.number} | ${p.mergedAt.slice(0, 10)} | ${ei.length ? ei.map(n => `#${n}`).join(', ') : '—'} | ${lorida(p.labels)} | ${kelia(p.title)} |`);
  }
  return out.join('\n') + '\n';
}

async function gh(trexe, args) {
  const r = await trexe('gh', args, { timeout: 60_000 });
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

/** Ξαναγράφει το body του εισιτηρίου του μητρώου (το δημιουργεί αν λείπει). Δεν πετά ποτέ: { ok, ... }·
 *  σφάλμα ⇒ { ok: false, sfalma }, ώστε ένα merge να μη στέκεται ποτέ εξαιτίας του μητρώου. */
export async function enimeroseMitroo({ trexe = trexeAsync, log = () => {} } = {}) {
  try {
    const body = ftiaxeBody(await diavasePR(trexe));
    const lista = JSON.parse(await gh(trexe, ['issue', 'list', '-R', REPO_MITROO, '--label', ETIKETA_MITROO, '--state', 'open',
      '--json', 'number,body', '--limit', '1']));
    if (!lista.length) {
      await trexe('gh', ['label', 'create', ETIKETA_MITROO, '-R', REPO_MITROO, '--color', 'ededed',
        '--description', 'Παραγόμενο μητρώο ολοκληρωμένων (όχι με το χέρι)'], { timeout: 60_000 });
      const url = (await gh(trexe, ['issue', 'create', '-R', REPO_MITROO, '--title', TITLOS_MITROO, '--label', ETIKETA_MITROO,
        '--body', body])).trim();
      log(`μητρώο εργασιών: δημιουργήθηκε ${url}`);
      return { ok: true, allage: 'dimiourgia', url };
    }
    const { number, body: palio } = lista[0];
    if ((palio || '').replace(/\r\n/g, '\n') === body) return { ok: true, allage: 'kamia', number };
    await gh(trexe, ['issue', 'edit', String(number), '-R', REPO_MITROO, '--body', body]);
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
