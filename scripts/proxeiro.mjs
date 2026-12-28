// Πρόχειρο 3D πάνω στη ζωντανή έκδοση (ADR-0044):
//   node scripts/proxeiro.mjs <ergo>            ανεβάζει το πρόχειρο του φακέλου "proxeiro.fakelos", αν είναι έτοιμο και περνά τα φράγματα
//   node scripts/proxeiro.mjs <ergo> --svise    σβήνει το πρόχειρο από τη σελίδα
// Γράφει μόνο στο /montela/<έργο>/proxeiro. Το μοντέλο, τα δεδομένα και τα σχέδια της εγκεκριμένης έκδοσης δεν αλλάζουν.
// Με το χέρι τρέχει και όταν ο διακόπτης "energo" είναι κλειστός. Το αυτόματο (proxeiro_gyros.mjs) μόνο όταν είναι ανοιχτός.
import { delimiter, join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { KLEIDI_PROXEIROU } from '../public/v3/proxeiro_sxima.js';
import { RIZA, glbKlasiErgou } from './koina.mjs';
import { trexeMeOrio } from './me_orio.mjs';
import { KODIKOS_FRAGMATOS } from './proxeiro_gyros.mjs';
import { Fragma, anevaseProxeiro, rythmiseisProxeirou } from './proxeiro_paketo.mjs';
import { mePrososrinoAsync, proxeiroErgou } from './proxeiro_rythmiseis.mjs';
import { ORIO_ENV } from './synexeia.mjs';
import { vasiErgou } from './vasi_montelou.mjs';

/** Το paketo-allagon. Σε πραγματικό ζεύγος εκδόσεων θέλει 30'' ως 60'' ανά κτίριο (ADR-0026 του pagonis-bim). */
const ORIO_PAKETOU_MS = 3 * 60_000;

function trexePaketo(r, apothiki) {
  return ({ ktiria, exodos }) => {
    const orismata = ['-X', 'utf8', '-m', 'pagonis_bim', 'paketo-allagon', exodos, '--apothiki', apothiki, '--orio-efygan', String(r.orio_efygan), ...ktiria.flatMap(k => ['--ktirio', k.onoma, k.zontano, k.neo])];
    const env = { ...process.env, PYTHONPATH: [r.pagonis_bim, process.env.PYTHONPATH].filter(Boolean).join(delimiter) };
    const x = trexeMeOrio(r.python, orismata, Math.min(ORIO_PAKETOU_MS, Number(process.env[ORIO_ENV]) || Infinity), { encoding: 'utf8', env });
    if (x.stdout?.trim()) console.log(x.stdout.trim());
    return { status: x.status, minima: (x.stderr || '').trim().split(/\r?\n/).slice(-3).join(' | ') || x.error?.message || `κωδικός ${x.status}` };
  };
}

const [ergo, epilogi] = process.argv.slice(2);
try {
  if (epilogi && epilogi !== '--svise') throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const r = rythmiseisProxeirou(proxeiroErgou(ergo), glbKlasiErgou(ergo), { kleisto: true });
  if (!r) throw new Error(`Το έργο «${ergo}» δεν έχει "proxeiro" στο config.json`);
  await mePrososrinoAsync(async f => {
    const b = vasiErgou(ergo, f);
    if (epilogi === '--svise') {
      b.enimerose({ [KLEIDI_PROXEIROU]: null });
      if (b.diavase(KLEIDI_PROXEIROU) !== null) throw new Error('το πρόχειρο είναι ακόμη στη βάση');
      console.log('✓ Το πρόχειρο 3D σβήστηκε. Η σελίδα δείχνει μόνο την εγκεκριμένη έκδοση.');
      return;
    }
    const apothiki = join(RIZA, '.katastasi', 'proxeiro_apotypomata');
    mkdirSync(apothiki, { recursive: true });
    let apo = performance.now();
    const simeiose = vima => { const tora = performance.now(); console.log(`  ${vima.padEnd(32)} ${((tora - apo) / 1000).toFixed(1).padStart(6)}''`); apo = tora; };
    const { katastasi, synopsi: s, megethos } = await anevaseProxeiro(r, b, { exodos: join(f, 'paketo'), paketo: trexePaketo(r, apothiki), simeiose });
    console.log({
      kanena: 'Κανένα πρόχειρο έτοιμο στον φάκελο.',
      idio: '✓ Το πρόχειρο 3D είναι ήδη στη βάση.',
      keno: '✓ Το πρόχειρο είναι ίδιο με τη ζωντανή έκδοση: δεν μένει κανένα στη σελίδα.',
      anevike: s && `✓ Ανέβηκε πρόχειρο 3D: ${s.nea} νέα, ${s.allaxan} αλλαγμένα, ${s.efygan} έφυγαν, ${((megethos ?? 0) / 1e6).toFixed(2)} MB.`,
    }[katastasi]);
  });
} catch (e) {
  console.error(e instanceof Fragma ? `⚠ το πρόχειρο δεν ανέβηκε: ${e.message}` : `✗ ${e.message}`);
  process.exitCode = e instanceof Fragma ? KODIKOS_FRAGMATOS : 1;
}
