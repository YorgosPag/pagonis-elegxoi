// ΚΙΝ-02: public/v3/kiniseis_ui.js — κουμπιά «Ρολά» / «Έπιπλα» με ψεύτικο DOM και ψεύτικους ελεγκτές.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syndeseKinisi, syndeseKiniseis, syndeseFylla, posostoApoT, grammiChoris, grammesChoris, synopsiChoris } from '../../public/v3/kiniseis_ui.js';

const stoixeio = (tag, props = {}) => ({
  tag, hidden: false, disabled: false, textContent: '', dataset: {}, attrs: {}, paidia: [],
  setAttribute(k, v) { this.attrs[k] = v; },
  replaceChildren(...l) { this.paidia = l; },
  ...props,
});
const doc = { createElement: tag => stoixeio(tag) };
const omada = () => {
  const koumpia = ['0', '0.5', '1'].map(t => stoixeio('button', { dataset: { t } }));
  const r = stoixeio('input', { value: '0' });
  const summary = stoixeio('summary'), ul = stoixeio('ul');
  const d = stoixeio('details', { querySelector: s => (s === 'summary' ? summary : ul) });
  const el = stoixeio('div', {
    ownerDocument: doc, koumpia, r, d, summary, ul,
    querySelector: s => (s === 'input' ? r : d),
    querySelectorAll: () => koumpia,
  });
  return el;
};
const elegktis = ({ plithos = 2, choris = [] } = {}) => {
  const c = { t: 0, klisis: [], meta: 0 };
  return Object.assign(c, {
    pros(t) { c.klisis.push(t); c.t = t; },
    stoxos: () => c.t,
    metaXtisimo() { c.meta++; },
    choris: () => choris,
    plithos: () => plithos,
  });
};

test('posostoApoT: 0–1 → 0–100, με όρια και άκυρες τιμές', () => {
  assert.equal(posostoApoT(0.5), 50);
  assert.equal(posostoApoT(1.7), 100);
  assert.equal(posostoApoT(-1), 0);
  assert.equal(posostoApoT('x'), 0);
});

test('κουμπιά 0/50/100 και ολισθητής: καλούν pros και ενημερώνουν aria-pressed και τιμή', () => {
  const el = omada(), c = elegktis();
  syndeseKinisi(el, c)();
  el.koumpia[1].onclick();
  assert.deepEqual(c.klisis, [0.5]);
  assert.equal(el.r.value, '50');
  assert.deepEqual(el.koumpia.map(b => b.attrs['aria-pressed']), ['false', 'true', 'false']);
  el.r.value = '100'; el.r.oninput();
  assert.deepEqual(c.klisis, [0.5, 1]);
  assert.deepEqual(el.koumpia.map(b => b.attrs['aria-pressed']), ['false', 'false', 'true']);
});

test('ενημέρωση: metaXtisimo, λίστα «Χωρίς πηγή» με textContent (όχι HTML), κρυφή ομάδα χωρίς τίποτα', () => {
  const choris = [{ orofos: 'Ο1', onoma: '<b>ΡΟΛΟ</b>', gid: 'G1', logos: 'χωρίς άρθρωση' }, { orofos: 'Ο2', gid: 'G2', logos: 'λόγος' }];
  const el = omada(), c = elegktis({ plithos: 0, choris });
  const enimerose = syndeseKinisi(el, c);
  enimerose();
  assert.equal(c.meta, 1);
  assert.equal(el.hidden, false, 'φαίνεται: έχει λίστα «Χωρίς πηγή»');
  assert.ok([el.r, ...el.koumpia].every(x => x.disabled), 'τίποτα να κινηθεί: κουμπιά ανενεργά');
  assert.equal(el.d.hidden, false);
  assert.equal(el.summary.textContent, 'Χωρίς πηγή (2)');
  assert.deepEqual(el.ul.paidia.map(li => li.textContent), ['Ο1 · <b>ΡΟΛΟ</b>: χωρίς άρθρωση', 'Ο2 · G2: λόγος']);
  assert.equal(grammiChoris(choris[1]), 'Ο2 · G2: λόγος');

  const el2 = omada(), c2 = elegktis({ plithos: 0 });
  syndeseKinisi(el2, c2)();
  assert.equal(el2.hidden, true, 'ούτε κινητά ούτε λίστα: κρυφή');

  const el3 = omada(), c3 = elegktis({ plithos: 3 });
  syndeseKinisi(el3, c3)();
  assert.equal(el3.hidden, false);
  assert.ok(el3.koumpia.every(b => !b.disabled));
  assert.equal(el3.d.hidden, true, 'κενή λίστα: κρυφό <details>');
});

