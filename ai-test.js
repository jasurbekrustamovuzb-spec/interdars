/* InterDars — AI test sahifasi */
/* ===== Hujjatlardan matn ajratish (brauzerda) ===== */
var XT=(function(root){
var CDN={zip:'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',pdf:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',pdfw:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'};
var loaded={};
function lib(url){if(loaded[url])return loaded[url];return loaded[url]=new Promise(function(ok,no){var s=document.createElement('script');s.src=url;s.onload=ok;s.onerror=function(){delete loaded[url];no(new Error('lib'))};document.head.appendChild(s)})}
function ent(s){return s.replace(/&#x([0-9a-f]+);/gi,function(_,h){return String.fromCodePoint(parseInt(h,16))}).replace(/&#(\d+);/g,function(_,d){return String.fromCodePoint(+d)}).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&')}
function clean(t){return t.replace(/\u00A0/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').replace(/[ \t]{2,}/g,' ').trim()}
function dec(u8,enc){try{return new TextDecoder(enc).decode(u8)}catch(e){var o='';for(var i=0;i<u8.length;i++)o+=String.fromCharCode(u8[i]);return o}}

/* --- DOCX --- */
function docxText(xml){var out=[],ps=xml.split(/<w:p[ >]/).slice(1);
  ps.forEach(function(p){var h=/<w:pStyle w:val="(?:Heading|Title|Sarlavha|heading)/i.test(p),t='',re=/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g,m;
    while((m=re.exec(p))){if(m[1]!==undefined)t+=ent(m[1]);else t+=m[0]==='<w:tab/>'?'\t':'\n'}
    t=t.replace(/\s+$/,'');if(t.trim())out.push((h?'# ':'')+t)});
  return out.join('\n')}
async function readDocx(zip){var f=zip.file('word/document.xml');if(!f)throw new Error('bad');var x=await f.async('string'),t=docxText(x);
  var fn=zip.file('word/footnotes.xml');if(fn){var ft=docxText(await fn.async('string'));if(ft.trim())t+='\n\n[Izohlar]\n'+ft}
  return{text:t,units:0}}

/* --- PPTX --- */
function pptxText(xml){xml=xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g,function(b){return /<p:ph[^>]*type="(sldNum|dt|ftr)"/.test(b)?'':b});
  var out=[],ps=xml.split(/<a:p[ >]/).slice(1),title=/<p:ph[^>]*type="(title|ctrTitle)"/.test(xml);
  ps.forEach(function(p,i){var t='',re=/<a:t>([\s\S]*?)<\/a:t>|<a:t [^>]*>([\s\S]*?)<\/a:t>|<a:br\/>/g,m;
    while((m=re.exec(p))){if(m[0]==='<a:br/>')t+='\n';else t+=ent(m[1]!==undefined?m[1]:m[2])}
    t=t.trim();if(t)out.push(t)});
  return out.join('\n')}
function relMap(x){var m={},re=/<Relationship [^>]*>/g,a;while((a=re.exec(x))){var id=/Id="([^"]+)"/.exec(a[0]),tg=/Target="([^"]+)"/.exec(a[0]);if(id&&tg)m[id[1]]=tg[1]}return m}
function norm(base,t){if(t.charAt(0)==='/')return t.slice(1);var p=base.split('/');p.pop();t.split('/').forEach(function(s){if(s==='..')p.pop();else if(s!=='.')p.push(s)});return p.join('/')}
async function readPptx(zip){var names=Object.keys(zip.files),slides=[];
  var pr=zip.file('ppt/presentation.xml'),rl=zip.file('ppt/_rels/presentation.xml.rels');
  if(pr&&rl){var px=await pr.async('string'),rm=relMap(await rl.async('string')),re=/<p:sldId [^>]*r:id="([^"]+)"/g,m;
    while((m=re.exec(px))){var tg=rm[m[1]];if(tg)slides.push(norm('ppt/presentation.xml',tg))}}
  if(!slides.length)slides=names.filter(function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n)}).sort(function(a,b){return +a.match(/(\d+)\.xml/)[1]-+b.match(/(\d+)\.xml/)[1]});
  var out=[];
  for(var i=0;i<slides.length;i++){var f=zip.file(slides[i]);if(!f)continue;var t=pptxText(await f.async('string'));
    var rp=slides[i].replace(/slides\/(slide\d+\.xml)$/,'slides/_rels/$1.rels'),rf=zip.file(rp),note='';
    if(rf){var rx=await rf.async('string'),nm=/Target="([^"]*notesSlide[^"]*)"/.exec(rx);if(nm){var nf=zip.file(norm(slides[i],nm[1]));if(nf)note=pptxText(await nf.async('string'))}}
    if(t||note)out.push('[Slayd '+(i+1)+']\n'+t+(note?'\n[Izoh] '+note.replace(/\n/g,' '):''))}
  return{text:out.join('\n\n'),units:slides.length}}

/* --- Eski formatlar: OLE2 (CFB) --- */
function cfb(u8){var dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  var sig=[0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1];for(var i=0;i<8;i++)if(u8[i]!==sig[i])throw new Error('notole');
  var ss=1<<dv.getUint16(30,true),mss=1<<dv.getUint16(32,true),dirStart=dv.getUint32(48,true),cut=dv.getUint32(56,true),miniStart=dv.getUint32(60,true),difStart=dv.getUint32(68,true),nDif=dv.getUint32(72,true);
  var END=0xFFFFFFFE;
  function off(s){return(s+1)*ss}
  var fatSecs=[];for(i=0;i<109;i++){var v=dv.getUint32(76+i*4,true);if(v<0xFFFFFFFA)fatSecs.push(v)}
  var d=difStart,g=0;while(d<0xFFFFFFFA&&g++<nDif+2&&off(d)+ss<=u8.length){for(i=0;i<ss/4-1;i++){var w=dv.getUint32(off(d)+i*4,true);if(w<0xFFFFFFFA)fatSecs.push(w)}d=dv.getUint32(off(d)+ss-4,true)}
  var fat=[];fatSecs.forEach(function(s){if(off(s)+ss>u8.length)return;for(var k=0;k<ss/4;k++)fat.push(dv.getUint32(off(s)+k*4,true))});
  function chain(s,F){var o=[],n=0;while(s<0xFFFFFFFA&&n++<1e6){o.push(s);s=F[s];if(s===undefined)break}return o}
  function big(s){var c=chain(s,fat),out=new Uint8Array(c.length*ss);c.forEach(function(x,i){if(off(x)+ss<=u8.length)out.set(u8.subarray(off(x),off(x)+ss),i*ss)});return out}
  var dir=big(dirStart),ents=[];for(i=0;i+128<=dir.length;i+=128){var dd=new DataView(dir.buffer,dir.byteOffset+i,128),nl=dd.getUint16(64,true),nm='';for(var k=0;k<nl/2-1;k++)nm+=String.fromCharCode(dd.getUint16(k*2,true));ents.push({name:nm,type:dd.getUint8(66),start:dd.getUint32(116,true),size:dd.getUint32(120,true)})}
  var mini=null,mfat=null;
  function miniInit(){if(mini)return;mini=big(ents[0].start);var mf=big(miniStart),mv=new DataView(mf.buffer,mf.byteOffset,mf.byteLength);mfat=[];for(var k=0;k<mf.length/4;k++)mfat.push(mv.getUint32(k*4,true))}
  function stream(name){var e=ents.filter(function(x){return x.name===name&&x.type===2})[0];if(!e)return null;
    if(e.size<cut){miniInit();var c=chain(e.start,mfat),out=new Uint8Array(c.length*mss);c.forEach(function(x,i){out.set(mini.subarray(x*mss,x*mss+mss),i*mss)});return out.subarray(0,e.size)}
    return big(e.start).subarray(0,e.size)}
  return{stream:stream}}
function readDoc(u8){var o=cfb(u8),wd=o.stream('WordDocument');if(!wd)throw new Error('bad');
  var v=new DataView(wd.buffer,wd.byteOffset,wd.byteLength),flags=v.getUint16(10,true);
  if(flags&0x100)throw new Error('enc');
  var tb=o.stream(flags&0x200?'1Table':'0Table');if(!tb)throw new Error('bad');
  var ccpText=v.getUint32(0x4C,true),fcClx=v.getUint32(0x1A2,true),lcbClx=v.getUint32(0x1A6,true);
  var clx=tb.subarray(fcClx,fcClx+lcbClx),cv=new DataView(clx.buffer,clx.byteOffset,clx.byteLength),p=0;
  while(p<clx.length&&clx[p]===1){p+=3+cv.getUint16(p+1,true)}
  if(clx[p]!==2)throw new Error('bad');var lcb=cv.getUint32(p+1,true);p+=5;
  var n=(lcb-4)/12,cps=[],pcds=[],i;for(i=0;i<=n;i++)cps.push(cv.getUint32(p+i*4,true));
  var pb=p+(n+1)*4,text='';
  for(i=0;i<n;i++){var fc=cv.getUint32(pb+i*8+2,true),comp=!!(fc&0x40000000),cnt=cps[i+1]-cps[i];if(cnt<=0)continue;
    if(comp){var st=(fc&0x3FFFFFFF)>>>1;text+=dec(wd.subarray(st,st+cnt),'windows-1252')}
    else{var s2=fc&0x3FFFFFFF;text+=dec(wd.subarray(s2,s2+cnt*2),'utf-16le')}}
  text=text.slice(0,ccpText).replace(/\x13[^\x14\x15]*\x14/g,'').replace(/[\x13\x14\x15]/g,'').replace(/\x07\x07/g,'\n').replace(/\x07/g,'\t').replace(/\r/g,'\n').replace(/[\x0B\x0C]/g,'\n').replace(/[\x00-\x08\x0E-\x1F]/g,'');
  return{text:text,units:0}}
function readPpt(u8){var o=cfb(u8),ps=o.stream('PowerPoint Document');if(!ps)throw new Error('bad');
  var v=new DataView(ps.buffer,ps.byteOffset,ps.byteLength),slides=[],notes=[];
  function atoms(s,e,acc){while(s+8<=e){var vi=v.getUint16(s,true),ty=v.getUint16(s+2,true),len=v.getUint32(s+4,true),b=s+8,en=Math.min(b+len,e);
      if((vi&0xF)===0xF)atoms(b,en,acc);
      else if(ty===0x0FA0)acc.push(dec(ps.subarray(b,en),'utf-16le'));
      else if(ty===0x0FA8)acc.push(dec(ps.subarray(b,en),'windows-1252'));
      s=en}}
  function top(){var s=0;while(s+8<=ps.length){var vi=v.getUint16(s,true),ty=v.getUint16(s+2,true),len=v.getUint32(s+4,true),b=s+8,en=Math.min(b+len,ps.length);
      if(ty===0x03EE){var a=[];atoms(b,en,a);slides.push(a)}else if(ty===0x03F0){var a2=[];atoms(b,en,a2);notes.push(a2)}
      if(len===0&&(vi&0xF)!==0xF)s=en;else s=en}}
  top();
  var cl=function(a){return a.join('\n').replace(/\r/g,'\n').replace(/\x0B/g,'\n').replace(/[\x00-\x08\x0E-\x1F]/g,'').trim()},out=[];
  slides.forEach(function(a,i){var t=cl(a),nt=notes.length===slides.length?cl(notes[i]):'';if(t||nt)out.push('[Slayd '+(i+1)+']\n'+t+(nt?'\n[Izoh] '+nt.replace(/\n/g,' '):''))});
  return{text:out.join('\n\n'),units:slides.length}}

/* --- PDF --- */
async function readPdf(buf,pdfjs){var doc=await pdfjs.getDocument({data:buf}).promise,out=[];if(doc.numPages>160)throw new Error('long');
  for(var n=1;n<=doc.numPages;n++){var pg=await doc.getPage(n),tc=await pg.getTextContent(),t='',last=null;
    tc.items.forEach(function(it){if(it.str===undefined)return;t+=it.str;t+=it.hasEOL?'\n':(it.str&&!/\s$/.test(it.str)?' ':'')});
    t=clean(t);if(t)out.push('[Sahifa '+n+']\n'+t)}
  return{text:out.join('\n\n'),units:doc.numPages}}

var MAX=25*1024*1024;
async function read(file,env){env=env||{};
  var name=(file.name||'').toLowerCase(),ext=(name.match(/\.([a-z0-9]+)$/)||[])[1]||'';
  if(file.size>MAX)return{err:'big'};
  if(ext==='txt'||ext==='md'){var tx=await file.text();return{text:clean(tx),kind:ext}}
  var buf=new Uint8Array(await file.arrayBuffer()),r;
  try{
    if(ext==='docx'||ext==='pptx'){var JS=env.JSZip||(root.JSZip||(await lib(CDN.zip),root.JSZip));var zip=await JS.loadAsync(buf);r=ext==='docx'?await readDocx(zip):await readPptx(zip)}
    else if(ext==='doc')r=readDoc(buf);
    else if(ext==='ppt')r=readPpt(buf);
    else if(ext==='pdf'){var pj=env.pdfjs||root.pdfjsLib;if(!pj){await lib(CDN.pdf);pj=root.pdfjsLib;pj.GlobalWorkerOptions.workerSrc=CDN.pdfw}r=await readPdf(buf,pj)}
    else return{err:'type'}
  }catch(e){return{err:e&&e.message==='enc'?'enc':e&&e.message==='long'?'long':'read'}}
  r.text=clean(r.text||'');r.kind=ext;return r}
return {read:read,clean:clean,lib:lib};
})(window);


