// Ερωτήσεις των λωρίδων προς τον Claude-συντονιστή (ΕΡΩΤ-01), χωρίς τον Γιώργο όπου δεν χρειάζεται.
// Κανόνας του Γιώργου (18/12/2026): ερωτήσεις για πρότυπα, άδειες λογισμικού, καλές πρακτικές ή «τι κάνουν οι μεγάλοι»
// τις απαντά ο Claude-συντονιστής. Στον Γιώργο (Telegram) πάνε μόνο: κόστος, αλλαγή στόχου / εύρους, ό,τι δίνεται σε
// τρίτους, ή ασαφή. Δωρεάν άδειες (MIT, BSD, Apache, LGPL, GPL, MPL) για χρήση μόνο στο γραφείο = εγκεκριμένες.
//
// Ροή (όλα πάνω στο GitHub, χωρίς server, χωρίς συνδρομή):
//   1. Η λωρίδα:   node scripts/erotiseis_loridon.mjs neo <Α|Β> <αρχείο.md>
//      → εισιτήριο στο pagonis-elegxoi με ετικέτα erotisi-loridas· πρώτη γραμμή του κειμένου <!-- erotisi-loridas lorida=Α -->.
//      Πρώτη γραμμή του αρχείου = τίτλος· τα υπόλοιπα = η ερώτηση (επιλογές, πρόταση της λωρίδας, πηγές).
//   2. Ο Claude στο cloud (προγραμματισμένη εργασία, κάθε ώρα) διαβάζει τα ανοιχτά και γράφει ΕΝΑ σχόλιο:
//        <!-- apantisi eidos=syntonistis -->   + η απάντηση, και κλείνει το εισιτήριο, ή
//        <!-- pros-giorgo -->                  + η ερώτηση με απλά λόγια για τον Γιώργο και η πρότασή του.
//   3. Το bot εγκρίσεων του γραφείου (egkriseis_telegram.mjs), κάθε 5′: για κάθε «pros-giorgo», ή ερώτηση χωρίς καμία
//      απάντηση για πάνω από 3 ώρες, ΕΝΑ μήνυμα Telegram στον Γιώργο (ίχνος: σχόλιο <!-- telegram-erotisi … -->).
//      Ο Γιώργος απαντά με «Απάντηση» (reply) στο μήνυμα· το bot γράφει <!-- apantisi eidos=giorgos --> και κλείνει.
//   4. Η λωρίδα:   node scripts/erotiseis_loridon.mjs anamoni <αριθμός>
//      Ρωτά κάθε 60″, τελειώνει μόνο του το πολύ σε 9′ και τυπώνει:
//        ΑΠΑΝΤΗΣΗ #n από=syntonistis|giorgos σχόλιο=<url>   και από κάτω το κείμενο της απάντησης
//        ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ #n                                  ο συντονιστής τη στέλνει στον Γιώργο
//        ΑΝΑΜΟΝΗ #n                                          τίποτα ακόμη (η λωρίδα ξανακαλεί ή συνεχίζει άλλη δουλειά)
// Μετράνε μόνο σχόλια μελών του repository (OWNER / MEMBER / COLLABORATOR) με τη σήμανση στην ΠΡΩΤΗ γραμμή.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { anamene, kanonikiLorida } from './anamoni_apofasis.mjs';
import { REPO } from './egkriseis_koina.mjs';

export const ETIKETA_EROTISIS = 'erotisi-loridas';
export const ETIKETA_GIORGOS = 'rotise-giorgo';
/** Χωρίς καμία απάντηση τόσο καιρό ⇒ μήνυμα στον Γιώργο (η προγραμματισμένη εργασία τρέχει κάθε ώρα). */
export const ORIO_APANTISIS_MS = 3 * 60 * 60_000;
/** Κάθε πόσο το bot κοιτά τις ερωτήσεις (δεν χρειάζεται σε κάθε γύρο του Telegram). */
export const KATHE_ELEGXO_MS = 5 * 60_000;
const ORIO_GH_MS = 60_000;
const MELI = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);