test('χωρίς στοιχείο ή ελεγκτή: δεν σκάει (σελίδα χωρίς τα κουμπιά)', () => {
  assert.doesNotThrow(() => syndeseKinisi(null, elegktis())());
});

test('syndeseKiniseis: δένει #kinRola / #kinEpipla, ενημερώνει στο orofoi', async () => {
  const rola = omada(), epipla = omada(), dd = { ...doc, querySelector: s => ({ '#kinRola': rola, '#kinEpipla': epipla })[s] };
  const akroates = {}, v3 = { on: (k, f) => { akroates[k] = f; }, off: (k, f) => { if (akroates[k] === f) delete akroates[k]; } };
  const xa = [{ orofos: 'Ο1', gid: 'G', logos: 'λ', xorisArthrosi: true }];   // ΚΙΝ-04: η σύνοψη λέει «ρολό» / «έπιπλο»
  const cR = elegktis({ plithos: 1, choris: xa }), cE = elegktis({ plithos: 0, choris: xa });
  const opts = [];
  const moduls = Promise.resolve([
    { skiastraOrofon: o => { opts.push(o); return cR; } },
    { epiplaOrofon: o => { opts.push(o); return cE; } },
  ]);
  const { enimerose, katastrofi } = await syndeseKiniseis('THREE', v3, dd, { raf: () => {}, meiomeni: () => true, moduls });
  assert.equal(typeof enimerose, 'function');
  assert.equal(akroates.orofoi, enimerose);
  assert.ok(opts.every(o => o.THREE === 'THREE' && o.v3 === v3 && o.meiomeni() === true));
  assert.equal(cR.meta, 1); assert.equal(cE.meta, 1);
  assert.equal(rola.hidden, false); assert.equal(epipla.hidden, false);
  assert.deepEqual([rola.summary.textContent, epipla.summary.textContent],
    ['Χωρίς πηγή (1): 1 ρολό χωρίς άρθρωση', 'Χωρίς πηγή (1): 1 έπιπλο χωρίς άρθρωση']);
  akroates.orofoi();
  assert.equal(cR.meta, 2); assert.equal(cE.meta, 2);
  katastrofi();   // αποσύνδεση: ο ακροατής του 'orofoi' φεύγει (όπως epipeda_ui / anthropaki_ui)
  assert.equal(akroates.orofoi, undefined);
});

test('ΚΙΝ-04: πλήθος μερών στη γραμμή και οι ίδιες γραμμές μία φορά με «× N»', () => {
  assert.equal(grammiChoris({ orofos: 'Ο2', onoma: 'Ρολό Χ', gid: 'G', logos: 'λόγος', plithos: 16 }), 'Ο2 · Ρολό Χ (16 μέρη): λόγος');
  assert.equal(grammiChoris({ orofos: 'Ο2', onoma: 'Ρολό Χ', gid: 'G', logos: 'λόγος', plithos: 1 }), 'Ο2 · Ρολό Χ: λόγος');
  const a = { orofos: 'Ο1', onoma: 'Α', logos: 'λ' }, b = { orofos: 'Ο1', onoma: 'Β', logos: 'λ' };
  assert.deepEqual(grammesChoris([a, b, { ...a }, { ...a }]), ['Ο1 · Α: λ × 3', 'Ο1 · Β: λ']);
});

