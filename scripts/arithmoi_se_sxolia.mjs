// ΣΧΟΛ-01: κανένα νέο σχόλιο κώδικα δεν γράφει «#αριθμό» εισιτηρίου. Το σχόλιο λέει με λέξεις τι κάνει ο κώδικας ή γιατί
// (κωδικός εργασίας όπως ΡΟΗ-03 ή ADR επιτρέπεται)· ο σύνδεσμος στο εισιτήριο μένει στο commit και στο PR.
// Κοιτά μόνο μέσα σε σχόλια (//, /* */, <!-- -->)· συμβολοσειρές, πρότυπα κειμένου, regex και χρώματα CSS δεν μετρούν.
// Τα παλιά ευρήματα είναι στον πίνακα GNOSTES, που μόνο μικραίνει. Εντολή: `node scripts/arithmoi_se_sxolia.mjs`.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RIZA_KODIKA } from './rythmiseis.mjs';

/** Παραγόμενα αρχεία (ΠΗΓΗ-01): η αλλαγή γίνεται στην πηγή τους, έξω από το repository. */
const PARAGOMENA = new Set(['public/index.html', 'public/meleti.html']);
const ARITHMOS = /(?<!&)#\d{2,4}(?![0-9A-Za-z_])/g;
export const ODIGIA = 'γράψε με λέξεις τι κάνει ο κώδικας ή γιατί· το εισιτήριο μπαίνει στο commit και στο PR (χρώμα: με το όνομά του)';

const PALIO = 'παλιά αναφορά σε εισιτήριο, φεύγει όταν αλλάξει το σχόλιο';
const PARADEIGMA = 'παράδειγμα της μορφής των δεδομένων, όχι παραπομπή';

/** Παλιά ευρήματα ανά αρχείο. Ο αριθμός μόνο μικραίνει· νέα γραμμή δεν μπαίνει. */
export const GNOSTES = [
  { arxeio: 'public/v3/arithmoi_thematon.js', plithos: 2, logos: PARADEIGMA },
  { arxeio: 'public/v3/epilogeas_akinitou.js', plithos: 1, logos: 'χρώμα CSS που αντικαταστάθηκε, όχι εισιτήριο' },
  { arxeio: 'public/v3/epipeda_ui.js', plithos: 14, logos: PALIO },
  { arxeio: 'public/v3/evrimata_stoixeiou.js', plithos: 1, logos: PARADEIGMA },
  { arxeio: 'public/v3/lista_thematon.js', plithos: 1, logos: PARADEIGMA },
  { arxeio: 'public/v3/onomata_ifc.js', plithos: 1, logos: PALIO },
  { arxeio: 'public/v3/perasma_katopsis.js', plithos: 1, logos: PARADEIGMA },
  { arxeio: 'public/v3/stroseis_meletis.js', plithos: 3, logos: PALIO },
  { arxeio: 'scripts/__tests__/gefyra_thematon.test.mjs', plithos: 7, logos: PARADEIGMA },
  { arxeio: 'scripts/__tests__/v3_meleti3d_selida.test.mjs', plithos: 3, logos: PALIO },
  { arxeio: 'scripts/__tests__/v3_onomata_ifc.test.mjs', plithos: 1, logos: PALIO },
  { arxeio: 'scripts/anevasma.mjs', plithos: 2, logos: PALIO },
  { arxeio: 'scripts/eidopoiiseis_anevasmatos.mjs', plithos: 1, logos: PARADEIGMA },
  { arxeio: 'scripts/gefyra_thematon.mjs', plithos: 4, logos: PARADEIGMA },
  { arxeio: 'scripts/lorides.mjs', plithos: 17, logos: PALIO },
  { arxeio: 'scripts/sygxronismos.mjs', plithos: 12, logos: PALIO },
  { arxeio: 'scripts/synexeia_loridas.mjs', plithos: 1, logos: 'αριθμός προτύπου Unicode, όχι εισιτήριο' },
];

const LEKSI_PRIN_REGEX = /(?:^|[^\w$.])(?:return|typeof|case|in|of|delete|void|throw|new|do|else|await|yield|instanceof)$/;

