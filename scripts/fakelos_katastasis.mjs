// ΚΑΤΑΣΤ-ΦΑΚ-01 (#577): κοινή διαδρομή για τον φάκελο κατάστασης των scripts — ΠΟΤΕ ο τρέχων φάκελος ('.'), ώστε μια
// συνεδρία cloud (Linux, χωρίς LOCALAPPDATA) να μη γράφει κατάσταση μέσα στο ίδιο το repository.
// Σειρά: %LOCALAPPDATA%\Pagonis (Windows) · αλλιώς $XDG_STATE_HOME/pagonis · αλλιώς ~/.local/state/pagonis (XDG Base
// Directory, πρότυπο σε Linux/macOS).
import { homedir } from 'node:os';
import { join } from 'node:path';

function vasi() {
  if (process.env.LOCALAPPDATA) return join(process.env.LOCALAPPDATA, 'Pagonis');
  if (process.env.XDG_STATE_HOME) return join(process.env.XDG_STATE_HOME, 'pagonis');
  return join(homedir(), '.local', 'state', 'pagonis');
}

/** Ο φάκελος κατάστασης (βλ. πάνω), με όποιους υποφακέλους δοθούν (π.χ. fakelosKatastasis('lorides')). */
export const fakelosKatastasis = (...ypofakeloi) => join(vasi(), ...ypofakeloi);