test('ΚΙΝ-04 (έλεγχος): η σύνοψη μετρά ρολά / έπιπλα, όχι διακριτές γραμμές — 7 ίδια ρολά = 7', () => {
  const rolo = { orofos: 'Ο2', onoma: 'σύνολο G', gid: null, logos: 'χωρίς άρθρωση στο IFC', plithos: 16, xorisArthrosi: true };
  const choris = [...Array(7)].map(() => ({ ...rolo })).concat({ orofos: 'Ο2', gid: 'G9', logos: 'άλλος λόγος' });
  const el = omada(), c = elegktis({ plithos: 0, choris });
  syndeseKinisi(el, c, { onomata: ['ρολό', 'ρολά'] })();
  assert.equal(el.summary.textContent, 'Χωρίς πηγή (8): 7 ρολά χωρίς άρθρωση');
  assert.deepEqual(el.ul.paidia.map(li => li.textContent), ['Ο2 · σύνολο G (16 μέρη): χωρίς άρθρωση στο IFC × 7', 'Ο2 · G9: άλλος λόγος']);
  assert.equal(synopsiChoris([rolo], ['έπιπλο', 'έπιπλα']), 'Χωρίς πηγή (1): 1 έπιπλο χωρίς άρθρωση');
  assert.equal(synopsiChoris([]), 'Χωρίς πηγή (0)');
});

test('σύνοψη: ρολό που κινείται με τα φυλλαράκια του μοντέλου δεν μετρά στο «Χωρίς πηγή»', () => {
  const k = { orofos: 'Ο1', onoma: 'Α', logos: 'ρολό χωρίς παραμέτρους', kineitai: true }, x = { orofos: 'Ο1', onoma: 'Β', logos: 'λ', xorisArthrosi: true };
  const on = ['ρολό', 'ρολά'];
  assert.equal(synopsiChoris([k], on), '1 ρολό κινείται με τα φυλλαράκια του μοντέλου');
  assert.equal(synopsiChoris([k, k, x], on), 'Χωρίς πηγή (1): 1 ρολό χωρίς άρθρωση · 2 ρολά κινούνται με τα φυλλαράκια του μοντέλου');
  assert.equal(synopsiChoris([{ ...k, xorisArthrosi: true }, x], on), 'Χωρίς πηγή (1): 1 ρολό χωρίς άρθρωση · 1 ρολό κινείται με τα φυλλαράκια του μοντέλου', 'όποιο κινείται δεν μετρά δύο φορές');
  const el = omada();
  syndeseKinisi(el, elegktis({ plithos: 1, choris: [k] }), { onomata: on })();
  assert.doesNotMatch(el.summary.textContent, /Χωρίς πηγή/);
  assert.deepEqual(el.ul.paidia.map(li => li.textContent), ['Ο1 · Α: ρολό χωρίς παραμέτρους'], 'ο λόγος μένει στη λίστα');
});

test('σύνοψη: ρολό μόνο με τυπικά φυλλαράκια κινείται, άρα δεν μετρά στο «Χωρίς πηγή»', () => {
  const t = { orofos: 'Ο1', onoma: 'Α', logos: 'λόγος', stoiva: true }, x = { orofos: 'Ο1', onoma: 'Β', logos: 'λ', xorisArthrosi: true }, on = ['ρολό', 'ρολά'];
  assert.equal(synopsiChoris([t], on), '1 ρολό μόνο με τυπικά φυλλαράκια');
  assert.equal(synopsiChoris([t, t, x], on), 'Χωρίς πηγή (1): 1 ρολό χωρίς άρθρωση · 2 ρολά μόνο με τυπικά φυλλαράκια');
});

