// Κοινά των scripts: ρυθμίσεις, κλήση του Firebase CLI, κλειδί email.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ERGO_ID } from '../public/arxeia.js';

export const RIZA = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PROJECT = 'pagonis-elegxoi';

export function fakelosErgou(ergo) {
  if (!ERGO_ID.test(ergo || '')) throw new Error('Δώσε όνομα έργου, π.χ. kolokytha');
  const { erga } = JSON.parse(readFileSync(join(RIZA, 'config.json'), 'utf8'));
  const e = Object.hasOwn(erga, ergo) ? erga[ergo] : null;
  if (!e) throw new Error(`Το έργο «${ergo}» δεν υπάρχει στο config.json`);
  return e.fakelos;
}

/** Τρέχει το Firebase CLI, πάντα με ρητό --project, με τον λογαριασμό του Γιώργου. */
export function firebase(orismata) {
  const ola = [...orismata, '--project', PROJECT];
  // Στα Windows το firebase είναι .cmd και θέλει shell: επιτρέπουμε μόνο ασφαλείς χαρακτήρες.
  for (const o of ola) if (/["%^&|<>!\r\n]/.test(o)) throw new Error(`Μη επιτρεπτός χαρακτήρας σε όρισμα: ${o}`);
  const r = spawnSync('firebase', ola.map(o => `"${o}"`), { cwd: RIZA, shell: true, encoding: 'utf8', stdio: ['inherit', 'pipe', 'pipe'] });
  if (r.status !== 0) throw new Error(`firebase ${orismata[0]} απέτυχε:\n${r.stdout || ''}${r.stderr || ''}`);
  return r.stdout;
}

/** Προσωρινός φάκελος έξω από το repository, που σβήνεται πάντα στο τέλος. */
export function mePrososrino(fn) {
  const f = mkdtempSync(join(tmpdir(), 'elegxoi-'));
  try { return fn(f); } finally { rmSync(f, { recursive: true, force: true }); }
}

/** Ίδια μετατροπή με το database.rules.json: μικρά γράμματα, τελείες σε κόμματα. */
export function kleidiEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e)) throw new Error(`Μη έγκυρο email: ${email}`);
  return e.replaceAll('.', ',');
}

export function kyrio(fn) {
  try { fn(process.argv.slice(2)); } catch (e) { console.error(`✗ ${e.message}`); process.exitCode = 1; }
}
