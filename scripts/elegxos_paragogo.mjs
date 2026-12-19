// ΑΝΕΒ-02: τα public/index.html και public/meleti.html είναι ΠΑΡΑΓΟΜΕΝΑ (viewer.mjs / meleti.mjs από το _CLAUDE).
// PR που τα αλλάζει αποτυγχάνει, εκτός αν έχει την ετικέτα «paragogi» (commit που είναι ακριβώς η έξοδος του viewer / meleti).
//   node scripts/elegxos_paragogo.mjs <αρχείο με αλλαγμένα αρχεία, ένα ανά γραμμή> "<ετικέτες χωρισμένες με κόμμα>"
import { readFileSync } from 'node:fs';

export const PARAGOMENA = ['public/index.html', 'public/meleti.html'];

/** Επιστρέφει τα παραγόμενα που άλλαξαν χωρίς ετικέτα «paragogi» (κενή λίστα = εντάξει). */
export function paragomenaXorisAdeia(allagmena, etiketes) {
  if (etiketes.includes('paragogi')) return [];
  return allagmena.filter(f => PARAGOMENA.includes(f.trim().replaceAll('\\', '/')));
}

if (import.meta.url === `file://${process.argv[1].replaceAll('\\', '/')}` || process.argv[1]?.endsWith('elegxos_paragogo.mjs')) {
  const [arxeio, etiketes = ''] = process.argv.slice(2);
  const allagmena = readFileSync(arxeio, 'utf8').split('\n').filter(Boolean);
  const l = paragomenaXorisAdeia(allagmena, etiketes.split(',').map(s => s.trim()));
  if (l.length) {
    console.error(`::error::παραγόμενο αρχείο: ${l.join(', ')}. Η αλλαγή πάει στην πηγή (_CLAUDE) με μπάλωμα προς τον Claude (ΑΠΟ_VSCODE\\ΠΡΟΣ_CLAUDE_…). Εξαίρεση: ετικέτα «paragogi» όταν το commit είναι ακριβώς η έξοδος του viewer.mjs / meleti.mjs.`);
    process.exit(1);
  }
  console.log('✓ κανένα παραγόμενο αρχείο δεν αλλάζει με το χέρι');
}
