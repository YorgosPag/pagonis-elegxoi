// Κώδικας ΜΟΝΟ της σελίδας-δοκιμής (όχι μέρος του πακέτου): συνδέει τα κουμπιά της dokimi.html με τη διεπαφή του v3.
// Δεδομένα: ?pigi=<φάκελος> (τοπικός server, scripts/v3_dokimi.mjs) ή επιλογή αρχείων. Τίποτα από το Hosting.
import { FONTO_KAMVA, FONTO_KAMVA_SKOTEINO } from './fonto_kamva.js';
import { dimiourgia, dentroUI } from './index.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SVG = 'http://www.w3.org/2000/svg';

async function apoServer(pigi) {
  if (!/^\/(?!\/)[\w\-./]*$/.test(pigi)) throw new Error('το ?pigi= δέχεται μόνο φάκελο του ίδιου server (π.χ. /_montelo/)');
  const base = pigi.endsWith('/') ? pigi : `${pigi}/`;
  const a = await fetch(`${base}montelo_3d_index.json`);
  if (!a.ok) throw new Error(`ευρετήριο: HTTP ${a.status}`);
  const euretirio = await a.json();
  return { euretirio, fortosi: async id => { const r = await fetch(`${base}montelo_3d_${encodeURIComponent(id)}.glb`); if (!r.ok) throw new Error(`όροφος ${id}: HTTP ${r.status}`); return r.arrayBuffer(); } };
}

async function apoArxeia(files) {
  const ana = new Map([...files].map(f => [f.name, f]));
  const idx = ana.get('montelo_3d_index.json');
  if (!idx) throw new Error('λείπει το montelo_3d_index.json');
  const euretirio = JSON.parse(await idx.text());
  return { euretirio, fortosi: async id => { const f = ana.get(`montelo_3d_${id}.glb`); if (!f) throw new Error(`δεν επιλέχθηκε το montelo_3d_${id}.glb`); return f.arrayBuffer(); } };
}

function xromata() {
  const skoteino = matchMedia('(prefers-color-scheme: dark)').matches;
  return skoteino ? { fonto: FONTO_KAMVA_SKOTEINO, poche: '#8a7f73', epilogi: '#ff5c8a', tzami: '#6fa3c4', melani: '#e8f1f8', fantasma: '#9fb3c4' } : { fonto: FONTO_KAMVA, poche: '#5b5148', epilogi: '#ff5c8a', tzami: '#9cc3dc', melani: '#0d1b2a', fantasma: '#4d6275' };
}

