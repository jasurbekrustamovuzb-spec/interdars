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

/* ---------- Uslublar (bitta rang tizimi, bitta urg'u rangi) ---------- */
var THEMES = {
  okean: { n: 'Okean', bg: 'F6F4EE', ink: '1F2A37', dk: '12304A', acc: '1B8A8C', acc2: 'D9822B', soft: 'E3EEEC', lt: 'BFE6E2', hf: 'Calibri', bf: 'Calibri', hc: "Calibri,'Segoe UI',Arial,sans-serif" },
  qum: { n: 'Qum', bg: 'FAF5EC', ink: '2B2623', dk: '3A2A22', acc: 'C2552D', acc2: '2F6F6A', soft: 'F1E3D0', lt: 'F6C9B3', hf: 'Georgia', bf: 'Calibri', hc: "Georgia,'Times New Roman',serif" },
  tun: { n: 'Tun', bg: '161B34', ink: 'EEF0FC', dk: '0D1126', acc: '8C7CFF', acc2: '3DD6B5', soft: '232A52', lt: 'C9C2FF', onacc: '0D1126', hf: 'Trebuchet MS', bf: 'Calibri', hc: "'Trebuchet MS',Calibri,Arial,sans-serif" },
  orman: { n: 'O’rmon', bg: 'F4F7F1', ink: '1E2B22', dk: '1F3D2E', acc: '2E8B57', acc2: 'C98A2B', soft: 'E1EEDF', lt: 'BFE5CC', hf: 'Georgia', bf: 'Calibri', hc: "Georgia,'Times New Roman',serif" }
};
function th(d) { return THEMES[(d || S.deck || {}).theme] || THEMES[S.theme] || THEMES.okean; }
function rgb(h) { return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(','); }
function tstyle(t) {
  return '--bg:#' + t.bg + ';--ink:#' + t.ink + ';--dk:#' + t.dk + ';--dkrgb:' + rgb(t.dk) + ';--acc:#' + t.acc + ';--acc2:#' + t.acc2 + ';--soft:#' + t.soft + ';--lt:#' + t.lt + ';--onacc:#' + (t.onacc || 'FFFFFF') + ";--hf:" + t.hc + ";--bf:Calibri,'Segoe UI',Arial,sans-serif";
}

/* ---------- Holat ---------- */
var S = { mounted: false, count: 8, theme: 'okean', aud: 'maktab', web: true, imgs: true, files: [], busy: false, ctl: null, deck: null, cur: 0, cool: 0, coolT: null, gid: 0, imgBusy: 0, wt: null, saveT: null, pickIdx: -1 };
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

/* ---------- Slayd geometriyasi (dyuym; ko'rinish va PPTX bir xil) ---------- */
var SW = 13.333, SH = 7.5;
function cq(pt) { return (pt * 0.1042).toFixed(2) + 'cqw'; }
function ab(x, y, w, h) { return 'left:' + (x * 7.5).toFixed(2) + 'cqw;top:' + (y * 7.5).toFixed(2) + 'cqw;width:' + (w * 7.5).toFixed(2) + 'cqw;height:' + (h * 7.5).toFixed(2) + 'cqw'; }
function ptTitle(n) { return n <= 40 ? 34 : n <= 60 ? 30 : 26; }
function ptCover(n, ph) { var a = ph ? [44, 38, 32] : [54, 46, 38]; return n <= 28 ? a[0] : n <= 50 ? a[1] : a[2]; }
function ptBul(arr, wide) { var n = arr.join('').length; return wide ? (n <= 260 ? 26 : n <= 380 ? 23 : n <= 500 ? 20 : 18) : (n <= 200 ? 22 : n <= 300 ? 20 : n <= 380 ? 18 : 16); }
function ptCard(arr) { var n = arr.join('').length; return n <= 120 ? 22 : n <= 200 ? 20 : n <= 280 ? 18 : 16; }
function effLayout(s) { var L = s.layout; if (L === 'image' && !(s.image && s.image.url)) L = 'concept'; return L; }

