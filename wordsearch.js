/* InterDars — So‘z qidiruv (skanvord): atamani topib chizing, so‘ng nazorat savoliga javob bering.
   app.html'da crossword.js dan keyin yuklanadi. Saqlash: window.IDApp.saveLesson (app.html'da).
   Ma’lumot: lesson.m='wsearch', lesson.ws={words:[{a:'HUJAYRA',q:'ta’rif',t:null|{k:'mcq',q,o:[4],c:0,e}|{k:'tf',q,c:true,e}}],
     size:0|10|12|15, dirs:'b'|'d'|'r', show:'q'|'qa', lay:{n,g:[[harf]],p:[{i,r,c,dr,dc}],sig}}.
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
function defTitle(){var n=who();return n?n+'ning so’z qidiruvi':'So’z qidiruv'}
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
function okWord(w){var u=units(w.a);return u.length>=3&&u.length<=LIMA&&clean(w.q).length>=3&&!/[\d\s]/.test(String(w.a).trim())}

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
var VI='0B7A70',GR='69739A',INK='1B2340';
function rp(o){o=o||{};return '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>'+(o.bold?'<w:b/>':'')+'<w:color w:val="'+(o.col||INK)+'"/>'+(o.pos?'<w:position w:val="'+o.pos+'"/>':'')+'<w:sz w:val="'+(o.sz||24)+'"/>'+(o.u?'<w:u w:val="single" w:color="7FD6CC"/>':'')+'</w:rPr>'}
function run(t,o){return '<w:r>'+rp(o)+'<w:t xml:space="preserve">'+x(t)+'</w:t></w:r>'}
function para(runs,o){o=o||{};return '<w:p><w:pPr>'+(o.keep?'<w:keepNext/>':'')+(o.bdr?'<w:pBdr><w:top w:val="single" w:sz="4" w:space="8" w:color="E1E6F4"/></w:pBdr>':'')+(o.tab?'<w:tabs><w:tab w:val="left" w:pos="'+o.tab+'"/></w:tabs>':'')+'<w:spacing w:before="'+(o.b||0)+'" w:after="'+(o.a==null?80:o.a)+'"/>'+(o.tab?'<w:ind w:left="'+(o.left||o.tab)+'" w:hanging="'+(o.hang||o.tab)+'"/>':'')+(o.c?'<w:jc w:val="center"/>':'')+'</w:pPr>'+runs+'</w:p>'}
function drw(rid,id,name,cx,cy){return '<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="'+name+'" descr="'+name+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="'+name+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>'}
function rrect(g,X,Y,w,h,r){g.beginPath();g.moveTo(X+r,Y);g.arcTo(X+w,Y,X+w,Y+h,r);g.arcTo(X+w,Y+h,X,Y+h,r);g.arcTo(X,Y+h,X,Y,r);g.arcTo(X,Y,X+w,Y,r);g.closePath()}
function gridCanvas(ws,withKey){
  var lay=ensureLay(ws),n=lay.n,cs=64,cv=document.createElement('canvas');cv.width=n*cs;cv.height=n*cs;
  var g=cv.getContext('2d'),F='"Segoe UI",Calibri,Arial,sans-serif';
  g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);
  if(withKey)lay.p.forEach(function(p,k){var len=units(ws.words[p.i].a).length,x1=(p.c+.5)*cs,y1=(p.r+.5)*cs,x2=(p.c+(len-1)*p.dc+.5)*cs,y2=(p.r+(len-1)*p.dr+.5)*cs;
    g.save();g.globalAlpha=.42;g.strokeStyle=COL[k%COL.length];g.lineWidth=cs*.74;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.restore()});
  g.strokeStyle='#CFE6E3';g.lineWidth=2;
  for(var i=0;i<=n;i++){g.beginPath();g.moveTo(i*cs,0);g.lineTo(i*cs,n*cs);g.stroke();g.beginPath();g.moveTo(0,i*cs);g.lineTo(n*cs,i*cs);g.stroke()}
  g.fillStyle='#1B2340';g.textAlign='center';g.textBaseline='middle';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++){var ch=lay.g[r][c];g.font='700 '+Math.round(cs*(ch.length>1?.42:.56))+'px '+F;g.fillText(ch,c*cs+cs/2,r*cs+cs/2+2)}
  return{cv:cv,n:n}}
function docxXml(title,ws,withKey,gm,hasLogo){
  var body=[],W=ws.words,nq=W.filter(function(w){return w.t}).length;
  body.push(para(run(title,{bold:1,sz:40,col:VI}),{c:1,a:40}));
  body.push(para(run('So’z qidiruv  ·  '+W.length+' ta atama'+(withKey?'  ·  Javoblar bilan':''),{sz:21,col:GR}),{c:1,a:160}));
  if(!withKey)body.push(para(run('Ism: ______________________   Sinf: ________   Ball: ________',{sz:22}),{c:1,a:120}));
  body.push(para(run('Ta’rifga qarab atamani toping va ustidan chizing (gorizontal, vertikal'+(ws.dirs==='b'?'':', diagonal')+(ws.dirs==='r'?', teskari':'')+').'+(nq?' Atamani topsangiz 0,5 ball, nazorat savoliga to’g’ri javob bersangiz 1 ball.':''),{sz:21,col:GR}),{c:1,a:120}));
  body.push(para('<w:r>'+rp({})+drw('rId2',1,'So’z qidiruv',gm.cx,gm.cy)+'</w:r>',{c:1,b:60,a:160}));
  body.push(para(run('Ta’riflar',{bold:1,sz:28,col:VI}),{b:200,a:120,keep:1}));
  W.forEach(function(w,i){body.push(para(run((i+1)+'.',{bold:1,sz:23,col:VI})+'<w:r>'+rp({sz:23})+'<w:tab/></w:r>'+run(w.q,{sz:23})+run('   ('+units(w.a).length+' harf)',{sz:19,col:'8A93B4'})+(withKey?run('   →  '+w.a,{bold:1,sz:23,col:'0F9D6B'}):''),{tab:520,a:90}))});
  if(nq){
    body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    body.push(para(run('Nazorat savollari',{bold:1,sz:32,col:VI}),{a:60}));
    body.push(para(run('Har bir atamani topgach, shu atamaga oid savolga javob bering.',{sz:21,col:GR}),{a:160}));
    W.forEach(function(w,i){var t=w.t;if(!t)return;
      body.push(para(run((i+1)+'.',{bold:1,sz:23,col:VI})+'<w:r>'+rp({sz:23})+'<w:tab/></w:r>'+run(t.q,{bold:1,sz:23}),{tab:520,a:50,keep:1}));
      if(t.k==='mcq')t.o.forEach(function(o,k){var yes=withKey&&k===t.c;body.push(para(run(String.fromCharCode(65+k)+')  '+o+(yes?'   (to’g’ri javob)':''),{sz:22,bold:yes,col:yes?'0F9D6B':INK}),{tab:900,left:900,hang:380,a:30}))});
      else body.push(para(run('To’g’ri   /   Noto’g’ri'+(withKey?'      Javob:  '+(t.c?'To’g’ri':'Noto’g’ri'):''),{sz:22,bold:withKey,col:withKey?'0F9D6B':INK}),{tab:900,left:900,hang:380,a:30}));
      if(withKey&&t.e)body.push(para(run('Izoh: '+t.e,{sz:19,col:GR}),{tab:900,left:900,hang:380,a:30}));
      body.push(para('',{a:70}))})}
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document '+NS+'><w:body>'+body.join('')+'<w:sectPr><w:footerReference w:type="default" r:id="rId1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1300" w:left="1000" w:header="400" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>'}
function footerXml(hasLogo){
  var logo=hasLogo?'<w:hyperlink r:id="rId2"><w:r>'+rp({pos:-8})+drw('rId1',2,'Metodify',250000,250000)+'</w:r></w:hyperlink>'+run('  ',{sz:21}):'';
  var link='<w:hyperlink r:id="rId2"><w:r>'+rp({bold:1,sz:21,col:VI,u:1})+'<w:t>metodify.uz</w:t></w:r></w:hyperlink>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr '+NS+'>'+para(logo+run('Darslaringizni ',{sz:21,col:GR})+link+run(' bilan yanada qiziqarli o’tkazing',{sz:21,col:GR}),{c:1,bdr:1,a:0})+'</w:ftr>'}
function getLogo(){
  var ld=function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()})};
  return ld('/icon-192.png').catch(function(){return ld('https://metodify.uz/icon-192.png')}).catch(function(){return null})}
async function makeDocx(title,ws,withKey){
  var Z=await jszip(),z=new Z(),G=gridCanvas(ws,withKey),sz=Math.min(520,Math.floor(9300/G.n)),gm={cx:G.n*sz*635,cy:G.n*sz*635};
  var png=await new Promise(function(ok){G.cv.toBlob(ok,'image/png')});if(!png)throw new Error('png');
  var gbuf=await png.arrayBuffer(),logo=await getLogo(),RT='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+RT+'officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+RT+'footer" Target="footer1.xml"/><Relationship Id="rId2" Type="'+RT+'image" Target="media/grid.png"/></Relationships>');
  z.file('word/_rels/footer1.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+(logo?'<Relationship Id="rId1" Type="'+RT+'image" Target="media/logo.png"/>':'')+'<Relationship Id="rId2" Type="'+RT+'hyperlink" Target="https://metodify.uz" TargetMode="External"/></Relationships>');
  z.file('word/media/grid.png',gbuf);if(logo)z.file('word/media/logo.png',logo);
  z.file('word/document.xml',docxXml(title,ws,withKey,gm,!!logo));
  z.file('word/footer1.xml',footerXml(!!logo));
  return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
function saveBlob(b,name){var a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500)}
function fname(t){return (String(t||'so’z qidiruv').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60)||'so’z qidiruv')}

/* ===== uslublar ===== */
var CSS=`#ws{position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;font-family:inherit;color:#1B2340;background:#F1F8F7;overflow:hidden;color-scheme:light}#ws[hidden]{display:none}
html.ws-open body>*:not(#ws){visibility:hidden!important}
#ws button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;margin:0;text-transform:none;letter-spacing:0;min-width:0;min-height:0}#ws button:disabled{opacity:.45;cursor:default}
#ws :focus-visible{outline:3px solid #FFC53D;outline-offset:2px}
#ws .sv{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
#ws .hd{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#fff;border-bottom:1px solid #D8ECE9;min-height:62px;box-sizing:border-box;flex:none;padding-top:max(10px,env(safe-area-inset-top))}
#ws .hd b{flex:1;min-width:0;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ws .ic{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:#E7F4F2;color:#0B7A70;flex:none}
#ws .pri{background:#0FB5A0;color:#fff;font-weight:800;border-radius:14px;padding:11px 18px;box-shadow:0 4px 0 #0A8576}.pri:active{transform:translateY(3px);box-shadow:0 1px 0 #0A8576}
#ws .sec{background:#E7F4F2;color:#0B6F66;font-weight:800;border-radius:14px;padding:10px 14px}
#ws .bd{flex:1;min-height:0;overflow:auto;padding:14px 14px 90px;max-width:860px;width:100%;margin:0 auto;box-sizing:border-box}
#ws .cd{background:#fff;border:2px solid #D8ECE9;border-radius:20px;padding:14px;margin-bottom:14px}
#ws h3{font-size:16px;margin:0 0 8px}
#ws .hint{color:#69739A;font-size:13.5px;line-height:1.45}
#ws input,#ws textarea,#ws select{font:inherit;font-size:15px;color:#1B2340;background:#F6FBFA;border:2px solid #D8ECE9;border-radius:12px;padding:9px 11px;width:100%;box-sizing:border-box;margin:0}
#ws textarea{resize:none;overflow:hidden;min-height:44px}
#ws input:focus,#ws textarea:focus,#ws select:focus{border-color:#0FB5A0;outline:0}
#ws .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#ws .seg{display:flex;gap:6px;flex-wrap:wrap}
#ws .seg button{padding:8px 12px;border-radius:11px;background:#F1F8F7;border:2px solid #D8ECE9;font-weight:800;font-size:14px}
#ws .seg button.on{background:#0FB5A0;border-color:#0FB5A0;color:#fff}
#ws .wr{border:2px solid #D8ECE9;border-radius:16px;padding:10px;margin-bottom:10px;background:#fff}
#ws .wr.bad{border-color:#FFB4A8}
#ws .wr .r1{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.6fr) auto;gap:8px;align-items:start}
#ws .wr .tl{font-weight:800;letter-spacing:.04em;text-transform:uppercase}
#ws .wr .fu{margin-top:8px;padding-top:8px;border-top:1px dashed #D8ECE9}
#ws .opt{display:flex;gap:8px;align-items:center;margin-top:6px}
#ws .opt input[type=radio]{width:22px;height:22px;flex:none;accent-color:#0FB5A0;padding:0}
#ws .msg{font-weight:700;font-size:13.5px;margin-top:6px;color:#0B6F66}#ws .msg.err{color:#C93B2B}
#ws .pv{display:grid;justify-content:center;margin-top:8px}
#ws .pvg{display:grid;background:#fff;border:2px solid #BFE3DE;border-radius:12px;overflow:hidden;position:relative;user-select:none}
#ws .pvg i{display:grid;place-items:center;font-style:normal;font-weight:800;color:#1B2340;border:1px solid #E3F1EF;aspect-ratio:1}
#ws .pvg i.k{background:rgba(15,181,160,.2);color:#0B6F66}
#ws .bar{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #D8ECE9;padding:10px 14px max(10px,env(safe-area-inset-bottom));display:flex;gap:8px;flex-wrap:wrap;justify-content:center;z-index:5}
@media(max-width:560px){#ws .wr .r1{grid-template-columns:1fr auto}#ws .wr .r1 .tc{grid-column:1/2}#ws .wr .r1 .qc{grid-column:1/3;grid-row:2}}
/* o‘ynash */
#ws.dark{background:#10223A;color:#fff;color-scheme:dark}
#ws.dark .hd{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.12)}
#ws.dark .ic{background:rgba(255,255,255,.12);color:#fff}
#ws .pl{display:flex;flex-direction:column;height:100%;min-height:0}
#ws .pst{display:flex;gap:6px;flex:none}#ws .pst span{background:rgba(255,255,255,.13);border-radius:999px;padding:5px 10px;font-weight:800;font-size:13px;white-space:nowrap}
#ws .pm{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:10px;overflow:auto;align-items:center}
@media(min-width:900px){#ws .pm{flex-direction:row;align-items:flex-start;justify-content:center;gap:22px;padding:16px}}
#ws .gw{position:relative;flex:none;touch-action:none;user-select:none;-webkit-user-select:none}
#ws .wg{display:grid;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.35);cursor:crosshair}
#ws .wc{display:grid;place-items:center;color:#1B2340;font-weight:800;border:1px solid #E3F1EF;box-sizing:border-box;font-size:calc(var(--s)*.52);line-height:1}
#ws .wc.m{font-size:calc(var(--s)*.34)}
#ws .wc.f{color:#0B3D38}
#ws svg.ov2{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:14px}
#ws .cl{flex:1 1 auto;min-width:0;width:100%;max-width:560px;display:flex;flex-direction:column;gap:7px}
#ws .ci{display:flex;gap:9px;align-items:flex-start;background:rgba(255,255,255,.09);border:2px solid transparent;border-radius:14px;padding:9px 11px;font-size:15px;line-height:1.4}
#ws .ci .n{flex:none;width:24px;height:24px;border-radius:8px;background:rgba(255,255,255,.16);display:grid;place-items:center;font-size:13px;font-weight:800}
#ws .ci.d{background:rgba(15,181,160,.18);border-color:var(--c,#0FB5A0)}
#ws .ci.d .n{background:var(--c,#0FB5A0);color:#10223A}
#ws .ci .tm2{display:block;font-weight:800;letter-spacing:.05em;color:#7FF0DF}
#ws .ci .pt{margin-left:auto;flex:none;font-weight:800;font-size:13px;white-space:nowrap;color:#FFD76A}
#ws .ci .ln{display:block;color:rgba(255,255,255,.62);font-size:12.5px}
#ws .lst{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:2px}
#ws .lst span{background:rgba(255,255,255,.12);border-radius:9px;padding:3px 9px;font-weight:800;font-size:13px;letter-spacing:.04em}
#ws .lst span.d{text-decoration:line-through;opacity:.45}
#ws .ov{position:absolute;inset:0;z-index:8;background:rgba(6,12,30,.8);display:grid;place-items:center;padding:14px;backdrop-filter:blur(6px);overflow:auto}
#ws .bx{background:#fff;color:#1B2340;border-radius:24px;padding:20px;max-width:520px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.45);box-sizing:border-box}
#ws .bx .big{font-size:44px;text-align:center}#ws .bx h2{font-size:22px;text-align:center;margin:4px 0 8px}
#ws .fnd{text-align:center;font-weight:800;color:#0B6F66;font-size:14px;letter-spacing:.02em}
#ws .fnd b{display:block;font-size:26px;letter-spacing:.08em;color:#1B2340;margin-top:2px}
#ws .qq{font-size:18px;font-weight:800;line-height:1.4;margin:12px 0}
#ws .ob{display:flex;flex-direction:column;gap:8px}
#ws .ob button{text-align:left;padding:12px 14px;border-radius:14px;background:#F1F8F7;border:2px solid #D8ECE9;font-weight:700;font-size:15.5px;line-height:1.35}
#ws .ob.tf{flex-direction:row}#ws .ob.tf button{flex:1;text-align:center;font-weight:800;padding:16px 8px;font-size:17px}
#ws .ob button:active:not(:disabled){transform:scale(.98)}
#ws .ob button.ok{background:#D7F6E6;border-color:#22B573;color:#0A5C38}
#ws .ob button.no{background:#FFE1DC;border-color:#E5604D;color:#8C1F12}
#ws .ob button:disabled{opacity:1}#ws .ob button:disabled:not(.ok):not(.no){opacity:.5}
#ws .rs{margin-top:12px;padding:11px 13px;border-radius:14px;font-weight:700;font-size:14.5px;line-height:1.45}
#ws .rs.ok{background:#D7F6E6;color:#0A5C38}#ws .rs.no{background:#FFF0D2;color:#7A4B00}
#ws .rs small{display:block;font-weight:600;margin-top:4px;opacity:.85}
#ws .stt{display:flex;gap:8px;justify-content:center;margin:14px 0}
#ws .stt div{background:#F1F8F7;border-radius:14px;padding:10px 14px;text-align:center;min-width:80px}#ws .stt b{display:block;font-size:22px}#ws .stt small{color:#69739A;font-weight:700}
#ws .mis{margin-top:6px;text-align:left;font-size:14px}#ws .mis div{padding:7px 0;border-top:1px dashed #D8ECE9}
#ws .toast{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);background:#10223A;color:#fff;padding:9px 16px;border-radius:14px;font-weight:800;z-index:9;border:2px solid #0FB5A0;white-space:nowrap}
#ws .shake{animation:wsk .35s}@keyframes wsk{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
#ws .an{padding:14px;overflow:auto;flex:1}#ws .an .cd{max-width:760px;margin:0 auto 12px}
#ws .ai{border-style:dashed}`;

