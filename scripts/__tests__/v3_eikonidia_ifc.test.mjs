// ΕΙΚ-02 (#530): ένα σύστημα σχεδίασης — εικονίδιο για κάθε κλάση IFC / επίπεδο / ομάδα / παιδί του φέροντος, μάτι στα «Επίπεδα»,
// tokens W3C (DTCG) με αντίθεση ≥ 4.5:1 (WCAG 2.2), κανένα σύμβολο Unicode / emoji ως εικονίδιο, κανένα διπλό όνομα στην ίδια γραμμή.
// Καθαρή λογική + ψεύτικο DOM, χωρίς browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { EIKONIDIA } from '../../public/v3/eikonidia/sprite.js';
import {
  EIKONIDIA_EPIPEDON, EIKONIDIA_KLASEON, EIKONIDIA_OMADON, EIKONIDIA_PAIDION, EIKONIDIO_AGNOSTO, OLA_TA_EIKONIDIA,
  eikonidioEpipedou, eikonidioKlasis, eikonidioMatiou, eikonidioOmadas, eikonidioPaidiou,
} from '../../public/v3/eikonidia_ifc.js';
import { ONOMATA_KLASEON } from '../../public/v3/onomata_ifc.js';
import { IFC_SE_OMADA, LOIPA, OMADES } from '../../public/v3/taxinomisi_epipedon.js';
import { OMADA_SKALES, PAIDIA, SKALES } from '../../public/v3/foreas_organismos.js';
import { MITROO } from '../../public/v3/mitroo_entolon.js';
import { TOKENS, ZEVGI_ANTITHESIS, ZEVGI_GRAFIKON, ORIO_GRAFIKON, MONO_DIAKOSMITIKA, antithesi, cssTokens, cssSystatikou, metavliti, token } from '../../public/v3/sxediasi.js';
import { epipedaUI, MATI } from '../../public/v3/epipeda_ui.js';

const pigi = f => readFileSync(new URL(`../../public/v3/${f}`, import.meta.url), 'utf8');

test('κάθε εικονίδιο της χαρτογράφησης υπάρχει στο sprite (Tabler outline)', () => {
  for (const e of OLA_TA_EIKONIDIA) assert.ok(Object.hasOwn(EIKONIDIA, e), `λείπει από το sprite: ${e}`);
  assert.ok(Object.hasOwn(EIKONIDIA, 'chevron-down'));
});

test('κάθε κλάση IFC που ονομάζει ή ταξινομεί η σελίδα έχει δικό της εικονίδιο', () => {
  const klaseis = new Set([...Object.keys(ONOMATA_KLASEON), ...Object.keys(IFC_SE_OMADA)]);
  for (const k of klaseis) assert.ok(EIKONIDIA_KLASEON[k], `κλάση χωρίς εικονίδιο: ${k}`);
  assert.equal(eikonidioKlasis('IfcWall'), 'wall');
  assert.equal(eikonidioKlasis('IFCCOLUMN'), 'separator-vertical', 'κεφαλαία (STEP)');
  assert.equal(eikonidioKlasis('IfcSlab.ROOF'), 'rectangle', 'Κλάση.PredefinedType');
  assert.equal(eikonidioKlasis('IfcKati'), EIKONIDIO_AGNOSTO);
  assert.equal(eikonidioKlasis(''), EIKONIDIO_AGNOSTO);
});

test('κάθε επίπεδο, ομάδα και παιδί του «Φέροντος οργανισμού» έχει εικονίδιο (όχι το ουδέτερο)', () => {
  for (const o of OMADES) {
    assert.notEqual(eikonidioOmadas(o.id), EIKONIDIO_AGNOSTO, `ομάδα ${o.id}`);
    for (const ly of o.epipeda) assert.ok(EIKONIDIA_EPIPEDON[ly], `επίπεδο χωρίς εικονίδιο: ${ly}`);
  }
  assert.ok(EIKONIDIA_OMADON[LOIPA.id]); assert.ok(EIKONIDIA_OMADON[OMADA_SKALES]);
  for (const p of [...PAIDIA, SKALES]) assert.notEqual(eikonidioPaidiou(p.id), EIKONIDIO_AGNOSTO, `παιδί ${p.id}`);
  assert.equal(eikonidioEpipedou('ΚΟΛΩΝΕΣ'), 'separator-vertical', 'συνώνυμο');
  assert.equal(eikonidioEpipedou('ΛΑΜΠΕΣ', new Set(['IfcLamp', 'IfcLightFixture'])), 'bulb', 'άγνωστο όνομα, μία κλάση');
  assert.equal(eikonidioEpipedou('ΜΙΚΤΟ', ['IfcColumn', 'IfcDoor']), EIKONIDIO_AGNOSTO, 'μικτό: δεν μαντεύουμε');
  assert.deepEqual([eikonidioMatiou('true'), eikonidioMatiou(false), eikonidioMatiou('mixed')], ['eye', 'eye-off', 'eye-minus']);
});

