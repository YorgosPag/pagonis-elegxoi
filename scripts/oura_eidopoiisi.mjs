// ΟΥΡΑ-01 (ADR-0016): εγκεκριμένο εισιτήριο που μένει ώρα χωρίς ανάθεση ⇒ ΜΙΑ ερώτηση στον Claude-συντονιστή.
// Πηγαίνει από τον δρόμο των ερωτήσεων (ΕΡΩΤ-01), όχι στο Telegram: η ανάθεση είναι δουλειά του συντονιστή, και η ετικέτα
// `erotisi-loridas` τον ξυπνά ήδη (ΓΕΓ-01). Εισιτήριο που αναφέρθηκε και έμεινε ελεύθερο
// ξαναναφέρεται μετά από ένα 24ωρο, και όσο μένει ανοιχτή μια τέτοια ερώτηση δεν ανοίγει δεύτερη.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { simansiErotisis } from './erotiseis_loridon.mjs';
import { arithmos, kelia, xorisAnathesi } from './mitroo_ergasion.mjs';

/** Τόση ώρα συνεχόμενα χωρίς ανάθεση ⇒ ειδοποίηση. */
export const ORIO_XORIS_ANATHESI_MS = 60 * 60_000;
/** Τόση ώρα μετά την τελευταία αναφορά, αν μένει ακόμη ελεύθερο ⇒ ξανά. Χωρίς πηγή, επιλογή του συντονιστή. */
export const XANA_META_MS = 24 * 60 * 60_000;
/** Πόσα γράφονται ονομαστικά· τα υπόλοιπα πάνε στην επόμενη ερώτηση. */
export const PLITHOS_STO_MINYMA = 20;
export const SIMANSI_OURAS = '<!-- oura-xoris-anathesi -->';

const kleidi = i => `${i.repo}#${i.number}`;

/** Καθαρή συνάρτηση: μνήμη { [repo#n]: { apo, eipothike } } (ώρες σε ms· eipothike: τελευταία αναφορά ή null) και
 *  τα ελεύθερα εισιτήρια → η νέα μνήμη και όσα πρέπει να ειπωθούν τώρα: πρώτα όσα δεν ειπώθηκαν ποτέ, μετά τα πιο παλιά.
 *  Όποιο ανατέθηκε ή έκλεισε φεύγει από τη μνήμη: αν ξαναμείνει ελεύθερο, μετρά από την αρχή. */
export function krineOura(mnimi, eleythera, tora = Date.now(), { orio = ORIO_XORIS_ANATHESI_MS, xana = XANA_META_MS } = {}) {
  const nea = {};
  for (const i of eleythera) {
    const p = mnimi?.[kleidi(i)];
    const apo = Number.isFinite(p?.apo) && p.apo <= tora ? p.apo : tora;   // ρολόι που γύρισε πίσω: μετρά από τώρα
    nea[kleidi(i)] = { apo, eipothike: p?.eipothike ? Math.min(Number(p.eipothike), tora) : null };
  }
  const m = i => nea[kleidi(i)];
  return { nea, naEipothoun: eleythera.filter(i => (m(i).eipothike ? tora - m(i).eipothike >= xana : tora - m(i).apo >= orio))
    .sort((a, b) => (m(a).eipothike ?? 0) - (m(b).eipothike ?? 0)) };
}

/** Τίτλος, κείμενο της ερώτησης και όσα γράφτηκαν ονομαστικά (grammena)· μόνο αριθμοί και τίτλοι εισιτηρίων. Λωρίδα Β: το εργαλείο ζει στο repository της. */
export function ftiaxeErotisi(eisitiria) {
  const n = eisitiria.length;
  const grammena = eisitiria.slice(0, PLITHOS_STO_MINYMA);
  const lista = grammena.map(i => `- ${arithmos(i.repo, i.number)} ${kelia(i.title)}`);
  if (n > lista.length) lista.push(`- και άλλα ${n - lista.length} (θα γραφτούν στην επόμενη ερώτηση, μόλις κλείσει αυτή)`);
  return {
    grammena,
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
  const { titlos, soma, grammena } = ftiaxeErotisi(naEipothoun);
  const n = (await gh.neo(titlos, soma)).number;
  for (const i of grammena) nea[kleidi(i)].eipothike = tora;
  mnimi.grapse(nea);
  log(`ουρά: ${naEipothoun.length} εγκεκριμένα χωρίς ανάθεση, ερώτηση #${n} στον συντονιστή`);
  return n;
}
