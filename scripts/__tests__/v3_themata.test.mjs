// ΣΥΝ-01 (#56), φάση 1: σοβαρότητα, κανόνας, υπεύθυνος και κατάσταση σε κάθε θέμα BCF 3.0 — καθαρή λογική και εξαγωγή.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  EIDIKOTITES, EKDOSI_THEMATOS, KATASTASEIS, SOVAROTITES, TYPOI, etiketaThematos, typosEmfanisis,
  apoEidos, egkyroThema, extensionsXml, filtroSovarotitas, markupXml, neoGuid, sovarotitaApoEidos, taxinomisi, themaApoEvrima,
} from '../../public/v3/themata.js';

const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b';
const vasi = () => ({
  eidos: 'ΣΥΓΚΡΟΥΣΗ',
  titlos: 'Δοκάρι Δ12 × φρεάτιο ΣΤ-Λ3',
  kanonas: { kodikos: 'ΣΥΓ-11', arthro: 'Κανόνας S×άλλα (σκληρή σύγκρουση)', syndesmoi: ['https://github.com/buildingSMART/BCF-XML'] },
  ypefthynos: 'S',
  syggrafeas: 'Έλεγχος ΣΥΓ-11',
  guid: GUID,
  dimiourgia: '2026-12-20T10:00:00.000Z',
  stoixeia: ['2O2Fr$t4X7Zf8NOew3FLOH'],
});

// xs:sequence του Topic στο markup.xsd του BCF 3.0 (buildingSMART/BCF-XML, release_3_0)
const SEIRA_TOPIC = ['ReferenceLinks', 'Title', 'Priority', 'Index', 'Labels', 'CreationDate', 'CreationAuthor', 'ModifiedDate', 'ModifiedAuthor',
  'DueDate', 'AssignedTo', 'Stage', 'Description', 'BimSnippet', 'DocumentReferences', 'RelatedTopics', 'Comments', 'Viewpoints'];
const SEIRA_EXT = ['TopicTypes', 'TopicStatuses', 'Priorities', 'TopicLabels', 'Users', 'SnippetTypes', 'Stages'];
/** Τα άμεσα παιδιά ενός στοιχείου (με εσοχή n κενά) με τη σειρά που εμφανίζονται. */
const paidia = (s, n) => [...s.matchAll(new RegExp(`^ {${n}}<([A-Za-z]+)[ >]`, 'gm'))].map(m => m[1]);
const sti_seira = (onomata, seira) => onomata.every((x, i) => seira.indexOf(x) >= 0 && (i === 0 || seira.indexOf(onomata[i - 1]) < seira.indexOf(x)));

test('σταθερή αντιστοίχιση: σύγκρουση → Κρίσιμο, προσοχή → Σημαντικό, θέμα μοντέλου → Μικρό', () => {
  assert.deepEqual(apoEidos('ΣΥΓΚΡΟΥΣΗ'), { sovarotita: 'Κρίσιμο', typos: 'Σύγκρουση' });
  assert.deepEqual(apoEidos('ΠΡΟΣΟΧΗ'), { sovarotita: 'Σημαντικό', typos: 'Έλεγχος' });
  assert.deepEqual(apoEidos('ΘΕΜΑ'), { sovarotita: 'Μικρό', typos: 'Θέμα μοντέλου' });
  assert.equal(sovarotitaApoEidos('σύγκρουση'), 'Κρίσιμο');
  assert.equal(sovarotitaApoEidos(' προσοχή '), 'Σημαντικό');
  assert.equal(sovarotitaApoEidos('θέμα μοντέλου'), 'Μικρό');
  assert.deepEqual(SOVAROTITES, ['Κρίσιμο', 'Σημαντικό', 'Μικρό']);
  assert.deepEqual(KATASTASEIS, ['Ανοιχτό', 'Σε εξέλιξη', 'Προς έλεγχο', 'Κλειστό']);
  assert.deepEqual(EIDIKOTITES, ['Α', 'S', 'Η/Μ']);
});

test('μετάλλαξη: άγνωστο είδος / άγνωστη σοβαρότητα → κανένα θέμα', () => {
  for (const e of ['INFO', 'OK', 'ΚΑΤΙ', '', null, undefined, 3]) assert.equal(apoEidos(e), null, String(e));
  assert.equal(themaApoEvrima({ ...vasi(), eidos: 'ΑΓΝΩΣΤΟ' }), null);
  const t = themaApoEvrima(vasi());
  for (const s of ['Critical', 'Μεσαίο', '', null, 'κρίσιμο']) assert.equal(egkyroThema({ ...t, sovarotita: s }), null, String(s));
});

test('μετάλλαξη: θέμα χωρίς κανόνα (ή χωρίς κωδικό / άρθρο) → μη έγκυρο', () => {
  const t = themaApoEvrima(vasi());
  assert.ok(t);
  assert.equal(egkyroThema({ ...t, kanonas: null }), null);
  assert.equal(egkyroThema({ ...t, kanonas: { ...t.kanonas, kodikos: '  ' } }), null);
  assert.equal(egkyroThema({ ...t, kanonas: { ...t.kanonas, arthro: undefined } }), null);
  assert.equal(egkyroThema({ ...t, kanonas: { ...t.kanonas, syndesmoi: ['javascript:alert(1)'] } }), null);
  assert.equal(themaApoEvrima({ ...vasi(), kanonas: undefined }), null);
});