test('κάθε κουμπί του μητρώου: εικονίδιο του sprite και tooltip (όνομα + περιγραφή)', () => {
  for (const x of MITROO) {
    assert.ok(Object.hasOwn(EIKONIDIA, x.eikonidio), `${x.id}: εικονίδιο`);
    assert.ok(x.onoma?.trim() && x.perigrafi?.trim(), `${x.id}: tooltip`);
  }
});

test('κανένα διπλό όνομα στην ίδια γραμμή: μητρώο, γραμμή επιλογής', () => {
  const onomata = MITROO.map(x => x.onoma);
  assert.equal(new Set(onomata).size, onomata.length, 'διπλό όνομα στο μητρώο');
  const epilogis = MITROO.filter(x => x.epiloges.some(s => s.includes('.v3-grammi-epilogis')));
  assert.deepEqual(epilogis.map(x => x.id).sort(), ['apomonosi', 'estiasi', 'omoia', 'parathyro', 'pollapli', 'voitheia', 'zoom-kouti']);
  // η «Εστίαση» της γραμμής επιλογής μπαίνει μόνο όταν η σελίδα δεν έχει δική της (#v3fit / #k2estiasi)
  assert.match(pigi('grammi_epilogis.js'), /querySelector\?\.\('#v3fit, #k2estiasi'\)/);
});

// Τεχνικά / γεωμετρικά σύμβολα, dingbats (⊡ ✓ ⚙ ☰ ✱ ☾ ☑ ☐ ◩ ▾ ▶ ❚ …) και emoji: ποτέ ως εικονίδιο στον κώδικα των κουμπιών.
// Τα βέλη (→, U+2190–21FF) μένουν επιτρεπτά ως τυπογραφία μέσα σε κείμενο («ανατολή → δύση»).
const SYMVOLA = /[\u22A0-\u22FF\u2300-\u23FF\u2460-\u27BF\u2980-\u2BFF\u{1F000}-\u{1FAFF}\uFE0F]/u;
test('κανένα σύμβολο Unicode / emoji ως εικονίδιο στα κουμπιά και στα «Επίπεδα»', () => {
  for (const f of ['epipeda_ui.js', 'grammi_epilogis.js', 'grammi_ergaleion.js', 'mitroo_entolon.js', 'eikonidia_ifc.js', 'sxediasi.js', 'ilios_ui.js', 'lista_thematon.js']) {
    // τα σχόλια (// …, /** … */) μένουν ελεύθερα: μετράει μόνο ό,τι φτάνει στην οθόνη
    const lines = pigi(f).split('\n').map((l, i) => [i + 1, l.replace(/\s\/\/\s.*$/, '')])
      .filter(([, l]) => SYMVOLA.test(l) && !/^\s*(\/\/|\*|\/\*\*)/.test(l));
    assert.deepEqual(lines, [], `${f}: σύμβολο ως εικονίδιο`);
  }
  for (const k of Object.values(MATI)) assert.ok(Object.hasOwn(EIKONIDIA, k));
});

