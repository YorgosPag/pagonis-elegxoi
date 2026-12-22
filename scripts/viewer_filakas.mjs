// ΑΝΕΒ-02: φύλακας πριν το ανέβασμα της σελίδας. Το public/v3/apaitoumena_dom.json λέει τι χρειάζεται ο viewer 3D
// μέσα στο HTML· αν το παραγόμενο index.html δεν τα έχει όλα, ο viewer σταματά δυνατά (και δεν γίνεται deploy).
import { existsSync, readFileSync, statSync } from 'node:fs';

/** Επιστρέφει τη λίστα όσων λείπουν από το html (κενή = όλα εντάξει). */
export function leipoun(html, apaitoumena) {
  return apaitoumena.filter(a => !html.includes(a));
}

export function fortose(dromos) {
  return JSON.parse(readFileSync(dromos, 'utf8')).apaitoumena;
}

/** Πετά σφάλμα με σαφές μήνυμα αν λείπει κάτι. */
export function elegxeKaiPeta(html, apaitoumena) {
  const l = leipoun(html, apaitoumena);
  if (l.length) {
    throw new Error(`η σελίδα δεν ανέβηκε: λείπει το ${l.join(', ')} από το ΕΛΕΓΧΟΙ.html. Η αλλαγή πάει στην πηγή (_CLAUDE) με μπάλωμα προς τον Claude (ΑΠΟ_VSCODE\\ΠΡΟΣ_CLAUDE_ΕΛΕΓΧΟΙ_ΜΠΑΛΩΜΑ_…).`);
  }
}

// ΑΝΕΒ-02 (Φάση 1): τα κουμπιά του viewer που ανήκουν στο repository (public/v3/koumpia_viewer.json) μπαίνουν στο
// παραγόμενο index.html όταν το ΕΛΕΓΧΟΙ.html δεν τα έχει, ώστε νέο κουμπί να μη χρειάζεται μπάλωμα στο _CLAUDE.
export function fortoseKoumpia(dromos) {
  return JSON.parse(readFileSync(dromos, 'utf8')).koumpia;
}

/** Επιστρέφει { html, mpikan }: το html με τα κουμπιά που έλειπαν, και ποια μπήκαν. */
export function symplirose(html, koumpia) {
  const mpikan = [];
  for (const { an_leipei, meta, vale } of koumpia) {
    if (html.includes(an_leipei)) continue;
    const fores = html.split(meta).length - 1;
    if (fores !== 1) throw new Error(`η σελίδα δεν ανέβηκε: το σημείο «${meta}» για το ${an_leipei} βρέθηκε ${fores} φορές αντί για 1 στο ΕΛΕΓΧΟΙ.html.`);
    html = html.replace(meta, () => meta + vale);
    mpikan.push(an_leipei);
  }
  return { html, mpikan };
}

/**
 * Η πηγή της σελίδας: ΕΛΕΓΧΟΙ.html του φακέλου του έργου, ή ένα αντίγραφο με «--pigi <αρχείο>» (δουλειά σε αντίγραφο
 * έξω από το _CLAUDE, ώστε ο watcher να μη ανεβάσει τίποτα πριν το merge). orismata = ό,τι ακολουθεί το έργο.
 */
export function diadromiPigis(orismata, fakelos, enosi, yparxei = d => existsSync(d) && statSync(d).isFile()) {
  const i = orismata.indexOf('--pigi');
  if (i < 0) return enosi(fakelos, 'ΕΛΕΓΧΟΙ.html');
  const p = orismata[i + 1];
  if (!p || p.startsWith('--')) throw new Error('το --pigi θέλει διαδρομή αρχείου');
  // ποτέ σιωπηλή επιστροφή στην προεπιλογή: λάθος διαδρομή = σφάλμα, ώστε να μη βγει σελίδα από άλλη πηγή
  if (!/\.html$/i.test(p)) throw new Error(`το --pigi θέλει αρχείο .html: ${p}`);
  if (!yparxei(p)) throw new Error(`το --pigi δείχνει αρχείο που δεν υπάρχει: ${p}`);
  return p;
}
