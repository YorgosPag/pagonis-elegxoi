// Σύνδεσμος που ανοίγει το συνολικό 3D πάνω σε μια ιδιοκτησία: #akinito=<κωδικός>. Η ιδιοκτησία μένει όπως είναι και όλο το υπόλοιπο
// κτίριο γίνεται αχνό (ίδια απομόνωση με το syndesmos_stoixeiou.js), ως το «Δείξε όλα». Ισχύει για διαμέρισμα, μεζονέτα (όλα τα επίπεδά
// της), αποθήκη και θέση στάθμευσης: για ό,τι έχει χώρο (IfcSpace) με αυτόν τον κωδικό, ή χώρους στη ζώνη του (IfcZone).
// Ποια στοιχεία είναι δικά της το λένε οι χώροι του IFC, με τον κανόνα που έχει και ο πίνακας «Δόμηση ανά διαμέρισμα» (sel_diat.js).
import { apomonosiSyndesmou, fortoseOlo } from './apomonosi_syndesmou.js';
import { einaiIfcSpace } from './mesa.js';
import { einaiXorosTouAkinitou } from './mesa_akinito.js';
import { mesaStoKouti } from './sel_diat.js';

const ONOMA = 'akinito', MEGISTO = 60;   // ίδιο μήκος με το KODIKOS_AKINITOU· εδώ επιτρέπεται κενό, γιατί το έχουν οι κωδικοί των αποθηκών
/** Μ. γύρω από τους χώρους της ιδιοκτησίας που χωρούν στο κάδρο: εξώστες, κάγκελα, δοκάρια. Ό,τι βγαίνει πιο έξω (π.χ. θερμοπρόσοψη που συνεχίζει στους διπλανούς) δεν απομακρύνει την κάμερα. */
export const PERITHORIO_KADROU = 2.5;
const egkyros = k => k !== '' && k.length <= MEGISTO && !/\p{Cc}/u.test(k);

export const MINIMATA_AKINITOU = Object.freeze({
  akyros: 'Ο σύνδεσμος δεν γράφει έγκυρη ιδιοκτησία.',
  kanena: k => `Η ιδιοκτησία «${k}» δεν έχει ακόμη χώρο στο 3D της σελίδας.`,
  sfalma: 'Το 3D δεν φόρτωσε ολόκληρο. Δοκίμασε ανανέωση της σελίδας.',
});

export function ftiaxeSyndesmoAkinitou(ergo, kwd) {
  const k = String(kwd ?? '').trim();
  return egkyros(k) ? `/?${new URLSearchParams({ ergo, provoli: '3d' })}#${ONOMA}=${encodeURIComponent(k)}` : null;
}

/** Ο κωδικός του hash. → null όταν δεν ζητά ιδιοκτησία· '' όταν ζητά αλλά δεν είναι έγκυρη. */
export function diavaseSyndesmoAkinitou(hash) {
  if (typeof hash !== 'string') return null;
  const t = new URLSearchParams(hash.replace(/^#/, '')).get(ONOMA)?.trim();
  return t === undefined ? null : egkyros(t) ? t : '';
}

/**
 * Οι χώροι και τα στοιχεία της ιδιοκτησίας, σε όλους τους ορόφους της. orofoi: [{ id, feats, xoroi }] (xoroi: οι χώροι του χωριστού GLB).
 * fainetai(όροφος, επίπεδο): στοιχείο σε επίπεδο που είναι κλειστό (καλούπια, δίκτυα) μένει κλειστό.
 * → { stoixeia: [{ orofos, id }], kouti: το κουτί όλων των χώρων της, ή null όταν δεν έχει χώρο,
 *     kadro: το ίδιο μαζί με τα στοιχεία της, ως perithorio μ. έξω από τους χώρους }
 */
export function stoixeiaAkinitou(orofoi, kwd, fainetai = () => true, perithorio = PERITHORIO_KADROU) {
  const tou = einaiXorosTouAkinitou(kwd), stoixeia = [], enosi = (a, b) => (a ? b.map((v, k) => (k < 3 ? Math.min : Math.max)(v, a[k])) : [...b]);
  let kouti = null, ola = null;
  for (const { id: orofos, feats = [], xoroi = [] } of orofoi) {
    const koutia = [...xoroi, ...feats].filter(f => tou(f) && f.bb?.length === 6 && f.bb.every(Number.isFinite)).map(f => f.bb);
    if (!koutia.length) continue;
    for (const b of koutia) kouti = enosi(kouti, b);
    const epipeda = new Map(), anoixto = ly => { if (!epipeda.has(ly)) epipeda.set(ly, fainetai(orofos, ly)); return epipeda.get(ly); };
    feats.forEach((f, id) => {
      if (!f || einaiIfcSpace(f) || !koutia.some(b => mesaStoKouti(f, b)) || !anoixto(f.ly)) return;
      stoixeia.push({ orofos, id }); ola = enosi(ola, f.bb);
    });
  }
  const kadro = kouti && enosi(ola, kouti).map((v, k) => (k < 3 ? Math.max(v, kouti[k] - perithorio) : Math.min(v, kouti[k] + perithorio)));
  return { stoixeia, kouti, kadro };
}

/** Δείχνει την ιδιοκτησία του hash μέσα στο κτίριο. → true / false (δεν βρέθηκε), ή null όταν το hash δεν ζητά ιδιοκτησία. */
export async function deixeAkinito(v3, hash, { zei = () => true, prosorini = () => {} } = {}) {
  const kwd = diavaseSyndesmoAkinitou(hash);
  if (kwd === null) return null;
  const pes = k => v3.minima(k, { xronos: 0 });
  if (!kwd) { pes(MINIMATA_AKINITOU.akyros); return false; }
  let ok = await fortoseOlo(v3);
  if (v3.xoroi?.energo && !await v3.xoroi.fortose()) ok = false;
  if (!zei()) return false;
  const orofoi = v3.euretirio.orofoi.map(({ id }) => ({ id: String(id), feats: v3.stoixeia(id), xoroi: v3.xoroi?.featsOrofou(id) }));
  const { stoixeia, kadro } = stoixeiaAkinitou(orofoi, kwd, (orofos, ly) => v3.oratotita.komvos({ orofos, ly }) !== 'false');
  if (!kadro) { pes(ok ? MINIMATA_AKINITOU.kanena(kwd) : MINIMATA_AKINITOU.sfalma); return false; }
  // Χωρίς επιλογή: η επιλογή βάφει, και η ιδιοκτησία πρέπει να φαίνεται με τα δικά της χρώματα.
  v3.epilogi.katharise();
  apomonosiSyndesmou(v3, () => v3.oratotita.monoAuto(stoixeia), prosorini);
  v3.stoxos.deixeKouti(kadro, { simadi: !stoixeia.length });   // ανοιχτή θέση στάθμευσης χωρίς δικά της στοιχεία: το περίγραμμα του χώρου της
  if (!ok) pes(MINIMATA_AKINITOU.sfalma);
  return true;
}
