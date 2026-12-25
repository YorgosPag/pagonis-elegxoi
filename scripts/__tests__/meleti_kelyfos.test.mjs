// #117: η σελίδα μελέτης (public/meleti.html, από το scripts/meleti.mjs) φορτώνει από νωρίς το κοινό κέλυφος kelyfos.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const ana = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const arxi = ana('scripts/meleti.mjs').match(/const ARXI = `([\s\S]*?)`;/)[1];

test('η αρχή της σελίδας μελέτης κάνει modulepreload το kelyfos.js μία φορά, πριν από τον φορτωτή', () => {
  const link = '<link rel="modulepreload" href="kelyfos.js">';
  assert.equal(arxi.split(link).length - 1, 1);
  assert.ok(arxi.indexOf(link) < arxi.indexOf('<script type="module" src="meleti-fortotis.js">'));
  assert.ok(existsSync(new URL('../../public/kelyfos.js', import.meta.url)), 'το kelyfos.js υπάρχει στο public/');
});

test('το kelyfos.js είναι σκέτο module: φορτώνεται χωρίς να αλλάξει τη σελίδα (καμία ενέργεια στο επίπεδο του αρχείου)', async () => {
  const m = await import('../../public/kelyfos.js');
  assert.equal(typeof m.kelyfos, 'function');
  assert.equal(m.syndesmos('meleti', '?ergo=k'), '/meleti.html?ergo=k');
});

// ΜΕΛ-3D (#65): ο viewer v3 στη σελίδα μελέτης θέλει τον ίδιο importmap με τη σελίδα ελέγχων, πριν από κάθε module.
test('η αρχή της σελίδας μελέτης έχει τον importmap του three (τοπικά, χωρίς CDN) πριν από κάθε module', () => {
  const im = arxi.indexOf('<script type="importmap">');
  assert.ok(im >= 0);
  assert.ok(im < arxi.indexOf('<link rel="modulepreload"') && im < arxi.indexOf('<script type="module"'));
  const xartis = JSON.parse(arxi.slice(arxi.indexOf('>', im) + 1, arxi.indexOf('</script>', im)));
  assert.equal(xartis.imports.three, './v3/vendor/three/build/three.module.min.js');
  assert.ok(existsSync(new URL('../../public/v3/vendor/three/build/three.module.min.js', import.meta.url)));
  assert.ok(ana('public/index.html').includes(arxi.slice(im, arxi.indexOf('</script>', im) + 9)), 'ίδιος χάρτης με τη σελίδα ελέγχων');
});

test('η παραγόμενη σελίδα μελέτης ανοίγει τον κοινό v3 (meleti3d_selida.js) και τις πηγές του φορτωτή (MELETI3D)', () => {
  const html = ana('public/meleti.html');
  assert.ok(html.includes("import('./v3/meleti3d_selida.js')"));
  assert.ok(html.includes('window.MELETI3D'));
  assert.ok(ana('public/meleti-fortotis.js').includes('window.MELETI3D = { ...pigesMontelou('));
});

test('στο κινητό το «▤ Πίνακες» της σελίδας μπαίνει στη γραμμή φύλλων του 3D (pinakes: κουμπί #tdockb, κλείσιμο #tclose)', () => {
  const html = ana('public/meleti.html');
  assert.ok(html.includes("pinakes:{stoxos:document.getElementById('tdockb'),kleisimo:document.getElementById('tclose')}"));
  for (const id of ['tdockb', 'tclose']) assert.ok(html.includes(`id="${id}"`), `υπάρχει το #${id}`);
});

// ΜΕΛ-ΜΙΑ-ΠΗΓΗ (#466, με τη διόρθωση της 23/12): ένα 3D, ο v3 με το IFC. Η εμφάνιση του σχηματικού μένει ως στυλ προβολής
// (προεπιλογή «Σχηματικό»)· οι στρώσεις της μελέτης μπαίνουν στον v3. ΦΕΡ-ΜΕΛ-01 (#532): το αντίγραφο walls3d / beams
// αποσύρθηκε από το 3D (Κ-099)· το κέλυφος μόνο από το IFC.
test('η σελίδα μελέτης ανοίγει τον v3 με στυλ «Σχηματικό», με τις στρώσεις και τον έλεγχο έκδοσης', () => {
  const html = ana('public/meleti.html');
  // η προεπιλογή (STYL_MELETIS = «Σχηματικό») και η μνήμη της επιλογής ζουν στο meleti3d_selida.js, όχι στο κέλυφος
  assert.ok(!/styl:'(sxhmatiko|realistiko)'/.test(html), 'το κέλυφος δεν γράφει δικό του στυλ');
  assert.ok(html.includes('mnimi:(()=>{try{return localStorage}catch(_){return null}})()'), 'η σελίδα δίνει τη μνήμη της επιλογής');
  assert.ok(html.includes('meleti:D'), 'η μελέτη (με paragogi.sha256_ifc) πάει στον έλεγχο έκδοσης');
  assert.ok(html.includes('stroseis:({THREE:T,v3})=>'), 'οι στρώσεις χτίζονται με το three του v3');
  assert.ok(html.includes('[SC,ROOT3].forEach('), 'τα ίδια φίλτρα στρώσεων (apply) και στις στρώσεις του v3');
});

