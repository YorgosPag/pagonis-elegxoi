// Viewer 3D της Pagonis — ΕΝΑΣ κώδικας για όλες τις σελίδες (ελέγχων, μελέτης) και αργότερα για το Nestor App.
// Καθαρά ES modules· εξάρτηση μόνο το three.js r170 ('three', 'three/addons/…'), που το δίνει η σελίδα με import map
// ή ο bundler της εφαρμογής από το δικό της node_modules (peerDependency).
//
//   import { dimiourgia, dentroUI } from './v3/index.js';
//   const v3 = dimiourgia(canvas, { euretirio, fortosi: async id => …, xromata: () => ({…}) });
//   v3.on('epilogi', e => …);  await v3.orofos('5', 'upto');
export { dimiourgia } from './pyrinas.js';
export { dentroDedomena, dentroUI, syndeseAnoigma } from './dentro.js';
export { epipedaUI } from './epipeda_ui.js';
export * as taxinomisiEpipedon from './taxinomisi_epipedon.js';
export * as foreasOrganismos from './foreas_organismos.js';
export * as rola from './rola.js';
export { anoixeThema, listaThematonUI, stoixeiaThematos } from './lista_thematon.js';
export { neoEpilegmeno, prosfataKeimena, syntomoKeimeno } from './lista_thematon.js';
export { syzitisiUI, morfiImerominias } from './syzitisi.js';
export { kouti as koutiPerioxis, stoixeiaPerioxis, epipedaPerioxis, bcfEpipedaPerioxis, perigrafiPerioxis } from './perioxi.js';
export { themaDiorthosis, themaEntolis, egkyroThema3d, prosthikiSxoliou, viewpointXml, arxeiaThematos, mporeiNaOrisei } from './themata_bcf.js';
export { apothikiThematon, themataVasi, themataTopika, eggrafiApoThema, themaApoEggrafi, kleidiEmail as kleidiDiaxeiristi, ORIO_STIGMIOTYPOU_VASIS } from './themata_vasi.js';
export { bcfzip, arxeiaBcf, zipStore, crc32 } from './bcfzip.js';
export { eisagogiBcf, diavaseZip as diavaseBcfZip, diavaseXml, opsiApoViewpoint, SfalmaBcf, EKDOSEIS_BCF } from './bcf_eisagogi.js';
export { prosarmogeasV3 } from './prosarmogeas_v3.js';
export { anagnorisiFonis, ypostirixiFonis, enoseKeimeno, valeStoDromea, ENDEIXI_TOPIKA, ENDEIXI_PAROXOS } from './foni.js';
export { Gegonota } from './gegonota.js';
export * as logiki from './logiki.js';
export { synola, synoloStoixeiou, rizaStoixeiou, olaTou, klik, katevasma, piso, dentroMeron, goneasApoPedio, pliktroMeri } from './meri.js';
export { koutiAkinitou, xoroiAkinitou, apomonoseAkinito } from './akinito.js';
export { karfitsesApoThemata, thesiKarfitsas, thesiApoKatopsi, ypsosOrofouApoFlo, XROMATA_KATASTASIS, GRAMMA_KATASTASIS, KEIMENO_KATASTASIS } from './karfitses.js';
export { anoixeMeleti3d } from './meleti3d.js';
export { minima3d, XRONOS_MINIMATOS, MINIMA_XORIS_EPILOGI, MINIMA_XORIS_GEOMETRIAS } from './minima_3d.js';
export { parathyroApomonosis, apomonoseEpilogis, skiniApomonosis, stoixeiaKomvou, apoGid as apomonosiApoGid, plaisiosi as plaisiosiApomonosis } from './parathyro_apomonosis.js';
export { mpesMesa, anthropaki, megistosXoros, xorosApoOthoni, mesaEnergo, YPSOS_MATIOU, ORIA_MATIOU, kopseYpsos, ypsosApoUrl } from './mesa.js';
export { einaiTouAkinitou, einaiXorosTouAkinitou, xorosAkinitou, xorosEisodou, vresAkinito, koumpiMpesMesa } from './mesa_akinito.js';
export { energeiesEpilogis, koinesTimes, titlosPollon, PEDIA_KARTAS, POIKILEI } from './karta.js';
export * as syndesiOpseon from './syndesi_opseon.js';
export { ypodeixi, valeStylYpodeixis, thesiYpodeixis, CSS_YPODEIXIS, KLASI_YPODEIXIS } from './ypodeixi.js';

