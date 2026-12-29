// Πρόχειρο 3D πάνω στη ζωντανή έκδοση (ADR-0044): τι κρύβεται, τι χρωματίζεται, και η υποχρεωτική ταινία «Πρόχειρο» με το πριν / μετά.
// Αδρανές χωρίς index.proxeiro (proxeiro_piges.js). Διαβάζεται τώρα, στο άνοιγμα του 3D, και μπαίνει στον προβολέα όταν έρθει: το κτίριο
// δεν το περιμένει. Τα GLB του είναι συνοδά πακέτα και φορτώνουν μαζί με τον όροφό τους.
import { gidLista } from './logiki.js';
import { dilosePaketo } from './mitroo_paketon.js';
import { KANALI } from './ylika.js';
import { kalymmenaMazi, valeKalypsi } from './kalypsi_finirismatos.js';
import { xromataPaketou } from './proxeiro_opsi.js';
import { simeia3d } from './proxeiro_simeia.js';
import { THESI_APALO } from './xromata_simeiou.js';

/** Θέση στο χρώμα αλλαγής του shader (ylika.js, XROMATA_ALLAGON). */
const THESI = Object.freeze({ neo: 1, efyge: 2, allaxe: 3 });
const TI = Object.freeze({ neo: 'νέο στοιχείο', allaxe: 'άλλαξε' });
const EIDI = Object.freeze({ geometria: 'γεωμετρία', idiotites: 'ιδιότητες', yliko: 'υλικό' });
const ANOIGEI = new Set(['IfcDoor', 'IfcWindow']);

/** Το κείμενο της κάρτας για ένα στοιχείο του προχείρου. simeio: 'olo', {neo, efyge}, null (δεν άλλαξε το σχήμα) ή undefined (το πακέτο δεν το λέει). */
export function perigrafiAllagis(s, f, simeio) {
  const eidi = (s.eidi ?? []).map(e => EIDI[e] ?? e).join(', ');
  const kleisti = ANOIGEI.has(s.klasi) && !f?.arth ? ' Στο πρόχειρο δείχνεται κλειστό και δεν ανοίγει.' : '';
  const pou = s.kat !== 'allaxe' || simeio === undefined ? '' : simeio === null ? ' Το σχήμα του δεν άλλαξε.' : simeio === 'olo' ? ' Άλλαξε ή μετακινήθηκε σχεδόν ολόκληρο.' : simeio.neo || simeio.efyge ? ' Το έντονο χρώμα δείχνει το σημείο.' : ' Το σχήμα του άλλαξε ελάχιστα.';
  return `Πρόχειρο: ${TI[s.kat] ?? s.kat}${s.kat === 'allaxe' && eidi ? ` (${eidi})` : ''}.${pou}${kleisti}`;
}

/** Δικοί μας πίνακες ορόφων και υλικών: η σελίδα κρατά το ευρετήριό της, και νέος προβολέας ξεκινά από το αρχικό. */
export const antigrafoEuretiriou = idx => ({ ...idx, orofoi: [...idx.orofoi], materials: [...(idx.materials ?? [])] });

/** ctx του πυρήνα → { einai(id), orofos(id), kryfa(rec), xromata(rec, xroma), apetyxe(), api (null χωρίς πρόχειρο), etoimo, katastrofi }. */
export function proxeiro3d(ctx) {
  const adranes = { einai: () => false, orofos: () => null, kryfa: () => [], xromata: () => null, apetyxe() {}, api: null, etoimo: Promise.resolve(false), katastrofi() {} };
  if (typeof ctx.idx?.proxeiro !== 'function') return adranes;
  let x = adranes, telos = false;
  const etoimo = ctx.idx.proxeiro().then(async p => { if (!p || telos) return false; x = egkatastasi(ctx, p); await x.xekina(); return true; }).catch(e => { console.warn('πρόχειρο 3D:', e); return false; });
  return {
    einai: id => x.einai(id), orofos: id => x.orofos(id), kryfa: rec => x.kryfa(rec), xromata: (rec, xroma) => x.xromata(rec, xroma), apetyxe: () => x.apetyxe(), get api() { return x.api; }, etoimo,
    katastrofi() { telos = true; x.katastrofi(); },
  };
}