test('ένας κώδικας στρώσεων για τον v3 και για το παλιό σχηματικό (όχι αντίγραφο)', () => {
  const html = ana('public/meleti.html');
  assert.equal(html.split('const stroseisMeletis=(T,IN,PL,G3,ktirio,opt={})=>{').length - 1, 1);
  assert.ok(html.includes('stroseisMeletis(T,IN,[],{},null,{xorisFylla:true})'), 'στον v3: χωρίς κτίριο από το αντίγραφο και χωρίς εικονικά φύλλα (#492α)');
  assert.ok(html.includes('stroseisMeletis(T,SC,[PLANE],G3,null)'), 'στο εφεδρικό σχηματικό: επίσης χωρίς κτίριο (#532)');
  assert.equal(html.split('CURK=FKEY(f)').length - 1, 1, 'τα έπιπλα του 3D χτίζονται σε ένα μόνο σημείο');
});

// ΦΕΡ-ΜΕΛ-01 (#532, Κ-099): κανένα διπλό mesh. Τοίχοι, δοκοί, πλάκες, εξώστης, στηθαία, πρέκια και κάσες στο 3D έρχονται
// ΜΟΝΟ από το GLB του IFC (με GlobalId)· η σελίδα δεν χτίζει δικά της από το χειροποίητο αντίγραφο (walls3d / beams / …).
test('ΦΕΡ-ΜΕΛ-01: το 3D της σελίδας δεν χτίζει φέροντα / κέλυφος από το αντίγραφο (κανένα διπλό mesh με το IFC)', () => {
  const html = ana('public/meleti.html');
  for (const x of ['(D.walls3d||D.walls).forEach(w=>(CURK=', "CURK='dokaria';D.beams", 'D.etics.forEach(q=>prism(', 'D.lintels.forEach(q=>prism(',
    'D.parapets.forEach(q=>prism(', "CURK='exwsths';if(HASB)", 'otanAntigrafo', 'otanSxhmatiko'])
    assert.ok(!html.includes(x), `δεν υπάρχει: ${x}`);
  const kliseis = [...html.matchAll(/stroseisMeletis\(T,(?:IN|SC),\[[^\]]*\],(?:\{\}|G3),([^,)]+)/g)].map(m => m[1]);
  assert.deepEqual(kliseis, ['null', 'null'], 'και οι δύο χρήσεις χωρίς κτίριο (ktirio = null)');
  assert.ok(html.includes('const build3='), 'το εφεδρικό σχηματικό (χωρίς v3) μένει, μόνο με τις στρώσεις');
  assert.ok(/const XORIS_IFC_3D='[^']*μόνο από το IFC/.test(html), 'και το λέει στον χρήστη');
});

test('Τομή στο ύψος, Όψη τοίχου, Ήλιος / Νύχτα, Άνοιγμα φύλλων περνούν στον v3 (και στα δύο στυλ)', () => {
  const html = ana('public/meleti.html');
  for (const x of ['if(naiV3())V3P.tomi(v);', 'if(naiV3()){if(!V3P.opsi([cam[0],cam[1],YPSI.matia],[tgt[0],tgt[1],YPSI.stoxos]))', 'V3P.geniki()',
    "V3P.ilios(SUN?'ilios':NIGHT?'nyxta':'kanoniko'", "V3P.ilios(NIGHT?'nyxta':SUN?'ilios':'kanoniko')", 'OPR=requestAnimationFrame(opnLoop)'])
    assert.ok(html.includes(x), `υπάρχει: ${x}`);
  assert.ok(!html.includes("['three','cut','wv','sun'].forEach(i=>document.getElementById(i).hidden=true)"), 'τα χειριστήρια δεν κρύβονται στον v3');
});

