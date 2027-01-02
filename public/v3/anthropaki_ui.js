// 3D-ΜΕΣΑ-01, φάση 2: το ανθρωπάκι ΜΕΣΑ στο 3D, όπως το Street View / Revit «Walk». Κουμπί κάτω δεξιά πάνω στον
// καμβά: σύρσιμο και άφημα πάνω σε χώρο (IfcSpace) ⇒ «Μπες μέσα» εκεί (mesa.js). Κλικ ή Enter ⇒ στον μεγαλύτερο χώρο του
// ορόφου (πληκτρολόγιο, αφή χωρίς σύρσιμο). Μέσα: «Έξοδος» και κουμπιά κίνησης για την αφή (api.pata).
// Χωρίς χώρους στα δεδομένα του ορόφου: το κουμπί μένει ορατό αλλά ανενεργό (aria-disabled), με tooltip που λέει γιατί.
// Φτιάχνεται από τον viewer (καμία αλλαγή στη σελίδα). Τέλος με το ctx.signal (katastrofi του viewer).
import { ORIA_MATIOU, anthropaki, einaiXoros, kopseYpsos, megistosXoros, mpesMesa, mesaEnergo, urlMeYpsos, ypsosApoUrl } from './mesa.js';
import { vresAkinito } from './mesa_akinito.js';

export const KEIMENA = Object.freeze({
  lavi: 'Μπες μέσα',
  laviT: 'Μπες μέσα: σύρε το ανθρωπάκι πάνω σε χώρο του 3D (ή πάτησέ το για τον μεγαλύτερο χώρο του ορόφου)',
  laviTAkinito: 'Μπες μέσα: σύρε το ανθρωπάκι πάνω σε χώρο του 3D (ή πάτησέ το για τον μεγαλύτερο χώρο του διαμερίσματος)',
  xoris: 'Δεν υπάρχουν χώροι (IfcSpace) στα δεδομένα του ορόφου: το «Μπες μέσα» θέλει τους χώρους στην εξαγωγή του μοντέλου',
  xorisAkinito: 'Δεν βρέθηκε χώρος του διαμερίσματος στον όροφο που φαίνεται. Αν έχει κι άλλον όροφο, διάλεξέ τον.',
  denFortosan: 'Οι χώροι του μοντέλου δεν φορτώθηκαν. Δοκίμασε ξανά.',
  exodos: 'Έξοδος', exodosT: 'Έξοδος στην όψη που είχες πριν (Esc)',
  kinisi: 'Κίνηση μέσα στον χώρο',
  matia: 'Ύψος ματιού (μ.)',
  matiaT: 'Ύψος ματιού πάνω από το δάπεδο, σε μέτρα (π.χ. 1,10 για παιδί ή αμαξίδιο). Μένει στη διεύθυνση της σελίδας (?matia=).',
});

/** Πόσοι χώροι (IfcSpace με κουτί) υπάρχουν στα στοιχεία. Καθαρή λογική. */
export const plithosXoron = feats => (feats ?? []).reduce((n, f) => n + (einaiXoros(f) ? 1 : 0), 0);

/** Τα στοιχεία στα οποία ψάχνει το ανθρωπάκι: ο τρέχων όροφος πρώτα, μετά οι άλλοι που φαίνονται (με όποια σειρά δοθούν). */
export function orofoiAnazitisis(trexon, oratoi) {
  const l = (oratoi ?? []).map(String);
  return trexon == null ? l : [String(trexon), ...l.filter(id => id !== String(trexon))];
}

// κουμπιά κίνησης: [κατεύθυνση του mesa.pata, σύμβολο, ετικέτα]
export const KOUMPIA_KINISIS = Object.freeze([['mpros', 'k-velos--pano', 'Μπροστά'], ['aristera', 'k-velos--aristera', 'Αριστερά'], ['piso', '', 'Πίσω'], ['dexia', 'k-velos--dexia', 'Δεξιά']]);

