// ΚΑΤΑΣΤ-ΦΑΚ-01 (#577): κοινή διαδρομή κατάστασης του χρήστη για τα scripts που έγραφαν στο `LOCALAPPDATA || '.'`
// (στο Linux/cloud, χωρίς LOCALAPPDATA, αυτό έγραφε μέσα στο ίδιο το repository). Ποτέ ο τρέχων φάκελος ('.').
//   Windows: %LOCALAPPDATA%
//   αλλιώς, κατά XDG Base Directory: $XDG_STATE_HOME, αλλιώς ~/.local/state
import { homedir } from 'node:os';
import { join } from 'node:path';

/** Η ρίζα του φακέλου κατάστασης του χρήστη. Ποτέ δεν γυρίζει '.'. */
export function rizaKatastasis() {
  return process.env.LOCALAPPDATA || process.env.XDG_STATE_HOME || join(homedir(), '.local', 'state');
}

/** Ο φάκελος «Pagonis» μέσα στη ρίζα κατάστασης, με όποιες υποδιαδρομές δοθούν (π.χ. fakelosPagonis('lorides')). */
export function fakelosPagonis(...ypodiadromes) {
  return join(rizaKatastasis(), 'Pagonis', ...ypodiadromes);
}
