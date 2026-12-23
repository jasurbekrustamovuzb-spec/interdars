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
function okWord(w){var u=units(w.a);return u.length>=3&&u.length<=LIMA&&clean(w.q).length>=3&&!/[\d\s]/.test(String(w.a).trim())}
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
function x(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
var VI='5B34D6',GR='69739A',INK='1B2340';
function rp(o){o=o||{};return '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>'+(o.bold?'<w:b/>':'')+'<w:color w:val="'+(o.col||INK)+'"/>'+(o.pos?'<w:position w:val="'+o.pos+'"/>':'')+'<w:sz w:val="'+(o.sz||24)+'"/>'+(o.u?'<w:u w:val="single" w:color="BBA6FF"/>':'')+'</w:rPr>'}
function run(t,o){return '<w:r>'+rp(o)+'<w:t xml:space="preserve">'+x(t)+'</w:t></w:r>'}
function para(runs,o){o=o||{};return '<w:p><w:pPr>'+(o.keep?'<w:keepNext/>':'')+(o.bdr?'<w:pBdr><w:top w:val="single" w:sz="4" w:space="8" w:color="E1E6F4"/></w:pBdr>':'')+(o.tab?'<w:tabs><w:tab w:val="left" w:pos="'+o.tab+'"/></w:tabs>':'')+'<w:spacing w:before="'+(o.b||0)+'" w:after="'+(o.a==null?80:o.a)+'"/>'+(o.tab?'<w:ind w:left="'+o.tab+'" w:hanging="'+o.tab+'"/>':'')+(o.c?'<w:jc w:val="center"/>':'')+'</w:pPr>'+runs+'</w:p>'}
function drw(rid,id,name,cx,cy){return '<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="'+name+'" descr="'+name+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="'+name+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>'}
/* to‘r — yumshoq, yumaloq burchakli kataklar bilan rasm sifatida chiziladi (Word jadvali burchaklarni yumaloqlay olmaydi) */
function rrect(g,X,Y,w,h,r){g.beginPath();g.moveTo(X+r,Y);g.arcTo(X+w,Y,X+w,Y+h,r);g.arcTo(X+w,Y+h,X,Y+h,r);g.arcTo(X,Y+h,X,Y,r);g.arcTo(X,Y,X+w,Y,r);g.closePath()}
function gridCanvas(B,lay,cw,withKey){
  var gs={},lab={},oR=0,oC=0;
  (lay.s||[]).forEach(function(p){gs[p[0]+','+p[1]]=1});
  B.clues.forEach(function(q){var rr=q.d?q.r-1:q.r,cc=q.d?q.c:q.c-1,k=rr+','+cc,o=lab[k]||(lab[k]={});o[q.d?'v':'h']=q.n;if(-rr>oR)oR=-rr;if(-cc>oC)oC=-cc});
  var H=lay.h+oR,W=lay.w+oC,cs=72,cv=document.createElement('canvas');cv.width=W*cs;cv.height=H*cs;
  var g=cv.getContext('2d'),F='"Segoe UI",Calibri,Arial,sans-serif',ins=5;
  g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.textBaseline='middle';
  for(var r=0;r<H;r++)for(var c=0;c<W;c++){
    var k=(r-oR)+','+(c-oC),ch=B.grid[k],lb=lab[k],X=c*cs,Y=r*cs;
    if(ch){
      var sec=!!gs[k];
      g.save();g.shadowColor='rgba(91,52,214,.16)';g.shadowBlur=8;g.shadowOffsetY=2;
      rrect(g,X+ins,Y+ins,cs-ins*2,cs-ins*2,cs*.24);g.fillStyle=sec?'#FFF1C4':'#fff';g.fill();g.restore();
      rrect(g,X+ins,Y+ins,cs-ins*2,cs-ins*2,cs*.24);g.lineWidth=sec?4:3;g.strokeStyle=sec?'#FFC53D':'#BBA6FF';g.stroke();
      if(withKey){g.fillStyle='#5B34D6';g.font='700 '+Math.round(cs*(String(ch).length>1?.34:.48))+'px '+F;g.textAlign='center';g.fillText(String(ch),X+cs/2,Y+cs/2+2)}
    }else if(lb){
      g.fillStyle='#7A4DFF';g.font='700 '+Math.round(cs*.3)+'px '+F;
      if(lb.h&&lb.v){g.textAlign='right';g.fillText(lb.h,X+cs-8,Y+cs*.3);g.textAlign='center';g.fillText(lb.v,X+cs/2,Y+cs*.72)}
      else if(lb.h){g.textAlign='right';g.fillText(lb.h,X+cs-8,Y+cs/2)}
      else{g.textAlign='center';g.fillText(lb.v,X+cs/2,Y+cs-cs*.22)}
    }
  }
  return{cv:cv,W:W,H:H}}
function docxXml(title,cw,withKey,gm,hasLogo){
  var lay=ensureLay(cw),B=build(cw.words,lay),body=[];
  body.push(para(run(title,{bold:1,sz:40,col:VI}),{c:1,a:40}));
  body.push(para(run('Krossvord  ·  '+B.clues.length+' ta savol'+(withKey?'  ·  Javoblar bilan':''),{sz:21,col:GR}),{c:1,a:240}));
  body.push(para('<w:r>'+rp({})+drw('rId2',1,'Krossvord',gm.cx,gm.cy)+'</w:r>',{c:1,b:60,a:160}));
  if(cw.secret&&lay.s&&lay.s.length)body.push(para(run('● ',{sz:22,col:'FFC53D'})+run('Sariq kataklardagi harflardan yashirin so’z ('+units(cw.secret).length+' harf) hosil bo’ladi.',{sz:22,col:GR}),{c:1,b:60,a:120}));
  body.push(para(run('Savollar',{bold:1,sz:28,col:VI}),{b:240,a:120,keep:1}));
  B.clues.forEach(function(q){body.push(para(run(q.n+'.',{bold:1,sz:23,col:VI})+'<w:r>'+rp({sz:23})+'<w:tab/></w:r>'+run(q.q,{sz:23})+run('   '+(q.d?'↓':'→')+' '+q.a.length+' harf',{sz:19,col:'8A93B4'}),{tab:520,a:90}))});
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document '+NS+'><w:body>'+body.join('')+'<w:sectPr><w:footerReference w:type="default" r:id="rId1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1300" w:left="1000" w:header="400" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>'}
/* pastki qism: Metodify logotipi + havola, har sahifada */
function footerXml(hasLogo){
  var logo=hasLogo?'<w:hyperlink r:id="rId2"><w:r>'+rp({pos:-8})+drw('rId1',2,'Metodify',250000,250000)+'</w:r></w:hyperlink>'+run('  ',{sz:21}):'';
  var link='<w:hyperlink r:id="rId2"><w:r>'+rp({bold:1,sz:21,col:VI,u:1})+'<w:t>metodify.uz</w:t></w:r></w:hyperlink>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr '+NS+'>'+para(logo+run('Darslaringizni ',{sz:21,col:GR})+link+run(' bilan yanada qiziqarli o’tkazing',{sz:21,col:GR}),{c:1,bdr:1,a:0})+'</w:ftr>'}
function getLogo(){
  var ld=function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()})};
  return ld('/icon-192.png').catch(function(){return ld('https://metodify.uz/icon-192.png')}).catch(function(){return null})}
