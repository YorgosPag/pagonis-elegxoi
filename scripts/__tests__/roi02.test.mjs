// ΡΟΗ-02: αναμονή της απόφασης του Claude και συνέχεια της λωρίδας. Ψεύτικα δεδομένα GitHub, ψεύτικο ρολόι, ψεύτικο
// Telegram· καμία αληθινή κλήση. Ένα τεστ τρέχει την αναμονή σε ΞΕΧΩΡΙΣΤΗ διεργασία και ελέγχει ότι τερματίζει μόνη της.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ETIKETES } from '../egkriseis_koina.mjs';
import { anamene, apofasi, grammi, kanonikiLorida, kyrio, plirisRepo } from '../anamoni_apofasis.mjs';
import { MEGISTO, synexeia } from '../synexeia_loridas.mjs';

const SHA = 'a'.repeat(40), PALIO = 'b'.repeat(40);
const simansi = (ap, sha, pote = '2026-12-17T18:00:00Z', url = 'https://x/c1') =>
  ({ body: `<!-- elegxos-claude apofasi=${ap} sha=${sha} -->\nκείμενο`, html_url: url, created_at: pote, author_association: 'OWNER' });
const pr = ({ etiketa = false, state = 'open', merged = false, sha = SHA } = {}) =>
  ({ state, merged, head: { sha }, labels: etiketa ? [{ name: ETIKETES.elegxthike }] : [{ name: 'apo-claude' }] });

describe('apofasi', () => {
  test('ΔΕΚΤΟ μόνο με ετικέτα ΚΑΙ σήμανση για το τρέχον head', () => {
    assert.equal(grammi(apofasi(pr({ etiketa: true }), [simansi('dekto', SHA)])), `ΔΕΚΤΟ sha=${SHA}`);
    assert.equal(apofasi(pr({ etiketa: false }), [simansi('dekto', SHA)]).eidos, 'ANAMONI');   // χωρίς ετικέτα
    assert.equal(apofasi(pr({ etiketa: true }), []).eidos, 'ANAMONI');                         // χωρίς σήμανση
  });
  test('σήμανση παλιού SHA ⇒ ΑΝΑΜΟΝΗ (και για dekto και για allages)', () => {
    assert.equal(grammi(apofasi(pr({ etiketa: true }), [simansi('dekto', PALIO)])), 'ΑΝΑΜΟΝΗ');
    assert.equal(apofasi(pr(), [simansi('allages', PALIO)]).eidos, 'ANAMONI');
  });
  test('ΑΛΛΑΓΕΣ μόνο για το τρέχον head, με το url του σχολίου', () => {
    assert.equal(grammi(apofasi(pr(), [simansi('allages', SHA, undefined, 'https://github.com/x/pull/1#c9')])),
      `ΑΛΛΑΓΕΣ sha=${SHA} σχόλιο=https://github.com/x/pull/1#c9`);
  });
  test('μετρά η πιο πρόσφατη σήμανση, όποια σειρά κι αν έχουν τα σχόλια', () => {
    const s = [simansi('dekto', SHA, '2026-12-17T19:00:00Z'), simansi('allages', SHA, '2026-12-17T18:00:00Z')];
    assert.equal(apofasi(pr({ etiketa: true }), s).eidos, 'DEKTO');
    assert.equal(apofasi(pr({ etiketa: true }), s.map((x, i) => ({ ...x, created_at: i ? '2026-12-17T20:00:00Z' : x.created_at }))).eidos, 'ALLAGES');
  });
  test('σήμανση από μη μέλος ή όχι στην πρώτη γραμμή αγνοείται', () => {
    assert.equal(apofasi(pr(), [{ ...simansi('allages', SHA), author_association: 'NONE' }]).eidos, 'ANAMONI');
    assert.equal(apofasi(pr(), [{ ...simansi('allages', SHA), body: `πρώτα κείμενο\n${simansi('allages', SHA).body}` }]).eidos, 'ANAMONI');
  });
  test('MERGED / ΚΛΕΙΣΤΟ πριν από κάθε σήμανση', () => {
    assert.equal(grammi(apofasi(pr({ state: 'closed', merged: true }), [simansi('allages', SHA)])), `MERGED sha=${SHA}`);
    assert.equal(grammi(apofasi(pr({ state: 'closed' }), [simansi('dekto', SHA)])), 'ΚΛΕΙΣΤΟ');
  });
  test('μόνο τα repositories του bot, λωρίδα Α/Β (και λατινικά)', () => {
    assert.equal(plirisRepo('pagonis-bim'), 'YorgosPag/pagonis-bim');
    assert.equal(plirisRepo('YorgosPag/pagonis-elegxoi'), 'YorgosPag/pagonis-elegxoi');
    assert.equal(plirisRepo('xenos/pagonis-bim'), null);
    assert.equal(kanonikiLorida('A'), 'Α');
    assert.equal(kanonikiLorida('β'), 'Β');
    assert.equal(kanonikiLorida('Γ'), null);
  });
});

