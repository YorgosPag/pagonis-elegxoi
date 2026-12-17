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
// Μετά από κάθε έγκριση και κάθε 15': fast-forward του φακέλου στο origin/main (sygxronismos_fakelou.mjs).
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  APOTHETIRIA, ERGASIA_TELEGRAM, ETIKETES, KLADOS_KANONA, REPO, diadromesArxeion, diavaseKoumpi, keimenoElegxon, onomaPR, ora,
  pliktrologio, synopsiElegxon, telegram, xreiazetaiElegxoClaude,
} from './egkriseis_koina.mjs';
import { RIZA } from './koina.mjs';
import { mnimiArxeio, prepeiSygxronismos, sygxronise, xreiazetaiEpanekkinisi } from './sygxronismos_fakelou.mjs';

export const FAKELOS = join(process.env.LOCALAPPDATA || '.', 'Pagonis');
const CRED = join(FAKELOS, 'egkriseis_telegram.xml');
const RYTHMISEIS = join(FAKELOS, 'egkriseis_telegram.json');
/** ΠΥΛΗ-03: αναμονή πριν από κάθε επανάληψη ενός βήματος μετά το merge (1 προσπάθεια + έως 3 επαναλήψεις). */
export const ANAMONES_MS = Object.freeze([2_000, 5_000, 15_000]);
/** Όριο κάθε κλήσης gh του ίχνους: μια κρεμασμένη σύνδεση δεν κρατά για πάντα τα κουμπιά και το μήνυμα. */
const ORIO_IXNOUS_MS = 120_000;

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
function arxeiaPR(repo, n, plithos) {
  const r = spawnSync('gh', ['api', '--paginate', `repos/${repo}/pulls/${Number(n)}/files?per_page=100`,
    '--jq', '.[] | {filename, previous_filename}'], { encoding: 'utf8' });
  return r.status === 0 ? diadromesApoGhApi(r.stdout, plithos) : null;
}

