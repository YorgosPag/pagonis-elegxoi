// Κανόνας «μοντέλα ΠΟΤΕ στο Hosting»: ποια αρχεία απαγορεύονται στο public/.
// ΙΔΙΟΣ με το MONTELO_RE του sygxronismos.mjs· το τεστ scripts/__tests__/kanones_public.test.mjs αποτυγχάνει αν αποκλίνουν.
// Και: ποια αρχεία του public/ ΔΕΝ ανεβαίνουν (hosting.ignore του firebase.json — η ΜΙΑ πηγή, π.χ. η σελίδα-δοκιμή v3/dokimi.*).
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MONTELO_RE = /(^|\/)montelo_|(^|\/)(fotismos|aerismos|ylika_[^/]*|xromata_opseon)\.json$|\.(glb|gltf|bin)$/i;   // και οι μελέτες χώρων του μοντέλου (ΦΩΣ-ΑΕΡΑΣ-01)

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

// Glob του firebase.json (ignore) → RegExp σε σχετική διαδρομή με «/»: «**/» = κανένας ή περισσότεροι φάκελοι,
// «**» = οτιδήποτε, «*» = μέσα σε ένα όνομα, «?» = ένας χαρακτήρας.
export function globSeRegExp(glob) {
  let s = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*' && glob[i + 2] === '/') { s += '(?:.*/)?'; i += 2; }
    else if (c === '*' && glob[i + 1] === '*') { s += '.*'; i += 1; }
    else if (c === '*') s += '[^/]*';
    else if (c === '?') s += '[^/]';
    else s += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${s}$`);
}

const FIREBASE_JSON = join(dirname(fileURLToPath(import.meta.url)), '..', 'firebase.json');
/** Τα μοτίβα hosting.ignore του firebase.json (αυτά που το Hosting ΔΕΝ ανεβάζει). */
export const AGNOEITAI = JSON.parse(readFileSync(FIREBASE_JSON, 'utf8')).hosting.ignore.map(globSeRegExp);

/** Ανεβαίνει στο Hosting αυτή η διαδρομή του public/ (σχετική, με «/», αρχείο ή φάκελος); Φάκελος που αγνοείται
 *  αγνοείται με ό,τι περιέχει: ελέγχεται κάθε πρόθεμα (v3/vendor/.x/y.js → και το v3/vendor/.x). */
export const anevainei = s => {
  const m = String(s).split('/');
  return !m.some((_, i) => { const p = m.slice(0, i + 1).join('/'); return AGNOEITAI.some(re => re.test(p)); });
};

/** Τα αρχεία μοντέλου μέσα στον φάκελο (κενό = εντάξει). */
export const arxeiaMontelouStoPublic = f => olaTaArxeia(f).filter(a => MONTELO_RE.test(a));