export function anthropakiUI(ctx) {
  const { canvas, ev, signal } = ctx, goneas = canvas?.parentElement, egg = canvas?.ownerDocument;
  if (!goneas || !egg) return { katastrofi() {} };
  // ο mesa.js μιλά με τη διεπαφή του viewer (kamera, eswteriko)· εδώ, πριν φτιαχτεί το v3, την ίδια από το ctx
  const v3 = { kamera: ctx.ploigisi.api, get eswteriko() { return { camera: ctx.camera }; } };
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  // ADR-0017: κουμπιά = .k-btn .k-btn--pykno του koino.css (32 px, 44 px = --touch με pointer:coarse, WCAG 2.5.8)·
  // εδώ μόνο ό,τι χρειάζεται πάνω στο 3D (σκιά, πλάτος των τετράγωνων κουμπιών, καμία χειρονομία του browser)
  const KL_KOUMPI = 'k-btn k-btn--pykno';
  const koumpiStyl = { minWidth: 'max(32px, var(--stoxos-afis, 0px))', boxShadow: 'var(--sk-2)', touchAction: 'none' };
  // ύψος ματιού από το ?matia= (κομμένο στα όρια, ctx.oriaMatiou ή ORIA_MATIOU)· αλλάζει ζωντανά από το πεδίο
  const oria = ctx.oriaMatiou ?? ORIA_MATIOU, dv = egg.defaultView;
  let ypsos = ypsosApoUrl(dv?.location?.search, oria);
  const xondro = !!egg.defaultView?.matchMedia?.('(pointer: coarse)')?.matches;
  if (xondro) koumpiStyl.minWidth = 'var(--touch)';   // WCAG 2.5.8

  const riza = el('div', 'v3-mesa');
  Object.assign(riza.style, { position: 'absolute', right: '10px', bottom: '10px', zIndex: '3', display: 'flex', gap: '6px', alignItems: 'flex-end' });
  const lavi = el('button', `v3-mesa-anthropaki ${KL_KOUMPI}`, '🚶');
  lavi.type = 'button'; lavi.setAttribute('aria-label', KEIMENA.lavi);
  Object.assign(lavi.style, koumpiStyl, { fontSize: 'calc(var(--fs-body) * 1.25)', cursor: 'grab' });

  const mesa = el('div', 'v3-mesa-mesa'); mesa.hidden = true;
  mesa.setAttribute('role', 'group'); mesa.setAttribute('aria-label', KEIMENA.kinisi);
  Object.assign(mesa.style, { display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: '4px', alignItems: 'center' });
  const exodos = el('button', `v3-mesa-exodos ${KL_KOUMPI}`, KEIMENA.exodos);
  exodos.type = 'button'; exodos.title = KEIMENA.exodosT; exodos.setAttribute('aria-keyshortcuts', 'Escape');
  Object.assign(exodos.style, koumpiStyl);
  const thesi = { mpros: '2 / 1', aristera: '1 / 2', piso: '2 / 3', dexia: '3 / 2' };
  const kinisi = KOUMPIA_KINISIS.map(([kat, pros, etik]) => {
    const b = el('button', `v3-mesa-kinisi ${KL_KOUMPI}`);
    b.append(el('span', `k-velos ${pros}`));   // το ένα βέλος, koino.css
    b.type = 'button'; b.dataset.kat = kat; b.setAttribute('aria-label', etik); b.title = etik;
    Object.assign(b.style, koumpiStyl, { padding: '0', gridColumn: thesi[kat].split(' / ')[0], gridRow: thesi[kat].split(' / ')[1] });
    return b;
  });
  Object.assign(exodos.style, { gridColumn: '1 / 4', gridRow: '4' });
  const matiaEtik = el('label', 'v3-mesa-matia');
  Object.assign(matiaEtik.style, { gridColumn: '1 / 4', gridRow: '5', display: 'flex', gap: '4px', alignItems: 'center',
    font: 'var(--fw-regular) var(--fs-xs)/1.2 var(--font)', color: 'var(--ink)', background: 'var(--card)', border: '1px solid var(--line)',
    borderRadius: 'var(--r-sm)', padding: '2px var(--sp-2)', boxShadow: 'var(--sk-1)' });
  matiaEtik.title = KEIMENA.matiaT;
  const matia = el('input', 'v3-mesa-matia-timi k-pedio');
  matia.type = 'number'; matia.min = String(oria.min); matia.max = String(oria.max); matia.step = '0.05';
  matia.value = ypsos.toFixed(2); matia.setAttribute('aria-label', KEIMENA.matia);
  Object.assign(matia.style, { width: '4.5em' });   // ύψος, γραμματοσειρά, εστίαση: .k-pedio (44 px με pointer:coarse)
  matiaEtik.append(KEIMENA.matia, matia);
  mesa.append(...kinisi, exodos, matiaEtik);
  // μέσα στο 3D ο καμβάς παίρνει τα σύρματα (ματιά)· τα κουμπιά μας δεν τα δίνουν στην πλοήγηση
  for (const t of ['pointerdown', 'wheel']) riza.addEventListener(t, e => e.stopPropagation(), { signal });
  riza.append(mesa, lavi);
  goneas.append(riza);

  /** νέο ύψος ματιού (κομμένο στα όρια): ζωντανά στην κάμερα αν είσαι μέσα, στο πεδίο και στο ?matia= του URL. */
  function orisYpsos(v, { url = true } = {}) {
    ypsos = kopseYpsos(v, oria);
    matia.value = ypsos.toFixed(2);
    api?.orisYpsos?.(ypsos);
    if (url && dv?.history?.replaceState && dv.location) {
      try { dv.history.replaceState(dv.history.state, '', urlMeYpsos(dv.location.search, ypsos) + (dv.location.hash ?? '')); } catch { /* file:// κ.λπ. */ }
    }
    return ypsos;
  }
  matia.addEventListener('change', () => orisYpsos(matia.value), { signal });
  matia.addEventListener('input', () => { const n = Number(String(matia.value).replace(',', '.')); if (matia.value !== '' && Number.isFinite(n) && n >= oria.min && n <= oria.max) { ypsos = n; api?.orisYpsos?.(n); } }, { signal });

  // --- διαθεσιμότητα: χώροι στους ορόφους που φαίνονται
  // 3D-ΜΕΣΑ-01: οι χώροι του χωριστού GLB (xoroi3d.js) μπαίνουν μετά τα στοιχεία του ορόφου, όταν έχουν φορτωθεί.
  const feats = id => {
    const fo = ctx.FL.get(String(id))?.feats ?? [], xo = ctx.xoroi?.featsOrofou?.(id) ?? [];
    return xo.length ? [...fo, ...xo] : fo;
  };
  const oratoi = () => orofoiAnazitisis(ctx.orofos, typeof ctx.oratoi === 'function' ? ctx.oratoi() : [ctx.orofos]);
  // ΜΕΣΑ-ΜΕΛ-01: η σελίδα μελέτης δίνει το ακίνητό της (r.akinito): το κλικ μένει μέσα σε αυτό. Χωρίς ακίνητο
  // (σελίδα ελέγχων): ο μεγαλύτερος χώρος του ορόφου. Μόνο όροφοι που φαίνονται (μεζονέτα με ένα επίπεδο)· τα δωμάτια
  // (IfcSpace του χωριστού GLB δωματίων) έρχονται μετά το άνοιγμα, γι' αυτό διαβάζονται στο κλικ.
  const kwdSelidas = ctx.r?.akinito?.kwd ?? null;
  function xorosKlik() {
    if (!kwdSelidas) { const fs = vresFeats(); return { fs, xoros: megistosXoros(fs) }; }
    const domatia = ctx.r.akinito.domatia?.() ?? [];
    const orofoi = new Map(oratoi().map(id => [id, [...feats(id), ...domatia.filter(f => String(f?.f) === id)]]));
    const h = vresAkinito(orofoi, kwdSelidas);
    return h ? { fs: orofoi.get(h.orofos), xoros: h.xoros } : { fs: [], xoros: null };
  }
  let diathesimo = false;
  function enimerose() {
    diathesimo = oratoi().some(id => plithosXoron(feats(id)) > 0) || (!!ctx.xoroi?.energo && ctx.xoroi.katastasi() !== 'etoimo');
    lavi.setAttribute('aria-disabled', String(!diathesimo));   // όχι disabled: το tooltip να φαίνεται και να εστιάζεται
    lavi.title = !diathesimo ? KEIMENA.xoris : kwdSelidas ? KEIMENA.laviTAkinito : KEIMENA.laviT;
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
  const off = anthropaki(v3, { lavi, canvas, feats: () => (diathesimo ? vresFeats() : []), otanMpei: mpike, otanVgei: vgike, ypsos: () => ypsos });

  // κλικ / Enter χωρίς σύρσιμο: στον μεγαλύτερο χώρο του ορόφου ή του ακινήτου (xorosKlik)· μετά από σύρσιμο το κλικ αγνοείται
  let arxi = null, syrthike = false;
  // 3D-ΜΕΣΑ-01: με το πιάσιμο του ανθρωπάκου ξεκινά (lazy) η φόρτωση των χώρων, αν δεν έχει γίνει
  lavi.addEventListener('pointerdown', e => { arxi = [e.clientX, e.clientY]; syrthike = false; if (ctx.xoroi?.energo) ctx.xoroi.fortose(); }, { signal });
  // και στο έγγραφο (ΑΝΘΡ-ΣΥΡΣΗ): χωρίς pointer capture η κίνηση πάει στον καμβά· σύρση πίσω στο κουμπί ≠ κλικ
  const kinithike = e => { if (arxi && Math.hypot(e.clientX - arxi[0], e.clientY - arxi[1]) > 5) syrthike = true; };
  lavi.addEventListener('pointermove', kinithike, { signal });
  egg?.addEventListener?.('pointermove', kinithike, { capture: true, signal });
  // ΜΕΣΑ-ΜΕΛ-01: το κλικ δεν μένει βουβό στη σελίδα μελέτης· η αιτία στο μήνυμα του 3D (minima_3d.js)
  const exigise = keimeno => { if (kwdSelidas) ctx.minima?.deixe?.(keimeno); };
  lavi.addEventListener('click', e => {
    e.stopPropagation();
    const htan = syrthike; syrthike = false; arxi = null;
    if (htan || mesaEnergo(v3)) return;
    if (!diathesimo) { exigise(KEIMENA.xoris); return; }
    if (ctx.xoroi?.energo && ctx.xoroi.katastasi() !== 'etoimo') { ctx.xoroi.fortose().then(ok => { if (ok) lavi.click?.(); else if (!signal?.aborted) exigise(KEIMENA.denFortosan); }); return; }
    const { fs, xoros } = xorosKlik();
    if (xoros == null) { exigise(KEIMENA.xorisAkinito); return; }
    const a = mpesMesa(v3, { canvas, feats: fs, xoros, ypsos, otanVgei: vgike });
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
    const a = mpesMesa(v3, { canvas, feats: fs, xoros: kal, simeio: [x, z], ypsos, otanVgei: vgike });
    if (a) mpike(a, { xorisEstiasi: true });
    return !!a;
  }

  // 3D-ΜΕΣΑ-01 φάση 4: «Μπες μέσα» ανά ακίνητο (κωδικός = Name του IfcSpace του ακινήτου). Ψάχνει στους φορτωμένους
  // ορόφους (ο όροφος `orofos` φορτώνεται πρώτα, αν δοθεί), πηγαίνει στον όροφο του ακινήτου και μπαίνει στο μεγαλύτερο δωμάτιο.
  const vres = (kwd, protos = ctx.orofos) => vresAkinito([...ctx.FL.keys()].map(id => [id, feats(id)]), kwd, protos);
  async function akinito(kwd, { orofos = null } = {}) {
    if (orofos != null) await ctx.valeOrofo?.(orofos);
    if (ctx.xoroi?.energo) await ctx.xoroi.fortose();   // lazy: οι χώροι μόνο όταν ζητηθεί «Μπες μέσα»
    const h = vres(kwd, orofos ?? ctx.orofos);
    if (!h) return false;
    if (h.orofos !== ctx.orofos) await ctx.valeOrofo?.(h.orofos);
    const fs = feats(h.orofos);
    const a = mpesMesa(v3, { canvas, feats: fs, xoros: h.xoros, ypsos, otanVgei: vgike });
    if (a) mpike(a);
    return !!a;
  }

  function katastrofi() { xoris.forEach(f => f?.()); off(); api?.exodos({ epanafora: false, sigi: true }); riza.remove(); }
  signal?.addEventListener('abort', katastrofi, { once: true });
  return { katastrofi, metakinise, akinito, vres, orisYpsos, get ypsos() { return ypsos; }, get diathesimo() { return diathesimo; }, get mesa() { return !!api; } };
}
