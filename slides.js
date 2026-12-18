/* Metodify — AI taqdimot tayyorlash sahifasi.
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
  maktab: { n: 'Rangli sinf', bg: 'F6F5F1', ink: '2B2A33', dk: '6E58B8', acc: 'F1922E', acc2: '86C9CF', soft: 'E3F1F2', lt: 'F6D58A', tc: 'C8661A', ttl: 'F1922E', onacc: '2B2A33', cv: 'cute', fr: 1, hf: 'Trebuchet MS', bf: 'Calibri', mot: ['dots', 'squig', 'plus'] },
  eskiz: { n: 'Eskiz', bg: 'FBF5E9', ink: '2E2A35', dk: 'D95F45', acc: 'F08A5D', acc2: '3FA796', soft: 'F3E7D3', lt: 'F6C98B', tc: 'C4492F', onacc: '2E2A35', cv: 'hand', hf: 'Trebuchet MS', bf: 'Calibri', mot: ['blob', 'squig', 'dots'] },
  yorqin: { n: 'Yorqin', bg: 'FFFFFF', ink: '1F1B3A', dk: 'D81B60', acc: 'FF5C8D', acc2: 'FFB300', soft: 'FDE4EC', lt: 'FFC2D6', tc: 'C2185B', onacc: 'FFFFFF', cv: 'block', hf: 'Trebuchet MS', bf: 'Calibri', mot: ['tri', 'dots', 'burst'] },
  romanfreska: { n: 'Roman fresco', bg: 'EFE8DB', ink: '182342', dk: '152D6B', acc: 'E8B52C', acc2: '263E7B', soft: 'E5D7C0', lt: 'F8F2E7', tc: '334777', hf: 'Georgia', bf: 'Calibri', art: 'template-roman-fresco.png', mot: ['columns', 'dots', 'rings'] },
  macchiato: { n: 'Muted macchiato', bg: 'F5E9E1', ink: '40231F', dk: '692F29', acc: 'A85E48', acc2: 'CC9875', soft: 'EBD5C8', lt: 'F6E2D5', tc: '74392F', onacc: 'FFFFFF', art: 'template-macchiato.png', design: 'macchiato', hf: 'Trebuchet MS', bf: 'Calibri', mot: ['bars', 'stripes', 'dots'] },
  bahor: { n: 'Bahor', bg: 'F3FAEF', ink: '1B3A26', dk: '1F7A45', acc: '4CC074', acc2: 'F4B400', soft: 'DCF1D5', lt: 'B7E6BF', tc: '1F7A45', onacc: '0B2E1A', cv: 'light', hf: 'Georgia', bf: 'Calibri', mot: ['leaf', 'hills', 'dots'] },
  shirin: { n: 'Shirin', bg: 'FFF3EA', ink: '4A2A22', dk: 'D9532A', acc: 'FF8A5B', acc2: '2EC4B6', soft: 'FFE0CF', lt: 'FFC2A6', tc: 'C2410C', onacc: '3A1D14', cv: 'center', hf: 'Century Gothic', bf: 'Calibri', mot: ['burst', 'tri', 'slash'] },
  binafsha: { n: 'Binafsha', bg: 'F6F3FF', ink: '2E2354', dk: '6D4FD8', acc: '9B7BFF', acc2: 'FF6FAE', soft: 'E7E0FF', lt: 'CFC3FF', tc: '5B3FC4', onacc: 'FFFFFF', cv: 'light', hf: 'Cambria', bf: 'Calibri', mot: ['rings', 'plus', 'blob'] },
  fluorescent: { n: 'Fluorescent', bg: 'FFFFFF', ink: '101010', dk: '454677', acc: '8199DF', acc2: '8ED9CD', soft: 'EBE5F8', lt: 'F8D8CB', tc: '48477E', onacc: 'FFFFFF', design: 'fluorescent', hf: 'Lilita One', bf: 'Calibri', mot: ['dots', 'rings', 'wave'] },
};
var CATS = [['umumiy', 'Umumiy'], ['tarix', 'Tarix'], ['biznes', 'Biznes'], ['sport', 'Sport'], ['iqtisod', 'Iqtisodiyot'], ['aniq', 'Aniq fanlar'], ['tabiat', 'Tabiat'], ['minimal', 'Minimalistik'], ['zamonaviy', 'Zamonaviy'], ['texno', 'Texnologiya']];
Object.keys(THEMES).forEach(function (k) { THEMES[k].cat = 'umumiy'; });
function addT(cat, k, o) { o.cat = cat; THEMES[k] = o; }
/* Tarix */
addT('tarix', 'qadimiy', { n: 'Qadimiy', bg: 'F4EAD5', ink: '2B2118', dk: '4A2F18', acc: 'B07D2B', acc2: '8C2F28', soft: 'EBDDBF', lt: 'E3C98A', tc: '7A2A22', onacc: 'FFFFFF', cv: 'frame', hf: 'Palatino Linotype', bf: 'Constantia', mot: ['columns', 'rings', 'dots'] });
addT('tarix', 'registon', { n: 'Registon', bg: 'F6F2E7', ink: '10252B', dk: '0E5E6F', acc: 'D4A017', acc2: 'C2572B', soft: 'E6EFEC', lt: 'F0D98A', tc: '0E5E6F', onacc: '10252B', cv: 'photo', pbg: 1, hf: 'Georgia', bf: 'Calibri', mot: ['rings', 'quarter', 'dots'] });
addT('tarix', 'arxiv', { n: 'Arxiv', bg: '1E1A17', ink: 'EFE6D6', dk: '2A2420', acc: 'C9A15B', acc2: '8F5B3F', soft: '2D2722', lt: 'E3C98A', tc: 'D8B26E', onacc: '1E1A17', cv: 'minimal', dc: 'min', hf: 'Garamond', bf: 'Georgia', mot: ['columns', 'dots', 'rings'] });
/* Biznes */
addT('biznes', 'korporativ', { n: 'Korporativ', bg: 'F7F8FA', ink: '0F172A', dk: '0B2545', acc: '1AA6B7', acc2: 'F2A33A', soft: 'E6EBF2', lt: 'B7E4EA', tc: '0B2545', onacc: 'FFFFFF', cv: 'split', hf: 'Segoe UI', bf: 'Calibri', mot: ['bars', 'grid', 'dots'] });
addT('biznes', 'startap', { n: 'Startap', bg: 'FFFFFF', ink: '111827', dk: '3730A3', acc: 'F43F5E', acc2: 'FBBF24', soft: 'EEF0FF', lt: 'C7CBFF', tc: '3730A3', onacc: 'FFFFFF', cv: 'band', hf: 'Century Gothic', bf: 'Calibri', mot: ['tri', 'dots', 'plus'] });
addT('biznes', 'premium', { n: 'Premium', bg: '14120F', ink: 'F5EFE0', dk: '0B0A08', acc: 'C8A24B', acc2: '8A6D2B', soft: '26221B', lt: 'E8CF86', tc: 'E0BE6A', onacc: '14120F', cv: 'frame', hf: 'Georgia', bf: 'Calibri', mot: ['rings', 'dots', 'quarter'] });
/* Sport */
addT('sport', 'stadion', { n: 'Stadion', bg: 'F2F7F0', ink: '0B1F17', dk: '0B3D2E', acc: '22C55E', acc2: 'FACC15', soft: 'DDEFD9', lt: 'A7E3B6', tc: '0B3D2E', onacc: '0B1F17', cv: 'photo', pbg: 1, hf: 'Impact', bf: 'Arial', mot: ['stripes', 'burst', 'dots'] });
addT('sport', 'energiya', { n: 'Energiya', bg: '111111', ink: 'FFFFFF', dk: '1B1B1B', acc: 'FF5A1F', acc2: 'FFD400', soft: '232323', lt: 'FFB07A', tc: 'FF7A3D', onacc: '111111', cv: 'photo', pbg: 1, hf: 'Impact', bf: 'Arial', mot: ['stripes', 'slash', 'tri'] });
addT('sport', 'chempion', { n: 'Chempion', bg: 'FFFFFF', ink: '0B1B3F', dk: '0B2A6F', acc: 'E11D48', acc2: 'FACC15', soft: 'E8EDFA', lt: 'F8B4C2', tc: 'C81540', onacc: 'FFFFFF', cv: 'split', hf: 'Century Gothic', bf: 'Calibri', mot: ['slash', 'tri', 'dots'] });
/* Iqtisodiyot */
addT('iqtisod', 'moliya', { n: 'Moliya', bg: 'F4F7F5', ink: '0B2620', dk: '0F3D33', acc: '2E9E6B', acc2: 'D9A441', soft: 'E0EEE7', lt: 'B5E0C8', tc: '0F5C46', onacc: 'FFFFFF', cv: 'split', hf: 'Cambria', bf: 'Calibri', mot: ['bars', 'grid', 'dots'] });
addT('iqtisod', 'bozor', { n: 'Bozor', bg: 'FFFBF2', ink: '1B2A3F', dk: '1E3A5F', acc: 'E8833A', acc2: '2A9D8F', soft: 'FBEBD3', lt: 'F7CFA0', tc: 'B85A17', onacc: '1B2A3F', cv: 'band', hf: 'Trebuchet MS', bf: 'Calibri', mot: ['bars', 'wave', 'plus'] });
addT('iqtisod', 'kapital', { n: 'Kapital', bg: '0C1B2E', ink: 'E8EEF7', dk: '08121F', acc: 'F5B942', acc2: '4ADE80', soft: '14283F', lt: 'FFD98A', tc: 'F5B942', onacc: '0C1B2E', cv: 'minimal', dc: 'min', hf: 'Cambria', bf: 'Calibri', mot: ['bars', 'grid', 'dots'] });
/* Aniq fanlar */
addT('aniq', 'formula', { n: 'Formula', bg: 'F7F9FC', ink: '1B2430', dk: '24408E', acc: '3B82F6', acc2: 'F59E0B', soft: 'E4ECF9', lt: 'BFD6FB', tc: '24408E', onacc: 'FFFFFF', cv: 'minimal', hf: 'Cambria', bf: 'Calibri', mot: ['grid', 'rings', 'quarter'] });
addT('aniq', 'laboratoriya', { n: 'Laboratoriya', bg: 'F1FAF8', ink: '0C2F2E', dk: '0F5C5A', acc: '14B8A6', acc2: 'F97316', soft: 'D8F0EC', lt: 'A5E6DC', tc: '0F5C5A', onacc: '0C2F2E', cv: 'center', hf: 'Trebuchet MS', bf: 'Calibri', mot: ['rings', 'dots', 'plus'] });
addT('aniq', 'kosmos', { n: 'Kosmos', bg: '0B1026', ink: 'E6E9FF', dk: '060A1A', acc: '7C83FF', acc2: '22D3EE', soft: '161D44', lt: 'C3C7FF', tc: 'A5ABFF', onacc: '0B1026', cv: 'photo', pbg: 1, hf: 'Century Gothic', bf: 'Calibri', mot: ['rings', 'dots', 'burst'] });
/* Tabiat */
addT('tabiat', 'ormon', { n: 'O’rmon', bg: 'EEF4E8', ink: '14281A', dk: '1D4D2B', acc: '5E9C4B', acc2: 'C98F3E', soft: 'DCE9D0', lt: 'B9D8A8', tc: '1D4D2B', onacc: 'FFFFFF', cv: 'photo', pbg: 1, hf: 'Georgia', bf: 'Calibri', mot: ['leaf', 'hills', 'topo'] });
addT('tabiat', 'toglar', { n: 'Tog’lar', bg: 'F4F1EC', ink: '232C32', dk: '3B4A54', acc: '6B8E9B', acc2: 'D98E5A', soft: 'E7E2D9', lt: 'C5D3D8', tc: '3B4A54', onacc: 'FFFFFF', cv: 'photo', pbg: 1, hf: 'Palatino Linotype', bf: 'Calibri', mot: ['hills', 'topo', 'tri'] });
addT('tabiat', 'sahro', { n: 'Sahro', bg: 'FBF1E1', ink: '3A2412', dk: '7A4A22', acc: 'D9893B', acc2: '4F7F4B', soft: 'F4E0C2', lt: 'EDC48F', tc: '8A4F1D', onacc: '3A2412', cv: 'band', hf: 'Georgia', bf: 'Calibri', mot: ['hills', 'wave', 'dots'] });
/* Minimalistik */
addT('minimal', 'oq', { n: 'Oq varaq', bg: 'FFFFFF', ink: '111111', dk: '111111', acc: 'E5484D', acc2: '9CA3AF', soft: 'F3F4F6', lt: 'D1D5DB', tc: '111111', onacc: 'FFFFFF', cv: 'minimal', dc: 'min', hf: 'Georgia', bf: 'Calibri', mot: ['dots', 'plus', 'wave'] });
addT('minimal', 'grafit', { n: 'Grafit', bg: 'F2F2F0', ink: '1F1F1F', dk: '2B2B2B', acc: '4B5563', acc2: 'A3A3A3', soft: 'E4E4E1', lt: 'C9C9C5', tc: '2B2B2B', onacc: 'FFFFFF', cv: 'minimal', dc: 'min', hf: 'Century Gothic', bf: 'Calibri', mot: ['dots', 'plus', 'wave'] });
addT('minimal', 'qum', { n: 'Sokin', bg: 'F5EFE6', ink: '3B332B', dk: '3B332B', acc: 'A67C52', acc2: 'CBB79B', soft: 'EBE2D3', lt: 'DCCDB5', tc: '6B4F33', onacc: 'FFFFFF', cv: 'frame', dc: 'min', hf: 'Palatino Linotype', bf: 'Calibri', mot: ['dots', 'wave', 'plus'] });
/* Zamonaviy */
addT('zamonaviy', 'aurora', { n: 'Aurora', bg: '100B2B', ink: 'F3F0FF', dk: '1A1240', acc: 'FF4D8D', acc2: '5B8DEF', soft: '21184F', lt: 'FFB3D0', tc: 'FF8DB7', onacc: 'FFFFFF', cv: 'photo', pbg: 1, hf: 'Century Gothic', bf: 'Calibri', mot: ['blob', 'rings', 'dots'] });
addT('zamonaviy', 'neo', { n: 'Neo', bg: 'FFF4D6', ink: '111111', dk: '111111', acc: 'FF5C39', acc2: '2D6BFF', soft: 'FFE7A3', lt: 'FFC933', tc: '111111', onacc: 'FFFFFF', cv: 'band', hf: 'Impact', bf: 'Arial', mot: ['tri', 'plus', 'slash'] });
addT('zamonaviy', 'yalpiz', { n: 'Yalpiz', bg: 'F2FBF7', ink: '0B2B27', dk: '0F766E', acc: '2DD4BF', acc2: 'FB7185', soft: 'D6F3EA', lt: '9DE8D8', tc: '0F766E', onacc: '0B2B27', cv: 'split', hf: 'Trebuchet MS', bf: 'Calibri', mot: ['blob', 'wave', 'plus'] });
/* Texnologiya */
addT('texno', 'kiber', { n: 'Kiber', bg: '0A0F1A', ink: 'DDE7F5', dk: '05080F', acc: '22D3EE', acc2: 'A3E635', soft: '111A2B', lt: '9CEBF7', tc: '67E8F9', onacc: '0A0F1A', cv: 'photo', pbg: 1, hf: 'Segoe UI', bf: 'Calibri', mot: ['grid', 'circuit', 'dots'] });
addT('texno', 'dasturchi', { n: 'Dasturchi', bg: 'F6F8FA', ink: '1F2328', dk: '0D1117', acc: '2F81F7', acc2: '3FB950', soft: 'E6EBF1', lt: 'B6D4FA', tc: '1F5FBF', onacc: 'FFFFFF', cv: 'split', hf: 'Segoe UI', bf: 'Calibri', mot: ['grid', 'circuit', 'plus'] });
addT('texno', 'neyron', { n: 'Neyron', bg: '0D1424', ink: 'E6EAF7', dk: '080C18', acc: '8B5CF6', acc2: '06B6D4', soft: '172036', lt: 'CDB8FF', tc: 'B79CFF', onacc: 'FFFFFF', cv: 'minimal', hf: 'Century Gothic', bf: 'Calibri', mot: ['rings', 'circuit', 'dots'] });
addT('texno', 'futuristika', { n: 'Futuristik AI', bg: '0F1A38', ink: 'FFFFFF', dk: '0B1428', acc: '71CBEF', acc2: '319DD3', soft: '192D4B', lt: 'A9DEFA', tc: '71CBEF', onacc: '0F1A38', design: 'futuristika', preview: 'template-tech-preview.jpg', hf: 'Archivo Black', bf: 'Calibri', mot: ['circuit', 'rings', 'bars'] });
function catOf(k) { var t = THEMES[LEGACY[k] || k]; return (t && t.cat) || 'umumiy'; }
var LEGACY = { akademik: 'romanfreska', pastel: 'romanfreska', fotostudiya: 'romanfreska', okean: 'romanfreska', dengiz: 'fluorescent', asal: 'macchiato', tun: 'binafsha', orman: 'bahor', jurnal: 'shirin', neon: 'binafsha', tabiat: 'bahor', quyosh: 'macchiato' };
function th(d) { var dd = d || S.deck || {}, k = dd.theme || S.theme; k = LEGACY[k] || k; var b = THEMES[k] || THEMES.romanfreska; if (!dd.hf && !dd.bf) return b; var o = {}, x; for (x in b) o[x] = b[x]; if (dd.hf) o.hf = dd.hf; if (dd.bf) o.bf = dd.bf; return o; }
function rgb(h) { return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(','); }
function mix(a, b, p) { var A = [0, 2, 4].map(function (i) { return parseInt(a.substr(i, 2), 16); }), B = [0, 2, 4].map(function (i) { return parseInt(b.substr(i, 2), 16); }); return A.map(function (v, i) { return ('0' + Math.round(v * (1 - p) + B[i] * p).toString(16)).slice(-2); }).join('').toUpperCase(); }
var HFS = { 'Archivo Black': "'Archivo Black','Arial Black',Arial,sans-serif", 'Lilita One': "'Lilita One','Arial Rounded MT Bold',Arial,sans-serif", 'Georgia': "Georgia,'Times New Roman',serif", 'Cambria': "Cambria,Georgia,serif", 'Trebuchet MS': "'Trebuchet MS','Segoe UI',Arial,sans-serif" };
var BFS = "Calibri,'Segoe UI',Arial,sans-serif";
var FONTS = ['Calibri', 'Arial', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Segoe UI', 'Century Gothic', 'Georgia', 'Cambria', 'Times New Roman', 'Palatino Linotype', 'Garamond', 'Constantia', 'Impact', 'Comic Sans MS', 'Courier New'];
var SERIF = /^(Georgia|Cambria|Times New Roman|Palatino Linotype|Garamond|Constantia)$/;
function fstack(f) { if (HFS[f]) return HFS[f]; return "'" + f + "'," + (SERIF.test(f) ? "Georgia,'Times New Roman',serif" : "Calibri,'Segoe UI',Arial,sans-serif"); }
var FPAIRS = [['Georgia', 'Calibri'], ['Trebuchet MS', 'Calibri'], ['Cambria', 'Calibri'], ['Century Gothic', 'Calibri'], ['Impact', 'Arial'], ['Palatino Linotype', 'Verdana'], ['Times New Roman', 'Arial'], ['Comic Sans MS', 'Verdana']];
var PAL = ['000000', '404040', '7F7F7F', 'BFBFBF', 'FFFFFF', 'C00000', 'FF0000', 'FF9900', 'FFD400', '92D050', '00B050', '00B0F0', '0070C0', '7030A0', 'FF5C8A', '8C7CFF'];
var GRADS = [['FF9A8B', 'FF6A88', 135], ['A18CD1', 'FBC2EB', 135], ['84FAB0', '8FD3F4', 135], ['FDE68A', 'FCA5A5', 135], ['0F172A', '334155', 160], ['134E5E', '71B280', 135], ['F6D365', 'FDA085', 135], ['667EEA', '764BA2', 135]];
var SHAPES = [['rect', 'Kvadrat'], ['roundRect', 'Yumaloq to’rtburchak'], ['ellipse', 'Aylana'], ['triangle', 'Uchburchak'], ['diamond', 'Romb'], ['hexagon', 'Oltiburchak'], ['star5', 'Yulduz'], ['rightArrow', 'Strelka'], ['chevron', 'Chevron']];
var MOTIFS = [['blob', 'Dog’'], ['rings', 'Halqalar'], ['dots', 'Nuqtalar'], ['wave', 'To’lqin'], ['hills', 'Tepaliklar'], ['quarter', 'Chorak doira'], ['burst', 'Nurlar'], ['tri', 'Uchburchaklar'], ['slash', 'Yo’llar'], ['squig', 'Ilon izi'], ['plus', 'Plyuslar'], ['leaf', 'Barglar'], ['grid', 'Katak'], ['circuit', 'Sxema'], ['stripes', 'Yo’l-yo’l'], ['topo', 'Topografiya'], ['columns', 'Ustunlar'], ['bars', 'Ustunchalar']];

/* ---------- Vektor bezaklar: ko'rinish ham, PPTX ham shundan chiziladi ---------- */
var VID = 0;
function rng(seed) { var s = (seed | 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 8) / 16777216; }; }
function n1(v) { return (Math.round(v * 10) / 10); }
function blobD(r, W, H) {
  var n = 8, p = [], i, a, k;
  for (i = 0; i < n; i++) { a = i / n * Math.PI * 2; k = .66 + .34 * r(); p.push([W / 2 + Math.cos(a) * W / 2 * k, H / 2 + Math.sin(a) * H / 2 * k]); }
  var d = 'M' + n1(p[0][0]) + ',' + n1(p[0][1]);
  for (i = 0; i < n; i++) {
    var p0 = p[(i + n - 1) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    d += 'C' + n1(p1[0] + (p2[0] - p0[0]) / 6) + ',' + n1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + n1(p2[0] - (p3[0] - p1[0]) / 6) + ',' + n1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + n1(p2[0]) + ',' + n1(p2[1]);
  }
  return d + 'Z';
}
function vbody(o, W, H, id) {
  var r = rng(o.seed || 7), c = '#' + o.c, c2 = '#' + (o.c2 || o.c), m = o.m, b = '', defs = '', i, x, y, d;
  var grad = o.c2 && o.c2 !== o.c, f = grad ? 'url(#' + id + ')' : c;
  if (grad) defs = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>';
  if (m === 'blob') b = '<path d="' + blobD(r, W, H) + '" fill="' + f + '"/>';
  else if (m === 'rings') { for (i = 1; i <= 5; i++) b += '<ellipse cx="' + W / 2 + '" cy="' + H / 2 + '" rx="' + n1(W / 2 * i / 5) + '" ry="' + n1(H / 2 * i / 5) + '" fill="none" stroke="' + c + '" stroke-width="' + (i % 2 ? 7 : 3.5) + '" opacity="' + (1 - i * .12).toFixed(2) + '"/>'; }
  else if (m === 'dots') { var cs = Math.max(1, Math.floor(W / 30)), rs = Math.max(1, Math.floor(H / 30)); for (y = 0; y < rs; y++) for (x = 0; x < cs; x++) b += '<circle cx="' + (15 + x * 30) + '" cy="' + (15 + y * 30) + '" r="4.5" fill="' + c + '"/>'; }
  else if (m === 'plus') { var cp = Math.max(1, Math.floor(W / 44)), rp = Math.max(1, Math.floor(H / 44)); for (y = 0; y < rp; y++) for (x = 0; x < cp; x++) { var px = 22 + x * 44, py = 22 + y * 44; b += '<path d="M' + (px - 9) + ',' + py + 'H' + (px + 9) + 'M' + px + ',' + (py - 9) + 'V' + (py + 9) + '" stroke="' + c + '" stroke-width="4" stroke-linecap="round" fill="none"/>'; } }
  else if (m === 'wave') { for (i = 0; i < 3; i++) { var ph = r() * 6, amp = H * .13, base = H * (.3 + i * .2); d = 'M0,' + H + 'L0,' + n1(base); for (x = 0; x <= W + 1; x += W / 32) d += 'L' + n1(x) + ',' + n1(base + Math.sin(x / W * Math.PI * (2.2 + i * .5) + ph) * amp); d += 'L' + W + ',' + H + 'Z'; b += '<path d="' + d + '" fill="' + (i === 1 ? c2 : c) + '" opacity="' + [.35, .6, 1][i] + '"/>'; } }
  else if (m === 'hills') { for (i = 0; i < 3; i++) { var by = H * (.4 + i * .2); d = 'M0,' + H + 'L0,' + n1(by) + 'C' + n1(W * .2) + ',' + n1(by - H * (.38 - i * .06)) + ' ' + n1(W * .4) + ',' + n1(by + H * .06) + ' ' + n1(W * .55) + ',' + n1(by - H * .12) + 'S' + n1(W * .9) + ',' + n1(by - H * .3 + r() * H * .12) + ' ' + W + ',' + n1(by - H * .05) + 'L' + W + ',' + H + 'Z'; b += '<path d="' + d + '" fill="' + (i === 1 ? c2 : c) + '" opacity="' + [.4, .65, 1][i] + '"/>'; } }
  else if (m === 'quarter') { b = '<path d="M0,' + H + 'L0,0A' + W + ',' + H + ' 0 0 1 ' + W + ',' + H + 'Z" fill="' + f + '"/><path d="M0,' + H + 'L0,' + n1(H * .42) + 'A' + n1(W * .58) + ',' + n1(H * .58) + ' 0 0 1 ' + n1(W * .58) + ',' + H + 'Z" fill="' + c2 + '" opacity=".85"/>'; }
  else if (m === 'burst') { var Rr = Math.hypot(W, H) * 1.05, nb = 12; for (i = 0; i < nb; i += 2) { var a0 = -Math.PI / 2 + i * (Math.PI / 2) / nb, a1 = -Math.PI / 2 + (i + 1) * (Math.PI / 2) / nb; b += '<path d="M0,' + H + 'L' + n1(Math.cos(a0) * Rr) + ',' + n1(H + Math.sin(a0) * Rr) + 'L' + n1(Math.cos(a1) * Rr) + ',' + n1(H + Math.sin(a1) * Rr) + 'Z" fill="' + c + '"/>'; } b += '<circle cx="0" cy="' + H + '" r="' + n1(Math.min(W, H) * .32) + '" fill="' + c2 + '"/>'; }
  else if (m === 'tri') { b = '<path d="M0,' + H + 'L' + n1(W * .55) + ',' + H + 'L' + n1(W * .275) + ',' + n1(H * .18) + 'Z" fill="' + c + '"/><path d="M' + n1(W * .38) + ',' + H + 'L' + W + ',' + H + 'L' + n1(W * .69) + ',' + n1(H * .5) + 'Z" fill="' + c2 + '" opacity=".85"/><path d="M' + n1(W * .12) + ',' + n1(H * .55) + 'l' + n1(W * .1) + ',' + n1(H * .2) + 'h' + n1(-W * .2) + 'Z" fill="none" stroke="' + c + '" stroke-width="5" stroke-linejoin="round"/>'; }
  else if (m === 'slash') { for (i = 0; i < 3; i++) { var x0 = W * (.04 + .3 * i), bw = W * .14; b += '<path d="M' + n1(x0 + W * .3) + ',0L' + n1(x0 + W * .3 + bw) + ',0L' + n1(x0 + bw) + ',' + H + 'L' + n1(x0) + ',' + H + 'Z" fill="' + (i % 2 ? c2 : c) + '" opacity="' + [1, .7, .5][i] + '"/>'; } }
  else if (m === 'squig') { for (i = 0; i < 3; i++) { var yy = H * (.2 + .3 * i); d = 'M0,' + n1(yy); for (x = 0; x <= W + 1; x += W / 24) d += 'L' + n1(x) + ',' + n1(yy + Math.sin(x / W * Math.PI * 5 + i) * H * .09); b += '<path d="' + d + '" fill="none" stroke="' + (i === 1 ? c2 : c) + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="' + [1, .7, .5][i] + '"/>'; } }
  else if (m === 'leaf') { var L = [[W * .18, H * .92, -20, 1, c], [W * .5, H * .88, 12, .82, c2], [W * .78, H * .96, -48, .66, c]]; L.forEach(function (q, k) { b += '<path transform="translate(' + n1(q[0]) + ',' + n1(q[1]) + ') rotate(' + q[2] + ') scale(' + (q[3] * Math.min(W, H) * .0045).toFixed(2) + ')" d="M0,0C0,-60 50,-100 100,-100C100,-45 55,0 0,0Z" fill="' + q[4] + '" opacity="' + [.95, .75, .85][k] + '"/>'; }); }
  else if (m === 'grid') {
    d = ''; for (x = 0; x <= W; x += 40) d += 'M' + x + ',0V' + H; for (y = 0; y <= H; y += 40) d += 'M0,' + y + 'H' + W;
    b = '<path d="' + d + '" stroke="' + c + '" stroke-width="1.6" fill="none" opacity=".6"/>';
    for (i = 0; i < 5; i++) b += '<circle cx="' + (Math.floor(r() * (W / 40)) * 40) + '" cy="' + (Math.floor(r() * (H / 40)) * 40) + '" r="6" fill="' + c2 + '"/>';
  }
  else if (m === 'circuit') {
    for (i = 0; i < 6; i++) {
      y = 24 + i * (H - 48) / 5; var x1 = W * (.15 + r() * .3), y1 = y + (r() < .5 ? -1 : 1) * 40, x2 = x1 + W * (.15 + r() * .3);
      d = 'M0,' + n1(y) + 'H' + n1(x1) + 'L' + n1(x1 + 40) + ',' + n1(y1) + 'H' + n1(x2);
      b += '<path d="' + d + '" stroke="' + (i % 2 ? c2 : c) + '" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="' + n1(x2) + '" cy="' + n1(y1) + '" r="7" fill="none" stroke="' + (i % 2 ? c2 : c) + '" stroke-width="3"/>';
    }
  }
  else if (m === 'stripes') {
    for (i = 0; i < 6; i++) { x = i * W / 6; b += '<path d="M' + n1(x) + ',' + H + 'L' + n1(x + W * .12) + ',' + H + 'L' + n1(x + W * .12 + W * .22) + ',0L' + n1(x + W * .22) + ',0Z" fill="' + (i % 3 === 2 ? c2 : c) + '" opacity="' + (i % 2 ? .55 : 1) + '"/>'; }
  }
  else if (m === 'topo') {
    var ph0 = r() * 6;
    for (i = 1; i <= 7; i++) {
      var kk = i / 7; d = '';
      for (var q = 0; q <= 40; q++) { var aa = q / 40 * Math.PI * 2, rr = kk * (1 + .12 * Math.sin(3 * aa + i * .6 + ph0) + .07 * Math.sin(5 * aa + ph0 * 2)); d += (q ? 'L' : 'M') + n1(W / 2 + Math.cos(aa) * W / 2 * rr * .92) + ',' + n1(H / 2 + Math.sin(aa) * H / 2 * rr * .92); }
      b += '<path d="' + d + 'Z" fill="none" stroke="' + (i % 3 === 0 ? c2 : c) + '" stroke-width="2.6" stroke-linejoin="round"/>';
    }
  }
  else if (m === 'columns') {
    var nc = 5, cw = W / (nc * 1.8), gp2 = (W - cw * nc) / (nc + 1);
    b = '<path d="M0,' + n1(H * .16) + 'L' + n1(W / 2) + ',0L' + W + ',' + n1(H * .16) + 'Z" fill="' + c2 + '" opacity=".7"/><rect x="0" y="' + n1(H * .16) + '" width="' + W + '" height="' + n1(H * .07) + '" fill="' + c + '"/>';
    for (i = 0; i < nc; i++) b += '<rect x="' + n1(gp2 + i * (cw + gp2)) + '" y="' + n1(H * .27) + '" width="' + n1(cw) + '" height="' + n1(H * .6) + '" fill="' + f + '"/>';
    b += '<rect x="0" y="' + n1(H * .9) + '" width="' + W + '" height="' + n1(H * .1) + '" fill="' + c + '"/>';
  }
  else if (m === 'bars') {
    var nb2 = 6, bw = W / (nb2 * 1.5), pts = '';
    for (i = 0; i < nb2; i++) { var bh = H * (.25 + .6 * (i + r() * .6) / nb2), bx = bw * .25 + i * bw * 1.5; b += '<rect x="' + n1(bx) + '" y="' + n1(H - bh) + '" width="' + n1(bw) + '" height="' + n1(bh) + '" rx="' + n1(bw * .15) + '" fill="' + c + '" opacity="' + (i % 2 ? .7 : 1) + '"/>'; pts += (i ? 'L' : 'M') + n1(bx + bw / 2) + ',' + n1(H - bh - H * .1); }
    b += '<path d="' + pts + '" fill="none" stroke="' + c2 + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  else b = '<rect width="' + W + '" height="' + H + '" fill="' + f + '"/>';
  return defs + b;
}
function vsvg(o, dom) {
  var W = Math.max(10, Math.round(o.w * 100)), H = Math.max(10, Math.round(o.h * 100)), id = 'vg' + (++VID), fl = o.fl || '', fh = fl.indexOf('h') >= 0, fv = fl.indexOf('v') >= 0;
  var tr = (fh || fv) ? ' transform="translate(' + (fh ? W : 0) + ',' + (fv ? H : 0) + ') scale(' + (fh ? -1 : 1) + ',' + (fv ? -1 : 1) + ')"' : '';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"' + (dom || ' width="' + W + '" height="' + H + '"') + '><g opacity="' + (o.a == null ? 1 : o.a) + '"><g' + tr + '>' + vbody(o, W, H, id) + '</g></g></svg>';
}
function svgPng(svg, wpx, hpx) {
  return new Promise(function (ok, no) {
    var im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = wpx; c.height = hpx; c.getContext('2d').drawImage(im, 0, 0, wpx, hpx); ok(c.toDataURL('image/png')); };
    im.onerror = no; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
function gpath(sh, W, H, rad) {
  var m = Math.min(W, H), P2 = function (a) { return 'M' + a.map(function (q) { return n1(q[0]) + ',' + n1(q[1]); }).join('L') + 'Z'; };
  if (sh === 'ellipse') return 'M0,' + H / 2 + 'A' + W / 2 + ',' + H / 2 + ' 0 1 0 ' + W + ',' + H / 2 + 'A' + W / 2 + ',' + H / 2 + ' 0 1 0 0,' + H / 2 + 'Z';
  if (sh === 'roundRect') { var r = Math.min(rad != null ? rad : m * .16667, m / 2); return 'M' + r + ',0H' + (W - r) + 'A' + r + ',' + r + ' 0 0 1 ' + W + ',' + r + 'V' + (H - r) + 'A' + r + ',' + r + ' 0 0 1 ' + (W - r) + ',' + H + 'H' + r + 'A' + r + ',' + r + ' 0 0 1 0,' + (H - r) + 'V' + r + 'A' + r + ',' + r + ' 0 0 1 ' + r + ',0Z'; }
  if (sh === 'triangle') return P2([[W / 2, 0], [W, H], [0, H]]);
  if (sh === 'diamond') return P2([[W / 2, 0], [W, H / 2], [W / 2, H], [0, H / 2]]);
  if (sh === 'hexagon') { var x1 = m * .25; return P2([[x1, 0], [W - x1, 0], [W, H / 2], [W - x1, H], [x1, H], [0, H / 2]]); }
  if (sh === 'star5') { var pts = [], i, a, rr; for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; rr = i % 2 ? .382 : 1; pts.push([(Math.cos(a) * rr + .951) / 1.902 * W, (Math.sin(a) * rr + 1) / 1.809 * H]); } return P2(pts); }
  if (sh === 'rightArrow') { var hl = Math.min(m * .5, W); return P2([[0, H * .25], [W - hl, H * .25], [W - hl, 0], [W, H / 2], [W - hl, H], [W - hl, H * .75], [0, H * .75]]); }
  if (sh === 'chevron') { var cx = Math.min(m * .5, W); return P2([[0, 0], [W - cx, 0], [W, H / 2], [W - cx, H], [0, H], [cx, H / 2]]); }
  return 'M0,0H' + W + 'V' + H + 'H0Z';
}

/* ---------- Qurilmadan yuklangan rasmlar: brauzerda (IndexedDB) saqlanadi ---------- */
var LOC = {};
function rsv(u) { return u && String(u).indexOf('loc:') === 0 ? (LOC[String(u).slice(4)] || '') : u; }
function idb() { return new Promise(function (ok, no) { try { var q = indexedDB.open('idSlidesImgs', 1); q.onupgradeneeded = function () { q.result.createObjectStore('i'); }; q.onsuccess = function () { ok(q.result); }; q.onerror = function () { no(q.error); }; } catch (e) { no(e); } }); }
function idbPut(id, val) { return idb().then(function (db) { return new Promise(function (ok, no) { var tx = db.transaction('i', 'readwrite'); tx.objectStore('i').put(val, id); tx.oncomplete = ok; tx.onerror = no; }); }).catch(function () { }); }
function idbGet(id) { return idb().then(function (db) { return new Promise(function (ok, no) { var q = db.transaction('i').objectStore('i').get(id); q.onsuccess = function () { ok(q.result); }; q.onerror = no; }); }).catch(function () { return null; }); }
async function fileToLoc(file) {
  var bmp;
  if (window.createImageBitmap) bmp = await createImageBitmap(file);
  else bmp = await new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(file); });
  var sw = bmp.width || bmp.naturalWidth, sh = bmp.height || bmp.naturalHeight, k = Math.min(1, 1600 / Math.max(sw, sh)), w = Math.round(sw * k), h = Math.round(sh * k);
  var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  var png = /png|gif|webp|svg/i.test(file.type) && file.size < 1500000;
  var blob = await new Promise(function (ok) { c.toBlob(ok, png ? 'image/png' : 'image/jpeg', .86); });
  if (!blob) throw Error('rasm');
  var id = 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  LOC[id] = URL.createObjectURL(blob); idbPut(id, blob);
  return { u: 'loc:' + id, w: w, h: h };
}
async function hydrate(deck) {
  var ids = {};
  function scan(u) { if (u && String(u).indexOf('loc:') === 0) { var id = String(u).slice(4); if (!LOC[id]) ids[id] = 1; } }
  deck.slides.forEach(function (s) { (s.objs || []).forEach(function (o) { scan(o.u); }); if (s.bgo) scan(s.bgo.u); });
  var keys = Object.keys(ids); if (!keys.length) return;
  for (var i = 0; i < keys.length; i++) { var b = await idbGet(keys[i]); if (b) LOC[keys[i]] = URL.createObjectURL(b); }
  if (S.deck === deck) { paintStage(); paintThumbs(); }
}

var LNAMES = { term: 'Atama', concept: 'Tushuntirish', stat: 'Raqam', timeline: 'Xronologiya', steps: 'Jarayon', map: 'Tushunchalar xaritasi', comparison: 'Taqqoslash', matrix: 'Matritsa 2×2', image: 'Katta rasm', table: 'Jadval', chart: 'Grafik', takeaway: 'Xulosa' };

/* ---------- Holat ---------- */
var S = { mounted: false, count: 10, theme: 'maktab', aud: 'darslik', web: false, imgs: true, files: [], busy: false, ctl: null, deck: null, cur: 0, cool: 0, coolT: null, gid: 0, imgBusy: 0, wt: null, saveT: null, pickIdx: -1 };
var root;
var EX = ['Amir Temur va uning davri', 'Fotosintez jarayoni', 'Sun’iy intellekt asoslari', 'Psixologiya nima o’rganadi'];
var WM = ['Mavzu o’rganilmoqda…', 'Reja tuzilmoqda…', 'Slaydlar yozilmoqda…', 'Matnlar silliqlanmoqda…'];

/* ---------- Umumiy yordamchilar ---------- */
function status(m, err) { var e = $('#sx-status'); if (isEdOpen()) snack(m, err); if (!e) return; if (!m) { e.className = 'ax-status'; e.textContent = ''; return; } e.textContent = T(m); e.className = 'ax-status on' + (err ? ' error' : ''); }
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
var KW = { 'Georgia': [.54, .58], 'Cambria': [.5, .54], 'Trebuchet MS': [.52, .56], 'Calibri': [.5, .54], 'Arial': [.52, .56], 'Verdana': [.6, .64], 'Tahoma': [.5, .54], 'Segoe UI': [.52, .56], 'Century Gothic': [.58, .6], 'Times New Roman': [.46, .5], 'Palatino Linotype': [.5, .54], 'Garamond': [.42, .45], 'Constantia': [.5, .54], 'Impact': [.46, .46], 'Comic Sans MS': [.58, .62], 'Courier New': [.6, .6] };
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
  var face = p.ff || (p.f === 'h' ? t.hf : t.bf), txt = p.runs.map(function (r) { return r.t; }).join(''), kw = 0;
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
  var darkBg = (L === 'cover' && !t.cv) || L === 'takeaway', bg = darkBg ? t.dk : t.bg, ink = t.ink, tc = t.tc, onacc = t.onacc || W;
  var soft2 = mix(W, t.dk, .22), title = s.title || '', lead = s.lead || '', tcol = t.ttl || ink;
  CINK = ink;
  function R(x, y, w, h, c, o) { ops.push({ k: 'r', x: x, y: y, w: w, h: h, c: c, a: o && o.a != null ? o.a : 1, r: (o && o.r) || 0 }); }
  function E(x, y, w, h, c, o) { ops.push({ k: 'e', x: x, y: y, w: w, h: h, c: c, a: o && o.a != null ? o.a : 1 }); }
  function LN(x1, y1, x2, y2, c, wp) { ops.push({ k: 'l', x1: x1, y1: y1, x2: x2, y2: y2, c: c, wp: wp || 3 }); }
  function IM(x, y, w, h, u, o) { ops.push({ k: 'i', x: x, y: y, w: w, h: h, u: u, sh: (o && o.sh) || 'rect', fx: .5, fy: .3, cr: s.image && s.image.url === u ? s.image : null }); }
  function TX(x, y, w, h, paras, o) { if (!paras.length) return; ops.push({ k: 't', x: x, y: y, w: w, h: h, paras: paras, va: (o && o.va) || 't', al: (o && o.al) || 'l', lh: (o && o.lh) || lh }); }
  function FT(x, y, w, h, max, min, mk, o) { var f = fitP(mk, w, h, max, min, (o && o.lh) || lh, t); TX(x, y, w, h, f.paras, o); return f.pt; }
  function HD(str, c, o) { return function (pt) { return [P(str, { b: 1, f: 'h', pt: pt, c: c })]; }; }
  function BD(str, c, f, i) { return function (pt) { return [P(str, { pt: pt, c: c, f: f || 'b', i: i })]; }; }
  var dv = s.dv != null ? s.dv : (idx || 0), v3 = ((dv % 3) + 3) % 3, sd = dv * 13 + 5, mt = t.mot || ['blob', 'dots', 'wave'];
  function V(m, x, y, w, h, c, o) { o = o || {}; ops.push({ k: 'v', m: m, x: x, y: y, w: w, h: h, c: c, c2: o.c2 || '', a: o.a == null ? 1 : o.a, seed: o.seed || sd, fl: o.fl || '' }); }
  var FLP = { TL: 'v', TR: 'hv', BL: '', BR: 'h' }, SZ = { rings: [5.4, 5.4], blob: [5.0, 4.6], leaf: [4.6, 3.6], burst: [4.4, 4.4], quarter: [1.9, 1.9], hills: [SW, 1.5], wave: [SW, 1.3], tri: [2.4, 2.0], dots: [2.2, 1.3], plus: [2.2, 1.3], squig: [2.6, 1.2], slash: [3.0, 1.6], grid: [4.6, 3.6], circuit: [4.4, 3.2], stripes: [3.4, SH * .5], topo: [5.2, 3.6], columns: [3.2, 2.4], bars: [2.8, 2.1] }, HEAVY = { grid: 1, circuit: 1, stripes: 1, topo: 1, columns: 1, bars: 1 };
  function put(m, pos, k, c, o) {
    o = o || {}; if (HEAVY[m]) { o.a = Math.min(o.a == null ? 1 : o.a, .3); } var z = SZ[m] || [3, 3], w = z[0] * k, h = z[1] * k, full = (m === 'hills' || m === 'wave'), off = o.off != null ? o.off : .12;
    if (full) { pos = 'B' + pos.charAt(1); off = 0; h *= .55; }
    var x = full ? 0 : (pos.charAt(1) === 'L' ? -w * off : SW - w * (1 - off)), y = pos.charAt(0) === 'T' ? -h * off : SH - h * (1 - off);
    if (full) { w = SW; y = SH - h * .98; }
    V(m, x, y, w, h, c, { c2: o.c2, a: full ? Math.min(o.a == null ? 1 : o.a, .4) : o.a, seed: o.seed, fl: FLP[pos] });
  }
  function RT(x, y, w, h, c, rot, o) { ops.push({ k: 'r', x: x, y: y, w: w, h: h, c: c, a: o && o.a != null ? o.a : 1, r: (o && o.r) || 0, rot: rot || 0 }); }
  function tape(x, y, w, rot, c) {
    RT(x, y, w, .42, c, rot, { a: .92, r: .04 });
    var n = Math.max(3, Math.round(w / .34)), st = w / n, ra = rot * Math.PI / 180, cx = x + w / 2, cy = y + .21;
    for (var q = 0; q < n; q++) { var d = (q - (n - 1) / 2) * st; E(cx + d * Math.cos(ra) - .06, cy + d * Math.sin(ra) - .06, .12, .12, 'FFFFFF', { a: .85 }); }
  }
  function deco(nt) {
    if (t.design === 'futuristika') {
      V('circuit', SW - 2.5, SH - 1.5, 2.5, 1.5, t.acc, { a: .22 });
      R(.9, .34, .65, .06, t.acc);
      return;
    }
    if (t.design === 'macchiato') {
      R(0, 0, SW, .13, t.dk);
      R(0, SH - .42, SW, .42, t.dk);
      IM(SW - 1.55, SH - .35, 1.25, .28, t.art, { sh: 'rect' });
      return;
    }
    if (t.design === 'fluorescent') return;
    if (t.art) {
      R(.9, .35, .65, .07, t.acc);
      R(SW - 1.15, SH - .35, .25, .07, t.acc2);
      return;
    }
    if (t.dc === 'min') { R(.9, .3, .9, .08, t.acc); return; }
    if (t.fr) {
      var tcl = [t.acc2, t.dk, t.acc][v3];
      if (!nt) tape(11.7, .5, 1.7, v3 === 1 ? -9 : 9, tcl);
      put(mt[1], 'BR', .75, t.acc2, { a: .55, off: .25 }); put(mt[0], 'BL', .6, t.dk, { a: .3, off: .25 });
      return;
    }
    var A = mt[0], B = mt[1], Cc = mt[2], big = { rings: .24, blob: .2, leaf: .3, burst: .2 }[A] || .22;
    if (v3 === 0) { put(A, 'TR', 1, t.acc2, { c2: t.acc, a: big, off: .5 }); put(B, 'BL', 1, t.acc, { c2: t.lt, a: .55 }); put(Cc, 'BR', .8, t.acc, { a: .35 }); }
    else if (v3 === 1) { put(A, 'BL', 1, t.acc, { c2: t.acc2, a: big, off: .5 }); put(B, 'TR', 1, t.acc2, { c2: t.lt, a: .55 }); put(Cc, 'BR', .8, t.acc2, { a: .35 }); }
    else { put(A, 'BR', 1, t.acc2, { c2: t.lt, a: big, off: .5 }); put(B, 'TL', .9, t.acc, { c2: t.lt, a: .5 }); put(Cc, 'TR', .8, t.acc, { a: .3 }); }
  }
  function cards(items, x, y, w, h, cols, pmax, rowMax) {
    var list = items.map(splitTerm).filter(function (q) { return q.t || q.h; }), n = list.length; if (!n) return;
    cols = Math.max(1, Math.min(cols, n)); var rows = Math.ceil(n / cols), gap = .28, cw = (w - gap * (cols - 1)) / cols, ch = Math.min(rowMax || 9, (h - gap * (rows - 1)) / rows), tx = 1.2, tw = cw - tx - .3, pt0 = 99;
    function mk(q, pt) { var a = []; if (q.h) a.push(P(q.h, { b: 1, f: 'h', pt: pt + 1.5, c: tc, gap: 3 })); if (q.t) a.push(P(q.t, { pt: pt, c: ink })); return a; }
    list.forEach(function (q) { var f = fitP(function (pt) { return mk(q, pt); }, tw, ch - .4, pmax || 19, 11.5, lh, t); pt0 = Math.min(pt0, f.pt); });
    list.forEach(function (q, j) {
      var cx = x + (j % cols) * (cw + gap), cy = y + Math.floor(j / cols) * (ch + gap), c = j % 2 ? t.acc2 : t.acc;
      R(cx, cy, cw, ch, t.soft, { r: .3 });
      E(cx + .3, cy + ch / 2 - .31, .62, .62, c);
      TX(cx + .3, cy + ch / 2 - .31, .62, .62, [P(String(j + 1), { b: 1, f: 'h', pt: 20, c: onacc })], { va: 'm', al: 'c' });
      TX(cx + tx, cy + .2, tw, ch - .4, mk(q, pt0), { va: 'm' });
    });
  }
  function head(w) { return FT(.9, .55, w || 10.6, 1.05, 34, 24, HD(title, tcol)); }
  function flow(items, x, y, w, h, max, min, col, tcol, bar) {
    var tw = w - .32, gap = .24, list = items.map(splitTerm).filter(function (q) { return q.t || q.h; });
    if (!list.length) return;
    function mk(q, pt) { var a = []; if (q.h) a.push(P(q.h, { b: 1, f: 'h', pt: pt + 1.5, c: tcol, gap: 2 })); if (q.t) a.push(P(q.t, { pt: pt, c: col })); return a; }
    var pt = max, hs, tot;
    for (; ;) { hs = list.map(function (q) { return tH(mk(q, pt), tw, lh, t); }); tot = hs.reduce(function (a, b) { return a + b; }, 0) + gap * (list.length - 1); if (tot <= h || pt <= min) break; pt -= .5; }
    if (tot < h) gap += Math.min(.3, (h - tot) / Math.max(1, list.length));
    var yy = y;
    list.forEach(function (q, j) { TX(x, yy, tw + .32, hs[j] + .02, mk(q, pt)); yy += hs[j] + gap; });
  }
  var items = (s.bullets && s.bullets.length) ? s.bullets : pts(s);

  if (t.design === 'fluorescent') {
    var stops = ['F8D8CB', 'D3B1DB', 'A798C7'], steps = 48;
    for (var gi = 0; gi < steps; gi++) {
      var gp = gi / (steps - 1) * 2, gc = gp < 1 ? mix(stops[0], stops[1], gp) : mix(stops[1], stops[2], gp - 1);
      R(gi * SW / steps, 0, SW / steps + .003, SH, gc);
    }
    E(-.65, 4.15, 2.5, 2.5, 'C8E7CE');
    E(-.05, 4.8, 1.1, 1.1, 'B8DDB6');
    V('squig', SW - 2.8, .05, 2.7, 2.7, 'E9D5EB', { a: .8 });
    R(0, SH - .7, SW * .62, .7, 'A6D9D0', { a: .65 });
    var wx = L === 'cover' ? 2 : .28, wy = L === 'cover' ? .8 : .18;
    var ww = SW - 2 * wx, wh = SH - 2 * wy;
    R(wx, wy, ww, wh, '343453');
    R(wx + .035, wy + .035, ww - .07, wh - .07, L === 'takeaway' ? t.dk : 'FFFFFF');
    R(wx + .035, wy + .035, ww - .07, .37, t.acc);
    for (var di = 0; di < 3; di++) E(wx + .17 + di * .22, wy + .14, .1, .1, 'FFFFFF');
  }
  if (L === 'cover' && t.design === 'futuristika') {
    R(0, 0, SW, SH, t.bg);
    IM(11.97, 0, 1.36, 7.5, 'template-tech-edge.jpg', { sh: 'rect' });
    IM(6.46, 4.36, 4.68, 2.48, 'template-tech-arrows.png', { sh: 'rect' });
    IM(7.57, 0, 6.62, 7.68, 'template-tech-robot.png', { sh: 'rect' });
    FT(.75, .93, 6.74, 3.05, 52, 24, HD(title, 'FFFFFF'), { va: 't' });
    FT(.75, 4.1, 3.0, .65, 27, 15, BD(lead, t.acc));
    IM(.75, 5.82, .58, .58, 'template-tech-mark.png', { sh: 'rect' });
  } else if (L === 'cover' && t.design === 'fluorescent') {
    FT((SW - 5.4) / 2, 2.1, 5.4, 3.7, 64, 28, HD(title, t.ink), { va: 'm', al: 'c' });
  } else if (L === 'cover' && t.design === 'macchiato') {
    R(0, 0, SW, SH, t.dk);
    FT(.55, .65, 9.1, 2.6, 50, 25, HD(title, 'F6E9DF'), { va: 'b' });
    FT(9.8, 1.1, 2.9, 1.4, 17, 12, BD(lead, 'F6E9DF'));
    IM(.3, 3.65, SW - .6, 3.38, t.art, { sh: 'rect' });
  } else if (L === 'cover' && t.art) {
    R(0, 0, SW, SH, t.bg);
    R(.55, 1.0, SW - 1.1, 5.5, t.soft);
    IM(6.65, 1.0, 6.14, 5.5, t.art, { sh: 'rect' });
    FT(1.05, 2.25, 5.4, 2.65, 46, 24, HD(title, t.ink), { va: 'm' });
    FT(1.05, 5.15, 5.4, 1.05, 19, 13, BD(lead, t.tc));
  } else if (L === 'cover' && t.cv) {
    var mut = mix(ink, t.bg, .4);
    if (t.cv === 'hand') {
      put('blob', 'TR', 1.2, t.acc, { c2: t.lt, a: .9, off: .38, seed: sd + 3 }); put('blob', 'BL', .95, t.acc2, { c2: t.lt, a: .85, off: .42, seed: sd + 8 });
      put('dots', 'BR', 1.1, t.acc2, { a: .7 });
      if (ph) {
        IM(8.5, 1.0, 4.0, 5.3, ph, { sh: 'arch' });
        FT(.9, 1.3, 7.0, 3.5, 50, 28, HD(title, tcol), { va: 'b' }); V('squig', .9, 4.95, 2.3, 1.0, t.acc, {}); FT(.9, 5.85, 6.8, 1.3, 20, 15, BD(lead, mut));
      } else {
        FT(.9, 1.3, 8.4, 3.5, 54, 28, HD(title, tcol), { va: 'b' }); V('squig', .9, 4.95, 2.3, 1.0, t.acc, {}); FT(.9, 5.85, 7.8, 1.3, 20, 15, BD(lead, mut));
      }
    } else if (t.cv === 'cute') {
      var pcl = [t.dk, t.acc, t.lt, t.acc2], gp = (SW - 1.1) / 9, mu2 = mix(ink, t.bg, .35);
      LN(.3, .32, SW - .3, .32, mu2, 1.5);
      for (var bi = 0; bi < 9; bi++) ops.push({ k: 'g', sh: 'triangle', x: .55 + bi * gp, y: .34, w: gp * .78, h: .95, c: pcl[bi % 4], a: 1, rot: 180 });
      if (ph) {
        E(8.45, 1.75, 4.5, 4.5, t.acc2); IM(8.7, 2.0, 4.0, 4.0, ph, { sh: 'circle' }); tape(9.7, 1.7, 1.9, -8, t.acc);
        TX(.9, 1.85, 7.2, .5, [P('MAVZU:', { b: 1, f: 'h', pt: 22, c: t.dk })]);
        FT(.9, 2.35, 7.2, 2.9, 50, 26, HD(title, tcol), { va: 'm' });
        FT(.9, 5.65, 7.0, 1.2, 20, 15, BD(lead, mu2));
      } else {
        tape(.8, 1.75, 1.9, -10, t.acc2); tape(10.7, 5.55, 1.9, 8, t.dk);
        TX(1.8, 1.8, 9.7, .5, [P('MAVZU:', { b: 1, f: 'h', pt: 22, c: t.dk })], { al: 'c' });
        FT(1.8, 2.3, 9.7, 2.9, 54, 28, HD(title, tcol), { va: 'm', al: 'c' });
        FT(2.4, 5.6, 8.5, 1.3, 20, 15, BD(lead, mu2), { al: 'c' });
      }
    } else if (t.cv === 'block') {
      R(0, 0, 8.7, SH, t.dk); R(8.7, 0, SW - 8.7, SH, t.soft);
      E(6.9, -1.3, 3.6, 3.6, t.acc, { a: .9 }); E(-1.0, 5.7, 2.9, 2.9, t.acc2, { a: .85 });
      if (ph) { IM(9.2, 1.0, 3.5, 5.5, ph, { sh: 'arch' }); }
      else { E(9.5, 1.2, 3.0, 3.0, t.acc); E(10.9, 4.1, 2.0, 2.0, t.acc2); E(9.4, 5.6, 1.1, 1.1, t.lt); }
      FT(.9, 1.6, 7.0, 3.2, 50, 28, HD(title, W), { va: 'b' });
      FT(.9, 5.3, 6.8, 1.6, 20, 15, BD(lead, mix(W, t.dk, .25)));
    } else if (t.cv === 'minimal') {
      var hr = mix(ink, t.bg, .78), tw0 = ph ? 7.4 : 10.4;
      R(.9, 1.35, 1.1, .1, t.acc);
      if (ph) IM(8.9, 0, SW - 8.9, SH, ph, { sh: 'rect' });
      FT(.9, 1.7, tw0, 3.0, 56, 28, HD(title, tcol), { va: 'b' });
      LN(.9, 5.0, ph ? 8.3 : SW - .9, 5.0, hr, 1);
      FT(.9, 5.2, ph ? 7.2 : 8.6, 1.4, 20, 15, BD(lead, mut));
    } else if (t.cv === 'frame') {
      var m0 = .45, fw2 = .05;
      R(m0, m0, SW - 2 * m0, fw2, t.acc); R(m0, SH - m0 - fw2, SW - 2 * m0, fw2, t.acc); R(m0, m0, fw2, SH - 2 * m0, t.acc); R(SW - m0 - fw2, m0, fw2, SH - 2 * m0, t.acc);
      [[m0, m0], [SW - m0, m0], [m0, SH - m0], [SW - m0, SH - m0]].forEach(function (q) { ops.push({ k: 'g', sh: 'diamond', x: q[0] - .17, y: q[1] - .17, w: .36, h: .36, c: t.acc, a: 1 }); });
      if (ph) {
        IM(8.7, 1.2, 3.6, 5.0, ph, { sh: 'arch' });
        FT(1.2, 1.5, 6.9, 3.2, 50, 28, HD(title, tcol), { va: 'b' }); LN(1.2, 5.0, 3.2, 5.0, t.acc, 2); FT(1.2, 5.25, 6.6, 1.3, 20, 15, BD(lead, mut));
      } else {
        FT(1.8, 1.5, 9.7, 3.1, 52, 28, HD(title, tcol), { va: 'b', al: 'c' }); LN(5.7, 4.95, 7.6, 4.95, t.acc, 2); FT(2.4, 5.25, 8.5, 1.3, 20, 15, BD(lead, mut), { al: 'c' });
      }
    } else if (t.cv === 'split') {
      R(0, 0, 7.9, SH, t.dk);
      if (ph) IM(7.9, 0, SW - 7.9, SH, ph, { sh: 'rect' });
      else { R(7.9, 0, SW - 7.9, SH, t.soft); put(mt[0], 'BR', 1.1, t.acc, { c2: t.acc2, a: .5, off: .3 }); put(mt[1], 'TR', .9, t.acc2, { a: .5, off: .3 }); }
      R(.9, 1.5, .9, .09, t.acc);
      FT(.9, 1.85, 6.4, 3.0, 48, 26, HD(title, W), { va: 'b' }); FT(.9, 5.2, 6.2, 1.5, 20, 15, BD(lead, mix(W, t.dk, .25)));
    } else if (t.cv === 'band') {
      put(mt[0], 'TR', .9, t.acc2, { a: .4, off: .3 }); put(mt[1], 'BL', .9, t.acc, { a: .45 });
      R(0, 2.05, SW, 3.0, t.dk); R(0, 2.05, .35, 3.0, t.acc);
      if (ph) { IM(9.0, 1.5, 3.6, 4.1, ph, { sh: 'round' }); FT(.9, 2.2, 7.6, 2.7, 46, 26, HD(title, W), { va: 'm' }); FT(.9, 5.35, 7.6, 1.3, 19, 15, BD(lead, mut)); }
      else { FT(.9, 2.2, 10.6, 2.7, 50, 28, HD(title, W), { va: 'm' }); FT(.9, 5.35, 9.6, 1.3, 20, 15, BD(lead, mut)); }
    } else if (t.cv === 'photo') {
      R(0, 0, SW, SH, t.dk);
      if (ph) { IM(0, 0, SW, SH, ph, { sh: 'rect' }); R(0, 0, SW, SH, t.dk, { a: .6 }); R(0, 0, 8.6, SH, t.dk, { a: .3 }); }
      else { put(mt[0], 'TR', 1.4, t.acc, { c2: t.acc2, a: .5, off: .3 }); put(mt[1], 'BL', 1.1, t.acc2, { a: .4, off: .3 }); }
      R(.9, 1.45, 1.1, .1, t.acc);
      FT(.9, 1.7, 9.2, 3.1, 54, 28, HD(title, W), { va: 'b' }); FT(.9, 5.1, 8.2, 1.5, 20, 15, BD(lead, mix(W, t.dk, .25)));
    } else if (t.cv === 'center') {
      R(0, 0, SW, .5, t.acc); 
      put(mt[0], 'BL', 1.1, t.acc, { c2: t.lt, a: .3, off: .4 }); put(mt[1], 'TR', 1.0, t.acc2, { c2: t.lt, a: .5 });
      if (ph) {
        IM(8.5, 1.35, 4.0, 5.0, ph, { sh: 'arch' });
        FT(.9, 1.5, 7.0, 3.3, 50, 28, HD(title, tcol), { va: 'b' });
        FT(.9, 5.3, 6.6, 1.5, 20, 15, BD(lead, mut));
      } else {
        FT(1.8, 1.7, 9.7, 3.0, 52, 28, HD(title, tcol), { va: 'b', al: 'c' });
        FT(2.4, 5.3, 8.5, 1.5, 20, 15, BD(lead, mut), { al: 'c' });
      }
    } else {
      R(0, 0, .5, SH, t.acc);
      put(mt[0], 'TR', 1.25, t.acc, { c2: t.lt, a: .35, off: .3 }); put(mt[1], 'BR', .9, t.acc2, { c2: t.lt, a: .45 });
      if (ph) {
        IM(8.4, .95, 4.2, 5.6, ph, { sh: 'arch' });
        FT(1.3, 1.4, 6.4, 3.4, 48, 26, HD(title, tcol), { va: 'b' });
        FT(1.3, 5.3, 6.0, 1.5, 20, 15, BD(lead, mut));
      } else {
        FT(1.3, 1.4, 8.2, 3.4, 52, 28, HD(title, tcol), { va: 'b' });
        FT(1.3, 5.3, 7.6, 1.5, 20, 15, BD(lead, mut));
      }
    }
  } else if (L === 'cover') {
    var sub = mix(W, t.dk, .2);
    if (ph) {
      V('blob', 7.1, .45, 6.1, 6.8, t.acc, { c2: t.acc2, a: .95, seed: sd + 2 });
      V('rings', 8.6, -.4, 5.4, 5.4, W, { a: .2, seed: sd });
      IM(8.0, .95, 4.3, 5.6, ph, { sh: 'arch' });
      put(mt[1], 'BL', .9, t.acc2, { c2: t.acc, a: .5, seed: sd + 5 });
      FT(.9, 1.3, 6.0, 3.5, 50, 28, HD(title, W), { va: 'b' });
      FT(.9, 5.0, 5.6, 1.8, 20, 15, BD(lead, sub));
    } else {
      V('blob', 7.3, -1.4, 7.9, 8.8, t.acc, { c2: t.acc2, a: .95, seed: sd + 2 });
      V('rings', 8.6, .3, 6.0, 6.0, W, { a: .2, seed: sd });
      V('dots', 9.4, 5.4, 2.6, 1.5, t.lt, { a: .6 });
      put(mt[1], 'BL', .9, t.acc2, { c2: t.acc, a: .5, seed: sd + 5 });
      FT(.9, 1.5, 6.6, 3.3, 52, 28, HD(title, W), { va: 'b' });
      FT(.9, 5.0, 6.2, 1.8, 20, 15, BD(lead, sub));
    }
  } else if (L === 'agenda') {
    deco();
    FT(.9, .6, 9, 1.2, 50, 30, HD(title || 'Reja', tcol));
    var ag = (s.bullets || []).slice(0, 4), an = ag.length, ac = an > 3 ? 2 : 1, ar = Math.ceil(an / ac);
    if (t.fr && ph) {
      cards(ag, .9, 2.3, 7.4, 4.65, 1, 24, 1.45);
      RT(8.6, 2.1, 3.9, 4.7, t.dk, 3, { a: .9, r: .3 }); IM(8.75, 2.0, 3.7, 4.6, ph, { sh: 'round' }); tape(9.6, 1.75, 1.7, -6, t.acc2);
    } else cards(ag, .9, 2.4, ac === 1 ? 9.4 : 11.5, Math.min(4.5, ar * 1.45 + (ar - 1) * .28), ac, 26, 1.45);
  } else if (L === 'term') {
    var ex = (s.example || '').trim();
    if (ex) {
      deco();
      FT(.9, .6, 6.9, 1.3, 46, 28, HD(title, tc));
     
      FT(.9, 2.2, 6.9, 2.35, 22, 15, BD(lead, ink, 'h'));
      flow(items, .9, 4.75, 6.9, 2.15, 18, 12.5, ink, tc);
      R(8.35, .75, 4.25, 6.0, t.dk, { r: .3 }); E(11.45, 5.15, 2.1, 2.1, t.acc, { a: .95 });
      TX(8.8, 1.2, 3.4, .45, [P('MISOL', { b: 1, pt: 14, c: t.lt })]);
      FT(8.8, 1.8, 3.4, 4.2, 22, 13.5, BD(ex, W));
    } else {
      deco(); head();
      FT(.9, 2.05, 11.2, 1.7, 24, 16, BD(lead, ink, 'h'));
      flow(items, .9, 3.95, 11.2, 2.95, 20, 13, ink, tc);
    }
  } else if (L === 'stat') {
    deco(1);
    E(.9, 1.35, 4.7, 4.7, t.acc); E(4.55, 4.85, 1.2, 1.2, t.acc2);
    FT(1.3, 2.25, 3.9, 1.95, 96, 36, function (pt) { return [P(s.stat.value, { b: 1, f: 'h', pt: pt, c: onacc })]; }, { va: 'm', al: 'c' });
    FT(1.55, 4.2, 3.4, 1.1, 18, 12, BD(s.stat.label || '', onacc), { al: 'c' });
    FT(6.3, .6, 6.0, 1.3, 34, 24, HD(title, tcol));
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
    deco(1); FT(.9, .5, 11.3, .95, 32, 22, HD(title, tcol));
    var nd = (s.steps || []).slice(0, 4), pos = [[.9, 1.7], [8.13, 1.7], [.9, 4.75], [8.13, 4.75]], nw = 4.3, nh = 2.15;
    nd.forEach(function (q, j) { LN(6.67, 4.05, pos[j][0] + nw / 2, pos[j][1] + nh / 2, j % 2 ? t.acc2 : t.acc, 3.5); });
    nd.forEach(function (q, j) {
      var x = pos[j][0], y = pos[j][1], c = j % 2 ? t.acc2 : t.acc;
      R(x, y, nw, nh, t.soft, { r: .2 });
      var f = fitP(function (pt) { return [P(q.title, { b: 1, f: 'h', pt: pt + 2, c: tc, gap: 3 }), P(q.text, { pt: pt, c: ink })]; }, nw - .65, nh - .35, 18, 11.5, lh, t);
      TX(x + .4, y + .17, nw - .65, nh - .3, f.paras, { va: 'm' });
    });
    E(5.2, 2.95, 2.95, 2.2, t.dk);
    FT(5.45, 3.1, 2.45, 1.9, 24, 13, function (pt) { return [P(s.center || title, { b: 1, f: 'h', pt: pt, c: W })]; }, { va: 'm', al: 'c' });
  } else if (L === 'matrix') {
    deco(); head(); if (lead) FT(.9, 1.6, 11.3, .8, 19, 14, BD(lead, ink));
    var cols = [t.acc, t.dk, t.dk, t.acc2], qx = [.9, 6.75, .9, 6.75], qy = [2.55, 2.55, 4.78, 4.78];
    (s.groups || []).slice(0, 4).forEach(function (g, j) {
      var fg = (j === 0 || (j === 3 && t.fr)) ? onacc : W, txt = (g.bullets || []).join(' ');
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
    deco(1);
    V('blob', .2, .45, 7.0, 6.7, v3 % 2 ? t.acc2 : t.acc, { c2: t.lt, a: .9, seed: sd + 3 });
    IM(.95, .95, 5.9, 5.6, ph, { sh: v3 === 1 ? 'arch' : 'round' }); if (t.fr) tape(2.7, .7, 1.8, -6, t.acc2);
    FT(7.6, .8, 4.9, 2.3, 32, 20, HD(title, tcol));
    FT(7.6, 3.5, 4.9, 1.8, 18, 12.5, BD(lead, ink, 'h'));
    flow((s.bullets || []).slice(0, 2), 7.6, 5.25, 4.9, 1.65, 15, 12, ink, tc);
  } else if (L === 'takeaway') {
    V('blob', SW - 4.0, -2.4, 6.4, 5.6, t.acc, { c2: t.acc2, a: .35, seed: sd });
    V('rings', -2.2, SH - 3.2, 5.4, 5.4, W, { a: .14, seed: sd + 2 });
    V('dots', SW - 3.3, SH - 1.7, 2.4, 1.1, t.lt, { a: .4 });
    FT(.9, .6, 11.4, .95, 34, 24, HD(title, W));
    if (lead) FT(.9, 1.65, 11.3, 1.5, 24, 16, BD(lead, t.lt, 'h'));
    var tk = (s.bullets || []).slice(0, 3).map(splitTerm), m = tk.length || 1, w3 = (11.4 - .45 * (m - 1)) / m, tp = 99;
    tk.forEach(function (q) { var f = fitP(function (pt) { return [P(q.h || '', { b: 1, f: 'h', pt: pt + 4, c: t.lt, gap: 6 }), P(q.t, { pt: pt, c: W })]; }, w3, 3.0, 20, 12, lh, t); tp = Math.min(tp, f.pt); });
    tk.forEach(function (q, j) {
      var x = .9 + j * (w3 + .45);
      var pr = []; if (q.h) pr.push(P(q.h, { b: 1, f: 'h', pt: tp + 4, c: t.lt, gap: 6 })); pr.push(P(q.t, { pt: tp, c: W }));
      TX(x, 3.8, w3, 3.1, pr);
    });
  } else { /* concept */
    if (ph) {
      deco();
      V('blob', 7.5, .5, 5.8, 6.6, v3 % 2 ? t.acc : t.acc2, { c2: t.lt, a: .9, seed: sd + 3 });
      IM(7.95, 1.0, 4.4, 5.4, ph, { sh: v3 === 1 ? 'arch' : 'round' }); if (t.fr) tape(9.2, .78, 1.8, 6, t.acc2);
      FT(.9, .55, 6.5, 1.3, 34, 24, HD(title, tcol));
      if (lead) FT(.9, 1.95, 6.5, 1.55, 20, 14, BD(lead, ink, 'h'));
      var yb = lead ? 3.65 : 2.1; flow(items, .9, yb, 6.5, 6.95 - yb, 20, 12.5, ink, tc);
    } else {
      deco(); head();
      var cy0 = 2.05;
      if (lead) { FT(.9, 2.0, 11.3, 1.2, 22, 15, BD(lead, ink, 'h')); cy0 = 3.35; }
      var nn = items.length;
      if (v3 === 1 || nn < 2) flow(items, .9, cy0, 11.2, 6.95 - cy0, 22, 13, ink, tc);
      else cards(items, .9, cy0, 11.5, 6.95 - cy0, nn >= 4 ? 2 : (v3 === 0 ? Math.min(nn, 3) : 1), 20, 1.6);
    }
  }
  if (t.fr) {
    var frc = L === 'takeaway' ? t.acc : [t.acc, t.acc2, t.dk][(idx || 0) % 3], fw = .24;
    R(0, 0, SW, fw, frc); R(0, SH - fw, SW, fw, frc); R(0, 0, fw, SH, frc); R(SW - fw, 0, fw, SH, frc);
  }
  return { bg: bg, ops: ops, t: t };
}
function fc(c, a) { return a >= 1 ? '#' + c : 'rgba(' + rgb(c) + ',' + a + ')'; }
function cqn(inch) { return (inch * 7.5).toFixed(2) + 'cqw'; }
function elStyle(o) { return ab(o.x, o.y, o.w, o.h) + (o.rot ? ';transform:rotate(' + o.rot + 'deg)' : ''); }
function sceneFor(s, t, idx) {
  var sc;
  if (s.objs) sc = { bg: s.bgc || t.bg, ops: s.objs, t: t, free: true };
  else sc = buildScene(s, t, idx);
  if (s.bgo) sc.bgo = s.bgo;
  return sc;
}
function sceneHTML(sc, edit) {
  var t = sc.t, h = '', bgo = sc.bgo, bgs = '#' + sc.bg;
  if (bgo) {
    if (bgo.t === 'c') bgs = '#' + bgo.c;
    else if (bgo.t === 'g') bgs = 'linear-gradient(' + (bgo.ang == null ? 135 : bgo.ang) + 'deg,#' + bgo.c1 + ',#' + bgo.c2 + ')';
    else if (bgo.t === 'i') { h += '<img class="im" style="' + ab(0, 0, SW, SH) + '" src="' + esc(rsv(bgo.u)) + '" alt="" referrerpolicy="no-referrer">'; if (bgo.dim) h += '<i style="' + ab(0, 0, SW, SH) + ';background:rgba(0,0,0,' + bgo.dim + ')"></i>'; }
  }
  sc.ops.forEach(function (o, k) {
    var d = edit ? ' data-n="' + k + '"' + (o.id ? ' data-id="' + o.id + '"' : '') : '';
    if (o.k === 'r') h += '<i' + d + ' style="' + elStyle(o) + ';background:' + fc(o.c, o.a) + (o.r ? ';border-radius:' + cqn(o.r) : '') + (o.lc && o.lw ? ';border:' + cq(o.lw) + ' solid #' + o.lc : '') + '"></i>';
    else if (o.k === 'e') h += '<i' + d + ' style="' + elStyle(o) + ';background:' + fc(o.c, o.a) + ';border-radius:50%' + (o.lc && o.lw ? ';border:' + cq(o.lw) + ' solid #' + o.lc : '') + '"></i>';
    else if (o.k === 'g') { var W = Math.round(o.w * 100), H = Math.round(o.h * 100); h += '<svg class="gs"' + d + ' style="' + elStyle(o) + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="' + gpath(o.sh, W, H, o.r != null ? o.r * 100 : null) + '" fill="#' + o.c + '" fill-opacity="' + (o.a == null ? 1 : o.a) + '"' + (o.lc && o.lw ? ' stroke="#' + o.lc + '" stroke-width="' + (o.lw / .72).toFixed(1) + '" stroke-linejoin="round"' : '') + '/></svg>'; }
    else if (o.k === 'v') h += vsvg(o, d + ' class="vz" style="' + elStyle(o) + '"').replace(/ width="\d+" height="\d+"/, '');
    else if (o.k === 'l') h += '<svg class="ln" viewBox="0 0 ' + SW + ' ' + SH + '" preserveAspectRatio="none"><line x1="' + o.x1 + '" y1="' + o.y1 + '" x2="' + o.x2 + '" y2="' + o.y2 + '" stroke="#' + o.c + '" stroke-width="' + (o.wp / 72).toFixed(3) + '" stroke-linecap="round"/>' + (edit ? '<line class="hit"' + d + ' x1="' + o.x1 + '" y1="' + o.y1 + '" x2="' + o.x2 + '" y2="' + o.y2 + '" stroke="transparent" stroke-width=".3"/>' : '') + '</svg>';
    else if (o.k === 'i') {
      var rad = o.sh === 'round' ? ';border-radius:' + cqn(.32) : o.sh === 'circle' ? ';border-radius:50%' : o.sh === 'arch' ? ';border-radius:' + cqn(o.w / 2) + ' ' + cqn(o.w / 2) + ' 0 0' : '';
      h += '<img class="im"' + d + ' style="' + elStyle(o) + rad + ';object-position:' + ((o.fx == null ? .5 : o.fx) * 100) + '% ' + ((o.fy == null ? .3 : o.fy) * 100) + '%" src="' + esc(rsv(o.u)) + '" alt="" referrerpolicy="no-referrer" draggable="false">';
    }
    else if (o.k === 't') {
      h += '<div class="tx"' + d + ' style="' + elStyle(o) + ';justify-content:' + { t: 'flex-start', m: 'center', b: 'flex-end' }[o.va] + ';text-align:' + { l: 'left', c: 'center', r: 'right' }[o.al] + (o.fill ? ';background:' + fc(o.fill, o.fa == null ? 1 : o.fa) + ';border-radius:' + cqn(o.r || 0) : '') + (o.pad ? ';padding:' + cqn(o.pad) : '') + '">' + o.paras.map(function (p) {
        return '<p style="font-size:' + cq(p.pt) + ';line-height:' + (o.lh * 1.2).toFixed(3) + ';font-family:' + fstack(p.ff || (p.f === 'h' ? t.hf : t.bf)) + ';margin-bottom:' + cq(p.gap) + ';color:#' + p.c + (p.b ? ';font-weight:700' : '') + (p.i ? ';font-style:italic' : '') + (p.u ? ';text-decoration:underline' : '') + '">' + p.runs.map(function (r) { return esc(r.t); }).join('') + '</p>';
      }).join('') + '</div>';
    }
  });
  return '<div class="sl' + (sc.free ? ' fr' : '') + '" style="background:' + bgs + '">' + h + '</div>';
}
function slideHTML(s, t, idx, edit) { return sceneHTML(sceneFor(s, t || th(), idx == null ? S.cur : idx), edit); }

/* ---------- Mount ---------- */
var CSS = [
'@font-face{font-family:"Archivo Black";src:url("ArchivoBlack-Regular.ttf") format("truetype");font-weight:400 700;font-style:normal;font-display:swap}',
'@font-face{font-family:"Lilita One";src:url("LilitaOne-Regular.ttf") format("truetype");font-weight:400 700;font-style:normal;font-display:swap}',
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
'.sx-cats{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 8px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.sx-cats::-webkit-scrollbar{display:none}.sx-cat{flex:none;padding:7px 14px;border-radius:99px;background:#F3F4FC;color:#4A5180;font-weight:800;font-size:13px;white-space:nowrap}.sx-cat[aria-pressed=true]{background:var(--blue);color:#fff}.sx-dots{display:contents}.sx-pop .sx-cats{max-width:min(560px,86vw)}',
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
'.sl{container-type:inline-size;position:relative;width:100%;height:auto;left:auto;top:auto;box-shadow:none;border-radius:0;aspect-ratio:16/9;overflow:hidden;font-family:Calibri,\'Segoe UI\',Arial,sans-serif;text-align:left}',
'.sl *{box-sizing:border-box}.sl i,.sl .tx,.sl img.im,.sl svg.ln{position:absolute;margin:0}.sl i{display:block}',
'.sl .tx{display:flex;flex-direction:column;overflow:hidden;word-break:normal;overflow-wrap:normal;hyphens:none}.sl .tx p{margin:0}',
'.sl img.im{object-fit:cover;object-position:50% 30%;display:block}.sl svg.ln{left:0;top:0;width:100%;height:100%;overflow:visible}',
'.sx-thumb{flex:none;width:132px;aspect-ratio:16/9;border-radius:8px;border:2px solid var(--line);padding:0;overflow:hidden;position:relative;background:none}.sx-thumb .sl{pointer-events:none;width:100%}.sx-thumb[aria-current=true]{border-color:var(--blue);box-shadow:0 3px 0 var(--blue)}',
'.sx-th .sx-theme-preview{display:block;aspect-ratio:16/9;border-radius:9px;overflow:hidden;position:relative}.sx-th .sl{pointer-events:none}',
'.sx-theme-preview > img,.sx-gal .sx-theme-cover{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}',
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
'@media(max-width:560px){.sx-src{grid-template-columns:1fr}}',
'.sx.wide{max-width:1180px}',
'.sx-stage{position:relative;border-radius:16px;overflow:visible;box-shadow:0 10px 30px rgba(20,25,60,.22)}.sx-stage .sl{border-radius:16px}',
'.sl{user-select:none;-webkit-user-select:none}.sl.fr .tx{overflow:visible}',
'.sl svg.vz,.sl svg.gs{position:absolute;overflow:visible;pointer-events:none}.sl svg.vz *,.sl svg.gs path{pointer-events:visiblePainted}.sl svg.vz{overflow:hidden}',
'.sl svg.ln{pointer-events:none}.sl svg.ln .hit{pointer-events:stroke}',
'.sx-stage .sl [data-n]{cursor:move}.sx-stage .sl [data-sel]{touch-action:none}.sl .tx[contenteditable]{outline:2px solid #4B6BFF;outline-offset:2px;user-select:text;-webkit-user-select:text;cursor:text;overflow:visible}',
'.sxo{position:absolute;inset:0;pointer-events:none;container-type:inline-size;z-index:3}',
'.sxsel{position:absolute;border:2px solid #4B6BFF;pointer-events:none}.sxsel.ed{border-style:dashed;opacity:.6}',
'.sxo .hd{position:absolute;width:13px;height:13px;margin:-7px 0 0 -7px;background:#fff;border:2px solid #4B6BFF;border-radius:4px;pointer-events:auto;touch-action:none;display:block}',
'.sxo .hd.nw{left:0;top:0;cursor:nwse-resize}.sxo .hd.n{left:50%;top:0;cursor:ns-resize}.sxo .hd.ne{left:100%;top:0;cursor:nesw-resize}.sxo .hd.e{left:100%;top:50%;cursor:ew-resize}.sxo .hd.se{left:100%;top:100%;cursor:nwse-resize}.sxo .hd.s{left:50%;top:100%;cursor:ns-resize}.sxo .hd.sw{left:0;top:100%;cursor:nesw-resize}.sxo .hd.w{left:0;top:50%;cursor:ew-resize}',
'.sxo .hd.rot{left:50%;top:-26px;border-radius:50%;cursor:grab;background:#4B6BFF}.sxo .hd.pt{border-radius:50%;cursor:crosshair}',
'.sxo .gd{position:absolute;background:#FF3D81;pointer-events:none}',
'.sx-rib,.sx-ctx{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;padding:8px;background:var(--card);border-radius:18px;box-shadow:var(--shadow)}',
'.sx-ctx{min-height:54px;margin-top:8px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin}.sx-ctx>*{flex:none}.sx-hintb{font-size:13px;font-weight:700;color:var(--muted);padding:4px 6px}',
'.sx-rb{display:inline-flex;align-items:center;gap:5px;padding:8px 11px;border-radius:12px;background:var(--bg);border:2px solid var(--line);font-weight:800;font-size:13px;color:var(--ink);white-space:nowrap}.sx-rb:active{transform:scale(.96)}.sx-rb[disabled]{opacity:.38;pointer-events:none}.sx-rb[aria-pressed=true]{background:#E4E8FF;border-color:#4B6BFF;color:#3346D6}.sx-rb.red{color:#D8402F}',
'.sx-sep{width:2px;align-self:stretch;background:var(--line);border-radius:2px;margin:2px 3px}',
'.sx-sw2{width:34px;height:34px;border-radius:10px;border:2px solid var(--line);background:var(--c,#000);padding:0;position:relative;flex:none}.sx-sw2.tt{background:var(--bg);font:900 17px Georgia,serif;color:var(--ink)}.sx-sw2.tt:after{content:"";position:absolute;left:6px;right:6px;bottom:4px;height:5px;border-radius:2px;background:var(--c,#000)}',
'.sx-ctx select.inp,.sx-ctx input.num{padding:7px 8px;border-radius:10px;font-size:13px;font-weight:800;width:auto;min-width:0}.sx-ctx input.num{width:56px;text-align:center}.sx-ctx input[type=range]{width:90px;accent-color:#4B6BFF}.sx-ctx label.sm{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:var(--muted)}',
'.sx-work{display:grid;gap:10px;margin-top:10px}.sx-work .sx-thumbs{order:2}',
'@container sxc (min-width:900px){.sx-work{grid-template-columns:140px minmax(0,1fr);align-items:start}.sx-work .sx-thumbs{order:0;flex-direction:column;overflow-y:auto;overflow-x:hidden;max-height:560px;padding:2px}.sx-work .sx-thumb{width:100%}}',
'.sx{container-type:inline-size;container-name:sxc;width:100%}',
'.sx-thumb .no{position:absolute;left:4px;top:3px;font:800 11px sans-serif;color:#fff;background:rgba(20,25,60,.6);border-radius:6px;padding:1px 6px;z-index:2}.sx-addth{flex:none;width:132px;aspect-ratio:16/9;border-radius:8px;border:2px dashed var(--line);display:grid;place-items:center;font-weight:800;color:var(--muted);font-size:13px}',
'.sx-pop{position:fixed;z-index:400;background:#fff;color:#1B2150;border-radius:18px;padding:12px;box-shadow:0 14px 44px rgba(20,25,70,.3),0 0 0 1.5px #E6E9FA;max-width:min(560px,94vw);max-height:80vh;overflow:auto;display:grid;gap:10px}',
'.sx-pop h4{margin:0;font:800 13px "Baloo 2";color:#6B7299}',
'.sx-sws{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}.sx-sws button{aspect-ratio:1;border-radius:8px;border:2px solid #E6E9FA;background:var(--c)}.sx-sws button:hover{border-color:#4B6BFF}',
'.sx-pop .sx-gal{width:min(560px,86vw)}.sx-pop .sx-gal.sh{width:min(400px,86vw)}.sx-pop .sx-gal.mo{width:min(480px,86vw)}.sx-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}.sx-gal button{border:2px solid #E6E9FA;border-radius:10px;padding:0;overflow:hidden;background:#fff;text-align:center;font-size:11px;font-weight:800;color:#4A5180}.sx-gal button:hover{border-color:#4B6BFF}.sx-gal .sl{pointer-events:none;width:100%}.sx-gal button.on{border-color:#4B6BFF;box-shadow:0 0 0 2px rgba(75,107,255,.25)}.sx-gal em{display:block;padding:4px 2px;font-style:normal}',
'.sx-gal.sh button{padding:8px 4px}.sx-gal.sh svg{width:46px;height:34px;display:block;margin:0 auto 4px}',
'.sx-gal.mo button svg{width:100%;height:64px;display:block;background:#F5F7FB}',
'.sx-gr{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.sx-gr button{height:38px;border-radius:10px;border:2px solid #E6E9FA}',
'.sx-pops{display:grid;gap:4px}.sx-pops button{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;text-align:left;font-weight:800;color:inherit}.sx-pops button:hover{background:#F0F2FC}',
'.sx-tabs{display:flex;gap:8px}.sx-tab{padding:8px 14px;border-radius:99px;background:var(--bg);font-weight:800;font-size:14px;color:var(--muted)}.sx-tab.on{background:#E4E8FF;color:#3346D6}',
'.sx-drop{border:2px dashed var(--line);border-radius:18px;padding:26px 14px;text-align:center;font-weight:800;color:var(--muted);display:grid;gap:10px;justify-items:center}',
'.sx-fr{display:grid;gap:10px}.sx-ban{font-size:13px;font-weight:700;color:var(--muted);background:var(--bg);border-radius:14px;padding:10px 12px;line-height:1.4}'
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
/* Uslublar kategoriyalar bo‘yicha: faqat tanlangan kategoriya chiziladi, qolganlari bosilganda yuklanadi */
function themeCards(cat) {
  return Object.keys(THEMES).filter(function (k) { return THEMES[k].cat === cat; }).map(function (k) {
    var t = THEMES[k], preview = t.preview ? '<img src="' + esc(t.preview) + '" alt="" loading="lazy" decoding="async">' : slideHTML(MINI, t, 0);
    return '<button type="button" class="sx-th" data-t="' + k + '" aria-pressed="' + (S.theme === k) + '"><span class="sx-theme-preview">' + preview + '</span>' + T(t.n) + '</button>';
  }).join('');
}
function catChips(cur) {
  return CATS.map(function (c) { return '<button type="button" class="sx-cat" data-cat="' + c[0] + '" aria-pressed="' + (cur === c[0]) + '">' + T(c[1]) + '</button>'; }).join('');
}
function formHTML() {
  if (!S.cat) S.cat = catOf(S.theme);
  var th2 = themeCards(S.cat);
  return '<div id="sx-form">' +
    '<section class="sx-top"><div class="sx-aur" aria-hidden="true"></div><h2>' + orb('sm') + '<span>' + T('Qanday taqdimot tayyorlaymiz?') + '</span></h2>' +
    '<div class="sx-box" id="sx-box"><textarea id="sx-topic" rows="1" maxlength="180" autocomplete="off" placeholder="' + esc(T('Masalan: ' + EX[Math.floor(Math.random() * EX.length)])) + '"></textarea>' +
    '<div class="sx-bar2"><div class="sx-tools"><button type="button" class="sx-chipb" id="sx-m-cnt" data-m="cnt"></button></div>' +
    '<button type="button" class="sx-send" id="sx-go" disabled aria-label="' + T('Taqdimot tayyorlash') + '">' + ICON_SEND + '<span class="lb" hidden></span></button></div>' +
    '<div class="sx-menu" id="sx-menu" hidden></div></div></section>' +
    '<section class="sx-card"><h3>' + T('Manba') + '</h3><div class="sx-src"><button type="button" class="sx-tile" id="sx-web" role="switch" aria-checked="' + S.web + '"><span class="em">🌐</span><b>' + T('Internetdan izlash') + '</b><small>' + T('Dolzarb ma’lumot va manbalarni tekshiradi') + '</small><i class="sx-sw"></i></button><button type="button" class="sx-tile" id="sx-attach"><span class="em">📎</span><b>' + T('Fayl biriktirish') + '</b><small>' + T('PDF, Word yoki PowerPoint asosida') + '</small></button></div><div class="ax-files" id="sx-files"></div><input id="sx-file" type="file" multiple hidden accept=".pdf,.doc,.docx,.ppt,.pptx"></section>' +
    '<section class="sx-card"><h3>' + T('Sozlamalar') + '</h3>' +
    '<div class="sx-row"><span class="lab">' + T('Dizayn uslubi') + '</span><div class="sx-cats" id="sx-cats" role="group" aria-label="' + T('Kategoriya') + '">' + catChips(S.cat) + '</div><div class="sx-themes" id="sx-themes">' + th2 + '</div></div>' +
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
  var st = document.createElement('style'); st.textContent = CSS + CSS2; document.head.appendChild(st);
  root = $('#sx-root');
  root.innerHTML = '<div class="sx"><div class="axh"><button class="icon-btn" id="sx-back" aria-label="' + T('Orqaga') + '">←</button><h1>' + T('Taqdimot tayyorlash') + '</h1></div><div id="sx-status" class="ax-status" role="status"></div>' + formHTML() + '</div>';
  bindForm(); bindEditor(); bindEditor2(); bindEditor3(); upBtn(); drawDraft();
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
  $('#sx-cats').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]'); if (!b || S.cat === b.dataset.cat) return; S.cat = b.dataset.cat;
    $$('#sx-cats .sx-cat').forEach(function (p) { p.setAttribute('aria-pressed', p === b); });
    $('#sx-themes').innerHTML = themeCards(S.cat);
  });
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
      localStorage.setItem(DKEY, JSON.stringify({ deck: d, t: Date.now() })); svState(0);
    } catch (e) {}
  }, 500);
}
function readDraft() { try { var x = JSON.parse(localStorage.getItem(DKEY) || 'null'); return x && x.deck && x.deck.slides && x.deck.slides.length ? x : null; } catch (e) { return null; } }
function drawDraft() {
  var box = $('#sx-draft'); if (!box) return;
  var d = readDraft();
  if (!d) { box.innerHTML = ''; return; }
  box.innerHTML = '<div class="sx-dr">' + orb('sm') + '<div><b>' + esc(d.deck.title || 'Taqdimot') + '</b><small>' + d.deck.slides.length + ' ' + T('ta slayd') + ' · ' + T('oxirgi taqdimot') + '</small></div><button class="go" id="sx-resume" type="button">' + T('Ochish') + '</button></div>';
  $('#sx-resume').onclick = function () { d.deck.slides.forEach(cleanSlide); S.deck = d.deck; S.theme = LEGACY[S.deck.theme] || S.deck.theme || S.theme; S.deck.theme = S.theme; S.cur = 0; showEditor(); hydrate(S.deck); };
}

