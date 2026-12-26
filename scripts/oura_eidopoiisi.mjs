// ΟΥΡΑ-01 (ADR-0016): εγκεκριμένο εισιτήριο που μένει ώρα χωρίς ανάθεση ⇒ ΜΙΑ ερώτηση στον Claude-συντονιστή.
// Πηγαίνει από τον δρόμο των ερωτήσεων (ΕΡΩΤ-01), όχι στο Telegram: η ανάθεση είναι δουλειά του συντονιστή, και η ετικέτα
// `erotisi-loridas` τον ξυπνά ήδη (ΓΕΓ-01). Κάθε εισιτήριο αναφέρεται μία φορά για όσο μένει ελεύθερο, και όσο μένει
// ανοιχτή μια τέτοια ερώτηση δεν ανοίγει δεύτερη.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { simansiErotisis } from './erotiseis_loridon.mjs';
import { arithmos, kelia, xorisAnathesi } from './mitroo_ergasion.mjs';

/** Τόση ώρα συνεχόμενα χωρίς ανάθεση ⇒ ειδοποίηση. */
export const ORIO_XORIS_ANATHESI_MS = 60 * 60_000;
/** Πόσα γράφονται ονομαστικά· τα υπόλοιπα φαίνονται στο μητρώο εργασιών. */
export const PLITHOS_STO_MINYMA = 20;
export const SIMANSI_OURAS = '<!-- oura-xoris-anathesi -->';

const kleidi = i => `${i.repo}#${i.number}`;

/** Καθαρή συνάρτηση: μνήμη { [repo#n]: { apo, eipothike } } και τα ελεύθερα εισιτήρια → η νέα μνήμη και όσα πρέπει να ειπωθούν τώρα.
 *  Όποιο ανατέθηκε ή έκλεισε φεύγει από τη μνήμη: αν ξαναμείνει ελεύθερο, μετρά από την αρχή. */
export function krineOura(mnimi, eleythera, tora = Date.now(), orio = ORIO_XORIS_ANATHESI_MS) {
  const nea = {};
  for (const i of eleythera) {
    const p = mnimi?.[kleidi(i)];
    const apo = Number.isFinite(p?.apo) && p.apo <= tora ? p.apo : tora;   // ρολόι που γύρισε πίσω: μετρά από τώρα
    nea[kleidi(i)] = { apo, eipothike: p?.eipothike === true };
  }
  return { nea, naEipothoun: eleythera.filter(i => { const m = nea[kleidi(i)]; return !m.eipothike && tora - m.apo >= orio; }) };
}

/** Τίτλος και κείμενο της ερώτησης· μόνο αριθμοί και τίτλοι εισιτηρίων. Λωρίδα Β: το εργαλείο ζει στο repository της. */
export function ftiaxeErotisi(eisitiria) {
  const n = eisitiria.length;
  const lista = eisitiria.slice(0, PLITHOS_STO_MINYMA).map(i => `- ${arithmos(i.repo, i.number)} ${kelia(i.title)}`);
  if (n > lista.length) lista.push(`- και άλλα ${n - lista.length} (δες το εισιτήριο «ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ»)`);
  return {
    titlos: `Εγκεκριμένα χωρίς ανάθεση πάνω από μία ώρα: ${n}`,
    soma: [simansiErotisis('Β'), SIMANSI_OURAS, 'Τα παρακάτω εγκεκριμένα εισιτήρια δεν τα έχει κανείς εδώ και πάνω από μία ώρα (ΟΥΡΑ-01). Σε ποια λωρίδα ή συνεδρία πάει το καθένα; '
      + 'Η ανάθεση γράφεται στο ίδιο το εισιτήριο.', '', ...lista].join('\n'),
  };
}

/** Μνήμη σε αρχείο, ώστε η ώρα να μη μηδενίζεται σε κάθε επανεκκίνηση του bot. Χαλασμένο αρχείο = κενή μνήμη (μετρά από την αρχή). */
export const mnimiOurasSeArxeio = arxeio => ({
  diavase() { try { return JSON.parse(readFileSync(arxeio, 'utf8')) || {}; } catch { return {}; } },
  grapse(x) { mkdirSync(dirname(arxeio), { recursive: true }); writeFileSync(`${arxeio}.tmp`, JSON.stringify(x)); renameSync(`${arxeio}.tmp`, arxeio); },
});

/** d = { gh: πελάτης ghErotiseis, mnimi: { diavase, grapse }, log, tora }. Επιστρέφει τον αριθμό της νέας ερώτησης ή null. */
export async function elegxeOura(dedomena, { gh, mnimi, log = () => {}, tora = Date.now() }) {
  const { nea, naEipothoun } = krineOura(mnimi.diavase(), xorisAnathesi(dedomena, tora), tora);
  mnimi.grapse(nea);
  if (!naEipothoun.length) return null;
  if ((await gh.anoixtes()).some(i => String(i.body || '').includes(SIMANSI_OURAS))) return null;   // περιμένει ήδη απάντηση
  const { titlos, soma } = ftiaxeErotisi(naEipothoun);
  const n = (await gh.neo(titlos, soma)).number;
  for (const i of naEipothoun) nea[kleidi(i)].eipothike = true;
  mnimi.grapse(nea);
  log(`ουρά: ${naEipothoun.length} εγκεκριμένα χωρίς ανάθεση, ερώτηση #${n} στον συντονιστή`);
  return n;
}
