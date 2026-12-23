// ΜΕΛ-3D (#65), φάση 3: σύνδεση της σελίδας «Κάτοψη μελέτης» με τον viewer v3. Η σελίδα δίνει μόνο τον καμβά, τον κωδικό
// του ακινήτου (π.χ. A-DI-2.03) και τις πηγές του μοντέλου (window.MELETI3D από το meleti-fortotis.js, ίδιες με τη σελίδα
// ελέγχων, montela_piges.js). Ο όροφος του ακινήτου βρίσκεται από το GLB των χώρων (IfcSpace με `kod` = κωδικός, πεδίο `f`
// = όροφος), με έλεγχο sha256 έναντι του ευρετηρίου· ύστερα ανοίγει ΜΟΝΟ αυτός ο όροφος με κουτί τομής (meleti3d.js).
// Κ-099: μία πηγή (το IFC)· καμία δεύτερη γεωμετρία και κανένα αντίγραφο λειτουργιών του v3 μέσα στο meleti.html.
import { anoixeMeleti3d } from './meleti3d.js';
import { einaiTouAkinitou, vresAkinito } from './mesa_akinito.js';
import { featuresGlb, seBytes, sha256hex } from './bytes_glb.js';
import { KLEIDI_XORON } from './xoroi3d.js';

export const MINIMATA = Object.freeze({
  xorisPiges: 'Το 3D θέλει σύνδεση: δεν βρέθηκαν οι πηγές του μοντέλου.',
  xorisMontelo: 'Το έργο δεν έχει ακόμη μοντέλο 3D στη βάση.',
  xorisXorous: 'Το μοντέλο δεν έχει χώρους (IfcSpace): δεν βρίσκεται ο όροφος του ακινήτου.',
  akeraio: 'Οι χώροι του μοντέλου δεν ήρθαν ακέραιοι (sha256).',
  xorisAkinito: kwd => `Ο χώρος του ακινήτου ${kwd} δεν υπάρχει στο μοντέλο.`,
});

/** Οι χώροι του GLB χώρων ανά όροφο (πεδίο `f`): Map id → feats (με fid = θέση στο GLB, όπως το xoroi3d.js). */
export function xoroiAnaOrofo(features) {
  const m = new Map();
  (Array.isArray(features) ? features : []).forEach((ft, i) => {
    if (ft?.f == null) return;
    const id = String(ft.f);
    if (!m.has(id)) m.set(id, []);
    m.get(id).push({ ...ft, fid: i });
  });
  return m;
}

/**
 * Φόρτωση με μνήμη μόνο για το GLB των χώρων: η σελίδα το διαβάζει για να βρει τον όροφο και ο v3 το ξαναζητά όταν
 * ανάψουν οι χώροι· μία ανάγνωση από τη βάση (όριο λήψεων του Spark). Οι όροφοι περνούν όπως είναι.
 */
export function fortosiMeMnimi(pigi) {
  let xoroi = null;
  return id => {
    if (String(id) !== KLEIDI_XORON) return pigi(id);
    if (!xoroi) xoroi = Promise.resolve().then(() => pigi(id)).catch(e => { xoroi = null; throw e; });
    return xoroi;
  };
}

/**
 * Ο όροφος και οι χώροι του ακινήτου από το GLB χώρων. → {ok: true, orofos, xoroiFeats} ή {ok: false, minima}.
 * @param {{euretirio, fortosi, kwd}} r
 */
export async function vresOrofoAkinitou({ euretirio, fortosi, kwd } = {}) {
  const sha = euretirio?.xoroi?.sha256;
  if (!sha) return { ok: false, minima: MINIMATA.xorisXorous };
  const { u } = await seBytes(await fortosi(KLEIDI_XORON));
  const h = await sha256hex(u);
  if (h === null || h !== sha) return { ok: false, minima: MINIMATA.akeraio };   // κλειστό: χωρίς έλεγχο δεν δείχνει τίποτα
  const ana = xoroiAnaOrofo(featuresGlb(u));
  const gnostoi = new Set((euretirio.orofoi || []).map(o => String(o.id)));
  const v = vresAkinito([...ana].filter(([id]) => gnostoi.has(id)), kwd);
  if (!v) return { ok: false, minima: MINIMATA.xorisAkinito(String(kwd ?? '').trim()) };
  return { ok: true, orofos: v.orofos, xoroiFeats: ana.get(v.orofos) };
}

