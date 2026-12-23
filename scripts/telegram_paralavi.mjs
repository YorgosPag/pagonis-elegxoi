// TG-ΚΟΥΜΠΙΑ-01 (#545): ο δέκτης των πατημάτων σε δικό του worker thread (telegram_paralavi_ergatis.mjs).
// Αιτία: το getUpdates και το answerCallbackQuery γίνονταν στο κύριο νήμα του bot, που μπλοκάρει για λεπτά σε spawnSync
// (gh, firebase της γέφυρας, git του συγχρονισμού). Το Telegram δέχεται απάντηση σε πάτημα μόνο για ~15'' («query is too
// old»): ο Γιώργος πατούσε «Εγκρίνω» και δεν έβλεπε τίποτα (#541, #544). Τώρα ο δέκτης έχει δικό του event loop:
//   1. παίρνει κάθε ενημέρωση αμέσως (long polling),
//   2. απαντά ΑΜΕΣΩΣ σε κάθε πάτημα με σύντομο κείμενο («Εγκρίθηκε — γίνεται merge…», «Ήδη μέσα», «Δεν είναι έτοιμο — λείπει…»),
//      με μία γρήγορη ανάγνωση του PR (όριο 8'', χωρίς επανάληψη· αν αργήσει: «Ελήφθη — ελέγχω…»),
//   3. τα κουμπιά γίνονται «⏳ σε εξέλιξη» (ή, για PR που ήδη μπήκε / έκλεισε, το μήνυμα γίνεται «✅ Μπήκε» / «⛔ Κλειστό»),
//   4. την απόφαση (merge, ετικέτες, σχόλια, αναμονή ΠΥΛΗ-04) την κάνει ΟΠΩΣ ΠΡΙΝ το κύριο νήμα (xeirisou), χωρίς νέα απάντηση.
// Τίποτα εδώ δεν κάνει merge ούτε γράφει στο GitHub. Πρότυπο: «acknowledge fast, process async» (Slack interactivity: 3''
// για το ack, η δουλειά μετά· ίδιο μοτίβο με τα webhooks του GitHub).
import { spawnSync } from 'node:child_process';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tiLeipei } from './egkriseis_anamoni.mjs';
import {
  ERGASIA_TELEGRAM, ETIKETES, KLADOS_KANONA, diavaseKoumpi, onomaPR, synopsiElegxon, xreiazetaiElegxoClaude,
} from './egkriseis_koina.mjs';
import { enimeroseMinymataPR } from './telegram_minymata.mjs';

/** callback_data του κουμπιού-ένδειξης: δεν διαβάζεται ως απόφαση (diavaseKoumpi → null). */
export const PLIROFORIA = 'pliroforia';
/** Ένα κουμπί-ένδειξη στη θέση των κουμπιών απόφασης (το Telegram κόβει μεγάλα κείμενα· κρατάμε 60 χαρακτήρες). */
export const endeixi = keimeno => ({ inline_keyboard: [[{ text: String(keimeno).slice(0, 60), callback_data: PLIROFORIA }]] });
/** Όριο της γρήγορης ανάγνωσης του PR πριν από την απάντηση: μένει περιθώριο ως τα ~15'' του Telegram. */
export const ORIO_GRIGORIS_MS = 8_000;
/** Το Telegram δείχνει ως 200 χαρακτήρες στην απάντηση ενός πατήματος. */
const MEGISTO = 190;

/** Η σύντομη απάντηση σε ένα έγκυρο πάτημα, από την κατάσταση του PR (καθαρή λογική, χωρίς κλήσεις).
 *  pr = ghCli.pr(n) ή null (δεν διαβάστηκε). Επιστρέφει { keimeno, katastasi: null | 'mpike' | 'kleisto', proothise }:
 *  proothise = false ⇒ καμία ενέργεια στο κύριο νήμα (το PR έχει ήδη κλείσει)· αλλιώς η απόφαση πάει στο xeirisou. */
