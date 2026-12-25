// ΕΠΙΛ-01, σημ. 3–5: μικρή γραμμή πάνω αριστερά στο 3D (κάτω από το όνομα του ορόφου): ανάλυση επιλογής (Στοιχείο / Ομάδα / Όροφος, Navisworks
// «Selection Resolution»), εργαλείο «Παράθυρο» (plaisio.js), «Όμοια» (Revit «Select All Instances») και πόσα είναι
// επιλεγμένα· και «Ζουμ παράθυρο» (3D-ZOOM-01). Φτιάχνεται από τον viewer (καμία αλλαγή στη σελίδα), ίδια σε κάθε σελίδα που έχει τον viewer.
// ΕΙΚ-02: κάθε κουμπί παίρνει εικονίδιο Tabler από το μητρώο εντολών (mitroo_entolon.js: parathyro, omoia, zoom-kouti,
// estiasi, voitheia, pollapli), στόχο ≥ 24 px και χρώματα από τα tokens (sxediasi.js). Η «Εστίαση» μπαίνει ΜΟΝΟ όταν η σελίδα δεν
// έχει ήδη δικό της κουμπί εστίασης (#v3fit / #k2estiasi): ένα κουμπί ανά εντολή στο ίδιο 3D.
// ΜΗΝ-ΑΠΟΜ-01: «Απομόνωση» (I) της τρέχουσας επιλογής σε μικρό παράθυρο 3D (ctx.apomonose, pyrinas.js), σε ΚΑΘΕ σελίδα
// και προβολή του viewer (και στη μελέτη, Σχηματικό / Ρεαλιστικό)· μόνο αν η σελίδα δεν έχει ήδη δικό της #v3apom.
import { ANALYSEIS, ONOMATA_ANALYSIS, plithosEpilogis } from './logiki.js';
import { ariaPliktrou } from './pliktra.js';
import { eikonidioSvg } from './grammi_ergaleion.js';
import { vresEntoli } from './mitroo_entolon.js';
import { token } from './sxediasi.js';

const XORIS_KLASI = 'Χρειάζεται τον τύπο ή την κλάση IFC των στοιχείων στο μοντέλο (έρχονται με την επόμενη εξαγωγή του GLB)';