/** Σχόλια JavaScript ως [{ arxi, telos }]. Ξεχωρίζει συμβολοσειρές, πρότυπα με φωλιασμένο ${…} και regex. */
function sxoliaJs(k, arxi = 0, telos = k.length) {
  const sxolia = [];
  const agkyles = [];          // μία εγγραφή ανά ανοιχτή {· true όταν άνοιξε από ${ μέσα σε πρότυπο
  let i = arxi, prin = '';     // prin: ο κώδικας πριν από τη θέση, χωρίς σχόλια και κενά στο τέλος
  const os = (simadi, apo) => { const t = k.indexOf(simadi, apo); return t < 0 || t > telos ? telos : t; };
  const protypo = () => {      // μέσα σε πρότυπο, ως το ` ή ως το επόμενο ${
    while (i < telos) {
      if (k[i] === '\\') i += 2;
      else if (k[i] === '`') { i++; prin = '"'; return; }
      else if (k[i] === '$' && k[i + 1] === '{') { i += 2; agkyles.push(true); prin = '{'; return; }
      else i++;
    }
  };
  if (k.startsWith('#!', i)) i = os('\n', i);
  while (i < telos) {
    const c = k[i], d = k[i + 1];
    if (/\s/.test(c)) { if (/[\w$]$/.test(prin)) prin += ' '; i++; continue; }
    if (c === '/' && d === '/') { const t = os('\n', i); sxolia.push({ arxi: i, telos: t }); i = t; continue; }
    if (c === '/' && d === '*') { const t = Math.min(os('*/', i + 2) + 2, telos); sxolia.push({ arxi: i, telos: t }); i = t; continue; }
    if (c === '"' || c === "'") {
      i++;
      while (i < telos && k[i] !== c && k[i] !== '\n') i += k[i] === '\\' ? 2 : 1;
      i++; prin = '"'; continue;
    }
    if (c === '`') { i++; protypo(); continue; }
    if (c === '{') agkyles.push(false);
    if (c === '}' && agkyles.pop()) { i++; protypo(); continue; }
    if (c === '/') {
      const p = prin.trimEnd();
      if (!p || /[(,=:[!&|?{};+\-*%<>~^]$/.test(p) || LEKSI_PRIN_REGEX.test(p)) {
        let omada = false;
        i++;
        while (i < telos && k[i] !== '\n' && (omada || k[i] !== '/')) {
          if (k[i] === '\\') i++;
          else if (k[i] === '[') omada = true;
          else if (k[i] === ']') omada = false;
          i++;
        }
        i++; prin = '"'; continue;
      }
    }
    prin = (prin + c).slice(-24);
    i++;
  }
  return sxolia;
}

/** Σχόλια CSS: μόνο μπλοκ, όχι μέσα σε συμβολοσειρά ή url(…). */
function sxoliaCss(k, arxi = 0, telos = k.length) {
  const re = /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|url\([^)]*\)/g;
  return [...k.slice(arxi, telos).matchAll(re)].filter(m => m[0].startsWith('/*'))
    .map(m => ({ arxi: arxi + m.index, telos: arxi + m.index + m[0].length }));
}

/** Σχόλια HTML, μαζί με όσα είναι μέσα σε <script> και <style>. Τιμές ιδιοτήτων και κείμενο δεν μετρούν. */
function sxoliaHtml(k) {
  const re = /<!--[\s\S]*?(?:-->|$)|<(script|style)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/\1\s*>/gi;
  return [...k.matchAll(re)].flatMap(m => {
    if (!m[1]) return [{ arxi: m.index, telos: m.index + m[0].length }];
    const arxi = m.index + m[0].indexOf('>', m[1].length + 1 + m[2].length) + 1;
    const telos = arxi + m[3].length;
    if (m[1].toLowerCase() === 'style') return sxoliaCss(k, arxi, telos);
    return /\btype\s*=\s*["']?[^"'\s>]*(?:json|importmap)/i.test(m[2]) ? [] : sxoliaJs(k, arxi, telos);
  });
}

/** Όλα τα σχόλια του αρχείου, κατά την κατάληξή του. */
export const vreSxolia = (keimeno, arxeio) =>
  /\.css$/.test(arxeio) ? sxoliaCss(keimeno) : /\.html$/.test(arxeio) ? sxoliaHtml(keimeno) : sxoliaJs(keimeno);

/** «#αριθμός» μέσα σε σχόλιο· [{ grammi, timi }], γραμμή από το 1. */
export function vreSeKeimeno(keimeno, arxeio = 'x.mjs') {
  return vreSxolia(keimeno, arxeio).flatMap(({ arxi, telos }) =>
    [...keimeno.slice(arxi, telos).matchAll(ARITHMOS)].map(m => ({ grammi: keimeno.slice(0, arxi + m.index).split('\n').length, timi: m[0] })));
}

/** Τα ευρήματα σε όσα αρχεία του public/ και του scripts/ είναι στο git, εκτός από τα παραγόμενα. */
export function vreArithmous(riza = RIZA_KODIKA) {
  return execFileSync('git', ['ls-files', '-z', 'public', 'scripts'], { cwd: riza, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 })
    .split('\0').filter(a => /\.(?:js|mjs|css|html)$/.test(a) && !PARAGOMENA.has(a))
    .flatMap(arxeio => vreSeKeimeno(readFileSync(join(riza, arxeio), 'utf8'), arxeio).map(v => ({ arxeio, ...v })));
}

/** Διαφορές από τον πίνακα ως μηνύματα (κενό = σωστά): περισσότερα ευρήματα, ή λιγότερα από όσα γράφει ο πίνακας. */
export function lathi(vrethikan, gnostes = GNOSTES) {
  const orio = new Map(gnostes.map(g => [g.arxeio, g.plithos]));
  return [...new Set([...vrethikan.map(v => v.arxeio), ...orio.keys()])].sort().flatMap(arxeio => {
    const dika = vrethikan.filter(v => v.arxeio === arxeio), n = orio.get(arxeio) ?? 0;
    if (dika.length > n)
      return [`${arxeio}: ${dika.length} «#αριθμός» σε σχόλια, επιτρέπονται ${n} (${dika.map(v => `γραμμή ${v.grammi}: ${v.timi}`).join(', ')}) — ${ODIGIA}`];
    if (dika.length < n)
      return [`${arxeio}: έμειναν ${dika.length} από ${n}· ${dika.length ? `γράψε plithos: ${dika.length}` : 'σβήσε τη γραμμή'} στον πίνακα GNOSTES του scripts/arithmoi_se_sxolia.mjs`];
    return [];
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const l = lathi(vreArithmous());
  for (const m of l) console.error(m);
  if (l.length) process.exitCode = 1;
  else console.log('ΣΧΟΛ-01: κανένα νέο «#αριθμός» σε σχόλια κώδικα.');
}
