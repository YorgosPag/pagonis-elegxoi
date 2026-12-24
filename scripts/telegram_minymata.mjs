// TG-ΚΟΥΜΠΙΑ-01 (#545): μητρώο των μηνυμάτων Telegram που έχουν κουμπιά απόφασης («✅ Εγκρίνω» / «❌ Απορρίπτω»).
// Πριν, κανείς δεν κρατούσε το message_id των μηνυμάτων της πύλης (pyli_g.mjs, σε worker): όταν ένα PR έμπαινε ή έκλεινε
// από άλλον (π.χ. τον συντονιστή), το μήνυμα έμενε για πάντα «Χρειάζεται έλεγχο Claude» με ζωντανά κουμπιά (#544).
// Τώρα κάθε τέτοιο μήνυμα καταγράφεται (meKatagrafi) και, όταν το PR εγκριθεί, μπει ή κλείσει, το ίδιο το μήνυμα γίνεται
// editMessageText με γραμμή κατάστασης από πάνω («✅ Εγκρίθηκε», «✅ Μπήκε», «⛔ Κλειστό», «❌ Απορρίφθηκε») και τα κουμπιά
// φεύγουν (στο «Εγκρίθηκε» μένει μόνο το «❌ Απορρίπτω», για την ακύρωση της έγκρισης σε αναμονή, ΠΥΛΗ-04).
// Πρότυπο: ChatOps του GitHub / GitLab στο Slack — το μήνυμα της ενέργειας ενημερώνεται στη θέση του, όχι νέο μήνυμα.
// Το αρχείο ζει στο %LOCALAPPDATA%\Pagonis (ποτέ στο repository)· το γράφουν το κύριο νήμα και ο worker της πύλης, γι' αυτό
// κάθε πράξη διαβάζει από την αρχή και γράφει με προσωρινό αρχείο + μετονομασία.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { threadId } from 'node:worker_threads';
import { diavaseKoumpi, html, koumpi, ora } from './egkriseis_koina.mjs';

/** Πόσο κρατιέται μια εγγραφή: μετά δεν ενημερώνεται πια (το αρχείο δεν μεγαλώνει για πάντα). */
export const ZOI_EGGRAFIS_MS = 30 * 24 * 3600_000;
/** Η γραμμή κατάστασης πάνω από το αρχικό κείμενο. */
export const KATASTASEIS = Object.freeze({
  egkrithike: '✅ Εγκρίθηκε',
  mpike: '✅ Μπήκε',
  kleisto: '⛔ Κλειστό',
  aporrifthike: '❌ Απορρίφθηκε',
  akyrothike: '↩️ Η έγκριση ακυρώθηκε',   // νέο commit ή κόκκινοι έλεγχοι μετά το «Εγκρίνω»: έρχεται νέο μήνυμα
  // ΠΥΛΗ-07 (εισιτήριο 708): νέο commit, κόκκινοι έλεγχοι ή χαμένο ΔΕΚΤΟ πριν από το πάτημα· όχι τελική (μένει στο μητρώο,
  // ώστε η πύλη να ξέρει ότι για αυτή την έκδοση πρέπει να ξανάρθει μήνυμα με κουμπιά όταν όλα γίνουν ξανά έτοιμα)
  palia: '⏳ Παλιά έκδοση — περίμενε νέο μήνυμα',
});
/** Καταστάσεις μετά τις οποίες τίποτα δεν αλλάζει: η εγγραφή φεύγει από το μητρώο. */
const TELIKES = new Set(['mpike', 'kleisto', 'aporrifthike', 'akyrothike']);
/** Το Telegram δέχεται ως 4096 χαρακτήρες· κρατάμε περιθώριο για τη γραμμή κατάστασης. */
const MEGISTO_KEIMENO = 3800;
const PROTHEMA = new RegExp(`^(?:${Object.values(KATASTASEIS).join('|')}) \\([^)\\n]*\\)\\n\\n`, 'u');

/** Το πρώτο κουμπί απόφασης ενός reply_markup (ή null): από αυτό ξέρουμε σε ποιο PR και ποια έκδοση ανήκει το μήνυμα. */
export function koumpiApoMarkup(reply_markup) {
  for (const b of (reply_markup?.inline_keyboard || []).flat()) {
    const k = diavaseKoumpi(b?.callback_data);
    if (k) return k;
  }
  return null;
}

const eggrafesTou = (l, repo, n) => l.filter(e => e.repo === repo && e.n === n);