/** Το πρόχειρο ήρθε: μπαίνει στους ορόφους και στα συνοδά του προβολέα (ίδιοι πίνακες, τους κρατούν και άλλα εργαλεία). */
function egkatastasi(ctx, p) {
  ctx.idx.orofoi.push(...p.orofoi); ctx.SEIRA.push(...p.paketa); ctx.synoda.push(...p.synoda);
  ctx.idx.materials?.push(...p.materials);
  for (const [ly, x] of Object.entries(p.layers)) if (ctx.idx.layers) ctx.idx.layers[ly] ??= x;
  const paketa = new Set(p.paketa), feats = new Map();   // πακέτο → τα στοιχεία του
  const orofosTou = new Map(ctx.synoda.filter(s => paketa.has(s.paketo)).map(s => [s.paketo, s.me[0]]));
  const allagi = gid => (Object.hasOwn(p.stoixeia, gid) ? p.stoixeia[gid] : null);
  /** Όσα δεν δείχνει κανένα GLB του προχείρου: έφυγαν, ή έμειναν χωρίς γεωμετρία. */
  const fevgoun = new Set(Object.entries(p.stoixeia).filter(([, s]) => s.kat === 'efyge' || (s.kat === 'allaxe' && !s.sto_glb)).map(([g]) => g));
  /** Το σημείο αλλαγής ενός στοιχείου του 3D. Στοιχείο που κινείται (arth) βάφεται όλο: το σημείο δεν θα ακολουθούσε την κίνηση. */
  const simeio = (gid, f) => (!p.simeia ? undefined : f?.arth && p.simeia.has(gid) ? 'olo' : p.simeia.get(gid) ?? null);
  const simeia = p.simeia && simeia3d(ctx, p.simeia);
  let prin = false, xromata = true, apetyxe = false, tainia = null;
  const energo = () => !prin && !apetyxe;

  const katastasi = () => { ctx.kleistaPaketa = energo() ? null : paketa; for (const [id, f] of feats) dilosePaketo(id, energo() ? f : []); };

  function vapse(rec) {
    if (!rec?.kat?.valeAllagi) return;
    rec.feats.forEach((f, i) => {
      const gid = gidLista(f?.gid).find(allagi), s = gid && allagi(gid), x = s?.kat === 'allaxe' ? simeio(gid, f) : undefined;
      rec.kat.valeAllagi(i, s && xromata && !apetyxe ? (x === undefined || x === 'olo' ? THESI[s.kat] ?? 0 : THESI_APALO) : 0);
    });
    simeia?.deixe(rec.id, xromata && !apetyxe);
    if (paketa.has(rec.id)) kalypse(rec);
  }
  /** Το δάπεδο του προχείρου έχει συχνά την πλάκα του στον όροφο: χωρίς χρώματα αλλαγών σβήνει από μακριά όπως εκεί. Με χρώματα μένει, για να φαίνεται η αλλαγή. */
  function kalypse(rec) {
    if (!rec.kalypsi?.some(e => e.finirisma)) return;
    const o = ctx.FL.get(orofosTou.get(rec.id)), menoun = xromata ? [] : (o?.kalypsi ?? []).filter(e => !gidLista(o.feats[e.id]?.gid).some(allagi));
    valeKalypsi(rec, kalymmenaMazi(rec.kalypsi, menoun));
  }
  function fortosi(rec) {
    if (paketa.has(rec.id)) {
      for (const f of rec.feats) {
        const gid = gidLista(f?.gid).find(allagi);
        if (gid) f.idiotites = { psets: p.idiotites[gid], perigrafi: perigrafiAllagis(allagi(gid), f, simeio(gid, f)) };
      }
      feats.set(rec.id, rec.feats);
      dilosePaketo(rec.id, energo() ? rec.feats : []);
    }
    simeia?.vale(rec, paketa.has(rec.id) ? ['neo', 'efyge'] : ['efyge']);
    vapse(rec);
    for (const p of ctx.FL.values()) if (p.kat && orofosTou.get(p.id) === rec.id) kalypse(p);   // ήρθε ο όροφος μετά το πρόχειρό του
  }
  ctx.anaFortosi.push(fortosi);

  /** Το στοιχείο της εγκεκριμένης έκδοσης με αυτό το GlobalId, αν ήρθε ο όροφός του. */
  function palio(gid) {
    for (const rec of ctx.FL.values()) if (!paketa.has(rec.id)) { const f = rec.feats.find(x => gidLista(x?.gid).includes(gid)); if (f) return f; }
    return null;
  }

  /** Ό,τι έκρυψε ή απομόνωσε ο χρήστης ισχύει για το ίδιο στοιχείο και στην άλλη όψη: από τα παλιά στα νέα, ή αντίστροφα. */
  function metaferoKryfa(sePaketa) {
    const kryfa = new Map(), se = [];
    for (const rec of ctx.FL.values()) if (rec.kat) rec.feats.forEach((f, i) => {
      const gid = gidLista(f?.gid).find(g => allagi(g)?.kat === 'allaxe');
      if (gid && paketa.has(rec.id) === sePaketa) se.push([rec, i, gid]); else if (gid) kryfa.set(gid, rec.kat.kryfoXristi(i));
    });
    for (const [rec, i, gid] of se) if (kryfa.has(gid)) rec.kat.set(i, KANALI.kryfo, kryfa.get(gid));
  }

  async function allaxe() {
    katastasi();
    for (const rec of ctx.FL.values()) vapse(rec);
    tainia?.grapse();
    ctx.zitaSxediasi?.();
    await ctx.enimerosi?.();
  }

  const api = {
    /** true = η εγκεκριμένη έκδοση («Πριν»), false = με τις αλλαγές («Μετά»). Χωρίς όρισμα: η τρέχουσα. */
    prin(on) { if (on === undefined) return prin; if (!apetyxe && prin !== !!on) { prin = !!on; metaferoKryfa(!prin); ctx.epilogi?.katharise?.(); return allaxe().then(() => prin); } return prin; },
    /** Χρώματα αλλαγών: πράσινο νέο, κόκκινο έφυγε, κίτρινο άλλαξε (απαλό, με έντονο το σημείο). */
    xromata(on) { if (on !== undefined) { xromata = !!on; for (const rec of ctx.FL.values()) vapse(rec); tainia?.grapse(); ctx.zitaSxediasi?.(); } return xromata; },
    katastasi: () => ({ prin, xromata, apetyxe, ora: p.ora, synopsi: { ...p.synopsi }, simeia: !!p.simeia }),
  };
  if (ctx.canvas?.parentElement) import('./proxeiro_tainia.js').then(m => { if (!ctx.signal?.aborted) tainia = m.proxeiroTainia(ctx.canvas.parentElement, api, ctx.signal); }, e => { console.warn('ταινία προχείρου:', e); return apotyxia(); });

  /** Χωρίς ένα κομμάτι, ή χωρίς την ταινία, δεν φαίνεται κανένα: μισό πρόχειρο θα έδειχνε κτίριο που δεν υπάρχει. */
  function apotyxia() { if (apetyxe) return null; apetyxe = true; return allaxe(); }

  return {
    xekina: allaxe,
    einai: id => paketa.has(String(id)),
    /** Ο όροφος του κτιρίου στον οποίο ανήκει ένα κομμάτι του προχείρου, ή null. */
    orofos: id => orofosTou.get(String(id)) ?? null,
    /**
     * Οι θέσεις των στοιχείων ενός ορόφου που κρύβει τώρα το πρόχειρο. Αλλαγμένο στοιχείο κρύβεται όταν φαίνεται το νέο του, ή όταν το νέο
     * του πήγε σε άλλον όροφο· όσο κατεβαίνει, μένει το παλιό. Ενωμένο στοιχείο μόνο όταν φεύγουν όλα τα GlobalId του.
     */
    kryfa(rec) {
      if (!energo()) return [];
      const gids = new Set(fevgoun);
      for (const [id, f] of feats) {
        const r = ctx.FL.get(id);
        if (r?.kat && (r.group?.visible !== false || orofosTou.get(id) !== rec.id)) for (const x of f) for (const g of gidLista(x?.gid)) gids.add(g);
      }
      return rec.feats.flatMap((f, i) => { const g = gidLista(f?.gid); return g.length && g.every(x => gids.has(x)) ? [i] : []; });
    },
    /** Οι θέσεις χρώματος όψης των στοιχείων ενός πακέτου του προχείρου· null για όροφο της εγκεκριμένης έκδοσης. */
    xromata: (rec, xroma) => (paketa.has(rec.id) ? xromataPaketou({ feats: rec.feats, allagi, xroma, orofos: ctx.FL.get(orofosTou.get(rec.id))?.feats, palio, allaXromata: p.allaXromata }) : null),
    apetyxe: apotyxia,
    api,
    katastrofi() { const i = ctx.anaFortosi.indexOf(fortosi); if (i >= 0) ctx.anaFortosi.splice(i, 1); simeia?.katastrofi(); tainia?.katastrofi(); },
  };
}
