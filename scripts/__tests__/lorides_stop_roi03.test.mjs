// ΡΟΗ-03 (21/12): οι λωρίδες Α και Β έμεναν σε βρόχο όλη τη νύχτα. Όριο μόνο με τα δικά τους PR, Stop που αφήνει τη λωρίδα
// να σταματήσει όταν δεν έχει τίποτα εφικτό ή όταν η κατάσταση δεν άλλαξε, γραμμές της σειράς που έχουν ήδη γίνει.
// Μόνο μονάδες: ψεύτικο gh, ψεύτικη σειρά, καμία κλήση δικτύου.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { teleytaiaSimansi } from '../anamoni_apofasis.mjs';
import {
  MEGISTA_ANOIXTA_PR, apofasiStop, einaiTisLoridas, ergoLoridas, ghLoridas, kratimeno, metrisimaPR, minymataLoridon, teleiomeniGrammi,
} from '../lorides.mjs';

const T0 = Date.parse('2026-12-21T03:00:00Z');
const SEIRA = [
  '## ΛΩΡΙΔΑ Β (elegxoi)', '| # | Κωδικός | Τι | Προδιαγραφή | Κατάσταση |', '|---|---|---|---|---|',
  '| 2α | ΤΟΜ-01 | Τομές | «ΤΟΜ-01» | ΕΓΚΡΙΘΗΚΕ |',
  '| 3 | 3D-ΠΡΟΒ PR 3 | Ρεαλιστική | «3D-ΠΡΟΒ» | ΕΓΚΡΙΘΗΚΕ |',
  '| 9 | ΤΟΙΧ-01 (#108) | τοίχοι | εισιτήριο #108 | ΕΓΚΡΙΘΗΚΕ |',
  '| 7 | ΤΟΜ-02 | τομή DWG | μητρώο | ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ |',
].join('\n');
const MPLOK = [
  '## ΛΩΡΙΔΑ Β (elegxoi)', '| # | Κωδικός | Τι | Προδιαγραφή | Κατάσταση |', '|---|---|---|---|---|',
  '| 7 | ΤΟΜ-02 | τομή DWG | μητρώο | ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ |',
].join('\n');
const pr = (n, extra = {}) => ({ n, grammi: 'ΑΝΑΜΟΝΗ', simansi: null, etiketes: ['apo-claude', 'anamoni-egkrisis'], ...extra });