/* ---------- Slayd ko'rinishi (HTML) ---------- */
function tx(x, y, w, h, pt, css, html, va) {
  return '<div class="tx" style="' + ab(x, y, w, h) + ';font-size:' + cq(pt) + ';' + (va ? 'display:flex;flex-direction:column;justify-content:' + va + ';' : '') + (css || '') + '">' + html + '</div>';
}
function bl(x, y, w, h, pt, arr, color) {
  if (!arr.length) return '';
  return '<ul class="bl" style="' + ab(x, y, w, h) + ';font-size:' + cq(pt) + ';' + (color ? 'color:' + color : '') + '">' + arr.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
}
function slideHTML(s) {
  var L = effLayout(s), ph = s.image && s.image.url ? s.image.url : '', b = s.bullets || [], g = s.groups || [], st = s.steps || [], h = '', lead = s.lead || '', title = s.title || '';
  var H2 = function (x, y, w, hh, pt, css, va) { return tx(x, y, w, hh, pt, 'font-family:var(--hf);font-weight:700;line-height:1.12;' + (css || ''), esc(title), va); };
  if (L === 'cover') {
    if (ph) {
      h += '<img class="bg" src="' + esc(ph) + '" alt="" referrerpolicy="no-referrer"><i style="' + ab(0, 0, 7.9, SH) + ';background:rgba(var(--dkrgb),.92)"></i><i style="' + ab(7.9, 0, 2.6, SH) + ';background:rgba(var(--dkrgb),.45)"></i>';
      h += H2(.9, 1.9, 6.4, 2.8, ptCover(title.length, 1), 'color:#fff', 'flex-end') + tx(.9, 4.95, 6.2, 1.5, 20, 'color:#E8ECF2;line-height:1.25', esc(lead));
    } else {
      h += H2(.9, 1.9, 9.8, 2.8, ptCover(title.length, 0), 'color:#fff', 'flex-end') + tx(.9, 4.95, 8.6, 1.5, 20, 'color:#E8ECF2;line-height:1.25', esc(lead));
    }
  } else if (L === 'agenda') {
    h += H2(.9, .8, 8, .9, 36, 'color:var(--ink)');
    b.slice(0, 4).forEach(function (x, j) { var y = 2.2 + j * 1.05; h += '<i class="dot" style="' + ab(.95, y + .28, .2, .2) + '"></i>' + tx(1.45, y, 10.8, .8, 28, 'color:var(--ink)', esc(x), 'center'); });
  } else if (L === 'image') {
    h += '<img class="bg" src="' + esc(ph) + '" alt="" referrerpolicy="no-referrer"><i style="' + ab(0, 4.85, SW, 2.65) + ';background:rgba(var(--dkrgb),.92)"></i>';
    h += H2(.8, 5.05, 11.7, .9, 32, 'color:#fff') + tx(.8, 6.0, 11.7, 1.0, 18, 'color:#E8ECF2;line-height:1.25', esc(lead));
  } else if (L === 'comparison') {
    h += H2(.8, .6, 11.7, 1.0, ptTitle(title.length), 'color:var(--ink)') + tx(.8, 1.65, 11.7, .75, 20, 'font-weight:700;color:var(--ink)', esc(lead));
    g.slice(0, 2).forEach(function (c, j) { var x = j ? 6.88 : .8; h += '<i class="card" style="' + ab(x, 2.6, 5.65, 4.1) + '"></i>' + tx(x + .3, 2.85, 5.05, .6, 22, 'font-family:var(--hf);font-weight:700;color:var(--' + (j ? 'acc2' : 'acc') + ')', esc(c.title)) + bl(x + .3, 3.6, 5.05, 2.95, ptCard(c.bullets), c.bullets, 'var(--ink)'); });
  } else if (L === 'steps') {
    h += H2(.8, .6, 11.7, 1.0, ptTitle(title.length), 'color:var(--ink)') + tx(.8, 1.65, 11.7, .75, 20, 'font-weight:700;color:var(--ink)', esc(lead));
    var n = Math.min(4, st.length), w = (11.7 - .3 * (n - 1)) / n;
    st.slice(0, 4).forEach(function (q, j) { var x = .8 + j * (w + .3); h += '<i class="card" style="' + ab(x, 2.75, w, 3.9) + '"></i>' + tx(x + .25, 3.0, .55, .55, 16, 'background:var(--acc);color:var(--onacc);border-radius:50%;font-weight:800', String(j + 1), 'center').replace('<div class="tx"', '<div class="tx" data-c="1"') + tx(x + .25, 3.75, w - .5, .8, 22, 'font-family:var(--hf);font-weight:700;color:var(--ink)', esc(q.title)) + tx(x + .25, 4.6, w - .5, 1.9, 18, 'color:var(--ink);line-height:1.3', esc(q.text)); });
  } else if (L === 'takeaway') {
    h += H2(.8, .7, 11.7, .9, 32, 'color:#fff') + tx(.8, 1.9, 11.7, 1.9, 28, 'font-family:var(--hf);font-weight:700;color:var(--lt);line-height:1.2', esc(lead)) + bl(.9, 4.1, 11.5, 2.8, 20, b, '#fff');
  } else {
    var wide = !ph, W1 = wide ? 11.7 : 6.4, yb = lead ? 3.1 : 1.9;
    h += H2(.8, .6, 11.7, 1.0, ptTitle(title.length), 'color:var(--ink)') + tx(.8, 1.75, W1, 1.15, wide ? 26 : 22, 'font-weight:700;color:var(--acc);line-height:1.2', esc(lead)) + bl(.8, yb, W1, 6.9 - yb, ptBul(b, wide), b, 'var(--ink)');
    if (ph) h += '<div class="ph" style="' + ab(7.55, 1.75, 5.0, 4.95) + '"><img src="' + esc(ph) + '" alt="" referrerpolicy="no-referrer"></div>';
  }
  return '<div class="sl" data-l="' + L + '" style="' + tstyle(th()) + ';' + (L === 'cover' && !ph || L === 'takeaway' ? 'background:var(--dk)' : '') + '">' + h + '</div>';
}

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
'.sx-th i{display:block;aspect-ratio:16/10;border-radius:9px;position:relative;overflow:hidden}.sx-th u,.sx-th s{position:absolute;display:block;text-decoration:none}',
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
'.sx-thumb{flex:none;width:112px;aspect-ratio:16/10;border-radius:10px;border:2px solid var(--line);padding:6px 7px;text-align:left;font-size:10.5px;font-weight:800;line-height:1.2;overflow:hidden;position:relative;background-size:cover;background-position:center}.sx-thumb span{position:relative;z-index:1;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.sx-thumb.im:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.6),rgba(0,0,0,.1))}.sx-thumb.im{color:#fff;display:flex;align-items:flex-end}',
'.sx-thumb[aria-current=true]{border-color:var(--blue);box-shadow:0 3px 0 var(--blue)}',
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
'.sl{container-type:inline-size;position:relative;aspect-ratio:16/9;overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--bf);text-align:left}',
'.sl *{box-sizing:border-box}.sl .tx,.sl .bl,.sl i,.sl .ph,.sl .bg{position:absolute;margin:0}.sl .tx{overflow:hidden;overflow-wrap:normal;word-break:normal;hyphens:none}',
'.sl .bg{inset:0;width:100%;height:100%;object-fit:cover}.sl .ph{border-radius:1.4cqw;overflow:hidden;background:var(--soft)}.sl .ph img{width:100%;height:100%;object-fit:cover;display:block}',
'.sl .card{background:var(--soft);border-radius:1.2cqw}.sl .dot{background:var(--acc);border-radius:50%}',
'.sl .tx[data-c]{align-items:center;text-align:center}',
'.sl .bl{list-style:none;padding:0;overflow:hidden;line-height:1.2}.sl .bl li{position:relative;padding-left:1.1em;margin-bottom:.6em}.sl .bl li:before{content:"";position:absolute;left:0;top:.42em;width:.34em;height:.34em;border-radius:50%;background:var(--acc)}',
'@media(max-width:560px){.sx-src{grid-template-columns:1fr}}'
].join('\n');

