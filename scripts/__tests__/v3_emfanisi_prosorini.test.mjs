// ΦΩΣ-ΑΕΡΑΣ-01: προσωρινή προβολή όσο είναι ανοιχτό ένα εργαλείο. Η σελίδα γράφει στον σύνδεσμο ό,τι λέει το γεγονός «emfanisi»,
// άρα η προσωρινή δεν το στέλνει: μετά από ανανέωση το 3D ανοίγει με την προβολή του χρήστη.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { emfanisi } = await import('../../public/v3/emfanisi.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');

function neo(arxiki) {
  const ev = new Gegonota(), gegonota = [], ctx = { r: { emfanisi: arxiki }, FL: new Map(), oratotita: { apomonosi: false }, ev, zitaSxediasi() {}, realistiki: { energi: false, energo() {} } };
  ev.on('emfanisi', t => gegonota.push(t));
  return { e: emfanisi(ctx), gegonota };
}

test('άνοιγμα και κλείσιμο: ημιδιάφανα και πίσω στην προβολή του χρήστη, χωρίς κανένα γεγονός', () => {
  const { e, gegonota } = neo('grammes');
  assert.equal(e.prosorini('xray'), true);
  assert.deepEqual([e.api(), e.diafanes], ['xray', true]);
  assert.equal(e.prosorini(null), true);
  assert.deepEqual([e.api(), e.diafanes, gegonota], ['grammes', false, []]);
  assert.equal(e.prosorini(null), false, 'δεν ισχύει καμία');
});

test('προβολή που διαλέγει ο χρήστης στο μεταξύ μένει και γράφεται, και όταν είναι η ίδια με την προσωρινή', () => {
  for (const t of ['syrma', 'xray', 'skiasi']) {
    const { e, gegonota } = neo('skiasi');
    e.prosorini('xray'); e.api(t);
    assert.deepEqual([e.prosorini(null), e.api(), gegonota], [false, t, [t]], t);
  }
});

test('σειρά: Ήλιος > προσωρινή > Νύχτα > του χρήστη· η σελίδα μαθαίνει ό,τι ισχύει χωρίς την προσωρινή', () => {
  const { e, gegonota } = neo('realistiki');
  e.prosorini('xray'); e.fotismos('nyxta');
  assert.equal(e.api(), 'xray', 'το εργαλείο μένει και με τη Νύχτα');
  e.fotismos('ilios'); assert.equal(e.api(), 'realistiki');
  assert.equal(e.prosorini(null), false, 'με τον Ήλιο δεν φαινόταν');
  e.fotismos('nyxta'); assert.equal(e.api(), 'skiasi', 'η Νύχτα ποτέ με ρεαλιστική');
  e.fotismos('kanoniko'); assert.equal(e.api(), 'realistiki');
  assert.deepEqual(gegonota, ['skiasi', 'realistiki', 'skiasi', 'realistiki']);
});

test('επιλογή του χρήστη: κλείνει την προσωρινή, και σβήνει μόνο φωτισμό που δεν ταιριάζει· αλλαγή στυλ δεν τον σβήνει', () => {
  for (const [fos, epilogi, meta] of [['ilios', 'syrma', 'kanoniko'], ['ilios', 'realistiki', 'ilios'], ['nyxta', 'realistiki', 'kanoniko'], ['nyxta', 'syrma', 'nyxta']]) {
    const { e, gegonota } = neo('grammes');
    e.prosorini('xray'); e.fotismos(fos); e.api(epilogi);
    assert.deepEqual([e.api(), gegonota.at(-1), e.prosorini(null)], [epilogi, epilogi, false], `${fos}, ${epilogi}`);
    e.fotismos(meta); assert.equal(e.api(), epilogi, `${fos}, ${epilogi}: ισχύει ήδη ${meta}`);
  }
  const { e } = neo('grammes');
  e.fotismos('ilios'); e.api('skiasi', { styl: true });
  assert.equal(e.api(), 'realistiki', 'στυλ με τον Ήλιο: μένει ο Ήλιος');
  e.fotismos('kanoniko'); assert.equal(e.api(), 'skiasi', 'και μετά η προβολή του στυλ');
});

test('δεύτερη προσωρινή: το κλείσιμο γυρίζει στου χρήστη, όχι στην πρώτη προσωρινή', () => {
  const { e } = neo('skiasi');
  e.prosorini('xray'); e.prosorini('syrma'); e.prosorini(null);
  assert.equal(e.api(), 'skiasi');
});