test('μετάλλαξη: άγνωστη κατάσταση, ειδικότητα, τύπος, GUID, ημερομηνία, IfcGuid → μη έγκυρο', () => {
  const t = themaApoEvrima(vasi());
  assert.equal(egkyroThema({ ...t, katastasi: 'Done' }), null);
  assert.equal(egkyroThema({ ...t, ypefthynos: 'Γιώργος' }), null);
  assert.equal(egkyroThema({ ...t, typos: 'Clash' }), null);
  assert.equal(egkyroThema({ ...t, guid: GUID.toUpperCase() }), null);
  assert.equal(egkyroThema({ ...t, dimiourgia: '20/12/2026' }), null);
  assert.equal(egkyroThema({ ...t, dimiourgia: '2026-12-20T10:00:00' }), null, 'χωρίς ζώνη ώρας');
  assert.equal(egkyroThema({ ...t, stoixeia: ['όχι-guid'] }), null);
  assert.equal(egkyroThema({ ...t, v: EKDOSI_THEMATOS + 1 }), null);
  assert.equal(egkyroThema({ ...t, titlos: '' }), null);
});

test('νέο θέμα από εύρημα: «Ανοιχτό», σοβαρότητα μόνο από την αντιστοίχιση, καθαρό αντίγραφο', () => {
  const t = themaApoEvrima({ ...vasi(), sovarotita: 'Μικρό', katastasi: 'Κλειστό' });
  assert.equal(t.sovarotita, 'Κρίσιμο');
  assert.equal(t.katastasi, 'Ανοιχτό');
  assert.equal(t.typos, 'Σύγκρουση');
  assert.deepEqual(egkyroThema(t), t);
  assert.equal(egkyroThema({ ...t, ksenoPedio: 1 }).ksenoPedio, undefined);
  assert.match(neoGuid(), /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/);
  const xoris = themaApoEvrima({ ...vasi(), guid: undefined, dimiourgia: undefined });
  assert.ok(xoris && xoris.guid !== GUID, 'νέο GUID και ημερομηνία όταν λείπουν');
});

test('φίλτρο κατά σοβαρότητα: μέτρηση για όλα, λίστα με σειρά σοβαρότητας και κατάστασης', () => {
  const k = themaApoEvrima({ ...vasi(), guid: neoGuid(), titlos: 'Β' });
  const s = themaApoEvrima({ ...vasi(), eidos: 'ΠΡΟΣΟΧΗ', guid: neoGuid(), ypefthynos: 'Α' });
  const m = themaApoEvrima({ ...vasi(), eidos: 'ΘΕΜΑ', guid: neoGuid(), ypefthynos: 'Η/Μ' });
  const kKleisto = { ...k, guid: neoGuid(), katastasi: 'Κλειστό', titlos: 'Α' };
  const ola = [m, s, kKleisto, k];
  assert.deepEqual(taxinomisi(ola), [k, kKleisto, s, m]);
  const r = filtroSovarotitas(ola);
  assert.deepEqual(r.metrisi, { 'Κρίσιμο': 2, 'Σημαντικό': 1, 'Μικρό': 1 });
  assert.equal(r.themata.length, 4);
  const mono = filtroSovarotitas(ola, ['Κρίσιμο']);
  assert.deepEqual(mono.themata, [k, kKleisto]);
  assert.deepEqual(mono.metrisi, r.metrisi, 'η μέτρηση δεν εξαρτάται από το φίλτρο');
  assert.deepEqual(filtroSovarotitas(ola, new Set(['Μικρό', 'Σημαντικό'])).themata, [s, m]);
  assert.equal(filtroSovarotitas(ola, []).themata.length, 4, 'κενό φίλτρο = όλα');
  assert.deepEqual(ola, [m, s, kKleisto, k], 'ο πίνακας εισόδου δεν αλλάζει');
});