/** Ομάδα και έγγραφο που δέχονται νέα στοιχεία: `mesa` = όσα έβαλε το module, με τη σειρά. */
function omadaMeProsthiki() {
  const el = omada(), mesa = [];
  const doc2 = { createElement: tag => { const x = stoixeio(tag, { parentNode: null, remove() { if (x.parentNode) mesa.splice(mesa.indexOf(x), 1); x.parentNode = null; } }); return x; } };
  el.insertBefore = (x, prin) => { assert.equal(prin, el.d, 'πριν από τη λίστα'); mesa.push(x); x.parentNode = el; };
  el.r.removeAttribute = k => { delete el.r.attrs[k]; };
  return { el, mesa, doc2 };
}

test('μικτή αρχική θέση: κανένα κουμπί πατημένο, ολισθητής στον μέσο όρο, εύρος σε κείμενο και στο aria-valuetext', () => {
  const { el, mesa, doc2 } = omadaMeProsthiki(), c = elegktis();
  c.t = null; c.evros = () => ({ min: 0.2, max: 1, mesi: 0.45 });
  const enimerose = syndeseKinisi(el, c, { doc: doc2 });
  enimerose();
  assert.deepEqual(el.koumpia.map(b => b.attrs['aria-pressed']), ['false', 'false', 'false']);
  assert.equal(el.r.value, '45');
  assert.deepEqual(mesa.map(x => x.textContent), ['διάφορες θέσεις (20–100 %)']);
  assert.equal(el.r.attrs['aria-valuetext'], 'διάφορες θέσεις (20–100 %)');
  enimerose(); assert.equal(mesa.length, 1, 'μία ένδειξη');
  el.koumpia[0].onclick();   // εντολή 0 %: κοινή θέση
  assert.deepEqual(el.koumpia.map(b => b.attrs['aria-pressed']), ['true', 'false', 'false']);
  assert.equal(el.r.value, '0'); assert.equal(mesa.length, 0); assert.equal('aria-valuetext' in el.r.attrs, false);
});

test('κουμπί «Αρχική θέση»: μόνο όταν το μοντέλο δίνει μία, πατημένο όσο ισχύει, και επαναφέρει', () => {
  const { el, mesa, doc2 } = omadaMeProsthiki(), c = elegktis();
  let exei = false, stin = true;
  Object.assign(c, { t: 0.3, exeiArxiki: () => exei, stinArxiki: () => stin, arxiki() { stin = true; c.t = 0.3; } });
  const pros = c.pros; c.pros = t => { stin = false; pros(t); };
  const enimerose = syndeseKinisi(el, c, { doc: doc2 });
  enimerose(); assert.equal(mesa.length, 0);
  exei = true; enimerose();
  const b = mesa[0];
  assert.deepEqual([mesa.length, b.tag, b.type, b.textContent, b.attrs['aria-pressed']], [1, 'button', 'button', 'Αρχική θέση', 'true']);
  el.koumpia[2].onclick(); assert.equal(b.attrs['aria-pressed'], 'false');
  b.onclick(); assert.equal(b.attrs['aria-pressed'], 'true'); assert.equal(el.r.value, '30');
});

test('λίστα «Χωρίς πηγή»: με `pigaine` κάθε γραμμή με θέση στο μοντέλο γίνεται κουμπί που δείχνει όλα τα στοιχεία της', () => {
  const a = { orofos: 'Ο1', index: 4, onoma: 'Α', logos: 'λ' }, el = omada(), k = [];
  el.ul.replaceChildren = function (...l) { this.paidia = l; };
  const d2 = { createElement: tag => stoixeio(tag, { append(...l) { this.paidia.push(...l); } }) };
  syndeseKinisi(el, elegktis({ choris: [a, { ...a, index: 7 }, { orofos: 'Ο1', onoma: 'Β', logos: 'λ' }] }), { doc: d2, pigaine: l => k.push(l) })();
  const [g1, g2] = el.ul.paidia;
  assert.equal(g1.paidia[0].tag, 'button');
  assert.equal(g1.paidia[0].textContent, 'Ο1 · Α: λ × 2');
  g1.paidia[0].onclick();
  assert.deepEqual(k, [[{ orofos: 'Ο1', id: 4 }, { orofos: 'Ο1', id: 7 }]]);
  assert.equal(g2.paidia.length, 0);
  assert.equal(g2.textContent, 'Ο1 · Β: λ');
});

