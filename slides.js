/* InterDars — AI taqdimot yaratish sahifasi.
   Faqat "Taqdimot" sahifasi ochilganda yuklanadi (bosh sahifa tezligiga ta'sir qilmaydi). */
(function () {
'use strict';
if (window.SlidesApp) return;
var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
var T = function (x) { return window.tt ? window.tt(x) : x; };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var B = window.aiTestBridge || {};
var DKEY = 'idSlidesDraft', PPTX_URL = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
var SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="s1" d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path class="s2" d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z"/><path class="s3" d="M5 17l.6 1.4L7 19l-1.4.6L5 21l-.6-1.4L3 19l1.4-.6z"/></svg>';
function orb(c) { return '<span class="orb ' + (c || '') + '" aria-hidden="true">' + SPARK + '</span>'; }

/* ---------- Uslublar (har birining o'z palitrasi, shrifti va bezak oilasi) ---------- */
var THEMES = {
  akademik: { n: 'Akademik', bg: 'F5F7FB', ink: '14213D', dk: '14213D', acc: 'C99A2E', acc2: '2A5DB0', soft: 'E3E9F4', lt: 'F1D78A', tc: '2A5DB0', hf: 'Cambria', bf: 'Calibri', fam: 'panel' },
  jurnal: { n: 'Jurnal', bg: 'F8F2E9', ink: '241C18', dk: '2C211B', acc: 'D9482B', acc2: '1F6F78', soft: 'EFE2D1', lt: 'F5BBA6', tc: 'B83A20', hf: 'Georgia', bf: 'Calibri', fam: 'blocks' },
  neon: { n: 'Neon', bg: '14172F', ink: 'EEF0FF', dk: '0A0C1E', acc: '8C7CFF', acc2: '2FCBAA', soft: '222750', lt: 'C9C2FF', tc: '5FE0C2', onacc: '0A0C1E', dark: true, hf: 'Trebuchet MS', bf: 'Calibri', fam: 'circles' },
  pastel: { n: 'Pastel', bg: 'FFF6F1', ink: '3A2E4D', dk: '54447F', acc: 'F0647A', acc2: '5B8DEF', soft: 'FCE2E7', lt: 'FFC9D4', tc: 'C93450', hf: 'Trebuchet MS', bf: 'Calibri', fam: 'circles' },
  tabiat: { n: 'Tabiat', bg: 'F2F5EE', ink: '1D2A21', dk: '1F3D2E', acc: '2E8B57', acc2: 'D1892B', soft: 'DFEADA', lt: 'BDE3CA', tc: '237046', hf: 'Georgia', bf: 'Calibri', fam: 'panel' },
  quyosh: { n: 'Quyosh', bg: 'FFFBF0', ink: '1F1B2D', dk: '1F1B2D', acc: 'FF6B35', acc2: '1B998B', soft: 'FFEBC8', lt: 'FFD08A', tc: 'D4501C', hf: 'Trebuchet MS', bf: 'Calibri', fam: 'blocks' }
};
var LEGACY = { okean: 'akademik', qum: 'jurnal', tun: 'neon', orman: 'tabiat' };
function th(d) { var k = (d || S.deck || {}).theme || S.theme; k = LEGACY[k] || k; return THEMES[k] || THEMES.akademik; }
function rgb(h) { return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(','); }
function mix(a, b, p) { var A = [0, 2, 4].map(function (i) { return parseInt(a.substr(i, 2), 16); }), B = [0, 2, 4].map(function (i) { return parseInt(b.substr(i, 2), 16); }); return A.map(function (v, i) { return ('0' + Math.round(v * (1 - p) + B[i] * p).toString(16)).slice(-2); }).join('').toUpperCase(); }
var HFS = { 'Georgia': "Georgia,'Times New Roman',serif", 'Cambria': "Cambria,Georgia,serif", 'Trebuchet MS': "'Trebuchet MS','Segoe UI',Arial,sans-serif" };
var BFS = "Calibri,'Segoe UI',Arial,sans-serif";
var LNAMES = { term: 'Atama', concept: 'Tushuntirish', stat: 'Raqam', timeline: 'Xronologiya', steps: 'Jarayon', map: 'Tushunchalar xaritasi', comparison: 'Taqqoslash', matrix: 'Matritsa 2×2', image: 'Katta rasm', table: 'Jadval', chart: 'Grafik', takeaway: 'Xulosa' };

/* ---------- Holat ---------- */
var S = { mounted: false, count: 10, theme: 'akademik', aud: 'darslik', web: false, imgs: true, files: [], busy: false, ctl: null, deck: null, cur: 0, cool: 0, coolT: null, gid: 0, imgBusy: 0, wt: null, saveT: null, pickIdx: -1 };
var root;
var EX = ['Amir Temur va uning davri', 'Fotosintez jarayoni', 'Sun’iy intellekt asoslari', 'Psixologiya nima o’rganadi'];
var WM = ['Mavzu o’rganilmoqda…', 'Reja tuzilmoqda…', 'Slaydlar yozilmoqda…', 'Matnlar silliqlanmoqda…'];

/* ---------- Umumiy yordamchilar ---------- */
function status(m, err) { var e = $('#sx-status'); if (!e) return; if (!m) { e.className = 'ax-status'; e.textContent = ''; return; } e.textContent = T(m); e.className = 'ax-status on' + (err ? ' error' : ''); }
async function authH() {
  var r = window.sb && window.sb.auth ? await window.sb.auth.getSession() : null, t = r && r.data && r.data.session && r.data.session.access_token;
  if (!t) throw Error(T('Hisobingizga qayta kiring.'));
  return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + t };
}
async function api(url, body, signal) {
  var r = await fetch(url, { method: 'POST', headers: await authH(), signal: signal, body: JSON.stringify(body) });
  var raw = await r.text(), d = {}; try { d = JSON.parse(raw); } catch (e) {}
  if (!r.ok) {
    var m = d.error || (r.status === 504 || r.status === 502 || r.status === 524 ? 'Server javob berishga ulgurmadi. “Internetdan izlash”ni o’chirib qayta urinib ko’ring.' : r.status === 413 ? 'Fayl matni juda katta. Kichikroq fayl tanlang.' : 'Xatolik yuz berdi (' + r.status + ').');
    var e = Error(m); e.retry = Number(d.retryAfter) || 0; e.status = r.status; throw e;
  }
  return d;
}
function fsize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
function ext(n) { return (n.split('.').pop() || '').toLowerCase(); }
function ftype(e) { return e === 'pdf' ? 'pdf' : e.indexOf('ppt') === 0 ? 'ppt' : 'doc'; }
function okFiles() { return S.files.filter(function (f) { return f.st === 'ok'; }); }
var FMSG = { big: 'Fayl 3 MB dan katta', type: 'Bu format qo’llanmaydi', enc: 'Fayl parol bilan himoyalangan', long: 'PDF 160 sahifadan oshmasligi kerak', read: 'Faylni o’qib bo’lmadi', empty: 'Matn topilmadi — skan qilingan bo’lishi mumkin' };

/* ---------- Sahna: bitta tavsif — ko'rinish ham, PPTX ham shundan chiziladi ---------- */
var SW = 13.333, SH = 7.5;
function cq(pt) { return (pt * 0.1042).toFixed(2) + 'cqw'; }
function ab(x, y, w, h) { return 'left:' + (x * 7.5).toFixed(2) + 'cqw;top:' + (y * 7.5).toFixed(2) + 'cqw;width:' + (w * 7.5).toFixed(2) + 'cqw;height:' + (h * 7.5).toFixed(2) + 'cqw'; }
var KW = { 'Georgia': [.54, .58], 'Cambria': [.5, .54], 'Trebuchet MS': [.52, .56], 'Calibri': [.5, .54] };
function kfor(face, b) { var k = KW[face] || KW.Calibri; return k[b ? 1 : 0]; }
function wrapCount(text, wIn, pt, k) {
  var max = Math.max(1, Math.floor(wIn / (k * pt / 72))), lines = 0;
  String(text).split('\n').forEach(function (seg) {
    var cur = 0, n = 1;
    seg.split(/\s+/).filter(Boolean).forEach(function (w) {
      var l = w.length;
      if (!cur) { cur = l; while (cur > max) { n++; cur -= max; } }
      else if (cur + 1 + l <= max) cur += 1 + l;
      else { n++; cur = l; while (cur > max) { n++; cur -= max; } }
    });
    lines += n;
  });
  return lines;
}
var CINK = '000000';
function P(text, o) { o = o || {}; return { runs: [{ t: String(text == null ? '' : text), b: o.b, i: o.i }], pt: o.pt || 16, f: o.f || 'b', c: o.c || CINK, b: o.b, i: o.i, gap: o.gap || 0 }; }
function pH(p, w, lh, t) {
  var face = p.f === 'h' ? t.hf : t.bf, txt = p.runs.map(function (r) { return r.t; }).join(''), kw = 0;
  p.runs.forEach(function (r) { kw += r.t.length * kfor(face, r.b || p.b); });
  var k = kw / (txt.length || 1);
  return wrapCount(txt, w, p.pt, k) * p.pt / 72 * lh * 1.2 + p.gap / 72;
}
function tH(paras, w, lh, t) { return paras.reduce(function (a, p) { return a + pH(p, w, lh, t); }, 0) * 1.03; }
function fitP(mk, w, h, max, min, lh, t) { var pt = max; for (; pt > min; pt -= .5) { if (tH(mk(pt), w, lh, t) <= h) break; } return { pt: pt, paras: mk(pt) }; }
function splitTerm(str) {
  var m = String(str || '').match(/^([^:\u2014\u2013]{2,48}?)\s*[:\u2014\u2013]\s+([\s\S]+)$/);
  return m ? { h: m[1].trim(), t: m[2].trim() } : { h: '', t: String(str || '').trim() };
}
function hasPh(s) { return !!(s.image && s.image.url); }
function pts(s) {
  var out = (s.bullets || []).slice();
  (s.steps || []).forEach(function (q) { out.push(q.title + (q.text ? ': ' + q.text : '')); });
  (s.groups || []).forEach(function (g) { out.push(g.title + (g.bullets && g.bullets.length ? ': ' + g.bullets.join(' ') : '')); });
  return out.filter(Boolean);
}
function effLayout(s) {
  var L = s.layout, ns = (s.steps || []).length, ng = (s.groups || []).length;
  if (L === 'image' && !hasPh(s)) L = 'concept';
  if ((L === 'steps' || L === 'timeline') && ns < 2) L = 'concept';
  if (L === 'map' && ns < 3) L = 'concept';
  if (L === 'comparison' && ng < 2) L = 'concept';
  if (L === 'matrix' && ng < 4) L = ng >= 2 ? 'comparison' : 'concept';
  if (L === 'stat' && !(s.stat && s.stat.value)) L = 'concept';
  if (L === 'table' && !(s.table && (s.table.head || []).length >= 2 && (s.table.rows || []).length >= 1)) L = 'concept';
  if (L === 'chart' && !(s.chart && (s.chart.labels || []).length >= 2 && (s.chart.series || []).length >= 1)) L = 'concept';
  return L;
}
function convertLayout(s, L) {
  var p = pts(s), sp = p.map(splitTerm), need = { steps: 3, timeline: 3, map: 4 }[L];
  if (need && (s.steps || []).length < need) {
    s.steps = sp.slice(0, L === 'timeline' ? 5 : 4).map(function (x) { return { title: x.h || x.t.split(' ').slice(0, 3).join(' '), text: x.h ? x.t : '' }; });
    while (s.steps.length < need) s.steps.push({ title: 'Yangi band', text: '' });
  }
  if (L === 'map' && !s.center) s.center = (s.title || '').split(' ').slice(0, 3).join(' ');
  if (L === 'comparison' && (s.groups || []).length < 2) { var k = Math.ceil(p.length / 2); s.groups = [{ title: 'Birinchi tomon', bullets: p.slice(0, k).slice(0, 3) }, { title: 'Ikkinchi tomon', bullets: p.slice(k).slice(0, 3) }]; }
  if (L === 'matrix' && (s.groups || []).length < 4) { var g = sp.slice(0, 4).map(function (x) { return { title: x.h || 'Band', bullets: [x.t] }; }); while (g.length < 4) g.push({ title: 'Yangi band', bullets: [''] }); s.groups = g; }
  if (L === 'stat' && !(s.stat && s.stat.value)) s.stat = { value: '1', label: 'Qisqa izoh' };
  if (L === 'table' && !(s.table && (s.table.head || []).length >= 2)) s.table = { head: ['Belgi', 'Birinchi', 'Ikkinchi'], rows: [['Misol', '...', '...'], ['Misol', '...', '...']] };
  if (L === 'chart' && !(s.chart && (s.chart.labels || []).length >= 2)) s.chart = { kind: 'bar', labels: ['A', 'B', 'C', 'D'], series: [{ name: 'Qator', values: [2, 4, 6, 8] }], unit: '', note: '' };
  if (['concept', 'image', 'term', 'stat', 'takeaway', 'table', 'chart'].indexOf(L) >= 0 && !(s.bullets || []).length) s.bullets = p.slice(0, 4);
  s.layout = L;
}

function buildScene(s, t, idx) {
  var L = effLayout(s), ops = [], i2 = (idx || 0) % 2, W = 'FFFFFF', lh = 1.0, ph = hasPh(s) ? s.image.url : '';
  var darkBg = L === 'cover' || L === 'takeaway', bg = darkBg ? t.dk : t.bg, ink = t.ink, tc = t.tc, onacc = t.onacc || W;
  var soft2 = mix(W, t.dk, .22), title = s.title || '', lead = s.lead || '';
  CINK = ink;
  function R(x, y, w, h, c, o) { ops.push({ k: 'r', x: x, y: y, w: w, h: h, c: c, a: o && o.a != null ? o.a : 1, r: (o && o.r) || 0 }); }
  function E(x, y, w, h, c, o) { ops.push({ k: 'e', x: x, y: y, w: w, h: h, c: c, a: o && o.a != null ? o.a : 1 }); }
  function LN(x1, y1, x2, y2, c, wp) { ops.push({ k: 'l', x1: x1, y1: y1, x2: x2, y2: y2, c: c, wp: wp || 3 }); }
  function IM(x, y, w, h, u) { ops.push({ k: 'i', x: x, y: y, w: w, h: h, u: u }); }
  function TX(x, y, w, h, paras, o) { if (!paras.length) return; ops.push({ k: 't', x: x, y: y, w: w, h: h, paras: paras, va: (o && o.va) || 't', al: (o && o.al) || 'l', lh: (o && o.lh) || lh }); }
  function FT(x, y, w, h, max, min, mk, o) { var f = fitP(mk, w, h, max, min, (o && o.lh) || lh, t); TX(x, y, w, h, f.paras, o); return f.pt; }
  function HD(str, c, o) { return function (pt) { return [P(str, { b: 1, f: 'h', pt: pt, c: c })]; }; }
  function BD(str, c, f, i) { return function (pt) { return [P(str, { pt: pt, c: c, f: f || 'b', i: i })]; }; }
  function deco() {
    if (t.fam === 'blocks') { if (!i2) { R(SW - .42, 0, .42, SH, t.acc); R(SW - .42, SH - 1.7, .42, 1.7, t.acc2); } else { R(0, 0, .62, .62, t.acc); R(0, SH - .32, SW, .32, t.dk); } }
    else if (t.fam === 'circles') { if (!i2) { E(SW - 2.3, -1.6, 3.9, 3.9, t.soft); E(-.4, SH - .65, 1.05, 1.05, t.acc); } else { E(SW - 3.2, SH - 2.4, 4.3, 4.3, t.soft); E(SW - .9, .35, .5, .5, t.acc); } }
    else { R(0, 0, .5, SH, t.dk); R(0, 0, .5, i2 ? 2.6 : 1.5, t.acc); }
  }
  function head(w) { return FT(.9, .55, w || 10.6, 1.05, 34, 24, HD(title, ink)); }
  function flow(items, x, y, w, h, max, min, col, tcol, bar) {
    var tw = w - .32, gap = .24, list = items.map(splitTerm).filter(function (q) { return q.t || q.h; });
    if (!list.length) return;
    function mk(q, pt) { var a = []; if (q.h) a.push(P(q.h, { b: 1, f: 'h', pt: pt + 1.5, c: tcol, gap: 2 })); if (q.t) a.push(P(q.t, { pt: pt, c: col })); return a; }
    var pt = max, hs, tot;
    for (; ;) { hs = list.map(function (q) { return tH(mk(q, pt), tw, lh, t); }); tot = hs.reduce(function (a, b) { return a + b; }, 0) + gap * (list.length - 1); if (tot <= h || pt <= min) break; pt -= .5; }
    if (tot < h) gap += Math.min(.3, (h - tot) / Math.max(1, list.length));
    var yy = y;
    list.forEach(function (q, j) { R(x, yy + .05, .09, Math.max(.3, hs[j] - .1), bar || t.acc, { r: .045 }); TX(x + .32, yy, tw, hs[j] + .02, mk(q, pt)); yy += hs[j] + gap; });
  }
  var items = (s.bullets && s.bullets.length) ? s.bullets : pts(s);

  if (L === 'cover') {
    var sub = mix(W, t.dk, .2);
    if (ph) {
      IM(6.55, 0, SW - 6.55, SH, ph);
      if (t.fam === 'blocks') { R(6.55, 0, .3, SH, t.acc); R(.9, 1.0, 1.1, .16, t.acc); }
      else if (t.fam === 'circles') { E(5.5, 4.75, 2.0, 2.0, t.acc); E(6.15, .9, .55, .55, t.acc2); }
      else { R(0, 0, .5, SH, t.acc); R(6.55, 0, .14, SH, t.lt); }
      FT(.9, 1.3, 5.1, 3.5, 50, 28, HD(title, W), { va: 'b' });
      FT(.9, 5.0, t.fam === 'circles' ? 4.35 : 5.0, 1.8, 20, 15, BD(lead, sub));
    } else {
      if (t.fam === 'blocks') { R(8.5, 0, SW - 8.5, SH, t.acc); R(9.5, 1.1, 3.0, 3.0, t.acc2); R(10.5, 3.7, 2.4, 2.4, t.lt); }
      else if (t.fam === 'circles') { E(7.9, -1.6, 7.6, 7.6, t.acc); E(10.2, 3.6, 4.8, 4.8, t.acc2); E(9.2, 1.6, 1.3, 1.3, t.lt); }
      else { R(0, 0, .5, SH, t.acc); R(8.9, .9, 3.6, 5.7, t.acc2, { r: .35 }); E(9.7, 2.3, 2.0, 2.0, t.lt); E(11.1, 4.9, 1.1, 1.1, t.acc); }
      FT(.9, 1.5, 6.9, 3.3, 52, 28, HD(title, W), { va: 'b' });
      FT(.9, 5.0, 6.5, 1.8, 20, 15, BD(lead, sub));
    }
  } else if (L === 'agenda') {
    R(0, 0, 4.7, SH, t.dk);
    if (t.fam === 'circles') { E(-1.3, 4.7, 3.9, 3.9, t.acc, { a: .9 }); E(2.8, 5.9, 1.7, 1.7, t.acc2); }
    else if (t.fam === 'blocks') { R(0, SH - 1.6, 4.7, 1.6, t.acc); R(3.3, SH - 1.6, 1.4, 1.6, t.acc2); }
    else { R(0, 0, .5, SH, t.acc); E(2.4, 5.6, 3.0, 3.0, t.acc2, { a: .9 }); }
    TX(.95, .95, 3.4, 1.3, [P(title || 'Reja', { b: 1, f: 'h', pt: 46, c: W })]);
    R(.95, 2.3, 1.0, .14, t.acc);
    var ag = (s.bullets || []).slice(0, 4), step = ag.length > 3 ? 1.5 : 1.85, y0 = ag.length > 3 ? 1.0 : 1.35;
    ag.forEach(function (x, j) {
      var y = y0 + j * step;
      TX(5.5, y, 1.5, 1.2, [P(('0' + (j + 1)).slice(-2), { b: 1, f: 'h', pt: 40, c: tc })], { va: 'm' });
      FT(7.05, y, 5.4, 1.2, 26, 17, HD(x, ink), { va: 'm' });
    });
  } else if (L === 'term') {
    var ex = (s.example || '').trim();
    if (ex) {
      FT(.9, .6, 6.9, 1.3, 46, 28, HD(title, tc));
      R(.9, 1.95, .9, .12, t.acc);
      FT(.9, 2.2, 6.9, 2.35, 22, 15, BD(lead, ink, 'h'));
      flow(items, .9, 4.75, 6.9, 2.15, 18, 12.5, ink, tc);
      R(8.35, .75, 4.25, 6.0, t.dk, { r: .3 }); E(11.45, 5.15, 2.1, 2.1, t.acc, { a: .95 });
      TX(8.8, 1.2, 3.4, .45, [P('MISOL', { b: 1, pt: 14, c: t.lt })]);
      FT(8.8, 1.8, 3.4, 4.2, 22, 13.5, BD(ex, W));
    } else {
      deco(); head(); R(.9, 1.75, .9, .12, t.acc);
      FT(.9, 2.05, 11.2, 1.7, 24, 16, BD(lead, ink, 'h'));
      flow(items, .9, 3.95, 11.2, 2.95, 20, 13, ink, tc);
    }
  } else if (L === 'stat') {
    deco();
    E(.9, 1.35, 4.7, 4.7, t.acc); E(4.55, 4.85, 1.2, 1.2, t.acc2);
    FT(1.3, 2.25, 3.9, 1.95, 96, 36, function (pt) { return [P(s.stat.value, { b: 1, f: 'h', pt: pt, c: onacc })]; }, { va: 'm', al: 'c' });
    FT(1.55, 4.2, 3.4, 1.1, 18, 12, BD(s.stat.label || '', onacc), { al: 'c' });
    FT(6.3, .6, 6.0, 1.3, 34, 24, HD(title, ink));
    FT(6.3, 2.0, 6.0, 1.9, 20, 14, BD(lead, ink, 'h'));
    flow(items, 6.3, 4.05, 6.0, 2.85, 20, 12.5, ink, tc);
  } else if (L === 'comparison') {
    deco(); head(); if (lead) FT(.9, 1.6, 11.3, .8, 19, 14, BD(lead, ink));
    (s.groups || []).slice(0, 2).forEach(function (g, j) {
      var x = j ? 6.85 : .9, c = j ? t.acc2 : t.acc;
      R(x, 2.6, 5.55, .85, c, { r: .14 }); R(x, 3.2, 5.55, 3.7, t.soft, { r: .14 }); R(x, 3.2, 5.55, .3, t.soft);
      FT(x + .3, 2.6, 4.95, .85, 24, 15, function (pt) { return [P(g.title, { b: 1, f: 'h', pt: pt, c: onacc })]; }, { va: 'm' });
      flow(g.bullets || [], x + .3, 3.7, 4.95, 3.05, 20, 12.5, ink, tc, c);
    });
  } else if (L === 'steps' || L === 'timeline') {
    deco(); head(); if (lead) FT(.9, 1.6, 11.3, .8, 19, 14, BD(lead, ink));
    var st = (s.steps || []).slice(0, L === 'timeline' ? 5 : 4), n = st.length, cw = 11.5 / n, ty = L === 'timeline' ? 3.75 : 3.45;
    R(.9, ty - .06, 11.5, .12, t.soft);
    var pt0 = 99;
    st.forEach(function (q) { var f = fitP(function (pt) { return [P(q.title, { b: 1, f: 'h', pt: pt + 2, c: ink, gap: 4 }), P(q.text, { pt: pt, c: ink })]; }, cw - .35, 2.55, 20, 12, lh, t); pt0 = Math.min(pt0, f.pt); });
    st.forEach(function (q, j) {
      var x = .9 + j * cw, cx = x + (cw - .35) / 2 - .0;
      if (L === 'timeline') {
        FT(x, 2.55, cw - .35, .8, 28, 16, function (pt) { return [P(q.title, { b: 1, f: 'h', pt: pt, c: tc })]; }, { va: 'b', al: 'c' });
        E(x + (cw - .35) / 2 - .19, ty - .19, .38, .38, t.acc);
        FT(x, ty + .45, cw - .35, 2.7, 19, 12, function (pt) { return [P(q.text, { pt: pt, c: ink })]; }, { al: 'c' });
      } else {
        E(x + (cw - .35) / 2 - .5, ty - .5, 1.0, 1.0, j % 2 ? t.acc2 : t.acc);
        TX(x + (cw - .35) / 2 - .5, ty - .5, 1.0, 1.0, [P(String(j + 1), { b: 1, f: 'h', pt: 26, c: onacc })], { va: 'm', al: 'c' });
        TX(x, ty + .75, cw - .35, 2.75, [P(q.title, { b: 1, f: 'h', pt: pt0 + 2, c: ink, gap: 4 }), P(q.text, { pt: pt0, c: ink })], { al: 'c' });
      }
    });
  } else if (L === 'map') {
    deco(); FT(.9, .5, 11.3, .95, 32, 22, HD(title, ink));
    var nd = (s.steps || []).slice(0, 4), pos = [[.9, 1.7], [8.13, 1.7], [.9, 4.75], [8.13, 4.75]], nw = 4.3, nh = 2.15;
    nd.forEach(function (q, j) { LN(6.67, 4.05, pos[j][0] + nw / 2, pos[j][1] + nh / 2, j % 2 ? t.acc2 : t.acc, 3.5); });
    nd.forEach(function (q, j) {
      var x = pos[j][0], y = pos[j][1], c = j % 2 ? t.acc2 : t.acc;
      R(x, y, nw, nh, t.soft, { r: .2 }); R(x, y, .14, nh, c, { r: .07 });
      var f = fitP(function (pt) { return [P(q.title, { b: 1, f: 'h', pt: pt + 2, c: tc, gap: 3 }), P(q.text, { pt: pt, c: ink })]; }, nw - .65, nh - .35, 18, 11.5, lh, t);
      TX(x + .4, y + .17, nw - .65, nh - .3, f.paras, { va: 'm' });
    });
    E(5.2, 2.95, 2.95, 2.2, t.dk);
    FT(5.45, 3.1, 2.45, 1.9, 24, 13, function (pt) { return [P(s.center || title, { b: 1, f: 'h', pt: pt, c: W })]; }, { va: 'm', al: 'c' });
  } else if (L === 'matrix') {
    deco(); head(); if (lead) FT(.9, 1.6, 11.3, .8, 19, 14, BD(lead, ink));
    var cols = [t.acc, t.dk, t.dk, t.acc2], qx = [.9, 6.75, .9, 6.75], qy = [2.55, 2.55, 4.78, 4.78];
    (s.groups || []).slice(0, 4).forEach(function (g, j) {
      var fg = j === 0 ? onacc : W, txt = (g.bullets || []).join(' ');
      R(qx[j], qy[j], 5.65, 2.1, cols[j], { r: .2 });
      var f = fitP(function (pt) { return [P(g.title, { b: 1, f: 'h', pt: pt + 3, c: j === 1 || j === 2 ? t.lt : fg, gap: 4 }), P(txt, { pt: pt, c: fg })]; }, 5.1, 1.75, 19, 11.5, lh, t);
      TX(qx[j] + .3, qy[j] + .17, 5.1, 1.78, f.paras, { va: 'm' });
    });
  } else if (L === 'table') {
    deco(); head(); if (lead) FT(.9, 1.6, 11.3, .75, 19, 14, BD(lead, ink));
    var tb = s.table, nc = Math.min(4, tb.head.length), ry0 = lead ? 2.5 : 1.85, rows = tb.rows.slice(0, 5), avail = 6.95 - ry0 - .8;
    var rh = Math.min(1.05, avail / Math.max(1, rows.length)), tw = 11.5, c0 = nc > 2 ? tw * (nc === 4 ? .28 : .34) : tw * .4, cw2 = (tw - c0) / (nc - 1);
    function cx(j) { return .9 + (j ? c0 + (j - 1) * cw2 : 0); }
    function cwid(j) { return j ? cw2 : c0; }
    for (var j = 0; j < nc; j++) {
      R(cx(j) + (j ? .04 : 0), ry0, cwid(j) - (j ? .04 : 0), .8, j % 2 ? t.acc2 : t.acc, { r: .06 });
      FT(cx(j) + .2, ry0, cwid(j) - .4, .8, 22, 13, function (str) { return function (pt) { return [P(str, { b: 1, f: 'h', pt: pt, c: onacc })]; }; }(tb.head[j] || ''), { va: 'm' });
    }
    rows.forEach(function (r, i) {
      var y = ry0 + .8 + .05 + i * rh;
      R(.9, y, tw, rh - .05, i % 2 ? bg : t.soft, { r: .05 });
      for (var j = 0; j < nc; j++) FT(cx(j) + .2, y, cwid(j) - .4, rh - .05, j ? 19 : 20, 11.5, j ? BD(r[j] || '', ink) : HD(r[j] || '', tc), { va: 'm' });
    });
  } else if (L === 'chart') {
    deco(); head(); if (lead) FT(.9, 1.6, 11.3, .7, 18, 13, BD(lead, ink));
    var cd = s.chart, lab = cd.labels, nn = lab.length, ser = cd.series.slice(0, 3), cols2 = [t.acc, t.acc2, t.dk];
    var top = lead ? 2.75 : 2.2, bot = 6.0, lx = 1.9, rx = 12.2, pw = rx - lx, phh = bot - top, all = [];
    ser.forEach(function (q) { q.values.forEach(function (v) { all.push(v); }); });
    var vmax = Math.max.apply(null, all.concat([1])), vmin = Math.min.apply(null, all.concat([0]));
    var mag = Math.pow(10, Math.floor(Math.log(vmax - vmin || 1) / Math.LN10)), stepV = mag * ([1, 2, 2.5, 5, 10].filter(function (m) { return (vmax - vmin) / (m * mag) <= 5; })[0] || 10);
    var hi = Math.ceil(vmax / stepV) * stepV, lo = vmin < 0 ? Math.floor(vmin / stepV) * stepV : 0;
    function yv(v) { return bot - (v - lo) / (hi - lo || 1) * phh; }
    function fmt(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }
    if (cd.unit) TX(.4, top - .75, 1.5, .65, [P(cd.unit, { i: 1, pt: 12, c: ink })], { va: 'b', al: 'r' });
    for (var g2 = lo; g2 <= hi + stepV / 1000; g2 += stepV) { var gy = yv(g2); LN(lx, gy, rx, gy, soft2, g2 === 0 || g2 === lo ? 1.6 : .6); TX(.5, gy - .2, lx - .65, .4, [P(fmt(g2), { pt: 12, c: ink })], { va: 'm', al: 'r' }); }
    LN(lx, top, lx, bot, ink, 1.4);
    var gw = pw / nn;
    lab.forEach(function (l, i) { TX(lx + i * gw, bot + .08, gw, .7, [P(l, { pt: 13, c: ink })], { al: 'c' }); });
    if (cd.kind === 'line') {
      ser.forEach(function (q, k) {
        var c = cols2[k];
        for (var i = 0; i < nn - 1; i++) LN(lx + gw * (i + .5), yv(q.values[i]), lx + gw * (i + 1.5), yv(q.values[i + 1]), c, 4.5);
        q.values.forEach(function (v, i) { E(lx + gw * (i + .5) - .1, yv(v) - .1, .2, .2, c); });
      });
    } else {
      var bw = Math.min(.9, gw * .7 / ser.length);
      ser.forEach(function (q, k) {
        q.values.forEach(function (v, i) {
          var x = lx + gw * (i + .5) - bw * ser.length / 2 + k * bw, y0 = yv(Math.max(v, 0)), y1 = yv(Math.min(v, 0));
          R(x + .02, y0, bw - .04, Math.max(.03, y1 - y0), cols2[k], { r: .04 });
          TX(x - .2, y0 - .38, bw + .4, .34, [P(fmt(v), { b: 1, pt: 12, c: ink })], { va: 'b', al: 'c' });
        });
      });
    }
    var lgx = lx;
    if (ser.length > 1 || (ser[0] && ser[0].name)) ser.forEach(function (q, k) {
      if (!q.name) return; var lw = .5 + q.name.length * .13;
      R(lgx, 6.98, .22, .22, cols2[k], { r: .04 }); TX(lgx + .3, 6.9, lw, .38, [P(q.name, { b: 1, pt: 13, c: ink })], { va: 'm' }); lgx += lw + .6;
    });
    if (cd.note) TX(8.2, 6.9, 4.0, .38, [P(cd.note, { i: 1, pt: 11, c: ink })], { va: 'm', al: 'r' });
  } else if (L === 'image') {
    IM(0, 0, 7.9, SH, ph); R(7.9, 0, SW - 7.9, SH, t.dk); R(7.9, 0, .2, SH, t.acc);
    FT(8.5, .8, 4.3, 2.3, 30, 20, HD(title, W)); R(8.5, 3.2, .9, .12, t.acc);
    FT(8.5, 3.5, 4.3, 1.9, 17, 12.5, BD(lead, t.lt));
    flow((s.bullets || []).slice(0, 2), 8.5, 5.3, 4.3, 1.6, 15, 12, W, t.lt);
  } else if (L === 'takeaway') {
    if (t.fam === 'circles') { E(SW - 3.0, -1.6, 4.4, 4.4, t.acc, { a: .35 }); E(-.8, SH - 1.2, 2.2, 2.2, t.acc2, { a: .5 }); }
    else if (t.fam === 'blocks') { R(SW - .42, 0, .42, SH, t.acc); R(SW - .42, 0, .42, 2.0, t.acc2); }
    else { R(0, 0, .5, SH, t.acc); }
    FT(.9, .6, 11.4, .95, 34, 24, HD(title, W));
    if (lead) FT(.9, 1.65, 11.3, 1.5, 24, 16, BD(lead, t.lt, 'h'));
    var tk = (s.bullets || []).slice(0, 3).map(splitTerm), m = tk.length || 1, w3 = (11.4 - .45 * (m - 1)) / m, tp = 99;
    tk.forEach(function (q) { var f = fitP(function (pt) { return [P(q.h || '', { b: 1, f: 'h', pt: pt + 4, c: t.lt, gap: 6 }), P(q.t, { pt: pt, c: W })]; }, w3, 3.0, 20, 12, lh, t); tp = Math.min(tp, f.pt); });
    tk.forEach(function (q, j) {
      var x = .9 + j * (w3 + .45);
      R(x, 3.45, .9, .14, j % 2 ? t.acc2 : t.acc);
      var pr = []; if (q.h) pr.push(P(q.h, { b: 1, f: 'h', pt: tp + 4, c: t.lt, gap: 6 })); pr.push(P(q.t, { pt: tp, c: W }));
      TX(x, 3.8, w3, 3.1, pr);
    });
  } else { /* concept */
    if (ph) {
      deco();
      R(8.3, 1.4, 4.4, 5.4, i2 ? t.acc : t.acc2); IM(7.95, 1.0, 4.4, 5.4, ph);
      FT(.9, .55, 6.5, 1.3, 34, 24, HD(title, ink));
      if (lead) FT(.9, 1.95, 6.5, 1.55, 20, 14, BD(lead, ink, 'h'));
      var yb = lead ? 3.65 : 2.1; flow(items, .9, yb, 6.5, 6.95 - yb, 20, 12.5, ink, tc);
    } else {
      R(0, 0, 5.4, SH, t.dk);
      if (t.fam === 'circles') { E(-1.4, 5.3, 3.8, 3.8, t.acc, { a: .45 }); E(SW - 2.3, -1.4, 3.4, 3.4, t.soft); }
      else if (t.fam === 'blocks') { R(0, SH - .42, 5.4, .42, t.acc); R(SW - .42, 0, .42, SH, t.acc2); }
      else { R(0, 0, 5.4, .3, t.acc); }
      FT(.9, .8, 3.95, 2.5, 32, 22, HD(title, W)); R(.9, 3.4, .9, .12, t.acc);
      if (lead) FT(.9, 3.75, 3.95, 3.1, 18, 13.5, BD(lead, t.lt, 'h'));
      flow(items, 6.05, .85, 6.2, 6.0, 24, 13.5, ink, tc);
    }
  }
  return { bg: bg, ops: ops, t: t };
}
function fc(c, a) { return a >= 1 ? '#' + c : 'rgba(' + rgb(c) + ',' + a + ')'; }
function sceneHTML(sc) {
  var t = sc.t, hfs = HFS[t.hf] || HFS.Georgia, h = '';
  sc.ops.forEach(function (o) {
    if (o.k === 'r') h += '<i style="' + ab(o.x, o.y, o.w, o.h) + ';background:' + fc(o.c, o.a) + (o.r ? ';border-radius:' + (o.r * 7.5).toFixed(2) + 'cqw' : '') + '"></i>';
    else if (o.k === 'e') h += '<i style="' + ab(o.x, o.y, o.w, o.h) + ';background:' + fc(o.c, o.a) + ';border-radius:50%"></i>';
    else if (o.k === 'l') h += '<svg class="ln" viewBox="0 0 ' + SW + ' ' + SH + '" preserveAspectRatio="none"><line x1="' + o.x1 + '" y1="' + o.y1 + '" x2="' + o.x2 + '" y2="' + o.y2 + '" stroke="#' + o.c + '" stroke-width="' + (o.wp / 72).toFixed(3) + '" vector-effect="none"/></svg>';
    else if (o.k === 'i') h += '<img class="im" style="' + ab(o.x, o.y, o.w, o.h) + '" src="' + esc(o.u) + '" alt="" referrerpolicy="no-referrer">';
    else if (o.k === 't') h += '<div class="tx" style="' + ab(o.x, o.y, o.w, o.h) + ';justify-content:' + { t: 'flex-start', m: 'center', b: 'flex-end' }[o.va] + ';text-align:' + { l: 'left', c: 'center', r: 'right' }[o.al] + '">' + o.paras.map(function (p) {
      return '<p style="font-size:' + cq(p.pt) + ';line-height:' + (o.lh * 1.2).toFixed(3) + ';font-family:' + (p.f === 'h' ? hfs : BFS) + ';margin-bottom:' + cq(p.gap) + ';color:#' + p.c + (p.b ? ';font-weight:700' : '') + (p.i ? ';font-style:italic' : '') + '">' + p.runs.map(function (r) { return esc(r.t); }).join('') + '</p>';
    }).join('') + '</div>';
  });
  return '<div class="sl" style="background:#' + sc.bg + '">' + h + '</div>';
}
function slideHTML(s, t, idx) { return sceneHTML(buildScene(s, t || th(), idx == null ? S.cur : idx)); }

/* ---------- Mount ---------- */
var CSS = [
'.sx{max-width:860px;margin:0 auto;padding-bottom:30px}',
'.sx-boot{margin:60px auto;text-align:center;color:var(--muted);font-weight:800;display:grid;gap:14px;justify-items:center}',
'.sx-hero{margin-top:16px;border-radius:30px;padding:20px 18px 18px;color:#fff;background:linear-gradient(135deg,#FF7A59 0%,#FF5C8A 55%,#8A63F5 100%);box-shadow:0 8px 0 #C8456B,0 18px 34px rgba(255,92,138,.28);position:relative;overflow:hidden}',
'.sx-hero:before,.sx-hero:after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.12);pointer-events:none}.sx-hero:before{width:180px;height:180px;right:-50px;top:-70px}.sx-hero:after{width:110px;height:110px;right:70px;bottom:-60px}',
'.sx-hero>label{position:relative;font:800 16px "Baloo 2";opacity:.96}',
'.sx-topic{position:relative;display:flex;gap:10px;align-items:center;background:#fff;border-radius:20px;padding:6px 14px 6px 10px;margin-top:8px;box-shadow:0 4px 0 rgba(0,0,0,.12)}',
'.sx-topic .orb{--sz:38px;animation:none}.sx-topic input{flex:1;min-width:0;border:0;background:transparent;font:800 17px inherit;color:#1B2150;padding:11px 2px;outline:0}.sx-topic input::placeholder{color:#8D93B8;font-weight:700}',
'.sx-ex{position:relative;display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.sx-ex button{background:rgba(255,255,255,.22);color:#fff;border-radius:99px;padding:6px 12px;font-weight:800;font-size:13px}.sx-ex button:active{transform:scale(.96)}',
'.sx-card{margin-top:14px;background:var(--card);border-radius:26px;padding:16px;box-shadow:var(--shadow)}',
'.sx-card>h3{font:800 18px "Baloo 2";margin:0 0 12px}',
'.sx-src{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
'.sx-tile{position:relative;text-align:left;border:2px solid var(--line);background:var(--bg);color:var(--ink);border-radius:20px;padding:14px 12px 12px;display:flex;flex-direction:column;gap:3px;transition:transform .12s,border-color .2s}.sx-tile:active{transform:scale(.98)}',
'.sx-tile .em{font-size:26px;line-height:1.1}.sx-tile b{font-size:15px;padding-right:44px}.sx-tile small{color:var(--muted);font-size:12.5px;line-height:1.3}',
'.sx-tile[aria-checked=true]{border-color:var(--blue);background:rgba(75,107,255,.09)}',
'.sx-sw{position:absolute;top:13px;right:12px;width:38px;height:22px;border-radius:99px;background:var(--line);transition:background .2s}.sx-sw:after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .2s;box-shadow:0 1px 3px rgba(0,0,0,.25)}',
'[aria-checked=true]>.sx-sw{background:var(--blue)}[aria-checked=true]>.sx-sw:after{left:19px}',
'.sx-row{display:grid;gap:8px}.sx-row+.sx-row{margin-top:16px}.sx-row>.lab{font-weight:800;font-size:14px;color:var(--muted)}',
'.sx-pills{display:flex;gap:8px;flex-wrap:wrap}',
'.sx-switch{display:flex;align-items:center;gap:12px;width:100%;text-align:left;position:relative;padding:12px 64px 12px 14px;border-radius:18px;background:var(--bg);border:2px solid var(--line);color:var(--ink)}.sx-switch b{font-size:15px;display:block}.sx-switch small{color:var(--muted);font-size:12.5px}.sx-switch .sx-sw{top:50%;margin-top:-11px}',
'.sx-switch[aria-checked=true]{border-color:var(--blue)}',
'.sx-themes{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}',
'.sx-th{border:2px solid var(--line);border-radius:16px;padding:6px;background:var(--bg);display:grid;gap:5px;font-weight:800;font-size:12.5px;color:var(--muted);text-align:center}',
'.sx-th[aria-pressed=true]{border-color:var(--blue);color:var(--ink);box-shadow:0 3px 0 var(--blue)}',
'.sx-more summary{cursor:pointer;font-weight:800;color:var(--blue);list-style:none;display:flex;align-items:center;gap:8px}.sx-more summary::-webkit-details-marker{display:none}.sx-more summary span{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:8px;background:rgba(75,107,255,.12);transition:transform .2s}.sx-more[open] summary span{transform:rotate(45deg)}.sx-more textarea{margin-top:10px;min-height:70px;resize:vertical}',
'.sx-go{width:100%;justify-content:center;margin-top:16px;font-size:20px;padding:15px 18px;position:relative;overflow:hidden;color:#fff;background:linear-gradient(120deg,#FF7A59,#FF5C8A 55%,#8A63F5);box-shadow:0 5px 0 #B73B66}.sx-go:active{box-shadow:0 1px 0 #B73B66}.sx-go[disabled]{opacity:.45;pointer-events:none}',
'.sx-go .orb{--sz:26px;animation:none;background:rgba(255,255,255,.25)}',
'.sx-draft{margin-top:14px}.sx-dr{display:flex;align-items:center;gap:12px;background:var(--card);border:2px dashed var(--line);border-radius:20px;padding:12px 14px}.sx-dr div{flex:1;min-width:0}.sx-dr b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sx-dr small{color:var(--muted)}',
'.sx-etop{display:grid;gap:10px;margin-top:14px}.sx-etop .inp{font:800 18px inherit}',
'.sx-tl{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.sx-tl .lab{font-weight:800;font-size:13px;color:var(--muted)}',
'.sx-td{width:34px;height:34px;border-radius:50%;border:3px solid var(--line);position:relative;overflow:hidden;padding:0}.sx-td:before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,var(--a) 0 50%,var(--b) 50% 100%)}.sx-td[aria-pressed=true]{border-color:var(--blue);box-shadow:0 0 0 3px rgba(75,107,255,.22)}',
'.sx-chip{margin-left:auto;font-size:12.5px;font-weight:800;color:var(--muted);display:inline-flex;align-items:center;gap:6px}.sx-chip[hidden]{display:none}.sx-chip .axspin{width:14px;height:14px;border-width:2px}',
'.sx-stagew{position:relative;margin-top:12px}.sx-stage{border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(20,25,60,.22)}',
'.sx-nav{position:absolute;bottom:10px;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.92);color:#1B2150;font:800 20px/1 sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);z-index:2}.sx-nav.p{right:52px}.sx-nav.n{right:10px}.sx-nav[disabled]{opacity:.35}',
'.sx-thumbs{display:flex;gap:8px;overflow-x:auto;padding:12px 2px 8px;scrollbar-width:thin}',
'.sx-panel{margin-top:6px;background:var(--card);border-radius:24px;padding:16px;box-shadow:var(--shadow);display:grid;gap:14px}',
'.sx-f>span{display:block;margin-bottom:6px;font-weight:800;font-size:13px;color:var(--muted)}.sx-f textarea{min-height:92px;resize:vertical;line-height:1.4}.sx-f .inp{font-weight:700}',
'.sx-2{display:grid;gap:10px}.sx-2>div{background:var(--bg);border-radius:18px;padding:10px;display:grid;gap:8px}',
'.sx-img{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.sx-img img{width:110px;height:70px;object-fit:cover;border-radius:12px;background:var(--bg)}.sx-img small{display:block;color:var(--muted);font-size:12px;max-width:34ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.sx-noimg{width:110px;height:70px;border-radius:12px;background:var(--bg);display:grid;place-items:center;color:var(--muted);font-size:26px}',
'.sx-acts{display:flex;gap:8px;flex-wrap:wrap}.sx-mini{padding:8px 12px;border-radius:12px;background:var(--bg);border:2px solid var(--line);font-weight:800;font-size:13px;color:var(--ink)}.sx-mini:active{transform:scale(.96)}.sx-mini[disabled]{opacity:.4;pointer-events:none}.sx-mini.red{color:#D8402F}',
'.sx-hint{font-size:12.5px;color:var(--muted)}',
'.sx-srcs{margin-top:12px;font-size:13px;color:var(--muted)}.sx-srcs summary{cursor:pointer;font-weight:800}.sx-srcs a{display:block;color:var(--blue);margin-top:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.sx-bar{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}.sx-bar .go,.sx-bar .cta{flex:1;justify-content:center;text-align:center;min-width:120px}.sx-bar .cta{flex:1 1 100%;order:-1;font-size:17px}',
'.sx-pick{position:fixed;inset:0;z-index:300;background:rgba(10,14,40,.55);display:flex;align-items:flex-end;justify-content:center}.sx-pk{background:var(--card);width:min(760px,100%);max-height:88vh;overflow:auto;border-radius:26px 26px 0 0;padding:16px;display:grid;gap:12px}',
'.sx-pq{display:flex;gap:8px}.sx-pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.sx-pg button{aspect-ratio:4/3;border-radius:12px;overflow:hidden;padding:0;background:var(--bg);position:relative;border:2px solid transparent}.sx-pg img{width:100%;height:100%;object-fit:cover;display:block}.sx-pg button:hover,.sx-pg button.on{border-color:var(--blue)}',
'.sl{container-type:inline-size;position:relative;aspect-ratio:16/9;overflow:hidden;font-family:Calibri,\'Segoe UI\',Arial,sans-serif;text-align:left}',
'.sl *{box-sizing:border-box}.sl i,.sl .tx,.sl img.im,.sl svg.ln{position:absolute;margin:0}.sl i{display:block}',
'.sl .tx{display:flex;flex-direction:column;overflow:hidden;word-break:normal;overflow-wrap:normal;hyphens:none}.sl .tx p{margin:0}',
'.sl img.im{object-fit:cover;object-position:50% 30%;display:block}.sl svg.ln{left:0;top:0;width:100%;height:100%;overflow:visible}',
'.sx-thumb{flex:none;width:132px;aspect-ratio:16/9;border-radius:8px;border:2px solid var(--line);padding:0;overflow:hidden;position:relative;background:none}.sx-thumb .sl{pointer-events:none;width:100%}.sx-thumb[aria-current=true]{border-color:var(--blue);box-shadow:0 3px 0 var(--blue)}',
'.sx-th i{display:block;aspect-ratio:16/9;border-radius:9px;overflow:hidden;position:relative}.sx-th .sl{pointer-events:none}',
'.sx-hint2{font-size:12.5px;color:var(--muted);margin-top:2px}',
'select.inp{font-weight:800}',
'.sx-top{position:relative;z-index:5;margin-top:18px;padding:6px 0 4px;isolation:isolate}',
'.sx-aur{position:absolute;inset:-30px -20px -10px;z-index:-1;filter:blur(34px);opacity:.55;background:radial-gradient(40% 60% at 15% 30%,#FFB59E 0,transparent 70%),radial-gradient(40% 60% at 85% 20%,#B8A6FF 0,transparent 70%),radial-gradient(35% 60% at 55% 95%,#9FE7D2 0,transparent 70%)}',
'.sx-top h2{display:flex;align-items:center;gap:10px;font:800 24px "Baloo 2";margin:0 4px 14px;color:#1B2150}.sx-top h2 .orb{--sz:34px;animation:none}.sx-top h2 span:last-child{background:linear-gradient(100deg,#FF6B4A,#E5489A 50%,#6F55F0);-webkit-background-clip:text;background-clip:text;color:transparent}',
'.sx-box{position:relative;border:2px solid transparent;border-radius:24px;padding:12px 12px 10px 16px;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(120deg,#FF8A63,#F0549A 50%,#7C5CF5) border-box;box-shadow:0 10px 30px rgba(124,92,245,.16),0 2px 6px rgba(20,25,70,.06)}',
'#sx-topic{width:100%;border:0;outline:0;resize:none;background:transparent;font:700 17px/1.45 inherit;color:#1B2150;padding:6px 0;min-height:30px;display:block}#sx-topic::placeholder{color:#9AA0C2;font-weight:700}',
'.sx-bar2{display:flex;align-items:center;gap:8px;margin-top:6px}.sx-tools{flex:1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}',
'.sx-chipb{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:99px;background:#F3F4FC;color:#4A5180;font-weight:800;font-size:13.5px;white-space:nowrap}.sx-chipb:active{transform:scale(.96)}.sx-chipb .cv{font-size:10px;opacity:.55}.sx-chipb[aria-expanded=true]{background:#E4E8FF;color:#3346D6}',
'.sx-send{width:40px;height:40px;border-radius:50%;flex:none;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#FF7A59,#F0549A 55%,#7C5CF5);box-shadow:0 3px 10px rgba(124,92,245,.35);transition:transform .12s}.sx-send:active{transform:scale(.92)}.sx-send[disabled]{background:#E3E5F3;color:#fff;box-shadow:none;pointer-events:none}',
'.sx-menu{position:absolute;z-index:60;background:#fff;color:#1B2150;border-radius:18px;padding:6px;box-shadow:0 14px 40px rgba(20,25,70,.25),0 0 0 1.5px #E6E9FA;display:grid;gap:2px}.sx-menu[hidden]{display:none}',
'.sx-opt{display:flex;align-items:center;gap:12px;text-align:left;padding:10px 12px;border-radius:12px;color:inherit}.sx-opt:hover,.sx-opt[aria-checked=true]{background:#F0F2FC}',
'.sx-opt .e{font-size:21px;width:28px;text-align:center}.sx-opt .e.n{font:800 18px "Baloo 2";color:#3346D6}.sx-opt .t{flex:1;display:grid;gap:1px}.sx-opt b{font-size:15px}.sx-opt small{color:#6B7299;font-size:12.5px;line-height:1.3}.sx-opt .ck{font-style:normal;color:#3346D6;font-weight:800;visibility:hidden}.sx-opt[aria-checked=true] .ck{visibility:visible}',
'.sx-themes{grid-template-columns:repeat(3,1fr)}',
'@media(max-width:520px){.sx-top h2{font-size:20px}}',
'@media(max-width:560px){.sx-src{grid-template-columns:1fr}}'
].join('\n');

var AUDS = [['darslik', '📘', 'O’quv (standart)', 'Sodda til: mavzu nima, turlari, vazifasi, misollar bosqichma-bosqich'], ['talaba', '🎓', 'Talabalar', 'Aniqroq atamalar, sabab-oqibat va qisqa tahlil'], ['umumiy', '👥', 'Oddiy auditoriya', 'Eng oddiy til, hayotiy misollar']];
var CNTS = [[6, 'Qisqa'], [8, 'Standart'], [10, 'Batafsil'], [12, 'To’liq']];
var ICON_CLIP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"/></svg>';
var ICON_SEND = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
function chipLabels() {
  var a = AUDS.filter(function (x) { return x[0] === S.aud; })[0] || AUDS[0];
  var ca = $('#sx-m-aud'), cc = $('#sx-m-cnt');
  if (ca) ca.innerHTML = '<span>' + a[1] + '</span>' + esc(T(a[2])) + '<b class="cv">▾</b>';
  if (cc) cc.innerHTML = '<span>▦</span>' + S.count + ' ' + T('slayd') + '<b class="cv">▾</b>';
}
function formHTML() {
  var th2 = Object.keys(THEMES).map(function (k) {
    return '<button type="button" class="sx-th" data-t="' + k + '" aria-pressed="' + (S.theme === k) + '"><i>' + slideHTML(MINI, THEMES[k], 0) + '</i>' + T(THEMES[k].n) + '</button>';
  }).join('');
  return '<div id="sx-form">' +
    '<section class="sx-top"><div class="sx-aur" aria-hidden="true"></div><h2>' + orb('sm') + '<span>' + T('Qanday taqdimot yaratamiz?') + '</span></h2>' +
    '<div class="sx-box" id="sx-box"><textarea id="sx-topic" rows="1" maxlength="180" autocomplete="off" placeholder="' + esc(T('Masalan: ' + EX[Math.floor(Math.random() * EX.length)])) + '"></textarea>' +
    '<div class="sx-bar2"><div class="sx-tools"><button type="button" class="sx-chipb" id="sx-m-cnt" data-m="cnt"></button></div>' +
    '<button type="button" class="sx-send" id="sx-go" disabled aria-label="' + T('Taqdimot yaratish') + '">' + ICON_SEND + '<span class="lb" hidden></span></button></div>' +
    '<div class="sx-menu" id="sx-menu" hidden></div></div></section>' +
    '<section class="sx-card"><h3>' + T('Manba') + '</h3><div class="sx-src"><button type="button" class="sx-tile" id="sx-web" role="switch" aria-checked="' + S.web + '"><span class="em">🌐</span><b>' + T('Internetdan izlash') + '</b><small>' + T('Dolzarb ma’lumot va manbalarni tekshiradi') + '</small><i class="sx-sw"></i></button><button type="button" class="sx-tile" id="sx-attach"><span class="em">📎</span><b>' + T('Fayl biriktirish') + '</b><small>' + T('PDF, Word yoki PowerPoint asosida') + '</small></button></div><div class="ax-files" id="sx-files"></div><input id="sx-file" type="file" multiple hidden accept=".pdf,.doc,.docx,.ppt,.pptx"></section>' +
    '<section class="sx-card"><h3>' + T('Sozlamalar') + '</h3>' +
    '<div class="sx-row"><span class="lab">' + T('Dizayn uslubi') + '</span><div class="sx-themes" id="sx-themes">' + th2 + '</div></div>' +
    '<div class="sx-row"><button type="button" class="sx-switch" id="sx-img" role="switch" aria-checked="true"><span class="em" style="font-size:24px">🖼️</span><span><b>' + T('Mavzuga mos rasmlar') + '</b><small>' + T('Slaydlarga internetdan rasm topib qo’yadi') + '</small></span><i class="sx-sw"></i></button></div>' +
    '<div class="sx-row"><details class="sx-more"><summary><span>+</span>' + T('Qo’shimcha istak') + '</summary><textarea class="inp" id="sx-req" maxlength="600" placeholder="' + esc(T('Masalan: ko’proq sanalar va misollar keltiring')) + '"></textarea></details></div></section>' +
    '<div class="sx-draft" id="sx-draft"></div></div>' +
    '<div class="axw" id="sx-wait" hidden>' + orb('xl') + '<b id="sx-wm"></b><div class="axsteps" id="sx-wd"><i></i><i></i><i></i><i></i></div><button class="go alt" id="sx-cancel" type="button">' + T('Bekor qilish') + '</button></div>' +
    '<div id="sx-ed" hidden></div>';
}
var MINI = { layout: 'cover', title: 'Mavzu nomi', lead: 'Kirish jumlasi', bullets: [], groups: [], steps: [], image: null };
function closeMenu() { var m = $('#sx-menu'); if (m) { m.hidden = true; m.innerHTML = ''; } $$('.sx-chipb[data-m]').forEach(function (b) { b.removeAttribute('aria-expanded'); }); S.menu = ''; }
function openMenu(kind, btn) {
  var m = $('#sx-menu'), box = $('#sx-box'); if (!m) return;
  if (S.menu === kind) { closeMenu(); return; }
  closeMenu(); S.menu = kind; var h = '';
  if (kind === 'aud') h = AUDS.map(function (a) { return '<button type="button" class="sx-opt" data-v="' + a[0] + '" aria-checked="' + (S.aud === a[0]) + '"><span class="e">' + a[1] + '</span><span class="t"><b>' + T(a[2]) + '</b><small>' + T(a[3]) + '</small></span><i class="ck">✓</i></button>'; }).join('');
  else if (kind === 'cnt') h = CNTS.map(function (c) { return '<button type="button" class="sx-opt" data-v="' + c[0] + '" aria-checked="' + (S.count === c[0]) + '"><span class="e n">' + c[0] + '</span><span class="t"><b>' + c[0] + ' ' + T('slayd') + '</b><small>' + T(c[1]) + '</small></span><i class="ck">✓</i></button>'; }).join('');
  m.innerHTML = h; m.hidden = false; m.dataset.k = kind; btn.setAttribute('aria-expanded', 'true');
  var br = btn.getBoundingClientRect(), bx = box.getBoundingClientRect(), w = Math.min(330, bx.width - 16);
  m.style.width = w + 'px'; m.style.left = Math.max(8, Math.min(br.left - bx.left, bx.width - w - 8)) + 'px';
  m.style.top = ($('.sx-bar2', box).offsetTop + $('.sx-bar2', box).offsetHeight + 8) + 'px';
}
function growTopic() { var t = $('#sx-topic'); if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(220, Math.max(56, t.scrollHeight)) + 'px'; }

function mount() {
  if (S.mounted) return; S.mounted = true;
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = $('#sx-root');
  root.innerHTML = '<div class="sx"><div class="axh"><button class="icon-btn" id="sx-back" aria-label="' + T('Orqaga') + '">←</button><h1>' + T('Taqdimot yaratish') + '</h1></div><div id="sx-status" class="ax-status" role="status"></div>' + formHTML() + '</div>';
  bindForm(); bindEditor(); upBtn(); drawDraft();
}

/* ---------- Forma ---------- */
function upBtn() {
  var b = $('#sx-go'); if (!b) return;
  var ok = $('#sx-topic').value.trim().length >= 3 || okFiles().length > 0, reading = S.files.some(function (f) { return f.st === 'read'; });
  b.disabled = !ok || S.busy || reading || Date.now() < S.cool;
}
function setCool(sec) {
  S.cool = Date.now() + sec * 1000; clearTimeout(S.coolT);
  (function tick() { var left = Math.ceil((S.cool - Date.now()) / 1000), g = $('#sx-go'); if (!g) return; if (left > 0) { status(T('Qayta urinish') + ' ' + left + ' ' + T('soniya')); g.disabled = true; S.coolT = setTimeout(tick, 1000); } else { status(''); upBtn(); } })();
}
function renderFiles() {
  $('#sx-files').innerHTML = S.files.map(function (f, i) {
    var t = ftype(f.ext), sub = f.st === 'read' ? T('O’qilmoqda…') : f.st === 'ok' ? f.chars.toLocaleString() + ' ' + T('belgi') + ' · ' + fsize(f.size) : T(f.msg);
    return '<div class="axf' + (f.st === 'err' ? ' err' : '') + '"><span class="fi ' + t + '">' + t.toUpperCase() + '</span><div><b>' + esc(f.name) + '</b><small>' + esc(sub) + '</small></div>' + (f.st === 'read' ? '<i class="axspin"></i>' : f.st === 'ok' ? '<span class="axok">✓</span>' : '') + '<button class="x" data-rm="' + i + '" aria-label="' + T('O’chirish') + '">✕</button></div>';
  }).join('');
  upBtn();
}
async function addFiles(list) {
  list = [].slice.call(list || []); if (!list.length) return; status('');
  for (var i = 0; i < list.length; i++) {
    var file = list[i];
    if (S.files.length >= 3) { status('Ko’pi bilan 3 ta fayl', true); break; }
    var e = ext(file.name), it = { name: file.name, size: file.size, ext: e, st: 'read', text: '', chars: 0, msg: '' };
    S.files.push(it); renderFiles();
    if (['pdf', 'doc', 'docx', 'ppt', 'pptx'].indexOf(e) < 0) { it.st = 'err'; it.msg = FMSG.type; continue; }
    if (file.size > 3 * 1024 * 1024) { it.st = 'err'; it.msg = FMSG.big; continue; }
    try {
      if (!window.XT) throw Error('xt');
      var r = await window.XT.read(file);
      if (r.err) { it.st = 'err'; it.msg = FMSG[r.err] || FMSG.read; }
      else if ((r.text || '').length < 100) { it.st = 'err'; it.msg = FMSG.empty; }
      else { it.st = 'ok'; it.text = r.text; it.chars = r.text.length; }
    } catch (x) { it.st = 'err'; it.msg = FMSG.read; }
    renderFiles();
  }
  renderFiles();
}
function bindForm() {
  chipLabels();
  $('#sx-back').onclick = function () { (B.back || B.go || function () {})('yaratish'); };
  var tp = $('#sx-topic');
  tp.addEventListener('input', function () { growTopic(); upBtn(); });
  tp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); generate(); } });
  $('#sx-web').onclick = function () { S.web = !S.web; this.setAttribute('aria-checked', String(S.web)); };
  $('#sx-img').onclick = function () { S.imgs = !S.imgs; this.setAttribute('aria-checked', String(S.imgs)); };
  $('#sx-themes').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; S.theme = b.dataset.t; $$('#sx-themes .sx-th').forEach(function (p) { p.setAttribute('aria-pressed', p === b); }); });
  $('#sx-attach').onclick = function () { $('#sx-file').click(); };
  $('#sx-file').addEventListener('change', function () { addFiles(this.files); this.value = ''; });
  $('#sx-files').addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (!b) return; S.files.splice(+b.dataset.rm, 1); renderFiles(); });
  $$('.sx-chipb[data-m]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); openMenu(b.dataset.m, b); }; });
  $('#sx-menu').addEventListener('click', function (e) {
    e.stopPropagation(); var b = e.target.closest('[data-v]'); if (!b) return; var k = $('#sx-menu').dataset.k, v = b.dataset.v;
    if (k === 'aud') S.aud = v; else S.count = +v;
    chipLabels(); closeMenu();
  });
  document.addEventListener('click', function (e) { if (S.menu && !e.target.closest('#sx-menu')) closeMenu(); });
  $('#sx-go').onclick = generate;
  $('#sx-cancel').onclick = function () { if (S.ctl) S.ctl.abort(); };
}