export function syntomiApantisi(k, pr) {
  const onoma = onomaPR(k);
  const e = k.praxi === 'e';
  if (!pr) return { keimeno: `Ελήφθη — ελέγχω… (${e ? '«Εγκρίνω»' : '«Απορρίπτω»'} για το PR ${onoma})`, katastasi: null, proothise: true };
  if (pr.state === 'MERGED') return { keimeno: `Ήδη μέσα: το PR ${onoma} έχει μπει.`, katastasi: 'mpike', proothise: false };
  if (pr.state !== 'OPEN') return { keimeno: `Κλειστό: το PR ${onoma} έκλεισε χωρίς merge.`, katastasi: 'kleisto', proothise: false };
  const etiketes = pr.etiketes || [];
  if (etiketes.includes(ETIKETES.egkrithike)) return { keimeno: `Έχει ήδη εγκριθεί (PR ${onoma}).`, katastasi: null, proothise: true };
  if (etiketes.includes(ETIKETES.aporrifthike)) return { keimeno: `Έχει ήδη απορριφθεί (PR ${onoma}).`, katastasi: null, proothise: true };
  if (pr.sha !== k.sha) return { keimeno: `Παλιό μήνυμα: το PR ${onoma} άλλαξε. Έρχεται νέο μήνυμα με την τρέχουσα έκδοση.`, katastasi: null, proothise: true };
  if (!e) return { keimeno: `Απορρίφθηκε το PR ${onoma}.`, katastasi: null, proothise: true };
  const s = synopsiElegxon(pr.elegxoi, [ERGASIA_TELEGRAM]);
  if (s.katastasi === 'kokkino') return { keimeno: `Δεν περνά: οι έλεγχοι του PR ${onoma} είναι κόκκινοι. Δεν γίνεται merge.`, katastasi: null, proothise: true };
  // κλάδος kanonas/… χωρίς τα αρχεία του (η γρήγορη ανάγνωση δεν τα φέρνει): η εξαίρεση ΠΥΛΗ-02 άγνωστη ⇒ γενική απάντηση
  if (String(pr.klados || '').startsWith(KLADOS_KANONA) && pr.diadromes === undefined) {
    return { keimeno: `Εγκρίθηκε — ελέγχω το PR ${onoma}…`, katastasi: null, proothise: true };
  }
  const thelei = xreiazetaiElegxoClaude(pr);
  if (s.katastasi !== 'prasino' || thelei) {
    const leipei = tiLeipei(s, thelei);
    return {
      keimeno: `Εγκρίθηκε, αλλά δεν είναι έτοιμο — λείπει ${leipei}. Το merge θα γίνει μόνο του.`,
      katastasi: null, proothise: true,
    };
  }
  return { keimeno: `Εγκρίθηκε — γίνεται merge του PR ${onoma}…`, katastasi: null, proothise: true };
}

/** Γρήγορη ανάγνωση ενός PR για την απάντηση: μία κλήση `gh pr view`, όριο ORIO_GRIGORIS_MS, χωρίς επανάληψη.
 *  Ίδια πεδία με το ghCli.pr του bot, εκτός από τις διαδρομές (undefined: δεν διαβάζονται εδώ). */
export function ghGrigoro(repo, trexe = spawnSync) {
  return {
    pr(n) {
      const r = trexe('gh', ['pr', 'view', String(n), '-R', repo, '--json', 'state,headRefOid,headRefName,title,url,labels,statusCheckRollup'],
        { encoding: 'utf8', timeout: ORIO_GRIGORIS_MS, windowsHide: true });
      if (r.status !== 0) throw new Error(`gh pr view: ${(r.stderr || r.stdout || r.error?.message || '').trim().slice(0, 200)}`);
      const j = JSON.parse(r.stdout);
      return {
        state: j.state, sha: j.headRefOid, klados: j.headRefName, titlos: j.title, url: j.url,
        etiketes: (j.labels || []).map(l => l.name), elegxoi: j.statusCheckRollup || [], diadromes: undefined,
      };
    },
  };
}

/** Η άμεση απάντηση σε μία ενημέρωση. dd = { chatId, tg, gh: repo => { pr(n) } (γρήγορος πελάτης), mitroo?, log }.
 *  Δεν πετά ποτέ. Επιστρέφει { proothise, apotelesma }: proothise = true ⇒ η ενημέρωση πάει στο κύριο νήμα με
 *  apantithike = true (το xeirisou δεν ξαναπαντά και δεν ξαναβάζει «⏳»). */