/* ===== qobiq ===== */
function $(s){return R&&R.querySelector(s)}
function $$(s){return R?[].slice.call(R.querySelectorAll(s)):[]}
function open(){
  if(!document.getElementById('ws-css')){var s=document.createElement('style');s.id='ws-css';s.textContent=CSS;document.head.appendChild(s)}
  if(!R){R=document.createElement('div');R.id='ws';R.setAttribute('role','dialog');R.setAttribute('aria-label','So’z qidiruv');
    R.addEventListener('click',onClick);R.addEventListener('input',onInput);R.addEventListener('change',onChange);
    window.addEventListener('resize',function(){if(PL&&R&&!R.hidden)fit()});
    document.body.appendChild(R)}
  R.hidden=false;R.className='';document.documentElement.style.overflow='hidden';document.documentElement.classList.add('ws-open')}
function close(){
  if(PL&&PL.timer)clearInterval(PL.timer);PL=null;AN=null;
  if(R){R.hidden=true;R.innerHTML='';R.className=''}S=null;document.documentElement.style.overflow='';document.documentElement.classList.remove('ws-open')}

/* ===== muharrir ===== */
function startEdit(l,isNew){
  open();var w=l.ws||{};
  S={v:'edit',l:l,isNew:isNew,title:l.title||(isNew?defTitle():''),words:clone(w.words||[]),size:w.size||0,dirs:w.dirs||'d',show:w.show||'q',
    lay:w.lay?clone(w.lay):null,chg:0,pvKey:false,ai:{files:[],count:8,level:2,busy:false,cool:0},pvT:0};
  S.words.forEach(function(x){x.t=x.t?clone(x.t):null});
  if(!S.words.length&&isNew){S.words.push({a:'',q:'',t:null},{a:'',q:'',t:null},{a:'',q:'',t:null},{a:'',q:'',t:null})}
  paintEdit()}
