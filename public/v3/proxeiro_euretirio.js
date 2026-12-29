// Τι προσθέτει το πρόχειρο (ADR-0044) στο ευρετήριο της ζωντανής έκδοσης. Κάθε GLB του προχείρου μπαίνει ως συνοδό πακέτο του ορόφου του
// (ADR-0027). Το ευρετήριο δεν αλλάζει εδώ. Χωρίς DOM και χωρίς three.js.
import { sha256hex } from './bytes_glb.js';
import { simeiaPaketou } from './simeia_paketou.js';

/** → {orofoi, synoda, layers, materials, ora, synopsi, paketa, stoixeia, allaXromata, idiotites, simeia}: μόνο τα νέα. @param kommati async κλειδί → {sha, json} · @param prothema πρόθεμα των id στο ευρετήριο · @param paketo κλειδί της λίστας αλλαγών. Λάθος αποτύπωμα ή μορφή: σφάλμα. */
export async function prosthikiProxeirou(idx, info, kommati, prothema, paketo, { sha256 = sha256hex } = {}) {
  const { json } = await kommati(paketo);
  const h = await sha256(new TextEncoder().encode(json));
  if (h && h !== info.kommatia[paketo]) throw new Error('το πακέτο δεν ταιριάζει με το αποτύπωμά του (sha256)');
  const { ktiria } = JSON.parse(json);
  if (!Array.isArray(ktiria) || !ktiria.length) throw new Error('άγνωστη μορφή πακέτου');

  const orofoi = [], synoda = [], yparxoun = new Set(idx.orofoi.map(o => String(o.id)));
  for (const k of ktiria) for (const o of k.orofoi) {
    const kleidi = `${k.ktirio}_${o.id}`, id = prothema + kleidi, sha = info.kommatia[kleidi];
    if (!sha) throw new Error(`λείπει το κομμάτι ${kleidi}`);
    if (!yparxoun.has(String(o.id))) throw new Error(`άγνωστος όροφος ${o.id}`);
    orofoi.push({ ...o, id, onoma: `Πρόχειρο: ${o.onoma ?? o.id}`, sha256: sha });
    synoda.push({ paketo: id, me: [String(o.id)] });
  }
  const xromata = new Map();   // υλικό → τα χρώματά του στην εγκεκριμένη έκδοση
  for (const m of idx.materials ?? []) xromata.set(m.yliko, (xromata.get(m.yliko) ?? new Set()).add(m.yliko_rgb));
  const stoixeia = Object.assign({}, ...ktiria.map(k => k.stoixeia)), epipeda = new Set((idx.materials ?? []).map(m => m.layer));
  return {
    orofoi, synoda, stoixeia, paketa: synoda.map(s => s.paketo), ora: info.ora ?? null, synopsi: info.synopsi,
    layers: Object.fromEntries(ktiria.flatMap(k => Object.entries(k.layers ?? {})).filter(([ly]) => !Object.hasOwn(idx.layers ?? {}, ly))),   // τα χρώματα της ζωντανής έκδοσης μένουν
    materials: ktiria.flatMap(k => k.materials ?? []).filter(m => !epipeda.has(m.layer)),
    allaXromata: new Set(ktiria.flatMap(k => k.materials ?? []).filter(m => xromata.has(m.yliko) && !xromata.get(m.yliko).has(m.yliko_rgb)).map(m => m.yliko)),
    idiotites: Object.assign({}, ...ktiria.map(k => k.idiotites)),
    simeia: simeiaPaketou(ktiria),
  };
}
