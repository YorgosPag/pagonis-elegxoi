// Σημείο ή κουτί μέσα σε έναν σύνδεσμο προς το 3D: #stoixeio=<GlobalId>&kouti=x0,y0,z0,x1,y1,z1 (syndesmos_stoixeiou.js). Χρειάζεται όταν το
// στοιχείο του IFC είναι μεγαλύτερο από αυτό που πατήθηκε, π.χ. σκέλος σκάλας που χύνεται ολόκληρο και πατήθηκε ένα σκαλί.
// Συντεταγμένες του IFC όπου ανήκει το GlobalId, σε μέτρα, Z προς τα πάνω: 3 αριθμοί = σημείο, 6 = δύο απέναντι γωνίες κουτιού.
// Καθαρή λογική, χωρίς DOM και χωρίς three.js: τη διαβάζουν και οι σελίδες των φύλλων.
const ONOMA = 'kouti';
const ORIO = 1e6;   // μ.: μεγαλύτερο από κάθε προβολικό σύστημα κοντά στο μηδέν του έργου δεν είναι θέση, είναι λάθος
const ARITHMOS = /^[-+]?(?:\d+\.?\d*|\.\d+)$/;

/** «x y z» ή «x0 y0 z0 x1 y1 z1», με κενά ή κόμματα → [x0, y0, z0, x1, y1, z1] με min πριν από max· ό,τι άλλο → null. */
export function diavaseThesi3d(keimeno) {
  const t = typeof keimeno === 'string' ? keimeno.trim().split(/\s*,\s*|\s+/) : [];
  if ((t.length !== 3 && t.length !== 6) || !t.every(x => ARITHMOS.test(x))) return null;
  const a = t.map(Number), b = a.length === 3 ? a : a.slice(3);
  if (!t.every((_, i) => Math.abs(a[i]) < ORIO)) return null;
  return [0, 1, 2].map(k => Math.min(a[k], b[k])).concat([0, 1, 2].map(k => Math.max(a[k], b[k])));
}

/** Ο ίδιος σύνδεσμος με τη θέση, στο χιλιοστό· χωρίς θέση ή χωρίς σύνδεσμο μένει όπως ήταν. */
export function meThesi3d(href, thesi) {
  if (!href || !thesi) return href;
  return `${href}${href.includes('#') ? '&' : '#'}${ONOMA}=${thesi.map(v => Number(v.toFixed(3)) + 0).join(',')}`;
}

/** Η θέση ενός hash, ή null. */
export const thesiTouHash = hash => (typeof hash === 'string' ? diavaseThesi3d(new URLSearchParams(hash.replace(/^#/, '')).get(ONOMA)) : null);

/** Κουτί του IFC (Z πάνω) → κουτί του 3D [minx, miny, minz, maxx, maxy, maxz] (Y πάνω, z = −y του IFC). */
export const seAxones3d = ([x0, y0, z0, x1, y1, z1]) => [x0, z0, 0 - y1, x1, z1, 0 - y0];
