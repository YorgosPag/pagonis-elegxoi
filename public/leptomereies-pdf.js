// Λήψη PDF ενός φύλλου: μία σελίδα στο ακριβές μέγεθος του χαρτιού, ώστε με εκτύπωση 100 % η κλίμακα να είναι του σχεδίου.
// Το φύλλο ζωγραφίζεται σε canvas από το ίδιο SVG που φαίνεται (με τη σήμανσή του). Το PDF το γράφει το v3/exagogi_opsis.js.
import { pdfMeEikona } from './v3/exagogi_opsis.js';

// Όριο εικονοστοιχείων: το Safari του iPhone δεν ζωγραφίζει canvas πάνω από 4096 × 4096. Ο υπολογιστής αντέχει περισσότερα.
export const ORIO_PIXEL = Object.freeze({ kinito: 4096 * 4096, ypologistis: 48_000_000 });
export const DPI_MEGISTO = 300;
const POIOTITA_JPEG = 0.92;

/** Μέγεθος εικόνας [w, h] για φύλλο mm: 300 dpi, ή όσο χωρά στο όριο με τις ίδιες αναλογίες. */
export function megethosEikonas([W, H], orio) {
  const ana = Math.min(DPI_MEGISTO / 25.4, Math.sqrt(orio / (W * H)));
  return [Math.floor(W * ana), Math.floor(H * ana)];
}

/** img: το φύλλο, ήδη φορτωμένο· mm: το μέγεθος του χαρτιού. → Uint8Array με το PDF. */
export async function pdfFyllou(img, mm) {
  const doc = img.ownerDocument, kinito = !!doc.defaultView?.matchMedia?.('(pointer:coarse)').matches;
  const [w, h] = megethosEikonas(mm, kinito ? ORIO_PIXEL.kinito : ORIO_PIXEL.ypologistis);
  const kamvas = doc.createElement('canvas');
  kamvas.width = w; kamvas.height = h;
  try {
    const g = kamvas.getContext('2d', { alpha: false });
    if (!g) throw new Error('δεν φτάνει η μνήμη για το φύλλο');
    g.fillStyle = 'white'; g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    const blob = await new Promise(r => kamvas.toBlob(r, 'image/jpeg', POIOTITA_JPEG));
    if (!blob) throw new Error('δεν φτάνει η μνήμη για το φύλλο');
    return pdfMeEikona(new Uint8Array(await blob.arrayBuffer()), w, h, mm);
  } finally { kamvas.width = kamvas.height = 0; }   // το Safari κρατά τη μνήμη ως το κλείσιμο
}
