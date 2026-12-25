// ADR-0016 (ΟΥΡΑ-01 / ΟΥΡΑ-02): οι κανόνες υπάρχουν στα δύο έγγραφα που διαβάζουν οι πράκτορες, δείχνουν το ADR, και το όριο
// ανοιχτών PR που γράφουν τα έγγραφα είναι αυτό που εφαρμόζει το εργαλείο (MEGISTA_ANOIXTA_PR). Μόνο ανάγνωση αρχείων.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MEGISTA_ANOIXTA_PR } from '../lorides.mjs';

const diavase = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const ADR = '0016-kanena-eisitirio-stin-oura.md';

/** Κάθε αριθμός που ένα έγγραφο δίνει ως όριο: «Όριο 3 ανοιχτά PR», «όριο των 3 ανοιχτών PR», «έως 3 ανοιχτά PR». */
export const oriaPR = md => [...md.matchAll(/(?:όριο|έως|μέχρι)(?:\s+των|\s+WIP)?[\s:*]+(\d+)[\s*]+(?:δικά\s+\S+\s+)?ανοιχτ(?:ά|ών)[\s*]+PR/giu)].map(m => Number(m[1]));

/** Τα λάθη των εγγράφων ως λίστα κειμένων (κενή = σωστά). */
export function elegxosOuras({ agents, lorides, adr }, orio) {
  const lathi = [];
  if (!/ΟΥΡΑ-01/.test(agents) || !/Kanban pull/.test(agents)) lathi.push('AGENTS.md: λείπει η σύντομη αναφορά στο ΟΥΡΑ-01/02');
  if (!/docs\/lorides\.md/.test(agents)) lathi.push('AGENTS.md: δεν δείχνει το docs/lorides.md');
  const enotita = /^## Καμία ουρά[\s\S]*?(?=^## |$(?![\s\S]))/m.exec(lorides)?.[0] ?? '';
  for (const k of ['ΟΥΡΑ-01', 'ΟΥΡΑ-02', 'ΟΥΡΑ-03']) if (!enotita.includes(`**${k} `) && !enotita.includes(`(${k}`)) lathi.push(`docs/lorides.md: η ενότητα «Καμία ουρά» δεν έχει το ${k}`);
  if (!enotita.includes(`](adr/${ADR})`)) lathi.push('docs/lorides.md: η ενότητα «Καμία ουρά» δεν δείχνει το ADR-0016');
  for (const [onoma, md] of Object.entries({ 'AGENTS.md': agents, 'docs/lorides.md': lorides, 'ADR-0016': adr })) {
    const oria = oriaPR(md);
    if (!oria.length) lathi.push(`${onoma}: δεν γράφει όριο ανοιχτών PR`);
    for (const n of oria) if (n !== orio) lathi.push(`${onoma}: όριο ${n} ανοιχτά PR, το εργαλείο εφαρμόζει ${orio}`);
  }
  return lathi;
}

const PRAGMATIKA = { agents: diavase('AGENTS.md'), lorides: diavase('docs/lorides.md'), adr: diavase(`docs/adr/${ADR}`) };

test('ΟΥΡΑ-01/02: ο κανόνας υπάρχει στα έγγραφα, με το όριο που εφαρμόζει το lorides.mjs', () => {
  assert.deepEqual(elegxosOuras(PRAGMATIKA, MEGISTA_ANOIXTA_PR), []);
});

test('πιάνει: άλλο όριο στο εργαλείο, σβησμένο κανόνα, σβησμένη ενότητα', () => {
  assert.ok(elegxosOuras(PRAGMATIKA, MEGISTA_ANOIXTA_PR + 1).length >= 3, 'και τα τρία έγγραφα διαφωνούν');
  assert.match(elegxosOuras({ ...PRAGMATIKA, agents: PRAGMATIKA.agents.replaceAll('ΟΥΡΑ-01', '') }, MEGISTA_ANOIXTA_PR).join('\n'), /AGENTS\.md: λείπει/);
  assert.equal(elegxosOuras({ ...PRAGMATIKA, lorides: PRAGMATIKA.lorides.replace('## Καμία ουρά', '## Άλλο') }, MEGISTA_ANOIXTA_PR).length, 4);
});

test('oriaPR: οι διατυπώσεις των εγγράφων', () => {
  assert.deepEqual(oriaPR('Όριο 3 ανοιχτά PR. Στο όριο των 3 ανοιχτών PR… έως **2** ανοιχτά PR· άνοιξε 4ο PR'), [3, 3, 2]);
});
