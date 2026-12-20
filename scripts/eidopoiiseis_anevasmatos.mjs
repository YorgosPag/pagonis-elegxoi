// ΑΝΑΒ-03 (#85): ειδοποιήσεις ανεβάσματος της σελίδας στο Telegram + γραμμή έκδοσης σε κάθε μήνυμα του bot.
// Καθαρές συναρτήσεις (χωρίς δίκτυο και χωρίς Telegram): τις καλούν το sygxronismos.mjs και το telegram() του bot.
// Η λωρίδα ΜΟΝΟ διαβάζει το _CLAUDE (ΕΚΔΟΣΕΙΣ.json)· τίποτα δεν γράφεται εκεί.
import { execFile } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const XANA_SFALMA_MS = 6 * 60 * 60_000;   // ίδιο σφάλμα: νέο μήνυμα μόνο μετά από 6 ώρες
export const MAX_ALLAGES = 5;
const MAX_MIKOS_ALLAGIS = 120;
const MAX_MIKOS_AITIAS = 400;
const RIZA = join(dirname(fileURLToPath(import.meta.url)), '..');

/** «45.7.0» → «45.7» (ο τελευταίος αριθμός 0 δεν δείχνει). */
export const arithmosEkdosis = v => (typeof v === 'string' && /^\d+(\.\d+)+$/.test(v.trim()) ? v.trim().replace(/\.0$/, '') : null);

/** Η τρέχουσα (πρώτη) εγγραφή του ΕΚΔΟΣΕΙΣ.json ή null. */
export const trexousaEkdosi = ekdoseis => (Array.isArray(ekdoseis) && ekdoseis[0] && typeof ekdoseis[0] === 'object' ? ekdoseis[0] : null);

/** Διαβάζει τον πίνακα `ekdoseis` από τον φάκελο ελέγχων· κάθε πρόβλημα = [] (ποτέ σφάλμα). */
export function diavaseEkdoseis(fakelos) {
  try {
    const j = JSON.parse(readFileSync(join(fakelos, 'ΕΚΔΟΣΕΙΣ.json'), 'utf8'));
    return Array.isArray(j.ekdoseis) ? j.ekdoseis : [];
  } catch { return []; }
}

const dhmeromhnia = ms => new Date(ms).toLocaleString('el-GR', {
  timeZone: 'Europe/Athens', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
}).replace(', ', ' ');

/** Η εγγραφή «τι ανέβηκε»: { v, ms, hash } όπου v = έκδοση του ΕΚΔΟΣΕΙΣ ή null. */
export const eggrafiEkdosis = (ekdoseis, hash, ms = Date.now()) => ({
  v: arithmosEkdosis(trexousaEkdosi(ekdoseis)?.v), ms, hash: String(hash || ''),
});

/** Το όνομα της έκδοσης: αριθμός, αλλιώς ημερομηνία + 8 χαρακτήρες του αποτυπώματος. */
export function onomaEkdosis(rec) {
  if (rec.v) return rec.v;
  return `${dhmeromhnia(rec.ms).split(' ')[0]} ${String(rec.hash || '').slice(0, 8)}`.trim();
}

/** Μία γραμμή: «Σελίδα: έκδοση 45.12 (ανέβηκε 19/12 12:05) · επόμενη: 45.13 (PR #79, περιμένει έγκριση)».
 *  `k` = κατάσταση του έργου, `anoixtaPR` = αριθμοί ανοιχτών PR που αλλάζουν public/**. Χωρίς δεδομένα: ''. */
export function grammiEkdosis({ k, ekdoseis = [], anoixtaPR = [] } = {}) {
  const rec = k?.selida_ekdosi;
  if (!rec || typeof rec !== 'object' || !Number.isFinite(rec.ms)) return '';
  const idia = `Σελίδα: έκδοση ${onomaEkdosis(rec)} (ανέβηκε ${dhmeromhnia(rec.ms)})`;
  const neoteri = arithmosEkdosis(trexousaEkdosi(ekdoseis)?.v);
  const meNeoteri = rec.v && neoteri && neoteri !== rec.v ? neoteri : null;
  const pr = anoixtaPR.find(n => Number.isInteger(n));
  let epomeni = '';
  if (meNeoteri && pr) epomeni = `${meNeoteri} (PR #${pr}, περιμένει έγκριση)`;
  else if (meNeoteri) epomeni = meNeoteri;
  else if (pr) epomeni = `PR #${pr} (περιμένει έγκριση)`;
  return epomeni ? `${idia} · επόμενη: ${epomeni}` : idia;
}

