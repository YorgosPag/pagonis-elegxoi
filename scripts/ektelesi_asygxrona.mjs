// Όπως το trexeMeOrio (me_orio.mjs) και το firebase (koina.mjs), χωρίς να περιμένει ο καλών: ίδιος φύλακας, ίδιο όριο χρόνου, ίδιοι έλεγχοι.
// Για δουλειές που δεν εξαρτώνται η μία από την άλλη (πρόχειρο 3D: ανάγνωση της βάσης και πακέτο αλλαγών).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ORIO_FIREBASE_MS, PROJECT, RIZA } from './koina.mjs';

const FYLAKAS = fileURLToPath(new URL('./me_orio.mjs', import.meta.url));

/** → {status, stdout, stderr}. Στη λήξη ο φύλακας κλείνει όλο το δέντρο και γυρίζει κωδικό λήξης. */
export const trexeAsygxrona = (entoli, orismata, orioMs, { shell = false, ...epiloges } = {}) => new Promise((ok, no) => {
  const p = spawn(process.execPath, [FYLAKAS, String(Math.round(orioMs)), shell ? 'shell' : '-', entoli, ...orismata], { windowsHide: true, ...epiloges, stdio: ['ignore', 'pipe', 'pipe'] });
  const r = { stdout: '', stderr: '' };
  for (const k of Object.keys(r)) p[k].setEncoding('utf8').on('data', t => { r[k] += t; });
  p.on('error', no);
  p.on('close', status => ok({ status, ...r }));
});

/** Μία κλήση του Firebase CLI, πάντα με ρητό --project. */
export async function firebaseAsygxrona(orismata, trexe = trexeAsygxrona) {
  const ola = [...orismata, '--project', PROJECT];
  // στα Windows το firebase είναι .cmd και θέλει shell: μόνο ασφαλείς χαρακτήρες
  for (const o of ola) if (/["%^&|<>!\r\n]/.test(o)) throw new Error(`Μη επιτρεπτός χαρακτήρας σε όρισμα: ${o}`);
  const r = await trexe('firebase', ola, ORIO_FIREBASE_MS, { cwd: RIZA, shell: true });
  if (r.status !== 0) throw new Error(`firebase ${orismata[0]} απέτυχε (κωδικός ${r.status}):\n${r.stdout}${r.stderr}`);
}