/** Το gh CLI για ένα repository: ό,τι χρειάζεται η έγκριση. */
export function ghCli(repo = REPO) {
  const gh = (args, timeout) => {
    const r = spawnSync('gh', [...args, '-R', repo], { encoding: 'utf8', timeout });
    if (r.status !== 0) throw new Error(`gh ${args.slice(0, 2).join(' ')}: ${(r.stderr || r.stdout || r.error?.message || '').trim()}`);
    return r.stdout;
  };
  return {
    pr(n) {
      const j = JSON.parse(gh(['pr', 'view', String(n), '--json',
        'state,headRefOid,headRefName,title,url,labels,statusCheckRollup,changedFiles']));
      const klados = j.headRefName;
      return {
        state: j.state, sha: j.headRefOid, klados, titlos: j.title, url: j.url,
        etiketes: j.labels.map(l => l.name), elegxoi: j.statusCheckRollup || [],
        // ΠΥΛΗ-02: τα αρχεία χρειάζονται μόνο για την εξαίρεση των kanonas/…· αλλού η πύλη δεν τα κοιτά
        diadromes: klados?.startsWith(KLADOS_KANONA) ? arxeiaPR(repo, n, j.changedFiles) : null,
      };
    },
    merge: (n, sha) => gh(['pr', 'merge', String(n), '--merge', '--match-head-commit', sha]),
    sxolio: (n, keimeno) => gh(['pr', 'comment', String(n), '--body', keimeno], ORIO_IXNOUS_MS),
    /** Υπάρχει ήδη αυτό ακριβώς το σχόλιο; (μια κλήση που έληξε μπορεί να είχε φτάσει στο GitHub) */
    exeiSxolio: (n, keimeno) => JSON.parse(gh(['pr', 'view', String(n), '--json', 'comments'], ORIO_IXNOUS_MS))
      .comments.some(c => c.body.trim() === keimeno),
    etiketa: (n, prosthese, afairese) =>
      gh(['pr', 'edit', String(n), '--add-label', prosthese, '--remove-label', afairese], ORIO_IXNOUS_MS),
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

/** ΠΥΛΗ-03: ό,τι ακολουθεί ένα επιτυχημένο merge. Κανένα βήμα δεν σταματά τα επόμενα (PR #16: timeout στο σχόλιο άφησε
 *  το PR χωρίς ετικέτα, τα κουμπιά ζωντανά και τον Γιώργο χωρίς μήνυμα). Τα κουμπιά φεύγουν πρώτα, γιατί το gh μπορεί
 *  να αργεί λεπτά· το μήνυμα τελευταίο, για να λέει τι απέτυχε. */
async function metaToMerge({ d, gh, k, pr, afaireseKoumpia, steile }) {
  const onoma = onomaPR(k);
  const apotyxies = [];
  const kane = async (ti, energeia) => {
    const sfalma = await vima(d, onoma, ti, energeia);
    if (sfalma) apotyxies.push({ ti, sfalma });
  };
  const keimeno = `Εγκρίθηκε από Γιώργο Παγώνη μέσω Telegram, ${ora()}.`;   // μία φορά: ίδιο σε κάθε επανάληψη
  await kane('αφαίρεση κουμπιών', () => afaireseKoumpia().catch(e => {
    if (!/message is not modified/.test(e.message)) throw e;               // είχαν ήδη φύγει
  }));
  await kane('σχόλιο', i => { if (i === 0 || !gh.exeiSxolio(k.n, keimeno)) gh.sxolio(k.n, keimeno); });
  await kane('ετικέτα', () => gh.etiketa(k.n, ETIKETES.egkrithike, ETIKETES.anamoni));
  const lathi = apotyxies.map(a => `${a.ti} (${a.sfalma.slice(0, 200)})`).join(' · ');
  await kane('μήνυμα', () => steile(lathi
    ? `✅ merge — ⚠️ το ίχνος απέτυχε: ${lathi}\nPR ${onoma}: ${pr.titlos}\n${pr.url}`
    : `✅ Εγκρίθηκε και συγχωνεύτηκε το PR ${onoma}: ${pr.titlos}\n${pr.url}`));
  const ti = apotyxies.map(a => a.ti).join(', ');
  d.log(`[PR ${onoma}] εγκρίθηκε, merge ${k.sha.slice(0, 7)}${ti ? ` — ⚠️ απέτυχαν: ${ti}` : ''}`);
}

/** Μία ενημέρωση του Telegram. d = { chatId, tg, gh: repo => πελάτης gh, apofasismena: Set, log, [perimene: ms => Promise] }.
 *  Το repository το λέει ο κωδικός του κουμπιού (APOTHETIRIA)· άγνωστος κωδικός = «Άγνωστο κουμπί», χωρίς κλήση. Επιστρέφει τι έγινε (για log και δοκιμές). */
export async function xeirisou(u, d) {
  if (u.message) {
    if (String(u.message.chat?.id) === d.chatId && /^\/start\b/.test(u.message.text || '')) {
      await d.tg('sendMessage', { chat_id: d.chatId, text: 'Το bot εγκρίσεων είναι ενεργό. Τα PR θα έρχονται εδώ.' });
    }
    return 'minima';
  }
  const cq = u.callback_query;
  if (!cq) return 'agnoeitai';
  // Το Telegram δέχεται απάντηση σε πάτημα μόνο για ~15'' («query is too old»). Απαντάμε ΑΜΕΣΩΣ, πριν από κάθε αργή κλήση
  // στο GitHub, και το αποτέλεσμα έρχεται ως κανονικό μήνυμα. Αν η απάντηση αποτύχει, η απόφαση ΔΕΝ σταματά στη μέση.
  const apanta = keimeno => d.tg('answerCallbackQuery', { callback_query_id: cq.id, text: keimeno.slice(0, 190) })
    .catch(e => d.log(`✗ απάντηση στο πάτημα: ${e.message}`));
  if (String(cq.from?.id) !== d.chatId || String(cq.message?.chat?.id) !== d.chatId) {
    d.log(`✗ κουμπί από άγνωστο λογαριασμό ${cq.from?.id} (chat ${cq.message?.chat?.id}): αγνοήθηκε`);
    await apanta('Δεν επιτρέπεται.');
    return 'agnostos';
  }
  const k = diavaseKoumpi(cq.data);
  if (!k) {
    d.log(`✗ άγνωστο κουμπί: ${JSON.stringify(String(cq.data ?? '').slice(0, 64))}`);
    await apanta('Άγνωστο κουμπί.');
    return 'akyro';
  }
  await apanta(k.praxi === 'e' ? `⏳ Εγκρίνω το PR ${onomaPR(k)}: ελέγχω…` : `⏳ Απορρίπτω το PR ${onomaPR(k)}…`);
  const steile = text => d.tg('sendMessage', { chat_id: d.chatId, text, disable_web_page_preview: true });
  const afaireseKoumpia = () => d.tg('editMessageReplyMarkup', {
    chat_id: d.chatId, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] },
  });
  const xoris_koumpia = () => afaireseKoumpia().catch(() => { /* το μήνυμα ίσως είναι παλιό· δεν πειράζει */ });
  const patima = k.praxi === 'e' ? 'πάτημα «Εγκρίνω»' : 'πάτημα «Απορρίπτω»';

  const kleidi = `${k.repo}:${k.n}:${k.sha}`;
  const gh = d.gh(k.repo);
  const pr = gh.pr(k.n);
  const idi = pr.state === 'MERGED' ? 'έχει ήδη συγχωνευθεί'
    : pr.state !== 'OPEN' ? 'είναι κλειστό'
      : pr.etiketes.includes(ETIKETES.egkrithike) || d.apofasismena.has(kleidi) ? 'έχει ήδη εγκριθεί'
        : pr.etiketes.includes(ETIKETES.aporrifthike) ? 'έχει ήδη απορριφθεί' : null;
  if (idi) {
    d.log(`[PR ${onomaPR(k)}] ${patima} χωρίς ενέργεια: ${idi}`);
    await steile(`ℹ️ Το PR ${onomaPR(k)} ${idi}.`);
    await xoris_koumpia();
    return 'idi';
  }
  if (pr.sha !== k.sha) {
    // το PR άλλαξε μετά το μήνυμα: η έγκριση αφορά ΜΟΝΟ ό,τι είδε ο Γιώργος → νέο μήνυμα με την τρέχουσα έκδοση
    d.log(`[PR ${onomaPR(k)}] ${patima} χωρίς ενέργεια: παλιό μήνυμα (${k.sha.slice(0, 7)}, τώρα ${pr.sha.slice(0, 7)})· στέλνω νέο`);
    await xoris_koumpia();
    const s = synopsiElegxon(pr.elegxoi, [ERGASIA_TELEGRAM]);
    await d.tg('sendMessage', {
      chat_id: d.chatId, disable_web_page_preview: true, reply_markup: pliktrologio(k.n, pr.sha, k.kod),
      text: `🔔 Το PR ${onomaPR(k)} άλλαξε μετά το μήνυμα· δεν έγινε τίποτα. Νέα έκδοση: ${pr.titlos}\n${pr.url}\nΈλεγχοι: ${keimenoElegxon(s)}`,
    });
    return 'nea-ekdosi';
  }
  if (k.praxi === 'a') {
    gh.sxolio(k.n, `Απορρίφθηκε από Γιώργο Παγώνη μέσω Telegram, ${ora()}.`);
    gh.etiketa(k.n, ETIKETES.aporrifthike, ETIKETES.anamoni);
    d.apofasismena.add(kleidi);
    await xoris_koumpia();
    await steile(`❌ Απορρίφθηκε το PR ${onomaPR(k)}: ${pr.titlos}\n${pr.url}`);
    d.log(`[PR ${onomaPR(k)}] απορρίφθηκε`);
    return 'aporrifthike';
  }
  const s = synopsiElegxon(pr.elegxoi, [ERGASIA_TELEGRAM]);
  if (s.katastasi !== 'prasino') {
    const giati = s.katastasi === 'kokkino' ? 'Οι έλεγχοι δεν πέρασαν' : s.katastasi === 'trexei' ? 'Οι έλεγχοι τρέχουν ακόμη· πάτα ξανά σε λίγο' : 'Δεν βρέθηκαν έλεγχοι';
    await steile(`⚠️ PR ${onomaPR(k)}: ${giati} (${keimenoElegxon(s)}). Δεν έγινε merge.\n${pr.url}`);
    d.log(`[PR ${onomaPR(k)}] έγκριση χωρίς merge: ${keimenoElegxon(s)}`);
    return s.katastasi === 'kokkino' ? 'kokkinoi' : 'xoris-elegxous';
  }
  if (xreiazetaiElegxoClaude(pr)) {
    // ΠΥΛΗ-01: κανένα merge πριν από τον έλεγχο του Claude· τα κουμπιά μένουν, ώστε μετά την ετικέτα να πατηθεί ξανά
    await steile(`⏳ PR ${onomaPR(k)}: περιμένει τον έλεγχο του Claude. Δεν έγινε merge.\n${pr.url}`);
    d.log(`[PR ${onomaPR(k)}] έγκριση χωρίς merge: λείπει η ετικέτα ${ETIKETES.elegxthike}`);
    return 'anamoni-claude';
  }
  try {
    gh.merge(k.n, k.sha);
  } catch (e) {
    await steile(`✗ PR ${onomaPR(k)}: το merge απέτυχε — ${e.message.slice(0, 300)}\n${pr.url}`);
    d.log(`✗ [PR ${onomaPR(k)}] merge: ${e.message}`);
    return 'sfalma';
  }
  d.apofasismena.add(kleidi);
  await metaToMerge({ d, gh, k, pr, afaireseKoumpia, steile });
  return 'egkrithike';   // και με ελλιπές ίχνος: το merge έγινε, άρα ακολουθεί συγχρονισμός του φακέλου
}