async function makeDocx(title,cw,withKey){
  var Z=await jszip(),z=new Z(),lay=ensureLay(cw),B=build(cw.words,lay),G=gridCanvas(B,lay,cw,withKey);
  var sz=Math.max(400,Math.min(600,Math.floor(10000/G.W)));if(G.H*sz>9000)sz=Math.max(300,Math.floor(9000/G.H));
  var gm={cx:G.W*sz*635,cy:G.H*sz*635};
  var png=await new Promise(function(ok){G.cv.toBlob(ok,'image/png')});if(!png)throw new Error('png');
  var gbuf=await png.arrayBuffer(),logo=await getLogo(),RT='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+RT+'officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+RT+'footer" Target="footer1.xml"/><Relationship Id="rId2" Type="'+RT+'image" Target="media/grid.png"/></Relationships>');
  z.file('word/_rels/footer1.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+(logo?'<Relationship Id="rId1" Type="'+RT+'image" Target="media/logo.png"/>':'')+'<Relationship Id="rId2" Type="'+RT+'hyperlink" Target="https://metodify.uz" TargetMode="External"/></Relationships>');
  z.file('word/media/grid.png',gbuf);if(logo)z.file('word/media/logo.png',logo);
  z.file('word/document.xml',docxXml(title,cw,withKey,gm,!!logo));
  z.file('word/footer1.xml',footerXml(!!logo));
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

var CSS3=`/* ===== krossvord tuzish sahifasi: yashil o‘yinchoq uslub (faqat #cw.ed) ===== */
#cw.ed{--g1:#10BF78;--g2:#0A9B5E;--g3:#075E3B;--tint:#E3F7EC;--ln:#CDEFDD;--y1:#FFC53D;--y2:#F2A900;--y3:#D79A12;--pk:#FF7AB6;--pk2:#D6528F;
  font-family:Nunito,system-ui,sans-serif;color:#0E3B2A;background-color:#ECFAF3;
  background-image:linear-gradient(rgba(16,191,120,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(16,191,120,.08) 1px,transparent 1px);background-size:30px 30px}
#cw.ed .wb[hidden]{display:none}
#cw.ed h3,#cw.ed .eh b,#cw.ed .wb,#cw.ed .add,#cw.ed .ghost b{font-family:"Baloo 2",Nunito,system-ui,sans-serif}
#cw.ed :focus-visible{outline:3px solid var(--y1);outline-offset:2px}

/* sarlavha */
#cw.ed .eh{position:relative;z-index:3;border:0;min-height:68px;padding:10px 16px;color:#fff;background:linear-gradient(135deg,#0BAE6E,#25CB84 58%,#74DD85);box-shadow:0 5px 0 var(--g2),0 10px 24px rgba(0,90,52,.22)}
#cw.ed .eh b{font-size:22px;font-weight:800;line-height:1;letter-spacing:.2px;text-shadow:0 2px 0 rgba(0,70,40,.25)}
#cw.ed .eh .ic{background:rgba(255,255,255,.24);color:#fff;transition:background .15s,transform .15s}
#cw.ed .eh .ic:hover{background:rgba(255,255,255,.38);transform:rotate(90deg)}
#cw.ed .sti{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:14px;background:var(--pk);font-size:23px;box-shadow:0 4px 0 var(--pk2);transform:rotate(-8deg);animation:edfl 4.6s ease-in-out infinite}
#cw.ed .wb-y{background:var(--y1);color:#3F2E00;box-shadow:0 4px 0 var(--y3);transition:transform .12s,box-shadow .12s}
#cw.ed .wb-y:hover{transform:translateY(-1px)}#cw.ed .wb-y:active{transform:translateY(3px);box-shadow:0 1px 0 var(--y3)}
#cw.ed .wb-p{background:var(--g1);color:#fff;box-shadow:0 4px 0 var(--g2);transition:transform .12s,box-shadow .12s}
#cw.ed .wb-p:hover:not(:disabled){background:#0DB36F;transform:translateY(-1px)}#cw.ed .wb-p:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 var(--g2)}
#cw.ed .wb-s{background:#DDF6E9;color:#0A7A4A;transition:background .15s,transform .15s}
#cw.ed .wb-s:hover{background:#CBF0DD;transform:translateY(-1px)}#cw.ed .wb-s:active{transform:translateY(1px)}

/* asboblar qatori */
#cw.ed .et{width:min(1100px,calc(100% - 28px));margin:0 auto;box-sizing:border-box;background:none;border:0;padding:14px 0 0;gap:8px}
#cw.ed .et .wb{background:#fff;color:#0A7A4A;box-shadow:inset 0 0 0 2px #BDEBD3,0 3px 0 #BDEBD3;border-radius:14px;height:42px}
#cw.ed .et .wb:hover{background:#F4FFF9;transform:translateY(-2px);box-shadow:inset 0 0 0 2px #86DDB1,0 5px 0 #A9E6C8}
#cw.ed .et .wb:active{transform:translateY(2px);box-shadow:inset 0 0 0 2px #86DDB1,0 1px 0 #A9E6C8}
#cw.ed .et .sv{width:18px;height:18px}

/* tuzilma */
#cw.ed .cb{padding:16px max(14px,calc((100% - 1100px)/2)) 70px}
#cw.ed .ew{display:grid;gap:18px;grid-template-columns:minmax(0,1fr);align-items:start}
#cw.ed .ew.one{max-width:640px;margin:0 auto}
#cw.ed .ew>*{min-width:0}
#cw.ed .el{display:grid;gap:14px}
@media(min-width:920px){#cw.ed .ew:not(.one){grid-template-columns:minmax(0,1.04fr) minmax(0,.96fr)}#cw.ed .tc{grid-column:1/-1}#cw.ed .ev{position:sticky;top:6px}}

/* nom */
#cw.ed .tc{display:flex;align-items:center;gap:10px;padding:8px 14px 8px 10px;border-radius:22px;background:#fff;box-shadow:inset 0 0 0 3px var(--ln),0 5px 0 var(--ln);transition:box-shadow .18s;cursor:text}
#cw.ed .tc:focus-within{box-shadow:inset 0 0 0 3px var(--g1),0 5px 0 #8EE0B8}
#cw.ed .tci{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:12px;background:#E9FBF2;font-size:19px}
#cw.ed .ti{flex:1;min-width:0;border:0;background:transparent;font:800 22px/1.2 "Baloo 2",Nunito,sans-serif;color:var(--g3);padding:4px 2px;outline:0;margin:0}
#cw.ed .ti::placeholder{color:#8FBFA8}

/* kartalar */
#cw.ed .cd{background:#fff;border:0;border-radius:24px;padding:16px;margin:0;box-shadow:inset 0 0 0 3px var(--ln),0 5px 0 var(--ln)}
#cw.ed .cd h3{font-size:19px;font-weight:800;color:var(--g3);margin:0 0 6px}
#cw.ed .hint{color:#5F8A75}
#cw.ed .bdg{background:#DDF6E9;color:#0A7A4A;font-family:"Baloo 2",sans-serif}
#cw.ed .msg{color:#0A7A4A}#cw.ed .msg.err{color:#D1324B}
#cw.ed .need{margin:6px 0 0;font-size:13px;font-weight:700;color:#B27300}#cw.ed .need:empty{display:none}
#cw.ed .pgb{height:9px;border-radius:99px;background:#E3F7EC;overflow:hidden;margin:2px 0 4px}
#cw.ed .pgb b{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#10BF78,#7BE07F);transition:width .4s cubic-bezier(.3,1.4,.5,1)}

/* taxta */
#cw.ed .bc{padding:16px;border-radius:28px;background:#fff;box-shadow:0 8px 0 var(--g2),0 20px 34px rgba(0,80,45,.2)}
#cw.ed .bh{display:flex;align-items:center;gap:10px;margin-bottom:10px;min-height:38px}
#cw.ed .bh h3{margin:0;font-size:21px}
#cw.ed .dm{font:800 13px "Baloo 2",sans-serif;color:#0A7A4A;background:#E3F7EC;border-radius:99px;padding:2px 11px}#cw.ed .dm:empty{display:none}
#cw.ed .bh #cw-rc{margin-left:auto}#cw.ed .bh .wb[hidden]+.wb{margin-left:auto}
#cw.ed .cq{display:flex;align-items:center;gap:10px;min-height:48px;padding:7px 14px 7px 8px;margin:0 0 12px;border-radius:18px;background:#F3FCF7;color:#5F8A75;font-weight:700;font-size:14px;line-height:1.3;box-shadow:inset 0 0 0 2px #D5F0E2;transition:background .2s,color .2s,box-shadow .2s}
#cw.ed .cq i{display:grid;place-items:center;flex:none;min-width:32px;height:32px;padding:0 6px;box-sizing:border-box;border-radius:99px;background:var(--y1);color:#3F2E00;font:800 14px/1 "Baloo 2",sans-serif;font-style:normal}
#cw.ed .cq span{min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#cw.ed .cq.on{background:#fff;color:var(--g3);box-shadow:inset 0 0 0 2px var(--g1),0 3px 0 #8EE0B8;animation:edin .3s cubic-bezier(.3,1.5,.5,1)}
#cw.ed .pv{overflow:auto;padding:14px;border-radius:20px;background:#F1FBF6;text-align:center;max-height:min(62vh,520px)}
#cw.ed .pg{display:inline-grid;gap:5px;background:none;padding:2px 2px 6px}
#cw.ed .xc{position:relative;display:grid;place-items:center;border-radius:9px;background:var(--tint);color:var(--g3);font-family:"Baloo 2",sans-serif;font-weight:800;box-sizing:border-box;border:0;transition:transform .18s cubic-bezier(.3,1.6,.5,1),opacity .2s,box-shadow .2s}
#cw.ed .xc b{font-weight:800;display:block;line-height:1}
#cw.ed .xc.f{border:0;background:#fff;box-shadow:inset 0 0 0 2px var(--g1),0 3px 0 var(--g2);cursor:pointer}
#cw.ed .xc.g{background:var(--y1);color:#3F2E00;box-shadow:inset 0 0 0 2px var(--y2),0 3px 0 var(--y3)}
#cw.ed .xc.pop b{animation:edpop .5s cubic-bezier(.3,1.6,.5,1) backwards;animation-delay:var(--d,0s)}
#cw.ed .xc i{position:absolute;top:2px;left:4px;font:700 9px/1 sans-serif;font-style:normal;opacity:.65;text-decoration:none}
#cw.ed .xc i.nv{left:auto;right:4px}
@media(hover:hover){#cw.ed .xc.f:hover{transform:translateY(-3px) scale(1.07);z-index:2}}
#cw.ed .xc.f:active{transform:scale(.92)}
#cw.ed .pg.hlon .xc.f:not(.hl){opacity:.45}
#cw.ed .xc.hl{transform:translateY(-3px);z-index:1;box-shadow:inset 0 0 0 3px var(--g3),0 5px 0 var(--g2)}
#cw.ed .xc.hl.g{box-shadow:inset 0 0 0 3px #8A5C00,0 5px 0 var(--y3)}
#cw.ed .gh .xc.e{animation:edwave 2.6s ease-in-out infinite;animation-delay:var(--d,0s)}
#cw.ed .xe{margin:12px 6px 2px;font-weight:700;font-size:14px;color:#5F8A75}

/* so'z kartalari */
#cw.ed #cw-w{display:grid;gap:10px;margin-top:10px}
#cw.ed #cw-w .wr{display:grid;grid-template-columns:46px minmax(0,1fr) 38px;gap:10px;align-items:start;padding:12px;margin:0;border:0;border-radius:20px;background:#F7FDFA;box-shadow:inset 0 0 0 2px #DDF3E7;transition:box-shadow .18s,background .18s,transform .18s}
#cw.ed #cw-w .wr.cur{background:#fff;box-shadow:inset 0 0 0 3px var(--g1),0 5px 0 #A9E6C8;transform:translateY(-1px)}
#cw.ed #cw-w .wr.bad{box-shadow:inset 0 0 0 2.5px #F5B94A}
#cw.ed #cw-w .wr.new{animation:edin .4s cubic-bezier(.3,1.5,.5,1) backwards;animation-delay:var(--d,0s)}
#cw.ed #cw-w .wr.out{animation:edout .22s ease forwards;pointer-events:none}
#cw.ed .wn{width:46px;height:46px;margin:0;border-radius:15px;background:linear-gradient(160deg,#25CB84,#0DAA6C);color:#fff;font:800 17px/1 "Baloo 2",sans-serif;box-shadow:0 4px 0 var(--g2);display:grid;place-items:center;transition:background .2s,transform .2s}
#cw.ed .wn.u{background:#DDF3E7;color:#6C9C85;box-shadow:0 4px 0 #C4E7D4}
#cw.ed .wf{display:grid;gap:8px;min-width:0}
#cw.ed .wi{font-size:15px;border:0;border-radius:14px;background:#fff;color:#0E3B2A;padding:10px 13px;box-shadow:inset 0 0 0 2px #D5EEE0;transition:box-shadow .15s;font-family:Nunito,system-ui,sans-serif;resize:none;overflow:hidden;line-height:1.35}
#cw.ed .wi:focus{outline:0;box-shadow:inset 0 0 0 2.5px var(--g1),0 0 0 4px rgba(16,191,120,.16)}
#cw.ed .wi::placeholder{color:#97BCAA;font-weight:600;letter-spacing:0;text-transform:none}
#cw.ed .wa{font:800 20px/1.2 "Baloo 2",Nunito,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--g3);padding:7px 13px}
#cw.ed .wa::placeholder{letter-spacing:.14em;text-transform:uppercase}
#cw.ed .tl{display:flex;flex-wrap:wrap;gap:4px}#cw.ed .tl:empty{display:none}
#cw.ed .tl i,#cw.ed .kt i{display:grid;place-items:center;width:24px;height:27px;border-radius:8px;background:#fff;box-shadow:inset 0 0 0 2px var(--g1),0 2px 0 var(--g2);font:800 13px/1 "Baloo 2",sans-serif;font-style:normal;color:var(--g3)}
#cw.ed .tl i:last-child,#cw.ed .kt i:last-child{animation:edpop .35s cubic-bezier(.3,1.6,.5,1)}
#cw.ed .xs{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#cw.ed .st,#cw.ed .lc{display:inline-flex;align-items:center;gap:5px;font:700 12px/1 Nunito,sans-serif;padding:5px 10px;border-radius:99px;background:#EDF3F0;color:#6E8C7D}
#cw.ed .lc:empty{display:none}#cw.ed .lc{background:#E3F7EC;color:#0A7A4A}
#cw.ed .st.ok{background:#D7F5E5;color:#0A7A4A}#cw.ed .st.ok::before{content:"✓"}
#cw.ed .st.w{background:#FFF3D1;color:#8A5C00}#cw.ed .st.b{background:#FFE6D6;color:#B3430F}#cw.ed .st.b::before{content:"⚠️"}
#cw.ed .wx{width:38px;height:38px;margin:0;border-radius:12px;background:#FFF0F2;color:#E0435C;display:grid;place-items:center;transition:transform .15s,background .15s}
#cw.ed .wx:hover{background:#FFE1E6;transform:rotate(-8deg) scale(1.08)}#cw.ed .wx:active{transform:scale(.9)}
#cw.ed .wx .sv{width:20px;height:20px}
#cw.ed .add{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:54px;margin-top:12px;border-radius:18px;border:2.5px dashed #86DDB1;background:#F3FCF7;color:#0A7A4A;font-weight:800;font-size:17px;transition:background .15s,transform .15s,border-color .15s}
#cw.ed .add .sv{transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
#cw.ed .add:hover{background:#E3F8EC;border-color:var(--g1);transform:translateY(-2px)}#cw.ed .add:hover .sv{transform:rotate(90deg) scale(1.15)}#cw.ed .add:active{transform:translateY(1px)}

/* yashirin so'z */
#cw.ed .kc{background:linear-gradient(145deg,#FFFAE3,#FFF0B8);box-shadow:inset 0 0 0 3px #F6D56B,0 5px 0 #EBC24F}
#cw.ed .kc h3{color:#6B4A00}
#cw.ed .ks{box-shadow:inset 0 0 0 2px #F1D77E}#cw.ed .ks:focus{box-shadow:inset 0 0 0 2.5px var(--y2),0 0 0 4px rgba(242,169,0,.2)}
#cw.ed .kt{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px}#cw.ed .kt:empty{display:none}
#cw.ed .kt i{background:var(--y1);box-shadow:inset 0 0 0 2px var(--y2),0 2px 0 var(--y3);color:#3F2E00;width:28px;height:32px;font-size:15px}
#cw.ed .kt.x i{background:#FFE2D6;box-shadow:inset 0 0 0 2px #F0A58A,0 2px 0 #E58A6A;color:#8A2E10}
#cw.ed .kc .hint{color:#8A6A1E}

/* qo'shimcha tugmalar (AI / yashirin so'z / qo'lda) */
#cw.ed .ghost{display:flex;align-items:center;gap:12px;width:100%;text-align:left;margin:0;padding:12px 16px;border:2.5px dashed #86DDB1;border-radius:20px;background:#F3FCF7;color:#0A7A4A;transition:background .15s,transform .15s,border-color .15s}
#cw.ed .ghost>span{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:14px;background:#fff;font-size:23px;box-shadow:0 3px 0 #CDEFDD;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
#cw.ed .ghost b{font-size:17px;font-weight:800;color:var(--g3)}#cw.ed .ghost small{color:#5F8A75;font-size:12.5px;font-weight:700}
#cw.ed .ghost:hover{background:#E8FAF0;border-color:var(--g1);transform:translateY(-2px)}#cw.ed .ghost:hover>span{transform:rotate(-10deg) scale(1.1)}
#cw.ed .ghost .chev{margin-left:auto;font-style:normal;opacity:.6}
#cw.ed .ghost.y{border-color:#F2CB5A;background:#FFFBEA}#cw.ed .ghost.y>span{box-shadow:0 3px 0 #F6E3A2}#cw.ed .ghost.y:hover{background:#FFF5D0;border-color:var(--y2)}#cw.ed .ghost.y b{color:#6B4A00}#cw.ed .ghost.y small{color:#8A6A1E}
#cw.ed .ghost.big{padding:18px;border-style:solid;border-width:0;background:#fff;box-shadow:inset 0 0 0 3px var(--ln),0 5px 0 var(--ln)}
#cw.ed .ghost.big:hover{box-shadow:inset 0 0 0 3px var(--g1),0 7px 0 #8EE0B8}
#cw.ed .ghost.big>span{background:var(--y1);box-shadow:0 3px 0 var(--y3);width:52px;height:52px;font-size:26px}
#cw.ed .drop{border:2.5px dashed #86DDB1;background:#F3FCF7;color:#0A7A4A;border-radius:18px}#cw.ed .drop.over{background:#DDF6E9}
#cw.ed .af{border:0;box-shadow:inset 0 0 0 2px #DDF3E7}#cw.ed .af .fi{background:#DDF6E9;color:#0A7A4A}
#cw.ed .ns button{border:0;box-shadow:inset 0 0 0 2px #D5EEE0;color:#5F8A75;font-family:"Baloo 2",sans-serif}
#cw.ed .ns button[aria-pressed=true]{background:var(--g1);color:#fff;box-shadow:0 3px 0 var(--g2)}
#cw.ed .spin{border-color:rgba(16,191,120,.3);border-top-color:var(--g1)}

@keyframes edfl{50%{transform:translateY(-4px) rotate(-3deg)}}
@keyframes edpop{0%{transform:scale(.2) rotate(-25deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes edin{0%{transform:translateY(10px) scale(.96);opacity:0}100%{transform:none;opacity:1}}
@keyframes edout{to{transform:scale(.94);opacity:0}}
@keyframes edwave{0%,100%{transform:scale(1);background:#E3F7EC}50%{transform:scale(.9);background:#CFF1DE}}
@media(max-width:560px){
  #cw.ed .eh b{font-size:18px}#cw.ed .eh{gap:8px;padding:10px 12px}#cw.ed .sti{width:38px;height:38px;font-size:20px}
  #cw.ed .et{width:calc(100% - 24px);padding:12px 0 0;gap:6px}#cw.ed .et .wb{padding:0 4px;font-size:12.5px;gap:4px}#cw.ed .et .sv{width:16px;height:16px}
  #cw.ed .cb{padding:14px 12px 70px}
  #cw.ed #cw-w .wr{grid-template-columns:40px minmax(0,1fr) 34px;gap:8px;padding:10px}
  #cw.ed .wn{width:40px;height:40px;font-size:15px}#cw.ed .wx{width:34px;height:34px}
  #cw.ed .ti{font-size:19px}#cw.ed .bc{padding:12px}#cw.ed .pv{padding:10px}
}
@media(max-width:420px){#cw.ed .sti{display:none}}
@media(prefers-reduced-motion:reduce){#cw.ed *,#cw.ed *::before{animation:none!important;transition:none!important}}
/* yumshoqroq ranglar: oq fon, binafsha urg'u (yashil — sarlavha va taxtada) */
#cw.ed{--ln:#E4E8F5;--tint:#E8ECF7;color:#1B2340;background-color:#F7F8FD;background-image:linear-gradient(rgba(122,77,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(122,77,255,.05) 1px,transparent 1px)}
#cw.ed h3,#cw.ed .cd h3{color:#1B2340}#cw.ed .kc h3{color:#6B4A00}
#cw.ed .wb-s{background:#EDE8FF;color:#5B34D6}#cw.ed .wb-s:hover{background:#E1D9FF}
#cw.ed .et .wb{color:#5B34D6;box-shadow:inset 0 0 0 2px #DDD6FA,0 3px 0 #DDD6FA}
#cw.ed .et .wb:hover{background:#FAF8FF;box-shadow:inset 0 0 0 2px #BBA6FF,0 5px 0 #CFC4FA}
#cw.ed .et .wb:active{box-shadow:inset 0 0 0 2px #BBA6FF,0 1px 0 #CFC4FA}
#cw.ed .tc:focus-within{box-shadow:inset 0 0 0 3px #8A63F5,0 5px 0 #CFC4FA}
#cw.ed .tci{background:#EDE8FF}#cw.ed .ti{color:#1B2340}#cw.ed .ti::placeholder{color:#A9AFCB}
#cw.ed .bdg,#cw.ed .dm,#cw.ed .lc{background:#EDE8FF;color:#5B34D6}
#cw.ed .bh h3{color:#1B2340}
#cw.ed .pgb{background:#EEF0FA}#cw.ed .pgb b{background:linear-gradient(90deg,#8A63F5,#FFC53D)}
#cw.ed .need{color:#9A6A00}
#cw.ed .cq{background:#F5F6FC;color:#7A83A8;box-shadow:inset 0 0 0 2px #E4E8F5}
#cw.ed .cq.on{background:#fff;color:#1B2340;box-shadow:inset 0 0 0 2px #8A63F5,0 3px 0 #D9CFFF}
#cw.ed .pv{background:#F4F6FC}
#cw.ed .em,#cw.ed .xe{color:#7A83A8}
#cw.ed .xc.e{background:var(--tint)}
@keyframes edwave{0%,100%{transform:scale(1);background:#E8ECF7}50%{transform:scale(.9);background:#DAD5F5}}
#cw.ed #cw-w .wr{background:#FAFBFF;box-shadow:inset 0 0 0 2px #E8EBF6}
#cw.ed #cw-w .wr.cur{background:#fff;box-shadow:inset 0 0 0 3px #8A63F5,0 5px 0 #DCD3FF}
#cw.ed #cw-w .wr.bad{box-shadow:inset 0 0 0 2.5px #F5B94A}
#cw.ed .wn{background:linear-gradient(160deg,#9A78FA,#6A3BF0);box-shadow:0 4px 0 #5128C8}
#cw.ed .wn.u{background:#ECE8FF;color:#8F7FD0;box-shadow:0 4px 0 #D9D2F5}
#cw.ed .wi{box-shadow:inset 0 0 0 2px #E0E4F2;color:#1B2340}
#cw.ed .wi:focus{box-shadow:inset 0 0 0 2.5px #8A63F5,0 0 0 4px rgba(138,99,245,.16)}
#cw.ed .wi::placeholder{color:#A9AFCB}
#cw.ed .wa{color:#075E3B}
#cw.ed .st{background:#F0F2F9;color:#7A83A8}
#cw.ed .st.ok{background:#D7F5E5;color:#0A7A4A}#cw.ed .st.w{background:#FFF3D1;color:#8A5C00}#cw.ed .st.b{background:#FFE6D6;color:#B3430F}
#cw.ed .add{border-color:#BBA6FF;background:#FAF8FF;color:#5B34D6}
#cw.ed .add:hover{background:#F1ECFF;border-color:#8A63F5}
#cw.ed .ghost{border-color:#BBA6FF;background:#FAF8FF;color:#5B34D6}
#cw.ed .ghost:hover{background:#F1ECFF;border-color:#8A63F5}
#cw.ed .ghost>span{box-shadow:0 3px 0 #E4DCFF}
#cw.ed .ghost b{color:#1B2340}#cw.ed .ghost small{color:#7A83A8}
#cw.ed .ghost.y{border-color:#F2CB5A;background:#FFFBEA}#cw.ed .ghost.y:hover{background:#FFF5D0;border-color:#F2A900}#cw.ed .ghost.y b{color:#6B4A00}#cw.ed .ghost.y small{color:#8A6A1E}#cw.ed .ghost.y>span{box-shadow:0 3px 0 #F6E3A2}
#cw.ed .ghost.big{background:#fff;box-shadow:inset 0 0 0 3px #E4E8F5,0 5px 0 #E4E8F5}
#cw.ed .ghost.big:hover{box-shadow:inset 0 0 0 3px #8A63F5,0 7px 0 #CFC4FA}
#cw.ed .drop{border-color:#BBA6FF;background:#FAF8FF;color:#5B34D6}#cw.ed .drop.over{background:#EDE8FF}
#cw.ed .af{box-shadow:inset 0 0 0 2px #E8EBF6}#cw.ed .af .fi{background:#EDE8FF;color:#5B34D6}
#cw.ed .ns button{box-shadow:inset 0 0 0 2px #E0E4F2;color:#7A83A8}
#cw.ed .ns button[aria-pressed=true]{background:#8A63F5;color:#fff;box-shadow:0 3px 0 #5128C8}
#cw.ed .msg{color:#5B34D6}#cw.ed .msg.err{color:#D1324B}
#cw.ed .hint{color:#7A83A8}#cw.ed .kc .hint{color:#8A6A1E}
`;

/* ===== muharrir ===== */
var AIX=['pdf','doc','docx','ppt','pptx'],CNTS=[6,8,10,12,15];
function $(s){return R&&R.querySelector(s)}
function $$(s){return R?[].slice.call(R.querySelectorAll(s)):[]}
var I={x:'<path d="M6 6l12 12M18 6L6 18"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',plus:'<path d="M12 5v14M5 12h14"/>',dl:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',play:'<path d="M7 4l13 8-13 8z"/>',save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'};
function ico(n){return '<svg class="sv" viewBox="0 0 24 24" aria-hidden="true">'+I[n]+'</svg>'}
function open(){
  if(!document.getElementById('cw-css')){var s=document.createElement('style');s.id='cw-css';s.textContent=CSS+CSS2+CSS3;document.head.appendChild(s)}
  if(!R){R=document.createElement('div');R.id='cw';R.setAttribute('role','dialog');R.setAttribute('aria-label','Krossvord');
    R.addEventListener('click',onClick);R.addEventListener('input',onInput);R.addEventListener('change',onChange);
    var dz=null;R.addEventListener('dragover',function(e){if(e.target.closest&&e.target.closest('.drop')){e.preventDefault();e.target.closest('.drop').classList.add('over')}});
    R.addEventListener('dragleave',function(e){var d=e.target.closest&&e.target.closest('.drop');if(d)d.classList.remove('over')});
    R.addEventListener('drop',function(e){var d=e.target.closest&&e.target.closest('.drop');if(d){e.preventDefault();d.classList.remove('over');aiAdd(e.dataTransfer&&e.dataTransfer.files)}});
    R.addEventListener('keydown',onEditKey);
    R.addEventListener('focusin',function(e){if(!S||S.v!=='edit'||PL||AN)return;var row=e.target.closest&&e.target.closest('.wr');if(row&&!row.classList.contains('out')){S.f=+row.dataset.r;hl()}});
    var rzT=0;window.addEventListener('resize',function(){clearTimeout(rzT);rzT=setTimeout(function(){if(R&&!R.hidden&&S&&S.v==='edit'&&!PL&&!AN)paintPrev()},180)});
    document.body.appendChild(R)}
  R.hidden=false;document.documentElement.style.overflow='hidden';document.documentElement.classList.add('cw-open');if(window.idOv)window.idOv.open(cwBack)}
function cwBack(){if(!R||R.hidden)return false;
  if(PL){if(PL.hooks)return true;/* jonli xonada orqaga signali o'yindan chiqarmaydi, faqat ✕ */var o=$('#pl-ov');if(o&&!PL.end){o.remove();return true}exitPlay();return !!(R&&!R.hidden)}
  var b=R.querySelector('[data-a="close"]');if(b){b.click();return !!(R&&!R.hidden)}close();return false}
function close(){
  if(PL&&PL.stop)PL.stop();PL=null;AN=null;
  if(R){R.hidden=true;R.innerHTML=''}S=null;document.documentElement.style.overflow='';document.documentElement.classList.remove('cw-open');if(window.idOv)window.idOv.close(cwBack)}
function startEdit(l,isNew){
  open();var c=l.cw||{};
  S={v:'edit',l:l,isNew:isNew,title:l.title||(isNew?defTitle():''),words:clone(c.words||[]),secret:c.secret||'',lay:c.lay?clone(c.lay):null,chg:0,msg:'',
    manual:false,secOpen:!!(c.secret),ai:{files:[],count:10,busy:false,cool:0,msg:'',err:false}};
  paintEdit()}
/* ===== muharrir: yashil, jonli ko‘rinishli ===== */
function lenT(w){var n=units(w.a).length;return n?n+' harf':''}
function stat(w){var u=units(w.a).length,q=clean(w.q).length;
  if(!u&&!q)return{k:'',t:'Yozishni boshlang'};
  if(!u)return{k:'w',t:'Atamani yozing'};
  if(/[\d\s]/.test(String(w.a).trim()))return{k:'w',t:'Bitta so’z, raqamsiz'};
  if(u<3)return{k:'w',t:'Kamida 3 harf'};
  if(u>LIMA)return{k:'w',t:'Ko’pi bilan '+LIMA+' harf'};
  if(q<3)return{k:'w',t:'Ta’rifni yozing'};
  if(leaks(w))return{k:'b',t:'Ta’rifda javob bor'};
  return{k:'ok',t:'To’rda'}}
function tilesH(a){return units(a).slice(0,LIMA+2).map(function(u){return '<i>'+esc(u)+'</i>'}).join('')}
function wrow(w,i,isNew){var s=stat(w);
  return '<div class="wr'+(isNew?' new':'')+(s.k==='b'?' bad':'')+'" data-r="'+i+'" style="--d:'+Math.min(i,8)*55+'ms">'
   +'<span class="wn u" aria-hidden="true">'+(i+1)+'</span>'
   +'<div class="wf">'
   +'<input class="wi wa" data-i="'+i+'" data-f="a" value="'+esc(w.a)+'" placeholder="ATAMA" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Atama (javob)">'
   +'<div class="tl" aria-hidden="true">'+tilesH(w.a)+'</div>'
   +'<textarea class="wi wq" rows="1" data-i="'+i+'" data-f="q" placeholder="Ta’rif — savol matni" maxlength="360" autocomplete="off" aria-label="Ta’rif">'+esc(w.q)+'</textarea>'
   +'<div class="xs"><span class="st '+s.k+'">'+s.t+'</span><span class="lc">'+lenT(w)+'</span></div></div>'
   +'<button class="wx" data-a="rmw" data-i="'+i+'" aria-label="O’chirish">'+ico('trash')+'</button></div>'}
function upRow(row,w,f){var s=stat(w),st=row.querySelector('.st'),tl=row.querySelector('.tl'),lc=row.querySelector('.lc');
  if(st&&(st.className!=='st '+s.k||st.textContent!==s.t)){st.className='st '+s.k;st.textContent=s.t}
  if(f==='a'){if(tl)tl.innerHTML=tilesH(w.a);if(lc)lc.textContent=lenT(w)}row.classList.toggle('bad',s.k==='b')}
function grow(t){if(!t||t.tagName!=='TEXTAREA')return;t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,150)+'px'}
function aiHtml(hasW){var A=S.ai,shut=hasW&&!S.aiOpen&&!A.busy&&!A.files.length;
  if(shut)return '<button class="ghost" data-a="aiopen" aria-expanded="false"><span>✨</span><div><b>AI bilan to’ldirish</b><small>Fayl yuklang — atama va ta’riflarni AI yozadi</small></div><i class="chev" aria-hidden="true">▾</i></button>';
  return '<div class="cd aic"><h3>✨ AI bilan tuzish'+(hasW&&!A.busy&&!A.files.length?'<button class="wb wb-s sm" data-a="aiclose" aria-expanded="true" aria-label="Yig’ish" style="margin-left:auto">▴</button>':'')+'</h3>'
   +'<label class="drop" id="cw-drop" for="cw-file"><b>📄 Fayl yuklang</b><small>PDF · Word · PowerPoint · 3 MB gacha</small></label><input type="file" id="cw-file" hidden multiple accept=".pdf,.doc,.docx,.ppt,.pptx"><div id="cw-fl"></div>'
   +'<div class="ns" id="cw-ns" role="group" aria-label="So’zlar soni"><span class="nl">So’zlar:</span>'+CNTS.map(function(n){return '<button data-a="cnt" data-n="'+n+'" aria-pressed="'+(A.count===n)+'">'+n+'</button>'}).join('')+'</div>'
   +'<div class="row"><button class="wb wb-p" data-a="agen" id="cw-go">✨ Tuzish</button></div><p class="msg" id="cw-am"></p>'
   +'<p class="hint sm">🔒 Fayl saqlanmaydi: u qurilmangizda o’qiladi, faqat matni Google AI’ga yuboriladi. Bepul rejimda Google bu matndan xizmatni yaxshilash uchun foydalanishi mumkin.</p></div>'}
