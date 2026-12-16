// Κοινά της έγκρισης PR μέσω Telegram (ΡΟΗ-01): κουμπιά, σύνοψη ελέγχων, κλήση του Telegram Bot API.
// Τα χρησιμοποιούν το telegram_pr_minima.mjs (GitHub Actions) και το egkriseis_telegram.mjs (υπολογιστής γραφείου).

export const REPO = 'YorgosPag/pagonis-elegxoi';
/** Το όνομα της εργασίας του telegram-egkrisi.yml: δεν μετρά στους ελέγχους (δεν κρίνει τον κώδικα). */
export const ERGASIA_TELEGRAM = 'eidopoiisi-telegram';
export const ETIKETES = { anamoni: 'anamoni-egkrisis', egkrithike: 'egkrithike', aporrifthike: 'aporrifthike' };

/** callback_data του κουμπιού: «e» (εγκρίνω) ή «a» (απορρίπτω), αριθμός PR και η έκδοση (sha) που είδε ο Γιώργος. */
export const koumpi = (praxi, n, sha) => `${praxi}:${n}:${sha}`;

export function diavaseKoumpi(data) {
  const m = /^([ea]):(\d{1,7}):([0-9a-f]{40})$/.exec(String(data || ''));
  return m ? { praxi: m[1], n: Number(m[2]), sha: m[3] } : null;
}

export const pliktrologio = (n, sha) => ({
  inline_keyboard: [[
    { text: '✅ Εγκρίνω', callback_data: koumpi('e', n, sha) },
    { text: '❌ Απορρίπτω', callback_data: koumpi('a', n, sha) },
  ]],
});

const OK = new Set(['success', 'skipped', 'neutral']);

/** Σύνοψη ελέγχων από check-runs του REST ({name,status,conclusion}) ή statusCheckRollup του gh
 *  (CheckRun {name,status,conclusion} / StatusContext {context,state}).
 *  katastasi: prasino | kokkino | trexei | kanenas */
export function synopsiElegxon(elegxoi, exaireseis = [ERGASIA_TELEGRAM]) {
  const xs = (elegxoi || [])
    .map(c => {
      const onoma = c.name || c.context || '?';
      if (c.state != null && c.status == null) {        // StatusContext
        const s = String(c.state).toLowerCase();
        return { onoma, telos: s !== 'pending' && s !== 'expected', ok: s === 'success' };
      }
      const telos = String(c.status || '').toLowerCase() === 'completed';
      return { onoma, telos, ok: telos && OK.has(String(c.conclusion || '').toLowerCase()) };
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
export function telegram(kleidi, vasi = 'https://api.telegram.org') {
  return async (methodos, soma = {}) => {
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
