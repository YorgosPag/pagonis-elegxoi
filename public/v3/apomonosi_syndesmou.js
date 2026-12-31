// Τα κοινά βήματα κάθε συνδέσμου που ανοίγει το 3D πάνω σε κάτι: στοιχεία (syndesmos_stoixeiou.js) ή ακίνητο (syndesmos_akinitou.js).

/**
 * Φορτώνει όλους τους ορόφους, ή ό,τι λέει η σελίδα (fortose). → false αν κάτι δεν κατέβηκε, άρα «δεν βρέθηκε» δεν σημαίνει «δεν υπάρχει».
 * Δύο φορές: η πρώτη περιμένει τη φόρτωση. Όσο περίμενε, μπορεί να ζήτησε όροφο και η σελίδα· η δεύτερη τελειώνει αφού ο viewer κάνει
 * την αρχική του εστίαση σε όλο το κτίριο, αλλιώς εκείνη θα έσβηνε του συνδέσμου.
 */
export async function fortoseOlo(v3, fortose = null) {
  let ok = true;
  const stop = v3.on('sfalma', () => { ok = false; });
  if (fortose) await fortose();
  else {
    await v3.orofos(null, 'all');
    ok = true;
    await v3.orofos(null, 'all');
  }
  stop?.();
  return ok;
}

/** mono() απομονώνει· τα υπόλοιπα μένουν γκρίζα και διάφανα ως το «Δείξε όλα», που φέρνει πίσω και την προβολή του χρήστη. */
export function apomonosiSyndesmou(v3, mono, prosorini) {
  prosorini('xray');
  mono();
  const telos = v3.on('oratotita', o => { if (!o.mono) { telos?.(); prosorini(null); } });
}
