// ΑΝΕΒ-02: φύλακας πριν το ανέβασμα της σελίδας. Το public/v3/apaitoumena_dom.json λέει τι χρειάζεται ο viewer 3D
// μέσα στο HTML· αν το παραγόμενο index.html δεν τα έχει όλα, ο viewer σταματά δυνατά (και δεν γίνεται deploy).
import { readFileSync } from 'node:fs';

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