export const simansiErotisis = lorida => `<!-- erotisi-loridas lorida=${lorida} -->`;
export const SIMANSI_EROTISIS = /^\s*<!--\s*erotisi-loridas\s+lorida=(Α|Β)\s*-->/;
export const simansiApantisis = apo => `<!-- apantisi eidos=${apo} -->`;
export const SIMANSI_APANTISIS = /^\s*<!--\s*apantisi\s+eidos=(syntonistis|giorgos)\s*-->/;
export const SIMANSI_PROS_GIORGO = /^\s*<!--\s*pros-giorgo\s*-->/;
export const simansiTelegram = aitia => `<!-- telegram-erotisi aitia=${aitia} -->`;
export const SIMANSI_TELEGRAM = /^\s*<!--\s*telegram-erotisi\s+aitia=(syntonistis|orio)\s*-->/;
/** Στο μήνυμα του Telegram: από εδώ το bot βρίσκει σε ποια ερώτηση απαντά ο Γιώργος (reply). */
export const SIMANSI_MINYMATOS = /Ερώτηση λωρίδας (?:Α|Β|\?) · #(\d{1,7})\b/;

const melos = s => MELI.has(String(s?.author_association || '').toUpperCase());
const xoris = (keimeno, regex) => String(keimeno || '').replace(regex, '').trim();
const xronos = s => String(s?.created_at || '');

/** Η κατάσταση μιας ερώτησης από το εισιτήριο του REST και τα σχόλιά του, σε χρονική σειρά.
 *  eidos: APANTISI (με apo, url, keimeno) | GIORGOS (ο συντονιστής τη στέλνει στον Γιώργο, με keimeno) | ANAMONI.
 *  telegram: null ή η αιτία για την οποία πρέπει ΤΩΡΑ να φύγει μήνυμα στον Γιώργο ('syntonistis' | 'orio'). */
export function katastasi(erotisi, sxolia = [], tora = Date.now()) {
  const n = erotisi?.number;
  const lorida = SIMANSI_EROTISIS.exec(String(erotisi?.body || ''))?.[1] || '?';
  const s = (sxolia || []).filter(melos).sort((a, b) => xronos(a).localeCompare(xronos(b)));
  const teleytaio = regex => s.filter(x => regex.test(String(x.body || ''))).at(-1);
  const apantisi = teleytaio(SIMANSI_APANTISIS);
  if (apantisi) {
    return {
      eidos: 'APANTISI', n, lorida, apo: SIMANSI_APANTISIS.exec(apantisi.body)[1], url: apantisi.html_url || '',
      keimeno: xoris(apantisi.body, SIMANSI_APANTISIS), telegram: null,
    };
  }
  const prosGiorgo = teleytaio(SIMANSI_PROS_GIORGO);
  const telegramMeta = apo => s.some(x => SIMANSI_TELEGRAM.test(String(x.body || '')) && (!apo || xronos(x) >= xronos(apo)));
  if (prosGiorgo) {
    return {
      eidos: 'GIORGOS', n, lorida, url: prosGiorgo.html_url || '', keimeno: xoris(prosGiorgo.body, SIMANSI_PROS_GIORGO),
      telegram: telegramMeta(prosGiorgo) ? null : 'syntonistis',
    };
  }
  const anoixti = Date.parse(erotisi?.created_at || '');
  const argei = Number.isFinite(anoixti) && tora - anoixti > ORIO_APANTISIS_MS;
  return { eidos: 'ANAMONI', n, lorida, telegram: argei && !telegramMeta(null) ? 'orio' : null };
}

export function grammi(k) {
  if (k.eidos === 'APANTISI') return `ΑΠΑΝΤΗΣΗ #${k.n} από=${k.apo} σχόλιο=${k.url}\n${k.keimeno}`;
  if (k.eidos === 'GIORGOS') return `ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ #${k.n}`;
  return `ΑΝΑΜΟΝΗ #${k.n}`;
}

/** Το μήνυμα του Telegram προς τον Γιώργο (απλό κείμενο, όχι HTML: το κείμενο το έγραψε Claude ή λωρίδα). */
export function minymaTelegram(erotisi, k) {
  const keimeno = k.telegram === 'syntonistis'
    ? k.keimeno
    : `Δεν απάντησε ο Claude για πάνω από ${Math.round(ORIO_APANTISIS_MS / 3_600_000)} ώρες. Η ερώτηση της λωρίδας:\n\n${xoris(erotisi.body, SIMANSI_EROTISIS)}`;
  const syntomo = keimeno.length > 3000 ? `${keimeno.slice(0, 2997)}…` : keimeno;
  return [
    `❓ Ερώτηση λωρίδας ${k.lorida} · #${k.n}`,
    String(erotisi.title || ''),
    '',
    syntomo,
    '',
    'Για να απαντήσεις: πάτα «Απάντηση» (Reply) σε αυτό το μήνυμα και γράψε ή υπαγόρευσε την απάντηση.',
    erotisi.html_url || '',
  ].join('\n');
}

