// 3D-ΠΡΟΒ 3 στην αληθινή σελίδα, σε Chromium: η ρεαλιστική προβολή (5η θέση), με ψεύτικα δεδομένα.
// Κατά απαίτηση · χρώμα του ΥΛΙΚΟΥ από το IFC · φως περιβάλλοντος · σκιές που σέβονται κρυφά / τομές · ποιότητα · επιστροφή χωρίς ίχνη.
// Τα χρώματα διαβάζονται από τα εικονοστοιχεία της σχεδίασης, όχι από μεταβλητές του κώδικα.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, klasiko3D } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));

/** Ένα καρέ → εικονοστοιχεία (κρατούνται στο window.__b) και χρώματα {χρώμα: πλήθος}, κβαντισμένα ανά 8, χωρίς τη γωνία των αξόνων. */
const VOITHOI = `
  window.__xromata = () => new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => {
    const { renderer } = __v3.eswteriko, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); window.__b = { b, w, h };
      const m = {}, g = 100 * renderer.getPixelRatio(); for (let i = 0; i < b.length; i += 4) { if ((i / 4) % w < g && i / 4 / w < g) continue; const k = [b[i] >> 3, b[i + 1] >> 3, b[i + 2] >> 3].join(); m[k] = (m[k] || 0) + 1; } ok(m); }); })); });
  /** ΚΑΤ-ΕΡΓ-01: πόσα εικονοστοιχεία έχουν το χρώμα των ορατών ακμών (LineSegments) της σκηνής, όπως βγαίνει στην οθόνη (sRGB). */
  window.__akmi = m => { const k = new Set(); __v3.eswteriko.scene.traverseVisible(o => { if (o.isLineSegments && o.material && o.material.color) k.add(Object.values(o.material.color.getRGB({}, 'srgb')).map(x => Math.round(x * 255) >> 3).join()); }); return [...k].reduce((a, x) => a + (m[x] || 0), 0); };
  window.__token = n => { const i = document.createElement('i'); i.style.color = 'var(' + n + ')'; document.body.append(i); const c = getComputedStyle(i).color.match(/\\d+/g).slice(0, 3).map(x => x >> 3).join(); i.remove(); return c; };
  /** Πόσα εικονοστοιχεία άλλαξαν (> 24 σε κάποιο κανάλι) από την προηγούμενη λήψη· η λήψη μένει για την επόμενη σύγκριση. */
  window.__diafora = async () => { const a = window.__b?.b; await __xromata(); const b = window.__b.b; if (!a || a.length !== b.length) return -1;
    let n = 0; for (let i = 0; i < b.length; i += 4) if (Math.abs(a[i] - b[i]) > 24 || Math.abs(a[i + 1] - b[i + 1]) > 24 || Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; };
  /** Τι έχει η σκηνή αυτή τη στιγμή. */
  window.__skini = () => { const { scene, renderer, FL } = __v3.eswteriko, m = [...FL.values()].flatMap(r => r.meshes);
    return { env: !!scene.environment, skiesRenderer: renderer.shadowMap.enabled, ylika: [...new Set(m.map(o => o.material.type))].join(),
      rixnoun: m.filter(o => o.castShadow).length, dexontai: m.filter(o => o.receiveShadow).length, ilios: scene.getObjectByName('realistiki-ilios')?.visible ?? null,
      fota: scene.children.filter(o => o.isLight && o.visible && o.name !== 'realistiki-ilios').length }; };`;

async function anoixe({ klasiko = true, ...opts } = {}) {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi, ...opts });
  await s.perimene(FORTOSE);
  if (klasiko) await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ
  await s.trexe('return __v3.omalaEtoima();');   // 3D-ΑΚΜ-02: η ομαλή σκίαση (αδρανή διαστήματα) πριν από κάθε μέτρηση
  await s.trexe(VOITHOI);
  await yp(900);
  return s;
}
const patimeno = (s, g) => s.trexe(`return [...document.querySelectorAll('${g} button[aria-pressed=true]')].map(b => b.dataset.e || b.dataset.v).join();`);
const url = async s => new URL(await s.trexe('return location.href;')).searchParams.get('emfanisi');
const eikona = s => s.trexe(`const m = await __xromata(); return { ink: m[__token('--ink')] || 0, akmi: __akmi(m), polla: Object.entries(m).filter(e => e[1] > 30).map(e => e[0]) };`);
const kokkino = c => { const [r, g, b] = c.split(',').map(Number); return r > g + 4 && r > b + 4; };
const katastasi = s => s.trexe('return __v3.realistiki.katastasi();');
const pathitikaLathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