/* ---------- Tuzish ---------- */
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
    d.slides.forEach(cleanSlide); fixAgenda(d.slides);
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


/* Reja: mavzudan keyingi slayd — haqiqiy slayd sarlavhalaridan tuziladi (mavzuga moslashadi) */
var GENERIC = /^(dolzarblik|kirish|xulosa|umumiy|umumiy ma.?lumot|mavzu haqida|mavzuning dolzarbligi|asosiy qism|yakun|e.tiboringiz uchun)/i;
function fixAgenda(sl) {
  var ai = -1, i; for (i = 0; i < sl.length; i++) if (sl[i].layout === 'agenda') { ai = i; break; }
  if (ai < 0) return;
  var mid = sl.filter(function (s, j) { return j > ai && s.layout !== 'takeaway' && s.layout !== 'agenda' && s.layout !== 'cover' && String(s.title || '').trim(); });
  var spec = mid.filter(function (s) { return !GENERIC.test(String(s.title).trim()); });
  if (spec.length >= 3) mid = spec;
  if (mid.length < 2) return;
  var n = Math.min(4, mid.length), pick = [], k, seen = {};
  for (k = 0; k < n; k++) { var ix = Math.round(k * (mid.length - 1) / (n - 1)); if (!seen[ix]) { seen[ix] = 1; pick.push(mid[ix]); } }
  sl[ai].bullets = pick.map(function (s) {
    var h = String(s.title).replace(/[:\u2014\u2013]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60), l = String(s.lead || '').replace(/\s+/g, ' ').trim();
    if (l.length > 80) { l = l.slice(0, 80); var sp = l.lastIndexOf(' '); if (sp > 40) l = l.slice(0, sp); l = l.replace(/[,;:\s]+$/, ''); }
    return l ? h + ': ' + l : h;
  });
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

/* Rasm moslik hisobi: mavzuga aloqasiz (ayniqsa Wikimedia) rasmlar chiqarib tashlanadi */
var IMG_STOP = { with: 1, from: 1, that: 1, this: 1, photo: 1, image: 1, picture: 1, stock: 1, high: 1, quality: 1, portrait: 1, historical: 1, modern: 1, concept: 1, illustration: 1, diagram: 1, view: 1, close: 1, background: 1 };
function normU(x) { return String(x || '').toLowerCase().replace(/[’'ʻʼ`‘]/g, ''); }
function qWords(qs) { var o = {}; (qs || []).forEach(function (q) { (String(q).toLowerCase().match(/[a-z]{4,}/g) || []).forEach(function (w) { if (!IMG_STOP[w]) o[w.slice(0, 5)] = 1; }); }); return Object.keys(o); }
function imgScore(x, ws) { var t = (String(x.title || '') + ' ' + String(x.alt || '') + ' ' + String(x.tags || '') + ' ' + String(x.page || '')).toLowerCase(), n = 0; ws.forEach(function (w) { if (t.indexOf(w) >= 0) n++; }); return n; }
function isWiki(x) { return /wikimedia|wikipedia/i.test(String(x.url || '') + ' ' + String(x.page || '')); }
function rankImgs(list, qs) {
  var ws = qWords(qs); if (!ws.length) return (list || []).slice();
  var need = Math.max(1, Math.ceil(ws.length * 0.6));
  return (list || []).map(function (x, i) { return { x: x, s: imgScore(x, ws), i: i }; })
    .filter(function (o) { var judged = !!(o.x.title || o.x.tags || o.x.alt); if (isWiki(o.x)) return o.s >= need; return o.s > 0 || !judged; })
    .sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (o) { return o.x; });
}
/* Qo'shimcha manbalar (brauzerdan to'g'ridan-to'g'ri): Wikipedia maqola rasmlari va Openverse */
async function jget(u) { var r = await fetch(u, { mode: 'cors' }); if (!r.ok) throw Error('net'); return r.json(); }
async function wikiImgs(q) {
  var d = await jget('https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=' + encodeURIComponent(q) + '&gsrlimit=10&prop=pageimages|info&piprop=thumbnail&pithumbsize=1000&inprop=url&format=json&origin=*');
  var pg = d.query && d.query.pages ? Object.keys(d.query.pages).map(function (k) { return d.query.pages[k]; }) : [];
  pg.sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
  return pg.filter(function (x) { return x.thumbnail && x.thumbnail.source; }).map(function (x) { return { url: x.thumbnail.source, title: x.title, artist: 'Wikipedia', license: 'CC BY-SA', page: x.fullurl || '' }; });
}
async function ovImgs(q) {
  var d = await jget('https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) + '&page_size=20&mature=false&license_type=commercial');
  return (d.results || []).filter(function (x) { return x.thumbnail || x.url; }).map(function (x) {
    return { url: x.thumbnail || x.url, title: x.title || '', tags: (x.tags || []).map(function (t) { return t.name; }).join(' '), artist: x.creator || '', license: String(x.license || '').toUpperCase() + (x.license_version ? ' ' + x.license_version : ''), page: x.foreign_landing_url || '' };
  });
}
var FQ = {};
function findImages(qs, loose) {
  var key = qs.join('|') + (loose ? '|1' : '');
  if (FQ[key]) return FQ[key];
  var q0 = qs[0];
  FQ[key] = Promise.all([fetchImages(qs, loose).catch(function () { return []; }), wikiImgs(q0).catch(function () { return []; }), ovImgs(q0).catch(function () { return []; })]).then(function (res) {
    var out = [], seen = {};
    res.forEach(function (l) { (l || []).forEach(function (x) { if (x && x.url && !seen[x.url]) { seen[x.url] = 1; out.push(x); } }); });
    return rankImgs(out, qs).slice(0, 24);
  });
  FQ[key].catch(function () { delete FQ[key]; });
  return FQ[key];
}
/* Qo'lda qidirishda o'zbekcha so'z yozilsa — taqdimotdagi mos inglizcha so'rovga almashtiriladi */
function toEnglish(q, deck) {
  var w = (normU(q).match(/[a-z0-9]{3,}/g) || []).map(function (x) { return x.slice(0, 5); }); if (!w.length || !deck) return q;
  var has = function (txt) { txt = normU(txt); return w.some(function (x) { return txt.indexOf(x) >= 0; }); };
  var eng = [deck.topicEn].concat(deck.slides.map(function (s) { return s.imageQuery; })).filter(Boolean).join(' ');
  if (has(eng)) return q;
  for (var i = 0; i < deck.slides.length; i++) { var s = deck.slides[i]; if (s.imageQuery && has(s.title)) return s.imageQuery; }
  if (deck.topicEn && has(deck.topic)) return deck.topicEn;
  return q;
}
async function loadImages() {
  var deck = S.deck, gid = S.gid; if (!S.imgs || !deck) return;
  var fr = !!th(deck).fr, okL = function (s) { return s.layout === 'cover' || s.layout === 'concept' || s.layout === 'image' || (fr && s.layout === 'agenda'); };
  var idx = []; deck.slides.forEach(function (s, i) { if (okL(s) && !s.imageQuery && deck.topicEn) s.imageQuery = deck.topicEn; if (okL(s) && s.imageQuery) idx.push(i); });
  if (idx.length > 8) { var pick = []; for (var k = 0; k < 8; k++) pick.push(idx[Math.round(k * (idx.length - 1) / 7)]); idx = pick; }
  var used = {}, q = idx.slice(), fails = 0, found = 0;
  S.imgBusy++; chip();
  async function work() {
    while (q.length) {
      var i = q.shift(), s = deck.slides[i];
      try {
        var qs = [s.imageQuery, s.imageAlt]; if (s.layout === 'cover' && deck.topicEn) qs.push(deck.topicEn);
        qs = qs.filter(function (x, j) { return x && qs.indexOf(x) === j; });
        var list = [], bestSc = -1;
        for (var qi = 0; qi < qs.length; qi++) {
          var got = await findImages([qs[qi]]); if (S.gid !== gid) return;
          if (!got.length) continue;
          var sc0 = imgScore(got[0], qWords([qs[qi]]));
          if (sc0 > bestSc) { bestSc = sc0; list = got; }
          if (sc0 > 0) break;
        }
        s.cands = list;
        var c = list.filter(function (x) { return !used[x.url]; })[0];
        if (c) { s.image = c; used[c.url] = 1; found++; }
      } catch (e) { fails++; }
      if (S.deck === deck) { paintThumbs(); if (S.cur === i && !deck.slides[i].objs) { paintStage(); paintPanel(); } }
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

/* ---------- Muharrir (PowerPoint uslubida) ---------- */
var OID = 0, HND = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
function cur() { return S.deck.slides[S.cur]; }
function oid() { return 'o' + Date.now().toString(36) + (++OID); }
function opById(s, id) { var a = s.objs || []; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
function selObjs() { if (!S.deck || !S.sel) return []; var s = cur(); return S.sel.map(function (id) { return opById(s, id); }).filter(Boolean); }
function bbox(o) { if (o.k === 'l') return { x: Math.min(o.x1, o.x2), y: Math.min(o.y1, o.y2), w: Math.abs(o.x2 - o.x1), h: Math.abs(o.y2 - o.y1) }; return o; }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function hex(c) { return String(c || '000000').replace('#', '').toUpperCase(); }

/* --- Tarix (bekor qilish / qaytarish) --- */
function deckLite() { var d = S.deck; return JSON.stringify({ title: d.title, theme: d.theme, hf: d.hf, bf: d.bf, slides: d.slides.map(function (s) { var c = {}; for (var k in s) if (k !== 'cands') c[k] = s[k]; return c; }) }); }
function snap() { S.hist.push(deckLite()); if (S.hist.length > 60) S.hist.shift(); S.redo = []; upUndo(); }
function snapK(k) { var n = Date.now(); if (k !== S.lk || n - S.lt > 1200) snap(); S.lk = k; S.lt = n; }
function upUndo() { var u = $('#sx-ed [data-act=undo]'), r = $('#sx-ed [data-act=redo]'); if (u) u.disabled = !S.hist.length; if (r) r.disabled = !S.redo.length; }
function restore(str) {
  var d = JSON.parse(str), D = S.deck; D.title = d.title; D.theme = d.theme; D.hf = d.hf; D.bf = d.bf; D.slides = d.slides; S.cur = Math.min(S.cur, d.slides.length - 1); S.sel = []; S.blob = null;
  var ti = $('#sx-title'); if (ti) ti.value = d.title; S.editing = null; paintAll(); touch();
}
function undo() { if (!S.hist.length) return; S.redo.push(deckLite()); restore(S.hist.pop()); upUndo(); }
function redo() { if (!S.redo.length) return; S.hist.push(deckLite()); restore(S.redo.pop()); upUndo(); }

/* --- Erkin tahrirlash rejimi: avtomatik maket elementlarga aylanadi --- */
function ensureFree(nosnap) {
  var s = cur(); if (s.objs) return false;
  if (!nosnap) snap();
  var sc = buildScene(s, th(), S.cur);
  s.objs = sc.ops.map(function (o) { var c = clone(o); c.id = oid(); return c; });
  s.bgc = sc.bg; paintStage(); paintThumbs(); paintPanel(); touch(); return true;
}
function backAuto() {
  var s = cur(); if (!s.objs) return;
  var go = function () { snap(); delete s.objs; delete s.bgc; S.sel = []; paintAll(); touch(); };
  if (B.ask) B.ask('Maketga qaytasizmi?', 'Qo’lda qilingan o’zgarishlar o’chadi va slayd avtomatik maketga qaytadi.', 'Qaytarish', go); else go();
}

/* --- Chizish --- */
function paintAll() { paintStage(); paintThumbs(); paintPanel(); paintSrcs(); paintNotes(); paintCount(); paintCtx(); upUndo(); }
function paintStage() {
  if (!S.deck || S.editing) return;
  var s = cur(); $('#sx-stage').innerHTML = slideHTML(s, null, S.cur, true) + '<div class="sxo" id="sx-ov"></div>';
  var p = $('#sx-ed [data-a=prev]'), n = $('#sx-ed [data-a=next]'); if (p) p.disabled = S.cur === 0; if (n) n.disabled = S.cur >= S.deck.slides.length - 1;
  paintSel();
}
function paintLight() {
  if (S.editing) return; var st = $('#sx-stage .sl'); if (!st) return;
  var tmp = document.createElement('div'); tmp.innerHTML = slideHTML(cur(), null, S.cur, true); st.replaceWith(tmp.firstChild); paintSel();
}
function paintThumb1() { var b = $('.sx-thumb[data-i="' + S.cur + '"]'); if (b) b.innerHTML = '<span class="no">' + (S.cur + 1) + '</span>' + slideHTML(cur(), th(), S.cur); }
function paintSel0() {
  var ov = $('#sx-ov'); if (!ov) return;
  var l = selObjs(), h = '', one = l.length === 1;
  $$('#sx-stage [data-sel]').forEach(function (e) { e.removeAttribute('data-sel'); });
  l.forEach(function (o) {
    var el = $('#sx-stage [data-id="' + o.id + '"]'); if (el) el.setAttribute('data-sel', '1');
    var b = bbox(o);
    h += '<div class="sxsel' + (S.editing === o.id ? ' ed' : '') + '" style="' + ab(b.x, b.y, b.w, b.h) + (o.rot ? ';transform:rotate(' + o.rot + 'deg)' : '') + '">';
    if (one && o.k !== 'l' && S.editing !== o.id) h += HND.map(function (n) { return '<b class="hd ' + n + '" data-hd="' + n + '"></b>'; }).join('') + '<b class="hd rot" data-hd="rot"></b>';
    h += '</div>';
    if (one && o.k === 'l') h += '<b class="hd pt" data-hd="p1" style="left:' + (o.x1 * 7.5).toFixed(2) + 'cqw;top:' + (o.y1 * 7.5).toFixed(2) + 'cqw"></b><b class="hd pt" data-hd="p2" style="left:' + (o.x2 * 7.5).toFixed(2) + 'cqw;top:' + (o.y2 * 7.5).toFixed(2) + 'cqw"></b>';
  });
  (S.guides || []).forEach(function (g) { h += g.x != null ? '<i class="gd" style="left:' + (g.x * 7.5).toFixed(2) + 'cqw;top:0;width:1px;height:100%"></i>' : '<i class="gd" style="top:' + (g.y * 7.5).toFixed(2) + 'cqw;left:0;height:1px;width:100%"></i>'; });
  ov.innerHTML = h;
}
function mod(fn, key, noCtx) {
  var l = selObjs(); if (!l.length) return; if (key) snapK(key); else snap();
  l.forEach(fn); paintLight(); paintThumb1(); touch(); if (!noCtx) paintCtx();
}
function allP(o, k) { return o.paras.length && o.paras.every(function (p) { return !!p[k]; }); }
function fontOpts(face) { var a = FONTS.slice(); if (a.indexOf(face) < 0) a.unshift(face); return a.map(function (f) { return '<option value="' + esc(f) + '"' + (f === face ? ' selected' : '') + ' style="font-family:' + esc(fstack(f)) + '">' + esc(f) + '</option>'; }).join(''); }
function alIco(k) { var w = { l: [2, 14, 2, 10], c: [2, 14, 4, 12], r: [2, 14, 6, 14], t: 0 }[k] || [2, 14, 2, 10]; var ys = [3, 7, 11], xs = [[w[0], w[1]], [w[2], w[3]], [w[0], w[1]]]; if (k === 'c') xs = [[2, 14], [4, 12], [2, 14]]; if (k === 'r') xs = [[2, 14], [6, 14], [2, 14]]; if (k === 'l') xs = [[2, 14], [2, 10], [2, 14]]; return '<svg viewBox="0 0 16 14" width="16" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' + ys.map(function (y, i) { return '<path d="M' + xs[i][0] + ',' + y + 'H' + xs[i][1] + '"/>'; }).join('') + '</svg>'; }
function vIco(k) { var y = { t: 2, m: 6, b: 10 }[k]; return '<svg viewBox="0 0 16 14" width="16" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2,1.5H14M2,12.5H14" opacity=".35"/><path d="M5,' + y + 'H11"/></svg>'; }
function rb(act, label, o) { o = o || {}; return '<button type="button" class="sx-rb' + (o.cls ? ' ' + o.cls : '') + '" data-act="' + act + '"' + (o.v != null ? ' data-v="' + o.v + '"' : '') + (o.on != null ? ' aria-pressed="' + !!o.on + '"' : '') + (o.t ? ' title="' + esc(T(o.t)) + '"' : '') + '>' + label + '</button>'; }
function sw2(key, c, tt, title) { return '<button type="button" class="sx-sw2' + (tt ? ' tt' : '') + '" data-act="pick" data-key="' + key + '" style="--c:' + (c ? '#' + c : 'transparent') + '" title="' + esc(T(title || 'Rang')) + '">' + (tt ? 'A' : '') + '</button>'; }
function paintCtx0() {
  var box = $('#sx-ctx'); if (!box) return; var l = selObjs(), t = th(), h = '';
  if (!l.length) { box.innerHTML = '<span class="sx-hintb">' + T('Slayddagi elementni bosing — ko’chirish, o’lchami, shrifti va rangini o’zgartirish mumkin. Matnni tahrirlash uchun ikki marta bosing.') + '</span>'; return; }
  var kinds = {}; l.forEach(function (o) { kinds[o.k] = 1; }); var ks = Object.keys(kinds), same = ks.length === 1 ? ks[0] : '', o = l[0];
  if (same === 't') {
    var p = o.paras[0] || { pt: 16, c: '000000' }, face = p.ff || (p.f === 'h' ? t.hf : t.bf);
    h += '<select class="inp" data-act="font" aria-label="' + T('Shrift') + '">' + fontOpts(face) + '</select>' + rb('sz-', 'A−', { t: 'Kichiklashtirish' }) + '<input class="inp num" data-act="size" type="number" min="6" max="200" value="' + Math.round(p.pt) + '" aria-label="' + T('Shrift o’lchami') + '">' + rb('sz+', 'A+', { t: 'Kattalashtirish' }) +
      rb('bold', '<b>B</b>', { on: allP(o, 'b'), t: 'Qalin' }) + rb('italic', '<i>I</i>', { on: allP(o, 'i'), t: 'Qiyshiq' }) + rb('under', '<u>U</u>', { on: allP(o, 'u'), t: 'Tagiga chizish' }) + sw2('tc', p.c, 1, 'Matn rangi') + '<i class="sep sx-sep"></i>' +
      ['l', 'c', 'r'].map(function (a) { return rb('al', alIco(a), { v: a, on: o.al === a, t: 'Tekislash' }); }).join('') + ['t', 'm', 'b'].map(function (a) { return rb('va', vIco(a), { v: a, on: o.va === a, t: 'Vertikal' }); }).join('') +
      '<select class="inp" data-act="lh" aria-label="' + T('Qator oralig’i') + '">' + [1, 1.15, 1.3, 1.5, 2].map(function (v) { return '<option value="' + v + '"' + (Math.abs((o.lh || 1) - v) < .01 ? ' selected' : '') + '>↕ ' + v + '</option>'; }).join('') + '</select>' + sw2('tfill', o.fill, 0, 'Matn orqa foni') + rb('fit', T('Sig’dirish'), { t: 'Matnni quti ichiga sig’dirish' });
  } else if (same === 'r' || same === 'e' || same === 'g') {
    h += '<label class="sm">' + T('To’ldirish') + sw2('fill', o.c, 0, 'To’ldirish rangi') + '</label><label class="sm">' + T('Shaffoflik') + '<input type="range" data-act="opacity" min="5" max="100" value="' + Math.round((o.a == null ? 1 : o.a) * 100) + '"></label>' +
      '<label class="sm">' + T('Chiziq') + sw2('lc', o.lc, 0, 'Chiziq rangi') + '</label><select class="inp" data-act="lw" aria-label="' + T('Chiziq qalinligi') + '">' + [0, 1, 2, 3, 4, 6, 8].map(function (v) { return '<option value="' + v + '"' + ((o.lw || 0) === v ? ' selected' : '') + '>' + (v ? v + ' pt' : T('Chiziqsiz')) + '</option>'; }).join('') + '</select>';
    if (same === 'r' || o.sh === 'roundRect') h += '<label class="sm">' + T('Burchak') + '<input type="range" data-act="radius" min="0" max="150" value="' + Math.round((o.r != null ? o.r : .25) * 100) + '"></label>';
  } else if (same === 'i') {
    h += ['rect', 'round', 'circle', 'arch'].map(function (a) { return rb('imsh', { rect: '▭', round: '▢', circle: '◯', arch: '⌒' }[a], { v: a, on: (o.sh || 'rect') === a, t: { rect: 'To’rtburchak', round: 'Yumaloq burchak', circle: 'Aylana', arch: 'Arka' }[a] }); }).join('') + '<i class="sx-sep"></i>' + rb('swap', '🔄 ' + T('Almashtirish')) +
      '<span class="sx-hintb">' + T('Rasm ichida ko’rinish:') + '</span>' + [['l', '◀'], ['r', '▶'], ['u', '▲'], ['d', '▼']].map(function (a) { return rb('focus', a[1], { v: a[0], t: 'Rasm ichidagi o’rnini o’zgartirish' }); }).join('');
  } else if (same === 'v') {
    h += '<label class="sm">' + T('Rang') + sw2('c', o.c, 0, 'Birinchi rang') + sw2('c2', o.c2, 0, 'Ikkinchi rang') + '</label><label class="sm">' + T('Shaffoflik') + '<input type="range" data-act="opacity" min="5" max="100" value="' + Math.round((o.a == null ? 1 : o.a) * 100) + '"></label>' + rb('flip', '⇋', { v: 'h', t: 'Gorizontal aylantirish' }) + rb('flip', '⇅', { v: 'v', t: 'Vertikal aylantirish' }) + rb('reseed', '🎲 ' + T('Boshqa shakl'));
  } else if (same === 'l') {
    h += '<label class="sm">' + T('Rang') + sw2('c', o.c, 0, 'Chiziq rangi') + '</label><select class="inp" data-act="wp" aria-label="' + T('Qalinlik') + '">' + [1, 2, 3, 4.5, 6, 9, 12].map(function (v) { return '<option value="' + v + '"' + (o.wp === v ? ' selected' : '') + '>' + v + ' pt</option>'; }).join('') + '</select>';
  }
  if (same) h += '<i class="sx-sep"></i>';
  h += rb('front', '⬆', { t: 'Oldinga olib chiqish' }) + rb('back', '⬇', { t: 'Orqaga yuborish' }) + rb('pop-align', '⫴', { t: 'Slaydga nisbatan tekislash' }) + rb('dup', '⧉', { t: 'Nusxa olish' }) + rb('del', '🗑', { cls: 'red', t: 'O’chirish' });
  box.innerHTML = h;
}

/* --- Qo'shish --- */
function addObj(o, keepEdit) {
  var s = cur(); snap(); ensureFree(true); o.id = oid(); s.objs.push(o); S.sel = [o.id]; paintStage(); paintThumbs(); paintCtx(); touch(); return o;
}
function addText(kind) {
  var t = th(), pr = { h1: { pt: 44, f: 'h', b: true, w: 9, h: 1.3, tx: 'Sarlavha' }, p: { pt: 28, f: 'b', w: 6, h: 1.2, tx: 'Matn yozing' }, s: { pt: 18, f: 'b', w: 5, h: .8, tx: 'Izoh yozing' } }[kind || 'p'] || { pt: 28, f: 'b', w: 6, h: 1.2, tx: 'Matn yozing' };
  var o = addObj({ k: 't', x: (SW - pr.w) / 2, y: (SH - pr.h) / 2, w: pr.w, h: pr.h, paras: [P(T(pr.tx), { pt: pr.pt, f: pr.f, c: t.ink, b: pr.b })], va: 't', al: 'l', lh: 1 });
  setTimeout(function () { enterEdit(o.id); }, 40);
}
function addShape(sh) { var t = th(); addObj({ k: 'g', sh: sh, x: (SW - 3) / 2, y: (SH - 2.1) / 2, w: 3, h: 2.1, c: t.acc, a: 1, lc: '', lw: 0, r: .3 }); }
function addLine() { var t = th(); addObj({ k: 'l', x1: 4, y1: 3.75, x2: 9.3, y2: 3.75, c: t.ink, wp: 4.5 }); }
function addDecor(m) { var t = th(); addObj({ k: 'v', m: m, x: 4.2, y: 2.3, w: 4.9, h: 3.0, c: t.acc, c2: m === 'blob' || m === 'quarter' ? t.acc2 : '', a: .85, seed: Math.floor(Math.random() * 9000) + 1, fl: '' }); }
function addImgObj(u, ratio, cr) {
  var w = 6.4, h = w / (ratio || 1.5); if (h > 5) { h = 5; w = h * (ratio || 1.5); }
  addObj({ k: 'i', x: (SW - w) / 2, y: (SH - h) / 2, w: w, h: h, u: u, sh: 'rect', fx: .5, fy: .5, cr: cr || null });
}
function chooseFile(cb) {
  var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.style.display = 'none'; document.body.appendChild(f);
  f.onchange = function () { var file = f.files && f.files[0]; f.remove(); if (file) cb(file); }; f.click();
}
async function devImage(cb) {
  chooseFile(async function (file) {
    if (!/^image\//.test(file.type)) { status('Faqat rasm fayli tanlang.', true); return; }
    try { status('Rasm tayyorlanmoqda…'); var r = await fileToLoc(file); status(''); cb(r); } catch (e) { status('Rasmni ochib bo’lmadi.', true); }
  });
}
function dupSel() {
  var s = cur(), l = selObjs(); if (!l.length) return; snap(); var ids = [];
  l.forEach(function (o) { var c = clone(o); c.id = oid(); if (c.k === 'l') { c.x1 += .3; c.x2 += .3; c.y1 += .3; c.y2 += .3; } else { c.x += .3; c.y += .3; } s.objs.push(c); ids.push(c.id); });
  S.sel = ids; paintStage(); paintThumb1(); paintCtx(); touch();
}
function delSel() { var s = cur(); if (!S.sel.length) return; snap(); s.objs = s.objs.filter(function (o) { return S.sel.indexOf(o.id) < 0; }); S.sel = []; paintStage(); paintThumb1(); paintCtx(); touch(); }
function reorder(front) {
  var s = cur(), l = selObjs(); if (!l.length) return; snap();
  var rest = s.objs.filter(function (o) { return S.sel.indexOf(o.id) < 0; }), pick = s.objs.filter(function (o) { return S.sel.indexOf(o.id) >= 0; });
  s.objs = front ? rest.concat(pick) : pick.concat(rest); paintStage(); paintThumb1(); touch();
}
function alignSel(how) {
  mod(function (o) {
    var b = bbox(o), dx = 0, dy = 0;
    if (how === 'l') dx = 0 - b.x; else if (how === 'c') dx = (SW - b.w) / 2 - b.x; else if (how === 'r') dx = SW - b.w - b.x;
    else if (how === 't') dy = 0 - b.y; else if (how === 'm') dy = (SH - b.h) / 2 - b.y; else if (how === 'b') dy = SH - b.h - b.y;
    if (o.k === 'l') { o.x1 += dx; o.x2 += dx; o.y1 += dy; o.y2 += dy; } else { o.x += dx; o.y += dy; }
  });
}
function applyColor(key, c) {
  var t = th();
  mod(function (o) {
    if (key === 'tc') o.paras.forEach(function (p) { p.c = c; });
    else if (key === 'tfill') { o.fill = c; if (c && !o.pad) o.pad = .12; if (!c) o.pad = 0; }
    else if (key === 'fill') o.c = c || o.c;
    else if (key === 'lc') { o.lc = c; if (c && !o.lw) o.lw = 2; }
    else if (key === 'c') o.c = c || o.c;
    else if (key === 'c2') o.c2 = c;
  }, 'col' + key);
}
function fitText(o) {
  var t = th(), f = 1, g = 0;
  function h(k) { return tH(o.paras.map(function (p) { var q = clone(p); q.pt = Math.max(6, p.pt * k); return q; }), o.w - (o.pad || 0) * 2, o.lh || 1, t); }
  while (h(f) > o.h - (o.pad || 0) * 2 && f > .25 && g++ < 80) f -= .03;
  var k = Math.max(.25, f); o.paras.forEach(function (p) { p.pt = Math.max(6, Math.round(p.pt * k * 2) / 2); });
}

/* --- Sichqoncha / barmoq bilan tahrirlash --- */
function stagePt(e) { var r = $('#sx-stage').getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * SW, y: (e.clientY - r.top) / r.height * SH }; }
function union(bs) { var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; bs.forEach(function (b) { x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h); }); return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }; }
function snapAxis(mine, cands, thr) {
  var best = null;
  mine.forEach(function (m) { cands.forEach(function (c) { var d = c - m; if (Math.abs(d) <= thr && (!best || Math.abs(d) < Math.abs(best.d))) best = { d: d, at: c }; }); });
  return best;
}
function onDown(e) {
  if (!S.deck || (e.button != null && e.button > 0)) return;
  var st = e.target.closest('#sx-stage'); if (!st) return;
  closePop();
  if (S.editing) { if (e.target.closest('.tx[contenteditable]')) return; finishEdit(); }
  var hd = e.target.closest('[data-hd]');
  if (hd) { e.preventDefault(); startXform(e, hd.dataset.hd); return; }
  var el = e.target.closest('#sx-stage .sl [data-n]');
  if (!el) { if (S.sel.length) { S.sel = []; paintSel(); paintCtx(); } return; }
  e.preventDefault();
  var i = +el.dataset.n, s = cur();
  ensureFree(true);
  var o = s.objs[i]; if (!o) return;
  if (e.shiftKey) { var k = S.sel.indexOf(o.id); if (k >= 0) S.sel.splice(k, 1); else S.sel.push(o.id); }
  else if (S.sel.indexOf(o.id) < 0) S.sel = [o.id];
  var now = Date.now(), dbl = S.ld && S.ld.id === o.id && now - S.ld.t < 380 && Math.hypot(e.clientX - S.ld.x, e.clientY - S.ld.y) < 8;
  S.ld = { id: o.id, t: now, x: e.clientX, y: e.clientY };
  paintSel(); paintCtx();
  if (dbl && o.k === 't') { S.ld = null; enterEdit(o.id); return; }
  startDrag(e);
}
function startDrag(e) {
  var s = cur(), l = selObjs(); if (!l.length) return;
  var p0 = stagePt(e), st = l.map(clone), moved = false, ids = S.sel.slice();
  var others = s.objs.filter(function (o) { return ids.indexOf(o.id) < 0 && o.k !== 'v'; }).map(bbox), ub = union(st.map(bbox));
  var xs = [0, SW / 2, SW], ys = [0, SH / 2, SH]; others.forEach(function (b) { xs.push(b.x, b.x + b.w / 2, b.x + b.w); ys.push(b.y, b.y + b.h / 2, b.y + b.h); });
  function mv(ev) {
    var p = stagePt(ev), dx = p.x - p0.x, dy = p.y - p0.y;
    if (!moved) { if (Math.hypot(dx, dy) < .06) return; moved = true; snap(); }
    if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    var g = [];
    if (!ev.altKey) {
      var sx = dx ? snapAxis([ub.x + dx, ub.x + dx + ub.w / 2, ub.x + dx + ub.w], xs, .1) : null, sy = dy || !dx ? snapAxis([ub.y + dy, ub.y + dy + ub.h / 2, ub.y + dy + ub.h], ys, .1) : null;
      if (sx) { dx += sx.d; g.push({ x: sx.at }); } if (sy) { dy += sy.d; g.push({ y: sy.at }); }
    }
    l.forEach(function (o, i) { var a = st[i]; if (o.k === 'l') { o.x1 = a.x1 + dx; o.y1 = a.y1 + dy; o.x2 = a.x2 + dx; o.y2 = a.y2 + dy; } else { o.x = a.x + dx; o.y = a.y + dy; } });
    S.guides = g; paintLight();
  }
  function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); S.guides = null; if (moved) { paintLight(); paintThumb1(); touch(); } }
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
}
function startXform(e, hn) {
  var o = selObjs()[0]; if (!o) return;
  var s0 = clone(o), p0 = stagePt(e), moved = false, b = bbox(o), cx = b.x + b.w / 2, cy = b.y + b.h / 2, th0 = (o.rot || 0) * Math.PI / 180;
  function mv(ev) {
    var p = stagePt(ev), dx = p.x - p0.x, dy = p.y - p0.y;
    if (!moved) { if (Math.hypot(dx, dy) < .03) return; moved = true; snap(); }
    if (hn === 'p1') { o.x1 = s0.x1 + dx; o.y1 = s0.y1 + dy; }
    else if (hn === 'p2') { o.x2 = s0.x2 + dx; o.y2 = s0.y2 + dy; }
    else if (hn === 'rot') { var a = Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI + 90; a = ((a % 360) + 360) % 360; if (ev.shiftKey || Math.min(a % 90, 90 - a % 90) < 3) a = Math.round(a / 15) * 15 % 360; o.rot = Math.round(a * 10) / 10; }
    else {
      var c = Math.cos(-th0), sn = Math.sin(-th0), lx = dx * c - dy * sn, ly = dx * sn + dy * c;
      var sx = hn.indexOf('e') >= 0 ? 1 : hn.indexOf('w') >= 0 ? -1 : 0, sy = hn.indexOf('s') >= 0 ? 1 : hn.indexOf('n') >= 0 ? -1 : 0;
      var w = sx ? s0.w + sx * lx : s0.w, h = sy ? s0.h + sy * ly : s0.h;
      if (ev.shiftKey && sx && sy) { var ar = s0.w / s0.h; if (Math.abs(w / s0.w) > Math.abs(h / s0.h)) h = w / ar; else w = h * ar; }
      w = Math.max(.15, w); h = Math.max(.15, h);
      var ox = sx * (w - s0.w) / 2, oy = sy * (h - s0.h) / 2, ncx = cx + ox * Math.cos(th0) - oy * Math.sin(th0), ncy = cy + ox * Math.sin(th0) + oy * Math.cos(th0);
      o.w = w; o.h = h; o.x = ncx - w / 2; o.y = ncy - h / 2;
    }
    paintLight();
  }
  function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); if (moved) { paintThumb1(); touch(); } }
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
}

/* --- Matnni joyida tahrirlash --- */
function blockText(n) { var r = ''; [].forEach.call(n.childNodes, function (c) { r += c.nodeType === 3 ? c.nodeValue : c.nodeName === 'BR' ? '\n' : blockText(c); }); return r; }
function readParas(el) {
  var out = [];
  [].forEach.call(el.childNodes, function (c) { var tt = c.nodeType === 3 ? c.nodeValue : blockText(c); if (c.nodeType !== 3 && /\n$/.test(tt)) tt = tt.slice(0, -1); tt.split('\n').forEach(function (x) { out.push(x.replace(/\u00a0/g, ' ')); }); });
  while (out.length > 1 && !out[out.length - 1].trim()) out.pop();
  return out;
}
function enterEdit(id) {
  var s = cur(), o = opById(s, id); if (!o || o.k !== 't') return;
  var el = $('#sx-stage .tx[data-id="' + id + '"]'); if (!el) return;
  S.editing = id; S.editIdx = S.cur; S.sel = [id]; snap(); paintSel(); paintCtx();
  el.contentEditable = 'true'; el.spellcheck = false; el.focus();
  var rg = document.createRange(); rg.selectNodeContents(el); var sl = getSelection(); sl.removeAllRanges(); sl.addRange(rg);
  el.addEventListener('paste', function (e) { e.preventDefault(); var tx = (e.clipboardData || window.clipboardData).getData('text'); document.execCommand('insertText', false, tx); });
  el.addEventListener('keydown', function (e) { if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); e.stopPropagation(); finishEdit(); } });
  el.addEventListener('blur', function () { setTimeout(function () { if (S.editing === id) finishEdit(); }, 0); });
}
function finishEdit() {
  var id = S.editing; if (!id) return; S.editing = null;
  var s = S.deck.slides[S.editIdx] || cur(), o = opById(s, id), el = $('#sx-stage .tx[data-id="' + id + '"]');
  if (o && el) {
    var lines = readParas(el), old = o.paras, oldT = old.map(function (p) { return p.runs.map(function (r) { return r.t; }).join(''); });
    if (!lines.join('\n').trim()) { s.objs = s.objs.filter(function (x) { return x.id !== id; }); S.sel = []; }
    else if (lines.join('\n') !== oldT.join('\n')) {
      o.paras = lines.map(function (tx, j) { var b = old[Math.min(j, old.length - 1)] || P('', { pt: 24 }); return { runs: [{ t: tx, b: b.b, i: b.i }], pt: b.pt, f: b.f, ff: b.ff, c: b.c, b: b.b, i: b.i, u: b.u, gap: b.gap || 0 }; });
    }
  }
  if (S.cur === S.editIdx) { paintStage(); paintThumb1(); paintCtx(); } touch();
}