function formHTML() {
  var th2 = Object.keys(THEMES).map(function (k) {
    var t = THEMES[k];
    return '<button type="button" class="sx-th" data-t="' + k + '" aria-pressed="' + (S.theme === k) + '"><i style="background:#' + t.bg + '"><u style="left:0;top:0;bottom:0;width:40%;background:#' + t.dk + '"></u><s style="left:50%;top:26%;width:34%;height:14%;border-radius:3px;background:#' + t.acc + '"></s><s style="left:50%;top:50%;width:26%;height:9%;border-radius:3px;background:#' + t.ink + ';opacity:.35"></s></i>' + T(t.n) + '</button>';
  }).join('');
  return '<div id="sx-form">' +
    '<section class="sx-hero"><label for="sx-topic">' + T('Taqdimot mavzusi') + '</label><div class="sx-topic">' + orb() + '<input id="sx-topic" maxlength="180" autocomplete="off" placeholder="' + T('Masalan: O’zbekistonning qadimiy shaharlari') + '"></div><div class="sx-ex" id="sx-ex">' + EX.map(function (x) { return '<button type="button">' + esc(T(x)) + '</button>'; }).join('') + '</div></section>' +
    '<section class="sx-card"><h3>' + T('Manba') + '</h3><div class="sx-src"><button type="button" class="sx-tile" id="sx-web" role="switch" aria-checked="true"><span class="em">🌐</span><b>' + T('Internetdan izlash') + '</b><small>' + T('Dolzarb ma’lumot va manbalarni tekshiradi') + '</small><i class="sx-sw"></i></button><button type="button" class="sx-tile" id="sx-attach"><span class="em">📎</span><b>' + T('Fayl biriktirish') + '</b><small>' + T('PDF, Word yoki PowerPoint asosida') + '</small></button></div><div class="ax-files" id="sx-files"></div><input id="sx-file" type="file" multiple hidden accept=".pdf,.doc,.docx,.ppt,.pptx"></section>' +
    '<section class="sx-card"><h3>' + T('Sozlamalar') + '</h3>' +
    '<div class="sx-row"><span class="lab">' + T('Slaydlar soni') + '</span><div class="sx-pills" id="sx-cnt">' + [6, 8, 10, 12].map(function (n) { return '<button type="button" class="pill" data-n="' + n + '" aria-pressed="' + (S.count === n) + '">' + n + '</button>'; }).join('') + '</div></div>' +
    '<div class="sx-row"><span class="lab">' + T('Kim uchun') + '</span><div class="sx-pills" id="sx-aud">' + [['maktab', '🎒 Maktab'], ['talaba', '🎓 Talabalar'], ['umumiy', '👥 Oddiy auditoriya']].map(function (a) { return '<button type="button" class="pill" data-a="' + a[0] + '" aria-pressed="' + (S.aud === a[0]) + '">' + T(a[1]) + '</button>'; }).join('') + '</div></div>' +
    '<div class="sx-row"><span class="lab">' + T('Uslub') + '</span><div class="sx-themes" id="sx-themes">' + th2 + '</div></div>' +
    '<div class="sx-row"><button type="button" class="sx-switch" id="sx-img" role="switch" aria-checked="true"><span class="em" style="font-size:24px">🖼️</span><span><b>' + T('Mavzuga mos rasmlar') + '</b><small>' + T('Slaydlarga internetdan rasm topib qo’yadi') + '</small></span><i class="sx-sw"></i></button></div>' +
    '<div class="sx-row"><details class="sx-more"><summary><span>+</span>' + T('Qo’shimcha istak') + '</summary><textarea class="inp" id="sx-req" maxlength="600" placeholder="' + T('Masalan: ko’proq sanalar va misollar keltiring') + '"></textarea></details></div></section>' +
    '<button type="button" class="cta axb sx-go" id="sx-go" disabled>' + orb() + '<span class="lb">' + T('Taqdimot yaratish') + '</span></button>' +
    '<div class="sx-draft" id="sx-draft"></div></div>' +
    '<div class="axw" id="sx-wait" hidden>' + orb('xl') + '<b id="sx-wm"></b><div class="axsteps" id="sx-wd"><i></i><i></i><i></i><i></i></div><button class="go alt" id="sx-cancel" type="button">' + T('Bekor qilish') + '</button></div>' +
    '<div id="sx-ed" hidden></div>';
}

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
  (function tick() { var left = Math.ceil((S.cool - Date.now()) / 1000), b = $('#sx-go .lb'); if (!b) return; if (left > 0) { b.textContent = T('Qayta urinish') + ' ' + left + ' ' + T('soniya'); $('#sx-go').disabled = true; S.coolT = setTimeout(tick, 1000); } else { b.textContent = T('Taqdimot yaratish'); upBtn(); } })();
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
  $('#sx-back').onclick = function () { (B.back || B.go || function () {})('yaratish'); };
  $('#sx-topic').addEventListener('input', upBtn);
  $('#sx-topic').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); generate(); } });
  $('#sx-ex').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; $('#sx-topic').value = b.textContent; upBtn(); $('#sx-topic').focus(); });
  $('#sx-web').onclick = function () { S.web = !S.web; this.setAttribute('aria-checked', String(S.web)); };
  $('#sx-img').onclick = function () { S.imgs = !S.imgs; this.setAttribute('aria-checked', String(S.imgs)); };
  $('#sx-attach').onclick = function () { $('#sx-file').click(); };
  $('#sx-file').addEventListener('change', function () { addFiles(this.files); this.value = ''; });
  $('#sx-files').addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (!b) return; S.files.splice(+b.dataset.rm, 1); renderFiles(); });
  $('#sx-cnt').addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (!b) return; S.count = +b.dataset.n; $$('#sx-cnt .pill').forEach(function (p) { p.setAttribute('aria-pressed', p === b); }); });
  $('#sx-aud').addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; S.aud = b.dataset.a; $$('#sx-aud .pill').forEach(function (p) { p.setAttribute('aria-pressed', p === b); }); });
  $('#sx-themes').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; S.theme = b.dataset.t; $$('#sx-themes .sx-th').forEach(function (p) { p.setAttribute('aria-pressed', p === b); }); });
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
  $('#sx-resume').onclick = function () { S.deck = d.deck; S.theme = S.deck.theme || S.theme; S.cur = 0; showEditor(); };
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
    var d = await api('/api/generate-slides', { topic: topic, text: text, request: $('#sx-req').value.trim(), count: S.count, aud: S.aud, web: S.web }, S.ctl && S.ctl.signal);
    if (!d.slides || d.slides.length < 3) throw Error('Taqdimot bo’sh qaytdi. Qayta urinib ko’ring.');
    S.deck = { id: 'd' + Date.now(), title: d.title || topic || 'Taqdimot', topic: topic, topicEn: d.topicEn || '', theme: S.theme, sources: d.sources || [], web: !!d.webSearchUsed, slides: d.slides.map(function (s) { s.image = null; return s; }) };
    S.cur = 0; S.gid++; wait(false); showEditor(); saveDraft();
    if (window.confetti) confetti(innerWidth / 2, innerHeight * .3, 30);
    if (S.web && !d.webSearchUsed) status('Internet qidiruvi ishlamadi — taqdimot umumiy bilim asosida tayyorlandi. Faktlarni tekshirib chiqing.');
    loadImages();
  } catch (e) {
    wait(false);
    if (e && e.name === 'AbortError') status('Bekor qilindi');
    else { status(e && e.message ? e.message : 'Aloqa xatosi. Internetni tekshirib, qayta urinib ko’ring.', true); if (e && e.retry > 0) setCool(e.retry); }
  } finally { S.busy = false; S.ctl = null; upBtn(); }
}

