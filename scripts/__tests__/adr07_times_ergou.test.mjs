// ADR-0007: το repo είναι δημόσιο, άρα κανένα αρχείο του git δεν γράφει στοιχεία που δείχνουν ποιο είναι το έργο ή ποιος
// συμμετέχει. Το τεστ σαρώνει ΜΟΡΦΕΣ, ποτέ γνωστές τιμές, ώστε το ίδιο να μην περιέχει κανένα στοιχείο έργου:
// * γεωγραφική θέση (φ / λ στην Ελλάδα) με 3 ή περισσότερα δεκαδικά, δηλαδή ακρίβεια οικοπέδου· 2 δεκαδικά = πόλη, επιτρέπονται·
// * ζεύγος συντεταγμένων ΕΓΣΑ 87 (E, N) στην ίδια γραμμή, ή μία τους δίπλα σε όνομα πεδίου (eastings, northings)·
// * ΑΦΜ και ΚΑΕΚ, όταν ο αριθμός είναι δίπλα στη λέξη·
// * email και τηλέφωνα, εκτός από τα φανερά συνθετικά (RFC 2606, όλο μηδενικά)·
// * το όνομα του έργου με ελληνικά γράμματα, σε όποια πτώση (μεταγραφή ΕΛΟΤ 743 → PROEPILOGI). Τα λατινικά: onoma_ergou.mjs.
// Τις διαδρομές τις ελέγχει το adr07_dimosia_dedomena.test.mjs, τους κωδικούς ακινήτων το kodikoi_akiniton.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PROEPILOGI } from '../../public/proepilogi.js';

const RIZA = join(import.meta.dirname, '..', '..');

// ---- θέση ----
const FI = String.raw`(?<![\d.])(?:3[4-9]|4[01])\.\d{3,}(?!\d)`, LA = String.raw`(?<![\d.])(?:19|2[0-9])\.\d{3,}(?!\d)`;
const KLEIDI_THESIS = String.raw`(?:platos|mikos|latitude|longitude|(?<![a-z])(?:lat|lon|lng)|[φλ])['"\]]?\s*[:=(]\s*['"]?-?`;
const METAXY = String.raw`[\s,;/°'"]{1,6}`;   // φ και λ δίπλα δίπλα· όχι κουτί bb με άλλη τιμή ανάμεσα
const gewgrafiki = new RegExp(`${KLEIDI_THESIS}(?:${FI}|${LA})|${FI}${METAXY}${LA}|${LA}${METAXY}${FI}`, 'i');
const E = String.raw`(?<![\d.])[1-9]\d{5}(?:\.\d+)?(?![\d.])`, N = String.raw`(?<![\d.])(?:3[89]|4[0-6])\d{5}(?:\.\d+)?(?![\d.])`;
const egsa = new RegExp(`(?:easting|northing|egsa)\\w*['"\\]]?\\s*[:=(]\\s*\\[?['"]?(?:${E}|${N})|${E}[\\s,;'"]{1,6}${N}|${N}[\\s,;'"]{1,6}${E}`, 'i');

// ---- μητρώα ----
const mitroo = /(?<!\p{L})(?:Α\.?Φ\.?Μ\.?|afm)(?!\p{L})\D{0,6}\d{9}(?!\d)|(?<!\p{L})(?:ΚΑΕΚ|kaek)(?!\p{L})\D{0,6}\d{12}/iu;

// ---- επαφές ----
const EMAIL = /([\w.+-]+)@([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})(?![\w-])/gi;
/** RFC 2606 (example.*, .example, .invalid, .test), «onoma@…» των οδηγιών, όνομα χώρου με 1–2 γράμματα (a@b.gr), ή ο χρήστης «git» μιας διεύθυνσης SSH αποθετηρίου. */
const synthEmail = (topiko, xoros) => (topiko === 'git' && /^(?:github|gitlab)\.com$/i.test(xoros)) || /(?:^|\.)example(?:\.\w+)?$|\.(?:invalid|test|localhost)$/i.test(xoros)
  || topiko.toLowerCase() === 'onoma' || /^[a-z0-9]{1,2}\.[a-z]+$/i.test(xoros);