const kovse = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Έως 5 γραμμές αλλαγών από τη σημείωση (`s`) της τρέχουσας έκδοσης, όταν ταιριάζει με αυτό που ανέβηκε. */
export function allagesApoEkdosi(ekdoseis, rec) {
  const e = trexousaEkdosi(ekdoseis);
  if (!e || typeof e.s !== 'string') return [];
  if (rec.v && arithmosEkdosis(e.v) !== rec.v) return [];
  return e.s.split(/\r?\n|(?<=[.;·])\s+/).map(x => x.replace(/^[-•*\s]+/, '').replace(/[<>&]/g, '').trim()).filter(Boolean)
    .slice(0, MAX_ALLAGES).map(x => kovse(x, MAX_MIKOS_ALLAGIS));
}

export function minymaEpityxias({ rec, ergo, ekdoseis = [], anakampsi = false }) {
  const allages = allagesApoEkdosi(ekdoseis, rec);
  return [
    ...(anakampsi ? ['✅ Το ανέβασμα λειτουργεί ξανά.'] : []),
    `✅ Η σελίδα ανέβηκε: έκδοση ${onomaEkdosis(rec)} (${dhmeromhnia(rec.ms)})`,
    allages.length ? `Αλλαγές:\n${allages.map(x => `• ${x}`).join('\n')}` : 'Αλλαγές: δεν υπάρχει σημείωση στο αρχείο εκδόσεων.',
    `https://pagonis-elegxoi.web.app/?ergo=${encodeURIComponent(ergo)}`,
  ].join('\n');
}

export const minymaApotyxias = aitia => `⚠ Το ανέβασμα της σελίδας δεν έγινε.\nΑιτία: ${kovse(String(aitia).replace(/[<>&]/g, ''), MAX_MIKOS_AITIAS)}`;
export const minymaAnakampsis = () => '✅ Το ανέβασμα λειτουργεί ξανά.';

/** Ίδιο σφάλμα = ένα μήνυμα· νέο σφάλμα ή επανάληψη μετά από 6 ώρες = νέο. Γράφει στο `k` (το αρχείο κατάστασης). */
export function grapseSfalma(k, aitia, now = Date.now()) {
  const e = k.eidop;
  if (e?.sfalma === aitia && now - (e.ms || 0) < XANA_SFALMA_MS) return false;
  k.eidop = { sfalma: aitia, ms: now };
  return true;
}

/** Το σφάλμα λύθηκε: true μόνο αν είχε σταλεί μήνυμα αποτυχίας (τότε στέλνεται «λειτουργεί ξανά»). */
export function svise(k) {
  if (!k.eidop) return false;
  delete k.eidop;
  return true;
}

/** Ένα μήνυμα επιτυχίας ανά κλειδί (έκδοση ή αποτύπωμα σελίδας). false = έχει ήδη σταλεί. */
export function grapseEpityxia(k, kleidi) {
  if (k.eidop_selida === kleidi) return false;
  k.eidop_selida = kleidi;
  return true;
}

/** #120: κλειδί ειδοποίησης = η έκδοση που βλέπει ο χρήστης (από το ΕΚΔΟΣΕΙΣ.json που ανέβηκε με τα δεδομένα, #110)·
 *  χωρίς αριθμό έκδοσης, το αποτύπωμα της σελίδας (όπως πριν). */
export const kleidiEidopoiisis = rec => (rec?.v ? `v:${rec.v}` : `h:${rec?.hash || ''}`);

/** #120: μετά από επιτυχές ανέβασμα (`ti` = τι ανέβηκε), αν πρέπει να σταλεί «η σελίδα ανέβηκε».
 *  Νέα έκδοση φτάνει στη σελίδα με ανέβασμα δεδομένων ή σελίδας ⇒ ένα μήνυμα ανά έκδοση, ποτέ πριν ανέβει.
 *  Επιστρέφει { rec, steile } ή null αν δεν ανέβηκε τίποτα σχετικό. Ενημερώνει τα k.selida_ekdosi / k.eidop_selida. */
export function apofasiEpityxias(k, ti, ekdoseis, ms = Date.now()) {
  const selida = ti.includes('σελίδα');
  if (!selida && !ti.includes('δεδομένα')) return null;
  const rec = eggrafiEkdosis(ekdoseis, k.index, ms);
  const steile = grapseEpityxia(k, kleidiEidopoiisis(rec));
  if (steile || selida || !k.selida_ekdosi) k.selida_ekdosi = rec;
  return { rec: k.selida_ekdosi, steile };
}

