// Το φανταστικό παράδειγμα του πίνακα ποσοστών: δύο κτίρια Χ και Υ, έξι ακίνητα, επινοημένοι αριθμοί. Οι σωστές απαντήσεις
// (ANAMENOMENA) βγήκαν με το χέρι από τον τύπο του ADR-0035, δεν βγήκαν από τον κώδικα που ελέγχουν.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { xoroiIfc } from '../ifc_xoroi.mjs';
import { FANTASTIKA } from './xiliosta_fantastika.mjs';

const sha = s => createHash('sha256').update(s).digest('hex');
const vasi = FANTASTIKA.ellipes, dyo = o => (o < 0 ? String(o) : String(o).padStart(2, '0'));

/** κωδικός, κτίριο, [όροφος, τ.μ. με τους τοίχους], [όροφος, καθαρά τ.μ.] */
const AKINITA = [
  ['Χ-01', 'Χ', [[1, 60]], 53], ['Χ-02', 'Χ', [[1, 40]], 35], ['Χ-03', 'Χ', [[2, 50], [3, 30]], 71], ['Χ-04', 'Χ', [[0, 45]], 40],
  ['Υ-01', 'Υ', [[1, 70]], 62], ['Υ-02', 'Υ', [[1, 35]], 31],
];
/** GlobalId, κτίριο, όνομα, περιγραφή, όροφος, τ.μ. */
const XOROI = [
  ['0KOINO$X10000000000001', 'Χ', 'ΚΛ-1', 'ΚΛΙΜΑΚΟΣΤΑΣΙΟ', 1, 20], ['0KOINO_X20000000000002', 'Χ', 'ΚΛ-2', 'ΚΛΙΜΑΚΟΣΤΑΣΙΟ', 2, 20], ['0KOINO_X30000000000003', 'Χ', 'ΚΛ-3', 'ΚΛΙΜΑΚΟΣΤΑΣΙΟ', 3, 10],
  ['0KOINO_X00000000000004', 'Χ', 'ΕΙΣ', 'ΕΙΣΟΔΟΣ', 0, 27.5], ['0KOINO_Y10000000000005', 'Υ', 'ΚΛ-1', 'ΚΛΙΜΑΚΟΣΤΑΣΙΟ', 1, 15], ['0KOINO_Y00000000000006', 'Υ', 'ΕΙΣ', 'ΕΙΣΟΔΟΣ', 0, 12],
  ['0APOTH_X00000000000007', 'Χ', 'Χ-01 ΑΠ-1', 'ΑΠΟΘΗΚΗ', -1, 6.4], ['0APOTH_X00000000000009', 'Χ', 'ΑΠ-Κ', 'ΑΠΟΘΗΚΗ', -1, 3.1], ['0AYLOS_X00000000000008', 'Χ', 'ΑΥ-1', 'ΑΥΛΟΣ', 1, 0.9],
];

/** Η σωστή απάντηση: E, S, M, T, % κτιρίου, % συνόλου. */
export const ANAMENOMENA = {
  'Χ-01': ['60.00', '12.00', '7.20', '79.20', '26.18', '18.23'], 'Χ-02': ['40.00', '8.00', '4.80', '52.80', '17.46', '12.15'],
  'Χ-03': ['80.00', '30.00', '11.00', '121.00', '40.00', '27.85'], 'Χ-04': ['45.00', '0.00', '4.50', '49.50', '16.36', '11.39'],
  'Υ-01': ['70.00', '10.00', '8.00', '88.00', '66.67', '20.25'], 'Υ-02': ['35.00', '5.00', '4.00', '44.00', '33.33', '10.13'],
  Χ: ['225.00', '50.00', '27.50', '302.50', '100.00', '69.62'], Υ: ['105.00', '15.00', '12.00', '132.00', '100.00', '30.38'], geniko: ['330.00', '65.00', '39.50', '434.50', undefined, '100.00'],
};

/** Έξοδος της εντολής `xiliosta`: σωστά εμβαδά, αλλά λείπει η πρόσοψη, άρα χωρίς χιλιοστά. Ο πίνακας ποσοστών δεν τη χρειάζεται. */
export function xiliostaXY(akinita = AKINITA, xoroi = XOROI) {
  const { epipeda: [epipedo], ...kat } = vasi.katoikies[0];
  return {
    ...structuredClone(vasi), evrimata: [{ eidos: 'leipei', antikeimeno: 'Χ-01', pedio: 'prosopsi', keimeno: 'λείπει η πρόσοψη' }], ktiria: [{ kodikos: 'Χ', se: null }, { kodikos: 'Υ', se: null }],
    katoikies: akinita.map(([kodikos, ktirio, ep]) => ({ ...kat, kodikos, ktirio, epipeda: ep.map(([orofos, kleisto_m2]) => ({ ...epipedo, orofos, kleisto_m2 })), kleisto_m2: ep.some(e => e[1] === null) ? null : ep.reduce((s, e) => s + e[1], 0), prosopsi: null, k_prosopsis: null, w0: null })),
    apothikes: [{ ...vasi.apothikes[0], kodikos: 'ΑΠ-1', ktirio: 'Χ', katoikia: 'Χ-01', emvado_m2: 6.4 }], theseis: [{ ...vasi.theseis[0], kodikos: 'Θ-1', katoikia: 'Χ-01' }], thesi_metra: { ...vasi.thesi_metra, katoikies_xoris_thesi: [] }, dianomes_apothikon: [],
    piges: ['Χ', 'Υ'].map(k => ({ arxeio: `${k}.ifc`, sha256: sha(ifcXY(k, xoroi)) })),
  };
}