// Διαβάζει τα custom properties του koino.css όπως ο browser (εισιτήριο 668): χωρίς σχόλια (που μπορεί να έχουν «;» ή «}»),
// το :root για τα δύο θέματα, και το [data-theme=dark] / @media (prefers-color-scheme:dark) μόνο για το σκούρο, πάνω από το :root.
export function diavaseKoino(css) {
  const xoris = css.replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*\{([\s\S]*?\})\s*\}/g, (_, mesa) => mesa.replace(/:root/g, ':root[data-theme=dark]'));
  const vasi = {}, skoteino = {};
  for (const [, epilogeas, soma] of xoris.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    if (!/:root|\[data-theme/.test(epilogeas)) continue;
    const d = Object.fromEntries(soma.split(';').map(x => [x.slice(0, x.indexOf(':')).trim(), x.slice(x.indexOf(':') + 1).trim()]).filter(([k]) => k.startsWith('--')));
    Object.assign(/\[data-theme=["']?dark/.test(epilogeas) ? skoteino : vasi, d);
  }
  return { anoixto: vasi, skoteino: { ...vasi, ...skoteino } };
}
const KOINO = diavaseKoino(readFileSync(new URL('../../public/koino.css', import.meta.url), 'utf8'));
// Λύνει ένα var(--…) στο hex του θέματος (light-dark(ανοιχτό, σκούρο)).
function lyse(timi, thema) {
  let x = timi;
  for (let n = 0; n < 5 && /^var\(/.test(x ?? ''); n++) x = KOINO[thema][x.slice(4, -1).trim()];
  const ld = x?.match(/^light-dark\(\s*(#[0-9a-f]+)\s*,\s*(#[0-9a-f]+)\s*\)$/i);
  if (ld) x = thema === 'anoixto' ? ld[1] : ld[2];
  assert.match(x ?? '', /^#[0-9a-f]{6}$/i, `${timi} (${thema}): ${x}`);
  return x;
}

test('tokens W3C (DTCG): $type / $value, μεταβλητές CSS, αντίθεση ≥ 4.5:1, στόχος ≥ 24 px', () => {
  for (const [omada, lista] of Object.entries(TOKENS)) for (const [onoma, x] of Object.entries(lista)) {
    assert.ok(x.$type && x.$value != null, `${omada}.${onoma}`);
    assert.ok(cssTokens().includes(`${metavliti(omada, onoma)}:${x.$value}`));
  }
  // εισιτήριο 662: τα χρώματα είναι ΜΟΝΟ αναφορές στο koino.css (κανένα δεύτερο αντίγραφο hex) και λύνονται από αυτό
  for (const [onoma, x] of Object.entries(TOKENS.color)) assert.match(x.$value, /^var\(--[a-z0-9-]+\)$/, `color.${onoma}`);
  // κάθε χρώμα είτε ανήκει σε ζεύγος αντίθεσης είτε δηλώνεται ρητά μόνο διακοσμητικό (εισιτήριο 668)
  const sta_zevgi = new Set([...ZEVGI_ANTITHESIS, ...ZEVGI_GRAFIKON].flat());
  for (const onoma of Object.keys(TOKENS.color)) assert.ok(sta_zevgi.has(onoma) !== MONO_DIAKOSMITIKA.includes(onoma), `color.${onoma}: ζεύγος ή διακοσμητικό`);
  for (const thema of ['anoixto', 'skoteino']) {
    for (const [a, b] of ZEVGI_ANTITHESIS) {
      const l = antithesi(lyse(token('color', a), thema), lyse(token('color', b), thema));
      assert.ok(l >= 4.5, `${thema}: ${a} πάνω σε ${b}: ${l.toFixed(2)} < 4.5`);
    }
    for (const [a, b] of ZEVGI_GRAFIKON) {
      const l = antithesi(lyse(token('color', a), thema), lyse(token('color', b), thema));
      assert.ok(l >= ORIO_GRAFIKON, `${thema}: ${a} πάνω σε ${b}: ${l.toFixed(2)} < ${ORIO_GRAFIKON} (WCAG 1.4.11)`);
    }
  }
  assert.equal(antithesi('#000', '#fff').toFixed(0), '21');
  // σφάλμα / προειδοποίηση / ΟΚ: ίδιο μοτίβο (το κείμενο σκουρότερο από το φόντο στο ανοιχτό θέμα, φωτεινότερο στο σκούρο)
  const fos = h => antithesi(h, '#000');
  for (const k of ['sfalma', 'proeidopoiisi', 'ok']) {
    assert.ok(fos(lyse(token('color', `${k}-keimeno`), 'anoixto')) < fos(lyse(token('color', k), 'anoixto')), `${k}: ανοιχτό φόντο`);
    assert.ok(fos(lyse(token('color', `${k}-keimeno`), 'skoteino')) > fos(lyse(token('color', k), 'skoteino')), `${k}: σκούρο φόντο`);
  }
  assert.ok(parseInt(token('size', 'stoxos'), 10) >= 24);
  assert.ok(parseInt(token('size', 'koumpi'), 10) >= 24);
  assert.ok(parseInt(token('size', 'koumpi-afi'), 10) >= 44);
  assert.throws(() => token('color', 'den-yparxei'));
  assert.match(cssSystatikou(), /min-width:var\(--v3-size-stoxos,24px\)/);
});

// ─── Ψεύτικο DOM (ίδιο με το v3_foreas_organismos.test.mjs) + createElementNS, για να βγουν αληθινά <svg> ───────────────────
const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
class Kombos {
  constructor(doc, tag) {
    this.ownerDocument = doc; this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.attrs = new Map();
    this.keimeno = ''; this.hidden = false; this.disabled = false; this.style = {}; this.akroates = []; this.innerHTML = '';
    const self = this;
    this.dataset = new Proxy({}, {
      get: (_, k) => self.attrs.get('data-' + kebab(String(k))),
      set: (_, k, v) => { self.attrs.set('data-' + kebab(String(k)), String(v)); return true; },
    });
    this.classList = {
      contains: c => self.klaseis().includes(c),
      toggle: (c, nai) => { const s = new Set(self.klaseis()); if (nai ?? !s.has(c)) s.add(c); else s.delete(c); self.className = [...s].join(' '); },
    };
  }
  klaseis() { return (this.attrs.get('class') || '').split(/\s+/).filter(Boolean); }
  get className() { return this.attrs.get('class') || ''; }
  set className(v) { this.attrs.set('class', v); }
  get id() { return this.attrs.get('id') || ''; }
  set id(v) { this.attrs.set('id', v); }
  get title() { return this.attrs.get('title') || ''; }
  set title(v) { this.attrs.set('title', v); }
  set type(v) { this.attrs.set('type', v); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  append(...ks) { for (const k of ks) { k.parentNode = this; this.children.push(k); } }
  get textContent() { return this.keimeno + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this.children = []; this.keimeno = String(v); }
  *apogonoi() { for (const c of this.children) { yield c; yield* c.apogonoi(); } }
  tairiazei(sel) {
    const m = sel.match(/^([a-z]*)(?:#([\w-]+))?((?:\.[\w-]+)*)((?:\[[\w-]+(?:="[^"]*")?\])*)$/u);
    if (!m) throw new Error('επιλογέας: ' + sel);
    if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
    if (m[2] && this.id !== m[2]) return false;
    for (const c of m[3].split('.').filter(Boolean)) if (!this.klaseis().includes(c)) return false;
    for (const [, k, v] of m[4].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/gu)) {
      if (!this.attrs.has(k) || (v != null && this.attrs.get(k) !== v)) return false;
    }
    return true;
  }
  querySelectorAll(sel) { return [...this.apogonoi()].filter(k => k instanceof Kombos && k.tairiazei(sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  closest(sel) { for (let k = this; k; k = k.parentNode) if (k.tairiazei?.(sel)) return k; return null; }
  contains(k) { for (; k; k = k.parentNode) if (k === this) return true; return false; }
  addEventListener(t, f) { this.akroates.push([t, f]); }
  removeEventListener(t, f) { this.akroates = this.akroates.filter(([a, b]) => a !== t || b !== f); }
}
class KeimenoK { constructor(t) { this.t = t; this.children = []; } get textContent() { return this.t; } *apogonoi() {} }
function neoDoc() {
  const doc = { createElement: t => new Kombos(doc, t), createElementNS: (_, t) => new Kombos(doc, t), createTextNode: t => new KeimenoK(t) };
  doc.head = new Kombos(doc, 'head');
  return doc;
}
const klik = (doxeio, b) => doxeio.akroates.filter(([t]) => t === 'click').forEach(([, f]) => f({ target: b, altKey: false }));

function v3Pseytiko(feats) {
  const ak = new Map(), orata = new Map();
  const emit = t => (ak.get(t) || []).forEach(f => f());
  const v3 = {
    epipedaPouXrisimopoiountai: () => [...new Set(feats.map(f => f.ly))],
    oratoiOrofoi: () => ['1'],
    stoixeia: () => feats,
    on: (t, f) => { if (!ak.has(t)) ak.set(t, []); ak.get(t).push(f); },
    off: () => {},
    epipedo: (ly, nai) => { orata.set(ly, nai); emit('oratotita'); },
    oratotita: {
      komvos: k => {
        if (k?.ly) return String(orata.get(k.ly) ?? true);
        const lis = [...k].map(x => orata.get(`${x.orofos}|${x.id}`) ?? true);
        return lis.every(Boolean) ? 'true' : lis.some(Boolean) ? 'mixed' : 'false';
      },
      vale: (lis, nai) => { for (const x of lis) orata.set(`${x.orofos}|${x.id}`, nai); emit('oratotita'); },
      monoAuto: () => emit('oratotita'),
    },
  };
  return v3;
}

test('«Επίπεδα»: κάθε γραμμή (ομάδα, παιδί, επίπεδο) έχει μάτι και εικονίδιο κλάσης από το sprite· βέλος = chevron-down', () => {
  const FEATS = [
    { ly: 'ΦΕΡΩΝ', ifc: 'IfcColumn' }, { ly: 'ΦΕΡΩΝ', ifc: 'IfcBeam' }, { ly: 'ΣΚΑΛΕΣ', ifc: 'IfcStair' },
    { ly: 'ΤΟΙΧΟΠΟΙΙΕΣ', ifc: 'IfcWall' }, { ly: 'ΛΑΜΠΕΣ', ifc: 'IfcLightFixture' },
  ];
  const doc = neoDoc(), doxeio = new Kombos(doc, 'div'); doxeio.id = 'v3layers';
  const v3 = v3Pseytiko(FEATS);
  epipedaUI(doxeio, v3, { xromata: {}, log: { warn() {} } });
  const grammes = doxeio.querySelectorAll('button[data-l3]').concat(doxeio.querySelectorAll('button[data-fk]'), doxeio.querySelectorAll('button[data-omada-ck]'));
  assert.ok(grammes.length >= 6, 'υπάρχουν γραμμές');
  for (const b of grammes) {
    const eik = b.querySelectorAll('svg[data-eik]').map(s => s.getAttribute('data-eik'));
    assert.equal(eik.length, 2, `${b.textContent}: μάτι + εικονίδιο κλάσης`);
    assert.ok(['eye', 'eye-off', 'eye-minus'].includes(eik[0]), `${b.textContent}: μάτι`);
    for (const e of eik) assert.ok(Object.hasOwn(EIKONIDIA, e), e);
    assert.ok(b.title, `${b.textContent}: tooltip`);
    assert.doesNotMatch(b.textContent, SYMVOLA);
  }
  const ika = ly => doxeio.querySelector(`button[data-l3="${ly}"]`).querySelectorAll('svg[data-eik]')[1].getAttribute('data-eik');
  assert.equal(ika('ΤΟΙΧΟΠΟΙΙΕΣ'), 'wall');
  assert.equal(ika('ΛΑΜΠΕΣ'), 'bulb', 'άγνωστο επίπεδο: από την κλάση IFC');
  for (const v of doxeio.querySelectorAll('button.v3-ep-velos')) assert.equal(v.querySelector('svg').getAttribute('data-eik'), 'chevron-down');
  // κρύψε τοιχοποιίες: το μάτι γίνεται eye-off, η ομάδα «Κέλυφος» (μόνο αυτό το επίπεδο) επίσης
  klik(doxeio, doxeio.querySelector('button[data-l3="ΤΟΙΧΟΠΟΙΙΕΣ"]'));
  const mati = b => b.querySelector('.v3-ep-tk').getAttribute('data-mati');
  assert.equal(mati(doxeio.querySelector('button[data-l3="ΤΟΙΧΟΠΟΙΙΕΣ"]')), 'eye-off');
  assert.equal(mati(doxeio.querySelector('[data-omada-ck="B"]')), 'eye-off');
  assert.equal(doxeio.querySelector('button[data-l3="ΤΟΙΧΟΠΟΙΙΕΣ"]').querySelector('.v3-ep-tk').querySelectorAll('svg').length, 1, 'ένα μάτι, όχι δύο');
});

test('αναλυτής koino.css: σχόλια με «;», [data-theme=dark] και @media (prefers-color-scheme:dark)', () => {
  const k = diavaseKoino(`/* σχόλιο; με --a:#000; και } */ :root{ --a:#111111; /* ; */ --b:light-dark(#222222,#333333) }
    [data-theme=dark]{ --a:#444444 } @media (prefers-color-scheme:dark){ :root{ --c:#555555 } } .x{ --a:#999999 }`);
  assert.deepEqual(k.anoixto, { '--a': '#111111', '--b': 'light-dark(#222222,#333333)' });
  assert.deepEqual(k.skoteino, { '--a': '#444444', '--b': 'light-dark(#222222,#333333)', '--c': '#555555' });
});