/* ---------- Qoralama ---------- */
function saveDraft() {
  clearTimeout(S.saveT);
  S.saveT = setTimeout(function () {
    try {
      if (!S.deck) return;
      var d = JSON.parse(JSON.stringify(S.deck)); d.slides.forEach(function (s) { delete s.cands; });
      localStorage.setItem(DKEY, JSON.stringify({ deck: d, t: Date.now() }));
    } catch (e) {}
  }, 500);
}
function readDraft() { try { var x = JSON.parse(localStorage.getItem(DKEY) || 'null'); return x && x.deck && x.deck.slides && x.deck.slides.length ? x : null; } catch (e) { return null; } }
function drawDraft() {
  var box = $('#sx-draft'); if (!box) return;
  var d = readDraft();
  if (!d) { box.innerHTML = ''; return; }
  box.innerHTML = '<div class="sx-dr">' + orb('sm') + '<div><b>' + esc(d.deck.title || 'Taqdimot') + '</b><small>' + d.deck.slides.length + ' ' + T('ta slayd') + ' · ' + T('oxirgi taqdimot') + '</small></div><button class="go" id="sx-resume" type="button">' + T('Ochish') + '</button></div>';
  $('#sx-resume').onclick = function () { d.deck.slides.forEach(cleanSlide); S.deck = d.deck; S.theme = S.deck.theme || S.theme; S.cur = 0; showEditor(); };
}

