// ΣΥΓΧ-ΡΟΛΟΙ-01: πότε άλλαξαν τα αρχεία τελευταία φορά, για την αναμονή ησυχίας του sygxronismos.mjs. Αρχείο που γράφτηκε σε
// υπολογιστή με λάθος ρολόι έχει ώρα στο μέλλον· με αυτήν η ησυχία δεν θα ερχόταν πριν από εκείνη την ώρα. Μετρά λοιπόν ως
// «άλλαξε τώρα»: τη στιγμή που ο γύρος είδε πρώτη φορά αυτή την ώρα. Αν ξαναγραφτεί, έχει άλλη ώρα και η αναμονή ξαναρχίζει.

/**
 * @param {{orio: number, tora?: () => number}} p  orio: πόσα ms στο μέλλον θεωρούνται ακόμη κανονικά· tora: το ρολόι
 * @returns {(arxeia: {arxeio: string, ms: number}[]) => {neotero: number, mellon: null | {arxeio: string, ms: number, diafora: number, alla: number}}}
 *   neotero: ώρα της τελευταίας αλλαγής· mellon: το αρχείο που είναι πιο μακριά στο μέλλον, η διαφορά του και πόσα ακόμη είναι
 */
export function oraAllagis({ orio, tora = Date.now }) {
  const protiFora = new Map();   // αρχείο και ώρα του → πότε το είδαμε
  return arxeia => {
    const t = tora(), mellontika = arxeia.filter(a => a.ms - t > orio || protiFora.has(kleidiAllagis(a)));
    for (const a of mellontika) if (!protiFora.has(kleidiAllagis(a))) protiFora.set(kleidiAllagis(a), t);
    const neotero = Math.max(...arxeia.map(a => protiFora.get(kleidiAllagis(a)) ?? a.ms));
    const proto = mellontika.reduce((x, a) => (x && x.ms >= a.ms ? x : a), null);
    return { neotero, mellon: proto && { ...proto, diafora: proto.ms - t, alla: mellontika.length - 1 } };
  };
}

/** Ένα αρχείο με μία συγκεκριμένη ώρα: αλλάζει κάθε φορά που γράφεται. */
export const kleidiAllagis = ({ arxeio, ms }) => `${arxeio}:${ms}`;

/** Διαφορά σε ms → «3 ώρες και 5 λεπτά». */
export function keimenoDiaforas(ms) {
  const lepta = Math.round(ms / 60_000), o = Math.floor(lepta / 60), l = lepta % 60;
  return [o && `${o} ${o === 1 ? 'ώρα' : 'ώρες'}`, (l || !o) && `${l} ${l === 1 ? 'λεπτό' : 'λεπτά'}`].filter(Boolean).join(' και ');
}
