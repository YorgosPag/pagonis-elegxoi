// 3D-ΚΑΤ-02: ο ρυθμιστής ύψους της οριζόντιας τομής ως ένα εξάρτημα, για κάθε σελίδα με 3D. Συρόμενο, ύψος από τη στάθμη του ορόφου,
// απόλυτο ύψος, αναστροφή. Η κατάσταση, τα όρια και η κοπή είναι του προβολέα (tomes.js)· εδώ μόνο τα πεδία.
// Η σελίδα ελέγχων έχει ακόμη τα ίδια πεδία γραμμένα μέσα της (παραγόμενο αρχείο)· περνά εδώ όταν ξαναβγεί.
import { diavaseMetra, morfiStathmis, vimaMetron } from './logiki.js';

const VIMA = Object.freeze({ mikro: 0.01, megalo: 0.1 });   // μ.: βέλη, Shift + βέλη
const KLIMAKA = 1000;   // βαθμίδες του συρόμενου
const PLIKTRA = 'Enter = εφαρμογή · βέλη ±0,01 · Shift + βέλη ±0,10';

/** doxeio: άδειο στοιχείο της σελίδας · tomi: () → η τομή του τωρινού προβολέα (v3.tomi). → enimerose(κατάσταση του γεγονότος «tomi»). */
export function rythmistisYpsous(doxeio, tomi) {
  const doc = doxeio.ownerDocument, pedia = [];
  let ypsos = null, syretai = false;
  const el = (eidos, idiotites) => Object.assign(doc.createElement(eidos), idiotites);
  const minima = el('span', { className: 'v3-ry-minima', hidden: true });
  minima.setAttribute('role', 'status');
  const pes = t => { minima.hidden = !t; minima.textContent = t || ''; };

  const syromeno = el('input', { type: 'range', min: 0, max: KLIMAKA });
  syromeno.setAttribute('aria-label', 'Ύψος οριζόντιας τομής');
  syromeno.oninput = () => { syretai = true; try { tomi().syreYpsos(syromeno.value / KLIMAKA); } finally { syretai = false; } };

  /** Πεδίο μέτρων. Εκτός ορίων: μήνυμα, και η τομή δεν κουνιέται. */
  function pedio(etiketa, titlos, pare, vale) {
    const p = el('input', { type: 'text', inputMode: 'decimal', autocomplete: 'off', spellcheck: false, title: `${titlos}. ${PLIKTRA}` });
    p.setAttribute('aria-label', etiketa);
    let grafei = false;
    const deixe = () => { if (!(grafei && doc.activeElement === p)) p.value = ypsos ? morfiStathmis(pare(ypsos)) : ''; };
    const efarmose = timi => {
      const r = vale(timi);
      p.setAttribute('aria-invalid', String(!r.ok));
      pes(r.ok ? '' : r.minima);
      if (r.ok) { grafei = false; deixe(); }
    };
    p.addEventListener('input', () => { grafei = true; });
    p.addEventListener('keydown', e => {
      e.stopPropagation();   // τα ψηφία δεν φτάνουν στα πλήκτρα του προβολέα
      if (e.key === 'Enter') { e.preventDefault(); efarmose(diavaseMetra(p.value)); return; }
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const apo = diavaseMetra(p.value) ?? (ypsos && pare(ypsos));
      if (apo != null) efarmose(vimaMetron(apo, (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? VIMA.megalo : VIMA.mikro)));
    });
    p.addEventListener('blur', () => {
      grafei = false;
      if (p.getAttribute('aria-invalid') === 'true') { p.setAttribute('aria-invalid', 'false'); pes(''); }
      deixe();
    });
    pedia.push(deixe);
    return p;
  }
  const sxetiko = pedio('Ύψος οριζόντιας τομής από τη στάθμη του ορόφου, σε μέτρα', 'Ύψος από τη στάθμη του ορόφου', y => y.sxetiko, v => tomi().ypsos(v));
  const apolyto = pedio('Ύψος οριζόντιας τομής ως προς το ±0,00 του κτιρίου, σε μέτρα', 'Ύψος ως προς το ±0,00 του κτιρίου', y => y.apolyto, v => tomi().ypsos(v, true));
  const anapodi = el('button', { type: 'button', textContent: '⇅', title: 'Αναστροφή: μένει ό,τι είναι πάνω ή κάτω από την τομή' });
  anapodi.setAttribute('aria-label', 'Αναστροφή της οριζόντιας τομής');
  anapodi.onclick = () => tomi().anapodi('orizontia');

  doxeio.classList.add('v3-rythmistis-ypsous');
  doxeio.setAttribute('role', 'group');
  doxeio.setAttribute('aria-label', 'Ύψος τομής');
  doxeio.replaceChildren('ύψος', syromeno, sxetiko, 'μ. · απόλυτο', apolyto, 'μ.', anapodi, minima);

  /** k = katastasi() της τομής. Φαίνεται μόνο όσο κόβει. → κόβει; */
  function enimerose(k) {
    const kovei = !!(k.orizontia && k.ypsos && !k.ypsos.arxiki);
    ypsos = k.ypsos;
    doxeio.hidden = !kovei;
    if (!kovei) pes('');
    if (ypsos && !syretai) syromeno.value = Math.round(ypsos.klasma * KLIMAKA);
    for (const deixe of pedia) deixe();
    return kovei;
  }
  return { enimerose };
}
