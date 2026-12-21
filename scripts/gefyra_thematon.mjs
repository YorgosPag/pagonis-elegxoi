// ΘΕΜ-01 βήμα 4 (#61, #182): γέφυρα θεμάτων 3D → GitHub issue + μήνυμα Telegram, στον υπολογιστή του γραφείου.
// Κάθε νέο θέμα της βάσης (themata/<έργο>/<guid>) γίνεται ΕΝΑ issue με ετικέτα thema-3d και ΕΝΑ μήνυμα στον Γιώργο.
// Όταν το θέμα γίνει «Κλειστό» στη σελίδα, το issue παίρνει σχόλιο και κλείνει. Στη βάση δεν γράφει ΠΟΤΕ τίποτα.
// Χωρίς Cloud Functions / Storage / Blaze (πλάνο Spark): το τρέχει το bot των εγκρίσεων (egkriseis_telegram.mjs).
// Οικονομία λήψεων (Spark: 10 GB/μήνα): σε κάθε γύρο ΜΟΝΟ λίστα κλειδιών (database:get --shallow)· για κάθε ΝΕΟ θέμα
// μόνο τα μικρά πεδία json, katastasi, ypefthynos. Το stigmiotypo (εικόνα έως 300 KB) δεν ζητείται ποτέ.
// Ένα issue ανά guid (idempotent): το σώμα έχει κρυφή σήμανση <!-- thema-3d guid=… -->· πριν από κάθε δημιουργία το bot
// διαβάζει τα issues της ετικέτας και, αν βρει τη σήμανση, κρατά το υπάρχον (π.χ. μετά από διακοπή ανάμεσα στα βήματα).
// Εδώ οι καθαρές συναρτήσεις και ο γύρος με δοσμένους πελάτες· οι πραγματικοί (firebase, gh) στο τέλος του αρχείου.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ERGO_ID } from '../public/arxeia.js';
import { GUID_RE } from '../public/v3/themata.js';
import { themaApoEggrafi } from '../public/v3/themata_vasi.js';
import { REPO } from './egkriseis_koina.mjs';
import { RIZA, firebase, mePrososrino } from './koina.mjs';

export const ETIKETA = 'thema-3d';
export const SELIDA = 'https://pagonis-elegxoi.web.app/';
export const KLEISTO = 'Κλειστό';
/** Κάθε πότε κοιτά για νέα θέματα (ο βρόχος του bot γυρίζει κάθε ≤ 50''). */
export const KATHE_THEMATA_MS = 60_000;
/** Κάθε πότε κοιτά αν έκλεισαν θέματα (μία μικρή ανάγνωση ανά ανοιχτό θέμα). */
export const KATHE_KLEISIMO_MS = 5 * 60_000;
/** Μετά από σφάλμα (π.χ. χωρίς δίκτυο) ξαναδοκιμάζει σε τόσο. */
export const ANAMONI_SFALMATOS_MS = 10 * 60_000;
/** Το πολύ τόσα νέα θέματα ανά γύρο: τα υπόλοιπα στον επόμενο (όχι χείμαρρος μηνυμάτων). */
export const ORIO_GYROU = 5;
/** Τα μόνα πεδία που διαβάζει για ένα θέμα. ΠΟΤΕ stigmiotypo. */
export const PEDIA = Object.freeze(['json', 'katastasi', 'ypefthynos']);
export const ARXEIO_MNIMIS = join(RIZA, '.katastasi', 'gefyra_thematon.json');
const ORIO_GH_MS = 60_000;
const ORIO_FIREBASE_MS = 60_000;

export const simansi = guid => `<!-- thema-3d guid=${guid} -->`;
export const SIMANSI = /<!--\s*thema-3d\s+guid=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\s*-->/;

export const syndesmos = (ergo, guid) => `${SELIDA}?ergo=${encodeURIComponent(ergo)}#thema=${guid}`;

const EMAIL = /[^\s@<>()[\]"',;:]+@[^\s@<>()[\]"',;:]+\.[^\s@<>()[\]"',;:]+/g;
/** Κανένα email σε issue ή μήνυμα (το repository είναι δημόσιο). */
export const xorisEmail = s => String(s ?? '').replace(EMAIL, '(email κρυμμένο)');

