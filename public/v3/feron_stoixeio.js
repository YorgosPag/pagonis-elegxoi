// 3D-ΚΑΤ-01 (ADR-0038): ποιο στοιχείο είναι φέρον, από την ΚΛΑΣΗ IFC, όχι από το επίπεδο: η πλάκα και τα δοκάρια του έρκερ ή της στέγης
// είναι σε δικό τους επίπεδο, αλλά καλουπώνονται και σκυροδετούνται όπως τα άλλα. Καθαρή λογική, χωρίς DOM.
import { einaiKlasi, klaseisIfc } from './akinito.js';
import { omadaEpipedou } from './taxinomisi_epipedon.js';

/** Πάντα φέρον, σε όποιο επίπεδο κι αν είναι. */
export const KLASEIS_FERONTOS = Object.freeze(['IfcSlab', 'IfcBeam', 'IfcColumn', 'IfcFooting', 'IfcPile', 'IfcStairFlight', 'IfcRampFlight']);
const TOIXOI = ['IfcWall', 'IfcWallStandardCase'];
const FINIRISMA = 'IfcCovering';   // μάρμαρα σκάλας κ.λπ.: μπαίνει αφού ξεκαλουπωθεί
const SKYRODEMA = /ΣΚΥΡΟΔΕΜΑ|ΜΠΕΤΟΝ|CONCRETE|BETON/;
const FERON = 'A';

/** Κεφαλαία χωρίς τόνους. */
const kanoniko = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

/** Όνομα υλικού του IFC → οπλισμένο ή άοπλο σκυρόδεμα; */
export const einaiSkyrodema = yliko => SKYRODEMA.test(kanoniko(yliko));

/**
 * Τοιχίο είναι ο τοίχος που το IFC λέει φέροντα (LoadBearing), διατμητικό (SHEAR) ή από σκυρόδεμα. Αν δεν λέει τίποτα, μετρά και το
 * επίπεδο του φέροντος. Κάθε άλλη κλάση (π.χ. τα σκαλιά ως μέρη) μόνο μέσα στα επίπεδα του φέροντος.
 */
export function einaiFeron(f) {
  if (einaiKlasi(f, FINIRISMA)) return false;
  if (KLASEIS_FERONTOS.some(k => einaiKlasi(f, k))) return true;
  const stoEpipedo = omadaEpipedou(f?.ly) === FERON;
  if (!TOIXOI.some(k => einaiKlasi(f, k))) return stoEpipedo;
  return f.fero === true || klaseisIfc(f).some(k => k.endsWith('.SHEAR')) || einaiSkyrodema(f.mat) || (stoEpipedo && f.fero !== false);
}