// Ομάδα «Φύλλα»: «Ποια» (όλα / επιλεγμένα / κύριο μόνο όταν δηλώνεται) και «Λειτουργία» (μόνο όταν υπάρχει ανάκλιση).
const omadaFylla = () => {
  const el = omada(), mpikan = [];
  el.insertBefore = (x, prin) => { mpikan.push([x, prin]); };
  el.mpikan = mpikan;
  return el;
};
const docFylla = { createElement: tag => stoixeio(tag, { value: '', append(x) { this.paidia.push(x); } }) };
const elegktisFyllon = ({ kyria = false, anaklisi = false } = {}) => {
  const c = elegktis();
  let leit = 'ANOIGMA';
  return Object.assign(c, {
    pros(t, o) { c.klisis.push([t, o?.filtro ?? null]); c.t = t; },
    exeiKyria: () => kyria,
    exeiAnaklisi: () => anaklisi,
    leitourgia: () => leit,
    allaxeLeitourgia(l) { c.allages = [...(c.allages ?? []), l]; leit = l; return true; },
  });
};
const listes = el => el.mpikan.map(([lab]) => lab);
const sel = lab => lab.paidia[0];

test('syndeseFylla: «Όλα» χωρίς φίλτρο, «Επιλεγμένα» με το φίλτρο της επιλογής· οι λίστες μπαίνουν πριν από το details', () => {
  const el = omadaFylla(), c = elegktisFyllon();
  const epil = [{ orofos: 'Ο1', id: 4 }], filtra = [];
  const filtroEpilegmenon = l => { const f = x => x.index === l[0]?.id; filtra.push(l); return f; };
  const enimerose = syndeseFylla(el, c, { doc: docFylla, epilegmena: () => epil, filtroEpilegmenon });
  enimerose();
  const [P, L] = listes(el);
  assert.ok(el.mpikan.every(([, prin]) => prin === el.d));
  assert.deepEqual([P.textContent, L.textContent], ['Ποια', 'Λειτουργία']);
  assert.deepEqual(sel(P).paidia.map(o => [o.value, o.textContent]), [['ola', 'Όλα'], ['epilegmena', 'Επιλεγμένα'], ['kyrio', 'Κύριο']]);
  el.koumpia[2].onclick();
  assert.deepEqual(c.klisis.at(-1), [1, null]);
  sel(P).value = 'epilegmena'; sel(P).onchange();
  el.koumpia[1].onclick();
  assert.equal(c.klisis.at(-1)[0], 0.5);
  assert.equal(c.klisis.at(-1)[1]({ index: 4 }), true);
  assert.equal(c.klisis.at(-1)[1]({ index: 5 }), false);
  assert.deepEqual(filtra, [epil], 'η επιλογή διαβάζεται τη στιγμή του κλικ');
});

test('syndeseFylla: «Κύριο» κρυφό και ανενεργό χωρίς δήλωση στα δεδομένα· με δήλωση φίλτρο kyrio === true', () => {
  const el = omadaFylla(), c = elegktisFyllon();
  syndeseFylla(el, c, { doc: docFylla })();
  const kyrio = sel(listes(el)[0]).paidia[2];
  assert.equal(kyrio.hidden, true); assert.equal(kyrio.disabled, true);
  const el2 = omadaFylla(), c2 = elegktisFyllon({ kyria: true });
  syndeseFylla(el2, c2, { doc: docFylla })();
  const P2 = sel(listes(el2)[0]);
  assert.equal(P2.paidia[2].hidden, false); assert.equal(P2.paidia[2].disabled, false);
  P2.value = 'kyrio'; P2.onchange();
  el2.koumpia[2].onclick();
  const f = c2.klisis.at(-1)[1];
  assert.deepEqual([f({ kyrio: true }), f({ kyrio: false }), f({ kyrio: 'true' })], [true, false, false]);
});

