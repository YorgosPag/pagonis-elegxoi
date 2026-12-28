// 3D-ΚΟΥΦ-01, μέρος της σελίδας: LOD απόστασης για τα κουφώματα, όπως το THREE.LOD / το Detail Level του Revit
// (Coarse από μακριά, Fine από κοντά). Καθαρή λογική, χωρίς DOM και χωρίς three· ο πυρήνας την καλεί, δεν την αντιγράφει.
//
// Συμβόλαιο με την εξαγωγή (pagonis-bim / montelo_3d_glb.py, αλλαγή του Claude): δίπλα στο σημερινό «μακρινό» GLB του ορόφου
// βγαίνει ΔΕΥΤΕΡΟ, «κοντινό» GLB μόνο με τα κουφώματα (χωρίς sloppy, σφάλμα ≤ 0,25 εκ., τζάμι ως χωριστό διάφανο μέρος).
// Στο ευρετήριο ο όροφος το δηλώνει ως `koufomata_konta: { sha256 }`. Κάθε feature του κοντινού έχει το `gid` (GlobalId)
// του κουφώματος στο οποίο ανήκει· η αντιστοίχιση μακρινού ↔ κοντινού γίνεται ΜΟΝΟ με GlobalId (Κ-099), ποτέ με όνομα.
//
// Κριτήριο = μέγεθος στην οθόνη (μ. ανά pixel στο κέντρο του κουφώματος), όπως το LOD_FINIRISMATOS (logiki.js): ίδιο σε
// προοπτική και ορθογραφική. Με FOV 38° και οθόνη ~900 px, 0,006 μ./px ≈ 8 μ. απόσταση (προφίλ κάσας 7 εκ. ≈ 12 px) και
// 0,009 μ./px ≈ 12 μ. Δύο όρια (υστέρηση) ώστε το κούφωμα να μην αναβοσβήνει όταν η κάμερα στέκεται στο όριο.

export const LOD_KOUFOMATOS = Object.freeze({ konta: 0.006, makria: 0.009 });
// Όριο κουφωμάτων σε κοντινή λεπτομέρεια ταυτόχρονα (προϋπολογισμός καρέ): κρατιούνται τα πιο κοντινά.
export const MEGISTO_KONTA = 60;

/**
 * Επίπεδο ενός κουφώματος: 'konta' ή 'makria'. Μπαίνει σε 'konta' κάτω από `lod.konta` και βγαίνει πάνω από `lod.makria`·
 * ανάμεσα κρατά το προηγούμενο. Μη έγκυρη τιμή ⇒ 'makria' (το ασφαλές, όπως σήμερα).
 */
export function epipedoLod(mAnaPx, proigoumeno = 'makria', lod = LOD_KOUFOMATOS) {
  if (!(mAnaPx > 0) || !Number.isFinite(mAnaPx)) return 'makria';
  if (mAnaPx <= lod.konta) return 'konta';
  if (mAnaPx >= lod.makria) return 'makria';
  return proigoumeno === 'konta' ? 'konta' : 'makria';
}

export const kentroKoutiou = bb => (Array.isArray(bb) && bb.length === 6 && bb.every(Number.isFinite)
  ? [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2] : null);

/**
 * Ποια κουφώματα δείχνονται με κοντινή λεπτομέρεια. `koufomata` = [{ id, bb }], `mAnaPx(kentro)` = μ./px στο σημείο,
 * `proigoumena` = Set με τα id που ήταν ήδη κοντά. Επιστρέφει { konta: Set, mpikan: [id], vgikan: [id] }.
 * Πάνω από `megisto` κρατά τα πιο κοντινά (μικρότερο μ./px), με σταθερή σειρά σε ισοπαλία (κατά id).
 */
export function koufomataKonta(koufomata, mAnaPx, proigoumena = new Set(), { lod = LOD_KOUFOMATOS, megisto = MEGISTO_KONTA } = {}) {
  const ypopsifia = [];
  for (const k of Array.isArray(koufomata) ? koufomata : []) {
    const c = kentroKoutiou(k?.bb);
    if (!c) continue;
    const v = mAnaPx(c);
    if (epipedoLod(v, proigoumena.has(k.id) ? 'konta' : 'makria', lod) === 'konta') ypopsifia.push({ id: k.id, v });
  }
  ypopsifia.sort((a, b) => a.v - b.v || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const konta = new Set(ypopsifia.slice(0, Math.max(0, megisto)).map(x => x.id));
  return {
    konta,
    mpikan: [...konta].filter(id => !proigoumena.has(id)),
    vgikan: [...proigoumena].filter(id => !konta.has(id)),
  };
}

/** Ο όροφος έχει κοντινό αρχείο κουφωμάτων στο ευρετήριο; (συμβόλαιο: `koufomata_konta.sha256`, 64 δεκαεξαδικά) */
export const exeiKonta = orofos => /^[0-9a-f]{64}$/i.test(String(orofos?.koufomata_konta?.sha256 || ''));

// GlobalId ενός feature: συμβολοσειρά, ή λίστα με ΕΝΑ στοιχείο· αλλιώς null
const gidTou = f => {
  const g = Array.isArray(f?.gid) && f.gid.length === 1 ? f.gid[0] : f?.gid;
  return typeof g === 'string' && g ? g : null;
};

/**
 * Αντιστοίχιση μακρινού ↔ κοντινού με GlobalId: Map(id μακρινού → [id κοντινών μερών]).
 * `xorisZevgari` = id μακρινών κουφωμάτων χωρίς κοντινό (μένουν μακρινά)· `polla` = μακρινά με λίστα GlobalId
 * (ενωμένα στοιχεία, C-07-ΣΥΝ): δεν αντιστοιχίζονται, γιατί ένα «μακρινό» θα έκρυβε πολλά κουφώματα.
 * Ίδιο GlobalId σε πολλά στοιχεία του ορόφου (π.χ. προφίλ και τζάμι): ένα προς ένα με τη σειρά τους, μόνο όταν είναι ισάριθμα.
 */
export function antistoixisi(featsMakria, idsKoufomaton, featsKonta) {
  const anaGid = new Map();
  (Array.isArray(featsKonta) ? featsKonta : []).forEach((f, i) => {
    const g = gidTou(f);
    if (!g) return;
    if (!anaGid.has(g)) anaGid.set(g, []);
    anaGid.get(g).push(i);
  });
  const idia = new Map();   // GlobalId → στοιχεία του ορόφου
  for (const id of idsKoufomaton || []) { const g = gidTou(featsMakria?.[id]); if (g) idia.set(g, [...idia.get(g) ?? [], id].sort((a, b) => a - b)); }
  const zevgaria = new Map(), xorisZevgari = [], polla = [];
  for (const id of idsKoufomaton || []) {
    const f = featsMakria?.[id];
    if (Array.isArray(f?.gid) && f.gid.length > 1) { polla.push(id); continue; }
    const ola = anaGid.get(gidTou(f)), adelfia = idia.get(gidTou(f));
    const meri = !(adelfia?.length > 1) ? ola : ola?.length === adelfia.length ? [ola[adelfia.indexOf(id)]] : null;
    if (meri?.length) zevgaria.set(id, meri); else xorisZevgari.push(id);
  }
  return { zevgaria, xorisZevgari, polla };
}
