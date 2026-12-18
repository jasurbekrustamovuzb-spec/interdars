/* InterDars — Krossvord: atamalarni topib, “Yashirin so’z”ni oching.
   app.html'da wheel.js dan keyin yuklanadi. Saqlash: window.IDApp.saveLesson / share (app.html'da).
   Ma’lumot: lesson.m='cross', lesson.cw={words:[{a:'HUJAYRA',q:'ta’rif'}], secret:'', lay:{p:[{i,r,c,d}],s:[[r,c]],h,w}}.
   Fayl hech qayerga yuklanmaydi — brauzerda o‘qiladi, faqat matn AI’ga yuboriladi (AI test bilan bir xil). */
(function(){
'use strict';
if(window.Crossword)return;
var R=null,S=null,PL=null,JSZ='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
var MINW=4,MAXW=20,LIMA=14;
function T(s){try{return typeof window.T==='function'?window.T(s):s}catch(e){return s}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function say(m){var L=window.LiveQuiz;if(L&&L.say)L.say(m)}
function App(){return window.IDApp||{}}
function clone(o){return JSON.parse(JSON.stringify(o))}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function who(){try{var u=JSON.parse(localStorage.getItem('idUser')||'null')||{};return String(u.name||'').trim().split(/\s+/)[0]}catch(e){return ''}}
function defTitle(){var n=who();return n?n+'ning krossvordi':'Krossvord'}

/* ===== harflar: O‘ va G‘ — bitta katak ===== */
function units(s){
  s=String(s==null?'':s).toUpperCase().replace(/[’‘ʼ`´']/g,'ʻ');
  var m=s.match(/[OG]ʻ|\p{L}/gu);return m||[]}
function normA(s){return units(s).join('')}
var MAXQ=360;
/* ta’rif uzun bo‘lsa — so‘z oxirida chiroyli qisqartiramiz (so‘zni o‘rtasidan kesmaymiz) */
function fitQ(q,n){q=String(q||'');n=n||MAXQ;if(q.length<=n)return q;var c=q.slice(0,n),i=Math.max(c.lastIndexOf('. '),c.lastIndexOf('? '),c.lastIndexOf(', '),c.lastIndexOf(' '));return (i>n*.6?c.slice(0,i):c).replace(/[\s,;:–-]+$/,'')+'…'}
function clean(s){return String(s==null?'':s).replace(/\s+/g,' ').trim()}
/* ta’rifda javob (yoki uning o‘zagi) bormi */
function stem(u){var n=u.length;return n<=4?u.join(''):u.slice(0,Math.max(4,n-2)).join('')}
function leaks(w){var u=units(w.a);if(u.length<3)return false;var st=stem(u).toLowerCase().replace(/ʻ/g,'');
  var q=String(w.q||'').toLowerCase().replace(/[’‘ʼ`´'ʻ]/g,'');return q.indexOf(st)>=0}
function maskLeak(q,a){var u=units(a);if(u.length<3)return q;var st=stem(u).toLowerCase().replace(/ʻ/g,'');
  return q.split(/(\s+)/).map(function(t){var k=t.toLowerCase().replace(/[’‘ʼ`´'ʻ]/g,'');return k&&k.indexOf(st)>=0?'____':t}).join('')}
function okWord(w){var u=units(w.a);return u.length>=3&&u.length<=LIMA&&clean(w.q).length>=3&&!/[\d\s]/.test(String(w.a))}
function sameWord(a,b){return normA(a)===normA(b)}

/* ===== to‘rni joylashtirish ===== */
function tryLayout(ws){
  /* ws: [{u:[...],i}] — uzunligi bo‘yicha tartiblangan; qaytaradi {p:[{i,r,c,d}],h,w} */
  var G={},P=[];
  function key(r,c){return r+','+c}
  function get(r,c){return G[key(r,c)]}
  function fits(u,r,c,d){
    var dr=d?1:0,dc=d?0:1,cross=0;
    if(get(r-dr,c-dc)||get(r+u.length*dr,c+u.length*dc))return -1;
    for(var k=0;k<u.length;k++){
      var rr=r+k*dr,cc=c+k*dc,x=get(rr,cc);
      if(x){if(x.ch!==u[k])return -1;if(x.d[d?1:0])return -1;cross++}
      else{
        if(d){if(get(rr,cc-1)||get(rr,cc+1))return -1}else{if(get(rr-1,cc)||get(rr+1,cc))return -1}
      }}
    return cross}
  function put(w,r,c,d){
    var dr=d?1:0,dc=d?0:1;
    for(var k=0;k<w.u.length;k++){var rr=r+k*dr,cc=c+k*dc,x=get(rr,cc);
      if(!x){x=G[key(rr,cc)]={ch:w.u[k],d:[0,0]}}x.d[d?1:0]=1}
    P.push({i:w.i,r:r,c:c,d:d})}
  var first=ws[0];put(first,0,0,0);
  var rest=ws.slice(1),left=[];
  rest.forEach(function(w){
    var best=null,bs=-1;
    Object.keys(G).forEach(function(k){
      var cell=G[k],p=k.split(','),r0=+p[0],c0=+p[1];
      for(var j=0;j<w.u.length;j++){if(w.u[j]!==cell.ch)continue;
        [0,1].forEach(function(d){
          if(cell.d[d?1:0])return;
          var r=d?r0-j:r0,c=d?c0:c0-j,n=fits(w.u,r,c,d);
          if(n<1)return;
          var sc=n*10+Math.random()*3;
          if(sc>bs){bs=sc;best={r:r,c:c,d:d}}})}});
    if(best)put(w,best.r,best.c,best.d);else left.push(w)});
  var mr=1e9,mc=1e9,xr=-1e9,xc=-1e9;
  Object.keys(G).forEach(function(k){var p=k.split(','),r=+p[0],c=+p[1];if(r<mr)mr=r;if(c<mc)mc=c;if(r>xr)xr=r;if(c>xc)xc=c});
  P.forEach(function(x){x.r-=mr;x.c-=mc});
  return{p:P,h:xr-mr+1,w:xc-mc+1,left:left.length}}
function layout(words){
  var all=words.map(function(w,i){return{u:units(w.a),i:i}}),best=null;
  for(var t=0;t<320;t++){
    var ws=shuffle(all.slice()).sort(function(a,b){return b.u.length-a.u.length+(Math.random()-.5)*2.4});
    var L=tryLayout(ws);
    var area=L.h*L.w,ratio=Math.max(L.h,L.w)/Math.min(L.h,L.w);
    L.score=(L.p.length*1000)+Math.min(380/L.w,350/(L.h*.85))*40-area*.15-ratio*2+Math.random();
    if(!best||L.score>best.score)best=L}
  delete best.score;best.p.sort(function(a,b){return a.i-b.i});return best}
/* yashirin so‘z: har harf uchun alohida katak */
function pickSecret(words,lay,secret){
  var su=units(secret);if(!su.length)return{s:[],bad:false};
  var cells={},list=[];
  lay.p.forEach(function(x){var u=units(words[x.i].a);for(var k=0;k<u.length;k++){var r=x.d?x.r+k:x.r,c=x.d?x.c:x.c+k,key=r+','+c;if(!cells[key]){cells[key]={r:r,c:c,ch:u[k],n:0};list.push(cells[key])}cells[key].n++}});
  var used={},out=[];
  for(var i=0;i<su.length;i++){
    var cand=shuffle(list.filter(function(c){return c.ch===su[i]&&!used[c.r+','+c.c]}));
    if(!cand.length)return{s:[],bad:true};
    cand.sort(function(a,b){return a.n-b.n});
    var pick=cand[0];used[pick.r+','+pick.c]=1;out.push([pick.r,pick.c])}
  return{s:out,bad:false}}
/* raqamlash (standart: har bir boshlanish katagi — bitta raqam) */
function build(words,lay){
  var grid={},n=0,num={},nm={};
  lay.p.forEach(function(x){var u=units(words[x.i].a);for(var k=0;k<u.length;k++){var r=x.d?x.r+k:x.r,c=x.d?x.c:x.c+k;grid[r+','+c]=u[k]}});
  /* har bir so‘z — alohida raqam (4 va 6 alohida); katak: h — gorizontal, v — vertikal */
  lay.p.slice().sort(function(a,b){return a.r-b.r||a.c-b.c||a.d-b.d}).forEach(function(x){
    var k=x.r+','+x.c,o=num[k]||(num[k]={});o[x.d?'v':'h']=++n;nm[x.i]=n});
  var clues=lay.p.map(function(x){return{i:x.i,n:nm[x.i],d:x.d,r:x.r,c:x.c,a:units(words[x.i].a),q:words[x.i].q}});
  clues.sort(function(a,b){return a.n-b.n});
  return{grid:grid,num:num,clues:clues}}
function numH(o){return o?(o.h?'<i class="nh">'+o.h+'</i>':'')+(o.v?'<i class="nv">'+o.v+'</i>':''):''}
/* so‘zlar atrofidagi bo‘sh qator/ustunlarni olib tashlaydi: to‘r aynan so‘zlar sig‘adigan o‘lchamda */
function tighten(L,ws){
  if(!L||!L.p||!L.p.length)return L;var r0=1e9,c0=1e9,r1=-1,c1=-1;
  L.p.forEach(function(x){var n=units(ws[x.i].a).length,er=x.d?x.r+n-1:x.r,ec=x.d?x.c:x.c+n-1;
    r0=Math.min(r0,x.r);c0=Math.min(c0,x.c);r1=Math.max(r1,er);c1=Math.max(c1,ec)});
  if(r0>0||c0>0){L.p.forEach(function(x){x.r-=r0;x.c-=c0});(L.s||[]).forEach(function(p){p[0]-=r0;p[1]-=c0})}
  L.h=r1-r0+1;L.w=c1-c0+1;return L}
function ensureLay(cw,force){
  var ws=cw.words||[];
  if(!force&&cw.lay&&cw.lay.p&&cw.lay.p.length===ws.length&&cw.lay.sig===sig(cw))return tighten(cw.lay,ws);
  var L=layout(ws),sc=pickSecret(ws,L,cw.secret||'');
  if(sc.bad&&cw.secret){for(var t=0;t<30&&sc.bad;t++){L=layout(ws);sc=pickSecret(ws,L,cw.secret)}}
  L.s=sc.s;L.sbad=!!sc.bad;L.sig=sig(cw);tighten(L,ws);cw.lay=L;return L}
function sig(cw){return (cw.words||[]).map(function(w){return normA(w.a)}).join('|')+'#'+normA(cw.secret||'')}

/* ===== Word (.docx) ===== */
var jszP=null;
function jszip(){if(window.JSZip)return Promise.resolve(window.JSZip);if(jszP)return jszP;
  return jszP=new Promise(function(ok,no){var s=document.createElement('script');s.src=JSZ;s.onload=function(){ok(window.JSZip)};s.onerror=function(){jszP=null;no(new Error('jszip'))};document.head.appendChild(s)})}
function x(s){return String(s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
function para(t,o){o=o||{};return '<w:p><w:pPr>'+(o.keep?'<w:keepNext/>':'')+(o.c?'<w:jc w:val="center"/>':'')+'<w:spacing w:before="'+(o.b||0)+'" w:after="'+(o.a==null?80:o.a)+'"/></w:pPr><w:r><w:rPr>'+(o.bold?'<w:b/>':'')+'<w:sz w:val="'+(o.sz||24)+'"/></w:rPr><w:t xml:space="preserve">'+x(t)+'</w:t></w:r></w:p>'}
function docxXml(title,cw,withKey){
  var lay=ensureLay(cw),B=build(cw.words,lay),body=[],gs={};
  (lay.s||[]).forEach(function(p){gs[p[0]+','+p[1]]=1});
  body.push(para(title,{bold:1,sz:34,c:1,a:160}));
  /* raqamlar katakdan TASHQARIDA: gorizontal — so‘z katagining chap tomonida, vertikal — yuqorisida */
  var lab={},oR=0,oC=0;
  B.clues.forEach(function(q){var rr=q.d?q.r-1:q.r,cc=q.d?q.c:q.c-1,k=rr+','+cc,o=lab[k]||(lab[k]={});o[q.d?'v':'h']=q.n;if(-rr>oR)oR=-rr;if(-cc>oC)oC=-cc});
  var H=lay.h+oR,W=lay.w+oC,sz=Math.max(400,Math.min(600,Math.floor(10000/W))),rows='';
  var bd=function(col,w){return ['top','left','bottom','right'].map(function(n){return '<w:'+n+' w:val="single" w:sz="'+w+'" w:space="0" w:color="'+col+'"/>'}).join('')};
  var lp=function(t,jc,fs,line){return '<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0"'+(line?' w:line="'+line+'" w:lineRule="exact"':'')+'/><w:jc w:val="'+jc+'"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="'+fs+'"/></w:rPr><w:t>'+t+'</w:t></w:r></w:p>'};
  for(var r=0;r<H;r++){var cells='';
    for(var c=0;c<W;c++){var gr=r-oR,gc=c-oC,k=gr+','+gc,ch=B.grid[k],lb=lab[k],tcb,va='center',ps;
      if(ch){
        tcb='<w:tcBorders>'+bd('000000',gs[k]?24:12)+'</w:tcBorders>';
        ps='<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>'+(withKey?'<w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t xml:space="preserve">'+x(ch)+'</w:t></w:r>':'')+'</w:p>'}
      else{
        tcb='<w:tcBorders>'+bd('FFFFFF',4)+'</w:tcBorders>';
        if(lb&&lb.h&&lb.v){ps=lp(lb.h,'right',17,200)+lp(lb.v,'center',17,200)}
        else if(lb&&lb.h){ps=lp(lb.h,'right',20)}
        else if(lb){va='bottom';ps=lp(lb.v,'center',20)}
        else ps='<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>'}
      cells+='<w:tc><w:tcPr><w:tcW w:w="'+sz+'" w:type="dxa"/>'+tcb+'<w:vAlign w:val="'+va+'"/></w:tcPr>'+ps+'</w:tc>'}
    rows+='<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="'+sz+'" w:hRule="exact"/></w:trPr>'+cells+'</w:tr>'}
  body.push('<w:tbl><w:tblPr><w:jc w:val="center"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="30" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="50" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+(new Array(W+1).join('<w:gridCol w:w="'+sz+'"/>'))+'</w:tblGrid>'+rows+'</w:tbl>');
  if(cw.secret&&lay.s&&lay.s.length)body.push(para('Juda qalin ramkali kataklardagi harflardan yashirin so’z ('+units(cw.secret).length+' harf) hosil bo’ladi.',{sz:22,b:160,a:60}));
  body.push(para('Savollar',{bold:1,sz:26,b:240,a:80,keep:1}));
  B.clues.forEach(function(q){body.push(para(q.n+'. '+q.q+' ('+q.a.length+' harf)',{sz:23,a:50}))});
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body.join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>'}
async function makeDocx(title,cw,withKey){
  var Z=await jszip(),z=new Z();
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml',docxXml(title,cw,withKey));
  return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
function saveBlob(b,name){var a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500)}
function fname(t){return (String(t||'krossvord').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60)||'krossvord')}

/* ===== uslublar ===== */
var CSS=`#cw{position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;font-family:inherit;color:#1B2340;background:#F4F6FC;overflow:hidden;color-scheme:light}#cw[hidden]{display:none}
html.cw-open body>*:not(#cw){visibility:hidden!important}
#cw button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;margin:0;text-transform:none;letter-spacing:0;min-width:0;min-height:0}#cw button:disabled{opacity:.45;cursor:default}
#cw :focus-visible{outline:3px solid #FFC53D;outline-offset:2px}
#cw .sv{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
#cw .ch{display:flex;align-items:center;gap:10px;padding:10px 16px;background:#fff;border-bottom:1px solid #E1E6F4;min-height:64px;box-sizing:border-box;flex:none}
#cw .ch b{flex:1;min-width:0;font-size:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cw .ic{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:rgba(127,140,180,.18);flex:none;padding:0}
#cw .wb{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 16px;border-radius:12px;font-weight:700;font-size:15px;white-space:nowrap;flex:none;box-sizing:border-box}
#cw .wb-p{background:#7A4DFF;color:#fff}#cw .wb-p:hover:not(:disabled){background:#6A3BF0}
#cw .wb-s{background:#EDE8FF;color:#5B34D6}#cw .wb-g{background:#fff;color:#69739A;border:1.5px solid #E1E6F4}
#cw .wb.sm{height:38px;padding:0 12px;font-size:14px;border-radius:10px}
#cw .cb{flex:1;min-height:0;overflow:auto;padding:16px max(14px,calc((100% - 820px)/2)) 40px;overscroll-behavior:contain;overflow-anchor:none}
#cw .tb{display:flex;gap:6px;padding:8px 12px;background:#fff;border-bottom:1px solid #E1E6F4;flex:none}
#cw .tb .wb{flex:1 1 0;padding:0 6px;gap:5px;font-size:13px;min-width:0}
#cw .ch .wb{height:40px}
#cw .cd{background:#fff;border:1.5px solid #E1E6F4;border-radius:20px;padding:16px;margin:0 0 14px;box-shadow:0 2px 10px rgba(60,70,130,.06)}
#cw .cd h3{margin:0 0 4px;font-size:17px;display:flex;align-items:center;gap:8px}
#cw .hint{color:#69739A;font-size:13px;line-height:1.4;margin:0}
#cw .bdg{background:#F0EBFF;color:#5B34D6;border-radius:999px;padding:3px 11px;font-weight:800;font-size:13px;margin-left:auto}
#cw .wi{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:11px 13px;border:1.5px solid #D5DBEE;border-radius:12px;background:#fff;color:#1B2340;margin:0}
#cw .wi:focus{outline:none;border-color:#7A4DFF;box-shadow:0 0 0 3px rgba(122,77,255,.15)}
#cw .wr{display:grid;grid-template-columns:34px minmax(0,1fr) 40px;gap:8px;align-items:start;padding:10px 0;border-top:1px solid #EEF1FA}
#cw .wr:first-of-type{border-top:0}
#cw .wn{width:30px;height:30px;border-radius:9px;background:#EDE8FF;color:#5B34D6;font-weight:800;display:grid;place-items:center;font-size:14px;margin-top:6px}
#cw .wf{display:grid;gap:6px;min-width:0}
#cw .wa{font-weight:800;letter-spacing:.06em;text-transform:uppercase}
#cw .wx{width:40px;height:40px;border-radius:10px;color:#D1324B;display:grid;place-items:center;background:#FFF1F3;margin-top:2px}
#cw .wl{font-size:12.5px;color:#C27800;font-weight:700;display:none}#cw .wr.bad .wl{display:block}#cw .wr.bad .wq{border-color:#F5B94A}
#cw .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center}
#cw .msg{margin:8px 2px 0;font-size:14px;line-height:1.35;color:#5B34D6}#cw .msg:empty{display:none}#cw .msg.err{color:#D1324B}
#cw .drop{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;padding:18px;border:2px dashed #C9B8FF;border-radius:16px;background:#FBFAFF;color:#5B34D6;font-weight:700;cursor:pointer;margin-top:10px}
#cw .drop.over{background:#EDE8FF}#cw .drop small{color:#69739A;font-weight:500}
#cw .af{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1.5px solid #E1E6F4;border-radius:12px;margin-top:8px;font-size:14px}
#cw .af.err{border-color:#F2A2B0;background:#FFF5F6}#cw .af>div{flex:1;min-width:0}#cw .af b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#cw .af small{color:#69739A}
#cw .af .fi{background:#EDE8FF;color:#5B34D6;font-weight:800;font-size:11px;border-radius:8px;padding:6px 7px}
#cw .af button{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;color:#8A93B2}
#cw .ns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#cw .ns button{min-width:46px;height:40px;padding:0 12px;border-radius:12px;border:1.5px solid #E1E6F4;font-weight:800;background:#fff;color:#69739A}
#cw .ns button[aria-pressed=true]{background:#7A4DFF;border-color:#7A4DFF;color:#fff}
#cw .cd-n{padding:10px}#cw .hint.sm{font-size:12px;margin-top:10px;opacity:.9}
#cw .ns .nl{align-self:center;font-weight:800;font-size:13px;color:#69739A;margin-right:2px}
#cw .ns button{min-width:42px;height:36px}
#cw .drop{padding:14px;margin-top:8px}
#cw .ghost{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:13px 16px;margin:0 0 14px;border:2px dashed #C9B8FF;border-radius:18px;background:#FBFAFF;color:#5B34D6}
#cw .ghost>span{font-size:24px}#cw .ghost b{display:block;font-size:15px}#cw .ghost small{color:#69739A;font-size:12.5px;font-weight:600}
#cw .ghost:hover{background:#F2EDFF}
#cw .pulse{animation:cwpulse2 .9s ease-in-out 3}@keyframes cwpulse2{50%{transform:scale(1.07);box-shadow:0 0 0 8px rgba(122,77,255,.25)}}
#cw .spin{width:16px;height:16px;border-radius:50%;border:2.5px solid rgba(122,77,255,.3);border-top-color:#7A4DFF;animation:cwsp .8s linear infinite;display:inline-block}
@keyframes cwsp{to{transform:rotate(360deg)}}
#cw .pv{overflow:auto;padding:8px 0 2px;text-align:center}
#cw .pg{display:inline-grid;gap:2px;background:#fff}
#cw .pc{position:relative;display:grid;place-items:center;font-weight:800;color:#2B2650;border-radius:4px}
#cw .pc.f{background:#EDE8FF;border:1.5px solid #B9A2FF}#cw .pc.g{background:#FFE9A8;border-color:#F0B429}
#cw .pc i{font-size:9px;top:0;left:2px}#cw .pc i.nv{right:2px}
#cw .bar{position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(255,255,255,.96);border-top:1px solid #E1E6F4;backdrop-filter:blur(8px)}
#cw .bar .wb{flex:1 1 auto;min-width:0;max-width:190px}
@media(max-width:520px){#cw .bar .wb{padding:0 8px;font-size:14px}}
`;

/* ===== muharrir ===== */
var AIX=['pdf','doc','docx','ppt','pptx'],CNTS=[6,8,10,12,15];
function $(s){return R&&R.querySelector(s)}
function $$(s){return R?[].slice.call(R.querySelectorAll(s)):[]}
var I={x:'<path d="M6 6l12 12M18 6L6 18"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',plus:'<path d="M12 5v14M5 12h14"/>',dl:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',play:'<path d="M7 4l13 8-13 8z"/>',save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'};
function ico(n){return '<svg class="sv" viewBox="0 0 24 24" aria-hidden="true">'+I[n]+'</svg>'}
function open(){
  if(!document.getElementById('cw-css')){var s=document.createElement('style');s.id='cw-css';s.textContent=CSS+CSS2;document.head.appendChild(s)}
  if(!R){R=document.createElement('div');R.id='cw';R.setAttribute('role','dialog');R.setAttribute('aria-label','Krossvord');
    R.addEventListener('click',onClick);R.addEventListener('input',onInput);R.addEventListener('change',onChange);
    var dz=null;R.addEventListener('dragover',function(e){if(e.target.closest&&e.target.closest('.drop')){e.preventDefault();e.target.closest('.drop').classList.add('over')}});
    R.addEventListener('dragleave',function(e){var d=e.target.closest&&e.target.closest('.drop');if(d)d.classList.remove('over')});
    R.addEventListener('drop',function(e){var d=e.target.closest&&e.target.closest('.drop');if(d){e.preventDefault();d.classList.remove('over');aiAdd(e.dataTransfer&&e.dataTransfer.files)}});
    document.body.appendChild(R)}
  R.hidden=false;document.documentElement.style.overflow='hidden';document.documentElement.classList.add('cw-open')}
function close(){
  if(PL&&PL.stop)PL.stop();PL=null;AN=null;
  if(R){R.hidden=true;R.innerHTML=''}S=null;document.documentElement.style.overflow='';document.documentElement.classList.remove('cw-open')}
function startEdit(l,isNew){
  open();var c=l.cw||{};
  S={v:'edit',l:l,isNew:isNew,title:l.title||(isNew?defTitle():''),words:clone(c.words||[]),secret:c.secret||'',lay:c.lay?clone(c.lay):null,chg:0,msg:'',
    manual:false,secOpen:!!(c.secret),ai:{files:[],count:10,busy:false,cool:0,msg:'',err:false}};
  paintEdit()}
function wrow(w,i){
  return '<div class="wr'+(leaks(w)?' bad':'')+'" data-r="'+i+'"><span class="wn">'+(i+1)+'</span><div class="wf"><input class="wi wa" data-i="'+i+'" data-f="a" value="'+esc(w.a)+'" placeholder="Atama" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Atama"><input class="wi wq" data-i="'+i+'" data-f="q" value="'+esc(w.q)+'" placeholder="Ta’rif" maxlength="360" autocomplete="off" aria-label="Ta’rif"><span class="wl">⚠️ Ta’rifda javob bor</span></div><button class="wx" data-a="rmw" data-i="'+i+'" aria-label="O’chirish">'+ico('trash')+'</button></div>'}
function paintEdit(){
  if(!S||S.v!=='edit')return;var A=S.ai,hasW=S.words.length>0||S.manual;
  var h='<div class="ch"><button class="ic" data-a="x" aria-label="Yopish">'+ico('x')+'</button><b>🧩 '+T('Krossvord')+'</b><button class="wb wb-p sm" data-a="save">'+ico('save')+' Saqlash</button></div><div class="tb"><button class="wb wb-s sm" data-a="play">'+ico('play')+' O’ynash</button><button class="wb wb-s sm" data-a="doc">'+ico('dl')+' Word</button><button class="wb wb-s sm" data-a="key">'+ico('dl')+' Javoblar</button><button class="wb wb-s sm" data-a="share">'+ico('share')+' Ulashish</button></div><div class="cb" id="cw-b">';
  h+='<div class="cd cd-n"><input class="wi" id="cw-t" value="'+esc(S.title)+'" maxlength="80" placeholder="Krossvord nomi" aria-label="Nomi"></div>';
  var aiShut=hasW&&!S.aiOpen&&!A.busy&&!A.files.length;
  if(aiShut)h+='<button class="ghost" data-a="aiopen" aria-expanded="false"><span>✨</span><div><b>AI bilan tuzish</b><small>Fayl yuklang — AI atama va ta’riflarni o’zi yozadi</small></div><i aria-hidden="true" style="margin-left:auto;font-style:normal;opacity:.6">▾</i></button>';
  else{h+='<div class="cd"><h3>✨ AI bilan tuzish'+(hasW&&!A.busy&&!A.files.length?'<button class="wb wb-s sm" data-a="aiclose" aria-expanded="true" aria-label="Yig’ish" style="margin-left:auto">▴</button>':'')+'</h3>'
   +'<label class="drop" id="cw-drop" for="cw-file"><b>📄 Fayl yuklang</b><small>PDF · Word · PowerPoint · 3 MB gacha</small></label><input type="file" id="cw-file" hidden multiple accept=".pdf,.doc,.docx,.ppt,.pptx"><div id="cw-fl"></div>'
   +'<div class="ns" id="cw-ns" role="group" aria-label="So’zlar soni"><span class="nl">So’zlar:</span>'+CNTS.map(function(n){return '<button data-a="cnt" data-n="'+n+'" aria-pressed="'+(A.count===n)+'">'+n+'</button>'}).join('')+'</div>'
   +'<div class="row"><button class="wb wb-p" data-a="agen" id="cw-go">✨ Tuzish</button></div><p class="msg" id="cw-am"></p>'
   +'<p class="hint sm">🔒 Fayl saqlanmaydi: u qurilmangizda o’qiladi, faqat matni Google AI’ga yuboriladi. Bepul rejimda Google bu matndan xizmatni yaxshilash uchun foydalanishi mumkin.</p></div>'}
  if(hasW){
    h+='<div class="cd"><h3>Atamalar <span class="bdg" id="cw-n"></span></h3><div id="cw-w">'+S.words.map(wrow).join('')+'</div>'
     +'<div class="row"><button class="wb wb-s sm" data-a="addw">'+ico('plus')+' So’z qo’shish</button></div><p class="msg" id="cw-m"></p></div>'}
  else h+='<button class="ghost" data-a="manual"><span>✍️</span><div><b>Qo’lda kiritish</b><small>O’zingiz atama va ta’rif yozasiz</small></div></button><p class="msg" id="cw-m"></p>';
  if(S.secOpen)h+='<div class="cd"><h3>🔑 Yashirin so’z</h3><input class="wi wa" id="cw-s" value="'+esc(S.secret)+'" maxlength="16" placeholder="Masalan: FOTOSINTEZ" autocomplete="off" spellcheck="false" aria-label="Yashirin so’z"><p class="hint sm">Mavzuning asosiy atamasi. Harflari to’rdagi sariq kataklarga joylashadi, so’zlar topilgan sari u ochiladi.</p><p class="msg" id="cw-sm"></p></div>';
  else h+='<button class="ghost" data-a="secopen"><span>🔑</span><div><b>Yashirin so’z qo’shish</b><small>Ixtiyoriy · harflari sariq kataklarda yashirinadi</small></div></button>';
  h+='<div class="cd" id="cw-pc" hidden><h3>Ko’rinish <button class="wb wb-s sm" data-a="shuf" style="margin-left:auto">🔄 Boshqacha</button></h3><div class="pv" id="cw-pv"></div><p class="msg" id="cw-pm"></p></div>';
  h+='</div>';
  var old=$('#cw-b'),st=old?old.scrollTop:0;
  R.className='';R.innerHTML=h;var nb=$('#cw-b');if(nb&&st)nb.scrollTop=st;paintFiles();paintCnt();paintPrev();upAi()}
function valid(){return S.words.filter(okWord)}
function paintCnt(){var b=$('#cw-n');if(b)b.textContent=valid().length+' / '+MAXW}
function paintPrev(){
  var pv=$('#cw-pv'),pm=$('#cw-pm'),pc=$('#cw-pc');if(!pv)return;
  var ws=valid();
  if(pc)pc.hidden=ws.length<2;
  if(ws.length<2){pv.innerHTML='';pm.textContent='';return}
  var cw={words:ws,secret:S.secret};
  if(!S.lay||S.lay.sig!==sig(cw)||S.lay.p.length!==ws.length){S.lay=null;try{S.lay=ensureLay(cw)}catch(e){console.error(e)}}
  var L=S.lay;if(!L){pv.innerHTML='';return}
  var B=build(ws,L),sz=Math.max(18,Math.min(32,Math.floor(560/Math.max(L.w,1)))),gs={};
  (L.s||[]).forEach(function(p){gs[p[0]+','+p[1]]=1});
  var cells='';for(var r=0;r<L.h;r++)for(var c=0;c<L.w;c++){var k=r+','+c;
    cells+=B.grid[k]?'<div class="pc f'+(gs[k]?' g':'')+'" style="width:'+sz+'px;height:'+sz+'px;font-size:'+Math.round(sz*.55)+'px">'+numH(B.num[k])+esc(B.grid[k])+'</div>':'<div style="width:'+sz+'px;height:'+sz+'px"></div>'}
  pv.innerHTML='<div class="pg" style="grid-template-columns:repeat('+L.w+','+sz+'px)">'+cells+'</div>';
  var m=[];if(L.p.length<ws.length)m.push('Ayrim so’zlar to’rga kesishmadi — “Boshqacha joylashtir”ni bosing yoki umumiy harfli so’z qo’shing.');
  if(S.secret&&L.sbad)m.push('Yashirin so’z harflari to’rda yetarli emas — boshqa so’z tanlang yoki atamalar qo’shing.');
  pm.textContent=m.join(' ');pm.className='msg'+(m.length?' err':'')}
var pvT=0;function later(){clearTimeout(pvT);pvT=setTimeout(function(){if(S&&S.v==='edit'){paintPrev();paintCnt()}},350)}
function onInput(e){
  var t=e.target;if(!S||S.v!=='edit')return;
  if(t.id==='cw-t'){S.title=t.value;S.chg=1;return}
  if(t.id==='cw-s'){S.secret=t.value;S.lay=null;S.chg=1;later();return}
  if(t.dataset&&t.dataset.f){var w=S.words[+t.dataset.i];if(!w)return;w[t.dataset.f]=t.value;S.chg=1;
    if(t.dataset.f==='a')S.lay=null;
    var row=t.closest('.wr');if(row)row.classList.toggle('bad',leaks(w));later()}}
function onChange(e){var t=e.target;if(t.id==='cw-file'){aiAdd(t.files);t.value=''}}
function msg(id,t,err){var m=$(id);if(m){m.textContent=t||'';m.className='msg'+(err?' err':'')}}
function dedupe(){var seen={};S.words=S.words.filter(function(w){var k=normA(w.a);if(!k)return true;if(seen[k])return false;seen[k]=1;return true})}
function save(go){
  var ws=valid();
  if(ws.length<MINW){
    if(!S.words.length&&aiOk().length){aiNote('Fayl tayyor. Avval «Tuzish» tugmasini bosing — AI so’zlarni tuzib beradi.',0);var g=$('#cw-go');if(g){g.scrollIntoView({block:'center',behavior:'smooth'});g.classList.add('pulse');setTimeout(function(){g.classList.remove('pulse')},2500)}return false}
    msg('#cw-m','Kamida '+MINW+' ta to’liq so’z (atama + ta’rif) kerak.',1);var f=$('#cw-w input');if(f)f.focus();return false}
  var seen={};for(var i=0;i<ws.length;i++){var k=normA(ws[i].a);if(seen[k]){msg('#cw-m','“'+ws[i].a+'” takrorlangan — bittasini o’chiring.',1);return false}seen[k]=1}
  var bad=ws.filter(leaks);if(bad.length){msg('#cw-m','“'+bad[0].a+'” ta’rifida javob so’zi bor — o’zgartiring.',1);return false}
  var a=App();if(!a.saveLesson){say('Saqlab bo’lmadi: app.html eski. app.html va crossword.js ni birga joylang');return false}
  var cw={words:ws.map(function(w){return{a:normA(w.a),q:clean(w.q)}}).slice(0,MAXW),secret:normA(S.secret)};
  S.words=cw.words.map(function(w){return{a:w.a,q:w.q}});S.secret=cw.secret;
  if(!S.lay||S.lay.sig!==sig(cw))S.lay=null;
  cw.lay=S.lay&&S.lay.sig===sig(cw)?S.lay:ensureLay(cw);S.lay=cw.lay;
  S.l.m='cross';S.l.title=clean(S.title).slice(0,80)||defTitle();S.l.cw=cw;
  try{a.saveLesson(S.l,S.isNew)}catch(e){console.error(e);if(S.isNew&&!S.l.id){say('Saqlab bo’lmadi');return false}}
  S.isNew=false;S.chg=0;say('Saqlandi');if(go)close();return true}
function cwOf(){var ws=valid(),c={words:ws.map(function(w){return{a:normA(w.a),q:clean(w.q)}}),secret:normA(S.secret)};c.lay=S.lay&&S.lay.sig===sig(c)?S.lay:null;ensureLay(c);S.lay=c.lay;return c}
async function download(withKey){
  var ws=valid();if(ws.length<2){msg('#cw-m','Avval kamida 2 ta so’z yozing.',1);return}
  try{var c=cwOf(),t=clean(S.title)||defTitle(),b=await makeDocx(t,c,withKey);saveBlob(b,fname(t)+(withKey?' (javoblar)':'')+'.docx');say('Word fayl yuklab olindi')}
  catch(e){console.error(e);say('Yuklab bo’lmadi — internetni tekshiring')}}

/* ===== AI ===== */
function aiOk(){return S.ai.files.filter(function(f){return f.st==='ok'})}
function fsz(n){return n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}
function aiErr(c){return({big:'Fayl 3 MB dan katta',type:'Bu format qo’llanmaydi',enc:'Fayl parol bilan himoyalangan',long:'PDF 160 sahifadan oshmasligi kerak',read:'Faylni o’qib bo’lmadi',empty:'Matn topilmadi — skan qilingan bo’lishi mumkin'})[c]||'Faylni o’qib bo’lmadi'}
function paintFiles(){var el=$('#cw-fl');if(!el)return;
  el.innerHTML=S.ai.files.map(function(f,i){var t=f.ext==='pdf'?'PDF':f.ext.indexOf('ppt')===0?'PPT':'DOC',sub=f.st==='read'?'O’qilmoqda…':f.st==='ok'?f.chars.toLocaleString()+' belgi · '+fsz(f.size):f.msg;
    return '<div class="af'+(f.st==='err'?' err':'')+'"><span class="fi">'+t+'</span><div><b>'+esc(f.name)+'</b><small>'+esc(sub)+'</small></div>'+(f.st==='read'?'<i class="spin"></i>':f.st==='ok'?'<span style="color:#14A36F;font-weight:800">✓</span>':'')+'<button data-a="armf" data-i="'+i+'" aria-label="O’chirish">'+ico('x')+'</button></div>'}).join('');upAi()}
function upAi(){var b=$('#cw-go');if(!b)return;var A=S.ai,rd=A.files.some(function(f){return f.st==='read'});b.disabled=A.busy||rd||!aiOk().length;b.innerHTML=A.busy?'<i class="spin" style="border-color:rgba(255,255,255,.4);border-top-color:#fff"></i> Yozilmoqda…':'✨ Krossvord so’zlarini tuzish'}
function aiNote(t,err){msg('#cw-am',t,err)}
async function aiAdd(list){
  var api=window.aiTestApi,A=S.ai,st=S;list=[].slice.call(list||[]);if(!list.length)return;aiNote('');
  if(!api||!api.read){aiNote('AI bo’limi yuklanmadi — sahifani yangilang.',1);return}
  for(var i=0;i<list.length;i++){var file=list[i];
    if(A.files.length>=3){aiNote('Ko’pi bilan 3 ta fayl',1);break}
    var e=(file.name.split('.').pop()||'').toLowerCase(),it={name:file.name,size:file.size,ext:e,st:'read',text:'',chars:0,msg:''};
    A.files.push(it);paintFiles();
    if(AIX.indexOf(e)<0){it.st='err';it.msg=aiErr('type');continue}
    if(file.size>3*1024*1024){it.st='err';it.msg=aiErr('big');continue}
    try{var r=await api.read(file);
      if(r.err){it.st='err';it.msg=aiErr(r.err)}
      else if((r.text||'').length<100){it.st='err';it.msg=aiErr('empty')}
      else{it.st='ok';it.text=r.text;it.chars=r.text.length}}
    catch(x){it.st='err';it.msg=aiErr('read')}
    if(S!==st)return;paintFiles()}
  if(S===st)paintFiles()}
/* AI uchun ko‘rsatma (prompt): savol-javob shaklida so‘raymiz, so‘ng mijozda krossvordga aylantiramiz */
function aiHint(n){return 'Krossvord uchun tuz: '+n+' ta savol-javob. Javob — mavzuning ASOSIY atamasi yoki nomi: BITTA QISQA so’z, 4–8 harf (eng ko’pi 10), probelsiz, raqamsiz. Uzun, murakkab so’zlar va iboralarni OLMA. Savol — shu atamaning qisqa, aniq ta’rifi (80 belgigacha), materialdan olingan. Ta’rifda javob so’zi yoki uning o’zagi qatnashmasin. Mayda tafsilot, sana, raqam, ro’yxat tartibi, umumiy so’zlarni OLMA. Javoblar takrorlanmasin; o’quvchi mavzuni eslab qolishi va bilimini sinashi uchun eng muhim atamalarni tanla.'}

function convertAI(qs,have,api){
  var add=[];
  qs.map(api.normQ).forEach(function(q){
    var raw=clean(q.ans||''),a=normA(raw.split(/[\s,;(]/)[0]),u=units(a);
    if(!q.q||u.length<3||u.length>10||/\d/.test(raw)||have[a]||/\s/.test(raw.replace(/\s*\(.*\)\s*$/,'')))return;
    have[a]=1;add.push({a:a,q:fitQ(maskLeak(clean(q.q).replace(/^\d+[.)]\s*/,''),a))})});
  var short=add.filter(function(w){return units(w.a).length<=8}),long=add.filter(function(w){return units(w.a).length>8});
  return short.concat(long)}
async function aiGen(){
  var A=S.ai,st=S,api=window.aiTestApi;if(A.busy)return;
  var fs=aiOk();if(!fs.length){aiNote('Avval fayl tanlang.',1);return}
  if(!api||!api.authH){aiNote('AI bo’limi yuklanmadi — sahifani yangilang.',1);return}
  if(Date.now()<A.cool){aiNote('Biroz kuting va qayta urinib ko’ring.',1);return}
  var want=A.count,ask=Math.min(20,want+6),text=fs.map(function(f){return f.text}).join('\n\n').replace(/\s+/g,' ').trim(),max=api.MAXC||120000,cut=text.length>max;if(cut)text=text.slice(0,max);
  A.busy=true;upAi();aiNote('Krossvord so’zlari tanlanmoqda… 10–30 soniya kuting.');
  try{
    var res=await fetch('/api/generate-test',{method:'POST',headers:await api.authH(),body:JSON.stringify({text:text,topic:clean(S.title),kind:'text',count:ask,counts:{mcq:0,tf:0,text:ask},level:'o’rtacha',request:aiHint(ask)})});
    var data={};try{data=await res.json()}catch(e){}
    if(!res.ok){var er=Error(data.error||'AI xatolik berdi.');er.retry=Number(data.retryAfter)||0;er.raw=1;throw er}
    if(S!==st)return;
    var have={};S.words.forEach(function(w){var k=normA(w.a);if(k)have[k]=1});
    var add=convertAI(data.questions||[],have,api);
    add=add.slice(0,want);
    if(!add.length){aiNote('Mos so’z topilmadi — boshqa fayl yoki mavzu bilan urinib ko’ring.',1);return}
    S.manual=true;S.words=S.words.filter(function(w){return clean(w.a)||clean(w.q)});
    S.words=S.words.concat(add).slice(0,MAXW);S.lay=null;S.chg=1;
    var fl=S.ai.files,cnt=S.ai.count;paintEdit();S.ai.files=fl;S.ai.count=cnt;paintFiles();
    aiNote(add.length+' ta so’z qo’shildi. Ta’riflarni o’qib chiqing, kerak bo’lsa tahrirlang.'+(cut?' Matn qisqartirildi.':'')+(typeof data.remainingToday==='number'?' Bugun yana '+data.remainingToday+' ta urinish bor.':''));
    var b=$('#cw-w');if(b)b.scrollIntoView({block:'start',behavior:'smooth'});
    if(window.confetti)try{confetti(innerWidth/2,innerHeight*.3,30)}catch(e){}}
  catch(e){if(S!==st)return;if(e&&e.retry>0)A.cool=Date.now()+Math.min(e.retry,120)*1000;
    aiNote(e&&e.name==='TypeError'?'Aloqa xatosi. Internetni tekshirib, qayta urinib ko’ring.':(e&&e.message)||'Aloqa xatosi.',1)}
  finally{if(S===st){A.busy=false;upAi()}}}

/* ===== o‘ynash (yakka) ===== */
var CSS2=`#cw.dark{background:#14123A;color:#fff;color-scheme:dark}
#cw .pl{display:flex;flex-direction:column;height:100%;min-height:0}
#cw .pl-h{display:flex;align-items:center;gap:8px;padding:8px 12px;flex:none;background:rgba(255,255,255,.06);border-bottom:1px solid rgba(255,255,255,.1)}
#cw .pl-h .ic{width:40px;height:40px;background:rgba(255,255,255,.12);color:#fff}
#cw .pl-t{flex:1;min-width:0;font-weight:800;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cw .pl-st{display:flex;gap:6px;flex:none}
#cw .c.pq{box-shadow:inset 0 0 0 2px var(--pe)}#cw .c.pe:not(.k){box-shadow:inset 0 0 0 3px var(--pe),0 0 10px var(--pe)}#cw .c .pt{position:absolute;top:-9px;left:50%;transform:translateX(-50%);z-index:6;font:800 9px/1.3 Nunito,system-ui,sans-serif;background:var(--pe);color:#111;padding:0 5px;border-radius:6px;white-space:nowrap;pointer-events:none;text-decoration:none}
#cw .pl-lb{background:rgba(255,197,61,.2);color:#FFD76A;border-radius:999px;padding:5px 10px;font-weight:800;font-size:13px;white-space:nowrap;border:0;cursor:pointer}
#cw .pl-st span{background:rgba(255,255,255,.12);border-radius:999px;padding:5px 10px;font-weight:800;font-size:13px;white-space:nowrap}
#cw .pl-sec{display:flex;align-items:center;gap:6px;justify-content:center;padding:8px 10px;flex:none;flex-wrap:wrap}
#cw .sl{width:32px;height:38px;border-radius:9px;display:grid;place-items:center;font-weight:900;font-size:18px;background:rgba(255,255,255,.1);border:2px dashed rgba(255,197,61,.55);color:#FFC53D}
#cw .sl.on{background:linear-gradient(160deg,#FFD866,#FFB020);color:#3A2500;border:2px solid #FFE08A;animation:cwpop .5s cubic-bezier(.3,1.6,.5,1)}
#cw .sk{height:38px;padding:0 12px;border-radius:10px;background:rgba(255,197,61,.18);color:#FFC53D;font-weight:800;font-size:14px;margin-left:6px}
#cw .pl-tabs{display:flex;gap:6px;padding:4px 12px;flex:none}
#cw .pl-tabs button{flex:1;height:36px;border-radius:12px;font-weight:800;font-size:15px;background:rgba(255,255,255,.1);color:rgba(255,255,255,.8)}
#cw .pl-tabs button[aria-pressed=true]{background:#7A4DFF;color:#fff}
#cw .pl-tabs .zm{flex:none;width:52px;font-size:19px}#cw .pl.tq .zm{visibility:hidden}
#cw .pl-main{flex:1;min-height:0;display:flex}
#cw .pl-gp{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
#cw .pl-cp{display:none;overflow:auto;padding:8px 12px 24px;min-height:0;flex:1}
#cw .pl.tq .pl-gp{display:none}#cw .pl.tq .pl-cp{display:block}
#cw .pl-cur{display:flex;align-items:center;gap:8px;padding:5px 8px;margin:0 10px;border-radius:14px;background:rgba(255,255,255,.1);flex:none;touch-action:pan-y}
#cw .pl-cur button{width:38px;height:38px;border-radius:11px;background:rgba(255,255,255,.14);display:grid;place-items:center;font-size:18px;flex:none;color:#fff}
#cw .pl-cur div{flex:1;min-width:0;font-size:14.5px;line-height:1.3;font-weight:600;max-height:4em;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}
#cw .pl-cur b{display:inline-block;background:#FFC53D;color:#3A2500;border-radius:7px;padding:0 7px;margin-right:6px;font-weight:900}
#cw .pl-gw{flex:1;min-height:0;overflow:auto;display:block;position:relative;padding:0;overscroll-behavior:contain;box-sizing:border-box}
#cw .gr{display:grid;gap:2px;position:absolute;left:0;top:0;margin:0}
#cw .c{position:relative;width:var(--cs);height:var(--ch,var(--cs));border-radius:max(6px,calc(var(--cs)*.26));background:#fff;color:#2B2650;font-weight:900;font-size:calc(var(--cs)*.62);display:grid;place-items:center;padding:0;line-height:1;transition:background .2s,transform .22s cubic-bezier(.34,1.56,.64,1),box-shadow .2s}
#cw .c i,#cw .pc i{position:absolute;top:1px;left:3px;font-size:max(8px,calc(var(--cs)*.27));font-style:normal;font-weight:800;color:#7A4DFF;line-height:1.1;pointer-events:none}
#cw .c i.nv,#cw .pc i.nv{left:auto;right:3px;color:#E0457B}
#cw .gr.ar i.nh::after{content:'→'}#cw .gr.ar i.nv::after{content:'↓'}
#cw .c.e{background:transparent;pointer-events:none}
#cw .c.s{background:#FFF1B8}#cw .c.k{background:#FFC53D;box-shadow:0 0 0 3px #fff,0 0 18px rgba(255,197,61,.8);transform:scale(1.06);z-index:2}
#cw .gr.zf .c.s{transform:scale(1.28);z-index:3;box-shadow:0 4px 12px rgba(0,0,0,.28)}#cw .gr.zf .c.k{transform:scale(1.45);z-index:4;box-shadow:0 0 0 3px #fff,0 0 22px rgba(255,197,61,.9)}
#cw .c.g{box-shadow:inset 0 0 0 3px #F0B429}
#cw .c.o{background:#2DD4A7;color:#073B2E}#cw .c.o.g{background:linear-gradient(160deg,#FFE08A,#FFB020);color:#3A2500;box-shadow:inset 0 0 0 3px #fff}
#cw .c.h:not(.o){color:#7A4DFF}
#cw .c.w{animation:cwshake .45s;background:#FF8095;color:#fff}
#cw .c.v{animation:cwwave .6s cubic-bezier(.3,1.6,.5,1) both}
#cw .pl-kb{flex:none;padding:6px 6px calc(8px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:6px;background:rgba(0,0,0,.25)}
#cw .kr{display:flex;gap:5px;justify-content:center}
#cw .kr button{flex:1 1 0;max-width:46px;height:44px;border-radius:10px;background:rgba(255,255,255,.16);color:#fff;font-weight:800;font-size:17px;padding:0;min-width:0}
#cw .kr button:active{background:#7A4DFF}
#cw .kr .kw{max-width:62px;flex:1.4}
#cw .kr .kh{max-width:none;flex:2;background:rgba(255,197,61,.22);color:#FFC53D;font-size:15px}
#cw .kr .kh.pulse{animation:cwpulse 1s infinite}
#cw .qg{margin:0 0 14px}#cw .qg h4{margin:0 0 8px;font-size:15px;opacity:.85}
#cw .qi{display:flex;gap:10px;width:100%;text-align:left;padding:11px 12px;margin:0 0 7px;border-radius:13px;background:rgba(255,255,255,.1);font-size:15px;line-height:1.35;align-items:flex-start;color:#fff}
#cw .qi b{flex:none;min-width:26px;height:26px;border-radius:8px;background:#7A4DFF;display:grid;place-items:center;font-size:13px}
#cw .qi.cur{background:rgba(255,197,61,.28);box-shadow:0 0 0 2px #FFC53D}
#cw .qi.ok{opacity:.55}#cw .qi.ok b{background:#2DD4A7;color:#073B2E}
#cw .qi small{opacity:.7;display:block}
#cw .fl{position:fixed;z-index:9600;pointer-events:none;font-weight:900;font-size:26px;color:#FFD866;text-shadow:0 2px 10px rgba(0,0,0,.4);animation:cwfloat 1.1s ease-out forwards}
#cw .toast{position:absolute;left:50%;bottom:calc(120px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#fff;color:#1B2340;padding:10px 16px;border-radius:14px;font-weight:700;font-size:14px;box-shadow:0 8px 30px rgba(0,0,0,.35);z-index:5;max-width:88%;text-align:center;animation:cwpop .35s}
#cw .pl-st #pl-tm.lim{color:#FFC53D}#cw .pl-st #pl-tm.low{color:#FF6B6B;animation:cwpop .5s ease-in-out infinite alternate}
#cw .ov{position:absolute;inset:0;z-index:8;background:rgba(10,8,40,.78);display:grid;place-items:center;padding:16px;backdrop-filter:blur(6px)}
#cw .bx{width:min(420px,100%);background:#fff;color:#1B2340;border-radius:24px;padding:22px;text-align:center;animation:cwpop .5s cubic-bezier(.3,1.5,.5,1);max-height:92%;overflow:auto}
#cw .bx h2{margin:6px 0 4px;font-size:24px}#cw .bx .big{font-size:56px;line-height:1}
#cw .bx .stt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}
#cw .bx .stt div{background:#F4F1FF;border-radius:14px;padding:10px 4px}#cw .bx .stt b{display:block;font-size:22px;color:#5B34D6}#cw .bx .stt small{color:#69739A;font-size:12px}
#cw .bx .sc{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:10px 0}
#cw .bx .sc span{width:34px;height:42px;border-radius:9px;display:grid;place-items:center;font-weight:900;font-size:20px;background:linear-gradient(160deg,#FFD866,#FFB020);color:#3A2500;animation:cwpop .5s both}
#cw .bx .row{justify-content:center}
#cw .gi{width:100%;box-sizing:border-box;font:inherit;font-size:20px;font-weight:800;text-align:center;letter-spacing:.1em;text-transform:uppercase;padding:12px;border:2px solid #D5DBEE;border-radius:14px;margin:12px 0 4px}
@keyframes cwpop{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes cwshake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}
@keyframes cwwave{0%{transform:translateY(0) scale(1)}40%{transform:translateY(-12px) scale(1.18)}100%{transform:translateY(0) scale(1)}}
@keyframes cwfloat{0%{transform:translateY(0) scale(.7);opacity:0}15%{opacity:1;transform:translateY(-10px) scale(1.2)}100%{transform:translateY(-90px) scale(1);opacity:0}}
@keyframes cwpulse{0%,100%{box-shadow:0 0 0 0 rgba(255,197,61,.7)}50%{box-shadow:0 0 0 8px rgba(255,197,61,0)}}
@media(min-width:900px){#cw .pl-tabs{display:none}#cw .pl-cp{display:block!important;flex:none;width:380px;border-left:1px solid rgba(255,255,255,.1)}#cw .pl.tq .pl-gp{display:flex}}
@media(min-width:900px) and (pointer:fine){#cw .pl-kb{display:none}}
@media(prefers-reduced-motion:reduce){#cw .c.v,#cw .c.w,#cw .sl.on{animation:none}}
#cw .ai{display:flex;gap:8px;padding:9px 0;font-size:14.5px;line-height:1.35}#cw .ai+.ai{border-top:1px solid #EEF1FA}
#cw .ai b{flex:none;min-width:36px;color:#5B34D6}#cw .ai.v b{color:#E0457B}
#cw .aa{display:block;font-weight:900;letter-spacing:.08em;color:#0E8F63;margin-top:2px}
#cw .agrid{text-align:center;overflow:auto}
`;
var BASE=[['Q','W','E','R','T','Y','U','I','O','P'],['A','S','D','F','G','H','J','K','L'],['Z','X','C','V','B','N','M']];
function ck(r,c){return r+','+c}
function playStart(l,cw,from,hooks){
  open();R.className='dark';
  var ws=(cw.words||[]).filter(okWord);
  if(ws.length<2){close();say('Krossvordda kamida 2 ta so’z bo’lishi kerak');return}
  var c2={words:ws,secret:cw.secret||'',lay:cw.lay};var lay=ensureLay(c2);
  var B=build(ws,lay),cells={},cc={};
  Object.keys(B.grid).forEach(function(k){cells[k]={ch:B.grid[k],v:'',lock:0,hint:0};cc[k]=[]});
  B.clues.forEach(function(q,i){q.cells=[];for(var k=0;k<q.a.length;k++){var key=q.d?ck(q.r+k,q.c):ck(q.r,q.c+k);q.cells.push(key);cc[key].push(i)}q.done=0});
  var sec=units(cw.secret||''),slots=(lay.s||[]).length===sec.length?sec.map(function(u,i){return{u:u,key:ck(lay.s[i][0],lay.s[i][1]),on:0}}):[];
  PL={sent:{},peers:{},pcol:0,lastCur:'',syncT:0,peerT:0,hooks:hooks||null,l:l,cw:c2,from:from||null,lay:lay,B:B,cells:cells,cc:cc,cur:0,pos:0,found:0,score:0,wrong:0,streak:0,hints:0,t0:Date.now(),el:0,tab:'g',slots:slots,gold:{},guessed:0,end:0,timer:0,chk:0,toast:0,N:B.clues.length};
  slots.forEach(function(s){PL.gold[s.key]=1});
  PL.stop=function(){clearTimeout(PL.syncT);clearInterval(PL.peerT);if(PL&&PL.ro)PL.ro.disconnect();clearInterval(PL.timer);clearTimeout(PL.chk);clearTimeout(PL.toast);document.removeEventListener('keydown',onKey,true);window.removeEventListener('resize',fit)};
  PL.timer=setInterval(function(){if(!PL||PL.end||PL.paused)return;PL.el=Math.floor((Date.now()-PL.t0)/1000);tmPaint()},1000);
  document.addEventListener('keydown',onKey,true);window.addEventListener('resize',fit);
  selClue(0);plPaint()}
function tfmt(s){return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
/* vaqt: xonada chegara bo‘lsa (hooks.left) teskari sanoq, aks holda o‘tgan vaqt */
function tmPaint(){var e=$('#pl-tm');if(!e||!PL)return;var h=PL.hooks,l=null;try{if(h&&h.left)l=h.left()}catch(x){}
  if(l==null){e.textContent=tfmt(PL.el);e.classList.remove('lim','low')}
  else{e.textContent='⏳ '+tfmt(Math.ceil(l));e.classList.add('lim');e.classList.toggle('low',l<=30)}}
/* tashkilotchi to‘xtatganda: kiritish bloklanadi, vaqt (o‘tgan vaqt ham) qotadi */
function setPause(on){var P=PL;if(!P||P.end||!!P.paused===!!on)return;
  if(on){P.paused=1;P.pz0=Date.now();if(!$('#pl-pz')){var o=document.createElement('div');o.className='ov';o.id='pl-pz';o.style.zIndex=9;o.innerHTML='<div class="bx"><div class="big">⏸</div><h2>Tanaffus</h2><p class="hint">Tashkilotchi o’yinni to’xtatdi. Davom ettirishini kuting…</p></div>';R.appendChild(o)}}
  else{P.paused=0;P.t0+=Date.now()-(P.pz0||Date.now());var z=$('#pl-pz');if(z)z.remove()}
  tmPaint()}
function kbRows(){
  var extra=[],seen={};
  BASE.forEach(function(r){r.forEach(function(k){seen[k]=1})});seen['Oʻ']=seen['Gʻ']=1;
  Object.keys(PL.B.grid).forEach(function(k){var u=PL.B.grid[k];if(!seen[u]){seen[u]=1;extra.push(u)}});
  return{rows:BASE,extra:extra}}
function plPaint(){
  var P=PL;if(P.zoom==null){try{P.zoom=localStorage.getItem('cwZoom')==='1'}catch(e){P.zoom=false}}
  var h='<div class="pl '+(P.tab==='q'?'tq':'tg')+'" id="pl">';
  h+='<div class="pl-h"><button class="ic" data-p="x" aria-label="Chiqish">'+ico('x')+'</button><span class="pl-t">'+esc(P.l.title||'Krossvord')+'</span><div class="pl-st">'+(P.hooks?'<button class="pl-lb" id="pl-lb" data-p="lb" aria-label="Reyting">🏆</button>':'')+'<span id="pl-fd"></span><span id="pl-sc"></span><span id="pl-tm">0:00</span></div></div>';
  if(P.slots.length)h+='<div class="pl-sec" id="pl-sec"></div>';
  h+='<div class="pl-tabs"><button data-p="tab" data-t="q" aria-pressed="'+(P.tab==='q')+'">📋 Savollar <span id="pl-tq"></span></button><button data-p="tab" data-t="g" aria-pressed="'+(P.tab==='g')+'">▦ Kataklar</button><button class="zm" data-p="zoom" aria-pressed="'+(!!P.zoom)+'" aria-label="Kataklarni kattalashtirish" title="Kataklarni kattalashtirish">🔍</button></div>';
  h+='<div class="pl-main"><div class="pl-gp"><div class="pl-cur" id="pl-cur"></div><div class="pl-gw" id="pl-gw"><div class="gr" id="pl-gr"></div></div>'+kbHTML()+'</div><div class="pl-cp" id="pl-cp"></div></div></div>';
  R.innerHTML=h;paintGrid();paintClues();paintCur();paintStat();paintSec();fit();lbBadge();tmPaint();
  if(window.ResizeObserver){if(PL.ro)PL.ro.disconnect();PL.ro=new ResizeObserver(function(){fit()});PL.ro.observe($('#pl-gw'))}
  requestAnimationFrame(fit);setTimeout(fit,250)}
function kbHTML(){
  var K=kbRows(),h='<div class="pl-kb" id="pl-kb">';
  K.rows.forEach(function(r,ri){h+='<div class="kr">'+r.map(function(k){return '<button data-p="key" data-k="'+k+'">'+k+'</button>'}).join('')+(ri===2?'<button class="kw" data-p="bs" aria-label="O’chirish">⌫</button>':'')+'</div>'});
  h+='<div class="kr"><button data-p="key" data-k="Oʻ">O‘</button><button data-p="key" data-k="Gʻ">G‘</button>'+K.extra.map(function(k){return '<button data-p="key" data-k="'+esc(k)+'">'+esc(k)+'</button>'}).join('')+'<button class="kh" id="pl-hint" data-p="hint">💡 Maslahat</button></div></div>';return h}
/* To‘r joylashuvi: brauzerning avtomatik markazlashiga tayanmaymiz — hamma o‘lcham va joy aniq piksel bilan beriladi */
function fit(){
  if(!PL||!PL.win||!$('#pl-gw'))return;
  var w=$('#pl-gw'),g=$('#pl-gr'),W=PL.win.w,H=PL.win.h,cw=w.clientWidth,ch=w.clientHeight;
  if(!cw||!ch)return;
  var pad=cw<480?3:6,gap=cw<480?1:2;
  var sw=Math.floor((cw-2*pad-(W-1)*gap)/W),sh=Math.floor((ch-2*pad-(H-1)*gap)/H),a,b;
  if(sh>=sw){a=Math.max(14,Math.min(64,sw));b=Math.max(a,Math.min(sh,Math.round(a*1.4)))}   /* kenglik cheklaydi: balandlikdagi joyni ishlatamiz */
  else{a=b=Math.max(14,Math.min(64,sh))}                                                       /* balandlik cheklaydi: kvadrat */
  var gw=W*a+(W-1)*gap,gh=H*b+(H-1)*gap;
  g.style.setProperty('--cs',a+'px');g.style.setProperty('--ch',b+'px');g.classList.toggle('ar',a>=36);g.classList.toggle('zf',!!PL.zoom);
  g.style.gap=gap+'px';g.style.gridTemplateRows='repeat('+H+','+b+'px)';
  g.style.width=gw+'px';g.style.height=gh+'px';
  g.style.left=Math.max(pad,Math.round((cw-gw)/2))+'px';g.style.top=Math.max(pad,Math.round((ch-gh)/2))+'px';
  var sp=$('#pl-sp');if(!sp){sp=document.createElement('div');sp.id='pl-sp';sp.style.cssText='position:absolute;width:1px;height:1px;pointer-events:none';w.appendChild(sp)}
  sp.style.left=(parseFloat(g.style.left)+gw+pad-1)+'px';sp.style.top=(parseFloat(g.style.top)+gh+pad-1)+'px';
  w.scrollLeft=0;w.scrollTop=0}
/* kattalashtirilgan rejimda faol katak doim o‘rtada */
function centerCur(inst){
  return; /* endi butun to‘r surilmaydi: faqat tanlangan so‘z kataklari animatsiya bilan kattalashadi */
  var w=$('#pl-gw'),g=$('#pl-gr');if(!PL||!PL.zoom||!w||!g)return;
  var q=curQ(),k=q.cells[PL.pos],el=k&&cellEl(k);if(!el)return;
  var x=g.offsetLeft+el.offsetLeft+el.offsetWidth/2-w.clientWidth/2,y=g.offsetTop+el.offsetTop+el.offsetHeight/2-w.clientHeight/2;
  w.scrollTo({left:Math.max(0,x),top:Math.max(0,y),behavior:inst?'auto':'smooth'})}
function curQ(){return PL.B.clues[PL.cur]}
function paintGrid(){
  var P=PL,q=curQ(),cur=q.cells[P.pos],inQ={};q.cells.forEach(function(k){inQ[k]=1});
  var r0=1e9,r1=-1,c0=1e9,c1=-1;
  Object.keys(P.cells).forEach(function(k){var a=k.split(','),r=+a[0],c=+a[1];if(r<r0)r0=r;if(r>r1)r1=r;if(c<c0)c0=c;if(c>c1)c1=c});
  P.win={w:c1-c0+1,h:r1-r0+1};
  var h='';for(var r=r0;r<=r1;r++)for(var c=c0;c<=c1;c++){var k=ck(r,c),x=P.cells[k];
    if(!x){h+='<div class="c e"></div>';continue}
    var cls='c'+(x.lock?' o':'')+(inQ[k]?' s':'')+(k===cur&&!x.lock?' k':'')+(P.gold[k]?' g':'')+(x.hint&&!x.lock?' h':'');
    h+='<button class="'+cls+'" data-p="cell" data-k="'+k+'" aria-label="Katak">'+numH(P.B.num[k])+esc(x.v)+'</button>'}
  var g=$('#pl-gr');g.style.gridTemplateColumns='repeat('+P.win.w+',var(--cs))';g.innerHTML=h;paintPeers()}
function cellEl(k){return $('#pl-gr .c[data-k="'+k+'"]')}
function paintOne(k){var el=cellEl(k);if(!el)return;var x=PL.cells[k],q=curQ(),cur=q.cells[PL.pos],inQ=q.cells.indexOf(k)>=0;
  el.className='c'+(x.lock?' o':'')+(inQ?' s':'')+(k===cur&&!x.lock?' k':'')+(PL.gold[k]?' g':'')+(x.hint&&!x.lock?' h':'');
  el.innerHTML=numH(PL.B.num[k])+esc(x.v)}
function paintSel(){var q=curQ(),cur=q.cells[PL.pos];Object.keys(PL.cells).forEach(function(k){paintOne(k)});void cur;if(PL.zoom)centerCur();paintPeers();teamSync()}
function paintCur(){
  var q=curQ(),e=$('#pl-cur');if(!e)return;
  e.innerHTML='<button data-p="prev" aria-label="Oldingi savol">◀</button><div><b>'+q.n+(q.d?' ↓':' →')+'</b>'+esc(q.q)+' <small style="opacity:.7">('+q.a.length+' harf)</small></div><button data-p="next" aria-label="Keyingi savol">▶</button>';
  }
function paintClues(){
  var e=$('#pl-cp');if(!e)return;var P=PL,g=[[0,'→ Gorizontal'],[1,'↓ Vertikal']];
  e.innerHTML=g.map(function(gg){var items=P.B.clues.map(function(q,i){return q.d===gg[0]?'<button class="qi'+(q.done?' ok':'')+(i===P.cur?' cur':'')+'" data-p="q" data-i="'+i+'"><b>'+(q.done?'✓':q.n)+'</b><span>'+esc(q.q)+'<small>'+q.a.length+' harf'+(q.done?' · '+esc(q.a.join('')):'')+'</small></span></button>':''}).join('');
    return items?'<div class="qg"><h4>'+gg[1]+'</h4>'+items+'</div>':''}).join('');
  var t=$('#pl-tq');if(t)t.textContent=P.found+'/'+P.N}
function paintStat(){var a=$('#pl-fd'),b=$('#pl-sc');if(a)a.textContent='✅ '+PL.found+'/'+PL.N;if(b)b.textContent='⭐ '+PL.score;var t=$('#pl-tq');if(t)t.textContent=PL.found+'/'+PL.N;hookStat()}
/* ===== jamoaviy rejim: umumiy to‘r (PL.hooks.team bo‘lsa) ===== */
var PEC=['#FF6FB1','#27C9E6','#9BE564','#FFB400','#B58CFF','#FF8A5B','#5EEAD4','#F87171'];
function tsend(o){var h=PL&&PL.hooks&&PL.hooks.team;if(!h)return;o.N=PL.N;try{h.send(o)}catch(e){}}
/* o‘zgargan kataklar va joriy so‘z — jamoadoshlarga (diff asosida: kod qayerda katakni o‘zgartirmasin) */
function teamSync(){var P=PL;if(!P||!P.hooks||!P.hooks.team||P.syncT)return;
  P.syncT=setTimeout(function(){P.syncT=0;if(PL!==P||P.end)return;
    var ch=[];Object.keys(P.cells).forEach(function(k){var x=P.cells[k];if(x.lock)return;var v=x.v||'';if((P.sent[k]||'')!==v){ch.push([k,v]);P.sent[k]=v}});
    var q=P.B.clues[P.cur],ck=q&&q.cells[P.pos],key=P.cur+'|'+ck,o={k:'ty'};
    if(ch.length)o.c=ch;if(key!==P.lastCur){P.lastCur=key;o.ci=P.cur;o.ck=ck}
    if(o.c||o.ci!=null)tsend(o)},40)}
function peerOf(id,n){var P=PL,r=P.peers[id];if(!r){r=P.peers[id]={n:n||'',c:PEC[P.pcol++%PEC.length],ci:-1,k:'',ts:0}}if(n)r.n=n;return r}
function paintPeers(){var P=PL;if(!P||!P.hooks||!P.hooks.team)return;var g=$('#pl-gr');if(!g)return;
  [].slice.call(g.querySelectorAll('.pe,.pq')).forEach(function(el){el.classList.remove('pe','pq');el.style.removeProperty('--pe');var t=el.querySelector('.pt');if(t)t.remove()});
  var now=Date.now(),live=0;
  Object.keys(P.peers).forEach(function(id){var r=P.peers[id];if(now-r.ts>12000)return;live++;
    var q=P.B.clues[r.ci];if(q)q.cells.forEach(function(k){var el=cellEl(k);if(el&&!P.cells[k].lock){el.classList.add('pq');el.style.setProperty('--pe',r.c)}});
    var el2=r.k&&cellEl(r.k);if(el2&&!P.cells[r.k].lock){el2.classList.remove('pq');el2.classList.add('pe');el2.style.setProperty('--pe',r.c);var t=document.createElement('s');t.className='pt';t.textContent=String(r.n).slice(0,8);el2.appendChild(t)}});
  if(live&&!P.peerT)P.peerT=setInterval(function(){if(PL===P)paintPeers()},3000);
  if(!live&&P.peerT){clearInterval(P.peerT);P.peerT=0}}
function remoteWin(i,gain){var P=PL;if(!P||P.end)return;var q=P.B.clues[i];if(!q||q.done)return;
  q.done=1;P.found++;P.score+=gain||0;
  q.cells.forEach(function(c){var x=P.cells[c];x.lock=1;x.hint=0;x.w=0;x.v=x.ch});
  P.slots.forEach(function(sl){if(!sl.on&&q.cells.indexOf(sl.key)>=0)sl.on=1});
  paintStat();paintSec();paintClues();
  if(P.found>=P.N){paintSel();setTimeout(finish,700);return}
  if(P.cur===i){var nx=nextOpen(i,1);if(nx>=0){selClue(nx);return}}
  paintSel();
  q.cells.forEach(function(c,n){var el=cellEl(c);if(el){el.classList.add('v');setTimeout(function(){el.classList.remove('v')},900+n*70)}})}
/* jamoadoshdan kelgan hodisa */
function teamApply(e){var P=PL;if(!P||!e)return;
  if(e.k==='ty'){var r=peerOf(e.p,e.n);r.ts=Date.now();
    if(e.ci!=null){r.ci=e.ci;r.k=e.ck||''}
    (e.c||[]).forEach(function(a){var x=P.cells[a[0]];if(!x||x.lock)return;var v=String(a[1]||'');x.v=v;if(!v)x.hint=0;P.sent[a[0]]=v});
    paintSel()}
  else if(e.k==='fd'){peerOf(e.p,e.n).ts=Date.now();remoteWin(+e.ci,+e.g||0)}
  else if(e.k==='pn'){P.score=Math.max(0,P.score+(+e.d||0));paintStat()}
  else if(e.k==='gs'){if(!P.guessed){P.guessed=1;P.score+=20;P.slots.forEach(function(sl){sl.on=1});paintSec();paintStat()}}
  else if(e.k==='tf'){(e.ws||[]).forEach(function(i){remoteWin(+i,0)});if(e.s!=null){P.score=+e.s||0;paintStat()}}
  else if(e.k==='ts'){var ch=0;(e.c||[]).forEach(function(a){var x=P.cells[a[0]];if(x&&!x.lock&&!x.v&&a[1]){x.v=String(a[1]);P.sent[a[0]]=x.v;ch=1}});if(ch)paintSel()}}
function teamState(){var P=PL;if(!P)return null;var c=[];Object.keys(P.cells).forEach(function(k){var x=P.cells[k];if(!x.lock&&x.v)c.push([k,x.v])});return c}

/* ===== xona (cwlive.js) bilan aloqa: faqat PL.hooks bo‘lsa ishlaydi ===== */
function hookStat(){var h=PL&&PL.hooks;if(!h||!h.stat)return;try{h.stat({f:PL.found,N:PL.N,s:PL.score,d:PL.end?1:0,e:PL.end?PL.el:Math.floor((Date.now()-PL.t0)/1000)})}catch(e){}}
function lbBadge(){var b=$('#pl-lb'),h=PL&&PL.hooks;if(!b||!h||!h.badge)return;try{b.textContent=h.badge()}catch(e){}}
function lbHtml(){var h=PL&&PL.hooks;try{return h&&h.boardHtml?h.boardHtml():''}catch(e){return ''}}
function lbToggle(){var o=$('#pl-lbo');if(o){o.remove();return}
  o=document.createElement('div');o.className='ov';o.id='pl-lbo';
  o.innerHTML='<div class="bx"><h2>🏆 Reyting</h2><div id="pl-lbb">'+lbHtml()+'</div><div class="row"><button class="wb wb-p" data-p="lbx">Yopish</button></div></div>';R.appendChild(o)}
function lbRefresh(){if(!PL||!PL.hooks)return;lbBadge();var b=$('#pl-lbb');if(b)b.innerHTML=lbHtml()}
function paintSec(){var e=$('#pl-sec');if(!e)return;
  e.innerHTML=PL.slots.map(function(s){return '<span class="sl'+(s.on?' on':'')+'">'+(s.on?esc(s.u):'?')+'</span>'}).join('')+(PL.guessed||PL.end?'':'<button class="sk" data-p="guess">🔑 Topdim!</button>')}
function selClue(i,keepPos){
  var P=PL;P.cur=i;var q=P.B.clues[i];
  if(!keepPos){var p=0;for(var k=0;k<q.cells.length;k++){if(!P.cells[q.cells[k]].lock){p=k;if(!P.cells[q.cells[k]].v)break}}P.pos=p}
  if(!$('#pl-gr'))return;paintSel();paintCur();paintClues()}
function nextOpen(from,dir){var P=PL,n=P.N;for(var s=1;s<=n;s++){var i=((from+dir*s)%n+n)%n;if(!P.B.clues[i].done)return i}return -1}
function move(dir){var i=nextOpen(PL.cur,dir);if(i>=0)selClue(i)}
function tapCell(k){
  var P=PL,list=P.cc[k]||[];if(!list.length)return;var cur=P.B.clues[P.cur],i=list[0];
  if(cur.cells.indexOf(k)>=0&&list.length>1){i=list.filter(function(j){return j!==P.cur})[0]}
  else if(cur.cells.indexOf(k)>=0){i=P.cur}
  else{var open=list.filter(function(j){return !P.B.clues[j].done});i=open.length?open[0]:list[0]}
  P.cur=i;P.pos=Math.max(0,P.B.clues[i].cells.indexOf(k));paintSel();paintCur();paintClues()}
function typeKey(u){
  var P=PL;if(!P||P.end)return;var q=curQ();if(q.done){move(1);return}
  var k=q.cells[P.pos],x=P.cells[k];
  if(x.lock){var nx=q.cells.findIndex(function(c){return !P.cells[c].lock});if(nx<0)return;P.pos=nx;k=q.cells[nx];x=P.cells[k]}
  x.v=u;x.w=0;clearTimeout(P.chk);
  var p=P.pos;do{p++}while(p<q.cells.length&&P.cells[q.cells[p]].lock);
  if(p<q.cells.length)P.pos=p;else{var em=q.cells.findIndex(function(c){return !P.cells[c].lock&&!P.cells[c].v});if(em>=0)P.pos=em}
  paintSel();
  if(q.cells.every(function(c){return P.cells[c].v})){P.chk=setTimeout(function(){if(PL===P&&!P.end)check(P.cur)},300)}}
function back(){
  var P=PL;if(!P||P.end)return;var q=curQ();clearTimeout(P.chk);if(q.done)return;
  var k=q.cells[P.pos],x=P.cells[k];
  if(!x.lock&&x.v){x.v='';x.hint=0}else{var p=P.pos-1;while(p>=0&&P.cells[q.cells[p]].lock)p--;if(p>=0){P.pos=p;var y=P.cells[q.cells[p]];y.v='';y.hint=0}}
  paintSel()}
function check(i){
  var P=PL,q=P.B.clues[i];if(q.done)return;
  var ok=q.cells.every(function(c){return P.cells[c].v===P.cells[c].ch});
  if(ok){win(i)}else{lose(i)}}
function win(i){
  var P=PL,q=P.B.clues[i];if(q.done)return;q.done=1;P.found++;P.streak=0;var gain=10+Math.max(0,q.a.length-5);P.score+=gain;tsend({k:'fd',ci:i,g:gain});
  q.cells.forEach(function(c,n){var x=P.cells[c];x.lock=1;x.hint=0;var el=cellEl(c);if(el){el.classList.remove('s','k','w','h');el.classList.add('o','v');el.style.animationDelay=(n*70)+'ms';setTimeout(function(){el.classList.remove('v');el.style.animationDelay=''},900+n*70)}});
  var first=cellEl(q.cells[0]);floatTxt('+'+gain,first);
  if(window.confetti&&first){var b=first.getBoundingClientRect();try{confetti(b.left+b.width/2,b.top,18)}catch(e){}}
  try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}
  P.slots.forEach(function(s){if(!s.on&&q.cells.indexOf(s.key)>=0){s.on=1}});
  paintStat();paintSec();paintClues();
  if(P.found>=P.N){setTimeout(finish,700);return}
  var nx=nextOpen(i,1);setTimeout(function(){if(PL===P&&!P.end&&nx>=0)selClue(nx)},650)}
function lose(i){
  var P=PL,q=P.B.clues[i];if(q.done)return;P.wrong++;P.streak++;P.score=Math.max(0,P.score-2);tsend({k:'pn',d:-2});
  q.cells.forEach(function(c){var x=P.cells[c];if(!x.lock){x.w=1;var el=cellEl(c);if(el){el.classList.add('w')}}});
  try{navigator.vibrate&&navigator.vibrate([40,40,40])}catch(e){}
  paintStat();
  setTimeout(function(){if(PL!==P)return;q.cells.forEach(function(c){var x=P.cells[c];if(!x.lock&&x.w){x.v='';x.w=0;x.hint=0}});
    var p=q.cells.findIndex(function(c){return !P.cells[c].lock});P.pos=Math.max(0,p);paintSel()},850);
  if(P.streak>=3){P.streak=0;toast('💡 Qiyinmi? “Maslahat” bitta harfni ochadi');var hb=$('#pl-hint');if(hb){hb.classList.add('pulse');setTimeout(function(){hb&&hb.classList.remove('pulse')},4000)}}
  else toast('Hali emas — yana urinib ko’ring')}
function hint(){
  var P=PL;if(!P||P.end)return;var q=curQ();if(q.done)return;
  var p=q.cells.findIndex(function(c){var x=P.cells[c];return !x.lock&&x.v!==x.ch});if(p<0)return;
  var x=P.cells[q.cells[p]];x.v=x.ch;x.hint=1;x.w=0;P.hints++;P.score=Math.max(0,P.score-3);tsend({k:'pn',d:-3});P.pos=p;
  var el=cellEl(q.cells[p]);if(el){el.classList.add('v');setTimeout(function(){el.classList.remove('v')},700)}
  paintSel();paintStat();
  if(q.cells.every(function(c){return P.cells[c].v===P.cells[c].ch})){clearTimeout(P.chk);P.chk=setTimeout(function(){if(PL===P&&!P.end)check(P.cur)},500)}}
function floatTxt(t,el){var d=document.createElement('div');d.className='fl';d.textContent=t;var b=el?el.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0};d.style.left=(b.left+b.width/2-14)+'px';d.style.top=(b.top-6)+'px';R.appendChild(d);setTimeout(function(){d.remove()},1200)}
function toast(t){var P=PL;if(!R)return;var o=R.querySelector('.toast');if(o)o.remove();var d=document.createElement('div');d.className='toast';d.textContent=t;R.appendChild(d);clearTimeout(P.toast);P.toast=setTimeout(function(){d.remove()},2400)}
function guessBox(){
  var o=document.createElement('div');o.className='ov';o.id='pl-ov';
  o.innerHTML='<div class="bx"><div class="big">🔑</div><h2>Yashirin so’z</h2><p class="hint">'+PL.slots.length+' harfli. Sariq kataklardagi harflarga qarab toping — to’g’ri topsangiz +20 ball!</p><input class="gi" id="pl-gi" maxlength="20" autocomplete="off" spellcheck="false" aria-label="Yashirin so’z"><p class="msg err" id="pl-gm"></p><div class="row"><button class="wb wb-g" data-p="gno">Bekor</button><button class="wb wb-p" data-p="gok">Tekshirish</button></div></div>';
  R.appendChild(o);setTimeout(function(){var i=$('#pl-gi');if(i)i.focus()},50)}
function guessGo(){
  var i=$('#pl-gi');if(!i)return;var P=PL;
  if(normA(i.value)===normA(P.cw.secret)){P.guessed=1;P.score+=20;tsend({k:'gs'});P.slots.forEach(function(s,n){setTimeout(function(){s.on=1;if(PL===P)paintSec()},n*120)});
    var o=$('#pl-ov');if(o)o.remove();paintStat();toast('🎉 To’g’ri! Yashirin so’z topildi +20');if(window.confetti)try{confetti(innerWidth/2,innerHeight*.3,50)}catch(e){}}
  else{var m=$('#pl-gm');if(m)m.textContent='Bu emas — yana urinib ko’ring';i.select();P.score=Math.max(0,P.score-1);tsend({k:'pn',d:-1});paintStat()}}
function finish(){
  var P=PL;if(!P||P.end)return;P.end=1;clearInterval(P.timer);P.el=Math.floor((Date.now()-P.t0)/1000);hookStat();
  P.slots.forEach(function(s){s.on=1});paintSec();
  var star=P.wrong<=1&&P.hints===0?3:P.wrong<=4&&P.hints<=2?2:1;
  if(window.confetti)for(var n=0;n<4;n++)(function(n){setTimeout(function(){try{confetti(innerWidth*(.2+.2*n),innerHeight*.25,40)}catch(e){}},n*250)})(n);
  setTimeout(function(){if(PL!==P)return;
    var o=document.createElement('div');o.className='ov';o.id='pl-ov';
    o.innerHTML='<div class="bx"><div class="big">🏆</div><h2>Krossvord yechildi!</h2><div style="font-size:30px;letter-spacing:6px">'+'⭐'.repeat(star)+'<span style="opacity:.25">'+'⭐'.repeat(3-star)+'</span></div>'
      +(P.slots.length?'<p class="hint" style="margin-top:12px">Yashirin so’z:</p><div class="sc">'+P.slots.map(function(s,i){return '<span style="animation-delay:'+(i*120)+'ms">'+esc(s.u)+'</span>'}).join('')+'</div>':'')
      +'<div class="stt"><div><b>'+P.score+'</b><small>ball</small></div><div><b>'+tfmt(P.el)+'</b><small>vaqt</small></div><div><b>'+P.wrong+' / '+P.hints+'</b><small>xato / maslahat</small></div></div>'
      +(P.hooks?'<div class="row"><button class="wb wb-p" data-p="x">🏆 Natijalarni ko’rish</button></div></div>':'<div class="row"><button class="wb wb-g" data-p="x">Yopish</button><button class="wb wb-p" data-p="again">🔄 Qayta o’ynash</button></div></div>');
    R.appendChild(o)},900)}
function exitPlay(){
  var P=PL;if(!P)return;P.stop();PL=null;
  if(P.from){S=P.from;R.className='';paintEdit()}else close()}
function plClick(e){
  var b=e.target.closest('[data-p]');if(!b)return;var a=b.dataset.p,P=PL;
  if(a==='lb'){lbToggle();return}
  if(a==='lbx'){var lo=$('#pl-lbo');if(lo)lo.remove();return}
  if(a==='x'){if(P.hooks&&P.hooks.leave){P.hooks.leave();return}exitPlay();return}
  if(a==='again'){if(P.hooks)return;var l=P.l,cw=P.cw,from=P.from;P.stop();PL=null;playStart(l,cw,from);return}
  if(a==='cell'){tapCell(b.dataset.k);return}
  if(a==='key'){typeKey(b.dataset.k);return}
  if(a==='bs'){back();return}
  if(a==='hint'){hint();return}
  if(a==='prev'){move(-1);return}
  if(a==='next'){move(1);return}
  if(a==='zoom'){P.zoom=!P.zoom;try{localStorage.setItem('cwZoom',P.zoom?'1':'0')}catch(e){}b.setAttribute('aria-pressed',String(!!P.zoom));fit();return}
  if(a==='tab'){P.tab=b.dataset.t;var pl=$('#pl');if(pl){pl.classList.toggle('tq',P.tab==='q');pl.classList.toggle('tg',P.tab!=='q')}$$('.pl-tabs button').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.t===P.tab)});if(P.tab==='g')setTimeout(fit,30);return}
  if(a==='q'){selClue(+b.dataset.i);if(P.tab==='q'){P.tab='g';var pl2=$('#pl');if(pl2){pl2.classList.remove('tq');pl2.classList.add('tg')}$$('.pl-tabs button').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.t==='g')});setTimeout(fit,30)}return}
  if(a==='guess'){guessBox();return}
  if(a==='gno'){var o=$('#pl-ov');if(o)o.remove();return}
  if(a==='gok'){guessGo();return}}
function onKey(e){
  if(!PL||!R||R.hidden||$('#pl-lbo'))return;if(PL.paused){if(e.key!=='F5')e.preventDefault();return}var t=e.target;
  if(t&&t.id==='pl-gi'){if(e.key==='Enter'){e.preventDefault();guessGo()}else if(e.key==='Escape'){var o=$('#pl-ov');if(o)o.remove()}return}
  if($('#pl-ov')&&PL.end)return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  var k=e.key;
  if(k==='Backspace'){e.preventDefault();back();return}
  if(k==='ArrowRight'||k==='ArrowDown'){e.preventDefault();var q=curQ(),n=PL.pos+1;if(n<q.cells.length){PL.pos=n;paintSel()}return}
  if(k==='ArrowLeft'||k==='ArrowUp'){e.preventDefault();if(PL.pos>0){PL.pos--;paintSel()}return}
  if(k==='Tab'){e.preventDefault();move(e.shiftKey?-1:1);return}
  if(k==='Escape'){return}
  if(/^['’‘ʼʻ`´]$/.test(k)){e.preventDefault();
    var q2=curQ(),p=PL.pos-1;if(p<0)p=0;var c=q2.cells[p],x=PL.cells[c];
    if(x&&!x.lock&&(x.v==='O'||x.v==='G')){clearTimeout(PL.chk);x.v+='ʻ';paintSel();
      if(q2.cells.every(function(cc2){return PL.cells[cc2].v})){var P=PL;P.chk=setTimeout(function(){if(PL===P&&!P.end)check(P.cur)},300)}}
    return}
  if(k.length===1&&/\p{L}/u.test(k)){e.preventDefault();typeKey(k.toUpperCase())}}

/* ===== javoblarni ko‘rish ===== */
var AN=null;
function showAnswers(l){
  open();R.className='';
  var ws=((l.cw&&l.cw.words)||[]).filter(okWord);
  if(ws.length<2){close();say('Krossvordda so’z yetarli emas');return}
  var c={words:ws,secret:l.cw.secret||'',lay:l.cw.lay?clone(l.cw.lay):null},lay=ensureLay(c),B=build(ws,lay),gs={};
  (lay.s||[]).forEach(function(p){gs[p[0]+','+p[1]]=1});
  var sz=Math.max(20,Math.min(40,Math.floor((Math.min(window.innerWidth,820)-72)/lay.w))),cells='';
  for(var r=0;r<lay.h;r++)for(var cc=0;cc<lay.w;cc++){var k=r+','+cc;
    cells+=B.grid[k]?'<div class="pc f'+(gs[k]?' g':'')+'" style="width:'+sz+'px;height:'+sz+'px;font-size:'+Math.round(sz*.55)+'px">'+numH(B.num[k])+esc(B.grid[k])+'</div>':'<div style="width:'+sz+'px;height:'+sz+'px"></div>'}
  var grp=function(d,name){var it=B.clues.filter(function(q){return q.d===d});if(!it.length)return '';
    return '<div class="cd"><h3>'+name+'</h3>'+it.map(function(q){return '<div class="ai'+(d?' v':'')+'"><b>'+q.n+(d?' ↓':' →')+'</b><span>'+esc(q.q)+'<span class="aa">'+esc(q.a.join(''))+'</span></span></div>'}).join('')+'</div>'};
  AN={l:l,cw:c};
  R.innerHTML='<div class="ch"><button class="ic" data-v="x" aria-label="Yopish">'+ico('x')+'</button><b>🔍 '+esc(l.title||'Krossvord')+' — javoblar</b><button class="wb wb-s sm" data-v="doc">'+ico('dl')+' Word</button></div>'
    +'<div class="cb"><div class="cd agrid"><div class="pg" style="grid-template-columns:repeat('+lay.w+','+sz+'px)">'+cells+'</div>'
    +(c.secret&&lay.s&&lay.s.length?'<p class="hint sm">🔑 Yashirin so’z: <b>'+esc(units(c.secret).join(''))+'</b></p>':'')+'</div>'+grp(0,'→ Gorizontal')+grp(1,'↓ Vertikal')+'</div>'}
function anClick(e){var b=e.target.closest('[data-v]');if(!b)return;
  if(b.dataset.v==='x')close();
  else if(b.dataset.v==='doc'&&AN){var a=AN;makeDocx(a.l.title||'Krossvord',a.cw,true).then(function(bl){saveBlob(bl,fname(a.l.title)+' (javoblar).docx');say('Word fayl yuklab olindi')}).catch(function(){say('Yuklab bo’lmadi — internetni tekshiring')})}}

/* ===== bosh tugmalar ===== */
function onClick(e){
  if(AN){anClick(e);return}
  if(PL){plClick(e);return}
  var b=e.target.closest('[data-a]');if(!b||!S||S.v!=='edit')return;var a=b.dataset.a,A=S.ai;
  if(a==='x'){if(S.chg){var ok=window.IDApp&&window.IDApp.ask;if(ok)window.IDApp.ask('Chiqilsinmi?','Saqlanmagan o’zgarishlar yo’qoladi.','Chiqish',close);else if(window.confirm('Saqlanmagan o’zgarishlar yo’qoladi. Chiqilsinmi?'))close()}else close();return}
  if(a==='save'){save(true);return}
  if(a==='play'){var ws=valid();if(ws.length<2){msg('#cw-m','O’ynash uchun kamida 2 ta to’liq so’z kerak.',1);return}var c=cwOf();playStart(S.l,c,S);return}
  if(a==='doc'){download(false);return}
  if(a==='key'){download(true);return}
  if(a==='share'){if(S.isNew||S.chg||!S.l.code){if(!save(false))return}var ap=App();if(ap.share)ap.share(S.l);return}
  if(a==='manual'){S.manual=true;S.words.push({a:'',q:''});paintEdit();var f0=$('#cw-w input');if(f0)f0.focus();return}
  if(a==='aiopen'){S.aiOpen=true;paintEdit();var dz=$('#cw-drop');if(dz&&dz.scrollIntoView)dz.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  if(a==='aiclose'){S.aiOpen=false;paintEdit();return}
  if(a==='secopen'){S.secOpen=true;paintEdit();var f1=$('#cw-s');if(f1)f1.focus();return}
  if(a==='addw'){if(S.words.length>=MAXW){msg('#cw-m','Ko’pi bilan '+MAXW+' ta so’z',1);return}S.words.push({a:'',q:''});var w=$('#cw-w');if(w){w.insertAdjacentHTML('beforeend',wrow(S.words[S.words.length-1],S.words.length-1));var ins=w.querySelectorAll('.wr');ins[ins.length-1].querySelector('input').focus()}paintCnt();return}
  if(a==='rmw'){var i=+b.dataset.i;S.words.splice(i,1);S.lay=null;S.chg=1;
    if(!S.words.length){S.manual=false;paintEdit();return}
    var row=b.closest('.wr');if(row)row.remove();
    $$('#cw-w .wr').forEach(function(r,n){r.dataset.r=n;r.querySelector('.wn').textContent=n+1;[].slice.call(r.querySelectorAll('[data-i]')).forEach(function(x){x.dataset.i=n})});
    paintCnt();later();return}
  if(a==='shuf'){var ws2=valid();if(ws2.length<2)return;var c2={words:ws2,secret:S.secret};S.lay=null;try{S.lay=ensureLay(c2,true)}catch(e2){}S.chg=1;paintPrev();return}
  if(a==='cnt'){A.count=+b.dataset.n;$$('#cw-ns button').forEach(function(x){x.setAttribute('aria-pressed',+x.dataset.n===A.count)});return}
  if(a==='agen'){aiGen();return}
  if(a==='armf'){A.files.splice(+b.dataset.i,1);aiNote('');paintFiles();return}}

/* ===== ochiq API ===== */
window.Crossword={
  aiRequest:function(n){return aiHint(n)},
  fromAI:function(qs){var api=window.aiTestApi;return api?convertAI(qs||[],{},api):[]},
  createFrom:function(o){startEdit({m:'cross',title:o.title||'',cw:{words:o.words||[],secret:''}},true);S.chg=1},
  create:function(mode){startEdit({m:'cross',title:'',cw:{words:[],secret:''}},true);if(mode==='manual'&&S&&S.v==='edit'){S.manual=true;S.words.push({a:'',q:''});paintEdit();var f0=$('#cw-w input');if(f0)f0.focus()}},
  edit:function(l){if(l&&l.cw)startEdit(l,false)},
  host:function(l){if(!(l&&l.cw))return;if(window.CwRoom)window.CwRoom.choose(l);else playStart(l,clone(l.cw),null)},
  play:function(l,cw,hooks){if(l&&cw)playStart(l,clone(cw),null,hooks||null)},
  hide:function(){if(R&&PL){R.hidden=true;document.documentElement.style.overflow='';document.documentElement.classList.remove('cw-open')}},
  show:function(){if(R&&PL){R.hidden=false;document.documentElement.style.overflow='hidden';document.documentElement.classList.add('cw-open');setTimeout(fit,30)}},
  board:function(){lbRefresh()},
  pause:function(on){setPause(on)},clock:function(){tmPaint()},
  teamApply:teamApply,teamState:teamState,
  prep:function(cw){var ws=(cw.words||[]).filter(okWord),c2={words:ws,secret:cw.secret||'',lay:cw.lay||null};ensureLay(c2);return clone(c2)},
  stop:function(){if(PL&&PL.hooks)close()},
  docx:function(l,withKey){return makeDocx(l.title||'Krossvord',clone(l.cw),!!withKey).then(function(b){saveBlob(b,fname(l.title)+(withKey?' (javoblar)':'')+'.docx');say('Word fayl yuklab olindi')})},
  answers:function(l){if(l&&l.cw)showAnswers(l)}
};
})();