test('ο τονισμός της όψης τοίχου χτίζεται με το three της σκηνής του (όχι δύο three.js σε μία σκηνή) και με φρουρό', () => {
  const html = ana('public/meleti.html');
  assert.ok(html.includes('T3=T;ROOT3=stroseis3(T)'), 'κρατά το three του v3');
  assert.ok(html.includes('const HLWT=()=>naiV3()?T3:THREE'), 'v3 → T3, παλιό σχηματικό → THREE του CDN');
  assert.ok(/new TT\.BoxGeometry\(W,H3\(r\),1\)/.test(html) && !/new THREE\.BoxGeometry\(W,H3/.test(html), 'το HLW με το TT');
  assert.ok(html.includes('if(TT&&P3){'), 'χωρίς σκηνή ή three: καμία προσθήκη (όχι TypeError)');
  assert.ok(html.includes("WVM('Η όψη τοίχου δεν γίνεται"), 'μήνυμα στον χρήστη όταν λείπει το πλαίσιο της μελέτης');
});

test('κανένα σταθερό κείμενο μοντέλου στο κέλυφος: η δοκός από τα IfcBeam, τα ύψη παράμετροι (#466, ΑΛΛΑΓΕΣ σημ. 7)', () => {
  const html = ana('public/meleti.html');
  for (const x of ['+8,50', 'καθαρό 2,40', 'ΚΥΡΙΟ 14/12', "?145:s.tag==='Φ4'?200:270", "?145:q.tag==='Φ4'?200:262", 'cam[1],150]', 'cam[0],150,'])
    assert.ok(!html.includes(x), `δεν υπάρχει πια: ${x}`);
  assert.ok(html.includes("const YPSI={fos:{'Φ2':145,'Φ4':200},fosAllo:270,fosAlloNyxta:262,matia:150,stoxos:135}"), 'τα ύψη σε ένα σημείο');
  assert.ok(html.includes('const DOKOS_ANTIGRAFO={kato:240,pano:275}'), 'η δοκός του αντιγράφου σε ένα σημείο');
  assert.ok(html.includes('const dk=V3P.dokaria&&V3P.dokaria();if(dk)DOKL.textContent=keimenoDokou(dk)'), 'η ετικέτα της κάτοψης από το IFC');
});

// #493 (ΜΕΛ-ΑΝΑΠΤ-01): η αλλαγή όψης κρύβει ΚΑΙ τον v3, όχι μόνο το παλιό #three.
test('τα Αναπτύγματα (openElev) κρύβουν τον v3· το 3D και η Κάτοψη τον δείχνουν / κρύβουν από τον ίδιο δρόμο (setMode → v3Meletis)', () => {
  const html = ana('public/meleti.html');
  const i = html.indexOf('function openElev(');
  const kormos = html.slice(i, html.indexOf("document.getElementById('elev')", i));
  assert.ok(kormos.includes('mode3=false;if(V3P)V3P.deixe(false);'), 'το openElev κρύβει τον v3 (V3P.deixe(false))');
  assert.ok(html.includes("if(neo3(m)){document.getElementById('three').hidden=true;return v3Meletis(true)}v3Meletis(false);"), 'το setMode δείχνει / κρύβει τον v3');
});

// #492 (α): στο v3 τα φύλλα των ανοιγμάτων είναι του IFC· τα εικονικά της μελέτης δεν φτιάχνονται.
test('τα εικονικά φύλλα ανοιγμάτων της μελέτης δεν φτιάχνονται στον v3 (μόνο στο παλιό σχηματικό)', () => {
  const html = ana('public/meleti.html');
  assert.equal(html.split('if(!a.h||opt.xorisFylla)return;').length - 1, 1);
  assert.ok(html.includes('stroseisMeletis=(T,IN,PL,G3,ktirio,opt={})=>'));
  assert.ok(html.includes('stroseisMeletis(T,SC,[PLANE],G3,'), 'το παλιό σχηματικό δεν περνά την επιλογή: κρατά τα φύλλα του');
});

// #497: η επιλογή στοιχείων των στρώσεων ζει στο epilogi_stroseon.js, όχι στο κέλυφος.
test('το κλικ σε στοιχείο των στρώσεων περνά από το κοινό module του v3 (όχι δικός ακροατής στο κέλυφος)', () => {
  const html = ana('public/meleti.html');
  assert.ok(!html.includes('pickStroseis'), 'ο δικός του ακροατής του κελύφους έφυγε');
  assert.ok(html.includes('otanEpilogi:i=>show(i)'));
});
