// Φανταστικές μελέτες φωτισμού και αερισμού για τα τεστ (ΦΩΣ-ΑΕΡΑΣ-01): καμία πραγματική διάταξη, κωδικός ή διάσταση.
export const SHA_X = 'a'.repeat(64), SHA_PSI = 'b'.repeat(64);
/** GlobalId IFC (22 χαρακτήρες) από ένα σύντομο όνομα. */
export const gid = n => `0${n}`.padEnd(22, 'A');

const xoros = (o, elegxoi, den = []) => ({ ktirio: 'Χ', orofos: '1', akinito: 'K-QQ-1.01', koinoxristo: false, eidos: 'kyrios', emvado_m2: 20, ...o, elegxoi, den_apaitountai: den });
const el = (kodikos, monada, sygkrisi, diataxi) => (timi, orio, katastasi, allo = {}) => ({ kodikos, timi, orio, sygkrisi, monada, katastasi, diataxi, paradoxes: [], ...allo });
const fos = el('fysikos_fotismos', '%', 'min', 'fot_fysikos'), stathmi = el('stathmi_fotismou', 'lx', 'min', 'fot_texnitos'), isxys = el('isxys_fotismou', 'W/m²', 'max', 'fot_isxys');
const aeras = el('fysikos_aerismos', '%', 'min', 'aer_fysikos'), nopos = el('nopos_aeras', 'm³/h', 'min', 'aer_nopos'), apag = el('apagogi', 'm³/h', 'min', 'aer_nopos');

const koryfi = meleti => ({ ekdosi_sximatos: 2, meleti, imerominia: '2026-01-31',
  pigi: { ktiria: [{ ktirio: 'Χ', arxeio: 'X.ifc', sha256: SHA_X }, { ktirio: 'Ψ', arxeio: 'PSI.ifc', sha256: SHA_PSI }] } });

const SALONI = { onoma: 'Σαλόνι' }, LOUTRO = { onoma: 'Λουτρό', eidos: 'voithitikos', emvado_m2: 5 };
const SKALA = { onoma: 'Σκάλα', orofos: '2', akinito: null, koinoxristo: true, eidos: 'voithitikos', emvado_m2: 9 };
const APOTHIKI = { onoma: 'Αποθήκη', ktirio: 'Ψ', orofos: '2', akinito: 'K-QQ-2.03', eidos: 'voithitikos', emvado_m2: 4 };

export const fotismos = () => ({ ...koryfi('fotismos'),
  diataxeis: {
    fot_fysikos: { arthro: 'άρθρο 0 §1', pigi: 'Φανταστικός κανονισμός', url: 'https://example.com/fos', diavastike: true, ypoxreotiki: true },
    fot_texnitos: { arthro: 'πίνακας 0', pigi: 'Φανταστικό πρότυπο', url: null, diavastike: false, ypoxreotiki: false },
    fot_isxys: { arthro: 'πίνακας 1', pigi: 'Φανταστικός κανονισμός ενέργειας', url: null, diavastike: true, ypoxreotiki: true },
  },
  paradoxes: { fot_syntirisi: 'Συντελεστής συντήρησης 0,5' },
  xoroi: {
    // κόκκινο: υποχρεωτική διάταξη που δεν τηρείται, με ανάλυση ανά άνοιγμα
    [gid('SALONI')]: xoros(SALONI, [fos(8.8, 10, 'ektos', { analysi: [{ onoma: 'Παράθυρο', timi: 14, orio: 10 }, { onoma: 'Κάτω από εξώστη', timi: 8.8, orio: 10 }] }),
      stathmi(150, 100, 'entaxei', { paradoxes: ['fot_syntirisi'] }), isxys(3.25, 6, 'entaxei')]),
    // κίτρινο: σύσταση που δεν τηρείται
    [gid('LOUTRO')]: xoros(LOUTRO, [stathmi(180, 200, 'prosoxi', { simeiosi: 'Κάτω από τη σύσταση' }), isxys(4, 6, 'entaxei')],
      [{ kodikos: 'fysikos_fotismos', logos: 'Έχει τεχνητό αερισμό', diataxi: 'fot_fysikos', timi: 6.5, monada: '%' }]),
    [gid('SKALA')]: xoros(SKALA, [{ kodikos: 'fotismos_klimakostasiou', timi: 1.2, orio: 1, sygkrisi: 'min', monada: 'm²', katastasi: 'entaxei', diataxi: 'fot_fysikos', paradoxes: [] },
      stathmi(110, 100, 'entaxei'), isxys(2, 6, 'entaxei')]),
    [gid('APOTHIKI')]: xoros(APOTHIKI, [stathmi(null, null, 'den_elegxthike', { simeiosi: 'Λείπει φωτιστικό' }), isxys(null, null, 'den_elegxthike', { simeiosi: 'Λείπει φωτιστικό' })],
      [{ kodikos: 'fysikos_fotismos', logos: 'Υπόγειο' }]),
  } });

export const aerismos = () => ({ ...koryfi('aerismos'),
  diataxeis: {
    aer_fysikos: { arthro: 'άρθρο 1 §1', pigi: 'Φανταστικός κανονισμός', url: null, diavastike: true, ypoxreotiki: true },
    aer_nopos: { arthro: 'πίνακας 2', pigi: 'Φανταστικό πρότυπο αερισμού', url: null, diavastike: true, ypoxreotiki: true },
  },
  paradoxes: {},
  xoroi: {
    [gid('SALONI')]: xoros(SALONI, [aeras(7, 5, 'entaxei'), nopos(60, 45, 'entaxei')], [{ kodikos: 'apagogi', logos: 'Δεν είναι υγρός χώρος' }]),
    [gid('LOUTRO')]: xoros(LOUTRO, [nopos(50, 50, 'entaxei'), apag(55, 50, 'entaxei')], [{ kodikos: 'fysikos_aerismos', logos: 'Έχει τεχνητό αερισμό' }]),
    [gid('SKALA')]: xoros(SKALA, [{ kodikos: 'aerismos_klimakostasiou', timi: 0.6, orio: 0.5, sygkrisi: 'min', monada: 'm²', katastasi: 'entaxei', diataxi: 'aer_fysikos', paradoxes: [] }],
      [{ kodikos: 'nopos_aeras', logos: 'Κοινόχρηστο' }, { kodikos: 'apagogi', logos: 'Κοινόχρηστο' }]),
    [gid('APOTHIKI')]: xoros(APOTHIKI, [nopos(10, 8, 'entaxei')], [{ kodikos: 'fysikos_aerismos', logos: 'Υπόγειο' }, { kodikos: 'apagogi', logos: 'Αποθήκη' }]),
  } });
