// ΙΔΙΟΤ-ΔΙΚΤ-01 (ADR-0031): ιδιότητες των στοιχείων που έρχονται με συνοδό πακέτο (δίκτυα, εκσκαφές, έδαφος).
// Το πακέτο κουβαλά τις ιδιότητές του μέσα στα features του GLB: `idiotites: {perigrafi, psets, qtos}`, όπως το στοιχείο των
// δεδομένων ορόφου. Ό,τι φάνηκε στο 3D έχει ήδη κατέβει, άρα η κάρτα δεν ζητά τίποτε άλλο από το δίκτυο.
// Το idiotites_dedomena.js ρωτά εδώ πριν ψάξει τους ορόφους. Ποια πακέτα έχουν φορτωθεί: mitroo_paketon.js.
// Χωρίς DOM. Κ-099: μόνο ό,τι γράφει το IFC.
import { gidLista } from './logiki.js';
import { stoixeioPaketou } from './mitroo_paketon.js';
import { morfiTimis, pinakasIdiotiton } from './idiotites_ifc.js';
import { ONOMATA_IDIOTITON } from './onomata_ifc.js';
import { OMADES_DIKTYON, monadaDiktyou } from './onomata_diktyon.js';

/** Κατάσταση και έγκριση, πάντα ορατές: πρώτες στα «Βασικά», με αυτή τη σειρά. */
const PROTA = Object.freeze([['Katastasi', 'Κατάσταση'], ['Egkrisi', 'Έγκριση']]);
const MONADES_QTO = Object.freeze({ m: 'μ.', 'm²': 'μ²', 'm³': 'μ³' });
const ARITHMOS = /^-?\d+(\.\d+)?$/;

/** Τιμή με μονάδα: έως 3 δεκαδικά, κάτω από το 0,1 τρία σημαντικά ψηφία, ώστε μικρή τιμή να μη φαίνεται 0. Κείμενο που δεν είναι αριθμός μένει όπως είναι. */
export function morfiMeMonada(v, monada = '', syntelestis = 1) {
  const n = typeof v === 'number' ? v : monada && typeof v === 'string' && ARITHMOS.test(v.trim()) ? Number(v) : null;
  if (n === null || !Number.isFinite(n)) return morfiTimis(v);
  const x = n * syntelestis, r = Number(Math.abs(x) < 0.1 ? x.toPrecision(3) : x.toFixed(3)) + 0;   // + 0: το −0 γίνεται 0
  return r.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 }).replace('.', ',').replace('-', '−') + (monada ? `${monada === '°' ? '' : '\u00a0'}${monada}` : '');
}

function keimeno(omada, g) {
  if (Object.hasOwn(OMADES_DIKTYON, omada.onoma)) return morfiMeMonada(g.timi, ...monadaDiktyou(g.onoma));
  if (omada.eidos !== 'qto') return g.keimeno;
  const m = ONOMATA_IDIOTITON[g.onoma]?.[1] ?? '';
  return morfiMeMonada(g.timi, MONADES_QTO[m] ?? m);
}

/**
 * Ο πίνακας ιδιοτήτων ενός feature πακέτου, στη μορφή του pinakasIdiotiton. Όλες οι ομάδες ανοιχτές, γιατί είναι λίγες.
 * Οι ποσότητες (Qto) έχουν εδώ τη μονάδα στην τιμή, γι' αυτό eidos 'posotites': το onomataPinaka δεν την ξαναγράφει.
 */
export function pinakasPaketou(f) {
  const i = f?.idiotites ?? {};
  const omades = pinakasIdiotiton({ klasi: gidLista(f?.ifc)[0], onoma: f?.n, typos: gidLista(f?.typos)[0], psets: i.psets, qtos: i.qtos });
  const vasika = omades.find(o => o.eidos === 'vasika') ?? { onoma: 'Βασικά', eidos: 'vasika', grammes: [] };
  if (i.perigrafi) vasika.grammes.push({ kleidi: 'perigrafi', onoma: 'Περιγραφή', timi: i.perigrafi, keimeno: morfiTimis(i.perigrafi) });
  const prota = [];
  const alles = omades.filter(o => o !== vasika).map(o => ({
    ...o, eidos: o.eidos === 'qto' ? 'posotites' : o.eidos, anoixti: true,
    grammes: o.grammes.filter(g => {
      const p = Object.hasOwn(OMADES_DIKTYON, o.onoma) ? PROTA.findIndex(([k]) => k === g.onoma) : -1;
      if (p < 0) return true;
      prota.push({ ...g, onoma: PROTA[p][1], seira: p });
      return false;
    }).map(g => ({ ...g, keimeno: keimeno(o, g) })),
  }));
  prota.sort((a, b) => a.seira - b.seira);
  return [{ ...vasika, anoixti: true, grammes: [...prota.map(({ seira, ...g }) => g), ...vasika.grammes] }, ...alles].filter(o => o.grammes.length);
}

/** Η απάντηση της κάρτας για στοιχείο συνοδού πακέτου → {ok, paketo, orofos, gid, omades}, ή null όταν δεν είναι τέτοιο. */
export function kartaPaketou(gid) {
  const x = stoixeioPaketou(gid);
  if (!x) return null;
  const omades = pinakasPaketou(x.stoixeio);
  return omades.length ? { ok: true, paketo: x.paketo, orofos: x.paketo, gid, omades } : { ok: false, minyma: 'το στοιχείο δεν έχει ιδιότητες IFC' };
}
