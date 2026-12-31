// Ο εμπλουτισμός των GLB (glb-klasi, glb-arthroseis) κρατιέται τοπικά: ίδια GLB, ίδιο IFC, ίδιες ρυθμίσεις και ίδιος κώδικας του pagonis-bim
// δίνουν ίδια bytes, άρα δεν ξανατρέχει. Τον ζητούν δύο φορές σε κάθε γύρο (έλεγχος, ανέβασμα) και ξανά όταν ένα ανέβασμα κοπεί.
// Κρατιέται μόνο ολόκληρος και χωρίς προειδοποίηση. Τα αρχεία της μνήμης ελέγχονται όπως κάθε άλλα από το etoimase (sha256 με το index).
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { emploutiseOla } from './glb_arthroseis.mjs';
import { rythmiseis } from './glb_klasi.mjs';
import { arxeiaMontelou } from './koina.mjs';

const V = 1, KRATA = 2;   // το τωρινό και το προηγούμενο
const sha = b => createHash('sha256').update(b).digest('hex');

/** Από τι εξαρτάται το αποτέλεσμα, σε ένα sha256. */
export function kleidiEmploutismou(fakelos, rk, ra) {
  const ry = rythmiseis(rk), h = createHash('sha256').update(JSON.stringify([V, ry.python, ra ?? null]));
  const vale = (onoma, f) => h.update(`${onoma}\0${sha(readFileSync(f))}\0`);
  vale('ifc', ry.ifc);
  for (const a of arxeiaMontelou(fakelos)) vale(a, join(fakelos, a));
  if (existsSync(ry.pagonis_bim) && statSync(ry.pagonis_bim).isDirectory()) {
    for (const a of readdirSync(ry.pagonis_bim, { recursive: true }).map(String).filter(a => a.endsWith('.py')).sort()) vale(a, join(ry.pagonis_bim, a));
  }
  return h.digest('hex').slice(0, 32);
}

/** Όπως το emploutiseOla, με μνήμη στον φάκελο `mnimi`. Πρόβλημα της μνήμης δεν σταματά τίποτα: ο εμπλουτισμός γίνεται κανονικά. */
export function emploutiseMeMnimi(fakelos, rk, ra, prosorinos, mnimi, { ftiaxe = emploutiseOla } = {}) {
  const kane = () => ftiaxe(fakelos, rk, ra, prosorinos);
  if (rk == null) return kane();
  let d;
  try { d = join(mnimi, kleidiEmploutismou(fakelos, rk, ra)); } catch { return kane(); }   // το λάθος ρύθμισης το εξηγεί ο ίδιος ο εμπλουτισμός
  try {
    const { onomata, minymata } = JSON.parse(readFileSync(join(d, 'mnimi.json'), 'utf8'));
    const stadia = onomata.map(onoma => ({ onoma, fakelos: join(d, onoma) }));
    if (stadia.every(s => existsSync(s.fakelos))) {
      return { stadia: [...stadia, { onoma: 'arxiko', fakelos }], minymata: minymata.map(m => `${m} · από τη μνήμη, ίδια αρχεία και ίδιο IFC`) };
    }
  } catch { /* δεν υπάρχει ή είναι μισή: ξαναγίνεται */ }
  const r = kane(), plires = r.stadia[0].onoma === (ra == null ? 'glb-klasi' : 'glb-arthroseis');
  if (!plires) return r;
  const neo = `${d}.${process.pid}`;
  try {
    const onomata = r.stadia.filter(s => s.onoma !== 'arxiko').map(s => s.onoma);
    mkdirSync(neo, { recursive: true });
    for (const s of r.stadia) if (s.onoma !== 'arxiko') cpSync(s.fakelos, join(neo, s.onoma), { recursive: true });
    writeFileSync(join(neo, 'mnimi.json'), JSON.stringify({ onomata, minymata: r.minymata }), 'utf8');
    rmSync(d, { recursive: true, force: true });
    renameSync(neo, d);
    const palia = readdirSync(mnimi).map(a => join(mnimi, a)).filter(a => a !== d).map(a => [a, statSync(a).mtimeMs]).sort((a, b) => b[1] - a[1]);
    for (const [a] of palia.slice(KRATA - 1)) rmSync(a, { recursive: true, force: true });
  } catch (e) {
    rmSync(neo, { recursive: true, force: true });
    r.minymata.push(`⚠ ο εμπλουτισμός δεν κρατήθηκε στη μνήμη (${e.message}): την επόμενη φορά θα ξαναγίνει`);
  }
  return r;
}
