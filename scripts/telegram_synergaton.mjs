// #126: οι ειδοποιήσεις ΑΝΕΒΑΣΜΑΤΟΣ πάνε και στο bot «Έλεγχοι Παγώνης», που διαβάζουν οι συνεργάτες (δεύτερος, προαιρετικός
// παραλήπτης). Το καλεί ΜΟΝΟ το sygxronismos.mjs· το bot εγκρίσεων (egkriseis_telegram.mjs) δεν το εισάγει ποτέ.
// Ρύθμιση εκτός Git, στον υπολογιστή του γραφείου, την κάνει ΜΟΝΟ ο Γιώργος (docs/egkriseis.md):
//   %LOCALAPPDATA%\Pagonis\synergates_telegram.xml   κλειδί του bot, κρυπτογραφημένο με DPAPI (όπως το egkriseis_telegram.xml)
//   %LOCALAPPDATA%\Pagonis\synergates_telegram.json  { "chat_id": "…" } (δεν είναι μυστικό)
// Χωρίς ρύθμιση ⇒ μόνο ο Γιώργος, όπως πριν. Στο δεύτερο bot φεύγουν ΜΟΝΟ τα τρία μηνύματα ανεβάσματος (giaSynergates),
// ΧΩΡΙΣ τη γραμμή έκδοσης (αναφέρει PR). Αποτυχία του ⇒ μία γραμμή στο log· ούτε το ανέβασμα ούτε ο Γιώργος επηρεάζονται.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { telegram } from './egkriseis_koina.mjs';
import { steileXorisKindyno } from './eidopoiiseis_anevasmatos.mjs';
import { fakelosKatastasis } from './fakelos_katastasis.mjs';

export const FAKELOS = fakelosKatastasis();
export const ARXEIO_KLEIDIOU = 'synergates_telegram.xml';
export const ARXEIO_RYTHMISEON = 'synergates_telegram.json';

/** Τα ΜΟΝΑ μηνύματα που βλέπουν οι συνεργάτες: επιτυχές ανέβασμα, αποτυχία, «λειτουργεί ξανά» (eidopoiiseis_anevasmatos.mjs). */
const ANEVASMATOS = /^(✅ Η σελίδα ανέβηκε: |⚠ Το ανέβασμα της σελίδας δεν έγινε\.|✅ Το ανέβασμα λειτουργεί ξανά\.)/;
export const giaSynergates = text => typeof text === 'string' && ANEVASMATOS.test(text);

/** Το κλειδί από αρχείο DPAPI (Export-Clixml)· το ανοίγει μόνο ο ίδιος χρήστης στον ίδιο υπολογιστή. */
export function diavaseKleidiDPAPI(arxeio) {
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    "$s = Import-Clixml -LiteralPath $env:SYN_CRED; [Console]::Out.Write((New-Object Net.NetworkCredential('x', $s)).Password)"],
  { encoding: 'utf8', env: { ...process.env, SYN_CRED: arxeio }, timeout: 20_000, windowsHide: true });
  if (r.status !== 0 || !r.stdout) throw new Error('το κλειδί δεν διαβάστηκε (DPAPI): ξαναβάλε το κλειδί (docs/egkriseis.md)');
  return r.stdout.trim();
}

/** null = καμία ρύθμιση (κανένα από τα δύο αρχεία)· μισή ή χαλασμένη ρύθμιση = σφάλμα. */
export function diavaseRythmisiSynergaton({ fakelos = FAKELOS, diavaseKleidi = diavaseKleidiDPAPI } = {}) {
  const fK = join(fakelos, ARXEIO_KLEIDIOU);
  const fR = join(fakelos, ARXEIO_RYTHMISEON);
  if (!existsSync(fK) && !existsSync(fR)) return null;
  if (!existsSync(fK)) throw new Error(`λείπει το ${ARXEIO_KLEIDIOU}`);
  if (!existsSync(fR)) throw new Error(`λείπει το ${ARXEIO_RYTHMISEON}`);
  let r;
  try { r = JSON.parse(readFileSync(fR, 'utf8')); } catch { throw new Error(`το ${ARXEIO_RYTHMISEON} δεν διαβάζεται`); }
  const chatId = String(r?.chat_id ?? '').trim();
  if (!/^-?\d+$/.test(chatId)) throw new Error(`λείπει το chat id στο ${ARXEIO_RYTHMISEON}`);
  return { chatId, kleidi: diavaseKleidi(fK) };
}

/** Συνάρτηση αποστολής στο bot των συνεργατών, ή null χωρίς ρύθμιση. ΧΩΡΙΣ γραμμή έκδοσης (αναφέρει PR). */
export function tgSynergaton({ fakelos, diavaseKleidi, vasi } = {}) {
  const r = diavaseRythmisiSynergaton({ fakelos, diavaseKleidi });
  if (!r) return null;
  const tg = telegram(r.kleidi, vasi);
  return text => tg('sendMessage', { chat_id: r.chatId, text, disable_web_page_preview: true });
}

/** Όλα τα μηνύματα στον Γιώργο· όσα είναι ανεβάσματος και στους συνεργάτες (αν υπάρχει tgSyn). Ποτέ δεν πετά σφάλμα.
 *  Αποτυχίες των συνεργατών ⇒ ΜΙΑ γραμμή στο log για όλο τον γύρο. */
export async function steileMinymataAnevasmatos(minymata, { tg, tgSyn = null, log, steile = steileXorisKindyno }) {
  for (const t of minymata) {
    const r = await steile(tg, t);
    if (!r.ok) log(`⚠ Telegram: ${r.lathos} (το ανέβασμα δεν επηρεάστηκε)`);
  }
  if (!tgSyn) return;
  let lathos = null;
  for (const t of minymata.filter(giaSynergates)) {
    const r = await steile(tgSyn, t);
    if (!r.ok) { lathos = r.lathos; break; }   // ίδιο bot: η επόμενη θα αποτύχει κι αυτή
  }
  if (lathos) log(`⚠ Telegram συνεργατών: ${lathos} (το ανέβασμα και το μήνυμα στον Γιώργο δεν επηρεάστηκαν)`);
}
