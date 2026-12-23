// Μητρώο μελών ομάδας ανά έργο (ΟΜΑΔΑ-01, #536): πώς φαίνεται κάθε μέλος (όνομα, πατρώνυμο, ιδιότητα), όπως τα Members
// του ACC / BIM 360. Τα στοιχεία μπαίνουν ΜΟΝΟ στη βάση (meli/<έργο>/<κλειδί email>), ποτέ σε αρχείο του repo.
// Την τρέχει ο Γιώργος, όπως την prosvasi.mjs:
//   node scripts/meli.mjs kolokytha lista
//   node scripts/meli.mjs kolokytha orise <email> "Νέστορας Παγώνης" "Γεωργίου" "Αρχιτέκτονας μηχανικός"
//   node scripts/meli.mjs kolokytha afairese <email>
//   node scripts/meli.mjs kolokytha eikona <email> "<αρχείο εικόνας>"   (σμίκρυνση σε 128×128 jpeg < 20 KB, μόνο στη βάση)
//   node scripts/meli.mjs kolokytha xoris-eikona <email>               (ξανά τα αρχικά)
// Το email πρέπει να έχει ήδη πρόσβαση στο έργο (prosvasi.mjs prosthese). Δύο μέλη με ίδια εμφάνιση δεν γράφονται.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MEGISTI_EIKONA, RIZA, egkyriEikona, egkyroMelos, emfanisiMelous, idioMe, mitrooApo } from '../public/meli.js';
import { fakelosErgou, firebase, kleidiEmail, kyrio, mePrososrino } from './koina.mjs';

export const XRISI = 'Χρήση: node scripts/meli.mjs <έργο> lista | orise <email> "<όνομα>" "<πατρώνυμο>" "<ιδιότητα>" | afairese <email>'
  + ' | eikona <email> "<αρχείο εικόνας>" | xoris-eikona <email>';
/** Πλευρά της μικρογραφίας (px) και ανώτατο μέγεθος αρχείου (bytes): όπως οι φωτογραφίες προφίλ του ACC / Google. */
export const PLEVRA = 128;
export const MEGISTA_BYTES = 20000;

/** Ορίσματα → { entoli, kleidi?, melos? }· λάθος → σφάλμα με τη χρήση. Καθαρή συνάρτηση (τεστ). */
export function analyse([entoli, email, onoma, patronymo, idiotita, ...perita]) {
  if (entoli === 'lista' && email === undefined) return { entoli };
  if ((entoli === 'afairese' || entoli === 'xoris-eikona') && onoma === undefined) return { entoli, kleidi: kleidiEmail(email) };
  if (entoli === 'eikona' && onoma && patronymo === undefined) return { entoli, kleidi: kleidiEmail(email), arxeio: onoma };
  if (entoli === 'orise' && !perita.length) {
    const kleidi = kleidiEmail(email);
    const melos = egkyroMelos({ onoma, patronymo: patronymo ?? '', idiotita: idiotita ?? '' });
    if (!melos) throw new Error('Άκυρα στοιχεία μέλους: όνομα υποχρεωτικό, ως 60/40/60 χαρακτήρες, χωρίς email ή τηλέφωνο.');
    return { entoli, kleidi, melos };
  }
  throw new Error(XRISI);
}

/** Bytes μικρογραφίας → data URL· άκυρη ή μεγάλη → σφάλμα. Καθαρή συνάρτηση (τεστ). */
export function dataUrlEikonas(bytes) {
  if (!bytes?.length || bytes.length > MEGISTA_BYTES) throw new Error(`Η μικρογραφία πρέπει να είναι ως ${MEGISTA_BYTES} bytes.`);
  const url = egkyriEikona(`data:image/jpeg;base64,${Buffer.from(bytes).toString('base64')}`);
  if (!url || url.length > MEGISTI_EIKONA) throw new Error('Άκυρη μικρογραφία.');
  return url;
}