/* ---------- Yaratish ---------- */
function wait(on) {
  clearInterval(S.wt); $('#sx-wait').hidden = !on;
  if (!on) { if (!S.deck) $('#sx-form').hidden = false; return; }
  $('#sx-form').hidden = true; $('#sx-ed').hidden = true;
  var k = 0;
  function tick() { $('#sx-wm').textContent = T(WM[k % WM.length]); $$('#sx-wd i').forEach(function (d, i) { d.classList.toggle('on', i <= k % WM.length); }); k++; }
  tick(); S.wt = setInterval(tick, 4000);
}
async function generate() {
  if (S.busy || Date.now() < S.cool) return;
  var topic = $('#sx-topic').value.trim(), fs = okFiles(), text = fs.map(function (f) { return f.text; }).join('\n\n').replace(/\s+/g, ' ').trim().slice(0, 100000);
  if (topic.length < 3 && text.length < 80) { status('Avval taqdimot mavzusini yozing.', true); return; }
  S.busy = true; status(''); S.ctl = window.AbortController ? new AbortController() : null; wait(true);
  try {
    var d = await api('/api/generate-slides', { topic: topic, text: text, request: $('#sx-req').value.trim(), count: S.count, web: S.web }, S.ctl && S.ctl.signal);
    if (!d.slides || d.slides.length < 3) throw Error('Taqdimot bo’sh qaytdi. Qayta urinib ko’ring.');
    d.slides.forEach(cleanSlide);
    S.deck = { id: 'd' + Date.now(), title: d.title || topic || 'Taqdimot', topic: topic, topicEn: d.topicEn || '', theme: S.theme, sources: d.sources || [], web: !!d.webSearchUsed, slides: d.slides.map(function (s) { s.image = null; return s; }) };
    S.cur = 0; S.blob = null; S.gid++; wait(false); showEditor(); saveDraft();
    if (window.confetti) confetti(innerWidth / 2, innerHeight * .3, 30);
    if (S.web && !d.webSearchUsed) status('Internet qidiruvi ishlamadi — taqdimot umumiy bilim asosida tayyorlandi. Faktlarni tekshirib chiqing.');
    loadImages();
  } catch (e) {
    wait(false);
    if (e && e.name === 'AbortError') status('Bekor qilindi');
    else { status(e && e.message ? e.message : 'Aloqa xatosi. Internetni tekshirib, qayta urinib ko’ring.', true); if (e && e.retry > 0) setCool(e.retry); }
  } finally { S.busy = false; S.ctl = null; upBtn(); }
}