/* ===== AI test sahifasi ===== */
(function(){
var $=function(s){return document.querySelector(s)},$$=function(s){return [].slice.call(document.querySelectorAll(s))};
var T=function(x){return window.tt?window.tt(x):x};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])})}
var B=window.aiTestBridge,MAXF=3,MAXB=3*1024*1024,MAXC=120000;
var SPARK='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="s1" d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path class="s2" d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z"/><path class="s3" d="M5 17l.6 1.4L7 19l-1.4.6L5 21l-.6-1.4L3 19l1.4-.6z"/></svg>';
window.AI_ORB=function(c){return '<span class="orb '+(c||'')+'">'+SPARK+'</span>'};
var S={kind:'mcq',files:[],count:10,counts:{mcq:10,text:0,tf:0},mixCounts:{mcq:6,text:2,tf:2},level:'o’rtacha',busy:false,ctl:null,cool:0,coolT:null,remain:null,cur:null,editId:null,saved:false,dirty:false,wt:null,bad:-1,mode:'test',slides:null};
 var LV=[['oson','🌱','Sodda'],['o’rtacha','⚖️','O’rtacha'],['murakkab','🔥','Murakkab']];
var MS=['quiz','team','mill','class'];

/* ---- yordamchilar ---- */
function total(){var c=S.counts;return c.mcq+c.text+c.tf}
var TY=[['mcq','A','Test','4 variant, bitta to’g’ri'],['text','✎','Savol-javob','variantsiz, qisqa javob'],['tf','✓✕','To’g’ri/Noto’g’ri','tasdiq: to’g’rimi yoki yo’q']];
 function renderTypes(){var c=S.counts,t=total(),kinds=[['mcq','A','Test'],['text','✎','Savol-javob'],['cross','🧩','Krossvord'],['tf','✓✕','To’g’ri / noto’g’ri'],['mixed','◉','Aralash']];
   var h='<div class="ax-kinds" role="group" aria-label="Savol turi">'+kinds.map(function(x){return '<button type="button" class="ax-kind" data-kind="'+x[0]+'" aria-pressed="'+(S.kind===x[0])+'"><i>'+x[1]+'</i><span>'+T(x[2])+'</span></button>'}).join('')+'</div>';
   if(S.kind==='mixed')h+='<div class="axt-mix">'+TY.map(function(x){return '<div class="ax-mix-type"><b>'+T(x[2])+'</b><div><button type="button" data-axt="'+x[0]+'" data-d="-1" aria-label="'+T(x[2])+' −"'+(c[x[0]]<=0||t<=3?' disabled':'')+'>−</button><em>'+c[x[0]]+'</em><button type="button" data-axt="'+x[0]+'" data-d="1" aria-label="'+T(x[2])+' +"'+(t>=20?' disabled':'')+'>+</button></div></div>'}).join('')+'</div>';
   else h+='<div class="ax-count-label">'+T(S.kind==='cross'?'So’zlar soni':'Savollar soni')+'</div><div class="ax-count-options" role="group" aria-label="'+T('Savollar soni')+'">'+(S.kind==='cross'?[6,8,10,12,15]:[3,5,10,15,20]).map(function(n){return '<button type="button" class="ax-count-choice" data-count="'+n+'" aria-pressed="'+(S.count===n)+'">'+n+'</button>'}).join('')+'</div>';
   $('#ax-types').innerHTML=h;var sum=$('#ax-tsum');sum.hidden=S.kind!=='mixed';sum.textContent=T('Aralash jami')+': '+t;upBtn()}
 function setKind(kind){if(!['mcq','text','cross','tf','mixed'].includes(kind))return;S.kind=kind;var okc=kind==='cross'?[6,8,10,12,15]:[3,5,10,15,20];if(okc.indexOf(S.count)<0)S.count=10;if(kind==='mixed')S.counts=Object.assign({},S.mixCounts);else{S.counts={mcq:0,text:0,tf:0};S.counts[kind==='cross'?'text':kind]=S.count}renderTypes()}
 function typeHint(){var c=S.counts,p=[];if(c.mcq)p.push(c.mcq+' ta test (4 variant, bitta to’g’ri javob)');if(c.text)p.push(c.text+' ta savol-javob (qisqa, variantsiz javob)');if(c.tf)p.push(c.tf+' ta to’g’ri yoki noto’g’ri tasdiq');return 'Faqat so’ralgan turlarda tuz: '+p.join(', ')+'. Har turga mos shakl ishlat; bir xil faktni takrorlama.'}
 function normQ(q){var k=(q.k||q.type)==='tf'?'tf':(q.k||q.type)==='text'?'text':'mcq',o={k:k,q:String(q.q||''),evidence:q.evidence||''};
  if(k==='mcq'){o.a=(q.options||q.a||[]).slice(0,4);o.c=q.correctIndex!=null?q.correctIndex:(q.c||0)}
  else if(k==='tf'){var tr=q.correct!=null?!!q.correct:q.answer!=null?(q.answer===true||String(q.answer).toLowerCase()==='true'):q.correctIndex!=null?q.correctIndex===0:q.c!=null?q.c===0:true;o.c=tr?0:1}
  else o.ans=String(q.answer||(q.acc&&q.acc[0])||'');
  return o}