/** Ένας γύρος long polling. offset = η πρώτη ενημέρωση που δεν έχει διαβαστεί· επιστρέφει το νέο. */
export async function gyros(d, offset, timeoutS = 50) {
  const ens = await d.tg('getUpdates', { offset, timeout: timeoutS, allowed_updates: ['callback_query', 'message'] });
  const apotelesmata = [];
  for (const u of ens) {
    try { apotelesmata.push(await xeirisou(u, d)); } catch (e) {
      const k = diavaseKoumpi(u.callback_query?.data);
      d.log(`✗ ενημέρωση ${u.update_id}${k ? ` (${k.repo}#${k.n})` : ''}: ${e.message}`);
      apotelesmata.push('sfalma');
    }
    offset = u.update_id + 1;
    d.grapseOffset?.(offset);
  }
  return { offset, apotelesmata };
}

function diavaseKleidi() {
  if (!existsSync(CRED)) throw new Error('Δεν έχει γίνει ρύθμιση: τρέξε scripts\\egkriseis_rythmisi.ps1');
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    "$s = Import-Clixml -LiteralPath $env:EGK_CRED; [Console]::Out.Write((New-Object Net.NetworkCredential('x', $s)).Password)"],
  { encoding: 'utf8', env: { ...process.env, EGK_CRED: CRED } });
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
  return telegram(diavaseKleidi())('sendMessage', { chat_id: String(chat_id), text, disable_web_page_preview: true });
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
  const d = {
    chatId: String(rythmiseis.chat_id), tg: telegram(diavaseKleidi()), gh: pelatesGh(), apofasismena: new Set(),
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
  let teleytaioSygx = 0;
  let epanekkinisi = false;
  try {
    do {
      try {
        let apotelesmata;
        ({ offset, apotelesmata } = await gyros(d, offset, mia ? 0 : 50));
        if (prepeiSygxronismos(apotelesmata, teleytaioSygx)) {
          teleytaioSygx = Date.now();
          const s = await sygxronise(fakelos).catch(e => { d.log(`✗ συγχρονισμός φακέλου: ${e.message}`); return null; });
          if (s?.apotelesma === 'enimerothike' && xreiazetaiEpanekkinisi(s.allaxan)) {
            d.log('ήρθε νέος κώδικας των scripts: επανεκκίνηση για να τρέξει ο νέος');
            epanekkinisi = !mia;
            break;
          }
        }
      } catch (e) {
        d.log(`✗ ${e.message}`);
        if (mia) throw e;
        await new Promise(r => setTimeout(r, 30_000));   // χωρίς δίκτυο: ξαναδοκιμάζει σε 30''
      }
    } while (!mia);
  } finally { closeSync(fd); rmSync(kl, { force: true }); }
  // ΜΕΤΑ την απελευθέρωση της κλειδαριάς, αλλιώς το νέο αντίγραφο θα έβλεπε «τρέχει ήδη» και θα έφευγε
  if (epanekkinisi) {
    spawn(process.execPath, process.argv.slice(1), { cwd: RIZA, detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  trexe().catch(e => { console.error(`✗ ${e.message}`); process.exitCode = 1; });
}