/**
 * Ανοίγει το 3D του ακινήτου στον καμβά.
 * @param {HTMLCanvasElement} canvas
 * @param {{piges: {index, pigi}, kwd: string, perithorio?, orofi?, xromata?, dimiourgia?}} r
 * @returns {Promise<{ok: true, v3, kouti, xoroi, orofos, diakoptis} | {ok: false, minima: string}>}
 */
export async function anoixeMeletiSelida(canvas, r = {}) {
  const { piges, kwd } = r;
  if (!piges || typeof piges.index !== 'function' || typeof piges.pigi !== 'function') return { ok: false, minima: MINIMATA.xorisPiges };
  try {
    const euretirio = await piges.index();
    if (!euretirio?.orofoi?.length) return { ok: false, minima: MINIMATA.xorisMontelo };
    const fortosi = fortosiMeMnimi(id => piges.pigi(id));
    const o = await vresOrofoAkinitou({ euretirio, fortosi, kwd });
    if (!o.ok) return o;
    const a = await anoixeMeleti3d(canvas, {
      euretirio, fortosi, orofos: o.orofos, einaiTouAkinitou: einaiTouAkinitou(kwd), xoroiFeats: o.xoroiFeats,
      perithorio: r.perithorio, orofi: r.orofi, xromata: r.xromata, dimiourgia: r.dimiourgia,
    });
    return a.ok ? { ...a, orofos: o.orofos } : a;
  } catch (e) {
    return { ok: false, minima: `Το 3D δεν άνοιξε: ${e?.message ?? e}` };
  }
}

export const KEIMENA = Object.freeze({
  fortosi: 'Φόρτωση του 3D του ακινήτου από το μοντέλο IFC…',
  sxhmatiko: 'Σχηματικό 3D (έπιπλα, Η/Μ)',
  sxhmatikoT: 'Το προσωρινό σχηματικό 3D της μελέτης, με έπιπλα και Η/Μ (ΜΕΛ-3D #65: μεταβατικό)',
});

/**
 * Η θέση του v3 στη σελίδα μελέτης: ένα πλαίσιο με καμβά μέσα στο `goneas` (π.χ. #stage), που ανοίγει το 3D την πρώτη
 * φορά που φαίνεται (lazy: κανένα GLB πριν πατηθεί «3D»). Το κέλυφος καλεί μόνο deixe(true|false).
 * otanSxhmatiko(): το κουμπί προς το παλιό σχηματικό 3D (μεταβατικό, όσο τα έπιπλα και τα Η/Μ δεν είναι στο IFC).
 * → { deixe(on), katastasi() } · katastasi: 'adrano' | 'fortonei' | 'etoimo' | 'sfalma'.
 */
export function plaisioMeleti3d(doc, { goneas, piges, kwd, otanSxhmatiko = null, anoixe = anoixeMeletiSelida } = {}) {
  let pl = null, kat = 'adrano', apot = null;
  function stise() {
    pl = doc.createElement('div');
    pl.className = 'meleti-v3'; pl.hidden = true;
    pl.style.cssText = 'position:absolute;inset:0;z-index:1';
    const c = doc.createElement('canvas');
    c.style.cssText = 'display:block;width:100%;height:100%';
    c.setAttribute('aria-label', `3D του ακινήτου ${String(kwd ?? '').trim()} από το μοντέλο IFC`);
    const m = doc.createElement('p');
    m.className = 'meleti-v3-minima'; m.setAttribute('role', 'status');
    m.style.cssText = 'position:absolute;left:12px;bottom:12px;margin:0;max-width:60%';
    pl.append(c, m);
    if (typeof otanSxhmatiko === 'function') {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'meleti-v3-sxhmatiko'; b.textContent = KEIMENA.sxhmatiko; b.title = KEIMENA.sxhmatikoT;
      b.style.cssText = 'position:absolute;right:12px;bottom:12px';
      b.onclick = () => otanSxhmatiko();
      pl.append(b);
    }
    goneas.append(pl);
    return { c, m };
  }
  async function ksekina(c, m) {
    kat = 'fortonei'; m.textContent = KEIMENA.fortosi;
    apot = await anoixe(c, { piges, kwd });
    if (apot.ok) { kat = 'etoimo'; m.textContent = ''; } else { kat = 'sfalma'; m.textContent = apot.minima; }
    return apot;
  }
  return {
    deixe(on) {
      if (!on) { if (pl) pl.hidden = true; return null; }
      if (!pl) { const { c, m } = stise(); pl.hidden = false; return ksekina(c, m); }
      pl.hidden = false;
      return null;
    },
    katastasi: () => kat,
    apotelesma: () => apot,
  };
}