function reqText(){var r=$('#ax-req').value.trim();return (typeHint()+(r?' '+r:'')).slice(0,1200)}
function status(m,err){var e=$('#ax-status');if(!m){e.className='ax-status';e.textContent='';return}e.textContent=T(m);e.className='ax-status on'+(err?' error':'')}
function fsize(n){return n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}
function ext(n){return(n.split('.').pop()||'').toLowerCase()}
function ftype(e){return e==='pdf'?'pdf':e.indexOf('ppt')===0?'ppt':'doc'}
async function authH(){var r=window.sb&&window.sb.auth?await window.sb.auth.getSession():null,t=r&&r.data&&r.data.session&&r.data.session.access_token;if(!t)throw Error(T('Hisobingizga qayta kiring.'));return{'Content-Type':'application/json','Authorization':'Bearer '+t}}
function okFiles(){return S.files.filter(function(f){return f.st==='ok'})}
function msgFor(c){return({big:'Fayl 3 MB dan katta',type:'Bu format qo’llanmaydi',enc:'Fayl parol bilan himoyalangan',long:'PDF 160 sahifadan oshmasligi kerak',read:'Faylni o’qib bo’lmadi',empty:'Matn topilmadi — skan qilingan bo’lishi mumkin'})[c]||'Faylni o’qib bo’lmadi'}

