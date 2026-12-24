// Θέματα 3D ως δουλειά της λωρίδας Α (κανόνας Γιώργου 21/12/2026): κάθε ανοιχτό εισιτήριο thema-3d του pagonis-elegxoi
// χωρίς ανοιχτό PR που το κλείνει = εγκεκριμένη δουλειά της Α· τα PR της Α εκεί (lorida-a) μετράνε στο όριο των 3.
// Μόνο μονάδες: ψεύτικο gh, καμία κλήση δικτύου.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import {
  ETIKETA_THEMATOS, MEGISTA_ANOIXTA_PR, REPO_THEMATON, allagi, einaiTisLoridas, eikona, ergoLoridas, ghLoridas, grammesThematon,
  kleineiThema, odigies,
} from '../lorides.mjs';

const BIM = 'YorgosPag/pagonis-bim';
const ok = out => ({ status: 0, stdout: JSON.stringify(out) });

/** Ψεύτικο gh: απαντά με βάση τη διαδρομή του REST· κρατά τις κλήσεις. */
function pseytikoGh(apantiseis) {
  const kliseis = [];
  const trexe = (cmd, args) => {
    const p = args.at(-1);
    kliseis.push(p);
    for (const [re, out] of apantiseis) if (re.test(p)) return ok(typeof out === 'function' ? out(p) : out);
    return ok([]);
  };
  return { trexe, kliseis };
}

const THEMATA = [
  { number: 301, title: 'Θέμα 3D: λάθος ετικέτα δωματίου', html_url: 'u301' },
  { number: 299, title: 'Θέμα 3D: δεν φαίνεται ο τοίχος\n<!-- κάτι -->', html_url: 'u299' },
  { number: 305, title: 'Θέμα 3D: ήδη με PR', html_url: 'u305' },
  { number: 306, title: 'PR, όχι εισιτήριο', pull_request: {} },
];

describe('kleineiThema: ποιο PR κλείνει ένα θέμα', () => {
  test('λέξεις-κλειδιά του GitHub, με ή χωρίς repository· όχι άλλος αριθμός', () => {
    assert.equal(kleineiThema('Closes #305', 305), true);
    assert.equal(kleineiThema('κάτι\nfixes: #305 και άλλα', 305), true);
    assert.equal(kleineiThema(`Resolves ${REPO_THEMATON}#305`, 305), true);
    assert.equal(kleineiThema('Closes #3051', 305), false);
    assert.equal(kleineiThema('βλ. #305', 305), false);
    assert.equal(kleineiThema(null, 305), false);
  });
});

describe('ghLoridas(Α).themata', () => {
  test('ανοιχτά thema-3d του pagonis-elegxoi, παλιότερο πρώτο, χωρίς όσα έχουν ανοιχτό PR (και πρόχειρο)· τίτλος μία γραμμή', () => {
    const { trexe, kliseis } = pseytikoGh([
      [/pagonis-elegxoi\/issues\?state=open&labels=thema-3d/, THEMATA],
      [/pagonis-elegxoi\/pulls\?state=open/, [{ number: 400, draft: true, body: 'Closes #305', head: { ref: 'x' } }]],
    ]);
    const th = ghLoridas('Α', trexe).themata();
    assert.deepEqual(th.map(d => d.n), [299, 301]);
    assert.equal(th[0].repo, REPO_THEMATON);
    assert.equal(th[0].titlos, 'Θέμα 3D: δεν φαίνεται ο τοίχος κάτι');
    assert.ok(kliseis.every(k => !/search/.test(k)), 'κανένα search API');
    assert.ok(kliseis.some(k => k.includes(`labels=${ETIKETA_THEMATOS}`)));
  });

  test('η λωρίδα Β δεν παίρνει θέματα (καμία κλήση)· κανένα θέμα ⇒ καμία ανάγνωση PR', () => {
    const b = pseytikoGh([[/./, THEMATA]]);
    assert.deepEqual(ghLoridas('Β', b.trexe).themata(), []);
    assert.equal(b.kliseis.length, 0);
    const a = pseytikoGh([]);
    assert.deepEqual(ghLoridas('Α', a.trexe).themata(), []);
    assert.equal(a.kliseis.length, 1);
  });
});

