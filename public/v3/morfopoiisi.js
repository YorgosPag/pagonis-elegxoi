// ΣΕΛ-MOD-01 (σπάσιμο του ενιαίου script, βήμα 1): βοηθητικές συναρτήσεις μορφοποίησης της σελίδας ελέγχων, έξω από το ενιαίο script.
// Χωρισμός σε ES modules με το μοτίβο «strangler fig» (Martin Fowler, StranglerFigApplication, 2004): ένα κομμάτι
// τη φορά, με ίδια συμπεριφορά, με τεστ που συγκρίνουν το νέο με το παλιό, ώσπου το παλιό να αφαιρεθεί.
// Αντίγραφο των esc / md / fmt του `ΕΛΕΓΧΟΙ.html` (→ public/index.html, αρχή του window.ELEGXOI.trexe).
// Το τεστ scripts/__tests__/v3_morfopoiisi.test.mjs ελέγχει ότι δίνουν τα ίδια αποτελέσματα με τις συναρτήσεις της σελίδας·
// μόνη δηλωμένη διαφορά: η κλάση k-entono στο έντονο της md.
// Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο, χωρίς κατάσταση.

const HTML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Κείμενο → ασφαλές για HTML (κείμενο και τιμή ιδιότητας): & < > " ' σε οντότητες. */
export const esc = s => String(s).replace(/[&<>"']/g, c => HTML[c]);

/** Ελάχιστο markdown: μετά το esc, το **έντονο** γίνεται <b class="k-entono">έντονο</b> (βάρος 600, koino.css). Τίποτε άλλο. */
export const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b class="k-entono">$1</b>');

/** Αριθμός με ελληνική μορφή (1.234,50) και ακριβώς d δεκαδικά (προεπιλογή 2). */
export const fmt = (v, d = 2) => Number(v).toLocaleString('el-GR', { minimumFractionDigits: d, maximumFractionDigits: d });
