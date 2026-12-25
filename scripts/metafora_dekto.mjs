// ADR-0019: πότε το ΔΕΚΤΟ (και το «Εγκρίνω») μιας έκδοσης ισχύει και για την επόμενη. Μόνο όταν η νέα έκδοση είναι
// ακριβώς «η παλιά + καθαρή συγχώνευση του main» και το PR αλλάζει τα ίδια ακριβώς bytes. Τα υπολογίζει όλα από το git,
// δεν πιστεύει σχόλιο ή μήνυμα commit. Ό,τι δεν αποδεικνύεται, σφάλμα του git μαζί, σημαίνει «δεν μεταφέρεται».
import { spawnSync } from 'node:child_process';

const ORIO_GIT_MS = 60_000;
const SHA = /^[0-9a-f]{40}$/;
/** --full-index --binary: το κείμενο έχει το πλήρες αναγνωριστικό κάθε αρχείου πριν και μετά, και για δυαδικά αρχεία.
 *  Τα υπόλοιπα κρατούν το αποτέλεσμα ίδιο ό,τι ρυθμίσεις git κι αν έχει ο υπολογιστής. */
const DIFF = ['diff', '--full-index', '--binary', '--no-renames', '--no-ext-diff', '--no-textconv', '--no-color'];

/** Το git ενός αντιγράφου: args => { status, stdout: Buffer }. */
export const gitStoFakelo = fakelos => args => spawnSync('git', ['-C', fakelos, ...args],
  { encoding: 'buffer', timeout: ORIO_GIT_MS, windowsHide: true, maxBuffer: 256 * 1024 * 1024 });

/** palio = η έκδοση με το ΔΕΚΤΟ, neo = το νέο head, main = το τρέχον main (sha 40 ψηφίων, ήδη κατεβασμένα).
 *  git = συνάρτηση όπως η gitStoFakelo (ή ασύγχρονη). Επιστρέφει { metaferetai, giati }· δεν πετά ποτέ. */
export async function metaferetaiDekto({ git, palio, neo, main }) {
  const oxi = giati => ({ metaferetai: false, giati });
  if (![palio, neo, main].every(s => SHA.test(String(s)))) return oxi('λείπει πλήρες sha');
  const trexe = async (...args) => {
    const r = await git(args);
    if (r.status !== 0) throw new Error(`git ${args[0]}: κωδικός ${r.status}`);
    return r.stdout;
  };
  const grammes = async (...args) => String(await trexe(...args)).trim().split(/\s+/);
  try {
    const [, ...goneis] = await grammes('rev-list', '--parents', '-n', '1', neo);
    if (goneis.length !== 2 || goneis[0] !== palio) return oxi('το νέο commit δεν είναι μία συγχώνευση πάνω στην ελεγμένη έκδοση');
    const apoMain = goneis[1];
    if ((await git(['merge-base', '--is-ancestor', apoMain, main])).status !== 0) return oxi('η συγχώνευση δεν έφερε το main');
    const sygxoneysi = await git(['merge-tree', '--write-tree', palio, apoMain]);
    if (sygxoneysi.status !== 0) return oxi('η συγχώνευση με το main έχει σύγκρουση');
    const [dentro] = String(sygxoneysi.stdout).trim().split(/\s+/);
    const [dentroNeo] = await grammes('rev-parse', `${neo}^{tree}`);
    if (dentro !== dentroNeo) return oxi('η συγχώνευση έχει αλλαγές με το χέρι');
    const vaseis = await grammes('merge-base', '--all', palio, apoMain);
    if (vaseis.length !== 1) return oxi('περισσότερες από μία κοινές βάσεις με το main');
    const prin = Buffer.from(await trexe(...DIFF, vaseis[0], palio));
    const meta = Buffer.from(await trexe(...DIFF, apoMain, neo));
    if (!prin.equals(meta)) return oxi('το main άλλαξε αρχείο που αλλάζει και το PR');
    return { metaferetai: true, giati: null };
  } catch (e) { return oxi(String(e?.message ?? e).slice(0, 200)); }
}
