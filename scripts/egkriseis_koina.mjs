// Κοινά της έγκρισης PR μέσω Telegram (ΡΟΗ-01): κουμπιά, σύνοψη ελέγχων, κλήση του Telegram Bot API.
// Τα χρησιμοποιούν το telegram_pr_minima.mjs (GitHub Actions) και το egkriseis_telegram.mjs (υπολογιστής γραφείου).

export const REPO = 'YorgosPag/pagonis-elegxoi';
/** Τα repositories που εξυπηρετεί το bot, με τον κωδικό τους μέσα στο κουμπί. '' = pagonis-elegxoi (και τα παλιά
 *  κουμπιά, χωρίς κωδικό). ΜΟΝΟ αυτά: κουμπί με άγνωστο κωδικό απορρίπτεται. Νέο repository = νέα γραμμή εδώ (με PR). */
export const APOTHETIRIA = Object.freeze({ '': REPO, b: 'YorgosPag/pagonis-bim' });

/** Ο κωδικός ενός repository για το κουμπί· άγνωστο repository = σφάλμα (ποτέ κουμπί που δεν θα αναγνωριστεί). */
export function kodikosRepo(repo) {
  const kod = Object.keys(APOTHETIRIA).find(k => APOTHETIRIA[k] === repo);
  if (kod === undefined) throw new Error(`άγνωστο repository για εγκρίσεις: ${repo}`);
  return kod;
}
/** Το όνομα της εργασίας του παλιού telegram-egkrisi.yml (μένει σε παλιά PR και στο pagonis-bim όσο υπάρχει): δεν μετρά
 *  στους ελέγχους (δεν κρίνει τον κώδικα). Από τη ΠΥΛΗ-Γ (#436) το μήνυμα το στέλνει το bot (pyli_g.mjs). */
export const ERGASIA_TELEGRAM = 'eidopoiisi-telegram';
export const ETIKETES = {
  anamoni: 'anamoni-egkrisis', egkrithike: 'egkrithike', aporrifthike: 'aporrifthike', elegxthike: 'elegxthike-claude',
};
/** Κλάδοι των PR κανόνων του Claude: τους έχει ήδη ελέγξει ο ίδιος ο Claude (συντάκτης), δεν περιμένουν την ετικέτα —
 *  ΜΟΝΟ αν αλλάζουν αποκλειστικά αρχεία του μητρώου (ΠΥΛΗ-02). */
export const KLADOS_KANONA = 'kanonas/';
export const FAKELOS_MITROOU = 'mitroo/';

/** Οι διαδρομές ενός PR από το REST `pulls/{n}/files` ([{filename, previous_filename}]), με ΚΑΙ το παλιό όνομα στις
 *  μετονομασίες (μετακίνηση src/x → mitroo/x σβήνει το src/x). plithos = changed_files του PR: αν η λίστα δεν το
 *  καλύπτει (σελιδοποίηση, όριο 3000 του GitHub) → null = άγνωστη λίστα. */
export function diadromesArxeion(arxeia, plithos) {
  if (!Array.isArray(arxeia) || (plithos != null && arxeia.length !== Number(plithos))) return null;
  return arxeia.flatMap(a => [a?.filename, a?.previous_filename]).filter(d => d != null).map(String);
}

/** Όλες οι διαδρομές κάτω από mitroo/ (κεφαλαία / άλλο πρόθεμα = όχι). Κενή ή άγνωστη λίστα = όχι. */
export const monoMitroo = diadromes =>
  Array.isArray(diadromes) && diadromes.length > 0 && diadromes.every(d => typeof d === 'string' && d.startsWith(FAKELOS_MITROOU));

/** Πύλη ελέγχου (ΠΥΛΗ-01, «required reviews»): merge μόνο αν ο Claude έβαλε την ετικέτα elegxthike-claude. Εξαίρεση
 *  (ΠΥΛΗ-02, κατά διαδρομή όπως τα CODEOWNERS / rulesets, όχι κατά όνομα): κλάδος kanonas/… ΚΑΙ όλα τα αρχεία (diadromes)
 *  κάτω από mitroo/. Ασφαλές από προεπιλογή: άγνωστος κλάδος, ετικέτες ή αρχεία = χρειάζεται έλεγχο. Νέο commit ⇒ η
 *  ετικέτα φεύγει (bot, pyli_g.mjs — ΠΥΛΗ-Γ, #436), άρα ο έλεγχος ισχύει μόνο για την έκδοση που είδε ο Claude· και το
 *  required status check dekto-syntonisti του main δέχεται μόνο ΔΕΚΤΟ για το ίδιο head. */
