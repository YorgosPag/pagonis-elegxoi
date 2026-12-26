// 3D μελέτης: η οδηγία χρήσης («Σύρετε για περιστροφή…») φεύγει με την πρώτη χρήση του μοντέλου, ώστε να μη σκεπάζει τα
// χειριστήρια του πάνελ (panel_meletis.js), και δεν ξαναβγαίνει ως την επόμενη φόρτωση. Στο ίδιο στοιχείο η σελίδα γράφει και άλλα
// μηνύματα (μέτρηση, προειδοποιήσεις IFC): αυτά φαίνονται ΠΑΝΤΑ, και μετά από πάτημα. Έξω από το 3D δεν αλλάζει τίποτα.

/**
 * @param {Element} plaisio το πλαίσιο του 3D· χρήση = πάτημα, άγγιγμα ή ροδέλα πάνω στον καμβά του
 * @param {HTMLElement|null} el η οδηγία της σελίδας
 * @returns {{mesa(nai: boolean): void, katastrofi(): void}} mesa: το 3D φαίνεται / δεν φαίνεται. Οδηγία = το κείμενο του el στο
 *   πρώτο mesa(true): η σελίδα το γράφει ακριβώς πριν ανοίξει το 3D.
 */
export function odigiaMiaFora(plaisio, el) {
  const win = plaisio?.ownerDocument?.defaultView;
  if (!win?.MutationObserver || !el?.style) return { mesa() {}, katastrofi() {} };
  const ac = new win.AbortController(), epiloges = { signal: ac.signal, capture: true, passive: true };
  let sto3d = false, odigia = null, egineXrisi = false;
  const efarmose = () => {
    const display = egineXrisi && sto3d && el.textContent === odigia ? 'none' : '';
    if (el.style.display !== display) el.style.display = display;
  };
  const xrisi = e => {
    if (!sto3d || egineXrisi || e.target?.localName !== 'canvas') return;
    egineXrisi = true;
    efarmose();
  };
  for (const t of ['pointerdown', 'wheel']) plaisio.addEventListener(t, xrisi, epiloges);
  const mo = new win.MutationObserver(efarmose);
  mo.observe(el, { childList: true, characterData: true, subtree: true });
  return {
    mesa(nai) { sto3d = nai; if (nai) odigia ??= el.textContent; efarmose(); },
    katastrofi() { ac.abort(); mo.disconnect(); sto3d = false; efarmose(); },
  };
}
