// ΣΧΕΔ-ΕΝΙΑΙΟ-17β (#815, ADR-0018 §1 και §4), στην ΑΛΗΘΙΝΗ σελίδα (Chromium, ψεύτικα δεδομένα): τα <b> των modules έχουν βάρος 600
// και η επιλεγμένη σειρά του .k-pinakas φαίνεται και σε λειτουργία υψηλής αντίθεσης (forced-colors).
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

test('<b> των modules = 600 · επιλεγμένη σειρά με περίγραμμα σε forced-colors', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi() });
  try {
    // ό,τι βγάζουν τα δύο modules, μέσα σε κάρτα της σελίδας (.card), όπως στα #info και #tot
    const vari = await s.trexe(`
      const { md } = await import('/v3/morfopoiisi.js'), { synola } = await import('/v3/pinakes_selidas.js');
      const x = { E: {}, K: {}, st: { f: 0, c: 'd', v: {}, on: {} }, CH: [{ id: 'd', defv: 'a', V: { a: { orofoi: {}, synola: { intro: 'Σύνολα **οικοπέδου**',
        groups: [{ t: 'Δόμηση', bars: [{ k: 'Δ', v: 4, lim: 5, max: 6, show: '4 / 5' }] }] } } } }] };
      const d = document.createElement('div'); d.className = 'card'; d.id = 'dok-b';
      d.innerHTML = '<p>' + md('Εμβαδό **9 m²**') + '</p><table><tr><th>' + md('**κεφαλίδα**') + '</th></tr></table>' + synola(x);
      document.body.append(d);
      return [...d.querySelectorAll('b')].map(b => [b.textContent, getComputedStyle(b).fontWeight]);`);
    assert.deepEqual(vari, [['9 m²', '600'], ['κεφαλίδα', '600'], ['οικοπέδου', '600'], ['Δ', '600']]);

    await s.trexe(`const d = document.createElement('div'); d.id = 'dok-p';
      d.innerHTML = '<table class="k-pinakas"><tbody>' + ['α', 'β', 'γ'].map((t, i) => '<tr tabindex="0" aria-selected="' + (i === 1) + '"><td>' + t + '</td><td>1</td></tr>').join('') + '</tbody></table>';
      document.body.append(d);`);
    const seires = () => s.trexe(`return [...document.querySelectorAll('#dok-p tr')].map(r => { const c = getComputedStyle(r);
      return [c.outlineStyle, c.outlineStyle === 'none' ? '' : c.outlineWidth, getComputedStyle(r.cells[0]).boxShadow !== 'none']; });`);
    assert.deepEqual(await seires(), [['none', '', false], ['none', '', true], ['none', '', false]], 'κανονικά: η μπάρα της πρώτης στήλης');

    await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
    assert.ok(await s.trexe(`return matchMedia('(forced-colors:active)').matches;`));
    assert.deepEqual(await seires(), [['none', '', false], ['solid', '2px', false], ['none', '', false]], 'υψηλή αντίθεση: η μπάρα σβήνει, το περίγραμμα μένει');
    // η εστίαση ξεχωρίζει από την επιλογή
    await s.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });   // το headless παράθυρο δεν έχει πάντα εστίαση
    await s.trexe(`document.querySelector('#dok-p tr[aria-selected="true"]').focus({ focusVisible: true });`);
    assert.deepEqual((await seires())[1], ['double', '6px', false]);
  } finally { await s.kleise(); }
});
