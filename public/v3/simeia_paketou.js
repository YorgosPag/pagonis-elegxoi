// Τα σημεία αλλαγής από τη λίστα του πακέτου (ADR-0044). Χωρίς DOM και χωρίς three.js· η σχεδίαση είναι στο proxeiro_simeia.js.
const ANA_TRIGONO = 9;

/** Τα σημεία αλλαγής των κτιρίων του πακέτου: gid → 'olo' ή {neo, efyge} (Float32Array, 9 ανά τρίγωνο, μέτρα). null = πακέτο χωρίς αυτή την πληροφορία. */
export function simeiaPaketou(ktiria) {
  const ola = new Map();
  let yparxoun = false;
  for (const k of ktiria) {
    if (!(k.monada_simeiou > 0)) { for (const [g, s] of Object.entries(k.stoixeia ?? {})) if (s.kat === 'allaxe') ola.set(g, 'olo'); continue; }
    yparxoun = true;
    const metra = l => (Array.isArray(l) && l.length && l.length % ANA_TRIGONO === 0 ? Float32Array.from(l, v => v * k.monada_simeiou) : null);
    for (const [g, s] of Object.entries(k.stoixeia ?? {})) {
      if (s.kat !== 'allaxe') continue;
      if (s.simeio && typeof s.simeio === 'object') ola.set(g, { neo: metra(s.simeio.neo), efyge: metra(s.simeio.efyge) });
      else if (s.simeio || s.eidi?.includes('geometria')) ola.set(g, 'olo');   // σχήμα που άλλαξε χωρίς σημείο: όλο, ποτέ σιωπηλά «απαλό»
    }
  }
  return yparxoun ? ola : null;
}