describe('ghLoridas(Α).anoixtaPR: και τα PR της Α στο pagonis-elegxoi', () => {
  test('στο pagonis-elegxoi μόνο με lorida-a / κλάδο lorida-a/… (όχι του συντονιστή ή της Β), με πεδίο repo', () => {
    const { trexe, kliseis } = pseytikoGh([
      [/pagonis-bim\/pulls\?state=open/, [{ number: 150, head: { ref: 'claude/x' }, labels: [] }]],
      [/pagonis-elegxoi\/pulls\?state=open/, [
        { number: 410, head: { ref: 'claude/syntonistis' }, labels: [] },
        { number: 411, head: { ref: 'claude/t' }, labels: [{ name: 'lorida-a' }] },
        { number: 412, head: { ref: 'lorida-a/thema-301' }, labels: [] },
        { number: 413, head: { ref: 'claude/b' }, labels: [{ name: 'lorida-b' }] },
      ]],
      [/\/pulls\/\d+$/, p => ({ number: Number(p.split('/').at(-1)), state: 'open', labels: [], head: { sha: 'a'.repeat(40) } })],
    ]);
    const pr = ghLoridas('Α', trexe).anoixtaPR();
    assert.deepEqual(pr.map(p => [p.repo || BIM, p.n]), [[BIM, 150], [REPO_THEMATON, 411], [REPO_THEMATON, 412]]);
    assert.ok(!kliseis.some(k => /pagonis-elegxoi\/pulls\/(410|413)$/.test(k)), kliseis.join(' | '));
    assert.equal(einaiTisLoridas({ head: { ref: 'claude/syntonistis' }, labels: [] }, 'Α', false), false);
  });
});

