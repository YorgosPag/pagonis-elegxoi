// ΕΠΙΛ-01 (#87), σημ. 3–5: μικρή γραμμή πάνω αριστερά στο 3D (κάτω από το όνομα του ορόφου): ανάλυση επιλογής (Στοιχείο / Ομάδα / Όροφος, Navisworks
// «Selection Resolution»), εργαλείο «Παράθυρο» (plaisio.js), «Όμοια» (Revit «Select All Instances») και πόσα είναι
// επιλεγμένα· και «Ζουμ παράθυρο» (3D-ZOOM-01, #47). Φτιάχνεται από τον viewer (καμία αλλαγή στη σελίδα), ίδια σε κάθε σελίδα που έχει τον viewer.
import { ANALYSEIS, ONOMATA_ANALYSIS, plithosEpilogis } from './logiki.js';
import { ariaPliktrou } from './pliktra.js';

const XORIS_KLASI = 'Χρειάζεται τον τύπο ή την κλάση IFC των στοιχείων στο μοντέλο (έρχονται με την επόμενη εξαγωγή του GLB)';

export function grammiEpilogis(ctx) {
  const { canvas, ev } = ctx, goneas = canvas.parentElement, egg = canvas.ownerDocument;
  if (!goneas || !egg) return { katastrofi() {} };
  const el = (tag, txt) => { const e = egg.createElement(tag); if (txt != null) e.textContent = txt; return e; };
  const KOUMPI = { font: 'inherit', minHeight: '30px', padding: '2px 9px', border: '1px solid rgba(255,255,255,.35)', borderRadius: '5px', background: 'transparent', color: 'inherit', cursor: 'pointer' };

  const grammi = el('div');
  grammi.className = 'v3-grammi-epilogis';
  grammi.setAttribute('role', 'toolbar');
  grammi.setAttribute('aria-label', 'Επιλογή στο 3D');
  Object.assign(grammi.style, {
    // κάτω από το όνομα του ορόφου· ποτέ πάνω από τον κύβο πλοήγησης (kyvos.js: 96 px + 10 px δεξιά), ούτε όταν αναδιπλώνεται
    position: 'absolute', left: '10px', top: '48px', zIndex: '3', maxWidth: 'calc(100% - 136px)',
    display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', padding: '5px 8px', borderRadius: '6px',
    background: 'rgba(20,32,44,.82)', color: '#fff', font: '600 13px/1.3 system-ui, sans-serif', boxShadow: '0 1px 4px rgba(0,0,0,.25)',
  });

  const etiketa = el('label', 'Επιλογή ');
  const analysi = el('select');
  analysi.title = 'Ανάλυση επιλογής: τι επιλέγει ένα κλικ στο 3D';
  Object.assign(analysi.style, { ...KOUMPI, background: 'rgba(255,255,255,.12)' });
  for (const t of ANALYSEIS) { const o = el('option', ONOMATA_ANALYSIS[t]); o.value = t; o.style.color = '#000'; analysi.append(o); }
  analysi.value = ctx.epilogi.api.analysi();
  analysi.addEventListener('change', () => ctx.epilogi.api.analysi(analysi.value));
  etiketa.append(analysi);

  const parathyro = el('button', 'Παράθυρο');
  parathyro.type = 'button';
  parathyro.title = 'Επιλογή με παράθυρο (και Shift + σύρσιμο): προς τα δεξιά = ολόκληρα μέσα, προς τα αριστερά = ό,τι ακουμπά';
  parathyro.setAttribute('aria-pressed', 'false');
  Object.assign(parathyro.style, KOUMPI);
  parathyro.addEventListener('click', e => { e.stopPropagation(); ctx.plaisio.ergaleio(!ctx.plaisio.ergaleio()); });

  const zoom = el('button', 'Ζουμ');
  zoom.setAttribute('aria-label', 'Ζουμ παράθυρο');
  zoom.type = 'button';
  zoom.title = 'Σύρε ορθογώνιο στο 3D: η προβολή γεμίζει με αυτό (μία φορά· Esc = ακύρωση)';
  zoom.setAttribute('aria-pressed', 'false');
  zoom.setAttribute('aria-keyshortcuts', ariaPliktrou('zoom'));
  Object.assign(zoom.style, KOUMPI);
  zoom.addEventListener('click', e => { e.stopPropagation(); ctx.plaisio.zoom?.(!ctx.plaisio.zoom()); });

  const omoia = el('button', 'Όμοια');
  omoia.type = 'button';
  Object.assign(omoia.style, KOUMPI);
  omoia.addEventListener('click', e => {
    e.stopPropagation();
    ctx.epilogi.api.omoia(ctx.leitourgia === 'one' ? 'orofos' : 'ola');   // όσοι όροφοι φαίνονται: ένας ή όλο το κτίριο
  });

  // ΣΥΓ-04 (#356): ίδια εντολή με το F (ploigisi.js / epilogi.estiasi) και με τη λίστα του «?» (pliktra.js), για την αφή
  const estiasi = el('button', 'Εστίαση');
  estiasi.type = 'button';
  estiasi.title = 'Εστίαση (F): στην επιλογή, ή σε όλα τα ορατά αν δεν υπάρχει επιλογή';
  estiasi.setAttribute('aria-keyshortcuts', 'F');
  Object.assign(estiasi.style, KOUMPI);
  estiasi.addEventListener('click', e => { e.stopPropagation(); if (!ctx.epilogi.api.estiasi?.()) ctx.ploigisi?.estiasi?.('tora'); });

  const voitheia = el('button', '?');
  voitheia.type = 'button';
  voitheia.title = 'Πλήκτρα του 3D (?)';
  voitheia.setAttribute('aria-label', 'Πλήκτρα του 3D');
  voitheia.setAttribute('aria-keyshortcuts', ariaPliktrou('voitheia'));
  voitheia.setAttribute('aria-pressed', 'false');
  Object.assign(voitheia.style, KOUMPI);
  voitheia.addEventListener('click', e => { e.stopPropagation(); ctx.pliktra?.voitheia?.(!ctx.pliktra.voitheia()); });

  const plithos = el('span');
  plithos.setAttribute('role', 'status');
  // το «Ζουμ» μετά το «Όμοια», «Εστίαση» και «?» στο τέλος: η σειρά των παλιών κουμπιών μένει
  grammi.append(etiketa, parathyro, omoia, zoom, estiasi, voitheia, plithos);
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
    ev.on('epilogi', p => { plithos.textContent = plithosEpilogis(p?.plithos || 0); omoiaKatastasi(); }),
    ev.on('analysi', t => { analysi.value = t; }),
    ev.on('voitheiaPliktron', nai => { voitheia.setAttribute('aria-pressed', String(!!nai)); }),
    ev.on('ergaleio', o => {
      parathyro.setAttribute('aria-pressed', String(!!o.parathyro)); parathyro.style.background = o.parathyro ? 'rgba(31,111,214,.85)' : 'transparent';
      zoom.setAttribute('aria-pressed', String(!!o.zoom)); zoom.style.background = o.zoom ? 'rgba(217,130,43,.85)' : 'transparent';
    }),
  ];
  omoiaKatastasi();

  // 3D-ΔΕΝΤΡΟ-02 (#80): στην αφή δεν υπάρχει Ctrl· «Πολλαπλή» = κάθε άγγιγμα βάζει / βγάζει (epilogi.api.pollapli)
  if (egg.defaultView?.matchMedia?.('(pointer: coarse)')?.matches && ctx.epilogi.api.pollapli) {
    const polla = el('button', 'Πολλαπλή');
    polla.type = 'button';
    polla.title = 'Πολλαπλή επιλογή: κάθε άγγιγμα στο 3D προσθέτει ή βγάζει στοιχείο';
    polla.setAttribute('aria-pressed', String(!!ctx.epilogi.api.pollapli()));
    Object.assign(polla.style, KOUMPI, { minHeight: '44px' });
    polla.addEventListener('click', e => { e.stopPropagation(); ctx.epilogi.api.pollapli(!ctx.epilogi.api.pollapli()); });
    grammi.insertBefore(polla, plithos);
    off.push(ev.on('pollapli', nai => { polla.setAttribute('aria-pressed', String(!!nai)); polla.style.background = nai ? 'rgba(31,111,214,.85)' : 'transparent'; }));
  }

  return { katastrofi() { off.forEach(f => f()); grammi.remove(); } };
}