// Σμίκρυνση με το System.Drawing των Windows (χωρίς πακέτα npm): κεντρικό τετράγωνο → PLEVRA×PLEVRA jpeg, ποιότητα από
// 85 προς τα κάτω ώσπου να χωρέσει στα MEGISTA_BYTES. Οι διαδρομές περνούν ως μεταβλητές περιβάλλοντος, όχι ως κώδικας.
const SMIKRYNSI = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile($env:MELI_APO)
try {
  $p = [Math]::Min($img.Width, $img.Height)
  $src = New-Object System.Drawing.Rectangle ([int](($img.Width - $p) / 2)), ([int](($img.Height - $p) / 2)), $p, $p
  $n = [int]$env:MELI_PLEVRA
  $bmp = New-Object System.Drawing.Bitmap $n, $n
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($img, (New-Object System.Drawing.Rectangle 0, 0, $n, $n), $src, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  foreach ($q in 85, 75, 65, 55, 45, 35) {
    $ep = New-Object System.Drawing.Imaging.EncoderParameters 1
    $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$q)
    $bmp.Save($env:MELI_PROS, $codec, $ep)
    if ((Get-Item $env:MELI_PROS).Length -le [int]$env:MELI_BYTES) { break }
  }
  $bmp.Dispose()
} finally { $img.Dispose() }
`;

export function mikrografia(arxeio) {
  if (!existsSync(arxeio)) throw new Error(`Δεν βρέθηκε το αρχείο: ${arxeio}`);
  return mePrososrino(f => {
    const pros = join(f, 'eikona.jpg');
    const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', SMIKRYNSI], {
      windowsHide: true, encoding: 'utf8',
      env: { ...process.env, MELI_APO: arxeio, MELI_PROS: pros, MELI_PLEVRA: String(PLEVRA), MELI_BYTES: String(MEGISTA_BYTES) },
    });
    if (r.status !== 0) throw new Error(`Η σμίκρυνση απέτυχε: ${(r.stderr || r.error?.message || '').trim()}`);
    return dataUrlEikonas(readFileSync(pros));
  });
}

function diavase(diadromi) {
  return mePrososrino(f => {
    const kato = join(f, 'timi.json');
    firebase(['database:get', diadromi, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });
}

function lista(ergo) {
  const m = mitrooApo(diavase(`/${RIZA}/${ergo}`));
  if (!m.size) { console.log(`Κανένα μέλος στο μητρώο του «${ergo}».`); return; }
  console.log(`Μητρώο μελών «${ergo}»:`);
  for (const [k, e] of m) console.log(`  ${emfanisiMelous(e)}  <${k.replaceAll(',', '.')}>${e.eikona ? '  [εικόνα]' : ''}`);
}

function main([ergo, ...orismata]) {
  fakelosErgou(ergo); // το έργο πρέπει να υπάρχει στο config.json
  const a = analyse(orismata);
  if (a.entoli === 'orise') {
    if (diavase(`/epitrepomenoi/${ergo}/${a.kleidi}`) !== true) {
      throw new Error(`Το email δεν έχει πρόσβαση στο «${ergo}»: πρώτα node scripts/prosvasi.mjs ${ergo} prosthese <email>`);
    }
    const idio = idioMe(mitrooApo(diavase(`/${RIZA}/${ergo}`)), a.kleidi, a.melos);
    if (idio) throw new Error(`Θα φαινόταν ίδιο με το <${idio.replaceAll(',', '.')}>: πρόσθεσε πατρώνυμο ή ιδιότητα που τα ξεχωρίζει.`);
    const eikona = egkyriEikona(diavase(`/${RIZA}/${ergo}/${a.kleidi}/eikona`));   // το orise δεν σβήνει την εικόνα
    mePrososrino(f => {
      const pano = join(f, 'melos.json');
      writeFileSync(pano, JSON.stringify(eikona ? { ...a.melos, eikona } : a.melos), 'utf8');
      firebase(['database:set', `/${RIZA}/${ergo}/${a.kleidi}`, pano, '--force']);
    });
  } else if (a.entoli === 'eikona') {
    if (!egkyroMelos(diavase(`/${RIZA}/${ergo}/${a.kleidi}`))) {
      throw new Error('Το μέλος δεν είναι στο μητρώο: πρώτα orise <email> "όνομα" "πατρώνυμο" "ιδιότητα".');
    }
    const url = mikrografia(a.arxeio);
    mePrososrino(f => {
      const pano = join(f, 'eikona.json');
      writeFileSync(pano, JSON.stringify(url), 'utf8');
      firebase(['database:set', `/${RIZA}/${ergo}/${a.kleidi}/eikona`, pano, '--force']);
    });
    console.log(`Εικόνα ${PLEVRA}×${PLEVRA}, ${Math.round(url.length * 3 / 4 / 1024)} KB.`);
  } else if (a.entoli === 'xoris-eikona') {
    firebase(['database:remove', `/${RIZA}/${ergo}/${a.kleidi}/eikona`, '--force']);
  } else if (a.entoli === 'afairese') {
    firebase(['database:remove', `/${RIZA}/${ergo}/${a.kleidi}`, '--force']);
  }
  lista(ergo);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) kyrio(main);
