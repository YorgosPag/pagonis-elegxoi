// ΠΥΛΗ-Γ (λύση Γ που ενέκρινε ο Γιώργος): ό,τι έκαναν τα workflows pull_request_target (telegram-egkrisi.yml,
// akyrosi-elegxou.yml) το κάνει τώρα το bot του υπολογιστή (egkriseis_telegram.mjs), για ΟΛΑ τα repositories του APOTHETIRIA.
// Αιτία: τα pull_request_target δεν έτρεχαν, άρα δεν έφευγε η ετικέτα σε νέο commit ούτε ερχόταν η ειδοποίηση.
// Κάθε γύρος (≤ 1′), για κάθε ανοιχτό PR που δεν είναι draft:
//   1. status check `dekto-syntonisti` στο head: success ΜΟΝΟ αν το νεότερο σχόλιο ελέγχου του Claude
//      (`<!-- elegxos-claude apofasi=dekto sha=<head> -->`) είναι ΔΕΚΤΟ για ΑΥΤΟ το sha (ή εξαίρεση ΠΥΛΗ-02)· αλλιώς pending.
//      Μπαίνει required στο ruleset του main, άρα και το merge από το GitHub Mobile περνά από την πύλη.
//   2. αφαίρεση της `elegxthike-claude` όταν η απόφαση του Claude αφορά ΑΛΛΟ sha (νέο commit μετά τον έλεγχο).
//   3. μήνυμα «🔔 Έγκριση PR» ΧΩΡΙΣ κουμπιά μία φορά ανά PR (μόλις τελειώσουν οι έλεγχοι, το πολύ 20′ αναμονή) + ετικέτα anamoni-egkrisis.
//   4. μήνυμα ΠΥΛΗ-05 «✅ Ελέγχθηκε — έτοιμο για έγκριση» μία φορά ανά έκδοση, όταν υπάρχει ΔΕΚΤΟ + ετικέτα (ή εξαίρεση ΠΥΛΗ-02)
//      και οι έλεγχοι τελείωσαν (χωρίς κουμπιά και με το «γιατί», αν δεν είναι έτοιμο). Ίχνος: σχόλιο με το σημάδι simadi().
//   5. ΠΥΛΗ-07 (εισιτήριο 708): κουμπιά «Εγκρίνω / Απορρίπτω» ΜΟΝΟ στο μήνυμα του βήματος 4 όταν είναι έτοιμο (πράσινοι
//      έλεγχοι + ΔΕΚΤΟ για το head, ή ΠΥΛΗ-02). Μήνυμα με ζωντανά κουμπιά για άλλο sha, ή για το head που δεν είναι πια
//      έτοιμο (κόκκινοι έλεγχοι, χαμένο ΔΕΚΤΟ / ετικέτα) ⇒ «⏳ Παλιά έκδοση — περίμενε νέο μήνυμα» χωρίς κουμπιά· όταν
//      ξαναγίνουν όλα έτοιμα για την ίδια έκδοση, νέο μήνυμα. Πρότυπο: required status checks + «approval only on the
//      reviewed head» (GitHub «Dismiss stale approvals»).
// Τίποτα εδώ δεν κάνει merge· σφάλμα σε ένα PR δεν σταματά τα άλλα ούτε τον βρόχο του bot.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  APOTHETIRIA, ERGASIA_TELEGRAM, ETIKETES, KLADOS_KANONA, diadromesArxeion, kodikosRepo, onomaPR, pliktrologio,
  synopsiElegxon, xreiazetaiElegxoClaude,
} from './egkriseis_koina.mjs';
import { apofasiElegxouClaude, giatiOxi, minima, minimaEtoimo, simadi } from './telegram_pr_minima.mjs';
import { enimeroseMinymataPR } from './telegram_minymata.mjs';
import { meNeesProspatheies, trexeAsync } from './gh_async.mjs';

