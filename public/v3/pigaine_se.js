// Από γραμμή λίστας στο 3D: επιλέγει τα στοιχεία και εστιάζει σε αυτά. Κοινό για τις λίστες «Χωρίς πηγή» (kiniseis_ui.js)
// και «Ζώνες λειτουργίας» (zones_ui.js).
/** @param {{orofos: string, id: number}[]} stoixeia  @param {string} apo  ποιος ζήτησε την επιλογή */
export async function pigaineSe(v3, stoixeia, apo) {
  await v3?.epilogi?.polla?.(stoixeia, 'nea', apo);
  if (!v3?.epilogi?.estiasi?.()) v3?.kamera?.estiasi?.();   // χωρίς κουτί επιλογής: όλα τα ορατά
}
