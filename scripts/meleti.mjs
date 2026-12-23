// Φτιάχνει το public/meleti.html («Κάτοψη μελέτης») από τη σελίδα-κέλυφος meleti.html του φακέλου μελετών του έργου
// ("meletes" στο config.json), προσθέτοντας ΜΟΝΟ τη σύνδεση: την ίδια οθόνη σύνδεσης με τη σελίδα ελέγχων και το
// meleti-fortotis.js, που ορίζει το window.MELETI_LOAD. Η σελίδα είναι μία για όλα τα ακίνητα και δεν έχει δεδομένα.
//   node scripts/meleti.mjs kolokytha
//   node scripts/meleti.mjs kolokytha --pigi <αντίγραφο meleti.html>   (ΜΕΛ-3D #65: κέλυφος από αντίγραφο έξω από το
//   _CLAUDE, όπως το viewer.mjs· ίδιοι έλεγχοι, ίδια έξοδος, οι κωδικοί του δικτύου πάντα από τον φάκελο του έργου)
// Κάθε σημείο αλλαγής πρέπει να βρεθεί ακριβώς μία φορά. Αλλιώς σταματά χωρίς να γράψει.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RIZA, fakelosMeleton, kyrio, listaMeleton } from './koina.mjs';
import { diadromiPigis } from './viewer_filakas.mjs';

// Το κέλυφος δεν έχει <head>: μπαίνουν μπροστά doctype, κωδικοποίηση, viewport, noindex, η εμφάνιση της οθόνης
// σύνδεσης (τα χρώματα της σελίδας ελέγχων) και ο φορτωτής, πριν από κάθε άλλο script.
// #116: πρώτο φύλλο στυλ το κοινό koino.css (ίδια tokens και στοιχεία .k-* με τη σελίδα ελέγχων), πριν από το <style>
// του κελύφους, που έτσι κρατά τον τελευταίο λόγο. Το koino.css έχει μόνο :root και κλάσεις .k-*: η κάτοψη δεν αλλάζει όψη.
// #117: το κοινό κέλυφος kelyfos.js (επάνω γραμμή με καρτέλες «Έλεγχοι | Κάτοψη μελέτης») φορτώνεται από νωρίς
// (modulepreload), για να είναι έτοιμο όταν το κέλυφος της σελίδας το καλέσει με import('./kelyfos.js'), όπως στη
// σελίδα ελέγχων. Το preload δεν εκτελεί τίποτα: χωρίς την κλήση η σελίδα μένει ίδια.
// ΜΕΛ-3D (#65): ο ίδιος importmap με τη σελίδα ελέγχων (three.js r170 τοπικά, χωρίς CDN) για τον viewer v3, πριν από
// κάθε module script.
const ARXI = `<!doctype html>
<html lang="el">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<link rel="stylesheet" href="koino.css">
<link rel="stylesheet" href="fortotis.css">
<style>:root{--sea:#0a2540;--sky:#8fd3ff}#exodos{color:#fff;border-color:#ffffff80;margin-right:8px}</style>
<script type="importmap">{"imports": {"three": "./v3/vendor/three/build/three.module.min.js", "three/addons/": "./v3/vendor/three/examples/jsm/"}}</script>
<link rel="modulepreload" href="kelyfos.js">
<script type="module" src="meleti-fortotis.js"></script>
`;

const OTHONI = `<section id="eisodos" aria-labelledby="eisodos-titlos" hidden>
<h2 id="eisodos-titlos">Κάτοψη μελέτης</h2>
<p id="eisodos-minima" role="status">Φόρτωση…</p>
<button id="syndesi" type="button" hidden>Σύνδεση με Google</button>
<button id="exodos-othonis" type="button" hidden>Αποσύνδεση</button>
</section>
`;

const PISO = '<a id="backx" class="back" href="/" hidden>← Έλεγχοι</a>';

const ALLAGES = [
  ['<header class="top pad">', `${OTHONI}<header class="top pad">`],
  [PISO, `${PISO}<button id="exodos" type="button" hidden>Αποσύνδεση</button>`],
];

kyrio(([ergo, ...alla]) => {
  const fakelos = fakelosMeleton(ergo);
  if (!fakelos) throw new Error(`Το έργο «${ergo}» δεν έχει "meletes" στο config.json`);
  let html = readFileSync(diadromiPigis(alla, fakelos, f => join(f, 'meleti.html')), 'utf8').replace(/^﻿/, '').replaceAll('\r\n', '\n');
  if (/<!doctype|<html[\s>]|<head[\s>]/i.test(html)) throw new Error('Το meleti.html έχει ήδη doctype/html/head. Άλλαξε η μορφή του κελύφους;');
  const symvolaio = html.split('window.MELETI_LOAD').length - 1;
  if (!symvolaio) throw new Error('Το meleti.html δεν ζητά το window.MELETI_LOAD. Άλλαξε το συμβόλαιο;');
  for (const [palio, neo] of ALLAGES) {
    const fores = html.split(palio).length - 1;
    if (fores !== 1) throw new Error(`Το σημείο «${palio.slice(0, 60)}» βρέθηκε ${fores} φορές αντί για 1. Άλλαξε το κέλυφος;`);
    html = html.replace(palio, () => neo);
  }
  // Δίχτυ: η δημόσια σελίδα δεν πρέπει να έχει στοιχεία μελέτης (κανέναν κωδικό ακινήτου του φακέλου).
  for (const { kodikos } of listaMeleton(fakelos)) {
    if (html.includes(kodikos)) throw new Error(`Το κέλυφος περιέχει τον κωδικό «${kodikos}»: δεν ανεβαίνει σε δημόσια σελίδα`);
  }
  writeFileSync(join(RIZA, 'public', 'meleti.html'), ARXI + html, 'utf8');
  console.log('✓ public/meleti.html έτοιμο');
});