/** Το όνομα του status check (required στο ruleset του main). */
export const ELEGXOS_DEKTO = 'dekto-syntonisti';
export const KATHE_PYLI_MS = 60_000;
/** Όσο τρέχουν οι έλεγχοι, το πρώτο μήνυμα περιμένει· όχι πάνω από 20′ (όπως το παλιό workflow). */
export const ANAMONI_ANOIGMATOS_MS = 20 * 60_000;
/** BOT-ΚΟΛΛΗΜΑ-01: τόσοι γύροι στη σειρά χωρίς να διαβαστούν όλα τα repositories ⇒ ένα μήνυμα στο Telegram
 *  (και ένα όταν επανέλθει). Η πύλη χωρίς gh δεν βάζει το dekto-syntonisti: κανείς δεν το βλέπει αλλιώς. */
export const ORIO_APOTYXION_PYLIS = 3;
const ORIO_GH_MS = 60_000;
/** Οι δικοί μας έλεγχοι δεν κρίνουν τον κώδικα: δεν μετρούν στο «τελείωσαν οι έλεγχοι;». */
const EXAIRESEIS = [ERGASIA_TELEGRAM, ELEGXOS_DEKTO];
const MELI = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);

/** Τι πρέπει να γίνει για ένα PR (καθαρή λογική, χωρίς κλήσεις).
 *  pr = { n, sha, klados, etiketes, diadromes, elegxoi, draft }, apofasi = apofasiElegxouClaude(…, pr.sha).
 *  Επιστρέφει { status: { state, perigrafi }, afairesi: bool, etoimo: null | { giati, sim } }. */
/** ΔΕΚΤΟ σχόλιο μέλους για αυτό το sha με τη σήμανση ΟΧΙ στην αρχή: δεν μετρά (apofasiElegxouClaude),
 *  ώστε σήμανση που απλώς αναφέρεται μέσα σε κείμενο να μην περνά· το λέμε στο status για να μην ψάχνει κανείς. */
const MELI_PYLIS = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
export function simansiEktosArxis(sxolia = [], sha) {
  if (!/^[0-9a-f]{40}$/.test(String(sha))) return false;
  const mesa = new RegExp(`<!--\\s*elegxos-claude\\s+apofasi=dekto\\s+sha=${sha}\\s*-->`);
  const arxi = new RegExp(`^\\s*<!--\\s*elegxos-claude\\s+apofasi=dekto\\s+sha=${sha}\\s*-->`);
  return sxolia.some(c => MELI_PYLIS.has(c.author_association) && mesa.test(String(c.body ?? '')) && !arxi.test(String(c.body ?? '')));
}

export function tiPrepei(pr, apofasi, { ixnoi = [], ektosArxis = false, xana = false } = {}) {
  // ΠΥΛΗ-02: η εξαίρεση κρίνεται ΧΩΡΙΣ την ετικέτα (το status δεν εμπιστεύεται την ετικέτα, μόνο το ΔΕΚΤΟ)
  const exairesi = !xreiazetaiElegxoClaude({ klados: pr.klados, etiketes: [], diadromes: pr.diadromes });
  const dekto = apofasi?.eidos === 'dekto';
  const sha7 = String(pr.sha).slice(0, 7);
  const status = exairesi ? { state: 'success', perigrafi: 'ΠΥΛΗ-02: κλάδος kanonas/ μόνο με αρχεία mitroo/' }
    : dekto ? { state: 'success', perigrafi: `ΔΕΚΤΟ του Claude για το ${sha7}` }
      : { state: 'pending', perigrafi: {
        allages: `ο Claude ζήτησε αλλαγές για το ${sha7}`,
        palio: `ο έλεγχος του Claude αφορά παλιό commit· χρειάζεται νέο για το ${sha7}`,
      }[apofasi?.eidos] || `αναμένεται έλεγχος Claude (ΔΕΚΤΟ) για το ${sha7}` };
  if (!exairesi && !dekto && ektosArxis) {
    status.perigrafi = `η σήμανση ΔΕΚΤΟ για το ${sha7} δεν είναι στην αρχή του σχολίου: νέο σχόλιο με πρώτη γραμμή τη σήμανση`;
  }
  const etiketa = (pr.etiketes || []).includes(ETIKETES.elegxthike);
  // σύγκριση με το sha της απόφασης: ΜΟΝΟ «αφορά άλλο commit» βγάζει την ετικέτα (χωρίς σχόλιο = δεν ξέρουμε, μένει)
  const afairesi = etiketa && apofasi?.eidos === 'palio';
  let etoimo = null;
  let etoimoTora = false;
  const s = synopsiElegxon(pr.elegxoi, EXAIRESEIS);
  if ((exairesi || (dekto && etiketa)) && s.katastasi !== 'trexei') {
    // ΠΥΛΗ-02: η εξαίρεση δεν θέλει την ετικέτα ελέγχου (το giatiOxi τη ζητά· εδώ μετρά ως παρούσα)
    const etiketes = exairesi && !etiketa ? [...(pr.etiketes || []), ETIKETES.elegxthike] : (pr.etiketes || []);
    const giati = giatiOxi({
      pr: { head: { sha: pr.sha }, labels: etiketes.map(name => ({ name })), draft: !!pr.draft }, sha: pr.sha, elegxoi: s,
    });
    etoimoTora = !giati;
    const sim = simadi(pr.sha, !giati);
    // xana (ΠΥΛΗ-07): το προηγούμενο «έτοιμο» αυτής της έκδοσης έγινε «παλιά έκδοση» ⇒ ξανά, παρά το ίχνος
    if (!ixnoi.some(b => String(b).includes(sim)) || (xana && !giati)) etoimo = { giati, sim, elegxoi: s, exairesi };
  }
  // ΠΥΛΗ-07: πότε τα ζωντανά κουμπιά του head παύουν να ισχύουν (όσο ξανατρέχουν οι έλεγχοι δεν κρίνουμε)
  const akyraHead = !etoimoTora && s.katastasi !== 'trexei';
  return { status, afairesi, etoimo, etoimoTora, akyraHead };
}