function valid(){return S.words.filter(okWord)}
function wsOf(){var ws=valid().map(function(w){return{a:normA(w.a),q:clean(w.q),t:tClean(w.t)}}).slice(0,MAXW);
  var o={words:ws,size:S.size,dirs:S.dirs,show:S.show};o.lay=S.lay&&S.lay.sig===sig(o)?S.lay:null;ensureLay(o);S.lay=o.lay;return o}
function rowH(w,i){
  var t=w.t,k=t?t.k:'',bad=(clean(w.a)||clean(w.q))&&(!okWord(w)||leaks(w)||tBad(t));
  var h='<div class="wr'+(bad?' bad':'')+'" data-r="'+i+'"><div class="r1"><div class="tc"><input class="tl" data-f="a" value="'+esc(w.a)+'" placeholder="Atama" maxlength="30" autocapitalize="characters" aria-label="Atama"><small class="hint">'+(units(w.a).length?units(w.a).length+' harf':'3–'+LIMA+' harf, bitta so’z')+'</small></div>'
   +'<div class="qc"><textarea rows="1" data-f="q" placeholder="Ta’rif (javob so’zi unda bo’lmasin)" maxlength="200" aria-label="Ta’rif">'+esc(w.q)+'</textarea></div>'
   +'<button class="ic" data-a="del" aria-label="O’chirish">✕</button></div>'
   +'<div class="fu"><div class="seg" role="group" aria-label="Nazorat savoli"><span class="hint" style="align-self:center">Topgach:</span>'
   +'<button data-a="kind" data-k=""'+(!k?' class="on"':'')+'>Savolsiz</button><button data-a="kind" data-k="mcq"'+(k==='mcq'?' class="on"':'')+'>Test</button><button data-a="kind" data-k="tf"'+(k==='tf'?' class="on"':'')+'>To’g’ri / noto’g’ri</button></div>';
  if(t){
    h+='<div style="margin-top:8px"><textarea rows="1" data-f="tq" placeholder="'+(k==='tf'?'Bayonot (gap): to’g’ri yoki noto’g’ri bo’lishi mumkin':'Savol: ta’rifni takrorlamasin, fikrlashni talab qilsin')+'" maxlength="300">'+esc(t.q)+'</textarea></div>';
    if(k==='mcq'){for(var j=0;j<4;j++)h+='<div class="opt"><input type="radio" name="c'+i+'" data-a="cor" data-j="'+j+'"'+(t.c===j?' checked':'')+' aria-label="To’g’ri variant"><input data-f="o'+j+'" value="'+esc((t.o||[])[j]||'')+'" placeholder="Variant '+String.fromCharCode(65+j)+(t.c===j?' (to’g’ri)':'')+'" maxlength="120"></div>'}
    else h+='<div class="seg" style="margin-top:8px"><button data-a="tfv" data-v="1"'+(t.c?' class="on"':'')+'>Bayonot to’g’ri</button><button data-a="tfv" data-v="0"'+(!t.c?' class="on"':'')+'>Bayonot noto’g’ri</button></div>';
    h+='<input data-f="te" value="'+esc(t.e||'')+'" placeholder="Izoh (ixtiyoriy): nega javob shunday" maxlength="200" style="margin-top:8px">'}
  return h+'</div></div>'}
