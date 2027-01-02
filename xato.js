/* Metodify — "Xatoni top" xonasi. Supabase Realtime Broadcast (boshqa jonli xonalar bilan bir xil kanal: idlive-PIN).
   Bosqich: kitob sahifasida matn → xato gapni belgilash → to‘g‘ri variantni tanlash (Kahoot uslubida rangli tugmalar).
   Yakka (o‘zim) va xona (sinf bilan) rejimlari. live.js, lobby.js'dan keyin yuklanadi. Yaratish/tahrirlash: xato-make.js (kerak bo‘lganda yuklanadi). */
(function(){
'use strict';
if(window.XatoRoom)return;
var LSH='idXtHost',LSP='idXtPlayer',MAXP=200,STALE=3*3600*1000,TOPN=20;

/* ===== yordamchilar ===== */
function $(s,r){return (r||document).querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ls(k){try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch(e){return null}}
function lsSet(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function lsDel(k){try{sessionStorage.removeItem(k)}catch(e){}}
function cleanName(s){s=String(s||'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,20);return s||'Ishtirokchi'}
function LQ(){return window.LiveQuiz||{}}
function say(m){if(LQ().say)LQ().say(m)}
function av(a,s,n){return LQ().av?LQ().av(a,s,n,true):'<span class="jq-av" style="--s:'+s+'px;background:#4B6BFF"><span class="jq-av-initial">'+esc(String(n||'?').charAt(0))+'</span></span>'}
function obs(r){if(LQ().observe&&r)LQ().observe(r)}
function pinFmt(p){return p.slice(0,3)+' '+p.slice(3)}
function clone(o){return JSON.parse(JSON.stringify(o))}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function tfmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
function otherActive(){return (window.Adventure&&window.Adventure.active&&window.Adventure.active())||(LQ().active&&LQ().active())||(window.League&&window.League.active&&window.League.active())||(window.TeamRace&&window.TeamRace.active&&window.TeamRace.active())||(window.CwRoom&&window.CwRoom.active&&window.CwRoom.active())||(window.WsRoom&&window.WsRoom.active&&window.WsRoom.active())}
function boom(n){if(window.confetti)try{confetti(innerWidth/2,innerHeight*.3,n||40)}catch(e){}}
function countUp(el,to,dur){if(!el)return;var t0=Date.now();(function st(){var k=Math.min(1,(Date.now()-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=String(Math.round(to*e));if(k<1&&document.body.contains(el))requestAnimationFrame(st)})()}

/* ===== bosqichlarni tayyorlash ===== */
/* xt: [{title,s:[gaplar],bad,right,w:[noto‘g‘ri variantlar]}] → o: aralashtirilgan variantlar (to‘g‘ri + noto‘g‘rilar + asl xato gap) */
function prep(xt){return (xt||[]).filter(function(x){return x&&Array.isArray(x.s)&&x.s.length>=2&&x.bad>=0&&x.bad<x.s.length&&String(x.right||'').trim()}).map(function(x){
  var right=String(x.right).trim(),seen={},rest=[];seen[right]=1;
  (x.w||[]).concat([x.s[x.bad]]).forEach(function(t){t=String(t||'').trim();if(t&&!seen[t]){seen[t]=1;rest.push(t)}});
  return{t:String(x.title||''),s:x.s.map(String),bad:x.bad,right:right,o:shuffle([right].concat(rest.slice(0,3)))}})}
function stPts(ms,ql){var k=Math.max(0,Math.min(1,ms/Math.max(1,ql)));return Math.round(500*(1-.5*k))}

/* ===== tarmoq ===== */
var NET={ch:null,ok:false};
function netOpen(pin,onMsg,onSt,ready){netClose();var sb=window.sb;if(!sb||!sb.channel)return false;
  var ch=ready||sb.channel('idlive-'+pin,{config:{broadcast:{self:false,ack:false}}});
  ch.on('broadcast',{event:'m'},function(e){try{if(NET.ch===ch)onMsg(e.payload||{})}catch(err){console.warn('xato',err)}});
  if(window.Watch)window.Watch.tap(ch,{get:function(){return{H:H,P:P}},drop:function(id){hMsg({t:'bye',p:id})},leave:function(msg){leave(msg)}});
  NET.ch=ch;
  /* live.js allaqachon ulagan kanal: qayta obuna bo‘lmasdan darhol ishlatiladi */
  if(ready){NET.ok=true;onSt('SUBSCRIBED');return true}
  ch.subscribe(function(s){if(NET.ch!==ch)return;NET.ok=s==='SUBSCRIBED';onSt(s)});return true}
function netClose(d){var ch=NET.ch;NET.ch=null;NET.ok=false;if(!ch)return;setTimeout(function(){try{window.sb.removeChannel(ch)}catch(e){}},d||0)}
function send(p){var ch=NET.ch;if(!ch)return;if(ch.state?ch.state!=='joined':!NET.ok)return;try{var r=ch.send({type:'broadcast',event:'m',payload:p});if(r&&r.catch)r.catch(function(){})}catch(e){}}

/* ===== oyna ===== */
var R=null,M=null,H=null,P=null,SO=null,CH=null,HT=0,TMR=[];
function after(ms,fn){var t=setTimeout(fn,ms);TMR.push(t);return t}
function clearTMR(){TMR.forEach(clearTimeout);TMR=[]}
function mount(){if(R)return;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  R=document.createElement('div');R.className='xtr';R.hidden=true;R.setAttribute('role','dialog');R.setAttribute('aria-label','Xatoni top');
  R.innerHTML='<div class="xt-m" id="xtm"></div><div class="xt-mod" id="xtmod" hidden></div><div class="xt-conn" id="xtconn" hidden>⚠️ Aloqa uzildi — qayta ulanmoqda…</div>';
  document.body.appendChild(R);M=$('#xtm');R.addEventListener('click',onClick)}
function openOv(){mount();R.hidden=false;document.body.style.overflow='hidden';if(window.idOv)window.idOv.open(xtBack)}
function closeOv(){if(R)R.hidden=true;document.body.style.overflow='';if(window.idOv)window.idOv.close(xtBack)}
function xtBack(){if(!R||R.hidden)return false;var m=$('#xtmod');if(m&&!m.hidden){modalClose();return true}
  if(H||P||SO){askExit();return true}CH=null;R.hidden=true;document.body.style.overflow='';return false}
function view(h){mount();M.innerHTML=h;obs(M)}
function modal(h,k){var m=$('#xtmod');m.dataset.k=k||'';m.innerHTML='<div class="xt-mb">'+h+'</div>';m.hidden=false}
function modalClose(){var m=$('#xtmod');if(m){m.hidden=true;m.innerHTML='';m.dataset.k=''}}
function conn(bad){var c=$('#xtconn');if(c)c.hidden=!bad}
var PILL='<span class="xt-pill">🧐 XATONI TOP</span>';
function topbar(extra){return '<div class="xt-t"><button class="xt-ib" data-act="exit" aria-label="Chiqish">✕</button>'+PILL+(extra||'')+'<span class="sp"></span>'+(H?'<button class="xt-ib" data-act="fs" aria-label="To‘liq ekran" title="To‘liq ekran (proyektor uchun)">⛶</button>':'')+'</div>'}
function joinUrl(){return location.origin+'/join#j='+H.pin}
function qr(text){var b=$('#xtqr');if(!b)return;
  function go(){try{var q=window.qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),d='';for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';b.innerHTML='<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges"><path d="'+d+'" fill="#111"/></svg>'}catch(e){b.textContent=text}}
  if(window.qrcode)go();else b.textContent=text}
function leave(msg){clearTMR();clearInterval(HT);clearInterval(SOT);try{if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(x){}
  if(H){send({t:'end'});H=null;lsDel(LSH)}
  if(P){send({t:'bye',p:P.pid});clearInterval(P.hl);clearInterval(P.pi);P=null;lsDel(LSP)}
  SO=null;netClose(350);modalClose();closeOv();if(msg)say(msg)}
function askExit(){if(!(H||P||SO))return;if($('#xtmod').dataset.k==='exit')return;
  modal('<div class="em">⚠️</div><h3>'+(H?'Xonani yopasizmi?':P?'Xonadan chiqasizmi?':'Chiqasizmi?')+'</h3><p>'+(H?'O‘yin hamma ishtirokchilar uchun to‘xtaydi.':P?'Siz xonadan chiqib ketasiz.':'Natijalar saqlanmaydi.')+'</p><div class="xt-btns"><button class="xt-b ghost" data-act="mclose">Qolish</button><button class="xt-b bad" data-act="exitok">'+(H?'Yopish':'Chiqish')+'</button></div>','exit')}

/* ===== KITOB va TUGMALAR (hamma rejimlarda bir xil) ===== */
var TC=[['#FF3B5C','#B81E3A','▲'],['#2D7BFF','#1A4FB8','◆'],['#FFB400','#B07A00','●'],['#1FCB8A','#0E8F62','■']];
/* o: {sel, rev:{bad,right}, live:true (bosiladigan), big:true (proyektor)} */
function bookHtml(q,k,N,o){o=o||{};var rev=o.rev,h='<article class="xt-book'+(o.big?' big':'')+(rev?' rev':'')+'"><header><span class="xt-no">'+(k+1)+'</span><b>'+esc(q.t||'Matn')+'</b><em>'+(k+1)+' / '+N+'</em></header><p class="xt-tx">';
  q.s.forEach(function(s,i){
    if(rev&&i===rev.bad){h+='<span class="xs wrong"><s>'+esc(s)+'</s></span> <span class="xs right">'+esc(rev.right)+'</span> ';return}
    var c='xs'+(o.sel===i?' sel':'')+(o.live?' tap':'');
    h+='<span class="'+c+'"'+(o.live?' role="button" tabindex="0" data-i="'+i+'"':'')+'>'+esc(s)+'</span> '});
  return h+'</p></article>'}
function tilesHtml(q,o){o=o||{};var rev=o.rev,oc=o.oc;
  return '<div class="xt-tiles'+(o.big?' big':'')+'">'+q.o.map(function(t,i){var c=TC[i%4],cls='xt-tile';
    if(rev){cls+=t===rev.right?' ok':(o.pick===t?' no':' dim')}else if(o.pick!=null&&o.pick!==t)cls+=' dim';
    return '<button class="'+cls+'" style="--c:'+c[0]+';--d:'+c[1]+'" data-o="'+i+'"'+(o.live&&!rev?'':' disabled')+'><i>'+c[2]+'</i><span>'+esc(t)+'</span>'+(oc?'<u>'+(oc[i]||0)+'</u>':'')+(rev&&t===rev.right?'<b class="mk">✓</b>':'')+'</button>'}).join('')+'</div>'}
var MED=['🥇','🥈','🥉'];
function rankRows(rows){return rows.slice().sort(function(a,b){return((b[4]||0)-(a[4]||0))||(a[0]-b[0])})}
function rowHtml(r,k,me,hot){
  return '<div class="xt-row'+(r[3]?' gone':'')+(r[0]===me?' me':'')+(hot?' hot':'')+(k<3?' top'+(k+1):'')+'" style="--k:'+Math.min(k,12)+'"><span class="xt-rk">'+(k<3?MED[k]:(k+1))+'</span>'+av(r[2],38,r[1])+'<div class="xt-rb"><b>'+esc(r[1])+(r[0]===me?' <span class="you">siz</span>':'')+'</b></div><div class="xt-rn"><em>'+(r[4]||0)+'</em><small>ball</small></div>'+(r[5]>0?'<div class="xt-gain">+'+r[5]+'</div>':'')+'</div>'}
function boardHtml(ros,me,vis,n){var rk=rankRows(ros.filter(function(r){return !r[3]||r[4]>0}));
  if(!rk.length)return '<p class="xt-mut">Hali natija yo‘q</p>';
  var hide=vis===0,lim=n||rk.length;
  return rk.slice(0,lim).map(function(r,k){if(hide&&k>=3&&r[0]!==me)return '';return rowHtml(r,k,me)}).join('')+(hide?'<p class="xt-mut">Tashkilotchi faqat birinchi 3 tani ko‘rsatmoqda</p>':'')}
function podHtml(ros,me){var rk=rankRows(ros.filter(function(r){return !r[3]||r[4]>0}));
  return [rk[1],rk[0],rk[2]].filter(Boolean).map(function(r){var pl=rk.indexOf(r)+1;return '<div class="xt-pc p'+pl+'" style="--k:'+(pl===1?2:pl===2?0:1)+'"><span class="md">'+MED[pl-1]+'</span>'+av(r[2],pl===1?76:58,r[1])+'<b>'+esc(r[1])+(r[0]===me?' <span class="you">siz</span>':'')+'</b><em data-cu="'+(r[4]||0)+'">0</em><small>ball</small></div>'}).join('')}
function runCu(root,instant){[].slice.call((root||document).querySelectorAll('[data-cu]')).forEach(function(e){if(instant)e.textContent=String(Math.round(+e.dataset.cu));else countUp(e,+e.dataset.cu,1200)})}
var STX=[['😴','Javob bermadingiz'],['🔍','Xato gapni topa olmadingiz'],['🤔','Gapni topdingiz, to‘g‘risini topa olmadingiz'],['🎉','Ikkalasi ham to‘g‘ri!']];
function resultHtml(st,gain){var s=STX[st]||STX[0];return '<div class="xt-res s'+st+'"><span class="ri">'+s[0]+'</span><div><b>'+s[1]+'</b><small>'+(gain>0?'+'+gain+' ball':'Bu safar ball yo‘q')+'</small></div></div>'}
function timerHtml(id){return '<div class="xt-tb"><i id="'+id+'b"></i></div>'}

/* ===== TANLOV: yakka yoki xona ===== */
function choose(l){
  if(!l||!l.xt||!prep(l.xt).length){say('Bu materialda bosqichlar topilmadi');return}
  if(H||P||SO){openOv();return}
  if(otherActive()){if(LQ().open)LQ().open();return}
  openOv();
  view(topbar()+'<div class="xt-c"><h2 class="xt-h">'+esc(l.title||'Xatoni top')+'</h2><p class="xt-mut c">Qanday o‘tkazamiz?</p><div class="xt-opts">'+
    '<button class="xt-opt" data-act="solo"><span class="oi">📖</span><span><b>O‘zim yechaman</b><small>Xonasiz — matnni o‘qib, xatoni o‘zim topaman</small></span></button>'+
    '<button class="xt-opt big" data-act="room"><span class="oi">👥</span><span><b>Sinfda birgalikda</b><small>Xona ochiladi, o‘quvchilar telefondan qo‘shiladi. Hamma bir vaqtda o‘qiydi, xatoni topadi va reyting jonli yangilanadi</small></span></button></div></div>');
  CH=l}

/* ===== TASHKILOTCHI ===== */
function hostRoom(l){
  if(!window.sb||!window.sb.channel){say('Jonli rejim uchun internet kerak');return}
  var st=prep(l.xt);if(!st.length){say('Bosqichlar topilmadi');return}
  H={v:1,pin:String(100000+Math.floor(Math.random()*900000)),title:l.title||'Xatoni top',st:st,N:st.length,lim:60,late:1,vis:1,ph:'lobby',k:-1,pl:{},n:0,ts:Date.now(),dl:0,pz:null,ql:0,rv:null};
  hBoot()}
function hBoot(){openOv();
  netOpen(H.pin,hMsg,function(s){var bad=s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED';conn(bad);if(s==='SUBSCRIBED')bcast()});
  persist(1);hRender();
  clearInterval(HT);var hb=0;HT=setInterval(function(){if(!H)return;hb++;if(H.ph==='play'){hTick();if(hb%6===0)send({t:'h',ph:H.ph,k:H.k,rem:hRem(),pz:H.pz!=null?1:0})}else if(hb%12===0)send({t:'h',ph:H.ph,k:H.k,rem:0,pz:0})},500)}
var persT=0;function persist(now){if(!H)return;clearTimeout(persT);if(now){H.ts=Date.now();lsSet(LSH,H)}else persT=setTimeout(function(){if(H){H.ts=Date.now();lsSet(LSH,H)}},300)}
function plist(){return Object.keys(H.pl).map(function(k){return H.pl[k]}).sort(function(a,b){return a.i-b.i})}
function ros(){return plist().map(function(p){return[p.i,p.n,p.a,p.gone?1:0,p.pts||0,p.gain||0,p.st||0,p.dn?1:0]})}
function remMs(){if(H.ph!=='play')return 0;return H.pz!=null?H.pz:Math.max(0,H.dl-Date.now())}
function hRem(){return Math.ceil(remMs()/1000)}
function elapsed(){return H.ql-remMs()}
function curQ(){return H.st[H.k]}
function snap(){var q=curQ(),s={ph:H.ph,ttl:H.title,N:H.N,k:H.k,ros:ros(),lim:H.lim,rem:hRem(),pz:H.pz!=null?1:0,late:H.late===0?0:1,vis:H.vis===0?0:1};
  if((H.ph==='play'||H.ph==='reveal')&&q){s.q={t:q.t,s:q.s,o:q.o};if(H.ph==='reveal'&&H.rv)s.rv=H.rv}return s}
function mine(p){return{f:p.f>=0?p.f:-1,fok:p.fok?1:0,o:p.o==null?null:p.o}}
function resetAns(p){p.f=-1;p.ft=0;p.fok=0;p.o=null;p.ot=0;p.ook=0;p.dn=0}
var bT=0;function bcast(){if(!H||bT)return;bT=setTimeout(function(){bT=0;if(H)send(Object.assign({t:'s'},snap()))},220)}
function dirty(){bcast();if(H&&H.ph==='lobby')hLobbyUpdate();else if(H&&H.ph==='play')hPlayUpdate();persist()}
function hMsg(m){if(!H||!m)return;
  if(m.t==='hi'&&window.Watch&&window.Watch.banned(H.pin,String(m.p||'')))return;
  if(m.t==='hi'){var id=String(m.p||'');if(id.length<6||id.length>20)return;var p=H.pl[id],nm=cleanName(m.n),a=m.a==null?-1:+m.a;
    if(!p){if(H.ph==='fin'){send({t:'deny',to:id,why:'fin'});return}
      if(H.ph!=='lobby'&&H.late===0){send({t:'deny',to:id,why:'late'});return}
      if(Object.keys(H.pl).length>=MAXP){send({t:'deny',to:id,why:'full'});return}
      p=H.pl[id]={id:id,i:++H.n,n:nm,a:a,pts:0,gain:0,st:0};resetAns(p);dirty()}
    else{if(p.n!==nm||p.a!==a){p.n=nm;p.a=a;dirty()}if(p.gone){p.gone=false;dirty()}}
    if(m.xt)send(Object.assign({t:'s',to:id,you:p.i,my:mine(p)},snap()));else send({t:'xt',to:id});
    persist()}
  else if(m.t==='f'){var p2=H.pl[m.p];if(!p2||H.ph!=='play'||H.pz!=null||+m.k!==H.k)return;
    if(p2.f>=0){send({t:'fr',to:p2.id,k:H.k,ok:p2.fok?1:0});return}
    var q=curQ(),i=+m.i;if(!(i>=0&&i<q.s.length))return;
    p2.f=i;p2.ft=elapsed();p2.fok=i===q.bad?1:0;if(!p2.fok)p2.dn=1;
    send({t:'fr',to:p2.id,k:H.k,ok:p2.fok});hPlayUpdate();persist();hAllDone()}
  else if(m.t==='o'){var p3=H.pl[m.p];if(!p3||H.ph!=='play'||H.pz!=null||+m.k!==H.k||!p3.fok||p3.o!=null)return;
    var q2=curQ(),tx=String(m.o==null?'':m.o);if(q2.o.indexOf(tx)<0)return;
    p3.o=tx;p3.ot=elapsed();p3.ook=tx===q2.right?1:0;p3.dn=1;hPlayUpdate();persist();hAllDone()}
  else if(m.t==='bye'){var z=H.pl[m.p];if(z){if(H.ph==='lobby')delete H.pl[m.p];else z.gone=true;dirty()}}}
function allDoneNow(){if(!H||H.ph!=='play')return false;var l=plist().filter(function(p){return!p.gone});return !!l.length&&l.every(function(p){return p.dn})}
function hAllDone(){if(allDoneNow())after(1200,function(){if(allDoneNow()&&H.pz==null)hReveal()})}
function hStart(){if(!H||H.ph!=='lobby')return;
  Object.keys(H.pl).forEach(function(k){if(H.pl[k].gone)delete H.pl[k]});
  if(plist().length<1){say('Kamida 1 ishtirokchi kerak');return}
  plist().forEach(function(p){p.pts=0;p.gain=0;p.st=0});hStage(0)}
function hStage(k){H.k=k;H.ph='play';H.ql=H.lim*1000;H.dl=Date.now()+H.ql;H.pz=null;H.rv=null;
  plist().forEach(function(p){resetAns(p);p.gain=0;p.st=0});persist(1);send(Object.assign({t:'s'},snap()));hRender()}
function hReveal(){if(!H||H.ph!=='play')return;var q=curQ(),found=0,fixed=0,ans=0,oc=q.o.map(function(){return 0});
  plist().forEach(function(p){var g=0;p.st=0;
    if(p.f>=0){ans++;p.st=1;if(p.fok){found++;p.st=2;g+=stPts(p.ft,H.ql);if(p.o!=null){var ix=q.o.indexOf(p.o);if(ix>=0)oc[ix]++;if(p.ook){fixed++;p.st=3;g+=stPts(p.ot,H.ql)}}}}
    p.gain=g;p.pts=(p.pts||0)+g});
  H.ph='reveal';H.rv={bad:q.bad,right:q.right,f:found,x:fixed,a:ans,oc:oc};H.pz=null;persist(1);send(Object.assign({t:'s'},snap()));hRender();
  var w=plist().filter(function(p){return p.st===3}).length;if(w)boom(20)}
function hNext(){if(!H)return;if(H.ph==='play')hReveal();else if(H.ph==='reveal'){if(H.k+1<H.N)hStage(H.k+1);else hFinish()}}
function hFinish(){if(!H||H.ph==='fin'||H.ph==='lobby')return;H.ph='fin';persist(1);send(Object.assign({t:'s'},snap()));hRender()}
function hReplay(){if(!H||H.ph!=='fin')return;Object.keys(H.pl).forEach(function(k){if(H.pl[k].gone)delete H.pl[k]});
  plist().forEach(function(p){p.pts=0;p.gain=0;p.st=0;resetAns(p)});H.k=-1;H.ph='lobby';H.rv=null;persist(1);send(Object.assign({t:'s'},snap()));hRender()}
function askFinish(){if($('#xtmod').dataset.k==='fin')return;
  modal('<div class="em">⏹</div><h3>O‘yinni tugatamizmi?</h3><p>Hozirgi natijalar bo‘yicha yakun chiqariladi.</p><div class="xt-btns"><button class="xt-b ghost" data-act="mclose">Davom etsin</button><button class="xt-b bad" data-act="finishok">Tugatish</button></div>','fin')}
function showQr(){if(!H)return;modal('<h3>Qo‘shilish</h3><div id="xtqr" class="xt-qr" style="margin:0 auto"></div><div class="xt-pin"><b>'+pinFmt(H.pin)+'</b></div><div class="xt-btns"><button class="xt-b ghost" data-act="mclose">Yopish</button></div>','qr');qr(joinUrl())}
function toggleFs(){try{var d=document;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{var e=R||d.documentElement;(e.requestFullscreen||e.webkitRequestFullscreen).call(e)}}catch(x){}}
function hRender(){if(!H)return;if(H.ph==='lobby')hLobby();else if(H.ph==='play')hPlay();else if(H.ph==='reveal')hRev();else hFin()}
function seg(items,cur,act){return '<div class="xt-seg">'+items.map(function(it){return '<button class="'+(cur===it[0]?'on':'')+'" data-act="'+act+'" data-v="'+it[0]+'">'+it[1]+'</button>'}).join('')+'</div>'}
function hLobby(){
  view(topbar('<b class="xt-chip">Kutish xonasi</b>')+'<div class="xt-c lobby"><div class="xt-join"><div class="xt-pin"><small>Qo‘shilish ID</small><b>'+pinFmt(H.pin)+'</b><button class="xt-b ghost sm" data-act="share">🔗 Havola</button></div><div id="xtqr" class="xt-qr"></div></div>'+
    '<h2 class="xt-h">'+esc(H.title)+'</h2><div class="xt-info"><span>📖 '+H.N+' ta bosqich</span><span>⏱ har biri '+H.lim+' s</span></div>'+
    '<div class="xt-set"><label>⏳ Bir bosqichga vaqt</label>'+seg([[30,'30 s'],[45,'45 s'],[60,'60 s'],[90,'90 s'],[120,'2 daq'],[180,'3 daq']],H.lim,'lim')+
    '<label>🚪 O‘yin boshlangach qo‘shilish</label>'+seg([[1,'✅ Mumkin'],[0,'⛔ Yo‘q']],H.late===0?0:1,'late')+
    '<label>🏆 O‘quvchilar reytingni ko‘rsin</label>'+seg([[1,'👀 Hammasini'],[0,'🔒 Faqat top-3']],H.vis===0?0:1,'vis')+'</div>'+
    '<div class="xt-cnt"><b id="xtcnt">0</b> ishtirokchi</div><div class="xt-grid" id="xtgrid"></div>'+
    '<div class="xt-foot"><button class="xt-b go" data-act="start" id="xtstart" disabled>▶ Boshlash</button></div></div>');
  if(window.Lobby){var q=function(s){return M.querySelector(s)};window.Lobby.host({mount:q('.xt-c'),pin:q('.xt-pin'),qr:q('#xtqr'),share:q('.xt-pin [data-act=share]'),count:q('.xt-cnt'),start:q('#xtstart'),extra:[q('.xt-h'),q('.xt-info')],grid:q('#xtgrid'),settings:[q('.xt-set')]})}
  hLobbyUpdate();qr(joinUrl())}
function hLobbyUpdate(){var g=$('#xtgrid');if(!g||!H)return;var l=plist().filter(function(p){return!p.gone});
  $('#xtcnt').textContent=l.length;
  var sig=JSON.stringify(l.map(function(p){return [p.i,p.n,p.a]}));if(g.dataset.sig===sig){var sb=$('#xtstart');if(sb)sb.disabled=l.length<1;return}g.dataset.sig=sig;
  g.innerHTML=l.map(function(p,k){return '<div class="xt-pt" style="--k:'+Math.min(k,10)+'">'+av(p.a,52,p.n)+'<b>'+esc(p.n)+'</b></div>'}).join('')||'<p class="xt-mut">Ishtirokchilar telefondan ID yoki QR orqali qo‘shiladi…</p>';
  obs(g);if(window.Watch&&window.Watch.kickable)window.Watch.kickable(g.querySelectorAll('.xt-pt'),l.map(function(p){return p.i}));var b=$('#xtstart');if(b)b.disabled=l.length<1}
function hTick(){if(!H||H.ph!=='play')return;if(H.pz==null&&remMs()<=0){hReveal();return}
  var r=hRem(),t=$('#xttm');if(t){t.textContent='⏱ '+tfmt(r);t.classList.toggle('low',r<=10)}
  var b=$('#xttmb');if(b)b.style.width=Math.min(100,remMs()/Math.max(1,H.ql)*100)+'%'}
function hPlay(){var q=curQ(),pbtn=H.pz!=null;
  view(topbar('<b class="xt-chip">'+(H.k+1)+'/'+H.N+'</b><b class="xt-chip" id="xttm">⏱ '+tfmt(hRem())+'</b>'+(H.late!==0?'<button class="xt-chip" data-act="showqr" aria-label="Qo‘shilish ID va QR">PIN '+pinFmt(H.pin)+'</button>':''))+
    '<div class="xt-c host">'+timerHtml('xttm')+bookHtml(q,H.k,H.N,{big:true})+'<p class="xt-ask">🔍 Matnni o‘qing va <b>xato gapni</b> toping</p>'+
    '<div class="xt-stat"><div class="xt-sb"><i id="xtans"></i></div><span id="xtanst"></span></div>'+
    '<div class="xt-foot"><button class="xt-b ghost" data-act="pause">'+(pbtn?'▶ Davom':'⏸ Pauza')+'</button><button class="xt-b ghost" data-act="more">+30 s</button><button class="xt-b go" data-act="next">Javobni ko‘rsatish</button><button class="xt-b bad sm" data-act="finish">⏹</button></div></div>');
  hPlayUpdate();hTick()}
function hPlayUpdate(){if(!H||H.ph!=='play')return;var l=plist().filter(function(p){return!p.gone}),d=l.filter(function(p){return p.dn}).length,f=l.filter(function(p){return p.f>=0}).length;
  var t=$('#xtanst');if(t)t.textContent=d+' / '+l.length+' kishi javob berdi'+(f>d?' · '+(f-d)+' kishi tanlamoqda':'');
  var b=$('#xtans');if(b)b.style.width=(l.length?d/l.length*100:0)+'%'}
function hRev(){var q=curQ(),rv=H.rv,S=snap();
  view(topbar('<b class="xt-chip">'+(H.k+1)+'/'+H.N+'</b><b class="xt-chip">Javob</b>')+'<div class="xt-c host rv"><div class="xt-revgrid"><div class="xt-revl">'+bookHtml(q,H.k,H.N,{big:true,rev:rv})+
    '<div class="xt-facts"><span>🔍 Xatoni topdi: <b>'+rv.f+'</b></span><span>✅ To‘g‘ri tuzatdi: <b>'+rv.x+'</b></span><span>👥 Javob berdi: <b>'+rv.a+'</b></span></div>'+tilesHtml(q,{big:true,rev:rv,oc:rv.oc})+'</div>'+
    '<div class="xt-revr"><h3 class="xt-h2">🏆 Reyting</h3><div class="xt-bd">'+boardHtml(S.ros,-1,1,8)+'</div></div></div>'+
    '<div class="xt-foot"><button class="xt-b go" data-act="next">'+(H.k+1<H.N?'Keyingi bosqich ▶':'🏁 Yakunlash')+'</button></div></div>');
  obs(M)}
function hFin(){var S=snap();
  view(topbar('<b class="xt-chip">Yakun</b>')+'<div class="xt-c fin"><h2 class="xt-h big">🏆 Natijalar</h2><div class="xt-pod">'+podHtml(S.ros,-1)+'</div><div class="xt-bd pj">'+boardHtml(S.ros,-1,1)+'</div><div class="xt-foot"><button class="xt-b go" data-act="replay">🔄 Qayta o‘ynash</button><button class="xt-b ghost" data-act="exitok">Yopish</button></div></div>');
  runCu(M);boom(70);after(500,function(){boom(40)});after(1000,function(){boom(40)})}

/* ===== ISHTIROKCHI ===== */
function join(s,ch){if(H||P||SO)return;
  P={pin:s.pin,pid:s.pid,n:s.n,a:s.a,got:false,S:null,i:0,k:-2,sel:-1,step:'read',pend:0,pick:null};
  lsSet(LSP,{pin:s.pin,pid:s.pid,n:s.n,a:s.a,ts:Date.now()});
  openOv();view(topbar()+'<div class="xt-cd"><div class="xt-spin"></div><p>Xonaga ulanmoqda…</p></div>');pNet(ch)}
function pResume(s){P={pin:s.pin,pid:s.pid,n:s.n,a:s.a,got:false,S:null,i:0,k:-2,sel:-1,step:'read',pend:0,pick:null};openOv();view(topbar()+'<div class="xt-cd"><div class="xt-spin"></div><p>Xonaga qayta ulanmoqda…</p></div>');pNet()}
function pNet(ready){netOpen(P.pin,pMsg,function(s){var bad=s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED';conn(bad&&P&&P.got);if(s==='SUBSCRIBED'&&P)pLoop()},ready)}
function pHello(){if(P)send({t:'hi',p:P.pid,n:P.n,a:P.a,xt:1})}
function pLoop(){var me=P;clearInterval(me.hl);var k=0;pHello();me.hl=setInterval(function(){if(P!==me||me.got){clearInterval(me.hl);return}if(++k>=9){clearInterval(me.hl);pFail();return}pHello()},800)}
function pFail(){if(!P)return;view(topbar()+'<div class="xt-cd"><div class="em big">📡</div><h2>Tashkilotchi bilan aloqa yo‘q</h2><p>Internetni tekshiring yoki qayta urinib ko‘ring.</p><div class="xt-btns"><button class="xt-b go" data-act="retry">↻ Qayta urinish</button><button class="xt-b ghost" data-act="exitok">Chiqish</button></div></div>')}
function pMsg(m){if(!P)return;if(m.to&&m.to!==P.pid)return;
  if(m.t==='s'){if(m.to||P.got)pSnap(m)}
  else if(m.t==='fr'){if(m.k===P.k&&P.step==='send'){P.step=m.ok?'fix':'wait';pRender(true)}}
  else if(m.t==='h'){if(!P.got||!P.S)return;if(m.ph!==P.S.ph||m.k!==P.S.k)pHello();else pClock(m)}
  else if(m.t==='deny')leave(m.why==='full'?'Xona to‘ldi':m.why==='fin'?'O‘yin tugagan':'O‘yin boshlangan — qo‘shilib bo‘lmaydi');
  else if(m.t==='end'){leave('Tashkilotchi xonani yopdi')}}
function pClock(m){P.rem=m.rem==null?0:+m.rem;P.pz=m.pz?1:0;P.remAt=Date.now()}
function pLeft(){if(!P||P.rem==null)return 0;return P.pz?P.rem:Math.max(0,P.rem-(Date.now()-P.remAt)/1000)}
function pSnap(m){var first=!P.got,prev=P.S;P.got=true;conn(false);if(m.you)P.i=m.you;P.S=m;lsSet(LSP,{pin:P.pin,pid:P.pid,n:P.n,a:P.a,ts:Date.now()});
  pClock(m);
  if(m.ph==='play'||m.ph==='reveal'){
    if(P.k!==m.k){P.k=m.k;P.sel=-1;P.step='read';P.pick=null;P.pend=0}
    if(m.my&&m.ph==='play'&&P.step==='read'&&m.my.f>=0){P.sel=m.my.f;P.step=m.my.fok?(m.my.o!=null?'wait':'fix'):'wait';if(m.my.o!=null)P.pick=m.my.o}
    if(m.ph==='reveal'&&m.my&&m.my.o!=null&&P.pick==null)P.pick=m.my.o;
    if(m.ph==='reveal'&&m.my&&m.my.f>=0&&P.sel<0)P.sel=m.my.f;
    pRender(!prev||prev.ph!==m.ph||prev.k!==m.k);return}
  if(m.ph==='lobby'){if(prev&&prev.ph!=='lobby'){P.k=-2;P.sel=-1;P.step='read';P.pick=null}if(first||!prev||prev.ph!==m.ph||prev.lim!==m.lim)pLobby();else pLobbyUpdate();return}
  if(m.ph==='fin'){clearInterval(P.pi);pFinal(prev&&prev.ph==='fin');return}}
function lbProf(){if(!P||!window.Lobby)return;window.Lobby.profile({n:P.n,a:P.a},function(n,a){if(!P||!P.S||P.S.ph!=='lobby')return;P.n=cleanName(n);P.a=a;lsSet(LSP,{pin:P.pin,pid:P.pid,n:P.n,a:P.a,ts:Date.now()});P.S.ros.forEach(function(r){if(r[0]===P.i){r[1]=P.n;r[2]=P.a}});pHello();pLobby()},function(){return!!(P&&P.S&&P.S.ph==='lobby')})}
function pLobby(){var S=P.S;if(!S||S.ph!=='lobby')return;clearInterval(P.pi);
  var info='<p>📖 <b>'+S.N+' ta bosqich</b> · har biri <b>'+S.lim+' soniya</b></p>';
  view(topbar('<b class="xt-chip">Kutish xonasi</b>')+'<div class="xt-c lobby"><div class="xt-cd"><div class="xt-me">'+av(P.a,84,P.n)+'<b>'+esc(P.n)+'</b></div><h2>Siz xonadasiz!</h2><div class="xt-inf">'+info+'</div><div class="xt-cnt"><b id="xtcnt">'+S.ros.filter(function(r){return!r[3]}).length+'</b> ishtirokchi</div></div><div id="xtppl"></div></div>');
  var me=M.querySelector('.xt-me');if(me&&window.Lobby)window.Lobby.pencil(me.firstElementChild,lbProf);if(window.Lobby)window.Lobby.info(M,'xt');pLobbyUpdate()}
function pLobbyUpdate(){var c=$('#xtcnt');if(!c||!P.S)return;c.textContent=P.S.ros.filter(function(r){return!r[3]}).length;if(window.Lobby)window.Lobby.people($('#xtppl'),P.S.ros.filter(function(r){return!r[3]}).map(function(r){return r[0]===P.i?[r[0],P.n,P.a]:[r[0],r[1],r[2]]}),P.i)}
function pMine(){if(!P||!P.S)return null;for(var k=0;k<P.S.ros.length;k++)if(P.S.ros[k][0]===P.i)return P.S.ros[k];return null}
function pRank(){if(!P||!P.S)return 0;var rk=rankRows(P.S.ros.filter(function(r){return !r[3]||r[4]>0}));for(var k=0;k<rk.length;k++)if(rk[k][0]===P.i)return k+1;return 0}
var lastKey='';
function pRender(force){var S=P.S;if(!S||!S.q)return;var me=pMine()||[0,0,0,0,0,0,0],rev=S.ph==='reveal'&&S.rv;
  var key=[S.ph,S.k,P.step,P.sel,P.pick,S.pz].join('|');if(!force&&key===lastKey){pTick();return}lastKey=key;
  var head=topbar('<b class="xt-chip">'+(S.k+1)+'/'+S.N+'</b><b class="xt-chip" id="xttm">⏱ '+tfmt(pLeft())+'</b><b class="xt-chip pts">⭐ '+(me[4]||0)+'</b>');
  var h='<div class="xt-c pl">';
  if(rev){
    h+=bookHtml(S.q,S.k,S.N,{rev:S.rv})+resultHtml(me[6],me[5])+tilesHtml(S.q,{rev:S.rv,pick:P.pick})+'<div class="xt-rank">'+(pRank()?'🏆 '+pRank()+'-o‘rindasiz':'')+'</div><div class="xt-bd">'+boardHtml(S.ros,P.i,S.vis,5)+'</div><p class="xt-mut c">Tashkilotchi keyingi bosqichni boshlashini kuting…</p>'}
  else{
    h+=timerHtml('xttm')+bookHtml(S.q,S.k,S.N,{sel:P.sel,live:P.step==='read'});
    if(S.pz)h+='<div class="xt-note">⏸ Pauza</div>';
    if(P.step==='read'){h+='<p class="xt-ask">'+(P.sel<0?'📖 O‘qing va <b>xato gapni</b> bosing':'Shu gapda xato bormi?')+'</p><div class="xt-dock"><button class="xt-b go" data-act="confirm"'+(P.sel<0?' disabled':'')+'>✓ Xato shu gap</button></div>'}
    else if(P.step==='send'){h+='<p class="xt-ask">…</p>'}
    else if(P.step==='fix'){h+='<div class="xt-good">✅ To‘g‘ri topdingiz! Endi tuzatilgan variantni tanlang</div>'+tilesHtml(S.q,{live:true,pick:P.pick})}
    else{h+='<div class="xt-wait"><div class="xt-spin sm"></div><b>Javob yuborildi</b><small>Boshqalar tugatishini kuting</small></div>'}}
  view(head+h+'</div>');pTick()}
function pTick(){if(!P||!P.S||!P.S.q)return;var l=pLeft(),t=$('#xttm');if(t){t.textContent='⏱ '+tfmt(l);t.classList.toggle('low',l<=10&&P.S.ph==='play')}
  var b=$('#xttmb');if(b){var tot=Math.max(1,P.S.lim);b.style.width=Math.min(100,l/tot*100)+'%'}}
function pFinal(again){if(!P||!P.S)return;var S=P.S,r=pRank(),me=pMine()||[0,0,0,0,0,0,0],n=S.ros.filter(function(x){return!x[3]}).length;
  view(topbar('<b class="xt-chip">Yakun</b>')+'<div class="xt-c'+(again?' na':'')+'"><div class="xt-cd res"><div class="em big pop">'+(r===1?'🏆':r<=3?'🏅':'🏁')+'</div><h2>'+(r===1?'Siz g‘olibsiz!':(r||'–')+'-o‘rin')+'</h2><div class="xt-stats"><div><b data-cu="'+(me[4]||0)+'">0</b><small>ball</small></div><div><b>'+(r||'–')+(n?'/'+n:'')+'</b><small>o‘rin</small></div></div></div><div class="xt-pod">'+podHtml(S.ros,P.i)+'</div><div class="xt-bd">'+boardHtml(S.ros,P.i,S.vis)+'</div><div class="xt-foot"><div class="xt-btns" style="flex-direction:column;align-items:center"><button class="xt-b go" data-act="exitok">Chiqish</button><p class="xt-mut">Tashkilotchi qayta o‘ynatsa, shu yerda qolsangiz o‘zi boshlanadi</p></div></div></div>');
  runCu(M,again);if(!again&&r&&r<=3){boom(60);after(600,function(){boom(40)})}}
/* ishtirokchi harakatlari */
function pTapSentence(i){if(!P||P.step!=='read'||!P.S||P.S.ph!=='play'||P.S.pz)return;P.sel=i;pRender(true)}
function pConfirm(){if(!P||P.step!=='read'||P.sel<0||P.S.pz)return;P.step='send';send({t:'f',p:P.pid,k:P.k,i:P.sel});pRender(true);
  var k=P.k;after(2500,function(){if(P&&P.k===k&&P.step==='send')send({t:'f',p:P.pid,k:P.k,i:P.sel})})}
function pPick(i){if(!P||P.step!=='fix'||P.S.pz)return;var t=P.S.q.o[i];if(t==null)return;P.pick=t;P.step='wait';send({t:'o',p:P.pid,k:P.k,o:t});pRender(true)}

/* ===== YAKKA REJIM ===== */
var SOT=0;
function soloStart(l){var st=prep(l.xt);if(!st.length)return;clearInterval(SOT);
  SO={st:st,N:st.length,k:0,pts:0,res:[],lim:60,title:l.title||'Xatoni top'};soloStage(0);openOv();SOT=setInterval(soloTick,250)}
function soloStage(k){SO.k=k;SO.ph='play';SO.step='read';SO.sel=-1;SO.pick=null;SO.t0=Date.now();SO.ft=0;SO.ot=0;SO.rev=false;soloDraw()}
function soloLeft(){return Math.max(0,SO.lim-(Date.now()-SO.t0)/1000)}
function soloTick(){if(!SO||SO.ph!=='play')return;var l=soloLeft();if(l<=0){soloReveal();return}var t=$('#xttm');if(t){t.textContent='⏱ '+tfmt(l);t.classList.toggle('low',l<=10)}var b=$('#xttmb');if(b)b.style.width=(l/SO.lim*100)+'%'}
function soloTop(){return '<div class="xt-t"><button class="xt-ib" data-act="exit" aria-label="Chiqish">✕</button>'+PILL+'<b class="xt-chip">'+(SO.k+1)+'/'+SO.N+'</b><b class="xt-chip" id="xttm">⏱ '+tfmt(soloLeft())+'</b><b class="xt-chip pts">⭐ '+SO.pts+'</b><span class="sp"></span></div>'}
function soloDraw(){if(!SO)return;var q=SO.st[SO.k],h='<div class="xt-c pl">';
  if(SO.rev){var st=SO.rst;h+=bookHtml(q,SO.k,SO.N,{rev:{bad:q.bad,right:q.right}})+resultHtml(st.s,st.g)+tilesHtml(q,{rev:{bad:q.bad,right:q.right},pick:SO.pick})+'<div class="xt-dock"><button class="xt-b go" data-act="snext">'+(SO.k+1<SO.N?'Keyingisi ▶':'🏁 Natijani ko‘rish')+'</button></div>'}
  else{h+=timerHtml('xttm')+bookHtml(q,SO.k,SO.N,{sel:SO.sel,live:SO.step==='read'});
    if(SO.step==='read')h+='<p class="xt-ask">'+(SO.sel<0?'📖 O‘qing va <b>xato gapni</b> bosing':'Shu gapda xato bormi?')+'</p><div class="xt-dock"><button class="xt-b go" data-act="sconfirm"'+(SO.sel<0?' disabled':'')+'>✓ Xato shu gap</button></div>';
    else h+='<div class="xt-good">✅ To‘g‘ri topdingiz! Endi tuzatilgan variantni tanlang</div>'+tilesHtml(q,{live:true,pick:SO.pick})}
  view(soloTop()+h+'</div>');soloTick()}
function soloReveal(){if(!SO||SO.ph!=='play')return;var q=SO.st[SO.k],ql=SO.lim*1000,s=0,g=0;
  if(SO.sel>=0){s=1;if(SO.sel===q.bad){s=2;g+=stPts(SO.ft,ql);if(SO.pick!=null&&SO.pick===q.right){s=3;g+=stPts(SO.ot,ql)}}}
  SO.pts+=g;SO.rst={s:s,g:g};SO.res.push(s);SO.ph='rev';SO.rev=true;if(s===3)boom(18);soloDraw()}
function soloFinal(){var ok=SO.res.filter(function(x){return x===3}).length,fd=SO.res.filter(function(x){return x>=2}).length;
  view('<div class="xt-t"><button class="xt-ib" data-act="exitok" aria-label="Chiqish">✕</button>'+PILL+'<span class="sp"></span></div><div class="xt-c"><div class="xt-cd res"><div class="em big pop">'+(ok===SO.N?'🏆':ok*2>=SO.N?'🏅':'📖')+'</div><h2>'+(ok===SO.N?'Mukammal!':'Natija')+'</h2><div class="xt-stats"><div><b data-cu="'+SO.pts+'">0</b><small>ball</small></div><div><b>'+fd+'/'+SO.N+'</b><small>xato topildi</small></div><div><b>'+ok+'/'+SO.N+'</b><small>to‘liq to‘g‘ri</small></div></div></div><div class="xt-dots">'+SO.res.map(function(s,i){return '<span class="s'+s+'" title="'+(i+1)+'-bosqich">'+(s===3?'✓':s===0?'–':'✕')+'</span>'}).join('')+'</div><div class="xt-foot"><button class="xt-b go" data-act="sagain">🔄 Qaytadan</button><button class="xt-b ghost" data-act="exitok">Yopish</button></div></div>');
  runCu(M);if(ok*2>=SO.N)boom(60)}

/* ===== bosishlar ===== */
function onClick(e){var m=$('#xtmod');if(e.target===m){modalClose();return}
  var tp=e.target.closest('[data-i]');if(tp&&tp.classList.contains('tap')){var i=+tp.dataset.i;if(P)pTapSentence(i);else if(SO&&SO.step==='read'&&SO.ph==='play'){SO.sel=i;soloDraw()}return}
  var tl=e.target.closest('.xt-tile[data-o]');if(tl&&!tl.disabled){var oi=+tl.dataset.o;if(P)pPick(oi);else if(SO&&SO.step==='fix'&&SO.ph==='play'){SO.pick=SO.st[SO.k].o[oi];SO.ot=Date.now()-SO.t0;soloReveal()}return}
  var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,v=b.dataset.v;
  switch(a){
    case'exit':askExit();break;case'mclose':modalClose();break;case'exitok':leave();break;
    case'solo':{var l=CH;CH=null;if(l)soloStart(l);break}
    case'room':{var l2=CH;CH=null;if(l2)hostRoom(l2);break}
    case'lim':if(H&&H.ph==='lobby'){H.lim=+v;persist();hLobby();bcast()}break;
    case'late':if(H&&H.ph==='lobby'){H.late=+v;persist();hLobby();bcast()}break;
    case'vis':if(H&&H.ph==='lobby'){H.vis=+v;persist();hLobby();bcast()}break;
    case'start':hStart();break;
    case'next':hNext();break;
    case'pause':if(H&&H.ph==='play'){if(H.pz==null)H.pz=Math.max(0,H.dl-Date.now());else{H.dl=Date.now()+H.pz;H.pz=null}persist(1);send(Object.assign({t:'s'},snap()));hPlay()}break;
    case'more':if(H&&H.ph==='play'){if(H.pz!=null)H.pz+=30000;else H.dl+=30000;H.ql+=30000;persist(1);send({t:'h',ph:H.ph,k:H.k,rem:hRem(),pz:H.pz!=null?1:0});hTick()}break;
    case'finish':askFinish();break;case'finishok':modalClose();hFinish();break;
    case'replay':hReplay();break;
    case'showqr':showQr();break;case'fs':toggleFs();break;
    case'confirm':pConfirm();break;
    case'sconfirm':if(SO&&SO.step==='read'&&SO.sel>=0){SO.ft=Date.now()-SO.t0;if(SO.sel===SO.st[SO.k].bad){SO.step='fix';soloDraw()}else soloReveal()}break;
    case'snext':if(SO){if(SO.k+1<SO.N)soloStage(SO.k+1);else{clearInterval(SOT);soloFinal()}}break;
    case'sagain':if(SO){var ll={xt:null,title:SO.title},st=SO.st;clearInterval(SOT);SO={st:st,N:st.length,k:0,pts:0,res:[],lim:60,title:ll.title};soloStage(0);SOT=setInterval(soloTick,250)}break;
    case'share':if(H){var url=joinUrl();if(navigator.share&&/Android|iPhone|iPad/i.test(navigator.userAgent||''))navigator.share({title:'Xatoni top',url:url}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){say('Havola nusxalandi')},function(){say(url)});else say(url)}break;
    case'retry':if(P){var s={pin:P.pin,pid:P.pid,n:P.n,a:P.a};netClose();clearInterval(P.hl);P=null;pResume(s)}break}}
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('tap')&&R&&R.contains(e.target)){e.preventDefault();e.target.click()}});
setInterval(function(){if(P&&P.S&&P.S.ph==='play')pTick()},300);

/* ===== ochiq API ===== */
function lazyMake(fn){if(window.XatoMake){fn();return}if(window._xtMk){window._xtMk.then(fn);return}
  window._xtMk=new Promise(function(ok,no){var s=document.createElement('script');s.src='/xato-make.js?v=3';s.onload=ok;s.onerror=function(){window._xtMk=null;no()};document.head.appendChild(s)});
  window._xtMk.then(fn,function(){say('Yuklanmadi. Internetni tekshiring')})}
window.XatoRoom={quit:function(){if(P)leave()},choose:choose,host:hostRoom,solo:soloStart,join:function(s,ch){setTimeout(function(){join(s,ch)},0)},active:function(){return !!(H||P||SO)},
  open:function(){if(H||P||SO)openOv()},
  create:function(mode){lazyMake(function(){window.XatoMake.create(mode)})},edit:function(l){lazyMake(function(){window.XatoMake.edit(l)})},
  _t:{prep:prep,rankRows:rankRows,stPts:stPts}};
function boot(){if(H||P||SO||otherActive())return;var h=ls(LSH),p=ls(LSP);
  if(h&&h.pin&&Date.now()-h.ts<STALE){H=h;hBoot();return}else if(h)lsDel(LSH);
  if(p&&p.pin&&Date.now()-p.ts<STALE){pResume(p);return}else if(p)lsDel(LSP);
  /* tuzish sahifasidan "O‘tkazish" bosilgan bo‘lsa */
  var go=ls('xatoLaunch');if(go){lsDel('xatoLaunch');choose(go)}}
if(typeof document!=='undefined'&&document.body)setTimeout(boot,550);

/* ===== uslublar ===== */
var CSS='.xtr{position:fixed;inset:0;z-index:95;color:#fff;font-family:Nunito,system-ui,sans-serif;font-weight:700;background:radial-gradient(120% 80% at 50% 0,#4A3FD8 0,#1B1F73 48%,#0B1038 100%);overflow:hidden;-webkit-user-select:none;user-select:none}.xtr[hidden]{display:none}.xtr *{box-sizing:border-box;margin:0}.xtr button{font:inherit;color:inherit;border:0;cursor:pointer;background:none}'+
'.xt-m{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;padding:0 0 28px;-webkit-overflow-scrolling:touch}'+
'.xt-t{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:10px 12px;background:rgba(20,18,80,.8);backdrop-filter:blur(8px);padding-top:max(10px,env(safe-area-inset-top))}.xt-t .sp{flex:1}'+
'.xt-ib{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.14)!important;font-size:16px}.xt-pill{background:linear-gradient(135deg,#7C5CFF,#C25CF7);padding:5px 12px;border-radius:99px;font-size:12px;font-weight:900;letter-spacing:.04em;white-space:nowrap}.xt-chip{background:rgba(255,255,255,.16);padding:4px 11px;border-radius:99px;font-size:13px;white-space:nowrap}.xtr button.xt-chip{background:rgba(255,255,255,.16)}.xt-chip.pts{background:rgba(255,197,61,.28);color:#FFE08A}.xt-chip.low{background:#E5484D;animation:xtpulse 1s ease-in-out infinite}'+
'.xt-c{max-width:860px;margin:0 auto;padding:14px 16px 20px;display:flex;flex-direction:column;gap:14px;align-items:stretch}.xt-c.host{max-width:1240px}.xt-h{font:800 26px/1.1 "Baloo 2",Nunito,sans-serif;text-align:center}.xt-h.big{font-size:clamp(30px,5vw,46px);animation:xtpop .7s cubic-bezier(.3,1.6,.5,1)}.xt-h2{font:800 20px "Baloo 2",Nunito,sans-serif;margin-bottom:8px}.xt-mut{opacity:.7;text-align:center;font-size:14px}.xt-mut.c{margin-top:-4px}'+
'.xt-b{padding:14px 22px;border-radius:16px;background:#4B6BFF!important;font-weight:800;font-size:16px;box-shadow:0 4px 0 rgba(0,0,0,.25);transition:transform .12s}.xt-b:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.25)}.xt-b.go{background:linear-gradient(135deg,#27C99A,#1AA9CC)!important}.xt-b.bad{background:#E5484D!important}.xt-b.ghost{background:rgba(255,255,255,.14)!important;box-shadow:none}.xt-b.sm{padding:6px 12px;font-size:13px;border-radius:12px}.xt-b:disabled{opacity:.4;cursor:not-allowed}'+
'.xt-opts{display:grid;gap:12px;max-width:480px;margin:0 auto;width:100%}.xt-opt{display:flex;gap:14px;align-items:center;text-align:left;padding:18px;border-radius:22px;background:rgba(255,255,255,.1)!important;border:2px solid rgba(255,255,255,.16);transition:transform .15s}.xt-opt:hover{transform:translateY(-2px)}.xt-opt .oi{flex:none;width:54px;height:54px;border-radius:16px;background:rgba(255,255,255,.16);display:grid;place-items:center;font-size:28px}.xt-opt b{display:block;font:800 20px "Baloo 2",Nunito,sans-serif}.xt-opt small{display:block;opacity:.8;font-size:14px;font-weight:600;line-height:1.35}.xt-opt.big{background:linear-gradient(135deg,#7C5CFF,#C25CF7)!important;border-color:transparent;box-shadow:0 8px 24px rgba(124,92,255,.4)}'+
'.xt-join{display:flex;align-items:center;justify-content:center;gap:22px;flex-wrap:wrap}.xt-pin{display:grid;gap:6px;justify-items:center}.xt-pin small{opacity:.7;font-size:13px}.xt-pin b{font:800 clamp(40px,8vw,64px)/1 "Baloo 2",Nunito,sans-serif;letter-spacing:.08em}.xt-qr{width:150px;height:150px;background:#fff;border-radius:16px;padding:6px;display:grid;place-items:center;color:#111;font-size:11px;word-break:break-all}.xt-qr svg{width:100%;height:100%}'+
'.xt-info{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.xt-info span{background:rgba(255,255,255,.12);border-radius:99px;padding:5px 13px;font-size:13.5px}'+
'.xt-set{display:grid;gap:8px;justify-items:center;font-size:14px;background:rgba(255,255,255,.07);border-radius:22px;padding:14px}.xt-set label{opacity:.8;margin-top:4px;font-weight:800}.xt-seg{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.xt-seg button{min-width:48px;padding:9px 14px;border-radius:12px;background:rgba(255,255,255,.12)!important;font-weight:800;transition:transform .12s}.xt-seg button:active{transform:scale(.95)}.xt-seg button.on{background:#FFC53D!important;color:#3F2E00;box-shadow:0 3px 0 #C98F00}'+
'.xt-cnt{text-align:center;font-size:15px}.xt-cnt b{font:800 26px "Baloo 2",Nunito,sans-serif}'+
'.xt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px;justify-items:center}.xt-pt{display:grid;justify-items:center;gap:4px;font-size:12px;text-align:center;padding:8px 6px;border-radius:16px;width:100%;background:rgba(255,255,255,.07);animation:xtpop .45s cubic-bezier(.3,1.7,.5,1) both;animation-delay:calc(var(--k)*40ms)}.xt-pt b{max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.xt-foot{display:flex;justify-content:center;gap:10px;margin-top:6px;flex-wrap:wrap}'+
'.xt-cd{display:grid;justify-items:center;gap:12px;text-align:center;padding:26px 20px}.xt-cd h2{font:800 24px "Baloo 2",Nunito,sans-serif}.xt-cd p{opacity:.85}.xtr .em{font-size:44px}.xtr .em.big{font-size:64px}.xtr .em.pop{animation:xttrp 1.1s cubic-bezier(.3,1.7,.5,1) both}.xt-me{display:grid;justify-items:center;gap:8px;font-size:18px}.xt-inf{display:grid;gap:10px;justify-items:center;font-size:15px}'+
'.xt-spin{width:44px;height:44px;border-radius:50%;border:5px solid rgba(255,255,255,.2);border-top-color:#fff;animation:xtrot 1s linear infinite}.xt-spin.sm{width:28px;height:28px;border-width:4px}.xt-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}'+
'.xt-mod{position:absolute;inset:0;z-index:20;background:rgba(5,6,24,.6);display:grid;place-items:center;padding:20px;animation:xtfade .2s}.xt-mod[hidden]{display:none}.xt-mb{background:#27207A;border-radius:22px;padding:22px;max-width:360px;width:100%;display:grid;gap:12px;text-align:center;animation:xtpop .35s cubic-bezier(.3,1.6,.5,1)}.xt-mb h3{font:800 22px "Baloo 2",Nunito,sans-serif}.xt-conn{position:absolute;left:0;right:0;top:0;z-index:30;background:#E5484D;text-align:center;padding:6px;font-size:13px}.xt-conn[hidden]{display:none}'+
/* kitob sahifasi */
'.xt-book{position:relative;background:linear-gradient(90deg,#E8DCC0 0,#FFF8E6 22px,#FFFBF0 100%);color:#2B2740;border-radius:6px 20px 20px 6px;padding:18px 22px 22px 40px;box-shadow:0 2px 0 #fff inset,0 10px 0 -2px #D9CBA8,0 22px 40px rgba(0,0,0,.4);text-align:left;user-select:text;-webkit-user-select:text}'+
'.xt-book::before{content:"";position:absolute;left:14px;top:10px;bottom:10px;width:3px;border-radius:3px;background:linear-gradient(#E5A5A0,#E5A5A0 50%,transparent 50%) 0 0/3px 10px;opacity:.5}'+
'.xt-book header{display:flex;align-items:center;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:2px dashed #D9CBA8}.xt-no{flex:none;width:34px;height:34px;border-radius:50%;background:#5B4FE0;color:#fff;display:grid;place-items:center;font:800 17px "Baloo 2",sans-serif}.xt-book header b{flex:1;font:800 19px/1.2 "Baloo 2",Nunito,sans-serif;color:#3B2F8F}.xt-book header em{font:800 13px Nunito,sans-serif;font-style:normal;color:#9A8F73}'+
'.xt-tx{font:500 19px/1.85 Georgia,"Times New Roman",serif;color:#2B2740}.xs{border-radius:6px;padding:2px 1px;transition:background .15s,box-shadow .15s;box-decoration-break:clone;-webkit-box-decoration-break:clone}.xs.tap{cursor:pointer;background:linear-gradient(transparent 62%,rgba(124,92,255,.14) 62%)}.xs.tap:hover{background:rgba(124,92,255,.18)}.xs.tap:focus-visible{outline:3px solid #7C5CFF}.xs.sel{background:#FFE27A!important;box-shadow:0 0 0 3px #FFE27A,0 2px 0 3px #E0A800;animation:xtmark .3s}'+
'.xs.wrong{background:#FFD9D6}.xs.wrong s{text-decoration-color:#E5484D;text-decoration-thickness:3px;color:#8C2A20}.xs.right{background:#CFF5E6;box-shadow:0 0 0 3px #CFF5E6;animation:xtpop .5s cubic-bezier(.3,1.5,.5,1) both;color:#0B5A42}'+
'.xt-book.big{padding:26px 34px 30px 54px}.xt-book.big .xt-tx{font-size:clamp(22px,2.6vw,34px);line-height:1.75}.xt-book.big header b{font-size:clamp(20px,2.4vw,28px)}.xt-book.big .xt-no{width:42px;height:42px;font-size:21px}.xt-book.big::before{left:20px}'+
'.xt-tb{height:10px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden}.xt-tb i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#FFC53D,#FF6F61);border-radius:99px;transition:width .3s linear}'+
'.xt-ask{text-align:center;font-size:17px;opacity:.95}.xt-ask b{color:#FFD76A}.xt-c.host .xt-ask{font-size:clamp(18px,2vw,26px)}'+
'.xt-dock{position:sticky;bottom:0;display:flex;justify-content:center;padding:10px 0 max(6px,env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(11,16,56,.9) 40%)}.xt-dock .xt-b{width:min(100%,420px);font-size:18px}'+
'.xt-note{text-align:center;background:rgba(255,197,61,.22);color:#FFE08A;border-radius:12px;padding:8px}.xt-good{text-align:center;background:rgba(31,203,138,.22);color:#9CF5D2;border-radius:14px;padding:10px 12px;font-weight:800;animation:xtpop .4s cubic-bezier(.3,1.5,.5,1)}'+
'.xt-wait{display:grid;justify-items:center;gap:8px;padding:20px;background:rgba(255,255,255,.09);border-radius:20px;text-align:center}.xt-wait b{font:800 20px "Baloo 2",sans-serif}.xt-wait small{opacity:.75}'+
/* Kahoot uslubidagi tugmalar */
'.xt-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}.xt-tile{position:relative;display:flex;align-items:center;gap:10px;min-height:92px;padding:12px 14px;border-radius:18px;background:var(--c)!important;box-shadow:0 6px 0 var(--d);text-align:left;color:#fff;font:800 15px/1.3 Nunito,sans-serif;transition:transform .12s,box-shadow .12s,opacity .2s;overflow:hidden;animation:xtpop .4s cubic-bezier(.3,1.5,.5,1) both}.xt-tile:nth-child(2){animation-delay:.05s}.xt-tile:nth-child(3){animation-delay:.1s}.xt-tile:nth-child(4){animation-delay:.15s}'+
'.xt-tile:active:not(:disabled){transform:translateY(4px);box-shadow:0 2px 0 var(--d)}.xt-tile i{flex:none;font-style:normal;font-size:22px;opacity:.85;width:26px;text-align:center}.xt-tile span{flex:1;min-width:0;text-shadow:0 1px 0 rgba(0,0,0,.18)}.xt-tile u{flex:none;text-decoration:none;background:rgba(0,0,0,.28);border-radius:99px;padding:2px 10px;font:800 16px "Baloo 2",sans-serif}.xt-tile:disabled{cursor:default}'+
'.xt-tile.dim{opacity:.35;box-shadow:0 2px 0 var(--d);transform:translateY(4px)}.xt-tile.ok{box-shadow:0 6px 0 #0E8F62,0 0 0 4px #fff;animation:xtok .6s}.xt-tile.no{box-shadow:0 2px 0 var(--d),0 0 0 4px #fff;transform:translateY(4px);animation:xtshake .4s}.xt-tile .mk{position:absolute;right:10px;top:8px;width:26px;height:26px;border-radius:50%;background:#fff;color:#0E8F62;display:grid;place-items:center;font-size:15px}.xt-tiles.big{gap:14px}.xt-tiles.big .xt-tile{min-height:clamp(90px,14vh,140px);font-size:clamp(17px,2vw,26px);border-radius:22px;padding:14px 22px}.xt-tiles.big .xt-tile i{font-size:32px;width:36px}'+
'.xt-res{display:flex;align-items:center;gap:12px;border-radius:18px;padding:12px 16px;background:rgba(255,255,255,.12);animation:xtpop .5s cubic-bezier(.3,1.6,.5,1)}.xt-res .ri{font-size:36px}.xt-res b{display:block;font:800 18px "Baloo 2",sans-serif}.xt-res small{opacity:.85}.xt-res.s3{background:rgba(31,203,138,.3)}.xt-res.s1,.xt-res.s0{background:rgba(229,72,77,.26)}.xt-res.s2{background:rgba(255,180,0,.26)}'+
'.xt-rank{text-align:center;font:800 20px "Baloo 2",sans-serif;color:#FFD76A}'+
/* tashkilotchi ekrani */
'.xt-stat{display:flex;align-items:center;gap:12px;justify-content:center}.xt-sb{flex:1;max-width:520px;height:12px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden}.xt-sb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#27C99A,#7C5CFF);border-radius:99px;transition:width .5s}.xt-stat span{font-size:clamp(14px,1.6vw,20px)}'+
'.xt-revgrid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);gap:20px;align-items:start}.xt-revl{display:grid;gap:14px}.xt-revr{background:rgba(255,255,255,.07);border-radius:22px;padding:14px}.xt-facts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.xt-facts span{background:rgba(255,255,255,.12);border-radius:99px;padding:6px 14px;font-size:15px}.xt-facts b{color:#FFD76A}'+
/* reyting */
'.xt-bd{display:grid;gap:8px;width:100%;max-width:680px;margin:0 auto}'+
'.xt-row{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.1);border-radius:16px;padding:9px 12px;border-left:5px solid rgba(255,255,255,.25);text-align:left;animation:xtrow .45s cubic-bezier(.2,1.2,.3,1) both;animation-delay:calc(var(--k)*45ms)}.xt-row.top1{border-left-color:#FFC53D;background:linear-gradient(90deg,rgba(255,197,61,.28),rgba(255,255,255,.1))}.xt-row.top2{border-left-color:#C9D1E8}.xt-row.top3{border-left-color:#E0914F}.xt-row.me{background:rgba(255,197,61,.28);box-shadow:inset 0 0 0 2px #FFC53D}.xt-row.gone{opacity:.5}'+
'.xt-rk{font:800 20px "Baloo 2",Nunito,sans-serif;width:30px;text-align:center;flex:none}.xt-rb{flex:1;min-width:0}.xt-rb b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}.xtr .you{font-size:10px;background:#FFC53D;color:#3F2E00;border-radius:99px;padding:1px 7px;vertical-align:middle;margin-left:3px}.xt-rn{display:grid;justify-items:center;line-height:1.1;flex:none;min-width:48px}.xt-rn em{font:900 22px "Baloo 2",Nunito,sans-serif;font-style:normal;color:#FFD76A}.xt-rn small{font-size:10.5px;opacity:.7}.xt-gain{flex:none;font:800 14px "Baloo 2",sans-serif;color:#9CF5D2;background:rgba(31,203,138,.22);border-radius:99px;padding:2px 9px}'+
'.xt-pod{display:flex;align-items:flex-end;justify-content:center;gap:12px;min-height:210px}.xt-pc{width:min(30%,190px);background:rgba(255,255,255,.12);border-radius:22px 22px 0 0;padding:12px 8px;display:grid;justify-items:center;gap:4px;text-align:center;animation:xtrise .8s cubic-bezier(.2,1.2,.3,1) both;animation-delay:calc(var(--k)*.28s)}.xt-pc.p1{background:linear-gradient(180deg,rgba(255,197,61,.4),rgba(255,197,61,.12));padding-bottom:34px}.xt-pc.p2{padding-bottom:20px}.xt-pc.p3{padding-bottom:10px}.xt-pc .md{font-size:34px}.xt-pc b{font:800 16px "Baloo 2",Nunito,sans-serif;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.xt-pc em{font:900 28px "Baloo 2",Nunito,sans-serif;font-style:normal;color:#FFD76A}.xt-pc small{font-size:11.5px;opacity:.8}'+
'.xt-stats{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.xt-stats div{background:rgba(255,255,255,.12);border-radius:16px;padding:10px 16px;min-width:88px}.xt-stats b{display:block;font:900 26px "Baloo 2",Nunito,sans-serif}.xt-stats small{opacity:.75;font-size:12px}.xt-dots{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.xt-dots span{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:rgba(229,72,77,.5)}.xt-dots .s3{background:#1FCB8A}.xt-dots .s2{background:#FFB400;color:#3F2E00}.xt-dots .s0{background:rgba(255,255,255,.2)}'+
'@media(min-width:900px){.xt-bd.pj{display:block;column-count:2;column-gap:14px;max-width:1180px}.xt-bd.pj .xt-row{margin-bottom:8px;break-inside:avoid}}'+
'@media(max-width:900px){.xt-revgrid{grid-template-columns:1fr}}'+
'@media(max-width:520px){.xt-tx{font-size:17.5px}.xt-book{padding:14px 14px 18px 30px}.xt-book::before{left:10px}.xt-tile{min-height:84px;font-size:14px}.xt-pill{font-size:11px;padding:4px 9px}}'+
'@media(min-width:1000px){.xt-h{font-size:38px}.xt-pin b{font-size:84px}.xt-qr{width:220px;height:220px}.xt-chip{font-size:16px}.xt-pt{font-size:14px}}'+
'@keyframes xtpop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}@keyframes xtrot{to{transform:rotate(1turn)}}@keyframes xtfade{from{opacity:0}}@keyframes xtpulse{50%{transform:scale(1.08)}}@keyframes xtrow{from{opacity:0;transform:translateX(-26px)}to{opacity:1;transform:none}}@keyframes xtrise{from{transform:translateY(70px);opacity:0}to{transform:none;opacity:1}}@keyframes xttrp{0%{transform:scale(0) rotate(-40deg)}60%{transform:scale(1.3) rotate(8deg)}100%{transform:none}}'+
'@keyframes xtmark{from{background-size:0}50%{transform:scale(1.03)}}@keyframes xtok{0%{transform:scale(1)}40%{transform:scale(1.06)}100%{transform:scale(1)}}@keyframes xtshake{25%{transform:translate(-6px,4px)}75%{transform:translate(6px,4px)}}'+
'.xtr .na,.xtr .na *{animation:none!important}'+
'@media(prefers-reduced-motion:reduce){.xtr *{animation:none!important;transition:none!important}}';
})();
