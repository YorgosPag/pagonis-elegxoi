// Εκτέλεση προγράμματος με όριο χρόνου, που στη λήξη κλείνει ΟΛΟ το δέντρο διεργασιών (Κ-102: όποιος ανοίγει πρόγραμμα
// το κλείνει). Το `timeout` του spawnSync κλείνει μόνο το άμεσο παιδί: στο firebase (cmd → node) το πραγματικό πρόγραμμα
// θα έμενε ανοιχτό, και αφού χαθεί ο γονιός το taskkill /T δεν το βρίσκει πια. Γι' αυτό ανάμεσα μπαίνει αυτό το ίδιο
// αρχείο ως μικρή διεργασία-φύλακας: ξεκινά το πρόγραμμα, μετρά τον χρόνο και κλείνει το δέντρο όσο ο γονιός ζει.
//   import { trexeMeOrio } from './me_orio.mjs'     σύγχρονη κλήση, ίδιο αποτέλεσμα με το spawnSync
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AFTO = fileURLToPath(import.meta.url);
const WINDOWS = process.platform === 'win32';
export const LIXI = 124;                 // κωδικός εξόδου στη λήξη, όπως η εντολή timeout του Linux
const PERITHORIO_MS = 30_000;            // δίχτυ: αν κολλήσει και ο ίδιος ο φύλακας

/** Όπως το spawnSync(entoli, orismata, epiloges), με όριο orioMs. Λήξη → status 124 και εξήγηση στο stderr.
 *  epiloges.shell: για .cmd στα Windows· κάθε όρισμα μπαίνει σε εισαγωγικά (ο καλών ελέγχει τους χαρακτήρες). */
export function trexeMeOrio(entoli, orismata, orioMs, { shell = false, ...epiloges } = {}) {
  return spawnSync(process.execPath, [AFTO, String(Math.round(orioMs)), shell ? 'shell' : '-', entoli, ...orismata],
    { ...epiloges, timeout: orioMs + PERITHORIO_MS });
}

/** Κλείνει τη διεργασία και όλα τα παιδιά της. Επιστρέφει true αν επιβεβαιώθηκε. */
function kleiseDentro(pid) {
  if (WINDOWS) return spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true, timeout: 15_000 }).status === 0;
  try { process.kill(-pid, 'SIGKILL'); return true; } catch { return false; }   // όλη η ομάδα (detached)
}

function fylakas([orio, shell, entoli, ...orismata]) {
  const meShell = shell === 'shell';
  const p = spawn(entoli, meShell ? orismata.map(o => `"${o}"`) : orismata, { stdio: 'inherit', shell: meShell, detached: !WINDOWS });
  const xronos = setTimeout(() => {
    const ok = kleiseDentro(p.pid);
    console.error(`ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε ${Math.round(Number(orio) / 1000)}''· ${ok ? 'έκλεισε μαζί με ό,τι είχε ανοίξει' : `ΔΕΝ επιβεβαιώθηκε ότι έκλεισε (PID ${p.pid})`}`);
    process.exit(LIXI);
  }, Number(orio));
  p.on('error', e => { clearTimeout(xronos); console.error(e.message); process.exitCode = 1; });
  p.on('exit', kodikos => { clearTimeout(xronos); process.exitCode = kodikos ?? 1; });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) fylakas(process.argv.slice(2));
