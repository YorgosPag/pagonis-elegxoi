// Βοηθός των τεστ ADR: λεκτική ανάλυση κώδικα JS, ώστε ένας έλεγχος να μη ξεγελιέται από τη μορφή της γραφής
// (μεταβλητή, πολλές γραμμές, template) και να μη μετρά σχόλια ή μηνύματα. Δεν είναι πλήρης parser: ξεχωρίζει
// μόνο συμβολοσειρές, σχόλια και regex, όπως κάνουν τα εργαλεία ελέγχου κώδικα (π.χ. ο tokenizer του ESLint).

/**
 * Χωρίζει κώδικα JS σε συμβολοσειρές και σε κώδικα χωρίς σχόλια, συμβολοσειρές και regex.
 * Στον κώδικα κάθε συμβολοσειρά γίνεται "#n" (n = θέση της στο symvoloseires) και κάθε regex /r/·
 * οι εκφράσεις ${…} ενός template μένουν κώδικας. theseis[n] = θέση της συμβολοσειράς n στο κείμενο.
 */
export function lexeis(k, symvoloseires = [], theseis = [], arxi = 0) {
  let kodikas = '';
  let i = 0;
  let prin = '';
  const n = k.length;
  const regexEdo = () => prin === '' || /[(,=:[!&|?{};+\-*%<>~^]$/.test(prin) ||
    /^(?:return|typeof|case|do|else|in|of|void|yield|await)$/.test(prin);
  const vale = (s, thesi) => { symvoloseires.push(s); theseis.push(arxi + thesi); kodikas += `"#${symvoloseires.length - 1}"`; prin = 's'; };
  while (i < n) {
    const c = k[i];
    if (c === '/' && k[i + 1] === '/') { while (i < n && k[i] !== '\n') i++; continue; }
    if (c === '/' && k[i + 1] === '*') { const j = k.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; kodikas += ' '; continue; }
    if (c === '/' && regexEdo()) {
      let klasi = false;
      for (i++; i < n && k[i] !== '\n'; i++) {
        if (k[i] === '\\') { i++; continue; }
        if (klasi) { if (k[i] === ']') klasi = false; } else if (k[i] === '[') klasi = true; else if (k[i] === '/') break;
      }
      for (i++; /[a-z]/i.test(k[i] || ''); i++);
      kodikas += '/r/'; prin = 'r'; continue;
    }
    if (c === "'" || c === '"') {
      const thesi = i;
      let s = '';
      for (i++; i < n && k[i] !== c && k[i] !== '\n'; i++) { if (k[i] === '\\') i++; s += k[i]; }
      i++; vale(s, thesi); continue;
    }
    if (c === '`') {
      const thesi = i;
      let s = '';
      let ekfraseis = '';
      for (i++; i < n && k[i] !== '`'; i++) {
        if (k[i] === '\\') { i++; s += k[i]; continue; }
        if (k[i] === '$' && k[i + 1] === '{') {
          let bathos = 1;
          let j = i + 2;
          for (; j < n && bathos; j++) { if (k[j] === '{') bathos++; else if (k[j] === '}') bathos--; }
          ekfraseis += `(${lexeis(k.slice(i + 2, j - 1), symvoloseires, theseis, arxi + i + 2).kodikas})`;
          s += '${}'; i = j - 1; continue;
        }
        s += k[i];
      }
      i++; kodikas += ekfraseis; vale(s, thesi); continue;
    }
    kodikas += c;
    if (/[\w$]/.test(c)) { let l = c; while (/[\w$]/.test(k[i + 1] || '')) { l += k[++i]; kodikas += k[i]; } prin = l; }
    else if (!/\s/.test(c)) prin = c;
    i++;
  }
  return { symvoloseires, theseis, kodikas };
}

/** Ο κώδικας JS ενός αρχείου· σε σελίδα HTML μόνο τα <script>, με τα υπόλοιπα κενά ώστε οι γραμμές να μένουν ίδιες. */
export function jsArxeiou(arxeio, keimeno) {
  if (!/\.html?$/i.test(arxeio)) return keimeno;
  let js = '';
  let teleio = 0;
  for (const m of keimeno.matchAll(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi)) {
    const arxi = m.index + m[1].length;
    js += keimeno.slice(teleio, arxi).replace(/[^\n]/g, ' ') + m[2];
    teleio = arxi + m[2].length;
  }
  return js + keimeno.slice(teleio).replace(/[^\n]/g, ' ');
}

/** lexeis() του κώδικα JS ενός αρχείου. */
export const lexeisArxeiou = (arxeio, keimeno) => lexeis(jsArxeiou(arxeio, keimeno));

/** Η γραμμή (από 1) μιας θέσης του κειμένου. */
export const grammiThesis = (keimeno, thesi) => keimeno.slice(0, thesi).split('\n').length;

/** Η έκφραση που αρχίζει στη θέση i του κώδικα, ως το ; ή το , ή το κλείσιμο της παρένθεσης που την περιέχει. */
export function ekfrasi(kodikas, i) {
  let bathos = 0;
  let j = i;
  for (; j < kodikas.length; j++) {
    const c = kodikas[j];
    if ('([{'.includes(c)) bathos++;
    else if (')]}'.includes(c)) { if (--bathos < 0) break; }
    else if (bathos === 0 && (c === ';' || c === ',')) break;
  }
  return kodikas.slice(i, j);
}

/** Οι θέσεις (n) των συμβολοσειρών μιας έκφρασης, και όσων δίνουν οι μεταβλητές της όπου ορίζονται ή αλλάζουν στο ίδιο
 *  αρχείο (`x = …` ή κλειδί `x: …`), αναδρομικά. kodikas από το lexeis(). */
export function symvoloseiresEkfrasis(kodikas, ekf, eidame = new Set()) {
  const ar = [...ekf.matchAll(/"#(\d+)"/g)].map(m => Number(m[1]));
  for (const [, onoma] of ekf.replace(/"#\d+"/g, '').matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\b(?!\s*\()/g)) {
    if (eidame.has(onoma)) continue;
    eidame.add(onoma);
    const orismos = new RegExp(`(?<![\\w$.])${onoma.replace(/\$/g, '\\$')}\\s*(?:=(?!=)|:\\s*(?=[\\w$]))`, 'g');
    for (const m of kodikas.matchAll(orismos)) ar.push(...symvoloseiresEkfrasis(kodikas, ekfrasi(kodikas, m.index + m[0].length), eidame));
  }
  return ar;
}