export const xreiazetaiElegxoClaude = ({ klados, etiketes, diadromes }) =>
  !(String(klados || '').startsWith(KLADOS_KANONA) && monoMitroo(diadromes))
  && !(etiketes || []).includes(ETIKETES.elegxthike);

/** ΠΥΛΗ-04: εντολή του bot = σχόλιο στο PR με αυτή τη σήμανση στην πρώτη γραμμή, για την έκδοση (sha) που αφορά.
 *  Τη διαβάζει το anamoni_apofasis.mjs της λωρίδας. kokkinoi / merge = δουλειά της λωρίδας· elegxos-claude = αίτημα προς
 *  τον Claude (η λωρίδα το αγνοεί). Νέο commit ⇒ άλλο sha ⇒ η εντολή δεν ισχύει πια. */
export const ENTOLES = Object.freeze({ kokkinoi: 'kokkinoi', merge: 'merge', elegxos: 'elegxos-claude' });
export const ENTOLES_LORIDAS = Object.freeze([ENTOLES.kokkinoi, ENTOLES.merge]);
export const simansiEntolis = (ti, sha) => `<!-- entoli-bot ti=${ti} sha=${sha} -->`;
export const SIMANSI_ENTOLIS = /^\s*<!--\s*entoli-bot\s+ti=([a-z-]+)\s+sha=([0-9a-f]{40})\s*-->/;
/** ΠΥΛΗ-04: ΜΟΝΙΜΗ ακύρωση εγκρίσεων σε αναμονή («Απορρίπτω»), γραμμένη στο PR: ζει όσο και το PR, άρα επιζεί
 *  επανεκκίνησης του bot και αρχείου μνήμης που δεν γράφεται ή δεν διαβάζεται. eos = η ώρα του «Απορρίπτω»: ακυρώνει
 *  ΚΑΘΕ έγκριση του PR που πατήθηκε έως τότε (arxi ≤ eos)· νέο «Εγκρίνω» αργότερα είναι νέα, έγκυρη έγκριση. */
export const simansiAkyrosis = eos => `<!-- akyrosi-anamonis eos=${Number(eos)} -->`;
export const SIMANSI_AKYROSIS = /^\s*<!--\s*akyrosi-anamonis\s+eos=(\d+)\s*-->/;

/** callback_data του κουμπιού: «e» (εγκρίνω) ή «a» (απορρίπτω), [κωδικός repository,] αριθμός PR και η έκδοση (sha)
 *  που είδε ο Γιώργος. Χωρίς κωδικό = pagonis-elegxoi, ώστε τα κουμπιά που έχουν ήδη σταλεί να ισχύουν. */
export const koumpi = (praxi, n, sha, kod = '') => (kod ? `${praxi}:${kod}:${n}:${sha}` : `${praxi}:${n}:${sha}`);

export function diavaseKoumpi(data) {
  const m = /^([ea]):(?:([a-z]):)?(\d{1,7}):([0-9a-f]{40})$/.exec(String(data || ''));
  if (!m) return null;
  const kod = m[2] || '';
  if (!Object.hasOwn(APOTHETIRIA, kod)) return null;
  return { praxi: m[1], n: Number(m[3]), sha: m[4], kod, repo: APOTHETIRIA[kod] };
}

/** «#7» για το pagonis-elegxoi, «#7 (pagonis-bim)» για τα άλλα. */
export const onomaPR = ({ n, kod = '' }) => (kod ? `#${n} (${APOTHETIRIA[kod].split('/')[1]})` : `#${n}`);

export const pliktrologio = (n, sha, kod = '') => ({
  inline_keyboard: [[
    { text: '✅ Εγκρίνω', callback_data: koumpi('e', n, sha, kod) },
    { text: '❌ Απορρίπτω', callback_data: koumpi('a', n, sha, kod) },
  ]],
});

const OK = new Set(['success', 'skipped', 'neutral']);

/** Σύνοψη ελέγχων από check-runs του REST ({name,status,conclusion}) ή statusCheckRollup του gh
 *  (CheckRun {name,status,conclusion} / StatusContext {context,state}).
 *  katastasi: prasino | kokkino | trexei | kanenas */
