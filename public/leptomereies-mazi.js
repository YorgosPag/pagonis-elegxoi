// Σελίδα «Λεπτομέρειες»: τα φύλλα που πάνε μαζί (π.χ. χάραξη και πίνακας κοπής της ίδιας σκάλας) ανοίγουν μαζί, το ένα κάτω από το άλλο.
// Ποια πάνε μαζί το λέει το ευρετήριο (kataskevi.mazi: τα ονόματα των συνόλων του φύλλου), όχι ο κώδικας. Κάθε φύλλο κατεβαίνει μόνο όταν
// πλησιάσει στην οθόνη (όριο λήψεων Spark), περνά τους ίδιους ελέγχους με το ανοιχτό και έχει τη σήμανσή του. Ζουμ, εκτύπωση και λήψη έχει
// μόνο το ανοιχτό: πάτημα σε ένα από κάτω το ανοίγει πάνω.
import { kataKodiko } from './leptomereies-omades.js';
import { diastaseisSvg } from './sxedia-koina.js';
import { simataKataskevis, st } from './sxedia.js';

/** Τα σύνολα ενός φύλλου → [{ titlos, sxedia }], χωρίς το ίδιο και χωρίς όσα λείπουν. Φύλλο που είναι σε δύο σύνολα φαίνεται μία φορά. */
export function synolaMazi(sxedia, s) {
  const eida = new Set([s?.id]);
  return (s?.kataskevi?.mazi ?? []).map(titlos => {
    const dika = sxedia.filter(x => x.arxeio && !eida.has(x.id) && x.kataskevi?.mazi?.includes(titlos)).sort(kataKodiko);
    for (const x of dika) eida.add(x.id);
    return { titlos, sxedia: dika };
  }).filter(o => o.sxedia.length);
}

/**
 * skini: το πλαίσιο του ανοιχτού φύλλου. Πάνω του μπαίνουν τα κουμπιά «πήγαινε στο φύλλο», κάτω του τα φύλλα.
 * href(id), otanEpilogi(id): όπως στη λίστα. fere(s): το ελεγμένο SVG. simasmeno(s, svg): με τη σήμανση της στιγμής. montelo(s): η
 * κατάστασή του με το τρέχον 3D. koumpia(doc, s): τα κουμπιά προς το 3D, ή null.
 * → { fyllo(s, sxedia): δείχνει τα σύνολα του s (null = τίποτα), ανέπαφα αν δεν άλλαξε κάτι· elegmeno(nai) }
 */
export function fyllaMazi(skini, { href, otanEpilogi, fere, simasmeno, montelo, koumpia }) {
  const doc = skini.ownerDocument, { IntersectionObserver, URL, Blob } = doc.defaultView, lista = st(doc, 'div'), riza = st(doc, 'div');
  lista.id = 'mazi-lista';
  lista.setAttribute('role', 'group');
  lista.setAttribute('aria-label', 'Φύλλα που πάνε μαζί');
  riza.id = 'mazi';
  lista.hidden = riza.hidden = true;
  skini.before(lista);
  skini.after(riza);
  const fortosi = new WeakMap();
  let kleidi = '', urls = [], paratiritis = null, seira = 0;

  async function gemise(s, eikona, afti) {
    try {
      const arxiko = await fere(s);
      if (afti !== seira) return;
      const svg = simasmeno(s, arxiko), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), f = diastaseisSvg(svg), img = st(doc, 'img');
      urls.push(url);
      img.src = url;
      img.alt = `${s.kodikos} · ${s.onoma}`;
      img.draggable = false;
      eikona.style.aspectRatio = `${f.w} / ${f.h}`;
      eikona.replaceChildren(img);
    } catch (e) {
      console.error(e);
      if (afti === seira) eikona.replaceChildren(st(doc, 'span', 'lp-mazi-minima', `Το σχέδιο δεν άνοιξε: ${e?.message || e}`));
    }
  }
  function karta(s, afti) {
    const e = st(doc, 'article', 'lp-mazi-fyllo'), h = st(doc, 'h3'), titlos = st(doc, 'a', null, [s.kodikos, s.anatheorisi, s.onoma].filter(Boolean).join(' · '));
    const eikona = st(doc, 'a', 'lp-mazi-eikona'), simata = st(doc, 'div', 'lp-simata');
    for (const a of [titlos, eikona]) {
      a.href = href(s.id);
      a.addEventListener('click', x => {
        if (x.ctrlKey || x.metaKey || x.shiftKey || x.button) return;   // νέα καρτέλα: το κάνει ο browser
        x.preventDefault();
        otanEpilogi(s.id);
      });
    }
    eikona.setAttribute('aria-label', `Άνοιγμα: ${s.onoma}`);
    eikona.append(st(doc, 'span', 'lp-mazi-minima', 'Φόρτωση του σχεδίου…'));
    simata.append(...simataKataskevis(doc, s, montelo(s), false));
    h.append(titlos);
    e.append(...[h, simata, koumpia?.(doc, s), eikona].filter(Boolean));
    paratiritis.observe(eikona);
    fortosi.set(eikona, () => gemise(s, eikona, afti));
    return e;
  }

  function adeiase() {
    seira++;
    paratiritis?.disconnect();
    for (const u of urls) URL.revokeObjectURL(u);
    urls = [];
    lista.replaceChildren();
    riza.replaceChildren();
  }
  return {
    fyllo(s, sxedia = []) {
      const synola = synolaMazi(sxedia, s), neo = synola.length ? JSON.stringify([s.id, synola.map(o => [o.titlos, o.sxedia.map(x => [x, montelo(x)])])]) : '';
      if (neo === kleidi) return;
      kleidi = neo;
      adeiase();
      lista.hidden = riza.hidden = !synola.length;
      doc.body.toggleAttribute('data-mazi', synola.length > 0);
      if (!synola.length) return;
      const afti = seira;
      paratiritis = new IntersectionObserver(l => {
        for (const x of l) if (x.isIntersecting) { paratiritis.unobserve(x.target); fortosi.get(x.target)(); }
      }, { rootMargin: '200px' });
      lista.append(st(doc, 'span', null, 'Μαζί με αυτό:'));
      for (const o of synola) {
        riza.append(st(doc, 'h2', null, o.titlos));
        for (const x of o.sxedia) {
          const k = karta(x, afti), b = st(doc, 'button', 'k-btn k-btn--pykno', x.onoma);
          b.type = 'button';
          b.addEventListener('click', () => { k.scrollIntoView({ block: 'start' }); k.querySelector('a').focus({ preventScroll: true }); });
          lista.append(b);
          riza.append(k);
        }
      }
    },
    /** Όσο δεν ξέρουμε αν ισχύουν, το γράφουν πάνω τους, όπως το ανοιχτό φύλλο. */
    elegmeno(nai) { riza.toggleAttribute('data-anepivevaioto', !nai); },
  };
}