export async function apantisePatima(u, dd) {
  const cq = u.callback_query;
  if (!cq) return { proothise: !!u.message, apotelesma: u.message ? 'minima' : 'agnoeitai' };
  const log = dd.log || (() => {});
  const apanta = keimeno => dd.tg('answerCallbackQuery', { callback_query_id: cq.id, text: String(keimeno).slice(0, MEGISTO) })
    .then(() => true, e => { log(`✗ απάντηση στο πάτημα: ${e.message}`); return false; });
  if (String(cq.from?.id) !== dd.chatId || String(cq.message?.chat?.id) !== dd.chatId) {
    log(`✗ κουμπί από άγνωστο λογαριασμό ${cq.from?.id} (chat ${cq.message?.chat?.id}): αγνοήθηκε`);
    await apanta('Δεν επιτρέπεται.');
    return { proothise: false, apotelesma: 'agnostos' };
  }
  if (cq.data === PLIROFORIA) {
    await apanta('Καμία ενέργεια: δες το τελευταίο μήνυμα του bot.');
    return { proothise: false, apotelesma: 'pliroforia' };
  }
  const k = diavaseKoumpi(cq.data);
  if (!k) {
    log(`✗ άγνωστο κουμπί: ${JSON.stringify(String(cq.data ?? '').slice(0, 64))}`);
    await apanta('Άγνωστο κουμπί.');
    return { proothise: false, apotelesma: 'akyro' };
  }
  let pr = null;
  try { pr = dd.gh(k.repo).pr(k.n); } catch (e) { log(`✗ [PR ${onomaPR(k)}] γρήγορη ανάγνωση για την απάντηση: ${e.message.slice(0, 200)}`); }
  const a = syntomiApantisi(k, pr);
  await apanta(a.keimeno);
  if (a.katastasi) {
    // το PR έχει ήδη κλείσει: το ίδιο το μήνυμα (και κάθε άλλο του PR στο μητρώο) δείχνει πια την κατάσταση, χωρίς κουμπιά
    const allaxan = await enimeroseMinymataPR({ tg: dd.tg, chatId: dd.chatId, mitroo: dd.mitroo, log },
      k.repo, k.n, a.katastasi, { minyma: cq.message, k });
    if (!allaxan) {
      await dd.tg('editMessageReplyMarkup', { chat_id: dd.chatId, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } })
        .catch(() => { /* είχαν ήδη φύγει */ });
    }
    log(`[PR ${onomaPR(k)}] πάτημα σε PR που ${a.katastasi === 'mpike' ? 'έχει ήδη μπει' : 'έχει κλείσει'}: το μήνυμα ενημερώθηκε`);
    return { proothise: false, apotelesma: a.katastasi };
  }
  // τα κουμπιά γίνονται «⏳ σε εξέλιξη» πριν από τις αργές κλήσεις του κύριου νήματος (όπως έκανε το xeirisou)
  await dd.tg('editMessageReplyMarkup', {
    chat_id: dd.chatId, message_id: cq.message.message_id,
    reply_markup: endeixi(k.praxi === 'e' ? '⏳ σε εξέλιξη: «Εγκρίνω»' : '⏳ σε εξέλιξη: «Απορρίπτω»'),
  }).catch(e => { if (!/message is not modified/.test(e.message)) log(`✗ [PR ${onomaPR(k)}] κουμπιά του μηνύματος: ${e.message}`); });
  return { proothise: true, apotelesma: 'proothithike' };
}

/** Οι ενημερώσεις που προωθήθηκαν αλλά ίσως δεν τις επεξεργάστηκε ακόμη το κύριο νήμα (π.χ. η διεργασία έπεσε): σε αρχείο
 *  που γράφει ΜΟΝΟ ο δέκτης. Το κύριο νήμα γράφει μόνο το offset του (ό,τι επεξεργάστηκε)· ο δέκτης κρατά όσα είναι από
 *  εκεί και πέρα, και στην εκκίνηση τα ξαναστέλνει χωρίς νέα απάντηση. Σφάλμα αρχείου δεν σταματά ποτέ τον δέκτη. */
export function ekkremiSeArxeio(arxeio, diavaseOffset) {
  const diavase = () => { try { return JSON.parse(readFileSync(arxeio, 'utf8')).ekkremi || []; } catch { return []; } };
  const grapse = l => {
    try {
      writeFileSync(`${arxeio}.tmp`, JSON.stringify({ ekkremi: l }));
      renameSync(`${arxeio}.tmp`, arxeio);
    } catch { /* στην επόμενη ενημέρωση */ }
  };
  const zontana = () => {
    const o = diavaseOffset();
    return diavase().filter(u => u.update_id >= o);
  };
  return {
    oles: zontana,
    vale(u) { grapse([...zontana().filter(x => x.update_id !== u.update_id), u]); },
  };
}

