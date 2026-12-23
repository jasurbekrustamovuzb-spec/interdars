/* InterDars — So‘z qidiruv (skanvord): atamani topib chizing, so‘ng nazorat savoliga javob bering.
   app.html'da crossword.js dan keyin yuklanadi. Saqlash: window.IDApp.saveLesson (app.html'da).
   Ma’lumot: lesson.m='wsearch', lesson.ws={words:[{a:'HUJAYRA',q:'ta’rif',t:null|{k:'mcq',q,o:[4],c:0,e}|{k:'tf',q,c:true,e}}],
     size:0|10|12|15, dirs:'b'|'d'|'r', show:'q'(ta’rifli)|'qa'(ta’rif + atamalar ro’yxati)|'a'(ta’rifsiz: faqat atamalar ro’yxati), lay:{n,g:[[harf]],p:[{i,r,c,dr,dc}],sig}}.
   Harflarni katakka KOD joylashtiradi (AI emas). AI faqat ixtiyoriy: atama + ta’rif + qiyin nazorat savoli.
   Ball: atama topildi + savolga to‘g‘ri javob = 1 ball; savolga xato = 0,5 ball (so‘z topgani uchun). */
(function(){
'use strict';
if(window.WordSearch)return;
var R=null,S=null,PL=null,AN=null,JSZ='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
var MINW=4,MAXW=20,LIMA=15,MAXN=20,AIX=['pdf','doc','docx','ppt','pptx'],CNTS=[6,8,10,12,15];
var COL=['#FF6B8B','#FFB020','#2BC48A','#4B9BFF','#A06BFF','#FF8A4C','#18C4C4','#E05BD0'];

function T(s){try{return typeof window.T==='function'?window.T(s):s}catch(e){return s}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function say(m){var L=window.LiveQuiz;if(L&&L.say)L.say(m)}
function App(){return window.IDApp||{}}
function clone(o){return JSON.parse(JSON.stringify(o))}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function rnd(n){return Math.floor(Math.random()*n)}
function who(){try{var u=JSON.parse(localStorage.getItem('idUser')||'null')||{};return String(u.name||'').trim().split(/\s+/)[0]}catch(e){return ''}}
function defTitle(){return 'So’z qidiruv'}
function clean(s){return String(s==null?'':s).replace(/\s+/g,' ').trim()}
function fmt(n){return String(n).replace('.',',')}
function tfmt(s){return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}

/* ===== harflar: O‘ va G‘ — bitta katak, SH va CH — ikki katak ===== */
function units(s){
  s=String(s==null?'':s).toUpperCase().replace(/[’‘ʼ`´']/g,'ʻ');
  return s.match(/[OG]ʻ|\p{L}/gu)||[]}
function normA(s){return units(s).join('')}
function stem(u){var n=u.length;return n<=4?u.join(''):u.slice(0,Math.max(4,n-2)).join('')}
function leaks(w){var u=units(w.a);if(u.length<3)return false;var st=stem(u).toLowerCase().replace(/ʻ/g,'');
  var q=String(w.q||'').toLowerCase().replace(/[’‘ʼ`´'ʻ]/g,'');return q.indexOf(st)>=0}
function okWord(w){var u=units(w.a);return u.length>=3&&u.length<=LIMA&&(clean(w.q).length>=3||(S&&S.show==='a'))&&!/[\d\s]/.test(String(w.a).trim())}

/* ===== nazorat savoli (test yoki To‘g‘ri/Noto‘g‘ri) ===== */
function tClean(t){
  if(!t||(t.k!=='mcq'&&t.k!=='tf'))return null;
  var q=clean(t.q),e=clean(t.e).slice(0,200);
  if(q.length<6)return null;
  if(t.k==='tf')return{k:'tf',q:q.slice(0,300),c:!!t.c,e:e};
  var o=(t.o||[]).map(function(x){return clean(x).slice(0,120)});
  if(o.length!==4||o.some(function(x){return !x}))return null;
  var seen={};for(var i=0;i<4;i++){var k=o[i].toLowerCase();if(seen[k])return null;seen[k]=1}
  var c=+t.c;if(!(c>=0&&c<4))return null;
  return{k:'mcq',q:q.slice(0,300),o:o,c:c,e:e}}
function tBad(t){ /* yarim to‘ldirilgan savol bormi (muharrirda ogohlantirish uchun) */
  if(!t)return false;if(t.k==='tf')return clean(t.q).length<6;
  return !tClean(t)}

/* ===== to‘rni joylashtirish (kod bajaradi) ===== */
var DIRSETS={b:[[0,1],[1,0]],d:[[0,1],[1,0],[1,1],[-1,1]],r:[[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]]};
var LADDER=[8,10,12,14,16,18,20];
var ALPHA=['A','B','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','X','Y','Z','A','I','O','L','N','R','K','Oʻ','Gʻ'];
function sig(ws){return (ws.words||[]).map(function(w){return normA(w.a)}).join('|')+'#'+(ws.dirs||'d')+'#'+(ws.size||0)}
function genGrid(us,n,dk){
  var dirs=DIRSETS[dk]||DIRSETS.d,order=us.map(function(_,i){return i}).sort(function(a,b){return us[b].length-us[a].length}),g=[],P=[],r,c,k,d,oi;
  for(r=0;r<n;r++){g.push([]);for(c=0;c<n;c++)g[r].push('')}
  for(oi=0;oi<order.length;oi++){
    var i=order[oi],u=us[i],L=u.length,cand=[];
    for(r=0;r<n;r++)for(c=0;c<n;c++)for(d=0;d<dirs.length;d++){
      var dr=dirs[d][0],dc=dirs[d][1],er=r+(L-1)*dr,ec=c+(L-1)*dc;
      if(er<0||er>=n||ec<0||ec>=n)continue;
      var ov=0,ok=true;
      for(k=0;k<L;k++){var ch=g[r+k*dr][c+k*dc];if(ch){if(ch!==u[k]){ok=false;break}ov++}}
      if(ok&&ov<L)cand.push([r,c,dr,dc,ov])}
    if(!cand.length)return null;
    var pick=cand[rnd(cand.length)];
    for(var t=0;t<6;t++){var x=cand[rnd(cand.length)];if(x[4]>pick[4]&&Math.random()<.55)pick=x}
    for(k=0;k<L;k++)g[pick[0]+k*pick[2]][pick[1]+k*pick[3]]=u[k];
    P.push({i:i,r:pick[0],c:pick[1],dr:pick[2],dc:pick[3]})}
  var pool=ALPHA.slice();us.forEach(function(u){u.forEach(function(x){pool.push(x,x)})});
  for(r=0;r<n;r++)for(c=0;c<n;c++)if(!g[r][c])g[r][c]=pool[rnd(pool.length)];
  P.sort(function(a,b){return a.i-b.i});
  return{n:n,g:g,p:P}}
function makeLay(ws){
  var us=(ws.words||[]).map(function(w){return units(w.a)});if(!us.length)return null;
  var mx=0,tot=0;us.forEach(function(u){tot+=u.length;if(u.length>mx)mx=u.length});
  /* tanlangan o‘lcham har doim hurmat qilinadi; sig‘masa keyingi kattaroq o‘lchamga o‘tamiz */
  var first=ws.size?Math.max(ws.size,mx):Math.max(mx,Math.ceil(Math.sqrt(tot*1.7)),8),sizes=[];
  if(ws.size)sizes.push(first);
  LADDER.forEach(function(v){if(v>=first&&sizes.indexOf(v)<0)sizes.push(v)});
  if(!sizes.length)sizes.push(MAXN);
  for(var s=0;s<sizes.length;s++)for(var t=0;t<40;t++){var L=genGrid(us,sizes[s],ws.dirs||'d');if(L){L.sig=sig(ws);return L}}
  return null}
function ensureLay(ws,force){if(force||!ws.lay||ws.lay.sig!==sig(ws)||!ws.lay.g)ws.lay=makeLay(ws);return ws.lay}

/* ===== Word (.docx) ===== */
var jszP=null;
function jszip(){if(window.JSZip)return Promise.resolve(window.JSZip);if(jszP)return jszP;
  return jszP=new Promise(function(ok,no){var s=document.createElement('script');s.src=JSZ;s.onload=function(){ok(window.JSZip)};s.onerror=function(){jszP=null;no(new Error('jszip'))};document.head.appendChild(s)})}
function x(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
var VI='3149D6',GR='69739A',INK='1B2340',OKC='0F9D6B',GOLD='FFD76A',SOFT='DCE3FF',TINT='F1F4FF',LINE='E1E6F4';
var SITE='metodify.uz',SITEURL='https://metodify.uz',PW=9906; /* sahifa ish kengligi (twip) */
function rp(o){o=o||{};var f=o.f||'Calibri';
  return '<w:rPr><w:rFonts w:ascii="'+f+'" w:hAnsi="'+f+'" w:cs="'+f+'"/>'+(o.bold?'<w:b/>':'')+(o.caps?'<w:caps/>':'')+'<w:color w:val="'+(o.col||INK)+'"/>'+(o.sp?'<w:spacing w:val="'+o.sp+'"/>':'')+(o.pos?'<w:position w:val="'+o.pos+'"/>':'')+'<w:sz w:val="'+(o.sz||24)+'"/>'+(o.u?'<w:u w:val="single" w:color="'+(o.uc||'B9C5FF')+'"/>':'')+(o.shd?'<w:shd w:val="clear" w:color="auto" w:fill="'+o.shd+'"/>':'')+'</w:rPr>'}
function run(t,o){return '<w:r>'+rp(o)+'<w:t xml:space="preserve">'+x(t)+'</w:t></w:r>'}
function sym(t,o){o=o||{};o.f='Segoe UI Symbol';return run(t,o)}
function link(t,o,rid){return '<w:hyperlink r:id="'+(rid||'rId5')+'" w:history="1">'+run(t,o)+'</w:hyperlink>'}
function para(runs,o){o=o||{};
  var tabs=(o.tab?'<w:tab w:val="left" w:pos="'+o.tab+'"/>':'')+(o.rtab?'<w:tab w:val="right" w:pos="'+o.rtab+'"/>':'');
  var bd=(o.bdr||o.bdrL||o.bdrB)?'<w:pBdr>'+(o.bdr?'<w:top w:val="single" w:sz="4" w:space="'+(o.bdrS||8)+'" w:color="'+(o.bdr===1?LINE:o.bdr)+'"/>':'')+(o.bdrL?'<w:left w:val="single" w:sz="'+(o.bdrLs||24)+'" w:space="8" w:color="'+o.bdrL+'"/>':'')+(o.bdrB?'<w:bottom w:val="single" w:sz="'+(o.bdrBs||8)+'" w:space="4" w:color="'+o.bdrB+'"/>':'')+'</w:pBdr>':'';
  var ind=o.tab?'<w:ind w:left="'+(o.left||o.tab)+'" w:hanging="'+(o.hang||o.tab)+'"/>':(o.il||o.ir)?'<w:ind w:left="'+(o.il||0)+'" w:right="'+(o.ir||0)+'"/>':'';
  return '<w:p><w:pPr>'+(o.keep?'<w:keepNext/>':'')+bd+(o.shd?'<w:shd w:val="clear" w:color="auto" w:fill="'+o.shd+'"/>':'')+(tabs?'<w:tabs>'+tabs+'</w:tabs>':'')+'<w:spacing w:before="'+(o.b||0)+'" w:after="'+(o.a==null?80:o.a)+'"/>'+ind+(o.c?'<w:jc w:val="center"/>':o.r?'<w:jc w:val="right"/>':'')+(o.tiny?'<w:rPr><w:sz w:val="4"/></w:rPr>':'')+'</w:pPr>'+runs+'</w:p>'}
function drw(rid,id,name,cx,cy){return '<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="'+name+'" descr="'+name+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="'+name+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>'}
/* jadval: cols — ustun kengliklari (twip); cells — {w,in,fill,mar:[t,l,b,r],va} */
function tc(c){return '<w:tc><w:tcPr><w:tcW w:w="'+c.w+'" w:type="dxa"/>'+(c.bd?'<w:tcBorders><w:top w:val="single" w:sz="18" w:color="FFFFFF"/><w:left w:val="single" w:sz="18" w:color="FFFFFF"/><w:bottom w:val="single" w:sz="18" w:color="FFFFFF"/><w:right w:val="single" w:sz="18" w:color="FFFFFF"/></w:tcBorders>':'')+(c.fill?'<w:shd w:val="clear" w:color="auto" w:fill="'+c.fill+'"/>':'')+(c.mar?'<w:tcMar><w:top w:w="'+c.mar[0]+'" w:type="dxa"/><w:left w:w="'+c.mar[1]+'" w:type="dxa"/><w:bottom w:w="'+c.mar[2]+'" w:type="dxa"/><w:right w:w="'+c.mar[3]+'" w:type="dxa"/></w:tcMar>':'')+'<w:vAlign w:val="'+(c.va||'center')+'"/></w:tcPr>'+c.in+'</w:tc>'}
function tbl(cols,rows,ind){var tw=cols.reduce(function(a,b){return a+b},0);
  return '<w:tbl><w:tblPr><w:tblW w:w="'+tw+'" w:type="dxa"/>'+(ind?'<w:tblInd w:w="'+ind+'" w:type="dxa"/>':'')+'<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>'+cols.map(function(c){return '<w:gridCol w:w="'+c+'"/>'}).join('')+'</w:tblGrid>'+rows.map(function(r){return '<w:tr><w:trPr><w:cantSplit/></w:trPr>'+r.map(tc).join('')+'</w:tr>'}).join('')+'</w:tbl>'}
function rrect(g,X,Y,w,h,r){g.beginPath();g.moveTo(X+r,Y);g.arcTo(X+w,Y,X+w,Y+h,r);g.arcTo(X+w,Y+h,X,Y+h,r);g.arcTo(X,Y+h,X,Y,r);g.arcTo(X,Y,X+w,Y,r);g.closePath()}
function gridCanvas(ws,withKey){
  var lay=ensureLay(ws),n=lay.n,cs=64,cv=document.createElement('canvas');cv.width=n*cs;cv.height=n*cs;
  var g=cv.getContext('2d'),F='"Segoe UI",Calibri,Arial,sans-serif';
  g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);
  if(withKey)lay.p.forEach(function(p,k){var len=units(ws.words[p.i].a).length,x1=(p.c+.5)*cs,y1=(p.r+.5)*cs,x2=(p.c+(len-1)*p.dc+.5)*cs,y2=(p.r+(len-1)*p.dr+.5)*cs;
    g.save();g.globalAlpha=.42;g.strokeStyle=COL[k%COL.length];g.lineWidth=cs*.74;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.restore()});
  g.strokeStyle='#D5DBF5';g.lineWidth=2;
  for(var i=0;i<=n;i++){g.beginPath();g.moveTo(i*cs,0);g.lineTo(i*cs,n*cs);g.stroke();g.beginPath();g.moveTo(0,i*cs);g.lineTo(n*cs,i*cs);g.stroke()}
  g.fillStyle='#1B2340';g.textAlign='center';g.textBaseline='middle';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++){var ch=lay.g[r][c];g.font='600 '+Math.round(cs*(ch.length>1?.42:.54))+'px '+F;g.fillText(ch,c*cs+cs/2,r*cs+cs/2+2)}
  return{cv:cv,n:n}}
/* QR-kod: saytga havola (qrcode.js app.html da yuklanadi). Oq “jim zona” bilan — ko‘k fonda ham skanerlanadi */
function qrPng(){
  try{if(typeof qrcode!=='function')return Promise.resolve(null);
    var q=qrcode(0,'M');q.addData(SITEURL);q.make();var m=q.getModuleCount(),px=14,qz=4,tot=(m+qz*2)*px,cv=document.createElement('canvas');cv.width=cv.height=tot;
    var g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,tot,tot);g.fillStyle='#1B2340';
    for(var r=0;r<m;r++)for(var c=0;c<m;c++)if(q.isDark(r,c))g.fillRect((c+qz)*px,(r+qz)*px,px,px);
    return new Promise(function(ok){cv.toBlob(function(b){if(!b)return ok(null);b.arrayBuffer().then(ok,function(){ok(null)})},'image/png')})}
  catch(e){return Promise.resolve(null)}}

/* nazorat savollari turi: qisqa belgi */
function kindsOf(W){var m=0,t=0;W.forEach(function(w){if(w.t){if(w.t.k==='mcq')m++;else t++}});return{m:m,t:t}}
function kindLab(K){return K.m&&K.t?'test + to’g’ri / noto’g’ri':K.m?'test':K.t?'to’g’ri / noto’g’ri':'savolsiz'}

/* oxirgi sahifadagi reklama bloki: matn + QR */
function promoX(hasQr){
  var tw=hasQr?7400:PW,t=
    para(run('Bunday topshiriqlarni o’zingiz tuzing',{bold:1,sz:18,col:VI,caps:1,sp:20}),{a:30})
   +para(run('Darslarni interaktiv metodlar bilan samarali o’tkazing',{bold:1,sz:28,col:INK}),{a:50})
   +para(run('So’z qidiruv  ·  Krossvord  ·  Jonli viktorina  ·  AI test  ·  AI taqdimot',{sz:19,col:GR}),{a:110})
   +para(link(' '+SITE+' ',{bold:1,sz:28,col:INK,shd:GOLD},'rId5'),{a:0});
  var cells=[{w:tw,fill:TINT,mar:[170,300,170,200],in:t}];
  if(hasQr)cells.push({w:PW-tw,fill:TINT,mar:[130,100,130,100],in:para('<w:r>'+rp({})+drw('rId4',4,'metodify.uz QR',900000,900000)+'</w:r>',{c:1,a:20})+para(run('Skanerlang',{bold:1,sz:17,col:GR}),{c:1,a:0})});
  return tbl(hasQr?[tw,PW-tw]:[tw],[cells])}

/* atamalar ro‘yxati (3 ustun): ta’rifsiz varaqda asosiy ko‘rsatma, ta’rifli “+ ro‘yxat” da qo‘shimcha */
function bankX(W,withKey){
  var items=W.map(function(w){return{a:w.a,n:units(w.a).length}});
  items.sort(function(p,q){return p.a<q.a?-1:p.a>q.a?1:0});
  var cw=Math.floor(PW/3),rows=[];
  for(var i=0;i<items.length;i+=3){var r=[];
    for(var j=0;j<3;j++){var it=items[i+j];
      r.push({w:j<2?cw:PW-2*cw,fill:it?TINT:null,bd:1,mar:[90,150,90,60],in:para(it?sym('☐  ',{sz:22,col:VI})+run(it.a,{bold:1,sz:22,sp:12})+run('  '+it.n+' harf',{sz:17,col:'8A93B4'}):'',{a:0})})}
    rows.push(r)}
  return tbl([cw,cw,PW-2*cw],rows)}

function docxXml(title,ws,withKey,G){
  var body=[],W=ws.words,nq=W.filter(function(w){return w.t}).length,K=kindsOf(W),defs=ws.show!=='a',bank=ws.show==='qa'||ws.show==='a';
  body.push(para(run(title,{bold:1,sz:42,col:VI}),{c:1,a:120,b:0}));
  if(withKey)body.push(para(run('Javoblar bilan  ·  o’qituvchi uchun',{sz:20,col:GR}),{c:1,a:140}));
  if(!withKey)body.push(para(run('Ism: ______________________      Ball: ________',{sz:22}),{c:1,a:120}));
  body.push(para('<w:r>'+rp({})+drw('rId2',1,'So’z qidiruv',G.gm.cx,G.gm.cy)+'</w:r>',{c:1,b:260,a:140}));
  if(defs){
    body.push(para(run('Ta’riflar',{bold:1,sz:28,col:VI}),{b:140,a:100,keep:1,bdrB:LINE,bdrBs:6}));
    W.forEach(function(w,i){body.push(para(run((i+1)+'.',{bold:1,sz:23,col:VI})+'<w:r>'+rp({sz:23})+'<w:tab/></w:r>'+run(w.q,{sz:23})+run('   ('+units(w.a).length+' harf)',{sz:19,col:'8A93B4'})+(withKey?run('   →  '+w.a,{bold:1,sz:23,col:OKC}):''),{tab:520,a:80}))});
    if(bank&&!withKey){body.push(para(run('Atamalar ro’yxati',{bold:1,sz:24,col:VI}),{b:120,a:80,keep:1}));body.push(bankX(W))}
  }else{
    body.push(para(run('Topilishi kerak bo’lgan atamalar',{bold:1,sz:28,col:VI}),{b:140,a:100,keep:1,bdrB:LINE,bdrBs:6}));
    body.push(bankX(W));body.push(para('',{a:60}));
    if(withKey){body.push(para(run('O’qituvchi uchun ta’riflar',{bold:1,sz:24,col:VI}),{b:100,a:80,keep:1}));
      W.forEach(function(w,i){body.push(para(run((i+1)+'.',{bold:1,sz:21,col:VI})+'<w:r>'+rp({sz:21})+'<w:tab/></w:r>'+run(w.a,{bold:1,sz:21,col:OKC})+run('  —  '+w.q,{sz:21}),{tab:520,a:60}))})}}
  if(nq){
    body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    body.push(para(run('Nazorat savollari',{bold:1,sz:34,col:VI})+run('   '+kindLab(K).toUpperCase()+'  ',{bold:1,sz:17,col:VI,shd:'E4EAFF',sp:10}),{a:40,bdrB:VI,bdrBs:12,keep:1}));
    var first=true;
    W.forEach(function(w,i){var t=w.t;if(!t)return;
      body.push(para(run((i+1)+'.',{bold:1,sz:23,col:VI})+'<w:r>'+rp({sz:23})+'<w:tab/></w:r>'+run(t.q,{bold:1,sz:23}),{tab:520,a:50,keep:1,b:first?0:90,bdr:first?0:1,bdrS:6}));
      first=false;
      if(t.k==='mcq'){
        var short=t.o.every(function(o){return o.length<=34});
        var opt=function(o,k){var yes=withKey&&k===t.c;return run(String.fromCharCode(65+k)+')  ',{bold:1,sz:22,col:VI})+run(o+(yes?'   (to’g’ri javob)':''),{sz:22,bold:yes,col:yes?OKC:INK})};
        if(short){var hw=Math.floor((PW-520)/2);
          body.push(tbl([hw,PW-520-hw],[[0,1].map(function(c){return{w:c?PW-520-hw:hw,va:'top',in:para(opt(t.o[c*2],c*2),{a:30})+para(opt(t.o[c*2+1],c*2+1),{a:30})}})],520))}
        else t.o.forEach(function(o,k){body.push(para(opt(o,k),{tab:900,left:900,hang:380,a:30}))})}
      else body.push(para(sym('☐',{sz:24,col:withKey&&t.c?OKC:VI})+run(' To’g’ri',{sz:22,bold:withKey&&t.c,col:withKey&&t.c?OKC:INK})+run('          ',{sz:22})+sym('☐',{sz:24,col:withKey&&!t.c?OKC:VI})+run(' Noto’g’ri',{sz:22,bold:withKey&&!t.c,col:withKey&&!t.c?OKC:INK})+(withKey?run('      Javob:  '+(t.c?'To’g’ri':'Noto’g’ri'),{sz:22,bold:1,col:OKC}):''),{il:520,a:30}));
      if(withKey&&t.e)body.push(para(run('Izoh: '+t.e,{sz:19,col:GR}),{il:520,a:30}));
    });}
  body.push(para('',{a:0,b:200,tiny:1}));
  body.push(promoX(G.qr));
  body.push(para('',{a:0,tiny:1}));
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document '+NS+'><w:body>'+body.join('')+'<w:sectPr><w:footerReference w:type="default" r:id="rId1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="1000" w:bottom="1200" w:left="1000" w:header="400" w:footer="450" w:gutter="0"/></w:sectPr></w:body></w:document>'}
function footerXml(hasLogo){
  var logo=hasLogo?'<w:hyperlink r:id="rId2"><w:r>'+rp({pos:-8})+drw('rId1',2,'Metodify',230000,230000)+'</w:r></w:hyperlink>'+run('  ',{sz:21}):'';
  var lk='<w:hyperlink r:id="rId2"><w:r>'+rp({bold:1,sz:21,col:VI,u:1})+'<w:t>metodify.uz</w:t></w:r></w:hyperlink>';
  var pg='<w:r>'+rp({sz:19,col:GR})+'<w:t xml:space="preserve">Sahifa </w:t></w:r><w:fldSimple w:instr=" PAGE "><w:r>'+rp({sz:19,col:GR,bold:1})+'<w:t>1</w:t></w:r></w:fldSimple>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr '+NS+'>'+para(logo+lk+run('  —  darslaringizni yanada qiziqarli o’tkazing',{sz:19,col:GR})+'<w:r>'+rp({sz:19})+'<w:tab/></w:r>'+pg,{rtab:PW,bdr:1,a:0})+'</w:ftr>'}
function getLogo(){
  var ld=function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()})};
  return ld('/icon-192.png').catch(function(){return ld(SITEURL+'/icon-192.png')}).catch(function(){return null})}
async function makeDocx(title,ws,withKey){
  var Z=await jszip(),z=new Z(),G=gridCanvas(ws,withKey),hasQ=ws.words.some(function(w){return w.t}),sz=Math.min(hasQ?640:520,Math.floor((hasQ?5000000:4400000)/(635*G.n))),gm={cx:G.n*sz*635,cy:G.n*sz*635};
  var png=await new Promise(function(ok){G.cv.toBlob(ok,'image/png')});if(!png)throw new Error('png');
  var gbuf=await png.arrayBuffer(),logo=await getLogo(),qr=await qrPng(),RT='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+RT+'officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+RT+'footer" Target="footer1.xml"/><Relationship Id="rId2" Type="'+RT+'image" Target="media/grid.png"/>'+(qr?'<Relationship Id="rId4" Type="'+RT+'image" Target="media/qr.png"/>':'')+'<Relationship Id="rId5" Type="'+RT+'hyperlink" Target="'+SITEURL+'" TargetMode="External"/></Relationships>');
  z.file('word/_rels/footer1.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+(logo?'<Relationship Id="rId1" Type="'+RT+'image" Target="media/logo.png"/>':'')+'<Relationship Id="rId2" Type="'+RT+'hyperlink" Target="'+SITEURL+'" TargetMode="External"/></Relationships>');
  z.file('word/media/grid.png',gbuf);if(logo)z.file('word/media/logo.png',logo);if(qr)z.file('word/media/qr.png',qr);
  z.file('word/document.xml',docxXml(title,ws,withKey,{gm:gm,logo:!!logo,qr:!!qr}));
  z.file('word/footer1.xml',footerXml(!!logo));
  return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
function saveBlob(b,name){var a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500)}
function fname(t){return (String(t||'so’z qidiruv').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60)||'so’z qidiruv')}

/* ===== uslublar ===== */
var CSS=`#ws{--bl:#4B6BFF;--bl2:#3149D6;--vi:#8A63F5;--ink:#1B2150;--mu:#6B7199;--ln:#E3E7F8;--soft:#EEF1FF;--ai:linear-gradient(135deg,#5B7CFF 0%,#8A63F5 58%,#C46BEA 100%);position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;font-family:Nunito,system-ui,sans-serif;font-weight:600;color:var(--ink);background:#F3F5FF;overflow:hidden;text-align:left;color-scheme:light}#ws[hidden]{display:none}
html.ws-open body>*:not(#ws){visibility:hidden!important}
#ws [hidden]{display:none!important}
#ws button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;margin:0;padding:0;text-transform:none;letter-spacing:0;min-width:0;min-height:0}#ws button:disabled{opacity:.5;cursor:default}
#ws :focus-visible{outline:3px solid #FFC53D;outline-offset:2px}
#ws .sv{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
#ws .hd{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#fff;border-bottom:1px solid var(--ln);min-height:60px;box-sizing:border-box;flex:none;padding-top:max(10px,env(safe-area-inset-top))}
#ws .hd b{flex:1;min-width:0;font-family:"Baloo 2",Nunito,sans-serif;font-size:18px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ws .ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--soft);color:var(--ink);flex:none}
#ws .pri{background:var(--bl);color:#fff;font-weight:800;border-radius:13px;padding:10px 18px;box-shadow:0 3px 0 var(--bl2);display:inline-flex;align-items:center;justify-content:center;gap:7px;font-size:15px}#ws .pri:active:not(:disabled){transform:translateY(2px);box-shadow:0 1px 0 var(--bl2)}
#ws .sec{background:#fff;color:var(--bl2);border:1.5px solid var(--ln);font-weight:800;border-radius:13px;padding:9px 14px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font-size:14.5px}
#ws .bd{flex:1;min-height:0;overflow:auto;padding:14px 14px calc(40px + env(safe-area-inset-bottom));max-width:720px;width:100%;margin:0 auto;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;-webkit-overflow-scrolling:touch}#ws .bd>*{flex:none}
#ws .cd{background:#fff;border:1.5px solid var(--ln);border-radius:18px;padding:14px}
#ws h3{font-family:"Baloo 2",Nunito,sans-serif;font-size:17px;font-weight:700;margin:0}
#ws .hint{color:var(--mu);font-size:13px;line-height:1.45;font-weight:600}
#ws .lb{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;font-size:12.5px;font-weight:800;color:var(--mu);margin-bottom:6px}#ws .lb em{font-style:normal;font-weight:600;opacity:.85}
#ws input,#ws textarea,#ws select{font:inherit;font-weight:600;font-size:15px;color:var(--ink);background:#F7F8FF;border:1.5px solid var(--ln);border-radius:12px;padding:10px 12px;width:100%;box-sizing:border-box;margin:0}
#ws textarea{resize:none;overflow:hidden;min-height:44px;line-height:1.4}
#ws input::placeholder,#ws textarea::placeholder{color:#9AA1C8;font-weight:600}
#ws input:focus,#ws textarea:focus{border-color:var(--bl);outline:0;box-shadow:0 0 0 3px rgba(75,107,255,.15);background:#fff}
#ws .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#ws .sg{display:flex;gap:2px;background:var(--soft);border-radius:12px;padding:3px}
#ws .sg button{flex:1;padding:8px 6px;border-radius:9px;font-weight:800;font-size:13.5px;color:var(--mu);line-height:1.15;min-width:0}
#ws .sg button.on{background:#fff;color:var(--bl2);box-shadow:0 1px 4px rgba(27,33,80,.16)}
#ws .msg{font-weight:700;font-size:13px;margin-top:8px;color:var(--bl2);line-height:1.4}#ws .msg:empty{display:none}#ws .msg.err{color:#D2432F}
#ws .nm{padding:12px 14px}#ws .nm .lb{margin-bottom:4px}
#ws .nm input{background:transparent;border:0;padding:4px 0;font-family:"Baloo 2",Nunito,sans-serif;font-size:19px;font-weight:700;border-radius:0;box-shadow:none}#ws .nm input:focus{box-shadow:none;background:transparent}
#ws .ai{padding:0;overflow:hidden}
#ws .aih2{display:flex;align-items:center;gap:12px;padding:14px 14px 0}#ws .aih2 .orb{width:36px;height:36px}#ws .aih2 .aht b{font-family:"Baloo 2",Nunito,sans-serif;font-size:17px;font-weight:700}#ws .aih:disabled{opacity:1}#ws .aih{display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;text-align:left;background:linear-gradient(135deg,rgba(91,124,255,.09),rgba(138,99,245,.11) 60%,rgba(255,122,182,.09))}
#ws .orb{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;background:var(--ai);animation:wsorb 2.6s ease-out infinite}#ws .orb .sv{stroke:none}
#ws .aht{flex:1;min-width:0}#ws .aht b{display:block;font-size:15.5px}#ws .aht small{display:block;color:var(--mu);font-size:12.5px;font-weight:600;line-height:1.3}
#ws .cv{color:var(--mu);transition:transform .2s;width:18px;height:18px}
#ws .wr.op .cv,#ws .aih[aria-expanded=true] .cv,#ws .tgl[aria-expanded=true] .cv{transform:rotate(180deg)}
#ws .aib2{padding:12px 14px 14px;display:grid;gap:14px;animation:wsin .2s ease-out}
#ws .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#ws .gw2{grid-template-columns:minmax(0,.85fr) minmax(0,1.6fr)}
#ws .hint#ws-qh{margin-top:-6px}
#ws .gw1{grid-template-columns:1fr}
#ws #ws-qt{display:grid;grid-template-columns:1fr 1fr;gap:3px}#ws #ws-df{display:grid;grid-template-columns:1fr 1fr;gap:3px}#ws #ws-qt button,#ws #ws-df button{white-space:nowrap;font-size:13.5px;padding:10px 4px}
@media(min-width:560px){#ws #ws-qt{grid-template-columns:repeat(4,auto)}#ws #ws-qt button{padding:10px 12px}}
@media(max-width:520px){#ws .g2,#ws .gw2{grid-template-columns:1fr}}
#ws .dz{text-align:left;display:flex;align-items:center;gap:14px;border:2px dashed #C5CEF5;border-radius:16px;padding:16px;background:#F7F8FF;cursor:pointer;transition:border-color .15s,background .15s}#ws .dz:hover{border-color:var(--bl);background:#F0F3FF}#ws .dz .di{flex:none;width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:var(--soft);color:var(--bl2)}#ws .dz .di .sv{width:24px;height:24px}#ws .dz b{display:block;font-size:15px}#ws .dz small{display:block;color:var(--mu);font-size:12.5px;line-height:1.35;font-weight:600}#ws .dz+.chips{margin-top:8px}
#ws .acts{display:flex;gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid var(--ln)}#ws .acts .pri{flex:1;padding:12px}#ws .acts .sec{padding:11px 14px}
#ws .fr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#ws .tb{display:inline-flex;align-items:center;gap:6px;color:var(--bl2);font-weight:800;font-size:14px;padding:8px 12px;border-radius:11px;background:var(--soft);cursor:pointer}
#ws .chips{display:flex;flex-wrap:wrap;gap:6px;min-width:0}
#ws .fc{display:inline-flex;align-items:center;gap:2px;background:var(--soft);border-radius:999px;padding:3px 4px 3px 11px;font-size:12.5px;font-weight:700;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ws .fc.err{background:#FFE9E4;color:#B3321F}
#ws .fc button{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;opacity:.6}#ws .fc .sv{width:13px;height:13px}
#ws .ai-go{background:var(--ai);box-shadow:0 3px 0 #5B3FC4;width:100%;padding:12px;font-size:15.5px}#ws .ai-go:active:not(:disabled){box-shadow:0 1px 0 #5B3FC4}#ws .ai-go .sv{stroke:none}
#ws .aib{padding:8px 14px 18px;display:grid;gap:14px;justify-items:center;animation:wsin .2s ease-out}
#ws .aig{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;width:100%;max-width:290px}
#ws .aig i{aspect-ratio:1;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:13px;border-radius:7px;background:#F1F3FF;color:#8E96C4;animation:wsdim 2.4s ease-in-out infinite;animation-delay:calc(var(--d)*.2s)}
#ws .aig i.h{animation:wshl 3.2s ease-in-out infinite;animation-delay:calc(var(--d)*.2s)}#ws .aig i.h2{animation:wshl2 3.2s ease-in-out infinite;animation-delay:calc(var(--d)*.2s + .5s)}
#ws .ait{text-align:center}#ws .ait b{display:block;font-size:15.5px}#ws .ait small{display:block;color:var(--mu);font-size:12.5px}
#ws .aibar{width:100%;max-width:290px;height:6px;border-radius:99px;background:var(--soft);overflow:hidden}
#ws .aibar i{display:block;height:100%;width:8%;border-radius:99px;background:var(--ai);transition:width .9s ease;position:relative;overflow:hidden}
#ws .aibar i::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.65),transparent);animation:wsshine 1.3s linear infinite}
#ws .ais{list-style:none;margin:0;padding:0;display:grid;gap:8px;width:100%;max-width:290px}
#ws .ais li{display:flex;gap:10px;align-items:center;font-size:13.5px;color:#9AA1C8;font-weight:700;transition:color .3s}#ws .ais li.n{color:var(--ink)}#ws .ais li.d{color:var(--mu)}
#ws .ais .s{width:20px;height:20px;flex:none;display:grid;place-items:center;border-radius:50%}
#ws .ais li .s::before{content:"";width:7px;height:7px;border-radius:50%;background:#D2D7F0}
#ws .ais li.n .s::before{width:16px;height:16px;background:none;border:2.5px solid #DDD5FB;border-top-color:var(--vi);animation:wsp .8s linear infinite}
#ws .ais li.d .s{background:var(--vi)}#ws .ais li.d .s::before{content:"✓";width:auto;height:auto;background:none;color:#fff;font-size:12px;font-weight:800;border-radius:0}
#ws .sh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 10px}
#ws .sh h3{display:flex;align-items:center;gap:8px}
#ws .chip{font-family:Nunito,sans-serif;font-size:12px;font-weight:800;color:var(--bl2);background:var(--soft);border-radius:999px;padding:3px 10px}#ws .chip.w{color:#B25A00;background:#FFF1E0}
#ws .note{display:flex;gap:9px;align-items:flex-start;background:linear-gradient(135deg,rgba(91,124,255,.1),rgba(138,99,245,.12));border-radius:14px;padding:10px 12px;margin-bottom:10px;font-size:13.5px;color:#4B3FA6;font-weight:700;line-height:1.4;animation:wsin .25s ease-out}#ws .note .sv{width:17px;height:17px;stroke:none;margin-top:1px;color:var(--vi)}
#ws #ws-w{display:grid;gap:8px}
#ws .emp{border:1.5px dashed #C9D1F4;border-radius:18px;padding:22px 16px;text-align:center;display:grid;gap:6px;justify-items:center;color:var(--mu);font-size:13.5px}#ws .emp b{color:var(--ink);font-size:15.5px}#ws .emp .sec{margin-top:8px}
#ws .wr{background:#fff;border:1.5px solid var(--ln);border-radius:16px;overflow:hidden;transition:border-color .15s,box-shadow .15s}
#ws .wr.op{border-color:#B9C5FF;box-shadow:0 6px 18px rgba(75,107,255,.1)}#ws .wr.bad:not(.op){border-color:#FFC9A8}
#ws .wh{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;text-align:left}
#ws .wn{flex:none;width:28px;height:28px;border-radius:9px;background:var(--soft);color:var(--bl2);display:grid;place-items:center;font-size:13px;font-weight:800}
#ws .wt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
#ws .wt b{font-size:15px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ws .wt b i{font-style:normal;text-transform:none;letter-spacing:0;color:#9AA1C8;font-weight:700}
#ws .wt small{font-size:12.5px;color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
#ws .wb{flex:none;font-size:11.5px;font-weight:800;color:#6F45E0;background:#F1EBFF;border-radius:999px;padding:3px 9px}
#ws .wf{flex:none;width:20px;height:20px;border-radius:50%;background:#FFE9D6;color:#B25A00;display:grid;place-items:center;font-size:12px;font-weight:800}
#ws .wbd{padding:2px 12px 14px;display:grid;gap:14px;animation:wsin .18s ease-out}
#ws .tl{font-weight:800;letter-spacing:.04em;text-transform:uppercase}
#ws .opt{display:flex;gap:8px;align-items:center;margin-top:7px}#ws .opt input[type=radio]{width:22px;height:22px;flex:none;accent-color:var(--bl);padding:0;margin:0}
#ws .wr.nw{animation:wspop .45s cubic-bezier(.2,.9,.3,1.1) both,wsglow 1.8s ease-out both;animation-delay:calc(var(--i)*.09s)}
#ws .wfoot{display:flex;justify-content:flex-end}
#ws .del{display:inline-flex;align-items:center;gap:6px;color:#D2432F;font-weight:800;font-size:13.5px;padding:7px 10px;border-radius:10px}#ws .del:active{background:#FFE9E4}#ws .del .sv{width:17px;height:17px}
#ws .sk{display:flex;gap:10px;align-items:center;background:#fff;border:1.5px solid var(--ln);border-radius:16px;padding:12px;animation:wssk 1.6s ease-in-out infinite;animation-delay:calc(var(--i)*.12s)}
#ws .sk i{display:block;border-radius:8px;background:linear-gradient(90deg,#EEF1FF 0%,#E2D9FF 45%,#EEF1FF 90%);background-size:200% 100%;animation:wssh 1.4s linear infinite}
#ws .sk .a{width:28px;height:28px;flex:none}#ws .sk span{flex:1;display:grid;gap:7px}#ws .sk .b{height:12px;width:34%}#ws .sk .c{height:10px;width:70%}
#ws .pch{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}#ws .pch h3{display:flex;flex-direction:column;gap:0}#ws .pch h3 small{font-family:Nunito,sans-serif;font-size:12.5px;color:var(--mu);font-weight:700}
#ws .ib2{display:flex;gap:6px}#ws .ib{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:var(--soft);color:var(--bl2)}
#ws .pv{display:grid;justify-content:center;background:#E9EDFB;border-radius:16px;padding:14px 10px}
#ws .pvp{background:#fff;border-radius:10px;padding:16px 14px 18px;box-shadow:0 4px 18px rgba(49,73,214,.14);display:grid;gap:12px;justify-items:center;max-width:100%;overflow-x:auto}
#ws .pvt{font-family:"Baloo 2",Nunito,sans-serif;font-weight:800;font-size:17px;color:var(--bl2);text-align:center}
#ws .pvg{display:grid;background:#fff;border:1.5px solid #C5CEF2;border-radius:6px;overflow:hidden;position:relative;user-select:none}
#ws .pvg i{display:grid;place-items:center;font-style:normal;font-weight:800;color:var(--ink);border:.5px solid #DDE3F8;box-sizing:border-box;line-height:1}
#ws .pvg i.k{background:#FFE48A;color:#3A2E00}
#ws .tgl{display:flex;align-items:center;gap:10px;width:100%;margin-top:14px;padding-top:12px;border-top:1px solid var(--ln);text-align:left}
#ws .tgl>span:not(.ib){flex:1;min-width:0}#ws .tgl b{display:block;font-size:14.5px}#ws .tgl small{display:block;color:var(--mu);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ws .stb{display:grid;gap:12px;padding-top:12px;animation:wsin .18s ease-out}
#ws .bar{position:fixed;left:0;right:0;bottom:0;background:rgba(255,255,255,.96);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-top:1px solid var(--ln);padding:10px 14px max(10px,env(safe-area-inset-bottom));z-index:5}
#ws .bi{max-width:720px;margin:0 auto;display:flex;gap:10px}#ws .bi .pri{flex:1;padding:12px}#ws .bi .sec{padding:11px 14px}
#ws .wm{position:relative}
#ws .pop{position:absolute;bottom:calc(100% + 10px);left:0;z-index:6;min-width:240px;background:#fff;border:1.5px solid var(--ln);border-radius:16px;box-shadow:0 12px 32px rgba(27,33,80,.18);padding:6px;display:grid;gap:2px;animation:wsin .15s ease-out}
#ws .pop button{text-align:left;padding:10px 12px;border-radius:11px}#ws .pop button:hover{background:var(--soft)}#ws .pop b{display:block;font-size:14px}#ws .pop small{color:var(--mu);font-size:12.5px;font-weight:600}
@keyframes wsin{from{opacity:0;transform:translateY(-4px)}}
@keyframes wsp{to{transform:rotate(360deg)}}
@keyframes wsorb{0%{box-shadow:0 0 0 0 rgba(138,99,245,.45)}70%,100%{box-shadow:0 0 0 14px rgba(138,99,245,0)}}
@keyframes wspop{from{opacity:0;transform:translateY(10px) scale(.97)}}
@keyframes wsglow{0%{box-shadow:0 0 0 3px rgba(138,99,245,.5);border-color:#B9A4FF}100%{box-shadow:0 0 0 0 rgba(138,99,245,0)}}
@keyframes wssk{50%{opacity:.6}}
@keyframes wssh{to{background-position:-200% 0}}
@keyframes wsshine{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
@keyframes wsdim{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes wshl{0%,8%{background:#F1F3FF;color:#8E96C4;transform:none;opacity:1}18%,62%{background:#5B7CFF;color:#fff;transform:scale(1.1);opacity:1}78%,100%{background:#F1F3FF;color:#8E96C4;transform:none;opacity:1}}
@keyframes wshl2{0%,8%{background:#F1F3FF;color:#8E96C4;transform:none;opacity:1}18%,62%{background:#A06BF0;color:#fff;transform:scale(1.1);opacity:1}78%,100%{background:#F1F3FF;color:#8E96C4;transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){#ws *,#ws *::before,#ws *::after{animation-duration:.01ms!important;animation-iteration-count:1!important}}
/* o‘ynash */
#ws.dark{background:#10142F;color:#fff;color-scheme:dark}
#ws.dark .hd{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.12)}
#ws.dark .ic{background:rgba(255,255,255,.12);color:#fff}
#ws .pl{display:flex;flex-direction:column;height:100%;min-height:0}
#ws .pst{display:flex;gap:6px;flex:none}#ws .pst span{background:rgba(255,255,255,.13);border-radius:999px;padding:5px 10px;font-weight:800;font-size:13px;white-space:nowrap}
#ws .pm{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:10px;overflow:auto;align-items:center}
@media(min-width:900px){#ws .pm{flex-direction:row;align-items:flex-start;justify-content:center;gap:22px;padding:16px}}
#ws .gw{position:relative;flex:none;touch-action:none;user-select:none;-webkit-user-select:none}
@media(max-width:899px){#ws .gw{position:sticky;top:0;z-index:3;box-shadow:0 0 0 10px #10142F}}
#ws .wg{display:grid;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.35);cursor:crosshair}
#ws .wc{display:grid;place-items:center;color:var(--ink);font-weight:800;border:1px solid #ECEFFC;box-sizing:border-box;font-size:calc(var(--s)*.52);line-height:1}
#ws .wc.wml{font-size:calc(var(--s)*.34)}
#ws .wc.f{color:var(--ink)}
#ws svg.ov2{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:14px}
#ws .cl{flex:1 1 auto;min-width:0;width:100%;max-width:560px;display:flex;flex-direction:column;gap:7px}
#ws .ci{display:flex;gap:9px;align-items:flex-start;background:rgba(255,255,255,.09);border:2px solid transparent;border-radius:14px;padding:9px 11px;font-size:15px;line-height:1.4}
#ws .ci .n{flex:none;width:24px;height:24px;border-radius:8px;background:rgba(255,255,255,.16);display:grid;place-items:center;font-size:13px;font-weight:800}
#ws .ci.d{background:rgba(91,124,255,.2);border-color:var(--c,#5B7CFF)}
#ws .ci.d .n{background:var(--c,#5B7CFF);color:#10142F}
#ws .ci .tm2{display:block;font-weight:800;letter-spacing:.05em;color:#B6C3FF}
#ws .ci .pt{margin-left:auto;flex:none;font-weight:800;font-size:13px;white-space:nowrap;color:#FFD76A}
#ws .ci .ln{display:block;color:rgba(255,255,255,.62);font-size:12.5px}
#ws .lst{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:2px}
#ws .lst span{background:rgba(255,255,255,.12);border-radius:9px;padding:3px 9px;font-weight:800;font-size:13px;letter-spacing:.04em}
#ws .lst span.d{text-decoration:line-through;opacity:.45}
#ws .ov{position:absolute;inset:0;z-index:8;background:rgba(10,14,40,.8);display:grid;place-items:center;padding:14px;backdrop-filter:blur(6px);overflow:auto}
#ws .bx{background:#fff;color:var(--ink);border-radius:24px;padding:20px;max-width:520px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.45);box-sizing:border-box}
#ws .bx .big{font-size:44px;text-align:center}#ws .bx h2{font-size:22px;text-align:center;margin:4px 0 8px}
#ws .fnd{text-align:center;font-weight:800;color:var(--bl2);font-size:14px;letter-spacing:.02em}
#ws .fnd b{display:block;font-size:26px;letter-spacing:.08em;color:var(--ink);margin-top:2px}
#ws .qq{font-size:18px;font-weight:800;line-height:1.4;margin:12px 0}
#ws .ob{display:flex;flex-direction:column;gap:8px}
#ws .ob button{text-align:left;padding:12px 14px;border-radius:14px;background:#F3F5FF;border:2px solid var(--ln);font-weight:700;font-size:15.5px;line-height:1.35}
#ws .ob.tf{flex-direction:row}#ws .ob.tf button{flex:1;text-align:center;font-weight:800;padding:16px 8px;font-size:17px}
#ws .ob button:active:not(:disabled){transform:scale(.98)}
#ws .ob button.ok{background:#D7F6E6;border-color:#22B573;color:#0A5C38}
#ws .ob button.no{background:#FFE1DC;border-color:#E5604D;color:#8C1F12}
#ws .ob button:disabled{opacity:1}#ws .ob button:disabled:not(.ok):not(.no){opacity:.5}
#ws .rs{margin-top:12px;padding:11px 13px;border-radius:14px;font-weight:700;font-size:14.5px;line-height:1.45}
#ws .rs.ok{background:#D7F6E6;color:#0A5C38}#ws .rs.no{background:#FFF0D2;color:#7A4B00}
#ws .rs small{display:block;font-weight:600;margin-top:4px;opacity:.85}
#ws .stt{display:flex;gap:8px;justify-content:center;margin:14px 0}
#ws .stt div{background:#F3F5FF;border-radius:14px;padding:10px 14px;text-align:center;min-width:80px}#ws .stt b{display:block;font-size:22px}#ws .stt small{color:var(--mu);font-weight:700}
#ws .mis{margin-top:6px;text-align:left;font-size:14px}#ws .mis div{padding:7px 0;border-top:1px dashed var(--ln)}
#ws .toast{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);background:#10142F;color:#fff;padding:9px 16px;border-radius:14px;font-weight:800;z-index:9;border:2px solid #5B7CFF;white-space:nowrap}
#ws .shake{animation:wsk .35s}@keyframes wsk{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
#ws .an{padding:14px;overflow:auto;flex:1}#ws .an .cd{max-width:760px;margin:0 auto 12px}
/* animatsiyalar va yangi dizayn */
#ws .lbc .wsl-row{background:#F3F5FF;color:#1B2150;border-left-color:#C5CEF2}#ws .lbc .wsl-row.top1{background:linear-gradient(90deg,#FFF0C2,#F3F5FF);border-left-color:#FFC53D}#ws .lbc .wsl-row.me{background:#FFF1C9;box-shadow:inset 0 0 0 2px #FFC53D}#ws .lbc .wsl-rb i{background:#DDE3F8}#ws .lbc .wsl-rb u{background:linear-gradient(90deg,#12B5A6,#4B6BFF)}#ws .lbc .wsl-rn em{color:#D98A00}#ws .lbc .wsl-rn small,#ws .lbc .wsl-rf small{color:#6B7199}#ws .lbc .wsl-mut{color:#6B7199;text-align:center}#ws .lbc.na .wsl-row{animation:none}

#ws .ov{animation:wsfade .25s ease-out}#ws .bx{animation:wsup .42s cubic-bezier(.2,1.25,.3,1)}
@keyframes wsfade{from{opacity:0}}@keyframes wsup{from{opacity:0;transform:translateY(28px) scale(.94)}}
#ws .wc.f{background:color-mix(in srgb,var(--c,#5B7CFF) 32%,#fff);animation:wsfp .6s cubic-bezier(.3,1.8,.5,1) both;animation-delay:calc(var(--d,0)*55ms)}
@keyframes wsfp{0%{transform:scale(1)}45%{transform:scale(1.32) rotate(-6deg);z-index:2}100%{transform:scale(1)}}
#ws svg.ov2 line.dl{stroke-dasharray:1;stroke-dashoffset:1;animation:wsdraw .5s ease-out forwards}@keyframes wsdraw{to{stroke-dashoffset:0}}
#ws .ci.nw{animation:wsci .6s cubic-bezier(.3,1.6,.5,1)}@keyframes wsci{0%{transform:scale(.92);opacity:.5}60%{transform:scale(1.04)}100%{transform:none;opacity:1}}
#ws .pst span.bump{animation:wsbump .45s cubic-bezier(.3,1.8,.5,1)}@keyframes wsbump{40%{transform:scale(1.3);background:#FFD76A;color:#3F2E00}}
#ws .pst span.low{background:#E5484D;animation:wspulse 1s ease-in-out infinite}@keyframes wspulse{50%{transform:scale(1.08)}}
#ws .fl{position:absolute;left:50%;top:42%;transform:translate(-50%,0);font:900 clamp(30px,8vw,52px) "Baloo 2",Nunito,sans-serif;color:#FFD76A;text-shadow:0 3px 0 rgba(0,0,0,.35);pointer-events:none;z-index:6;animation:wsfl 1.2s ease-out forwards}
#ws .fl.half{color:#FFB38A}@keyframes wsfl{0%{opacity:0;transform:translate(-50%,10px) scale(.5)}20%{opacity:1;transform:translate(-50%,-6px) scale(1.2)}100%{opacity:0;transform:translate(-50%,-80px) scale(1)}}
#ws .lbb{background:linear-gradient(135deg,#FFC53D,#FF9F1C);color:#3F2E00;font-weight:900;font-size:13px;border-radius:999px;padding:5px 11px;white-space:nowrap;box-shadow:0 2px 0 rgba(0,0,0,.25)}#ws .lbb:empty{display:none}
#ws .lbx{max-width:480px;max-height:86%;display:flex;flex-direction:column;padding:16px}#ws .lbh{display:flex;align-items:center;justify-content:space-between;font:800 20px "Baloo 2",Nunito,sans-serif;margin-bottom:10px}#ws .lbh .ic{width:36px;height:36px}#ws .lbc{overflow:auto;display:grid;gap:7px}
#ws .qb{padding:0;overflow:hidden;max-width:540px}
#ws .qh{background:linear-gradient(135deg,#12B5A6,#4B6BFF 60%,#8A63F5);color:#fff;text-align:center;padding:16px 16px 14px}#ws .qh small{font-weight:800;letter-spacing:.06em;opacity:.9;font-size:13px}
#ws .qw{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin-top:6px}#ws .qw span{display:grid;place-items:center;min-width:30px;height:38px;padding:0 5px;border-radius:10px;background:rgba(255,255,255,.22);font:900 22px "Baloo 2",Nunito,sans-serif;animation:wsl .5s cubic-bezier(.3,1.8,.5,1) both;animation-delay:calc(var(--k)*70ms)}
@keyframes wsl{from{opacity:0;transform:translateY(-14px) scale(.4)}}
#ws .qbody{padding:16px}#ws .qk{font-size:12.5px;font-weight:800;color:var(--bl2);background:var(--soft);display:inline-block;border-radius:999px;padding:3px 11px}#ws .qq{font-size:18.5px;font-weight:800;line-height:1.4;margin:10px 0 14px}
#ws .ob button{display:flex;align-items:center;gap:11px;animation:wsopt .4s cubic-bezier(.2,1.2,.3,1) both;animation-delay:calc(.12s + var(--k)*80ms);transition:transform .15s,box-shadow .15s}
#ws .ob button i{flex:none;width:32px;height:32px;border-radius:10px;background:#fff;border:2px solid var(--ln);display:grid;place-items:center;font:800 15px Nunito,sans-serif;font-style:normal;color:var(--bl2)}
#ws .ob button:hover:not(:disabled){transform:translateX(3px);border-color:#B9C5FF}
@keyframes wsopt{from{opacity:0;transform:translateX(-22px)}}
/* savol oynasi: o’yin ekraniga mos to’q mavi mavzu (oppoq emas) */
#ws .qb{background:linear-gradient(180deg,#26307F 0%,#151B50 100%);color:#fff;border:1.5px solid rgba(255,255,255,.14);box-shadow:0 20px 60px rgba(0,0,0,.55)}
#ws .qb .qk{color:#D6E2FF;background:rgba(255,255,255,.15)}
#ws .qb .qq{color:#fff;text-align:center;background:rgba(255,255,255,.09);border:1.5px solid rgba(255,255,255,.16);border-radius:16px;padding:14px 12px;box-shadow:0 3px 0 rgba(0,0,0,.25)}
#ws .qb .ob button{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2);color:#fff}
#ws .qb .ob button i{background:rgba(255,255,255,.15);border-color:rgba(255,255,255,.3);color:#fff}
#ws .qb .ob button:hover:not(:disabled){border-color:rgba(255,255,255,.55)}
#ws .qb .ob button.ok{background:rgba(34,181,115,.28);border-color:#22B573}
#ws .qb .ob button.no{background:rgba(229,96,77,.28);border-color:#E5604D}
#ws .qb .ob.tf button.tfo{background-clip:padding-box}
#ws .qb .ob.tf button.tfo.yes{background:linear-gradient(160deg,#2BD38F,#12A06B)}
#ws .qb .ob.tf button.tfo.no2{background:linear-gradient(160deg,#FF7A6B,#E0452F)}
#ws .qb .ob.tf button.tfo:disabled:not(.ok):not(.no){opacity:.4;filter:grayscale(.5)}
#ws .qb .rs{padding:10px 12px;border-radius:16px;color:#fff}
#ws .qb .rs.ok{background:rgba(34,181,115,.24);border:1.5px solid rgba(34,181,115,.5)}
#ws .qb .rs.no{background:rgba(255,170,60,.2);border:1.5px solid rgba(255,170,60,.5)}
#ws .qb .rs b{color:#fff}#ws .qb .rs small{display:block;color:rgba(255,255,255,.82);margin-top:2px}
#ws .ob button.ok{animation:wsok .6s cubic-bezier(.3,1.6,.5,1);box-shadow:0 0 0 4px rgba(34,181,115,.22)}#ws .ob button.ok i{background:#22B573;border-color:#22B573;color:#fff}
#ws .ob button.no{animation:wsk .4s}#ws .ob button.no i{background:#E5604D;border-color:#E5604D;color:#fff}
@keyframes wsok{40%{transform:scale(1.05)}}
#ws .ob.tf{gap:12px}#ws .ob.tf button.tfo{flex:1;flex-direction:column;gap:6px;padding:20px 8px;border-radius:20px;border:0;color:#fff;font-size:18px;box-shadow:0 5px 0 rgba(0,0,0,.18);animation:wstf .5s cubic-bezier(.3,1.7,.5,1) both;animation-delay:calc(.1s + var(--k)*110ms)}
#ws .tfo.yes{background:linear-gradient(160deg,#2BD38F,#12A06B)}#ws .tfo.no2{background:linear-gradient(160deg,#FF7A6B,#E0452F)}
#ws .tfo .ti{width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.25);display:grid;place-items:center;font-size:30px;font-weight:900}
#ws .tfo:hover:not(:disabled){transform:translateY(-3px) scale(1.02)}#ws .tfo:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.18)}
#ws .ob.tf button.tfo:disabled:not(.ok):not(.no){opacity:.35;filter:grayscale(.6)}#ws .ob.tf button.tfo.ok{box-shadow:0 0 0 5px rgba(34,181,115,.35),0 5px 0 rgba(0,0,0,.18)}#ws .ob.tf button.tfo.no{opacity:.75}
@keyframes wstf{from{opacity:0;transform:scale(.5) rotate(-8deg)}}
#ws .rs{display:flex;gap:12px;align-items:center;animation:wsup .4s cubic-bezier(.2,1.25,.3,1)}#ws .rs .rp{flex:none;min-width:58px;text-align:center;font:900 24px "Baloo 2",Nunito,sans-serif;background:#fff;border-radius:14px;padding:6px 8px;box-shadow:0 2px 0 rgba(0,0,0,.1)}
#ws .rs.ok .rp{color:#0A8F5B}#ws .rs.no .rp{color:#B25A00}
#ws .trophy{animation:wstr 1.2s cubic-bezier(.3,1.6,.5,1) both;display:inline-block;width:100%}@keyframes wstr{0%{transform:scale(0) rotate(-40deg)}60%{transform:scale(1.25) rotate(8deg)}100%{transform:none}}
#ws .stars{display:flex;gap:6px;justify-content:center;font-size:34px;margin:4px 0 2px}#ws .stars span{filter:grayscale(1) opacity(.25)}#ws .stars span.on{filter:none;animation:wsst .6s cubic-bezier(.3,1.9,.5,1) both;animation-delay:calc(.5s + var(--k)*.28s)}
@keyframes wsst{0%{transform:scale(0) rotate(-90deg)}100%{transform:none}}
#ws .stt div{animation:wsup .5s cubic-bezier(.2,1.25,.3,1) both}#ws .stt div:nth-child(2){animation-delay:.1s}#ws .stt div:nth-child(3){animation-delay:.2s}
@media(prefers-reduced-motion:reduce){#ws .wc.f,#ws .ob button,#ws .fl{animation-duration:.01ms!important}}
`;

/* ===== qobiq ===== */
function $(s){return R&&R.querySelector(s)}
function $$(s){return R?[].slice.call(R.querySelectorAll(s)):[]}
function open(){
  if(!document.getElementById('ws-css')){var s=document.createElement('style');s.id='ws-css';s.textContent=CSS;document.head.appendChild(s)}
  if(!R){R=document.createElement('div');R.id='ws';R.setAttribute('role','dialog');R.setAttribute('aria-label','So’z qidiruv');
    R.addEventListener('click',onClick);R.addEventListener('input',onInput);R.addEventListener('change',onChange);
    window.addEventListener('resize',function(){if(PL&&R&&!R.hidden)fit()});
    document.body.appendChild(R)}
  R.hidden=false;R.className='';document.documentElement.style.overflow='hidden';document.documentElement.classList.add('ws-open');if(window.idOv)window.idOv.open(wsBack)}
function wsBack(){if(!R||R.hidden)return false;var lo0=R.querySelector('#ws-lbo');if(lo0){lo0.remove();return true}if(PL&&PL.hooks)return true;/* jonli xonada orqaga signali o'yindan chiqarmaydi, faqat ✕ */var b=R.querySelector('[data-a="close"],[data-a="exit"]');if(b){b.click();return !R.hidden}close();return false}
function close(){
  if(PL&&PL.timer)clearInterval(PL.timer);if(S&&S.ai&&S.ai.tm){clearInterval(S.ai.tm);S.ai.tm=0}PL=null;AN=null;
  if(R){R.hidden=true;R.innerHTML='';R.className=''}S=null;document.documentElement.style.overflow='';document.documentElement.classList.remove('ws-open');if(window.idOv)window.idOv.close(wsBack)}

/* ===== muharrir ===== */
var IC={
 chev:'<path d="m6 9 6 6 6-6"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 eyeoff:'<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.6-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
 shuf:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
 dl:'<path d="M12 3v12m0 0-4-4m4 4 4-4M4 20h16"/>',
 play:'<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
 spark:'<path d="M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4L3.5 11l6.4-2.1z" fill="currentColor"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor"/>',
 clip:'<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>',
 trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
 sl:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'};
function ic(n,c){return '<svg class="sv'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>'}
var QTS=[['none','Savolsiz'],['mcq','Test'],['tf','To’g’ri / noto’g’ri'],['mix','Aralash']],QHINT={none:'Faqat atama va ta’rif — topgach savol chiqmaydi.',mcq:'Har atamadan keyin 4 variantli test savoli chiqadi.',tf:'Har atamadan keyin “To’g’ri / noto’g’ri” bayonoti chiqadi.',mix:'Savollarning yarmi test, yarmi “To’g’ri / noto’g’ri” bo’ladi.'};
var STG=['Mavzu va matn tahlil qilinmoqda','Muhim atamalar tanlanmoqda','Ta’riflar yozilmoqda','Nazorat savollari tuzilmoqda','Savollar tekshirilmoqda'];
var DLAB={b:'→ ↓',d:'+ diagonal',r:'+ teskari'},SLAB={q:'Ta’rifli',qa:'Ta’rif + ro’yxat',a:'Ta’rifsiz'};

function startEdit(l,isNew){
  open();var w=l.ws||{};
  S={v:'edit',l:l,isNew:isNew,title:l.title||'',words:clone(w.words||[]),size:w.size||0,dirs:w.dirs||'d',show:w.show||'q',
    lay:w.lay?clone(w.lay):null,chg:0,pvKey:false,ai:{topic:'',files:[],count:8,level:2,qt:'none',busy:false,cool:0,stage:0,tm:0},pvT:0,
    open:-1,aiOpen:!(w.words||[]).length,setOpen:false,fresh:null,note:''};
  S.words.forEach(function(x){x.t=x.t?clone(x.t):null});
  paintEdit()}
function valid(){return S.words.filter(okWord)}
function wsOf(){var ws=valid().map(function(w){return{a:normA(w.a),q:clean(w.q),t:tClean(w.t)}}).slice(0,MAXW);
  var o={words:ws,size:S.size,dirs:S.dirs,show:S.show};o.lay=S.lay&&S.lay.sig===sig(o)?S.lay:null;ensureLay(o);S.lay=o.lay;return o}

/* --- atama qatori: yopiq holatda ixcham, bosilganda ochiladi --- */
function rowH(w,i){
  var t=w.t,k=t?t.k:'',op=S.open===i,a=clean(w.a),q=clean(w.q),bad=(a||q)&&(!okWord(w)||leaks(w)||tBad(t)),nw=S.fresh!=null&&i>=S.fresh;
  var h='<div class="wr'+(op?' op':'')+(bad?' bad':'')+(nw?' nw':'')+'" data-r="'+i+'"'+(nw?' style="--i:'+(i-S.fresh)+'"':'')+'>'
   +'<button class="wh" data-a="tg" aria-expanded="'+op+'"><span class="wn">'+(i+1)+'</span><span class="wt"><b>'+(a?esc(a):'<i>Yangi atama</i>')+'</b><small>'+(q?esc(q):'Ta’rif yozilmagan')+'</small></span>'
   +(bad?'<span class="wf" title="To’ldirilmagan">!</span>':'')+(k?'<span class="wb">'+(k==='mcq'?'Test':'To’g’ri / noto’g’ri')+'</span>':'')+ic('chev','cv')+'</button>';
  if(!op)return h+'</div>';
  var n=units(w.a).length;
  h+='<div class="wbd">'
   +'<div><div class="lb">Atama<em class="cnt">'+(n?n+' harf':'3–'+LIMA+' harf, bitta so’z')+'</em></div><input class="tl" data-f="a" value="'+esc(w.a)+'" placeholder="Masalan: HUJAYRA" maxlength="30" autocapitalize="characters" aria-label="Atama"></div>'
   +'<div><div class="lb">Ta’rif<em>javob so’zi unda bo’lmasin</em></div><textarea rows="1" data-f="q" placeholder="Atamani tushuntiring" maxlength="200" aria-label="Ta’rif">'+esc(w.q)+'</textarea>'+(leaks(w)?'<div class="msg err">Ta’rifda javob so’zi bor — o’zgartiring.</div>':'')+'</div>'
   +'<div><div class="lb">Atama topilgach savol<em>ixtiyoriy</em></div><div class="sg" role="group" aria-label="Nazorat savoli">'
   +'<button data-a="kind" data-k=""'+(!k?' class="on"':'')+'>Savolsiz</button><button data-a="kind" data-k="mcq"'+(k==='mcq'?' class="on"':'')+'>Test</button><button data-a="kind" data-k="tf"'+(k==='tf'?' class="on"':'')+'>To’g’ri / noto’g’ri</button></div></div>';
  if(t){
    h+='<div><div class="lb">'+(k==='tf'?'Bayonot':'Savol')+'</div><textarea rows="1" data-f="tq" placeholder="'+(k==='tf'?'Gap: to’g’ri yoki noto’g’ri bo’lishi mumkin':'Ta’rifni takrorlamasin, fikrlashni talab qilsin')+'" maxlength="300">'+esc(t.q)+'</textarea></div>';
    if(k==='mcq'){h+='<div><div class="lb">Variantlar<em>to’g’ri javobni belgilang</em></div>';
      for(var j=0;j<4;j++)h+='<div class="opt"><input type="radio" name="c'+i+'" data-a="cor" data-j="'+j+'"'+(t.c===j?' checked':'')+' aria-label="To’g’ri variant"><input data-f="o'+j+'" value="'+esc((t.o||[])[j]||'')+'" placeholder="Variant '+String.fromCharCode(65+j)+'" maxlength="120"></div>';
      h+='</div>'}
    else h+='<div class="sg"><button data-a="tfv" data-v="1"'+(t.c?' class="on"':'')+'>Bayonot to’g’ri</button><button data-a="tfv" data-v="0"'+(!t.c?' class="on"':'')+'>Bayonot noto’g’ri</button></div>';
    h+='<div><div class="lb">Izoh<em>ixtiyoriy</em></div><input data-f="te" value="'+esc(t.e||'')+'" placeholder="Nega javob shunday" maxlength="200"></div>'}
  return h+'<div class="wfoot"><button class="del" data-a="del">'+ic('trash')+' O’chirish</button></div></div></div>'}
function listH(){
  var A=S.ai,h=S.words.map(rowH).join('');
  if(A.busy)for(var j=0;j<A.count;j++)h+='<div class="sk" style="--i:'+j+'"><i class="a"></i><span><i class="b"></i><i class="c"></i></span></div>';
  if(!h)h='<div class="emp"><b>Hali atama yo’q</b><span>Yuqoridan AI bilan tuzing yoki o’zingiz yozing</span><button class="sec" data-a="add">'+ic('plus')+' Qo’lda yozish</button></div>';
  return h}
function paintList(){
  var box=$('#ws-w');if(!box)return;box.innerHTML=listH();S.fresh=null;
  $$('#ws-w textarea').forEach(grow);
  var nt=$('#ws-nt');if(nt)nt.innerHTML=S.note?'<div class="note">'+ic('spark')+'<span>'+esc(S.note)+'</span></div>':'';
  paintCnt()}
function reveal(w,m){
  var i=S.words.indexOf(w);
  if(i>=0){S.open=i;paintList();var r=$('.wr[data-r="'+i+'"]');if(r){r.scrollIntoView({block:'center',behavior:'smooth'});r.classList.remove('shake');void r.offsetWidth;r.classList.add('shake')}}
  msg('#ws-m',m,1)}

/* --- AI bo‘limi: yig‘iladi; ishlayotganda jarayon ko‘rinadi --- */
function miniG(){
  var f='QRUDIEBNHSOZYGVJMXPFTLKWAIRNOQ',g=[],i,h='';
  for(i=0;i<40;i++)g.push(f.charAt((i*7+3)%f.length));
  var w='ATAMALAR',k='KALIT';
  for(i=0;i<8;i++)g[16+i]=w.charAt(i);
  for(i=0;i<5;i++)g[i*8+5]=k.charAt(i);
  for(i=0;i<40;i++){var r=Math.floor(i/8),c=i%8,cl=r===2?'h':(c===5?'h2':'');
    h+='<i'+(cl?' class="'+cl+'"':'')+' style="--d:'+(cl==='h'?c:cl==='h2'?r:(i%9))+'">'+g[i]+'</i>'}
  return h}
function fileChips(){return S.ai.files.map(function(f,i){return '<span class="fc'+(f.st==='err'?' err':'')+'">'+esc(f.name)+(f.st==='ok'?' ✓':f.st==='read'?' …':' ✕')+'<button data-a="fdel" data-i="'+i+'" aria-label="Olib tashlash">'+ic('x')+'</button></span>'}).join('')}
function aiH(){
  var A=S.ai,o=S.aiOpen||A.busy;
  var h='<div class="aih2"><span class="orb">'+ic('spark')+'</span><span class="aht"><b>'+(A.busy?'AI ishlamoqda…':'AI yordamida tuzish')+'</b><small>'+(A.busy?'Bir oz sabr qiling':'Atama, ta’rif va savollarni AI tayyorlaydi')+'</small></span></div>';
  var nm='<div><label class="lb" for="ws-t">Mavzu nomi</label><input id="ws-t" value="'+esc(S.title)+'" maxlength="80" placeholder="Mavzu nomini kiriting"'+(A.busy?' disabled':'')+'></div>';
  if(A.busy)return h+'<div class="aib2">'+nm+'</div><div class="aib"><div class="aig" aria-hidden="true">'+miniG()+'</div><div class="aibar"><i id="ws-pb"></i></div><ul class="ais">'+STG.map(function(s){return '<li><span class="s"></span>'+s+'</li>'}).join('')+'</ul></div>';
  if(!o)return h+'<div class="aib2">'+nm+'<div><button class="tb" data-a="aitg">'+ic('spark')+' AI bilan atama qo’shish</button></div></div>';
  return h+'<div class="aib2">'+nm
   +'<div><div class="lb">Darslik fayli<em>ixtiyoriy</em></div><label class="dz"><span class="di">'+ic('clip')+'</span><span><b>Fayl yuklash</b><small>Atamalar fayl mazmunidan tuziladi · PDF, Word, PPT · 3 MB gacha</small></span><input id="ws-file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx" hidden multiple></label><div class="chips" id="ws-fl">'+fileChips()+'</div></div>'
   +'<div class="g2"><div><div class="lb">Atamalar soni</div><div class="sg" id="ws-cnt">'+CNTS.map(function(n){return '<button data-a="cnt" data-n="'+n+'"'+(A.count===n?' class="on"':'')+'>'+n+'</button>'}).join('')+'</div></div>'
   +'<div><div class="lb">Qiyinlik</div><div class="sg" id="ws-lv">'+['Oson','O’rtacha','Qiyin'].map(function(n,i){return '<button data-a="lv" data-n="'+(i+1)+'"'+(A.level===i+1?' class="on"':'')+'>'+n+'</button>'}).join('')+'</div></div></div>'
   +'<div class="g2 gw1"><div><div class="lb">Ta’rif</div><div class="sg" id="ws-df">'+[['q','Ta’rifli'],['a','Ta’rifsiz']].map(function(a){return '<button data-a="df" data-n="'+a[0]+'"'+((S.show==='a')===(a[0]==='a')?' class="on"':'')+'>'+a[1]+'</button>'}).join('')+'</div></div>'
   +'<div><div class="lb">Nazorat savoli<em>atama topilgach</em></div><div class="sg" id="ws-qt">'+QTS.map(function(a){return '<button data-a="qt" data-n="'+a[0]+'"'+(A.qt===a[0]?' class="on"':'')+'>'+a[1]+'</button>'}).join('')+'</div></div></div>'
   +'<div class="hint" id="ws-qh">'+QHINT[A.qt]+'</div>'
   +'<div><button class="pri ai-go" id="ws-go" data-a="ai">'+ic('spark')+' AI bilan tuzish</button><div class="msg" id="ws-am"></div></div></div>'}
function paintAi(){var el=$('#ws-ai');if(!el)return;el.innerHTML=aiH();if(S.ai.busy)paintStage()}
function paintStage(){
  var A=S&&S.ai;if(!A)return;
  $$('#ws-ai .ais li').forEach(function(li,i){li.className=i<A.stage?'d':i===A.stage?'n':''});
  var pb=$('#ws-pb');if(pb)pb.style.width=Math.min(100,Math.round((A.stage+.55)/STG.length*100))+'%'}

/* --- sozlamalar: ko‘rinish kartasi ichida, yig‘iladi --- */
function sumSet(){return [S.size?S.size+'×'+S.size:'Avto katak',DLAB[S.dirs],SLAB[S.show]].join(' · ')}
function setH(){
  var h='<button class="tgl" data-a="settg" aria-expanded="'+S.setOpen+'"><span class="ib" style="width:34px;height:34px">'+ic('sl')+'</span><span><b>Sozlamalar</b><small>'+esc(sumSet())+'</small></span>'+ic('chev','cv')+'</button>';
  if(!S.setOpen)return h;
  function sg(id,key,arr,cur){return '<div class="sg" id="'+id+'">'+arr.map(function(a){return '<button data-a="'+key+'" data-n="'+a[0]+'"'+(cur===a[0]?' class="on"':'')+'>'+a[1]+'</button>'}).join('')+'</div>'}
  return h+'<div class="stb"><div><div class="lb">Katak o’lchami</div>'+sg('ws-sz','sz',[[0,'Avto'],[10,'10×10'],[12,'12×12'],[15,'15×15']],S.size)+'</div>'
   +'<div><div class="lb">Atamalar yo’nalishi</div>'+sg('ws-dr','dr',[['b','→ ↓'],['d','+ diagonal'],['r','+ teskari']],S.dirs)+'</div>'
   +'<div><div class="lb">O’quvchiga ko’rsatiladi<em>ta’rifsizda faqat atamalar ro’yxati</em></div>'+sg('ws-sh','sh',[['q','Ta’rifli'],['qa','Ta’rif + ro’yxat'],['a','Ta’rifsiz']],S.show)+'</div></div>'}
function paintSet(){var el=$('#ws-set');if(el)el.innerHTML=setH()}

function paintEdit(){
  if(!R)return;R.className='';
  R.innerHTML='<div class="hd"><button class="ic" data-a="close" aria-label="Yopish">'+ic('x')+'</button><b>'+esc(S.isNew?'Yangi so’z qidiruv':'So’z qidiruvni tahrirlash')+'</b><button class="pri" data-a="save">Saqlash</button></div>'
  +'<div class="bd">'
  +'<div class="cd ai" id="ws-ai"></div>'
  +'<div><div class="sh"><h3>Atamalar <span id="ws-n" class="chip"></span></h3><button class="tb" data-a="add">'+ic('plus')+' Qo’shish</button></div><div id="ws-nt"></div><div id="ws-w"></div><div class="msg" id="ws-m"></div></div>'
  +'<div class="cd" id="ws-pc" hidden><div class="pch"><h3>Ko’rinishi<small id="ws-pi"></small></h3><div class="ib2"><button class="ib" data-a="pvk" id="ws-pk"></button><button class="ib" data-a="pv" title="Aralashtirish" aria-label="Aralashtirish">'+ic('shuf')+'</button></div></div><div class="pv" id="ws-pv"></div><div id="ws-set"></div><div class="acts"><div class="wm"><button class="sec" data-a="wm" aria-haspopup="true">'+ic('dl')+' Word</button><div class="pop" id="ws-pop" hidden><button data-a="dl"><b>O’quvchilar uchun</b><small>Javobsiz varaq</small></button><button data-a="dlk"><b>O’qituvchi uchun</b><small>Javoblar bilan</small></button></div></div><button class="pri" data-a="try">'+ic('play')+' Sinab ko’rish</button></div></div>'
  +'</div>';
  paintAi();paintList();paintSet();paintPrev()}
function grow(t){if(!t||t.tagName!=='TEXTAREA')return;t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,140)+'px'}
function paintCnt(){var e=$('#ws-n');if(!e)return;var n=valid().length;e.textContent=n+' / '+MAXW+(n<MINW?' · kamida '+MINW:'');e.className='chip'+(n<MINW?' w':'')}
function msg(id,t,err){var m=$(id);if(m){m.textContent=t||'';m.className='msg'+(err?' err':'')}}
function paintPrev(){
  var pc=$('#ws-pc'),el=$('#ws-pv');if(!pc||!el)return;var vs=valid();
  if(vs.length<2){pc.hidden=true;return}
  pc.hidden=false;
  var ws=wsOf(),L=ws.lay,pi=$('#ws-pi'),b=$('#ws-pk');
  if(b){var t=S.pvKey?'Javoblarni yashirish':'Javoblarni ko’rsatish';b.innerHTML=ic(S.pvKey?'eyeoff':'eye');b.title=t;b.setAttribute('aria-label',t)}
  if(!L){el.innerHTML='<p class="hint">To’r joylashmadi — atamalar sonini kamaytiring yoki katakni kattalashtiring.</p>';if(pi)pi.textContent='';return}
  var key={};if(S.pvKey)L.p.forEach(function(p){var n=units(ws.words[p.i].a).length;for(var k=0;k<n;k++)key[(p.r+k*p.dr)+','+(p.c+k*p.dc)]=1});
  var avail=Math.max(220,(el.parentNode.clientWidth||R.clientWidth-56)-34),s=Math.max(20,Math.min(44,Math.floor(Math.min(avail,520)/L.n))),fs=Math.round(s*.54);
  el.innerHTML='<div class="pvp"><div class="pvt">'+esc(clean(S.title)||defTitle())+'</div><div class="pvg" style="grid-template-columns:repeat('+L.n+','+s+'px);font-size:'+fs+'px">'+L.g.map(function(row,r){return row.map(function(ch,c){return '<i class="'+(key[r+','+c]?'k':'')+'" style="width:'+s+'px;height:'+s+'px'+(ch.length>1?';font-size:'+Math.round(s*.36)+'px':'')+'">'+esc(ch)+'</i>'}).join('')}).join('')+'</div></div>';
  if(pi)pi.textContent=L.n+'×'+L.n+' · '+ws.words.length+' atama'}
function prevLater(){clearTimeout(S.pvT);S.pvT=setTimeout(function(){if(S&&S.v==='edit'){S.lay=null;paintCnt();paintPrev()}},600)}
function hu(row,w){var b=row.querySelector('.wt b'),s=row.querySelector('.wt small'),a=clean(w.a);
  if(b)b.innerHTML=a?esc(a):'<i>Yangi atama</i>';if(s)s.textContent=clean(w.q)||'Ta’rif yozilmagan'}
function onInput(e){
  if(!S||S.v!=='edit'||PL||AN)return;var t=e.target;
  if(t.id==='ws-t'){S.title=t.value;S.chg=1;return}
  var row=t.closest&&t.closest('.wr');if(!row||!t.dataset.f)return;
  var i=+row.dataset.r,w=S.words[i],f=t.dataset.f;if(!w)return;S.chg=1;
  if(f==='a'){w.a=t.value;var cn=row.querySelector('.cnt'),n=units(w.a).length;if(cn)cn.textContent=n?n+' harf':'3–'+LIMA+' harf, bitta so’z';hu(row,w);prevLater()}
  else if(f==='q'){w.q=t.value;grow(t);hu(row,w);prevLater()}
  else if(w.t){if(f==='tq'){w.t.q=t.value;grow(t)}else if(f==='te')w.t.e=t.value;else if(f.charAt(0)==='o'){w.t.o=w.t.o||['','','',''];w.t.o[+f.charAt(1)]=t.value}}
  row.classList.remove('bad');var wf=row.querySelector('.wf');if(wf)wf.remove()}
function onChange(e){var t=e.target;
  if(t.id==='ws-file'){aiAdd(t.files);t.value=''}}
function setKind(i,k){
  var w=S.words[i];if(!w)return;
  if(!k)w.t=null;else if(k==='mcq')w.t={k:'mcq',q:w.t&&w.t.q||'',o:(w.t&&w.t.o)||['','','',''],c:(w.t&&w.t.c>=0&&w.t.k==='mcq')?w.t.c:0,e:w.t&&w.t.e||''};
  else w.t={k:'tf',q:w.t&&w.t.q||'',c:w.t&&w.t.k==='tf'?w.t.c:true,e:w.t&&w.t.e||''};
  S.chg=1;paintList()}
function save(go){
  var ws=valid();
  if(ws.length<MINW){var inc=S.words.filter(function(w){return !okWord(w)})[0];
    if(inc)reveal(inc,'Kamida '+MINW+' ta to’liq atama (atama + ta’rif) kerak.');else msg('#ws-m','Kamida '+MINW+' ta to’liq atama (atama + ta’rif) kerak.',1);return false}
  var seen={};for(var i=0;i<ws.length;i++){var k=normA(ws[i].a);if(seen[k]){reveal(ws[i],'“'+ws[i].a+'” takrorlangan — bittasini o’chiring.');return false}seen[k]=1}
  var bad=ws.filter(leaks);if(bad.length){reveal(bad[0],'“'+bad[0].a+'” ta’rifida javob so’zi bor — o’zgartiring.');return false}
  var tb=ws.filter(function(w){return tBad(w.t)});if(tb.length){reveal(tb[0],'“'+tb[0].a+'” nazorat savoli to’liq emas: savol va (test bo’lsa) 4 ta har xil variant yozing yoki “Savolsiz” tanlang.');return false}
  var a=App();if(!a.saveLesson){say('Saqlab bo’lmadi: app.html eski. app.html va wordsearch.js ni birga joylang');return false}
  var o=wsOf();if(!o.lay){msg('#ws-m','Atamalarni to’rga joylab bo’lmadi — soni yoki uzunligini kamaytiring.',1);return false}
  S.words=o.words.map(function(w){return{a:w.a,q:w.q,t:w.t}});
  S.l.m='wsearch';S.l.title=clean(S.title).slice(0,80)||defTitle();S.l.ws=o;
  try{a.saveLesson(S.l,S.isNew)}catch(e){console.error(e);if(S.isNew&&!S.l.id){say('Saqlab bo’lmadi');return false}}
  S.isNew=false;S.chg=0;say('Saqlandi');if(go)close();return true}
async function download(withKey){
  if(valid().length<2){msg('#ws-m','Avval kamida 2 ta atama yozing.',1);return}
  try{var o=wsOf();if(!o.lay){msg('#ws-m','To’r joylashmadi.',1);return}var t=clean(S.title)||defTitle(),b=await makeDocx(t,o,withKey);saveBlob(b,fname(t)+(withKey?' (javoblar)':'')+'.docx');say('Word fayl yuklab olindi')}
  catch(e){console.error(e);say('Yuklab bo’lmadi — internetni tekshiring')}}

/* ===== AI ===== */
function aiNote(t,err){msg('#ws-am',t,err)}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
async function aiAdd(list){
  var api=window.aiTestApi,A=S.ai,st=S;list=[].slice.call(list||[]);if(!list.length)return;aiNote('');
  if(!api||!api.read){aiNote('AI bo’limi yuklanmadi — sahifani yangilang.',1);return}
  for(var i=0;i<list.length;i++){var file=list[i];
    if(A.files.length>=3){aiNote('Ko’pi bilan 3 ta fayl',1);break}
    var e=(file.name.split('.').pop()||'').toLowerCase(),it={name:file.name,ext:e,st:'read',text:''};A.files.push(it);fl();
    if(AIX.indexOf(e)<0){it.st='err';aiNote('Bu format qo’llanmaydi (PDF, Word, PowerPoint).',1);fl();continue}
    if(file.size>3*1024*1024){it.st='err';aiNote('Fayl 3 MB dan katta',1);fl();continue}
    try{var r=await api.read(file);
      if(r.err||(r.text||'').length<100){it.st='err';aiNote('Fayldan matn o’qib bo’lmadi.',1)}else{it.st='ok';it.text=r.text}}
    catch(x){it.st='err';aiNote('Faylni o’qib bo’lmadi.',1)}
    if(S!==st)return;fl()}
  function fl(){var el=$('#ws-fl');if(el)el.innerHTML=fileChips()}}
async function aiGen(){
  var A=S.ai,st=S,api=window.aiTestApi;if(A.busy)return;
  if(!api||!api.authH){aiNote('AI bo’limi yuklanmadi — sahifani yangilang.',1);return}
  if(Date.now()<A.cool){aiNote('Biroz kuting va qayta urinib ko’ring.',1);return}
  var fs=A.files.filter(function(f){return f.st==='ok'}),topic=clean(S.title);
  if(!fs.length&&topic.length<3){aiNote('Avval yuqoriga mavzu nomini yozing yoki fayl yuklang.',1);var ti=$('#ws-t');if(ti)ti.focus();return}
  var kept0=S.words.filter(function(w){return clean(w.a)||clean(w.q)});
  if(kept0.length>=MAXW){aiNote('Eng ko’pi '+MAXW+' ta atama bo’lishi mumkin.',1);return}
  var text=fs.map(function(f){return f.text}).join('\n\n').replace(/\s+/g,' ').trim(),max=api.MAXC||120000;if(text.length>max)text=text.slice(0,max);
  var have=S.words.map(function(w){return normA(w.a)}).filter(Boolean);
  A.busy=true;A.stage=0;S.note='';paintAi();paintList();
  A.tm=setInterval(function(){if(S!==st||!A.busy){clearInterval(A.tm);return}if(A.stage<STG.length-1){A.stage++;paintStage()}},3600);
  var add=null,err=null;
  try{
    var res=await fetch('/api/generate-wordsearch',{method:'POST',headers:await api.authH(),body:JSON.stringify({count:A.count,level:A.level,topic:topic,text:text,exclude:have,qtype:A.qt})});
    var data={};try{data=await res.json()}catch(e){}
    if(!res.ok){var er=Error(data.error||'AI xatolik berdi.');er.retry=Number(data.retryAfter)||0;throw er}
    add=(data.words||[]).map(function(w){return{a:normA(w.a),q:clean(w.q),t:tClean(w.t)}}).filter(function(w){return okWord(w)&&!leaks(w)&&have.indexOf(w.a)<0})}
  catch(e){err=e}
  clearInterval(A.tm);A.tm=0;
  if(S!==st)return;
  if(err){A.busy=false;if(err.retry>0)A.cool=Date.now()+Math.min(err.retry,120)*1000;
    paintAi();paintList();aiNote(err.name==='TypeError'?'Aloqa xatosi. Internetni tekshirib, qayta urinib ko’ring.':err.message||'Aloqa xatosi.',1);return}
  if(!add.length){A.busy=false;paintAi();paintList();aiNote('Mos atama topilmadi — boshqa mavzu yoki fayl bilan urinib ko’ring.',1);return}
  A.stage=STG.length;paintStage();await sleep(600);
  if(S!==st)return;
  var kept=S.words.filter(function(w){return clean(w.a)||clean(w.q)});add=add.slice(0,Math.max(0,MAXW-kept.length));
  S.words=kept.concat(add);S.fresh=kept.length;S.open=-1;S.lay=null;S.chg=1;A.busy=false;S.aiOpen=false;
  S.note=add.length+' ta atama qo’shildi. Ta’rif va savollarni o’qib chiqing, kerak bo’lsa o’zgartiring.';
  paintAi();paintList();paintPrev();
  var nt=$('#ws-nt');if(nt)nt.scrollIntoView({block:'start',behavior:'smooth'});
  if(window.confetti)try{confetti(innerWidth/2,innerHeight*.3,30)}catch(e){}}

/* ===== o‘ynash ===== */
var DR8=[0,1,1,1,0,-1,-1,-1],DC8=[1,1,0,-1,-1,-1,0,1];
function playStart(l,ws,from,hooks){
  ensureLay(ws);if(!ws.lay){say('To’r tuzib bo’lmadi');return}
  open();R.className='dark';
  PL={l:l,ws:ws,L:ws.lay,n:ws.lay.n,us:ws.words.map(function(w){return units(w.a)}),fd:{},score:0,right:0,asked:0,miss:[],t0:Date.now(),el:0,end:0,sel:null,busy:0,from:from||null,s:30,hooks:hooks||null,lastHit:-1};
  PL.timer=setInterval(function(){var e=$('#ws-tm');if(!e||!PL||PL.end)return;var hk=PL.hooks,r=hk&&hk.left?hk.left():null;
    if(r!=null){e.textContent='⏳ '+tfmt(Math.ceil(r));e.classList.toggle('low',r<=30)}else e.textContent='⏱ '+tfmt(Math.floor((Date.now()-PL.t0)/1000))},1000);
  paintPlay()}
function cellH(r,c){var ch=PL.L.g[r][c];return '<div class="wc'+(ch.length>1?' wml':'')+'" data-r="'+r+'" data-c="'+c+'">'+esc(ch)+'</div>'}
function paintPlay(){
  var P=PL,n=P.n,h='';for(var r=0;r<n;r++)for(var c=0;c<n;c++)h+=cellH(r,c);
  R.innerHTML='<div class="pl"><div class="hd"><button class="ic" data-a="exit" aria-label="Chiqish">✕</button><b>'+esc(P.l.title||'So’z qidiruv')+'</b><div class="pst"><span id="ws-fd"></span><span id="ws-sc"></span><span id="ws-tm">⏱ 0:00</span>'+(P.hooks?'<button class="lbb" data-a="lb" id="ws-lbb" aria-label="Reyting"></button>':'')+'</div></div>'
   +'<div class="pm"><div class="gw" id="ws-gw"><div class="wg" id="ws-gr" style="--n:'+n+';grid-template-columns:repeat('+n+',1fr)">'+h+'</div><svg class="ov2" id="ws-svg" viewBox="0 0 '+n+' '+n+'" preserveAspectRatio="none"></svg></div><div class="cl" id="ws-cl"></div></div></div>';
  var g=$('#ws-gr');g.addEventListener('pointerdown',pDown);g.addEventListener('pointermove',pMove);g.addEventListener('pointerup',pUp);g.addEventListener('pointercancel',pCancel);
  paintClues();paintStat();fit()}
function fit(){
  var P=PL;if(!P||!R)return;var n=P.n,port=innerWidth<900,aw=port?innerWidth-20:Math.min(innerWidth*.56,innerHeight-110),ah=port?innerHeight*.52:innerHeight-110;
  var s=Math.floor(Math.min(aw,ah)/n);s=Math.max(20,Math.min(58,s));P.s=s;
  var gw=$('#ws-gw'),g=$('#ws-gr');if(!g)return;g.style.width=g.style.height=(s*n)+'px';g.style.setProperty('--s',s+'px');if(gw){gw.style.width=gw.style.height=(s*n)+'px'}}
function hookStat(){var P=PL;if(P&&P.hooks&&P.hooks.stat)P.hooks.stat({f:Object.keys(P.fd).length,N:P.ws.words.length,s:Math.round(P.score*10),d:P.end?1:0,e:P.end?P.el:Math.floor((Date.now()-P.t0)/1000)})}
function paintStat(){var P=PL,a=$('#ws-fd'),b=$('#ws-sc');if(a)a.textContent='✅ '+Object.keys(P.fd).length+'/'+P.ws.words.length;
  if(b){var t='⭐ '+fmt(P.score);if(b.textContent!==t&&b.textContent){b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}b.textContent=t}
  hookStat();lbRefresh()}
function lbRefresh(){var P=PL;if(!P||!P.hooks)return;var c=$('#ws-lbc');if(c&&P.hooks.boardHtml){if(c.dataset.init)c.classList.add('na');else c.dataset.init='1';c.innerHTML=P.hooks.boardHtml()}var bb=$('#ws-lbb');if(bb&&P.hooks.badge)bb.textContent=P.hooks.badge()}
function lbToggle(){var P=PL;if(!P||!P.hooks)return;var o=$('#ws-lbo');if(o){o.remove();return}
  o=document.createElement('div');o.className='ov';o.id='ws-lbo';o.innerHTML='<div class="bx lbx"><div class="lbh"><b>🏆 Reyting</b><button class="ic" data-a="lbx" aria-label="Yopish">✕</button></div><div class="lbc" id="ws-lbc">'+(P.hooks.boardHtml?P.hooks.boardHtml():'')+'</div></div>';R.appendChild(o)}
function floatPts(t,good){if(!R)return;var d=document.createElement('div');d.className='fl'+(good?'':' half');d.textContent=t;var g=$('#ws-gw');(g||R).appendChild(d);setTimeout(function(){d.remove()},1300)}
function countUp(el,to,dur,suf){if(!el)return;var t0=Date.now();(function st(){var k=Math.min(1,(Date.now()-t0)/dur),e=1-Math.pow(1-k,3),v=Math.round(to*e*10)/10;el.textContent=fmt(v)+(suf||'');if(k<1&&document.body.contains(el))requestAnimationFrame(st)})()}
function paintClues(){
  var P=PL,el=$('#ws-cl');if(!el)return;var W=P.ws.words,h='';
  var nodef=P.ws.show==='a';
  if(P.ws.show==='qa'||nodef){P.ord=P.ord||shuffle(W.map(function(w,i){return{a:w.a,i:i}}));
    h+=(nodef?'<div class="hint" style="color:#B6C3FF;margin-bottom:4px">Topilishi kerak bo’lgan atamalar:</div>':'')+'<div class="lst">'+P.ord.map(function(o){return '<span class="'+(P.fd[o.i]?'d':'')+'" data-t="'+o.i+'">'+esc(o.a)+'<small style="opacity:.6;font-weight:700"> '+units(o.a).length+'</small></span>'}).join('')+'</div>'}
  if(nodef){el.innerHTML=h;return}
  W.forEach(function(w,i){var f=P.fd[i],c=f?COL[f.k%COL.length]:'';
    h+='<div class="ci'+(f?' d':'')+(i===P.lastHit?' nw':'')+'" style="'+(f?'--c:'+c:'')+'"><span class="n">'+(i+1)+'</span><div style="flex:1;min-width:0">'+(f?'<span class="tm2">'+esc(w.a)+'</span>':'')+esc(w.q)+'<span class="ln">'+units(w.a).length+' harf</span></div>'+(f?'<span class="pt">+'+fmt(f.pts)+'</span>':'')+'</div>'});
  el.innerHTML=h}
function cellAt(e){var g=$('#ws-gr').getBoundingClientRect(),s=g.width/PL.n,n=PL.n;
  return[Math.max(0,Math.min(n-1,Math.floor((e.clientY-g.top)/s))),Math.max(0,Math.min(n-1,Math.floor((e.clientX-g.left)/s)))]}
function snap(r0,c0,r1,c1){
  var dr=r1-r0,dc=c1-c0,n=PL.n;if(!dr&&!dc)return[[r0,c0]];
  var k=Math.round(Math.atan2(dr,dc)/(Math.PI/4)),i=(k+8)%8,ur=DR8[i],uc=DC8[i];
  var len=Math.max(0,Math.round((dr*ur+dc*uc)/(ur*ur+uc*uc)));
  while(len>0&&(r0+len*ur<0||r0+len*ur>=n||c0+len*uc<0||c0+len*uc>=n))len--;
  var out=[];for(var j=0;j<=len;j++)out.push([r0+j*ur,c0+j*uc]);return out}
function lineEl(cells,col,op,id,cls){
  var a=cells[0],b=cells[cells.length-1];
  return '<line pathLength="1"'+(cls?' class="'+cls+'"':'')+(id?' id="'+id+'"':'')+' x1="'+(a[1]+.5)+'" y1="'+(a[0]+.5)+'" x2="'+(b[1]+.5)+'" y2="'+(b[0]+.5)+'" stroke="'+col+'" stroke-opacity="'+op+'" stroke-width=".74" stroke-linecap="round"/>'}
function drawSvg(selCells){
  var P=PL,sv=$('#ws-svg');if(!sv)return;var h='';
  Object.keys(P.fd).forEach(function(i){var f=P.fd[i];h+=lineEl(f.cells,COL[f.k%COL.length],.5,null,f.nw?'dl':'');f.nw=0});
  if(selCells&&selCells.length)h+=lineEl(selCells,'#5B7CFF',.45);
  sv.innerHTML=h}
function pDown(e){if(!PL||PL.end||PL.busy)return;e.preventDefault();var c=cellAt(e);PL.sel={r0:c[0],c0:c[1],cells:[c]};
  try{e.target.setPointerCapture(e.pointerId)}catch(x){}drawSvg(PL.sel.cells)}
function pMove(e){if(!PL||!PL.sel)return;var c=cellAt(e);PL.sel.cells=snap(PL.sel.r0,PL.sel.c0,c[0],c[1]);drawSvg(PL.sel.cells)}
function pCancel(){if(PL){PL.sel=null;drawSvg()}}
function pUp(e){
  var P=PL;if(!P||!P.sel)return;var cells=P.sel.cells;P.sel=null;
  if(cells.length<2){drawSvg();return}
  var seq=cells.map(function(c){return P.L.g[c[0]][c[1]]}).join('|'),hit=-1;
  for(var i=0;i<P.us.length;i++){if(P.fd[i])continue;var f=P.us[i].join('|'),r=P.us[i].slice().reverse().join('|');if(seq===f||seq===r){hit=i;break}}
  if(hit<0){var g=$('#ws-gw');if(g){g.classList.remove('shake');void g.offsetWidth;g.classList.add('shake')}drawSvg();return}
  var fk=Object.keys(P.fd).length;P.fd[hit]={cells:cells,k:fk,pts:0,nw:1};P.lastHit=hit;
  cells.forEach(function(c,j){var el=R.querySelector('.wc[data-r="'+c[0]+'"][data-c="'+c[1]+'"]');if(el){el.style.setProperty('--d',j);el.style.setProperty('--c',COL[fk%COL.length]);el.classList.add('f')}});
  drawSvg();paintClues();paintStat();
  var t=P.ws.words[hit].t;
  if(t){P.busy=1;setTimeout(function(){ask(hit)},380)}
  else{award(hit,1,null);P.right++;floatPts('+1',true);toast('✅ Topildi! +1 ball');if(window.confetti)try{var gb=$('#ws-gw').getBoundingClientRect();confetti(gb.left+gb.width/2,gb.top+gb.height/2,14)}catch(e){}checkEnd()}}
function award(i,pts,ok){var P=PL;P.fd[i].pts=pts;P.fd[i].ok=ok;P.score=Math.round((P.score+pts)*10)/10;paintClues();paintStat()}
function toast(t){if(!R)return;var o=R.querySelector('.toast');if(o)o.remove();var d=document.createElement('div');d.className='toast';d.textContent=t;R.appendChild(d);setTimeout(function(){d.remove()},1600)}
/* nazorat savoli oynasi */
function ask(i){
  var P=PL;if(!P)return;var w=P.ws.words[i],t=w.t,o=document.createElement('div');o.className='ov';o.id='ws-q';
  var tf=t.k==='tf',opts=t.k==='mcq'?shuffle(t.o.map(function(x,j){return{t:x,ok:j===t.c}})):[{t:'To’g’ri',ok:t.c===true,v:1},{t:'Noto’g’ri',ok:t.c===false,v:0}];
  P.cur={i:i,opts:opts,done:0};
  var letters=units(w.a).map(function(u,k){return '<span style="--k:'+k+'">'+esc(u)+'</span>'}).join('');
  var body=tf?'<div class="ob tf">'+opts.map(function(x,j){return '<button class="tfo '+(x.v?'yes':'no2')+'" data-a="ans" data-j="'+j+'" style="--k:'+j+'"><span class="ti">'+(x.v?'✓':'✕')+'</span><b>'+esc(x.t)+'</b></button>'}).join('')+'</div>'
   :'<div class="ob">'+opts.map(function(x,j){return '<button data-a="ans" data-j="'+j+'" style="--k:'+j+'"><i>'+String.fromCharCode(65+j)+'</i><span>'+esc(x.t)+'</span></button>'}).join('')+'</div>';
  o.innerHTML='<div class="bx qb"><div class="qh"><small>🔎 Topildi!</small><div class="qw">'+letters+'</div></div><div class="qbody">'
   +'<div class="qk">'+(tf?'✔ To’g’ri yoki noto’g’ri?':'📝 Test savoli')+'</div><div class="qq">'+esc(t.q)+'</div>'+body+'<div id="ws-rs"></div></div></div>';
  R.appendChild(o)}
function answer(j){
  var P=PL;if(!P||!P.cur||P.cur.done)return;var c=P.cur,x=c.opts[j];if(!x)return;c.done=1;
  var w=P.ws.words[c.i],t=w.t,good=!!x.ok;
  $$('#ws-q .ob button').forEach(function(b,k){b.disabled=true;if(c.opts[k].ok)b.classList.add('ok');else if(k===j)b.classList.add('no')});
  var bx=$('#ws-q .bx');if(bx&&!good){bx.classList.remove('shake');void bx.offsetWidth;bx.classList.add('shake')}
  P.asked++;
  if(good){P.right++;award(c.i,1,true)}else{award(c.i,.5,false);var ct=c.opts.filter(function(o){return o.ok})[0];P.miss.push({a:w.a,q:t.q,r:ct?ct.t:'',e:t.e||''})}
  floatPts(good?'+1':'+0,5',good);
  var rs=$('#ws-rs');
  if(rs)rs.innerHTML='<div class="rs '+(good?'ok':'no')+'"><span class="rp">'+(good?'+1':'+0,5')+'</span><div><b>'+(good?'To’g’ri! Barakalla 🎉':'Xato, lekin atamani topdingiz')+'</b>'+(good?'':(t.k==='mcq'?'<small>To’g’ri javob: '+esc(c.opts.filter(function(o){return o.ok})[0].t)+'</small>':'<small>Bayonot aslida '+(t.c?'to’g’ri':'noto’g’ri')+' edi.</small>'))+(t.e?'<small>'+esc(t.e)+'</small>':'')+'</div></div><div class="row" style="margin-top:12px;justify-content:center"><button class="pri" data-a="next">Davom etish ▶</button></div>';
  if(good&&window.confetti)try{confetti(innerWidth/2,innerHeight*.35,26)}catch(e){}}
function nextQ(){var o=$('#ws-q');if(o)o.remove();if(PL){PL.cur=null;PL.busy=0;checkEnd()}}
function checkEnd(){var P=PL;if(!P||P.end)return;if(Object.keys(P.fd).length>=P.ws.words.length)finish()}
function finish(){
  var P=PL;if(!P||P.end)return;P.end=1;clearInterval(P.timer);P.el=Math.floor((Date.now()-P.t0)/1000);hookStat();
  if(window.confetti)for(var n=0;n<4;n++)(function(n){setTimeout(function(){try{confetti(innerWidth*(.2+.2*n),innerHeight*.25,40)}catch(e){}},n*250)})(n);
  var N=P.ws.words.length,ratio=N?P.score/N:0,stars=ratio>=.85?3:ratio>=.55?2:1;
  setTimeout(function(){if(PL!==P)return;var o=document.createElement('div');o.className='ov';o.id='ws-end';
    o.innerHTML='<div class="bx"><div class="big trophy">🏆</div><h2>Hamma atama topildi!</h2><div class="stars">'+[0,1,2].map(function(k){return '<span class="'+(k<stars?'on':'')+'" style="--k:'+k+'">⭐</span>'}).join('')+'</div>'
      +'<div class="stt"><div><b id="ws-cu1">0</b><small>ball</small></div><div><b>'+tfmt(P.el)+'</b><small>vaqt</small></div>'+(P.asked?'<div><b>'+(P.asked-P.miss.length)+' / '+P.asked+'</b><small>to’g’ri javob</small></div>':'')+'</div>'
      +(P.miss.length?'<div class="mis"><b>Qaytadan ko’ring:</b>'+P.miss.map(function(m){return '<div><b>'+esc(m.a)+'</b>: '+esc(m.q)+'<br><span style="color:#0A5C38">To’g’ri javob: '+esc(m.r)+'</span>'+(m.e?'<br><small class="hint">'+esc(m.e)+'</small>':'')+'</div>'}).join('')+'</div>':'')
      +'<div class="row" style="margin-top:14px;justify-content:center">'+(P.hooks?'<button class="pri" data-a="exit">🏆 Natijalarni ko’rish</button>':'<button class="sec" data-a="exit">Yopish</button><button class="pri" data-a="again">🔄 Qayta o’ynash</button>')+'</div></div>';
    R.appendChild(o);countUp($('#ws-cu1'),P.score,1100,' / '+N)},700)}
function exitPlay(){var P=PL;if(!P)return;if(P.timer)clearInterval(P.timer);PL=null;
  if(P.from){S=P.from;R.className='';paintEdit()}else close()}

/* ===== javoblar ko‘rinishi (o‘qituvchi uchun) ===== */
function showAnswers(l){
  var ws=clone(l.ws);ensureLay(ws);if(!ws.lay)return;open();AN={l:l};R.className='';
  var L=ws.lay,key={};L.p.forEach(function(p,q){var n=units(ws.words[p.i].a).length;for(var k=0;k<n;k++)key[(p.r+k*p.dr)+','+(p.c+k*p.dc)]=q%COL.length});
  var W=Math.min(innerWidth-60,520),s=Math.max(18,Math.floor(W/L.n));
  var grid='<div class="pvg" style="grid-template-columns:repeat('+L.n+','+s+'px)">'+L.g.map(function(row,r){return row.map(function(ch,c){var k=key[r+','+c];return '<i style="width:'+s+'px;height:'+s+'px;font-size:'+Math.round(s*(ch.length>1?.34:.5))+'px'+(k!=null?';background:'+COL[k]+'55':'')+'">'+esc(ch)+'</i>'}).join('')}).join('')+'</div>';
  R.innerHTML='<div class="hd"><button class="ic" data-a="close" aria-label="Yopish">✕</button><b>'+esc(l.title||'So’z qidiruv')+' — javoblar</b><button class="sec" data-a="wdl">⬇ Word</button><button class="sec" data-a="wdlk">⬇ Javoblar bilan</button></div><div class="an"><div class="cd"><div class="pv">'+grid+'</div></div>'
   +'<div class="cd">'+ws.words.map(function(w,i){var t=w.t;return '<div style="padding:9px 0;'+(i?'border-top:1px dashed #E3E7F8':'')+'"><b>'+(i+1)+'. '+esc(w.a)+'</b> — '+esc(w.q)
     +(t?'<div class="hint" style="margin-top:4px"><b>'+(t.k==='mcq'?'Test':'To’g’ri / noto’g’ri')+':</b> '+esc(t.q)+'<br>'+(t.k==='mcq'?t.o.map(function(o,k){return (k===t.c?'<b style="color:#0A8F5B">':'<span>')+String.fromCharCode(65+k)+') '+esc(o)+(k===t.c?'</b>':'</span>')}).join('<br>'):'<b style="color:#0A8F5B">Javob: '+(t.c?'To’g’ri':'Noto’g’ri')+'</b>')+(t.e?'<br><i>'+esc(t.e)+'</i>':'')+'</div>':'')+'</div>'}).join('')+'</div></div>'}

/* ===== bosishlar ===== */
function onClick(e){
  if(e.target&&e.target.id==='ws-lbo'){e.target.remove();return}
  var pp=R&&R.querySelector('#ws-pop');if(pp&&!pp.hidden&&!(e.target.closest&&e.target.closest('.wm')))pp.hidden=true;
  var b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;
  if(PL||(AN&&(a==='close'||a==='wdl'||a==='wdlk'))){
    if(a==='exit'){if(PL&&PL.hooks&&PL.hooks.leave)PL.hooks.leave();else exitPlay()}
    else if(a==='lb'){lbToggle()}
    else if(a==='lbx'){var lo=$('#ws-lbo');if(lo)lo.remove()}
    else if(a==='ans'){answer(+b.dataset.j)}
    else if(a==='next'){nextQ()}
    else if(a==='again'){if(PL.hooks)return;var P=PL;PL=null;if(P.timer)clearInterval(P.timer);playStart(P.l,P.ws,P.from)}
    else if(a==='close'){close()}
    else if((a==='wdl'||a==='wdlk')&&AN){window.WordSearch.docx(AN.l,a==='wdlk').catch(function(){say('Yuklab bo’lmadi — internetni tekshiring')})}
    return}
  if(AN){return}
  if(!S||S.v!=='edit')return;
  var row=b.closest('.wr'),i=row?+row.dataset.r:-1;
  if(a==='close'){if(S.chg&&!confirm('O’zgarishlar saqlanmagan. Chiqasizmi?'))return;close()}
  else if(a==='save')save(true);
  else if(a==='tg'){
    S.open=S.open===i?-1:i;paintList();
    if(S.open===i){var r=$('.wr[data-r="'+i+'"]');if(r){var f=r.querySelector('input.tl');if(f&&!f.value)f.focus();setTimeout(function(){r.scrollIntoView({block:'nearest',behavior:'smooth'})},30)}}}
  else if(a==='add'){
    if(S.words.length>=MAXW){msg('#ws-m','Eng ko’pi '+MAXW+' ta atama.',1);return}
    msg('#ws-m','');S.note='';
    var last=S.words[S.words.length-1],ex=last&&!clean(last.a)&&!clean(last.q)?S.words.length-1:-1;
    if(ex<0){S.words.push({a:'',q:'',t:null});ex=S.words.length-1}
    S.open=ex;S.chg=1;paintList();
    var nr=$('.wr[data-r="'+ex+'"]');if(nr){var ni=nr.querySelector('input.tl');if(ni)ni.focus();setTimeout(function(){nr.scrollIntoView({block:'nearest',behavior:'smooth'})},30)}}
  else if(a==='del'){S.words.splice(i,1);S.open=-1;S.chg=1;S.lay=null;S.note='';paintList();paintPrev()}
  else if(a==='kind')setKind(i,b.dataset.k);
  else if(a==='cor'){S.words[i].t.c=+b.dataset.j;S.chg=1}
  else if(a==='tfv'){S.words[i].t.c=b.dataset.v==='1';S.chg=1;paintList()}
  else if(a==='aitg'){S.aiOpen=!S.aiOpen;paintAi()}
  else if(a==='fdel'){S.ai.files.splice(+b.dataset.i,1);var fe=$('#ws-fl');if(fe)fe.innerHTML=fileChips()}
  else if(a==='cnt'){S.ai.count=+b.dataset.n;$$('#ws-cnt button').forEach(function(x){x.classList.toggle('on',x===b)})}
  else if(a==='lv'){S.ai.level=+b.dataset.n;$$('#ws-lv button').forEach(function(x){x.classList.toggle('on',x===b)})}
  else if(a==='qt'){S.ai.qt=b.dataset.n;$$('#ws-qt button').forEach(function(x){x.classList.toggle('on',x===b)});var qh=$('#ws-qh');if(qh)qh.textContent=QHINT[S.ai.qt]}
  else if(a==='df'){var nd=b.dataset.n;S.show=nd==='a'?'a':(S.show==='a'?'q':S.show);S.chg=1;$$('#ws-df button').forEach(function(x){x.classList.toggle('on',x===b)});paintSet();paintList();paintPrev()}
  else if(a==='settg'){S.setOpen=!S.setOpen;paintSet()}
  else if(a==='sz'||a==='dr'||a==='sh'){
    var n=b.dataset.n;if(a==='sz')S.size=+n;else if(a==='dr')S.dirs=n;else S.show=n;S.chg=1;S.lay=null;paintSet();paintPrev()}
  else if(a==='ai')aiGen();
  else if(a==='pv'){if(valid().length<2)return;S.lay=null;var o=wsOf();o.lay=null;S.lay=makeLay(o);paintPrev()}
  else if(a==='pvk'){S.pvKey=!S.pvKey;paintPrev()}
  else if(a==='wm'){var pop=$('#ws-pop');if(pop)pop.hidden=!pop.hidden}
  else if(a==='dl'||a==='dlk'){var p2=$('#ws-pop');if(p2)p2.hidden=true;download(a==='dlk')}
  else if(a==='try'){
    var vs=valid();if(vs.length<MINW){msg('#ws-m','Sinash uchun kamida '+MINW+' ta to’liq atama kerak.',1);return}
    var tbd=vs.filter(function(w){return tBad(w.t)})[0];
    if(tbd){reveal(tbd,'Avval to’liq bo’lmagan nazorat savolini tuzating.');return}
    var ws=wsOf();if(!ws.lay){msg('#ws-m','To’r joylashmadi.',1);return}playStart({title:clean(S.title)||defTitle()},clone(ws),S)}}

/* ===== tashqi API ===== */
window.WordSearch={
  create:function(){startEdit({m:'wsearch',title:'',ws:{words:[],size:0,dirs:'d',show:'q'}},true)},
  createFrom:function(o){startEdit({m:'wsearch',title:o.title||'',ws:{words:o.words||[],size:0,dirs:'d',show:'q'}},true);S.chg=1},
  edit:function(l){if(l&&l.ws)startEdit(l,false)},
  host:function(l){if(!(l&&l.ws))return;if(window.WsRoom)window.WsRoom.choose(l);else playStart(l,clone(l.ws),null)},
  play:function(l,ws,hooks){if(l&&ws)playStart(l,clone(ws),null,hooks||null)},
  prep:function(ws){var c=clone(ws);ensureLay(c);return c},
  hide:function(){if(R&&PL){R.hidden=true;document.documentElement.style.overflow='';document.documentElement.classList.remove('ws-open')}},
  show:function(){if(R&&PL){R.hidden=false;document.documentElement.style.overflow='hidden';document.documentElement.classList.add('ws-open');setTimeout(fit,30)}},
  board:function(){lbRefresh()},
  end:function(){if(PL&&PL.hooks)close()},
  stop:function(){if(R&&!R.hidden)close()},
  docx:function(l,withKey){var ws=clone(l.ws);ensureLay(ws);return makeDocx(l.title||'So’z qidiruv',ws,!!withKey).then(function(b){saveBlob(b,fname(l.title)+(withKey?' (javoblar)':'')+'.docx');say('Word fayl yuklab olindi')})},
  answers:function(l){if(l&&l.ws)showAnswers(l)},
  _t:{units:units,genGrid:genGrid,makeLay:makeLay,tClean:tClean,snapTest:function(n,r0,c0,r1,c1){PL={n:n};var o=snap(r0,c0,r1,c1);PL=null;return o}}
};
})();
