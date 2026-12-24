// ΕΙΚ-01 (#479): φτιάχνει το public/v3/eikonidia/sprite.js από τα SVG του Tabler Icons (outline, MIT) που βρίσκονται στον ίδιο φάκελο.
//   node scripts/eikonidia_sprite.mjs
// Το sprite.js είναι ΠΑΡΑΓΟΜΕΝΟ: ό,τι αλλάζει, αλλάζει στα .svg και ξανατρέχει η εντολή (το ελέγχει το τεστ v3_grammi_ergaleion).
// Μπαίνει μόνο το εσωτερικό κάθε εικονιδίου (τα <path>), χωρίς το αόρατο πλαίσιο του Tabler· το περίβλημα <svg> το βάζει η σελίδα.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FAKELOS = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'v3', 'eikonidia');

/** Το εσωτερικό ενός SVG του Tabler → μία γραμμή, χωρίς το κενό πλαίσιο `M0 0h24v24H0z`. */
export function esoterikoSvg(svg) {
  const m = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg);
  if (!m) throw new Error('Δεν είναι SVG.');
  return m[1].replace(/<path\s+stroke="none"\s+d="M0 0h24v24H0z"\s+fill="none"\s*\/>/, '').replace(/\s+/g, ' ').replace(/> </g, '><').trim();
}

export function ftiaxeSprite(fakelos = FAKELOS) {
  const onomata = readdirSync(fakelos).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)).sort();
  const version = readFileSync(join(fakelos, 'VERSION.txt'), 'utf8').trim();
  const grammes = onomata.map(n => `  ${JSON.stringify(n)}: ${JSON.stringify(esoterikoSvg(readFileSync(join(fakelos, `${n}.svg`), 'utf8')))},`);
  return `// ΠΑΡΑΓΟΜΕΝΟ από scripts/eikonidia_sprite.mjs — μην το αλλάζεις με το χέρι (άλλαξε τα .svg και ξανάτρεξε την εντολή).
// Tabler Icons ${version} (outline, MIT, © Paweł Kuna): βλ. LICENSE στον ίδιο φάκελο. Πλέγμα 24×24, stroke 2, στρογγυλές άκρες.
export const TABLER_EKDOSI = ${JSON.stringify(version)};
/** όνομα → εσωτερικό του <svg viewBox="0 0 24 24"> (τα path). */
export const EIKONIDIA = Object.freeze({
${grammes.join('\n')}
});
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(join(FAKELOS, 'sprite.js'), ftiaxeSprite(), 'utf8');
  console.log('✓ public/v3/eikonidia/sprite.js έτοιμο');
}