function secHtml(){
  if(S.secOpen)return '<div class="cd kc"><h3>🔑 Yashirin so’z</h3><input class="wi wa ks" id="cw-s" value="'+esc(S.secret)+'" maxlength="16" placeholder="MASALAN: FOTOSINTEZ" autocomplete="off" spellcheck="false" aria-label="Yashirin so’z"><div class="kt" id="cw-st" aria-hidden="true"></div><p class="hint sm">Harflari to’rdagi sariq kataklarga yashirinadi — so’zlar topilgan sari ochiladi.</p><p class="msg" id="cw-sm"></p></div>';
  return '<button class="ghost y" data-a="secopen"><span>🔑</span><div><b>Yashirin so’z qo’shish</b><small>Ixtiyoriy · harflari sariq kataklarda yashirinadi</small></div></button>'}
function paintEdit(){
  if(!S||S.v!=='edit')return;var hasW=S.words.length>0||S.manual,intro=!S.shown;
  var h='<div class="ch eh"><button class="ic" data-a="x" aria-label="Yopish">'+ico('x')+'</button><span class="sti" aria-hidden="true">🧩</span><b>'+T('Krossvord tuzish')+'</b><button class="wb wb-y sm" data-a="save">'+ico('save')+' Saqlash</button></div>'
   +'<div class="tb et"><button class="wb wb-s sm" data-a="play">'+ico('play')+' O’ynash</button><button class="wb wb-s sm" data-a="doc">'+ico('dl')+' Yuklab olish</button><button class="wb wb-s sm" data-a="key">'+ico('dl')+' Javoblar</button><button class="wb wb-s sm" data-a="share">'+ico('share')+' Ulashish</button></div>'
   +'<div class="cb" id="cw-b"><div class="ew'+(hasW?'':' one')+'">'
   +'<label class="tc"><span class="tci" aria-hidden="true">✏️</span><input class="ti" id="cw-t" value="'+esc(S.title)+'" maxlength="80" placeholder="Krossvord nomi" aria-label="Nomi"></label>';
  if(hasW){
    h+='<section class="ev"><div class="bc"><div class="bh"><h3>Krossvord</h3><span class="dm" id="cw-dm"></span><button class="wb wb-y sm" id="cw-rc" data-a="rec" hidden title="Eng mos joylashuvni tanlaydi">✨ Tavsiya</button><button class="wb wb-s sm" id="cw-sh" data-a="shuf" hidden>🔄 Boshqacha</button></div>'
     +'<div class="cq" id="cw-cl"></div><div class="pv" id="cw-pv"></div><p class="msg" id="cw-pm"></p></div></section>'
     +'<section class="el"><div class="cd wc"><h3>Atamalar <span class="bdg" id="cw-n"></span></h3><div class="pgb" aria-hidden="true"><b id="cw-pb"></b></div><p class="need" id="cw-need"></p>'
     +'<div id="cw-w">'+S.words.map(function(w,i){return wrow(w,i,intro)}).join('')+'</div>'
     +'<button class="add" data-a="addw">'+ico('plus')+' So’z qo’shish</button><p class="msg" id="cw-m"></p></div>'
     +secHtml()+aiHtml(true)+'</section>'}
  else{
    h+='<section class="el"><button class="ghost big" data-a="manual"><span>✍️</span><div><b>Qo’lda kiritish</b><small>O’zingiz atama va ta’rif yozasiz — krossvord yonida o’sib boradi</small></div></button><p class="msg" id="cw-m"></p>'
     +aiHtml(false)+secHtml()+'</section>'}
  h+='</div></div>';
  var old=$('#cw-b'),st=old?old.scrollTop:0;
  R.className='ed';R.innerHTML=h;S.shown=true;var nb=$('#cw-b');if(nb&&st)nb.scrollTop=st;
  $$('#cw-w .wq').forEach(grow);paintFiles();paintCnt();paintPrev();paintKey();upAi()}