/* ---- fayllar ---- */
function renderFiles(){
  $('#ax-files').innerHTML=S.files.map(function(f,i){
    var t=ftype(f.ext),sub=f.st==='read'?T('O’qilmoqda…'):f.st==='ok'?f.chars.toLocaleString()+' '+T('belgi')+' · '+fsize(f.size):T(f.msg);
    return '<div class="axf'+(f.st==='err'?' err':'')+'"><span class="fi '+t+'">'+t.toUpperCase()+'</span><div><b>'+esc(f.name)+'</b><small>'+esc(sub)+'</small></div>'+(f.st==='read'?'<i class="axspin"></i>':f.st==='ok'?'<span class="axok">✓</span>':'')+'<button class="x" data-rmf="'+i+'" aria-label="'+T('O’chirish')+'">✕</button></div>'}).join('');
  $('#ax-drop').classList.toggle('has',!!S.files.length);
  upBtn()}
function upBtn(){var b=$('#ax-go'),ready=S.mode==='slides'?!!$('#ax-slide-topic').value.trim():okFiles().length>0&&total()>0,cd=Date.now()<S.cool,reading=S.files.some(function(f){return f.st==='read'});
  b.disabled=!ready||S.busy||cd;
  $('#ax-hint').hidden=S.mode==='slides'||ready||reading||!okFiles().length;
  if(!cd)b.querySelector('.lb').textContent=T(S.mode==='slides'?'Taqdimot yaratish':'Savollarni yaratish')}
function setMode(mode){S.mode=mode==='slides'?'slides':'test';S.slides=null;$('#p-ai-test').classList.toggle('slides-mode',S.mode==='slides');$('#ax-mode-test').setAttribute('aria-pressed',String(S.mode==='test'));$('#ax-mode-slides').setAttribute('aria-pressed',String(S.mode==='slides'));$('#ax-slide-count-wrap').hidden=S.mode!=='slides';$('#ax-slide-options').hidden=S.mode!=='slides';$('#ax-drop').hidden=S.mode==='slides';$('#ax-types').parentNode.hidden=S.mode==='slides';$('#ax-lv').parentNode.hidden=S.mode==='slides';$('.axm').hidden=S.mode==='slides';$('#ax-go .lb').textContent=T(S.mode==='slides'?'Taqdimot yaratish':'Savollarni yaratish');status('');upBtn()}
async function addFiles(list){
  list=[].slice.call(list||[]);if(!list.length)return;status('');
  for(var i=0;i<list.length;i++){var file=list[i];
    if(S.files.length>=MAXF){status('Ko’pi bilan 3 ta fayl',true);break}
    var e=ext(file.name),item={name:file.name,size:file.size,ext:e,st:'read',text:'',chars:0,msg:''};
    S.files.push(item);renderFiles();
    if(['pdf','doc','docx','ppt','pptx'].indexOf(e)<0){item.st='err';item.msg=msgFor('type');continue}
    if(file.size>MAXB){item.st='err';item.msg=msgFor('big');continue}
    try{var r=await XT.read(file);
      if(r.err){item.st='err';item.msg=msgFor(r.err)}
      else if((r.text||'').length<100){item.st='err';item.msg=msgFor('empty')}
      else{item.st='ok';item.text=r.text;item.chars=r.text.length}}
    catch(x){item.st='err';item.msg=msgFor('read')}
    renderFiles()}
  renderFiles()}

/* ---- kutish ---- */
var WM=['Fayl o’qilmoqda…','Muhim qismlar ajratilmoqda…','Savollar yozilmoqda…','Javoblar tekshirilmoqda…'];
function wait(on){
  clearInterval(S.wt);$('#ax-wait').hidden=!on;$('#ax-form').hidden=on;
  if(!on)return;var k=0;
  function tick(){$('#ax-wm').textContent=T(WM[k%WM.length]);$$('#ax-wd i').forEach(function(d,i){d.classList.toggle('on',i<=k%WM.length)});k++}
  tick();S.wt=setInterval(tick,3800)}
function setCool(sec){S.cool=Date.now()+Math.max(0,sec)*1000;clearInterval(S.coolT);
  function tick(){var left=Math.max(0,Math.ceil((S.cool-Date.now())/1000)),b=$('#ax-go');
    if(left>3600){b.disabled=true;b.querySelector('.lb').textContent=T('Ertaga qayta urinib ko’ring');S.coolT=setTimeout(tick,(left-3599)*1000)}
    else if(left){b.disabled=true;b.querySelector('.lb').textContent=T('Qayta urinish')+' '+left+' '+T('soniya');S.coolT=setTimeout(tick,1000)}
    else{S.coolT=null;upBtn()}}
  tick()}
function quota(){var q=$('#ax-quota');if(S.remain==null){q.hidden=true;return}q.hidden=false;q.textContent=T('Bugun yana')+' '+S.remain+' '+T('ta')}

