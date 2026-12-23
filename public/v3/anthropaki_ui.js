// 3D-ΜΕΣΑ-01 (#44), φάση 2: το ανθρωπάκι ΜΕΣΑ στο 3D, όπως το Street View / Revit «Walk». Κουμπί κάτω δεξιά πάνω στον
// καμβά: σύρσιμο και άφημα πάνω σε χώρο (IfcSpace) ⇒ «Μπες μέσα» εκεί (mesa.js). Κλικ ή Enter ⇒ στον μεγαλύτερο χώρο του
// ορόφου (πληκτρολόγιο, αφή χωρίς σύρσιμο). Μέσα: «Έξοδος» και κουμπιά κίνησης για την αφή (api.pata).
// Χωρίς χώρους στα δεδομένα του ορόφου: το κουμπί μένει ορατό αλλά ανενεργό (aria-disabled), με tooltip που λέει γιατί.
// Φτιάχνεται από τον viewer (καμία αλλαγή στη σελίδα). Τέλος με το ctx.signal (katastrofi του viewer).
import { anthropaki, einaiXoros, megistosXoros, mpesMesa, mesaEnergo } from './mesa.js';
import { vresAkinito } from './mesa_akinito.js';

export const KEIMENA = Object.freeze({
  lavi: 'Μπες μέσα',
  laviT: 'Μπες μέσα: σύρε το ανθρωπάκι πάνω σε χώρο του 3D (ή πάτησέ το για τον μεγαλύτερο χώρο του ορόφου)',
  xoris: 'Δεν υπάρχουν χώροι (IfcSpace) στα δεδομένα του ορόφου: το «Μπες μέσα» θέλει τους χώρους στην εξαγωγή του μοντέλου',
  exodos: 'Έξοδος', exodosT: 'Έξοδος στην όψη που είχες πριν (Esc)',
  kinisi: 'Κίνηση μέσα στον χώρο',
});

/** Πόσοι χώροι (IfcSpace με κουτί) υπάρχουν στα στοιχεία. Καθαρή λογική. */
export const plithosXoron = feats => (feats ?? []).reduce((n, f) => n + (einaiXoros(f) ? 1 : 0), 0);

/** Τα στοιχεία στα οποία ψάχνει το ανθρωπάκι: ο τρέχων όροφος πρώτα, μετά οι άλλοι που φαίνονται (με όποια σειρά δοθούν). */
export function orofoiAnazitisis(trexon, oratoi) {
  const l = (oratoi ?? []).map(String);
  return trexon == null ? l : [String(trexon), ...l.filter(id => id !== String(trexon))];
}

// κουμπιά κίνησης: [κατεύθυνση του mesa.pata, σύμβολο, ετικέτα]
export const KOUMPIA_KINISIS = Object.freeze([['mpros', '▲', 'Μπροστά'], ['aristera', '◀', 'Αριστερά'], ['piso', '▼', 'Πίσω'], ['dexia', '▶', 'Δεξιά']]);