function mitroo(diavase, grapse, tora = Date.now) {
  return {
    oles: () => diavase(),
    tou: (repo, n) => eggrafesTou(diavase(), repo, n),
    vale(e) {
      const t = tora();
      const l = diavase().filter(x => x.message_id !== e.message_id && t - (x.ora || 0) < ZOI_EGGRAFIS_MS);
      l.push({ ...e, ora: e.ora ?? t });
      grapse(l);
    },
    svise(message_id) {
      const l = diavase();
      const neo = l.filter(x => x.message_id !== message_id);
      if (neo.length !== l.length) grapse(neo);
    },
  };
}

/** Το μητρώο σε αρχείο JSON. Αρχείο που λείπει ή είναι χαλασμένο = κενό μητρώο (ποτέ σφάλμα που σταματά το bot). */
export function mitrooSeArxeio(arxeio, { tora = Date.now } = {}) {
  const diavase = () => {
    try { return JSON.parse(readFileSync(arxeio, 'utf8')).minymata || []; } catch { return []; }
  };
  const grapse = l => {
    mkdirSync(dirname(arxeio), { recursive: true });
    const tmp = `${arxeio}.${process.pid}.${threadId}.tmp`;
    writeFileSync(tmp, JSON.stringify({ minymata: l }));
    renameSync(tmp, arxeio);
  };
  return mitroo(diavase, grapse, tora);
}

export function mitrooStiMnimi({ tora = Date.now } = {}) {
  let l = [];
  return mitroo(() => l.map(e => ({ ...e })), neo => { l = neo; }, tora);
}

/** Τυλίγει τον πελάτη του Telegram: κάθε sendMessage με κουμπί απόφασης καταγράφεται στο μητρώο με το message_id του.
 *  Αποτυχία της καταγραφής δεν χαλά ποτέ την αποστολή. */
export function meKatagrafi(tg, mitrooMinymaton, log = () => {}) {
  if (!mitrooMinymaton) return tg;
  return async (methodos, soma = {}) => {
    const r = await tg(methodos, soma);
    if (methodos === 'sendMessage') {
      const k = koumpiApoMarkup(soma.reply_markup);
      if (k && r?.message_id != null) {
        try {
          mitrooMinymaton.vale({
            repo: k.repo, n: k.n, sha: k.sha, kod: k.kod, message_id: r.message_id,
            text: String(soma.text ?? ''), parse_mode: soma.parse_mode || null, eidos: null,
          });
        } catch (e) { log(`✗ μητρώο μηνυμάτων: ${e.message}`); }
      }
    }
    return r;
  };
}

/** Τα κουμπιά μετά την κατάσταση: στο «Εγκρίθηκε» μόνο το «❌ Απορρίπτω» (ακύρωση της αναμονής), αλλού κανένα. */
export function koumpiaKatastasis(eidos, k) {
  if (eidos === 'egkrithike' && k?.sha) {
    return { inline_keyboard: [[{ text: '❌ Απορρίπτω', callback_data: koumpi('a', k.n, k.sha, k.kod || '') }]] };
  }
  return { inline_keyboard: [] };
}

/** Το νέο κείμενο του μηνύματος: γραμμή κατάστασης + το αρχικό κείμενο (χωρίς παλιότερη γραμμή κατάστασης).
 *  m = { text, parse_mode } από το μητρώο, ή { text, entities } από το ίδιο το μήνυμα του Telegram (callback_query.message). */
export function keimenoKatastasis(m, eidos, stigmi = ora()) {
  const kefali = `${KATASTASEIS[eidos]} (${stigmi})`;
  let text = String(m.text ?? '');
  let entities = Array.isArray(m.entities) ? m.entities : null;
  const palio = PROTHEMA.exec(text);
  if (palio) {
    const L = palio[0].length;
    text = text.slice(L);
    if (entities) entities = entities.filter(e => e.offset >= L).map(e => ({ ...e, offset: e.offset - L }));
  }
  if (text.length > MEGISTO_KEIMENO) {
    text = `${text.slice(0, MEGISTO_KEIMENO)}…`;
    if (entities) entities = entities.filter(e => e.offset + e.length <= MEGISTO_KEIMENO);
  }
  if (m.parse_mode === 'HTML') return { text: `<b>${html(kefali)}</b>\n\n${text}`, parse_mode: 'HTML' };
  const prothema = `${kefali}\n\n`;
  const soma = { text: prothema + text };
  // το Telegram μετρά τα offsets σε μονάδες UTF-16, όπως το length της JavaScript
  soma.entities = [{ type: 'bold', offset: 0, length: kefali.length },
    ...(entities || []).map(e => ({ ...e, offset: e.offset + prothema.length }))];
  return soma;
}

