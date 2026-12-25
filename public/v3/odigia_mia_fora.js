// 3D μελέτης: η οδηγία χρήσης («Σύρετε για περιστροφή…») φεύγει με την πρώτη χρήση του μοντέλου, ώστε να μη σκεπάζει τα
// χειριστήρια του πάνελ (panel_meletis.js). Στο ίδιο στοιχείο η σελίδα γράφει και άλλα μηνύματα (μέτρηση, σφάλμα φόρτωσης): κρύβεται
// μόνο το ΚΕΙΜΕΝΟ που είδε ήδη ο χρήστης, κάθε άλλο ξαναφαίνεται. Έξω από το 3D δεν αλλάζει τίποτα.

/**
 * @param {Element} plaisio το πλαίσιο του 3D· χρήση = πάτημα, άγγιγμα ή ροδέλα πάνω στον καμβά του
 * @param {HTMLElement|null} el η οδηγία της σελίδας
 * @returns {{mesa(nai: boolean): void, katastrofi(): void}} mesa: το 3D φαίνεται / δεν φαίνεται
 */
export function odigiaMiaFora(plaisio, el) {
  const win = plaisio?.ownerDocument?.defaultView;
  if (!win?.MutationObserver || !el?.style) return { mesa() {}, katastrofi() {} };
  const ac = new win.AbortController(), epiloges = { signal: ac.signal, capture: true, passive: true };
  let sto3d = false, idomeno = null;
  const efarmose = () => {
    const display = sto3d && idomeno !== null && el.textContent === idomeno ? 'none' : '';
    if (el.style.display !== display) el.style.display = display;
  };
  const xrisi = e => {
    if (!sto3d || el.hidden || e.target?.localName !== 'canvas') return;
    idomeno = el.textContent;
    efarmose();
  };
  for (const t of ['pointerdown', 'wheel']) plaisio.addEventListener(t, xrisi, epiloges);
  const mo = new win.MutationObserver(efarmose);
  mo.observe(el, { childList: true, characterData: true, subtree: true });
  return {
    mesa(nai) { sto3d = nai; efarmose(); },
    katastrofi() { ac.abort(); mo.disconnect(); sto3d = false; efarmose(); },
  };
}