/** ΠΥΛΗ-07: ποια sha έχουν μηνύματα με ζωντανά κουμπιά που πρέπει να γίνουν «παλιά έκδοση», και αν το head θέλει ξανά
 *  μήνυμα «έτοιμο» (το προηγούμενο της ίδιας έκδοσης έγινε «παλιά έκδοση» και δεν υπάρχει άλλο ζωντανό ή εγκεκριμένο). */
export function paliaKoumpia(eggrafes = [], sha, akyraHead) {
  const palia = [...new Set(eggrafes.filter(e => e.eidos == null && (e.sha !== sha || akyraHead)).map(e => e.sha))];
  const tou = eggrafes.filter(e => e.sha === sha);
  const xana = tou.some(e => e.eidos === 'palia') && !tou.some(e => e.eidos == null || e.eidos === 'egkrithike');
  return { palia, xana };
}

/** Το πρώτο μήνυμα ενός PR: τώρα; (οι έλεγχοι τελείωσαν, ή πέρασαν 20′ από τότε που το είδε το bot) */
export function oraAnoigmatos(elegxoi, protoeida, tora) {
  const s = synopsiElegxon(elegxoi, EXAIRESEIS);
  return (s.katastasi !== 'trexei' && s.katastasi !== 'kanenas') || tora - protoeida >= ANAMONI_ANOIGMATOS_MS;
}

/** Τα σώματα των σχολίων που μετρούν ως ίχνος (μέλη ή το github-actions των παλιών workflows). */
const ixnoiApo = sxolia => sxolia
  .filter(c => MELI.has(c.author_association) || c.user?.login === 'github-actions[bot]').map(c => String(c.body ?? ''));

/** Το gh για ένα repository: ό,τι χρειάζεται η πύλη. Κάθε κλήση ασύγχρονη (δεν μπλοκάρει το νήμα του worker) με όριο
 *  χρόνου που κλείνει όλο το δέντρο, και νέες προσπάθειες σε προσωρινό σφάλμα (BOT-ΚΟΛΛΗΜΑ-01)· εκτός από το σχόλιο,
 *  που δεν είναι ασφαλές να διπλοσταλεί. trexe = ψεύτικο (σύγχρονο ή ασύγχρονο) μόνο για δοκιμές· prospatheies = { anamones, perimene }. */