/** Στέλνει χωρίς ποτέ να ρίξει το ανέβασμα: αποτυχία Telegram → { ok:false }. */
export async function steileXorisKindyno(tg, text, orioMs = 20_000) {
  let xronos;
  try {
    await Promise.race([
      Promise.resolve().then(() => tg(text)),
      new Promise((_, no) => { xronos = setTimeout(() => no(new Error('το Telegram δεν απάντησε')), orioMs); }),
    ]);
    return { ok: true };
  } catch (e) { return { ok: false, lathos: e.message }; } finally { clearTimeout(xronos); }
}

/**
 * Στέλνει ένα μήνυμα ανεβάσματος στον Γιώργο και, αν υπάρχει, στο bot των συνεργατών (#126). Κάθε παραλήπτης ανεξάρτητα:
 * η αποτυχία του δεύτερου δεν επηρεάζει το μήνυμα στον Γιώργο ούτε το ανέβασμα (μία γραμμή στο log).
 */
export async function steileSeParalipton(tgGiorgos, tgSynergates, text, log = () => {}) {
  const r = await steileXorisKindyno(tgGiorgos, text);
  if (!r.ok) log(`⚠ Telegram: ${r.lathos} (το ανέβασμα δεν επηρεάστηκε)`);
  if (tgSynergates) {
    const s = await steileXorisKindyno(tgSynergates, text);
    if (!s.ok) log(`⚠ Telegram συνεργατών: ${s.lathos} (το ανέβασμα δεν επηρεάστηκε)`);
    return { giorgos: r, synergates: s };
  }
  return { giorgos: r, synergates: null };
}

// ── Η γραμμή έκδοσης του bot: διαβάζει την κατάσταση και το ΕΚΔΟΣΕΙΣ.json, ρωτά το GitHub για ανοιχτά PR ──

let cachePR = { ms: 0, lista: [] };
const PR_CACHE_MS = 2 * 60_000;

function anoixtaPRGitHub(repo) {
  return new Promise(resolve => {
    if (Date.now() - cachePR.ms < PR_CACHE_MS) return resolve(cachePR.lista);
    execFile('gh', ['pr', 'list', '--repo', repo, '--state', 'open', '--json', 'number,files'],
      { timeout: 15_000, windowsHide: true, encoding: 'utf8' }, (e, out) => {
        let lista = [];
        if (!e) {
          try { lista = JSON.parse(out).filter(p => (p.files || []).some(f => /^public\//.test(f.path))).map(p => p.number).sort((a, b) => a - b); } catch { /* */ }
        }
        cachePR = { ms: Date.now(), lista };
        resolve(lista);
      });
  });
}

/** Η κατάσταση του έργου με το πιο πρόσφατο ανέβασμα σελίδας, ή null. */
export function katastasiTelefteasEkdosis(riza = RIZA) {
  let kalytero = null;
  try {
    for (const f of readdirSync(join(riza, '.katastasi')).filter(x => x.endsWith('.json') && x !== 'fakeloi.json')) {
      try {
        const k = JSON.parse(readFileSync(join(riza, '.katastasi', f), 'utf8'));
        if (Number.isFinite(k?.selida_ekdosi?.ms) && (!kalytero || k.selida_ekdosi.ms > kalytero.k.selida_ekdosi.ms)) kalytero = { id: f.slice(0, -5), k };
      } catch { /* χαλασμένο αρχείο: αγνοείται */ }
    }
  } catch { /* δεν υπάρχει .katastasi (π.χ. GitHub Actions) */ }
  return kalytero;
}

/** Για το `telegram(kleidi, vasi, { grammi })`: επιστρέφει τη γραμμή ή '' (ποτέ σφάλμα). */
export async function diavaseGrammiEkdosis({ riza = RIZA, anoixtaPR = anoixtaPRGitHub, repo = 'YorgosPag/pagonis-elegxoi' } = {}) {
  try {
    const t = katastasiTelefteasEkdosis(riza);
    if (!t) return '';
    let fakelos = null;
    try { fakelos = JSON.parse(readFileSync(join(riza, 'config.json'), 'utf8')).erga?.[t.id]?.fakelos; } catch { /* */ }
    const ekdoseis = fakelos ? diavaseEkdoseis(fakelos) : [];
    let prs = [];
    try { prs = await anoixtaPR(repo); } catch { /* χωρίς GitHub: μόνο η έκδοση */ }
    return grammiEkdosis({ k: t.k, ekdoseis, anoixtaPR: prs });
  } catch { return ''; }
}