function xekina({ euretirio, fortosi }) {
  $('#pigi').hidden = true; $('nav.bar').hidden = false; $('main').hidden = false;
  const params = new URLSearchParams(location.search);
  const arxikos = params.get('orofos') || String(euretirio.orofoi.find(o => o.stathmes?.tomi !== undefined)?.id ?? euretirio.orofoi[0].id);
  const v3 = dimiourgia($('#v3'), { euretirio, fortosi, xromata, orofos: arxikos, vorras_deg: Number(params.get('vorras') || 0), emfanisi: params.get('emfanisi') });
  window.v3dokimi = v3;   // για έλεγχο από την κονσόλα / τον αυτόματο έλεγχο
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => v3.thema());

  // όροφοι
  const of = $('#orofoi');
  for (const o of euretirio.orofoi) {
    const b = document.createElement('button'); b.dataset.f = o.id; b.textContent = o.id === 'st' ? 'Στ' : o.id; b.title = o.onoma;
    of.append(b);
  }
  const pata = (omada, fn) => omada.querySelectorAll('button').forEach(b => { if (!b.hidden) b.setAttribute('aria-pressed', String(!!fn(b))); });
  of.onclick = e => { const b = e.target.closest('button[data-f]'); if (b) v3.orofos(b.dataset.f); };
  $('#leit').onclick = e => { const b = e.target.closest('button[data-m]'); if (b) v3.orofos(null, b.dataset.m); };

  // τομές
  $('#tomes').onclick = e => {
    const b = e.target.closest('button[data-t]'); if (!b || b.disabled) return;
    const t = b.dataset.t, k = v3.tomi.katastasi();
    if (t === 'h') v3.tomi.orizontia();
    else if (t === 'x' || t === 'y') v3.tomi.katheti(k.katheti === t ? null : t);
    else if (t === 'flip') v3.tomi.anapodi();
    else if (t === 'box') v3.tomi.kouti();
  };
  $('#thesi').oninput = e => v3.tomi.thesi(e.target.value / 1000);
  v3.on('tomi', k => {
    pata($('#tomes'), b => ({ h: k.orizontia && k.orizontiaDiathesimi, x: k.katheti === 'x', y: k.katheti === 'y', box: !!k.kouti })[b.dataset.t]);
    $('#tomes [data-t=h]').disabled = !k.orizontiaDiathesimi;
    $('#thesi').hidden = $('#tomes [data-t=flip]').hidden = !k.katheti;
  });

  // επιλογή
  $('#epil').onclick = e => {
    const b = e.target.closest('button[data-e]'); if (!b) return;
    ({ mono: () => v3.epilogi.monoAuto(), krypse: () => v3.epilogi.krypse(), ola: () => v3.epilogi.deixeOla(), estiasi: () => v3.epilogi.estiasi() })[b.dataset.e]();
  };
  const epilKoumpia = () => {
    const ep = !!v3.epilogi.trexousa(), kryfa = v3.epilogi.kryfa() > 0;
    $('#epil [data-e=mono]').disabled = $('#epil [data-e=krypse]').disabled = $('#epil [data-e=estiasi]').disabled = !ep;
    $('#epil [data-e=ola]').disabled = !kryfa;
  };
  v3.on('oratotita', epilKoumpia);
  v3.on('epilogi', p => {
    epilKoumpia();
    $('#kyklos').hidden = !(p?.kyklos && p.kyklos.n > 1);
    if (p?.kyklos) $('#kyklos').textContent = `${p.kyklos.i} / ${p.kyklos.n}`;
    if (!p) { $('#info').innerHTML = '<h2>Επιλογή</h2><p>Καμία.</p>'; simeioKatopsis(null); return; }
    const f = p.stoixeio, ud = Object.entries(f.ud || {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    $('#info').innerHTML = `<h2>${esc(f.kod || f.n)}</h2><dl><dt>Όνομα</dt><dd>${esc(f.n)}</dd><dt>Επίπεδο</dt><dd>${esc(f.ly)}</dd>`
      + `<dt>Υλικό</dt><dd>${esc(f.mat || '—')}</dd><dt>Όροφος</dt><dd>${esc(p.onomaOrofou)}</dd>${ud}`
      + `<dt>Κάτοψη</dt><dd>${p.katopsi ? `x ${p.katopsi.x.toFixed(2)} · y ${p.katopsi.y.toFixed(2)}` : '—'}</dd><dt>Από</dt><dd>${esc(p.apo)}</dd></dl>`;
    simeioKatopsis(p);
  });

  // όψη, χρώματα
  $('#opsi').onclick = e => { const b = e.target.closest('button[data-o]'); if (!b) return; ({ pano: v3.kamera.pano, iso: v3.kamera.iso, fit: v3.kamera.estiasi })[b.dataset.o](); };
  $('#xr').onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; v3.xromatismos(b.dataset.k); pata($('#xr'), x => x === b); };
  const emf = t => pata($('#emf'), b => b.dataset.e === t);
  $('#emf').onclick = e => { const b = e.target.closest('button'); if (b) v3.emfanisi(b.dataset.e); };
  v3.on('emfanisi', emf); emf(v3.emfanisi());
  $('#kam').onclick = e => { const b = e.target.closest('button'); if (b) v3.kamera.provoli(b.dataset.v); };
  v3.on('provoli', p => pata($('#kam'), b => b.dataset.v === p));

  // μηνύματα, μετρητής καρέ
  v3.on('katastasi', m => { $('#minima').hidden = !m; $('#minima').textContent = m || ''; });
  v3.on('apodosi', a => { $('#fps').value = `${a.fps} καρέ/″ · p95 ${a.p95_ms} ms · CPU ${a.cpu_ms} ms · ${a.calls} draw calls · ${a.trigwna.toLocaleString('el-GR')} τρίγωνα${a.elafry ? ' · ελαφρύ' : ''}`; });
  $('#metrisi').onclick = async () => {
    $('#metrisi').disabled = true;
    try {
      const r = await v3.apodosi.metrisi({ diarkeia: Number(params.get('diarkeia') || 10000), misiAnalysi: true });
      $('#anafora').hidden = false; $('#anafora').textContent = JSON.stringify(r, null, 2);
      window.v3metrisi = r;
    } finally { $('#metrisi').disabled = false; }
  };

  // δέντρο
  dentroUI($('#dentro'), v3);

  // κάτοψη κατά θέση (σημ. 30β): ορθογώνια των στοιχείων που κόβει το +1,00 του ορόφου
  const svg = $('#katopsi');
  function katopsi() {
    svg.replaceChildren();
    const fo = euretirio.orofoi.find(o => String(o.id) === v3.trexonOrofos), h = fo?.stathmes?.tomi;
    const feats = v3.stoixeia(v3.trexonOrofos);
    if (h === undefined || !feats.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    feats.forEach((f, id) => {
      const b = f.bb; if (!b || b[1] > h || b[4] < h) return;
      const r = document.createElementNS(SVG, 'rect');   // κάτοψη (x, y = −z) → SVG (x, −y = z)
      r.setAttribute('x', b[0]); r.setAttribute('y', b[2]); r.setAttribute('width', Math.max(0.02, b[3] - b[0])); r.setAttribute('height', Math.max(0.02, b[5] - b[2]));
      r.dataset.k = `${v3.trexonOrofos}#${id}`;
      svg.append(r);
      x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[2]); x1 = Math.max(x1, b[3]); y1 = Math.max(y1, b[5]);
    });
    if (x0 < x1) svg.setAttribute('viewBox', `${x0 - 1} ${y0 - 1} ${x1 - x0 + 2} ${y1 - y0 + 2}`);
  }
  function simeioKatopsis(p) {
    svg.querySelectorAll('.on').forEach(r => r.classList.remove('on'));
    svg.querySelector('circle')?.remove();
    if (!p) return;
    svg.querySelector(`rect[data-k="${CSS.escape(`${p.orofos}#${p.id}`)}"]`)?.classList.add('on');
    if (p.katopsi) { const c = document.createElementNS(SVG, 'circle'); c.setAttribute('cx', p.katopsi.x); c.setAttribute('cy', -p.katopsi.y); c.setAttribute('r', 0.25); svg.append(c); }
  }
  svg.addEventListener('click', e => {
    const m = svg.getScreenCTM(); if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    v3.epilogi.apoKatopsi(p.x, -p.y);
  });

  v3.on('orofoi', k => {
    pata(of, b => b.dataset.f === k.orofos);
    pata($('#leit'), b => b.dataset.m === k.leitourgia);
    katopsi(); epilKoumpia();
  });
  v3.orofos(arxikos);
}

const pigi = new URLSearchParams(location.search).get('pigi');
const fail = e => { console.error(e); $('#pigi').hidden = false; $('#pigi-m').textContent = `Δεν άνοιξε: ${e.message}`; };
if (pigi) apoServer(pigi).then(xekina).catch(fail);
$('#arxeia').onchange = e => apoArxeia(e.target.files).then(xekina).catch(fail);