/** Κείμενο χρήστη για το GitHub: χωρίς email, χωρίς HTML (ούτε ψεύτικη σήμανση), χωρίς @αναφορές που ειδοποιούν. */
export const katharoGh = s => xorisEmail(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('@', '＠');

/** Ο συντάκτης: μόνο το όνομα που φαίνεται· αν η σελίδα έγραψε email (χρήστης χωρίς όνομα), ουδέτερη λέξη. */
export const onomaSyntakti = s => {
  const x = String(s ?? '').trim();
  return !x || x.includes('@') ? 'μέλος της ομάδας' : x;
};

const kopse = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Τίτλος του issue (όριο GitHub 256). */
export const titlosIssue = t => kopse(`Θέμα 3D: ${xorisEmail(t.thema.titlos).replaceAll('@', '＠')}`, 250);

/** Το σώμα του issue. t = θέμα 3D (themaApoEggrafi). */
export function somaIssue({ ergo, guid, t }) {
  const th = t.thema, st = th.stoixeia || [], ORIO = 50;
  const entoli = th.perigrafi ? th.perigrafi.split('\n').map(g => `> ${katharoGh(g)}`).join('\n') : '_(χωρίς κείμενο εντολής)_';
  return [
    simansi(guid),
    `**${katharoGh(th.titlos)}**`,
    '',
    '**Εντολή διόρθωσης**',
    entoli,
    '',
    '| | |',
    '|---|---|',
    `| Σοβαρότητα | ${katharoGh(th.sovarotita)} |`,
    `| Κατάσταση | ${katharoGh(th.katastasi)} |`,
    `| Υπεύθυνος | ${katharoGh(th.ypefthynos)} |`,
    `| Συντάκτης | ${katharoGh(onomaSyntakti(th.syggrafeas))} |`,
    `| Ημερομηνία | ${katharoGh(th.dimiourgia)} |`,
    `| Έργο | ${katharoGh(ergo)} |`,
    ...(t.akinito ? [`| Ακίνητο | ${katharoGh(t.akinito)} |`] : []),
    `| Guid | \`${guid}\` |`,
    '',
    `**Στοιχεία (GlobalId)**: ${st.length}`,
    ...st.slice(0, ORIO).map(g => `- \`${g}\``),
    ...(st.length > ORIO ? [`- … και άλλα ${st.length - ORIO}`] : []),
    '',
    `**Άνοιγμα στη σελίδα**: ${syndesmos(ergo, guid)}`,
    '',
    '_Δημιουργήθηκε αυτόματα από τη γέφυρα θεμάτων (ΘΕΜ-01)._',
  ].join('\n');
}

/** Σύντομο μήνυμα Telegram (απλό κείμενο). */
export function keimenoTelegram({ ergo, guid, t, issue }) {
  const th = t.thema;
  const entoli = th.perigrafi ? `\n${kopse(xorisEmail(th.perigrafi), 300)}` : '';
  return `🧩 Νέο θέμα 3D: ${kopse(xorisEmail(th.titlos), 150)}${entoli}\n`
    + `${th.sovarotita} · ${th.ypefthynos} · ${onomaSyntakti(th.syggrafeas)} · ${(th.stoixeia || []).length} στοιχεία\n`
    + `${issue?.url || `GitHub #${issue?.n}`}\n${syndesmos(ergo, guid)}`;
}

export const keimenoKleisimatos = () => 'Το θέμα έγινε «Κλειστό» στη σελίδα· το issue κλείνει αυτόματα.';

/** Από τα σώματα των issues της ετικέτας: guid → αριθμός issue (ο μικρότερος, αν κάποτε βρεθούν δύο). */
export function issuesAnaGuid(issues) {
  const m = new Map();
  for (const i of issues || []) {
    const g = SIMANSI.exec(String(i?.body || ''))?.[1];
    if (g && Number.isInteger(i.number) && !(m.get(g)?.n < i.number)) m.set(g, { n: i.number, url: i.url || null });
  }
  return m;
}

/** Μνήμη της γέφυρας: { themata: { "<έργο>/<guid>": { n, url, telegram, kleisto, akyro } }, kleisimo }. */
function mnimi(diavase, grapse) {
  return {
    ola: () => diavase(),
    pare: k => diavase().themata[k] || null,
    vale(k, e) { const x = diavase(); x.themata[k] = { ...(x.themata[k] || {}), ...e }; grapse(x); },
    kleisimo: () => Number(diavase().kleisimo) || 0,
    valeKleisimo(t) { const x = diavase(); x.kleisimo = t; grapse(x); },
  };
}
const kenh = () => ({ themata: {}, kleisimo: 0 });
const kanonikh = x => (x && typeof x === 'object' && x.themata && typeof x.themata === 'object' ? x : kenh());

/** Αρχείο στο .katastasi/ (εκτός git), γράψιμο μέσω προσωρινού + rename. Αρχείο που δεν διαβάζεται = σφάλμα. */
export function mnimiSeArxeio(arxeio = ARXEIO_MNIMIS) {
  return mnimi(
    () => {
      let k;
      try { k = readFileSync(arxeio, 'utf8'); } catch (e) {
        if (e.code === 'ENOENT') return kenh();
        throw new Error(`η μνήμη της γέφυρας δεν διαβάζεται (${e.code || e.message})`);
      }
      try { return kanonikh(JSON.parse(k)); } catch { return kenh(); }
    },
    x => { mkdirSync(dirname(arxeio), { recursive: true }); writeFileSync(`${arxeio}.tmp`, JSON.stringify(x)); renameSync(`${arxeio}.tmp`, arxeio); },
  );
}

export function mnimiStiMnimi() {
  let x = kenh();
  return mnimi(() => structuredClone(x), n => { x = structuredClone(n); });
}

/**
 * Ένας γύρος της γέφυρας.
 * d = { vasi: { lista(ergo) → guid[], pedio(ergo, guid, onoma) → τιμή },
 *       gh: { issues() → [{number, url, body}], dimiourgise({titlos, soma}) → {n, url}, kleise(n, sxolio) },
 *       steile(text), mnimi, erga: string[], log, tora: () => ms }
 * Επιστρέφει { nea, kleistikan } (πόσα issues άνοιξαν / έκλεισαν).
 */
export async function gyrosGefyras(d) {
  const tora = (d.tora || Date.now)();
  const log = d.log || (() => {});
  let nea = 0, kleistikan = 0, issues = null;
  for (const ergo of d.erga.filter(e => ERGO_ID.test(e))) {
    const guids = (await d.vasi.lista(ergo)).filter(g => GUID_RE.test(g)).sort();
    const ekremi = guids.filter(g => { const e = d.mnimi.pare(`${ergo}/${g}`); return !e || (!e.akyro && !e.telegram); });
    for (const guid of ekremi.slice(0, ORIO_GYROU)) {
      const k = `${ergo}/${guid}`;
      const pedia = {};
      for (const p of PEDIA) pedia[p] = await d.vasi.pedio(ergo, guid, p);
      const t = themaApoEggrafi(guid, pedia);
      if (!t) { log(`✗ θέμα ${k}: δεν διαβάζεται, το προσπερνώ`); d.mnimi.vale(k, { akyro: true }); continue; }
      let e = d.mnimi.pare(k) || {};
      if (!e.n) {
        issues ??= issuesAnaGuid(await d.gh.issues());
        const idi = issues.get(guid);
        const issue = idi || await d.gh.dimiourgise({ titlos: titlosIssue(t), soma: somaIssue({ ergo, guid, t }) });
        issues.set(guid, issue);
        d.mnimi.vale(k, { n: issue.n, url: issue.url || null });
        if (!idi) nea++;
        log(`θέμα ${k} → issue #${issue.n}${idi ? ' (υπήρχε ήδη)' : ''}`);
        e = d.mnimi.pare(k);
      }
      await d.steile(keimenoTelegram({ ergo, guid, t, issue: { n: e.n, url: e.url } }));
      d.mnimi.vale(k, { telegram: true });
    }
  }
  if (tora - d.mnimi.kleisimo() >= KATHE_KLEISIMO_MS) {
    for (const [k, e] of Object.entries(d.mnimi.ola().themata)) {
      if (!e.n || e.kleisto || e.akyro) continue;
      const [ergo, guid] = k.split('/');
      if (!d.erga.includes(ergo) || !GUID_RE.test(guid || '')) continue;
      if (await d.vasi.pedio(ergo, guid, 'katastasi') !== KLEISTO) continue;
      await d.gh.kleise(e.n, keimenoKleisimatos());
      d.mnimi.vale(k, { kleisto: true });
      kleistikan++;
      log(`θέμα ${k} κλειστό → issue #${e.n} έκλεισε`);
    }
    d.mnimi.valeKleisimo(tora);
  }
  return { nea, kleistikan };
}

// ---- Πραγματικοί πελάτες (υπολογιστής γραφείου) ----

/** Η βάση μέσω Firebase CLI (λογαριασμός του Γιώργου, όπως prosvasi.mjs / sygxronismos.mjs). fb = άλλο firebase για δοκιμές. */
export function vasiFirebase(fb = firebase) {
  const diavase = orismata => mePrososrino(f => {
    const ex = join(f, 'timi.json');
    fb(['database:get', ...orismata, '--output', ex], ORIO_FIREBASE_MS);
    const k = readFileSync(ex, 'utf8').trim();
    return k ? JSON.parse(k) : null;
  });
  return {
    lista(ergo) {
      if (!ERGO_ID.test(ergo)) throw new Error(`άκυρο έργο: ${ergo}`);
      const x = diavase([`/themata/${ergo}`, '--shallow']);
      return x && typeof x === 'object' ? Object.keys(x) : [];
    },
    pedio(ergo, guid, onoma) {
      if (!ERGO_ID.test(ergo) || !GUID_RE.test(guid) || !PEDIA.includes(onoma)) throw new Error(`άκυρη διαδρομή θέματος: ${ergo}/${guid}/${onoma}`);
      return diavase([`/themata/${ergo}/${guid}/${onoma}`]);
    },
  };
}

/** Τα issues μέσω gh. trexe = άλλο spawnSync για δοκιμές. */
export function ghThemata(repo = REPO, trexe = spawnSync) {
  const gh = (args, input) => {
    const r = trexe('gh', [...args, '-R', repo], { encoding: 'utf8', timeout: ORIO_GH_MS, input, windowsHide: true });
    if (r.status !== 0) throw new Error(`gh ${args.slice(0, 2).join(' ')}: ${(r.stderr || r.stdout || r.error?.message || '').trim()}`);
    return r.stdout;
  };
  let etiketa = false;
  return {
    issues: () => JSON.parse(gh(['issue', 'list', '--label', ETIKETA, '--state', 'all', '--limit', '1000', '--json', 'number,url,body'])),
    dimiourgise({ titlos, soma }) {
      if (!etiketa) {
        gh(['label', 'create', ETIKETA, '--color', '5319e7', '--description', 'Θέμα 3D από τη σελίδα (ΘΕΜ-01)', '--force']);
        etiketa = true;
      }
      const out = gh(['issue', 'create', '--title', titlos, '--body-file', '-', '--label', ETIKETA], soma);
      const m = /https:\/\/github\.com\/\S+\/issues\/(\d+)/.exec(out);
      if (!m) throw new Error(`gh issue create: δεν βρέθηκε αριθμός issue στην έξοδο`);
      return { n: Number(m[1]), url: m[0] };
    },
    kleise(n, sxolio) {
      try { gh(['issue', 'close', String(n), '--comment', sxolio]); } catch (e) {
        if (!/already closed/i.test(e.message)) throw e;
      }
    },
  };
}

/** Τα έργα του config.json (ΜΙΑ πηγή). */
export const ergaApoConfig = (riza = RIZA) =>
  Object.keys(JSON.parse(readFileSync(join(riza, 'config.json'), 'utf8')).erga || {}).filter(e => ERGO_ID.test(e));
