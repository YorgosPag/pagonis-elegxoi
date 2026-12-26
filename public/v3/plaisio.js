// ΕΠΙΛ-01, σημ. 4: επιλογή με παράθυρο, όπως AutoCAD / Revit. Από αριστερά προς δεξιά = «window» (μόνο ό,τι είναι
// ολόκληρο μέσα, συνεχές μπλε περίγραμμα)· από δεξιά προς αριστερά = «crossing» (ό,τι ακουμπά, διακεκομμένο πράσινο).
//   · Ξεκινά με Shift + σύρσιμο (ποντίκι) ή, με πατημένο το εργαλείο «Παράθυρο», με απλό σύρσιμο (και με το δάχτυλο).
//   · Δεν συγκρούεται με την περιστροφή: όσο σέρνεται το παράθυρο, οι κινήσεις του δείκτη δεν φτάνουν στο ploigisi.js.
//     Σύρσιμο ≤ 5 px είναι κλικ (epilogi.js). Ctrl / ⌘ = πρόσθεση στην επιλογή, Alt = αφαίρεση. Esc = ακύρωση.
// 3D-ZOOM-01 φάση 2: εργαλείο «Ζουμ παράθυρο» (AutoCAD «ZOOM Window», Revit «Zoom in Region»): με πατημένο το
// εργαλείο, σύρσιμο = ορθογώνιο (πορτοκαλί) και η κάμερα γεμίζει την προβολή με αυτό (ploigisi.zoomParathyro).
// Μία χρήση, όπως στο AutoCAD: μετά το ζουμ το εργαλείο κλείνει. Esc = ακύρωση (και κλείσιμο του εργαλείου).
// Τα δύο εργαλεία αποκλείουν το ένα το άλλο· γεγονός «ergaleio»: {parathyro, zoom}.
import { eidosParathyrou, orthogonio } from './logiki.js';
import { troposParathyrou } from './epilogi_katopsis.js';

const KLIK_PX = 5;
// ADR-0017: τα τρία χρώματα μένουν σκόπιμα σταθερά — είναι η ίδια η σύμβαση AutoCAD/Revit (μπλε=window,
// πράσινο=crossing, πορτοκαλί=zoom), το ίδιο το νόημα του τρόπου επιλογής, όχι ντύσιμο της διεπαφής· ίδια
// λογική εξαίρεση με τα χρώματα ειδικοτήτων (σημείο 2 του ADR, EIDIKOTITON/SYMVASI_EPILOGIS στο τεστ).
const STYL = {
  'window': { borderStyle: 'solid', borderColor: '#1f6fd6', background: 'rgba(31,111,214,.12)' },
  'crossing': { borderStyle: 'dashed', borderColor: '#1a9a4a', background: 'rgba(26,154,74,.12)' },
  'zoom': { borderStyle: 'solid', borderColor: '#d9822b', background: 'rgba(217,130,43,.12)' },
};

export function plaisio(ctx) {
  const { canvas, ev, signal } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement;
  let ergaleio = false;        // το εργαλείο «Παράθυρο» είναι πατημένο
  let zoom = false;            // το εργαλείο «Ζουμ παράθυρο» είναι πατημένο
  let syrsimo = null;          // {id, a: {x, y}, b: {x, y}, energo, tropos, zoom}

  const kouti = egg && goneas ? egg.createElement('div') : null;
  if (kouti) {
    kouti.className = 'v3-plaisio-epilogis';   // όχι 'v3-plaisio': είναι των θεμάτων, με display:grid που ακύρωνε το hidden
    kouti.hidden = true;
    Object.assign(kouti.style, { position: 'absolute', zIndex: '3', pointerEvents: 'none', borderWidth: '1.5px', boxSizing: 'border-box' });
    goneas.append(kouti);
  }

  function deixe() {
    if (!kouti) return;
    kouti.hidden = !syrsimo?.energo;
    if (kouti.hidden) return;
    const r = orthogonio(syrsimo.a, syrsimo.b), b = goneas.getBoundingClientRect();
    Object.assign(kouti.style, STYL[syrsimo.zoom ? 'zoom' : eidosParathyrou(syrsimo.a.x, syrsimo.b.x)], {
      left: `${r.x0 - b.left}px`, top: `${r.y0 - b.top}px`, width: `${r.x1 - r.x0}px`, height: `${r.y1 - r.y0}px`,
    });
  }
  const akyro = () => { syrsimo = null; deixe(); };

  // στη φάση capture του canvas: πριν από την περιστροφή (ploigisi.js) και το πέρασμα (perasma.js)
  canvas.addEventListener('pointerdown', e => {
    syrsimo = null;
    if (!e.isPrimary || !(e.pointerType === 'touch' || e.button === 0)) return;
    if (!zoom && !ergaleio && !(e.shiftKey && e.pointerType === 'mouse' && !ctx.metrisi?.energo)) return;   // όχι παράθυρο με Shift όσο μετράμε
    syrsimo = { id: e.pointerId, a: { x: e.clientX, y: e.clientY }, b: { x: e.clientX, y: e.clientY }, energo: false,
      tropos: troposParathyrou(e), zoom };   // ΕΠΙΛ-2D-01: ίδιος τρόπος με το παράθυρο της κάτοψης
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
    if (s.zoom) {
      const egine = !!ctx.ploigisi?.zoomParathyro?.(orthogonio(s.a, { x: e.clientX, y: e.clientY }));
      orise(false, false);            // μία χρήση
      ev.emit('zoomParathyro', { egine });
      return;
    }
    const n = ctx.epilogi.parathyro(orthogonio(s.a, { x: e.clientX, y: e.clientY }), eidosParathyrou(s.a.x, e.clientX), s.tropos);
    ev.emit('parathyro', { eidos: eidosParathyrou(s.a.x, e.clientX), plithos: n });
  }, { signal, capture: true });
  canvas.addEventListener('pointercancel', akyro, { signal, capture: true });
  egg?.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || (!syrsimo && !zoom)) return;
    e.preventDefault(); akyro();
    if (zoom) orise(false, false);
  }, { signal });

  /** Ορίζει τα δύο εργαλεία (το πολύ ένα πατημένο), τον δείκτη, και το λέει («ergaleio»). */
  function orise(p, z) {
    ergaleio = !!p; zoom = !!z && !ergaleio;
    canvas.style.cursor = zoom ? 'zoom-in' : ergaleio ? 'crosshair' : '';
    ev.emit('ergaleio', { parathyro: ergaleio, zoom });
  }

  return {
    /** Το εργαλείο «Παράθυρο»: χωρίς όρισμα η κατάσταση· με όρισμα την αλλάζει και το λέει («ergaleio»). */
    ergaleio(nai) {
      if (nai === undefined) return ergaleio;
      orise(nai, zoom && !nai);
      return ergaleio;
    },
    /** Το εργαλείο «Ζουμ παράθυρο»: χωρίς όρισμα η κατάσταση· με όρισμα την αλλάζει. Κλείνει μόνο του μετά το ζουμ. */
    zoom(nai) {
      if (nai === undefined) return zoom;
      orise(ergaleio && !nai, nai);
      return zoom;
    },
    katastrofi() { akyro(); kouti?.remove(); },
  };
}