test('ρεαλιστική: τίποτα πριν τη διαλέξεις · κουμπί + URL · υλικό PBR με το χρώμα του υλικού, φως περιβάλλοντος, σκιές · κλικ · επιστροφή χωρίς ίχνη', EPILOGES, async () => {
  const s = await anoixe();
  try {
    // κατά απαίτηση: ούτε φως περιβάλλοντος ούτε σκιές ούτε υλικά PBR στην προεπιλογή
    const prin = await s.trexe('return __skini();');
    assert.deepEqual(await katastasi(s), { energi: false, poiotita: null, skies: false, periballon: false, enimeroseisSkias: 0 });
    assert.deepEqual([prin.env, prin.skiesRenderer, prin.ylika, prin.rixnoun], [false, false, 'MeshLambertMaterial', 0]);
    // ΤΟΜΗ-ISO-01: οι εικόνες μετρούν ακμές και χρώμα επιπέδου· το περίγραμμα της τομής (μελάνι) σβηστό εδώ, το μετρά το selida_tomi_iso
    await s.trexe('__v3.perigrammaTomis(false);');
    const skiasi = await eikona(s);
    // 3D-ΑΚΜ-01: οι ακμές της σκίασης είναι πια απαλές (όχι στο χρώμα του μελανιού)· το «μελάνι» των ακμών μετριέται στις «Γραμμές»
    await s.klik('#v3emf [data-e=grammes]');
    const grammes = await eikona(s);
    await s.klik('#v3emf [data-e=skiasi]');
    // ΚΑΤ-ΓΡΑΜΜΕΣ-01: όριο σχετικό με το μελάνι των «Γραμμών» (ο καμβάς άλλαξε ύψος)
    assert.ok(skiasi.polla.some(kokkino) && skiasi.akmi > 50 && skiasi.akmi > grammes.ink / 2, `σκίαση: χρώμα επιπέδου και (απαλές) ακμές (${skiasi.akmi}, γραμμές ${grammes.ink})`);   // ΚΑΤ-ΕΡΓ-01: η ετικέτα ύψους έγινε DOM

    await s.klik('#v3emf [data-e=realistiki]');
    assert.deepEqual([await patimeno(s, '#v3emf'), await url(s), await s.trexe('return __v3.emfanisi();')], ['realistiki', 'realistiki', 'realistiki']);
    const k = await katastasi(s);
    assert.ok(k.energi && k.periballon, 'φτιάχτηκε μόλις διαλέχτηκε');
    assert.equal(k.poiotita, 'xamili', `απόδοση με λογισμικό (${k.gpu}) → χαμηλή, χωρίς σκιές`);
    assert.equal(k.skies, false);
    const x = await s.trexe('return __skini();');
    assert.deepEqual([x.env, x.ylika, x.ilios, x.fota], [true, 'MeshStandardMaterial', true, 0], 'ένας ήλιος + περιβάλλον· τα φώτα της σκίασης σβηστά');
    assert.equal(prin.fota, 3, 'σκίαση: ημισφαιρικό + 2 κατευθυντικά');
    const real = await eikona(s);
    assert.ok(!real.polla.some(kokkino), `το χρώμα του ΥΛΙΚΟΥ (γκρι), όχι του επιπέδου (κόκκινο): ${real.polla}`);
    // χωρίς ακμές· ό,τι μένει στο χρώμα του μελανιού είναι το γέμισμα της τομής +1,00
    const akmes = await s.trexe('return [...__v3.eswteriko.FL.values()].map(r => !!r.akmes?.visible);');   // V3-ΠΡΟΕΠ-01: «Όλο» = όλοι οι όροφοι
    assert.ok(akmes.length >= 1 && akmes.every(v => v === false), `χωρίς ακμές: ${akmes}`);
    assert.ok(real.ink < grammes.ink * 0.7, `λιγότερο μελάνι από τις γραμμές (${real.ink} < ${grammes.ink})`);
    await s.trexe('__v3.perigrammaTomis(true);');

    // υψηλή: σκιές, και φαίνονται (η εικόνα αλλάζει)
    await s.trexe('__v3.realistiki.poiotita("xamili"); await __xromata();');
    assert.equal(await s.trexe('return __v3.realistiki.poiotita("ypsili");'), 'ypsili');
    const d = await s.trexe('return __diafora();'), y = await s.trexe('return __skini();');
    assert.ok((await katastasi(s)).skies && y.skiesRenderer && y.rixnoun > 0 && y.dexontai > y.rixnoun, `σκιές ενεργές (${JSON.stringify(y)}), τα τζάμια δεν ρίχνουν`);
    assert.ok(d > 300, `οι σκιές φαίνονται: ${d} εικονοστοιχεία άλλαξαν`);
    assert.equal(await s.trexe('return __v3.realistiki.poiotita("kati");'), 'ypsili', 'άγνωστη τιμή: τίποτα');

    // το κλικ βρίσκει το στοιχείο
    await s.klik('#v3cuts [data-c=h]'); await s.klik('#v3top'); await yp(1200);
    await s.trexe('await __v3.epilogi.katharise();');
    await s.klik('#v3');
    assert.equal(await s.trexe(`return document.querySelector('#info .kod')?.textContent;`), 'K1.1');
    await s.trexe('await __v3.epilogi.katharise(); __v3.kamera.iso();'); await yp(1200);

    // επιστροφή: όλα όπως πριν
    await s.klik('#v3emf [data-e=skiasi]');
    const meta = await s.trexe('return __skini();');
    assert.deepEqual([meta.env, meta.skiesRenderer, meta.ylika, meta.rixnoun, meta.ilios, meta.fota], [false, false, 'MeshLambertMaterial', 0, false, 3]);
    // 3D-ΑΚΜ-01: οι ακμές της σκίασης δεν είναι πια στο χρώμα του μελανιού· ελέγχονται ως ορατές.
    // ΤΕΣΤ-ΣΤΑΘ-02 (#673): η εικόνα της σκίασης δεν είναι πάντα έτοιμη στο πρώτο καρέ μετά την επιστροφή (η κάμερα της iso()
    // και η σχεδίαση στο CI, με γραφικά λογισμικού, προχωρούν με τον δικό τους ρυθμό). Αναμονή με συνθήκη στα εικονοστοιχεία
    // (ίδιο κριτήριο με το kokkino), με όριο 10″ και σαφές μήνυμα· όχι σταθερός χρόνος.
    await s.perimene(`Object.entries(await __xromata()).some(([c, n]) => { const [r, g, b] = c.split(',').map(Number); return n > 30 && r > g + 4 && r > b + 4; })`,
      'ξανά χρώμα επιπέδου (κόκκινο) στη σκίαση', 10_000);
    const e = await eikona(s);
    assert.ok(e.polla.some(kokkino), 'ξανά χρώμα επιπέδου');
    // Σε αργή απόδοση (CI, γραφικά με λογισμικό) το apodosi.js σβήνει τις ακμές όσο σχεδιάζονται συνεχόμενα καρέ κάτω από 50/″
    // και τις ξανανάβει 300 ms αφού σταματήσει η σχεδίαση (σωστή συμπεριφορά της σελίδας). Άρα: αναμονή με συνθήκη ως να ανάψουν,
    // με όριο 10″ και σαφές μήνυμα· όχι σταθερός χρόνος, και καμία σιωπηλή κατάποση της αποτυχίας.
    await s.perimene(`[...__v3.eswteriko.FL.values()].every(r => r.akmes?.visible)`, 'ξανά ακμές μετά την ηρεμία της εικόνας (apodosi.js: xorisAkmes)', 10_000);
    const xana = await s.trexe('return [...__v3.eswteriko.FL.values()].map(r => !!r.akmes?.visible);');
    assert.ok(xana.length >= 1 && xana.every(Boolean), `ξανά ακμές: ${xana}`);
    assert.equal((await katastasi(s)).energi, false);

    // ανανέωση με σύνδεσμο: ανοίγει κατευθείαν σε ρεαλιστική
    await s.trexe(`window.__v3 = null; setTimeout(() => { location.href = '/index.html?provoli=3d&emfanisi=realistiki'; });`); await yp(800);
    await s.perimene(FORTOSE); await yp(600);
    assert.equal(await patimeno(s, '#v3emf'), 'realistiki');
    assert.ok((await s.trexe('return __v3.realistiki.katastasi();')).energi);
    assert.deepEqual(pathitikaLathi(s), []);
  } finally { await s.kleise(); }
});

