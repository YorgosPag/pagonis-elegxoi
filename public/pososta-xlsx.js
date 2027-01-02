// Εξαγωγή του πίνακα ποσοστών σε .xlsx (ISO/IEC 29500, Office Open XML), τρία φύλλα: «Ποσοστά», «Κοινόχρηστα», «Στοιχεία».
// Μόνο τιμές, κανένας τύπος: το υπολογιστικό φύλλο δεν γίνεται δεύτερο σημείο υπολογισμού (ADR-0035). Οι στήλες είναι οι ίδιες
// με της οθόνης (pososta.js). Το αρχείο το γράφει το κοινό xlsx.js. Φορτώνεται μόνο στο πάτημα.
import { FRASI_EPIFANEION, KATASTASEIS_EPIFANEION } from './pososta-koina.js';
import { STILES_KOINOCHRISTON, STILES_PARAMETRON, TITLOS_EPIFANEION, seiresEpifaneion, stilesEpifaneion } from './pososta.js';
import { SIMANSI } from './xiliosta-koina.js';
import { MIME_XLSX, grapseXlsx, keimeno as t } from './xlsx.js';

export { MIME_XLSX };
const E = { entono: true };
const kelia = (stiles, x, alla = {}) => stiles.map(s => { const v = s.timi(x); return v === null || v === undefined || v === '' ? null : s.arithmos ? { a: String(v), ...alla } : t(v, alla); });
const epikefalida = stiles => stiles.map(s => t(s.onoma, { ...E }));

/** Τα τρία φύλλα ως δεδομένα: [{ onoma, grammes, plati, pagomenes }]. */
export function fyllaEpifaneion(p, meta) {
  const s = stilesEpifaneion(p), kat = KATASTASEIS_EPIFANEION[p.katastasi].etiketa, arxi = titlos => [[t(SIMANSI, E)], [t(`${titlos} · ${p.ergo}`, E)], [t(`${FRASI_EPIFANEION} Κατάσταση: ${kat}`)]];
  const kyrio = seiresEpifaneion(p).map(x => (x.eidos === 'grammi' ? kelia(s, x.x) : x.x ? kelia(s, x.x, E).map((k, n) => (n === 0 ? t(x.titlos, E) : s[n].arithmos ? k : null)) : [t(x.titlos, E)]));
  return [
    { onoma: 'Ποσοστά', pagomenes: 4, plati: [22, 16, 14, 16, 16, 16, 16, 16, 16, 60], grammes: [...arxi(TITLOS_EPIFANEION), epikefalida(s), ...kyrio] },
    { onoma: 'Κοινόχρηστα', pagomenes: 4, plati: [36, 10, 14, 16, 28, 60], grammes: [...arxi('Κοινόχρηστα που μοιράστηκαν'), epikefalida(STILES_KOINOCHRISTON), ...p.koinochrista.map(k => kelia(STILES_KOINOCHRISTON, k))] },
    { onoma: 'Στοιχεία', pagomenes: 3, plati: [60, 40, 40, 70], grammes: [
      ...arxi('Στοιχεία'), [t('Έκδοση'), t(meta.ekdosi)], [t('Ανέβηκε'), t(meta.anevike)], [t('Μέθοδος'), t(`${p.methodos.id} ${p.methodos.ekdosi}`)], [t('Επιφάνεια ιδιοκτησίας'), t(p.vasi.perigrafi)], [],
      [t('Πηγές', E), t('Αρχείο', E), t('sha256', E)], ...p.piges.map(x => [t(x.rolos), t(x.arxeio), t(x.sha256)]), [],
      epikefalida(STILES_PARAMETRON), ...p.parametroi.map(x => kelia(STILES_PARAMETRON, x)), [],
      [t(`Παραδοχές (${p.paradoxes.length})`, E)], ...p.paradoxes.map(x => [t(x, { anadiplosi: true })]), [t(`Τι λείπει (${p.leipei.length})`, E)], ...p.leipei.map(x => [t(x.antikeimeno), t(x.keimeno), t(x.diorthosi)]),
    ] },
  ];
}

/** Το αρχείο .xlsx (Uint8Array). Ίδια δεδομένα → ίδια bytes. */
export const xlsxEpifaneion = (p, meta) => grapseXlsx(fyllaEpifaneion(p, meta));
