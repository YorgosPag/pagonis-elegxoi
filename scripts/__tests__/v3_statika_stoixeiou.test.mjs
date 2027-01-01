// Στατικά στην κάρτα του 3D (ADR-0041): από τις ιδιότητες του IFC στην οθόνη. Φανταστικά δεδομένα, χωρίς browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import './v3_three.mjs';
import { KATASTASEIS as KATASTASEIS_SELIDAS, SEIRA as SEIRA_SELIDAS, SIMANSI as SIMANSI_SELIDAS } from '../../public/statika-koina.js';
import { gid, psetStatika, sha } from './statika_fantastika.mjs';

const { KATASTASEIS, ORIO_VATHMOU, SEIRA, SIMANSI, kartaStatikon, katastasi, meliStatikon, syndesmosStatikon } = await import('../../public/v3/statika_stoixeiou.js');
const { dedomena3d } = await import('../../public/v3/dedomena3d.js');
const { eggrafaDedomena, eggrafaUI } = await import('../../public/v3/eggrafa_stoixeiou.js');
const { idiotitesDedomena } = await import('../../public/v3/idiotites_dedomena.js');

function dom() {
  const ownerDocument = { createElement: tagName => neo(tagName), defaultView: { location: { search: '?ergo=dokimi' } } };
  const neo = tagName => {
    const e = { tagName, ownerDocument, children: [], attrs: {}, dataset: {}, className: '', textContent: '', hidden: false,
      setAttribute(k, v) { e.attrs[k] = v; }, append(...c) { for (const x of c) { x.gonios = e; e.children.push(x); } }, replaceChildren(...c) { e.children = []; e.append(...c); },
      insertBefore(x, prin) { x.gonios = e; e.children.splice(e.children.indexOf(prin), 0, x); }, remove() { if (e.gonios) e.gonios.children = e.gonios.children.filter(x => x !== e); } };
    return e;
  };
  return neo('div');
}
const ola = e => [e, ...e.children.flatMap(ola)];
const vres = (e, q) => ola(e).filter(x => x.tagName === q || x.className === q);
const keimeno = e => ola(e).filter(x => x.tagName !== 'style').map(x => x.textContent).filter(Boolean).join('\n');
const pinakas = k => Object.fromEntries(vres(k, 'dt').map((dt, i) => [dt.textContent, vres(k, 'dd')[i].textContent]));
const karta = (psets, alla) => kartaStatikon(dom().ownerDocument, psets, { gid: gid(101), ergo: 'dokimi', ...alla });

test('κάρτα: σήμανση, διατομή, οπλισμός σε γραμμές, όριο, λύση, σύνδεσμος', () => {
  const k = karta({ Pset_ColumnCommon: { LoadBearing: true }, PGE_Statika: psetStatika({ Skyrodema: 'C25/30', Xalyvas: 'B500C', Anoixto_simeio: 'Φανταστικό σημείο', Lysi_ora: '01/02/2030' }) });
  assert.equal(vres(k, 'h3')[0].textContent, 'Στατικά');
  assert.equal(vres(k, 'v3-statika-simansi')[0].textContent, SIMANSI);
  assert.equal(SIMANSI, SIMANSI_SELIDAS, 'ίδια σήμανση με τη σελίδα «Στατικά»');
  assert.deepEqual(pinakas(k), { 'Διατομή (εκ.)': '40/40', 'Οπλισμός': 'Διαμήκης 4Φ20\nΣυνδετήρες Φ8/10', 'Όριο': '64 % του ορίου · διάτμηση', 'Ανοιχτό σημείο': 'Φανταστικό σημείο', 'Υλικά': 'C25/30 · B500C', 'Λύση': 'L1.tek 0a0a0a0a · 01/02/2030' });
  assert.equal(vres(k, 'a')[0].href, `/statika.html?ergo=dokimi#stoixeio=${encodeURIComponent(gid(101))}&melos=${encodeURIComponent('Κ92')}`);
});

test('χωρίς στατικά στο IFC: καμία ομάδα', () => {
  for (const p of [undefined, null, {}, { Pset_ColumnCommon: { LoadBearing: true } }, { PGE_Statika: {} }, { PGE_Statika: null }, { PGE_Statikaki: psetStatika() }]) assert.equal(karta(p), null, JSON.stringify(p));
});

test('χρώμα: κάθε κατάσταση με λέξη· άγνωστη ποτέ πράσινη· βαθμός πάνω από το όριο πάντα κόκκινος', () => {
  for (const [k, { etiketa, sima }] of Object.entries(KATASTASEIS)) assert.equal(vres(karta({ PGE_Statika: psetStatika({ Katastasi: k }) }), `k-sima k-sima--${sima}`)[0].textContent, etiketa);
  for (const Katastasi of [undefined, '', 'μπλε', 'constructor', 1]) assert.equal(katastasi(psetStatika({ Katastasi })), 'δεν ελέγχθηκε');
  assert.equal(katastasi(psetStatika({ Vathmos: 1.2 })), 'κόκκινο');
  assert.equal(katastasi(psetStatika({ Vathmos: '1,2' })), 'κόκκινο');
  assert.equal(katastasi(psetStatika({ Vathmos: ORIO_VATHMOU })), 'πράσινο', 'στρογγύλευση');
});