test('syndeseFylla: «Λειτουργία» μόνο όταν υπάρχει ανάκλιση· η αλλαγή περνά στον ελεγκτή και ξαναγράφει την ομάδα', () => {
  const el = omadaFylla(), c = elegktisFyllon();
  syndeseFylla(el, c, { doc: docFylla })();
  assert.equal(listes(el)[1].hidden, true);
  const el2 = omadaFylla(), c2 = elegktisFyllon({ anaklisi: true });
  syndeseFylla(el2, c2, { doc: docFylla })();
  const L = listes(el2)[1];
  assert.equal(L.hidden, false);
  assert.deepEqual(sel(L).paidia.map(o => o.textContent), ['Άνοιγμα', 'Ανάκλιση']);
  assert.equal(sel(L).value, 'ANOIGMA');
  sel(L).value = 'ANAKLISI'; sel(L).onchange();
  assert.deepEqual(c2.allages, ['ANAKLISI']);
  const el3 = omadaFylla(), c3 = elegktisFyllon({ kyria: true, anaklisi: true });
  c3.exeiKyria = () => c3.leitourgia() === 'ANOIGMA';   // η πόρτα με Kyrio δεν ανακλίνεται
  syndeseFylla(el3, c3, { doc: docFylla })();
  const [P3, L3] = listes(el3).map(sel);
  P3.value = 'kyrio'; P3.onchange();
  L3.value = 'ANAKLISI'; L3.onchange();
  assert.equal(P3.paidia[2].hidden, true, 'η ομάδα ξαναγράφεται μετά την αλλαγή λειτουργίας');
  assert.equal(P3.value, 'ola', 'χωρίς κύριο, το «Ποια» γυρίζει στα «Όλα»');
  el3.koumpia[2].onclick();
  assert.equal(c3.klisis.at(-1)[1], null);
  assert.equal(sel(L).value, 'ANAKLISI');
});

test('syndeseFylla: χωρίς στοιχείο ή ελεγκτή δεν σπάει', () => {
  assert.equal(typeof syndeseFylla(null, elegktisFyllon()), 'function');
  assert.equal(typeof syndeseFylla(omadaFylla(), null), 'function');
});

test('syndeseKiniseis: #kinFylla δένεται με fyllaOrofonKinisi· σελίδα χωρίς #kinFylla δεν φτιάχνει ελεγκτή φύλλων', async () => {
  const fyll = omadaFylla();
  const v3 = { on() {}, off() {}, epilogi: { epilegmena: () => [{ orofos: 'Ο1', id: 0 }] } };
  const moduls = (kli) => Promise.resolve([
    { skiastraOrofon: () => elegktis() },
    { epiplaOrofon: () => elegktis() },
    { fyllaOrofonKinisi: o => { kli.push(o); return elegktisFyllon(); }, filtroEpilegmenon: l => x => x.index === l[0].id },
  ]);
  const me = [], xoris = [];
  const dd = { ...docFylla, querySelector: s => ({ '#kinFylla': fyll })[s] };
  await syndeseKiniseis('THREE', v3, dd, { raf: () => {}, meiomeni: () => false, moduls: moduls(me) });
  assert.equal(me.length, 1);
  assert.ok(me[0].THREE === 'THREE' && me[0].v3 === v3);
  assert.equal(listes(fyll).length, 2);
  await syndeseKiniseis('THREE', v3, { ...docFylla, querySelector: () => null }, { raf: () => {}, meiomeni: () => false, moduls: moduls(xoris) });
  assert.equal(xoris.length, 0);
});