/* --- Tugmalar --- */
function onKey(e) {
  if (!S.deck) return; var ed = $('#sx-ed'); if (!ed || ed.hidden || !isEdOpen()) return;
  var tg = e.target, typing = tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable);
  var mod2 = e.ctrlKey || e.metaKey, k = e.key;
  if (k === 'F5') { e.preventDefault(); play(e.shiftKey ? S.cur : 0); return; }
  var so = $('#sx-sort'); if (so) { if (k === 'Escape') so.remove(); return; }
  if (S.editing) return;
  if (mod2 && !typing && (k === 'z' || k === 'Z')) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod2 && !typing && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
  if (typing) return;
  if (k === 'PageUp' || k === 'PageDown') { e.preventDefault(); S.cur = Math.max(0, Math.min(S.deck.slides.length - 1, S.cur + (k === 'PageDown' ? 1 : -1))); S.sel = []; paintAll(); return; }
  var l = selObjs();
  if (mod2 && (k === 'd' || k === 'D') && l.length) { e.preventDefault(); dupSel(); return; }
  if (mod2 && (k === 'c' || k === 'C') && l.length) { S.clip = l.map(clone); return; }
  if (mod2 && (k === 'v' || k === 'V') && S.clip && S.clip.length) { e.preventDefault(); snap(); ensureFree(true); var s = cur(), ids = []; S.clip.forEach(function (o) { var c = clone(o); c.id = oid(); if (c.k === 'l') { c.x1 += .3; c.x2 += .3; c.y1 += .3; c.y2 += .3; } else { c.x += .3; c.y += .3; } s.objs.push(c); ids.push(c.id); }); S.sel = ids; paintStage(); paintThumb1(); paintCtx(); touch(); return; }
  if (mod2 && (k === 'a' || k === 'A') && cur().objs) { e.preventDefault(); S.sel = cur().objs.map(function (o) { return o.id; }); paintSel(); paintCtx(); return; }
  if (!l.length) { if (k === 'ArrowLeft' && S.cur > 0) { S.cur--; S.sel = []; paintAll(); } else if (k === 'ArrowRight' && S.cur < S.deck.slides.length - 1) { S.cur++; S.sel = []; paintAll(); } return; }
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); delSel(); return; }
  if (k === 'Escape') { S.sel = []; paintSel(); paintCtx(); return; }
  if (k === 'Enter' && l.length === 1 && l[0].k === 't') { e.preventDefault(); enterEdit(l[0].id); return; }
  var st = e.shiftKey ? .25 : .05, dx = k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, dy = k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0;
  if (dx || dy) { e.preventDefault(); mod(function (o) { if (o.k === 'l') { o.x1 += dx; o.x2 += dx; o.y1 += dy; o.y2 += dy; } else { o.x += dx; o.y += dy; } }, 'nudge', true); }
}