function paintEdit(){
  if(!R)return;R.className='';
  var ai=S.ai,hasF=ai.files.length;
  R.innerHTML='<div class="hd"><button class="ic" data-a="close" aria-label="Yopish">✕</button><b>'+esc(S.isNew?'Yangi so’z qidiruv':'So’z qidiruvni tahrirlash')+'</b><button class="pri" data-a="save">Saqlash</button></div>'
  +'<div class="bd">'
  +'<div class="cd"><h3>Nomi</h3><input id="ws-t" value="'+esc(S.title)+'" maxlength="80" placeholder="Masalan: Hujayra tuzilishi"></div>'
  +'<div class="cd ai"><h3>✨ AI yordamida (ixtiyoriy)</h3><p class="hint">AI atama, ta’rif va qiyin nazorat savolini tayyorlaydi. Katakka harflarni esa tizim o’zi joylashtiradi, shuning uchun AI limiti kam sarflanadi. Nomni mavzu sifatida yozing yoki darslik faylini yuklang.</p>'
  +'<div class="row" style="margin-top:10px"><label class="sec" style="cursor:pointer">📎 Fayl tanlash<input id="ws-file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx" hidden multiple></label><span class="hint" id="ws-fl">'+ai.files.map(function(f){return esc(f.name)+(f.st==='ok'?' ✓':f.st==='read'?' …':' ✕')}).join(', ')+'</span></div>'
  +'<div class="row" style="margin-top:10px"><span class="hint">Atamalar soni:</span><div class="seg" id="ws-cnt">'+CNTS.map(function(n){return '<button data-a="cnt" data-n="'+n+'"'+(ai.count===n?' class="on"':'')+'>'+n+'</button>'}).join('')+'</div></div>'
  +'<div class="row" style="margin-top:10px"><span class="hint">Qiyinlik:</span><div class="seg" id="ws-lv">'+['Oson','O’rtacha','Qiyin'].map(function(n,i){return '<button data-a="lv" data-n="'+(i+1)+'"'+(ai.level===i+1?' class="on"':'')+'>'+n+'</button>'}).join('')+'</div></div>'
  +'<div class="row" style="margin-top:12px"><button class="pri" id="ws-go" data-a="ai">✨ AI bilan tuzish</button></div><div class="msg" id="ws-am"></div></div>'
  +'<div class="cd"><h3>Sozlamalar</h3><div class="row"><span class="hint">Katak:</span><div class="seg" id="ws-sz">'+[[0,'Avto'],[10,'10×10'],[12,'12×12'],[15,'15×15']].map(function(a){return '<button data-a="sz" data-n="'+a[0]+'"'+(S.size===a[0]?' class="on"':'')+'>'+a[1]+'</button>'}).join('')+'</div></div>'
  +'<div class="row" style="margin-top:10px"><span class="hint">Yo’nalish:</span><div class="seg" id="ws-dr">'+[['b','→ ↓'],['d','+ diagonal'],['r','+ teskari']].map(function(a){return '<button data-a="dr" data-n="'+a[0]+'"'+(S.dirs===a[0]?' class="on"':'')+'>'+a[1]+'</button>'}).join('')+'</div></div>'
  +'<div class="row" style="margin-top:10px"><span class="hint">O’quvchiga:</span><div class="seg" id="ws-sh">'+[['q','Faqat ta’riflar'],['qa','+ atamalar ro’yxati']].map(function(a){return '<button data-a="sh" data-n="'+a[0]+'"'+(S.show===a[0]?' class="on"':'')+'>'+a[1]+'</button>'}).join('')+'</div></div></div>'
  +'<div class="cd"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Atamalar <span id="ws-n" class="hint"></span></h3></div><div id="ws-w" style="margin-top:10px">'+S.words.map(rowH).join('')+'</div>'
  +'<div class="row"><button class="sec" data-a="add">＋ So’z qo’shish</button></div><div class="msg" id="ws-m"></div></div>'
  +'<div class="cd"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Ko’rinishi</h3><div class="row"><button class="sec" data-a="pvk" id="ws-pk">Javoblarni ko’rsat</button><button class="sec" data-a="pv">🔀 Aralashtirish</button></div></div><div class="pv" id="ws-pv"></div></div>'
  +'</div><div class="bar"><button class="sec" data-a="dl">⬇ Word (javobsiz)</button><button class="sec" data-a="dlk">⬇ Word (javoblar bilan)</button><button class="pri" data-a="try">▶ Sinab ko’rish</button></div>';
  $$('#ws-w textarea').forEach(grow);paintCnt();paintPrev()}