function valid(){return S.words.filter(okWord)}
function paintCnt(){var b=$('#cw-n');if(!b)return;var n=valid().length;b.textContent=n+' / '+MAXW;
  var pb=$('#cw-pb');if(pb)pb.style.width=Math.min(100,n/MAXW*100)+'%';
  var nd=$('#cw-need');if(nd)nd.textContent=n<MINW?'Kamida '+MINW+' ta to’liq so’z (atama + ta’rif) kerak':''}
function paintKey(){var el=$('#cw-st');if(!el)return;var u=units(S.secret),L=S.lay;
  el.innerHTML=u.map(function(c){return '<i>'+esc(c)+'</i>'}).join('');el.classList.toggle('x',!!(L&&L.sbad&&u.length))}
function ghostGrid(){var W=(($('#cw-pv')||{}).clientWidth||320)-28,cols=7,rows=5,sz=Math.max(24,Math.min(44,Math.floor((W-(cols-1)*5)/cols))),h='';
  for(var r=0;r<rows;r++)for(var c=0;c<cols;c++)h+='<div class="xc e" style="width:'+sz+'px;height:'+sz+'px;--d:'+((r+c)*90)+'ms"></div>';
  return '<div class="pg gh" style="grid-template-columns:repeat('+cols+','+sz+'px)">'+h+'</div>'}