/* --- Qalqib chiquvchi oynalar --- */
function closePop() { var p = $('#sx-pop'); if (p) p.remove(); }
function openPop(btn, html, bind) {
  closePop(); var p = document.createElement('div'); p.className = 'sx-pop'; p.id = 'sx-pop'; p.innerHTML = html; document.body.appendChild(p);
  var r = btn.getBoundingClientRect(), w = p.offsetWidth, hh = p.offsetHeight, left = Math.max(8, Math.min(innerWidth - w - 8, r.left)), top = r.bottom + 6;
  if (top + hh > innerHeight - 8) top = Math.max(8, r.top - hh - 6);
  p.style.left = left + 'px'; p.style.top = top + 'px'; if (bind) bind(p); return p;
}
function popColor(btn, key) {
  var t = th(), l = selObjs(), o = l[0], cur0 = '';
  if (key === 'tc') cur0 = o.paras[0].c; else if (key === 'tfill') cur0 = o.fill; else if (key === 'fill') cur0 = o.c; else if (key === 'lc') cur0 = o.lc; else if (key === 'c') cur0 = o.c; else if (key === 'c2') cur0 = o.c2;
  var th8 = [t.bg, t.ink, t.dk, t.acc, t.acc2, t.soft, t.lt, t.tc].map(hex), none = key === 'lc' || key === 'tfill' || key === 'c2';
  function sws(a) { return '<div class="sx-sws">' + a.map(function (c) { return '<button type="button" data-c="' + c + '" style="--c:#' + c + '" aria-label="#' + c + '"></button>'; }).join('') + '</div>'; }
  openPop(btn, '<h4>' + T('Mavzu ranglari') + '</h4>' + sws(th8) + '<h4>' + T('Standart ranglar') + '</h4>' + sws(PAL) + '<div class="sx-acts"><label class="sx-mini">' + T('Boshqa rang…') + ' <input type="color" id="sx-cc" value="#' + (cur0 || '4B6BFF') + '" style="vertical-align:middle;width:30px;height:24px;border:0;padding:0;background:none"></label>' + (none ? '<button type="button" class="sx-mini" data-c="">' + T('Rangsiz') + '</button>' : '') + '</div>', function (p) {
    p.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) { applyColor(key, b.dataset.c); closePop(); } });
    $('#sx-cc', p).addEventListener('input', function (e) { applyColor(key, hex(e.target.value)); });
  });
}
function popShape(btn) {
  openPop(btn, '<h4>' + T('Shakl qo’shish') + '</h4><div class="sx-gal sh">' + SHAPES.map(function (x) { return '<button type="button" data-sh="' + x[0] + '"><svg viewBox="0 0 100 74"><path d="' + gpath(x[0], 100, 74, 14) + '" fill="#4B6BFF"/></svg>' + T(x[1]) + '</button>'; }).join('') + '</div>', function (p) {
    p.addEventListener('click', function (e) { var b = e.target.closest('[data-sh]'); if (b) { closePop(); addShape(b.dataset.sh); } });
  });
}
function popImg(btn) {
  openPop(btn, '<div class="sx-pops"><button type="button" data-w="dev">📱 ' + T('Qurilmadan yuklash') + '</button><button type="button" data-w="web">🌐 ' + T('Internetdan qidirish') + '</button></div>', function (p) {
    p.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (!b) return; closePop(); if (b.dataset.w === 'dev') devImage(function (r) { addImgObj(r.u, r.w / r.h, null); }); else openImg('obj'); });
  });
}
function popDecor(btn) {
  var t = th();
  openPop(btn, '<h4>' + T('Bezak shakllari') + '</h4><div class="sx-gal mo">' + MOTIFS.map(function (x) { return '<button type="button" data-m="' + x[0] + '">' + vsvg({ m: x[0], w: 3, h: 2, c: t.acc, c2: t.acc2, a: .9, seed: 5 }, '') + '<em>' + T(x[1]) + '</em></button>'; }).join('') + '</div>', function (p) {
    p.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b) { closePop(); addDecor(b.dataset.m); } });
  });
}
function popAlign(btn) {
  var A = [['l', 'Chapga'], ['c', 'Markazga (gor.)'], ['r', 'O’ngga'], ['t', 'Yuqoriga'], ['m', 'Markazga (vert.)'], ['b', 'Pastga']];
  openPop(btn, '<h4>' + T('Slaydga nisbatan') + '</h4><div class="sx-pops">' + A.map(function (a) { return '<button type="button" data-al="' + a[0] + '">' + T(a[1]) + '</button>'; }).join('') + '</div>', function (p) {
    p.addEventListener('click', function (e) { var b = e.target.closest('[data-al]'); if (b) { alignSel(b.dataset.al); closePop(); } });
  });
}
function setBg(bgo) {
  snap(); var tg = S.bgAll ? S.deck.slides : [cur()];
  tg.forEach(function (s) { if (bgo) s.bgo = JSON.parse(JSON.stringify(bgo)); else delete s.bgo; });
  S.blob = null; paintStage(); paintThumbs(); touch();
}
function popBg(btn) {
  var t = th(), s = cur(), b = s.bgo || {}, th8 = [t.bg, t.dk, t.soft, t.lt, t.acc, t.acc2, 'FFFFFF', '000000'].map(hex);
  var gr = [[t.dk, t.acc2, 135], [t.acc, t.acc2, 135], [t.soft, t.lt, 135]].map(function (g) { return [hex(g[0]), hex(g[1]), g[2]]; }).concat(GRADS);
  openPop(btn, '<h4>' + T('Bir xil rang') + '</h4><div class="sx-sws">' + th8.concat(PAL.slice(5)).map(function (c) { return '<button type="button" data-bc="' + c + '" style="--c:#' + c + '"></button>'; }).join('') + '</div><div class="sx-acts"><label class="sx-mini">' + T('Boshqa rang…') + ' <input type="color" id="sx-bcc" value="#' + (b.c || t.bg) + '" style="vertical-align:middle;width:30px;height:24px;border:0;padding:0;background:none"></label></div>' +
    '<h4>' + T('Gradient') + '</h4><div class="sx-gr">' + gr.map(function (g, i) { return '<button type="button" data-g="' + i + '" style="background:linear-gradient(' + g[2] + 'deg,#' + g[0] + ',#' + g[1] + ')"></button>'; }).join('') + '</div>' +
    '<h4>' + T('Rasm') + '</h4><div class="sx-acts"><button type="button" class="sx-mini" data-bi="dev">📱 ' + T('Qurilmadan') + '</button><button type="button" class="sx-mini" data-bi="web">🌐 ' + T('Internetdan') + '</button></div>' +
    (b.t === 'i' ? '<label class="sm" style="display:flex;gap:8px;align-items:center;font-weight:800;font-size:13px">' + T('Qoraytirish') + '<input type="range" id="sx-dim" min="0" max="70" value="' + Math.round((b.dim || 0) * 100) + '"></label>' : '') +
    '<label class="sx-mini" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sx-bgall"' + (S.bgAll ? ' checked' : '') + '> ' + T('Barcha slaydlarga qo’llash') + '</label><button type="button" class="sx-mini red" data-bc="">' + T('Asl fonga qaytarish') + '</button>', function (p) {
      p.addEventListener('click', function (e) {
        var x = e.target.closest('[data-bc],[data-g],[data-bi]'); if (!x) return;
        if (x.dataset.g != null) { var g = gr[+x.dataset.g]; setBg({ t: 'g', c1: g[0], c2: g[1], ang: g[2] }); }
        else if (x.dataset.bc != null) { if (x.dataset.bc === '') { setBg(null); } else setBg({ t: 'c', c: x.dataset.bc }); }
        else if (x.dataset.bi === 'dev') { closePop(); devImage(function (r) { setBg({ t: 'i', u: r.u, dim: .2 }); }); }
        else if (x.dataset.bi === 'web') { closePop(); openImg('bg'); }
      });
      $('#sx-bcc', p).addEventListener('input', function (e) { setBg({ t: 'c', c: hex(e.target.value) }); });
      $('#sx-bgall', p).addEventListener('change', function (e) { S.bgAll = e.target.checked; });
      var dm = $('#sx-dim', p); if (dm) dm.addEventListener('input', function () { var s2 = cur(); if (s2.bgo && s2.bgo.t === 'i') { snapK('dim'); s2.bgo.dim = +dm.value / 100; paintStage(); paintThumb1(); touch(); } });
    });
}
function sampleSlide() { return { layout: 'concept', title: 'Slayd sarlavhasi', lead: 'Qisqa kirish izohi shu yerda yoziladi.', bullets: ['Birinchi fikr: qisqa tushuntirish', 'Ikkinchi fikr: qisqa tushuntirish', 'Uchinchi fikr: qisqa tushuntirish', 'To’rtinchi fikr: qisqa tushuntirish'], groups: [], steps: [], example: 'Misol matni shu yerda.', stat: null, center: '', notes: '', imageQuery: '', imageAlt: '', image: null, sources: [] }; }
function newSlide(k) {
  var s = sampleSlide(); s.title = 'Yangi slayd';
  if (k === 'blank') { s.title = ''; s.lead = ''; s.bullets = []; s.objs = []; s.bgc = th().bg; } else convertLayout(s, k);
  return s;
}
function popLayout(btn, mode) {
  var s = cur(), t = th(), add = mode === 'add';
  if (!add && S.cur < 2) { openPop(btn, '<p class="sx-hint" style="max-width:260px">' + T('Birinchi ikki slayd (sarlavha va reja) maketi o’zgarmaydi. “Dizayn” orqali ularning uslubini almashtirishingiz mumkin.') + '</p>'); return; }
  var keys = Object.keys(LNAMES).filter(function (k) { return k !== 'image' || (add ? false : hasPh(s)); }); if (add) keys.push('blank');
  var h = '<h4>' + T(add ? 'Yangi slayd maketi' : 'Slayd maketini tanlang') + '</h4><div class="sx-gal">' + keys.map(function (k) {
    var pv; if (k === 'blank') pv = '<div class="sl" style="background:#' + t.bg + '"></div>'; else { var c = add ? sampleSlide() : clone(s); delete c.objs; delete c.bgc; delete c.cands; delete c.bgo; if (add) c.image = null; convertLayout(c, k); pv = slideHTML(c, t, 2); }
    return '<button type="button" data-lk="' + k + '" class="' + (!add && k === s.layout ? 'on' : '') + '">' + pv + '<em>' + T(k === 'blank' ? 'Bo’sh slayd' : LNAMES[k]) + '</em></button>';
  }).join('') + '</div>';
  openPop(btn, h, function (p) {
    p.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lk]'); if (!b) return; var k = b.dataset.lk; closePop();
      if (add) { snap(); S.deck.slides.splice(S.cur + 1, 0, newSlide(k)); S.cur++; S.sel = []; paintAll(); touch(); return; }
      var go = function () { snap(); delete s.objs; delete s.bgc; convertLayout(s, k); S.sel = []; paintAll(); touch(); };
      if (s.objs && B.ask) B.ask('Maketni almashtirasizmi?', 'Qo’lda qilingan o’zgarishlar o’chadi.', 'Almashtirish', go); else go();
    });
  });
}
function remap(a, b) {
  var m = {}; ['bg', 'ink', 'dk', 'acc', 'acc2', 'soft', 'lt', 'tc'].forEach(function (k) { if (a[k] && b[k]) m[hex(a[k])] = hex(b[k]); });
  function f(c) { return c && m[hex(c)] ? m[hex(c)] : c; }
  S.deck.slides.forEach(function (s) { if (!s.objs) return; if (s.bgc) s.bgc = f(s.bgc); s.objs.forEach(function (o) { ['c', 'c2', 'lc', 'fill'].forEach(function (k) { if (o[k]) o[k] = f(o[k]); }); (o.paras || []).forEach(function (p) { p.c = f(p.c); }); }); });
}
function setTheme(k) {
  var d = S.deck, oldT = th(); if (d.theme === k) return; snap(); d.theme = k; remap(oldT, th()); S.blob = null;
  var dots = $('#sx-dots'); if (dots) dots.innerHTML = dotsHTML(d); paintAll(); touch();
  if (th().fr) themeImgs();
}
/* Rangli sinf uslubida reja slaydi ham mavzuga mos rasm oladi (faqat rasmi yo'q bo'lsa) */
async function themeImgs() {
  var deck = S.deck; if (!S.imgs || !deck || !deck.topicEn) return;
  var todo = deck.slides.filter(function (s) { return s.layout === 'agenda' && !s.objs && !hasPh(s); }); if (!todo.length) return;
  try {
    var got = await findImages([deck.topicEn]); if (S.deck !== deck || !got.length) return;
    var used = deck.slides.map(function (x) { return x.image && x.image.url; }), c = got.filter(function (x) { return used.indexOf(x.url) < 0; })[0] || got[0];
    todo.forEach(function (s) { s.image = c; s.cands = got; });
    paintAll(); saveDraft();
  } catch (e) { }
}
function dotsHTML(d) {
  var cat = catOf(d.theme);
  return Object.keys(THEMES).filter(function (k) { return THEMES[k].cat === cat; }).map(function (k) { var t = THEMES[k]; return '<button type="button" class="sx-td" data-t="' + k + '" style="--a:#' + t.dk + ';--b:#' + t.acc + '" aria-label="' + esc(T(t.n)) + '" aria-pressed="' + (d.theme === k) + '"></button>'; }).join('');
}
function setFonts(hf, bf) { snap(); if (hf) { S.deck.hf = hf; S.deck.bf = bf; } else { delete S.deck.hf; delete S.deck.bf; } S.blob = null; paintAll(); touch(); }
function popDesign(btn) {
  var d = S.deck, s = cur(), pc = catOf(d.theme);
  function gal(cat) {
    return Object.keys(THEMES).filter(function (k) { return THEMES[k].cat === cat; }).map(function (k) {
      var c = clone(s); delete c.objs; delete c.bgc; delete c.cands; delete c.bgo;
      var t = THEMES[k], preview = t.preview ? '<img class="sx-theme-cover" src="' + esc(t.preview) + '" alt="" loading="lazy" decoding="async">' : slideHTML(c, t, S.cur);
      return '<button type="button" data-th="' + k + '" class="' + (d.theme === k ? 'on' : '') + '">' + preview + '<em>' + T(t.n) + '</em></button>';
    }).join('');
  }
  var h = '<h4>' + T('Dizayn uslubi') + '</h4><div class="sx-cats" data-pc="1">' + catChips(pc) + '</div><div class="sx-gal" id="sx-pgal">' + gal(pc) + '</div><h4>' + T('Shrift juftligi') + '</h4><div class="sx-pops"><button type="button" data-fp="-1">' + T('Uslubning o’z shrifti') + '</button>' + FPAIRS.map(function (f, i) { return '<button type="button" data-fp="' + i + '"><span style="font-family:' + esc(fstack(f[0])) + ';font-weight:700">' + esc(f[0]) + '</span> <small style="font-family:' + esc(fstack(f[1])) + '">+ ' + esc(f[1]) + '</small></button>'; }).join('') + '</div>' +
    (s.objs ? '' : '<div class="sx-acts"><button type="button" class="sx-mini" data-dv="1">🎲 ' + T('Shu slayd bezagini almashtirish') + '</button></div>');
  openPop(btn, h, function (p) {
    p.addEventListener('click', function (e) {
      var cb = e.target.closest('[data-cat]');
      if (cb) { $$('.sx-cat', p).forEach(function (q) { q.setAttribute('aria-pressed', q === cb); }); $('#sx-pgal', p).innerHTML = gal(cb.dataset.cat); return; }
      var x = e.target.closest('[data-th],[data-fp],[data-dv]'); if (!x) return;
      if (x.dataset.th) { setTheme(x.dataset.th); closePop(); }
      else if (x.dataset.fp != null) { var i = +x.dataset.fp; if (i < 0) setFonts(null); else setFonts(FPAIRS[i][0], FPAIRS[i][1]); }
      else if (x.dataset.dv) { snap(); var s2 = cur(); s2.dv = (s2.dv == null ? S.cur : s2.dv) + 1; paintStage(); paintThumb1(); touch(); }
    });
  });
}