/** Ο βρόχος του δέκτη. dd = apantisePatima + { proothise: (u) => void, ekkremi?, offset }. synexise() για τις δοκιμές.
 *  Δεν πετά ποτέ: σφάλμα δικτύου ⇒ αναμονή 5'' και ξανά. */
export async function vroxosParalavis(dd, { synexise = () => true, perimene = ms => new Promise(r => setTimeout(r, ms)), timeoutS = 50 } = {}) {
  const log = dd.log || (() => {});
  let offset = dd.offset || 0;
  // ό,τι είχε προωθηθεί πριν από επανεκκίνηση και δεν επεξεργάστηκε: ξανά στο κύριο νήμα, χωρίς νέα απάντηση
  for (const u of dd.ekkremi?.oles() || []) {
    dd.proothise({ ...u, apantithike: true });
    offset = Math.max(offset, u.update_id + 1);
  }
  while (synexise()) {
    let ens;
    try {
      ens = await dd.tg('getUpdates', { offset, timeout: timeoutS, allowed_updates: ['callback_query', 'message'] });
    } catch (e) {
      log(`✗ δέκτης Telegram: ${String(e?.message ?? e).slice(0, 200)}`);
      await perimene(5_000);
      continue;
    }
    for (const u of ens || []) {
      offset = Math.max(offset, u.update_id + 1);
      let r;
      try { r = await apantisePatima(u, dd); } catch (e) {
        log(`✗ δέκτης, ενημέρωση ${u.update_id}: ${e.message}`);
        r = { proothise: true };       // άγνωστο ⇒ το κύριο νήμα αποφασίζει (όπως πριν)
      }
      if (!r.proothise) continue;
      const proothisi = u.callback_query ? { ...u, apantithike: r.apotelesma === 'proothithike' } : u;
      dd.ekkremi?.vale(proothisi);
      dd.proothise(proothisi);
    }
  }
}

/** Το κύριο νήμα ξεκινά τον worker του δέκτη. ftiaxe() = new Worker(…). Μηνύματα { log } πάνε στο log, { update } στην ουρά.
 *  pare(ms): οι ενημερώσεις της ουράς, αλλιώς αναμονή ως ms για την πρώτη. Αν ο worker πέσει, zei() = false και το bot
 *  ξαναπαίρνει τις ενημερώσεις μόνο του (getUpdates στον βρόχο, όπως πριν), από offset() = μετά την τελευταία που ήρθε. */
export function ergatisParalavis({ ftiaxe, log }) {
  let zei = false, stamatise = false, w = null, teleytaio = 0, xypnise = null;
  const oura = [];
  try {
    w = ftiaxe();
    zei = true;
  } catch (e) {
    log(`✗ δέκτης Telegram: ο worker δεν ξεκίνησε (${e.message}) — τα πατήματα διαβάζονται μέσα στον βρόχο`);
    return { zei: () => false, ekkremi: () => false, pare: async () => [], offset: () => 0, stamata: async () => {} };
  }
  const ksypna = () => { const x = xypnise; xypnise = null; x?.(); };
  w.on('message', m => {
    if (m && typeof m.log === 'string') log(m.log);
    if (m?.update && Number.isInteger(m.update.update_id)) {
      oura.push(m.update);
      teleytaio = Math.max(teleytaio, m.update.update_id + 1);
      ksypna();
    }
  });
  const epese = minyma => {
    if (zei && !stamatise) log(`✗ δέκτης Telegram: ${minyma} — τα πατήματα διαβάζονται μέσα στον βρόχο`);
    zei = false;
    ksypna();
  };
  w.on('error', e => epese(`ο worker έπεσε (${String(e?.message ?? e).slice(0, 300)})`));
  w.on('exit', code => epese(`ο worker τερμάτισε (κωδικός ${code})`));
  w.unref?.();
  return {
    zei: () => zei,
    ekkremi: () => oura.length > 0,
    offset: () => teleytaio,
    async pare(ms) {
      if (!oura.length && zei && ms > 0) {
        await new Promise(r => {
          const t = setTimeout(() => { xypnise = null; r(); }, ms);
          xypnise = () => { clearTimeout(t); r(); };
        });
      }
      return oura.splice(0);
    },
    stamata: async () => { stamatise = true; zei = false; ksypna(); try { await w.terminate(); } catch { /* */ } },
  };
}