describe('όριο ανοιχτών PR: μόνο τα δικά της, χωρίς τα κρατημένα για τον Γιώργο', () => {
  test('PR με τελευταία σήμανση apofasi=anamoni ή ετικέτα rotise-giorgo δεν μετρά· η anamoni-egkrisis (σε κάθε PR) μετρά', () => {
    const lista = [pr(211, { simansi: 'anamoni' }), pr(185, { etiketes: ['rotise-giorgo'] }), pr(240)];
    assert.equal(kratimeno(lista[0]), true);
    assert.equal(kratimeno(lista[1]), true);
    assert.equal(kratimeno(lista[2]), false);
    assert.deepEqual(metrisimaPR(lista).map(p => p.n), [240]);
  });

  test('η ΤΕΛΕΥΤΑΙΑ σήμανση του Claude μετρά (anamoni μετά από dekto ⇒ anamoni)', () => {
    const sx = [
      { body: '<!-- elegxos-claude apofasi=dekto sha=' + 'a'.repeat(40) + ' -->', created_at: '2026-12-20T10:00:00Z', author_association: 'OWNER' },
      { body: '<!-- elegxos-claude apofasi=anamoni sha=' + 'b'.repeat(40) + ' -->\nπεριμένει τον Γιώργο', created_at: '2026-12-20T12:00:00Z', author_association: 'OWNER' },
      { body: '<!-- elegxos-claude apofasi=dekto sha=x -->', created_at: '2026-12-21T00:00:00Z', author_association: 'NONE' },
    ];
    assert.equal(teleytaiaSimansi(sx), 'anamoni');
    assert.equal(teleytaiaSimansi([]), null);
  });

  test('στο κοινό repository (Β) PR του συντονιστή ή της Α δεν είναι της Β· στο pagonis-bim όλα είναι της Α (#106)', () => {
    const syntonistis = { number: 230, head: { ref: 'claude/roi-05' }, labels: [] };
    const tisA = { number: 231, head: { ref: 'claude/x' }, labels: [{ name: 'lorida-a' }] };
    const tisB = { number: 232, head: { ref: 'claude/y' }, labels: [{ name: 'lorida-b' }] };
    const klados = { number: 233, head: { ref: 'lorida-b/tom-01' }, labels: [] };
    const simansi = { number: 234, head: { ref: 'claude/z' }, labels: [], body: 'κάτι\n<!-- lorida=Β -->' };
    assert.deepEqual([syntonistis, tisA, tisB, klados, simansi].filter(p => einaiTisLoridas(p, 'Β')).map(p => p.number), [232, 233, 234]);
    assert.equal(einaiTisLoridas(syntonistis, 'Α'), true);
    assert.equal(einaiTisLoridas(tisB, 'Α'), false);
  });

  test('anoixtaPR της Β: 4 ανοιχτά στο repository, μόνο 1 δικό της ⇒ καμία ανάγνωση για τα ξένα', () => {
    const kliseis = [];
    const trexe = (cmd, args) => {
      const p = args.at(-1);
      kliseis.push(p);
      let out = [[]];
      if (p.endsWith('/pulls?state=open&per_page=100')) {
        out = [
          { number: 211, head: { ref: 'claude/pigi-04' }, labels: [{ name: 'anamoni-egkrisis' }] },
          { number: 185, head: { ref: 'claude/v3-package-glob' }, labels: [] },
          { number: 200, head: { ref: 'claude/public-index' }, labels: [{ name: 'lorida-a' }] },
          { number: 240, head: { ref: 'claude/tom' }, labels: [{ name: 'lorida-b' }] },
        ];
      } else if (p.endsWith('/pulls/240')) out = { number: 240, state: 'open', labels: [{ name: 'lorida-b' }], head: { sha: 'c'.repeat(40) } };
      return { status: 0, stdout: JSON.stringify(out) };
    };
    const lista = ghLoridas('Β', trexe).anoixtaPR();
    assert.deepEqual(lista.map(p => p.n), [240]);
    assert.ok(!kliseis.some(k => /pulls\/(211|185|200)$/.test(k)), kliseis.join(' | '));
  });
});

describe('(γ) γραμμές της σειράς που έχουν ήδη γίνει', () => {
  test('merged PR «[ΤΟΜ-01] …» ⇒ η γραμμή ΤΟΜ-01 πέφτει (όχι η ΤΟΜ-02, όχι η «3D-ΠΡΟΒ PR 3» χωρίς αριθμό)', () => {
    const kleista = { kleista: new Set(), mergedTitloi: ['[ΤΟΜ-01] Τομές: τιμή σε μέτρα', '3D-ΠΡΟΒ PR 1: ορατότητα'] };
    const g = SEIRA.split('\n');
    assert.equal(teleiomeniGrammi(g[3], kleista), true);
    assert.equal(teleiomeniGrammi(g[4], kleista), false);
    assert.equal(teleiomeniGrammi(g[6], kleista), false);
    const e = ergoLoridas({ seira: SEIRA, L: 'Β', kleista });
    assert.ok(!e.ti.some(x => x.includes('ΤΟΜ-01 ')), e.ti.join(' | '));
  });

  test('κλειστό εισιτήριο #108 ⇒ η γραμμή ΤΟΙΧ-01 (#108) πέφτει', () => {
    const g = SEIRA.split('\n')[5];
    assert.equal(teleiomeniGrammi(g, { kleista: new Set([108]), mergedTitloi: [] }), true);
    assert.equal(teleiomeniGrammi(g, { kleista: new Set(), mergedTitloi: [] }), false);
  });
});

