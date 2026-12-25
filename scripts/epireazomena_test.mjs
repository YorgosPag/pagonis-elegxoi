#!/usr/bin/env node
// CI-ΕΠΗΡ-01: ποια τεστ επηρεάζει ένα PR (όπως το «affected» του Nx / Bazel και το --changedSince του Jest).
// Είσοδος: τα αλλαγμένα αρχεία (git diff base...head). Έξοδος (stdout): τα scripts/__tests__/*.test.mjs που πρέπει να τρέξουν,
// ένα ανά γραμμή· οι λόγοι στο stderr. Σε κάθε αβεβαιότητα: ΟΛΗ η σουίτα. Ποτέ μηδέν τεστ σιωπηλά.
//
// Γράφημα εξαρτήσεων από τον ίδιο τον κώδικα (όχι λίστα με το χέρι): κάθε αρχείο κώδικα (.js/.mjs/.cjs/.html) «εξαρτάται» από
// κάθε αρχείο του repository που αναφέρει με το όνομά του: στατικά και δυναμικά import ('../../public/v3/x.js'), <script src>,
// διαδρομές που διαβάζουν ή τρέχουν τα τεστ (join(RIZA, 'scripts', 'x.mjs')). Αυτό πιάνει περισσότερα (ίδιο όνομα σε δύο
// φακέλους), ποτέ λιγότερα. import(`./v3/${m}.js`) → όλα τα public/v3/*.js· άλλο import() που δεν είναι σταθερό κείμενο → ΟΛΑ.
// Οι παραγόμενες σελίδες (public/index.html, meleti.html) οδηγούν σε όλα τα selida_*, όχι στα scripts που τις γράφουν.
//
// Χρήση:  node scripts/epireazomena_test.mjs --base <sha> --head <sha>
//         node scripts/epireazomena_test.mjs --arxeia a.js b.mjs ...
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RIZA = join(dirname(fileURLToPath(import.meta.url)), '..');