function paintClue(){var el=$('#cw-cl');if(!el)return;var f=S.f,w=f!=null&&f>=0?S.words[f]:null,m=w&&S.nmap?S.nmap[f]:null;
  if(w&&clean(w.q)){el.className='cq on';el.innerHTML='<i>'+(m?m.n+(m.d?'↓':'→'):'?')+'</i><span>'+esc(fitQ(clean(w.q),150))+'</span>'}
  else{el.className='cq';el.innerHTML='<i>💡</i><span>Katakni bosing yoki so’zni tanlang — ta’rifi shu yerda ko’rinadi</span>'}}
function hl(){var g=$('#cw-pv .pg'),f=S.f,has=f!=null&&f>=0;
  if(g){var any=false;[].forEach.call(g.querySelectorAll('.xc.f'),function(c){var on=has&&(' '+c.dataset.w+' ').indexOf(' '+f+' ')>=0;if(on)any=true;c.classList.toggle('hl',on)});g.classList.toggle('hlon',any)}
  $$('#cw-w .wr').forEach(function(r){r.classList.toggle('cur',has&&+r.dataset.r===f)});paintClue()}
function layScore(ws,L,secret){var B=build(ws,L),cells=Object.keys(B.grid).length,letters=0;L.p.forEach(function(x){letters+=units(ws[x.i].a).length});
  return L.p.length*1000-(secret&&L.sbad?400:0)+(letters-cells)*14-L.w*L.h*.8-Math.abs(L.w-L.h)*2}
