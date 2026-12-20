/* InterDars — Sarguzasht (o‘rmon bo‘ylab yurish). Supabase Realtime Broadcast orqali ishlaydi (live.js bilan bir xil kanal).
   Hamma bitta joydan boshlaydi, har bir ishtirokchi o‘z tezligida yuradi. Yo‘lda mahorat topshiriqlari bor: stakan, rang idishlari (suyuqlik saralash), pechenya (shaklni sindirmay yurish), rasm puzli. Topshiriq uddalansa savol ochiladi.
   To‘g‘ri javob +3 yoki +4 qadam; xato bo‘lsa qadam yo‘q va bir necha soniya kutish (shoshib bosishdan foyda yo‘q).
   Tashkilotchi ekranida kim qayerga yetgani jonli ko‘rinadi. Marraga birinchi yetganlar (Top 1/3/5 yoki hamma) podiumga chiqadi.
   Fayl faqat kerak bo‘lganda yuklanadi (app.html dagi yengil yuklagich orqali) — bosh sahifa yuklanishiga ta’sir qilmaydi. */
(function(){
'use strict';
if(window.Adventure&&!window.Adventure._stub)return;
var LSH='idAdHost',LSP='idAdPlayer',MAXP=80,MINP=1,STALE=3*3600*1000,COUNTMS=3800,RESMS=2300;
var REW={c:3,r:4,k:4,z:3,f:2,b:2,t:3,p:4,w:3,y:3,h:4},MINMS={c:3000,r:10000,k:7000,z:7000,f:1500,b:1500,t:2500,p:3000,w:2500,y:3000,h:9500},COOL=[3,5,8];
var GOALS=[15,20,30,40],FINS=[1,3,5,0];
var LV={e:{n:3,sw:6,ms:760,lab:'Sekin'},m:{n:3,sw:9,ms:540,lab:'O‘rta'},h:{n:4,sw:12,ms:420,lab:'Tez'}};
var TY={r:{e:'🧪',n:'Rang idishlari'},k:{e:'🍪',n:'Pechenya'},z:{e:'🧩',n:'Rasm puzli'},y:{e:'🧙',n:'Yolg‘onchi'},h:{e:'📖',n:'Sehrli kitob'},b:{e:'🐺',n:'Bo‘ri ta’qibi'},c:{e:'🥤',n:'Stakan'},t:{e:'⚖️',n:'Haqiqat tarozisi'},p:{e:'🌉',n:'Ko‘prik'},w:{e:'🔤',n:'Harflar'},f:{e:'🍎',n:'Meva terish'}};
var MEDAL=['🥇','🥈','🥉'];
var APOS="'\u2018\u2019\u02BB\u02BC`\u00B4";

/* ===== yordamchilar ===== */
function $(s,r){return (r||document).querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
/* sessionStorage: har bir oyna o‘z o‘yinini eslab qoladi */
function ls(k){try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch(e){return null}}
function lsSet(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function lsDel(k){try{sessionStorage.removeItem(k)}catch(e){}}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function rnd(n){return Math.floor(Math.random()*n)}
function cleanName(s){s=String(s||'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,20);return s||'Ishtirokchi'}
function LQ(){return window.LiveQuiz||{}}
function say(m){if(LQ().say)LQ().say(m)}
function av(a,s,n){return LQ().av?LQ().av(a,s,n,true):'<span class="jq-av" style="--s:'+s+'px;background:#4B6BFF"><span class="jq-av-initial">'+esc(String(n||'?').charAt(0))+'</span></span>'}
function obs(r){if(LQ().observe&&r)LQ().observe(r)}
function pinFmt(p){return p.slice(0,3)+' '+p.slice(3)}
function norm(t){return String(t==null?'':t).trim().toLowerCase()}
function mmss(ms){var s=Math.max(0,Math.round(ms/1000));return (s<600?'0':'')+Math.floor(s/60)+':'+(s%60<10?'0':'')+(s%60)}
function reduced(){try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}

/* ===== sof o‘yin mantiqi (sinash uchun _t orqali ochiq) ===== */
function usable(x){return !!(x&&typeof x.q==='string'&&x.q.trim()&&Array.isArray(x.a)&&x.a.length>=2&&typeof x.c==='number'&&x.c>=0&&x.c<x.a.length&&x.k!=='text'&&x.a.every(function(t){return typeof t==='string'&&t.trim()}))}
function isTF(x){return x.k==='tf'}
/* savol uchun ko‘pi bilan 4 ta variant (to‘g‘risi + xatolari), to‘g‘ri javob indeksi */
function opts4(x){if(isTF(x))return{o:x.a.slice(0,2),c:x.c};
  var good=x.a[x.c],gk=norm(good),wr=[],seen={};
  x.a.forEach(function(t,i){var k=norm(t);if(i!==x.c&&k!==gk&&!seen[k]){seen[k]=1;wr.push(t)}});
  var o=shuffle([good].concat(shuffle(wr).slice(0,3)));return{o:o,c:o.indexOf(good)}}
/* javobni harflarga ajratish: o‘, g‘ kabi belgilar bitta harf; bo‘shliq so‘z oralig‘i */
function toks(s){s=String(s==null?'':s).replace(/\s+/g,' ').trim();
  if(!s||s.length>26||!/^[A-Za-z0-9\u0400-\u04FF '\u2018\u2019\u02BB\u02BC`\u00B4]+$/.test(s))return null;
  var t=[],lay=[],w=0;
  for(var i=0;i<s.length;i++){var ch=s.charAt(i);
    if(ch===' '){if(w){lay.push(w);w=0}continue}
    if(APOS.indexOf(ch)>-1){if(t.length&&w)t[t.length-1]+='\u2018';continue}
    t.push(ch.toUpperCase());w++}
  if(w)lay.push(w);
  if(t.length<3||t.length>11||lay.length>3)return null;return{t:t,lay:lay}}
function pairOK(x){return !isTF(x)&&x.q.length<=100&&String(x.a[x.c]).length<=48}
function wordOK(x){return !isTF(x)&&!!toks(x.a[x.c])}
function stOK(x){if(isTF(x)||x.q.length>110||String(x.a[x.c]).length>70)return false;var g=norm(x.a[x.c]);return x.a.some(function(t,i){return i!==x.c&&norm(t)!==g})}
function feat(src){var p=0,w=0,y=0;src.forEach(function(x){if(pairOK(x))p++;if(wordOK(x))w++;if(stOK(x))y++});return{c:1,r:1,k:1,z:1,t:1,f:1,b:1,p:p>=3?1:0,h:p>=3?1:0,w:w>=1?1:0,y:y>=4?1:0}}
/* yo‘l: har bir qadamda qaysi joy. Stakan kam uchraydi (cheklangan), ketma-ket bir xil joy chiqmaydi, birinchisi tasodifiy.
   mix: 1 = hammasi aralash, 2 = stakansiz, 0 = faqat stakan (eski o‘yinlar uchun) */
function mkCells(goal,mix,ft){var types=[];
  if(mix===0)types=['c'];
  else{if(mix!==2)types.push('c');['r','k','z'].forEach(function(k){if(ft[k])types.push(k)});if(!types.length)types=['c']}
  var capC=Math.max(2,Math.round(goal/4)),nc=0,cells=[],prev='',tries,t;
  for(var i=0;i<goal;i++){tries=0;
    do{t=types[rnd(types.length)];tries++}while(types.length>1&&tries<14&&(t===prev||(t==='c'&&nc>=capC)));
    if(t==='c')nc++;cells.push(t);prev=t}
  return cells}
/* --- rang idishlari: yechiladigan boshlang‘ich holat yaratish --- */
function wsSolve(t,cap){var seen={},cnt=0;
  function key(a){return a.map(function(x){return x.join('')}).sort().join('|')}
  function done(a){return a.every(function(x){return !x.length||(x.length===cap&&x.every(function(c){return c===x[0]}))})}
  function uni(x){return x.every(function(c){return c===x[0]})}
  function go(a,d){if(done(a))return true;if(d>70||++cnt>30000)return false;var k=key(a);if(seen[k])return false;seen[k]=1;
    for(var i=0;i<a.length;i++){if(!a[i].length)continue;var top=a[i][a[i].length-1];if(a[i].length===cap&&uni(a[i]))continue;
      for(var j=0;j<a.length;j++){if(i===j)continue;var b=a[j];if(b.length>=cap)continue;if(b.length&&b[b.length-1]!==top)continue;if(!b.length&&uni(a[i]))continue;
        var n=a.map(function(x){return x.slice()});while(n[i].length&&n[i][n[i].length-1]===top&&n[j].length<cap)n[j].push(n[i].pop());
        if(go(n,d+1))return true}}
    return false}
  return go(t.map(function(x){return x.slice()}),0)}
function wsGen(n){var cap=4,t,tries=0;
  do{var all=[],c,j,i;for(c=0;c<n;c++)for(j=0;j<cap;j++)all.push(c);shuffle(all);t=[];for(i=0;i<n;i++)t.push(all.slice(i*cap,i*cap+cap));t.push([],[]);tries++}
  while(tries<40&&(t.slice(0,n).some(function(x){return x.every(function(v){return v===x[0]})})||!wsSolve(t,cap)));
  return t}
/* --- rasm puzli: bo‘laklar joylashuvi (o‘rin -> bo‘lak). fixed ta bo‘lak o‘z joyida turadi --- */
function mkPerm(n,fixed){var N=n*n,idx=[],i;for(i=0;i<N;i++)idx.push(i);
  var mv=shuffle(idx.slice()).slice(0,N-fixed),vals=mv.slice(),tries=0;
  do{shuffle(vals);tries++}while(tries<30&&vals.some(function(v,k){return v===mv[k]}));
  var p=idx.slice();mv.forEach(function(pos,k){p[pos]=vals[k]});
  if(p.every(function(v,k){return v===k})){var t=p[0];p[0]=p[1];p[1]=t}return p}
/* stakanlarni aralashtirish: juftliklar ro‘yxati va savol turgan stakanning oxirgi o‘rni */
function mkSwaps(n,cnt,s){var sw=[],pos=s,i,a,b;
  for(i=0;i<cnt;i++){a=(i%2===0&&Math.random()<.7)?pos:rnd(n);b=rnd(n-1);if(b>=a)b++;sw.push([a,b]);if(pos===a)pos=b;else if(pos===b)pos=a}
  if(pos===s&&Math.random()<.75){a=pos;b=rnd(n-1);if(b>=a)b++;sw.push([a,b]);pos=b}
  return{sw:sw,f:pos}}
function trackPos(s,sw){var pos=s;sw.forEach(function(x){if(pos===x[0])pos=x[1];else if(pos===x[1])pos=x[0]});return pos}
function standings(Hh){var a=Object.keys(Hh.pl).map(function(k){return Hh.pl[k]});
  a.sort(function(x,y){var fx=x.fin||1e9,fy=y.fin||1e9;if(fx!==fy)return fx-fy;if(y.step!==x.step)return y.step-x.step;if((x.tm||0)!==(y.tm||0))return(x.tm||0)-(y.tm||0);return x.i-y.i});return a}
function presentCount(Hh){var c=0;for(var k in Hh.pl)if(!Hh.pl[k].gone)c++;return c}
function needN(Hh){var tot=presentCount(Hh),f=Hh.set.fin;return f===0?tot:Math.min(f,tot)}
function finCount(Hh){var c=0;for(var k in Hh.pl)if(Hh.pl[k].fin)c++;return c}
function myRank(sp,step){var r=1;for(var i=0;i<sp.length;i++)if(sp[i]>step)r++;return r}

/* ===== tarmoq ===== */
var NET={ch:null,ok:false};
function netOpen(pin,onMsg,onSt){netClose();var sb=window.sb;if(!sb||!sb.channel)return false;
  var ch=sb.channel('idlive-'+pin,{config:{broadcast:{self:false,ack:false}}});
  ch.on('broadcast',{event:'m'},function(e){try{if(NET.ch===ch)onMsg(e.payload||{})}catch(err){console.warn('adventure',err)}});
  ch.subscribe(function(s){if(NET.ch!==ch)return;NET.ok=s==='SUBSCRIBED';onSt(s)});NET.ch=ch;return true}
function netClose(d){var ch=NET.ch;NET.ch=null;NET.ok=false;if(!ch)return;setTimeout(function(){try{window.sb.removeChannel(ch)}catch(e){}},d||0)}
function send(p){var ch=NET.ch;if(!ch)return;if(ch.state?ch.state!=='joined':!NET.ok)return;try{var r=ch.send({type:'broadcast',event:'m',payload:p});if(r&&r.catch)r.catch(function(){})}catch(e){}}

/* ===== overlay + qo‘riqlash ===== */
var R=null,M=null,H=null,P=null,HT=0,ET=0,guard=false,TMR=[],TK={},MAPL=null;
function after(ms,fn){var t=setTimeout(fn,ms);TMR.push(t);return t}
function clearTMR(){TMR.forEach(clearTimeout);TMR=[]}
function mount(){if(R)return;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  R=document.createElement('div');R.className='adx';R.hidden=true;R.setAttribute('role','dialog');R.setAttribute('aria-label','Sarguzasht');
  R.innerHTML='<div class="adfx" aria-hidden="true"><i class="adfog"></i><i class="adtr1"></i><i class="adtr2"></i><span class="adff"></span></div><div class="adm" id="adm"></div><div class="admod" id="admod" hidden></div><div class="adconn" id="adconn" hidden>⚠️ Aloqa uzildi — qayta ulanmoqda…</div>';
  var ff=$('.adff',R),h='';for(var i=0;i<14;i++)h+='<u style="left:'+(4+rnd(92))+'%;top:'+(8+rnd(80))+'%;animation-delay:-'+(rnd(90)/10)+'s;animation-duration:'+(6+rnd(7))+'s"></u>';ff.innerHTML=h;
  var t1=$('.adtr1',R),t2=$('.adtr2',R);t1.style.backgroundImage=treeBg('#0A3B22',420,250,[[40,.8],[130,1.25],[225,.9],[320,1.1],[395,.7]]);t2.style.backgroundImage=treeBg('#05180E',560,300,[[60,1.3],[190,.95],[310,1.5],[440,1.05],[520,.8]]);
  document.body.appendChild(R);M=$('#adm');R.addEventListener('click',onClick);window.addEventListener('resize',sizeMap)}
function openOv(){mount();R.hidden=false;document.body.style.overflow='hidden';guardOn()}
function closeOv(){if(R){R.hidden=true;R.classList.remove('cupmode')}document.body.style.overflow='';guardOff()}
function view(h,cls){M.className='adm '+(cls||'');M.innerHTML=h;obs(M)}
function modal(h,k){var m=$('#admod');m.dataset.k=k||'';m.innerHTML='<div class="admb">'+h+'</div>';m.hidden=false}
function modalClose(){var m=$('#admod');if(m){m.hidden=true;m.innerHTML='';m.dataset.k=''}}
function conn(bad){var c=$('#adconn');if(c)c.hidden=!bad}
function guardOn(){if(guard)return;guard=true;try{if(!(history.state&&history.state.ad))history.pushState({ad:1},'',location.href)}catch(e){}
  window.addEventListener('popstate',onPop);window.addEventListener('beforeunload',onUnload)}
function guardOff(){if(!guard)return;guard=false;window.removeEventListener('popstate',onPop);window.removeEventListener('beforeunload',onUnload);try{if(history.state&&history.state.ad)history.back()}catch(e){}}
function onPop(){if(!guard)return;try{history.pushState({ad:1},'',location.href)}catch(e){}askExit()}
function onUnload(e){if(!guard)return;e.preventDefault();e.returnValue='';return ''}
function askExit(){if(!(H||P))return;if((H&&H.ph==='fin')||(P&&P.S&&P.S.ph==='fin')){leave();return}if($('#admod').dataset.k==='exit')return;
  modal('<div class="em">⚠️</div><h3>'+(H?'Sarguzashtni tugatasizmi?':'O‘yindan chiqasizmi?')+'</h3><p>'+(H?'O‘yin barcha ishtirokchilar uchun to‘xtaydi.':'Siz yo‘ldan chiqib ketasiz.')+'</p><div class="adbtns"><button class="adb ghost" data-act="mclose">Qolish</button><button class="adb bad" data-act="exitok">'+(H?'Tugatish':'Chiqish')+'</button></div>','exit')}
function leave(msg){clearTMR();pClear();TK={};if(H){send({t:'end'});clearInterval(HT);clearInterval(ET);H=null;lsDel(LSH)}
  if(P){send({t:'bye',p:P.pid});clearInterval(P.hl);clearInterval(P.wt);P=null;lsDel(LSP)}
  netClose(350);modalClose();closeOv();if(msg)say(msg)}
function topbar(extra,right){return '<div class="adt"><button class="adib" data-act="exit" aria-label="Chiqish">✕</button><span class="adpill">🌲 SARGUZASHT</span>'+(extra||'')+'<span class="sp"></span>'+(right||'')+'</div>'}
function joinUrl(){return location.origin+'/home#j='+H.pin}
function qr(text){var b=$('#adqr');if(!b)return;
  function go(){try{var q=window.qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),d='';for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';b.innerHTML='<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges"><path d="'+d+'" fill="#12351F"/></svg>'}catch(e){b.textContent=text}}
  if(window.qrcode)go();else b.textContent=text}

/* ===== TASHKILOTCHI ===== */
function host(l){
  if(!l||!l.qs){say('Savollar topilmadi');return false}
  if(!window.sb||!window.sb.channel){say('Jonli rejim uchun internet kerak');return false}
  if(P&&!P.got){clearInterval(P.hl);P=null;netClose();lsDel(LSP);closeOv()}  /* eski, hech qachon ulanmagan o‘yinchi sessiyasi yangi xonaga halaqit bermasin */
  if(H||P){openOv();return true}
  if(LQ().active&&LQ().active()){LQ().open&&LQ().open();return true}
  var other=['League','TeamRace','CwRoom','WsRoom'];for(var i=0;i<other.length;i++){var o=window[other[i]];if(o&&o.active&&o.active()){o.open&&o.open();return true}}
  var src=l.qs.filter(usable).map(function(x){return{q:x.q,a:x.a.slice(),c:x.c,k:isTF(x)?'tf':'mcq'}});
  if(src.length<3){say('Kamida 3 ta test savoli kerak');return false}
  H={v:1,pin:String(100000+Math.floor(Math.random()*900000)),lid:l.id,title:l.title,src:src,set:{goal:20,fin:3,lv:'m',mix:1},ph:'lobby',pl:{},n:0,cells:[],order:[],ev:null,t0:0,ts:Date.now()};
  hBoot();return true}
function hBoot(){openOv();
  netOpen(H.pin,hMsg,function(s){var bad=s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED';conn(bad);if(s==='SUBSCRIBED')bcast(true)});
  persist(1);
  if(H.ph==='count')after(1500,hGo);
  hRender();
  clearInterval(HT);var hb=0;HT=setInterval(function(){if(H&&++hb%12===0)send({t:'h',ph:H.ph})},500)}
var persT=0;function persist(now){if(!H)return;clearTimeout(persT);if(now){H.ts=Date.now();lsSet(LSH,H)}else persT=setTimeout(function(){if(H){H.ts=Date.now();lsSet(LSH,H)}},400)}
function byI(i){for(var k in H.pl)if(H.pl[k].i===i)return H.pl[k];return null}
function ros(){return Object.keys(H.pl).map(function(k){return H.pl[k]}).sort(function(a,b){return a.i-b.i}).map(function(p){return[p.i,p.n,p.a,p.step,p.fin,p.gone?1:0]})}
function snap(){var o={ph:H.ph,ttl:H.title,g:H.set.goal,fs:H.set.fin,nd:needN(H),cl:(H.cells||[]).join('')};
  if(H.ph!=='play')o.ros=ros();
  if(H.ph==='play'||H.ph==='fin'){o.sp=[];for(var k in H.pl)if(!H.pl[k].gone)o.sp.push(H.pl[k].step);
    o.fl=H.order.map(function(i,x){var p=byI(i);return[i,x+1,p?p.ft||0:0]})}
  if(H.ph==='fin'){o.rk=standings(H).map(function(p){return[p.i,p.fin||0,p.step,p.ft||0,p.gone?1:0,p.cor||0,p.tot||0]})}
  return o}
var bT=0;function bcast(now){if(!H)return;if(now){clearTimeout(bT);bT=0;send(Object.assign({t:'s'},snap()));return}
  if(bT)return;bT=setTimeout(function(){bT=0;if(H)send(Object.assign({t:'s'},snap()))},H.ph==='play'?1600:90)}
function rosDirty(){bcast();if(H&&H.ph==='lobby')hLobbyUpdate();persist()}

/* --- har bir ishtirokchi uchun joy (uchrashuv) tuzish --- */
function take(p,pred){var src=H.src;
  for(var pass=0;pass<2;pass++){
    for(var k=0;k<p.qq.length;k++){var i=p.qq[k];if(!pred||pred(src[i])){p.qq.splice(k,1);return i}}
    p.qq=shuffle(src.map(function(_,i){return i}))}
  return rnd(src.length)}
function mkEnc(p,delay){var code=H.cells[p.step]||'c',k=++p.ek,pub={k:k,ty:code},sec={k:k,ty:code,t0:Date.now()+(delay||0)},lv=LV[H.set.lv]||LV.m,src=H.src,x,i,o;
  if(code==='c'){x=src[take(p)];o=opts4(x);var s=rnd(lv.n),sq=mkSwaps(lv.n,lv.sw,s);
    pub.n=lv.n;pub.s=s;pub.sw=sq.sw;pub.ms=lv.ms;pub.q=x.q;pub.o=o.o;pub.lim=18;sec.f=sq.f;sec.c=o.c}
  else if(code==='f'){x=src[take(p)];o=opts4(x);pub.q=x.q;pub.o=o.o;pub.lim=20;sec.c=o.c}
  else if(code==='t'){var st=[],tr=[],n;for(n=0;n<4;n++){x=src[take(p)];
      if(isTF(x)){st.push([x.q,'']);tr.push(x.c===0?1:0)}
      else{var good=x.a[x.c],wr=x.a.filter(function(t,j){return j!==x.c&&norm(t)!==norm(good)}),truth=Math.random()<.5;
        if(!truth&&!wr.length)truth=true;st.push([x.q,truth?good:wr[rnd(wr.length)]]);tr.push(truth?1:0)}}
    pub.st=st;pub.lim=32;sec.tr=tr}
  else if(code==='p'){var ids=[];for(n=0;n<3;n++){var tries=0;do{i=take(p,pairOK);tries++}while(ids.indexOf(i)>-1&&tries<6);ids.push(i)}
    var pa=ids.map(function(j){return src[j].a[src[j].c]}),ord=shuffle([0,1,2]);
    pub.ql=ids.map(function(j){return src[j].q});pub.al=ord.map(function(j){return pa[j]});pub.lim=42;sec.pa=pa;sec.al=pub.al.slice()}
  else if(code==='r'){x=src[take(p)];o=opts4(x);var dfr=({e:0,m:1,h:2})[H.set.lv]||0;pub.tb=wsGen(3+dfr);pub.cap=4;pub.ml=100;pub.q=x.q;pub.o=o.o;pub.lim=18;sec.c=o.c}
  else if(code==='k'){x=src[take(p)];o=opts4(x);var dfk=({e:0,m:1,h:2})[H.set.lv]||0,pk=[[0,1],[1,2,3],[2,3]][dfk];pub.sh=pk[rnd(pk.length)];pub.df=dfk;pub.ml=60;pub.q=x.q;pub.o=o.o;pub.lim=18;sec.c=o.c}
  else if(code==='z'){x=src[take(p)];o=opts4(x);var dfz=({e:0,m:1,h:2})[H.set.lv]||0,gz=[3,3,4][dfz];pub.n=gz;pub.sc=rnd(SCN.length);pub.pm=mkPerm(gz,dfz===0?4:0);pub.ml=90;pub.q=x.q;pub.o=o.o;pub.lim=18;sec.c=o.c}
  else if(code==='b'){x=src[take(p)];o=opts4(x);pub.q=x.q;pub.o=o.o;pub.lim=14;sec.c=o.c}
  else if(code==='y'){var yd=[],yt,yi;for(n=0;n<4;n++){yt=0;do{yi=take(p,stOK);yt++}while(yd.indexOf(yi)>-1&&yt<8);yd.push(yi)}
    var fl=rnd(4);pub.st=yd.map(function(j,ix){var xx=src[j],gd=xx.a[xx.c];if(ix!==fl)return[xx.q,gd];var gk=norm(gd),wr=xx.a.filter(function(t,z){return z!==xx.c&&norm(t)!==gk});return[xx.q,wr.length?wr[rnd(wr.length)]:gd]});
    pub.lim=45;sec.fl=fl}
  else if(code==='h'){var hd=[];for(n=0;n<3;n++){var ht=0;do{i=take(p,pairOK);ht++}while(hd.indexOf(i)>-1&&ht<6);hd.push(i)}
    var ha=hd.map(function(j){return src[j].a[src[j].c]}),hord=shuffle([0,1,2]);
    pub.mem=hd.map(function(j,z){return[src[j].q,ha[z]]});pub.ql=hd.map(function(j){return src[j].q});pub.al=hord.map(function(j){return ha[j]});pub.lim=40;sec.pa=ha;sec.al=pub.al.slice()}
  else{i=take(p,wordOK);x=src[i];var tk=toks(x.a[x.c]),tl=shuffle(tk.t.slice()),g=0;
    while(g++<6&&tl.join('')===tk.t.join(''))shuffle(tl);
    pub.q=x.q;pub.lay=tk.lay;pub.tl=tl;pub.lim=36;sec.tl=tl;sec.ans=tk.t}
  p.enc=sec;p.pub=pub;return pub}
function hMsg(m){if(!H||!m)return;
  if(m.t==='hi'){var id=String(m.p||'');if(id.length<6||id.length>20)return;var p=H.pl[id],nm=cleanName(m.n),a=m.a==null?-1:+m.a;
    if(!p){if(H.ph!=='lobby'){send({t:'deny',to:id,why:'late'});return}
      if(Object.keys(H.pl).length>=MAXP){send({t:'deny',to:id,why:'full'});return}
      p=H.pl[id]={id:id,i:++H.n,n:nm,a:a,step:0,fin:0,ek:0,qq:[],cor:0,tot:0,tm:0};rosDirty()}
    else{if(p.n!==nm||p.a!==a){p.n=nm;p.a=a;rosDirty()}if(p.gone){p.gone=false;rosDirty();if(H.ph==='play')hMapUpdate()}}
    if(m.ad){send(Object.assign({t:'s',to:id,you:p.i,my:p.step},snap()));if(H.ph==='play'&&!p.fin&&p.pub)send(Object.assign({t:'e',to:id},p.pub))}
    else send({t:'ad',to:id});
    persist()}
  else if(m.t==='ans')hAns(m);
  else if(m.t==='bye'){var q=H.pl[m.p];if(q){if(H.ph==='lobby')delete H.pl[m.p];else q.gone=true;rosDirty();if(H.ph==='play'){hMapUpdate();chkEnd()}}}}
function hStart(){if(!H||H.ph!=='lobby')return;
  Object.keys(H.pl).forEach(function(k){if(H.pl[k].gone)delete H.pl[k]});
  var n=Object.keys(H.pl).length;if(n<MINP){say('Kamida '+MINP+' ishtirokchi kerak');return}
  H.cells=mkCells(H.set.goal,H.set.mix,feat(H.src));H.order=[];H.ph='count';H.t0=Date.now();persist(1);bcast(true);hRender();after(COUNTMS,hGo)}
function hGo(){if(!H||H.ph!=='count')return;H.ph='play';H.t0=Date.now();H.order=[];
  Object.keys(H.pl).forEach(function(id,k){var p=H.pl[id];p.step=0;p.ek=0;p.fin=0;p.qq=[];p.cor=0;p.tot=0;p.tm=0;p.bad=0;if(p.gone)return;
    var pub=mkEnc(p);after(k*35,function(){if(H&&H.ph==='play'&&!p.fin)send(Object.assign({t:'e',to:id},pub))})});
  persist(1);bcast(true);hRender()}
function hAns(m){if(!H||H.ph!=='play')return;var p=H.pl[m.p];if(!p||p.fin)return;
  if(p.last&&p.last.k===m.k){send(Object.assign({t:'res',to:p.id},p.last.r));return}
  var e=p.enc;if(!e||e.k!==m.k)return;
  var ok=false,ex={},late=Date.now()-e.t0>240000;
  if(e.ty==='c'){var found=+m.s===e.f;ex.fd=found?1:0;ex.f=e.f;ok=found&&+m.o===e.c;if(found)ex.c=e.c}
  else if(e.ty==='f'||e.ty==='b'){ok=+m.o===e.c;ex.c=e.c}
  else if(e.ty==='r'||e.ty==='k'||e.ty==='z'){var sv=+m.s===1;ex.sv=sv?1:0;ok=sv&&+m.o===e.c;ex.c=e.c}
  else if(e.ty==='y'){ok=+m.o===e.fl;ex.fl=e.fl}
  else if(e.ty==='t'){var a=Array.isArray(m.a)?m.a:[],sc=0;e.tr.forEach(function(v,i){if(+a[i]===v)sc++});ok=sc>=3;ex.tr=e.tr;ex.sc=sc}
  else if(e.ty==='p'||e.ty==='h'){var mp=Array.isArray(m.m)?m.m:[],sc2=0;e.pa.forEach(function(t,i){var j=+mp[i];if(j>=0&&j<e.al.length&&norm(e.al[j])===norm(t))sc2++});ok=sc2===e.pa.length;ex.pa=e.pa;ex.sc=sc2}
  else{var w=Array.isArray(m.w)?m.w:[],used={},good=w.length===e.ans.length;
    if(good)for(var i=0;i<w.length;i++){var ix=+w[i];if(!(ix>=0&&ix<e.tl.length)||used[ix]){good=false;break}used[ix]=1}
    ok=good&&w.every(function(ix,i){return e.tl[+ix]===e.ans[i]});ex.aw=e.ans.slice()}
  if(ok&&MINMS[e.ty]&&Date.now()-e.t0<MINMS[e.ty]){ok=false;ex.fast=1}  /* o‘qimasdan bosib tashlash — hisobga olinmaydi */
  if(late)ok=false;
  var bn=ok&&e.ty==='b'&&Date.now()-e.t0<=7000;if(bn)ex.bn=1;
  var d=ok?(REW[e.ty]||3)+(bn?1:0):0;p.tot++;if(ok){p.cor++;p.bad=0}else p.bad=(p.bad||0)+1;
  var cd=ok?0:COOL[Math.min(p.bad,COOL.length)-1];
  p.step=Math.min(H.set.goal,p.step+d);p.tm=Date.now();
  var r={k:m.k,ty:e.ty,ok:ok?1:0,d:d,p:p.step,cd:cd};Object.keys(ex).forEach(function(z){r[z]=ex[z]});
  if(p.step>=H.set.goal){p.fin=H.order.length+1;H.order.push(p.i);p.ft=Date.now()-H.t0;p.enc=null;p.pub=null;r.fn=p.fin}
  else r.ne=mkEnc(p,RESMS+cd*1000);
  p.last={k:m.k,r:r};send(Object.assign({t:'res',to:p.id},r));
  var en=(H.ev?H.ev.n:0)+1;H.ev={n:en,i:p.i,k:ok?'ok':'bad',d:d,ty:e.ty,f:p.fin?1:0};
  persist();hMapUpdate();if(p.fin)bcast();chkEnd()}
function chkEnd(){if(!H||H.ph!=='play')return;var nd=needN(H);if(nd>0&&finCount(H)>=nd)hFinish()}
function hFinish(){if(!H||H.ph!=='play')return;H.ph='fin';H.dur=Date.now()-H.t0;clearInterval(ET);persist(1);bcast(true);after(900,function(){bcast(true)});after(2600,function(){bcast(true)});hRender()}

/* --- tashkilotchi ko‘rinishlari --- */
function hRender(){if(!H)return;if(H.ph==='lobby')hLobby();else if(H.ph==='count')hCount();else if(H.ph==='play')hPlayBuild();else if(H.ph==='fin')hFinV()}
function finLabel(f){return f===1?'Top 1':f===3?'Top 3':f===5?'Top 5':'Hamma yetguncha'}
function seg(k,vals){var s=H.set;return '<div class="seg">'+vals.map(function(v){return '<button class="'+(String(s[k])===String(v[0])?'on':'')+'" data-act="cfg" data-k="'+k+'" data-v="'+v[0]+'">'+v[1]+'</button>'}).join('')+'</div>'}
function hLobby(){
  view(topbar('<b class="adchip">Kutish xonasi</b>')+'<div class="adc lobby"><div class="adjoin"><div class="adpin"><small>Qo‘shilish ID</small><b>'+pinFmt(H.pin)+'</b><button class="adb ghost sm" data-act="share">🔗 Havola</button></div><div id="adqr" class="adqr"></div></div>'+
    '<h2 class="adh">'+esc(H.title)+'</h2>'+
    '<div class="adrules"><span>🧩 Yo‘lda mahorat topshiriqlari: stakan, rang idishlari, pechenya, puzl — so‘ng savol. To‘g‘ri javob <b>+3 yoki +4 qadam</b></span><span>⚠️ Xato qilsangiz <b>qadam yo‘q</b> va bir necha soniya kutasiz — shoshilmang</span><span>🏁 Hamma bitta joydan boshlaydi, kim oldin yetadi — g‘olib</span></div>'+
    '<div class="adset"><label>Yo‘l uzunligi</label>'+seg('goal',GOALS.map(function(g){return[g,g+' qadam']}))+
    '<label>O‘yin qachon tugaydi</label>'+seg('fin',FINS.map(function(f){return[f,finLabel(f)]}))+
    '<label>Stakan tezligi</label>'+seg('lv',[['e','Sekin'],['m','O‘rta'],['h','Tez']])+
    '<label>Yo‘ldagi joylar</label>'+seg('mix',[[1,'Hammasi aralash'],[2,'Stakansiz']])+'</div>'+
    '<div class="adcnt"><b id="adcnt">0</b> ishtirokchi</div><div class="adgrid" id="adgrid"></div><div class="adfoot"><button class="adb go" data-act="start" id="adstart" disabled>🌲 Sarguzashtni boshlash</button></div></div>');
  hLobbyUpdate();qr(joinUrl())}
function hLobbyUpdate(){var g=$('#adgrid');if(!g||!H)return;var l=ros().filter(function(r){return!r[5]});$('#adcnt').textContent=l.length;
  g.innerHTML=l.map(function(r){return '<div class="adpt">'+av(r[2],52,r[1])+'<b>'+esc(r[1])+'</b></div>'}).join('')||'<p class="admut">Ishtirokchilar telefondan ID yoki QR orqali qo‘shiladi…</p>';obs(g);
  var b=$('#adstart');if(b)b.disabled=l.length<MINP}
function hCount(){
  view(topbar('<b class="adchip">Boshlanmoqda</b>')+'<div class="adc"><div class="adcount"><div class="adnum" id="adnum">3</div><h2 class="adh big">Tayyor bo‘ling!</h2><p class="admut c">Hamma o‘rmon eshigida turibdi. Birinchi topshiriq sizni kutmoqda…</p></div></div>');
  ['3','2','1','Marsh!'].forEach(function(t,k){after(k*(COUNTMS-600)/3,function(){var n=$('#adnum');if(n){n.textContent=t;n.classList.remove('pulse');void n.offsetWidth;n.classList.add('pulse');n.classList.toggle('go',k===3)}})})}

/* --- xarita --- */
var NC={r:'#E0568A',k:'#B8793A',z:'#3FA7A0',y:'#2FA99B',h:'#C45AA8',b:'#6B7A8F',c:'#C98B4A',t:'#8E6BD6',p:'#3E9BD9',w:'#E0A030',f:'#D9534F'};
function layout(goal){var n=goal+1,rows=goal>30?4:3,cols=Math.ceil(n/rows),W=1000,rh=168,top=64,Hh=top*2+rh*(rows-1)-8,Pt=[];
  for(var i=0;i<n;i++){var r=Math.floor(i/cols),c=i%cols;if(r%2===1)c=cols-1-c;
    var x=cols===1?W/2:70+c*(W-140)/(cols-1),y=top+r*rh+Math.sin(i*1.35)*26;Pt.push({x:Math.round(x),y:Math.round(y)})}
  return{W:W,H:Hh,P:Pt,cols:cols,rows:rows}}
function pathD(Pt){var d='M'+Pt[0].x+' '+Pt[0].y;
  for(var i=0;i<Pt.length-1;i++){var p0=Pt[i-1]||Pt[i],p1=Pt[i],p2=Pt[i+1],p3=Pt[i+2]||p2;
    d+='C'+(p1.x+(p2.x-p0.x)/6).toFixed(1)+' '+(p1.y+(p2.y-p0.y)/6).toFixed(1)+','+(p2.x-(p3.x-p1.x)/6).toFixed(1)+' '+(p2.y-(p3.y-p1.y)/6).toFixed(1)+','+p2.x+' '+p2.y}
  return d}
function decor(L){var out='',seed=7,E=['🌲','🌳','🌲','🍄','🌿','🌲'];function rr(){seed=(seed*9301+49297)%233280;return seed/233280}
  for(var t=0,k=0;t<160&&k<34;t++){var x=30+rr()*(L.W-60),y=24+rr()*(L.H-48),ok=true;
    for(var j=0;j<L.P.length;j++){var dx=L.P[j].x-x,dy=L.P[j].y-y;if(dx*dx+dy*dy<5600){ok=false;break}}
    if(ok){k++;out+='<text x="'+x.toFixed(0)+'" y="'+y.toFixed(0)+'" font-size="'+(30+Math.round(rr()*18))+'" text-anchor="middle" dominant-baseline="central" opacity=".92">'+E[Math.floor(rr()*E.length)]+'</text>'}}
  return out}
function mapSVG(L,cells){var g=H.set.goal,h='<svg class="admsvg" viewBox="0 0 '+L.W+' '+L.H+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+decor(L),d=pathD(L.P);
  h+='<path d="'+d+'" fill="none" stroke="#3B2512" stroke-opacity=".55" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="#B98A52" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="#E2BE85" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>';
  L.P.forEach(function(p,i){var t=cells[i],e,r,col;
    if(i===0){e='⛺';r=30;col='#2E7D4F'}else if(i===g){e='🏆';r=36;col='#F2B01E'}else{e=TY[t].e;r=22;col=NC[t]}
    h+='<g><circle cx="'+p.x+'" cy="'+p.y+'" r="'+r+'" fill="'+col+'" stroke="#fff" stroke-opacity=".85" stroke-width="3"/>'+(i===g?'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+(r+9)+'" fill="none" stroke="#FFD66B" stroke-width="3" opacity=".7" class="adpulse"/>':'')+'<text x="'+p.x+'" y="'+(p.y+1)+'" font-size="'+(i===0||i===g?30:22)+'" text-anchor="middle" dominant-baseline="central">'+e+'</text></g>'});
  return h+'</svg>'}
function legendKeys(){var s={},a=[];(H&&H.cells||[]).forEach(function(t,i){if(i>0&&!s[t]&&TY[t]){s[t]=1;a.push(t)}});return a}
function hPlayBuild(){var L=layout(H.set.goal);MAPL=L;TK={};
  var legend=legendKeys().map(function(k){return '<span><i style="background:'+NC[k]+'">'+TY[k].e+'</i>'+TY[k].n+'</span>'}).join('');
  view(topbar('<b class="adchip">'+H.set.goal+' qadam</b><b class="adchip">🏁 '+finLabel(H.set.fin)+'</b>','<b class="adchip" id="adel">⏱ '+mmss(Date.now()-H.t0)+'</b><button class="adb ghost sm" data-act="endearly">⏹ Oldindan tugatish</button>')+
    '<div class="adc play"><div class="adlay"><div class="admapw"><div class="admap" id="admap"><div class="admapi">'+mapSVG(L,H.cells)+'<div id="adtoks" class="adn"></div></div></div><div class="adtick" id="adtick"></div><div class="adleg">'+legend+'</div></div>'+
    '<aside class="adside"><section class="adcard"><h3>🏁 Marraga yetganlar</h3><ol id="adfin" class="adlist"></ol></section><section class="adcard"><h3>🧭 Yo‘lda</h3><ol id="adrun" class="adlist run"></ol></section></aside></div></div>','play');
  var mp=$('#admap');mp.style.paddingBottom=(L.H/L.W*100)+'%';
  clearInterval(ET);ET=setInterval(function(){var e=$('#adel');if(e&&H&&H.ph==='play')e.textContent='⏱ '+mmss(Date.now()-H.t0)},1000);
  lastEv=H.ev?H.ev.n:0;sizeMap();hMapUpdate(true)}
function sizeMap(){var mp=$('#admap');if(!mp||!MAPL)return;var u=mp.clientWidth/MAPL.W||1,tk=Math.max(26,Math.min(58,Math.round(u*48)));mp.style.setProperty('--u',u+'px');mp.style.setProperty('--tk',tk+'px');
  var tc=$('#adtoks');if(tc)tc.classList.toggle('adn',presentCount(H||{pl:{}})<=14)}
var lastEv=0,sideT=0;
function hMapUpdate(force){if(!H||H.ph!=='play'||!MAPL||!$('#adtoks'))return;
  var by={},box=$('#adtoks'),few=presentCount(H)<=14;box.classList.toggle('adn',few);
  Object.keys(H.pl).forEach(function(k){var p=H.pl[k],el=TK[p.i];
    if(!el){el=TK[p.i]=document.createElement('span');el.className='adtk';el.innerHTML='<span class="adtkb">'+av(p.a,48,p.n)+'<i class="adtn">'+esc(p.n)+'</i></span>';box.appendChild(el);obs(el);el._s=-1}
    if(p.gone&&!p.fin){el.style.display='none';return}el.style.display='';(by[p.step]=by[p.step]||[]).push(p)});
  var seen={};
  Object.keys(by).forEach(function(s){var g=by[s].sort(function(a,b){return(a.fin||999)-(b.fin||999)||a.i-b.i}),pt=MAPL.P[+s]||MAPL.P[MAPL.P.length-1],m=Math.min(g.length,4);seen[s]=1;
    g.forEach(function(p,ix){var el=TK[p.i],vis=ix<4;el.style.left=(pt.x/MAPL.W*100)+'%';el.style.top=(pt.y/MAPL.H*100)+'%';
      el.style.setProperty('--ox',vis?(ix-(m-1)/2)*.62:0);el.style.zIndex=10+(4-ix);el.classList.toggle('off',!vis);el.classList.toggle('fin',!!p.fin);
      if(el._s!==+s){if(el._s>=0){var b=el.firstChild;b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop')}el._s=+s}});
    var bd=$('#adbd'+s);if(g.length>4){if(!bd){bd=document.createElement('b');bd.id='adbd'+s;bd.className='adbd';box.appendChild(bd)}bd.textContent='+'+(g.length-4);bd.style.left=(pt.x/MAPL.W*100)+'%';bd.style.top=(pt.y/MAPL.H*100)+'%'}else if(bd)bd.remove()});
  $$bd(box,seen);
  var ev=H.ev;if(ev&&ev.n!==lastEv){lastEv=ev.n;var p=byI(ev.i),tk=$('#adtick');
    if(p&&tk){tk.className='adtick '+ev.k;tk.innerHTML=(ev.f?'🏁 <b>'+esc(p.n)+'</b> marraga yetdi!':TY[ev.ty].e+' <b>'+esc(p.n)+'</b> '+(ev.k==='ok'?'<em>+'+ev.d+' qadam</em> ✨':'<em>+'+ev.d+' qadam</em>'));void tk.offsetWidth;tk.classList.add('on')}}
  var now=Date.now();if(force||now-sideT>380){sideT=now;hSide()}else if(!hSide.q){hSide.q=setTimeout(function(){hSide.q=0;hSide()},400)}}
function $$bd(box,seen){[].slice.call(box.querySelectorAll('.adbd')).forEach(function(b){var s=b.id.slice(4);if(!seen[s])b.remove()})}
function hSide(){if(!H||H.ph!=='play')return;var f=$('#adfin'),r=$('#adrun');if(!f||!r)return;var st=standings(H),g=H.set.goal,fin=st.filter(function(p){return p.fin}),run=st.filter(function(p){return!p.fin&&!p.gone}).slice(0,6);
  var nd=needN(H);
  f.innerHTML=(fin.slice(0,8).map(function(p,k){return '<li class="pop"><span class="admd">'+(MEDAL[k]||(k+1))+'</span>'+av(p.a,30,p.n)+'<b>'+esc(p.n)+'</b><em>'+mmss(p.ft||0)+'</em></li>'}).join('')||'<li class="adempty">Hali hech kim yetib kelgani yo‘q…</li>')+
    (fin.length>8?'<li class="adempty">… va yana '+(fin.length-8)+' ta</li>':'')+'<li class="adneed">'+Math.min(fin.length,nd)+' / '+nd+' o‘rin aniqlandi</li>';
  r.innerHTML=run.map(function(p){return '<li>'+av(p.a,28,p.n)+'<span class="adrn"><b>'+esc(p.n)+'</b><i><u style="width:'+Math.round(p.step/g*100)+'%"></u></i></span><em>'+p.step+'</em></li>'}).join('')||'<li class="adempty">Hamma yetib keldi 🎉</li>';
  obs(f);obs(r)}

/* --- yakun: podium --- */
function stTxt(p){return p.fin?'🏁 '+mmss(p.ft||0):'👣 '+p.step+'/'+H.set.goal}
function hFinV(){var st=standings(H),top=st.slice(0,3),order=top.length>=3?[1,0,2]:top.length===2?[1,0]:[0],tot=0,cor=0;
  st.forEach(function(p){tot+=p.tot||0;cor+=p.cor||0});
  var rows=st.map(function(p,k){return '<div class="adrow'+(p.gone?' gone':'')+'"><span class="n">'+(k+1)+'</span>'+av(p.a,32,p.n)+'<b>'+esc(p.n)+'</b><span class="st">'+stTxt(p)+'</span><em>✅ '+(p.cor||0)+'/'+(p.tot||0)+'</em></div>'}).join('');
  view(topbar('<b class="adchip">Yakun</b>')+'<div class="adc fin"><div class="adcf" aria-hidden="true">'+'🎉 🏆 ⭐ 🎊 ✨ 🍃 🥇'.split(' ').map(function(e,i){return '<i style="left:'+(6+i*14)+'%;animation-delay:'+(i*0.4)+'s">'+e+'</i>'}).join('')+'</div>'+
    '<h2 class="adh big" id="adfh">Natijalar e’lon qilinmoqda…</h2><div class="adpod">'+order.map(function(ix){var p=top[ix];return '<div class="adpc p'+(ix+1)+'" data-ix="'+ix+'"><div class="adpm">'+MEDAL[ix]+'</div>'+av(p.a,ix===0?88:68,p.n)+'<b>'+esc(p.n)+'</b><em>'+stTxt(p)+'</em><div class="adbar"><span>'+(ix+1)+'</span></div></div>'}).join('')+'</div>'+
    '<p class="admut c">⏱ '+mmss(H.dur||0)+' · '+st.length+' ishtirokchi · to‘g‘ri javoblar '+(tot?Math.round(cor/tot*100):0)+'%</p><div class="adtable">'+rows+'</div><div class="adfoot"><button class="adb go" data-act="exitok">Yopish</button></div></div>','fin');
  var cs=$$all('.adpc');
  function show(ix){var c=cs.filter(function(e){return +e.dataset.ix===ix})[0];if(c)c.classList.add('on')}
  function title(){var h=$('#adfh');if(h&&top[0])h.textContent='🏆 '+top[0].n+' g‘olib!';M.classList.add('win')}
  if(reduced()){cs.forEach(function(c){c.classList.add('on')});title();return}
  if(top.length>=3)after(700,function(){show(2)});
  if(top.length>=2)after(top.length>=3?2000:700,function(){show(1)});
  after(top.length>=3?3500:top.length===2?2200:700,function(){show(0);title()})}
function $$all(s,r){return [].slice.call((r||document).querySelectorAll(s))}

/* ===== ISHTIROKCHI ===== */
function newP(s){return{pin:s.pin,pid:s.pid,n:s.n,a:s.a,got:false,S:null,i:0,step:0,cur:null,wait:null,nextE:null,pq:null,kmax:0,fin:0,tmr:[],cs:0}}
function join(s){if(H||P)return;P=newP(s);lsSet(LSP,{pin:s.pin,pid:s.pid,n:s.n,a:s.a,ts:Date.now()});
  openOv();view(topbar()+'<div class="adcd"><div class="adspin"></div><p>O‘rmonga yo‘l ochilmoqda…</p></div>','pl');pNet()}
function pNet(){var me=P;netOpen(me.pin,pMsg,function(s){var bad=s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED';conn(bad&&P&&P.got);if(s==='SUBSCRIBED'&&P)pLoop()})}
function pHello(){if(P)send({t:'hi',p:P.pid,n:P.n,a:P.a,ad:1})}
function pLoop(){var me=P;clearInterval(me.hl);var k=0;pHello();me.hl=setInterval(function(){if(P!==me||me.got){clearInterval(me.hl);return}if(++k>=9){clearInterval(me.hl);pFail();return}pHello()},800)}
function pFail(){if(!P)return;view(topbar()+'<div class="adcd"><div class="em big">📡</div><h2>Tashkilotchi bilan aloqa yo‘q</h2><p>Internetni tekshiring yoki qayta urinib ko‘ring.</p><div class="adbtns"><button class="adb go" data-act="retry">↻ Qayta urinish</button><button class="adb ghost" data-act="exitok">Chiqish</button></div></div>','pl')}
function pResume(s){P=newP(s);openOv();view(topbar()+'<div class="adcd"><div class="adspin"></div><p>O‘yinga qayta ulanmoqda…</p></div>','pl');pNet()}
function pMsg(m){if(!P)return;if(m.to&&m.to!==P.pid)return;
  if(m.t==='s'){if(m.to||P.got)pSnap(m)}
  else if(m.t==='e')pEnc(m);
  else if(m.t==='res')pRes(m);
  else if(m.t==='h'){P.lastH=Date.now();if(P.got&&P.S&&m.ph!==P.S.ph)pHello()}
  else if(m.t==='deny')leave(m.why==='full'?'Xona to‘ldi':'O‘yin boshlangan — qo‘shilib bo‘lmaydi');
  else if(m.t==='end'){if(P.S&&P.S.ph==='fin')P.over=true;else leave('Tashkilotchi o‘yinni tugatdi')}}
function pT(ms,fn){var me=P,cs=P.cs,t=setTimeout(function(){if(P===me&&P.cs===cs)fn()},ms);P.tmr.push(t);return t}
function pClear(){if(!P)return;P.tmr.forEach(clearTimeout);P.tmr=[];P.cs++}
function pSnap(m){var first=!P.got,prev=P.S;P.got=true;conn(false);if(m.you)P.i=m.you;if(m.to&&m.my!=null)P.step=m.my;
  P.S=m;lsSet(LSP,{pin:P.pin,pid:P.pid,n:P.n,a:P.a,ts:Date.now()});
  if(first||!prev||prev.ph!==m.ph){pRender();return}
  if(m.ph==='lobby')pLobbyUpdate();else if(m.ph==='play')pStrip()}
function pRender(){var S=P.S;if(!S)return;pClear();R.classList.remove('cupmode');
  if(S.ph==='lobby')view(topbar('<b class="adchip">Kutish xonasi</b>')+'<div class="adc lobby"><div class="adcd"><div class="adme">'+av(P.a,84,P.n)+'<b>'+esc(P.n)+'</b></div><h2>Siz o‘rmon darvozasidasiz!</h2><p>Tashkilotchi boshlaganda hamma bitta joydan yo‘lga chiqadi.</p><div class="adrules sm"><span>🧩 Avval topshiriqni uddalang, so‘ng savolga javob bering: <b>+3…+4 qadam</b></span><span>⚠️ Xato bo‘lsa: <b>qadam yo‘q</b>, bir oz kutasiz</span></div><div class="adcnt"><b id="adcnt">'+S.ros.length+'</b> ishtirokchi</div></div></div>','pl');
  else if(S.ph==='count'){view(topbar('<b class="adchip">Tayyor bo‘ling</b>')+'<div class="adc"><div class="adcount"><div class="adnum" id="adnum">3</div><h2 class="adh">Diqqat bilan bo‘ling!</h2><p class="admut c">Har xil topshiriqlar kutmoqda — diqqat bilan o‘qing 👀</p></div></div>','pl');
    ['3','2','1','Marsh!'].forEach(function(t,k){pT(k*(COUNTMS-600)/3,function(){var n=$('#adnum');if(n){n.textContent=t;n.classList.remove('pulse');void n.offsetWidth;n.classList.add('pulse');n.classList.toggle('go',k===3)}})})}
  else if(S.ph==='play'){view(topbar()+'<div class="adprog" id="adprog"></div><div class="adbody" id="adbody"></div>','pl play');pStrip();
    if(P.fin)pWaitFin();else if(P.pq){var e=P.pq;P.pq=null;encShow(e)}else{$('#adbody').innerHTML='<div class="adcd"><div class="adspin"></div><p>Yo‘l tayyorlanmoqda…</p></div>';pT(2500,pHello)}}
  else if(S.ph==='fin')pFin()}
function pLobbyUpdate(){var c=$('#adcnt');if(c&&P.S&&P.S.ros)c.textContent=P.S.ros.length}
function pStrip(){var s=$('#adprog');if(!s||!P.S)return;var S=P.S,g=S.g,pc=Math.min(100,Math.round(P.step/g*100)),rk=S.sp?myRank(S.sp,P.step):1,cl=S.cl||'',nx=P.fin?null:TY[cl.charAt(Math.min(P.step,cl.length-1))];
  s.innerHTML='<div class="adchips"><span class="adchip">👣 <b>'+P.step+'</b>/'+g+'</span><span class="adchip">🏅 <b>'+rk+'</b>-o‘rin</span>'+(nx?'<span class="adchip nx">'+nx.e+' '+nx.n+'</span>':'')+'</div><div class="adtrk"><i class="adfill" style="width:'+pc+'%"></i><span class="admk" style="left:'+pc+'%">'+av(P.a,26,P.n)+'</span><u class="adflag">🏁</u></div>';obs(s)}

/* --- joylar (uchrashuvlar) --- */
function pEnc(m){if(!P)return;
  if(!P.S||P.S.ph!=='play'||!$('#adbody')){if(!P.pq||P.pq.k<m.k)P.pq=m;return}
  if(m.k<=P.kmax)return;
  if(P.cur&&P.cur.rd){P.nextE=m;P.kmax=m.k;return}  /* natija ko‘rsatilmoqda: undan keyin chiqadi */
  encShow(m)}
function placeHead(e){var T=TY[e.ty],h={c:'Savol qaysi stakan ostida yashiringan?',t:'Har bir tasdiq haqiqatmi yoki yolg‘on?',p:'Savollarni ularning javobi bilan juftlang',w:'Harflardan to‘g‘ri javobni yig‘ing',f:'Daraxtdagi mevalardan to‘g‘ri javobni uzing!',y:'4 ta tasdiqdan bittasi yolg‘on — o‘shani toping!',h:'Yodlab oling, keyin savollarga javobni eslang',b:'Bo‘ri yaqinlashmoqda — o‘ylab, lekin tezroq javob bering!',r:'Ranglarni quyib, har bir idishda bitta rang qoldiring',k:'Shakl chizig‘i bo‘ylab yuring — pechenya sinmasin!',z:'Bo‘laklarni almashtirib rasmni to‘g‘rilang'}[e.ty];
  return '<div class="adplace"><i>'+T.e+'</i><div><b>'+T.n+'</b><small>'+h+'</small></div></div>'}
function tbar(sec){return '<div class="adtm"><i style="animation-duration:'+sec+'s"></i></div>'}
function encShow(e){pClear();P.cur={e:e,sub:0,rd:0,hold:0};P.kmax=e.k;P.wait=null;P.nextE=null;clearInterval(P.wt);pStrip();
  var b=$('#adbody');if(!b)return;b.className='adbody t'+e.ty;R.classList.toggle('cupmode',e.ty==='c');
  var f={c:showCup,f:showFruit,t:showTf,p:showPair,w:showWord,y:showLiar,h:showMem,b:showWolf,r:showWater,k:showCookie,z:showJig}[e.ty];if(f)f(e,b)}
function submit(pl){var c=P&&P.cur;if(!c||c.sub)return;c.sub=1;clearTimeout(c.tt);
  c.msg=Object.assign({t:'ans',p:P.pid,k:c.e.k},pl);P.wait={n:0};send(c.msg);
  clearInterval(P.wt);P.wt=setInterval(function(){if(!P||!P.wait){clearInterval(P&&P.wt);return}if(++P.wait.n>7){clearInterval(P.wt);pLost();return}send(c.msg);if(P.wait.n===3)pHello()},3200)}
function pLost(){var l=$('#adwait');if(!l)return;l.innerHTML='<div class="adlost">📡 Natija kelmayapti. <button class="adb sm" data-act="retryans">↻ Qayta yuborish</button></div>'}
function waitHTML(){return '<div class="adwait" id="adwait"><div class="adspin sm"></div> Tekshirilmoqda…</div>'}
/* umumiy savol paneli (stakan topilgandan keyin) */
function qHTML(q,o,lim){return '<div class="adq">'+esc(q)+'</div>'+tbar(lim)+'<div class="adog">'+o.map(function(t,j){return '<button class="adop o'+(j%4)+'" data-act="qo" data-v="'+j+'"><u>'+['▲','◆','●','■'][j%4]+'</u><span>'+esc(t)+'</span></button>'}).join('')+'</div><div id="adw"></div>'}
function qBind(lim,cb){P.cur.qcb=function(j){if(P.cur.sub)return;if(j>=0){var bs=document.querySelectorAll('#adbody .adop');[].forEach.call(bs,function(x,k){x.disabled=true;if(k===j)x.classList.add('sel')})}$('#adw').innerHTML=waitHTML();cb(j)};
  P.cur.tt=setTimeout(function(){if(P&&P.cur&&!P.cur.sub)P.cur.qcb(-1)},lim*1000)}

/* --- 1) STAKAN --- */
var CUPC=[['#4FB0E8','#1F6FA8']];
function cupSVG(i){var c=CUPC[0],g='adg'+i;return '<svg class="adcsv" viewBox="0 0 100 124" aria-hidden="true"><defs><linearGradient id="'+g+'" x1="0" x2="1"><stop offset="0" stop-color="'+c[1]+'"/><stop offset=".32" stop-color="'+c[0]+'"/><stop offset=".62" stop-color="'+c[0]+'"/><stop offset="1" stop-color="'+c[1]+'"/></linearGradient></defs><path d="M20 20Q50 8 80 20L94 108Q50 124 6 108Z" fill="url(#'+g+')"/><path d="M12 66Q50 80 88 66L91 86Q50 100 9 86Z" fill="#fff" fill-opacity=".9"/><ellipse cx="50" cy="19" rx="30" ry="9" fill="'+c[0]+'"/><ellipse cx="50" cy="18" rx="30" ry="8.5" fill="#fff" fill-opacity=".3"/><path d="M27 34Q24 62 30 96" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round" fill="none"/></svg>'}
function cupsHTML(n,s){var h='';for(var i=0;i<n;i++)h+='<div class="adcw" data-c="'+i+'" style="--s:'+i+'"><i class="advit">'+(i===s?'?':'')+'</i><button class="adcup" data-act="cup" data-v="'+i+'" aria-label="Stakan '+(i+1)+'" tabindex="-1">'+cupSVG(i)+'</button></div>';return h}
function cupEl(i){return $('#adcups .adcw[data-c="'+i+'"]')}
function showCup(e,b){var c=P.cur,n=e.n;c.slot=[];for(var i=0;i<n;i++)c.slot.push(i);c.fin=trackPos(e.s,e.sw);c.stage='show';
  b.innerHTML=placeHead(e)+'<div class="adscene" id="adscene"><div class="adhint" id="adh">👀 Diqqat bilan qara! Savol qaysi stakan ostida?</div><div class="adcups" id="adcups" style="--n:'+n+';--ms:'+e.ms+'ms">'+cupsHTML(n,e.s)+'</div><div class="adlog"></div></div><div id="adpk"></div>';
  var t=650,fast=reduced();
  pT(t,function(){var w=cupEl(e.s);if(w)w.classList.add('up')});t+=1700;
  pT(t,function(){var w=cupEl(e.s);if(w)w.classList.remove('up');var h=$('#adh');if(h)h.textContent='🔀 Aralashtirilmoqda…'});t+=600;
  e.sw.forEach(function(sw){pT(t,function(){doSwap(sw,e.ms)});t+=e.ms+(fast?30:110)});
  pT(t,function(){c.stage='pick';var h=$('#adh'),cs=$('#adcups'),pk=$('#adpk');if(h)h.textContent='🎯 Savol qaysi stakan ostida? Tanlang!';if(cs)cs.classList.add('pick');if(pk)pk.innerHTML=tbar(12);
    [].forEach.call(document.querySelectorAll('#adcups .adcup'),function(x){x.tabIndex=0});
    c.tt=setTimeout(function(){if(P&&P.cur===c&&c.stage==='pick')pickCup(-1)},12000)})}
function doSwap(sw,ms){var c=P.cur;if(!c)return;var a=sw[0],b=sw[1],ca=-1,cb=-1;
  c.slot.forEach(function(s,i){if(s===a)ca=i;if(s===b)cb=i});if(ca<0||cb<0)return;
  c.slot[ca]=b;c.slot[cb]=a;var A=cupEl(ca),B=cupEl(cb);if(!A||!B)return;
  A.style.setProperty('--s',b);B.style.setProperty('--s',a);A.classList.add('hf');B.classList.add('hb');
  setTimeout(function(){A.classList.remove('hf');B.classList.remove('hb')},ms+40)}
function pickCup(ci){var c=P.cur;if(!c||c.stage!=='pick')return;var e=c.e;c.stage='done';clearTimeout(c.tt);
  var cs=$('#adcups'),pk=$('#adpk'),h=$('#adh');if(cs)cs.classList.remove('pick');if(pk)pk.innerHTML='';
  var slot=ci>=0?c.slot[ci]:-1,found=slot===c.fin;
  if(ci>=0){var w=cupEl(ci);if(w)w.classList.add('up')}
  if(found){if(h)h.textContent='✨ Topding! Mana savol…';var wi=cupEl(ci);if(wi)wi.classList.add('glow');
    c.hold=Date.now()+1000;
    pT(1100,function(){var sc=$('#adscene');if(!sc)return;sc.classList.add('adq-in');
      sc.innerHTML=qHTML(e.q,e.o,e.lim);qBind(e.lim,function(j){submit({s:slot,o:j})})})}
  else{if(h)h.textContent=ci>=0?'🔍 Bu yerda yo‘q, lekin davom etamiz!':'⏰ Vaqt tugadi — keyingisida albatta topasiz!';
    c.hold=Date.now()+2300;submit({s:slot,o:-1});
    pT(900,function(){var k;c.slot.forEach(function(s,i){if(s===c.fin)k=i});var w=cupEl(k);if(w){w.classList.add('up','glow')}})}}

/* --- 2) MEVA TERISH --- */
function showFruit(e,b){var c=P.cur,lim=e.lim;
  b.innerHTML=placeHead(e)+'<div class="adq sm">'+esc(e.q)+'</div>'+tbar(lim)+'<div class="adorch" id="adorch"><i class="adtree">🌳</i>'+e.o.map(function(t,j){return '<button class="adfr" data-act="fr" data-v="'+j+'" style="animation-delay:-'+(j*.7)+'s"><i>🍎</i><span>'+esc(t)+'</span></button>'}).join('')+'<div class="adgrass"></div></div><div id="adw"></div>';
  c.sel=-1;c.stage='fall';
  c.tt=setTimeout(function(){if(P&&P.cur===c&&c.stage==='fall'){c.stage='done';$('#adw').innerHTML=waitHTML();submit({o:-1})}},lim*1000)}
function pickFruit(j){var c=P.cur;if(!c||c.stage!=='fall'||c.sub)return;c.stage='done';c.sel=j;
  [].forEach.call(document.querySelectorAll('#adorch .adfr'),function(x){if(+x.dataset.v===j){x.classList.add('sel');x.style.animationPlayState='paused'}else{x.classList.add('dim')}});
  $('#adw').innerHTML=waitHTML();submit({o:j})}

/* --- 3) HAQIQAT TAROZISI --- */
function showTf(e,b){var c=P.cur,n=e.st.length;c.ans=[];c.i=0;
  b.innerHTML=placeHead(e)+tbar(e.lim)+'<div class="adtf"><div class="adscale" id="adscale">⚖️</div><div class="adtfc" id="adtfc"></div><div class="adtfb" id="adtfb"><button class="adbt yes" data-act="tf" data-v="1">✅ Haqiqat</button><button class="adbt no" data-act="tf" data-v="0">❌ Yolg‘on</button></div><div class="addots" id="addots"></div></div><div id="adw"></div>';
  tfCard();c.tt=setTimeout(function(){if(P&&P.cur===c&&!c.sub)tfDone()},e.lim*1000)}
function tfCard(){var c=P.cur,e=c.e,s=e.st[c.i],box=$('#adtfc');if(!box)return;
  box.innerHTML='<div class="adtfs"><small>'+(c.i+1)+' / '+e.st.length+'</small><b>'+esc(s[0])+'</b>'+(s[1]?'<div class="adtfa">Javob: <em>'+esc(s[1])+'</em></div>':'<div class="adtfa">Shu fikr to‘g‘rimi?</div>')+'</div>';
  $('#addots').innerHTML=e.st.map(function(_,k){return '<i class="'+(k<c.i?'d':k===c.i?'n':'')+'"></i>'}).join('')}
function tfAns(v){var c=P.cur;if(!c||c.sub||c.e.ty!=='t')return;c.ans[c.i]=v;var sc=$('#adscale');if(sc){sc.classList.remove('l','r');void sc.offsetWidth;sc.classList.add(v?'r':'l')}
  c.i++;if(c.i>=c.e.st.length){tfDone();return}
  var box=$('#adtfc');if(box){box.classList.remove('in');void box.offsetWidth;box.classList.add('in')}tfCard()}
function tfDone(){var c=P.cur;if(!c||c.sub)return;var a=[];for(var i=0;i<c.e.st.length;i++)a.push(c.ans[i]==null?-1:c.ans[i]);var tb=$('#adtfb');if(tb)tb.style.display='none';$('#adw').innerHTML=waitHTML();submit({a:a})}

/* --- 4) KO‘PRIK (juftlash) --- */
function showPair(e,b){var c=P.cur,n=e.ql.length;c.m=[];for(var i=0;i<n;i++)c.m.push(-1);c.sq=0;
  b.innerHTML=placeHead(e)+tbar(e.lim)+'<div class="adpr" id="adpr"></div><div class="adprb"><button class="adb go" data-act="pgo" id="adpgo" disabled>🌉 Ko‘prikni tekshirish</button></div><div id="adw"></div>';
  prRender();c.tt=setTimeout(function(){if(P&&P.cur===c&&!c.sub)prSubmit()},e.lim*1000)}
function prColor(i){return i%3}
function prRender(){var c=P.cur,e=c.e,box=$('#adpr');if(!box)return;
  var L=e.ql.map(function(q,i){var p=c.m[i]>=0;return '<button class="adpi q'+(c.sq===i?' sel':'')+(p?' pd c'+prColor(i):'')+'" data-act="pq" data-v="'+i+'"><i>'+(i+1)+'</i><span>'+esc(q)+'</span></button>'}).join(''),
  Rr=e.al.map(function(a,j){var qi=c.m.indexOf(j);return '<button class="adpi a'+(qi>=0?' pd c'+prColor(qi):'')+'" data-act="pa" data-v="'+j+'"><i>'+(qi>=0?qi+1:'·')+'</i><span>'+esc(a)+'</span></button>'}).join('');
  box.innerHTML='<div class="adpcol">'+L+'</div><div class="adpcol">'+Rr+'</div>';
  var g=$('#adpgo');if(g)g.disabled=c.m.indexOf(-1)>-1}
function prSel(i){var c=P.cur;if(!c||c.sub)return;if(c.m[i]>=0){c.m[i]=-1;c.sq=i}else c.sq=i;prRender()}
function prAns(j){var c=P.cur;if(!c||c.sub)return;var qi=c.m.indexOf(j);
  if(qi>=0){c.m[qi]=-1;c.sq=qi}
  else if(c.sq>=0){c.m[c.sq]=j;var nx=-1;for(var i=0;i<c.m.length;i++)if(c.m[i]<0){nx=i;break}c.sq=nx}
  prRender()}
function prSubmit(){var c=P.cur;if(!c||c.sub)return;var g=$('#adpgo');if(g)g.disabled=true;$('#adw').innerHTML=waitHTML();submit({m:c.m.slice()})}

/* --- 5) HARFLAR --- */
function showWord(e,b){var c=P.cur,n=e.tl.length;c.fill=[];
  b.innerHTML=placeHead(e)+tbar(e.lim)+'<div class="adq sm">'+esc(e.q)+'</div><div class="adwd" id="adwd"></div><div class="adtiles" id="adtiles"></div><div class="adprb"><button class="adb ghost" data-act="wclr">↺ Tozalash</button><button class="adb go" data-act="wgo" id="adwgo" disabled>✅ Tekshirish</button></div><div id="adw"></div>';
  wdRender();c.tt=setTimeout(function(){if(P&&P.cur===c&&!c.sub)wdSubmit()},e.lim*1000)}
function wdRender(){var c=P.cur,e=c.e,pos=0,h='';
  e.lay.forEach(function(len){h+='<div class="adwg">';for(var k=0;k<len;k++){var ti=c.fill[pos];h+='<button class="adsl'+(ti!=null?' f':'')+'" data-act="sl" data-v="'+pos+'">'+(ti!=null?esc(e.tl[ti]):'')+'</button>';pos++}h+='</div>'});
  $('#adwd').innerHTML=h;
  $('#adtiles').innerHTML=e.tl.map(function(t,i){return '<button class="adtl'+(c.fill.indexOf(i)>-1?' used':'')+'" data-act="tl" data-v="'+i+'"'+(c.fill.indexOf(i)>-1?' disabled':'')+'>'+esc(t)+'</button>'}).join('');
  $('#adwgo').disabled=c.fill.length<e.tl.length}
function wdTile(i){var c=P.cur;if(!c||c.sub||c.fill.length>=c.e.tl.length||c.fill.indexOf(i)>-1)return;c.fill.push(i);wdRender()}
function wdSlot(p){var c=P.cur;if(!c||c.sub||p>=c.fill.length)return;c.fill.splice(p,1);wdRender()}
function wdSubmit(){var c=P.cur;if(!c||c.sub)return;var g=$('#adwgo');if(g)g.disabled=true;$('#adw').innerHTML=waitHTML();submit({w:c.fill.slice()})}

/* --- 6) YOLG‘ONCHI --- */
function showLiar(e,b){var c=P.cur,lim=e.lim;
  b.innerHTML=placeHead(e)+tbar(lim)+'<div class="adliar">'+e.st.map(function(s,j){return '<button class="adlr" data-act="ly" data-v="'+j+'"><i>'+(j+1)+'</i><span><b>'+esc(s[0])+'</b><em>'+esc(s[1])+'</em></span></button>'}).join('')+'</div><div id="adw"></div>';
  c.stage='pick';c.tt=setTimeout(function(){if(P&&P.cur===c&&c.stage==='pick'){c.stage='done';$('#adw').innerHTML=waitHTML();submit({o:-1})}},lim*1000)}
function pickLiar(j){var c=P.cur;if(!c||c.stage!=='pick'||c.sub)return;c.stage='done';
  [].forEach.call(document.querySelectorAll('#adbody .adlr'),function(x){if(+x.dataset.v===j)x.classList.add('sel');else x.classList.add('dim')});
  $('#adw').innerHTML=waitHTML();submit({o:j})}

/* --- 7) SEHRLI KITOB (yodlash) --- */
function showMem(e,b){var c=P.cur,T=8;c.stage='mem';
  b.innerHTML=placeHead(e)+'<div class="adq sm">📖 Yodlab oling — kitob tez orada yopiladi!</div>'+tbar(T)+'<div class="admem">'+e.mem.map(function(s,i){return '<div class="adms" style="animation-delay:'+(i*.15)+'s"><i>'+(i+1)+'</i><span><b>'+esc(s[0])+'</b><em>'+esc(s[1])+'</em></span></div>'}).join('')+'</div>';
  pT(T*1000,function(){if(!P||P.cur!==c||c.sub)return;c.stage='recall';var bb=$('#adbody');if(bb)showPair(e,bb)})}

/* --- 8) BO‘RI TA’QIBI --- */
function showWolf(e,b){var lim=e.lim;
  b.innerHTML=placeHead(e)+'<div class="adq sm">'+esc(e.q)+'</div><div class="adwolf"><i class="adwc">🏕️</i><i class="adww" style="animation-duration:'+lim+'s">🐺</i></div><div class="adog">'+e.o.map(function(t,j){return '<button class="adop o'+(j%4)+'" data-act="qo" data-v="'+j+'"><u>'+['▲','◆','●','■'][j%4]+'</u><span>'+esc(t)+'</span></button>'}).join('')+'</div><div id="adw"></div>';
  qBind(lim,function(j){submit({o:j})})}

/* --- umumiy: topshiriq uddalansa savol ochiladi, bo‘lmasa 0 qadam --- */
function gateQ(e,msg){var c=P.cur;if(!c||c.sub||c.solved)return;c.solved=1;c.stage='done';clearTimeout(c.tt);
  var w=$('#adgame');if(!w)return;w.innerHTML='<div class="adgok">'+msg+'</div>';
  pT(1100,function(){if(!P||P.cur!==c||c.sub)return;var g=$('#adgame');if(!g)return;g.innerHTML=qHTML(e.q,e.o,e.lim);qBind(e.lim,function(j){submit({s:1,o:j})})})}
function gateFail(msg){var c=P.cur;if(!c||c.sub)return;c.stage='done';clearTimeout(c.tt);var w=$('#adgame');if(w)w.innerHTML='<div class="adgok bad">'+msg+'</div>'+waitHTML();submit({s:0,o:-1})}
function gameTimer(e,c){c.tt=setTimeout(function(){if(P&&P.cur===c&&!c.sub&&!c.solved)gateFail('⏰ Vaqt tugadi')},e.ml*1000)}

/* --- 9) RANG IDISHLARI --- */
var WC=['#E5484D','#3E8EF7','#35B26A','#F5B82E','#9B5DE5','#FF7F50','#14B8A6'];
function showWater(e,b){var c=P.cur;c.tb=e.tb.map(function(t){return t.slice()});c.t0b=e.tb.map(function(t){return t.slice()});c.hist=[];c.sel=-1;c.cap=e.cap||4;
  b.innerHTML=placeHead(e)+tbar(e.ml)+'<div id="adgame"><div class="adtubes" id="adtubes"></div><div class="adprb"><button class="adb ghost sm" data-act="tbu">↩ Qaytarish</button><button class="adb ghost sm" data-act="tbr">↺ Boshidan</button></div></div>';
  wsDraw();gameTimer(e,c)}
function wsDraw(){var c=P.cur,box=$('#adtubes');if(!box)return;
  box.innerHTML=c.tb.map(function(t,i){return '<button class="adtube'+(c.sel===i?' sel':'')+'" data-act="tb" data-v="'+i+'" aria-label="Idish '+(i+1)+'">'+t.map(function(k){return '<i style="background:'+WC[k%WC.length]+'"></i>'}).join('')+'</button>'}).join('')}
function wsDone(c){return c.tb.every(function(x){return !x.length||(x.length===c.cap&&x.every(function(v){return v===x[0]}))})}
function wsTap(i){var c=P&&P.cur;if(!c||c.sub||c.solved||!c.tb)return;
  if(c.sel<0){if(c.tb[i].length)c.sel=i;wsDraw();return}
  if(c.sel===i){c.sel=-1;wsDraw();return}
  var f=c.tb[c.sel],t=c.tb[i],top=f[f.length-1];
  if(t.length<c.cap&&(!t.length||t[t.length-1]===top)){
    c.hist.push(c.tb.map(function(x){return x.slice()}));
    while(f.length&&f[f.length-1]===top&&t.length<c.cap)t.push(f.pop());
    c.sel=-1;wsDraw();if(wsDone(c))gateQ(c.e,'🧪 Hammasi saralandi!');return}
  c.sel=t.length?i:-1;wsDraw()}
function wsUndo(){var c=P&&P.cur;if(!c||c.sub||c.solved||!c.hist||!c.hist.length)return;c.tb=c.hist.pop();c.sel=-1;wsDraw()}
function wsReset(){var c=P&&P.cur;if(!c||c.sub||c.solved||!c.t0b)return;c.tb=c.t0b.map(function(x){return x.slice()});c.hist=[];c.sel=-1;wsDraw()}

/* --- 10) PECHENYA --- */
function resample(poly,st){var out=[poly[0]],need=st;
  for(var i=1;i<poly.length;i++){var a=poly[i-1],b=poly[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.sqrt(dx*dx+dy*dy),pos=0;if(!L)continue;
    while(L-pos>=need){pos+=need;out.push([a[0]+dx*pos/L,a[1]+dy*pos/L]);need=st}need-=L-pos}
  return out}
function ckShape(id){var poly=[],i,t;
  if(id===0){for(i=0;i<=72;i++){t=i/72*Math.PI*2;poly.push([160+Math.sin(t)*86,160-Math.cos(t)*86])}}
  else if(id===1)poly=[[160,64],[246,214],[74,214],[160,64]];
  else if(id===2){for(i=0;i<=10;i++){var r=i%2?44:104,a=-Math.PI/2+i*Math.PI/5;poly.push([160+Math.cos(a)*r,166+Math.sin(a)*r])}}
  else{for(i=0;i<=80;i++){t=i/80*Math.PI*2;poly.push([160+16*Math.pow(Math.sin(t),3)*5.4,150-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*5.4])}}
  return resample(poly,4)}
function ckLives(c){var h=$('#adckh');if(!h)return;var s='';for(var i=0;i<3;i++)s+=i<c.cn?'💔':'❤️';h.textContent=s}
function ckDraw(c){var g=c.cx;if(!g)return;g.clearRect(0,0,320,320);
  var gr=g.createRadialGradient(150,140,20,160,160,156);gr.addColorStop(0,'#F2C36B');gr.addColorStop(1,'#C98A32');
  g.fillStyle='#8A5A1C';g.beginPath();g.arc(160,166,152,0,7);g.fill();g.fillStyle=gr;g.beginPath();g.arc(160,160,152,0,7);g.fill();
  g.strokeStyle='rgba(120,70,10,.25)';g.lineWidth=3;g.beginPath();g.arc(160,160,140,0,7);g.stroke();
  g.setLineDash([2,9]);g.lineCap='round';g.strokeStyle='#FFF6D8';g.lineWidth=5;g.beginPath();
  c.pts.forEach(function(p,i){if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1])});g.stroke();g.setLineDash([]);
  g.fillStyle='#5A3410';c.pts.forEach(function(p,i){if(c.cov[i]){g.beginPath();g.arc(p[0],p[1],5.5,0,7);g.fill()}});
  g.fillStyle='#2ECC71';g.beginPath();g.arc(c.pts[0][0],c.pts[0][1],7,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
  g.strokeStyle='rgba(60,30,0,.85)';g.lineWidth=3;
  c.cr.forEach(function(q){g.beginPath();g.moveTo(q[0]-14,q[1]-10);g.lineTo(q[0]-3,q[1]+2);g.lineTo(q[0]+5,q[1]-6);g.lineTo(q[0]+16,q[1]+10);g.stroke()});
  if(c.pt){g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.arc(c.pt[0],c.pt[1],6,0,7);g.fill();g.strokeStyle='#5A3410';g.lineWidth=2;g.stroke()}}
function ckMove(c,q){var best=1e9,n=c.pts.length,i;
  for(i=0;i<n;i++){var dx=c.pts[i][0]-q[0],dy=c.pts[i][1]-q[1],d=Math.sqrt(dx*dx+dy*dy);if(d<best)best=d;if(d<=15)c.cov[i]=1}
  var now=Date.now();
  if(best>c.tol&&now-c.lc>650){c.lc=now;c.cr.push(q);c.cn++;try{if(navigator.vibrate)navigator.vibrate(70)}catch(x){}ckLives(c);
    if(c.cn>=3){c.stage='done';c.down=false;c.pt=null;ckDraw(c);pT(500,function(){gateFail('🍪💥 Pechenya sinib ketdi!')});return}}
  ckDraw(c);var cnt=0;for(i=0;i<n;i++)cnt+=c.cov[i];
  if(cnt/n>=.93){c.stage='done';c.down=false;c.pt=null;ckDraw(c);gateQ(c.e,'🍪 Shakl butun chiqdi!')}}
function showCookie(e,b){var c=P.cur;
  b.innerHTML=placeHead(e)+tbar(e.ml)+'<div id="adgame"><div class="adckh" id="adckh"></div><canvas id="adck" class="adck" width="320" height="320"></canvas><p class="admut c">Yashil nuqtadan boshlab, chiziq bo‘ylab barmoq bilan yuring</p></div>';
  var cv=$('#adck');c.cx=cv.getContext('2d');c.pts=ckShape(e.sh);c.cov=c.pts.map(function(){return 0});c.cr=[];c.cn=0;c.pt=null;c.down=false;c.lc=0;c.tol=[30,24,19][e.df||0];c.stage='play';
  function pos(ev){var r=cv.getBoundingClientRect();return[(ev.clientX-r.left)*320/(r.width||320),(ev.clientY-r.top)*320/(r.height||320)]}
  function mv(ev){if(!c.down||c.sub||c.stage!=='play')return;if(ev.cancelable)ev.preventDefault();var q=pos(ev);c.pt=q;ckMove(c,q)}
  cv.addEventListener('pointerdown',function(ev){if(c.sub||c.stage!=='play')return;c.down=true;try{cv.setPointerCapture(ev.pointerId)}catch(x){}mv(ev)});
  cv.addEventListener('pointermove',mv);
  ['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){c.down=false;c.pt=null;if(c.stage==='play')ckDraw(c)})});
  ckDraw(c);ckLives(c);gameTimer(e,c)}

/* --- 11) RASM PUZLI --- */
var SCN=[{a:'#7CC4FF',b:'#D8F1FF',g:'#4BA85B',m:'🦊',s:['🌲','🌲','🍄'],o:'☀️'},{a:'#9BE0B0',b:'#E6F9D8',g:'#3C9A57',m:'🐼',s:['🎋','🎋','🌸'],o:'☁️'},{a:'#FFD38A',b:'#FFF1CF',g:'#D9A24A',m:'🦁',s:['🌴','🌿','🪨'],o:'☀️'},{a:'#2C6FD6',b:'#7CC8F5',g:'#1B4F9E',m:'🐙',s:['🐠','🐚','🌊'],o:'🫧'},{a:'#1B1B4B',b:'#4B3C8F',g:'#3A3A7A',m:'🚀',s:['⭐','🪐','✨'],o:'🌙'},{a:'#F9B5D0',b:'#FFE3EE',g:'#7ACB8C',m:'🏰',s:['🌷','🌷','🦋'],o:'🌈'}];
function sceneURI(i){var d=SCN[i%SCN.length],svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+d.a+'"/><stop offset="1" stop-color="'+d.b+'"/></linearGradient></defs><rect width="360" height="360" fill="url(#g)"/><ellipse cx="180" cy="372" rx="260" ry="110" fill="'+d.g+'"/><text x="300" y="70" font-size="52" text-anchor="middle">'+d.o+'</text><text x="180" y="238" font-size="150" text-anchor="middle">'+d.m+'</text><text x="64" y="300" font-size="64" text-anchor="middle">'+d.s[0]+'</text><text x="304" y="306" font-size="64" text-anchor="middle">'+d.s[1]+'</text><text x="190" y="330" font-size="44" text-anchor="middle">'+d.s[2]+'</text></svg>';
  return "url('data:image/svg+xml,"+encodeURIComponent(svg)+"')"}
function showJig(e,b){var c=P.cur,n=e.n,N=n*n,uri=sceneURI(e.sc),h='',p;c.pz=e.pm.slice();c.js=-1;c.jn=n;
  for(p=0;p<N;p++){h+='<button class="adjt" data-act="jt" data-v="'+p+'" style="width:'+(100/n)+'%;height:'+(100/n)+'%;background-image:'+uri+';background-size:'+(n*100)+'% '+(n*100)+'%;background-position:'+((p%n)/(n-1)*100)+'% '+(Math.floor(p/n)/(n-1)*100)+'%"></button>'}
  b.innerHTML=placeHead(e)+tbar(e.ml)+'<div id="adgame"><div class="adjrow"><div class="adjprev" style="background-image:'+uri+'"></div><p class="admut">Ikki bo‘lakni ketma-ket bosing — ular almashadi. Chapdagi namunaga qarang.</p></div><div class="adjb" id="adjb">'+h+'</div></div>';
  jzPlace();gameTimer(e,c)}
function jzPlace(){var c=P.cur,n=c.jn;[].forEach.call(document.querySelectorAll('#adjb .adjt'),function(el){var piece=+el.dataset.v,pos=c.pz.indexOf(piece);el.style.left=((pos%n)*100/n)+'%';el.style.top=(Math.floor(pos/n)*100/n)+'%';el.classList.toggle('sel',c.js===piece)})}
function jzTap(piece){var c=P&&P.cur;if(!c||c.sub||c.solved||!c.pz)return;
  if(c.js<0){c.js=piece;jzPlace();return}
  if(c.js===piece){c.js=-1;jzPlace();return}
  var a=c.pz.indexOf(c.js),b=c.pz.indexOf(piece),t=c.pz[a];c.pz[a]=c.pz[b];c.pz[b]=t;c.js=-1;jzPlace();
  if(c.pz.every(function(v,i){return v===i}))gateQ(c.e,'🧩 Rasm tayyor!')}

/* --- natija --- */
function wordFmt(e,arr){var out=[],p=0;e.lay.forEach(function(len){out.push(arr.slice(p,p+len).join(''));p+=len});return out.join(' ')}
function resInfo(m,e,c){var ok=!!m.ok,t,s;
  if(m.fast)return{t:'Juda shoshildingiz!',s:'Avval savolni diqqat bilan o‘qing, keyin javob bering'};
  if(e.ty==='c'){if(!m.fd){t='Bu safar savol boshqa stakan ostida ekan';s='Keyingisida albatta topasiz!'}else if(ok){t='Zo‘r! Stakanni ham, javobni ham topding';s='To‘g‘ri javob: '+e.o[m.c]}else{t='Stakanni topding!';s='To‘g‘ri javob: '+e.o[m.c]}}
  else if(e.ty==='f'){t=ok?'Mevani to‘g‘ri uzding!':(c.sel>=0?'Bu safar boshqa meva ekan':'Mevalar tushib bo‘ldi');s='To‘g‘ri javob: '+e.o[m.c]}
  else if(e.ty==='t'){t=ok?'Tarozi muvozanatda!':'Tarozi biroz og‘di';s=m.sc+' / '+e.st.length+' ta tasdiq to‘g‘ri baholandi'}
  else if(e.ty==='p'){t=ok?'Ko‘prik tayyor!':'Ko‘prik deyarli tayyor';s=m.sc+' / '+e.ql.length+' juftlik to‘g‘ri'}
  else if(e.ty==='r'||e.ty==='k'||e.ty==='z'){
    if(!m.sv){t={r:'Ranglar saralanmadi',k:'Pechenya sinib ketdi',z:'Rasm yig‘ilmadi'}[e.ty];s='Keyingisida albatta uddalaysiz!'}
    else{t=ok?'Topshiriq ham, javob ham to‘g‘ri!':'Topshiriqni uddaladingiz, lekin javob xato';s='To‘g‘ri javob: '+e.o[m.c]}}
  else if(e.ty==='b'){t=ok?(m.bn?'Bo‘ridan tez qochding! ⚡ +1 bonus':'Bo‘ridan qutulding!'):'Bo‘ri yetib oldi';s='To‘g‘ri javob: '+e.o[m.c]}
  else if(e.ty==='y'){var fs=e.st[m.fl]||['',''];t=ok?'Yolg‘onchini fosh qilding!':'Yolg‘onchi boshqasi ekan';s='Yolg‘on tasdiq: '+fs[0]+' — '+fs[1]}
  else if(e.ty==='h'){t=ok?'Xotirang zo‘r!':'Xotira biroz chalg‘idi';s=m.sc+' / '+e.ql.length+' javob to‘g‘ri'}
  else{var aw=Array.isArray(m.aw)?wordFmt(e,m.aw):'';t=ok?'So‘zni topding!':'Bu safar so‘z chiqmadi';s='To‘g‘ri so‘z: '+aw}
  return{t:t,s:s}}
function pRes(m){if(!P||!P.cur||P.cur.e.k!==m.k||P.cur.rd)return;var c=P.cur;c.rd=1;P.wait=null;clearInterval(P.wt);clearTimeout(c.tt);
  P.step=m.p;if(m.fn)P.fin=m.fn;P.nextE=m.ne||null;if(m.ne)P.kmax=Math.max(P.kmax,m.ne.k);
  var w=Math.max(0,(c.hold||0)-Date.now());pT(w+120,function(){showRes(m)})}
function showRes(m){var b=$('#adbody');if(!b||!P)return;var c=P.cur,e=c.e,ok=!!m.ok,info=resInfo(m,e,c);
  try{if(navigator.vibrate)navigator.vibrate(ok?40:[60,40,60])}catch(x){}
  b.className='adbody res';
  b.innerHTML='<div class="adres '+(ok?'ok':'bad')+'"><div class="adre">'+(m.fn?'🏁':ok?'🎉':'🌱')+'</div><h2>'+(m.d?'+'+m.d+' qadam':'Bu safar qadam yo‘q')+'</h2><p class="t">'+esc(info.t)+'</p><p class="s">'+esc(info.s)+'</p><div class="adstp">'+(function(){var h='';for(var i=0;i<m.d;i++)h+='<span style="animation-delay:'+(i*.18)+'s">👣</span>';return h})()+'</div>'+(m.cd&&!m.fn?'<div class="adcool">⏳ Keyingi topshiriqqa: <b id="adcl">'+m.cd+'</b> soniya</div>':'')+'</div>';
  pStrip();var cdn=m.fn?0:(m.cd||0);if(cdn)cdTick(cdn);
  pT(RESMS+cdn*1000,function(){if(P.fin){pWaitFin();return}if(P.nextE){var ne=P.nextE;P.nextE=null;encShow(ne);return}
    var bb=$('#adbody');if(bb)bb.innerHTML='<div class="adcd"><div class="adspin"></div><p>Keyingi joy tayyorlanmoqda…</p></div>';pHello();pT(2500,pHello)})}
function cdTick(n){var s=n;(function tick(){var e=$('#adcl');if(e)e.textContent=s;if(s>0){s--;pT(1000,tick)}})()}
function pWaitFin(){var b=$('#adbody');if(!b)return;b.className='adbody res';var pl=P.fin,rk=P.S&&P.S.sp?myRank(P.S.sp,P.step):pl;
  b.innerHTML='<div class="adres ok fin"><div class="adre">'+(MEDAL[pl-1]||'🏁')+'</div><h2>Marraga yetdingiz!</h2><p class="t">Siz <b>'+pl+'-o‘rin</b>da yetib keldingiz</p><p class="s">Boshqalar yetib kelmoqda… natijalar tez orada chiqadi</p><div class="adwait"><div class="adspin sm"></div> Kutilmoqda</div></div>';pStrip()}
function pFin(){var S=P.S,rk=S.rk||[],ros=S.ros||[],nm={};ros.forEach(function(r){nm[r[0]]=r});
  var my=-1;rk.forEach(function(r,k){if(r[0]===P.i)my=k});var pl=my+1,me=my>=0?rk[my]:null,fin=me&&me[1];
  var row=function(r,k){var q=nm[r[0]]||[0,'?',-1];return '<div class="adrow'+(r[0]===P.i?' me':'')+'"><span class="n">'+(k+1)+'</span>'+av(q[2],30,q[1])+'<b>'+esc(q[1])+'</b><span class="st">'+(r[1]?'🏁 '+mmss(r[3]):'👣 '+r[2]+'/'+S.g)+'</span></div>'};
  var list=rk.slice(0,5).map(row).join('');if(my>4)list+='<div class="adsep">⋯</div>'+row(me,my);
  view(topbar('<b class="adchip">Yakun</b>')+'<div class="adc fin"><div class="adcd"><div class="em big">'+(MEDAL[my]||(fin?'🏁':'🌲'))+'</div><h2>'+(my>=0?(my<3?'Podiumda — ':'')+pl+'-o‘rin!':'O‘yin tugadi')+'</h2><p>'+(fin?'Marraga '+mmss(me[3])+' da yetdingiz':me?'Yo‘lda '+me[2]+' / '+S.g+' qadamga yetdingiz':'')+'</p>'+(me&&me[6]?'<p class="admut">✅ To‘g‘ri javoblar: '+me[5]+' / '+me[6]+'</p>':'')+'</div><div class="adtable">'+list+'</div><div class="adfoot"><button class="adb go" data-act="exitok">Yopish</button></div></div>','pl fin'+(my>=0&&my<3?' win':''))}

/* ===== bosishlar ===== */
function onClick(e){var m=$('#admod');if(e.target===m){modalClose();return}
  var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,v=b.dataset.v;
  switch(a){
    case'exit':askExit();break;case'mclose':modalClose();break;case'exitok':leave();break;
    case'cfg':if(H&&H.ph==='lobby'){var k=b.dataset.k;H.set[k]=(k==='lv')?v:+v;persist();hLobby()}break;
    case'start':hStart();break;
    case'endearly':if(H&&H.ph==='play')modal('<div class="em">⏹</div><h3>Hozir yakunlaymizmi?</h3><p>Natijalar hozirgi holat bo‘yicha chiqadi: avval marraga yetganlar, keyin yo‘lda ko‘p qadam bosganlar.</p><div class="adbtns"><button class="adb ghost" data-act="mclose">Davom etish</button><button class="adb bad" data-act="finok">Yakunlash</button></div>','end');break;
    case'finok':modalClose();hFinish();break;
    case'cup':if(P&&P.cur&&P.cur.stage==='pick')pickCup(+v);break;
    case'qo':if(P&&P.cur&&P.cur.qcb)P.cur.qcb(+v);break;
    case'fr':pickFruit(+v);break;case'tb':wsTap(+v);break;case'tbu':wsUndo();break;case'tbr':wsReset();break;case'jt':jzTap(+v);break;case'ly':pickLiar(+v);break;
    case'tf':tfAns(+v);break;
    case'pq':prSel(+v);break;case'pa':prAns(+v);break;case'pgo':prSubmit();break;
    case'tl':wdTile(+v);break;case'sl':wdSlot(+v);break;
    case'wclr':if(P&&P.cur&&!P.cur.sub){P.cur.fill=[];wdRender()}break;case'wgo':wdSubmit();break;
    case'retryans':if(P&&P.cur&&P.cur.msg){P.wait={n:0};send(P.cur.msg);pHello();var l=$('#adwait');if(l)l.innerHTML='<div class="adspin sm"></div> Tekshirilmoqda…'}break;
    case'share':if(H){var url=joinUrl();if(navigator.share&&/Android|iPhone|iPad/i.test(navigator.userAgent||''))navigator.share({title:'Sarguzasht',url:url}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){say('Havola nusxalandi')},function(){say(url)});else say(url)}break;
    case'retry':if(P){var s={pin:P.pin,pid:P.pid,n:P.n,a:P.a};netClose();clearInterval(P.hl);P=null;pResume(s)}break}}

/* ===== ochiq API ===== */
window.Adventure={host:host,join:function(s){setTimeout(function(){join(s)},0)},active:function(){return !!(H||P)},open:function(){if(H||P)openOv()},
  _t:{ckShape:ckShape,wsGen:wsGen,wsSolve:wsSolve,mkPerm:mkPerm,usable:usable,opts4:opts4,toks:toks,mkCells:mkCells,mkSwaps:mkSwaps,trackPos:trackPos,feat:feat,standings:standings,needN:needN,myRank:myRank,layout:layout,pathD:pathD}};
function boot(){if(H||P)return;var other=['LiveQuiz','League','TeamRace','CwRoom','WsRoom'];for(var i=0;i<other.length;i++){var o=window[other[i]];if(o&&o.active&&o.active())return}
  var h=ls(LSH),p=ls(LSP);
  if(h&&h.pin&&h.ph!=='fin'&&Date.now()-h.ts<STALE){H=h;hBoot();return}else if(h)lsDel(LSH);
  if(p&&p.pin&&Date.now()-p.ts<STALE){pResume(p);return}else if(p)lsDel(LSP)}
if(typeof document!=='undefined'&&document.body)setTimeout(boot,500);

/* ===== uslublar ===== */
function pine(x,y,s,f){return '<g transform="translate('+x+' '+y+') scale('+s+')" fill="'+f+'"><path d="M0 -170 L30 -105 H17 L40 -52 H22 L48 0 H-48 L-22 -52 H-40 L-17 -105 H-30 Z"/><rect x="-6" y="-2" width="12" height="20"/></g>'}
function treeBg(f,w,h,list){var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'">';list.forEach(function(t){s+=pine(t[0],h-18,t[1],f)});return 'url("data:image/svg+xml,'+encodeURIComponent(s+'</svg>')+'")'}
var CSS=[
'.adx{position:fixed;inset:0;z-index:95;color:#fff;font-family:Nunito,system-ui,sans-serif;font-weight:700;background:linear-gradient(180deg,#07281A 0%,#0E3D26 48%,#1B6A3B 100%);overflow:hidden;-webkit-user-select:none;user-select:none}.adx[hidden]{display:none}.adx *{box-sizing:border-box;margin:0}:where(.adx button){font:inherit;color:inherit;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}',
'.adfx{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}.adtr1,.adtr2{position:absolute;left:0;right:0;bottom:0;background-repeat:repeat-x;background-position:0 100%}.adtr1{height:46%;background-size:420px auto;opacity:.5}.adtr2{height:34%;background-size:560px auto;opacity:.7}',
'.adfog{position:absolute;left:-25%;right:-25%;bottom:0;height:50%;background:radial-gradient(ellipse 40% 60% at 25% 100%,rgba(190,245,205,.20),transparent 70%),radial-gradient(ellipse 45% 55% at 75% 100%,rgba(190,245,205,.16),transparent 70%);animation:adfog 26s ease-in-out infinite alternate}',
'.adff u{position:absolute;width:5px;height:5px;border-radius:50%;background:#FFEE8A;box-shadow:0 0 8px 3px rgba(255,236,120,.65);animation:adfly 9s ease-in-out infinite}',
'.adm{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;padding:0 0 30px;z-index:2;-webkit-overflow-scrolling:touch}',
'.adt{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:8px;padding:10px 12px;background:rgba(5,32,19,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}.adt .sp{flex:1}',
'.adib{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.13);font-size:16px}.adpill{background:linear-gradient(135deg,#34B25F,#8CCB3F);color:#0B2A12;padding:5px 12px;border-radius:99px;font-size:12px;font-weight:900;letter-spacing:.04em;white-space:nowrap}.adchip{background:rgba(255,255,255,.14);padding:4px 11px;border-radius:99px;font-size:13px;white-space:nowrap;display:inline-block}.adchip b{font-weight:900}',
'.adc{max-width:980px;margin:0 auto;padding:14px 16px;display:flex;flex-direction:column;gap:14px;align-items:stretch}.adc.play{max-width:1560px}.adh{font:800 26px/1.1 "Baloo 2",Nunito,sans-serif;text-align:center;text-shadow:0 2px 0 rgba(0,0,0,.25)}.adh.big{font-size:clamp(28px,5vw,46px)}.admut{opacity:.75;text-align:center;font-size:14px}.admut.c{margin-top:-6px}',
'.adb{padding:14px 22px;border-radius:16px;background:linear-gradient(#3FA85F,#2C8A49);font-weight:800;font-size:16px;box-shadow:0 4px 0 #14502B}.adb:active{transform:translateY(2px);box-shadow:0 2px 0 #14502B}.adb.go{background:linear-gradient(#FFC93D,#F59A1B);color:#3A2200;box-shadow:0 4px 0 #A8600A}.adb.bad{background:#E0483F;box-shadow:0 4px 0 #8F2620}.adb.ghost{background:rgba(255,255,255,.14);box-shadow:none}.adb.sm{padding:6px 12px;font-size:13px;border-radius:12px}.adb:disabled{opacity:.45;cursor:default}',
/* kutish xonasi */
'.adjoin{display:flex;align-items:center;justify-content:center;gap:22px;flex-wrap:wrap}.adpin{display:grid;gap:6px;justify-items:center}.adpin small{opacity:.75;font-size:13px}.adpin b{font:800 clamp(40px,8vw,64px)/1 "Baloo 2";letter-spacing:.08em;text-shadow:0 3px 0 rgba(0,0,0,.3)}.adqr{width:150px;height:150px;background:#fff;border-radius:16px;padding:6px;display:grid;place-items:center;color:#12351F;font-size:11px;word-break:break-all}.adqr svg{width:100%;height:100%}',
'.adrules{display:grid;gap:6px;font-size:14px;text-align:center;background:rgba(0,0,0,.25);border:1px solid rgba(255,214,120,.25);border-radius:18px;padding:12px 14px;max-width:640px;margin:0 auto;width:100%}.adrules b{color:#FFD24A}.adrules.sm{font-size:13px;margin-top:6px}',
'.adset{display:grid;grid-template-columns:auto 1fr;gap:10px 14px;align-items:center;max-width:680px;margin:0 auto;width:100%;font-size:14px;background:rgba(0,0,0,.2);border-radius:18px;padding:14px}.adset label{opacity:.85;text-align:right}.seg{display:flex;gap:6px;flex-wrap:wrap}.seg button{padding:8px 13px;border-radius:12px;background:rgba(255,255,255,.12);font-weight:800;font-size:13px}.seg button.on{background:#FFC53D;color:#3F2E00}',
'@media(max-width:560px){.adset{grid-template-columns:1fr}.adset label{text-align:left;margin-top:4px}}',
'.adcnt{text-align:center;font-size:15px}.adcnt b{font-size:22px}.adgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:10px;justify-items:center}.adpt{display:grid;justify-items:center;gap:4px;font-size:12px;text-align:center;animation:adpop .35s}.adpt b{max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.adfoot{display:flex;justify-content:center;padding-top:6px}',
'.adcount{display:grid;justify-items:center;gap:12px;padding:40px 10px;text-align:center}.adnum{font:800 clamp(90px,22vw,200px)/1 "Baloo 2";color:#FFD24A;text-shadow:0 6px 0 rgba(0,0,0,.3),0 0 40px rgba(255,210,74,.5)}.adnum.pulse{animation:adnum .9s ease-out}.adnum.go{font-size:clamp(60px,14vw,130px);color:#9BF08A}',
'.adcd{display:grid;justify-items:center;gap:10px;text-align:center;padding:26px 20px}.adcd h2{font:800 24px "Baloo 2"}.adcd p{opacity:.85}.em{font-size:44px}.em.big{font-size:64px}.adme{display:grid;justify-items:center;gap:8px;font-size:18px}.adspin{width:44px;height:44px;border-radius:50%;border:5px solid rgba(255,255,255,.2);border-top-color:#FFD24A;animation:adrot .8s linear infinite}.adspin.sm{width:18px;height:18px;border-width:3px;display:inline-block;vertical-align:-4px}.adbtns{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}',
/* xarita (tashkilotchi) */
'.adlay{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:14px;align-items:start}@media(max-width:940px){.adlay{grid-template-columns:1fr}}',
'.admap{position:relative;width:100%;height:0;border-radius:26px;overflow:hidden;background:radial-gradient(120% 90% at 50% 0,#3E9A5A,#1E6139 70%);box-shadow:inset 0 0 0 3px rgba(255,255,255,.12),0 12px 30px rgba(0,0,0,.35)}.admapi{position:absolute;inset:0}.admsvg{position:absolute;inset:0;width:100%;height:100%}.admsvg text{font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}.adpulse{animation:adpulse 2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}',
'#adtoks{position:absolute;inset:0}.adtk{position:absolute;z-index:10;transform:translate(calc(-50% + var(--tk,44px)*var(--ox,0)),-72%);transition:left .95s cubic-bezier(.3,1.2,.5,1),top .95s cubic-bezier(.3,1.2,.5,1),opacity .4s;pointer-events:none;will-change:left,top}.adtk.off{opacity:0}.adtkb{display:block;position:relative}.adtkb.hop{animation:adhop .9s ease-out}',
'.adtk .jq-av{--s:var(--tk,44px)!important;border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.45)}.adtk.fin .jq-av{border-color:#FFD24A;box-shadow:0 0 0 3px rgba(255,210,74,.45),0 4px 10px rgba(0,0,0,.45)}',
'.adtn{display:none;position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:2px;background:rgba(0,0,0,.62);padding:1px 7px;border-radius:99px;font:800 12px Nunito;font-size:max(10px,calc(var(--tk,44px)*.26));white-space:nowrap;font-style:normal;max-width:130px;overflow:hidden;text-overflow:ellipsis}.adn .adtn{display:block}',
'.adbd{position:absolute;z-index:14;transform:translate(calc(var(--tk,44px)*.55),-150%);background:#FF7A3D;color:#fff;border-radius:99px;padding:1px 8px;font:800 13px Nunito;box-shadow:0 2px 6px rgba(0,0,0,.4)}',
'.adtick{margin-top:10px;padding:9px 14px;border-radius:14px;background:rgba(0,0,0,.3);font-size:15px;min-height:40px;opacity:0;transition:opacity .3s;border-left:4px solid #FFD24A}.adtick.on{opacity:1}.adtick.bad{border-left-color:#FF9A6B}.adtick em{font-style:normal;color:#FFD24A;font-weight:900}',
'.adleg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:13px;opacity:.92}.adleg span{display:inline-flex;align-items:center;gap:6px}.adleg i{width:24px;height:24px;border-radius:50%;display:inline-grid;place-items:center;font-style:normal;font-size:13px;border:2px solid rgba(255,255,255,.7)}',
'.adside{display:grid;gap:12px}.adcard{background:rgba(0,0,0,.28);border:1px solid rgba(255,214,120,.22);border-radius:20px;padding:12px 14px}.adcard h3{font:800 17px "Baloo 2";margin-bottom:8px}.adlist{list-style:none;padding:0;display:grid;gap:7px}.adlist li{display:flex;align-items:center;gap:8px;font-size:14px}.adlist li b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.adlist li em{font-style:normal;opacity:.85}.adlist .admd{font-size:20px;width:26px;text-align:center}',
'.adlist li.pop{animation:adpop .5s}.adempty{opacity:.65;font-size:13px}.adneed{font-size:12px;opacity:.8;border-top:1px dashed rgba(255,255,255,.25);padding-top:6px;margin-top:2px}.adlist.run .adrn{flex:1;min-width:0;display:grid;gap:3px}.adlist.run .adrn b{flex:none;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.adrn i{display:block;height:6px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden}.adrn u{display:block;height:100%;background:linear-gradient(90deg,#5BD17B,#C9F25A);border-radius:99px;transition:width .6s}',
/* o'yinchi: yuqori panel */
'.adprog{position:sticky;top:58px;z-index:4;padding:8px 14px 12px;background:rgba(5,32,19,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);max-width:560px;margin:0 auto}.adchips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.adchip.nx{background:rgba(255,210,74,.2)}',
'.adtrk{position:relative;height:12px;border-radius:99px;background:rgba(255,255,255,.16);margin:0 16px 0 4px}.adfill{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:linear-gradient(90deg,#5BD17B,#C9F25A);transition:width .9s cubic-bezier(.3,1.2,.5,1)}.admk{position:absolute;top:50%;transform:translate(-50%,-50%);transition:left .9s cubic-bezier(.3,1.2,.5,1)}.admk .jq-av{border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)}.adflag{position:absolute;right:-14px;top:-9px;text-decoration:none;font-size:22px}',
'.adbody{max-width:520px;margin:0 auto;padding:10px 14px 24px;display:grid;gap:12px}.adplace{display:flex;align-items:center;gap:10px;background:rgba(0,0,0,.26);border-radius:16px;padding:8px 14px}.adplace i{font-style:normal;font-size:30px}.adplace b{font:800 17px "Baloo 2";display:block}.adplace small{opacity:.8;font-size:12.5px;font-weight:700;display:block}',
'.adtm{height:10px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden}.adtm i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#FFD24A,#FF7A3D);transform-origin:left center;animation:adtm linear forwards}',
'.adq{font:800 clamp(18px,4.8vw,24px)/1.25 "Baloo 2",Nunito,sans-serif;text-align:center;color:#3B2A12;background:linear-gradient(#F9EDCB,#EBD6A0);border:3px solid #B88B4A;border-radius:18px;padding:16px 14px;box-shadow:0 6px 0 rgba(0,0,0,.25),inset 0 0 22px rgba(130,85,20,.2)}.adq.sm{font-size:clamp(16px,4.2vw,20px);padding:12px}',
'.adog{display:grid;gap:10px}.adop{display:flex;align-items:center;gap:12px;text-align:left;padding:15px;border-radius:16px;font-size:17px;font-weight:800;box-shadow:0 4px 0 rgba(0,0,0,.3);transition:transform .12s;border:2px solid rgba(255,255,255,.18)}.adop u{text-decoration:none;opacity:.85}.adop.o0{background:#C4472F}.adop.o1{background:#2B7BC4}.adop.o2{background:#B98010}.adop.o3{background:#2E9A60}.adop.sel{transform:scale(1.03);outline:4px solid #fff}.adop:active{transform:scale(.98)}.adop:disabled{cursor:default}.adop:disabled:not(.sel){opacity:.55}',
'.adwait{text-align:center;font-size:14px;opacity:.9;padding:6px}.adlost{background:rgba(224,72,63,.25);border-radius:12px;padding:8px 10px;font-size:13px}',
/* stakan */
'.adscene{position:relative;max-width:460px;margin:0 auto;width:100%;padding:4px 4px 0}.adscene.adq-in{animation:adpop .4s}.adhint{text-align:center;font:800 17px/1.2 "Baloo 2";min-height:50px;display:grid;place-items:center;padding:4px 8px}',
'.adcups{position:relative;z-index:1;height:196px;margin-top:40px}.adcw{position:absolute;bottom:0;left:0;width:calc(100%/var(--n,3));height:170px;display:flex;align-items:flex-end;justify-content:center;transform:translateX(calc(var(--s,0)*100%));transition:transform var(--ms,520ms) cubic-bezier(.45,.05,.3,1)}',
'.adcw::after{content:"";position:absolute;bottom:-4px;left:6%;right:6%;height:18px;background:radial-gradient(ellipse at center,rgba(0,0,0,.5),transparent 70%);z-index:0}',
'.adcup{position:relative;z-index:2;display:block;width:min(86%,104px);padding:0;transition:transform .5s cubic-bezier(.3,1.25,.5,1);cursor:default;outline:none;border:0;background:transparent!important;box-shadow:none;-webkit-appearance:none;appearance:none}.adcsv{display:block;width:100%;height:auto}',
'.adcw .advit{visibility:hidden;transition:visibility 0s .5s}.adcw.up .advit{visibility:visible;transition:none}',
'.advit{position:absolute;z-index:1;left:50%;bottom:10px;transform:translateX(-50%);width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:800 28px/1 "Baloo 2",Nunito,sans-serif;font-style:normal;color:#7A4A00;background:radial-gradient(circle at 35% 30%,#FFF6B0,#FFC93D 55%,#F29A12);box-shadow:0 0 18px 6px rgba(255,214,90,.7)}',
'.adcw.up .adcup{transform:translateY(-74%)}.adcw.glow .advit{animation:adglow .9s ease-in-out infinite alternate}.adcw.hf .adcup{animation:adhf var(--ms,520ms) ease-in-out}.adcw.hb .adcup{animation:adhb var(--ms,520ms) ease-in-out}.adcw.hf{z-index:3}',
'.adcups.pick .adcup{cursor:pointer;animation:adbob 1.1s ease-in-out infinite}.adcups.pick .adcw:nth-child(2) .adcup{animation-delay:-.35s}.adcups.pick .adcw:nth-child(3) .adcup{animation-delay:-.7s}.adcups.pick .adcw:nth-child(4) .adcup{animation-delay:-.2s}',
'.adlog{height:78px;margin:-30px 0 0;border-radius:18px 18px 22px 22px;position:relative;z-index:0;background:repeating-linear-gradient(90deg,rgba(0,0,0,.07) 0 2px,transparent 2px 16px),linear-gradient(#D9A266 0,#D9A266 44%,#9C6330 44%,#7C4A20 100%);box-shadow:0 10px 18px rgba(0,0,0,.35),inset 0 3px 0 rgba(255,255,255,.35)}.adlog::before{content:"";position:absolute;left:0;right:0;top:44%;height:3px;background:rgba(0,0,0,.25)}',
/* meva terish */
'.adorch{position:relative;width:100%;border-radius:22px;overflow:hidden;background:linear-gradient(#78C6EE 0,#C9EEFF 55%,#9AD36B 100%);box-shadow:0 6px 0 rgba(0,0,0,.28);display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:78px 12px 46px}.adtree{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-style:normal;font-size:84px;line-height:1;pointer-events:none}',
'.adfr{position:relative;display:flex;align-items:center;gap:8px;text-align:left;padding:10px 11px;min-height:64px;border-radius:16px;background:#fff;color:#3B2A12;font:800 15px/1.15 Nunito,sans-serif;box-shadow:0 5px 0 rgba(0,0,0,.2);border:2px solid #E8CBA0;animation:adsway 3.2s ease-in-out infinite;transform-origin:50% -10px}.adfr i{font-style:normal;font-size:28px;flex:0 0 auto}.adfr span{min-width:0;overflow-wrap:anywhere}',
'.adfr.sel{outline:4px solid #FF7A3D;transform:scale(1.05);z-index:5}.adfr.dim{opacity:.22;pointer-events:none}.adfr.gone{opacity:.4;pointer-events:none;filter:grayscale(.8)}.adgrass{position:absolute;left:0;right:0;bottom:0;height:30px;background:repeating-linear-gradient(90deg,#46A246 0 14px,#368C38 14px 28px);z-index:3;pointer-events:none}',
/* haqiqat tarozisi */
'.adtf{display:grid;gap:12px;justify-items:center}.adscale{font-size:58px;line-height:1;transform-origin:50% 90%}.adscale.l{animation:adtl .6s}.adscale.r{animation:adtr .6s}.adtfc{width:100%}.adtfc.in{animation:adslide .35s}.adtfs{background:linear-gradient(#F9EDCB,#EBD6A0);color:#3B2A12;border:3px solid #B88B4A;border-radius:18px;padding:14px;text-align:center;display:grid;gap:8px;box-shadow:0 6px 0 rgba(0,0,0,.25)}.adtfs small{opacity:.7;font-size:12px}.adtfs b{font:800 clamp(17px,4.4vw,21px)/1.25 "Baloo 2"}.adtfa{background:rgba(0,0,0,.08);border-radius:12px;padding:8px 10px;font-size:15px}.adtfa em{font-style:normal;font-weight:900;color:#7A2E00}',
'.adtfb{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%}.adbt{padding:18px 8px;border-radius:16px;font:800 18px "Baloo 2";box-shadow:0 5px 0 rgba(0,0,0,.3)}.adbt.yes{background:#2E9A60}.adbt.no{background:#C4472F}.adbt:active{transform:translateY(2px)}.addots{display:flex;gap:8px}.addots i{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.22)}.addots i.d{background:#5BD17B}.addots i.n{background:#FFD24A;transform:scale(1.25)}',
/* ko'prik */
'.adpr{display:grid;grid-template-columns:1fr 1fr;gap:10px}.adpcol{display:grid;gap:10px;align-content:start}.adpi{display:flex;align-items:flex-start;gap:8px;text-align:left;padding:10px;border-radius:14px;min-height:62px;background:rgba(255,255,255,.12);border:3px solid transparent;font-size:14px;line-height:1.2;transition:transform .12s}.adpi i{font-style:normal;font:800 15px "Baloo 2";min-width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.3);display:grid;place-items:center;flex:0 0 auto}.adpi span{min-width:0;overflow-wrap:anywhere}.adpi.q.sel{border-color:#FFD24A;background:rgba(255,210,74,.2);transform:scale(1.02)}',
'.adpi.pd.c0{border-color:#FF7A59;background:rgba(255,122,89,.22)}.adpi.pd.c0 i{background:#FF7A59}.adpi.pd.c1{border-color:#47B6FF;background:rgba(71,182,255,.22)}.adpi.pd.c1 i{background:#47B6FF}.adpi.pd.c2{border-color:#8FE06A;background:rgba(143,224,106,.22)}.adpi.pd.c2 i{background:#8FE06A;color:#12351F}.adprb{display:flex;gap:10px;justify-content:center}',
/* harflar */
'.adwd{display:flex;flex-wrap:wrap;gap:8px 18px;justify-content:center}.adwg{display:flex;gap:5px}.adsl{width:38px;height:46px;border-radius:10px;background:rgba(0,0,0,.3);border:2px dashed rgba(255,255,255,.35);font:800 22px "Baloo 2";color:#3B2A12}.adsl.f{background:linear-gradient(#F9EDCB,#EBD6A0);border:2px solid #B88B4A;animation:adpop .2s}',
'.adtiles{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.adtl{min-width:46px;height:52px;padding:0 10px;border-radius:12px;background:linear-gradient(#FFC93D,#F59A1B);color:#3A2200;font:800 24px "Baloo 2";box-shadow:0 4px 0 #A8600A}.adtl:active{transform:translateY(2px)}.adtl.used{opacity:.25;box-shadow:none}',
/* natija */
'.adres{display:grid;justify-items:center;gap:8px;text-align:center;padding:26px 16px;border-radius:24px;background:rgba(0,0,0,.28);border:2px solid rgba(255,255,255,.16);animation:adpop .4s}.adres.ok{border-color:rgba(124,230,140,.6);box-shadow:0 0 34px rgba(110,230,130,.25)}.adres.bad{border-color:rgba(255,170,110,.5)}.adre{font-size:70px;line-height:1}.adres h2{font:800 34px "Baloo 2";color:#FFD24A}.adres .t{font-size:18px;font-weight:800}.adres .s{opacity:.85;font-size:15px}.adstp{display:flex;gap:6px;font-size:26px;margin-top:4px}.adstp span{animation:adstep .6s both}',
'.adrow{display:flex;align-items:center;gap:10px;background:rgba(0,0,0,.26);border-radius:14px;padding:8px 12px}.adrow.me{background:rgba(255,210,74,.22);outline:2px solid rgba(255,210,74,.6)}.adrow.gone{opacity:.55}.adrow .n{font:800 18px "Baloo 2";min-width:26px;text-align:center}.adrow b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.adrow .st{font-size:13px;opacity:.9}.adrow em{font-style:normal;font-size:13px;opacity:.85}.adtable{display:grid;gap:7px;max-width:640px;margin:0 auto;width:100%}.adsep{text-align:center;opacity:.6}',
/* podium */
'.adpod{display:flex;align-items:flex-end;justify-content:center;gap:12px;min-height:300px;margin-top:6px}.adpc{width:min(230px,31%);min-width:112px;background:rgba(0,0,0,.28);border:2px solid var(--c,#E7C873);border-radius:22px 22px 0 0;padding:10px 8px 0;display:grid;justify-items:center;gap:6px;text-align:center;visibility:hidden;opacity:0;transform:translateY(90px)}.adpc.on{visibility:visible;opacity:1;transform:none;transition:transform .8s cubic-bezier(.2,1.4,.4,1),opacity .4s}',
'.adpc.p1{--c:#F2B01E;box-shadow:0 0 40px rgba(242,176,30,.45)}.adpc.p2{--c:#C9D0D9}.adpc.p3{--c:#D58F55}.adpc b{font:800 18px "Baloo 2";max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.adpc em{font-style:normal;font-size:14px;opacity:.9}.adpm{font-size:40px;line-height:1}.adpc.p1 .adpm{font-size:54px}',
'.adbar{width:calc(100% + 16px);margin:6px -8px 0;background:var(--c);color:#12351F;font:800 32px "Baloo 2";padding:8px 0}.adpc.p1 .adbar{padding:30px 0}.adpc.p2 .adbar{padding:18px 0}.adpc.p3 .adbar{padding:8px 0}',
'.adcf{position:absolute;inset:0;pointer-events:none;overflow:hidden;display:none}.adm.win .adcf{display:block}.adcf i{position:absolute;top:-30px;font-style:normal;font-size:30px;animation:adfall2 4.2s linear infinite}',
/* yangi topshiriqlar */
'.adliar{display:grid;gap:10px}.adlr{display:flex;gap:10px;align-items:flex-start;text-align:left;padding:12px;border-radius:16px;background:rgba(255,255,255,.12);border:3px solid transparent;box-shadow:0 4px 0 rgba(0,0,0,.25);transition:transform .12s}.adlr i{font-style:normal;font:800 15px "Baloo 2";min-width:26px;height:26px;border-radius:50%;background:rgba(0,0,0,.3);display:grid;place-items:center;flex:0 0 auto}.adlr span{min-width:0;display:block;overflow-wrap:anywhere}.adlr b{display:block;font-size:14.5px;line-height:1.25}.adlr em{display:block;margin-top:4px;font-style:normal;color:#FFD24A;font-size:15px;font-weight:800}.adlr.sel{border-color:#FF7A3D;background:rgba(255,122,61,.22);transform:scale(1.02)}.adlr.dim{opacity:.3;pointer-events:none}.adlr:active{transform:scale(.98)}',
'.admem{display:grid;gap:10px}.adms{display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:16px;background:linear-gradient(#F9EDCB,#EBD6A0);color:#3B2A12;border:3px solid #B88B4A;box-shadow:0 5px 0 rgba(0,0,0,.25);animation:adpop .4s both}.adms i{font-style:normal;font:800 15px "Baloo 2";min-width:26px;height:26px;border-radius:50%;background:rgba(59,42,18,.15);display:grid;place-items:center;flex:0 0 auto}.adms span{min-width:0;display:block;overflow-wrap:anywhere}.adms b{display:block;font-size:15px;line-height:1.25}.adms em{display:block;margin-top:3px;font-style:normal;font-weight:900;color:#7A2E00;font-size:16px}',
'.adwolf{position:relative;height:48px;border-radius:14px;background:rgba(0,0,0,.28);overflow:hidden}.adwc{position:absolute;right:10px;top:50%;margin-top:-17px;font-style:normal;font-size:30px}.adww{position:absolute;left:6px;top:50%;margin-top:-19px;font-style:normal;font-size:34px;display:block;transform:scaleX(-1);animation:adwolf linear forwards}@keyframes adwolf{to{left:calc(100% - 82px)}}',
'.adcool{margin-top:6px;padding:8px 14px;border-radius:12px;background:rgba(255,170,110,.18);font-size:14px}.adcool b{color:#FFD24A;font-size:18px}',
/* mahorat topshiriqlari */
'.adgok{text-align:center;font:800 22px "Baloo 2";padding:30px 10px;border-radius:18px;background:rgba(124,230,140,.18);animation:adpop .4s}.adgok.bad{background:rgba(255,140,100,.2)}',
'.adtubes{display:flex;flex-wrap:wrap;gap:22px 12px;justify-content:center;padding:22px 4px 8px}.adtube{position:relative;width:46px;height:150px;border-radius:8px 8px 23px 23px;background:rgba(255,255,255,.12)!important;border:3px solid rgba(255,255,255,.55);display:flex;flex-direction:column-reverse;padding:3px;gap:2px;transition:transform .2s;cursor:pointer}.adtube.sel{transform:translateY(-16px);border-color:#FFD24A}.adtube i{display:block;flex:0 0 calc(25% - 2px);border-radius:5px;box-shadow:inset 0 3px 0 rgba(255,255,255,.35)}',
'.adckh{text-align:center;font-size:24px;letter-spacing:6px;margin-bottom:6px;min-height:30px}.adck{width:100%;max-width:340px;aspect-ratio:1;display:block;margin:0 auto 6px;touch-action:none;border-radius:50%;cursor:crosshair}',
'.adjrow{display:flex;align-items:center;gap:12px;margin-bottom:10px}.adjprev{width:84px;height:84px;flex:0 0 auto;border-radius:12px;background-size:cover;border:3px solid #fff}.adjrow .admut{text-align:left}.adjb{position:relative;width:100%;max-width:340px;aspect-ratio:1;margin:0 auto;border-radius:14px;overflow:hidden;box-shadow:0 8px 0 rgba(0,0,0,.3)}.adjt{position:absolute;padding:0;border:0;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.6);transition:left .28s,top .28s;cursor:pointer}.adjt.sel{outline:4px solid #FFD24A;outline-offset:-4px;z-index:2}',
/* modal */
'.admod{position:absolute;inset:0;z-index:20;background:rgba(2,16,9,.62);display:grid;place-items:center;padding:20px}.admod[hidden]{display:none}.admb{background:#12351F;border:2px solid rgba(255,214,120,.3);border-radius:22px;padding:22px;max-width:370px;width:100%;display:grid;gap:12px;text-align:center}.admb h3{font:800 22px "Baloo 2"}.admb p{opacity:.85;font-size:14px}.adconn{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);z-index:30;background:#E0A100;color:#2B1F00;padding:8px 14px;border-radius:12px;font-size:13px}.adconn[hidden]{display:none}',
'.adx.cupmode{background:radial-gradient(90% 60% at 50% 38%,#6D5BE0 0,#3B2FA0 55%,#241A6B 100%)}.adx.cupmode .adfx{opacity:0}.adx.cupmode .adt,.adx.cupmode .adprog{background:rgba(28,18,92,.72)}.adx.cupmode .adplace{background:rgba(255,255,255,.12)}',
'.adq{color:#23245A;background:#fff;border:0;border-radius:20px;box-shadow:0 8px 0 rgba(20,10,70,.28)}.adtfs{color:#23245A;background:#fff;border:0;box-shadow:0 8px 0 rgba(0,0,0,.25)}.adtfa{background:#EEF0FF}.adtfa em{color:#5B34D6}',
/* animatsiyalar */
'@keyframes adpop{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}@keyframes adrot{to{transform:rotate(1turn)}}@keyframes adtm{to{transform:scaleX(0)}}@keyframes adfog{to{transform:translateX(9%)}}@keyframes adfly{0%,100%{transform:translate(0,0);opacity:.2}25%{transform:translate(22px,-26px);opacity:1}50%{transform:translate(-14px,-48px);opacity:.35}75%{transform:translate(18px,-20px);opacity:1}}',
'@keyframes adnum{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}@keyframes adhop{0%,100%{transform:translateY(0)}40%{transform:translateY(-26%) scale(1.1)}}@keyframes adpulse{50%{transform:scale(1.16);opacity:.25}}',
'@keyframes adhf{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-7px) scale(1.1)}}@keyframes adhb{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(12px) scale(.93)}}@keyframes adbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes adglow{to{transform:translateX(-50%) scale(1.18);filter:drop-shadow(0 0 18px #FFE27A)}}',
'@keyframes adsway{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}@keyframes adtl{30%{transform:rotate(-16deg)}70%{transform:rotate(8deg)}}@keyframes adtr{30%{transform:rotate(16deg)}70%{transform:rotate(-8deg)}}@keyframes adslide{from{transform:translateX(26px);opacity:0}to{transform:none;opacity:1}}@keyframes adstep{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}@keyframes adfall2{to{transform:translateY(110vh) rotate(360deg)}}',
'@media(prefers-reduced-motion:reduce){.adfx *,.adnum,.adtk .adtkb,.adstp span,.adscale,.adcups.pick .adcup,.adcw.glow .advit{animation:none!important}.adtk{transition-duration:.01s}}'
].join('');
})();