export const TEST = /^scripts\/__tests__\/[^/]+\.test\.mjs$/;
export const SELIDA = /^scripts\/__tests__\/selida_[^/]+\.test\.mjs$/;
const KODIKAS = /\.(?:m?js|cjs|html)$/;
/** Αλλαγή εδώ ⇒ όλη η σουίτα (υποδομή των τεστ, κοινός κώδικας, το ίδιο το script). */
export const PLIRIS = [
  [/^\.github\/workflows\//, 'workflow'],
  [/^package(?:-lock)?\.json$/, 'package.json'],
  [/^scripts\/__tests__\/(?![^/]+\.test\.mjs$)/, 'βοηθητικό των τεστ'],
  [/^scripts\/koina\.mjs$/, 'scripts/koina.mjs'],
  [/^scripts\/epireazomena_test\.mjs$/, 'το ίδιο το script επιλογής τεστ'],
];
/** Τεκμηρίωση (.md): αν κανένα τεστ δεν τη διαβάζει, τρέχουν μόνο όσα σαρώνουν φακέλους (π.χ. md_xaraktires). */
export const ADIAFORA = /\.md$/;
const SELIDES = /^public\/(?:index|meleti)\.html$/;
/** Τεστ που σαρώνει φάκελο (π.χ. όλα τα public/v3/*.js, όλα τα *.md): διαβάζει αρχεία χωρίς να τα ονομάζει, άρα τρέχει πάντα.
 *  Μόνο στα ίδια τα .test.mjs: τα modules σαρώνουν φακέλους δεδομένων που τους δίνει το τεστ, και τα βοηθητικά ⇒ ΟΛΗ η σουίτα.
 *  Εξαίρεση: module που ζητά από το git τη λίστα των αρχείων (SAROSI_REPO). */
export const SAROSI = /\breaddirSync\b|\breaddir\(|\bopendir|\bglob(?:Sync)?\(|ls-files/;
/** Module που σαρώνει το ίδιο το repository (git ls-files / ls-tree): κάθε τεστ που φτάνει σε αυτό τρέχει πάντα. */
export const SAROSI_REPO = /['"`\s]ls-(?:files|tree)\b/;
const ONOMA = /[\p{L}\p{N}_.-]+\.[A-Za-z0-9]{1,6}/gu;
const DYNAMIKO = /\bimport\(\s*(?!['"][^'"]*['"]\s*\)|`[^`$]*`\s*\))(`[^`]*`|[^)]*)/g;
const diafygi = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Χωρίς τις γραμμές που είναι ολόκληρες σχόλιο (//, μπλοκ σχολίου, σχόλιο HTML): ένα σχόλιο δεν φορτώνει τίποτα.
 *  Σχόλια στο τέλος γραμμής μένουν (περισσότερα τεστ, ποτέ λιγότερα). */
export function xorisSxolia(t) {
  return String(t).replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*$/gm, '').replace(/^[ \t]*<!--[\s\S]*?-->[ \t]*$/gm, '')
    .replace(/^[ \t]*\/\/.*$/gm, '');
}

/** import() που δεν είναι σταθερό κείμενο → μοτίβο των αρχείων που μπορεί να φορτώσει (`./v3/${m}.js` → public/v3/*.js). Αλλιώς: όλα. */
export function motivo(apo, orisma) {
  const m = /^`([^`$]*)\$\{[^}]*\}([^`$]*)`$/.exec(String(orisma).trim());
  if (!m || !/^\.{1,2}\//.test(m[1])) return /./;
  const dir = posix.join(posix.dirname(apo), m[1].slice(0, m[1].lastIndexOf('/') + 1));
  const arxi = m[1].slice(m[1].lastIndexOf('/') + 1);
  return new RegExp(`^${diafygi(dir.endsWith('/') ? dir : `${dir}/`)}${diafygi(arxi)}[^/]*${diafygi(m[2])}$`);
}

/**
 * @param {string[]} allagmena  αλλαγμένα αρχεία (διαδρομές με «/» από τη ρίζα)
 * @param {{arxeia: string[], keimeno: (p: string) => string, yparxei: (p: string) => boolean}} repo
 * @returns {{pliris: boolean, tests: string[], logoi: string[]}}
 */
export function epireazomena(allagmena, { arxeia, keimeno, yparxei }) {
  const ola = arxeia.filter(p => TEST.test(p)).sort();
  const logoi = [];
  const olokliri = logos => ({ pliris: true, tests: ola, logoi: [...logoi, `ΟΛΗ η σουίτα: ${logos}`] });
  const lista = [...new Set((allagmena || []).map(p => String(p).trim().replace(/\\/g, '/')).filter(Boolean))];
  if (!lista.length) return olokliri('δεν βρέθηκαν αλλαγμένα αρχεία (αβεβαιότητα)');

  // αντίστροφο γράφημα: όνομα αρχείου → αρχεία κώδικα που το αναφέρουν
  const kataOnoma = new Map();
  for (const p of arxeia) { const b = basename(p); if (!kataOnoma.has(b)) kataOnoma.set(b, []); kataOnoma.get(b).push(p); }
  const exartomena = new Map(); // p → Set(αρχεία κώδικα που εξαρτώνται από το p)
  const dynamika = [];
  const sarotes = [];
  const modulesRepo = [];
  for (const s of arxeia) {
    if (!KODIKAS.test(s)) continue;
    let t; try { t = xorisSxolia(keimeno(s)); } catch { dynamika.push([s, /./]); continue; }
    if (TEST.test(s) && SAROSI.test(t)) sarotes.push(s);
    if (!TEST.test(s) && SAROSI_REPO.test(t)) modulesRepo.push(s);
    for (const m of t.matchAll(DYNAMIKO)) dynamika.push([s, motivo(s, m[1])]);
    for (const on of new Set(t.match(ONOMA) || [])) for (const p of kataOnoma.get(basename(on)) || []) {
      if (p === s) continue;
      if (!exartomena.has(p)) exartomena.set(p, new Set());
      exartomena.get(p).add(s);
    }
  }
  const testsPou = arxeio => {
    const eida = new Set([arxeio]), oura = [arxeio], vrethikan = new Set();
    while (oura.length) {
      const x = oura.shift();
      for (const s of [...(exartomena.get(x) || []), ...dynamika.filter(([, re]) => re.test(x)).map(([d]) => d)]) {
        if (eida.has(s)) continue;
        eida.add(s);
        if (TEST.test(s)) vrethikan.add(s);
        // οι δύο παραγόμενες σελίδες: τις φορτώνουν τα selida_* (όχι μέσω κάθε script που τις γράφει / αναφέρει)
        else if (SELIDES.test(s)) for (const t of ola) { if (SELIDA.test(t)) vrethikan.add(t); }
        else oura.push(s);
      }
    }
    return vrethikan;
  };

  // τεστ που φτάνουν σε κώδικα που σαρώνει φάκελο: τρέχουν σε κάθε PR (δεν ξέρουμε ποια αρχεία διαβάζουν)
  const panta = new Set();
  for (const s of sarotes) panta.add(s);
  for (const m of modulesRepo) for (const t of testsPou(m)) panta.add(t);
  const tests = new Set(panta);
  if (panta.size) logoi.push(`πάντα ${panta.size} τεστ που σαρώνουν φακέλους: ${[...panta].map(s => basename(s)).sort().join(', ')}`);
  for (const p of lista) {
    const pl = PLIRIS.find(([re]) => re.test(p));
    if (pl) return olokliri(`άλλαξε ${pl[1]} (${p})`);
    if (TEST.test(p)) {
      if (yparxei(p)) { tests.add(p); logoi.push(`${p}: αλλαγμένο τεστ`); } else logoi.push(`${p}: σβήστηκε (τεστ)`);
      continue;
    }
    if (!yparxei(p)) return olokliri(`σβήστηκε / μετονομάστηκε το ${p}`);
    const t = testsPou(p);
    if (!t.size && ADIAFORA.test(p)) { logoi.push(`${p}: τεκμηρίωση (μόνο τα τεστ που σαρώνουν φακέλους)`); continue; }
    if (SELIDES.test(p)) for (const s of ola) if (SELIDA.test(s)) t.add(s);
    if (!t.size) return olokliri(`κανένα τεστ δεν φτάνει το ${p} (αβεβαιότητα)`);
    for (const s of t) tests.add(s);
    logoi.push(`${p} → ${t.size} τεστ: ${[...t].map(s => basename(s)).sort().join(', ')}`);
  }
  if (!tests.size) return olokliri('η επιλογή βγήκε κενή (αβεβαιότητα)');
  return { pliris: false, tests: [...tests].sort(), logoi };
}

function git(args) { return execFileSync('git', args, { cwd: RIZA, encoding: 'utf8', maxBuffer: 64 << 20, windowsHide: true }); }

function main(argv) {
  const i = argv.indexOf('--arxeia'), b = argv.indexOf('--base'), h = argv.indexOf('--head');
  let allagmena = [];
  try {
    if (i >= 0) allagmena = argv.slice(i + 1);
    else if (b >= 0 && h >= 0) allagmena = git(['diff', '--name-only', '--no-renames', `${argv[b + 1]}...${argv[h + 1]}`]).split('\n');
    else throw new Error('χρήση: --base <sha> --head <sha> ή --arxeia <αρχεία…>');
  } catch (e) {
    process.stderr.write(`⚠ ${String(e.message || e).split('\n')[0]}\n`);
    allagmena = [];
  }
  const arxeia = git(['ls-files']).split('\n').filter(Boolean);
  const r = epireazomena(allagmena, {
    arxeia, keimeno: p => readFileSync(join(RIZA, p), 'utf8'), yparxei: p => existsSync(join(RIZA, p)),
  });
  for (const l of r.logoi) process.stderr.write(`· ${l}\n`);
  process.stderr.write(r.pliris ? `▶ ΟΛΗ η σουίτα: ${r.tests.length} αρχεία τεστ\n`
    : `▶ ${r.tests.length} από ${arxeia.filter(p => TEST.test(p)).length} αρχεία τεστ\n`);
  process.stdout.write(r.tests.map(t => `${t}\n`).join(''));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main(process.argv.slice(2));
