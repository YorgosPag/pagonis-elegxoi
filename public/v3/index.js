// Viewer 3D της Pagonis — ΕΝΑΣ κώδικας για όλες τις σελίδες (ελέγχων, μελέτης) και αργότερα για το Nestor App.
// Καθαρά ES modules· εξάρτηση μόνο το three.js r170 ('three', 'three/addons/…'), που το δίνει η σελίδα με import map
// ή ο bundler της εφαρμογής από το δικό της node_modules (peerDependency).
//
//   import { dimiourgia, dentroUI } from './v3/index.js';
//   const v3 = dimiourgia(canvas, { euretirio, fortosi: async id => …, xromata: () => ({…}) });
//   v3.on('epilogi', e => …);  await v3.orofos('5', 'upto');
export { dimiourgia } from './pyrinas.js';
export { dentroDedomena, dentroUI, syndeseAnoigma } from './dentro.js';
export { Gegonota } from './gegonota.js';
export * as logiki from './logiki.js';
export { synola, synoloStoixeiou, rizaStoixeiou, olaTou, klik, katevasma, piso, dentroMeron, goneasApoPedio } from './meri.js';
export { koutiAkinitou, xoroiAkinitou, apomonoseAkinito } from './akinito.js';

export const EKDOSI = '1.6.0';