/* ---------- Rasmlar ---------- */
async function fetchImages(queries) {
  var d = await api('/api/slide-images', { queries: queries });
  return d.images || [];
}
async function loadImages() {
  var deck = S.deck, gid = S.gid; if (!S.imgs || !deck) return;
  var idx = []; deck.slides.forEach(function (s, i) { if (s.layout !== 'agenda' && s.layout !== 'takeaway' && (s.imageQuery || s.imageAlt)) idx.push(i); });
  if (idx.length > 7) { var pick = []; for (var k = 0; k < 7; k++) pick.push(idx[Math.round(k * (idx.length - 1) / 6)]); idx = pick; }
  var used = {}, q = idx.slice(), fails = 0, found = 0;
  S.imgBusy++; chip();
  async function work() {
    while (q.length) {
      var i = q.shift(), s = deck.slides[i];
      try {
        var qs = [s.imageQuery, s.imageAlt, i === 0 ? deck.topicEn : ''].filter(Boolean);
        var list = await fetchImages(qs);
        if (S.gid !== gid) return;
        s.cands = list;
        var c = list.filter(function (x) { return !used[x.url]; })[0];
        if (c) { s.image = c; used[c.url] = 1; found++; }
        else if (s.layout === 'image') s.layout = 'concept';
      } catch (e) { fails++; if (s.layout === 'image') s.layout = 'concept'; }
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
    var im = s.image && s.image.url, L = effLayout(s), dark = (L === 'cover' && !im) || L === 'takeaway';
    return '<button type="button" class="sx-thumb' + (im ? ' im' : '') + '" data-i="' + i + '" aria-current="' + (i === S.cur) + '" aria-label="' + esc(s.title) + '" style="' + (im ? 'background-image:url(&quot;' + esc(im) + '&quot;)' : 'background:#' + (dark ? t.dk : t.bg) + ';color:#' + (dark ? 'FFFFFF' : t.ink)) + '"><span>' + esc(s.title) + '</span></button>';
  }).join('');
  var cur = $('.sx-thumb[aria-current=true]', box); if (cur && cur.scrollIntoView) { try { box.scrollTo({ left: cur.offsetLeft - 40, behavior: 'smooth' }); } catch (e) {} }
}
function fld(label, inner) { return '<label class="sx-f"><span>' + T(label) + '</span>' + inner + '</label>'; }
function paintPanel() {
  var s = S.deck.slides[S.cur], L = s.layout, h = '', i = S.cur, n = S.deck.slides.length;
  h += fld(L === 'agenda' ? 'Sarlavha' : 'Slayd sarlavhasi', '<input class="inp" data-f="title" maxlength="150" value="' + esc(s.title) + '">');
  if (L !== 'agenda') h += fld(L === 'cover' ? 'Kirish jumlasi' : 'Qisqa izoh', '<input class="inp" data-f="lead" maxlength="260" value="' + esc(s.lead || '') + '">');
  if (L === 'agenda') h += fld('Reja bandlari (har qator — bitta band)', '<textarea class="inp" data-bl>' + esc((s.bullets || []).join('\n')) + '</textarea>');
  else if (L === 'comparison') h += '<div class="sx-2">' + [0, 1].map(function (j) { var g = (s.groups || [])[j] || { title: '', bullets: [] }; return '<div>' + fld('Tomon ' + (j + 1), '<input class="inp" data-g="' + j + '" data-k="title" value="' + esc(g.title) + '">') + '<textarea class="inp" data-g="' + j + '" data-k="bullets" aria-label="' + T('Bandlar') + '">' + esc((g.bullets || []).join('\n')) + '</textarea></div>'; }).join('') + '</div>';
  else if (L === 'steps') h += '<div class="sx-2">' + (s.steps || []).map(function (q, j) { return '<div>' + fld('Qadam ' + (j + 1), '<input class="inp" data-st="' + j + '" data-k="title" value="' + esc(q.title) + '">') + '<input class="inp" data-st="' + j + '" data-k="text" aria-label="' + T('Izoh') + '" value="' + esc(q.text) + '"></div>'; }).join('') + '</div>';
  else if (L !== 'cover') h += fld('Asosiy fikrlar (har qator — bitta band)', '<textarea class="inp" data-bl>' + esc((s.bullets || []).join('\n')) + '</textarea>') + (L === 'image' ? '<p class="sx-hint">' + T('Katta rasm slaydida faqat sarlavha va izoh ko’rinadi. Bandlar rasm bo’lmaganda ishlatiladi.') + '</p>' : '');
  if (L === 'concept' || L === 'image') h += '<div class="sx-row"><span class="lab" style="font-weight:800;font-size:13px;color:var(--muted)">' + T('Ko’rinish') + '</span><div class="sx-pills"><button type="button" class="pill" data-a="lay" data-l="concept" aria-pressed="' + (L === 'concept') + '">' + T('Matn + rasm') + '</button><button type="button" class="pill" data-a="lay" data-l="image" aria-pressed="' + (L === 'image') + '">' + T('Katta rasm') + '</button></div></div>';
  if (L !== 'agenda' && L !== 'takeaway') {
    var im = s.image && s.image.url;
    h += '<div class="sx-f"><span>' + T('Rasm') + '</span><div class="sx-img">' + (im ? '<img src="' + esc(im) + '" alt="" referrerpolicy="no-referrer">' : '<div class="sx-noimg">🖼️</div>') + '<div class="sx-acts"><button type="button" class="sx-mini" data-a="pick">' + T(im ? 'Almashtirish' : '+ Rasm qo’shish') + '</button>' + (im ? '<button type="button" class="sx-mini red" data-a="noimg">' + T('Olib tashlash') + '</button>' : '') + '</div>' + (im ? '<small>' + esc((s.image.title || '') + (s.image.license ? ' · ' + s.image.license : '')) + '</small>' : '') + '</div></div>';
  }
  h += fld('Ma’ruzachi uchun izoh (slaydda ko’rinmaydi)', '<textarea class="inp" data-f="notes" style="min-height:70px">' + esc(s.notes || '') + '</textarea>');
  h += '<div class="sx-acts"><button type="button" class="sx-mini" data-a="up"' + (i < 3 ? ' disabled' : '') + '>↑ ' + T('Oldinga') + '</button><button type="button" class="sx-mini" data-a="down"' + (i < 2 || i >= n - 1 ? ' disabled' : '') + '>↓ ' + T('Keyinga') + '</button><button type="button" class="sx-mini" data-a="add">+ ' + T('Slayd qo’shish') + '</button><button type="button" class="sx-mini red" data-a="del"' + (i === 0 || n <= 4 ? ' disabled' : '') + '>🗑 ' + T('O’chirish') + '</button></div>';
  $('#sx-panel').innerHTML = h;
}
function paintSrcs() {
  var src = S.deck.sources || [], box = $('#sx-srcs');
  box.innerHTML = src.length ? '<details class="sx-srcs"><summary>' + T('Manbalar') + ' (' + src.length + ')</summary>' + src.map(function (x) { return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.title || x.url) + '</a>'; }).join('') + '</details>' : '';
}
function touch() { S.dirty = true; saveDraft(); }
function bindEditor() {
  var ed = $('#sx-ed');
  ed.addEventListener('input', function (e) {
    var t = e.target, s = S.deck && S.deck.slides[S.cur]; if (!s) return;
    if (t.id === 'sx-title') { S.deck.title = t.value; touch(); return; }
    if (t.dataset.f) s[t.dataset.f] = t.value;
    else if (t.hasAttribute('data-bl')) s.bullets = t.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 6);
    else if (t.dataset.g != null && t.dataset.g !== '') { var g = (s.groups = s.groups || [])[+t.dataset.g] || (s.groups[+t.dataset.g] = { title: '', bullets: [] }); if (t.dataset.k === 'title') g.title = t.value; else g.bullets = t.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4); }
    else if (t.dataset.st != null && t.dataset.st !== '') { var q = s.steps[+t.dataset.st]; if (q) q[t.dataset.k] = t.value; }
    else return;
    paintStage(); paintThumbs(); touch();
  });
  ed.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a],[data-i],[data-t]'); if (!b || !S.deck) return;
    var d = S.deck, s = d.slides[S.cur], a = b.dataset.a;
    if (b.dataset.i != null && !a) { S.cur = +b.dataset.i; paintStage(); paintThumbs(); paintPanel(); return; }
    if (b.dataset.t && !a) { d.theme = b.dataset.t; $$('#sx-ed .sx-td').forEach(function (p) { p.setAttribute('aria-pressed', p === b); }); paintStage(); paintThumbs(); touch(); return; }
    if (a === 'prev' || a === 'next') { S.cur = Math.max(0, Math.min(d.slides.length - 1, S.cur + (a === 'next' ? 1 : -1))); paintStage(); paintThumbs(); paintPanel(); return; }
    if (a === 'lay') { s.layout = b.dataset.l; paintAll(); touch(); return; }
    if (a === 'noimg') { s.image = null; paintAll(); touch(); return; }
    if (a === 'pick') { openPick(S.cur); return; }
    if (a === 'up' || a === 'down') { var j = S.cur + (a === 'up' ? -1 : 1); if (j < 2 || j >= d.slides.length) return; var tmp = d.slides[j]; d.slides[j] = s; d.slides[S.cur] = tmp; S.cur = j; paintAll(); touch(); return; }
    if (a === 'add') { d.slides.splice(S.cur + 1, 0, { layout: 'concept', title: 'Yangi slayd', lead: '', bullets: [], groups: [], steps: [], notes: '', imageQuery: '', imageAlt: '', image: null, sources: [] }); S.cur++; paintAll(); touch(); return; }
    if (a === 'del') { if (S.cur === 0 || d.slides.length <= 4) return; d.slides.splice(S.cur, 1); S.cur = Math.min(S.cur, d.slides.length - 1); paintAll(); touch(); return; }
    if (a === 'new') { var go = function () { S.deck = null; S.gid++; try { localStorage.removeItem(DKEY); } catch (x) {} $('#sx-ed').hidden = true; $('#sx-ed').innerHTML = ''; $('#sx-form').hidden = false; status(''); drawDraft(); upBtn(); window.scrollTo(0, 0); }; if (B.ask) B.ask('Yangi taqdimot?', 'Joriy taqdimot o’chiriladi. PowerPoint faylini yuklab olganmisiz?', 'Davom etish', go); else go(); return; }
    if (a === 'dl') { exportDeck(false); return; }
    if (a === 'share') { exportDeck(true); return; }
  });
}