function bestLay(ws,secret,rounds,start){var best=start||null,bs=best?layScore(ws,best,secret):-1e9;
  for(var t=0;t<rounds;t++){var L;try{L=ensureLay({words:ws,secret:secret||''},true)}catch(e){continue}var sc=layScore(ws,L,secret);if(sc>bs){bs=sc;best=L}}return best}
function lostMsg(ws,L){var got={},have={};L.p.forEach(function(x){got[x.i]=1;units(ws[x.i].a).forEach(function(u){have[u]=1})});
  var lost=[],alone=[];ws.forEach(function(w,i){if(got[i])return;var n=normA(w.a);lost.push('«'+n+'»');if(!units(w.a).some(function(u){return have[u]}))alone.push('«'+n+'»')});
  if(!lost.length)return '';
  return lost.join(', ')+' to’rga kesishmadi — «Tavsiya»ni bosing yoki ularga umumiy harfli so’z qo’shing.'+(alone.length?' '+alone.join(', ')+' boshqa so’zlar bilan umumiy harfga ega emas.':'')}
function paintPrev(){
  var pv=$('#cw-pv'),pm=$('#cw-pm');if(!pv)return;
  var ws=[],vm=[];S.words.forEach(function(w,i){if(okWord(w)){ws.push(w);vm.push(i)}});
  var sh=$('#cw-sh'),rc=$('#cw-rc'),dm=$('#cw-dm');if(sh)sh.hidden=ws.length<2;if(rc)rc.hidden=ws.length<2;
  function badges(map){S.nmap=map;$$('#cw-w .wr:not(.out)').forEach(function(r){var i=+r.dataset.r,m=map[i],n=r.querySelector('.wn'),st=r.querySelector('.st'),w=S.words[i];if(!n)return;
    if(m){n.textContent=m.n+(m.d?'↓':'→');n.classList.remove('u');if(w&&st&&st.classList.contains('w')&&stat(w).k==='ok'){st.className='st ok';st.textContent='To’rda'}}else{n.textContent=i+1;n.classList.add('u');
      if(w&&okWord(w)&&st&&stat(w).k==='ok'){st.className='st w';st.textContent='To’rga kesishmadi'}}})}
  if(!ws.length){S.prev=null;S.lay=null;
    pv.innerHTML=ghostGrid()+'<p class="xe">'+(S.words.some(function(w){return units(w.a).length})?'Ta’rifni ham yozing — so’z katakchalarga joylashadi':'Birinchi so’zni yozing — krossvord shu yerda o’sib boradi')+'</p>';
    pm.textContent='';if(dm)dm.textContent='';badges({});hl();return}
  var cw={words:ws,secret:S.secret};
  if(!S.lay||S.lay.sig!==sig(cw)){S.lay=null;try{S.lay=ensureLay(cw)}catch(e){console.error(e)}
    if(S.lay&&S.lay.p.length<ws.length){try{S.lay=bestLay(ws,S.secret,5,S.lay)||S.lay}catch(e2){}}}
  var L=S.lay;if(!L){pv.innerHTML='';return}
  var B=build(ws,L),gs={},cwm={},nmap={},prev=S.prev,nxt={};
  (L.s||[]).forEach(function(p){gs[p[0]+','+p[1]]=1});
  L.p.forEach(function(x){var u=units(ws[x.i].a),wi=vm[x.i];for(var k=0;k<u.length;k++){var r=x.d?x.r+k:x.r,c=x.d?x.c:x.c+k,key=r+','+c;(cwm[key]=cwm[key]||[]).push(wi)}});
  B.clues.forEach(function(q){nmap[vm[q.i]]={n:q.n,d:q.d}});
  var W=pv.clientWidth-28,gap=5,sz=Math.max(24,Math.min(44,Math.floor((W-(L.w-1)*gap)/Math.max(L.w,1)))),cells='';
  for(var r=0;r<L.h;r++)for(var c=0;c<L.w;c++){var k=r+','+c,ch=B.grid[k],st='width:'+sz+'px;height:'+sz+'px;font-size:'+Math.round(sz*.5)+'px;--d:'+(((r+c)%10)*32)+'ms';
    if(ch){nxt[k]=ch;var pop=!prev||prev[k]!==ch;cells+='<div class="xc f'+(gs[k]?' g':'')+(pop?' pop':'')+'" data-k="'+k+'" data-w="'+cwm[k].join(' ')+'" style="'+st+'">'+numH(B.num[k])+'<b>'+esc(ch)+'</b></div>'}
    else cells+='<div class="xc e" style="'+st+'"></div>'}
  S.prev=nxt;
  pv.innerHTML='<div class="pg" style="grid-template-columns:repeat('+L.w+','+sz+'px)">'+cells+'</div>';
  if(dm)dm.textContent=L.w+' × '+L.h;
  var m=[];if(L.p.length<ws.length)m.push(lostMsg(ws,L));
  if(S.secret&&L.sbad)m.push('Yashirin so’z harflari to’rda yetarli emas — boshqa so’z tanlang yoki atamalar qo’shing.');
  pm.textContent=m.join(' ');pm.className='msg'+(m.length?' err':'');
  badges(nmap);paintKey();hl()}