function grow(t){if(!t||t.tagName!=='TEXTAREA')return;t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,140)+'px'}
function paintCnt(){var e=$('#ws-n');if(e)e.textContent=valid().length+' / '+MAXW+' · kamida '+MINW}
function msg(id,t,err){var m=$(id);if(m){m.textContent=t||'';m.className='msg'+(err?' err':'')}}
function paintPrev(){
  var el=$('#ws-pv');if(!el)return;var vs=valid();
  if(vs.length<2){el.innerHTML='<p class="hint">Kamida 2 ta to’liq atama yozing — to’r shu yerda ko’rinadi.</p>';return}
  var ws=wsOf(),L=ws.lay;if(!L){el.innerHTML='<p class="hint">To’r joylashmadi — atamalar sonini kamaytiring yoki katakni kattalashtiring.</p>';return}
  var key={};if(S.pvKey)L.p.forEach(function(p){var n=units(ws.words[p.i].a).length;for(var k=0;k<n;k++)key[(p.r+k*p.dr)+','+(p.c+k*p.dc)]=1});
  var W=Math.min(R.clientWidth-60,480),s=Math.max(18,Math.floor(W/L.n));
  el.innerHTML='<div class="pvg" style="grid-template-columns:repeat('+L.n+','+s+'px);font-size:'+Math.round(s*.5)+'px">'+L.g.map(function(row,r){return row.map(function(ch,c){return '<i class="'+(key[r+','+c]?'k':'')+'" style="width:'+s+'px;height:'+s+'px'+(ch.length>1?';font-size:'+Math.round(s*.34)+'px':'')+'">'+esc(ch)+'</i>'}).join('')}).join('')+'</div>';
  var b=$('#ws-pk');if(b)b.textContent=S.pvKey?'Javoblarni yashir':'Javoblarni ko’rsat'}
function prevLater(){clearTimeout(S.pvT);S.pvT=setTimeout(function(){if(S&&S.v==='edit'){S.lay=null;paintCnt();paintPrev()}},600)}
function onInput(e){
  if(!S||S.v!=='edit'||PL||AN)return;var t=e.target;
  if(t.id==='ws-t'){S.title=t.value;S.chg=1;return}
  var row=t.closest&&t.closest('.wr');if(!row||!t.dataset.f)return;
  var i=+row.dataset.r,w=S.words[i],f=t.dataset.f;if(!w)return;S.chg=1;
  if(f==='a'){w.a=t.value;var sm=row.querySelector('small');if(sm)sm.textContent=units(w.a).length?units(w.a).length+' harf':'3–'+LIMA+' harf, bitta so’z';prevLater()}
  else if(f==='q'){w.q=t.value;grow(t);prevLater()}
  else if(w.t){if(f==='tq'){w.t.q=t.value;grow(t)}else if(f==='te')w.t.e=t.value;else if(f.charAt(0)==='o'){w.t.o=w.t.o||['','','',''];w.t.o[+f.charAt(1)]=t.value}}
  row.classList.remove('bad')}
function onChange(e){var t=e.target;
  if(t.id==='ws-file'){aiAdd(t.files);t.value=''}}
function setKind(i,k){
  var w=S.words[i];if(!w)return;
  if(!k)w.t=null;else if(k==='mcq')w.t={k:'mcq',q:w.t&&w.t.q||'',o:(w.t&&w.t.o)||['','','',''],c:(w.t&&w.t.c>=0&&w.t.k==='mcq')?w.t.c:0,e:w.t&&w.t.e||''};
  else w.t={k:'tf',q:w.t&&w.t.q||'',c:w.t&&w.t.k==='tf'?w.t.c:true,e:w.t&&w.t.e||''};
  S.chg=1;var box=$('#ws-w');if(box){box.innerHTML=S.words.map(rowH).join('');$$('#ws-w textarea').forEach(grow)}}
