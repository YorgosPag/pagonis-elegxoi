// Όπως το trexeMeOrio (me_orio.mjs), χωρίς να περιμένει ο καλών: ίδιος φύλακας, ίδιο όριο χρόνου.
// Για πρόγραμμα που δεν εξαρτάται από ό,τι τρέχει δίπλα του (πρόχειρο 3D: πακέτο αλλαγών και ανάγνωση της βάσης).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FYLAKAS = fileURLToPath(new URL('./me_orio.mjs', import.meta.url));

/** → {status, stdout, stderr}. Στη λήξη ο φύλακας κλείνει όλο το δέντρο και γυρίζει κωδικό λήξης. */
export const trexeAsygxrona = (entoli, orismata, orioMs, epiloges = {}) => new Promise((ok, no) => {
  const p = spawn(process.execPath, [FYLAKAS, String(Math.round(orioMs)), '-', entoli, ...orismata], { ...epiloges, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const r = { stdout: '', stderr: '' };
  for (const k of Object.keys(r)) p[k].setEncoding('utf8').on('data', t => { r[k] += t; });
  p.on('error', no);
  p.on('close', status => ok({ status, ...r }));
});