test('σκιές: νέος χάρτης μόνο όταν αλλάζει το μοντέλο (κρυφό στοιχείο, τομή, όροφος), όχι όταν κινείται η κάμερα · θέμα · αυτόματη πτώση ποιότητας', EPILOGES, async () => {
  const s = await anoixe({ query: '?provoli=3d&emfanisi=realistiki' });
  const n = async () => { await s.trexe('await __xromata();'); return (await katastasi(s)).enimeroseisSkias; };
  try {
    // σε άνισο εκτελεστή (CI με φόρτο: αργά καρέ και μετά γρήγορα) οι πραγματικές μετρήσεις της κίνησης κατεβάζουν μόνες τους
    // την ποιότητα, και κάθε πτώση σε ποιότητα με σκιές φέρνει νέο χάρτη σκιάς (η «χαμηλή» δεν έχει σκιές, άρα ούτε χάρτη).
    // Τα βήματα ως το θέμα μετριούνται χωρίς αυτές, πάντα με το ίδιο μέτρημα· η αυτόματη πτώση ελέγχεται πιο κάτω.
    await s.trexe(`const { RYTHMISEIS } = await import('./v3/realistiki.js'); window.__aytomates = 0;
      __v3.on('poiotita', e => { if (e.aytomata && RYTHMISEIS[e.poiotita].skia > 0) __aytomates++; });`);
    const xorisPtoseis = async () => (await n()) - await s.trexe('return __aytomates;');
    await s.trexe('__v3.realistiki.poiotita("ypsili");');
    const a = await xorisPtoseis();
    assert.ok(a >= 1, 'ο πρώτος χάρτης σκιάς');
    assert.equal(await xorisPtoseis(), a, 'κανένα νέο καρέ χωρίς αλλαγή');
    await s.trexe('__v3.kamera.pano();'); await yp(1300);
    assert.equal(await xorisPtoseis(), a, 'η κάμερα δεν ξαναϋπολογίζει τις σκιές');
    await s.trexe('__v3.kamera.iso();'); await yp(1300);

    // κρυφό στοιχείο: νέος χάρτης, και η εικόνα αλλάζει
    // διάταξη k5: η πρώτη επιλογή ανοίγει το πάνελ δίπλα στο 3D και ο καμβάς αλλάζει μέγεθος· μία επιλογή πριν από τη λήψη αναφοράς
    await s.trexe(`await __v3.epilogi.stoixeio('1', __v3.stoixeia('1').findIndex(f => /ΚΟΛΩΝΑ/.test(f.n))); await __v3.epilogi.katharise();`); await yp(800);
    const b0 = await xorisPtoseis();
    await s.trexe('await __diafora();');
    await s.trexe(`const i = __v3.stoixeia('1').findIndex(f => /ΚΟΛΩΝΑ/.test(f.n)); await __v3.epilogi.stoixeio('1', i); __v3.epilogi.krypse(); await __v3.epilogi.katharise();`);
    assert.equal(await s.trexe('return __v3.epilogi.kryfa();'), 1);
    const df = await s.trexe('return __diafora();'), b = await xorisPtoseis();
    assert.ok(b > b0, `κρυφό στοιχείο → νέος χάρτης σκιάς (${b0} → ${b})`);
    assert.ok(df > 50, `η κολώνα και η σκιά της έφυγαν (${df})`);
    await s.trexe('__v3.epilogi.deixeOla();');
    assert.ok(await xorisPtoseis() > b, 'ξανά ορατή → νέος χάρτης');

    // τομή: νέος χάρτης, και ακολουθεί το επίπεδο
    await s.trexe('__v3.tomi.orizontia(false);');   // ΤΟΜ-ΜΑΧ-01: στο άνοιγμα δεν κόβει· σβηστή → το κλικ την ανάβει (+1,00)
    const c0 = await xorisPtoseis();
    await s.klik('#v3cuts [data-c=h]');
    const c1 = await xorisPtoseis();
    assert.ok(c1 > c0, `τομή → νέος χάρτης σκιάς (${c0} → ${c1})`);

    // όροφος: ο νέος όροφος φορτώνεται με υλικό PBR και σκιές, και ο χάρτης ξαναϋπολογίζεται
    await s.trexe(`await __v3.orofos('2', 'upto');`); await yp(900);
    const c2 = await xorisPtoseis(), o = await s.trexe('return __skini();');
    assert.ok(c2 > c1, `όροφος → νέος χάρτης σκιάς (${c1} → ${c2})`);
    assert.equal(o.ylika, 'MeshStandardMaterial', 'και ο νέος όροφος σε ρεαλιστική');
    assert.equal(await s.trexe(`return [...__v3.eswteriko.FL.values()].every(r => r.meshes.every(m => m.receiveShadow && !!m.customDepthMaterial));`), true);

    // σκοτεινό θέμα: το ρεαλιστικό υλικό δεν παίρνει το χρώμα του επιπέδου
    await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }); await yp(900);
    assert.ok(!(await eikona(s)).polla.some(kokkino), 'σκοτεινό θέμα: ακόμη το χρώμα του υλικού');
    assert.equal((await s.trexe('return __skini();')).ylika, 'MeshStandardMaterial');

    // αυτόματη πτώση (ΤΕΣΤ-ΣΚΙΕΣ-01, #89): οι μετρήσεις της κίνησης δίνονται από το τεστ, όχι από τα πραγματικά καρέ του
    // εκτελεστή (headless χωρίς GPU: άλλοτε 60, άλλοτε 3 καρέ/″). Η μέτρηση με ψεύτικο ρολόι ελέγχεται στο v3_realistiki.test.mjs·
    // εδώ ελέγχεται η σύνδεση μέσα στη σελίδα: γεγονός «apodosi» → πτώση ποιότητας → νέος χάρτης σκιάς.
    await s.trexe(`const { Gegonota } = await import('./v3/gegonota.js'), on = Gegonota.prototype.on;
      Gegonota.prototype.on = function (...x) { window.__ev = this; return on.apply(this, x); };
      try { __v3.off('apodosi', __v3.on('apodosi', () => {})); } finally { Gegonota.prototype.on = on; }
      window.__poiotites = []; __v3.on('poiotita', e => __poiotites.push(e));`);
    // πραγματικές μετρήσεις μπορεί να ήρθαν ήδη από τις κινήσεις της κάμερας πιο πάνω (αργός εκτελεστής): ξανά υψηλή, και
    // αναμονή πάνω από το όριο των 2″ ανάμεσα σε δύο αυτόματες πτώσεις· από εδώ και πέρα καμία κίνηση, άρα καμία πραγματική μέτρηση
    await s.trexe('__v3.realistiki.poiotita("ypsili"); __poiotites.length = 0;'); await yp(2200);
    const metrisi = st => s.trexe(`__ev.emit('apodosi', ${JSON.stringify(st)}); return __poiotites;`);
    assert.equal((await katastasi(s)).poiotita, 'ypsili');
    assert.deepEqual(await metrisi({ fps: 58, kare: 40 }), [], 'πάνω από 30 καρέ/″: καμία αλλαγή');
    assert.deepEqual(await metrisi({ fps: 12, kare: 8 }), [], 'λίγα καρέ: δεν είναι μέτρηση');
    const d0 = await n();
    assert.deepEqual(await metrisi({ fps: 12, kare: 30 }), [{ poiotita: 'mesaia', aytomata: true }], 'κάτω από 30 καρέ/″ → ένα επίπεδο κάτω');
    assert.deepEqual(await metrisi({ fps: 9, kare: 30 }), [{ poiotita: 'mesaia', aytomata: true }], 'το πολύ ένα επίπεδο ανά 2″');
    assert.equal((await katastasi(s)).poiotita, 'mesaia');
    assert.ok(await n() > d0, 'νέα ποιότητα → νέος χάρτης σκιάς');
    assert.deepEqual(pathitikaLathi(s), []);
  } finally { await s.kleise(); }
});