function txt1(x) {
  if (typeof x === 'string') return x;
  if (x && typeof x === 'object') { var a = x.title || x.term || x.h || x.name || '', b = x.text || x.description || x.t || x.explanation || ''; return [a, b].filter(function (v) { return typeof v === 'string' && v; }).join(': '); }
  return x == null ? '' : String(x);
}
function cleanSlide(s) {
  s.lead = txt1(s.lead); s.example = txt1(s.example);
  s.bullets = (s.bullets || []).map(txt1).filter(Boolean);
  s.groups = (s.groups || []).map(function (g) { return { title: txt1(g.title), bullets: (g.bullets || []).map(txt1).filter(Boolean) }; });
  s.steps = (s.steps || []).map(function (q) { return { title: txt1(q.title), text: txt1(q.text) }; });
  if (s.stat && typeof s.stat === 'object') s.stat = { value: txt1(s.stat.value), label: txt1(s.stat.label) };
  if (s.table && typeof s.table === 'object') s.table = { head: (s.table.head || []).map(txt1), rows: (s.table.rows || []).map(function (r) { return (r || []).map(txt1); }) }; else s.table = null;
  if (s.chart && typeof s.chart === 'object') s.chart = { kind: s.chart.kind === 'line' ? 'line' : 'bar', labels: (s.chart.labels || []).map(txt1), series: (s.chart.series || []).map(function (q) { return { name: txt1(q.name), values: (q.values || []).map(Number) }; }), unit: txt1(s.chart.unit), note: txt1(s.chart.note) }; else s.chart = null;
}
/* Muharrir uchun oddiy matn ko'rinishi */
function tableToText(t) { t = t || { head: [], rows: [] }; return [t.head].concat(t.rows || []).map(function (r) { return (r || []).join(' | '); }).join('\n'); }
function textToTable(v) {
  var rows = v.split('\n').map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); }).filter(function (r) { return r.some(Boolean); });
  if (!rows.length) return { head: [], rows: [] };
  var n = Math.max(2, Math.min(4, rows[0].length));
  rows = rows.map(function (r) { r = r.slice(0, n); while (r.length < n) r.push(''); return r; });
  return { head: rows[0], rows: rows.slice(1, 6) };
}
function chartToText(c) { c = c || { labels: [], series: [] }; return 'Belgilar: ' + (c.labels || []).join(', ') + '\n' + (c.series || []).map(function (q) { return (q.name || 'Qator') + ': ' + (q.values || []).join(', '); }).join('\n'); }
function textToChart(v, old) {
  var lines = v.split('\n').map(function (l) { return l.trim(); }).filter(Boolean), c = { kind: (old && old.kind) || 'bar', labels: [], series: [], unit: (old && old.unit) || '', note: (old && old.note) || '' };
  lines.forEach(function (l, i) {
    var k = l.indexOf(':'); if (k < 0) return; var name = l.slice(0, k).trim(), vals = l.slice(k + 1).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (i === 0) c.labels = vals.slice(0, 7); else c.series.push({ name: name, values: vals.map(function (x) { var n = parseFloat(x.replace(',', '.')); return isFinite(n) ? n : 0; }) });
  });
  c.series = c.series.slice(0, 3).map(function (q) { var v2 = q.values.slice(0, c.labels.length); while (v2.length < c.labels.length) v2.push(0); return { name: q.name, values: v2 }; });
  return c;
}
function slideText(s, deck) { return (deck.topic + ' ' + (s.title || '') + ' ' + (s.lead || '') + ' ' + pts(s).join(' ')).toLowerCase().replace(/[’'ʻʼ`‘]/g, ''); }
function queryInText(q, text) {
  var w = String(q || '').toLowerCase().match(/[a-z]{4,}/g) || [];
  var STOP = { portrait: 1, photo: 1, image: 1, historical: 1, modern: 1, building: 1, headquarters: 1 };
  w = w.filter(function (x) { return !STOP[x]; });
  if (!w.length) return false;
  return w.some(function (x) { return text.indexOf(x.slice(0, 5)) >= 0; });
}
/* ---------- Rasmlar ---------- */
async function fetchImages(queries, loose) {
  var d = await api('/api/slide-images', { queries: queries, loose: !!loose });
  return d.images || [];
}
async function loadImages() {
  var deck = S.deck, gid = S.gid; if (!S.imgs || !deck) return;
  var idx = []; deck.slides.forEach(function (s, i) { if (s.layout === 'cover' && !s.imageQuery && deck.topicEn) s.imageQuery = deck.topicEn; if ((s.layout === 'cover' || s.layout === 'concept' || s.layout === 'image') && s.imageQuery) idx.push(i); });
  if (idx.length > 6) { var pick = []; for (var k = 0; k < 6; k++) pick.push(idx[Math.round(k * (idx.length - 1) / 5)]); idx = pick; }
  var used = {}, q = idx.slice(), fails = 0, found = 0;
  S.imgBusy++; chip();
  async function work() {
    while (q.length) {
      var i = q.shift(), s = deck.slides[i];
      try {
        var qs = [s.imageQuery, s.imageAlt].filter(Boolean);
        var list = await fetchImages(qs);
        if (S.gid !== gid) return;
        s.cands = list;
        var c = list.filter(function (x) { return !used[x.url]; })[0];
        if (c) { s.image = c; used[c.url] = 1; found++; }
      } catch (e) { fails++; }
      if (S.deck === deck) { paintThumbs(); if (S.cur === i) { paintStage(); paintPanel(); } }
    }
  }
  await Promise.all([work(), work(), work()]);
  S.imgBusy = Math.max(0, S.imgBusy - 1); chip(); saveDraft();
  if (S.gid === gid && S.deck === deck) {
    if (!found) status('Mos rasm topilmadi — slaydlarga “Rasm qo’shish” orqali o’zingiz rasm tanlang.');
    paintAll();
  }
}
function chip() { var c = $('#sx-chip'); if (c) c.hidden = !S.imgBusy; }

/* ---------- Muharrir ---------- */
function showEditor() {
  var ed = $('#sx-ed'), d = S.deck;
  $('#sx-form').hidden = true; $('#sx-wait').hidden = true; ed.hidden = false;
  ed.innerHTML = '<div class="sx-etop"><input class="inp" id="sx-title" maxlength="120" aria-label="' + T('Taqdimot nomi') + '" value="' + esc(d.title) + '"><div class="sx-tl"><span class="lab">' + T('Uslub') + '</span>' +
    Object.keys(THEMES).map(function (k) { var t = THEMES[k]; return '<button type="button" class="sx-td" data-t="' + k + '" style="--a:#' + t.dk + ';--b:#' + t.acc + '" aria-label="' + esc(T(t.n)) + '" aria-pressed="' + (d.theme === k) + '"></button>'; }).join('') +
    '<span class="sx-chip" id="sx-chip" hidden><i class="axspin"></i>' + T('Rasmlar qidirilmoqda…') + '</span></div></div>' +
    '<div class="sx-stagew"><button class="sx-nav p" data-a="prev" aria-label="' + T('Oldingi') + '">‹</button><div class="sx-stage" id="sx-stage"></div><button class="sx-nav n" data-a="next" aria-label="' + T('Keyingi') + '">›</button></div>' +
    '<div class="sx-thumbs" id="sx-thumbs"></div><div class="sx-panel" id="sx-panel"></div><div id="sx-srcs"></div>' +
    '<div class="sx-bar"><button class="go alt" data-a="new" type="button">' + T('Yangi taqdimot') + '</button><button class="go" data-a="share" id="sx-share" type="button">↗ ' + T('Ulashish') + '</button><button class="cta" data-a="dl" id="sx-dl" type="button">⬇ ' + T('PowerPoint yuklab olish') + '</button></div>';
  paintAll(); chip(); window.scrollTo(0, 0);
}
function paintAll() { paintStage(); paintThumbs(); paintPanel(); paintSrcs(); }
function paintStage() {
  var s = S.deck.slides[S.cur]; $('#sx-stage').innerHTML = slideHTML(s);
  var p = $('#sx-ed [data-a=prev]'), n = $('#sx-ed [data-a=next]'); p.disabled = S.cur === 0; n.disabled = S.cur >= S.deck.slides.length - 1;
}
function paintThumbs() {
  var t = th(), box = $('#sx-thumbs');
  box.innerHTML = S.deck.slides.map(function (s, i) {
    return '<button type="button" class="sx-thumb" data-i="' + i + '" aria-current="' + (i === S.cur) + '" aria-label="' + esc(s.title) + '">' + slideHTML(s, t, i) + '</button>';
  }).join('');
  var cur = $('.sx-thumb[aria-current=true]', box); if (cur && cur.scrollIntoView) { try { box.scrollTo({ left: cur.offsetLeft - 40, behavior: 'smooth' }); } catch (e) {} }
}
function fld(label, inner) { return '<label class="sx-f"><span>' + T(label) + '</span>' + inner + '</label>'; }
function inp(f, v, ml) { return '<input class="inp" data-f="' + f + '" maxlength="' + (ml || 260) + '" value="' + esc(v || '') + '">'; }
function paintPanel() {
  var s = S.deck.slides[S.cur], L = s.layout, h = '', i = S.cur, n = S.deck.slides.length, mid = i >= 2;
  var eff = effLayout(s);
  h += fld(L === 'agenda' ? 'Sarlavha' : L === 'term' ? 'Atama' : 'Slayd sarlavhasi', '<input class="inp" data-f="title" maxlength="150" value="' + esc(s.title) + '">');
  if (L === 'map') h += fld('Markaziy tushuncha', inp('center', s.center, 60));
  if (L === 'stat') h += '<div class="sx-2"><div>' + fld('Katta raqam yoki so’z', '<input class="inp" data-k2="value" maxlength="24" value="' + esc((s.stat || {}).value || '') + '">') + fld('Raqam izohi', '<input class="inp" data-k2="label" maxlength="80" value="' + esc((s.stat || {}).label || '') + '">') + '</div></div>';
  if (L !== 'agenda') h += fld(L === 'cover' ? 'Kirish jumlasi' : L === 'term' ? 'Ta’rif' : 'Asosiy izoh', '<textarea class="inp" data-f="lead" maxlength="400" style="min-height:70px">' + esc(s.lead || '') + '</textarea>');
  if (L === 'agenda') h += fld('Reja bandlari (har qator — bitta band)', '<textarea class="inp" data-bl>' + esc((s.bullets || []).join('\n')) + '</textarea>');
  else if (L === 'comparison' || L === 'matrix') h += '<div class="sx-2">' + (L === 'matrix' ? [0, 1, 2, 3] : [0, 1]).map(function (j) { var g = (s.groups || [])[j] || { title: '', bullets: [] }; return '<div>' + fld((L === 'matrix' ? 'Blok ' : 'Tomon ') + (j + 1), '<input class="inp" data-g="' + j + '" data-k="title" value="' + esc(g.title) + '">') + '<textarea class="inp" data-g="' + j + '" data-k="bullets" aria-label="' + T('Bandlar') + '">' + esc((g.bullets || []).join('\n')) + '</textarea></div>'; }).join('') + '</div>';
  else if (L === 'table') h += fld('Jadval (har qator — bitta qator, ustunlar “ | ” bilan ajratiladi; birinchi qator — sarlavha)', '<textarea class="inp" data-tbl style="min-height:150px">' + esc(tableToText(s.table)) + '</textarea>');
  else if (L === 'chart') h += fld('Grafik ma’lumoti (1-qator: “Belgilar: a, b, c”; keyingi qatorlar: “Nomi: 1, 2, 3”)', '<textarea class="inp" data-chart style="min-height:130px">' + esc(chartToText(s.chart)) + '</textarea>') + fld('Grafik turi', '<select class="inp" data-ckind><option value="bar"' + ((s.chart || {}).kind !== 'line' ? ' selected' : '') + '>' + T('Ustunli') + '</option><option value="line"' + ((s.chart || {}).kind === 'line' ? ' selected' : '') + '>' + T('Chiziqli') + '</option></select>');
  else if (L === 'steps' || L === 'timeline' || L === 'map') h += '<div class="sx-2">' + (s.steps || []).map(function (q, j) { return '<div>' + fld((L === 'timeline' ? 'Sana / davr ' : L === 'map' ? 'Tugun ' : 'Bosqich ') + (j + 1), '<input class="inp" data-st="' + j + '" data-k="title" value="' + esc(q.title) + '">') + '<textarea class="inp" data-st="' + j + '" data-k="text" aria-label="' + T('Izoh') + '">' + esc(q.text) + '</textarea></div>'; }).join('') + '</div>';
  else if (L !== 'cover') h += fld('Tezislar (har qator — bitta band, “Sarlavha: tushuntirish” ko’rinishida)', '<textarea class="inp" data-bl style="min-height:130px">' + esc((s.bullets || []).join('\n')) + '</textarea>');
  if (L === 'term') h += fld('Misol (o’ng panelda)', '<textarea class="inp" data-f="example" maxlength="500" style="min-height:90px">' + esc(s.example || '') + '</textarea>');
  if (mid) {
    var opts = Object.keys(LNAMES).map(function (k) { return '<option value="' + k + '"' + (k === L ? ' selected' : '') + '>' + T(LNAMES[k]) + '</option>'; }).join('');
    h += fld('Slayd ko’rinishi', '<select class="inp" data-a="layout">' + opts + '</select>');
    if (eff !== L) h += '<p class="sx-hint">' + T('Bu ko’rinish uchun ma’lumot yetarli emas — hozircha oddiy ko’rinish ishlatilmoqda.') + '</p>';
  }
  if (L !== 'agenda' && L !== 'takeaway') {
    var im = s.image && s.image.url, uses = { cover: 1, concept: 1, image: 1 }[eff];
    h += '<div class="sx-f"><span>' + T('Rasm') + '</span><div class="sx-img">' + (im ? '<img src="' + esc(im) + '" alt="" referrerpolicy="no-referrer">' : '<div class="sx-noimg">🖼️</div>') + '<div class="sx-acts"><button type="button" class="sx-mini" data-a="pick">' + T(im ? 'Almashtirish' : '+ Rasm qo’shish') + '</button>' + (im ? '<button type="button" class="sx-mini red" data-a="noimg">' + T('Olib tashlash') + '</button>' : '') + '</div>' + (im ? '<small>' + esc((s.image.title || '') + (s.image.license ? ' · ' + s.image.license : '')) + '</small>' : '') + '</div>' + (!uses ? '<p class="sx-hint">' + T('Bu ko’rinishda rasm ko’rsatilmaydi (diagramma ishlatiladi).') + '</p>' : '') + '</div>';
  }
  h += fld('Ma’ruzachi uchun matn (slaydda ko’rinmaydi)', '<textarea class="inp" data-f="notes" style="min-height:90px">' + esc(s.notes || '') + '</textarea>');
  h += '<div class="sx-acts"><button type="button" class="sx-mini" data-a="up"' + (i < 3 ? ' disabled' : '') + '>↑ ' + T('Oldinga') + '</button><button type="button" class="sx-mini" data-a="down"' + (i < 2 || i >= n - 1 ? ' disabled' : '') + '>↓ ' + T('Keyinga') + '</button><button type="button" class="sx-mini" data-a="add">+ ' + T('Slayd qo’shish') + '</button><button type="button" class="sx-mini red" data-a="del"' + (i === 0 || n <= 4 ? ' disabled' : '') + '>🗑 ' + T('O’chirish') + '</button></div>';
  $('#sx-panel').innerHTML = h;
}
function paintSrcs() {
  var src = S.deck.sources || [], box = $('#sx-srcs');
  box.innerHTML = src.length ? '<details class="sx-srcs"><summary>' + T('Manbalar') + ' (' + src.length + ')</summary>' + src.map(function (x) { return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.title || x.url) + '</a>'; }).join('') + '</details>' : '';
}
function touch() { S.dirty = true; S.blob = null; saveDraft(); }
function bindEditor() {
  var ed = $('#sx-ed');
  ed.addEventListener('input', function (e) {
    var t = e.target, s = S.deck && S.deck.slides[S.cur]; if (!s) return;
    if (t.id === 'sx-title') { S.deck.title = t.value; touch(); return; }
    if (t.dataset.k2) { s.stat = s.stat || { value: '', label: '' }; s.stat[t.dataset.k2] = t.value; }
    else if (t.dataset.f) s[t.dataset.f] = t.value;
    else if (t.hasAttribute('data-tbl')) s.table = textToTable(t.value);
    else if (t.hasAttribute('data-chart')) s.chart = textToChart(t.value, s.chart);
    else if (t.hasAttribute('data-ckind')) { s.chart = s.chart || textToChart('', null); s.chart.kind = t.value; }
    else if (t.hasAttribute('data-bl')) s.bullets = t.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 6);
    else if (t.dataset.g != null && t.dataset.g !== '') { var g = (s.groups = s.groups || [])[+t.dataset.g] || (s.groups[+t.dataset.g] = { title: '', bullets: [] }); if (t.dataset.k === 'title') g.title = t.value; else g.bullets = t.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4); }
    else if (t.dataset.st != null && t.dataset.st !== '') { var q = s.steps[+t.dataset.st]; if (q) q[t.dataset.k] = t.value; }
    else return;
    paintStage(); paintThumbs(); touch();
  });
  ed.addEventListener('change', function (e) { var t = e.target; if (t.dataset && t.dataset.a === 'layout' && S.deck) { convertLayout(S.deck.slides[S.cur], t.value); paintAll(); touch(); } });
  ed.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a],[data-i],[data-t]'); if (!b || !S.deck || b.tagName === 'SELECT') return;
    var d = S.deck, s = d.slides[S.cur], a = b.dataset.a;
    if (b.dataset.i != null && !a) { S.cur = +b.dataset.i; paintStage(); paintThumbs(); paintPanel(); return; }
    if (b.dataset.t && !a) { d.theme = b.dataset.t; $$('#sx-ed .sx-td').forEach(function (p) { p.setAttribute('aria-pressed', p === b); }); paintStage(); paintThumbs(); touch(); return; }
    if (a === 'prev' || a === 'next') { S.cur = Math.max(0, Math.min(d.slides.length - 1, S.cur + (a === 'next' ? 1 : -1))); paintStage(); paintThumbs(); paintPanel(); return; }
    if (a === 'noimg') { s.image = null; paintAll(); touch(); return; }
    if (a === 'pick') { openPick(S.cur); return; }
    if (a === 'up' || a === 'down') { var j = S.cur + (a === 'up' ? -1 : 1); if (j < 2 || j >= d.slides.length) return; var tmp = d.slides[j]; d.slides[j] = s; d.slides[S.cur] = tmp; S.cur = j; paintAll(); touch(); return; }
    if (a === 'add') { d.slides.splice(S.cur + 1, 0, { layout: 'concept', title: 'Yangi slayd', lead: '', bullets: ['Birinchi fikr: tushuntirish yozing', 'Ikkinchi fikr: tushuntirish yozing'], groups: [], steps: [], example: '', stat: null, center: '', notes: '', imageQuery: '', imageAlt: '', image: null, sources: [] }); S.cur++; paintAll(); touch(); return; }
    if (a === 'del') { if (S.cur === 0 || d.slides.length <= 4) return; d.slides.splice(S.cur, 1); S.cur = Math.min(S.cur, d.slides.length - 1); paintAll(); touch(); return; }
    if (a === 'new') { var go = function () { S.deck = null; S.blob = null; S.gid++; try { localStorage.removeItem(DKEY); } catch (x) {} $('#sx-ed').hidden = true; $('#sx-ed').innerHTML = ''; $('#sx-form').hidden = false; status(''); drawDraft(); upBtn(); window.scrollTo(0, 0); }; if (B.ask) B.ask('Yangi taqdimot?', 'Joriy taqdimot o’chiriladi. PowerPoint faylini yuklab olganmisiz?', 'Davom etish', go); else go(); return; }
    if (a === 'dl') { exportDeck(false); return; }
    if (a === 'share') { exportDeck(true); return; }
  });
}