export function ghPylis(repo, trexe = trexeAsync, prospatheies = {}) {
  const OPTS = { encoding: 'utf8', timeout: ORIO_GH_MS, windowsHide: true, maxBuffer: 64 * 1024 * 1024 };
  const gh = async (args, { xorisEpanalipsi = false } = {}) => {
    const r = await meNeesProspatheies(trexe, args, OPTS, xorisEpanalipsi ? { anamones: [] } : prospatheies);
    if (r.status !== 0) throw new Error(`gh ${args.slice(0, 2).join(' ')}: ${(r.stderr || r.stdout || r.error?.message || '').trim().slice(0, 300)}`);
    return r.stdout;
  };
  const api = async (...args) => JSON.parse(await gh(['api', ...args]));
  return {
    async anoixta() {
      const lista = JSON.parse(await gh(['pr', 'list', '-R', repo, '--state', 'open', '--limit', '100', '--json',
        'number,headRefOid,headRefName,title,url,body,labels,isDraft,statusCheckRollup,changedFiles']));
      return lista.map(j => ({
        n: j.number, sha: j.headRefOid, klados: j.headRefName, titlos: j.title, url: j.url, soma: j.body || '',
        etiketes: (j.labels || []).map(l => l.name), draft: !!j.isDraft, elegxoi: j.statusCheckRollup || [], plithos: j.changedFiles,
      }));
    },
    /** ΠΥΛΗ-02: οι διαδρομές (και τα παλιά ονόματα) μόνο για κλάδους kanonas/…· σφάλμα = null = χρειάζεται έλεγχο. */
    async diadromes(n, plithos) {
      try { return diadromesArxeion((await api('--paginate', '--slurp', `repos/${repo}/pulls/${Number(n)}/files?per_page=100`)).flat(), plithos); } catch { return null; }
    },
    /** Σχόλια και κριτικές (με σήμανση ελέγχου Claude μπορεί να είναι και τα δύο). */
    async sxolia(n) {
      const sxolia = (await api('--paginate', '--slurp', `repos/${repo}/issues/${Number(n)}/comments?per_page=100`)).flat();
      const kritikes = (await api('--paginate', '--slurp', `repos/${repo}/pulls/${Number(n)}/reviews?per_page=100`)).flat()
        .map(k => ({ body: k.body, html_url: k.html_url, created_at: k.submitted_at, author_association: k.author_association, user: k.user }));
      return [...sxolia, ...kritikes];
    },
    async status(sha, state, perigrafi, url) {
      await gh(['api', '-X', 'POST', `repos/${repo}/statuses/${sha}`, '-f', `state=${state}`, '-f', `context=${ELEGXOS_DEKTO}`,
        '-f', `description=${perigrafi.slice(0, 140)}`, ...(url ? ['-f', `target_url=${url}`] : [])]);
    },
    afairese: (n, etiketa) => gh(['pr', 'edit', String(n), '-R', repo, '--remove-label', etiketa]),
    prosthese: (n, etiketa) => gh(['pr', 'edit', String(n), '-R', repo, '--add-label', etiketa]),
    sxolio: (n, keimeno) => gh(['pr', 'comment', String(n), '-R', repo, '--body', keimeno], { xorisEpanalipsi: true }),
    /** TG-ΚΟΥΜΠΙΑ-01: MERGED | CLOSED | OPEN */
    katastasi: async n => JSON.parse(await gh(['pr', 'view', String(n), '-R', repo, '--json', 'state'])).state,
  };
}

/** Η μνήμη της πύλης στο %LOCALAPPDATA%\Pagonis (ποτέ στο repository). Αρχείο που δεν υπάρχει = πρώτη φορά: τα ήδη
 *  ανοιχτά PR καταγράφονται χωρίς μήνυμα (όχι κύμα μηνυμάτων στην πρώτη εκκίνηση). Σφάλμα εγγραφής δεν σταματά τίποτα. */