test('ό,τι λείπει δεν εφευρίσκεται: «άγνωστο», και χωρίς έλεγχο γράφεται ο λόγος', () => {
  assert.deepEqual(pinakas(karta({ PGE_Statika: { Melos: 'Κ94' } })), { 'Διατομή (εκ.)': 'άγνωστο', 'Οπλισμός': 'άγνωστο', 'Όριο': 'άγνωστο', 'Λύση': 'άγνωστο' });
  const p = pinakas(karta({ PGE_Statika: psetStatika({ Katastasi: 'δεν ελέγχθηκε', Vathmos: undefined, Elegxos: undefined, Logos: 'Φανταστικός λόγος' }) }));
  assert.deepEqual([p['Όριο'], p['Γιατί']], [undefined, 'Φανταστικός λόγος']);
});

test('πολλά μέλη στο ίδιο στοιχείο: με τη σειρά του IFC, αριθμητικά, το καθένα με δικό του σύνδεσμο', () => {
  const psets = { PGE_Statika_10: psetStatika({ Melos: 'Μ10' }), PGE_Statika_2: psetStatika({ Melos: 'Μ2' }), PGE_Statika: psetStatika({ Melos: 'Μ1' }) };
  assert.deepEqual(meliStatikon(psets).map(m => m.melos), ['Μ1', 'Μ2', 'Μ10']);
  assert.deepEqual(vres(karta(psets), 'a').map(a => new URLSearchParams(a.href.split('#')[1]).get('melos')), ['Μ1', 'Μ2', 'Μ10']);
});

test('βαθμός πάνω από το όριο: πορτοκαλί μένει μόνο ο λόγος ανοίγματος προς πάχος, κάθε άλλο είναι κόκκινο', () => {
  const LD = 'άνοιγμα προς πάχος με 15 εκ., δική μας πράξη', p = (Katastasi, Vathmos, Elegxos) => psetStatika({ Katastasi, Vathmos, Elegxos });
  for (const e of [LD, 'άνοιγμα προς πάχος', 'βέλος: άνοιγμα προς πάχος']) assert.equal(katastasi(p('πορτοκαλί', 2.329, e)), 'πορτοκαλί', e);
  for (const e of ['κάμψη', 'τέμνουσα', 'διάτρηση', 'θλίψη με σεισμό (νd)', 'βέλος με υπολογισμό', 'άγνωστος έλεγχος', `${LD} · κάμψη 1,2`, `κάμψη · ${LD}`, undefined]) assert.equal(katastasi(p('πορτοκαλί', 1.2, e)), 'κόκκινο', e);
  for (const k of ['πράσινο', 'δεν ελέγχθηκε', 'κόκκινο', 'άλλη λέξη', undefined]) for (const e of [LD, 'κάμψη']) assert.equal(katastasi(p(k, 1.2, e)), 'κόκκινο', `${k} · ${e}`);

  const orio = x => pinakas(karta({ PGE_Statika: x }))['Όριο'];
  assert.equal(orio(p('πορτοκαλί', 2.329, LD)), `232,9 % του ορίου, θέλει υπολογισμό βέλους · ${LD}`);
  assert.equal(vres(karta({ PGE_Statika: p('πορτοκαλί', 2.329, LD) }), 'k-sima k-sima--prosoxi').length, 1);
  for (const x of [p('πορτοκαλί', 1.2, 'κάμψη'), p('πορτοκαλί', 0.95, LD), p('πράσινο', 1.2, LD)]) assert.doesNotMatch(orio(x), /υπολογισμό βέλους/);
});

test('πολλά μέλη: η σήμανση του στοιχείου είναι του χειρότερου, που μπαίνει και πρώτο, όποια σειρά κι αν έχει το IFC', () => {
  assert.deepEqual(SEIRA.map(k => KATASTASEIS[k].sima), SEIRA_SELIDAS.map(k => KATASTASEIS_SELIDAS[k].sima), 'ίδια σειρά με τη σελίδα «Στατικά»');
  for (let i = 0; i < SEIRA.length - 1; i++) {
    const k = karta({ PGE_Statika: psetStatika({ Melos: 'Κ', Katastasi: SEIRA[i + 1] }), PGE_Statika_2: psetStatika({ Melos: 'Χ', Katastasi: SEIRA[i], Mesa_se_stoixeio: true }) });
    const titlos = k.children.find(e => vres(e, 'h3').length);
    assert.equal(titlos.children[1].className, `k-sima k-sima--${KATASTASEIS[SEIRA[i]].sima}`);
    assert.equal(titlos.children[1].textContent, KATASTASEIS[SEIRA[i]].etiketa);
    assert.deepEqual(vres(k, 'strong').map(e => e.textContent), ['Χ', 'Κ']);
  }
  const ena = karta({ PGE_Statika: psetStatika({ Katastasi: 'κόκκινο' }) });
  assert.equal(vres(ena, 'k-sima k-sima--sfalma').length, 1, 'ένα μέλος: η σήμανση μία φορά');
});

