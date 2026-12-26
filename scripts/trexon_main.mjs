// ΠΥΛΗ-08 (εισιτήριο 918): κάθε PR ελέγχεται πάνω στο ΤΡΕΧΟΝ main πριν μπει. Το merge queue του GitHub υπάρχει μόνο για
// repositories οργανισμών, άρα τη δουλειά την κάνει το bot: μετά το «Εγκρίνω», αν ο κλάδος είναι πίσω, update-branch, νέοι
// έλεγχοι, και μετά merge — ένα PR τη φορά, με τη σειρά των εγκρίσεων (όπως merge queue, bors, Mergify, Kodiak).
// Το ΔΕΚΤΟ και η έγκριση περνούν στο νέο sha ΜΟΝΟ αν το νέο commit είναι καθαρό merge του main και η διαφορά του PR
// έμεινε ίδια byte προς byte. Κάθε άλλο νέο commit τα ακυρώνει, όπως πάντα.
// Εδώ οι κλήσεις gh και η κρίση· τις ενέργειες τις κάνει το egkriseis_telegram.mjs (miaAnamoni).
import { ERGASIA_TELEGRAM } from './egkriseis_koina.mjs';

/** Τόσο κρατά τη σειρά ένα PR που ελέγχεται με το τρέχον main· μετά περνά το επόμενο (κολλημένοι έλεγχοι δεν τα σταματούν όλα). */
export const ORIO_SEIRAS_MS = 60 * 60_000;
/** Τόσες φορές ενημερώνεται ένα PR για μία έγκριση· αν το main προχωρά πιο γρήγορα από τους ελέγχους, σταματά με μήνυμα. */
export const ORIO_GYRON = 3;
/** Τόσα διαδοχικά merge του main ελέγχονται, το ένα μετά το άλλο, από τη νέα έκδοση πίσω ως την εγκεκριμένη. */
export const ORIO_KRIKON = 5;
/** Ο διακόπτης: `"elegxos_trexon_main": false` στο egkriseis_telegram.json ⇒ άμεσο merge, όπως πριν από την ΠΥΛΗ-08. */
export const trexonApoRythmiseis = rythmiseis => rythmiseis?.elegxos_trexon_main !== false;
const SHA40 = /^[0-9a-f]{40}$/;
const sha7 = s => String(s).slice(0, 7);

/** Οι κλήσεις που χρειάζονται, για ένα repository. trexe(args) → stdout ή σφάλμα. */
export function ghTrexon(repo, trexe) {
  const api = (...args) => trexe(['api', ...args]);
  const meta = (vasi, sha) => JSON.parse(api('--jq', '{piso: .behind_by, mprosta: .ahead_by}',
    `repos/${repo}/compare/${encodeURIComponent(vasi)}...${sha}`));
  return {
    vasi: n => api('--jq', '.base.ref', `repos/${repo}/pulls/${Number(n)}`).trim(),
    /** Πόσα commit της βάσης λείπουν από το sha. */
    piso(vasi, sha) {
      const { piso } = meta(vasi, sha);
      if (!Number.isInteger(piso)) throw new Error('άγνωστο αν ο κλάδος είναι πίσω από το main');
      return piso;
    },
    /** Είναι το sha ήδη μέσα στη βάση; */
    mesaSti: (vasi, sha) => meta(vasi, sha).mprosta === 0,
    goneis: sha => JSON.parse(api('--jq', '[.parents[].sha]', `repos/${repo}/commits/${sha}`)),
    /** Η διαφορά όπως τη δείχνει το PR (από το κοινό σημείο). Πολύ μεγάλη διαφορά = σφάλμα του GitHub, όχι κομμένο κείμενο. */
    diafora: (apo, eos) => api('-H', 'Accept: application/vnd.github.diff', `repos/${repo}/compare/${apo}...${eos}`),
    /** Το GitHub αρνείται μόνο του αν το head άλλαξε ή αν υπάρχουν συγκρούσεις. */
    enimerose: (n, sha) => api('-X', 'PUT', `repos/${repo}/pulls/${Number(n)}/update-branch`, '-f', `expected_head_sha=${sha}`),
  };
}