export * as ergaleiaKatopsis from './ergaleia_katopsis.js';
export * as epilogiKatopsis from './epilogi_katopsis.js';   // ΕΠΙΛ-2D-01 (#221): πολλαπλή επιλογή στην κάτοψη
export * as zoomKatopsis from './zoom_katopsis.js';   // #47: κοινό ζουμ των κατόψεων 2D
export * as metrisi from './metrisi.js';
export * as apotypoma3d from './apotypoma_3d.js';
export { karfitsesKatopsis, svgKarfitson, kentroKoution, svgKarfitsonOmades, oriaOmadas } from './themata_katopsis.js';
export { oratotitaKarfitson, neaOratotita, oratesKarfitses, TROPOI as TROPOI_ORATOTITAS } from './oratotita_karfitson.js';
export { oratotitaKarfitsonUI } from './oratotita_karfitson_ui.js';
export { omadopoiisi, epeigousaKatastasi, etiketaOmadas, periorismos, AKTINA_OMADAS } from './omades_karfitson.js';
export { filtroThematon, oratesKatastaseis, filtroKatastasis, metrisiKatastaseon, KATASTASEIS_FILTROU } from './filtro_thematon.js';
export { egkyroSimeioKatopsis, grammiKatopsis, mikosKatopsis, grammesKatopsisBcf } from './themata_bcf.js';
export { STYL_THEMATON } from './themata_bcf.js';
export { themataMeletis, neoThemaMeletis, aforaAkinito, themataAkinitou, anoixtaThemata, guidsXoron } from './themata_meleti.js';
export { themataStoixeion, plithosThematon, protasi, entoliProtasis, zografiseEpilogi, efarmoseProtasi, KEIMENA_EFARMOGIS } from './themata_stoixeiou.js';   // ΕΠΙΛ-ΘΕΜ-01 (#578 σημείο 3)
export * as grigoroThema from './grigoro_thema.js';
export * as diataxi from './diataxi.js';
export * as plaisioThematos from './plaisio_thematos.js';
export * as formaThematos from './forma_thematos.js';   // ΘΕΜ-ΦΟΡΜΑ-01 (#535): ΜΙΑ φόρμα «Νέο θέμα» για κτίριο και μελέτη
export { protasiEidikotitas, eidikotitaStoixeiou } from './protasi_eidikotitas.js';
export { akroasiArithmon, arithmoiApoTimi, etiketaArithmou } from './arithmoi_thematon.js';
export { ONOMATA_EIDIKOTITON, onomaEidikotitas, TYPOI_XEIROKINITON } from './themata.js';
export * as idiotitesIfc from './idiotites_ifc.js';
export * as onomataIfc from './onomata_ifc.js';   // ΙΔΙΟΤ-ΟΝΟΜΑΤΑ-01 (#400)
export { dedomena3d } from './dedomena3d.js';
export { idiotitesDedomena, MINYMA_XORIS_IDIOTITES } from './idiotites_dedomena.js';
export { eggrafaDedomena, eggrafaUI, eggrafaGid, asfalisSyndesmos, MINYMA_XORIS_EGGRAFA } from './eggrafa_stoixeiou.js';
export { ypopsifies as ypopsifiesKanavou, epilexeEtiketes, xromataEtiketas, thesisGrammon as thesisGrammonKanavou } from './kanavos.js';
export { kanonesXromatos, ETOIMA as ETOIMA_KANONON, egkyroSynolo, neaSynola as neaSynolaKanonon, synoloSeKeimeno, synoloApoKeimeno, synoloKataTimi } from './kanones_xromatos.js';
export { ypomnimaUI } from './ypomnima_ui.js';
export * as entoles from './entoles.js';   // ΔΙΑΓ-02 (#431): εντολές μοντέλου ως θέματα BCF
export { diagrafiUI, KEIMENA_DIAGRAFIS } from './diagrafi_ui.js';
export * as metakinisi from './metakinisi.js';
export { metakinisiUI, KEIMENA_METAKINISIS } from './metakinisi_ui.js';
export { egkyroApotelesmaIds, katastasiStoixeiou as katastasiIds, elleipseisStoixeiou, prosthetesIds, synoloIds, idsUI, elleipseisUI, MINYMA_XORIS_IDS } from './ids_plirotita.js';
export { egkyraEvrimataEpikalypseon, evrimataStoixeiou } from './evrimata_stoixeiou.js';

export const EKDOSI = '1.8.0';