function save(go){
  var ws=valid();
  if(ws.length<MINW){msg('#ws-m','Kamida '+MINW+' ta to’liq atama (atama + ta’rif) kerak.',1);var f=$('#ws-w input');if(f)f.focus();return false}
  var seen={};for(var i=0;i<ws.length;i++){var k=normA(ws[i].a);if(seen[k]){msg('#ws-m','“'+ws[i].a+'” takrorlangan — bittasini o’chiring.',1);return false}seen[k]=1}
  var bad=ws.filter(leaks);if(bad.length){msg('#ws-m','“'+bad[0].a+'” ta’rifida javob so’zi bor — o’zgartiring.',1);return false}
  var tb=ws.filter(function(w){return tBad(w.t)});if(tb.length){msg('#ws-m','“'+tb[0].a+'” nazorat savoli to’liq emas: savol va (test bo’lsa) 4 ta har xil variant yozing yoki “Savolsiz” tanlang.',1);return false}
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
async function aiAdd(list){
  var api=window.aiTestApi,A=S.ai,st=S;list=[].slice.call(list||[]);if(!list.length)return;aiNote('');
  if(!api||!api.read){aiNote('AI bo’limi yuklanmadi — sahifani yangilang.',1);return}
  for(var i=0;i<list.length;i++){var file=list[i];
    if(A.files.length>=3){aiNote('Ko’pi bilan 3 ta fayl',1);break}
    var e=(file.name.split('.').pop()||'').toLowerCase(),it={name:file.name,ext:e,st:'read',text:''};A.files.push(it);fl();
    if(AIX.indexOf(e)<0){it.st='err';aiNote('Bu format qo’llanmaydi (PDF, Word, PowerPoint).',1);continue}
    if(file.size>3*1024*1024){it.st='err';aiNote('Fayl 3 MB dan katta',1);continue}
    try{var r=await api.read(file);
      if(r.err||(r.text||'').length<100){it.st='err';aiNote('Fayldan matn o’qib bo’lmadi.',1)}else{it.st='ok';it.text=r.text}}
    catch(x){it.st='err';aiNote('Faylni o’qib bo’lmadi.',1)}
    if(S!==st)return;fl()}
  function fl(){var el=$('#ws-fl');if(el)el.innerHTML=A.files.map(function(f){return esc(f.name)+(f.st==='ok'?' ✓':f.st==='read'?' …':' ✕')}).join(', ')}}
async function aiGen(){
  var A=S.ai,st=S,api=window.aiTestApi;if(A.busy)return;
  if(!api||!api.authH){aiNote('AI bo’limi yuklanmadi — sahifani yangilang.',1);return}
  if(Date.now()<A.cool){aiNote('Biroz kuting va qayta urinib ko’ring.',1);return}
  var fs=A.files.filter(function(f){return f.st==='ok'}),topic=clean(S.title);
  if(!fs.length&&topic.length<3){aiNote('Avval nomga mavzuni yozing yoki fayl tanlang.',1);var ti=$('#ws-t');if(ti)ti.focus();return}
  var text=fs.map(function(f){return f.text}).join('\n\n').replace(/\s+/g,' ').trim(),max=api.MAXC||120000;if(text.length>max)text=text.slice(0,max);
  var have=S.words.map(function(w){return normA(w.a)}).filter(Boolean);
  A.busy=true;var b=$('#ws-go');if(b)b.disabled=true;aiNote('Atamalar va savollar tayyorlanmoqda… 10–30 soniya kuting.');
  try{
    var res=await fetch('/api/generate-wordsearch',{method:'POST',headers:await api.authH(),body:JSON.stringify({count:A.count,level:A.level,topic:topic,text:text,exclude:have})});
    var data={};try{data=await res.json()}catch(e){}
    if(!res.ok){var er=Error(data.error||'AI xatolik berdi.');er.retry=Number(data.retryAfter)||0;throw er}
    if(S!==st)return;
    var add=(data.words||[]).map(function(w){return{a:normA(w.a),q:clean(w.q),t:tClean(w.t)}}).filter(function(w){return okWord(w)&&!leaks(w)&&have.indexOf(w.a)<0});
    if(!add.length){aiNote('Mos atama topilmadi — boshqa mavzu yoki fayl bilan urinib ko’ring.',1);return}
    S.words=S.words.filter(function(w){return clean(w.a)||clean(w.q)}).concat(add).slice(0,MAXW);S.lay=null;S.chg=1;
    var fl2=S.ai.files,c=S.ai.count,lv=S.ai.level;paintEdit();S.ai.files=fl2;S.ai.count=c;S.ai.level=lv;
    aiNote(add.length+' ta atama qo’shildi. Ta’rif va savollarni o’qib chiqing, kerak bo’lsa tahrirlang.');
    var w2=$('#ws-w');if(w2)w2.scrollIntoView({block:'start',behavior:'smooth'});
    if(window.confetti)try{confetti(innerWidth/2,innerHeight*.3,30)}catch(e){}}
  catch(e){if(S!==st)return;if(e&&e.retry>0)A.cool=Date.now()+Math.min(e.retry,120)*1000;
    aiNote(e&&e.name==='TypeError'?'Aloqa xatosi. Internetni tekshirib, qayta urinib ko’ring.':(e&&e.message)||'Aloqa xatosi.',1)}
  finally{if(S===st){A.busy=false;var b2=$('#ws-go');if(b2)b2.disabled=false}}}

/* ===== o‘ynash ===== */
var DR8=[0,1,1,1,0,-1,-1,-1],DC8=[1,1,0,-1,-1,-1,0,1];
function playStart(l,ws,from){
  ensureLay(ws);if(!ws.lay){say('To’r tuzib bo’lmadi');return}
  open();R.className='dark';
  PL={l:l,ws:ws,L:ws.lay,n:ws.lay.n,us:ws.words.map(function(w){return units(w.a)}),fd:{},score:0,right:0,asked:0,miss:[],t0:Date.now(),el:0,end:0,sel:null,busy:0,from:from||null,s:30};
  PL.timer=setInterval(function(){var e=$('#ws-tm');if(e&&PL&&!PL.end)e.textContent='⏱ '+tfmt(Math.floor((Date.now()-PL.t0)/1000))},1000);
  paintPlay()}
function cellH(r,c){var ch=PL.L.g[r][c];return '<div class="wc'+(ch.length>1?' m':'')+'" data-r="'+r+'" data-c="'+c+'">'+esc(ch)+'</div>'}
function paintPlay(){
  var P=PL,n=P.n,h='';for(var r=0;r<n;r++)for(var c=0;c<n;c++)h+=cellH(r,c);
  R.innerHTML='<div class="pl"><div class="hd"><button class="ic" data-a="exit" aria-label="Chiqish">✕</button><b>'+esc(P.l.title||'So’z qidiruv')+'</b><div class="pst"><span id="ws-fd"></span><span id="ws-sc"></span><span id="ws-tm">⏱ 0:00</span></div></div>'
   +'<div class="pm"><div class="gw" id="ws-gw"><div class="wg" id="ws-gr" style="--n:'+n+';grid-template-columns:repeat('+n+',1fr)">'+h+'</div><svg class="ov2" id="ws-svg" viewBox="0 0 '+n+' '+n+'" preserveAspectRatio="none"></svg></div><div class="cl" id="ws-cl"></div></div></div>';
  var g=$('#ws-gr');g.addEventListener('pointerdown',pDown);g.addEventListener('pointermove',pMove);g.addEventListener('pointerup',pUp);g.addEventListener('pointercancel',pCancel);
  paintClues();paintStat();fit()}
function fit(){
  var P=PL;if(!P||!R)return;var n=P.n,port=innerWidth<900,aw=port?innerWidth-20:Math.min(innerWidth*.56,innerHeight-110),ah=port?innerHeight*.52:innerHeight-110;
  var s=Math.floor(Math.min(aw,ah)/n);s=Math.max(20,Math.min(58,s));P.s=s;
  var gw=$('#ws-gw'),g=$('#ws-gr');if(!g)return;g.style.width=g.style.height=(s*n)+'px';g.style.setProperty('--s',s+'px');if(gw){gw.style.width=gw.style.height=(s*n)+'px'}}
function paintStat(){var P=PL,a=$('#ws-fd'),b=$('#ws-sc');if(a)a.textContent='✅ '+Object.keys(P.fd).length+'/'+P.ws.words.length;if(b)b.textContent='⭐ '+fmt(P.score)}
function paintClues(){
  var P=PL,el=$('#ws-cl');if(!el)return;var W=P.ws.words,h='';
  if(P.ws.show==='qa')h+='<div class="lst">'+shuffle(W.map(function(w,i){return{a:w.a,i:i}})).map(function(o){return '<span class="'+(P.fd[o.i]?'d':'')+'" data-t="'+o.i+'">'+esc(o.a)+'</span>'}).join('')+'</div>';
  P.ord=P.ord||null;
  W.forEach(function(w,i){var f=P.fd[i],c=f?COL[f.k%COL.length]:'';
    h+='<div class="ci'+(f?' d':'')+'" style="'+(f?'--c:'+c:'')+'"><span class="n">'+(i+1)+'</span><div style="flex:1;min-width:0">'+(f?'<span class="tm2">'+esc(w.a)+'</span>':'')+esc(w.q)+'<span class="ln">'+units(w.a).length+' harf</span></div>'+(f?'<span class="pt">+'+fmt(f.pts)+'</span>':'')+'</div>'});
  el.innerHTML=h}
function cellAt(e){var g=$('#ws-gr').getBoundingClientRect(),s=g.width/PL.n,n=PL.n;
  return[Math.max(0,Math.min(n-1,Math.floor((e.clientY-g.top)/s))),Math.max(0,Math.min(n-1,Math.floor((e.clientX-g.left)/s)))]}
function snap(r0,c0,r1,c1){
  var dr=r1-r0,dc=c1-c0,n=PL.n;if(!dr&&!dc)return[[r0,c0]];
  var k=Math.round(Math.atan2(dr,dc)/(Math.PI/4)),i=(k+8)%8,ur=DR8[i],uc=DC8[i];
  var len=Math.max(0,Math.round((dr*ur+dc*uc)/(ur*ur+uc*uc)));
  while(len>0&&(r0+len*ur<0||r0+len*ur>=n||c0+len*uc<0||c0+len*uc>=n))len--;
  var out=[];for(var j=0;j<=len;j++)out.push([r0+j*ur,c0+j*uc]);return out}
function lineEl(cells,col,op,id){
  var a=cells[0],b=cells[cells.length-1];
  return '<line'+(id?' id="'+id+'"':'')+' x1="'+(a[1]+.5)+'" y1="'+(a[0]+.5)+'" x2="'+(b[1]+.5)+'" y2="'+(b[0]+.5)+'" stroke="'+col+'" stroke-opacity="'+op+'" stroke-width=".74" stroke-linecap="round"/>'}
function drawSvg(selCells){
  var P=PL,sv=$('#ws-svg');if(!sv)return;var h='';
  Object.keys(P.fd).forEach(function(i){var f=P.fd[i];h+=lineEl(f.cells,COL[f.k%COL.length],.5)});
  if(selCells&&selCells.length)h+=lineEl(selCells,'#0FB5A0',.45);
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
  P.fd[hit]={cells:cells,k:Object.keys(P.fd).length,pts:0};
  cells.forEach(function(c){var el=R.querySelector('.wc[data-r="'+c[0]+'"][data-c="'+c[1]+'"]');if(el)el.classList.add('f')});
  drawSvg();paintClues();paintStat();
  var t=P.ws.words[hit].t;
  if(t){P.busy=1;setTimeout(function(){ask(hit)},380)}
  else{award(hit,1,null);P.right++;toast('✅ Topildi! +1 ball');checkEnd()}}
function award(i,pts,ok){var P=PL;P.fd[i].pts=pts;P.fd[i].ok=ok;P.score=Math.round((P.score+pts)*10)/10;paintClues();paintStat()}
function toast(t){if(!R)return;var o=R.querySelector('.toast');if(o)o.remove();var d=document.createElement('div');d.className='toast';d.textContent=t;R.appendChild(d);setTimeout(function(){d.remove()},1600)}
/* nazorat savoli oynasi */
function ask(i){
  var P=PL;if(!P)return;var w=P.ws.words[i],t=w.t,o=document.createElement('div');o.className='ov';o.id='ws-q';
  var opts=t.k==='mcq'?shuffle(t.o.map(function(x,j){return{t:x,ok:j===t.c}})):[{t:'To’g’ri',ok:t.c===true,v:1},{t:'Noto’g’ri',ok:t.c===false,v:0}];
  P.cur={i:i,opts:opts,done:0};
  o.innerHTML='<div class="bx"><div class="fnd">🔎 Topildi!<b>'+esc(w.a)+'</b></div><div class="qq">'+(t.k==='tf'?'<small class="hint" style="display:block;font-weight:700">To’g’ri yoki noto’g’ri?</small>':'')+esc(t.q)+'</div>'
   +'<div class="ob'+(t.k==='tf'?' tf':'')+'">'+opts.map(function(x,j){return '<button data-a="ans" data-j="'+j+'">'+esc(x.t)+'</button>'}).join('')+'</div><div id="ws-rs"></div></div>';
  R.appendChild(o)}
function answer(j){
  var P=PL;if(!P||!P.cur||P.cur.done)return;var c=P.cur,x=c.opts[j];if(!x)return;c.done=1;
  var w=P.ws.words[c.i],t=w.t,good=!!x.ok;
  $$('#ws-q .ob button').forEach(function(b,k){b.disabled=true;if(c.opts[k].ok)b.classList.add('ok');else if(k===j)b.classList.add('no')});
  P.asked++;
  if(good){P.right++;award(c.i,1,true)}else{award(c.i,.5,false);var ct=c.opts.filter(function(o){return o.ok})[0];P.miss.push({a:w.a,q:t.q,r:ct?ct.t:'',e:t.e||''})}
  var rs=$('#ws-rs');
  if(rs)rs.innerHTML='<div class="rs '+(good?'ok':'no')+'">'+(good?'✅ To’g’ri! +1 ball':'❌ Noto’g’ri. Atamani topganingiz uchun +0,5 ball.'+(t.k==='mcq'?'<small>To’g’ri javob: '+esc(c.opts.filter(function(o){return o.ok})[0].t)+'</small>':'<small>Bayonot aslida '+(t.c?'to’g’ri':'noto’g’ri')+' edi.</small>'))+(t.e?'<small>'+esc(t.e)+'</small>':'')+'</div><div class="row" style="margin-top:12px;justify-content:center"><button class="pri" data-a="next">Davom etish</button></div>';
  if(good&&window.confetti)try{confetti(innerWidth/2,innerHeight*.35,18)}catch(e){}}
function nextQ(){var o=$('#ws-q');if(o)o.remove();if(PL){PL.cur=null;PL.busy=0;checkEnd()}}
function checkEnd(){var P=PL;if(!P||P.end)return;if(Object.keys(P.fd).length>=P.ws.words.length)finish()}
function finish(){
  var P=PL;if(!P||P.end)return;P.end=1;clearInterval(P.timer);P.el=Math.floor((Date.now()-P.t0)/1000);
  if(window.confetti)for(var n=0;n<4;n++)(function(n){setTimeout(function(){try{confetti(innerWidth*(.2+.2*n),innerHeight*.25,40)}catch(e){}},n*250)})(n);
  var N=P.ws.words.length;
  setTimeout(function(){if(PL!==P)return;var o=document.createElement('div');o.className='ov';o.id='ws-end';
    o.innerHTML='<div class="bx"><div class="big">🏆</div><h2>Hamma atama topildi!</h2><div class="stt"><div><b>'+fmt(P.score)+' / '+N+'</b><small>ball</small></div><div><b>'+tfmt(P.el)+'</b><small>vaqt</small></div>'+(P.asked?'<div><b>'+(P.asked-P.miss.length)+' / '+P.asked+'</b><small>to’g’ri javob</small></div>':'')+'</div>'
      +(P.miss.length?'<div class="mis"><b>Qaytadan ko’ring:</b>'+P.miss.map(function(m){return '<div><b>'+esc(m.a)+'</b>: '+esc(m.q)+'<br><span style="color:#0A5C38">To’g’ri javob: '+esc(m.r)+'</span>'+(m.e?'<br><small class="hint">'+esc(m.e)+'</small>':'')+'</div>'}).join('')+'</div>':'')
      +'<div class="row" style="margin-top:14px;justify-content:center"><button class="sec" data-a="exit">Yopish</button><button class="pri" data-a="again">🔄 Qayta o’ynash</button></div></div>';
    R.appendChild(o)},700)}
function exitPlay(){var P=PL;if(!P)return;if(P.timer)clearInterval(P.timer);PL=null;
  if(P.from){S=P.from;R.className='';paintEdit()}else close()}

/* ===== javoblar ko‘rinishi (o‘qituvchi uchun) ===== */
function showAnswers(l){
  var ws=clone(l.ws);ensureLay(ws);if(!ws.lay)return;open();AN={l:l};R.className='';
  var L=ws.lay,key={};L.p.forEach(function(p,q){var n=units(ws.words[p.i].a).length;for(var k=0;k<n;k++)key[(p.r+k*p.dr)+','+(p.c+k*p.dc)]=q%COL.length});
  var W=Math.min(innerWidth-60,520),s=Math.max(18,Math.floor(W/L.n));
  var grid='<div class="pvg" style="grid-template-columns:repeat('+L.n+','+s+'px)">'+L.g.map(function(row,r){return row.map(function(ch,c){var k=key[r+','+c];return '<i style="width:'+s+'px;height:'+s+'px;font-size:'+Math.round(s*(ch.length>1?.34:.5))+'px'+(k!=null?';background:'+COL[k]+'55':'')+'">'+esc(ch)+'</i>'}).join('')}).join('')+'</div>';
  R.innerHTML='<div class="hd"><button class="ic" data-a="close" aria-label="Yopish">✕</button><b>'+esc(l.title||'So’z qidiruv')+' — javoblar</b><button class="sec" data-a="wdl">⬇ Word</button><button class="sec" data-a="wdlk">⬇ Javoblar bilan</button></div><div class="an"><div class="cd"><div class="pv">'+grid+'</div></div>'
   +'<div class="cd">'+ws.words.map(function(w,i){var t=w.t;return '<div style="padding:9px 0;'+(i?'border-top:1px dashed #D8ECE9':'')+'"><b>'+(i+1)+'. '+esc(w.a)+'</b> — '+esc(w.q)
     +(t?'<div class="hint" style="margin-top:4px"><b>'+(t.k==='mcq'?'Test':'To’g’ri / noto’g’ri')+':</b> '+esc(t.q)+'<br>'+(t.k==='mcq'?t.o.map(function(o,k){return (k===t.c?'<b style="color:#0A8F5B">':'<span>')+String.fromCharCode(65+k)+') '+esc(o)+(k===t.c?'</b>':'</span>')}).join('<br>'):'<b style="color:#0A8F5B">Javob: '+(t.c?'To’g’ri':'Noto’g’ri')+'</b>')+(t.e?'<br><i>'+esc(t.e)+'</i>':'')+'</div>':'')+'</div>'}).join('')+'</div></div>'}

/* ===== bosishlar ===== */
function onClick(e){
  var b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;
  if(PL||(AN&&(a==='close'||a==='wdl'||a==='wdlk'))){
    if(a==='exit'){exitPlay()}
    else if(a==='ans'){answer(+b.dataset.j)}
    else if(a==='next'){nextQ()}
    else if(a==='again'){var P=PL;PL=null;if(P.timer)clearInterval(P.timer);playStart(P.l,P.ws,P.from)}
    else if(a==='close'){close()}
    else if((a==='wdl'||a==='wdlk')&&AN){window.WordSearch.docx(AN.l,a==='wdlk').catch(function(){say('Yuklab bo’lmadi — internetni tekshiring')})}
    return}
  if(AN){return}
  if(!S||S.v!=='edit')return;
  var row=b.closest('.wr'),i=row?+row.dataset.r:-1;
  if(a==='close'){if(S.chg&&!confirm('O’zgarishlar saqlanmagan. Chiqasizmi?'))return;close()}
  else if(a==='save')save(true);
  else if(a==='add'){if(S.words.length>=MAXW){msg('#ws-m','Eng ko’pi '+MAXW+' ta atama.',1);return}S.words.push({a:'',q:'',t:null});S.chg=1;var box=$('#ws-w');box.innerHTML=S.words.map(rowH).join('');var ins=box.querySelectorAll('.wr input.tl');if(ins.length)ins[ins.length-1].focus()}
  else if(a==='del'){S.words.splice(i,1);S.chg=1;S.lay=null;var bx=$('#ws-w');bx.innerHTML=S.words.map(rowH).join('');$$('#ws-w textarea').forEach(grow);paintCnt();paintPrev()}
  else if(a==='kind')setKind(i,b.dataset.k);
  else if(a==='cor'){S.words[i].t.c=+b.dataset.j;S.chg=1;var bx2=$('#ws-w');bx2.innerHTML=S.words.map(rowH).join('');$$('#ws-w textarea').forEach(grow)}
  else if(a==='tfv'){S.words[i].t.c=b.dataset.v==='1';S.chg=1;var bx3=$('#ws-w');bx3.innerHTML=S.words.map(rowH).join('');$$('#ws-w textarea').forEach(grow)}
  else if(a==='cnt'){S.ai.count=+b.dataset.n;$$('#ws-cnt button').forEach(function(x){x.classList.toggle('on',x===b)})}
  else if(a==='lv'){S.ai.level=+b.dataset.n;$$('#ws-lv button').forEach(function(x){x.classList.toggle('on',x===b)})}
  else if(a==='sz'||a==='dr'||a==='sh'){
    var n=b.dataset.n;if(a==='sz')S.size=+n;else if(a==='dr')S.dirs=n;else S.show=n;S.chg=1;S.lay=null;
    var grp={sz:'#ws-sz',dr:'#ws-dr',sh:'#ws-sh'}[a];$$(grp+' button').forEach(function(x){x.classList.toggle('on',x===b)});paintPrev()}
  else if(a==='ai')aiGen();
  else if(a==='pv'){if(valid().length<2)return;S.lay=null;var o=wsOf();o.lay=null;S.lay=makeLay(o);paintPrev()}
  else if(a==='pvk'){S.pvKey=!S.pvKey;paintPrev()}
  else if(a==='dl')download(false);
  else if(a==='dlk')download(true);
  else if(a==='try'){
    var vs=valid();if(vs.length<MINW){msg('#ws-m','Sinash uchun kamida '+MINW+' ta to’liq atama kerak.',1);return}
    if(vs.some(function(w){return tBad(w.t)})){msg('#ws-m','Avval to’liq bo’lmagan nazorat savolini tuzating.',1);return}
    var ws=wsOf();if(!ws.lay){msg('#ws-m','To’r joylashmadi.',1);return}playStart({title:clean(S.title)||defTitle()},clone(ws),S)}}

/* ===== tashqi API ===== */
window.WordSearch={
  create:function(){startEdit({m:'wsearch',title:'',ws:{words:[],size:0,dirs:'d',show:'q'}},true)},
  createFrom:function(o){startEdit({m:'wsearch',title:o.title||'',ws:{words:o.words||[],size:0,dirs:'d',show:'q'}},true);S.chg=1},
  edit:function(l){if(l&&l.ws)startEdit(l,false)},
  host:function(l){if(l&&l.ws)playStart(l,clone(l.ws),null)},
  play:function(l,ws){if(l&&ws)playStart(l,clone(ws),null)},
  stop:function(){if(R&&!R.hidden)close()},
  docx:function(l,withKey){var ws=clone(l.ws);ensureLay(ws);return makeDocx(l.title||'So’z qidiruv',ws,!!withKey).then(function(b){saveBlob(b,fname(l.title)+(withKey?' (javoblar)':'')+'.docx');say('Word fayl yuklab olindi')})},
  answers:function(l){if(l&&l.ws)showAnswers(l)},
  _t:{units:units,genGrid:genGrid,makeLay:makeLay,tClean:tClean,snapTest:function(n,r0,c0,r1,c1){PL={n:n};var o=snap(r0,c0,r1,c1);PL=null;return o}}
};
})();