/* ---------- Rasm tanlash oynasi ---------- */
function openPick(i) {
  var s = S.deck.slides[i], deck = S.deck; S.pickIdx = i;
  var ov = document.createElement('div'); ov.className = 'sx-pick'; ov.id = 'sx-pick';
  ov.innerHTML = '<div class="sx-pk" role="dialog" aria-label="' + T('Rasm tanlash') + '"><div class="sx-pq"><input class="inp" id="sx-pqi" maxlength="100" placeholder="' + T('Inglizcha qidiring: masalan, plant cell diagram') + '" value="' + esc(s.imageQuery || deck.topicEn || '') + '"><button class="go" id="sx-pqb" type="button">' + T('Qidirish') + '</button></div><p class="sx-hint">' + T('Rasmlar Pexels, Pixabay va Wikimedia Commons’dan (bepul litsenziya). Inglizcha so’rov aniqroq natija beradi.') + '</p><div class="sx-pg" id="sx-pg"></div><button class="go alt" id="sx-pqc" type="button">' + T('Yopish') + '</button></div>';
  document.body.appendChild(ov);
  function grid(list) {
    var g = $('#sx-pg', ov); g.innerHTML = list.length ? list.map(function (x, k) { return '<button type="button" data-k="' + k + '" class="' + (s.image && s.image.url === x.url ? 'on' : '') + '" title="' + esc(x.title) + '"><img src="' + esc(x.url) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></button>'; }).join('') : '<p class="sx-hint">' + T('Rasm topilmadi. Boshqa so’z bilan qidiring.') + '</p>';
    ov._list = list;
  }
  grid(s.cands || []);
  async function search() {
    var q = $('#sx-pqi', ov).value.trim(); if (!q) return;
    $('#sx-pg', ov).innerHTML = '<p class="sx-hint">' + T('Qidirilmoqda…') + '</p>';
    try { var list = await fetchImages([q], true); s.cands = list; grid(list); } catch (e) { $('#sx-pg', ov).innerHTML = '<p class="sx-hint">' + esc(e.message || 'Qidiruv ishlamadi') + '</p>'; }
  }
  if (!(s.cands || []).length) search();
  $('#sx-pqb', ov).onclick = search;
  $('#sx-pqi', ov).addEventListener('keydown', function (e) { if (e.key === 'Enter') search(); });
  var close = function () { ov.remove(); S.pickIdx = -1; };
  $('#sx-pqc', ov).onclick = close;
  ov.addEventListener('click', function (e) {
    if (e.target === ov) { close(); return; }
    var b = e.target.closest('[data-k]'); if (!b || !ov._list) return;
    var c = ov._list[+b.dataset.k]; if (!c) return;
    s.image = c; if (s.layout === 'cover' || s.layout === 'concept' || s.layout === 'image') { /* ko'rinish saqlanadi */ }
    close(); paintAll(); touch();
  });
}

/* ---------- PowerPoint ---------- */
var imgCache = {};
async function cropData(url, w, h) {
  var key = url + '|' + w + 'x' + h; if (imgCache[key]) return imgCache[key];
  var blob;
  try { var r = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' }); if (!r.ok) throw Error('img'); blob = await r.blob(); }
  catch (e0) { /* CORS yoki tarmoq xatosi: server orqali olamiz */
    var pr = await fetch('/api/slide-images', { method: 'POST', headers: await authH(), body: JSON.stringify({ proxy: url }) }); if (!pr.ok) throw Error('img'); blob = await pr.blob();
  }
  var bmp;
  if (window.createImageBitmap) bmp = await createImageBitmap(blob);
  else bmp = await new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(blob); });
  var sw = bmp.width || bmp.naturalWidth, sh = bmp.height || bmp.naturalHeight, tw = Math.round(Math.min(1400, w * 110)), thh = Math.round(tw * h / w), sr = sw / sh, tr = tw / thh, cx, cy, cw, ch;
  if (sr > tr) { ch = sh; cw = sh * tr; cx = (sw - cw) / 2; cy = 0; } else { cw = sw; ch = sw / tr; cx = 0; cy = (sh - ch) * .3; }
  var c = document.createElement('canvas'); c.width = tw; c.height = thh; c.getContext('2d').drawImage(bmp, cx, cy, cw, ch, 0, 0, tw, thh);
  return imgCache[key] = c.toDataURL('image/jpeg', .85);
}
async function makePptx() {
  var d = S.deck, t = th(d);
  await window.XT.lib(PPTX_URL);
  var C = window.PptxGenJS || window.pptxgen || window.pptxgenjs; if (C && C.default) C = C.default;
  var pptx = new C(), SHP = pptx.ShapeType || C.ShapeType || {}, RECT = SHP.rect || 'rect', ROUND = SHP.roundRect || 'roundRect', ELL = SHP.ellipse || 'ellipse', LINE = SHP.line || 'line';
  pptx.layout = 'LAYOUT_WIDE'; pptx.author = 'InterDars'; pptx.title = d.title; pptx.theme = { headFontFace: t.hf, bodyFontFace: t.bf, lang: 'uz-UZ' };
  var scenes = d.slides.map(function (s, i) { return buildScene(s, t, i); });
  var crops = {};
  await Promise.all([].concat.apply([], scenes.map(function (sc, i) {
    return sc.ops.filter(function (o) { return o.k === 'i'; }).map(function (o) {
      return cropData(o.u, o.w, o.h).then(function (data) { crops[i + '|' + o.u + '|' + o.w + 'x' + o.h] = data; }).catch(function () { });
    });
  })));
  d.slides.forEach(function (s, i) {
    var sc = scenes[i], sl = pptx.addSlide(), L = effLayout(s);
    sl.background = { color: sc.bg };
    sc.ops.forEach(function (o) {
      var fill;
      if (o.k === 'r' || o.k === 'e') {
        fill = { color: o.c, transparency: Math.round((1 - o.a) * 100) };
        var opt = { x: o.x, y: o.y, w: o.w, h: o.h, line: { color: o.c, transparency: 100 }, fill: fill };
        if (o.k === 'r' && o.r) { opt.rectRadius = Math.min(o.r, Math.min(o.w, o.h) / 2); sl.addShape(ROUND, opt); }
        else sl.addShape(o.k === 'e' ? ELL : RECT, opt);
      } else if (o.k === 'l') {
        var dx = o.x2 - o.x1, dy = o.y2 - o.y1, lo = { x: Math.min(o.x1, o.x2), y: Math.min(o.y1, o.y2), w: Math.abs(dx) || .001, h: Math.abs(dy) || .001, line: { color: o.c, width: o.wp } };
        if (dx * dy < 0) lo.flipV = true;
        sl.addShape(LINE, lo);
      } else if (o.k === 'i') {
        var data = crops[i + '|' + o.u + '|' + o.w + 'x' + o.h];
        if (data) sl.addImage({ data: data, x: o.x, y: o.y, w: o.w, h: o.h });
        else sl.addShape(RECT, { x: o.x, y: o.y, w: o.w, h: o.h, line: { color: t.soft, transparency: 100 }, fill: { color: t.soft } });
      } else if (o.k === 't') {
        var runs = [], al = { l: 'left', c: 'center', r: 'right' }[o.al];
        o.paras.forEach(function (p, pi) {
          p.runs.forEach(function (r, ri) {
            if (!r.t) return;
            var last = ri === p.runs.length - 1;
            runs.push({ text: r.t, options: { fontSize: p.pt, bold: !!(r.b || p.b), italic: !!(r.i || p.i), color: p.c, fontFace: p.f === 'h' ? t.hf : t.bf, breakLine: last && pi < o.paras.length - 1, align: al, paraSpaceAfter: p.gap, lineSpacingMultiple: o.lh } });
          });
        });
        if (runs.length) sl.addText(runs, { x: o.x, y: o.y, w: o.w, h: o.h, margin: 0, valign: { t: 'top', m: 'middle', b: 'bottom' }[o.va], fit: 'none', wrap: true });
      }
    });
    var notes = [s.notes || ''];
    if (s.image && s.image.url) notes.push('Rasm: ' + (s.image.title || '') + (s.image.artist ? ' — ' + s.image.artist : '') + (s.image.license ? ' (' + s.image.license + ')' : '') + (s.image.page ? ' ' + s.image.page : ''));
    if (i === d.slides.length - 1 && (d.sources || []).length) notes.push('Manbalar:\n' + d.sources.map(function (x) { return '- ' + (x.title || '') + ' ' + x.url; }).join('\n'));
    notes = notes.filter(Boolean).join('\n\n'); if (notes) sl.addNotes(notes);
  });
  return pptx.write({ outputType: 'blob' });
}
function fileName() { return (S.deck.title || 'taqdimot').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80) + '.pptx'; }
function saveBlob(blob) { var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1500); }
var PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
function shareBlob(blob) {
  /* Muhim: bu funksiya bosishdan keyin await'siz, darhol chaqirilishi kerak (brauzer "foydalanuvchi bosdi" belgisini tez o'chiradi). */
  var file = new File([blob], fileName(), { type: PPTX_MIME });
  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: S.deck.title });
  return Promise.reject({ name: 'NoShare' });
}
function resetShareBtn() { var b = $('#sx-share'); if (b) { b.innerHTML = '↗ ' + T('Ulashish'); b.classList.remove('cta'); b.disabled = false; } }
async function exportDeck(share) {
  var bt = $(share ? '#sx-share' : '#sx-dl'), old = bt.innerHTML; status('');
  /* Fayl allaqachon tayyor bo'lsa — darhol ulashamiz */
  if (share && S.blob) {
    try { await shareBlob(S.blob); status('Ulashildi.'); }
    catch (e) {
      if (e && e.name === 'AbortError') status('Ulashish bekor qilindi');
      else if (e && e.name === 'NoShare') { saveBlob(S.blob); status('Bu brauzer faylni bevosita ulashmaydi — taqdimot yuklab olindi. Uni kerakli ilovada ulashing.'); }
      else { saveBlob(S.blob); status('Ulashib bo’lmadi — taqdimot yuklab olindi. Uni kerakli ilovada ulashing.'); }
    }
    resetShareBtn(); return;
  }
  bt.disabled = true; bt.innerHTML = '<i class="axspin" style="display:inline-block;vertical-align:middle;width:16px;height:16px;border-width:2px"></i> ' + T('Tayyorlanmoqda…');
  var blob;
  try { blob = S.blob || await makePptx(); S.blob = blob; }
  catch (e) {
    status('PowerPoint yaratib bo’lmadi: ' + ((e && e.message) || 'kutubxona yuklanmadi') + '. Internetni tekshirib, qayta urinib ko’ring.', true);
    bt.disabled = false; bt.innerHTML = old; return;
  }
  if (!share) { saveBlob(blob); status('Taqdimot yuklab olindi.'); bt.disabled = false; bt.innerHTML = old; return; }
  /* Ulashish: tayyorlash uzoq davom etgani uchun brauzer ruxsat bermasligi mumkin — shunda ikkinchi bosishni so'raymiz */
  try { await shareBlob(blob); status('Ulashildi.'); bt.disabled = false; bt.innerHTML = old; }
  catch (e) {
    if (e && e.name === 'AbortError') { status('Ulashish bekor qilindi'); bt.disabled = false; bt.innerHTML = old; }
    else if (e && e.name === 'NotAllowedError') {
      bt.disabled = false; bt.classList.add('cta'); bt.innerHTML = '↗ ' + T('Tayyor — ulashish uchun bosing');
      status('Taqdimot tayyor. Ulashish uchun yana bir marta bosing.');
    } else {
      saveBlob(blob); status('Bu brauzer faylni bevosita ulashmaydi — taqdimot yuklab olindi. Uni kerakli ilovada ulashing.');
      bt.disabled = false; bt.innerHTML = old;
    }
  }
}

/* ---------- Tashqi API ---------- */
window.SlidesApp = {
  open: function () { mount(); if (!S.deck && $('#sx-wait').hidden) { $('#sx-form').hidden = false; drawDraft(); upBtn(); } window.scrollTo(0, 0); }
};
})();