function freePanelHTML(s, i, n) {
  return '<div class="sx-fr"><div class="sx-ban">' + T('Bu slayd erkin tahrirlash rejimida: elementlarni ko’chiring, o’lchamini o’zgartiring, matnga ikki marta bosing. Uslub almashtirilsa, ranglar ham mos ravishda almashadi.') + '</div>' +
    fld('Ma’ruzachi uchun matn (slaydda ko’rinmaydi)', '<textarea class="inp" data-f="notes" style="min-height:90px">' + esc(s.notes || '') + '</textarea>') +
    '<div class="sx-acts"><button type="button" class="sx-mini" data-a="up"' + (i < 3 ? ' disabled' : '') + '>↑ ' + T('Oldinga') + '</button><button type="button" class="sx-mini" data-a="down"' + (i < 2 || i >= n - 1 ? ' disabled' : '') + '>↓ ' + T('Keyinga') + '</button><button type="button" class="sx-mini" data-a="add">+ ' + T('Slayd qo’shish') + '</button><button type="button" class="sx-mini" data-a="dup">⧉ ' + T('Slayd nusxasi') + '</button><button type="button" class="sx-mini" data-a="auto">↺ ' + T('Maketga qaytish') + '</button><button type="button" class="sx-mini red" data-a="del"' + (i === 0 || n <= 4 ? ' disabled' : '') + '>🗑 ' + T('O’chirish') + '</button></div></div>';
}
var CSS2 = "/* ===== Metodify taqdimot muharriri — to'liq ekranli, PowerPoint uslubida ===== */\nhtml.sx-lock,html.sx-lock body{overflow:hidden!important;overscroll-behavior:none}\n#sx-ed.sx-full{--cv:color-mix(in srgb,var(--ink) 8%,var(--bg));--tint:color-mix(in srgb,var(--blue) 11%,var(--card));--hov:color-mix(in srgb,var(--ink) 7%,var(--card))}\n#sx-ed.sx-full:not([hidden]){position:fixed;inset:0;z-index:25;display:flex;flex-direction:column;background:var(--bg);color:var(--ink);margin:0;padding:0;height:100dvh;font-family:inherit}\n#sx-ed.sx-full[hidden]{display:none}\n#sx-ed.sx-full *{box-sizing:border-box}\n#sx-ed button{font-family:inherit;cursor:pointer}\n#sx-ed button:disabled,#sx-ed .sx-rb[disabled]{opacity:.38;pointer-events:none}\n#sx-ed svg.sxi{flex:none;display:block}\n\n/* --- Yuqori qator --- */\n#sx-ed .sx-top{flex:none;height:58px;display:flex;align-items:center;gap:8px;padding:0 12px;background:var(--card);border-bottom:1px solid var(--line)}\n#sx-ed .sx-ib{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:transparent;border:0;color:var(--ink);flex:none}\n#sx-ed .sx-ib:hover{background:var(--hov)}\n#sx-ed .sx-ttl{flex:0 1 420px;min-width:90px;border:2px solid transparent;background:transparent;border-radius:12px;padding:8px 10px;font:800 18px/1.2 inherit;color:var(--ink);text-overflow:ellipsis}\n#sx-ed .sx-ttl:hover{background:var(--hov)}#sx-ed .sx-ttl:focus{background:var(--card);border-color:var(--blue);outline:0}\n#sx-ed .sx-chip{margin:0}\n#sx-ed .sx-save{font-size:12.5px;font-weight:800;color:var(--muted);white-space:nowrap;display:inline-flex;align-items:center;gap:6px}\n#sx-ed .sx-save:before{content:\"\";width:8px;height:8px;border-radius:50%;background:var(--mint)}#sx-ed .sx-save.busy:before{background:var(--sun)}#sx-ed .sx-save:empty{display:none}\n#sx-ed .sx-sp{flex:1}\n#sx-ed .sx-tb{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px;border-radius:12px;background:var(--card);border:2px solid var(--line);color:var(--ink);font-weight:800;font-size:14px;white-space:nowrap}\n#sx-ed .sx-tb:hover{background:var(--hov)}\n#sx-ed .sx-tb.pri{background:var(--blue);border-color:var(--blue);color:#fff;box-shadow:0 3px 0 var(--blue-d)}#sx-ed .sx-tb.pri:hover{background:var(--blue-d)}#sx-ed .sx-tb.pri:active{transform:translateY(2px);box-shadow:0 1px 0 var(--blue-d)}\n#sx-ed .sx-tb.cta{background:var(--blue);border-color:var(--blue);color:#fff}\n\n/* --- Yorliqlar va lenta --- */\n#sx-ed .sx-tabs{flex:none;display:flex;gap:2px;padding:0 10px;background:var(--card);border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}\n#sx-ed .sx-tabs button{padding:9px 16px 8px;background:transparent;border:0;border-bottom:3px solid transparent;font-weight:800;font-size:14px;color:var(--muted);white-space:nowrap;border-radius:8px 8px 0 0}\n#sx-ed .sx-tabs button:hover{color:var(--ink);background:var(--hov)}\n#sx-ed .sx-tabs button[aria-selected=true]{color:var(--blue);border-bottom-color:var(--blue)}\n#sx-ed .sx-rib{flex:none;display:block;margin:0;padding:0;background:var(--card);border-radius:0;box-shadow:none;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:thin}\n#sx-ed .sx-pane{display:flex;align-items:stretch;height:100px;padding:6px 10px;width:max-content;min-width:100%}\n#sx-ed .sx-pane[hidden]{display:none}\n#sx-ed .sx-rg{display:flex;flex-direction:column;padding:0 10px;border-right:1px solid var(--line)}#sx-ed .sx-rg:last-child{border-right:0}\n#sx-ed .sx-rgb{flex:1;display:flex;align-items:center;gap:2px}\n#sx-ed .sx-rgl{text-align:center;font-size:11.5px;font-weight:700;color:var(--muted);padding:2px 0 0;white-space:nowrap}\n#sx-ed .sx-rb{display:inline-flex;align-items:center;gap:5px;padding:7px 10px;border-radius:10px;background:var(--card);border:1.5px solid var(--line);font-weight:800;font-size:13px;color:var(--ink);white-space:nowrap}\n#sx-ed .sx-rb:hover{background:var(--hov)}#sx-ed .sx-rb:active{transform:scale(.96)}\n#sx-ed .sx-rb[aria-pressed=true]{background:var(--tint);border-color:var(--blue);color:var(--blue-d)}\n#sx-ed .sx-rb.red{color:#D8402F}\n#sx-ed .sx-rb.sx-big{flex-direction:column;justify-content:center;gap:5px;min-width:62px;height:100%;padding:6px 8px;border:0;background:transparent;font-size:12px;line-height:1.15;text-align:center}\n#sx-ed .sx-rb.sx-big span{max-width:78px;white-space:normal}\n#sx-ed .sx-rb.sx-big:hover{background:var(--hov)}#sx-ed .sx-rb.sx-big[aria-pressed=true]{background:var(--tint)}\n#sx-ed .sx-rb.sx-big svg{color:var(--blue)}#sx-ed .sx-rb.sx-big.red svg{color:#D8402F}\n#sx-ed .sx-rg .sx-zvv{min-width:54px;text-align:center;font-weight:800;font-size:15px;color:var(--ink)}\n#sx-ed .sx-dots{display:flex;flex-wrap:wrap;gap:6px;max-width:230px;align-items:center;padding:0 6px}\n#sx-ed .sx-td{width:30px;height:30px}\n\n/* --- Tanlangan element formati --- */\n#sx-ed .sx-ctx{flex:none;display:flex;flex-wrap:nowrap;align-items:center;gap:6px;margin:0;padding:6px 12px;min-height:50px;background:var(--tint);border-radius:0;box-shadow:none;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:thin}\n#sx-ed .sx-ctx>*{flex:none}\n#sx-ed .sx-hintb{font-size:13px;font-weight:700;color:var(--muted);padding:4px 2px}\n#sx-ed .sx-sep{width:1.5px;align-self:stretch;background:var(--line);margin:3px 4px;border-radius:2px}\n#sx-ed .sx-sw2{width:36px;height:36px;border-radius:10px}\n#sx-ed .sx-ctx select.inp{height:36px;max-width:170px}#sx-ed .sx-ctx input.num{height:36px;width:62px}\n\n/* --- Ish maydoni --- */\n#sx-ed .sx-body{flex:1;min-height:0;display:flex}\n#sx-ed .sx-thumbs{position:relative;flex:none;width:204px;display:flex;flex-direction:column;gap:10px;overflow-y:auto;overflow-x:hidden;padding:12px 10px 18px 8px;margin:0;background:var(--card);border-right:1px solid var(--line);max-height:none;scrollbar-width:thin}\n#sx-ed .sx-tw{position:relative;display:flex;gap:6px;align-items:flex-start;flex:none}\n#sx-ed .sx-tw .sx-tn{width:18px;flex:none;text-align:right;font-size:12px;font-weight:800;color:var(--muted);padding-top:3px}\n#sx-ed .sx-tw.cur .sx-tn{color:var(--blue)}\n#sx-ed .sx-thumb{flex:1;min-width:0;width:auto;aspect-ratio:16/9;border-radius:7px;border:2px solid var(--line);padding:0;overflow:hidden;background:none;box-shadow:none}\n#sx-ed .sx-thumb:hover{border-color:color-mix(in srgb,var(--blue) 50%,var(--line))}\n#sx-ed .sx-thumb[aria-current=true]{border-color:var(--blue);box-shadow:0 0 0 3px rgba(75,107,255,.22)}\n#sx-ed .sx-thumb .no{display:none}\n#sx-ed .sx-tw .sx-ta{position:absolute;right:5px;top:5px;display:none;gap:4px}\n#sx-ed .sx-tw:hover .sx-ta,#sx-ed .sx-tw:focus-within .sx-ta{display:flex}\n#sx-ed .sx-ta button{width:26px;height:26px;border-radius:8px;border:0;background:rgba(20,25,60,.74);color:#fff;display:grid;place-items:center;padding:0}\n#sx-ed .sx-ta button:hover{background:rgba(20,25,60,.95)}#sx-ed .sx-ta button.red:hover{background:#D8402F}\n#sx-ed .sx-tw.drg{opacity:.4}#sx-ed .sx-tw.dro .sx-thumb{border-color:var(--blue);border-style:dashed}\n#sx-ed .sx-tw[draggable=true] .sx-thumb{cursor:grab}\n#sx-ed .sx-addth{flex:none;width:calc(100% - 24px);margin-left:24px;aspect-ratio:16/9;border-radius:7px;border:2px dashed var(--line);display:flex;align-items:center;justify-content:center;gap:6px;background:transparent;font-weight:800;color:var(--muted);font-size:13px}\n#sx-ed .sx-addth:hover{border-color:var(--blue);color:var(--blue);background:var(--tint)}\n#sx-ed .sx-main{flex:1;min-width:0;display:flex;flex-direction:column}\n#sx-ed .sx-canvas{flex:1;min-height:0;display:flex;overflow:auto;background:var(--cv);position:relative}\n#sx-ed .sx-stagew{margin:auto;padding:28px;flex:none}\n#sx-ed .sx-stage{margin:0;border-radius:3px;overflow:visible;box-shadow:0 1px 3px rgba(20,25,60,.14),0 16px 44px rgba(20,25,60,.22);touch-action:none}\n#sx-ed .sx-stage .sl{border-radius:3px}\n#sx-ed .sx-stage.grid .sxo{background-image:linear-gradient(to right,rgba(75,107,255,.2) 1px,transparent 1px),linear-gradient(to bottom,rgba(75,107,255,.2) 1px,transparent 1px);background-size:3.75cqw 3.75cqw}\n#sx-ed .sx-notes{flex:none;height:104px;display:flex;flex-direction:column;background:var(--card);border-top:1px solid var(--line)}\n#sx-ed .sx-notes[hidden]{display:none}\n#sx-ed .sx-notes label{padding:7px 16px 0;font-size:12px;font-weight:800;color:var(--muted)}\n#sx-ed .sx-notes textarea{flex:1;border:0;outline:0;resize:none;background:transparent;color:var(--ink);padding:4px 16px 10px;font:600 14px/1.45 inherit}\n\n/* --- O'ng panel --- */\n#sx-ed .sx-props{flex:none;width:292px;overflow-y:auto;padding:14px 16px 24px;background:var(--card);border-left:1px solid var(--line);display:flex;flex-direction:column;gap:18px}\n#sx-ed .sx-props[hidden]{display:none}\n#sx-ed .sx-props h4{margin:0 0 9px;font:800 14px \"Baloo 2\",inherit;color:var(--ink)}\n#sx-ed .sx-props .sx-hint{font-size:13px;line-height:1.45;color:var(--muted);margin:0}\n#sx-ed .sx-pgrid{display:grid;grid-template-columns:1fr 1fr;gap:9px}\n#sx-ed .sx-pf{display:grid;gap:4px}#sx-ed .sx-pf span{font-size:12px;font-weight:800;color:var(--muted)}\n#sx-ed .sx-pf .inp{height:38px;padding:6px 10px;font-weight:800;font-size:14px;width:100%}\n#sx-ed .sx-pchk{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;font-weight:700;color:var(--ink)}\n#sx-ed .sx-pchk input{width:17px;height:17px;accent-color:var(--blue)}\n#sx-ed .sx-panel{margin:0;padding:0;background:transparent;box-shadow:none;border-radius:0}\n#sx-ed .sx-panel .sx-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n#sx-ed .sx-panel .sx-mini{padding:9px 8px;font-size:12.5px;text-align:center}\n#sx-ed .sx-props .sx-acts.pa{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}\n#sx-ed .sx-srcs{margin:0}\n\n/* --- Pastki holat qatori --- */\n#sx-ed .sx-stat{flex:none;height:42px;display:flex;align-items:center;gap:6px;padding:0 10px;background:var(--card);border-top:1px solid var(--line);font-size:13px;font-weight:800;color:var(--muted)}\n#sx-ed .sx-sb{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 11px;border-radius:9px;border:0;background:transparent;color:var(--ink);font-weight:800;font-size:13px;white-space:nowrap}\n#sx-ed .sx-sb:hover{background:var(--hov)}#sx-ed .sx-sb[aria-pressed=true]{background:var(--tint);color:var(--blue-d)}\n#sx-ed .sx-sb.sq{width:32px;padding:0;justify-content:center}\n#sx-ed .sx-pager{display:inline-flex;align-items:center;gap:2px;margin-left:6px}\n#sx-ed .sx-pager b{min-width:52px;text-align:center;color:var(--ink);font-size:13.5px}\n#sx-ed .sx-zm{display:inline-flex;align-items:center;gap:6px}\n#sx-ed .sx-zm input[type=range]{width:150px;accent-color:var(--blue)}\n#sx-ed .sx-zm .sx-zpc{min-width:44px;text-align:right;color:var(--ink)}\n#sx-ed .sx-snack{position:absolute;left:50%;bottom:56px;transform:translateX(-50%);max-width:min(560px,92vw);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:12px;font-weight:700;font-size:14px;z-index:6;box-shadow:0 8px 24px rgba(0,0,0,.28)}\n#sx-ed .sx-snack[hidden]{display:none}#sx-ed .sx-snack.error{background:#D8402F;color:#fff}\n\n/* --- Slaydlar to'ri va namoyish --- */\n#sx-sort{position:fixed;inset:0;z-index:26;background:var(--bg);color:var(--ink);display:flex;flex-direction:column}\n#sx-sort .so-h{flex:none;height:58px;display:flex;align-items:center;justify-content:space-between;padding:0 14px 0 20px;background:var(--card);border-bottom:1px solid var(--line);font:800 18px \"Baloo 2\",inherit}\n#sx-sort .so-h button{width:40px;height:40px;border-radius:12px;border:0;background:transparent;color:var(--ink);font-size:20px;cursor:pointer}#sx-sort .so-h button:hover{background:var(--hov,#eef)}\n#sx-sort .so-g{flex:1;overflow:auto;padding:22px;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:20px;align-content:start}\n#sx-sort .so-i{position:relative;padding:0;border:3px solid var(--line);border-radius:10px;overflow:hidden;background:none;cursor:pointer;text-align:left;display:block}\n#sx-sort .so-i:hover{border-color:var(--blue)}#sx-sort .so-i.cur{border-color:var(--blue);box-shadow:0 0 0 3px rgba(75,107,255,.25)}\n#sx-sort .so-i .sl{pointer-events:none}\n#sx-sort .so-i em{position:absolute;right:8px;bottom:8px;font:800 12px sans-serif;font-style:normal;color:#fff;background:rgba(20,25,60,.72);border-radius:7px;padding:2px 8px}\n#sx-play{position:fixed;inset:0;z-index:600;background:#05070f;display:grid;place-items:center;cursor:pointer;user-select:none;-webkit-user-select:none}\n#sx-play .pl-st{box-shadow:0 0 60px rgba(0,0,0,.6);background:#000}\n#sx-play .pl-st .sl{pointer-events:none}\n#sx-play .pl-hud{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;padding:14px 18px;color:#fff;font:800 14px sans-serif;opacity:0;transition:opacity .25s;background:linear-gradient(transparent,rgba(0,0,0,.55))}\n#sx-play:hover .pl-hud,#sx-play.hud .pl-hud{opacity:1}\n#sx-play .pl-hud button{width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:18px;cursor:pointer}#sx-play .pl-hud button:hover{background:rgba(255,255,255,.32)}\n#sx-play .pl-hud div{display:flex;gap:8px;align-items:center}\n.sx-pop .sx-keys{display:grid;grid-template-columns:auto 1fr;gap:7px 16px;font-size:13px;min-width:290px;align-items:center}\n.sx-pop .sx-keys kbd{font:800 12px ui-monospace,Consolas,monospace;background:#EEF0FC;border:1px solid #D9DDF2;border-bottom-width:2px;border-radius:6px;padding:2px 7px;white-space:nowrap;color:#1B2150}\n.sx-pop .sx-cm{display:grid;gap:2px;min-width:210px}.sx-pop .sx-cm button{display:flex;gap:10px;align-items:center;text-align:left;padding:9px 12px;border-radius:10px;border:0;background:transparent;color:inherit;font-weight:800;font-size:14px;cursor:pointer}.sx-pop .sx-cm button:hover{background:#F0F2FC}.sx-pop .sx-cm button.red{color:#D8402F}\n\n/* --- Telefon va tor ekranlar --- */\n@media (max-width:900px){\n  #sx-ed .sx-tb span{display:none}#sx-ed .sx-tb{padding:0 11px}#sx-ed .sx-zpc{display:none}#sx-ed .sx-top{gap:4px}#sx-ed .sx-ttl{flex:1 1 auto}\n  #sx-ed .sx-save{display:none}\n  #sx-ed .sx-body{flex-direction:column}\n  #sx-ed .sx-thumbs{order:2;width:auto;height:96px;flex-direction:row;overflow-x:auto;overflow-y:hidden;border-right:0;border-top:1px solid var(--line);padding:8px 10px;gap:8px}\n  #sx-ed .sx-tw{width:128px}#sx-ed .sx-tw .sx-tn{display:none}#sx-ed .sx-tw .sx-ta{display:flex}\n  #sx-ed .sx-addth{width:128px;margin-left:0}\n  #sx-ed .sx-props{position:fixed;left:0;right:0;bottom:42px;z-index:7;width:auto;max-height:52vh;border:0;border-top:1px solid var(--line);border-radius:18px 18px 0 0;box-shadow:0 -12px 40px rgba(20,25,70,.22)}\n  #sx-ed .sx-stagew{padding:14px}\n  #sx-ed .sx-zm input[type=range]{display:none}\n  #sx-ed .sx-sb .sx-sbt{display:none}\n  #sx-ed .sx-pane{height:90px}\n}\n/* --- Planshet / tor kompyuter oynasi --- */\n@media (min-width:901px) and (max-width:1180px){\n  #sx-ed .sx-thumbs{width:150px}#sx-ed .sx-props{width:250px;padding:12px 12px 20px}\n  #sx-ed .sx-ttl{flex-basis:260px}#sx-ed .sx-tb{padding:0 10px}\n}\n/* --- Telefon: panel kanvasni yopmaydi, hammasi ketma-ket joylashadi --- */\n@media (max-width:900px){\n  #sx-ed .sx-top{height:50px;padding:0 6px}\n  #sx-ed .sx-ttl{font-size:16px;padding:6px 8px;min-width:60px}\n  #sx-ed .sx-ib,#sx-ed .sx-tb{width:38px;height:38px}#sx-ed .sx-tb{padding:0;justify-content:center}\n  #sx-ed .sx-tb[data-a=new]{display:none}\n  #sx-ed .sx-tabs{padding:0 4px}#sx-ed .sx-tabs button{padding:8px 12px 7px;font-size:13.5px}\n  #sx-ed .sx-pane{height:68px;padding:4px 6px}\n  #sx-ed .sx-rgl{display:none}#sx-ed .sx-rg{padding:0 6px}\n  #sx-ed .sx-rb.sx-big{min-width:54px;gap:3px;font-size:11px;padding:4px 6px}\n  #sx-ed .sx-rb.sx-big span{max-width:64px}\n  #sx-ed .sx-ctx{min-height:46px;padding:4px 8px}\n  #sx-ed .sx-ctx:has(>.sx-hintb:only-child),#sx-ed .sx-ctx:empty{display:none}\n  #sx-ed .sx-body{overflow:hidden}\n  #sx-ed .sx-main{order:1;flex:1 1 0;min-height:0}\n  #sx-ed .sx-canvas{min-height:150px}\n  #sx-ed .sx-thumbs{order:2;flex:none;height:78px;padding:6px 8px}\n  #sx-ed .sx-tw{width:110px}#sx-ed .sx-addth{width:110px}\n  #sx-ed .sx-props{order:3;position:relative;left:auto;right:auto;bottom:auto;z-index:1;flex:0 1 auto;width:auto;max-height:min(42%,300px);min-height:0;padding:12px 14px 16px;gap:14px;border-radius:0;box-shadow:none;border-top:1px solid var(--line);border-left:0}\n  #sx-ed .sx-props[hidden]{display:none}\n  #sx-ed .sx-pgrid{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}\n  #sx-ed .sx-pf .inp{font-size:16px;height:42px}\n  #sx-ed .sx-panel .sx-acts{grid-template-columns:repeat(auto-fill,minmax(128px,1fr))}\n  #sx-ed .sx-panel .sx-mini{padding:11px 8px}\n  #sx-ed .sx-notes{height:84px}\n  #sx-ed .sx-stat{height:46px}\n  #sx-ed .sx-snack{bottom:12px}\n  #sx-ed .sx-stagew{padding:10px}\n  /* barmoq bilan: element tortiladi, bo'sh joydan kanvas siljiydi */\n  #sx-ed .sx-stage{touch-action:pan-x pan-y pinch-zoom}\n  #sx-ed .sx-stage .sl [data-n]{touch-action:none}\n}\n@media (pointer:coarse){\n  .sxo .hd{width:22px;height:22px;margin:-12px 0 0 -12px;border-radius:7px}\n  .sxo .hd.rot{top:-34px;border-radius:50%}\n}\n@media (prefers-reduced-motion:reduce){#sx-play .pl-hud{transition:none}}\n";
/* ---------- Muharrir: to'liq ekran, PowerPoint uslubida ---------- */
var IC = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
  slidePlus: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7.5v6M9 10.5h6M8 21h8"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 10v10"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  text: '<path d="M5 7V4h14v3M12 4v16M9 20h6"/>',
  heading: '<path d="M6 4v16M18 4v16M6 12h12"/>',
  caption: '<path d="M8 8V6h8v2M12 6v10M10 16h4"/><path d="M4 20h16"/>',
  shape: '<rect x="3" y="3" width="10" height="10" rx="2"/><circle cx="16" cy="16" r="5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  line: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>',
  spark: '<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
  palette: '<path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2.2-.6-1.4.2-2.8 1.8-2.8H18a3 3 0 003-3A9 9 0 0012 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="11" r="1"/>',
  toFront: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  toBack: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  align: '<path d="M4 6h16M4 12h10M4 18h16"/>',
  selall: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 3"/>',
  play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
  share: '<path d="M12 15V3M7 8l5-5 5 5M5 14v5a2 2 0 002 2h14"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  grid: '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>',
  notes: '<path d="M5 4h14v12H9l-4 4z"/><path d="M8 8h8M8 12h5"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  sorter: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  panelOn: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>'
};
function ic(n, sz) { sz = sz || 22; return '<svg class="sxi" viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }
function rbg(act, icon, label, o) {
  o = o || {};
  return '<button type="button" class="sx-rb sx-big' + (o.cls ? ' ' + o.cls : '') + '" data-' + (o.a ? 'a' : 'act') + '="' + act + '"' + (o.v != null ? ' data-v="' + o.v + '"' : '') + (o.sel ? ' data-needsel="1"' : '') + (o.on != null ? ' aria-pressed="' + !!o.on + '"' : '') + (o.t ? ' title="' + esc(T(o.t)) + '"' : '') + '>' + ic(icon, 24) + '<span>' + T(label) + '</span></button>';
}
function rgrp(label, inner) { return '<div class="sx-rg"><div class="sx-rgb">' + inner + '</div><div class="sx-rgl">' + T(label) + '</div></div>'; }
function ribPanes() {
  var d = S.deck;
  return '<div class="sx-pane" data-pane="bosh">' +
    rgrp('Tarix', rbg('undo', 'undo', 'Bekor', { t: 'Bekor qilish (Ctrl+Z)' }) + rbg('redo', 'redo', 'Qaytarish', { t: 'Qaytarish (Ctrl+Y)' })) +
    rgrp('Slayd', rbg('addslide', 'slidePlus', 'Yangi slayd') + rbg('pop-layout', 'layout', 'Maket') + rbg('dup', 'copy', 'Nusxa', { a: 1, t: 'Slayd nusxasi' }) + rbg('del', 'trash', 'O’chirish', { a: 1, cls: 'red', t: 'Slaydni o’chirish' })) +
    rgrp('Element', rbg('dup', 'copy', 'Nusxa', { sel: 1, t: 'Nusxa olish (Ctrl+D)' }) + rbg('front', 'toFront', 'Oldinga', { sel: 1 }) + rbg('back', 'toBack', 'Orqaga', { sel: 1 }) + rbg('pop-align', 'align', 'Tekislash', { sel: 1 }) + rbg('selall', 'selall', 'Hammasi', { t: 'Hammasini tanlash (Ctrl+A)' }) + rbg('del', 'trash', 'O’chirish', { sel: 1, cls: 'red', t: 'O’chirish (Delete)' })) +
    '</div>' +
    '<div class="sx-pane" data-pane="qoshish" hidden>' +
    rgrp('Matn', rbg('addtext', 'heading', 'Sarlavha', { v: 'h1' }) + rbg('addtext', 'text', 'Matn', { v: 'p' }) + rbg('addtext', 'caption', 'Izoh', { v: 's' })) +
    rgrp('Shakllar', rbg('pop-shape', 'shape', 'Shakl') + rbg('addline', 'line', 'Chiziq') + rbg('pop-decor', 'spark', 'Bezak')) +
    rgrp('Media', rbg('pop-img', 'image', 'Rasm')) +
    '</div>' +
    '<div class="sx-pane" data-pane="dizayn" hidden>' +
    rgrp('Uslub', '<span class="sx-dots" id="sx-dots">' + dotsHTML(d) + '</span>' + rbg('pop-design', 'spark', 'Barcha uslublar')) +
    rgrp('Slayd', rbg('pop-bg', 'palette', 'Fon') + rbg('pop-layout', 'layout', 'Maket')) +
    '</div>' +
    '<div class="sx-pane" data-pane="korinish" hidden>' +
    rgrp('Masshtab', rbg('zoomout', 'zoomOut', 'Kichraytirish', { a: 1 }) + '<span class="sx-zvv" id="sx-zv">100%</span>' + rbg('zoomin', 'zoomIn', 'Kattalashtirish', { a: 1 }) + rbg('zoomfit', 'fit', 'Moslash', { a: 1, t: 'Oynaga moslash' })) +
    rgrp('Ko’rsatish', rbg('grid', 'grid', 'Katak', { a: 1, on: S.grid }) + rbg('notes', 'notes', 'Yozuvlar', { a: 1, on: S.notesOpen }) + rbg('props', 'panel', 'Sozlamalar', { a: 1, on: S.props }) + rbg('sorter', 'sorter', 'Slaydlar to’ri', { a: 1 })) +
    rgrp('Namoyish', rbg('play', 'play', 'Boshidan', { a: 1, t: 'Boshidan boshlash (F5)' }) + rbg('playcur', 'play', 'Joriy slayddan', { a: 1, t: 'Joriy slayddan (Shift+F5)' })) +
    rgrp('Yordam', rbg('help', 'keyboard', 'Tezkor tugmalar', { a: 1 })) +
    '</div>';
}
function ribHTML() { return ribPanes(); }

function showEditor() {
  var ed = $('#sx-ed'), d = S.deck;
  S.sel = []; S.hist = []; S.redo = []; S.editing = null; S.guides = null; S.ld = null; S.zoom = null;
  if (S.props == null) S.props = innerWidth >= 1180; if (!S.rtab) S.rtab = 'bosh';
  if (!S.edHome) S.edHome = ed.parentNode;
  $('#sx-form').hidden = true; $('#sx-wait').hidden = true;
  document.body.appendChild(ed); ed.classList.add('sx-full'); ed.hidden = false; document.documentElement.classList.add('sx-lock');
  var sx = $('.sx', root); if (sx) sx.classList.add('wide');
  var tabs = [['bosh', 'Bosh'], ['qoshish', 'Qo’shish'], ['dizayn', 'Dizayn'], ['korinish', 'Ko’rinish']];
  ed.innerHTML =
    '<header class="sx-top"><button type="button" class="sx-ib" data-a="exit" title="' + T('Orqaga') + '" aria-label="' + T('Orqaga') + '">' + ic('back') + '</button>' +
    '<input class="inp sx-ttl" id="sx-title" maxlength="120" aria-label="' + T('Taqdimot nomi') + '" value="' + esc(d.title) + '">' +
    '<span class="sx-chip" id="sx-chip" hidden><i class="axspin"></i>' + T('Rasmlar qidirilmoqda…') + '</span><span class="sx-save" id="sx-save"></span><span class="sx-sp"></span>' +
    '<button type="button" class="sx-tb" data-a="new" title="' + T('Yangi taqdimot') + '">' + ic('plus', 18) + '<span>' + T('Yangi') + '</span></button>' +
    '<button type="button" class="sx-tb" data-a="play" title="F5">' + ic('play', 18) + '<span>' + T('Namoyish') + '</span></button>' +
    '<button type="button" class="sx-tb" data-a="share" id="sx-share">' + ic('share', 18) + '<span>' + T('Ulashish') + '</span></button>' +
    '<button type="button" class="sx-tb pri" data-a="dl" id="sx-dl">' + ic('download', 18) + '<span>' + T('PowerPoint yuklab olish') + '</span></button></header>' +
    '<div class="sx-tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-a="rtab" data-v="' + t[0] + '" aria-selected="false">' + T(t[1]) + '</button>'; }).join('') + '</div>' +
    '<div class="sx-rib" id="sx-rib">' + ribPanes() + '</div><div class="sx-ctx" id="sx-ctx"></div>' +
    '<div class="sx-body"><div class="sx-thumbs" id="sx-thumbs"></div>' +
    '<div class="sx-main"><div class="sx-canvas" id="sx-canvas"><div class="sx-stagew" id="sx-stagew"><div class="sx-stage" id="sx-stage"></div></div></div>' +
    '<div class="sx-notes" id="sx-notes" hidden><label for="sx-notes-t">' + T('Ma’ruzachi uchun yozuv (slaydda ko’rinmaydi)') + '</label><textarea id="sx-notes-t" placeholder="' + esc(T('Bu slayd uchun eslatma yozing…')) + '"></textarea></div></div>' +
    '<aside class="sx-props" id="sx-propsw"><section id="sx-pobj"></section><section><h4>' + T('Slayd') + '</h4><div class="sx-panel" id="sx-panel"></div></section><div id="sx-srcs"></div></aside></div>' +
    '<footer class="sx-stat">' +
    '<button type="button" class="sx-sb" data-a="props" aria-pressed="false">' + ic('panel', 17) + '<span class="sx-sbt">' + T('Slayd sozlamalari') + '</span></button>' +
    '<button type="button" class="sx-sb" data-a="notes" aria-pressed="false">' + ic('notes', 17) + '<span class="sx-sbt">' + T('Yozuvlar') + '</span></button>' +
    '<span class="sx-pager"><button type="button" class="sx-sb sq" data-a="prev" aria-label="' + T('Oldingi') + '">‹</button><b id="sx-cnt"></b><button type="button" class="sx-sb sq" data-a="next" aria-label="' + T('Keyingi') + '">›</button></span>' +
    '<span class="sx-sp"></span><span class="sx-zm"><button type="button" class="sx-sb sq" data-a="zoomout" aria-label="' + T('Kichraytirish') + '">−</button><input type="range" id="sx-zr" min="25" max="300" step="5" value="100" aria-label="' + T('Masshtab') + '"><button type="button" class="sx-sb sq" data-a="zoomin" aria-label="' + T('Kattalashtirish') + '">+</button><span class="sx-zpc" id="sx-zt">100%</span><button type="button" class="sx-sb" data-a="zoomfit">' + T('Moslash') + '</button></span></footer>' +
    '<div class="sx-snack" id="sx-snack" hidden role="status"></div>';
  var cv = $('#sx-canvas');
  cv.addEventListener('wheel', function (e) { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); setZoom(curZoom() * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
  if (S.ro) { try { S.ro.disconnect(); } catch (x) { } S.ro = null; }
  if (window.ResizeObserver) { S.ro = new ResizeObserver(function () { fitStage(); }); S.ro.observe(cv); }
  paintAll(); chip(); applyView(); svState(0); window.scrollTo(0, 0);
}
function isEdOpen() { var e = $('#sx-ed'); return !!(e && !e.hidden && e.classList.contains('sx-full')); }
function closeEditor(clear) {
  var ed = $('#sx-ed'); closePop(); stopPlay(); var so = $('#sx-sort'); if (so) so.remove();
  if (ed) { ed.hidden = true; if (clear) ed.innerHTML = ''; ed.classList.remove('sx-full'); if (S.edHome && ed.parentNode !== S.edHome) S.edHome.appendChild(ed); }
  document.documentElement.classList.remove('sx-lock');
  if (S.ro) { try { S.ro.disconnect(); } catch (x) { } S.ro = null; }
  var sx = $('.sx', root); if (sx) sx.classList.remove('wide');
}
function flushDraft() {
  clearTimeout(S.saveT);
  try { if (!S.deck) return; var d = JSON.parse(JSON.stringify(S.deck)); d.slides.forEach(function (s) { delete s.cands; }); localStorage.setItem(DKEY, JSON.stringify({ deck: d, t: Date.now() })); } catch (e) { }
}
function leaveEditor() {
  if (!S.deck) return; if (S.editing) finishEdit(); flushDraft(); closeEditor(true);
  S.deck = null; S.blob = null; S.gid++; $('#sx-form').hidden = false; status(''); drawDraft(); upBtn(); window.scrollTo(0, 0);
}
function svState(busy) { var e = $('#sx-save'); if (!e) return; e.className = 'sx-save' + (busy ? ' busy' : ''); e.textContent = T(busy ? 'Saqlanmoqda…' : 'Saqlandi'); }
function snack(m, err) {
  var e = $('#sx-snack'); if (!e) return; clearTimeout(S.snT);
  if (!m) { e.hidden = true; return; }
  e.textContent = T(m); e.className = 'sx-snack' + (err ? ' error' : ''); e.hidden = false; S.snT = setTimeout(function () { e.hidden = true; }, err ? 7000 : 4200);
}

/* --- Masshtab --- */
function curZoom() { var sg = $('#sx-stage'); return sg ? sg.getBoundingClientRect().width / (SW * 96) : 1; }
function setZoom(z) { S.zoom = Math.max(.25, Math.min(3, z)); fitStage(); }
function fitStage() {
  var cv = $('#sx-canvas'), sg = $('#sx-stage'); if (!cv || !sg) return;
  var aw = cv.clientWidth - (innerWidth <= 900 ? 28 : 56), ah = cv.clientHeight - (innerWidth <= 900 ? 28 : 56); if (aw < 60 || ah < 40) return;
  var fit = Math.max(120, Math.min(aw, ah * SW / SH)), w = S.zoom ? SW * 96 * S.zoom : fit;
  sg.style.width = Math.round(w) + 'px';
  var pct = Math.round(w / (SW * 96) * 100), a = $('#sx-zv'), b = $('#sx-zt'), r = $('#sx-zr');
  if (a) a.textContent = pct + '%'; if (b) b.textContent = pct + '%'; if (r) r.value = Math.max(25, Math.min(300, pct));
}
function applyView() {
  if (!S.deck || !$('#sx-ed')) return;
  $$('#sx-rib [data-pane]').forEach(function (p) { p.hidden = p.dataset.pane !== S.rtab; });
  $$('#sx-ed .sx-tabs [data-v]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.v === S.rtab); });
  var pr = $('#sx-propsw'), nt = $('#sx-notes'), sg = $('#sx-stage');
  if (pr) pr.hidden = !S.props; if (nt) nt.hidden = !S.notesOpen; if (sg) sg.classList.toggle('grid', !!S.grid);
  [['props', S.props], ['notes', S.notesOpen], ['grid', S.grid]].forEach(function (x) { $$('#sx-ed [data-a="' + x[0] + '"]').forEach(function (b) { b.setAttribute('aria-pressed', !!x[1]); }); });
  fitStage();
}
function syncRibbon() {
  var d = S.deck; if (!d || !isEdOpen()) return; var has = S.sel && S.sel.length;
  $$('#sx-ed [data-needsel]').forEach(function (b) { b.disabled = !has; });
  $$('#sx-ed .sx-rb[data-a="del"]').forEach(function (b) { b.disabled = S.cur === 0 || d.slides.length <= 4; });
}
function paintCount() { var c = $('#sx-cnt'); if (c) c.textContent = (S.cur + 1) + ' / ' + S.deck.slides.length; }
function paintNotes() { var t = $('#sx-notes-t'); if (t && document.activeElement !== t) t.value = cur().notes || ''; }

/* --- Element xossalari: aniq o'rin, o'lcham, burilish --- */
var CM = 2.54;
function posVal(o, k) { if (k === 'rot') return Math.round(o.rot || 0); return Math.round(o[k] * CM * 10) / 10; }
function pfield(k, label, o, step) { return '<label class="sx-pf"><span>' + T(label) + '</span><input class="inp" type="number" data-pos="' + k + '" step="' + step + '" value="' + posVal(o, k) + '"></label>'; }
function paintProps() {
  var box = $('#sx-pobj'); if (!box) return; var l = selObjs();
  if (!l.length) { box.innerHTML = '<h4>' + T('Element') + '</h4><p class="sx-hint">' + T('Slayddagi elementni bosing — bu yerda uning aniq o’rni, o’lchami va burilishini kiritishingiz mumkin.') + '</p>'; return; }
  if (l.length > 1 || l[0].k === 'l') { box.innerHTML = '<h4>' + T('Element') + '</h4><p class="sx-hint">' + (l.length > 1 ? l.length + ' ' + T('ta element tanlangan. “Bosh” yorlig’idagi tugmalar hammasiga ta’sir qiladi.') : T('Chiziq uchlarini sichqoncha bilan suring.')) + '</p>'; return; }
  var o = l[0];
  box.innerHTML = '<h4>' + T('O’rni va o’lchami') + '</h4><div class="sx-pgrid">' + pfield('x', 'X (sm)', o, .1) + pfield('y', 'Y (sm)', o, .1) + pfield('w', 'Eni (sm)', o, .1) + pfield('h', 'Bo’yi (sm)', o, .1) + pfield('rot', 'Burilish (°)', o, 1) + '</div>' +
    '<label class="sx-pchk"><input type="checkbox" id="sx-lock"' + (S.lockAR ? ' checked' : '') + '> ' + T('Nisbatni saqlash') + '</label>';
}
function updateProps() {
  var o = selObjs()[0]; if (!o) return;
  $$('#sx-pobj [data-pos]').forEach(function (i) { if (document.activeElement === i) return; var v = String(posVal(o, i.dataset.pos)); if (i.value !== v) i.value = v; });
}

/* --- Kichik rasmlar paneli: tartib o'zgartirish, nusxa, o'chirish --- */
function paintThumbs() {
  var t = th(), box = $('#sx-thumbs'), n = S.deck.slides.length;
  box.innerHTML = S.deck.slides.map(function (s, i) {
    return '<div class="sx-tw' + (i === S.cur ? ' cur' : '') + '" data-ti="' + i + '"' + (i >= 2 ? ' draggable="true"' : '') + '><span class="sx-tn">' + (i + 1) + '</span>' +
      '<button type="button" class="sx-thumb" data-i="' + i + '" aria-current="' + (i === S.cur) + '" aria-label="' + esc(s.title) + '"><span class="no">' + (i + 1) + '</span>' + slideHTML(s, t, i) + '</button>' +
      '<span class="sx-ta"><button type="button" data-a="tdup" data-ix="' + i + '" title="' + T('Nusxa') + '" aria-label="' + T('Slayd nusxasi') + '">' + ic('copy', 14) + '</button>' + (i > 0 && n > 4 ? '<button type="button" class="red" data-a="tdel" data-ix="' + i + '" title="' + T('O’chirish') + '" aria-label="' + T('Slaydni o’chirish') + '">' + ic('trash', 14) + '</button>' : '') + '</span></div>';
  }).join('') + '<button type="button" class="sx-addth" data-act="addslide">' + ic('plus', 16) + ' ' + T('Slayd') + '</button>';
  var w = $('.sx-tw.cur', box);
  if (w) { var br = box.getBoundingClientRect(), wr = w.getBoundingClientRect(); if (wr.top < br.top) box.scrollTop -= br.top - wr.top + 8; else if (wr.bottom > br.bottom) box.scrollTop += wr.bottom - br.bottom + 8; if (wr.left < br.left) box.scrollLeft -= br.left - wr.left + 8; else if (wr.right > br.right) box.scrollLeft += wr.right - br.right + 8; }
}
function moveSlide(a, b) {
  var d = S.deck; if (a < 2 || b < 2 || a === b || a >= d.slides.length || b >= d.slides.length) return;
  snap(); var x = d.slides.splice(a, 1)[0]; d.slides.splice(b, 0, x); S.cur = b; S.sel = []; paintAll(); touch();
}
function dupSlideAt(ix) {
  var d = S.deck, s = d.slides[ix]; if (!s) return; snap(); var cp = JSON.parse(JSON.stringify(s)); delete cp.cands; (cp.objs || []).forEach(function (o) { o.id = oid(); });
  d.slides.splice(ix + 1, 0, cp); S.cur = ix + 1; S.sel = []; paintAll(); touch();
}
function delSlideAt(ix) {
  var d = S.deck; if (ix === 0 || d.slides.length <= 4 || !d.slides[ix]) return; snap(); d.slides.splice(ix, 1);
  if (S.cur > ix) S.cur--; else if (S.cur === ix) S.cur = Math.min(ix, d.slides.length - 1);
  S.sel = []; paintAll(); touch();
}

/* --- Slaydlar to'ri --- */
function openSorter() {
  closePop(); var old = $('#sx-sort'); if (old) old.remove(); var t = th();
  var ov = document.createElement('div'); ov.id = 'sx-sort';
  ov.innerHTML = '<div class="so-h"><span>' + T('Slaydlar to’ri') + ' · ' + S.deck.slides.length + '</span><button type="button" data-so="x" aria-label="' + T('Yopish') + '">✕</button></div><div class="so-g">' +
    S.deck.slides.map(function (s, i) { return '<button type="button" class="so-i' + (i === S.cur ? ' cur' : '') + '" data-so="' + i + '" aria-label="' + esc(s.title) + '">' + slideHTML(s, t, i) + '<em>' + (i + 1) + '</em></button>'; }).join('') + '</div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', function (e) {
    var b = e.target.closest('[data-so]'); if (!b) return; if (b.dataset.so === 'x') { ov.remove(); return; }
    S.cur = +b.dataset.so; S.sel = []; paintAll(); ov.remove();
  });
}

/* --- Namoyish rejimi --- */
function stopPlay() { if (S.playStop) S.playStop(true); }
function play(from) {
  if (!S.deck) return; if (S.editing) finishEdit(); closePop(); stopPlay();
  var d = S.deck, n = d.slides.length, i = Math.max(0, Math.min(n - 1, from || 0)), ov = document.createElement('div'), hudT = 0;
  ov.id = 'sx-play'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', T('Namoyish'));
  ov.innerHTML = '<div class="pl-st"></div><div class="pl-hud"><span></span><div><button type="button" data-p="prev" aria-label="' + T('Oldingi') + '">‹</button><button type="button" data-p="next" aria-label="' + T('Keyingi') + '">›</button><button type="button" data-p="x" aria-label="' + T('Yopish') + '">✕</button></div></div>';
  document.body.appendChild(ov);
  var st = $('.pl-st', ov), cnt = $('.pl-hud span', ov);
  function fit() { st.style.width = Math.floor(Math.min(innerWidth, innerHeight * SW / SH)) + 'px'; }
  function draw() { st.innerHTML = slideHTML(d.slides[i], th(), i); cnt.textContent = (i + 1) + ' / ' + n; }
  function go(k) { if (k >= n) { stop(); return; } k = Math.max(0, k); if (k === i) return; i = k; draw(); }
  function stop(silent) {
    if (!ov.isConnected) return; document.removeEventListener('keydown', key, true); window.removeEventListener('resize', fit); document.removeEventListener('fullscreenchange', fsc);
    ov.remove(); S.playStop = null; try { if (document.fullscreenElement) document.exitFullscreen(); } catch (x) { }
    if (!silent && S.deck === d && isEdOpen()) { S.cur = i; S.sel = []; paintAll(); }
  }
  function fsc() { if (!document.fullscreenElement) stop(); }
  function key(e) {
    var k = e.key; e.stopImmediatePropagation();
    if (k === 'Escape') { e.preventDefault(); stop(); return; }
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') go(i + 1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') go(i - 1);
    else if (k === 'Home') go(0); else if (k === 'End') go(n - 1); else return;
    e.preventDefault();
  }
  ov.addEventListener('click', function (e) {
    var b = e.target.closest('[data-p]');
    if (b) { if (b.dataset.p === 'x') stop(); else go(i + (b.dataset.p === 'next' ? 1 : -1)); return; }
    go(i + (e.clientX < innerWidth * .28 ? -1 : 1));
  });
  ov.addEventListener('pointermove', function () { ov.classList.add('hud'); clearTimeout(hudT); hudT = setTimeout(function () { ov.classList.remove('hud'); }, 1800); });
  document.addEventListener('keydown', key, true); window.addEventListener('resize', fit); document.addEventListener('fullscreenchange', fsc);
  S.playStop = stop; fit(); draw();
  try { if (ov.requestFullscreen) { var pr = ov.requestFullscreen(); if (pr && pr.catch) pr.catch(function () { }); } } catch (x) { }
}

