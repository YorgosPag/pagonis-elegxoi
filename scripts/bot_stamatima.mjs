// BOT-ΚΟΛΛΗΜΑ-01 (#576): πραγματικό σταμάτημα του bot των εγκρίσεων.
// Το Stop-ScheduledTask (και το «Τέλος» του Task Scheduler) κλείνει μόνο το wscript της εργασίας. Το cmd → node που
// άνοιξε μένει ζωντανό· μετά από αυτόματη επανεκκίνηση (BOT-ΕΠΑΝ-01) το node δεν είναι καν παιδί της εργασίας.
// Γι' αυτό η διακοπή γίνεται από το αρχείο PID (η κλειδαριά egkriseis_telegram.lock), όπως το `pidfile` των
// υπηρεσιών του Linux / του pm2: επιβεβαίωση ότι ο PID είναι ΑΚΟΜΗ το bot (όχι άλλη διεργασία που πήρε τον ίδιο
// αριθμό), κλείσιμο όλου του δέντρου (Κ-102) και σβήσιμο της κλειδαριάς.
//   node scripts\egkriseis_telegram.mjs --stamata
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';

const WINDOWS = process.platform === 'win32';
export const SIMADI_BOT = 'egkriseis_telegram.mjs';

/** Η γραμμή εντολής μιας διεργασίας, ή '' αν δεν υπάρχει. */
export function grammiEntolis(pid) {
  if (!WINDOWS) { try { return readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' '); } catch { return ''; } }
  const r = spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command',
    `(Get-CimInstance Win32_Process -Filter "ProcessId=${Number(pid)}").CommandLine`], { encoding: 'utf8', timeout: 30_000, windowsHide: true });
  return (r.stdout || '').trim();
}

/** Κλείνει τη διεργασία και τα παιδιά της. true αν επιβεβαιώθηκε. */
export function kleiseDentro(pid) {
  if (WINDOWS) return spawnSync('taskkill', ['/PID', String(Number(pid)), '/T', '/F'], { stdio: 'ignore', windowsHide: true, timeout: 30_000 }).status === 0;
  try { process.kill(Number(pid), 'SIGTERM'); return true; } catch { return false; }
}

/** Σταματά το bot του αρχείου kl. Επιστρέφει { stamatise, pid, minyma }. Ποτέ δεν κλείνει διεργασία που δεν είναι το bot. */
export function stamatiseBot(kl, { diavase = f => readFileSync(f, 'utf8'), grammi = grammiEntolis, kleise = kleiseDentro, sbise = f => rmSync(f, { force: true }) } = {}) {
  let pid = 0;
  try { pid = Number(String(diavase(kl)).trim()); } catch { /* δεν υπάρχει */ }
  if (!Number.isInteger(pid) || pid <= 0) return { stamatise: false, pid: 0, minyma: 'Το bot δεν τρέχει (δεν υπάρχει κλειδαριά).' };
  const g = grammi(pid);
  if (!g) { sbise(kl); return { stamatise: false, pid, minyma: `Η διεργασία ${pid} δεν υπάρχει πια· σβήστηκε η παλιά κλειδαριά.` }; }
  if (!g.includes(SIMADI_BOT)) {
    return { stamatise: false, pid, minyma: `Ο PID ${pid} της κλειδαριάς είναι άλλη διεργασία (${g.slice(0, 120)}): δεν την κλείνω.` };
  }
  if (!kleise(pid)) return { stamatise: false, pid, minyma: `ΔΕΝ επιβεβαιώθηκε ότι έκλεισε η διεργασία ${pid}.` };
  sbise(kl);
  return { stamatise: true, pid, minyma: `Σταμάτησε το bot (διεργασία ${pid}, μαζί με ό,τι είχε ανοίξει).` };
}
