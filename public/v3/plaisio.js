// ΕΠΙΛ-01 (#87), σημ. 4: επιλογή με παράθυρο, όπως AutoCAD / Revit. Από αριστερά προς δεξιά = «window» (μόνο ό,τι είναι
// ολόκληρο μέσα, συνεχές μπλε περίγραμμα)· από δεξιά προς αριστερά = «crossing» (ό,τι ακουμπά, διακεκομμένο πράσινο).
//   · Ξεκινά με Shift + σύρσιμο (ποντίκι) ή, με πατημένο το εργαλείο «Παράθυρο», με απλό σύρσιμο (και με το δάχτυλο).
//   · Δεν συγκρούεται με την περιστροφή: όσο σέρνεται το παράθυρο, οι κινήσεις του δείκτη δεν φτάνουν στο ploigisi.js.
//     Σύρσιμο ≤ 5 px είναι κλικ (epilogi.js). Ctrl / ⌘ = πρόσθεση στην επιλογή, Alt = αφαίρεση. Esc = ακύρωση.
import { eidosParathyrou, orthogonio } from './logiki.js';

const KLIK_PX = 5;
const STYL = {
  'window': { borderStyle: 'solid', borderColor: '#1f6fd6', background: 'rgba(31,111,214,.12)' },
  'crossing': { borderStyle: 'dashed', borderColor: '#1a9a4a', background: 'rgba(26,154,74,.12)' },
};

export function plaisio(ctx) {
  const { canvas, ev, signal } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement;
  let ergaleio = false;        // το εργαλείο «Παράθυρο» είναι πατημένο
  let syrsimo = null;          // {id, a: {x, y}, b: {x, y}, energo, tropos}

  const kouti = egg && goneas ? egg.createElement('div') : null;
  if (kouti) {
    kouti.className = 'v3-plaisio';
    kouti.hidden = true;
    Object.assign(kouti.style, { position: 'absolute', zIndex: '3', pointerEvents: 'none', borderWidth: '1.5px', boxSizing: 'border-box' });
    goneas.append(kouti);
  }

  function deixe() {
    if (!kouti) return;
    kouti.hidden = !syrsimo?.energo;
    if (kouti.hidden) return;
    const r = orthogonio(syrsimo.a, syrsimo.b), b = goneas.getBoundingClientRect();
    Object.assign(kouti.style, STYL[eidosParathyrou(syrsimo.a.x, syrsimo.b.x)], {
      left: `${r.x0 - b.left}px`, top: `${r.y0 - b.top}px`, width: `${r.x1 - r.x0}px`, height: `${r.y1 - r.y0}px`,
    });
  }
  const akyro = () => { syrsimo = null; deixe(); };

  // στη φάση capture του canvas: πριν από την περιστροφή (ploigisi.js) και το πέρασμα (perasma.js)
  canvas.addEventListener('pointerdown', e => {
    syrsimo = null;
    if (!e.isPrimary || !(e.pointerType === 'touch' || e.button === 0)) return;
    if (!ergaleio && !(e.shiftKey && e.pointerType === 'mouse')) return;
    syrsimo = { id: e.pointerId, a: { x: e.clientX, y: e.clientY }, b: { x: e.clientX, y: e.clientY }, energo: false,
      tropos: e.ctrlKey || e.metaKey ? 'prosthesi' : e.altKey ? 'afairesi' : 'nea' };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* δεν πειράζει */ }
  }, { signal, capture: true });
  canvas.addEventListener('pointermove', e => {
    if (!syrsimo || e.pointerId !== syrsimo.id) return;
    e.stopImmediatePropagation();   // όχι περιστροφή, όχι πέρασμα
    syrsimo.b = { x: e.clientX, y: e.clientY };
    if (!syrsimo.energo && Math.hypot(syrsimo.b.x - syrsimo.a.x, syrsimo.b.y - syrsimo.a.y) > KLIK_PX) syrsimo.energo = true;
    deixe();
  }, { signal, capture: true });
  canvas.addEventListener('pointerup', e => {
    if (!syrsimo || e.pointerId !== syrsimo.id) return;
    const s = syrsimo; akyro();
    if (!s.energo) return;          // κλικ: το χειρίζεται το epilogi.js
    const n = ctx.epilogi.parathyro(orthogonio(s.a, { x: e.clientX, y: e.clientY }), eidosParathyrou(s.a.x, e.clientX), s.tropos);
    ev.emit('parathyro', { eidos: eidosParathyrou(s.a.x, e.clientX), plithos: n });
  }, { signal, capture: true });
  canvas.addEventListener('pointercancel', akyro, { signal, capture: true });
  egg?.addEventListener('keydown', e => { if (e.key === 'Escape' && syrsimo) { e.preventDefault(); akyro(); } }, { signal });

  return {
    /** Το εργαλείο «Παράθυρο»: χωρίς όρισμα η κατάσταση· με όρισμα την αλλάζει και το λέει («ergaleio»). */
    ergaleio(nai) {
      if (nai === undefined) return ergaleio;
      ergaleio = !!nai;
      canvas.style.cursor = ergaleio ? 'crosshair' : '';
      ev.emit('ergaleio', { parathyro: ergaleio });
      return ergaleio;
    },
    katastrofi() { akyro(); kouti?.remove(); },
  };
}
