// Κάθε «πατημένο» ντύσιμο που ορίζεται μέσα σε module του public/v3 ξεχωρίζει από το γύρω φόντο του, στο ανοιχτό και στο
// σκοτεινό θέμα (WCAG 2.2, 1.4.11). Ο λόγος υπολογίζεται από τις τιμές των tokens του koino.css, όχι από τα ονόματά τους.
// Το κουμπί ξεχωρίζει όταν περνά το όριο το περίγραμμα ή το γέμισμά του: το --sky φαίνεται στο σκούρο χαρτί, το --sea στο λευκό.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ENDYMA_KOUMPIOU } from '../../public/v3/klimaka_3d.js';
import { FONTO_KAMVA, FONTO_KAMVA_SKOTEINO } from '../../public/v3/fonto_kamva.js';
import { ORIO_GRAFIKON, antithesi, token } from '../../public/v3/sxediasi.js';

const V3 = new URL('../../public/v3/', import.meta.url);
const pigi = f => readFileSync(new URL(f, V3), 'utf8');
const THEMATA = ['anoixto', 'skoteino'];

const TOKENS = {};
for (const [, mplok] of readFileSync(new URL('../koino.css', V3), 'utf8').matchAll(/:root\{([\s\S]*?)\}/g)) {
  for (const [, onoma, timi] of mplok.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) TOKENS[onoma] = timi.trim();
}
/** var(--…) ή hex → hex του θέματος. */
function lyse(timi, thema) {
  let x = timi;
  for (let n = 0; n < 5 && /^var\(/.test(x ?? ''); n++) x = TOKENS[x.slice(4, -1).trim()];
  const ld = x?.match(/^light-dark\(\s*(#[0-9a-f]+)\s*,\s*(#[0-9a-f]+)\s*\)$/i);
  if (ld) x = ld[thema === 'anoixto' ? 1 : 2];
  assert.match(x ?? '', /^#[0-9a-f]{6}$/i, `${timi} (${thema}): ${x}`);
  return x;
}
/** Ο καλύτερος λόγος (περίγραμμα ή γέμισμα) του πατημένου προς το γύρω φόντο. */
const logos = ({ background, borderColor }, gyro, thema) =>
  Math.max(...[background, borderColor].filter(Boolean).map(x => antithesi(lyse(x, thema), lyse(gyro, thema))));

/** Η δήλωση `idiotita` μέσα στον κανόνα CSS του `epilogeas`. */
function apoCss(css, epilogeas, idiotita) {
  const i = css.indexOf(`${epilogeas}{`);
  assert.ok(i >= 0, `λείπει ο κανόνας ${epilogeas}`);
  const soma = css.slice(i + epilogeas.length + 1, css.indexOf('}', i));
  return soma.split(';').map(d => d.split(':')).find(([k]) => k.trim() === idiotita)?.[1].trim();
}

const APOM = pigi('parathyro_apomonosis.js'), FOS_AERAS = pigi('fos_aeras_3d.js');
const ENERGO = { background: token('color', 'energo') };
const NTYSIMATA = [
  { onoma: 'κλίμακα 3D, στο χαρτί', patimeno: ENDYMA_KOUMPIOU.patimeno, gyro: () => 'var(--paper)' },
  { onoma: 'κλίμακα 3D, στο φόντο του 3D', patimeno: ENDYMA_KOUMPIOU.patimeno, gyro: t => (t === 'anoixto' ? FONTO_KAMVA : FONTO_KAMVA_SKOTEINO) },
  { onoma: 'κοινό κουμπί γραμμής εργαλείων', patimeno: ENERGO, gyro: () => token('color', 'grammi-fonto') },
  { onoma: 'παράθυρο απομόνωσης', patimeno: { background: apoCss(APOM, '.v3-apom-kef button[aria-pressed=true]', 'background') },
    gyro: () => apoCss(APOM, '.v3-apom-kef', 'background') },
  { onoma: 'κατάσταση χώρων, φωτισμός και αερισμός', patimeno: { borderColor: apoCss(FOS_AERAS, '.fa-3d button.fa-g[aria-pressed="true"]', 'border-color') },
    gyro: () => apoCss(FOS_AERAS, '.fa-3d', 'background') },
];

test('το πατημένο ξεχωρίζει από το γύρω φόντο και στα δύο θέματα (WCAG 1.4.11)', () => {
  for (const { onoma, patimeno, gyro } of NTYSIMATA) for (const thema of THEMATA) {
    const l = logos(patimeno, gyro(thema), thema);
    assert.ok(l >= ORIO_GRAFIKON, `${onoma}, ${thema}: ${l.toFixed(2)} < ${ORIO_GRAFIKON}`);
  }
});

test('κλίμακα 3D: στο σκοτεινό θέμα το όριο το περνά το ίδιο το περίγραμμα', () => {
  const l = antithesi(lyse(ENDYMA_KOUMPIOU.patimeno.borderColor, 'skoteino'), lyse('var(--paper)', 'skoteino'));
  assert.ok(l >= ORIO_GRAFIKON, `${l.toFixed(2)} < ${ORIO_GRAFIKON}`);
});

test('ο έλεγχος πιάνει το λάθος: περίγραμμα --sea πάνω σε γέμισμα --sea χάνεται στο σκοτεινό', () => {
  const lathos = { ...ENDYMA_KOUMPIOU.patimeno, borderColor: 'var(--sea)' };
  assert.ok(logos(lathos, 'var(--paper)', 'skoteino') < ORIO_GRAFIKON);
});

test('η γραμμή επιλογής ντύνει το πατημένο με τα tokens του κοινού κουμπιού', () => {
  const s = pigi('grammi_epilogis.js');
  assert.match(s, /ENERGO = token\('color', 'energo'\)/);
  assert.match(s, /style\.background = nai \? ENERGO : 'transparent'/);
  assert.match(s, /background: token\('color', 'grammi-fonto'\)/);
});

test('κανένα module με δικό του χρώμα στο [aria-pressed=true] έξω από τη λίστα του ελέγχου', () => {
  const kanonas = /\[aria-pressed=["']?true["']?\]\{(.*)/g;
  const vrethikan = readdirSync(V3).filter(f => f.endsWith('.js'))
    .filter(f => [...pigi(f).matchAll(kanonas)].some(([, soma]) => /(^|;)(background|border|outline|box-shadow)/.test(soma)));
  assert.deepEqual(vrethikan.sort(), ['fos_aeras_3d.js', 'parathyro_apomonosis.js', 'sxediasi.js']);
});