describe('hook Stop: χωρίς δουλειά ή χωρίς αλλαγή ⇒ σταματά (όχι βρόχος)', () => {
  test('στο όριο (3 δικά της PR, #702 που μετράνε) ⇒ σταματά, με αιτία· τα κρατημένα δεν τη φέρνουν στο όριο', () => {
    const stoOrio = ergoLoridas({ seira: SEIRA, L: 'Β', pr: [pr(1), pr(2), pr(3)] });
    assert.equal(stoOrio.efikto, false);
    assert.match(stoOrio.logos, new RegExp(`στο όριο: 3/${MEGISTA_ANOIXTA_PR}`));
    const { exodos, simeio } = apofasiStop({ L: 'Β', seira: SEIRA, ergo: stoOrio, tora: T0 });
    assert.equal(exodos, null);
    assert.equal(simeio.katastasi, 'adraneia');
    assert.match(simeio.logos, /στο όριο/);
    const kratimena = ergoLoridas({ seira: SEIRA, L: 'Β', pr: [pr(211, { simansi: 'anamoni' }), pr(185, { etiketes: ['rotise-giorgo'] }), pr(2)] });
    assert.equal(kratimena.efikto, true);
    assert.equal(kratimena.metrisima, 1);
  });

  test('στο όριο αλλά με ΑΛΛΑΓΕΣ σε δικό της PR ⇒ υπάρχει δουλειά (block)', () => {
    const e = ergoLoridas({ seira: SEIRA, L: 'Β', pr: [pr(1, { grammi: 'ΑΛΛΑΓΕΣ sha=x σχόλιο=y' }), pr(2)] });
    assert.equal(e.efikto, true);
    assert.equal(apofasiStop({ L: 'Β', seira: SEIRA, ergo: e, tora: T0 }).exodos.decision, 'block');
  });

  test('άδεια σειρά / μόνο μπλοκαρισμένες γραμμές ⇒ σταματά', () => {
    const adeia = apofasiStop({ L: 'Β', seira: '', ergo: ergoLoridas({ seira: '', L: 'Β' }), tora: T0 });
    assert.equal(adeia.exodos, null);
    assert.equal(adeia.simeio.logos, 'άδεια σειρά');
    const mplok = apofasiStop({ L: 'Β', seira: MPLOK, ergo: ergoLoridas({ seira: MPLOK, L: 'Β' }), tora: T0 });
    assert.equal(mplok.exodos, null);
    assert.match(mplok.simeio.logos, /μπλοκαρισμένες/);
  });

  test('ίδια κατάσταση δύο φορές ⇒ η δεύτερη σταματά· αλλαγή ⇒ ξανά block', () => {
    const ergo = ergoLoridas({ seira: SEIRA, L: 'Β', pr: [pr(1)] });
    const proto = apofasiStop({ L: 'Β', seira: SEIRA, ergo, tora: T0 });
    assert.equal(proto.exodos.decision, 'block');
    assert.equal(proto.simeio.hashStop, ergo.hash);
    const deytero = apofasiStop({ L: 'Β', seira: SEIRA, ergo: ergoLoridas({ seira: SEIRA, L: 'Β', pr: [pr(1)] }), proigoumeno: proto.simeio, tora: T0 + 10 * 60_000 });
    assert.equal(deytero.exodos, null);
    assert.equal(deytero.simeio.katastasi, 'adraneia');
    assert.match(deytero.simeio.logos, /ίδια κατάσταση/);
    const allo = ergoLoridas({ seira: SEIRA, L: 'Β', pr: [pr(1, { grammi: 'ΑΛΛΑΓΕΣ sha=x σχόλιο=y' })] });
    assert.equal(apofasiStop({ L: 'Β', seira: SEIRA, ergo: allo, proigoumeno: deytero.simeio, tora: T0 + 20 * 60_000 }).exodos.decision, 'block');
  });

  test('GitHub που δεν διαβάστηκε ⇒ σταματά· στοπ του φρουρού (ΡΟΗ-05) ⇒ σταματά χωρίς ανάγνωση', () => {
    assert.equal(apofasiStop({ L: 'Β', seira: SEIRA, ergo: { sfalma: 'timeout' }, tora: T0 }).exodos, null);
    const f = apofasiStop({ L: 'Β', seira: SEIRA, frourosStop: 'frouros-symptyxi', tora: T0 });
    assert.equal(f.exodos, null);
    assert.match(f.simeio.logos, /φρουρός/);
  });

  test('Telegram: «adraneia» ⇒ ένα μήνυμα ανά αιτία, όχι ξανά στο ίδιο, όχι «κανένα σημείο ζωής»', () => {
    const eidomena = new Map();
    const s = { lorida: 'Β', ora: new Date(T0).toISOString(), katastasi: 'adraneia', logos: 'άδεια σειρά', grammi: '' };
    assert.equal(minymataLoridon([{ L: 'Β', s }], eidomena, T0).length, 1);
    assert.equal(minymataLoridon([{ L: 'Β', s: { ...s, ora: new Date(T0 + 1).toISOString() } }], eidomena, T0 + 3 * 60 * 60_000).length, 0);
  });
});
