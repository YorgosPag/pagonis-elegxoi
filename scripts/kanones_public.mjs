// Κανόνας «μοντέλα ΠΟΤΕ στο Hosting»: ποια αρχεία απαγορεύονται στο public/.
// ΙΔΙΟΣ με το MONTELO_RE του sygxronismos.mjs· το τεστ scripts/__tests__/kanones_public.test.mjs αποτυγχάνει αν αποκλίνουν.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export const MONTELO_RE = /(^|\/)montelo_|\.(glb|gltf|bin)$/i;

/** Όλα τα αρχεία ενός φακέλου (και τα κρυφά), με σχετική διαδρομή και /. */
export function olaTaArxeia(f, pro = '') {
  const ap = [];
  for (const e of readdirSync(f, { withFileTypes: true })) {
    const s = pro + e.name;
    if (e.isDirectory()) ap.push(...olaTaArxeia(join(f, e.name), `${s}/`));
    else ap.push(s);
  }
  return ap.sort();
}

/** Τα αρχεία μοντέλου μέσα στον φάκελο (κενό = εντάξει). */
export const arxeiaMontelouStoPublic = f => olaTaArxeia(f).filter(a => MONTELO_RE.test(a));