export function anthropakiUI(ctx) {
  const { canvas, ev, signal } = ctx, goneas = canvas?.parentElement, egg = canvas?.ownerDocument;
  if (!goneas || !egg) return { katastrofi() {} };
  // ο mesa.js μιλά με τη διεπαφή του viewer (kamera, eswteriko)· εδώ, πριν φτιαχτεί το v3, την ίδια από το ctx
  const v3 = { kamera: ctx.ploigisi.api, get eswteriko() { return { camera: ctx.camera }; } };
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const koumpiStyl = { font: '600 13px/1.2 system-ui, sans-serif', minHeight: '32px', minWidth: '32px', padding: '0 10px', borderRadius: '6px',
    border: '1px solid rgba(0,0,0,.25)', background: '#fff', color: '#123', cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,.2)', touchAction: 'none' };
  const xondro = !!egg.defaultView?.matchMedia?.('(pointer: coarse)')?.matches;
  if (xondro) Object.assign(koumpiStyl, { minHeight: '44px', minWidth: '44px' });   // WCAG 2.5.5

  const riza = el('div', 'v3-mesa');
  Object.assign(riza.style, { position: 'absolute', right: '10px', bottom: '10px', zIndex: '3', display: 'flex', gap: '6px', alignItems: 'flex-end' });
  const lavi = el('button', 'v3-mesa-anthropaki', '🚶');
  lavi.type = 'button'; lavi.setAttribute('aria-label', KEIMENA.lavi);
  Object.assign(lavi.style, koumpiStyl, { fontSize: '20px', cursor: 'grab' });

  const mesa = el('div', 'v3-mesa-mesa'); mesa.hidden = true;
  mesa.setAttribute('role', 'group'); mesa.setAttribute('aria-label', KEIMENA.kinisi);
  Object.assign(mesa.style, { display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: '4px', alignItems: 'center' });
  const exodos = el('button', 'v3-mesa-exodos', KEIMENA.exodos);
  exodos.type = 'button'; exodos.title = KEIMENA.exodosT; exodos.setAttribute('aria-keyshortcuts', 'Escape');
  Object.assign(exodos.style, koumpiStyl);
  const thesi = { mpros: '2 / 1', aristera: '1 / 2', piso: '2 / 3', dexia: '3 / 2' };
  const kinisi = KOUMPIA_KINISIS.map(([kat, sym, etik]) => {
    const b = el('button', 'v3-mesa-kinisi', sym);
    b.type = 'button'; b.dataset.kat = kat; b.setAttribute('aria-label', etik); b.title = etik;
    Object.assign(b.style, koumpiStyl, { padding: '0', gridColumn: thesi[kat].split(' / ')[0], gridRow: thesi[kat].split(' / ')[1] });
    return b;
  });
  Object.assign(exodos.style, { gridColumn: '1 / 4', gridRow: '4' });
  mesa.append(...kinisi, exodos);
  // μέσα στο 3D ο καμβάς παίρνει τα σύρματα (ματιά)· τα κουμπιά μας δεν τα δίνουν στην πλοήγηση
  for (const t of ['pointerdown', 'wheel']) riza.addEventListener(t, e => e.stopPropagation(), { signal });
  riza.append(mesa, lavi);
  goneas.append(riza);

  // --- διαθεσιμότητα: χώροι στους ορόφους που φαίνονται
  // 3D-ΜΕΣΑ-01 (#44): οι χώροι του χωριστού GLB (xoroi3d.js) μπαίνουν μετά τα στοιχεία του ορόφου, όταν έχουν φορτωθεί.
  const feats = id => {
    const fo = ctx.FL.get(String(id))?.feats ?? [], xo = ctx.xoroi?.featsOrofou?.(id) ?? [];
    return xo.length ? [...fo, ...xo] : fo;
  };
  const oratoi = () => orofoiAnazitisis(ctx.orofos, typeof ctx.oratoi === 'function' ? ctx.oratoi() : [ctx.orofos]);
  let diathesimo = false;
  function enimerose() {
    diathesimo = oratoi().some(id => plithosXoron(feats(id)) > 0) || (!!ctx.xoroi?.energo && ctx.xoroi.katastasi() !== 'etoimo');
    lavi.setAttribute('aria-disabled', String(!diathesimo));   // όχι disabled: το tooltip να φαίνεται και να εστιάζεται
    lavi.title = diathesimo ? KEIMENA.laviT : KEIMENA.xoris;
    lavi.style.opacity = diathesimo ? '' : '0.5';
    lavi.style.cursor = diathesimo ? 'grab' : 'not-allowed';
  }

  // --- μέσα / έξω
  let api = null;
  function mpike(a, { xorisEstiasi = false } = {}) {
    api = a; lavi.hidden = true; mesa.hidden = false; mesa.style.display = 'grid';
    if (!xorisEstiasi) exodos.focus?.({ preventScroll: true });
    ev.emit?.('mesa', { energo: true, xoros: a.xoros });
  }
  function vgike() {
    api = null; mesa.hidden = true; mesa.style.display = 'none'; lavi.hidden = false;
    ev.emit?.('mesa', { energo: false });
  }
  mesa.style.display = 'none';

  // σύρσιμο: ο τρέχων όροφος πρώτα (αυτό βλέπεις από πάνω), μετά οι άλλοι που φαίνονται
  let teleftaioiFeats = null;
  const vresFeats = () => { teleftaioiFeats = oratoi().map(feats).find(f => plithosXoron(f) > 0) ?? []; return teleftaioiFeats; };
  const off = anthropaki(v3, { lavi, canvas, feats: () => (diathesimo ? vresFeats() : []), otanMpei: mpike, otanVgei: vgike });

  // κλικ / Enter χωρίς σύρσιμο: στον μεγαλύτερο χώρο του ορόφου· μετά από σύρσιμο το κλικ αγνοείται
  let arxi = null, syrthike = false;
  // 3D-ΜΕΣΑ-01 (#44): με το πιάσιμο του ανθρωπάκου ξεκινά (lazy) η φόρτωση των χώρων, αν δεν έχει γίνει
  lavi.addEventListener('pointerdown', e => { arxi = [e.clientX, e.clientY]; syrthike = false; if (ctx.xoroi?.energo) ctx.xoroi.fortose(); }, { signal });
  // και στο έγγραφο (ΑΝΘΡ-ΣΥΡΣΗ #448): χωρίς pointer capture η κίνηση πάει στον καμβά· σύρση πίσω στο κουμπί ≠ κλικ
  const kinithike = e => { if (arxi && Math.hypot(e.clientX - arxi[0], e.clientY - arxi[1]) > 5) syrthike = true; };
  lavi.addEventListener('pointermove', kinithike, { signal });
  egg?.addEventListener?.('pointermove', kinithike, { capture: true, signal });
  lavi.addEventListener('click', e => {
    e.stopPropagation();
    const htan = syrthike; syrthike = false; arxi = null;
    if (htan || !diathesimo || mesaEnergo(v3)) return;
    if (ctx.xoroi?.energo && ctx.xoroi.katastasi() !== 'etoimo') { ctx.xoroi.fortose().then(ok => ok && lavi.click?.()); return; }
    const fs = vresFeats(), xoros = megistosXoros(fs);
    if (xoros == null) return;
    const a = mpesMesa(v3, { canvas, feats: fs, xoros, otanVgei: vgike });
    if (a) mpike(a);
  }, { signal });

  exodos.addEventListener('click', e => { e.stopPropagation(); api?.exodos(); }, { signal });
  for (const b of kinisi) {
    const kat = b.dataset.kat, afise = () => api?.pata(kat, false);
    b.addEventListener('pointerdown', e => { e.preventDefault?.(); b.setPointerCapture?.(e.pointerId); api?.pata(kat, true); }, { signal });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, afise, { signal });
    // πληκτρολόγιο: ένα βήμα ανά Enter / Space (το περπάτημα με κράτημα είναι τα WASD / βέλη του mesa.js)
    b.addEventListener('click', e => { e.stopPropagation(); if (e.detail === 0) api?.vima(kat === 'mpros' ? 0.5 : kat === 'piso' ? -0.5 : 0, kat === 'dexia' ? 0.5 : kat === 'aristera' ? -0.5 : 0); }, { signal });
  }

  const xoris = [ev.on('orofoi', enimerose), ev.on('xoroi', enimerose)];   // και όταν φορτωθούν οι χώροι (xoroi3d.js)
  ctx.anaFortosi?.push(() => enimerose());
  enimerose();

  // ΣΥΓ-06 (μικρός χάρτης): μετακίνηση στο σημείο [x, z], στον μικρότερο χώρο που το περιέχει· η εστίαση μένει εκεί που είναι
  function metakinise(P) {
    if (!diathesimo || !Array.isArray(P) || !P.every(Number.isFinite)) return false;
    const fs = vresFeats(), [x, z] = P;
    let kal = null, e = Infinity;
    fs.forEach((f, i) => {
      if (!einaiXoros(f) || x < f.bb[0] || x > f.bb[3] || z < f.bb[2] || z > f.bb[5]) return;
      const em = (f.bb[3] - f.bb[0]) * (f.bb[5] - f.bb[2]);
      if (em < e) { kal = i; e = em; }
    });
    if (kal === null) return false;
    const a = mpesMesa(v3, { canvas, feats: fs, xoros: kal, simeio: [x, z], otanVgei: vgike });
    if (a) mpike(a, { xorisEstiasi: true });
    return !!a;
  }

  // 3D-ΜΕΣΑ-01 φάση 4: «Μπες μέσα» ανά ακίνητο (κωδικός = Name του IfcSpace του ακινήτου, #383). Ψάχνει στους φορτωμένους
  // ορόφους (ο όροφος `orofos` φορτώνεται πρώτα, αν δοθεί), πηγαίνει στον όροφο του ακινήτου και μπαίνει στο μεγαλύτερο δωμάτιο.
  const vres = (kwd, protos = ctx.orofos) => vresAkinito([...ctx.FL.keys()].map(id => [id, feats(id)]), kwd, protos);
  async function akinito(kwd, { orofos = null } = {}) {
    if (orofos != null) await ctx.valeOrofo?.(orofos);
    if (ctx.xoroi?.energo) await ctx.xoroi.fortose();   // lazy: οι χώροι μόνο όταν ζητηθεί «Μπες μέσα»
    const h = vres(kwd, orofos ?? ctx.orofos);
    if (!h) return false;
    if (h.orofos !== ctx.orofos) await ctx.valeOrofo?.(h.orofos);
    const fs = feats(h.orofos);
    const a = mpesMesa(v3, { canvas, feats: fs, xoros: h.xoros, otanVgei: vgike });
    if (a) mpike(a);
    return !!a;
  }

  function katastrofi() { xoris.forEach(f => f?.()); off(); api?.exodos({ epanafora: false, sigi: true }); riza.remove(); }
  signal?.addEventListener('abort', katastrofi, { once: true });
  return { katastrofi, metakinise, akinito, vres, get diathesimo() { return diathesimo; }, get mesa() { return !!api; } };
}
