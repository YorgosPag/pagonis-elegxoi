// GitHub Actions (telegram-egkrisi.yml): περιμένει τους ελέγχους του PR και στέλνει μήνυμα έγκρισης στο ΠΡΟΣΩΠΙΚΟ
// Telegram του Γιώργου (ξεχωριστό bot, ΟΧΙ το @Pagonis_Elegxoi_bot), με κουμπιά «✅ Εγκρίνω» / «❌ Απορρίπτω».
// Χωρίς τα Secrets TELEGRAM_EGKRISI_TOKEN / TELEGRAM_EGKRISI_CHAT_ID, ή αν το Telegram δεν απαντήσει «ok»: η εργασία
// ΑΠΟΤΥΓΧΑΝΕΙ (κόκκινη) με «ΔΕΝ στάλθηκε ειδοποίηση — …» (ΠΥΛΗ-01 σημ. 8: απουσία ρύθμισης = σφάλμα, ποτέ σιωπηλή
// παράλειψη· η πράσινη παράλειψη έκρυψε τις ειδοποιήσεις των PR #25, #27, #29, #31 του pagonis-bim).
// Μεταβλητές: PR_NUMBER, PR_TITLE, PR_URL, PR_BODY, PR_SHA, PR_KLADOS, PR_ETIKETES (χωρισμένες με κόμμα),
//             ENERGEIA, ETIKETA (github.event.action / label.name· «labeled» ⇒ μήνυμα «έτοιμο για έγκριση», ΠΥΛΗ-05),
//             PR_ARXEIA_PLITHOS (changed_files· η λίστα αρχείων πρέπει να το καλύπτει, ΠΥΛΗ-02),
//             GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_API_URL,
//             TELEGRAM_API (μόνο για δοκιμές), ANAMONI_ELEGXON_S (προεπιλογή 1200), BIMA_S (προεπιλογή 15).
import { pathToFileURL } from 'node:url';
import {
  ERGASIA_TELEGRAM, ETIKETES, KLADOS_KANONA, diadromesArxeion, html, keimenoElegxon, kodikosRepo, onomaPR, pliktrologio,
  synopsiElegxon, telegram, xreiazetaiElegxoClaude,
} from './egkriseis_koina.mjs';

/** Η ενότητα «Τι άλλαξε» του PR (από το πρότυπο), αλλιώς η αρχή του κειμένου· έως 500 χαρακτήρες. */
export function perilipsi(soma) {
  const s = String(soma || '').replace(/<!--[\s\S]*?-->/g, '').replaceAll('\r\n', '\n');
  const m = /^##\s*Τι άλλαξε\s*\n([\s\S]*?)(?=^##\s|$(?![\s\S]))/m.exec(s);
  const t = (m ? m[1] : s).trim().replace(/\n{3,}/g, '\n\n');
  if (!t) return '(χωρίς περιγραφή)';
  return t.length > 500 ? `${t.slice(0, 497)}…` : t;
}