/** Ψεύτικο ρολόι: το kimisou προχωρά τον χρόνο αμέσως. */
const roloi = (arxi = 0) => { let t = arxi; return { tora: () => t, kimisou: async ms => { t += ms; }, pige: ms => { t += ms; } }; };
const mnimi = (arxiki = null) => { let s = arxiki; return { diavase: () => s, grapse: x => { s = { ...x }; }, svise: () => { s = null; }, get: () => s }; };

describe('anamene / kyrio', () => {
  test('ρωτά κάθε 60″ και σταματά στα 9′ χωρίς απόφαση', async () => {
    const r = roloi(); let kliseis = 0;
    const a = await anamene({ diavase: () => { kliseis++; return { eidos: 'ANAMONI', sha: SHA }; }, ...r });
    assert.equal(a.eidos, 'ANAMONI');
    assert.equal(kliseis, 10);             // 0′, 1′, … 9′· ο 11ος γύρος δεν χωρά στα 9′
    assert.ok(r.tora() <= 9 * 60_000);
  });
  test('σταματά αμέσως μόλις υπάρξει απόφαση· σφάλμα ανάγνωσης = ξαναδοκιμάζει', async () => {
    const r = roloi(); let i = 0;
    const a = await anamene({ diavase: () => { i++; if (i === 1) throw new Error('δίκτυο'); return i === 3 ? { eidos: 'DEKTO', sha: SHA } : { eidos: 'ANAMONI', sha: SHA }; }, ...r });
    assert.equal(a.eidos, 'DEKTO');
    assert.equal(r.tora(), 2 * 60_000);
  });
  test('συνολικό όριο 60′ ανάμεσα στις κλήσεις ⇒ ΕΝΑ μήνυμα Telegram και κωδικός 2', async () => {
    const r = roloi(), m = mnimi(), minimata = [];
    const d = { repo: 'YorgosPag/pagonis-bim', n: 50, lorida: 'Α', diavase: () => ({ eidos: 'ANAMONI', sha: SHA }), mnimi: m,
      steile: async t => { minimata.push(t); }, ...r };
    const apot = [];
    for (let k = 0; k < 8; k++) apot.push(await kyrio(d));
    assert.deepEqual(apot.slice(0, 6).map(x => x.grammi), Array(6).fill('ΑΝΑΜΟΝΗ'));   // 6 × 9′ = 54′
    assert.equal(apot[6].grammi, 'ΑΝΑΜΟΝΗ ΟΡΙΟ-60′ telegram=στάλθηκε');
    assert.equal(apot[6].kodikos, 2);
    assert.ok(r.tora() <= 60 * 60_000 + 60_000, `έληξε στα ${r.tora() / 60_000}′`);
    assert.equal(apot[7].grammi, 'ΑΝΑΜΟΝΗ ΟΡΙΟ-60′ telegram=ήδη');                     // δεύτερη κλήση: κανένα νέο μήνυμα
    assert.equal(minimata.length, 1);
    assert.match(minimata[0], /Λωρίδα Α: περιμένω έλεγχο Claude στο PR #50 \(pagonis-bim\) πάνω από 60′/);
  });
  test('Telegram που απέτυχε ⇒ ξαναστέλνεται στην επόμενη κλήση', async () => {
    const r = roloi(), m = mnimi({ sha: SHA, arxi: -61 * 60_000, eidopoiithike: false }); let fores = 0;
    const d = { repo: 'YorgosPag/pagonis-elegxoi', n: 3, diavase: () => ({ eidos: 'ANAMONI', sha: SHA }), mnimi: m,
      steile: async () => { fores++; if (fores === 1) throw new Error('χωρίς δίκτυο'); }, ...r };
    assert.equal((await kyrio(d)).grammi, 'ΑΝΑΜΟΝΗ ΟΡΙΟ-60′ telegram=απέτυχε');
    assert.equal((await kyrio(d)).grammi, 'ΑΝΑΜΟΝΗ ΟΡΙΟ-60′ telegram=στάλθηκε');
  });
  test('νέο commit (άλλο sha) ⇒ νέα μέτρηση· απόφαση ⇒ η μνήμη σβήνει', async () => {
    const r = roloi(), m = mnimi({ sha: PALIO, arxi: -59 * 60_000, eidopoiithike: true });
    const d = { repo: 'YorgosPag/pagonis-elegxoi', n: 3, diavase: () => ({ eidos: 'ANAMONI', sha: SHA }), mnimi: m, steile: async () => {}, ...r };
    assert.equal((await kyrio(d)).grammi, 'ΑΝΑΜΟΝΗ');
    assert.deepEqual(m.get(), { sha: SHA, arxi: 0, eidopoiithike: false });
    d.diavase = () => ({ eidos: 'MERGED', sha: SHA });
    assert.equal((await kyrio(d)).grammi, `MERGED sha=${SHA}`);
    assert.equal(m.get(), null);
  });
  test('όριο χρόνου ⇒ η διεργασία τερματίζει μόνη της, χωρίς ανοιχτό χρονόμετρο', () => {
    const url = pathToFileURL(join(import.meta.dirname, '..', 'anamoni_apofasis.mjs')).href;
    const kodikas = `import { anamene, grammi } from '${url}';
      const a = await anamene({ diavase: () => ({ eidos: 'ANAMONI', sha: null }), kathe: 30, orio: 200 });
      console.log(grammi(a));`;
    const arxi = Date.now();
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', kodikas], { encoding: 'utf8', timeout: 10_000 });
    assert.equal(r.error, undefined, 'η διεργασία δεν τερμάτισε μόνη της');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), 'ΑΝΑΜΟΝΗ');
    assert.ok(Date.now() - arxi < 5_000);
  });
});