/* --- Tezkor tugmalar va o'ng tugma menyusi --- */
function popHelp(btn) {
  var K = [['Ctrl + Z / Ctrl + Y', 'Bekor qilish / qaytarish'], ['Ctrl + C / V / D', 'Nusxa olish / qo’yish / ikkilantirish'], ['Ctrl + A', 'Hammasini tanlash'], ['Delete', 'Tanlanganni o’chirish'], ['← ↑ → ↓', 'Elementni surish (Shift — kattaroq qadam)'], ['Shift + bosish', 'Bir nechta element tanlash'], ['Ikki marta bosish', 'Matnni tahrirlash'], ['Ctrl + g’ildirak', 'Masshtabni o’zgartirish'], ['Alt + surish', 'Yopishmasdan erkin surish'], ['PageUp / PageDown', 'Oldingi / keyingi slayd'], ['F5', 'Namoyishni boshlash'], ['Shift + F5', 'Joriy slayddan namoyish']];
  openPop(btn, '<h4>' + T('Tezkor tugmalar') + '</h4><div class="sx-keys">' + K.map(function (k) { return '<kbd>' + k[0] + '</kbd><span>' + T(k[1]) + '</span>'; }).join('') + '</div>');
}
function onCtxMenu(e) {
  var st = e.target.closest('#sx-stage'); if (!st || !S.deck) return; e.preventDefault(); closePop(); if (S.editing) finishEdit();
  var el = e.target.closest('#sx-stage .sl [data-n]');
  if (el) { ensureFree(true); var o = cur().objs[+el.dataset.n]; if (o && S.sel.indexOf(o.id) < 0) { S.sel = [o.id]; paintSel(); paintCtx(); } }
  var fake = { getBoundingClientRect: function () { return { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY }; } };
  var items = S.sel.length ? [['dup', 'copy', 'Nusxa olish'], ['front', 'toFront', 'Oldinga olib chiqish'], ['back', 'toBack', 'Orqaga yuborish'], ['del', 'trash', 'O’chirish', 'red']] : [['text', 'text', 'Matn qo’shish'], ['img', 'image', 'Rasm qo’shish'], ['bg', 'palette', 'Slayd foni']];
  openPop(fake, '<div class="sx-cm">' + items.map(function (x) { return '<button type="button" data-cm="' + x[0] + '"' + (x[3] ? ' class="' + x[3] + '"' : '') + '>' + ic(x[1], 18) + T(x[2]) + '</button>'; }).join('') + '</div>', function (p) {
    p.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-cm]'); if (!b) return; var k = b.dataset.cm; closePop();
      if (k === 'dup') dupSel(); else if (k === 'front') reorder(true); else if (k === 'back') reorder(false); else if (k === 'del') delSel();
      else if (k === 'text') addText('p'); else if (k === 'img') popImg(fake); else if (k === 'bg') popBg(fake);
    });
  });
}
function onEdA(e) {
  var b = e.target.closest('[data-a]'); if (!b || !S.deck || b.disabled) return; var a = b.dataset.a;
  if (a === 'exit') return leaveEditor();
  if (a === 'play') return play(0); if (a === 'playcur') return play(S.cur);
  if (a === 'rtab') { S.rtab = b.dataset.v; applyView(); return; }
  if (a === 'props') { S.props = !S.props; applyView(); return; }
  if (a === 'notes') { S.notesOpen = !S.notesOpen; applyView(); paintNotes(); return; }
  if (a === 'grid') { S.grid = !S.grid; applyView(); return; }
  if (a === 'zoomin') return setZoom(curZoom() * 1.2); if (a === 'zoomout') return setZoom(curZoom() / 1.2);
  if (a === 'zoomfit') { S.zoom = null; fitStage(); return; }
  if (a === 'sorter') return openSorter(); if (a === 'help') return popHelp(b);
  if (a === 'tdup') return dupSlideAt(+b.dataset.ix); if (a === 'tdel') return delSlideAt(+b.dataset.ix);
}
function onEdChange(e) {
  var t = e.target; if (!S.deck || !t) return;
  if (t.id === 'sx-lock') { S.lockAR = t.checked; return; }
  var k = t.dataset && t.dataset.pos; if (!k) return; var v = parseFloat(t.value); if (isNaN(v)) { updateProps(); return; }
  mod(function (o) {
    if (k === 'rot') { o.rot = ((v % 360) + 360) % 360; return; }
    var inch = v / CM; if (k === 'w' || k === 'h') { inch = Math.max(.15, inch); if (S.lockAR && o.w > 0 && o.h > 0) { var r = o.w / o.h; if (k === 'w') o.h = inch / r; else o.w = inch * r; } }
    o[k] = inch;
  }, 'pos', true);
  updateProps();
}
function bindEditor3() {
  var ed = $('#sx-ed');
  ed.addEventListener('click', onEdA);
  ed.addEventListener('change', onEdChange);
  ed.addEventListener('input', function (e) {
    var t = e.target; if (!S.deck) return;
    if (t.id === 'sx-zr') { setZoom(t.value / 100); return; }
    if (t.id === 'sx-notes-t') { cur().notes = t.value; touch(); }
  });
  ed.addEventListener('contextmenu', onCtxMenu);
  ed.addEventListener('pointerdown', function (e) {
    if (!S.deck || !e.target.closest('#sx-canvas') || e.target.closest('#sx-stage')) return;
    if (S.editing) finishEdit(); if (S.sel.length) { S.sel = []; paintSel(); paintCtx(); }
  });
  ed.addEventListener('dragstart', function (e) {
    var w = e.target.closest && e.target.closest('.sx-tw[draggable]'); if (!w) return; S.dragIx = +w.dataset.ti; w.classList.add('drg');
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(S.dragIx)); } catch (x) { }
  });
  ed.addEventListener('dragover', function (e) {
    var w = e.target.closest && e.target.closest('.sx-tw'); if (S.dragIx == null || !w || +w.dataset.ti < 2) return; e.preventDefault();
    $$('#sx-thumbs .dro').forEach(function (x) { x.classList.remove('dro'); }); w.classList.add('dro');
  });
  ed.addEventListener('drop', function (e) {
    var w = e.target.closest && e.target.closest('.sx-tw'); if (S.dragIx == null || !w) return; e.preventDefault(); var a = S.dragIx; S.dragIx = null; moveSlide(a, +w.dataset.ti);
  });
  ed.addEventListener('dragend', function () { S.dragIx = null; $$('#sx-thumbs .drg,#sx-thumbs .dro').forEach(function (x) { x.classList.remove('drg', 'dro'); }); });
  var pg = $('#p-slides');
  if (pg && window.MutationObserver) new MutationObserver(function () { if (!pg.classList.contains('on') && S.deck && isEdOpen()) leaveEditor(); }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', function () { if (isEdOpen()) fitStage(); });
}