const ADIAFORO = /message is not modified/;
const XAMENO = /message to edit not found|message can't be edited|MESSAGE_ID_INVALID|message not found/i;

/** Ενημερώνει ΟΛΑ τα μηνύματα ενός PR (μητρώο + προαιρετικά το μήνυμα του πατήματος, αν δεν είναι στο μητρώο).
 *  dd = { tg, chatId, mitroo?, log }. eidos ∈ KATASTASEIS. sha: μόνο τα μηνύματα αυτής της έκδοσης (έγκριση / ακύρωση
 *  αφορούν μία έκδοση· «μπήκε» / «κλειστό» όλο το PR). monoEnerga: μόνο μηνύματα με ζωντανά κουμπιά (χωρίς κατάσταση),
 *  ώστε το «παλιά έκδοση» της πύλης να μην πατά πάνω σε «Εγκρίθηκε» σε αναμονή (ΠΥΛΗ-04). Δεν πετά ποτέ· επιστρέφει πόσα άλλαξαν. */
export async function enimeroseMinymataPR(dd, repo, n, eidos, { minyma = null, k = null, sha = null, monoEnerga = false } = {}) {
  if (!KATASTASEIS[eidos]) return 0;
  const log = dd.log || (() => {});
  let eggrafes = [];
  try { eggrafes = dd.mitroo ? dd.mitroo.tou(repo, n) : []; } catch (e) { log(`✗ μητρώο μηνυμάτων: ${e.message}`); }
  const egine = new Set();
  let allaxan = 0;
  const allaxe = async (message_id, m, kk) => {
    const reply_markup = koumpiaKatastasis(eidos, kk);
    try {
      await dd.tg('editMessageText', {
        chat_id: dd.chatId, message_id, ...keimenoKatastasis(m, eidos), link_preview_options: { is_disabled: true }, reply_markup,
      });
      return 'ok';
    } catch (e) {
      if (ADIAFORO.test(e.message)) return 'ok';
      if (XAMENO.test(e.message)) return 'xameno';
      log(`✗ [${repo}#${n}] αλλαγή μηνύματος ${message_id} σε «${KATASTASEIS[eidos]}»: ${e.message.slice(0, 200)}`);
      // τουλάχιστον τα κουμπιά να είναι σωστά
      try { await dd.tg('editMessageReplyMarkup', { chat_id: dd.chatId, message_id, reply_markup }); return 'koumpia'; } catch (e2) {
        return ADIAFORO.test(e2.message) ? 'koumpia' : XAMENO.test(e2.message) ? 'xameno' : 'sfalma';
      }
    }
  };
  for (const e of eggrafes) {
    if (sha && e.sha !== sha) continue;
    if (monoEnerga && e.eidos != null) continue;
    egine.add(e.message_id);
    if (e.eidos === eidos) continue;
    const r = await allaxe(e.message_id, e, { n: e.n, sha: e.sha, kod: e.kod });
    if (r === 'ok' || r === 'koumpia') allaxan++;
    try {
      if (TELIKES.has(eidos) || r === 'xameno') dd.mitroo.svise(e.message_id);
      else if (r !== 'sfalma') dd.mitroo.vale({ ...e, eidos });
    } catch (err) { log(`✗ μητρώο μηνυμάτων: ${err.message}`); }
  }
  if (minyma?.message_id != null && !egine.has(minyma.message_id)) {
    if (typeof minyma.text === 'string' && minyma.text) {
      const r = await allaxe(minyma.message_id, minyma, k);
      if (r === 'ok' || r === 'koumpia') allaxan++;
    } else if (eidos === 'egkrithike') {
      // χωρίς κείμενο (π.χ. μόνο το message_id): μόνο τα κουμπιά· στις τελικές τα κουμπιά τα έχει ήδη βγάλει ο καλών
      try {
        await dd.tg('editMessageReplyMarkup', { chat_id: dd.chatId, message_id: minyma.message_id, reply_markup: koumpiaKatastasis(eidos, k) });
        allaxan++;
      } catch (e) { if (!ADIAFORO.test(e.message)) log(`✗ [${repo}#${n}] κουμπιά μηνύματος ${minyma.message_id}: ${e.message.slice(0, 200)}`); }
    }
  }
  return allaxan;
}