var pvT=0;function later(ms){clearTimeout(pvT);pvT=setTimeout(function(){if(S&&S.v==='edit'){paintPrev();paintCnt()}},ms||300)}
function cellPick(c){var ids=(c.dataset.w||'').split(' ').filter(Boolean).map(Number);if(!ids.length)return;
  var i=ids[0];if(ids.length>1&&S.f===ids[0])i=ids[1];S.f=i;hl();
  var row=$('#cw-w .wr[data-r="'+i+'"]');if(row){row.scrollIntoView({block:'nearest',behavior:'smooth'});
    if(window.matchMedia&&matchMedia('(hover:hover)').matches){var inp=row.querySelector('.wa');if(inp)inp.focus({preventScroll:true})}}}
function onEditKey(e){if(!S||S.v!=='edit'||PL||AN)return;var t=e.target;
  if(e.key!=='Enter'||e.isComposing||!t.dataset||!t.dataset.f)return;e.preventDefault();var row=t.closest('.wr');if(!row)return;
  if(t.dataset.f==='a'){var q=row.querySelector('.wq');if(q)q.focus();return}
  var nx=row.nextElementSibling;if(nx&&nx.classList.contains('wr')){var a=nx.querySelector('.wa');if(a)a.focus();return}
  var w=S.words[+t.dataset.i];if(w&&clean(w.a)&&clean(w.q)){var ab=$('[data-a="addw"]');if(ab)ab.click()}}
