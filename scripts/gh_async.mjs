// BOT-ΚΟΛΛΗΜΑ-01 (#576): εκτέλεση προγράμματος (gh) ΧΩΡΙΣ να μπλοκάρει το νήμα, με όριο χρόνου που στη λήξη κλείνει όλο
// το δέντρο διεργασιών (Κ-102), και νέες προσπάθειες για προσωρινά σφάλματα.
// Αιτία: στις 23/12 το spawnSync της πύλης μπλόκαρε το νήμα της για 60'' σε κάθε κλήση, και τα παιδιά του bot (gh, git)
// έμεναν με 0 CPU χωρίς σύνδεση. Ένας γύρος με ~20 κλήσεις κρατούσε έτσι 20′, και το log έφτανε με λάθος ώρες.
// Με spawn το νήμα μένει ελεύθερο: τα μηνύματα log φτάνουν την ώρα τους και ο γύρος τελειώνει.
import { spawn } from 'node:child_process';

const WINDOWS = process.platform === 'win32';

/** Προσωρινό σφάλμα δικτύου / GitHub / λήξη χρόνου: αξίζει νέα προσπάθεια. */
export const prosorinoSfalma = minyma =>
  /something went wrong|timeout|timed out|ETIMEDOUT|ECONNRESET|EAI_AGAIN|TLS handshake|connection reset|unexpected EOF|HTTP 50[0234]|\b50[234] /i
    .test(String(minyma || ''));

/** Κλείνει τη διεργασία και τα παιδιά της (Windows: taskkill /T), χωρίς να περιμένει. */
function kleiseDentro(p, spawnFn) {
  try {
    if (WINDOWS && p.pid) spawnFn('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }).on?.('error', () => {});
    else p.kill('SIGKILL');
  } catch { /* έκλεισε ήδη */ }
}

/** Όπως το spawnSync(entoli, orismata, { encoding: 'utf8', timeout }), αλλά ασύγχρονα: Promise<{ status, stdout, stderr, error }>.
 *  Λήξη ⇒ status null, error.code 'ETIMEDOUT' (το ίδιο κείμενο με το spawnSync, για τους υπάρχοντες ελέγχους). Δεν πετά. */
export function trexeAsync(entoli, orismata, { timeout = 60_000, maxBuffer = 64 * 1024 * 1024, spawnFn = spawn } = {}) {
  return new Promise(resolve => {
    let p;
    try {
      p = spawnFn(entoli, orismata, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) { resolve({ status: null, stdout: '', stderr: '', error: e }); return; }
    const out = [], err = [];
    let megethos = 0, telos = false, sfalma = null;
    const teleiose = status => {
      if (telos) return;
      telos = true;
      clearTimeout(xronos);
      resolve({ status, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8'), error: sfalma });
    };
    const mazepse = pinakas => d => {
      megethos += d.length;
      if (megethos > maxBuffer) {
        sfalma = Object.assign(new Error(`${entoli}: πάνω από ${maxBuffer} bytes έξοδο`), { code: 'ENOBUFS' });
        kleiseDentro(p, spawnFn);
        teleiose(null);
      } else pinakas.push(d);
    };
    const xronos = setTimeout(() => {
      sfalma = Object.assign(new Error(`spawn ${entoli} ETIMEDOUT`), { code: 'ETIMEDOUT' });
      kleiseDentro(p, spawnFn);
      teleiose(null);
    }, timeout);
    p.stdout?.on('data', mazepse(out));
    p.stderr?.on('data', mazepse(err));
    p.on('error', e => { sfalma = e; teleiose(null); });
    p.on('close', kodikos => teleiose(kodikos));
  });
}

/** Ένα gh με νέες προσπάθειες: trexe(cmd, args, opts) → αποτέλεσμα σαν του spawnSync (σύγχρονο ή Promise).
 *  Νέα προσπάθεια μόνο σε προσωρινό σφάλμα, μετά από anamones[i] ms. Επιστρέφει το τελευταίο αποτέλεσμα. */
export async function meNeesProspatheies(trexe, args, opts, { anamones = [2_000, 5_000], perimene = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  for (let i = 0; ; i++) {
    const r = await trexe('gh', args, { windowsHide: true, ...opts });
    if (r.status === 0 || i >= anamones.length || !prosorinoSfalma(r.stderr || r.stdout || r.error?.message)) return r;
    await perimene(anamones[i]);
  }
}
