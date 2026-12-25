// ADR-0005: το μητρώο πηγών της σελίδας (public/v3/piges_kanonon.js) ΠΑΡΑΓΕΤΑΙ από το μητρώο πηγών του pagonis-bim
// (mitroo/piges/*.json), μία πηγή αλήθειας. Κρατά μόνο την επίσημη ταυτότητα κάθε πηγής: τίτλο, φορέα, έκδοση, ΦΕΚ,
// δημόσιο url (https) και τις συντομογραφίες με τις οποίες την αναφέρουν οι κανόνες· κανένα τοπικό αντίγραφο, καμία
// διαδρομή φακέλου. Κάθε εγγραφή κρατά το sha256 του αρχείου του bim από το οποίο βγήκε.
// Χρήση: node scripts/piges_kanonon.mjs [φάκελος pagonis-bim] [--elegxos]
//   χωρίς --elegxos: γράφει το public/v3/piges_kanonon.js· με --elegxos: αποτυγχάνει αν το αρχείο δεν είναι η έξοδος.
// Φάκελος bim: όρισμα, αλλιώς μεταβλητή PAGONIS_BIM, αλλιώς ο αδελφός φάκελος ../pagonis-bim του repo.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RIZA = join(dirname(fileURLToPath(import.meta.url)), '..');
export const EXODOS = join(RIZA, 'public', 'v3', 'piges_kanonon.js');
export const sha256 = k => createHash('sha256').update(k, 'utf8').digest('hex');

/** Τεύχος ΦΕΚ με λατινικό γράμμα (όπως στο bim) → ελληνικό. */
const TEUXOS = Object.freeze({ A: 'Α', B: 'Β', G: 'Γ', D: 'Δ' });

/** Η επίσημη ταυτότητα μιας πηγής του bim (ένα JSON του mitroo/piges), χωρίς τοπικά αντίγραφα. */
export function taftotita(keimeno) {
  const j = JSON.parse(keimeno);
  if (!j.kwdikos || !j.titlos) throw new Error('πηγή χωρίς kwdikos ή titlos');
  const f = j.praxi_isxyos?.fek;
  const teuxos = f && (TEUXOS[f.teuxos] || f.teuxos);
  const url = j.keimeno?.url;
  return {
    kodikos: j.kwdikos,
    titlos: j.titlos,
    foreas: j.foreas ?? null,
    ekdosi: j.ekdosi ?? null,
    fek: f?.arithmos ? `ΦΕΚ ${teuxos}΄ ${f.arithmos}/${String(f.imerominia ?? '').slice(0, 4)}` : null,
    imerominia: f?.imerominia ?? null,
    url: typeof url === 'string' && url.startsWith('https://') ? url : null,
    syntomografies: Array.isArray(j.syntomografies) ? j.syntomografies.filter(s => typeof s === 'string' && s.trim()) : [],
    sha256_pigis: sha256(keimeno.replace(/\r\n/g, '\n')),   // ίδιο σε checkout με CRLF (Windows) και LF
  };
}

/** Το κείμενο του public/v3/piges_kanonon.js από τα JSON του bim ([{onoma, keimeno}]), σταθερή σειρά κατά κωδικό. */
export function paragogi(arxeia) {
  const piges = arxeia.map(a => taftotita(a.keimeno)).sort((a, b) => a.kodikos.localeCompare(b.kodikos));
  return `// ΠΑΡΑΓΟΜΕΝΟ από scripts/piges_kanonon.mjs (πηγή: pagonis-bim mitroo/piges): μην το αλλάζεις με το χέρι.
// Επίσημη ταυτότητα κάθε πηγής των κανόνων (ADR-0005)· το sha256_pigis είναι του αρχείου του bim.
export const PIGES_KANONON = Object.freeze(${JSON.stringify(piges, null, 2)}.map(p => Object.freeze({ ...p, syntomografies: Object.freeze(p.syntomografies) })));
`;
}

/** Τα JSON του mitroo/piges ενός φακέλου bim. */
export function diavasePiges(bim) {
  const f = join(bim, 'mitroo', 'piges');
  if (!existsSync(f)) throw new Error(`δεν βρέθηκε ο φάκελος ${f}`);
  return readdirSync(f).filter(o => o.endsWith('.json')).sort().map(onoma => ({ onoma, keimeno: readFileSync(join(f, onoma), 'utf8') }));
}

function main(argv) {
  const elegxos = argv.includes('--elegxos');
  const bim = resolve(argv.find(a => !a.startsWith('--')) || process.env.PAGONIS_BIM || join(RIZA, '..', 'pagonis-bim'));
  const keimeno = paragogi(diavasePiges(bim));
  if (elegxos) {
    const twra = existsSync(EXODOS) ? readFileSync(EXODOS, 'utf8') : '';
    if (twra !== keimeno) { console.error('Το public/v3/piges_kanonon.js δεν είναι η έξοδος του μητρώου του bim· τρέξε node scripts/piges_kanonon.mjs'); process.exit(1); }
    console.log('Το public/v3/piges_kanonon.js συμφωνεί με το μητρώο του bim.');
    return;
  }
  writeFileSync(EXODOS, keimeno);
  console.log(`Γράφτηκε το public/v3/piges_kanonon.js (sha256 ${sha256(keimeno).slice(0, 12)}).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