/* ---- tuzish ---- */
async function generate(){
  if(S.busy||Date.now()<S.cool||(S.mode!=='slides'&&!total()))return;
  var fs=okFiles();if(S.mode!=='slides'&&!fs.length){status('Avval fayl tanlang.',true);return}
  if(S.mode==='slides'&&!$('#ax-slide-topic').value.trim()){status('Avval taqdimot mavzusini yozing.',true);return}
  var text=fs.map(function(f){return f.text}).join('\n\n').replace(/\s+/g,' ').trim(),cut=text.length>MAXC;if(cut)text=text.slice(0,MAXC);
  S.busy=true;status('');wait(true);S.ctl=window.AbortController?new AbortController():null;
  var cr=S.kind==='cross',ask=cr?Math.min(20,total()+6):total();
  try{
    if(S.mode==='slides'){
      var sr=await fetch('/api/generate-slides',{method:'POST',headers:await authH(),signal:S.ctl&&S.ctl.signal,body:JSON.stringify({text:text,topic:$('#ax-slide-topic').value.trim(),request:$('#ax-slide-request').value.trim(),count:Number($('#ax-slide-count').value)||8,web:$('#ax-slide-web').checked})});
      var sd={};try{sd=await sr.json()}catch(e){}
      if(!sr.ok){var se=Error(sd.error||'Taqdimot yaratishda xatolik yuz berdi.');se.retry=Number(sd.retryAfter)||0;se.raw=true;throw se}
      S.slides=sd;wait(false);renderSlides();return;
    }
    var res=await fetch('/api/generate-test',{method:'POST',headers:await authH(),signal:S.ctl&&S.ctl.signal,body:JSON.stringify({text:text,topic:$('#ax-topic').value.trim(),kind:cr?'text':S.kind,count:ask,counts:cr?{mcq:0,tf:0,text:ask}:S.counts,level:S.level,request:cr?(window.Crossword?window.Crossword.aiRequest(ask):''):reqText()})});
    var data={};try{data=await res.json()}catch(e){}
    if(!res.ok){var er=Error(data.error||T('Test tuzishda xatolik yuz berdi.'));er.retry=Number(data.retryAfter)||0;er.raw=true;throw er}
    if(cr){var cwW=window.Crossword?window.Crossword.fromAI(data.questions||[]).slice(0,total()):[];
      if(typeof data.remainingToday==='number'){S.remain=data.remainingToday;quota()}
      wait(false);
      if(!window.Crossword){status('Krossvord yuklanmadi — sahifani yangilang.',true);return}
      if(!cwW.length){status('Mos so’z topilmadi — boshqa fayl bilan urinib ko’ring.',true);return}
      window.Crossword.createFrom({title:$('#ax-topic').value.trim()||data.topic||'',words:cwW});
      if(window.confetti)confetti(innerWidth/2,innerHeight*.3,36);
      return}
    var generatedQuestions=B.QE.from(data.questions.map(normQ).filter(function(x,i,a){var n=x.q.trim().toLowerCase();return a.findIndex(function(y){return y.q.trim().toLowerCase()===n})===i}));
    var requestedCount=Number(data.requestedCount)||total();
    S.cur={topic:$('#ax-topic').value.trim()||data.topic||T('Yangi test'),questions:generatedQuestions,file:fs.map(function(f){return f.name}).join(', '),m:'quiz'};
    S.editId=null;S.saved=false;S.dirty=true;S.bad=-1;
    if(typeof data.remainingToday==='number'){S.remain=data.remainingToday;quota()}
    wait(false);showEditor(true);
    var notices=[];
    if(generatedQuestions.length<requestedCount)notices.push('AI '+generatedQuestions.length+' ta savol tayyorladi ('+requestedCount+' ta so’ralgan). Tayyor savollarni tahrirlab, kerak bo’lsa pastdagi tugmalar bilan qo’shing.');
    if(data.balanceNeedsReview)notices.push('To’g’ri/noto’g’ri savollarining javob nisbatini tekshiring.');
    if(data.qualityNeedsReview)notices.push('Ayrim variantlar qiyinlik talabiga mosligini muharrirda tekshiring.');
    if(cut)notices.push('Matn qisqartirildi — faqat boshlang’ich qismi ishlatildi.');
    if(notices.length)status(notices.join(' '));
    if(window.confetti)confetti(innerWidth/2,innerHeight*.3,36)
  }catch(e){
    wait(false);
    if(e&&e.name==='AbortError')status('Bekor qilindi');
    else{status(e.raw?e.message:T('Aloqa xatosi. Internetni tekshirib, qayta urinib ko’ring.'),true);if(e.retry>0)setCool(e.retry)}
  }finally{S.busy=false;S.ctl=null;upBtn()}}

