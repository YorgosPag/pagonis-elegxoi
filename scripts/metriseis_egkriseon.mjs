// ΠΥΛΗ-08 (εισιτήριο 918): μέτρηση ανά έγκριση, ώστε να φαίνεται αν ο έλεγχος με το τρέχον main κερδίζει ή χάνει χρόνο:
// πάτημα → κατάληξη, γύροι ενημέρωσης, πόσα ΔΕΚΤΟ χάθηκαν. Μία σύνοψη στο Telegram μετά τις πρώτες ORIO_SYNOPSIS εγκρίσεις.
// Η μέτρηση δεν πετά ποτέ προς τα έξω: αποτυχία της δεν αγγίζει έγκριση ή merge.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const ORIO_SYNOPSIS = 20;
/** Τόσες εγγραφές μένουν στο αρχείο (οι πιο πρόσφατες). */
export const MEGISTES = 500;
const KENO = { eggrafes: [], synopsi: false };

/** Αρχείο στο %LOCALAPPDATA%\Pagonis. Λείπει ή είναι χαλασμένο = ξεκινά από την αρχή· δεν διαβάζεται = σφάλμα. */
export function metriseisSeArxeio(arxeio) {
  return {
    diavase() {
      let keimeno;
      try { keimeno = readFileSync(arxeio, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return { ...KENO }; throw e; }
      try { const x = JSON.parse(keimeno); return Array.isArray(x?.eggrafes) ? x : { ...KENO }; } catch { return { ...KENO }; }
    },
    grapse(x) { mkdirSync(dirname(arxeio), { recursive: true }); writeFileSync(`${arxeio}.tmp`, JSON.stringify(x)); renameSync(`${arxeio}.tmp`, arxeio); },
  };
}

const lepta = ms => `${(ms / 60_000).toFixed(1).replace('.', ',')}′`;
const mesaio = xs => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Το κείμενο της σύνοψης από τις εγγραφές { telos, ms, gyroi, xathikeDekto }. */
export function synopsiMetriseon(eggrafes) {
  const mpikan = eggrafes.filter(x => x.telos === 'mpike');
  const xronoi = mpikan.map(x => x.ms);
  const gyroi = eggrafes.map(x => x.gyroi);
  return [
    `📊 Έλεγχος με το τρέχον main: οι πρώτες ${eggrafes.length} εγκρίσεις`,
    `• Μπήκαν: ${mpikan.length}· δεν μπήκαν: ${eggrafes.length - mpikan.length}`,
    xronoi.length ? `• Από το πάτημα ως το merge: διάμεσος ${lepta(mesaio(xronoi))}, μέγιστο ${lepta(Math.max(...xronoi))}` : null,
    `• Γύροι ενημέρωσης: ${gyroi.reduce((a, b) => a + b, 0)} συνολικά, έως ${Math.max(...gyroi)} σε ένα PR· χωρίς κανέναν: ${gyroi.filter(g => !g).length}`,
    `• ΔΕΚΤΟ που χάθηκαν: ${eggrafes.filter(x => x.xathikeDekto).length}`,
  ].filter(Boolean).join('\n');
}

/** Γράφει μία έγκριση που κατέληξε· στις ORIO_SYNOPSIS στέλνει μία φορά τη σύνοψη. Χωρίς μνήμη δεν κάνει τίποτα. */
export async function metriseEgkrisi({ mnimi, steile, log }, eggrafi) {
  if (!mnimi) return;
  try {
    const x = mnimi.diavase();
    const eggrafes = [...x.eggrafes, eggrafi].slice(-MEGISTES);
    mnimi.grapse({ ...x, eggrafes });
    if (x.synopsi || eggrafes.length < ORIO_SYNOPSIS) return;
    await steile(synopsiMetriseon(eggrafes));
    mnimi.grapse({ eggrafes, synopsi: true });   // μετά την αποστολή: αν το Telegram αποτύχει, ξαναδοκιμάζει στην επόμενη
  } catch (e) { log(`✗ μέτρηση έγκρισης: ${e.message}`); }
}