function onInput(e){
  var t=e.target;if(!S||S.v!=='edit')return;
  if(t.id==='cw-t'){S.title=t.value;S.chg=1;return}
  if(t.id==='cw-s'){S.secret=t.value;S.lay=null;S.chg=1;paintKey();later(450);return}
  if(t.dataset&&t.dataset.f){var w=S.words[+t.dataset.i];if(!w)return;w[t.dataset.f]=t.value;S.chg=1;
    if(t.dataset.f==='a')S.lay=null;else grow(t);
    var row=t.closest('.wr');if(row)upRow(row,w,t.dataset.f);S.f=+t.dataset.i;later(t.dataset.f==='a'?450:250)}}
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
  R.innerHTML='<div class="ch"><button class="ic" data-v="x" aria-label="Yopish">'+ico('x')+'</button><b>🔍 '+esc(l.title||'Krossvord')+' — javoblar</b><button class="wb wb-s sm" data-v="doc">'+ico('dl')+' Yuklab olish</button></div>'
    +'<div class="cb"><div class="cd agrid"><div class="pg" style="grid-template-columns:repeat('+lay.w+','+sz+'px)">'+cells+'</div>'
    +(c.secret&&lay.s&&lay.s.length?'<p class="hint sm">🔑 Yashirin so’z: <b>'+esc(units(c.secret).join(''))+'</b></p>':'')+'</div>'+grp(0,'→ Gorizontal')+grp(1,'↓ Vertikal')+'</div>'}
function anClick(e){var b=e.target.closest('[data-v]');if(!b)return;
  if(b.dataset.v==='x')close();
  else if(b.dataset.v==='doc'&&AN){var a=AN;makeDocx(a.l.title||'Krossvord',a.cw,true).then(function(bl){saveBlob(bl,fname(a.l.title)+' (javoblar).docx');say('Word fayl yuklab olindi')}).catch(function(){say('Yuklab bo’lmadi — internetni tekshiring')})}}

/* ===== bosh tugmalar ===== */
function onClick(e){
  if(AN){anClick(e);return}
  if(PL){plClick(e);return}
  if(S&&S.v==='edit'){var pcc=e.target.closest&&e.target.closest('#cw-pv .xc.f');if(pcc){cellPick(pcc);return}}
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
  if(a==='addw'){if(S.words.length>=MAXW){msg('#cw-m','Ko’pi bilan '+MAXW+' ta so’z',1);return}S.words.push({a:'',q:''});msg('#cw-m','');var w=$('#cw-w');
    if(w){w.insertAdjacentHTML('beforeend',wrow(S.words[S.words.length-1],S.words.length-1,true));var ins=w.querySelectorAll('.wr'),last=ins[ins.length-1],f=last.querySelector('input');if(f)f.focus({preventScroll:true});last.scrollIntoView({block:'center',behavior:'smooth'})}paintCnt();return}
  if(a==='rmw'){var i=+b.dataset.i;S.words.splice(i,1);S.lay=null;S.chg=1;S.f=null;
    if(!S.words.length){S.manual=false;S.prev=null;paintEdit();return}
    var row=b.closest('.wr');if(row){row.classList.add('out');row.dataset.r='-1'}
    $$('#cw-w .wr:not(.out)').forEach(function(r,n){r.dataset.r=n;r.querySelector('.wn').textContent=n+1;[].slice.call(r.querySelectorAll('[data-i]')).forEach(function(x){x.dataset.i=n})});
    if(row)setTimeout(function(){if(row.parentNode)row.remove()},220);
    paintCnt();later(60);return}
  if(a==='rec'){var ws3=valid();if(ws3.length<2)return;b.disabled=true;var lb=b.innerHTML;b.innerHTML='<i class="spin"></i> Tanlanmoqda…';
    setTimeout(function(){var st3=S;if(S!==st3||!S||S.v!=='edit')return;var L3=null;try{L3=bestLay(ws3,S.secret,12,S.lay&&S.lay.p.length?S.lay:null)}catch(e3){console.error(e3)}
      if(L3){S.lay=L3;S.chg=1;S.prev=null}paintPrev();
      var okAll=S.lay&&S.lay.p.length===ws3.length&&!(S.secret&&S.lay.sbad);
      if(okAll){var B3=build(ws3,S.lay),cells=Object.keys(B3.grid).length,tot=0;S.lay.p.forEach(function(x){tot+=units(ws3[x.i].a).length});msg('#cw-pm','✨ Eng mos joylashuv tanlandi — '+(tot-cells)+' ta kesishma, '+S.lay.w+' × '+S.lay.h+' to’r.')}
      var b4=$('#cw-rc');if(b4){b4.disabled=false;b4.innerHTML=lb}},40);return}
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