function paintCtx() { paintCtx0(); paintProps(); syncRibbon(); }
function paintSel() { paintSel0(); updateProps(); }

function onAct(e) {
  var b = e.target.closest('[data-act]'); if (!b || /^(SELECT|INPUT)$/.test(b.tagName)) return;
  var a = b.dataset.act, v = b.dataset.v, o = selObjs()[0];
  if (a === 'undo') return undo(); if (a === 'redo') return redo();
  if (a === 'addtext') return addText(v); if (a === 'selall') { ensureFree(true); S.sel = (cur().objs || []).map(function (x) { return x.id; }); paintSel(); paintCtx(); return; } if (a === 'addline') return addLine();
  if (a === 'pop-shape') return popShape(b); if (a === 'pop-img') return popImg(b); if (a === 'pop-decor') return popDecor(b);
  if (a === 'pop-bg') return popBg(b); if (a === 'pop-layout') return popLayout(b, 'change'); if (a === 'pop-design') return popDesign(b);
  if (a === 'addslide') return popLayout(b, 'add'); if (a === 'pop-align') return popAlign(b);
  if (a === 'pick') return popColor(b, b.dataset.key);
  if (a === 'front') return reorder(true); if (a === 'back') return reorder(false); if (a === 'dup') return dupSel(); if (a === 'del') return delSel();
  if (!o) return;
  if (a === 'sz+' || a === 'sz-') return mod(function (x) { x.paras.forEach(function (p) { p.pt = Math.max(6, Math.min(200, p.pt + (a === 'sz+' ? 2 : -2))); }); });
  if (a === 'bold') { var nb = !allP(o, 'b'); return mod(function (x) { x.paras.forEach(function (p) { p.b = nb; p.runs.forEach(function (r) { r.b = nb; }); }); }); }
  if (a === 'italic') { var ni = !allP(o, 'i'); return mod(function (x) { x.paras.forEach(function (p) { p.i = ni; p.runs.forEach(function (r) { r.i = ni; }); }); }); }
  if (a === 'under') { var nu = !allP(o, 'u'); return mod(function (x) { x.paras.forEach(function (p) { p.u = nu; }); }); }
  if (a === 'al') return mod(function (x) { x.al = v; }); if (a === 'va') return mod(function (x) { x.va = v; });
  if (a === 'fit') return mod(fitText);
  if (a === 'imsh') return mod(function (x) { x.sh = v; });
  if (a === 'swap') return openImg('swap');
  if (a === 'focus') return mod(function (x) { var st = .15; if (x.fx == null) x.fx = .5; if (x.fy == null) x.fy = .3; if (v === 'l') x.fx = Math.max(0, x.fx - st); if (v === 'r') x.fx = Math.min(1, x.fx + st); if (v === 'u') x.fy = Math.max(0, x.fy - st); if (v === 'd') x.fy = Math.min(1, x.fy + st); }, null, true);
  if (a === 'flip') return mod(function (x) { var f = x.fl || ''; x.fl = f.indexOf(v) >= 0 ? f.replace(v, '') : f + v; });
  if (a === 'reseed') return mod(function (x) { x.seed = Math.floor(Math.random() * 9000) + 1; });
}
function onCtxInput(e) {
  var t = e.target, a = t.dataset && t.dataset.act; if (!a || !/^(SELECT|INPUT)$/.test(t.tagName)) return; var v = t.value;
  if (a === 'font') return mod(function (x) { x.paras.forEach(function (p) { p.ff = v; }); });
  if (a === 'size') { var n = parseFloat(v); if (!(n >= 6)) return; return mod(function (x) { var f = n / (x.paras[0].pt || 16); x.paras.forEach(function (p) { p.pt = Math.max(6, Math.min(200, Math.round(p.pt * f * 2) / 2)); }); }, 'size', true); }
  if (a === 'lh') return mod(function (x) { x.lh = parseFloat(v); });
  if (a === 'opacity') return mod(function (x) { x.a = Math.max(.05, +v / 100); }, 'opac', true);
  if (a === 'radius') return mod(function (x) { x.r = +v / 100; }, 'rad', true);
  if (a === 'lw') return mod(function (x) { x.lw = parseFloat(v); if (x.lw && !x.lc) x.lc = hex(th().ink); });
  if (a === 'wp') return mod(function (x) { x.wp = parseFloat(v); });
}
function bindEditor2() {
  var ed = $('#sx-ed');
  ed.addEventListener('click', onAct);
  ed.addEventListener('input', function (e) { if (e.target.type === 'range' || e.target.type === 'number') onCtxInput(e); });
  ed.addEventListener('change', function (e) { if (e.target.tagName === 'SELECT' || e.target.type === 'number') onCtxInput(e); });
  ed.addEventListener('pointerdown', onDown);
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', function (e) { var p = $('#sx-pop'); if (p && !p.contains(e.target) && !e.target.closest('[data-act^="pop"],[data-act=pick],[data-act=addslide]')) closePop(); });
}

