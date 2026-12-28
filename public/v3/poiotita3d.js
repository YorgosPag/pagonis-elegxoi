// «Ποιότητα 3D»: συνδέει τη λογική του proypologismos.js με τον viewer. Ρωτούν οι ακμές (emfanisi.js), η προστασία της κίνησης (apodosi.js), ο αχνός
// όροφος (fantasmata.js), η ρεαλιστική (realistiki.js) και η εξαγωγή (exagogi_opsis.js, που βγάζει πάντα πλήρη εικόνα).
import { ONOMATA_POIOTITAS, POIOTITES3D, PROEPILOGES_PROYPOLOGISMOU, diavasePoiotita, epilogiPoiotitas, katigoriaSyskevis, xoroynAkmes } from './proypologismos.js';

export const KLEIDI_POIOTITAS = 'v3-poiotita';
const REALISTIKI = Object.freeze({ elafria: 'xamili', kanoniki: null, pliris: 'ypsili' });   // null: αποφασίζει μόνη της κατά συσκευή
/**
 * Η μνήμη της σελίδας (getItem / setItem): τη ζητά ο viewer με γεγονός πάνω στον καμβά του, τη στιγμή που ανοίγει, και απαντά το
 * mnimi-selidas.js. Έτσι η σελίδα δεν φορτώνει κανένα module 3D πριν ζητηθεί το 3D. Χωρίς απάντηση η επιλογή κρατά όσο η σελίδα.
 */
export const GEGONOS_MNIMIS = 'v3-mnimi';
function zitaMnimi(canvas) {
  const e = new CustomEvent(GEGONOS_MNIMIS, { bubbles: true, detail: { mnimi: null } });
  canvas.dispatchEvent?.(e);
  return e.detail.mnimi;
}

export function poiotita3d(ctx, { pyrines = globalThis.navigator?.hardwareConcurrency } = {}) {
  const P = { ...PROEPILOGES_PROYPOLOGISMOU, ...ctx.parametroi };
  const gl = ctx.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const syskevi = katigoriaSyskevis({ gpu: gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER), pyrines }, P);
  const mnimiSelidas = zitaMnimi(ctx.canvas);
  let keimeno = null;
  try { keimeno = mnimiSelidas?.getItem(KLEIDI_POIOTITAS); } catch { /* ο browser μπορεί να την αρνηθεί */ }
  const e = epilogiPoiotitas({ apothikevmeni: diavasePoiotita(keimeno), syskevi }, P);
  const trigona = new Map(ctx.idx.orofoi.map(o => [String(o.id), o.trigwna || 0]));
  let pliris = 0;   // εξαγωγές σε εξέλιξη
  let xorisGrammes = false;

  function kratise() { try { mnimiSelidas?.setItem(KLEIDI_POIOTITAS, JSON.stringify(e.katastasi())); } catch { /* μένει για τη συνεδρία */ } }
  function efarmose() {
    const r = REALISTIKI[e.katigoria];
    if (r) ctx.realistiki?.api.poiotita(r);
    ctx.emfanisi.efarmogi();
    ctx.ev.emit('poiotita3d', { epilogi: e.epilogi, katigoria: e.katigoria });
  }
  // άλλοι όροφοι: άλλα τρίγωνα, και στην ελαφριά οι ακμές φτιάχνονται μόνο για όσους φαίνονται
  ctx.ev.on('orofoi', () => { if (e.katigoria === 'elafria') ctx.emfanisi.efarmogi(); });

  return {
    get katigoria() { return tora(); },
    /** Ποιότητα της ρεαλιστικής που ορίζει η επιλογή· null: αποφασίζει μόνη της. */
    get realistiki() { return REALISTIKI[e.katigoria]; },
    /** Στη στάση δεν μπαίνουν ακμές: ελαφριά, και όσοι όροφοι φαίνονται είναι πολλοί. */
    xorisAkmes: () => tora() === 'elafria' && !xoroynAkmes(ctx.oratoi().reduce((s, id) => s + (trigona.get(id) ?? 0), 0), P),
    /** Από το emfanisi.js: λείπουν τώρα οι γραμμές μόνο λόγω ποιότητας; Η εξαγωγή δεν μετρά, η οθόνη μένει όπως ήταν. */
    simeiose(x) { if (pliris || x === xorisGrammes) return; xorisGrammes = x; ctx.ev.emit('xorisGrammesPoiotitas', x); },
    get xorisGrammes() { return xorisGrammes; },
    /** Από το apodosi.js, στο τέλος κάθε κίνησης. */
    kinisi: k => { if (e.kinisi(k)) { kratise(); efarmose(); } },
    /** Πλήρης εικόνα ώσπου να κληθεί το αποτέλεσμα (εξαγωγή). */
    plirisGia() {
      if (!pliris++) ctx.emfanisi.efarmogi();
      let telos = false;
      return () => { if (telos) return; telos = true; if (!--pliris && !ctx.katastrafike()) ctx.emfanisi.efarmogi(); };
    },
    /** Χωρίς όρισμα: { epilogi, katigoria }. */
    api: x => { if (x !== undefined && e.dialexe(x)) { kratise(); efarmose(); } return { epilogi: e.epilogi, katigoria: e.katigoria }; },
  };
  function tora() { return pliris ? 'pliris' : e.katigoria; }
}

/** Ο επιλογέας, στη γραμμή του 3D (grammi_epilogis.js). Στο αυτόματο γράφει και τι διάλεξε. */
export function epilogeasPoiotitas(ctx) {
  const grammi = ctx.canvas.parentElement?.querySelector('.v3-grammi-epilogis'), protypo = grammi?.querySelector('select');
  if (!protypo) return;
  const egg = ctx.canvas.ownerDocument, etiketa = egg.createElement('label'), s = egg.createElement('select');
  etiketa.textContent = 'Ποιότητα ';
  s.className = 'v3-poiotita';
  s.title = 'Ποιότητα 3D. Ελαφριά: χωρίς γραμμές όταν φαίνεται όλο το κτίριο, για αργό υπολογιστή. Πλήρης: τίποτα δεν κρύβεται όσο γυρίζει η εικόνα';
  s.style.cssText = protypo.style.cssText;
  for (const x of POIOTITES3D) { const o = egg.createElement('option'); o.value = x; o.style.cssText = protypo.options[0].style.cssText; s.append(o); }
  const deixe = () => {
    const { epilogi, katigoria } = ctx.poiotita3d.api();
    for (const o of s.options) o.textContent = ONOMATA_POIOTITAS[o.value] + (o.value === 'aytomata' && epilogi === 'aytomata' ? ` (${ONOMATA_POIOTITAS[katigoria].toLowerCase()})` : '');
    s.value = epilogi;
  };
  s.addEventListener('change', () => ctx.poiotita3d.api(s.value));
  ctx.ev.on('poiotita3d', deixe);
  deixe();
  etiketa.append(s);
  // χωρίς εξήγηση, το κτίριο χωρίς γραμμές μοιάζει με λάθος
  const simeiosi = egg.createElement('span');
  simeiosi.className = 'v3-poiotita-simeiosi';
  simeiosi.setAttribute('aria-live', 'polite');   // όχι role=status: η γραμμή επιλογής έχει ήδη τη δική της ένδειξη
  const grapse = x => { simeiosi.textContent = x ? 'χωρίς γραμμές για ταχύτητα' : ''; simeiosi.hidden = !x; };
  ctx.ev.on('xorisGrammesPoiotitas', grapse);
  grapse(ctx.poiotita3d.xorisGrammes);
  protypo.parentElement.after(etiketa, simeiosi);
}