/** Το gh για τις ερωτήσεις: μόνο REST (`gh api`), με όριο χρόνου σε κάθε κλήση. trexe = άλλο spawnSync μόνο για δοκιμές. */
export function ghErotiseis(repo = REPO, trexe = spawnSync) {
  const api = (args, json = true) => {
    const r = trexe('gh', ['api', ...args], { encoding: 'utf8', timeout: ORIO_GH_MS, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`gh api ${args.find(a => a.startsWith('repos/')) || ''}: ${(r.stderr || r.error?.message || '').trim().slice(0, 200)}`);
    return json ? JSON.parse(r.stdout) : r.stdout;
  };
  return {
    anoixtes: () => api([`repos/${repo}/issues?labels=${ETIKETA_EROTISIS}&state=open&per_page=100`]).filter(i => !i.pull_request),
    erotisi: n => api([`repos/${repo}/issues/${Number(n)}`]),
    sxolia: n => api(['--paginate', '--slurp', `repos/${repo}/issues/${Number(n)}/comments?per_page=100`]).flat(),
    sxolio: (n, keimeno) => api(['-X', 'POST', `repos/${repo}/issues/${Number(n)}/comments`, '-f', `body=${keimeno}`]),
    kleise: n => api(['-X', 'PATCH', `repos/${repo}/issues/${Number(n)}`, '-f', 'state=closed', '-f', 'state_reason=completed']),
    neo: (titlos, soma) => api(['-X', 'POST', `repos/${repo}/issues`, '-f', `title=${titlos}`, '-f', `body=${soma}`,
      '-f', `labels[]=${ETIKETA_EROTISIS}`]),
  };
}

/** Bot εγκρίσεων, κάθε KATHE_ELEGXO_MS: μηνύματα στον Γιώργο όπου χρειάζεται. d = { gh: πελάτης ghErotiseis,
 *  steile: text => Promise, log, tora }. Σφάλμα σε μία ερώτηση δεν σταματά τις άλλες. Πρώτα το Telegram, μετά το ίχνος:
 *  αν το ίχνος αποτύχει, το χειρότερο είναι δεύτερο μήνυμα στον επόμενο γύρο, ποτέ χαμένο. */
export async function elegxeErotiseis(d) {
  const tora = d.tora || Date.now;
  const apotelesmata = [];
  let anoixtes;
  try { anoixtes = d.gh.anoixtes(); } catch (e) { d.log(`✗ ερωτήσεις λωρίδων: ${e.message}`); return ['sfalma']; }
  for (const erotisi of anoixtes) {
    try {
      const k = katastasi(erotisi, d.gh.sxolia(erotisi.number), tora());
      if (!k.telegram) { apotelesmata.push('tipota'); continue; }
      await d.steile(minymaTelegram(erotisi, k));
      d.gh.sxolio(erotisi.number, `${simansiTelegram(k.telegram)}\nΣτάλθηκε στον Γιώργο στο Telegram.`);
      d.log(`[ερώτηση #${erotisi.number}] μήνυμα στον Γιώργο (${k.telegram})`);
      apotelesmata.push(`telegram-${k.telegram}`);
    } catch (e) {
      d.log(`✗ [ερώτηση #${erotisi.number}] ${e.message}`);
      apotelesmata.push('sfalma');
    }
  }
  return apotelesmata;
}

/** Bot εγκρίσεων: μήνυμα του Γιώργου που απαντά (reply) σε μήνυμα ερώτησης του bot → σχόλιο-απάντηση + κλείσιμο.
 *  null αν το μήνυμα δεν είναι τέτοια απάντηση (τότε το χειρίζεται ό,τι υπήρχε πριν). d = { chatId, gh, tg, log }. */
export async function apantisiGiorgou(minyma, d) {
  const proto = minyma?.reply_to_message;
  const m = proto?.from?.is_bot ? SIMANSI_MINYMATOS.exec(String(proto.text || '')) : null;
  if (!m || String(minyma.chat?.id) !== d.chatId || String(minyma.from?.id) !== d.chatId) return null;
  const keimeno = String(minyma.text || '').trim();
  const n = Number(m[1]);
  const apanta = text => d.tg('sendMessage', { chat_id: d.chatId, text, reply_to_message_id: minyma.message_id });
  if (!keimeno) { await apanta('Η απάντηση πρέπει να είναι κείμενο (ή υπαγόρευση που γίνεται κείμενο).'); return 'keni'; }
  try {
    const erotisi = d.gh.erotisi(n);
    if (!(erotisi.labels || []).some(l => (l?.name ?? l) === ETIKETA_EROTISIS)) throw new Error(`το #${n} δεν είναι ερώτηση λωρίδας`);
    d.gh.sxolio(n, `${simansiApantisis('giorgos')}\n${keimeno}`);
    try { d.gh.kleise(n); } catch (e) { d.log(`✗ [ερώτηση #${n}] κλείσιμο: ${e.message}`); }
    d.log(`[ερώτηση #${n}] απάντηση του Γιώργου γράφτηκε`);
    await apanta(`✅ Η απάντησή σου πήγε στη λωρίδα (ερώτηση #${n}).`);
    return 'apantithike';
  } catch (e) {
    d.log(`✗ [ερώτηση #${n}] απάντηση του Γιώργου: ${e.message}`);
    await apanta(`❌ Η απάντηση ΔΕΝ γράφτηκε (ερώτηση #${n}). Ξαναδοκίμασε σε λίγο.`).catch(() => {});
    return 'sfalma';
  }
}

/** Τίτλος και κείμενο από το αρχείο της λωρίδας: πρώτη μη κενή γραμμή (χωρίς #) = τίτλος, τα υπόλοιπα = ερώτηση. */
export function apoArxeio(periexomeno, lorida) {
  const grammes = String(periexomeno || '').replaceAll('\r\n', '\n').split('\n');
  const i = grammes.findIndex(g => g.trim());
  if (i < 0) return null;
  const titlos = grammes[i].replace(/^#+\s*/, '').trim().slice(0, 200);
  const soma = grammes.slice(i + 1).join('\n').trim();
  if (!titlos || !soma) return null;
  return { titlos: `[Λωρίδα ${lorida}] ${titlos}`, soma: `${simansiErotisis(lorida)}\n${soma}` };
}

async function cli([entoli, ...args], gh = ghErotiseis()) {
  if (entoli === 'neo') {
    const lorida = kanonikiLorida(args[0]);
    let e = null;
    try { e = lorida && apoArxeio(readFileSync(args[1], 'utf8'), lorida); } catch (err) { console.error(`✗ ${err.message}`); }
    if (!e) { console.error('Χρήση: node scripts/erotiseis_loridon.mjs neo <Α|Β> <αρχείο.md> (1η γραμμή τίτλος, μετά η ερώτηση)'); return 1; }
    const i = gh.neo(e.titlos, e.soma);
    console.log(`ΕΡΩΤΗΣΗ #${i.number} ${i.html_url}`);
    return 0;
  }
  if (entoli === 'anamoni') {
    const n = Number(args[0]);
    if (!Number.isInteger(n) || n < 1) { console.error('Χρήση: node scripts/erotiseis_loridon.mjs anamoni <αριθμός>'); return 1; }
    let k = { eidos: 'ANAMONI', n };
    await anamene({
      diavase: () => {
        k = katastasi(gh.erotisi(n), gh.sxolia(n));
        return { eidos: k.eidos === 'APANTISI' ? 'APANTISI' : 'ANAMONI' };
      },
      log: m => console.error(m),
    });
    console.log(grammi(k));
    return 0;
  }
  console.error('Χρήση: node scripts/erotiseis_loridon.mjs neo <Α|Β> <αρχείο.md> | anamoni <αριθμός>');
  return 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  cli(process.argv.slice(2)).then(k => { process.exitCode = k; }, e => { console.error(`✗ ${e.message}`); process.exitCode = 1; });
}