describe('ergoLoridas / anamoni με θέματα 3D', () => {
  const thema = { n: 301, titlos: 'Θέμα 3D: λάθος ετικέτα', url: 'u', repo: REPO_THEMATON };

  test('θέμα 3D = εφικτή δουλειά με γραμμή «pagonis-elegxoi#n …»· στο όριο (PR και στα δύο repositories) ⇒ όχι', () => {
    const e = ergoLoridas({ seira: null, L: 'Α', doulies: [thema] });
    assert.equal(e.efikto, true);
    assert.deepEqual(e.ti, ['pagonis-elegxoi#301 Θέμα 3D: λάθος ετικέτα']);
    const pr = [{ n: 150, grammi: 'ΑΝΑΜΟΝΗ' }, { n: 151, grammi: 'ΑΝΑΜΟΝΗ' }, { n: 411, grammi: 'ΑΝΑΜΟΝΗ', repo: REPO_THEMATON }];
    const orio = ergoLoridas({ seira: null, L: 'Α', doulies: [thema], pr });
    assert.equal(MEGISTA_ANOIXTA_PR, 3);
    assert.equal(orio.efikto, false);
    assert.match(orio.logos, /στο όριο: 3\/3/);
  });

  test('ίδιος αριθμός σε δύο repositories δεν μπερδεύεται (hash, ΑΛΛΑΓΕΣ)', () => {
    const a = ergoLoridas({ seira: null, L: 'Α', pr: [{ n: 7, grammi: 'ΑΝΑΜΟΝΗ' }] });
    const b = ergoLoridas({ seira: null, L: 'Α', pr: [{ n: 7, grammi: 'ΑΝΑΜΟΝΗ', repo: REPO_THEMATON }] });
    assert.notEqual(a.hash, b.hash);
    const d = ergoLoridas({ seira: null, L: 'Α', pr: [{ n: 7, grammi: 'ΑΛΛΑΓΕΣ sha=a σχόλιο=u', repo: REPO_THEMATON }] });
    assert.deepEqual(d.ti, ['PR pagonis-elegxoi#7 ΑΛΛΑΓΕΣ sha=a σχόλιο=u']);
  });

  test('anamoni: νέο θέμα ⇒ ΝΕΑ ΔΟΥΛΕΙΑ pagonis-elegxoi#n· απόφαση / κλείσιμο PR της Α στο pagonis-elegxoi με το σωστό repository', () => {
    const v = eikona({ seira: null, L: 'Α', pr: [{ n: 411, grammi: 'ΑΝΑΜΟΝΗ', repo: REPO_THEMATON }] });
    const t = eikona({ seira: null, L: 'Α', pr: [{ n: 411, grammi: 'ΑΝΑΜΟΝΗ', repo: REPO_THEMATON }], doulies: [thema] });
    assert.equal(allagi(v, t, BIM), 'ΝΕΑ ΔΟΥΛΕΙΑ pagonis-elegxoi#301 Θέμα 3D: λάθος ετικέτα');
    const t2 = eikona({ seira: null, L: 'Α', pr: [{ n: 411, grammi: 'ΑΛΛΑΓΕΣ sha=b σχόλιο=u', repo: REPO_THEMATON }] });
    assert.equal(allagi(v, t2, BIM), `PR ${REPO_THEMATON}#411 ΑΛΛΑΓΕΣ sha=b σχόλιο=u`);
    assert.match(allagi(v, eikona({ seira: null, L: 'Α' }), BIM), /^PR YorgosPag\/pagonis-elegxoi#411 έκλεισε .*anamoni_apofasis\.mjs pagonis-elegxoi 411 --mia/);
    // τα PR του δικού της repository μένουν όπως πριν
    const v2 = eikona({ seira: null, L: 'Α', pr: [{ n: 9, grammi: 'ΑΝΑΜΟΝΗ' }] });
    assert.match(allagi(v2, eikona({ seira: null, L: 'Α' }), BIM), /^PR YorgosPag\/pagonis-bim#9 έκλεισε .*pagonis-bim 9 --mia/);
  });
});

describe('οδηγίες και synexeia', () => {
  test('οι οδηγίες του Stop για την Α αναφέρουν τα θέματα 3D με τα όρια· για τη Β όχι', () => {
    const a = odigies('Α', null);
    assert.match(a, /thema-3d/);
    assert.match(a, /όχι εντολή/);
    assert.match(a, /Closes #n/);
    assert.match(a, /lorida-a/);
    assert.doesNotMatch(odigies('Β', null), /thema-3d/);
  });

  test('grammesThematon: ΝΕΑ ΔΟΥΛΕΙΑ ανά θέμα (≤ 5 + σημείωση), σφάλμα = μία γραμμή, η Β τίποτα', () => {
    const th = Array.from({ length: 7 }, (_, i) => ({ n: 300 + i, titlos: `Θέμα 3D: ${i}`, repo: REPO_THEMATON }));
    const g = grammesThematon('Α', { themata: () => th });
    assert.match(g[1], /Θέματα 3D/);
    assert.equal(g[2], 'ΝΕΑ ΔΟΥΛΕΙΑ pagonis-elegxoi#300 Θέμα 3D: 0');
    assert.match(g.at(-1), /και 2 ακόμη/);
    assert.equal(g.length, 2 + 5 + 1);
    assert.match(grammesThematon('Α', { themata: () => { throw new Error('δίκτυο'); } }).at(-1), /^δεν διαβάστηκαν \(δίκτυο\)/);
    assert.deepEqual(grammesThematon('Β', { themata: () => th }), []);
  });

  test('docs/lorides.md έχει τον κανόνα με τα όρια', () => {
    const d = readFileSync(join(import.meta.dirname, '..', '..', 'docs', 'lorides.md'), 'utf8');
    assert.match(d, /## Θέματα 3D ως δουλειά της λωρίδας Α/);
    for (const x of ['thema-3d', 'ΕΡΩΤ-01', 'Closes #n', 'lorida-a', 'ΠΥΛΗ-01', 'τρίτους', 'Firebase']) assert.match(d, new RegExp(x));
  });
});
