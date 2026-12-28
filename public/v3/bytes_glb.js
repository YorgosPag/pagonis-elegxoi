// Κοινά του v3 για τα δεδομένα GLB (χωρίς three.js, δοκιμάζονται στο node): bytes από τη μορφή της βάσης, sha256 και τα
// features (extras) ενός GLB. Τα χρησιμοποιούν ο pyrinas.js (όροφοι, χώροι) και η σελίδα μελέτης (meleti3d_selida.js).

/** Δεδομένα ορόφου → bytes. Δέχεται ArrayBuffer, Uint8Array, {sha, b64} (σχήμα της βάσης /montela) ή {sha, u} (αποσυμπιεσμένα, gz_vasis.js). */
export async function seBytes(d) {
  if (d instanceof ArrayBuffer) return { u: new Uint8Array(d), sha: null };
  if (ArrayBuffer.isView(d)) return { u: new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)), sha: null };
  if (d?.u instanceof Uint8Array) return { u: d.u, sha: d.sha || null };
  if (d && typeof d.b64 === 'string') {
    const s = atob(d.b64), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return { u, sha: d.sha || null };
  }
  throw new Error('η συνάρτηση φόρτωσης επέστρεψε άγνωστη μορφή (θέλει ArrayBuffer, Uint8Array ή {sha, b64})');
}

export async function sha256hex(u) {
  if (!(globalThis.crypto && crypto.subtle)) return null;   // χωρίς ασφαλές πλαίσιο (http) ο έλεγχος δεν γίνεται
  const h = await crypto.subtle.digest('SHA-256', u);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const MAGIC_GLTF = 0x46546C67, CHUNK_JSON = 0x4E4F534A;

/** Τα features (meshes[0].extras.features) ενός GLB 2.0, χωρίς φόρτωση γεωμετρίας. Πετά σφάλμα αν δεν είναι GLB. */
export function featuresGlb(u) {
  if (!(u instanceof Uint8Array) || u.byteLength < 20) throw new Error('το αρχείο δεν είναι GLB');
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  if (dv.getUint32(0, true) !== MAGIC_GLTF || dv.getUint32(4, true) !== 2) throw new Error('το αρχείο δεν είναι GLB 2.0');
  const mikos = dv.getUint32(12, true);
  if (dv.getUint32(16, true) !== CHUNK_JSON || 20 + mikos > u.byteLength) throw new Error('το GLB δεν έχει έγκυρο τμήμα JSON');
  const json = JSON.parse(new TextDecoder().decode(u.subarray(20, 20 + mikos)));
  const f = json?.meshes?.[0]?.extras?.features;
  return Array.isArray(f) ? f : [];
}
