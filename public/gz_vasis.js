// Συμπιεσμένα αντίγραφα του μοντέλου 3D στη βάση: δίπλα σε κάθε /montela/<έργο>/<κλειδί> υπάρχει και gz_<κλειδί>, κείμενο JSON
// {sha, gz: gzip σε base64, json: 1 όταν μέσα είναι κείμενο}. Το sha είναι του ασυμπίεστου, ίδιο με του παλιού κλειδιού. Το παλιό κλειδί μένει,
// για browser που δεν αποσυμπιέζει και για σελίδα που ήταν ανοιχτή από πριν. Τα γράφει το scripts/diafora_montelou.mjs.
export const GZ = 'gz_';

/** {sha, gz, json} → {sha, json} ή {sha, u: τα bytes}· το b64 υπολογίζεται μόνο αν το ζητήσει κώδικας που δεν ξέρει το u. */
export async function aposympiese({ sha, gz, json }) {
  const s = atob(gz), t = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i);
  const roi = new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream('gzip')));
  if (json) return { sha, json: await roi.text() };
  const u = new Uint8Array(await roi.arrayBuffer());
  return { sha, u, get b64() { let k = ''; for (let i = 0; i < u.length; i += 0x8000) k += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(k); } };
}

/**
 * Το συμπιεσμένο αντίγραφο, ή null όταν ο browser δεν αποσυμπιέζει, δεν υπάρχει ή δεν ανοίγει: τότε ο καλών διαβάζει το παλιό κλειδί.
 * diavase(κλειδί) → το κείμενο της βάσης ή null. Σφάλμα της ίδιας της βάσης (πρόσβαση, δίκτυο) δεν κρύβεται.
 */
export async function apoGz(diavase, kleidi) {
  if (typeof DecompressionStream !== 'function') return null;
  const k = await diavase(`${GZ}${kleidi}`);
  if (k === null) return null;
  try { return await aposympiese(JSON.parse(k)); } catch (e) { console.warn(`μοντέλο 3D, συμπιεσμένο ${kleidi}:`, e); return null; }
}