/** Είναι το neo καθαρό merge της βάσης πάνω στο palio; { katharo } ή { katharo: false, giati }. Σφάλμα κλήσης = πετά. */
export function katharoMerge(gh, { vasi, palio, neo }) {
  const oxi = giati => ({ katharo: false, giati });
  const goneis = gh.goneis(neo);
  if (!Array.isArray(goneis) || goneis.length !== 2 || goneis[0] !== palio || !SHA40.test(goneis[1])) {
    return oxi(`το ${sha7(neo)} δεν είναι ένα merge πάνω στο ${sha7(palio)}`);
  }
  const main = goneis[1];
  if (!gh.mesaSti(vasi, main)) return oxi(`το ${sha7(main)} που συγχωνεύτηκε δεν ανήκει στο ${vasi}`);
  // και τα δύο από το ίδιο commit της βάσης: ό,τι έφερε το main δεν φαίνεται, ό,τι άλλο αλλάξει φαίνεται
  const prin = gh.diafora(main, palio);
  // σκέτη μετονομασία, αντιγραφή ή αλλαγή δικαιώματος δεν γράφει αναγνωριστικό περιεχομένου: δεν φαίνεται αν το main άλλαξε το αρχείο
  if (/^(similarity index 100%|old mode )/m.test(prin)) return oxi('μετονομασία ή αλλαγή δικαιώματος: δεν αποδεικνύεται ότι το αρχείο έμεινε ίδιο');
  if (!prin || prin !== gh.diafora(main, neo)) return oxi('η διαφορά του PR άλλαξε μετά τη συγχώνευση του main');
  return { katharo: true, main };
}

/** Αλυσίδα ενημερώσεων palio → … → neo: ΚΑΘΕ κρίκος πρέπει να είναι καθαρό merge της βάσης. Ένας που δεν είναι
 *  (αλλαγή με το χέρι, άλλος κλάδος) αρκεί για να μη μεταφερθεί τίποτα. */
export function kathariAlysida(gh, { vasi, palio, neo }) {
  let trexon = neo, main = null;
  for (let i = 0; i < ORIO_KRIKON; i++) {
    const proigoumeno = gh.goneis(trexon)?.[0];
    if (!SHA40.test(proigoumeno || '')) break;
    const kr = katharoMerge(gh, { vasi, palio: proigoumeno, neo: trexon });
    if (!kr.katharo) return kr;
    main ??= kr.main;
    if (proigoumeno === palio) return { katharo: true, main };
    trexon = proigoumeno;
  }
  return { katharo: false, giati: `το ${sha7(neo)} δεν βγαίνει από το ${sha7(palio)} μόνο με ενημερώσεις από το ${vasi}` };
}

const onomaElegxou = c => c?.name || c?.context || '';
export const onomataElegxon = (elegxoi = []) => [...new Set(elegxoi.map(onomaElegxou))].filter(o => o && o !== ERGASIA_TELEGRAM);
/** Έλεγχοι που είχε η εγκεκριμένη έκδοση και δεν φάνηκαν ακόμη στη νέα: ως τότε το «πράσινο» δεν μετρά. */
export const leipounElegxoi = (e, elegxoi) => {
  const yparxoun = new Set(onomataElegxon(elegxoi));
  return (e.enimerosi?.elegxoi || []).filter(o => !yparxoun.has(o));
};

/** Το άλλο PR του ίδιου repository που ελέγχεται τώρα με το τρέχον main (ή null): όσο υπάρχει, κανένα άλλο δεν ξεκινά. */
export const poioKrataSeira = (oles, e, tora) => oles.find(x => x.repo === e.repo && x.n !== e.n && x.enimerosi
  && Math.abs(tora - x.enimerosi.ora) < ORIO_SEIRAS_MS) || null;

/** Το σχόλιο που μεταφέρει το ΔΕΚΤΟ: η σήμανση στην πρώτη γραμμή, όπως τη διαβάζουν η πύλη και οι λωρίδες. */
export const sxolioMetaforas = (palio, neo, main) => `<!-- elegxos-claude apofasi=dekto sha=${neo} -->\n`
  + `ΔΕΚΤΟ από την έκδοση ${sha7(palio)}: το ${sha7(neo)} είναι καθαρό merge του main (${sha7(main)}) και η διαφορά του PR έμεινε ίδια byte προς byte (ΠΥΛΗ-08).`;
