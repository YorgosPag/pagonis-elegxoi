// Ξαναφτιάχνει το public/index.html από το ΕΛΕΓΧΟΙ.html, αλλάζοντας ΜΟΝΟ τον φορτωτή:
//   node scripts/viewer.mjs kolokytha                       (πηγή: ΕΛΕΓΧΟΙ.html του φακέλου του έργου)
//   node scripts/viewer.mjs kolokytha --pigi <αντίγραφο>    (πηγή: αντίγραφο έξω από το _CLAUDE· ίδιος έλεγχος, ίδια έξοδος)
// Βάζει και τα κουμπιά του viewer που λείπουν (public/v3/koumpia_viewer.json).
// Κάθε σημείο αλλαγής πρέπει να βρεθεί ακριβώς μία φορά. Αλλιώς σταματά χωρίς να γράψει.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RIZA, fakelosErgou, kyrio } from './koina.mjs';
import { diadromiPigis, elegxeKaiPeta, fortose, fortoseKoumpia, symplirose } from './viewer_filakas.mjs';

const OTHONI = `<section id="eisodos" aria-labelledby="eisodos-titlos">
<h2 id="eisodos-titlos">Έλεγχοι έργου</h2>
<p id="eisodos-minima" role="status">Φόρτωση…</p>
<button id="syndesi" type="button" hidden>Σύνδεση με Google</button>
<button id="exodos-othonis" type="button" hidden>Αποσύνδεση</button>
</section>
`;

const ALLAGES = [
  ['</head>', '<meta name="robots" content="noindex,nofollow">\n<link rel="stylesheet" href="fortotis.css">\n</head>'],
  ['<body>\n', `<body>\n${OTHONI}`],
  ['<p id="made"></p>\n', '<p id="made"></p>\n<button id="exodos" type="button" hidden>Αποσύνδεση</button>\n'],
  [`<script>document.write('<script src="ergo.js?t=' + Date.now() + '"><\\/script>');</script>\n`, ''],
  [`<script>(window.ELEGXOI.E && window.ELEGXOI.E.arxeia || []).forEach(f => document.write('<script src="' + f + '?t=' + Date.now() + '"><\\/script>'));</script>\n`, ''],
  ['<script>\n{\n', '<script>\nwindow.ELEGXOI.trexe = () => {\n'],
  ['\nall();\n}\n</script>\n</body>', '\nall();\n};\n</script>\n<script type="module" src="fortotis.js"></script>\n</body>'],
];

kyrio(([ergo, ...alla]) => {
  let html = readFileSync(diadromiPigis(alla, fakelosErgou(ergo), join), 'utf8').replaceAll('\r\n', '\n');
  for (const [palio, neo] of ALLAGES) {
    const fores = html.split(palio).length - 1;
    if (fores !== 1) throw new Error(`Το σημείο «${palio.trim().slice(0, 60)}» βρέθηκε ${fores} φορές αντί για 1. Άλλαξε ο φορτωτής του viewer;`);
    html = html.replace(palio, () => neo);
  }
  const s = symplirose(html, fortoseKoumpia(join(RIZA, 'public', 'v3', 'koumpia_viewer.json')));   // ΑΝΕΒ-02 Φάση 1
  if (s.mpikan.length) console.log(`  κουμπιά του viewer από το repository: ${s.mpikan.join(', ')}`);
  html = s.html;
  elegxeKaiPeta(html, fortose(join(RIZA, 'public', 'v3', 'apaitoumena_dom.json')));   // ΑΝΕΒ-02: πριν γραφτεί/ανέβει τίποτα
  writeFileSync(join(RIZA, 'public', 'index.html'), html, 'utf8');
  console.log('✓ public/index.html έτοιμο');
});