const TIL = /(?:\+30|tel:|τηλ[\p{L}.:]*)[\s:]*(\d[\d -]{8,}\d)|(?<![\d.])((?:2\d{2}|69\d)[ -]\d{3}[ -]?\d{4}|2\d{3}[ -]\d{3}[ -]?\d{3})(?!\d)/giu;
const synthTil = t => { const d = t.replace(/\D/g, ''); return /0{6}$/.test(d) || d.endsWith('12345678'); };

// ---- όνομα με ελληνικά ----
const DIPLA = Object.freeze({ ου: 'ou', αυ: 'av', ευ: 'ev' });
const MONA = Object.freeze({ α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o',
  π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o' });
/** Μεταγραφή ΕΛΟΤ 743 (ISO 843), χωρίς τόνους, πεζά. */
export const latinika = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/ου|αυ|ευ/g, d => DIPLA[d]).replace(/[α-ω]/g, g => MONA[g] ?? g);
const onomaEllinika = l => (l.match(/[\p{Script=Greek}\p{M}]{4,}/gu) || []).some(w => latinika(w).startsWith(PROEPILOGI));

// ---- GlobalId του IFC ----
/** 22 χαρακτήρες base64 του IFC, με πεζά και κεφαλαία. Το πραγματικό δεν ξεχωρίζει από τυχαίο συνθετικό, γι' αυτό το
 *  συνθετικό οφείλει να φαίνεται: 6+ γράμματα ή 6+ ψηφία στη σειρά (0aBcDeF…, 0123456…), ανεξάρτητα από ό,τι παρεμβάλλεται. */
const GID = /(?:(?<![\w$+.-])|(?<=%[0-9A-Fa-f]{2}))[0-3](?=[\w$]*[a-z])(?=[\w$]*[A-Z])[\w$]{21}(?![\w$+=])/g;
/** Κείμενο base64 που δηλώνεται ως τέτοιο (integrity, data:): το «/» μέσα του δεν είναι διαδρομή. */
const VASI64 = /(?:sha\d{3}-|base64,)[\w+/]+=*/g;
const stiSeira = x => [1, -1].some(v => [...x].reduce(([n, max], c, i) => {
  const m = i && c.charCodeAt(0) - x.charCodeAt(i - 1) === v ? n + 1 : 1;
  return [m, Math.max(max, m)];
}, [0, 0])[1] >= 6);
export const synthGid = g => stiSeira(g.toLowerCase().replace(/[^a-z]/g, '')) || stiSeira(g.replace(/\D/g, ''));

/** Κάθε μορφή: γραμμή → έχει εύρημα; */
export const MORFES = Object.freeze({
  gewgrafiki: l => gewgrafiki.test(l),
  egsa: l => egsa.test(l),
  mitroo: l => mitroo.test(l),
  email: l => [...l.matchAll(EMAIL)].some(m => !synthEmail(m[1], m[2])),
  tilefono: l => [...l.matchAll(TIL)].some(m => !synthTil(m[1] ?? m[2])),
  onoma: onomaEllinika,
  globalid: l => (l.replace(VASI64, '').match(GID) || []).some(g => !synthGid(g)),
});

/** Εξαιρέσεις {αρχείο: {logos, morfes}}: μόνο αυτές οι μορφές, σε αυτό το αρχείο. Ο κατάλογος μόνο μικραίνει. */
const ETAIREIA = Object.freeze({ logos: 'εταιρεία: τα δημόσια στοιχεία επικοινωνίας της στην κεφαλίδα (παραγόμενη σελίδα)', morfes: ['email', 'tilefono'] });
export const EXAIRESEIS = Object.freeze({ 'public/index.html': ETAIREIA, 'public/meleti.html': ETAIREIA });
const ANOTATO_EXAIRESEON = 2;

/** Βιβλιοθήκες τρίτων όπως ήρθαν, και δυαδικά. */
const EKTOS = /^public\/v3\/vendor\/|^public\/elegxoi3d_three-|\.(?:png|jpe?g|gif|ico|webp|woff2?|ttf|otf|pdf|zip|glb|gltf|bin)$/i;

/** [{ grammi, morfi }], 1-based. Ποτέ η τιμή: το μήνυμα του CI είναι κι αυτό δημόσιο. */
export const vreSeKeimeno = keimeno => keimeno.split(/\r?\n/).flatMap((l, i) =>
  Object.entries(MORFES).filter(([, f]) => f(l)).map(([morfi]) => ({ grammi: i + 1, morfi })));
export const paravaseis = (arxeia, exaireseis = EXAIRESEIS) => Object.entries(arxeia).flatMap(([a, k]) =>
  vreSeKeimeno(k).filter(e => !exaireseis[a]?.morfes.includes(e.morfi)).map(e => `${a}:${e.grammi} ${e.morfi}`));

const arxeiaGit = () => Object.fromEntries(
  execFileSync('git', ['ls-files', '-z'], { cwd: RIZA, encoding: 'utf8' }).split('\0').filter(f => f && !EKTOS.test(f))
    .map(f => [f, readFileSync(join(RIZA, f), 'utf8')]));

// Συνθετικές τιμές που φτιάχνονται την ώρα του τεστ, ώστε το ίδιο το αρχείο να μην ταιριάζει με τις μορφές του.
const fi = (38 + 1 / 7).toFixed(7), la = (23 + 1 / 7).toFixed(7), e87 = String(4e5 + 1234.5), n87 = String(42e5 + 1234.5);
const til = ['2310', '987', '654'], papaki = (a, b) => [a, b].join('@');
const gidTyxaio = ['3Xk9Q', 'v$2Lw', '7Zt_0', 'Rb5Ym', '8a'].join('');   // τυχαίο, χωρίς σειρά: έτσι μοιάζει το πραγματικό

test('vreSeKeimeno: πιάνει κάθε μορφή', () => {
  for (const [k, morfi] of [
    [`{ geo_platos: ${fi} }`, 'gewgrafiki'], [`"lon": "${la}"`, 'gewgrafiki'], [`lat = ${fi};`, 'gewgrafiki'], [`[${fi}, ${la}]`, 'gewgrafiki'],
    [`${la} / ${fi}`, 'gewgrafiki'], [`geo_mikos: ${la.slice(0, 6)}`, 'gewgrafiki'],
    [`eastings: ${e87}`, 'egsa'], [`Northings = ${n87}`, 'egsa'], [`(${e87}, ${n87})`, 'egsa'], [`${n87} ${e87}`, 'egsa'],
    [`ΑΦΜ: ${'98765432'}1`, 'mitroo'], [`Α.Φ.Μ. ${'98765432'}1`, 'mitroo'], [`ΚΑΕΚ ${'19'.repeat(6)}`, 'mitroo'],
    [papaki('maria.p', 'etaireia.gr'), 'email'], [papaki('x', 'gmail.com'), 'email'], [papaki('git', 'etaireia.gr'), 'email'], [papaki('maria', 'github.com'), 'email'],
    [`tel:+30${til.join('')}`, 'tilefono'], [`τηλ. ${til.join('')}`, 'tilefono'], [til.join(' '), 'tilefono'], [`${til[0]} ${til[1]}${til[2]}`, 'tilefono'],
    [['694', '7', '65', '4321'].join('').replace(/^(...)(...)/, '$1 $2 '), 'tilefono'],
    [`gid: '${gidTyxaio}'`, 'globalid'], [`IFCWALL('${gidTyxaio}',#5)`, 'globalid'],
    ...['?gid=G', 'gid=G', '/G', 'https://dokimi.example/s/G/thema', '?a=1&gid=G&b=2', '#G', '?epistrofi=%2Fs%3Fgid%3DG', '%2FG', '%2fG', '%3dG'].map(k => [k.replace('G', () => gidTyxaio), 'globalid']),
  ]) assert.deepEqual(vreSeKeimeno(k), [{ grammi: 1, morfi }], k);
  assert.deepEqual(vreSeKeimeno(`α\n{ lat: ${fi} }`), [{ grammi: 2, morfi: 'gewgrafiki' }]);
});

test('vreSeKeimeno: δεν πιάνει συνθετικά, πόλη, σταθερές ή άσχετους αριθμούς', () => {
  for (const k of ['{ lat: 40.5, lon: 22.5 }', '{ lat: 40.64, lon: 22.94 }', '18.697374558 + 24.06570982441908 * n', `x = ${fi};`, 'platos: 1.2345', `bb: [${fi}, 3, ${la}]`,
    's * 16807 % 2147483647', 'zIndex: 2147483000', 'rgb 200 100 300', '#123456 και 4100000', papaki('a', 'b.gr'), papaki('melos', 'dokimi.example'),
    papaki('x', 'example.com'), papaki('onoma', 'gmail.com'), `${papaki('git', 'github.com')}:allos/apothetirio.git`, 'three@0.170.0', 'tel:+306900000000', '+30 210 000 0000', '690 000 0000', '2026-12-25 19:26',
    'το ΑΦΜ λείπει', 'κολόνα και κολοβό',
    "gid: '1aB2cD3eF4gH5iJ6kL7mN8'", '?gid=1aB2cD3eF4gH5iJ6kL7mN8', 'gid=1aB2cD3eF4gH5iJ6kL7mN8', '/1aB2cD3eF4gH5iJ6kL7mN8', '%2f1aB2cD3eF4gH5iJ6kL7mN8', '%3d1aB2cD3eF4gH5iJ6kL7mN8',
    `"integrity": "sha512-ab+c/${gidTyxaio.replace(/[$_]/g, 'x')}/dE=="`, `url(data:font/woff2;base64,d09G/${gidTyxaio.replace(/[$_]/g, 'x')}/AA=)`, "'0123456789abcdefABCDEF'", 'IfcRelContainedInSpatialStructure', '1123456789012345678901']) assert.deepEqual(vreSeKeimeno(k), [], k);
});

test('όνομα έργου με ελληνικά: βρίσκεται από τη μεταγραφή, με τόνους, κεφαλαία και πτώσεις', () => {
  assert.equal(latinika('Συνθετικό Έργο Θήβα'), 'synthetiko ergo thiva');
  // αντίστροφα: ελληνική γραφή του PROEPILOGI, φτιαγμένη εδώ και όχι γραμμένη
  const pros = Object.entries({ ...MONA, ς: undefined }).filter(([, v]) => v).sort((a, b) => b[1].length - a[1].length);
  let ell = '', r = PROEPILOGI;
  while (r) { const [g, v] = pros.find(([, x]) => r.startsWith(x)) ?? [r[0], r[0]]; ell += g; r = r.slice(v.length); }
  for (const k of [ell, ell.toUpperCase(), `${ell}ς`, `οδός ${ell[0].toUpperCase()}${ell.slice(1)} 5`]) assert.deepEqual(vreSeKeimeno(k), [{ grammi: 1, morfi: 'onoma' }]);
});

test('αρχεία του git: κανένα στοιχείο του έργου ή προσώπου', () => {
  const arxeia = arxeiaGit();
  assert.ok(Object.hasOwn(arxeia, 'docs/adr/0007-dimosia-repos-synthetika-dedomena.md'), 'η σάρωση βλέπει το repo');
  assert.deepEqual(paravaseis(arxeia), [], 'πραγματικό στοιχείο σε δημόσιο αρχείο: βάλε συνθετική τιμή (ADR-0007)');
});

test('κατάλογος εξαιρέσεων: μόνο οι δηλωμένες μορφές, με λόγο, και μόνο όσο χρειάζονται', () => {
  const arxeia = arxeiaGit();
  assert.deepEqual(paravaseis({ 'public/index.html': `lat: ${fi} tel:+30${til.join('')}` }), ['public/index.html:1 gewgrafiki'], 'η θέση δεν εξαιρείται πουθενά');
  for (const [a, { logos, morfes }] of Object.entries(EXAIRESEIS)) {
    assert.match(logos, /^εταιρεία: .{20,}/, a);
    const vrethikan = new Set(vreSeKeimeno(arxeia[a] ?? '').map(x => x.morfi));
    for (const m of morfes) assert.ok(vrethikan.has(m), `${a}: η εξαίρεση «${m}» δεν χρειάζεται πια`);
  }
  assert.ok(Object.keys(EXAIRESEIS).length <= ANOTATO_EXAIRESEON, 'ο κατάλογος μεγάλωσε: θέλει απόφαση (ADR-0007)');
});