export function synopsiElegxon(elegxoi, exaireseis = [ERGASIA_TELEGRAM]) {
  // ΥΠΟΔ-02: ίδιο όνομα πολλές φορές στο ίδιο SHA (π.χ. ακυρωμένο παλιό τρέξιμο + νέο) ⇒ μετρά μόνο το νεότερο,
  // όπως το branch protection του GitHub. Νεότερο = μεγαλύτερη ώρα έναρξης, μετά μεγαλύτερο id.
  const neotero = new Map();
  for (const c of elegxoi || []) {
    // κλειδί: είδος + workflow + όνομα, ώστε ίδιο όνομα από ΑΛΛΟ workflow να μη σβήνει πραγματικό κόκκινο
    const k = `${c.state != null && c.status == null ? 'ctx' : (c.app?.slug || 'run')}|${c.workflowName || ''}|${c.name || c.context || '?'}`, p = neotero.get(k);
    // χωρίς ώρα (null / 0001-…) ⇒ μετρά ως νεότερο (ασφαλής πλευρά: δεν κρύβει έλεγχο που μόλις μπήκε)
    const ora = x => { const t = String(x.started_at || x.startedAt || x.created_at || x.createdAt || ''); return !t || t.startsWith('0001-') ? '9999' : t; };
    if (!p || ora(c) > ora(p) || (ora(c) === ora(p) && Number(c.id || 0) > Number(p.id || 0))) neotero.set(k, c);
  }
  const xs = [...neotero.values()]
    .map(c => {
      const onoma = c.name || c.context || '?';
      if (c.state != null && c.status == null) {        // StatusContext
        const s = String(c.state).toLowerCase();
        return { onoma, telos: s !== 'pending' && s !== 'expected', ok: s === 'success' };
      }
      // ΠΥΛΗ-04 (3): το GitHub μερικές φορές αφήνει `status: in_progress` σε έλεγχο που έχει ήδη `conclusion` και ώρα
      // τέλους (#43 του pagonis-bim)· τελειωμένος = completed Ή υπάρχει πραγματική ώρα τέλους. Συμπέρασμα ΧΩΡΙΣ ώρα
      // τέλους τελειώνει τον έλεγχο μόνο αν είναι αποτυχία (ασφαλής πλευρά)· «success» που ακόμη τρέχει = τρέχει.
      const symperasma = String(c.conclusion || '').toLowerCase();
      const oraTelous = String(c.completed_at || c.completedAt || '');
      const telos = String(c.status || '').toLowerCase() === 'completed' || (!!oraTelous && !oraTelous.startsWith('0001-'))
        || (!!symperasma && !OK.has(symperasma));
      return { onoma, telos, ok: telos && OK.has(symperasma) };
    })
    .filter(c => !exaireseis.includes(c.onoma));
  const kokkina = xs.filter(c => c.telos && !c.ok).map(c => c.onoma);
  const trexoun = xs.filter(c => !c.telos).map(c => c.onoma);
  const katastasi = !xs.length ? 'kanenas' : kokkina.length ? 'kokkino' : trexoun.length ? 'trexei' : 'prasino';
  return { katastasi, n: xs.length, kokkina, trexoun };
}

export function keimenoElegxon(s) {
  if (s.katastasi === 'prasino') return `✅ όλοι πράσινοι (${s.n})`;
  if (s.katastasi === 'kokkino') return `❌ δεν πέρασαν: ${s.kokkina.join(', ')}`;
  if (s.katastasi === 'trexei') return `⏳ τρέχουν ακόμη: ${s.trexoun.join(', ')}`;
  return '⚠️ δεν βρέθηκαν έλεγχοι';
}

export const html = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Πελάτης του Telegram Bot API. vasi = άλλη διεύθυνση μόνο για δοκιμές (ψεύτικο API). Το κλειδί δεν μπαίνει ποτέ σε μήνυμα σφάλματος. */
export function telegram(kleidi, vasi = 'https://api.telegram.org', { grammi = null } = {}) {
  return async (methodos, soma = {}) => {
    // ΑΝΕΒ-03: γραμμή έκδοσης της σελίδας σε κάθε μήνυμα· πρόβλημα στη γραμμή ΠΟΤΕ δεν εμποδίζει το μήνυμα
    if (grammi && methodos === 'sendMessage' && typeof soma.text === 'string') {
      let g = '';
      try { g = await grammi(); } catch { /* χωρίς γραμμή */ }
      if (g) soma = { ...soma, text: `${soma.text}\n\n${g}` };
    }
    let r;
    try {
      r = await fetch(`${vasi}/bot${kleidi}/${methodos}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(soma),
      });
    } catch (e) { throw new Error(`Telegram ${methodos}: δεν απάντησε (${e.cause?.code || e.message})`); }
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(`Telegram ${methodos}: ${j.description || `HTTP ${r.status}`}`);
    return j.result;
  };
}

export const ora = (d = new Date()) => d.toLocaleString('el-GR', { timeZone: 'Europe/Athens', dateStyle: 'short', timeStyle: 'short' });
