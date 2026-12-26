// ΜΗΤΡ-ΕΡΓ-01: μητρώο ολοκληρωμένων PR / εισιτηρίων, παραγόμενο από το GitHub (η μία πηγή αλήθειας).
// Δεν κρατιέται χειροποίητη λίστα και δεν γράφεται τίποτα στο git: το body ενός καρφιτσωμένου εισιτηρίου
// (ετικέτα `mitroo-ergasion`) ξαναγράφεται ολόκληρο, idempotent, όπως το «Dependency Dashboard» του Renovate.
// Στο body μπαίνουν ΜΟΝΟ αριθμοί και τίτλοι PR / εισιτηρίων (κανένα δεδομένο έργου).
// ΜΗΤΡ-ΕΡΓ-02: στην αρχή ΠΑΝΤΑ σύνοψη ανά repo (πλήθος ανοιχτών / κλειστών εισιτηρίων και PR) και λίστα των ανοιχτών.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { trexeAsync } from './gh_async.mjs';
import { katataxiDoulion } from './lorides.mjs';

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

const onomataEtiketon = etiketes => (etiketes || []).map(e => (typeof e === 'string' ? e : e?.name)).filter(Boolean);
const lorida = etiketes => onomataEtiketon(etiketes).find(e => /^lorida-/.test(e))?.replace('lorida-', '').toUpperCase() ?? '—';
export const ETIKETA_EGKEKRIMENI = 'egkekrimeni-doulia';
export const ETIKETA_ANAMONI = 'anamoni-egkrisis';
/** Κατάσταση ανοιχτού εισιτηρίου από τις ετικέτες. */
export function katastasiEisitiriou(etiketes) {
  const e = onomataEtiketon(etiketes);
  return e.includes(ETIKETA_EGKEKRIMENI) ? 'εγκεκριμένο' : e.includes(ETIKETA_ANAMONI) ? 'αναμονή έγκρισης' : '—';
}
/** Κατάσταση ανοιχτού PR από τις ετικέτες: ΔΕΚΤΟ (`elegxthike-claude`) ⇒ περιμένει «Εγκρίνω»· αλλιώς περιμένει έλεγχο. */
export function katastasiPR(etiketes, isDraft = false) {
  const e = onomataEtiketon(etiketes);
  if (e.includes('egkrithike')) return 'εγκρίθηκε, προς merge';
  if (e.includes('aporrifthike')) return 'απορρίφθηκε';
  if (e.includes('elegxthike-claude')) return 'ΔΕΚΤΟ · περιμένει «Εγκρίνω»';
  return isDraft ? 'πρόχειρο' : 'περιμένει έλεγχο';
}
/** Τίτλος PR με ασφάλεια: χωρίς `|` (πίνακας), `<` (σχόλιο HTML), `@` (ειδοποίηση) και `#n` (αυτόματος σύνδεσμος). */
export const kelia = t => String(t || '').replace(/\|/g, '/').replace(/</g, '&lt;').replace(/@/g, '@\u200b').replace(/#(?=\d)/g, '#\u200b')
  .replace(/\s+/g, ' ').trim();
/** Αριθμός σε backticks, χωρίς αυτόματο σύνδεσμο: `elegxoi#n` / `bim#n`. */
export const arithmos = (repo, n) => `\`${ONOMA(repo)}#${n}\``;

/** Καθαρή συνάρτηση: λίστα merged PR (και των δύο repos) → κείμενο Markdown, ανά μήνα, νεότερα πρώτα. */
export function ftiaxeBody(prs, { orio = ORIO_BODY, anoixta = null } = {}) {
  const list = (prs || []).filter(p => p && p.mergedAt).sort((a, b) =>
    b.mergedAt.localeCompare(a.mergedAt) || a.repo.localeCompare(b.repo) || b.number - a.number);
  const anazitisi = REPOS.map(r => `[${ONOMA(r)}](https://github.com/${r}/pulls?q=${encodeURIComponent('is:pr is:merged')})`).join(' · ');
  const kefalida = ['<!-- Παράγεται από scripts/mitroo_ergasion.mjs. Μην το αλλάζεις με το χέρι: ξαναγράφεται σε κάθε κύκλο του bot και μετά από κάθε merge. -->',
    `Αναζήτηση όλων των merged PR: ${anazitisi}.`];
  const panw = anoixta ? ftiaxeAnoixta(anoixta, { orio: Math.floor(orio / 2) }) : [];
  kefalida.push(...panw, '', '## Ολοκληρωμένα', '');
  // Όριο μεγέθους: κρατιούνται τα νεότερα· το πλήθος λέει πάντα την αλήθεια («τελευταία N»).
  const kratise = [];
  let megethos = kefalida.join('\n').length + 300;
  let n = 0;
  let minas = '';
  for (const p of list) {
    const m = p.mergedAt.slice(0, 7);
    const ei = eisitiria(p.body);
    const grammi = `| ${ONOMA(p.repo)} | ${arithmos(p.repo, p.number)} | ${p.mergedAt.slice(0, 10)} | ${ei.length ? ei.map(x => arithmos(p.repo, x)).join(', ') : '—'} | ${lorida(p.labels)} | ${kelia(p.title)} |`;
    const kefalidaMina = m !== minas ? ['', `### ${m}`, '', '| Repo | PR | Ημ/νία | Εισιτήρια | Λωρίδα | Τίτλος |', '|---|---|---|---|---|---|'] : [];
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

/** ΟΥΡΑ-01 (ADR-0016): τα εγκεκριμένα εισιτήρια που δεν τα έχει κανείς (ούτε ανοιχτό PR, ούτε ανάθεση, ούτε σχόλιο ανάληψης), με τον ίδιο
 *  κανόνα με το `lorides.mjs epomeno`. Εδώ φαίνονται και όσα δεν έχουν ετικέτα λωρίδας, που η `epomeno` δεν τα δείχνει σε καμία λωρίδα. */
export const xorisAnathesi = (dedomena, tora) => egkekrimenaOpou(d => d.katastasi === 'eleythero', dedomena, tora);
/** Όσα τα πήρε κάποιος πριν από πάνω από 24 ώρες και δεν έχουν ανοιχτό PR: πιθανώς ξεχάστηκαν. */
export const paliesAnalipseis = (dedomena, tora) => egkekrimenaOpou(d => d.palia === true, dedomena, tora);
function egkekrimenaOpou(krata, { eisitiria: ei = [], prs = [] } = {}, tora = Date.now()) {
  return REPOS.flatMap(repo => {
    const dika = ei.filter(i => i && i.repo === repo && onomataEtiketon(i.labels).includes(ETIKETA_EGKEKRIMENI));
    const kratimena = new Set(katataxiDoulion({
      repo, tora,
      doulies: dika.map(i => ({ n: i.number, titlos: i.title, assignees: i.assignees, etiketes: i.labels })),
      pr: prs.filter(p => p && p.repo === repo).map(p => ({ n: p.number, titlos: p.title, body: p.body, draft: p.isDraft })),
      sxolia: Object.fromEntries(dika.map(i => [i.number,
        (i.comments || []).map(c => ({ body: c.body, author_association: c.authorAssociation, created_at: c.createdAt }))])),
    }).filter(krata).map(d => d.n));
    return dika.filter(i => kratimena.has(i.number));
  });
}

const taxinomisi = (a, b) => REPOS.indexOf(a.repo) - REPOS.indexOf(b.repo) || b.number - a.number;

/** Καθαρή συνάρτηση: { plithi: { [repo]: { eisitiriaAnoixta, eisitiriaKleista, prAnoixta, prMerged, prKleista } },
 *  eisitiria: [{ repo, number, title, labels }], prs: [{ repo, number, title, labels, isDraft }] } → γραμμές Markdown.
 *  Σύνοψη πάντα ολόκληρη· οι λίστες κόβονται στο όριο με «πρώτα N από M» (πρώτα τα PR, μετά τα νεότερα εισιτήρια). */
export function ftiaxeAnoixta({ plithi = {}, eisitiria: ei = [], prs = [] } = {}, { orio = ORIO_BODY / 2 } = {}) {
  const ar = (x) => (Number.isFinite(x) ? String(x) : '?');
  const eiRepo = r => ei.filter(i => i && i.repo === r);
  const grammes = ['', '## Σύνοψη', '',
    '| Repo | Εισιτήρια ανοιχτά | εγκεκριμένα | αναμονή έγκρισης | Εισιτήρια κλειστά | PR ανοιχτά | PR merged | PR κλειστά χωρίς merge |',
    '|---|---|---|---|---|---|---|---|'];
  for (const r of REPOS) {
    const p = plithi[r] || {};
    const e = eiRepo(r);
    const metra = k => e.filter(i => katastasiEisitiriou(i.labels) === k).length;
    grammes.push(`| ${ONOMA(r)} | ${ar(p.eisitiriaAnoixta)} | ${metra('εγκεκριμένο')} | ${metra('αναμονή έγκρισης')} | ${ar(p.eisitiriaKleista)} | ${ar(p.prAnoixta)} | ${ar(p.prMerged)} | ${ar(p.prKleista)} |`);
  }
  const lorides = REPOS.map(r => {
    const ana = {};
    for (const p of prs.filter(x => x && x.repo === r)) ana[lorida(p.labels)] = (ana[lorida(p.labels)] || 0) + 1;
    const k = Object.keys(ana).sort();
    return `${ONOMA(r)}: ${k.length ? k.map(l => `${l} ${ana[l]}`).join(' · ') : 'κανένα'}`;
  });
  grammes.push('', `Ανοιχτά PR ανά λωρίδα: ${lorides.join(' — ')}.`);
  let megethos = grammes.join('\n').length;
  const lista = (titlos, kefalida, stoixeia, grammi) => {
    const out = [];
    let n = 0;
    for (const x of stoixeia) {
      const g = grammi(x);
      if (megethos + g.length + 1 + 200 > orio) break;
      megethos += g.length + 1;
      out.push(g);
      n += 1;
    }
    const plithos = n === stoixeia.length ? `${titlos} (${n})` : `${titlos} (πρώτα ${n} από ${stoixeia.length})`;
    grammes.push('', `## ${plithos}`, '');
    if (stoixeia.length) grammes.push(...kefalida, ...out); else grammes.push('Κανένα.');
  };
  lista('Εγκεκριμένα χωρίς ανάθεση', ['| Repo | Εισιτήριο | Λωρίδα | Τίτλος |', '|---|---|---|---|'],
    xorisAnathesi({ eisitiria: ei, prs }).sort(taxinomisi),
    i => `| ${ONOMA(i.repo)} | ${arithmos(i.repo, i.number)} | ${lorida(i.labels)} | ${kelia(i.title)} |`);
  lista('Εγκεκριμένα με παλιά ανάληψη', ['| Repo | Εισιτήριο | Λωρίδα | Σημείωση | Τίτλος |', '|---|---|---|---|---|'],
    paliesAnalipseis({ eisitiria: ei, prs }).sort(taxinomisi),
    i => `| ${ONOMA(i.repo)} | ${arithmos(i.repo, i.number)} | ${lorida(i.labels)} | παλιά ανάληψη | ${kelia(i.title)} |`);
  lista('Ανοιχτά PR', ['| Repo | PR | Λωρίδα | Κατάσταση | Τίτλος |', '|---|---|---|---|---|'],
    prs.filter(Boolean).sort(taxinomisi),
    p => `| ${ONOMA(p.repo)} | ${arithmos(p.repo, p.number)} | ${lorida(p.labels)} | ${katastasiPR(p.labels, p.isDraft)} | ${kelia(p.title)} |`);
  lista('Ανοιχτά εισιτήρια', ['| Repo | Εισιτήριο | Κατάσταση | Λωρίδα | Τίτλος |', '|---|---|---|---|---|'],
    ei.filter(Boolean).sort(taxinomisi),
    i => `| ${ONOMA(i.repo)} | ${arithmos(i.repo, i.number)} | ${katastasiEisitiriou(i.labels)} | ${lorida(i.labels)} | ${kelia(i.title)} |`);
  return grammes;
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

const ERWTIMA_PLITHON = 'query($o:String!,$n:String!){repository(owner:$o,name:$n){'
  + 'ia:issues(states:OPEN){totalCount} ik:issues(states:CLOSED){totalCount} '
  + 'pa:pullRequests(states:OPEN){totalCount} pm:pullRequests(states:MERGED){totalCount} pk:pullRequests(states:CLOSED){totalCount}}}';

/** Πλήθη (GraphQL totalCount, χωρίς όριο σελίδας) και λίστες ανοιχτών εισιτηρίων / PR όλων των repos. */
export async function diavaseAnoixta(trexe = trexeAsync, repos = REPOS) {
  const plithi = {}, eisitiria = [], prs = [];
  for (const repo of repos) {
    const [o, n] = repo.split('/');
    const r = JSON.parse(await gh(trexe, ['api', 'graphql', '-f', `query=${ERWTIMA_PLITHON}`, '-f', `o=${o}`, '-f', `n=${n}`]))?.data?.repository;
    if (!r) throw new Error(`πλήθη ${repo}: κενή απάντηση`);
    plithi[repo] = { eisitiriaAnoixta: r.ia.totalCount, eisitiriaKleista: r.ik.totalCount,
      prAnoixta: r.pa.totalCount, prMerged: r.pm.totalCount, prKleista: r.pk.totalCount };
    for (const i of JSON.parse(await gh(trexe, ['issue', 'list', '-R', repo, '--state', 'open', '--limit', '1000', '--json', 'number,title,labels,assignees'])))
      eisitiria.push({ ...i, repo });
    // Σχόλια μόνο για τα εγκεκριμένα: από αυτά φαίνεται η ανάληψη («πήρα το …»).
    const sxolia = new Map(JSON.parse(await gh(trexe, ['issue', 'list', '-R', repo, '--state', 'open', '--label', ETIKETA_EGKEKRIMENI,
      '--limit', '200', '--json', 'number,comments'])).map(i => [i.number, i.comments]));
    for (const i of eisitiria) if (i.repo === repo && sxolia.has(i.number)) i.comments = sxolia.get(i.number);
    for (const p of JSON.parse(await gh(trexe, ['pr', 'list', '-R', repo, '--state', 'open', '--limit', '200', '--json', 'number,title,labels,isDraft,body'])))
      prs.push({ ...p, repo });
  }
  return { plithi, eisitiria, prs };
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
 *  σφάλμα ⇒ { ok: false, sfalma }, ώστε ένα merge να μη στέκεται ποτέ εξαιτίας του μητρώου.
 *  oura: τι άλλο κοιτά τα ίδια ανοιχτά (ADR-0016, `elegxeOura`), χωρίς δεύτερη ανάγνωση· το σφάλμα του δεν αγγίζει το μητρώο. */
export async function enimeroseMitroo({ trexe = trexeAsync, log = () => {}, oura = null } = {}) {
  try {
    const prs = await diavasePR(trexe);
    const anoixta = await diavaseAnoixta(trexe);
    if (oura) try { await oura(anoixta); } catch (e) { log(`ουρά: ${e.message}`); }
    const body = ftiaxeBody(prs, { anoixta });
    const lista = JSON.parse(await gh(trexe, ['issue', 'list', '-R', REPO_MITROO, '--label', ETIKETA_MITROO, '--state', 'open',
      '--json', 'number,title,body', '--limit', '20']));
    const iparxon = lista.find(i => i.title === TITLOS_MITROO);   // ετικέτα ΚΑΙ τίτλος
    if (!iparxon) {
      // Αν η ετικέτα υπάρχει ήδη, το `label create` αποτυγχάνει· αγνοείται σκόπιμα και το `issue create` είναι αυτό που μετρά.
      await trexe('gh', ['label', 'create', ETIKETA_MITROO, '-R', REPO_MITROO, '--color', 'ededed',
        '--description', 'Παραγόμενο μητρώο ανοιχτών και ολοκληρωμένων (όχι με το χέρι)'], { windowsHide: true, timeout: 60_000 });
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
  if (process.argv[2] === 'body') console.log(ftiaxeBody(await diavasePR(), { anoixta: await diavaseAnoixta() }));
  else {
    const r = await enimeroseMitroo({ log: m => console.error(m) });
    console.log(JSON.stringify(r));
    process.exitCode = r.ok ? 0 : 1;
  }
}