describe('synexeia_loridas', () => {
  const F = 'C:/_CLAUDE';
  const SEIRA = [
    '# ΣΕΙΡΑ', 'Προδιαγραφές: `C:/_CLAUDE/ΠΡΟΣ.md` (η ενότητα).', '',
    '## ΛΩΡΙΔΑ Α (bim)', '| # | Κωδικός | Τι | Προδιαγραφή | Κατάσταση |', '|---|---|---|---|---|',
    '| 1 | Χ-01 | παλιό | «ΕΝΟΤΗΤΑ Χ» | ΕΓΙΝΕ |', '| 2 | Χ-02 | ΔΟΥΛΕΙΑ-Α | «ΕΝΟΤΗΤΑ Α» | ΕΓΚΡΙΘΗΚΕ |', '',
    '## ΛΩΡΙΔΑ Β (elegxoi)', '| # | Κωδικός | Τι | Προδιαγραφή | Κατάσταση |', '|---|---|---|---|---|',
    '| 1 | Υ-01 | ΔΟΥΛΕΙΑ-Β | μητρώο | ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ |',
  ].join('\n');
  const PROS = ['# Π', '## ΕΝΟΤΗΤΑ Α — λεπτομέρειες', ...Array.from({ length: 100 }, (_, i) => `γραμμή-${i}`), '## ΑΛΛΗ', 'ξένο'].join('\n');
  const arxeia = {
    [join(F, 'ΣΕΙΡΑ_ΛΩΡΙΔΩΝ.md')]: SEIRA, 'C:/_CLAUDE/ΠΡΟΣ.md': PROS,
    [join(F, 'ΑΠΟ_VSCODE', 'ΣΥΝΕΧΕΙΑ_ΛΩΡΙΔΑ_Α.md')]: 'συνέχεια-Α: PR #9',
    [join(F, 'ΑΠΟ_VSCODE', 'ΣΥΝΕΧΕΙΑ_ΛΩΡΙΔΑ_Β.md')]: 'συνέχεια-Β: PR #31',
  };
  const diavase = f => arxeia[f] ?? null;

  test('δείχνει μόνο τη δική της λωρίδα και ≤ 60 γραμμές', () => {
    const a = synexeia({ fakelosClaude: F, lorida: 'A', diavase });
    const k = a.join('\n');
    assert.ok(a.length <= MEGISTO, `${a.length} γραμμές`);
    assert.match(k, /συνέχεια-Α/);
    assert.match(k, /ΔΟΥΛΕΙΑ-Α/);
    assert.match(k, /ΕΝΟΤΗΤΑ Α — λεπτομέρειες/);
    assert.match(k, /συνέχεια: γραμμή/);
    for (const xeno of ['συνέχεια-Β', 'ΔΟΥΛΕΙΑ-Β', 'παλιό', 'ξένο']) assert.ok(!k.includes(xeno), `φάνηκε «${xeno}»`);
  });
  test('η Β βλέπει τη δική της, και «ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ» ⇒ ερώτηση ΕΡΩΤ-01 και άλλη εφικτή δουλειά', () => {
    const k = synexeia({ fakelosClaude: F, lorida: 'Β', diavase }).join('\n');
    assert.match(k, /συνέχεια-Β/);
    assert.match(k, /ΔΟΥΛΕΙΑ-Β/);
    assert.match(k, /ρώτα με ΕΡΩΤ-01/);
    assert.ok(!k.includes('ΔΟΥΛΕΙΑ-Α'));
  });
  test('αρχείο που λείπει ⇒ «δεν βρέθηκε … — ρώτα»', () => {
    const k = synexeia({ fakelosClaude: F, lorida: 'Α', diavase: f => (f.includes('ΣΥΝΕΧΕΙΑ') ? null : diavase(f)) }).join('\n');
    assert.match(k, /δεν βρέθηκε .*ΣΥΝΕΧΕΙΑ_ΛΩΡΙΔΑ_Α\.md — ρώτα/);
    assert.match(k, /ΔΟΥΛΕΙΑ-Α/);
    assert.match(synexeia({ fakelosClaude: F, lorida: 'Α', diavase: () => null }).join('\n'), /δεν βρέθηκε .*ΣΕΙΡΑ_ΛΩΡΙΔΩΝ\.md — ρώτα/);
  });
  test('όλα «ΕΓΙΝΕ» στη δική της ⇒ δεν δανείζεται γραμμή από την άλλη λωρίδα', () => {
    const k = synexeia({ fakelosClaude: F, lorida: 'Α', diavase: f => (f.endsWith('ΣΕΙΡΑ_ΛΩΡΙΔΩΝ.md') ? SEIRA.replace('| ΕΓΚΡΙΘΗΚΕ |', '| ΕΓΙΝΕ |') : diavase(f)) }).join('\n');
    assert.match(k, /καμία γραμμή που να μην είναι «ΕΓΙΝΕ»/);
    assert.ok(!k.includes('ΔΟΥΛΕΙΑ-Β'));
  });
  test('μακρύ αρχείο συνέχειας κόβεται, το σύνολο μένει ≤ 60', () => {
    const makry = Array.from({ length: 200 }, (_, i) => `σ-${i}`).join('\n');
    const a = synexeia({ fakelosClaude: F, lorida: 'Α', diavase: f => (f.includes('ΣΥΝΕΧΕΙΑ') ? makry : diavase(f)) });
    assert.ok(a.length <= MEGISTO);
    assert.ok(!a.includes('σ-30'));
  });
});

describe('.claude/settings.json', () => {
  const s = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', '.claude', 'settings.json'), 'utf8'));
  test('σύμπτυξη στα 200K, Sonnet και hook SessionStart → synexeia_loridas.mjs', () => {
    assert.equal(s.autoCompactWindow, 200000);   // #105: με 100K οι συνεδρίες (app/cloud) κολλούσαν σε «Autocompact is thrashing»
    assert.equal(s.model, 'sonnet');
    const [omada] = s.hooks.SessionStart;
    assert.deepEqual(omada.matcher.split('|').sort(), ['clear', 'compact', 'resume', 'startup']);
    assert.match(omada.hooks[0].command, /scripts\/synexeia_loridas\.mjs" B$/);
  });
});