export function mnimiPylisSeArxeio(arxeio) {
  let k = null;
  try { k = JSON.parse(readFileSync(arxeio, 'utf8')); } catch { /* πρώτη φορά ή χαλασμένο */ }
  const arxiki = !k;
  const anoigmata = new Map(Object.entries(k?.anoigmata || {}));
  return {
    arxiki: () => arxiki,
    anoigma: kl => anoigmata.get(kl),
    vale(kl, timi) {
      anoigmata.set(kl, timi);
      mkdirSync(dirname(arxeio), { recursive: true });
      writeFileSync(arxeio, JSON.stringify({ anoigmata: Object.fromEntries(anoigmata) }));
    },
    krata(kleidia) {   // μόνο τα ανοιχτά PR: το αρχείο δεν μεγαλώνει για πάντα (και γράφεται, όχι μόνο στη μνήμη)
      let allaxe = false;
      for (const kl of [...anoigmata.keys()]) if (!kleidia.has(kl)) { anoigmata.delete(kl); allaxe = true; }
      if (allaxe) {
        mkdirSync(dirname(arxeio), { recursive: true });
        writeFileSync(arxeio, JSON.stringify({ anoigmata: Object.fromEntries(anoigmata) }));
      }
    },
  };
}

export function mnimiPylisStiMnimi(arxiki = false) {
  const anoigmata = new Map();
  return { arxiki: () => arxiki, anoigma: kl => anoigmata.get(kl), vale: (kl, t) => anoigmata.set(kl, t), krata: () => {} };
}

