// #116: η σελίδα μελέτης (public/meleti.html, από το scripts/meleti.mjs) φορτώνει το κοινό koino.css,
// πριν από κάθε <style> της σελίδας, όπως η σελίδα ελέγχων. Το koino.css δεν έχει κανόνες για στοιχεία χωρίς κλάση .k-*.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ana = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const gennitria = ana('scripts/meleti.mjs');
const arxi = gennitria.match(/const ARXI = `([\s\S]*?)`;/)[1];

test('η αρχή της σελίδας μελέτης φορτώνει το koino.css μία φορά, πριν από το <style> και τον φορτωτή', () => {
  const link = '<link rel="stylesheet" href="koino.css">';
  assert.equal(arxi.split(link).length - 1, 1);
  const thesi = arxi.indexOf(link);
  assert.ok(thesi < arxi.indexOf('<style>'), 'πριν από το <style>');
  assert.ok(thesi < arxi.indexOf('fortotis.css'), 'πριν από το fortotis.css');
  assert.ok(thesi < arxi.indexOf('<script'), 'πριν από κάθε script');
});

test('το koino.css δεν αγγίζει στοιχεία χωρίς κλάση .k-* (η κάτοψη μελέτης δεν αλλάζει όψη)', () => {
  const css = ana('public/koino.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const epiloges = [];
  const re = /(@[^{]*|[^{}@]+)\{/g;
  for (let m; (m = re.exec(css));) epiloges.push(...m[1].split(',').map((x) => x.trim()).filter(Boolean));
  const xenes = epiloges.filter((e) => !e.startsWith('@') && !/^:root\b/.test(e) && !/^(\[[^\]]+\]\s*)?\.k-/.test(e) && !/^(from|to|\d+%)$/.test(e));
  assert.deepEqual(xenes, []);
});