test('λωρίδα μέσα σε στοιχείο: κόκκινη γράφεται πάνω από όλα, κι ας είναι πράσινο το στοιχείο', () => {
  const lorida = alla => psetStatika({ Melos: 'Δ92.1', Mesa_se_stoixeio: true, ...alla });
  const k = karta({ PGE_Statika: psetStatika({ Melos: 'Π91' }), PGE_Statika_2: lorida({ Vathmos: 1.3 }) });
  assert.equal(vres(vres(k, 'v3-statika-mesa')[0], 'k-sima k-sima--sfalma')[0].textContent, 'Μέσα του υπάρχει κόκκινη λωρίδα: Δ92.1');
  assert.ok(k.children.findIndex(e => e.className === 'v3-statika-mesa') < k.children.findIndex(e => e.className === 'v3-statika-melos'));
  assert.match(keimeno(vres(k, 'v3-statika-melos')[0]), /Λωρίδα μέσα σε αυτό το στοιχείο/);
  assert.doesNotMatch(keimeno(vres(k, 'v3-statika-melos')[1]), /Λωρίδα/);
  assert.match(keimeno(karta({ PGE_Statika: lorida({ Vathmos: 1.3 }), PGE_Statika_2: lorida({ Melos: 'Δ93.1', Katastasi: 'κόκκινο' }) })), /υπάρχουν κόκκινες λωρίδες: Δ92\.1, Δ93\.1/);
  for (const p of [{ PGE_Statika: lorida() }, { PGE_Statika: psetStatika({ Katastasi: 'κόκκινο' }) }]) assert.equal(vres(karta(p), 'v3-statika-mesa').length, 0, 'πράσινη λωρίδα, ή κόκκινο το ίδιο το στοιχείο');
});

test('σύνδεσμος: ειδικοί χαρακτήρες γυρίζουν ίδιοι· άκυρο GlobalId, κανένας σύνδεσμος· ποτέ markup', () => {
  const q = new URLSearchParams(syndesmosStatikon('a&b', gid(1), 'Δ1&x=#2').split('#')[1]);
  assert.deepEqual([q.get('stoixeio'), q.get('melos')], [gid(1), 'Δ1&x=#2']);
  assert.equal(syndesmosStatikon('x', 'javascript:alert(1)', 'Κ1'), null);
  assert.doesNotMatch(readFileSync(new URL('../../public/v3/statika_stoixeiou.js', import.meta.url), 'utf8'), /innerHTML|insertAdjacentHTML|outerHTML/);
});

test('κοινό 3D: η ομάδα μπαίνει πάνω από τα έγγραφα με όσα διαβάζει ο πίνακας ιδιοτήτων, και φεύγει με την επιλογή', async () => {
  const eggrafi = d => { const json = JSON.stringify(d); return { sha: sha(json), json }; }, stoixeio = psets => ({ klasi: 'IfcColumn', onoma: 'x', psets, qtos: {} });
  const orofos = eggrafi({ ekdosi_sxhmatos: 1, orofos: { id: '0' }, stoixeia: { [gid(1)]: stoixeio({ PGE_Statika: psetStatika() }), [gid(2)]: stoixeio({}) } });
  const vasi = { index: eggrafi({ ekdosi_sxhmatos: 1, orofoi: [{ id: '0', sha256: orofos.sha }] }), 'orofoi/0': orofos }, zitiseis = [];
  const ded = dedomena3d({ fortosi: async d => { zitiseis.push(d); return vasi[d] ?? null; }, sfalma: (d, m) => assert.fail(`${d}: ${m}`) });
  const doxeio = dom(), ui = eggrafaUI(doxeio, { pigi: eggrafaDedomena(ded) }), idi = idiotitesDedomena(ded);
  const statika = () => vres(doxeio, 'v3-statika');
  await ui.dixe(gid(1));
  assert.equal(statika().length, 0);
  await idi.pinakas(gid(2), '0');
  assert.equal(statika().length, 0, 'άλλο στοιχείο, όχι αυτό της κάρτας');
  for (const o of ['0', undefined]) { await idi.pinakas(gid(1), o); assert.equal(statika().length, 1, 'ποτέ διπλή'); }
  assert.equal(doxeio.children[0], statika()[0]);
  assert.match(keimeno(doxeio), /64 % του ορίου/);
  assert.match(vres(statika()[0], 'a')[0].href, /ergo=dokimi/);
  assert.deepEqual(zitiseis, ['index', 'orofoi/0'], 'τίποτα δεύτερη φορά');
  await ui.dixe(gid(2));
  await idi.pinakas(gid(2), '0');
  assert.equal(statika().length, 0);
  await ui.dixe(gid(1));
  ui.katastrofi();
  await idi.pinakas(gid(1), '0');
  assert.equal(statika().length, 0, 'κάρτα που έκλεισε δεν ξαναγράφει');
});