/** Ένα PR σε έναν γύρο. d = { gh: repo => ghPylis, tg, chatId, mnimi, katastaseis: Map, log, tora } */
async function enaPR(d, repo, pr, prwtiFora) {
  const kod = kodikosRepo(repo);
  const onoma = onomaPR({ n: pr.n, kod });
  const kl = `${repo}#${pr.n}`;
  const gh = d.gh(repo);
  const tora = (d.tora || Date.now)();
  const steile = soma => d.tg('sendMessage', { chat_id: d.chatId, parse_mode: 'HTML', disable_web_page_preview: true, ...soma });
  const diadromes = pr.klados?.startsWith(KLADOS_KANONA) ? await gh.diadromes(pr.n, pr.plithos) : null;
  const egine = [];

  // 3. πρώτο μήνυμα του PR (αντί για το opened / reopened / ready_for_review του workflow)
  const an = d.mnimi.anoigma(kl);
  if (!an || !an.stalthike) {
    const protoeida = an?.protoeida ?? tora;
    if (prwtiFora) {
      d.mnimi.vale(kl, { protoeida, stalthike: true });   // ήδη ανοιχτό στην πρώτη εκκίνηση: χωρίς μήνυμα
    } else if (oraAnoigmatos(pr.elegxoi, protoeida, tora)) {
      try { await gh.prosthese(pr.n, ETIKETES.anamoni); } catch (e) { d.log(`✗ [PR ${onoma}] ετικέτα ${ETIKETES.anamoni}: ${e.message}`); }
      await steile({
        text: minima({ n: pr.n, titlos: pr.titlos, url: pr.url, soma: pr.soma, elegxoi: synopsiElegxon(pr.elegxoi, EXAIRESEIS),
          kod, klados: pr.klados, etiketes: pr.etiketes, diadromes }),
      });   // ΠΥΛΗ-07: ενημερωτικό, χωρίς κουμπιά
      d.mnimi.vale(kl, { protoeida, stalthike: true });
      egine.push('anoigma');
    } else if (!an) d.mnimi.vale(kl, { protoeida, stalthike: false });
  }

  // 1, 2, 4: η απόφαση του Claude για το head
  const sxolia = await gh.sxolia(pr.n);
  const apofasi = apofasiElegxouClaude(sxolia, pr.sha);
  const ektosArxis = apofasi.eidos !== 'dekto' && simansiEktosArxis(sxolia, pr.sha);
  let eggrafes = [];
  if (d.minymata) { try { eggrafes = d.minymata.tou(repo, pr.n); } catch (e) { d.log(`✗ μητρώο μηνυμάτων: ${e.message}`); } }
  const xana = paliaKoumpia(eggrafes, pr.sha, false).xana;
  const t = tiPrepei({ ...pr, diadromes }, apofasi, { ixnoi: ixnoiApo(sxolia), ektosArxis, xana });
  const katastasi = `${pr.sha}:${t.status.state}:${t.status.perigrafi}`;
  if (d.katastaseis.get(kl) !== katastasi) {
    await gh.status(pr.sha, t.status.state, t.status.perigrafi, apofasi.url || pr.url);
    d.katastaseis.set(kl, katastasi);
    egine.push(`status-${t.status.state}`);
    if (ektosArxis) d.log(`[PR ${onoma}] ΔΕΚΤΟ για το ${pr.sha.slice(0, 7)} με τη σήμανση εκτός πρώτης γραμμής: δεν μετρά`);
  }
  if (t.afairesi) {
    await gh.afairese(pr.n, ETIKETES.elegxthike);
    pr.etiketes = pr.etiketes.filter(e => e !== ETIKETES.elegxthike);
    d.log(`[PR ${onoma}] νέο commit ${pr.sha.slice(0, 7)} μετά τον έλεγχο του Claude: αφαιρέθηκε η ${ETIKETES.elegxthike}`);
    egine.push('afairesi');
  }
  // 5. ΠΥΛΗ-07: τα ζωντανά κουμπιά που δεν ισχύουν πια (άλλο sha, ή head που δεν είναι έτοιμο) ⇒ «παλιά έκδοση»
  if (d.minymata) {
    for (const sha of paliaKoumpia(eggrafes, pr.sha, t.akyraHead).palia) {
      const n = await enimeroseMinymataPR({ tg: d.tg, chatId: d.chatId, mitroo: d.minymata, log: d.log }, repo, pr.n, 'palia',
        { sha, monoEnerga: true });
      d.log(`[PR ${onoma}] ΠΥΛΗ-07: ${n} μήνυμα(τα) της έκδοσης ${sha.slice(0, 7)} χωρίς κουμπιά («παλιά έκδοση»)`);
      egine.push('palia');
    }
  }
  // ΠΥΛΗ-08: ήδη εγκεκριμένη έκδοση (το bot την ελέγχει με το τρέχον main) ⇒ κανένα δεύτερο «έτοιμο για έγκριση»
  let egkekrimeni = false;
  try { egkekrimeni = !!d.anamones?.oles().some(e => e.repo === repo && e.n === pr.n && e.sha === pr.sha && e.enimerosi); } catch { /* άγνωστο: το μήνυμα φεύγει */ }
  if (t.etoimo && !egkekrimeni) {
    const { giati, sim, elegxoi, exairesi } = t.etoimo;
    const prGh = { title: pr.titlos, body: pr.soma, html_url: pr.url };
    await steile({
      text: minimaEtoimo({ n: pr.n, kod, pr: prGh, sha: pr.sha, elegxoi, giati, claude: exairesi ? null : apofasi, exairesi }),
      ...(giati ? {} : { reply_markup: pliktrologio(pr.n, pr.sha, kod) }),
    });
    const ti = giati ? `«⚠️ δεν είναι έτοιμο για έγκριση» (${giati})` : '«✅ Ελέγχθηκε — έτοιμο για έγκριση»';
    try { await gh.sxolio(pr.n, `Στάλθηκε στο Telegram: ${ti}, έκδοση ${pr.sha.slice(0, 7)}.\n${sim}`); } catch (e) {
      d.log(`✗ [PR ${onoma}] ίχνος ΠΥΛΗ-05 (μπορεί να ξανασταλεί): ${e.message}`);
    }
    d.log(`[PR ${onoma}] ${ti}, έκδοση ${pr.sha.slice(0, 7)}`);
    egine.push(giati ? 'oxi-etoimo' : 'etoimo');
  }
  return egine;
}