/** Τα εισιτήρια που κλείνει το PR (Closes/Fixes/Resolves #n). */
export const eisitiria = soma => [...String(soma || '').matchAll(/\b(?:closes|fixes|resolves)\s+#(\d+)/gi)].map(m => `#${m[1]}`);

export function minima({ n, titlos, url, soma, elegxoi, kod = '', klados = '', etiketes = [], diadromes = null }) {
  const eis = eisitiria(soma);
  const claude = xreiazetaiElegxoClaude({ klados, etiketes, diadromes })
    ? [`🔎 Χρειάζεται έλεγχο Claude (ετικέτα ${ETIKETES.elegxthike}) πριν από το merge.`] : [];
  // ΠΥΛΗ-07 (εισιτήριο 708): ενημερωτικό, χωρίς κουμπιά· τα κουμπιά έρχονται μόνο με το «έτοιμο για έγκριση»
  const koumpia = `ℹ️ Τα κουμπιά έγκρισης έρχονται με νέο μήνυμα, όταν οι έλεγχοι είναι πράσινοι${claude.length ? ' και υπάρχει ΔΕΚΤΟ του Claude' : ''}.`;
  return [
    `🔔 <b>Έγκριση PR ${html(onomaPR({ n, kod }))}</b>`,
    `<b>${html(titlos)}</b>`,
    `Εισιτήριο: ${eis.length ? eis.join(', ') : '—'}`,
    '',
    html(perilipsi(soma)),
    '',
    `Έλεγχοι: ${keimenoElegxon(elegxoi)}`,
    ...claude,
    koumpia,
    `<a href="${html(url)}">Άνοιγμα στο GitHub</a>`,
  ].join('\n');
}

/** Οι διαδρομές του PR από το REST `pulls/{n}/files` (σελίδες των 100, ως 30 = όριο 3000 του GitHub), για την εξαίρεση
 *  των kanonas/… (ΠΥΛΗ-02). Σφάλμα ή λίστα που δεν καλύπτει το plithos → null = «χρειάζεται έλεγχο» (ποτέ εξαίρεση από αποτυχία). */
export async function diadromesPR({ api, repo, n, token, plithos }) {
  try {
    const arxeia = [];
    for (let selida = 1; selida <= 30; selida++) {
      const r = await fetch(`${api}/repos/${repo}/pulls/${Number(n)}/files?per_page=100&page=${selida}`, {
        headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
      });
      if (!r.ok) return null;
      const s = await r.json();
      if (!Array.isArray(s)) return null;
      arxeia.push(...s);
      if (s.length < 100) break;
    }
    return diadromesArxeion(arxeia, plithos === '' || plithos == null ? null : plithos);
  } catch { return null; }
}

/** Περιμένει να τελειώσουν οι έλεγχοι του sha (εκτός από αυτή την εργασία)· επιστρέφει τη σύνοψη. */
export async function perimeneElegxous({ api, repo, sha, token, anamoniS = 1200, bimaS = 15 }) {
  const telos = Date.now() + anamoniS * 1000;
  for (;;) {
    const r = await fetch(`${api}/repos/${repo}/commits/${sha}/check-runs?per_page=100`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
    });
    if (!r.ok) throw new Error(`GitHub check-runs: HTTP ${r.status}`);
    const s = synopsiElegxon((await r.json()).check_runs, [ERGASIA_TELEGRAM]);
    if ((s.katastasi !== 'trexei' && s.katastasi !== 'kanenas') || Date.now() >= telos) return s;
    await new Promise(res => setTimeout(res, bimaS * 1000));
  }
}

/** ΠΥΛΗ-05: γιατί ένα PR που μόλις πήρε την ετικέτα elegxthike-claude ΔΕΝ είναι έτοιμο για έγκριση· null = έτοιμο. pr =
 *  όπως είναι στο GitHub τη στιγμή της αποστολής, sha = η έκδοση που είχε όταν μπήκε η ετικέτα. Ίδιοι λόγοι με όσους
 *  θα σταματούσαν το πάτημα στο egkriseis_telegram.mjs: κουμπί «Εγκρίνω» φεύγει μόνο αν μπορεί να κάνει merge. */
export function giatiOxi({ pr, sha, elegxoi }) {
  const etiketes = pr.labels.map(l => l.name);
  if (pr.head.sha !== sha) {
    return `Μπήκε νέο commit μετά τον έλεγχο (${sha.slice(0, 7)} → ${pr.head.sha.slice(0, 7)})· χρειάζεται νέο έλεγχο Claude.`;
  }
  if (!etiketes.includes(ETIKETES.elegxthike)) return `Η ετικέτα ${ETIKETES.elegxthike} αφαιρέθηκε· χρειάζεται νέο έλεγχο Claude.`;
  if (pr.draft) return 'Το PR έγινε ξανά πρόχειρο (draft).';
  const apofasi = [ETIKETES.aporrifthike, ETIKETES.egkrithike].find(e => etiketes.includes(e));
  if (apofasi) return `Το PR έχει ήδη την ετικέτα ${apofasi}· όσο μένει, το «Εγκρίνω» δεν κάνει τίποτα.`;
  if (elegxoi.katastasi !== 'prasino') return 'Οι έλεγχοι δεν είναι πράσινοι. Μόλις γίνουν, η ετικέτα θέλει να βγει και να ξαναμπεί.';
  return null;
}

const SIMANSI_ELEGXOU = /^\s*<!--\s*elegxos-claude\s+apofasi=(dekto|allages)\s+sha=([0-9a-f]{40})\s*-->/;
const MELI = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);