const step = s => (/^[\x20-\x7e]*$/.test(s) ? s.replaceAll("'", "''") : `\\X2\\${[...s].map(c => c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join('')}\\X0\\`);
/** Ένα μικρό φανταστικό IFC (κείμενο STEP): όροφοι, χώροι, ζώνες και εμβαδά. Χωρίς γεωμετρία, αφού κανείς δεν τη διαβάζει. */
export function ifcXY(ktirio, xoroi = XOROI) {
  const g = [], vale = t => { g.push(`#${g.length + 1}= ${t};`); return `#${g.length}`; }, orofoi = new Map(), zones = new Map();
  vale(`IFCUNITASSIGNMENT((${vale('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)')}))`);
  const xoros = (guid, onoma, perigrafi, typos, orofos, zoni, m2) => {
    if (!orofoi.has(orofos)) orofoi.set(orofos, vale(`IFCBUILDINGSTOREY('0OROF_${orofos}',$,'${dyo(orofos)}',$,$,$,$,$,.ELEMENT.,0.)`));
    const x = vale(`IFCSPACE('${guid}',$,'${step(onoma)}','${step('σχόλιο; με «;» και απόστροφο')}','${step(typos)}',$,$,'${step(perigrafi)}',.ELEMENT.,.INTERNAL.,$)`);
    vale(`IFCRELAGGREGATES('0AGGR_${g.length}',$,$,$,${orofoi.get(orofos)},(${x}))`);
    if (zoni) zones.set(zoni, [...(zones.get(zoni) ?? []), x]);
    if (m2 !== null) vale(`IFCRELDEFINESBYPROPERTIES('0PROP_${g.length}',$,$,$,(${x}),${vale(`IFCELEMENTQUANTITY('0QUAN_${g.length}',$,'Qto_SpaceBaseQuantities',$,$,(${vale(`IFCQUANTITYAREA('NetFloorArea',$,$,${m2}${Number.isInteger(m2) ? '.' : ''},$)`)}))`)})`);
  };
  for (const [k, , [[o]], m2] of AKINITA.filter(a => a[1] === ktirio)) { xoros(`0AKIN_${g.length}`, k, 'Ακίνητο', '', o, k, null); xoros(`0DOMA_${g.length}`, `${k}-01`, 'ΣΑΛΟΝΙ', 'ΔΩΜΑΤΙΟ', o, `ΔΩΜΑΤΙΑ ${k}`, m2); }
  for (const [guid, , onoma, perigrafi, o, m2, zoni = ''] of xoroi.filter(x => x[1] === ktirio)) xoros(guid, onoma, perigrafi, 'ΔΩΜΑΤΙΟ', o, zoni, m2);
  for (const [z, l] of zones) vale(`IFCRELASSIGNSTOGROUP('0GROU_${g.length}',$,$,$,(${l.join(',')}),$,${vale(`IFCZONE('0ZONE_${g.length}',$,'${step(z)}',$,$,$)`)})`);
  return ['ISO-10303-21;', 'HEADER;', "FILE_SCHEMA(('IFC4'));", 'ENDSEC;', 'DATA;', ...g, 'ENDSEC;', 'END-ISO-10303-21;', ''].join('\n');
}

export const PARADOXES = Object.freeze({
  ekdosi_sxhmatos: 1, ergo: 'ΦΑΝΤΑΣΤΙΚΟ ΠΑΡΑΔΕΙΓΜΑ', xiliosta: 'xiliosta.json',
  ktiria: ['Χ', 'Υ'].map(kodikos => ({ kodikos, ifc: `${kodikos}.ifc`, orofoi: { '-1': -1, '00': 0, '01': 1, '02': 2, '03': 3 } })),
  xoroi: [
    { pedio: 'perigrafi', protypo: '^(?:ΚΛΙΜΑΚΟΣΤΑΣΙΟ|ΕΙΣΟΔΟΣ)$', eidos: 'koino', pigi: 'παράδειγμα' }, { pedio: 'perigrafi', protypo: '^ΑΠΟΘΗΚΗ$', eidos: 'apothiki', pigi: 'παράδειγμα' },
    { pedio: 'perigrafi', protypo: '^ΑΥΛΟΣ$', eidos: 'den_metra', pigi: 'παράδειγμα' },
  ],
});

/** Τα δεδομένα για τη συνάρτηση `ypologise`, με ό,τι αλλαγές θέλει το τεστ. */
export const eisodos = ({ xoroi = XOROI, akinita = AKINITA, ...alla } = {}) => ({ xiliosta: xiliostaXY(akinita, xoroi), montela: new Map(['Χ', 'Υ'].map(k => [k, xoroiIfc(Buffer.from(ifcXY(k, xoroi)))])), piges: [{ arxeio: 'paradoxes.json', sha256: sha('π'), rolos: 'παραδοχές' }], ...alla });

/** Γράφει το παράδειγμα σε φάκελο, όπως το δίνει ένα πραγματικό έργο. → η διαδρομή των παραδοχών */
export function grapsePlires(fakelos, paradoxes = PARADOXES) {
  mkdirSync(fakelos, { recursive: true });
  const grapse = (onoma, x) => writeFileSync(join(fakelos, onoma), typeof x === 'string' ? x : JSON.stringify(x));
  grapse('xiliosta.json', xiliostaXY());
  for (const k of ['Χ', 'Υ']) grapse(`${k}.ifc`, ifcXY(k));
  grapse('paradoxes.json', paradoxes);
  return join(fakelos, 'paradoxes.json');
}
export { AKINITA, XOROI };
