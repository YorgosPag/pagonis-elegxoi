// Εξαγωγή του πίνακα ποσοστών σε .xlsx (ISO/IEC 29500, Office Open XML), τρία φύλλα: «Ποσοστά», «Κοινόχρηστα», «Στοιχεία».
// Μόνο τιμές, κανένας τύπος: το υπολογιστικό φύλλο δεν γίνεται δεύτερο σημείο υπολογισμού (ADR-0035). Οι στήλες είναι οι ίδιες
// με της οθόνης (pososta.js). Το zip το γράφει το zipStore που υπάρχει ήδη, χωρίς βιβλιοθήκη. Φορτώνεται μόνο στο πάτημα.
import { FRASI_EPIFANEION, KATASTASEIS_EPIFANEION } from './pososta-koina.js';
import { STILES_KOINOCHRISTON, STILES_PARAMETRON, TITLOS_EPIFANEION, seiresEpifaneion, stilesEpifaneion } from './pososta.js';
import { zipStore } from './v3/bcfzip.js';
import { xmlKatharo } from './v3/themata.js';
import { SIMANSI } from './xiliosta-koina.js';

export const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const NS = 'http://schemas.openxmlformats.org', KEF = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const xml = s => xmlKatharo(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const STYL = Object.freeze({ aplo: 0, arithmos: 1, entono: 2, arithmosEntonos: 3, anadiplosi: 4 });
const stili = n => { let s = ''; for (let i = n + 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };

/** Κελί: { a: «26.18» } αριθμός, { t: κείμενο }, ή null. Κείμενο που αρχίζει με «=» μένει κείμενο (inlineStr), δεν εκτελείται. */
function keli(k, grammi, n) {
  if (k === null) return '';
  const thesi = `${stili(n)}${grammi}`;
  return 'a' in k ? `<c r="${thesi}" s="${k.entono ? STYL.arithmosEntonos : STYL.arithmos}"><v>${k.a}</v></c>`
    : `<c r="${thesi}" t="inlineStr" s="${k.entono ? STYL.entono : k.anadiplosi ? STYL.anadiplosi : STYL.aplo}"><is><t xml:space="preserve">${xml(k.t)}</t></is></c>`;
}
/** Ένα φύλλο: γραμμές κελιών, πλάτη στηλών και πόσες γραμμές μένουν παγωμένες πάνω. */
function fyllo({ grammes, plati, pagomenes }) {
  return `${KEF}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="${pagomenes}" topLeftCell="A${pagomenes + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    + `<cols>${plati.map((w, n) => `<col min="${n + 1}" max="${n + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData>${grammes.map((g, n) => `<row r="${n + 1}">${g.map((k, m) => keli(k, n + 1, m)).join('')}</row>`).join('')}</sheetData><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
}
const t = (keimeno, alla = {}) => ({ t: String(keimeno), ...alla }), E = { entono: true };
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
export function xlsxEpifaneion(p, meta) {
  const f = fyllaEpifaneion(p, meta), enc = new TextEncoder(), CT = MIME_XLSX.slice(0, -'.sheet'.length);
  const arxeio = (onoma, keimeno) => ({ onoma, dedomena: enc.encode(keimeno) }), sxesi = (id, typos, stoxos) => `<Relationship Id="${id}" Type="${NS}/officeDocument/2006/relationships/${typos}" Target="${stoxos}"/>`;
  return zipStore([
    arxeio('[Content_Types].xml', `${KEF}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/>${f.map((_, n) => `<Override PartName="/xl/worksheets/sheet${n + 1}.xml" ContentType="${CT}.worksheet+xml"/>`).join('')}</Types>`),
    arxeio('_rels/.rels', `${KEF}<Relationships xmlns="${NS}/package/2006/relationships">${sxesi('rId1', 'officeDocument', 'xl/workbook.xml')}</Relationships>`),
    arxeio('xl/workbook.xml', `${KEF}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets>${f.map((x, n) => `<sheet name="${xml(x.onoma)}" sheetId="${n + 1}" r:id="rId${n + 1}"/>`).join('')}</sheets></workbook>`),
    arxeio('xl/_rels/workbook.xml.rels', `${KEF}<Relationships xmlns="${NS}/package/2006/relationships">${f.map((_, n) => sxesi(`rId${n + 1}`, 'worksheet', `worksheets/sheet${n + 1}.xml`)).join('')}${sxesi(`rId${f.length + 1}`, 'styles', 'styles.xml')}</Relationships>`),
    arxeio('xl/styles.xml', `${KEF}<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="2" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs></styleSheet>`),
    ...f.map((x, n) => arxeio(`xl/worksheets/sheet${n + 1}.xml`, fyllo(x))),
  ]);
}