/* ---------- Rasm tanlash oynasi ---------- */
function openImg(mode) {
  var s = cur(), deck = S.deck, list0 = mode === 'layout' ? (s.cands || []) : (S.cands2 || []);
  var ov = document.createElement('div'); ov.className = 'sx-pick'; ov.id = 'sx-pick';
  ov.innerHTML = '<div class="sx-pk" role="dialog" aria-label="' + T('Rasm tanlash') + '"><div class="sx-tabs"><button type="button" class="sx-tab on" data-tb="web">🌐 ' + T('Internetdan') + '</button><button type="button" class="sx-tab" data-tb="dev">📱 ' + T('Qurilmadan') + '</button><button type="button" class="sx-mini" id="sx-pqc" style="margin-left:auto">✕ ' + T('Yopish') + '</button></div>' +
    '<div id="sx-tw" style="display:grid;gap:10px"><div class="sx-pq"><input class="inp" id="sx-pqi" maxlength="100" placeholder="' + esc(T('Inglizcha qidiring: masalan, plant cell diagram')) + '" value="' + esc(s.imageQuery || deck.topicEn || '') + '"><button class="go" id="sx-pqb" type="button">' + T('Qidirish') + '</button></div><p class="sx-hint">' + T('Rasmlar Pexels, Pixabay va Wikimedia Commons’dan (bepul litsenziya). Inglizcha so’rov aniqroq natija beradi.') + '</p><div class="sx-pg" id="sx-pg"></div></div>' +
    '<div id="sx-td" hidden><div class="sx-drop"><span style="font-size:34px">📱</span><span>' + T('Telefon yoki kompyuteringizdan rasm tanlang') + '</span><button type="button" class="go" id="sx-pdb">' + T('Rasm tanlash') + '</button></div></div></div>';
  document.body.appendChild(ov);
  function grid(list) {
    var g = $('#sx-pg', ov); g.innerHTML = list.length ? list.map(function (x, k) { return '<button type="button" data-k="' + k + '" title="' + esc(x.title) + '"><img src="' + esc(x.url) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></button>'; }).join('') : '<p class="sx-hint">' + T('Rasm topilmadi. Boshqa so’z bilan qidiring.') + '</p>';
    ov._list = list;
  }
  grid(list0);
  async function search() {
    var q = $('#sx-pqi', ov).value.trim(); if (!q) return;
    $('#sx-pg', ov).innerHTML = '<p class="sx-hint">' + T('Qidirilmoqda…') + '</p>';
    try { var eq = toEnglish(q, deck); if (eq !== q) $('#sx-pqi', ov).value = eq; var list = await findImages([eq], true); if (mode === 'layout') s.cands = list; else S.cands2 = list; grid(list); } catch (e) { $('#sx-pg', ov).innerHTML = '<p class="sx-hint">' + esc(e.message || 'Qidiruv ishlamadi') + '</p>'; }
  }
  if (!list0.length) search();
  var close = function () { ov.remove(); };
  function apply(url, ratio, cr, dev) {
    close();
    if (mode === 'layout') { snap(); s.image = dev ? { url: url, title: 'Qurilmadan', artist: '', license: '', page: '' } : cr; paintAll(); touch(); }
    else if (mode === 'obj') addImgObj(url, ratio, cr);
    else if (mode === 'swap') { var o = selObjs()[0]; if (o) mod(function (x) { x.u = url; x.cr = cr || null; }); }
    else if (mode === 'bg') setBg({ t: 'i', u: url, dim: .2, cr: cr || null });
  }
  $('#sx-pqb', ov).onclick = search;
  $('#sx-pqi', ov).addEventListener('keydown', function (e) { if (e.key === 'Enter') search(); });
  $('#sx-pqc', ov).onclick = close;
  $('#sx-pdb', ov).onclick = function () { devImage(function (r) { apply(r.u, r.w / r.h, null, true); }); };
  ov.addEventListener('click', function (e) {
    if (e.target === ov) { close(); return; }
    var tb = e.target.closest('[data-tb]'); if (tb) { $$('.sx-tab', ov).forEach(function (x) { x.classList.toggle('on', x === tb); }); $('#sx-tw', ov).hidden = tb.dataset.tb !== 'web'; $('#sx-td', ov).hidden = tb.dataset.tb !== 'dev'; return; }
    var b = e.target.closest('[data-k]'); if (!b || !ov._list) return; var c = ov._list[+b.dataset.k]; if (!c) return;
    apply(c.url, 1.5, c, false);
  });
}

function fld(label, inner) { return '<label class="sx-f"><span>' + T(label) + '</span>' + inner + '</label>'; }
function inp(f, v, ml) { return '<input class="inp" data-f="' + f + '" maxlength="' + (ml || 260) + '" value="' + esc(v || '') + '">'; }
function paintPanel() {
  /* Pastdagi qo'lda kiritish maydonlari olib tashlandi: matn to'g'ridan-to'g'ri slaydda (PowerPoint kabi) tahrirlanadi. */
  var s = S.deck.slides[S.cur], i = S.cur, n = S.deck.slides.length;
  $('#sx-panel').innerHTML = '<div class="sx-acts"><button type="button" class="sx-mini" data-a="up"' + (i < 3 ? ' disabled' : '') + '>↑ ' + T('Oldinga') + '</button><button type="button" class="sx-mini" data-a="down"' + (i < 2 || i >= n - 1 ? ' disabled' : '') + '>↓ ' + T('Keyinga') + '</button><button type="button" class="sx-mini" data-a="add">+ ' + T('Slayd qo’shish') + '</button><button type="button" class="sx-mini" data-a="dup">⧉ ' + T('Slayd nusxasi') + '</button>' + (s.objs && s.layout ? '<button type="button" class="sx-mini" data-a="auto">↺ ' + T('Maketga qaytish') + '</button>' : '') + '<button type="button" class="sx-mini red" data-a="del"' + (i === 0 || n <= 4 ? ' disabled' : '') + '>🗑 ' + T('O’chirish') + '</button></div>';
}
function paintSrcs() {
  var src = S.deck.sources || [], box = $('#sx-srcs');
  box.innerHTML = src.length ? '<details class="sx-srcs"><summary>' + T('Manbalar') + ' (' + src.length + ')</summary>' + src.map(function (x) { return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.title || x.url) + '</a>'; }).join('') + '</details>' : '';
}
function touch() { S.dirty = true; S.blob = null; svState(1); saveDraft(); }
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
  ed.addEventListener('change', function (e) { var t = e.target; if (t.dataset && t.dataset.a === 'layout' && S.deck) { snap(); convertLayout(S.deck.slides[S.cur], t.value); paintAll(); touch(); } });
  ed.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a],[data-i],[data-t]'); if (!b || !S.deck || b.tagName === 'SELECT') return;
    var d = S.deck, s = d.slides[S.cur], a = b.dataset.a;
    if (b.dataset.i != null && !a) { S.cur = +b.dataset.i; S.sel = []; paintAll(); return; }
    if (b.dataset.t && !a) { setTheme(b.dataset.t); return; }
    if (a === 'prev' || a === 'next') { S.cur = Math.max(0, Math.min(d.slides.length - 1, S.cur + (a === 'next' ? 1 : -1))); S.sel = []; paintAll(); return; }
    if (a === 'noimg') { s.image = null; paintAll(); touch(); return; }
    if (a === 'pick') { openImg('layout'); return; }
    if (a === 'up' || a === 'down') { snap(); var j = S.cur + (a === 'up' ? -1 : 1); if (j < 2 || j >= d.slides.length) return; var tmp = d.slides[j]; d.slides[j] = s; d.slides[S.cur] = tmp; S.cur = j; paintAll(); touch(); return; }
    if (a === 'add') { popLayout(b, 'add'); return; }
    if (a === 'dup') { snap(); var cp = JSON.parse(JSON.stringify(s)); delete cp.cands; (cp.objs || []).forEach(function (o) { o.id = oid(); }); d.slides.splice(S.cur + 1, 0, cp); S.cur++; S.sel = []; paintAll(); touch(); return; }
    if (a === 'auto') { backAuto(); return; }
    if (a === 'del') { if (S.cur === 0 || d.slides.length <= 4) return; snap(); d.slides.splice(S.cur, 1); S.cur = Math.min(S.cur, d.slides.length - 1); paintAll(); touch(); return; }
    if (a === 'new') { var go = function () { S.deck = null; S.blob = null; S.gid++; try { localStorage.removeItem(DKEY); } catch (x) {} closeEditor(true); $('#sx-form').hidden = false; status(''); drawDraft(); upBtn(); window.scrollTo(0, 0); }; if (B.ask) B.ask('Yangi taqdimot?', 'Joriy taqdimot o’chiriladi. PowerPoint faylini yuklab olganmisiz?', 'Davom etish', go); else go(); return; }
    if (a === 'dl') { exportDeck(false); return; }
    if (a === 'share') { exportDeck(true); return; }
  });
}

/* ---------- PowerPoint ---------- */
var imgCache = {};
function rrPath(x, X, Y, W, H, r) { r = Math.min(r, W / 2, H / 2); x.moveTo(X + r, Y); x.lineTo(X + W - r, Y); x.quadraticCurveTo(X + W, Y, X + W, Y + r); x.lineTo(X + W, Y + H - r); x.quadraticCurveTo(X + W, Y + H, X + W - r, Y + H); x.lineTo(X + r, Y + H); x.quadraticCurveTo(X, Y + H, X, Y + H - r); x.lineTo(X, Y + r); x.quadraticCurveTo(X, Y, X + r, Y); x.closePath(); }
async function cropData(url, w, h, shp, fx, fy) {
  url = rsv(url); if (!url) throw Error('img'); shp = shp || 'rect'; fx = fx == null ? .5 : fx; fy = fy == null ? .3 : fy;
  var key = url + '|' + w + 'x' + h + '|' + shp + '|' + fx + '|' + fy; if (imgCache[key]) return imgCache[key];
  var blob;
  try { var r = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' }); if (!r.ok) throw Error('img'); blob = await r.blob(); }
  catch (e0) { /* CORS yoki tarmoq xatosi: server orqali olamiz */
    var pr = await fetch('/api/slide-images', { method: 'POST', headers: await authH(), body: JSON.stringify({ proxy: url }) }); if (!pr.ok) throw Error('img'); blob = await pr.blob();
  }
  var bmp;
  if (window.createImageBitmap) bmp = await createImageBitmap(blob);
  else bmp = await new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(blob); });
  var iw = bmp.width || bmp.naturalWidth, ih = bmp.height || bmp.naturalHeight, shaped = shp !== 'rect', tw = Math.round(Math.min(shaped ? 1000 : 1400, w * 110)), thh = Math.round(tw * h / w), sr = iw / ih, tr = tw / thh, cx, cy, cw, ch;
  if (sr > tr) { ch = ih; cw = ih * tr; cx = (iw - cw) * fx; cy = 0; } else { cw = iw; ch = iw / tr; cx = 0; cy = (ih - ch) * fy; }
  var c = document.createElement('canvas'); c.width = tw; c.height = thh; var x = c.getContext('2d');
  if (shaped) {
    x.beginPath();
    if (shp === 'circle') x.ellipse(tw / 2, thh / 2, tw / 2, thh / 2, 0, 0, Math.PI * 2);
    else if (shp === 'round') rrPath(x, 0, 0, tw, thh, .32 * tw / w);
    else if (shp === 'arch') { var ra = tw / 2; x.moveTo(0, thh); x.lineTo(0, ra); x.arc(tw / 2, ra, ra, Math.PI, 0); x.lineTo(tw, thh); x.closePath(); }
    x.clip();
  }
  x.drawImage(bmp, cx, cy, cw, ch, 0, 0, tw, thh);
  var keepAlpha = shaped || /template-tech-(robot|arrows|mark)\.png(?:[?#]|$)/i.test(url);
  return imgCache[key] = c.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', .85);
}
function gradPng(b) {
  var W = 1600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), a = (b.ang == null ? 135 : b.ang) * Math.PI / 180, L = Math.abs(W * Math.sin(a)) + Math.abs(H * Math.cos(a)), mx = W / 2, my = H / 2;
  var g = x.createLinearGradient(mx - Math.sin(a) * L / 2, my + Math.cos(a) * L / 2, mx + Math.sin(a) * L / 2, my - Math.cos(a) * L / 2); g.addColorStop(0, '#' + b.c1); g.addColorStop(1, '#' + b.c2); x.fillStyle = g; x.fillRect(0, 0, W, H);
  return c.toDataURL('image/jpeg', .92);
}
async function makePptx() {
  var d = S.deck, t = th(d);
  await window.XT.lib(PPTX_URL);
  var C = window.PptxGenJS || window.pptxgen || window.pptxgenjs; if (C && C.default) C = C.default;
  var pptx = new C(), SHP = pptx.ShapeType || C.ShapeType || {}, shp = function (n) { return SHP[n] || n; }, RECT = shp('rect'), ROUND = shp('roundRect'), ELL = shp('ellipse'), LINE = shp('line');
  pptx.layout = 'LAYOUT_WIDE'; pptx.author = 'Metodify'; pptx.title = d.title; pptx.theme = { headFontFace: t.hf, bodyFontFace: t.bf, lang: 'uz-UZ' };
  var scenes = d.slides.map(function (s, i) { return sceneFor(s, t, i); });
  var pics = {}, jobs = [];
  scenes.forEach(function (sc, i) {
    var bo = sc.bgo;
    if (bo && bo.t === 'i') jobs.push(cropData(bo.u, SW, SH, 'rect', .5, .5).then(function (x) { pics[i + '|bg'] = x; }).catch(function () { }));
    if (bo && bo.t === 'g') pics[i + '|bg'] = gradPng(bo);
    sc.ops.forEach(function (o, k) {
      if (o.k === 'i') jobs.push(cropData(o.u, o.w, o.h, o.sh, o.fx, o.fy).then(function (x) { pics[i + '|' + k] = x; }).catch(function () { }));
      else if (o.k === 'v') jobs.push(svgPng(vsvg(o), Math.min(1600, Math.max(40, Math.round(o.w * 110))), Math.min(1600, Math.max(40, Math.round(o.h * 110)))).then(function (x) { pics[i + '|' + k] = x; }).catch(function () { }));
    });
  });
  await Promise.all(jobs);
  d.slides.forEach(function (s, i) {
    var sc = scenes[i], sl = pptx.addSlide(), notes = [s.notes || ''], cr = [];
    sl.background = { color: (sc.bgo && sc.bgo.t === 'c') ? sc.bgo.c : sc.bg };
    if (sc.bgo && pics[i + '|bg']) {
      sl.addImage({ data: pics[i + '|bg'], x: 0, y: 0, w: SW, h: SH });
      if (sc.bgo.t === 'i' && sc.bgo.dim) sl.addShape(RECT, { x: 0, y: 0, w: SW, h: SH, line: { color: '000000', transparency: 100 }, fill: { color: '000000', transparency: Math.round((1 - sc.bgo.dim) * 100) } });
      if (sc.bgo.cr) cr.push(sc.bgo.cr);
    }
    sc.ops.forEach(function (o, k) {
      var rot = o.rot ? { rotate: o.rot } : {}, ln = o.lc && o.lw ? { color: o.lc, width: o.lw } : { color: o.c || '000000', transparency: 100 };
      if (o.k === 'r' || o.k === 'e' || o.k === 'g') {
        var opt = { x: o.x, y: o.y, w: o.w, h: o.h, line: ln, fill: { color: o.c, transparency: Math.round((1 - (o.a == null ? 1 : o.a)) * 100) } }; if (o.rot) opt.rotate = o.rot;
        var nm = o.k === 'e' ? 'ellipse' : o.k === 'r' ? (o.r ? 'roundRect' : 'rect') : o.sh;
        if (nm === 'roundRect') { opt.rectRadius = Math.min(o.r != null ? o.r : Math.min(o.w, o.h) * .16667, Math.min(o.w, o.h) / 2); sl.addShape(ROUND, opt); }
        else sl.addShape(nm === 'ellipse' ? ELL : nm === 'rect' ? RECT : shp(nm), opt);
      } else if (o.k === 'v') {
        if (pics[i + '|' + k]) sl.addImage(Object.assign({ data: pics[i + '|' + k], x: o.x, y: o.y, w: o.w, h: o.h }, rot));
      } else if (o.k === 'l') {
        var dx = o.x2 - o.x1, dy = o.y2 - o.y1, lo = { x: Math.min(o.x1, o.x2), y: Math.min(o.y1, o.y2), w: Math.abs(dx) || .001, h: Math.abs(dy) || .001, line: { color: o.c, width: o.wp } };
        if (dx * dy < 0) lo.flipV = true;
        sl.addShape(LINE, lo);
      } else if (o.k === 'i') {
        var data = pics[i + '|' + k];
        if (data) sl.addImage(Object.assign({ data: data, x: o.x, y: o.y, w: o.w, h: o.h }, rot));
        else sl.addShape(RECT, { x: o.x, y: o.y, w: o.w, h: o.h, line: { color: t.soft, transparency: 100 }, fill: { color: t.soft } });
        if (o.cr) cr.push(o.cr);
      } else if (o.k === 't') {
        var runs = [], al = { l: 'left', c: 'center', r: 'right' }[o.al];
        o.paras.forEach(function (p, pi) {
          p.runs.forEach(function (r, ri) {
            if (!r.t) return;
            var last = ri === p.runs.length - 1, ro = { fontSize: p.pt, bold: !!(r.b || p.b), italic: !!(r.i || p.i), color: p.c, fontFace: p.ff || (p.f === 'h' ? t.hf : t.bf), breakLine: last && pi < o.paras.length - 1, align: al, paraSpaceAfter: p.gap, lineSpacingMultiple: o.lh };
            if (p.u) ro.underline = { style: 'sng' };
            runs.push({ text: r.t, options: ro });
          });
        });
        if (runs.length) {
          var to = Object.assign({ x: o.x, y: o.y, w: o.w, h: o.h, margin: o.pad ? o.pad * 72 : 0, valign: { t: 'top', m: 'middle', b: 'bottom' }[o.va], fit: 'none', wrap: true }, rot);
          if (o.fill) to.fill = { color: o.fill, transparency: Math.round((1 - (o.fa == null ? 1 : o.fa)) * 100) };
          sl.addText(runs, to);
        }
      }
    });
    cr.forEach(function (c) { notes.push('Rasm: ' + (c.title || '') + (c.artist ? ' — ' + c.artist : '') + (c.license ? ' (' + c.license + ')' : '') + (c.page ? ' ' + c.page : '')); });
    if (i === d.slides.length - 1 && (d.sources || []).length) notes.push('Manbalar:\n' + d.sources.map(function (x) { return '- ' + (x.title || '') + ' ' + x.url; }).join('\n'));
    notes = notes.filter(Boolean).join('\n\n'); if (notes) sl.addNotes(notes);
  });
  var buf = await pptx.write({ outputType: 'arraybuffer' });
  return new Blob([buf], { type: PPTX_MIME });
}
function fileName() { return (S.deck.title || 'taqdimot').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80) + '.pptx'; }
function saveBlob(blob) { var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = fileName(); a.rel = 'noopener'; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1500); }
var PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
function shareBlob(blob) {
  /* Muhim: bu funksiya bosishdan keyin await'siz, darhol chaqirilishi kerak (brauzer "foydalanuvchi bosdi" belgisini tez o'chiradi). */
  var file = new File([blob], fileName(), { type: PPTX_MIME });
  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: S.deck.title });
  return Promise.reject({ name: 'NoShare' });
}
function resetShareBtn() { var b = $('#sx-share'); if (b) { b.innerHTML = ic('share', 18) + '<span>' + T('Ulashish') + '</span>'; b.classList.remove('cta'); b.disabled = false; } }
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
    status('PowerPoint tayyorlab bo’lmadi: ' + ((e && e.message) || 'kutubxona yuklanmadi') + '. Internetni tekshirib, qayta urinib ko’ring.', true);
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
