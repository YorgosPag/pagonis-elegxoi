// GitHub Actions (telegram-egkrisi.yml): περιμένει τους ελέγχους του PR και στέλνει μήνυμα έγκρισης στο ΠΡΟΣΩΠΙΚΟ
// Telegram του Γιώργου (ξεχωριστό bot, ΟΧΙ το @Pagonis_Elegxoi_bot), με κουμπιά «✅ Εγκρίνω» / «❌ Απορρίπτω».
// Χωρίς τα Secrets TELEGRAM_EGKRISI_TOKEN / TELEGRAM_EGKRISI_CHAT_ID, ή αν το Telegram δεν απαντήσει «ok»: η εργασία
// ΑΠΟΤΥΓΧΑΝΕΙ (κόκκινη) με «ΔΕΝ στάλθηκε ειδοποίηση — …» (ΠΥΛΗ-01 σημ. 8: απουσία ρύθμισης = σφάλμα, ποτέ σιωπηλή
// παράλειψη· η πράσινη παράλειψη έκρυψε τις ειδοποιήσεις των PR #25, #27, #29, #31 του pagonis-bim).
// Μεταβλητές: PR_NUMBER, PR_TITLE, PR_URL, PR_BODY, PR_SHA, PR_KLADOS, PR_ETIKETES (χωρισμένες με κόμμα),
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
  return [
    `🔔 <b>Έγκριση PR ${html(onomaPR({ n, kod }))}</b>`,
    `<b>${html(titlos)}</b>`,
    `Εισιτήριο: ${eis.length ? eis.join(', ') : '—'}`,
    '',
    html(perilipsi(soma)),
    '',
    `Έλεγχοι: ${keimenoElegxon(elegxoi)}`,
    ...claude,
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

export async function kyrio(env = process.env) {
  const kleidi = env.TELEGRAM_EGKRISI_TOKEN, chat = env.TELEGRAM_EGKRISI_CHAT_ID;
  const leipoun = [!kleidi && 'TELEGRAM_EGKRISI_TOKEN', !chat && 'TELEGRAM_EGKRISI_CHAT_ID'].filter(Boolean);
  if (leipoun.length) {
    throw new Error(`ΔΕΝ στάλθηκε ειδοποίηση — λείπει το Secret ${leipoun.join(' / ')} του ${env.GITHUB_REPOSITORY || 'repository'} `
      + '(Settings → Secrets and variables → Actions)');
  }
  const n = Number(env.PR_NUMBER), sha = env.PR_SHA;
  if (!n || !/^[0-9a-f]{40}$/.test(sha || '')) throw new Error('λείπει ο αριθμός ή το sha του PR');
  const kod = kodikosRepo(env.GITHUB_REPOSITORY);   // πριν από κάθε αναμονή: άγνωστο repository = σφάλμα αμέσως
  const elegxoi = await perimeneElegxous({
    api: env.GITHUB_API_URL || 'https://api.github.com', repo: env.GITHUB_REPOSITORY, sha, token: env.GITHUB_TOKEN,
    anamoniS: Number(env.ANAMONI_ELEGXON_S || 1200), bimaS: Number(env.BIMA_S || 15),
  });
  const tg = telegram(kleidi, env.TELEGRAM_API || undefined);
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
      reply_markup: pliktrologio(n, sha, kod),
    });
  } catch (e) { throw new Error(`ΔΕΝ στάλθηκε ειδοποίηση — ${e.message}`); }
  console.log(`✓ Στάλθηκε μήνυμα έγκρισης για το PR ${onomaPR({ n, kod })} (έλεγχοι: ${keimenoElegxon(elegxoi)})`);
  return 'stalthike';
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  // ::error = σημείωση στη σελίδα του PR· έξοδος 1 = κόκκινη εργασία (ΠΥΛΗ-01 σημ. 8)
  kyrio().catch(e => { console.error(`::error title=Telegram::✗ ${e.message}`); process.exitCode = 1; });
}