test('markup.xml: έγκυρο BCF 3.0 — ρίζα, υποχρεωτικά attributes, σειρά της xs:sequence, Priority / Labels / AssignedTo', () => {
  const t = themaApoEvrima({ ...vasi(), perigrafi: 'Επικάλυψη 0,125 × 0,35 × 0,30 μ. <ΣΤ-Λ3> & "δοκάρι"' });
  const x = markupXml(t);
  assert.match(x, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<Markup>\n <Topic /);
  assert.match(x, new RegExp(`<Topic Guid="${GUID}" TopicType="Σύγκρουση" TopicStatus="Ανοιχτό">`));
  assert.deepEqual(paidia(x, 1), ['Topic'], 'Markup: Header (προαιρετικό) + ένα Topic');
  const p = paidia(x, 2);
  assert.deepEqual(p, ['ReferenceLinks', 'Title', 'Priority', 'Labels', 'CreationDate', 'CreationAuthor', 'AssignedTo', 'Description']);
  assert.ok(sti_seira(p, SEIRA_TOPIC), 'σειρά του markup.xsd');
  assert.match(x, /<Priority>Κρίσιμο<\/Priority>/);
  assert.match(x, /<Labels>\n {3}<Label>ΣΥΓ-11<\/Label>\n {3}<Label>Κανόνας S×άλλα \(σκληρή σύγκρουση\)<\/Label>\n {2}<\/Labels>/);
  assert.match(x, /<ReferenceLink>https:\/\/github\.com\/buildingSMART\/BCF-XML<\/ReferenceLink>/);
  assert.match(x, /<AssignedTo>S<\/AssignedTo>/);
  assert.match(x, /<CreationDate>2026-12-20T10:00:00\.000Z<\/CreationDate>/);
  assert.match(x, /<Description>Επικάλυψη 0,125 × 0,35 × 0,30 μ\. &lt;ΣΤ-Λ3&gt; &amp; &quot;δοκάρι&quot;<\/Description>/);
  assert.doesNotMatch(x.replace(/&(amp|lt|gt|quot|apos);/g, ''), /&|<[^?/A-Za-z]/, 'κανένα χαρακτήρα χωρίς escape');
  const tags = [...x.matchAll(/<(\/?)([A-Za-z]+)[^>]*?(\/?)>/g)];
  const stoiva = [];
  for (const [, kleinei, onoma, monos] of tags) { if (monos) continue; if (kleinei) assert.equal(stoiva.pop(), onoma); else stoiva.push(onoma); }
  assert.equal(stoiva.length, 0, 'καλοσχηματισμένο XML');
});

test('markup.xml: χωρίς συνδέσμους / περιγραφή παραλείπονται τα προαιρετικά· μη έγκυρο θέμα δεν εξάγεται ποτέ', () => {
  const t = themaApoEvrima({ ...vasi(), kanonas: { kodikos: 'ΝΟΚ-4', arthro: 'ΝΟΚ άρθρο 26' } });
  const p = paidia(markupXml(t), 2);
  assert.deepEqual(p, ['Title', 'Priority', 'Labels', 'CreationDate', 'CreationAuthor', 'AssignedTo']);
  assert.ok(sti_seira(p, SEIRA_TOPIC));
  assert.throws(() => markupXml({ ...t, sovarotita: 'Άγνωστη' }), /μη έγκυρο θέμα/);
  assert.throws(() => markupXml({ ...t, kanonas: null }), /μη έγκυρο θέμα/);
});

test('markup.xml: χαρακτήρες που απαγορεύει το XML 1.0 (\\v, \\x01, μοναχικό surrogate) φεύγουν· τα επιτρεπτά μένουν', () => {
  const t = themaApoEvrima({ ...vasi(), perigrafi: 'α\u000Bβ\u0001γ\uD800δ\fε\tζ\u{1F600}η' });
  const x = markupXml(t);
  assert.doesNotMatch(x, /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/, 'κανένας ελεγκτικός χαρακτήρας εκτός από \\t \\n \\r');
  assert.doesNotMatch(x, /(?:[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF])/, 'κανένα μοναχικό surrogate');
  assert.match(x, /αβγδε\tζ\u{1F600}η/u, 'τα επιτρεπτά (και emoji) μένουν');
});

test('extensions.xml: οι επιτρεπτές τιμές (Priorities, TopicStatuses, Users, TopicLabels) από την ΙΔΙΑ πηγή', () => {
  const t = themaApoEvrima(vasi());
  const x = extensionsXml([t, { ...t, kanonas: null }]);
  assert.match(x, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<Extensions>\n/);
  const p = paidia(x, 1);
  assert.deepEqual(p, ['TopicTypes', 'TopicStatuses', 'Priorities', 'TopicLabels', 'Users']);
  assert.ok(sti_seira(p, SEIRA_EXT), 'σειρά του extensions.xsd');
  for (const s of SOVAROTITES) assert.ok(x.includes(`<Priority>${s}</Priority>`), s);
  for (const s of KATASTASEIS) assert.ok(x.includes(`<TopicStatus>${s}</TopicStatus>`), s);
  for (const s of new Set(TYPOI.map(typosEmfanisis))) assert.ok(x.includes(`<TopicType>${s}</TopicType>`), s);
  assert.ok(!x.includes('<TopicType>Θέμα μοντέλου</TopicType>'), 'το παλιό όνομα δεν εξάγεται');
  for (const s of EIDIKOTITES) assert.ok(x.includes(`<User>${s}</User>`), s);
  assert.equal((x.match(/<TopicLabel>/g) || []).length, 2, 'μόνο οι κανόνες του έγκυρου θέματος');
  assert.deepEqual(paidia(extensionsXml(), 1), ['TopicTypes', 'TopicStatuses', 'Priorities', 'Users'], 'χωρίς θέματα: χωρίς TopicLabels');
});

test('package.json του v3: το themata.js εξάγεται και δημοσιεύεται', () => {
  const pk = JSON.parse(readFileSync(new URL('../../public/v3/package.json', import.meta.url), 'utf8'));
  assert.equal(pk.exports['./*'], './*.js');
  assert.ok(pk.files.includes('*.js'));
});