/** Η απόφαση του ανεξάρτητου ελέγχου Claude (ΠΥΛΗ-01) από τα σχόλια του PR: το νεότερο σχόλιο μέλους με σήμανση
 *  `<!-- elegxos-claude apofasi=… sha=… -->`. Για άλλο sha ⇒ eidos 'palio'· χωρίς σχόλιο ⇒ 'kanena'. Μόνο ανάγνωση. */
export function apofasiElegxouClaude(sxolia = [], sha) {
  let teleutaio = null;
  for (const c of sxolia) {
    if (!MELI.has(c.author_association)) continue;
    const m = SIMANSI_ELEGXOU.exec(String(c.body ?? ''));
    if (m && (!teleutaio || String(c.created_at) >= String(teleutaio.c.created_at))) teleutaio = { c, m };
  }
  if (!teleutaio) return { eidos: 'kanena' };
  const { c, m } = teleutaio;
  const grammes = String(c.body).split('\n').slice(1).map(g => g.trim()).filter(Boolean);
  const synopsi = (grammes[0] || '').replace(/[*_`#>]/g, '').slice(0, 200);
  return { eidos: m[2] === sha ? m[1] : 'palio', url: c.html_url, synopsi };
}

export function grammesElegxouClaude(a) {
  if (!a || a.eidos === 'kanena') return ['Έλεγχος Claude: δεν βρέθηκε σχόλιο ελέγχου'];
  const sindesmos = a.url ? ` · <a href="${html(a.url)}">σχόλιο ελέγχου</a>` : '';
  if (a.eidos === 'palio') return [`⚠️ Έλεγχος Claude: ο έλεγχος αφορά παλιό commit${sindesmos}`];
  return [`${a.eidos === 'dekto' ? '✅ Έλεγχος Claude: ΔΕΚΤΟ' : '✏️ Έλεγχος Claude: ΑΛΛΑΓΕΣ'}${sindesmos}`, ...(a.synopsi ? [html(a.synopsi)] : [])];
}

export function minimaEtoimo({ n, kod = '', pr, sha, elegxoi, giati, claude = null, exairesi = false }) {
  const onoma = html(onomaPR({ n, kod }));
  const epikefalida = claude?.eidos === 'allages' ? `✏️ <b>PR ${onoma}: ζητήθηκαν αλλαγές — μην εγκρίνεις</b>`
    : giati ? `⚠️ <b>PR ${onoma}: ελέγχθηκε, αλλά δεν είναι έτοιμο για έγκριση</b>`
      : exairesi ? `✅ <b>Έτοιμο για έγκριση (ΠΥΛΗ-02: μόνο αρχεία mitroo/): PR ${onoma}</b>`
        : !claude || claude.eidos === 'kanena' ? `🔎 <b>PR ${onoma}: αναμένεται έλεγχος Claude</b>`
          : `✅ <b>Ελέγχθηκε — έτοιμο για έγκριση: PR ${onoma}</b>`;
  return [
    epikefalida,
    `<b>${html(pr.title)}</b>`,
    ...(giati ? ['', html(giati)] : [`Εισιτήριο: ${eisitiria(pr.body).join(', ') || '—'}`, '', html(perilipsi(pr.body))]),
    '',
    `Έκδοση που ελέγχθηκε: <code>${sha.slice(0, 7)}</code>`,
    `Έλεγχοι: ${html(keimenoElegxon(elegxoi))}`,
    ...(claude ? grammesElegxouClaude(claude) : []),
    `<a href="${html(pr.html_url)}">Άνοιγμα στο GitHub</a>`,
  ].join('\n');
}

/** Το ίχνος της ΠΥΛΗ-05: σχόλιο στο PR με κρυφό σημάδι ανά έκδοση και είδος μηνύματος. Δύο είδη, ώστε το «δεν είναι έτοιμο»
 *  να μην κόβει το «έτοιμο» της ίδιας έκδοσης, όταν οι έλεγχοι ξανατρέξουν και γίνουν πράσινοι. */
export const simadi = (sha, etoimo) => `<!-- pyli-05:${etoimo ? 'etoimo' : 'oxi-etoimo'}:${sha} -->`;
const GRAFEAS_IXNOUS = 'github-actions[bot]';   // ο χρήστης του github.token· σημάδι σε σχόλιο άλλου δεν μετρά

/** Κλήσεις REST του ίχνους: έως 3 προσπάθειες, 30'' η καθεμία. */
function github({ api, repo, token, bimaS }) {
  return async (diadromi, soma) => {
    for (let i = 1; ; i++) {
      try {
        const r = await fetch(`${api}/repos/${repo}/${diadromi}`, {
          method: soma ? 'POST' : 'GET', signal: AbortSignal.timeout(30_000), body: soma && JSON.stringify(soma),
          headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return await r.json();
      } catch (e) {
        if (i >= 3) throw new Error(`GitHub ${diadromi.split('?')[0]}: ${e.message}`);
        await new Promise(res => setTimeout(res, bimaS * 1000));
      }
    }
  };
}

async function sxoliaPR(gh, n) {
  const ola = [];
  for (let selida = 1; ; selida++) {
    const s = await gh(`issues/${n}/comments?per_page=100&page=${selida}`);
    ola.push(...s);
    if (s.length < 100) return ola;
  }
}

async function exeiIxnos(gh, n, sim) {
  for (let selida = 1; ; selida++) {
    const s = await gh(`issues/${n}/comments?per_page=100&page=${selida}`);
    if (s.some(c => c.user?.login === GRAFEAS_IXNOUS && String(c.body).includes(sim))) return true;
    if (s.length < 100) return false;
  }
}

/** ΠΥΛΗ-05: μπήκε η elegxthike-claude ⇒ ΝΕΟ μήνυμα με κουμπιά για την έκδοση που ελέγχθηκε. Σειρά: αναμονή ελέγχων → το PR
 *  όπως είναι ΤΩΡΑ → ίχνος → μήνυμα → ίχνος. Το ίχνος που δεν διαβάζεται ή δεν γράφεται δεν κρύβει το μήνυμα (καλύτερα
 *  διπλό παρά κανένα), αλλά αφήνει ::warning. */
async function etoimo({ tg, chat, n, sha, kod, api, repo, token, anamoniS, bimaS, log }) {
  const gh = github({ api, repo, token, bimaS });
  const proeidopoiisi = e => log(`::warning title=Telegram::ίχνος ΠΥΛΗ-05: ${e.message}`);
  const elegxoi = await perimeneElegxous({ api, repo, sha, token, anamoniS, bimaS });
  const pr = await gh(`pulls/${n}`);
  if (pr.state !== 'open') { log(`Το PR ${onomaPR({ n, kod })} έχει ήδη κλείσει: κανένα μήνυμα`); return 'kleisto'; }
  const claude = apofasiElegxouClaude(await sxoliaPR(gh, n).catch(e => { proeidopoiisi(e); return []; }), sha);
  const giati = giatiOxi({ pr, sha, elegxoi })
    || (claude.eidos === 'allages' ? 'Ο έλεγχος Claude ζήτησε αλλαγές· το «Εγκρίνω» δεν προσφέρεται μέχρι νέο έλεγχο.' : null);
  const sim = simadi(sha, !giati);
  if (await exeiIxnos(gh, n, sim).catch(e => { proeidopoiisi(e); return false; })) {
    log(`Το μήνυμα για την έκδοση ${sha.slice(0, 7)} έχει ήδη σταλεί: κανένα δεύτερο`);
    return 'idi';
  }
  await tg('sendMessage', {
    chat_id: chat, parse_mode: 'HTML', disable_web_page_preview: true, text: minimaEtoimo({ n, kod, pr, sha, elegxoi, giati, claude }),
    ...(giati ? {} : { reply_markup: pliktrologio(n, sha, kod) }),
  });
  const ti = giati ? `«⚠️ δεν είναι έτοιμο για έγκριση» (${giati})` : '«✅ Ελέγχθηκε — έτοιμο για έγκριση»';
  await gh(`issues/${n}/comments`, { body: `Στάλθηκε στο Telegram: ${ti}, έκδοση ${sha.slice(0, 7)}.\n${sim}` }).catch(proeidopoiisi);
  log(`✓ PR ${onomaPR({ n, kod })}, έκδοση ${sha.slice(0, 7)}: ${ti}`);
  return giati ? 'oxi-etoimo' : 'etoimo';
}

/** `log`: πού γράφονται τα μηνύματα προόδου. Στα τεστ δίνεται συλλέκτης: ποτέ απευθείας στο stdout της διεργασίας του
 *  `node --test`, που είναι το κανάλι των αναφορών του (ΤΕΣΤ-NODE-01, #91). */
export async function kyrio(env = process.env, { log = console.log } = {}) {
  const labeled = env.ENERGEIA === 'labeled';
  if (labeled && env.ETIKETA !== ETIKETES.elegxthike) {
    log(`Ετικέτα «${env.ETIKETA}»: δεν αφορά την έγκριση, κανένα μήνυμα`);
    return 'alli-etiketa';
  }
  const kleidi = env.TELEGRAM_EGKRISI_TOKEN, chat = env.TELEGRAM_EGKRISI_CHAT_ID;
  const leipoun = [!kleidi && 'TELEGRAM_EGKRISI_TOKEN', !chat && 'TELEGRAM_EGKRISI_CHAT_ID'].filter(Boolean);
  if (leipoun.length) {
    throw new Error(`ΔΕΝ στάλθηκε ειδοποίηση — λείπει το Secret ${leipoun.join(' / ')} του ${env.GITHUB_REPOSITORY || 'repository'} `
      + '(Settings → Secrets and variables → Actions)');
  }
  const n = Number(env.PR_NUMBER), sha = env.PR_SHA;
  if (!n || !/^[0-9a-f]{40}$/.test(sha || '')) throw new Error('λείπει ο αριθμός ή το sha του PR');
  const kod = kodikosRepo(env.GITHUB_REPOSITORY);   // πριν από κάθε αναμονή: άγνωστο repository = σφάλμα αμέσως
  const pros = {
    api: env.GITHUB_API_URL || 'https://api.github.com', repo: env.GITHUB_REPOSITORY, token: env.GITHUB_TOKEN,
    anamoniS: Number(env.ANAMONI_ELEGXON_S || 1200), bimaS: Number(env.BIMA_S || 15),
  };
  const tg = telegram(kleidi, env.TELEGRAM_API || undefined);
  if (labeled) {
    return etoimo({ ...pros, tg, chat, n, sha, kod, log }).catch(e => { throw new Error(`ΔΕΝ στάλθηκε ειδοποίηση — ${e.message}`); });
  }
  const elegxoi = await perimeneElegxous({ ...pros, sha });
  const etiketes = String(env.PR_ETIKETES || '').split(',').map(e => e.trim()).filter(Boolean);
  const klados = env.PR_KLADOS || '';
  const diadromes = klados.startsWith(KLADOS_KANONA)
    ? await diadromesPR({
      api: env.GITHUB_API_URL || 'https://api.github.com', repo: env.GITHUB_REPOSITORY, n, token: env.GITHUB_TOKEN,
      plithos: env.PR_ARXEIA_PLITHOS,
    })
    : null;
  try {
    await tg('sendMessage', {
      chat_id: chat, parse_mode: 'HTML', disable_web_page_preview: true,
      text: minima({ n, titlos: env.PR_TITLE, url: env.PR_URL, soma: env.PR_BODY, elegxoi, kod, klados, etiketes, diadromes }),
    });
  } catch (e) { throw new Error(`ΔΕΝ στάλθηκε ειδοποίηση — ${e.message}`); }
  log(`✓ Στάλθηκε μήνυμα έγκρισης για το PR ${onomaPR({ n, kod })} (έλεγχοι: ${keimenoElegxon(elegxoi)})`);
  return 'stalthike';
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  // ::error = σημείωση στη σελίδα του PR· έξοδος 1 = κόκκινη εργασία (ΠΥΛΗ-01 σημ. 8)
  kyrio().catch(e => { console.error(`::error title=Telegram::✗ ${e.message}`); process.exitCode = 1; });
}