export function grammiEpilogis(ctx) {
  const { canvas, ev } = ctx, goneas = canvas.parentElement, egg = canvas.ownerDocument;
  if (!goneas || !egg) return { katastrofi() {} };
  const el = (tag, txt) => { const e = egg.createElement(tag); if (txt != null) e.textContent = txt; return e; };
  const KOUMPI = { font: 'inherit', minHeight: 'max(30px, var(--stoxos-afis, 0px))', minWidth: 'max(30px, var(--stoxos-afis, 0px))', padding: '2px 8px', border: `1px solid ${token('color', 'grammi-perigramma')}`, borderRadius: token('radius', 'koumpi'), background: 'transparent', color: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' };
  const ENERGO = token('color', 'energo'), ENERGO_K = token('color', 'energo-keimeno');
  // εισιτήριο 662: το πατημένο αλλάζει φόντο ΚΑΙ κείμενο (ζεύγος energo / energo-keimeno, ≥ 4.5:1)
  const patima = (b, nai) => { b.setAttribute('aria-pressed', String(nai)); b.style.background = nai ? ENERGO : 'transparent'; b.style.color = nai ? ENERGO_K : 'inherit'; };
  /** Εικονίδιο της εντολής `id` του μητρώου μπροστά από το κείμενο (το κείμενο σε span .v3-et)· η κλάση v3ge-<id> τη συνδέει με το μητρώο. */
  const eikonidio = (b, id) => {
    const x = vresEntoli(id); if (!x) throw new Error(`Άγνωστη εντολή «${id}».`);
    b.classList.add(`v3ge-${id === 'zoom-kouti' ? 'zoom' : id}`); b.dataset.entoli = x.id;
    if (typeof egg.createElementNS !== 'function') return b;
    const keimeno = b.textContent;
    b.textContent = '';
    b.append(eikonidioSvg(egg, x.eikonidio));
    if (keimeno && x.etiketa === 'panta') { const et = el('span', keimeno); et.className = 'v3-et'; b.append(et); }
    else if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', x.onoma);
    return b;
  };

  const grammi = el('div');
  grammi.className = 'v3-grammi-epilogis';
  grammi.setAttribute('role', 'toolbar');
  grammi.setAttribute('aria-label', 'Επιλογή στο 3D');
  Object.assign(grammi.style, {
    // κάτω από το όνομα του ορόφου· ποτέ πάνω από τον κύβο πλοήγησης (kyvos.js: 96 px + 10 px δεξιά), ούτε όταν αναδιπλώνεται
    position: 'absolute', left: '10px', top: '56px', zIndex: '3', maxWidth: 'calc(100% - 136px)',
    display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', padding: '5px 8px', borderRadius: token('radius', 'grammi'),
    background: token('color', 'grammi-fonto'), color: token('color', 'grammi-keimeno'), font: 'var(--fw-semibold) var(--fs-sm)/1.3 var(--font)', boxShadow: '0 1px 4px rgba(0,0,0,.25)',
  });

  const etiketa = el('label', 'Επιλογή ');
  const analysi = el('select');
  analysi.title = 'Ανάλυση επιλογής: τι επιλέγει ένα κλικ στο 3D';
  Object.assign(analysi.style, { ...KOUMPI, background: 'var(--on-sea-veil)' });   // ίδιο με το cssSystatikou (εισιτήριο 668)
  for (const t of ANALYSEIS) { const o = el('option', ONOMATA_ANALYSIS[t]); o.value = t; o.style.color = 'var(--ink)'; o.style.background = 'var(--paper)'; analysi.append(o); }   // ADR-0017 (εισιτήριο 659): διαβάζεται και στο σκούρο θέμα
  analysi.value = ctx.epilogi.api.analysi();
  analysi.addEventListener('change', () => ctx.epilogi.api.analysi(analysi.value));
  etiketa.append(analysi);

  const parathyro = el('button', 'Παράθυρο');
  parathyro.type = 'button';
  parathyro.title = 'Επιλογή με παράθυρο (και Shift + σύρσιμο): προς τα δεξιά = ολόκληρα μέσα, προς τα αριστερά = ό,τι ακουμπά';
  parathyro.setAttribute('aria-pressed', 'false');
  Object.assign(parathyro.style, KOUMPI); eikonidio(parathyro, 'parathyro');
  parathyro.addEventListener('click', e => { e.stopPropagation(); ctx.plaisio.ergaleio(!ctx.plaisio.ergaleio()); });

  const zoom = el('button', 'Ζουμ');
  zoom.setAttribute('aria-label', 'Ζουμ παράθυρο');
  zoom.type = 'button';
  zoom.title = 'Σύρε ορθογώνιο στο 3D: η προβολή γεμίζει με αυτό (μία φορά· Esc = ακύρωση)';
  zoom.setAttribute('aria-pressed', 'false');
  zoom.setAttribute('aria-keyshortcuts', ariaPliktrou('zoom'));
  Object.assign(zoom.style, KOUMPI); eikonidio(zoom, 'zoom-kouti');
  zoom.addEventListener('click', e => { e.stopPropagation(); ctx.plaisio.zoom?.(!ctx.plaisio.zoom()); });

  const omoia = el('button', 'Όμοια');
  omoia.type = 'button';
  Object.assign(omoia.style, KOUMPI); eikonidio(omoia, 'omoia');
  omoia.addEventListener('click', e => {
    e.stopPropagation();
    ctx.epilogi.api.omoia(ctx.leitourgia === 'one' ? 'orofos' : 'ola');   // όσοι όροφοι φαίνονται: ένας ή όλο το κτίριο
  });

  // ΣΥΓ-04: ίδια εντολή με το F (ploigisi.js / epilogi.estiasi) και με τη λίστα του «?» (pliktra.js), για την αφή
  const estiasi = el('button', 'Εστίαση');
  estiasi.type = 'button';
  estiasi.title = 'Εστίαση (F): στην επιλογή, ή σε όλα τα ορατά αν δεν υπάρχει επιλογή';
  estiasi.setAttribute('aria-keyshortcuts', 'F');
  Object.assign(estiasi.style, KOUMPI); eikonidio(estiasi, 'estiasi');
  // ΕΙΚ-02: η σελίδα έχει ήδη «Εστίαση» (ίδια εντολή, ίδιο F) ⇒ όχι δεύτερο κουμπί στο ίδιο 3D
  const diplo = !!egg.querySelector?.('#v3fit, #k2estiasi');
  estiasi.addEventListener('click', e => { e.stopPropagation(); if (!ctx.epilogi.api.estiasi?.()) ctx.ploigisi?.estiasi?.('tora'); });

  // ΜΗΝ-ΑΠΟΜ-01: η επιλογή από όπου κι αν ήρθε (3D, δέντρο, κάτοψη)· χωρίς επιλογή δείχνει μήνυμα που σβήνει μόνο του
  const apomonosi = el('button', 'Απομόνωση');
  apomonosi.type = 'button';
  Object.assign(apomonosi.style, KOUMPI); eikonidio(apomonosi, 'apomonosi');
  const diploApom = !!egg.querySelector?.('#v3apom') || typeof ctx.apomonose !== 'function';
  apomonosi.addEventListener('click', e => { e.stopPropagation(); ctx.apomonose?.(); });
  function apomonosiKatastasi() {
    const nai = !!ctx.epilogi.trexousa || !!ctx.epilogi.api.xeno?.();   // ΜΕΛ-ΕΠΙΛ-03: και το ξένο επιλεγμένο
    apomonosi.setAttribute('aria-disabled', String(!nai));   // όχι disabled: το πάτημα χωρίς επιλογή εξηγεί τι λείπει
    apomonosi.style.opacity = nai ? '' : '0.5';
    apomonosi.title = nai ? 'Απομόνωση της επιλογής σε μικρό παράθυρο 3D' : 'Επίλεξε πρώτα στοιχείο στο 3D ή στο δέντρο: δείχνεται μόνο του σε μικρό παράθυρο 3D';
  }

  const voitheia = el('button');
  voitheia.type = 'button';
  voitheia.title = 'Πλήκτρα του 3D (?)';
  voitheia.setAttribute('aria-label', 'Πλήκτρα του 3D');
  voitheia.setAttribute('aria-keyshortcuts', ariaPliktrou('voitheia'));
  voitheia.setAttribute('aria-pressed', 'false');
  Object.assign(voitheia.style, KOUMPI); eikonidio(voitheia, 'voitheia');
  voitheia.addEventListener('click', e => { e.stopPropagation(); ctx.pliktra?.voitheia?.(!ctx.pliktra.voitheia()); });

  const plithos = el('span');
  plithos.setAttribute('role', 'status');
  // το «Ζουμ» μετά το «Όμοια», «Εστίαση» και «?» στο τέλος: η σειρά των παλιών κουμπιών μένει
  grammi.append(etiketa, parathyro, omoia, zoom, ...(diplo ? [] : [estiasi]), ...(diploApom ? [] : [apomonosi]), voitheia, plithos);
  goneas.append(grammi);

  function omoiaKatastasi() {
    const epilogi = !!ctx.epilogi.trexousa, nai = epilogi && ctx.epilogi.api.exeiOmoia();
    omoia.disabled = !nai;
    omoia.style.opacity = nai ? '' : '0.5';
    omoia.style.cursor = nai ? 'pointer' : 'default';
    omoia.title = !epilogi ? 'Επίλεξε πρώτα ένα στοιχείο: επιλέγει όλα όσα έχουν ίδιο τύπο (ή ίδια κλάση IFC στο ίδιο επίπεδο)'
      : nai ? 'Επιλέγει όλα τα στοιχεία με ίδιο τύπο (ή, χωρίς τύπο, ίδια κλάση IFC στο ίδιο επίπεδο), στους ορόφους που φαίνονται' : XORIS_KLASI;
  }
  const off = [
    ev.on('epilogi', p => { plithos.textContent = plithosEpilogis(p?.plithos || 0); omoiaKatastasi(); apomonosiKatastasi(); }),
    ev.on('xeno', x => { if (x || !ctx.epilogi.trexousa) plithos.textContent = plithosEpilogis(x ? 1 : 0); apomonosiKatastasi(); }),
    ev.on('analysi', t => { analysi.value = t; }),
    ev.on('voitheiaPliktron', nai => { voitheia.setAttribute('aria-pressed', String(!!nai)); }),
    ev.on('ergaleio', o => {
      patima(parathyro, !!o.parathyro);
      patima(zoom, !!o.zoom);
    }),
  ];
  omoiaKatastasi(); apomonosiKatastasi();

  // 3D-ΔΕΝΤΡΟ-02: στην αφή δεν υπάρχει Ctrl· «Πολλαπλή» = κάθε άγγιγμα βάζει / βγάζει (epilogi.api.pollapli)
  if (egg.defaultView?.matchMedia?.('(pointer: coarse)')?.matches && ctx.epilogi.api.pollapli) {
    const polla = el('button', 'Πολλαπλή');
    polla.type = 'button';
    polla.title = 'Πολλαπλή επιλογή: κάθε άγγιγμα στο 3D προσθέτει ή βγάζει στοιχείο';
    polla.setAttribute('aria-pressed', String(!!ctx.epilogi.api.pollapli()));
    Object.assign(polla.style, KOUMPI); eikonidio(polla, 'pollapli');
    polla.addEventListener('click', e => { e.stopPropagation(); ctx.epilogi.api.pollapli(!ctx.epilogi.api.pollapli()); });
    grammi.insertBefore(polla, plithos);
    off.push(ev.on('pollapli', nai => { patima(polla, !!nai); }));
  }

  return { katastrofi() { off.forEach(f => f()); grammi.remove(); } };
}