function renderSlides(){
  var title=S.slides&&S.slides.title||'Taqdimot',slides=S.slides&&S.slides.slides||[];
  var imageCount=S.slides&&Number(S.slides.imagesFound)||0;
  var searchLabel=S.slides&&S.slides.webSearchRequested?(S.slides.webSearchUsed?' · Manbalar tekshirildi':' · Internet qidiruvi ishlamadi'):'';
  $('#ax-form').hidden=true;$('#ax-saved-s').hidden=true;
  var box=$('#ax-editor');box.hidden=false;
  box.innerHTML='<div class="axe-top">'+AI_ORB('sm')+'<div><b>'+esc(title)+'</b><small>'+slides.length+' ta slayd · '+(S.slides.provider==='gemini'?'Gemini zaxirasi':'Groq')+' · '+imageCount+' ta rasm'+searchLabel+'</small></div></div><div class="axs">'+slides.map(function(s,i){
    var photo=s.image&&s.image.data?'<img src="'+esc(s.image.data)+'" alt="'+esc(s.title)+'" style="width:100%;height:230px;object-fit:cover;border-radius:14px;margin-bottom:14px">':'';
    var lead=s.lead?'<p style="font-size:17px;font-weight:800;line-height:1.5;margin:12px 0;color:var(--ink)">'+esc(s.lead)+'</p>':'';
    var bullets=Array.isArray(s.bullets)?s.bullets:[];
    return '<article style="padding:18px;border-radius:18px;background:var(--card);border:1px solid var(--line);margin:12px 0">'+photo+'<b style="font-size:21px">'+esc(s.title)+'</b>'+lead+(bullets.length?'<ul>'+bullets.map(function(x){return '<li style="margin:7px 0;line-height:1.45">'+esc(x)+'</li>'}).join('')+'</ul>':'')+(s.notes?'<details><summary>Ma’ruzachi uchun izoh</summary><p>'+esc(s.notes)+'</p></details>':'')+'</article>'
  }).join('')+'</div><div class="aibar"><button class="go alt" id="ax-slides-back">Orqaga</button><button class="go" id="ax-slides-share">↗ Ulashish</button><button class="cta" id="ax-slides-download">⬇ Yuklab olish</button></div>';
  $('#ax-slides-back').onclick=function(){box.hidden=true;$('#ax-form').hidden=false;S.slides=null};
  $('#ax-slides-download').onclick=downloadSlides;
  $('#ax-slides-share').onclick=shareSlides;
}
function slideFileName(){return(S.slides.title||'taqdimot').replace(/[\\/:*?"<>|]/g,'-')+'.pptx'}
function addDeckPhoto(slide,image,x,y,w,h){
  if(!image||!image.data)return false;
  slide.addImage({data:image.data,x:x,y:y,w:w,h:h,sizing:{type:'cover',w:w,h:h},rounding:true});
  return true;
}
function addDeckNotes(slide,s){
  var parts=[];
  if(s.notes)parts.push(s.notes);
  if(Array.isArray(s.sources)&&s.sources.length)parts.push('Foydalanilgan manbalar:\\n'+s.sources.map(function(x){return (x.title||'Manba')+' — '+x.url}).join('\\n'));
  if(s.image){var credit='Rasm: '+(s.image.title||'Wikimedia Commons rasmi')+' — '+(s.image.url||'https://commons.wikimedia.org/');if(s.image.artist)credit+='; muallif: '+s.image.artist;if(s.image.license)credit+='; litsenziya: '+s.image.license;parts.push(credit)}
  if(parts.length)slide.addNotes(parts.join('\\n\\n'));
}
function makeSlidesBlob(){
  return XT.lib('https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js').then(function(){
    var C=window.pptxgen||window.pptxgenjs||window.PptxGenJS;if(C&&C.default)C=C.default;
    if(!C)throw Error('PowerPoint kutubxonasi topilmadi');
    var pptx=new C(),SH=pptx.ShapeType||C.ShapeType||{},RECT=SH.rect||'rect',ROUND=SH.roundRect||'roundRect',ELLIPSE=SH.ellipse||'ellipse';
    var SW=13.333,SHI=7.5,NAVY='182B49',INK='223047',PAPER='F7F5EF',ACCENT='168F89',CORAL='D97851',MUTED='667386';
    pptx.layout='LAYOUT_WIDE';pptx.author='InterDars';pptx.subject='Taqdimot';pptx.title=S.slides.title;
    pptx.theme={headFontFace:'Aptos Display',bodyFontFace:'Aptos',lang:'uz-UZ'};
    S.slides.slides.forEach(function(s,i){
      var slide=pptx.addSlide(),layout=s.layout||'concept',bullets=Array.isArray(s.bullets)?s.bullets:[],groups=Array.isArray(s.groups)?s.groups:[],steps=Array.isArray(s.steps)?s.steps:[];
      slide.background={color:PAPER};
      if(layout==='cover'){
        if(!addDeckPhoto(slide,s.image,0,0,SW,SHI))slide.background={color:NAVY};
        else slide.addShape(RECT,{x:0,y:0,w:SW,h:SHI,line:{color:NAVY,transparency:100},fill:{color:NAVY,transparency:35}});
        slide.addText(s.title||S.slides.title,{x:.8,y:2.1,w:11.2,h:1.7,fontFace:'Aptos Display',fontSize:44,bold:true,color:'FFFFFF',margin:0,breakLine:false,fit:'shrink'});
        if(s.lead)slide.addText(s.lead,{x:.84,y:4.15,w:9.4,h:1.05,fontFace:'Aptos',fontSize:23,color:'F1F3F3',margin:0,breakLine:false,fit:'shrink'});
        addDeckNotes(slide,s);return;
      }
      if(layout==='agenda'){
        slide.addText('Reja',{x:.78,y:.62,w:11.7,h:.7,fontFace:'Aptos Display',fontSize:32,bold:true,color:NAVY,margin:0});
        var items=bullets.slice(0,4),gap=items.length>3?1.13:1.28;
        items.forEach(function(item,j){var y=2.0+j*gap;slide.addShape(ELLIPSE,{x:.88,y:y+.18,w:.16,h:.16,line:{color:ACCENT,transparency:100},fill:{color:ACCENT}});slide.addText(item,{x:1.28,y:y,w:10.8,h:.72,fontFace:'Aptos',fontSize:23,bold:true,color:INK,margin:0,fit:'shrink'})});
        addDeckNotes(slide,s);return;
      }
      slide.addText(s.title||'',{x:.76,y:.56,w:11.85,h:.68,fontFace:'Aptos Display',fontSize:30,bold:true,color:NAVY,margin:0,fit:'shrink'});
      if(layout==='comparison'&&groups.length>=2){
        if(s.lead)slide.addText(s.lead,{x:.8,y:1.42,w:11.8,h:.8,fontFace:'Aptos',fontSize:20,bold:true,color:INK,margin:0,fit:'shrink'});
        groups.slice(0,2).forEach(function(g,j){var x=j===0?.85:6.83;slide.addShape(ROUND,{x:x,y:2.55,w:5.55,h:3.55,rectRadius:.12,line:{color:'E4E0D8',width:1},fill:{color:j===0?'E8F2EF':'F5EBDD'}});slide.addText(g.title,{x:x+.28,y:2.84,w:4.95,h:.55,fontFace:'Aptos Display',fontSize:22,bold:true,color:j===0?ACCENT:CORAL,margin:0,fit:'shrink'});slide.addText(g.bullets.join('\\n'),{x:x+.32,y:3.62,w:4.85,h:2.08,fontFace:'Aptos',fontSize:18,color:INK,bullet:{indent:15},hanging:4,paraSpaceAfterPt:12,margin:.03,fit:'shrink'})});
        addDeckNotes(slide,s);return;
      }
      if(layout==='steps'&&steps.length>=3){
        if(s.lead)slide.addText(s.lead,{x:.8,y:1.42,w:11.8,h:.8,fontFace:'Aptos',fontSize:20,bold:true,color:INK,margin:0,fit:'shrink'});
        var n=Math.min(4,steps.length),x0=.82,gap=.22,w=(11.72-gap*(n-1))/n;
        steps.slice(0,n).forEach(function(st,j){var x=x0+j*(w+gap);slide.addShape(ROUND,{x:x,y:2.7,w:w,h:3.15,rectRadius:.12,line:{color:'E5E1D8',width:1},fill:{color:j%2?'FFFFFF':'E8F2EF'}});slide.addShape(ELLIPSE,{x:x+.23,y:2.98,w:.28,h:.28,line:{color:ACCENT,transparency:100},fill:{color:ACCENT}});slide.addText(st.title,{x:x+.23,y:3.48,w:w-.45,h:.66,fontFace:'Aptos Display',fontSize:20,bold:true,color:NAVY,margin:0,fit:'shrink'});if(st.text)slide.addText(st.text,{x:x+.23,y:4.3,w:w-.45,h:1.22,fontFace:'Aptos',fontSize:17,color:INK,margin:0,fit:'shrink'})});
        addDeckNotes(slide,s);return;
      }
      if(layout==='takeaway'){
        slide.background={color:NAVY};
        slide.addText(s.title||'Asosiy xulosa',{x:.78,y:.66,w:11.7,h:.65,fontFace:'Aptos Display',fontSize:30,bold:true,color:'FFFFFF',margin:0,fit:'shrink'});
        if(s.lead)slide.addText(s.lead,{x:.9,y:1.85,w:10.8,h:1.65,fontFace:'Aptos Display',fontSize:32,bold:true,color:'D8EFE8',margin:0,fit:'shrink'});
        if(bullets.length)slide.addText(bullets.join('\\n'),{x:1.0,y:4.0,w:10.7,h:1.65,fontFace:'Aptos',fontSize:19,color:'FFFFFF',bullet:{indent:17},hanging:4,paraSpaceAfterPt:12,margin:.04,fit:'shrink'});
        addDeckNotes(slide,s);return;
      }
      var hasImage=!!(s.image&&s.image.data),imageLeft=hasImage&&i%2===0,tx=imageLeft?6.75:.82,tw=hasImage?5.65:11.5;
      if(s.lead)slide.addText(s.lead,{x:tx,y:1.62,w:tw,h:1.12,fontFace:'Aptos Display',fontSize:23,bold:true,color:ACCENT,margin:0,fit:'shrink'});
      if(bullets.length)slide.addText(bullets.join('\\n'),{x:tx+.04,y:s.lead?3.02:1.72,w:tw-.1,h:s.lead?3.2:4.4,fontFace:'Aptos',fontSize:19,color:INK,bullet:{indent:17},hanging:4,paraSpaceAfterPt:15,margin:.03,fit:'shrink'});
      if(hasImage)addDeckPhoto(slide,s.image,imageLeft?.82:7.15,1.55,5.35,5.25);
      addDeckNotes(slide,s);
    });
    return pptx.write({outputType:'blob'});
  });
}function saveSlidesBlob(blob){var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=slideFileName();document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000)}
async function downloadSlides(){var b=$('#ax-slides-download');b.disabled=true;try{saveSlidesBlob(await makeSlidesBlob());status('Taqdimot yuklab olindi')}catch(e){status('PowerPoint yaratishda xatolik: '+(e.message||'kutubxona yuklanmadi'),true)}finally{b.disabled=false}}
async function shareSlides(){var b=$('#ax-slides-share');b.disabled=true;try{var blob=await makeSlidesBlob(),file=new File([blob],slideFileName(),{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'});if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:S.slides.title||'Taqdimot',text:'InterDars’da tayyorlangan taqdimot'});status('Ulashish oynasi ochildi')}else{saveSlidesBlob(blob);status('Bu brauzer faylni bevosita ulashmaydi — taqdimot yuklab olindi. Uni kerakli ilovada ulashing.')}}catch(e){if(e.name==='AbortError')status('Ulashish bekor qilindi');else status('Ulashish oynasi ochilmadi — yuklab olish tugmasidan foydalaning.',true)}finally{b.disabled=false}}

/* ---- muharrir ---- */
function showEditor(on){$('#ax-form').hidden=on;$('#ax-editor').hidden=!on;$('#ax-saved-s').hidden=on||!savedList().length;if(on)editor();else $('#ax-editor').innerHTML='';window.scrollTo(0,0)}
function letter(j){return 'ABCDE'.charAt(j)}
function valid(){var qs=S.cur.questions;for(var i=0;i<qs.length;i++){var w=B.QE.bad(qs[i]);if(w){S.why=w;return i}}return -1}
function usable(c){var m=B.MT[c.m||'quiz'];return c.questions.filter(function(x){return m.txt||x.k!=='text'}).length}
 function allowedMethods(c){return c.questions.some(function(x){return x.k==='text'})?['class']:MS.filter(function(k){return k!=='class'})}
function editor(){
  var box=$('#ax-editor'),c=S.cur;if(!c){box.innerHTML='';return}
  if(c.m==='mystery'&&!Array.isArray(c.xc))c.xc=B.xc.def(c.questions.length);
  var n=c.questions.length,M=B.MT,h='',methods=allowedMethods(c);if(methods.indexOf(c.m)<0)c.m=methods[0];
  h+='<div class="axe-top">'+AI_ORB('sm')+'<div><b>'+T(S.editId?'Testni tahrirlash':'Test tayyor')+'</b><small>'+n+' '+T('savol')+(S.editId?'':' · '+T('Tekshirib, kerak bo’lsa tahrirlang'))+'</small></div></div>';
  h+='<div class="axs"><label><span class="lab">'+T('Test nomi')+'</span><input class="inp" id="ax-title" maxlength="180" value="'+esc(c.topic)+'"></label>';
  h+='<div><span class="lab">'+T(methods.length===1?"Mos metod":"Qaysi metodda sinaymiz?")+'</span><div class="pills" id="ax-m">'+methods.map(function(k){var m=M[k];return '<button class="pill" data-m="'+k+'" aria-pressed="'+(c.m===k)+'">'+m.e+' '+T(m.n)+'</button>'}).join('')+'</div>'+(methods.length===1&&methods[0]==='class'?'<p class="qe-tip">'+T('Savol-javob savollari uchun Interaktiv dars tanlandi.')+'</p>':'')+'</div></div>';
  h+='<div id="ax-qe"></div>';
  if(c.m==='mystery')h+='<div id="xc-ai"></div>';
  h+='<div class="aibar">'+(S.saved&&!S.dirty?'<button class="cta" id="ax-play">▶ '+T('Boshlash')+'</button>':'<button class="cta" id="ax-save"><svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg> '+T('Saqlash')+'</button>')+'</div>';
  box.innerHTML=h;
  B.QE.mount($('#ax-qe'),c.questions,{max:30,noText:!M[c.m||'quiz'].txt,change:markDirty,bad:S.bad,why:S.why});
  if(c.m==='mystery')B.xc.mount($('#xc-ai'),c.xc,markDirty)}
function markDirty(){if(S.cur){var choices=allowedMethods(S.cur);if(choices.indexOf(S.cur.m)<0){S.cur.m=choices[0];S.dirty=true;editor();return}}if(S.saved){S.dirty=true;var bar=$('.aibar .cta');if(bar&&bar.id==='ax-play'){bar.id='ax-save';bar.innerHTML='<svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg> '+T('Saqlash')}}else S.dirty=true}
function save(){
  var c=S.cur,title=$('#ax-title').value.trim();
  if(!title){status('Test nomini kiriting.',true);$('#ax-title').focus();return}
  if(c.questions.length<3){status('Kamida 3 ta savol bo’lsin.',true);return}
  S.why='';
  var bad=valid();if(bad>-1){S.bad=bad;editor();status(S.why,true);var el=$('#ax-editor [data-qe="'+bad+'"]');if(el)el.scrollIntoView({block:'center',behavior:'smooth'});return}
  var m=B.MT[c.m||'quiz'];if(usable(c)<m.min){status(T('Kamida')+' '+m.min+' '+T('ta ushbu metodga mos savol kerak. Savol-javob savollari uchun Interaktiv dars ishlaydi.'),true);return}
  var old=B.getLessons().filter(function(x){return x.id===S.editId})[0];
  var l={id:S.editId||'u'+Date.now(),code:old&&old.code||String(100000+Math.floor(Math.random()*900000)),title:title,sub:old&&old.sub||'AI · '+c.file,cls:old&&old.cls||'Sinf',m:c.m||'quiz',created:old&&old.created||Date.now(),xc:(c.m==='mystery'&&Array.isArray(c.xc))?B.xc.clean(c.xc):undefined,qs:B.QE.clean(c.questions),aiTest:true};
  B.saveLesson(l);S.cur=null;S.editId=null;S.saved=false;S.dirty=false;S.bad=-1;S.files=[];renderFiles();showEditor(false);renderSaved();status('Test saqlandi');
  var row=$('#ax-saved [data-open="'+l.id+'"]');row=row&&row.closest('.axr');if(row){row.classList.add('new');setTimeout(function(){row.scrollIntoView({block:'center',behavior:'smooth'})},60)}
  if(window.confetti)confetti(innerWidth/2,innerHeight*.5,30)}
function savedList(){return B.getLessons().filter(function(x){return x.aiTest})}
function renderSaved(){
  var list=savedList(),box=$('#ax-saved');$('#ax-saved-s').hidden=!list.length||!$('#ax-editor').hidden;
  box.innerHTML=list.map(function(l){return '<div class="axr"><span class="tile" style="background:#EDE6FF">'+AI_ORB('xs')+'</span><div><b>'+esc(l.title)+'</b><small>'+(l.qs||[]).length+' '+T('savol')+' · '+new Date(l.created).toLocaleDateString()+'</small></div><button class="ibtn" data-open="'+esc(l.id)+'" aria-label="'+T('Tahrirlash')+'">✏️</button><button class="ibtn pl" data-play="'+esc(l.id)+'" aria-label="'+T('Boshlash')+'">▶</button><button class="ibtn" data-share="'+esc(l.id)+'" aria-label="'+T('Ulashish')+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/></svg></button><button class="ibtn" data-delsv="'+esc(l.id)+'" aria-label="'+T('O’chirish')+'">🗑</button></div>'}).join('')}
function openSaved(id){var l=B.getLessons().filter(function(x){return x.id===id})[0];if(!l||!l.qs)return;
  S.cur={topic:l.title,file:(l.sub||'').replace(/^AI · /,''),m:MS.indexOf(l.m)>=0?l.m:'quiz',xc:Array.isArray(l.xc)?JSON.parse(JSON.stringify(l.xc)):undefined,questions:B.QE.from(l.qs)};
  S.editId=l.id;S.saved=true;S.dirty=false;S.bad=-1;status('');showEditor(true)}
function leave(){
  if(!$('#ax-editor').hidden){
    if(S.cur&&S.dirty&&!S.saved){B.ask('Saqlanmagan test','Chiqsangiz, tayyorlangan savollar yo’qoladi.','Chiqish',closeEd);return}
    closeEd();return}
  (B.back||B.go)('yaratish')}
function closeEd(){S.cur=null;S.editId=null;showEditor(false);renderSaved()}

/* ---- hodisalar ---- */
function init(){
  $('#ax-mode-test').addEventListener('click',function(){setMode('test')});$('#ax-mode-slides').addEventListener('click',function(){setMode('slides')});
  $('#ax-slide-topic').addEventListener('input',upBtn);$('#ax-slide-attach').addEventListener('click',function(){$('#ax-file').click()});
  var inp=$('#ax-file');
  inp.addEventListener('change',function(){addFiles(this.files);this.value=''});
  var dz=$('#ax-drop');
  ['dragenter','dragover'].forEach(function(ev){dz.addEventListener(ev,function(e){e.preventDefault();dz.classList.add('over')})});
  ['dragleave','drop'].forEach(function(ev){dz.addEventListener(ev,function(e){e.preventDefault();dz.classList.remove('over')})});
  dz.addEventListener('drop',function(e){addFiles(e.dataTransfer&&e.dataTransfer.files)});
  $('#ax-files').addEventListener('click',function(e){var b=e.target.closest('[data-rmf]');if(!b)return;S.files.splice(+b.dataset.rmf,1);status('');renderFiles()});
  $('#ax-types').addEventListener('click',function(e){var kind=e.target.closest('[data-kind]');if(kind){setKind(kind.dataset.kind);return}var count=e.target.closest('[data-count]');if(count){S.count=+count.dataset.count;S.counts={mcq:0,text:0,tf:0};S.counts[S.kind==='cross'?'text':S.kind]=S.count;renderTypes();return}var b=e.target.closest('[data-axt]');if(!b)return;var k=b.dataset.axt,d=+b.dataset.d;if(d>0&&total()>=20)return;if(d<0&&total()<=3)return;S.counts[k]=Math.max(0,S.counts[k]+d);S.mixCounts=Object.assign({},S.counts);renderTypes()});
  $('#ax-lv').addEventListener('click',function(e){var b=e.target.closest('[data-l]');if(!b)return;S.level=b.dataset.l;$$('#ax-lv button').forEach(function(p){p.setAttribute('aria-pressed',p===b)})});
  $('#ax-go').addEventListener('click',generate);
  $('#ax-cancel').addEventListener('click',function(){if(S.ctl)S.ctl.abort()});
  $('#ai-back').addEventListener('click',leave);
  var ed=$('#ax-editor');
  ed.addEventListener('input',function(e){var t=e.target;if(!S.cur)return;if(t.id==='ax-title'){S.cur.topic=t.value;markDirty()}});
  ed.addEventListener('click',function(e){var t=e.target,b;if(!S.cur)return;
    if(b=t.closest('[data-m]')){S.cur.m=b.dataset.m;S.dirty=true;editor();return}
    if(t.closest('#ax-save')){save();return}
    if(t.closest('#ax-play')){B.play(S.editId);return}});
  $('#ax-saved').addEventListener('click',function(e){var b;
    if(b=e.target.closest('[data-open]')){openSaved(b.dataset.open);return}
    if(b=e.target.closest('[data-share]')){B.share(b.dataset.share);return}
    if(b=e.target.closest('[data-delsv]')){var id=b.dataset.delsv;B.ask('Test o’chirilsinmi?','Test butunlay o’chiriladi.','O’chirish',function(){B.deleteLesson(id);renderSaved()})}});
  document.addEventListener('langchange',function(){renderTypes();renderFiles();quota();if(S.cur&&!$('#ax-editor').hidden)editor();renderSaved();upBtn()});
  renderTypes();renderFiles();renderSaved();quota()}
window.aiTestApi={read:function(f){return XT.read(f)},authH:authH,normQ:normQ,MAXC:MAXC};
init();
document.addEventListener('visibilitychange',function(){if(!document.hidden)renderSaved()});
})();

warning: in the working copy of 'ai-test.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'api/generate-slides.js', LF will be replaced by CRLF the next time Git touches it