/* ---------- Rasm tanlash oynasi ---------- */
function openPick(i) {
  var s = S.deck.slides[i], deck = S.deck; S.pickIdx = i;
  var ov = document.createElement('div'); ov.className = 'sx-pick'; ov.id = 'sx-pick';
  ov.innerHTML = '<div class="sx-pk" role="dialog" aria-label="' + T('Rasm tanlash') + '"><div class="sx-pq"><input class="inp" id="sx-pqi" maxlength="100" placeholder="' + T('Inglizcha qidiring: masalan, Registan Samarkand') + '" value="' + esc(s.imageQuery || deck.topicEn || '') + '"><button class="go" id="sx-pqb" type="button">' + T('Qidirish') + '</button></div><p class="sx-hint">' + T('Rasmlar Wikimedia Commons’dan (bepul litsenziya). Inglizcha so’rov aniqroq natija beradi.') + '</p><div class="sx-pg" id="sx-pg"></div><button class="go alt" id="sx-pqc" type="button">' + T('Yopish') + '</button></div>';
  document.body.appendChild(ov);
  function grid(list) {
    var g = $('#sx-pg', ov); g.innerHTML = list.length ? list.map(function (x, k) { return '<button type="button" data-k="' + k + '" class="' + (s.image && s.image.url === x.url ? 'on' : '') + '" title="' + esc(x.title) + '"><img src="' + esc(x.url) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></button>'; }).join('') : '<p class="sx-hint">' + T('Rasm topilmadi. Boshqa so’z bilan qidiring.') + '</p>';
    ov._list = list;
  }
  grid(s.cands || []);
  async function search() {
    var q = $('#sx-pqi', ov).value.trim(); if (!q) return;
    $('#sx-pg', ov).innerHTML = '<p class="sx-hint">' + T('Qidirilmoqda…') + '</p>';
    try { var list = await fetchImages([q]); s.cands = list; grid(list); } catch (e) { $('#sx-pg', ov).innerHTML = '<p class="sx-hint">' + esc(e.message || 'Qidiruv ishlamadi') + '</p>'; }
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
  var r = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' }); if (!r.ok) throw Error('img');
  var blob = await r.blob(), bmp;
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
  var pptx = new C(), SHP = pptx.ShapeType || C.ShapeType || {}, RECT = SHP.rect || 'rect', ROUND = SHP.roundRect || 'roundRect', ELL = SHP.ellipse || 'ellipse';
  pptx.layout = 'LAYOUT_WIDE'; pptx.author = 'InterDars'; pptx.title = d.title; pptx.theme = { headFontFace: t.hf, bodyFontFace: t.bf, lang: 'uz-UZ' };
  var photos = await Promise.all(d.slides.map(function (s) {
    var L = effLayout(s); if (!(s.image && s.image.url)) return null;
    var box = L === 'cover' || L === 'image' ? [SW, SH] : L === 'concept' ? [5.0, 4.95] : null; if (!box) return null;
    return cropData(s.image.url, box[0], box[1]).catch(function () { return null; });
  }));
  function txt(sl, str, o) { if (!str) return; sl.addText(str, Object.assign({ margin: 0, valign: 'top', fit: 'shrink', fontFace: t.bf, color: t.ink, lineSpacingMultiple: 1.05 }, o)); }
  function bul(sl, arr, o) { if (!arr.length) return; sl.addText(arr.map(function (x) { return { text: x, options: { bullet: { indent: 18 }, breakLine: true } }; }), Object.assign({ margin: 0, valign: 'top', fit: 'shrink', fontFace: t.bf, color: t.ink, paraSpaceAfter: Math.round(o.fontSize * .6), lineSpacingMultiple: 1.05 }, o)); }
  function head(sl, str, o) { txt(sl, str, Object.assign({ fontFace: t.hf, bold: true, lineSpacingMultiple: 1.0 }, o)); }
  d.slides.forEach(function (s, i) {
    var sl = pptx.addSlide(), L = effLayout(s), ph = photos[i], b = s.bullets || [], g = s.groups || [], st = s.steps || [], title = s.title || '', lead = s.lead || '';
    var hasPh = !!ph, dark = (L === 'cover' && !hasPh) || L === 'takeaway';
    sl.background = { color: dark ? t.dk : t.bg };
    if (L === 'image' && !hasPh) L = 'concept';
    if (L === 'cover') {
      if (hasPh) {
        sl.addImage({ data: ph, x: 0, y: 0, w: SW, h: SH });
        sl.addShape(RECT, { x: 0, y: 0, w: 7.9, h: SH, line: { color: t.dk, transparency: 100 }, fill: { color: t.dk, transparency: 8 } });
        sl.addShape(RECT, { x: 7.9, y: 0, w: 2.6, h: SH, line: { color: t.dk, transparency: 100 }, fill: { color: t.dk, transparency: 55 } });
      }
      head(sl, title, { x: .9, y: 1.9, w: hasPh ? 6.4 : 9.8, h: 2.8, fontSize: ptCover(title.length, hasPh), color: 'FFFFFF', valign: 'bottom' });
      txt(sl, lead, { x: .9, y: 4.95, w: hasPh ? 6.2 : 8.6, h: 1.5, fontSize: 20, color: 'E8ECF2' });
    } else if (L === 'agenda') {
      head(sl, title || 'Reja', { x: .9, y: .8, w: 8, h: .9, fontSize: 36 });
      b.slice(0, 4).forEach(function (x, j) { var y = 2.2 + j * 1.05; sl.addShape(ELL, { x: .95, y: y + .28, w: .2, h: .2, line: { color: t.acc, transparency: 100 }, fill: { color: t.acc } }); txt(sl, x, { x: 1.45, y: y, w: 10.8, h: .8, fontSize: 28, valign: 'middle' }); });
    } else if (L === 'image') {
      sl.addImage({ data: ph, x: 0, y: 0, w: SW, h: SH });
      sl.addShape(RECT, { x: 0, y: 4.85, w: SW, h: 2.65, line: { color: t.dk, transparency: 100 }, fill: { color: t.dk, transparency: 8 } });
      head(sl, title, { x: .8, y: 5.05, w: 11.7, h: .9, fontSize: 32, color: 'FFFFFF' });
      txt(sl, lead, { x: .8, y: 6.0, w: 11.7, h: 1.0, fontSize: 18, color: 'E8ECF2' });
    } else if (L === 'comparison') {
      head(sl, title, { x: .8, y: .6, w: 11.7, h: 1.0, fontSize: ptTitle(title.length) });
      txt(sl, lead, { x: .8, y: 1.65, w: 11.7, h: .75, fontSize: 20, bold: true });
      g.slice(0, 2).forEach(function (c, j) { var x = j ? 6.88 : .8; sl.addShape(ROUND, { x: x, y: 2.6, w: 5.65, h: 4.1, rectRadius: .12, line: { color: t.soft, transparency: 100 }, fill: { color: t.soft } }); head(sl, c.title, { x: x + .3, y: 2.85, w: 5.05, h: .6, fontSize: 22, color: j ? t.acc2 : t.acc }); bul(sl, c.bullets, { x: x + .3, y: 3.6, w: 5.05, h: 2.95, fontSize: ptCard(c.bullets) }); });
    } else if (L === 'steps') {
      head(sl, title, { x: .8, y: .6, w: 11.7, h: 1.0, fontSize: ptTitle(title.length) });
      txt(sl, lead, { x: .8, y: 1.65, w: 11.7, h: .75, fontSize: 20, bold: true });
      var n = Math.min(4, st.length), w = (11.7 - .3 * (n - 1)) / n;
      st.slice(0, 4).forEach(function (q, j) { var x = .8 + j * (w + .3); sl.addShape(ROUND, { x: x, y: 2.75, w: w, h: 3.9, rectRadius: .12, line: { color: t.soft, transparency: 100 }, fill: { color: t.soft } }); sl.addShape(ELL, { x: x + .25, y: 3.0, w: .55, h: .55, line: { color: t.acc, transparency: 100 }, fill: { color: t.acc } }); txt(sl, String(j + 1), { x: x + .25, y: 3.0, w: .55, h: .55, fontSize: 16, bold: true, color: t.onacc || 'FFFFFF', align: 'center', valign: 'middle' }); head(sl, q.title, { x: x + .25, y: 3.75, w: w - .5, h: .8, fontSize: 22 }); txt(sl, q.text, { x: x + .25, y: 4.6, w: w - .5, h: 1.9, fontSize: 18 }); });
    } else if (L === 'takeaway') {
      head(sl, title, { x: .8, y: .7, w: 11.7, h: .9, fontSize: 32, color: 'FFFFFF' });
      head(sl, lead, { x: .8, y: 1.9, w: 11.7, h: 1.9, fontSize: 28, color: t.lt });
      bul(sl, b, { x: .9, y: 4.1, w: 11.5, h: 2.8, fontSize: 20, color: 'FFFFFF' });
    } else {
      var wide = !hasPh, W1 = wide ? 11.7 : 6.4, yb = lead ? 3.1 : 1.9;
      head(sl, title, { x: .8, y: .6, w: 11.7, h: 1.0, fontSize: ptTitle(title.length) });
      txt(sl, lead, { x: .8, y: 1.75, w: W1, h: 1.15, fontSize: wide ? 26 : 22, bold: true, color: t.acc });
      bul(sl, b, { x: .8, y: yb, w: W1, h: 6.9 - yb, fontSize: ptBul(b, wide) });
      if (hasPh) sl.addImage({ data: ph, x: 7.55, y: 1.75, w: 5.0, h: 4.95 });
    }
    var notes = [s.notes || ''];
    if (s.image && s.image.url && L !== 'agenda') notes.push('Rasm: ' + (s.image.title || '') + (s.image.artist ? ' — ' + s.image.artist : '') + (s.image.license ? ' (' + s.image.license + ')' : '') + (s.image.page ? ' ' + s.image.page : ''));
    if (i === d.slides.length - 1 && (d.sources || []).length) notes.push('Manbalar:\n' + d.sources.map(function (x) { return '- ' + (x.title || '') + ' ' + x.url; }).join('\n'));
    notes = notes.filter(Boolean).join('\n\n'); if (notes) sl.addNotes(notes);
  });
  return pptx.write({ outputType: 'blob' });
}
function fileName() { return (S.deck.title || 'taqdimot').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80) + '.pptx'; }
function saveBlob(blob) { var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1500); }
async function exportDeck(share) {
  var bt = $(share ? '#sx-share' : '#sx-dl'), old = bt.innerHTML; bt.disabled = true; bt.innerHTML = '<i class="axspin" style="display:inline-block;vertical-align:middle;width:16px;height:16px;border-width:2px"></i> ' + T('Tayyorlanmoqda…'); status('');
  try {
    var blob = await makePptx();
    if (share) {
      var file = new File([blob], fileName(), { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: S.deck.title }); }
      else { saveBlob(blob); status('Bu brauzer faylni bevosita ulashmaydi — taqdimot yuklab olindi. Uni kerakli ilovada ulashing.'); }
    } else { saveBlob(blob); status('Taqdimot yuklab olindi.'); }
  } catch (e) {
    if (e && e.name === 'AbortError') status('Ulashish bekor qilindi');
    else status('PowerPoint yaratib bo’lmadi: ' + ((e && e.message) || 'kutubxona yuklanmadi') + '. Internetni tekshirib, qayta urinib ko’ring.', true);
  } finally { bt.disabled = false; bt.innerHTML = old; }
}

/* ---------- Tashqi API ---------- */
window.SlidesApp = {
  open: function () { mount(); if (!S.deck && $('#sx-wait').hidden) { $('#sx-form').hidden = false; drawDraft(); upBtn(); } window.scrollTo(0, 0); }
};
})();
