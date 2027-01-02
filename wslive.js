/* InterDars — So‘z qidiruv xonasi (sinfda birgalikda). Supabase Realtime Broadcast (cwlive.js bilan bir xil kanal).
   Individual rejim: har kim o‘z to‘rini yechadi, tashkilotchi ekranida jonli reyting, ishtirokchida 🏆 reyting tugmasi.
   Sozlamalar: vaqt chegarasi, o‘yin boshlangach qo‘shilish, reyting ko‘rinishi. live.js, wordsearch.js'dan keyin yuklanadi. */
(function(){
'use strict';
if(window.WsRoom)return;
var LSH='idWsHost',LSP='idWsPlayer',MAXP=200,STALE=3*3600*1000,TOPN=20;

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
function fmt(n){return String(n).replace('.',',')}
function sc(t){return fmt(Math.round(t)/10)}
function tfmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
function otherActive(){return (window.Adventure&&window.Adventure.active&&window.Adventure.active())||(LQ().active&&LQ().active())||(window.League&&window.League.active&&window.League.active())||(window.TeamRace&&window.TeamRace.active&&window.TeamRace.active())||(window.CwRoom&&window.CwRoom.active&&window.CwRoom.active())||(window.XatoRoom&&window.XatoRoom.active&&window.XatoRoom.active())}
function boom(n){if(window.confetti)try{confetti(innerWidth/2,innerHeight*.3,n||40)}catch(e){}}
function countUp(el,to,dur,dec){if(!el)return;var t0=Date.now();(function st(){var k=Math.min(1,(Date.now()-t0)/dur),e=1-Math.pow(1-k,3),v=to*e;el.textContent=dec?fmt(Math.round(v)/10):String(Math.round(v));if(k<1&&document.body.contains(el))requestAnimationFrame(st)})()}

/* ===== tarmoq ===== */
var NET={ch:null,ok:false};
function netOpen(pin,onMsg,onSt){netClose();var sb=window.sb;if(!sb||!sb.channel)return false;
  var ch=sb.channel('idlive-'+pin,{config:{broadcast:{self:false,ack:false}}});
  ch.on('broadcast',{event:'m'},function(e){try{if(NET.ch===ch)onMsg(e.payload||{})}catch(err){console.warn('wsroom',err)}});
  if(window.Watch)window.Watch.tap(ch,{get:function(){return{H:H,P:P}},drop:function(id){hMsg({t:'bye',p:id})},leave:function(msg){leave(msg)}});
  ch.subscribe(function(s){if(NET.ch!==ch)return;NET.ok=s==='SUBSCRIBED';onSt(s)});NET.ch=ch;return true}
function netClose(d){var ch=NET.ch;NET.ch=null;NET.ok=false;if(!ch)return;setTimeout(function(){try{window.sb.removeChannel(ch)}catch(e){}},d||0)}
function send(p){var ch=NET.ch;if(!ch)return;if(ch.state?ch.state!=='joined':!NET.ok)return;try{var r=ch.send({type:'broadcast',event:'m',payload:p});if(r&&r.catch)r.catch(function(){})}catch(e){}}

/* ===== overlay ===== */
var R=null,M=null,H=null,P=null,HT=0,HC=0,TMR=[],CH=null;
function after(ms,fn){var t=setTimeout(fn,ms);TMR.push(t);return t}
function clearTMR(){TMR.forEach(clearTimeout);TMR=[]}
function mount(){if(R)return;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  R=document.createElement('div');R.className='wslr';R.hidden=true;R.setAttribute('role','dialog');R.setAttribute('aria-label','So‘z qidiruv xonasi');
  R.innerHTML='<div class="wsl-m" id="wslm"></div><div class="wsl-mod" id="wslmod" hidden></div><div class="wsl-conn" id="wslconn" hidden>⚠️ Aloqa uzildi — qayta ulanmoqda…</div>';
  document.body.appendChild(R);M=$('#wslm');R.addEventListener('click',onClick)}
function openOv(){mount();R.hidden=false;document.body.style.overflow='hidden';if(window.idOv)window.idOv.open(wlBack)}
function closeOv(){if(R)R.hidden=true;document.body.style.overflow='';if(window.idOv)window.idOv.close(wlBack)}
function wlBack(){if(!R||R.hidden)return false;var m=$('#wslmod');if(m&&!m.hidden){modalClose();return true}
  if(H||P){askExit();return true}CH=null;R.hidden=true;document.body.style.overflow='';return false}
function view(h){mount();M.innerHTML=h;obs(M)}
function modal(h,k){var m=$('#wslmod');m.dataset.k=k||'';m.innerHTML='<div class="wsl-mb">'+h+'</div>';m.hidden=false}
function modalClose(){var m=$('#wslmod');if(m){m.hidden=true;m.innerHTML='';m.dataset.k=''}}
function conn(bad){var c=$('#wslconn');if(c)c.hidden=!bad}
function topbar(extra){return '<div class="wsl-t"><button class="wsl-ib" data-act="exit" aria-label="Chiqish">✕</button><span class="wsl-pill">🔎 SO‘Z QIDIRUV</span>'+(extra||'')+'<span class="sp"></span>'+(H?'<button class="wsl-ib" data-act="fs" aria-label="To‘liq ekran" title="To‘liq ekran (proyektor uchun)">⛶</button>':'')+'</div>'}
function joinUrl(){return location.origin+'/join#j='+H.pin}
function qr(text){var b=$('#wslqr');if(!b)return;
  function go(){try{var q=window.qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),d='';for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';b.innerHTML='<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges"><path d="'+d+'" fill="#111"/></svg>'}catch(e){b.textContent=text}}
  if(window.qrcode)go();else b.textContent=text}
function leave(msg){clearTMR();clearInterval(HC);try{if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(x){}
  if(H){send({t:'end'});clearInterval(HT);H=null;lsDel(LSH)}
  if(P){send({t:'bye',p:P.pid});clearInterval(P.hl);clearInterval(P.pi);if(P.playing&&window.WordSearch&&window.WordSearch.end)window.WordSearch.end();P=null;lsDel(LSP)}
  netClose(350);modalClose();closeOv();if(msg)say(msg)}
function askExit(){if(!(H||P))return;if($('#wslmod').dataset.k==='exit')return;
  modal('<div class="em">⚠️</div><h3>'+(H?'Xonani yopasizmi?':'Xonadan chiqasizmi?')+'</h3><p>'+(H?'O‘yin hamma ishtirokchilar uchun to‘xtaydi.':'Siz xonadan chiqib ketasiz.')+'</p><div class="wsl-btns"><button class="wsl-b ghost" data-act="mclose">Qolish</button><button class="wsl-b bad" data-act="exitok">'+(H?'Yopish':'Chiqish')+'</button></div>','exit')}

/* ===== TANLOV: yakka yoki xona ===== */
function choose(l){
  if(!l||!l.ws||!(l.ws.words||[]).length){say('So‘z qidiruvda atamalar topilmadi');return}
  if(H||P){openOv();return}
  if(otherActive()){if(LQ().open)LQ().open();return}
  openOv();
  view(topbar()+'<div class="wsl-c"><h2 class="wsl-h">'+esc(l.title||'So‘z qidiruv')+'</h2><p class="wsl-mut c">Qanday o‘tkazamiz?</p><div class="wsl-opts">'+
    '<button class="wsl-opt" data-act="solo"><span class="oi">🔎</span><span><b>O‘zim yechaman</b><small>Oddiy ko‘rinishda, xonasiz — sinab ko‘rish uchun</small></span></button>'+
    '<button class="wsl-opt big" data-act="room"><span class="oi">👥</span><span><b>Sinfda birgalikda</b><small>Xona ochiladi, o‘quvchilar telefondan qo‘shiladi. Kim nechta atama topgani jonli reytingda ko‘rinadi</small></span></button></div></div>');
  CH=l}

/* ===== TASHKILOTCHI ===== */
function hostRoom(l){
  if(!window.sb||!window.sb.channel){say('Jonli rejim uchun internet kerak');return}
  var ws=window.WordSearch&&window.WordSearch.prep?window.WordSearch.prep(l.ws):clone(l.ws);
  if(!ws.lay){say('To‘r tuzib bo‘lmadi');return}
  H={v:1,pin:String(100000+Math.floor(Math.random()*900000)),lid:l.id,title:l.title||'So‘z qidiruv',ws:ws,N:ws.words.length,lim:0,late:1,vis:1,ph:'lobby',pl:{},n:0,ts:Date.now(),t0:0};
  hBoot()}
function hBoot(){openOv();
  netOpen(H.pin,hMsg,function(s){var bad=s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED';conn(bad);if(s==='SUBSCRIBED')bcast()});
  persist(1);hRender();
  clearInterval(HT);var hb=0;HT=setInterval(function(){if(H&&++hb%12===0)send({t:'h',ph:H.ph,rem:hRem()})},500)}
var persT=0;function persist(now){if(!H)return;clearTimeout(persT);if(now){H.ts=Date.now();lsSet(LSH,H)}else persT=setTimeout(function(){if(H){H.ts=Date.now();lsSet(LSH,H)}},300)}
function plist(){return Object.keys(H.pl).map(function(k){return H.pl[k]}).sort(function(a,b){return a.i-b.i})}
function ros(){return plist().map(function(p){return[p.i,p.n,p.a,p.gone?1:0,p.f||0,p.s||0,p.d?1:0,p.e||0]})}
function hEl(){return Math.max(0,(Date.now()-H.t0)/1000)}
function hRem(){return H.ph==='play'&&H.lim?Math.max(0,Math.round(H.lim-hEl())):null}
function snap(){return{ph:H.ph,ttl:H.title,N:H.N||0,ros:ros(),lim:H.lim||0,rem:hRem(),why:H.why||'',late:H.late===0?0:1,vis:H.vis===0?0:1}}
/* reyting: ko‘proq ball → ko‘proq atama → tezroq tugatgan → oldin qo‘shilgan. Qator: [id,ism,avatar,gone,topilgan,ball*10,tugatdi,vaqt] */
function rankRows(rows){return rows.slice().sort(function(a,b){return((b[5]||0)-(a[5]||0))||((b[4]||0)-(a[4]||0))||((a[6]?a[7]:1e9)-(b[6]?b[7]:1e9))||(a[0]-b[0])})}
var MED=['🥇','🥈','🥉'];
function rowHtml(r,k,N,me,hot){var pct=N?Math.min(100,Math.round(r[4]/N*100)):0;
  return '<div class="wsl-row'+(r[3]?' gone':'')+(r[6]?' dn':'')+(r[0]===me?' me':'')+(hot?' hot':'')+(k<3?' top'+(k+1):'')+'" style="--k:'+Math.min(k,12)+'"><span class="wsl-rk">'+(k<3?MED[k]:(k+1))+'</span>'+av(r[2],38,r[1])+'<div class="wsl-rb"><b>'+esc(r[1])+(r[0]===me?' <span class="you">siz</span>':'')+'</b><i><u style="width:'+pct+'%"></u></i></div><div class="wsl-rn"><em>'+sc(r[5])+'</em><small>⭐ ball</small></div><div class="wsl-rf"><b>'+r[4]+(N?'/'+N:'')+'</b>'+(r[6]?'<small>✅</small>':'<small>atama</small>')+'</div></div>'}
function boardHtml(S,me){var rk=rankRows(S.ros.filter(function(r){return !r[3]||r[4]>0}));
  if(!rk.length)return '<p class="wsl-mut">Hali natija yo‘q</p>';
  var hide=S.vis===0&&S.ph!=='fin';
  return rk.map(function(r,k){if(hide&&k>=3&&r[0]!==me)return '';return rowHtml(r,k,S.N,me)}).join('')+(hide?'<p class="wsl-mut">Tashkilotchi faqat birinchi 3 tani ko‘rsatmoqda</p>':'')}
var bT=0;function bcast(){if(!H||bT)return;bT=setTimeout(function(){bT=0;if(H)send(Object.assign({t:'s'},snap()))},220)}
function dirty(){bcast();if(H&&H.ph==='lobby')hLobbyUpdate();else if(H&&H.ph==='play')hPlayUpdate();persist()}
function hMsg(m){if(!H||!m)return;
  if(m.t==='hi'&&window.Watch&&window.Watch.banned(H.pin,String(m.p||'')))return;
  if(m.t==='hi'){var id=String(m.p||'');if(id.length<6||id.length>20)return;var p=H.pl[id],nm=cleanName(m.n),a=m.a==null?-1:+m.a;
    if(!p){if(H.ph==='fin'){send({t:'deny',to:id,why:'fin'});return}
      if(H.ph==='play'&&H.late===0){send({t:'deny',to:id,why:'late'});return}
      if(Object.keys(H.pl).length>=MAXP){send({t:'deny',to:id,why:'full'});return}
      p=H.pl[id]={id:id,i:++H.n,n:nm,a:a};
      if(H.ph==='play'){p.f=0;p.s=0;p.d=0;p.e=0}
      dirty()}
    else{if(p.n!==nm||p.a!==a){p.n=nm;p.a=a;dirty()}if(p.gone){p.gone=false;dirty()}}
    if(m.ws){send(Object.assign({t:'s',to:id,you:p.i},snap()));if(H.ph==='play')send({t:'go',to:id,ws:H.ws})}
    else send({t:'ws',to:id});
    persist()}
  else if(m.t==='pg'){var p2=H.pl[m.p];if(!p2||H.ph!=='play')return;
    var f=Math.max(0,Math.min(+m.f|0,60)),s2=Math.max(0,Math.min(+m.s|0,9999)),d=m.d?1:0,e=Math.max(0,Math.min(+m.e|0,86400));
    if(p2.gone){p2.gone=false}
    if(f<(p2.f||0))return;
    if(p2.f===f&&p2.s===s2&&!!p2.d===!!d)return;
    if(f>(p2.f||0)){H.feed=H.feed||[];H.feed.unshift({n:p2.n,a:p2.a,f:f,d:d,t:Date.now()});if(H.feed.length>5)H.feed.pop()}
    p2.f=f;p2.s=s2;p2.d=d;p2.e=e;bcast();hPlayUpdate(p2.id);persist();if(d)hAllDone()}
  else if(m.t==='bye'){var z=H.pl[m.p];if(z){if(H.ph==='lobby')delete H.pl[m.p];else z.gone=true;dirty();if(H.ph==='play')hPlayUpdate()}}}
function hStart(){if(!H||H.ph!=='lobby')return;
  Object.keys(H.pl).forEach(function(k){if(H.pl[k].gone)delete H.pl[k]});
  if(plist().length<1){say('Kamida 1 ishtirokchi kerak');return}
  plist().forEach(function(p){p.f=0;p.s=0;p.d=0;p.e=0});H.feed=[];
  H.ph='play';H.t0=Date.now();H.why='';persist(1);send(Object.assign({t:'s'},snap()));send({t:'go',ws:H.ws});hRender()}
function allDoneNow(){if(!H||H.ph!=='play')return false;var l=plist().filter(function(p){return!p.gone});return !!l.length&&l.every(function(p){return p.d})}
function hAllDone(){if(allDoneNow())after(2500,function(){if(allDoneNow())hFinish()})}
function hFinish(why){if(!H||H.ph!=='play')return;H.ph='fin';H.why=why||'';H.tend=Date.now();clearInterval(HC);persist(1);send(Object.assign({t:'s'},snap()));hRender()}
function hReplay(){if(!H||H.ph!=='fin')return;
  Object.keys(H.pl).forEach(function(k){if(H.pl[k].gone)delete H.pl[k]});
  plist().forEach(function(p){p.f=0;p.s=0;p.d=0;p.e=0});
  H.why='';H.ph='lobby';clearInterval(HC);persist(1);send(Object.assign({t:'s'},snap()));hRender()}
function askFinish(){if($('#wslmod').dataset.k==='fin')return;
  modal('<div class="em">⏹</div><h3>O‘yinni tugatamizmi?</h3><p>Hozirgi natijalar bo‘yicha yakun chiqariladi.</p><div class="wsl-btns"><button class="wsl-b ghost" data-act="mclose">Davom etsin</button><button class="wsl-b bad" data-act="finishok">Tugatish</button></div>','fin')}
function showQr(){if(!H)return;modal('<h3>Qo‘shilish</h3><div id="wslqr" class="wsl-qr" style="margin:0 auto"></div><div class="wsl-pin"><b>'+pinFmt(H.pin)+'</b></div><div class="wsl-btns"><button class="wsl-b ghost" data-act="mclose">Yopish</button></div>','qr');qr(joinUrl())}
function toggleFs(){try{var d=document;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{var e=R||d.documentElement;(e.requestFullscreen||e.webkitRequestFullscreen).call(e)}}catch(x){}}
function hRender(){if(!H)return;if(H.ph==='lobby')hLobby();else if(H.ph==='play')hPlay();else hFin()}
function seg(items,cur,act){return '<div class="wsl-seg">'+items.map(function(it){return '<button class="'+(cur===it[0]?'on':'')+'" data-act="'+act+'" data-v="'+it[0]+'">'+it[1]+'</button>'}).join('')+'</div>'}
function hLobby(){
  view(topbar('<b class="wsl-chip">Kutish xonasi</b>')+'<div class="wsl-c lobby"><div class="wsl-join"><div class="wsl-pin"><small>Qo‘shilish ID</small><b>'+pinFmt(H.pin)+'</b><button class="wsl-b ghost sm" data-act="share">🔗 Havola</button></div><div id="wslqr" class="wsl-qr"></div></div>'+
    '<h2 class="wsl-h">'+esc(H.title)+'</h2><div class="wsl-info"><span>🔎 '+H.N+' ta atama</span><span>👤 Individual</span></div>'+
    '<div class="wsl-set"><label>⏳ Vaqt chegarasi</label>'+seg([[0,'♾ Cheksiz'],[180,'3 daq'],[300,'5 daq'],[600,'10 daq'],[900,'15 daq'],[1200,'20 daq'],[1800,'30 daq']],H.lim||0,'lim')+
    '<label>🚪 O‘yin boshlangach qo‘shilish</label>'+seg([[1,'✅ Mumkin'],[0,'⛔ Yo‘q']],H.late===0?0:1,'late')+
    '<label>🏆 O‘quvchilar reytingni ko‘rsin</label>'+seg([[1,'👀 Hammasini'],[0,'🔒 Faqat top-3']],H.vis===0?0:1,'vis')+'</div>'+
    '<div class="wsl-cnt"><b id="wslcnt">0</b> ishtirokchi</div><div class="wsl-grid" id="wslgrid"></div>'+
    '<div class="wsl-foot"><button class="wsl-b go" data-act="start" id="wslstart" disabled>▶ Boshlash</button></div></div>');
  if(window.Lobby){var q=function(s){return M.querySelector(s)};window.Lobby.host({mount:q('.wsl-c'),pin:q('.wsl-pin'),qr:q('#wslqr'),share:q('.wsl-pin [data-act=share]'),count:q('.wsl-cnt'),start:q('#wslstart'),extra:[q('.wsl-h'),q('.wsl-info')],grid:q('#wslgrid'),settings:[q('.wsl-set')]})}
  hLobbyUpdate();qr(joinUrl())}
function hLobbyUpdate(){var g=$('#wslgrid');if(!g||!H)return;var l=plist().filter(function(p){return!p.gone});
  $('#wslcnt').textContent=l.length;
  var sig=JSON.stringify(l.map(function(p){return [p.i,p.n,p.a]}));if(g.dataset.sig===sig){var sb=$('#wslstart');if(sb)sb.disabled=l.length<1;return}g.dataset.sig=sig;
  g.innerHTML=l.map(function(p,k){return '<div class="wsl-pt" style="--k:'+Math.min(k,10)+'">'+av(p.a,52,p.n)+'<b>'+esc(p.n)+'</b></div>'}).join('')||'<p class="wsl-mut">Ishtirokchilar telefondan ID yoki QR orqali qo‘shiladi…</p>';
  obs(g);if(window.Watch&&window.Watch.kickable)window.Watch.kickable(g.querySelectorAll('.wsl-pt'),l.map(function(p){return p.i}));var b=$('#wslstart');if(b)b.disabled=l.length<1}
function hTick(){if(!H||H.ph!=='play')return;var r=hRem();
  if(H.lim&&r<=0){hFinish('time');return}
  var t=$('#wsltm');if(t){t.textContent=H.lim?'⏳ '+tfmt(r):'⏱ '+tfmt(hEl());t.classList.toggle('low',!!H.lim&&r<=30)}}
function hPlay(){clearInterval(HC);H.last={};
  view(topbar('<b class="wsl-chip">Individual</b><b class="wsl-chip" id="wsltm">0:00</b>'+(H.late!==0?'<button class="wsl-chip" data-act="showqr" aria-label="Qo‘shilish ID va QR">PIN '+pinFmt(H.pin)+'</button>':''))+'<div class="wsl-c"><h2 class="wsl-h">'+esc(H.title)+'</h2><p class="wsl-mut c" id="wslsub"></p>'+
    '<div class="wsl-feed" id="wslfeed"></div><div class="wsl-bd pj" id="wslbd"></div><div class="wsl-foot"><button class="wsl-b bad" data-act="finish">⏹ Tugatish</button></div></div>');
  hPlayUpdate();hTick();HC=setInterval(hTick,1000)}
function hPlayUpdate(hotId){if(!H||H.ph!=='play')return;var b=$('#wslbd');if(!b)return;var S=snap(),l=S.ros.filter(function(r){return!r[3]}),dn=l.filter(function(r){return r[6]}).length;
  var rk=rankRows(S.ros),more=rk.length-TOPN,last=H.last||(H.last={});
  if(b.dataset.init)b.classList.add('na');else b.dataset.init='1';
  b.innerHTML=rk.slice(0,TOPN).map(function(r,k){var hot=last[r[0]]!=null&&last[r[0]]!==r[5];return rowHtml(r,k,S.N,-1,hot)}).join('')+(more>0?'<p class="wsl-mut">… va yana '+more+' ta ishtirokchi</p>':'');
  rk.forEach(function(r){last[r[0]]=r[5]});
  var sub=$('#wslsub');if(sub)sub.textContent=l.length+' ishtirokchi · '+dn+' tasi tugatdi · jami '+S.N+' ta atama';
  var fd=$('#wslfeed');if(fd){var fh=(H.feed||[]).slice(0,3).map(function(x,k){return '<div class="wsl-fi" style="--k:'+k+'">'+av(x.a,26,x.n)+'<span><b>'+esc(x.n)+'</b> '+(x.d?'hamma atamani topdi! 🎉':x.f+'-atamani topdi 🔎')+'</span></div>'}).join('');if(fd.dataset.h!==fh){fd.dataset.h=fh;fd.innerHTML=fh}}
  obs(b)}
function podHtml(S,me){var rk=rankRows(S.ros.filter(function(r){return !r[3]||r[4]>0}));
  return [rk[1],rk[0],rk[2]].filter(Boolean).map(function(r){var pl=rk.indexOf(r)+1;return '<div class="wsl-pc p'+pl+'" style="--k:'+(pl===1?2:pl===2?0:1)+'"><span class="md">'+MED[pl-1]+'</span>'+av(r[2],pl===1?76:58,r[1])+'<b>'+esc(r[1])+(r[0]===me?' <span class="you">siz</span>':'')+'</b><em data-cu="'+r[5]+'">0</em><small>ball · '+r[4]+(S.N?'/'+S.N:'')+' atama</small></div>'}).join('')}
function runCu(root,instant){[].slice.call((root||document).querySelectorAll('[data-cu]')).forEach(function(e){if(instant)e.textContent=fmt(Math.round(+e.dataset.cu)/10);else countUp(e,+e.dataset.cu,1200,true)})}
function hFin(){var S=snap();
  view(topbar('<b class="wsl-chip">Yakun</b>')+'<div class="wsl-c fin"><h2 class="wsl-h big">🏆 Natijalar</h2>'+(H.why==='time'?'<p class="wsl-mut c">⏰ Vaqt tugadi</p>':'')+'<div class="wsl-pod">'+podHtml(S,-1)+'</div><div class="wsl-bd pj">'+boardHtml(Object.assign({},S,{ph:'fin'}),-1)+'</div><div class="wsl-foot"><button class="wsl-b go" data-act="replay">🔄 Qayta o‘ynash</button><button class="wsl-b ghost" data-act="exitok">Yopish</button></div></div>');
  runCu(M);boom(70);after(500,function(){boom(40)});after(1000,function(){boom(40)})}

/* ===== ISHTIROKCHI ===== */
function join(s){if(H||P)return;
  P={pin:s.pin,pid:s.pid,n:s.n,a:s.a,got:false,S:null,i:0,ws:null,playing:false};
  lsSet(LSP,{pin:s.pin,pid:s.pid,n:s.n,a:s.a,ts:Date.now()});
  openOv();view(topbar()+'<div class="wsl-cd"><div class="wsl-spin"></div><p>Xonaga ulanmoqda…</p></div>');pNet()}
function pResume(s){P={pin:s.pin,pid:s.pid,n:s.n,a:s.a,got:false,S:null,i:0,ws:null,playing:false};openOv();view(topbar()+'<div class="wsl-cd"><div class="wsl-spin"></div><p>Xonaga qayta ulanmoqda…</p></div>');pNet()}
function pNet(){netOpen(P.pin,pMsg,function(s){var bad=s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED';conn(bad&&P&&P.got);if(s==='SUBSCRIBED'&&P)pLoop()})}
function pHello(){if(P)send({t:'hi',p:P.pid,n:P.n,a:P.a,ws:1})}
function pLoop(){var me=P;clearInterval(me.hl);var k=0;pHello();me.hl=setInterval(function(){if(P!==me||me.got){clearInterval(me.hl);return}if(++k>=9){clearInterval(me.hl);pFail();return}pHello()},800)}
function pFail(){if(!P)return;view(topbar()+'<div class="wsl-cd"><div class="em big">📡</div><h2>Tashkilotchi bilan aloqa yo‘q</h2><p>Internetni tekshiring yoki qayta urinib ko‘ring.</p><div class="wsl-btns"><button class="wsl-b go" data-act="retry">↻ Qayta urinish</button><button class="wsl-b ghost" data-act="exitok">Chiqish</button></div></div>')}
function pMsg(m){if(!P)return;if(m.to&&m.to!==P.pid)return;
  if(m.t==='s'){if(m.to||P.got)pSnap(m)}
  else if(m.t==='go'){if(m.ws){P.ws=m.ws;if(P.got)pStart()}}
  else if(m.t==='h'){if(P.got&&P.S&&m.ph!==P.S.ph)pHello();else if(P.got)pClock(m)}
  else if(m.t==='deny')leave(m.why==='full'?'Xona to‘ldi':m.why==='fin'?'O‘yin tugagan':'O‘yin boshlangan — qo‘shilib bo‘lmaydi');
  else if(m.t==='end'){leave('Tashkilotchi xonani yopdi')}}
function pClock(m){P.rem=m.rem==null?null:+m.rem;P.remAt=Date.now()}
function pLeft(){if(!P||P.rem==null)return null;return Math.max(0,P.rem-(Date.now()-P.remAt)/1000)}
function pReset(){P.resSeen=false;clearInterval(P.pi);if(P.playing&&window.WordSearch&&window.WordSearch.end)window.WordSearch.end();
  P.playing=false;P.prog=null;P.lastK='';P.ws=null;P.view='lobby';openOv()}
function pSnap(m){var first=!P.got,prev=P.S;P.got=true;conn(false);if(m.you)P.i=m.you;P.S=m;lsSet(LSP,{pin:P.pin,pid:P.pid,n:P.n,a:P.a,ts:Date.now()});
  if(prev&&prev.ph!=='lobby'&&m.ph==='lobby')pReset();
  pClock(m);
  if(m.ph==='play'){if(!P.ws){pHello();return}if(!P.playing)pStart();else{if(window.WordSearch&&window.WordSearch.board)window.WordSearch.board();if(P.view==='res')pResult()}return}
  if(m.ph==='fin'){if(!prev||prev.ph!=='fin')P.resSeen=false;clearInterval(P.pi);if(P.playing&&window.WordSearch&&window.WordSearch.hide)window.WordSearch.hide();P.view='fin';openOv();pResult();return}
  if(first||!prev||prev.ph!==m.ph||prev.lim!==m.lim)pRender();else pLobbyUpdate()}
function lbProf(){if(!P||!window.Lobby)return;window.Lobby.profile({n:P.n,a:P.a},function(n,a){if(!P||!P.S||P.S.ph!=='lobby')return;P.n=cleanName(n);P.a=a;lsSet(LSP,{pin:P.pin,pid:P.pid,n:P.n,a:P.a,ts:Date.now()});P.S.ros.forEach(function(r){if(r[0]===P.i){r[1]=P.n;r[2]=P.a}});pHello();pRender()},function(){return!!(P&&P.S&&P.S.ph==='lobby')})}
function pRender(){var S=P.S;if(!S||S.ph!=='lobby')return;
  var info='';
  if(S.lim)info+='<p>⏳ Vaqt: <b>'+Math.round(S.lim/60)+' daqiqa</b></p>';
  view(topbar('<b class="wsl-chip">Kutish xonasi</b>')+'<div class="wsl-c lobby"><div class="wsl-cd"><div class="wsl-me">'+av(P.a,84,P.n)+'<b>'+esc(P.n)+'</b></div><h2>Siz xonadasiz!</h2><div class="wsl-inf">'+info+'</div><div class="wsl-cnt"><b id="wslcnt">'+S.ros.filter(function(r){return!r[3]}).length+'</b> ishtirokchi</div></div><div id="wslppl"></div></div>');var me=M.querySelector('.wsl-me');if(me&&window.Lobby)window.Lobby.pencil(me.firstElementChild,lbProf);if(window.Lobby)window.Lobby.info(M,'ws');pLobbyUpdate()}
function pLobbyUpdate(){var c=$('#wslcnt');if(!c||!P.S)return;c.textContent=P.S.ros.filter(function(r){return!r[3]}).length;if(window.Lobby)window.Lobby.people($('#wslppl'),P.S.ros.filter(function(r){return!r[3]}).map(function(r){return r[0]===P.i?[r[0],P.n,P.a]:[r[0],r[1],r[2]]}),P.i)}
function pStart(){if(!P||P.playing||!P.ws)return;
  if(!window.WordSearch||!window.WordSearch.play){say('So‘z qidiruv yuklanmadi — sahifani yangilang');return}
  P.playing=true;P.view='play';R.hidden=true;document.body.style.overflow='';
  clearInterval(P.pi);P.pi=setInterval(function(){pushProg(true)},4000+Math.floor(Math.random()*1500));
  window.WordSearch.play({title:(P.S&&P.S.ttl)||'So‘z qidiruv'},P.ws,{leave:pLeave,badge:pBadge,boardHtml:pBoardHtml,left:pLeft,stat:pStat})}
function pLeave(){if(!P)return;P.resSeen=false;if(window.WordSearch&&window.WordSearch.hide)window.WordSearch.hide();P.view='res';openOv();pResult()}
function pStat(o){if(!P)return;P.prog=o;pushProg()}
function pushProg(force){if(!P||!P.prog)return;var o=P.prog,k=o.f+'|'+o.s+'|'+o.d;if(!force&&k===P.lastK)return;P.lastK=k;send({t:'pg',p:P.pid,f:o.f,N:o.N,s:o.s,d:o.d,e:o.e})}
function pRank(){if(!P||!P.S)return 0;var rk=rankRows(P.S.ros.filter(function(r){return !r[3]||r[4]>0}));for(var k=0;k<rk.length;k++)if(rk[k][0]===P.i)return k+1;return 0}
function pMine(){if(!P||!P.S)return null;for(var k=0;k<P.S.ros.length;k++)if(P.S.ros[k][0]===P.i)return P.S.ros[k];return null}
function pBadge(){var r=pRank(),n=P&&P.S?P.S.ros.filter(function(x){return !x[3]}).length:0;return r?'🏆 '+r+(n?'/'+n:'')+'-o‘rin':'🏆'}
function pBoardHtml(){if(!P||!P.S)return '';return boardHtml(P.S,P.i)}
function pResult(){if(!P||!P.S)return;var again=!!P.resSeen;P.resSeen=true;var S=P.S,fin=S.ph==='fin',r=pRank(),me=pMine(),n=S.ros.filter(function(x){return!x[3]}).length,done=me&&me[6];
  var o=me?{f:me[4],s:me[5]}:{f:0,s:0};
  var big=fin?(r===1?'🏆':r<=3?'🏅':'🏁'):(done?'🎉':'🔎');
  var title=fin?(r===1?'Siz g‘olibsiz!':r+'-o‘rin'):(done?'Siz hammasini topdingiz!':r+'-o‘rindasiz');
  view(topbar('<b class="wsl-chip">'+(fin?'Yakun':'Natijalar')+'</b>')+'<div class="wsl-c'+(again?' na':'')+'"><div class="wsl-cd res"><div class="em big pop">'+big+'</div><h2>'+title+'</h2>'+(fin&&S.why==='time'?'<p>⏰ Vaqt tugadi</p>':'')+
    '<div class="wsl-stats"><div><b>'+o.f+(S.N?'/'+S.N:'')+'</b><small>atama</small></div><div><b data-cu="'+o.s+'">0</b><small>ball</small></div><div><b>'+(r||'–')+(n?'/'+n:'')+'</b><small>o‘rin</small></div></div></div>'+
    (fin?'<div class="wsl-pod">'+podHtml(S,P.i)+'</div>':'')+
    '<div class="wsl-bd">'+boardHtml(S,P.i)+'</div>'+
    '<div class="wsl-foot">'+(fin?'<div class="wsl-btns" style="flex-direction:column;align-items:center"><button class="wsl-b go" data-act="exitok">Chiqish</button><p class="wsl-mut">Tashkilotchi qayta o‘ynatsa, shu yerda qolsangiz o‘zi boshlanadi</p></div>':(done?'<p class="wsl-mut">Boshqalar tugatishini kuting…</p>':'<button class="wsl-b go" data-act="back">▶ Qaytish</button>'))+'</div></div>');
  runCu(M,again);if(!again&&fin&&r&&r<=3){boom(60);after(600,function(){boom(40)})}}

/* ===== bosishlar ===== */
function onClick(e){var m=$('#wslmod');if(e.target===m){modalClose();return}
  var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,v=b.dataset.v;
  switch(a){
    case'exit':askExit();break;case'mclose':modalClose();break;case'exitok':leave();break;
    case'solo':{var l=CH;CH=null;closeOv();if(l&&window.WordSearch&&window.WordSearch.play)window.WordSearch.play(l,clone(l.ws));break}
    case'room':{var l2=CH;CH=null;if(l2)hostRoom(l2);break}
    case'lim':if(H&&H.ph==='lobby'){H.lim=+v;persist();hLobby();bcast()}break;
    case'late':if(H&&H.ph==='lobby'){H.late=+v;persist();hLobby();bcast()}break;
    case'vis':if(H&&H.ph==='lobby'){H.vis=+v;persist();hLobby();bcast()}break;
    case'start':hStart();break;
    case'finish':askFinish();break;case'finishok':modalClose();hFinish();break;
    case'replay':hReplay();break;
    case'showqr':showQr();break;case'fs':toggleFs();break;
    case'back':if(P&&P.S&&P.S.ph==='play'&&P.playing){P.view='play';R.hidden=true;document.body.style.overflow='';if(window.WordSearch){window.WordSearch.show();window.WordSearch.board()}}break;
    case'share':if(H){var url=joinUrl();if(navigator.share&&/Android|iPhone|iPad/i.test(navigator.userAgent||''))navigator.share({title:'So‘z qidiruv',url:url}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){say('Havola nusxalandi')},function(){say(url)});else say(url)}break;
    case'retry':if(P){var s={pin:P.pin,pid:P.pid,n:P.n,a:P.a};netClose();clearInterval(P.hl);P=null;pResume(s)}break}}

/* ===== ochiq API ===== */
window.WsRoom={quit:function(){if(P)leave()},choose:choose,host:hostRoom,join:function(s){setTimeout(function(){join(s)},0)},active:function(){return !!(H||P)},
  open:function(){if(H||P)openOv()},_t:{rankRows:rankRows}};
function boot(){if(H||P||otherActive())return;var h=ls(LSH),p=ls(LSP);
  if(h&&h.pin&&Date.now()-h.ts<STALE){H=h;hBoot();return}else if(h)lsDel(LSH);
  if(p&&p.pin&&Date.now()-p.ts<STALE){pResume(p);return}else if(p)lsDel(LSP)}
if(typeof document!=='undefined'&&document.body)setTimeout(boot,550);

/* ===== uslublar ===== */
var CSS='.wslr{position:fixed;inset:0;z-index:95;color:#fff;font-family:Nunito,system-ui,sans-serif;font-weight:700;background:radial-gradient(120% 80% at 50% 0,#2F5BE0 0,#14206B 48%,#0B1038 100%);overflow:hidden;-webkit-user-select:none;user-select:none}.wslr[hidden]{display:none}.wslr *{box-sizing:border-box;margin:0}.wslr button{font:inherit;color:inherit;border:0;cursor:pointer;background:none}'+
'.wsl-m{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;padding:0 0 28px;-webkit-overflow-scrolling:touch}'+
'.wsl-t{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:10px 12px;background:rgba(14,22,80,.78);backdrop-filter:blur(8px);padding-top:max(10px,env(safe-area-inset-top))}.wsl-t .sp{flex:1}'+
'.wsl-ib{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.14)!important;font-size:16px}.wsl-pill{background:linear-gradient(135deg,#12B5A6,#4B6BFF);padding:5px 12px;border-radius:99px;font-size:12px;font-weight:900;letter-spacing:.04em}.wsl-chip{background:rgba(255,255,255,.16);padding:4px 11px;border-radius:99px;font-size:13px}.wslr button.wsl-chip{background:rgba(255,255,255,.16)}.wsl-chip.low{background:#E5484D;animation:wslpulse 1s ease-in-out infinite}'+
'.wsl-c{max-width:980px;margin:0 auto;padding:14px 16px;display:flex;flex-direction:column;gap:14px;align-items:stretch}.wsl-h{font:800 26px/1.1 "Baloo 2",Nunito,sans-serif;text-align:center}.wsl-h.big{font-size:clamp(30px,5vw,46px);animation:wslpop .7s cubic-bezier(.3,1.6,.5,1)}.wsl-mut{opacity:.7;text-align:center;font-size:14px}.wsl-mut.c{margin-top:-6px}'+
'.wsl-b{padding:14px 22px;border-radius:16px;background:#4B6BFF!important;font-weight:800;font-size:16px;box-shadow:0 4px 0 rgba(0,0,0,.25);transition:transform .12s}.wsl-b:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.25)}.wsl-b.go{background:linear-gradient(135deg,#27C99A,#1AA9CC)!important}.wsl-b.bad{background:#E5484D!important}.wsl-b.ghost{background:rgba(255,255,255,.14)!important;box-shadow:none}.wsl-b.sm{padding:6px 12px;font-size:13px;border-radius:12px}.wsl-b:disabled{opacity:.4;cursor:not-allowed}'+
'.wsl-opts{display:grid;gap:12px;max-width:480px;margin:0 auto;width:100%}.wsl-opt{display:flex;gap:14px;align-items:center;text-align:left;padding:18px;border-radius:22px;background:rgba(255,255,255,.1)!important;border:2px solid rgba(255,255,255,.16);transition:transform .15s}.wsl-opt:hover{transform:translateY(-2px)}.wsl-opt .oi{flex:none;width:54px;height:54px;border-radius:16px;background:rgba(255,255,255,.16);display:grid;place-items:center;font-size:28px}.wsl-opt b{display:block;font:800 20px "Baloo 2",Nunito,sans-serif}.wsl-opt small{display:block;opacity:.8;font-size:14px;font-weight:600;line-height:1.35}.wsl-opt.big{background:linear-gradient(135deg,#12B5A6,#4B6BFF)!important;border-color:transparent;box-shadow:0 8px 24px rgba(18,181,166,.35)}'+
'.wsl-join{display:flex;align-items:center;justify-content:center;gap:22px;flex-wrap:wrap}.wsl-pin{display:grid;gap:6px;justify-items:center}.wsl-pin small{opacity:.7;font-size:13px}.wsl-pin b{font:800 clamp(40px,8vw,64px)/1 "Baloo 2",Nunito,sans-serif;letter-spacing:.08em}.wsl-qr{width:150px;height:150px;background:#fff;border-radius:16px;padding:6px;display:grid;place-items:center;color:#111;font-size:11px;word-break:break-all}.wsl-qr svg{width:100%;height:100%}'+
'.wsl-info{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.wsl-info span{background:rgba(255,255,255,.12);border-radius:99px;padding:5px 13px;font-size:13.5px}'+
'.wsl-set{display:grid;gap:8px;justify-items:center;font-size:14px;background:rgba(255,255,255,.07);border-radius:22px;padding:14px}.wsl-set label{opacity:.8;margin-top:4px;font-weight:800}.wsl-seg{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.wsl-seg button{min-width:48px;padding:9px 14px;border-radius:12px;background:rgba(255,255,255,.12)!important;font-weight:800;transition:transform .12s}.wsl-seg button:active{transform:scale(.95)}.wsl-seg button.on{background:#FFC53D!important;color:#3F2E00;box-shadow:0 3px 0 #C98F00}'+
'.wsl-cnt{text-align:center;font-size:15px}.wsl-cnt b{font:800 26px "Baloo 2",Nunito,sans-serif}'+
'.wsl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px;justify-items:center}.wsl-pt{display:grid;justify-items:center;gap:4px;font-size:12px;text-align:center;padding:8px 6px;border-radius:16px;width:100%;background:rgba(255,255,255,.07);animation:wslpop .45s cubic-bezier(.3,1.7,.5,1) both;animation-delay:calc(var(--k)*40ms)}.wsl-pt b{max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wsl-foot{display:flex;justify-content:center;gap:10px;margin-top:6px}'+
'.wsl-cd{display:grid;justify-items:center;gap:12px;text-align:center;padding:26px 20px}.wsl-cd h2{font:800 24px "Baloo 2",Nunito,sans-serif}.wsl-cd p{opacity:.85}.wslr .em{font-size:44px}.wslr .em.big{font-size:64px}.wslr .em.pop{animation:wstrp 1.1s cubic-bezier(.3,1.7,.5,1) both}.wsl-me{display:grid;justify-items:center;gap:8px;font-size:18px}.wsl-inf{display:grid;gap:10px;justify-items:center;font-size:15px}'+
'.wsl-spin{width:44px;height:44px;border-radius:50%;border:5px solid rgba(255,255,255,.2);border-top-color:#fff;animation:wslrot 1s linear infinite}.wsl-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}'+
'.wsl-mod{position:absolute;inset:0;z-index:20;background:rgba(5,6,24,.6);display:grid;place-items:center;padding:20px;animation:wslfade .2s}.wsl-mod[hidden]{display:none}.wsl-mb{background:#1D2A78;border-radius:22px;padding:22px;max-width:360px;width:100%;display:grid;gap:12px;text-align:center;animation:wslpop .35s cubic-bezier(.3,1.6,.5,1)}.wsl-mb h3{font:800 22px "Baloo 2",Nunito,sans-serif}.wsl-conn{position:absolute;left:0;right:0;top:0;z-index:30;background:#E5484D;text-align:center;padding:6px;font-size:13px}.wsl-conn[hidden]{display:none}'+
/* reyting qatorlari */
'.wsl-bd{display:grid;gap:8px;width:100%;max-width:680px;margin:0 auto}'+
'.wsl-row{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.1);border-radius:16px;padding:9px 12px;border-left:5px solid rgba(255,255,255,.25);text-align:left;color:#fff;animation:wslrow .45s cubic-bezier(.2,1.2,.3,1) both;animation-delay:calc(var(--k)*45ms);transition:background .3s}'+
'.wsl-row.top1{border-left-color:#FFC53D;background:linear-gradient(90deg,rgba(255,197,61,.28),rgba(255,255,255,.1))}.wsl-row.top2{border-left-color:#C9D1E8}.wsl-row.top3{border-left-color:#E0914F}.wsl-row.me{background:rgba(255,197,61,.28);box-shadow:inset 0 0 0 2px #FFC53D}.wsl-row.gone{opacity:.5}.wsl-row.dn{box-shadow:inset 0 0 0 2px #2DD4A7}.wsl-row.hot{animation:wslhot .8s ease-out}'+
'.wsl-rk{font:800 20px "Baloo 2",Nunito,sans-serif;width:30px;text-align:center;flex:none}.wsl-rb{flex:1;min-width:0;display:grid;gap:5px}.wsl-rb b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}.wsl-rb i{display:block;height:8px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden}.wsl-rb u{display:block;height:100%;background:linear-gradient(90deg,#12B5A6,#FFC53D);border-radius:99px;transition:width .7s cubic-bezier(.3,1.2,.4,1)}'+
'.wslr .you{font-size:10px;background:#FFC53D;color:#3F2E00;border-radius:99px;padding:1px 7px;vertical-align:middle;margin-left:3px}'+
'.wsl-rn,.wsl-rf{display:grid;justify-items:center;line-height:1.1;flex:none;min-width:48px}.wsl-rn em{font:900 22px "Baloo 2",Nunito,sans-serif;font-style:normal;color:#FFD76A}.wsl-rf b{font:800 17px "Baloo 2",Nunito,sans-serif}.wsl-rn small,.wsl-rf small{font-size:10.5px;opacity:.7;font-weight:700}'+
'.wsl-feed{display:grid;gap:6px;max-width:680px;margin:0 auto;width:100%}.wsl-feed:empty{display:none}.wsl-fi{display:flex;align-items:center;gap:9px;background:rgba(18,181,166,.22);border-radius:12px;padding:6px 11px;font-size:14px;animation:wslrow .4s cubic-bezier(.2,1.2,.3,1) both;animation-delay:calc(var(--k)*60ms)}'+
'.wsl-pod{display:flex;align-items:flex-end;justify-content:center;gap:12px;flex-wrap:nowrap;min-height:210px}.wsl-pc{width:min(30%,190px);background:rgba(255,255,255,.12);border-radius:22px 22px 0 0;padding:12px 8px;display:grid;justify-items:center;gap:4px;text-align:center;animation:wslrise .8s cubic-bezier(.2,1.2,.3,1) both;animation-delay:calc(var(--k)*.28s)}.wsl-pc.p1{background:linear-gradient(180deg,rgba(255,197,61,.4),rgba(255,197,61,.12));padding-bottom:34px}.wsl-pc.p2{padding-bottom:20px}.wsl-pc.p3{padding-bottom:10px}.wsl-pc .md{font-size:34px;animation:wsltrp .9s cubic-bezier(.3,1.8,.5,1) both;animation-delay:calc(var(--k)*.28s + .5s)}.wsl-pc b{font:800 16px "Baloo 2",Nunito,sans-serif;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wsl-pc em{font:900 28px "Baloo 2",Nunito,sans-serif;font-style:normal;color:#FFD76A}.wsl-pc small{font-size:11.5px;opacity:.8}'+
'.wsl-stats{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.wsl-stats div{background:rgba(255,255,255,.12);border-radius:16px;padding:10px 16px;min-width:88px;animation:wslpop .5s cubic-bezier(.3,1.7,.5,1) both}.wsl-stats div:nth-child(2){animation-delay:.12s}.wsl-stats div:nth-child(3){animation-delay:.24s}.wsl-stats b{display:block;font:900 26px "Baloo 2",Nunito,sans-serif}.wsl-stats small{opacity:.75;font-size:12px}'+
'@media(min-width:900px){.wsl-bd.pj{column-count:2;column-gap:14px;max-width:1180px;display:block}.wsl-bd.pj .wsl-row{margin-bottom:8px;break-inside:avoid}}'+
'@media(min-width:1000px){.wsl-c{max-width:1280px}.wsl-h{font-size:38px}.wsl-row{padding:12px 16px}.wsl-rb b{font-size:20px}.wsl-rn em{font-size:30px}.wsl-pin b{font-size:84px}.wsl-qr{width:220px;height:220px}.wsl-chip{font-size:16px}.wsl-pt{font-size:14px}}'+
'@keyframes wslpop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}@keyframes wslrot{to{transform:rotate(1turn)}}@keyframes wslfade{from{opacity:0}}@keyframes wslpulse{50%{transform:scale(1.08)}}'+
'@keyframes wslrow{from{opacity:0;transform:translateX(-26px)}to{opacity:1;transform:none}}@keyframes wslhot{0%{background:rgba(255,197,61,.55);transform:scale(1.03)}100%{transform:none}}'+
'@keyframes wslrise{from{transform:translateY(70px);opacity:0}to{transform:none;opacity:1}}@keyframes wsltrp{0%{transform:scale(0) rotate(-60deg)}100%{transform:none}}@keyframes wstrp{0%{transform:scale(0) rotate(-40deg)}60%{transform:scale(1.3) rotate(8deg)}100%{transform:none}}'+
'.wslr .na,.wslr .na *{animation:none!important}.wsl-bd.na .wsl-row:not(.hot){animation:none}.wslr .na .wsl-row.hot{animation:wslhot .8s ease-out!important}'+
'@media(prefers-reduced-motion:reduce){.wslr *{animation:none!important;transition:none!important}}';
})();
