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
    { windowsHide: true, ...epiloges, timeout: orioMs + PERITHORIO_MS });
}

/** Κόπηκε από το όριο χρόνου; Από τον φύλακα (LIXI), ή από το δίχτυ όταν ο ίδιος ο φύλακας δεν πρόλαβε (ETIMEDOUT, χωρίς μήνυμα). */
export const elixe = r => r.status === LIXI || r.error?.code === 'ETIMEDOUT';

/** Κλείνει τη διεργασία και όλα τα παιδιά της. Επιστρέφει true αν επιβεβαιώθηκε. */
function kleiseDentro(pid) {
  if (WINDOWS) return spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true, timeout: 15_000 }).status === 0;
  // Linux / CI: όλοι οι απόγονοι από τον πίνακα διεργασιών. Όχι ομάδα (detached): ο φύλακας μπαίνει και μέσα σε φύλακα
  // (script → firebase) και η εσωτερική ομάδα θα ξέφευγε από τον εξωτερικό.
  const ps = spawnSync('ps', ['-eo', 'pid=,ppid='], { encoding: 'utf8', timeout: 15_000, windowsHide: true });
  const zevgi = (ps.stdout || '').trim().split('\n').map(g => g.trim().split(/\s+/).map(Number));
  const dentro = [pid];
  for (const x of dentro) dentro.push(...zevgi.filter(([, g]) => g === x).map(([p]) => p));   // μεγαλώνει όσο διατρέχεται
  for (const x of dentro) { try { process.kill(x, 'SIGKILL'); } catch { /* έκλεισε ήδη */ } }
  return ps.status === 0;
}

function fylakas([orio, shell, entoli, ...orismata]) {
  const meShell = shell === 'shell';
  // Με shell: ΜΙΑ γραμμή εντολής (DEP0190 της Node 24: ορίσματα μαζί με shell δεν επιτρέπονται πια χωρίς προειδοποίηση, που
  // θα έμπαινε στο stderr και θα άλλαζε το κείμενο κάθε σφάλματος). Ίδια γραμμή με όσα ένωνε μέχρι τώρα η Node.
  const p = meShell
    ? spawn([entoli, ...orismata.map(o => `"${o}"`)].join(' '), { stdio: 'inherit', shell: true, windowsHide: true })
    : spawn(entoli, orismata, { stdio: 'inherit', windowsHide: true });
  const telos = new Promise(r => p.once('exit', r));
  const xronos = setTimeout(async () => {
    const ok = kleiseDentro(p.pid);
    // Τελείωσε μόνο του όσο το κλείναμε (φορτωμένος υπολογιστής): ό,τι σκοτώνεται δεν βγαίνει ποτέ με κωδικό 0
    if (await Promise.race([telos, new Promise(r => setTimeout(r, 1000))]) === 0) process.exit(0);
    console.error(`ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε ${Math.round(Number(orio) / 1000)}''· ${ok ? 'έκλεισε μαζί με ό,τι είχε ανοίξει' : `ΔΕΝ επιβεβαιώθηκε ότι έκλεισε (PID ${p.pid})`}`);
    process.exit(LIXI);
  }, Number(orio));
  p.on('error', e => { clearTimeout(xronos); console.error(e.message); process.exitCode = 1; });
  p.on('exit', kodikos => { clearTimeout(xronos); process.exitCode = kodikos ?? 1; });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) fylakas(process.argv.slice(2));