/** Ένας γύρος της πύλης σε όλα τα repositories. Δεν πετά ποτέ· επιστρέφει { 'repo#n': [τι έγινε] | 'sfalma' }. */
export async function gyrosPylis(d) {
  d.katastaseis ||= new Map();
  const prwtiFora = d.mnimi.arxiki() && !d.ksekinise;
  const apotelesmata = {};
  const anoixta = new Set();
  const olaAnoixta = new Set();     // και τα draft: για το μητρώο μηνυμάτων «ανοιχτό» = ό,τι δεν έχει κλείσει
  const diavastikan = new Set();
  let olaDiavastikan = true;
  const sfalmata = [];
  for (const repo of Object.values(APOTHETIRIA)) {
    let prs;
    try { prs = await d.gh(repo).anoixta(); } catch (e) {
      d.log(`✗ πύλη ${repo}: ${e.message}`); olaDiavastikan = false; sfalmata.push(`${repo}: ${e.message.slice(0, 200)}`); continue;
    }
    diavastikan.add(repo);
    for (const pr of prs) {
      olaAnoixta.add(`${repo}#${pr.n}`);
      if (pr.draft) continue;
      const kl = `${repo}#${pr.n}`;
      anoixta.add(kl);
      try { apotelesmata[kl] = await enaPR(d, repo, pr, prwtiFora); } catch (e) {
        d.log(`✗ πύλη ${kl}: ${e.message.slice(0, 300)}`);
        apotelesmata[kl] = 'sfalma';
      }
    }
  }
  d.ksekinise = true;
  await parakolouthisi(d, olaDiavastikan, sfalmata);
  if (olaDiavastikan) {
    try { d.mnimi.krata(anoixta); } catch { /* */ }
    for (const kl of [...d.katastaseis.keys()]) if (!anoixta.has(kl)) d.katastaseis.delete(kl);
  }
  if (d.minymata) await sarosiMinymaton(d, olaAnoixta, diavastikan);
  return apotelesmata;
}

/** BOT-ΚΟΛΛΗΜΑ-01: μετρά τους γύρους στη σειρά που απέτυχαν (κάποιο repository δεν διαβάστηκε). Στον
 *  ORIO_APOTYXION_PYLIS-οστό στέλνει ΕΝΑ μήνυμα στο Telegram· όταν ένας γύρος ξαναπετύχει, ένα μήνυμα επαναφοράς. Δεν πετά. */
export async function parakolouthisi(d, petyxe, sfalmata = []) {
  const kat = d.parakolouthisi ||= { seira: 0, eidopoiithike: false };
  if (petyxe) {
    if (kat.eidopoiithike) await steileEidopoiisi(d, `✅ <b>Η πύλη επανήλθε</b> μετά από ${kat.seira} αποτυχημένους γύρους· το ${ELEGXOS_DEKTO} μπαίνει ξανά.`);
    kat.seira = 0; kat.eidopoiithike = false;
    return kat;
  }
  kat.seira++;
  if (kat.seira >= ORIO_APOTYXION_PYLIS && !kat.eidopoiithike) {
    kat.eidopoiithike = await steileEidopoiisi(d, `⚠️ <b>Η πύλη αποτυγχάνει</b> ${kat.seira} γύρους στη σειρά: το gh δεν απαντά και το ${ELEGXOS_DEKTO} δεν μπαίνει.\n`
      + sfalmata.slice(0, 3).map(m => `• ${diafygi(m)}`).join('\n'));
  }
  return kat;
}
const diafygi = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function steileEidopoiisi(d, text) {
  if (!d.tg) return false;
  try { await d.tg('sendMessage', { chat_id: d.chatId, parse_mode: 'HTML', disable_web_page_preview: true, text }); return true; } catch (e) {
    d.log(`✗ πύλη: ειδοποίηση στο Telegram: ${String(e?.message ?? e).slice(0, 200)}`);
    return false;
  }
}

/** TG-ΚΟΥΜΠΙΑ-01: μηνύματα με κουμπιά για PR που δεν είναι πια ανοιχτά (merge ή κλείσιμο από οποιονδήποτε, π.χ. τον
 *  συντονιστή ή το GitHub Mobile) γίνονται «✅ Μπήκε» / «⛔ Κλειστό» χωρίς κουμπιά. Μόνο για repositories που διαβάστηκαν
 *  σε αυτόν τον γύρο· η κατάσταση επιβεβαιώνεται με `gh pr view` (ποτέ «κλειστό» από μια λίστα που ίσως κόπηκε). Δεν πετά. */
export async function sarosiMinymaton(d, anoixta, diavastikan) {
  let eggrafes;
  try { eggrafes = d.minymata.oles(); } catch (e) { d.log(`✗ μητρώο μηνυμάτων: ${e.message}`); return {}; }
  const egine = {};
  const prs = new Map();
  for (const e of eggrafes) {
    const kl = `${e.repo}#${e.n}`;
    if (diavastikan.has(e.repo) && !anoixta.has(kl)) prs.set(kl, e);
  }
  for (const [kl, e] of prs) {
    let state;
    try { state = await d.gh(e.repo).katastasi(e.n); } catch (err) { d.log(`✗ πύλη ${kl}: κατάσταση για το μητρώο μηνυμάτων: ${err.message.slice(0, 200)}`); continue; }
    const katastasi = state === 'MERGED' ? 'mpike' : state === 'CLOSED' ? 'kleisto' : null;
    if (!katastasi) continue;
    const n = await enimeroseMinymataPR({ tg: d.tg, chatId: d.chatId, mitroo: d.minymata, log: d.log }, e.repo, e.n, katastasi);
    egine[kl] = katastasi;
    d.log(`[PR ${onomaPR({ n: e.n, kod: kodikosRepo(e.repo) })}] ${katastasi === 'mpike' ? 'μπήκε' : 'έκλεισε'}: ${n} μήνυμα(τα) χωρίς κουμπιά`);
  }
  return egine;
}

/** Ο βρόχος της πύλης: ένας γύρος κάθε KATHE_PYLI_MS, χωρίς επανείσοδο (ο επόμενος ξεκινά μόνο όταν τελειώσει ο
 *  προηγούμενος). Τρέχει σε δικό του worker thread (pyli_g_ergatis.mjs), ώστε τα spawnSync του κύριου βρόχου
 *  (γέφυρα θεμάτων / firebase, συγχρονισμός / git, ανέβασμα) να μην τον σταματούν για λεπτά. */
export async function vroxosPylis(d, { perimene = ms => new Promise(r => setTimeout(r, ms)), synexise = () => true } = {}) {
  while (synexise()) {
    await gyrosPylis(d).catch(e => d.log(`✗ πύλη: ${String(e?.message ?? e).slice(0, 300)}`));
    if (!synexise()) break;
    await perimene(KATHE_PYLI_MS);
  }
}

/** Το κύριο νήμα ξεκινά τον worker της πύλης. ftiaxe() = new Worker(…). Μηνύματα { log } πάνε στο log του bot, { lixi } στον φύλακα λήξεων.
 *  Αν ο worker πέσει (error / exit χωρίς stamata), zei() = false και το bot ξανατρέχει την πύλη μέσα στον βρόχο του
 *  (όπως πριν): η πύλη δεν σταματά ποτέ. */
export function ergatisPylis({ ftiaxe, log, onoma = 'πύλη', pesLixi = () => {} }) {   // onoma: και για τη γέφυρα θεμάτων (TG-ΤΑΧ-01)
  let zei = false, stamatise = false, w = null;
  try {
    w = ftiaxe();
    zei = true;
  } catch (e) {
    log(`✗ ${onoma}: ο worker δεν ξεκίνησε (${e.message}) — η ${onoma} τρέχει μέσα στον βρόχο`);
    return { zei: () => false, stamata: async () => {} };
  }
  w.on('message', m => { if (m && typeof m.log === 'string') log(m.log); if (typeof m?.lixi === 'boolean') pesLixi(m.lixi); });
  w.on('error', e => { zei = false; log(`✗ ${onoma}: ο worker έπεσε (${String(e?.message ?? e).slice(0, 300)}) — η ${onoma} τρέχει μέσα στον βρόχο`); });
  w.on('exit', code => {
    if (zei && !stamatise) log(`✗ ${onoma}: ο worker τερμάτισε (κωδικός ${code}) — η ${onoma} τρέχει μέσα στον βρόχο`);
    zei = false;
  });
  w.unref?.();   // δεν κρατά ζωντανή τη διεργασία (επανεκκίνηση του bot)
  return {
    zei: () => zei,
    stamata: async () => { stamatise = true; zei = false; try { await w.terminate(); } catch { /* */ } },
  };
}
