/* InterDars — Krossvord xonasi (sinfda birgalikda). Supabase Realtime Broadcast (race.js bilan bir xil kanal).
   2-BOSQICH: xona ochish (PIN/QR), ishtirokchilar qo‘shilishi, rejim (individual / jamoaviy), jamoa tuzish
   (tasodifiy / mezbon belgilaydi / o‘quvchi o‘zi tanlaydi), o‘yinni boshlash — hamma krossvordni oladi.
   3-BOSQICH: har bir so‘z topilganda natija mezbonga boradi (jonli reyting), o‘quvchida 🏆 belgisi, yakuniy podium.
   4-BOSQICH: jamoaviy rejimda jamoa BITTA umumiy to‘rni yechadi: harflar, kim qaysi so‘zda ekani va topilgan so‘zlar jonli sinxronlanadi.
   5-BOSQICH: vaqt chegarasi (teskari sanoq), to‘xtatish/davom, kech qo‘shilish, qayta o‘ynash, proyektor ko‘rinishi, xabarlarni yig‘ib yuborish.
   live.js'dan keyin, crossword.js'dan keyin yuklanadi. */
(function(){
'use strict';
if(window.CwRoom)return;
var LSH='idCwHost',LSP='idCwPlayer',MAXP=200,STALE=3*3600*1000;
var TMS=[{e:'🦊',n:'Qizil jamoa',c:'#FF3B5C'},{e:'🐬',n:'Ko‘k jamoa',c:'#2D7BFF'},{e:'🐸',n:'Yashil jamoa',c:'#1FCB8A'},{e:'🦁',n:'Sariq jamoa',c:'#FFB400'},{e:'🦄',n:'Binafsha jamoa',c:'#8A63F5'}];

/* ===== yordamchilar ===== */
function $(s,r){return (r||document).querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ls(k){try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch(e){return null}}
function lsSet(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function lsDel(k){try{sessionStorage.removeItem(k)}catch(e){}}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function cleanName(s){s=String(s||'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,20);return s||'Ishtirokchi'}
function LQ(){return window.LiveQuiz||{}}
function say(m){if(LQ().say)LQ().say(m)}
function av(a,s,n){return LQ().av?LQ().av(a,s,n,true):'<span class="jq-av" style="--s:'+s+'px;background:#4B6BFF"><span class="jq-av-initial">'+esc(String(n||'?').charAt(0))+'</span></span>'}
function obs(r){if(LQ().observe&&r)LQ().observe(r)}
function pinFmt(p){return p.slice(0,3)+' '+p.slice(3)}
function tm(i){return TMS[((i%TMS.length)+TMS.length)%TMS.length]}
function clone(o){return JSON.parse(JSON.stringify(o))}
function otherActive(){return (window.Adventure&&window.Adventure.active&&window.Adventure.active())||(LQ().active&&LQ().active())||(window.League&&window.League.active&&window.League.active())||(window.TeamRace&&window.TeamRace.active&&window.TeamRace.active())||(window.WsRoom&&window.WsRoom.active&&window.WsRoom.active())||(window.XatoRoom&&window.XatoRoom.active&&window.XatoRoom.active())}

/* ===== sof mantiq (sinash uchun _t orqali ochiq) ===== */
function minTeams(n,want){return Math.max(2,Math.min(+want||2,5,n))}
/* H.pl dagi ishtirokchilarga jamoa (p.t) beradi. solo: -1. rand: aralashtirib. host/self: belgilanmaganlar eng kichik jamoaga. */
function assign(pl,mode,pk,tc){
  var ids=Object.keys(pl).map(function(k){return pl[k]});
  if(mode!=='team'){ids.forEach(function(p){p.t=-1});return 0}
  tc=minTeams(ids.length,tc);
  if(pk==='rand'){shuffle(ids.slice()).forEach(function(p,k){p.t=k%tc})}
  else{
    ids.forEach(function(p){if(p.t>=tc)p.t=-1});
    var cnt=[];for(var i=0;i<tc;i++)cnt.push(0);
    ids.forEach(function(p){if(p.t>=0)cnt[p.t]++});
    shuffle(ids.filter(function(p){return p.t<0})).forEach(function(p){var m=0;for(var j=1;j<tc;j++)if(cnt[j]<cnt[m])m=j;p.t=m;cnt[m]++})}
  return tc}

/* ===== O‘RINLAR SETKASI (kutish xonasida jamoa ichidagi joylar) =====
   Har jamoada cap ta o‘rin bor (har doim kamida bitta bo‘sh o‘rin qoladi). Ishtirokchi bo‘sh o‘rinni bosib joyini almashtiradi. */
function seatCapN(n,tc,mx){return Math.max(2,Math.min(12,Math.max(Math.ceil(n/Math.max(1,tc))+1,(mx||0)+1)))}
function seatCap(){var l=plist().filter(function(p){return!p.gone}),mx=-1;l.forEach(function(p){if(p.t>=0&&p.t<H.tc&&(p.sl|0)>mx)mx=p.sl|0});return seatCapN(l.length,H.tc,mx)}
function seatTaken(ti,si,except){return plist().some(function(q){return!q.gone&&q!==except&&q.t===ti&&q.sl===si})}
function firstFree(ti,except){var cap=seatCap();for(var s=0;s<cap;s++)if(!seatTaken(ti,s,except))return s;return -1}
function takeSeat(p,ti,si){if(!p||!(ti>=0&&ti<H.tc))return false;var cap=seatCap();if(!(si>=0&&si<cap))return false;if(seatTaken(ti,si,p))return false;p.t=ti;p.sl=si;return true}
function clearSeat(p){p.t=-1;p.sl=-1}
/* boshlanishda: jamoasi bor, lekin o‘rni yo‘qlar (yoki ikki kishi bir o‘rinda) — bo‘sh o‘rinlarga joylanadi */
function seatFix(){plist().forEach(function(p){if(p.gone)return;if(p.t>=0&&(p.sl==null||p.sl<0||seatTaken(p.t,p.sl,p)))p.sl=-1});
  plist().forEach(function(p){if(!p.gone&&p.t>=0&&(p.sl==null||p.sl<0)){var f=firstFree(p.t,p);p.sl=f<0?0:f}})}
/* ===== tarmoq ===== */
var NET={ch:null,ok:false};
function netOpen(pin,onMsg,onSt){netClose();var sb=window.sb;if(!sb||!sb.channel)return false;
  var ch=sb.channel('idlive-'+pin,{config:{broadcast:{self:false,ack:false}}});
  ch.on('broadcast',{event:'m'},function(e){try{if(NET.ch===ch)onMsg(e.payload||{})}catch(err){console.warn('cwroom',err)}});
  if(window.Watch)window.Watch.tap(ch,{get:function(){return{H:H,P:P}},drop:function(id){hMsg({t:'bye',p:id})},leave:function(msg){leave(msg)}});
  ch.subscribe(function(s){if(NET.ch!==ch)return;NET.ok=s==='SUBSCRIBED';onSt(s)});NET.ch=ch;return true}
function netClose(d){var ch=NET.ch;NET.ch=null;NET.ok=false;if(!ch)return;setTimeout(function(){try{window.sb.removeChannel(ch)}catch(e){}},d||0)}
function send(p){var ch=NET.ch;if(!ch)return;if(ch.state?ch.state!=='joined':!NET.ok)return;try{var r=ch.send({type:'broadcast',event:'m',payload:p});if(r&&r.catch)r.catch(function(){})}catch(e){}}

/* ===== overlay ===== */
var R=null,M=null,H=null,P=null,HT=0,TMR=[],HSEL=null;
function after(ms,fn){var t=setTimeout(fn,ms);TMR.push(t);return t}
function clearTMR(){TMR.forEach(clearTimeout);TMR=[]}
function mount(){if(R)return;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  R=document.createElement('div');R.className='cwr';R.hidden=true;R.setAttribute('role','dialog');R.setAttribute('aria-label','Krossvord xonasi');
  R.innerHTML='<div class="cwm" id="cwm"></div><div class="cwmod" id="cwmod" hidden></div><div class="cwconn" id="cwconn" hidden>⚠️ Aloqa uzildi — qayta ulanmoqda…</div>';
  document.body.appendChild(R);M=$('#cwm');R.addEventListener('click',onClick)}
function openOv(){mount();R.hidden=false;document.body.style.overflow='hidden';if(window.idOv)window.idOv.open(clBack)}
function closeOv(){if(R)R.hidden=true;document.body.style.overflow='';if(window.idOv)window.idOv.close(clBack)}
function clBack(){if(!R||R.hidden)return false;var m=$('#cwmod');if(m&&!m.hidden){modalClose();return true}
  if(H||P){askExit();return true}CH=null;R.hidden=true;document.body.style.overflow='';return false}
function view(h){mount();M.innerHTML=h;obs(M)}
function modal(h,k){var m=$('#cwmod');m.dataset.k=k||'';m.innerHTML='<div class="cwmb">'+h+'</div>';m.hidden=false}
function modalClose(){var m=$('#cwmod');if(m){m.hidden=true;m.innerHTML='';m.dataset.k=''}}
function conn(bad){var c=$('#cwconn');if(c)c.hidden=!bad}
function topbar(extra){return '<div class="cwt"><button class="cwib" data-act="exit" aria-label="Chiqish">✕</button><span class="cwpill">🧩 KROSSVORD</span>'+(extra||'')+'<span class="sp"></span>'+(H?'<button class="cwib" data-act="fs" aria-label="To‘liq ekran" title="To‘liq ekran (proyektor uchun)">⛶</button>':'')+'</div>'}
function joinUrl(){return location.origin+'/join#j='+H.pin}
function qr(text){var b=$('#cwqr');if(!b)return;
  function go(){try{var q=window.qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),d='';for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';b.innerHTML='<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges"><path d="'+d+'" fill="#111"/></svg>'}catch(e){b.textContent=text}}
  if(window.qrcode)go();else b.textContent=text}
function leave(msg){clearTMR();clearInterval(HC);try{if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(x){}
  if(H){send({t:'end'});clearInterval(HT);H=null;lsDel(LSH)}
  if(P){send({t:'bye',p:P.pid});clearInterval(P.hl);clearInterval(P.pi);if(P.playing&&window.Crossword&&window.Crossword.stop)window.Crossword.stop();P=null;lsDel(LSP)}
  netClose(350);modalClose();closeOv();if(msg)say(msg)}
function askExit(){if(!(H||P)){CH=null;modalClose();closeOv();return}if($('#cwmod').dataset.k==='exit')return;
  modal('<div class="em">⚠️</div><h3>'+(H?'Xonani yopasizmi?':'Xonadan chiqasizmi?')+'</h3><p>'+(H?'Krossvord hamma ishtirokchilar uchun to‘xtaydi.':'Siz xonadan chiqib ketasiz.')+'</p><div class="cwbtns"><button class="cwlb ghost" data-act="mclose">Qolish</button><button class="cwlb bad" data-act="exitok">'+(H?'Yopish':'Chiqish')+'</button></div>','exit')}

/* ===== TANLOV: yakka yoki xona ===== */
function choose(l){
  if(!l||!l.cw||!(l.cw.words||[]).length){say('Krossvordda so‘zlar topilmadi');return}
  if(H||P){openOv();return}
  if(otherActive()){if(LQ().open)LQ().open();return}
  openOv();
  view(topbar()+'<div class="cwlc"><h2 class="cwh">'+esc(l.title||'Krossvord')+'</h2><p class="cwmut c">Qanday o‘tkazamiz?</p><div class="cwopts">'+
    '<button class="cwopt" data-act="solo"><b>🧩 O‘zim yechaman</b><small>Oddiy ko‘rinishda, xonasiz — sinab ko‘rish uchun</small></button>'+
    '<button class="cwopt big" data-act="room"><b>👥 Sinfda birgalikda</b><small>Xona ochiladi, o‘quvchilar telefondan qo‘shiladi: individual yoki jamoaviy</small></button></div></div>');
  CH=l}
var CH=null;

/* ===== TASHKILOTCHI ===== */
function hostRoom(l){
  if(!window.sb||!window.sb.channel){say('Jonli rejim uchun internet kerak');return}
  H={v:1,pin:String(100000+Math.floor(Math.random()*900000)),lid:l.id,title:l.title||'Krossvord',cw:(window.Crossword&&window.Crossword.prep?window.Crossword.prep(clone(l.cw)):clone(l.cw)),mode:'solo',pk:'rand',tc:2,lim:0,late:1,pz:0,pms:0,ph:'lobby',pl:{},n:0,ts:Date.now()};
  hBoot()}
function hBoot(){openOv();
  netOpen(H.pin,hMsg,function(s){var bad=s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED';conn(bad);if(s==='SUBSCRIBED')bcast()});
  persist(1);hRender();
  clearInterval(HT);var hb=0;HT=setInterval(function(){if(H&&++hb%12===0)send({t:'h',ph:H.ph,rem:hRem(),pz:H.pz?1:0})},500)}
var persT=0;function persist(now){if(!H)return;clearTimeout(persT);if(now){H.ts=Date.now();lsSet(LSH,H)}else persT=setTimeout(function(){if(H){H.ts=Date.now();lsSet(LSH,H)}},300)}
function plist(){return Object.keys(H.pl).map(function(k){return H.pl[k]}).sort(function(a,b){return a.i-b.i})}
function ros(){return plist().map(function(p){return[p.i,p.n,p.a,p.t,p.gone?1:0,p.f||0,p.s||0,p.d?1:0,p.e||0,p.sl==null?-1:p.sl]})}
function tz(){return H.TS?Object.keys(H.TS).map(function(k){var T=H.TS[k];return[+k,Object.keys(T.w).length,T.s,T.d?1:0,T.e||0]}):[]}
/* o‘yin vaqti: to‘xtatilgan (pauza) vaqt hisobga olinmaydi */
function hEl(){var e=(H.pz?H.pz0:Date.now())-H.t0-(H.pms||0);return Math.max(0,e/1000)}
function hRem(){return H.ph==='play'&&H.lim?Math.max(0,Math.round(H.lim-hEl())):null}
function smallTeam(){var cnt=[];for(var i=0;i<H.tc;i++)cnt.push(0);plist().forEach(function(p){if(!p.gone&&p.t>=0&&p.t<H.tc)cnt[p.t]++});var m=0;for(var j=1;j<H.tc;j++)if(cnt[j]<cnt[m])m=j;return m}
function snap(){return{ph:H.ph,mode:H.mode,pk:H.pk,tc:H.tc,cap:seatCap(),ttl:H.title,N:H.N||0,ros:ros(),tz:tz(),lim:H.lim||0,rem:hRem(),pz:H.pz?1:0,why:H.why||'',late:H.late===0?0:1}}
function rankTeams(a){return a.slice().sort(function(x,y){return(y[1]-x[1])||(y[2]-x[2])||((x[3]?x[4]:1e9)-(y[3]?y[4]:1e9))||(x[0]-y[0])})}
function memLine(S,ti){return S.ros.filter(function(r){return r[3]===ti&&!r[4]}).map(function(r){return esc(r[1])+' <b>'+r[5]+'</b>'}).join(' · ')}
function teamRowHtml(t,k,S,me){var T=tm(t[0]),pct=S.N?Math.min(100,Math.round(t[1]/S.N*100)):0;
  return '<div class="cwrow tm'+(t[0]===me?' me':'')+(t[3]?' dn':'')+'" style="--c:'+T.c+'"><span class="cwrk">'+(k+1)+'</span><span class="cwte">'+T.e+'</span><div class="cwrb"><b>'+T.n+'</b><i><u style="width:'+pct+'%"></u></i><small>'+memLine(S,t[0])+'</small></div><em>'+t[1]+(S.N?'/'+S.N:'')+(t[3]?' ✅':'')+'</em></div>'}
function teamBoardHtml(S,me){return rankTeams(S.tz||[]).map(function(t,k){return teamRowHtml(t,k,S,me)}).join('')||'<p class="cwmut">Hali natija yo‘q</p>'}
/* reyting: ko‘proq so‘z → ko‘proq ball → tezroq tugatgan → oldin qo‘shilgan */
function rankRows(rows){return rows.slice().sort(function(a,b){return((b[5]||0)-(a[5]||0))||((b[6]||0)-(a[6]||0))||((a[7]?a[8]:1e9)-(b[7]?b[8]:1e9))||(a[0]-b[0])})}
function tfmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
function rowHtml(r,k,N,team){var T=team&&r[3]>=0?tm(r[3]):null,pct=N?Math.min(100,Math.round(r[5]/N*100)):0;
  return '<div class="cwrow'+(r[4]?' gone':'')+(r[7]?' dn':'')+'"'+(T?' style="--c:'+T.c+'"':'')+'><span class="cwrk">'+(k+1)+'</span>'+av(r[2],38,r[1])+'<div class="cwrb"><b>'+esc(r[1])+(T?' '+T.e:'')+'</b><i><u style="width:'+pct+'%"></u></i></div><em>'+r[5]+(N?'/'+N:'')+(r[7]?' ✅':'')+'</em></div>'}
function boardHtml(S,meId){return rankRows(S.ros).map(function(r,k){return rowHtml(r,k,S.N,S.mode==='team').replace('class="cwrow','class="cwrow'+(r[0]===meId?' me':''))}).join('')||'<p class="cwmut">Hali natija yo‘q</p>'}
/* Supabase Broadcast: bitta mijozga ~10 xabar/s. Mezbon holatni 220 ms da bir martadan ko‘p yubormaydi (yig‘ib). */
var bT=0;function bcast(){if(!H||bT)return;bT=setTimeout(function(){bT=0;if(H)send(Object.assign({t:'s'},snap()))},220)}
function dirty(){bcast();if(H&&H.ph==='lobby')hLobbyUpdate();else if(H&&H.ph==='play')hPlayUpdate();persist()}
function hMsg(m){if(!H||!m)return;
  if(m.t==='hi'&&window.Watch&&window.Watch.banned(H.pin,String(m.p||'')))return;
  if(m.t==='hi'){var id=String(m.p||'');if(id.length<6||id.length>20)return;var p=H.pl[id],nm=cleanName(m.n),a=m.a==null?-1:+m.a;
    if(!p){if(H.ph==='fin'){send({t:'deny',to:id,why:'fin'});return}
      if(H.ph==='play'&&H.late===0){send({t:'deny',to:id,why:'late'});return}
      if(Object.keys(H.pl).length>=MAXP){send({t:'deny',to:id,why:'full'});return}
      p=H.pl[id]={id:id,i:++H.n,n:nm,a:a,t:-1,sl:-1};
      /* kech qo‘shilgan: 0 dan boshlaydi; jamoaviyda eng kichik jamoaga tushadi (jamoa topgan so‘zlarni jamoadoshlardan oladi) */
      if(H.ph==='play'){p.f=0;p.s=0;p.d=0;p.e=0;if(H.mode==='team')p.t=smallTeam()}
      dirty()}
    else{if(p.n!==nm||p.a!==a){p.n=nm;p.a=a;dirty()}if(p.gone){p.gone=false;dirty()}}
    if(m.cw){send(Object.assign({t:'s',to:id,you:p.i},snap()));if(H.ph==='play')send({t:'go',to:id,cw:H.cw})}
    else send({t:'cw',to:id});
    persist()}
  else if(m.t==='pick'){var q=H.pl[m.p];if(!q||H.ph!=='lobby'||H.mode!=='team'||H.pk!=='self')return;var v=+m.ti;if(v>=0&&v<H.tc){var fs=firstFree(v,q);if(fs>=0){q.t=v;q.sl=fs;dirty()}}}
  else if(m.t==='seat'){var qs=H.pl[m.p];if(!qs||qs.gone||H.ph!=='lobby'||H.mode!=='team'||H.pk!=='self')return;if(takeSeat(qs,+m.ti,+m.si))dirty();else bcast()}
  else if(m.t==='pg'){var p2=H.pl[m.p];if(!p2||H.ph!=='play')return;
    var f=Math.max(0,Math.min(+m.f|0,60)),N=Math.max(0,Math.min(+m.N|0,60));if(N>(H.N||0)){H.N=N;bcast()}
    if(p2.gone){p2.gone=false;bcast()}
    if(f<(p2.f||0))return;var s2=Math.max(0,Math.min(+m.s|0,99999)),d=m.d?1:0,e=Math.max(0,Math.min(+m.e|0,86400));
    if(p2.f===f&&p2.s===s2&&!!p2.d===!!d)return;
    p2.f=f;p2.s=s2;p2.d=d;p2.e=e;bcast();hPlayUpdate();persist();if(d)hAllDone()}
  else if(m.t==='tc'){var pq=H.pl[m.p];if(!pq||H.ph!=='play'||H.mode!=='team'||pq.t!==+m.ti)return;var T=H.TS&&H.TS[pq.t];if(!T)return;
    var N=Math.max(0,Math.min(+m.N|0,60));if(N>(H.N||0))H.N=N;
    if(m.k==='fd'){var ci=+m.ci;if(!(ci>=0&&ci<60)||T.w[ci]!=null)return;T.w[ci]=pq.i;T.s+=Math.max(0,Math.min(+m.g|0,60));pq.f=(pq.f||0)+1;
      if(H.N&&Object.keys(T.w).length>=H.N&&!T.d){T.d=1;T.e=Math.round(hEl())}tchg()}
    else if(m.k==='pn'){var d=+m.d|0;if(d<0&&d>=-5){T.s=Math.max(0,T.s+d);tchg()}}
    else if(m.k==='gs'){if(!T.gs){T.gs=1;T.s+=20;tchg()}}
    else if(m.k==='tq'){send({t:'tc',k:'tf',to:pq.id,ti:pq.t,ws:Object.keys(T.w).map(Number),s:T.s})}}
  else if(m.t==='bye'){var z=H.pl[m.p];if(z){if(H.ph==='lobby')delete H.pl[m.p];else z.gone=true;dirty();if(H.ph==='play')hPlayUpdate()}}}
function hStart(){if(!H||H.ph!=='lobby')return;
  Object.keys(H.pl).forEach(function(k){if(H.pl[k].gone)delete H.pl[k]});
  var n=plist().length;if(n<(H.mode==='team'?2:1)){say(H.mode==='team'?'Jamoaviy rejim uchun kamida 2 ishtirokchi kerak':'Kamida 1 ishtirokchi kerak');return}
  if(H.mode==='team'){H.tc=assign(H.pl,H.mode,H.pk,H.tc);seatFix()}else assign(H.pl,'solo');
  plist().forEach(function(p){p.f=0;p.s=0;p.d=0;p.e=0});H.N=H.N||0;
  if(H.mode==='team'){H.TS={};for(var t=0;t<H.tc;t++)H.TS[t]={w:{},s:0,d:0,e:0,gs:0}}else H.TS=null;
  H.ph='play';H.t0=Date.now();H.pz=0;H.pz0=0;H.pms=0;H.why='';persist(1);send(Object.assign({t:'s'},snap()));send({t:'go',cw:H.cw});hRender()}
function tchg(){bcast();hPlayUpdate();persist();hAllDone()}
/* hamma tugatganmi? (kech qo‘shilgan yangi o‘yinchi 2.5 s ichida kirsa, o‘yin tugamaydi) */
function allDoneNow(){if(!H||H.ph!=='play')return false;
  if(H.mode==='team'){var ks=Object.keys(H.TS||{});return !!ks.length&&ks.every(function(k){return H.TS[k].d})}
  var l=plist().filter(function(p){return!p.gone});return !!l.length&&l.every(function(p){return p.d})}
function hAllDone(){if(allDoneNow())after(2500,function(){if(allDoneNow())hFinish()})}
function hFinish(why){if(!H||H.ph!=='play')return;H.ph='fin';H.why=why||'';H.pz=0;H.tend=Date.now();clearInterval(HC);persist(1);send(Object.assign({t:'s'},snap()));hRender()}
/* tashkilotchi to‘xtatadi / davom ettiradi: o‘quvchilarda kiritish bloklanadi, vaqt qotadi */
function hPause(){if(!H||H.ph!=='play')return;
  if(H.pz){H.pms=(H.pms||0)+Date.now()-H.pz0;H.pz=0}else{H.pz=1;H.pz0=Date.now()}
  persist(1);send(Object.assign({t:'s'},snap()));hPlay()}
/* qayta o‘ynash: o‘sha ishtirokchilar bilan kutish xonasiga qaytadi, natijalar nollanadi */
function hReplay(){if(!H||H.ph!=='fin')return;
  Object.keys(H.pl).forEach(function(k){if(H.pl[k].gone)delete H.pl[k]});
  plist().forEach(function(p){p.f=0;p.s=0;p.d=0;p.e=0;if(H.mode!=='team'||H.pk==='rand')clearSeat(p)});
  H.TS=null;H.why='';H.pz=0;H.pms=0;H.ph='lobby';clearInterval(HC);
  persist(1);send(Object.assign({t:'s'},snap()));hRender()}
function askFinish(){if($('#cwmod').dataset.k==='fin')return;
  modal('<div class="em">⏹</div><h3>O‘yinni tugatamizmi?</h3><p>Hozirgi natijalar bo‘yicha yakun chiqariladi.</p><div class="cwbtns"><button class="cwlb ghost" data-act="mclose">Davom etsin</button><button class="cwlb bad" data-act="finishok">Tugatish</button></div>','fin')}
function showQr(){if(!H)return;modal('<h3>Qo‘shilish</h3><div id="cwqr" class="cwqr" style="margin:0 auto"></div><div class="cwpin"><b>'+pinFmt(H.pin)+'</b></div><div class="cwbtns"><button class="cwlb ghost" data-act="mclose">Yopish</button></div>','qr');qr(joinUrl())}
function toggleFs(){try{var d=document;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{var e=R||d.documentElement;(e.requestFullscreen||e.webkitRequestFullscreen).call(e)}}catch(x){}}
var HC=0;
function hRender(){if(!H)return;if(H.ph==='lobby')hLobby();else if(H.ph==='play')hPlay();else hFin()}
function seg(items,cur,act,extra){return '<div class="seg">'+items.map(function(it){return '<button class="'+(cur===it[0]?'on':'')+'" data-act="'+act+'" data-v="'+it[0]+'"'+(extra||'')+'>'+it[1]+'</button>'}).join('')+'</div>'}
function hLobby(){
  var team=H.mode==='team';
  view(topbar('<b class="cwchip">Kutish xonasi</b>')+'<div class="cwlc lobby"><div class="cwjoin"><div class="cwpin"><small>Qo‘shilish ID</small><b>'+pinFmt(H.pin)+'</b><button class="cwlb ghost sm" data-act="share">🔗 Havola</button></div><div id="cwqr" class="cwqr"></div></div>'+
    '<h2 class="cwh">'+esc(H.title)+'</h2><div class="cwset"><label>Rejim</label>'+seg([['solo','👤 Individual'],['team','👥 Jamoaviy']],H.mode,'mode')+
    (team?'<label>Jamoalar soni</label>'+seg([[2,'2'],[3,'3'],[4,'4'],[5,'5']],H.tc,'tc')+'<label>Jamoalar qanday tuziladi</label>'+seg([['rand','🎲 Tasodifiy'],['host','✋ Men belgilayman'],['self','🙋 O‘zlari tanlaydi']],H.pk,'pk'):'')+
    '<label>Vaqt chegarasi</label>'+seg([[0,'♾ Cheksiz'],[300,'5 daq'],[600,'10 daq'],[900,'15 daq'],[1200,'20 daq']],H.lim||0,'lim')+
    '<label>O‘yin boshlangach qo‘shilish</label>'+seg([[1,'✅ Mumkin'],[0,'⛔ Yo‘q']],H.late===0?0:1,'late')+'</div>'+
    '<div class="cwnote" id="cwnote"></div><div class="cwcnt"><b id="cwcnt">0</b> ishtirokchi</div><div class="cwgrid" id="cwgrid"></div>'+
    '<div class="cwfoot"><button class="cwlb go" data-act="start" id="cwstart" disabled>▶ Boshlash</button></div></div>');
  if(window.Lobby){var q=function(s){return M.querySelector(s)};window.Lobby.host({mount:q('.cwlc'),pin:q('.cwpin'),qr:q('#cwqr'),share:q('.cwpin [data-act=share]'),count:q('.cwcnt'),start:q('#cwstart'),extra:[q('.cwh'),q('#cwnote')],grid:q('#cwgrid'),settings:[q('.cwset')]})}
  hLobbyUpdate();qr(joinUrl())}
function hLobbyUpdate(){var g=$('#cwgrid');if(!g||!H)return;var l=plist().filter(function(p){return!p.gone}),team=H.mode==='team';
  $('#cwcnt').textContent=l.length;
  var seatMode=team&&(H.pk==='host'||H.pk==='self');g.className='cwgrid'+(seatMode?' seatmode':'');
  if(seatMode&&l.length){var SS=snap();g.innerHTML=seatsHtml(SS,-1,H.pk==='host'?'h':'r',H.pk==='host'?HSEL:null)}
  else g.innerHTML=l.map(function(p){var T=team&&p.t>=0&&p.t<H.tc?tm(p.t):null;
    return '<div class="cwpt'+(T?' tt':'')+'"'+(T?' style="--c:'+T.c+'"':'')+'>'+av(p.a,52,p.n)+'<b>'+esc(p.n)+'</b>'+(team?'<em>'+(T?T.e+' '+T.n.replace(' jamoa',''):'')+'</em>':'')+'</div>'}).join('')||'<p class="cwmut">Ishtirokchilar telefondan ID yoki QR orqali qo‘shiladi…</p>';
  obs(g);if(window.Watch&&window.Watch.kickable)window.Watch.kickable(g.querySelectorAll(seatMode?'.cwseat[data-i]':'.cwpt'),l.map(function(p){return p.i}));
  var b=$('#cwstart');if(b)b.disabled=l.length<(team?2:1);
  var nt=$('#cwnote');if(nt){if(!team)nt.innerHTML='';
    else if(l.length<2)nt.innerHTML='Jamoaviy rejim uchun kamida <b>2</b> ishtirokchi kerak';
    else if(H.pk==='rand'){var tc=minTeams(l.length,H.tc);nt.innerHTML='Boshlaganda <b>'+tc+'</b> jamoaga tasodifiy bo‘linadi'}
    else if(H.pk==='host')nt.innerHTML=HSEL!=null?'Endi jamoadagi <b>bo‘sh o‘rinni</b> bosing':'Ishtirokchini bosib tanlang, so‘ng jamoadagi <b>bo‘sh o‘rinni</b> bosing. Joylashmaganlar boshlanganda o‘zi joylashadi';
    else nt.innerHTML='O‘quvchilar telefonida <b>bo‘sh o‘rinni bosib</b> jamoasini tanlaydi va joyini almashtira oladi. Tanlamaganlar boshlanganda o‘zi joylashadi';nt.style.display=nt.innerHTML?'':'none'}}
/* o‘rinlar setkasi: kind = 'p' (ishtirokchi: bo‘sh o‘rinni bosadi), 'h' (mezbon belgilaydi: avval ishtirokchi, keyin o‘rin), 'r' (faqat ko‘rish) */
function seatsHtml(S,me,kind,sel){var live=S.ros.filter(function(r){return!r[4]}),cap=S.cap||3,h='<div class="cwsg">',t,s;
  for(t=0;t<S.tc;t++){var T=tm(t),seats=[],cnt=0;
    live.forEach(function(r){if(r[3]===t){cnt++;if(r[9]>=0)seats[r[9]]=r}});
    h+='<div class="cwsc'+(kind==='p'&&myTeamOf(S,me)===t?' mine':'')+'" style="--c:'+T.c+'"><div class="cwsh"><span>'+T.e+'</span><b>'+T.n.replace(' jamoa','')+'</b><em>'+cnt+'</em></div><div class="cwss">';
    for(s=0;s<cap;s++){var r=seats[s];
      if(r){var mine=r[0]===me,on=sel===r[0];
        h+=(kind==='h'?'<button class="cwseat on'+(on?' sel':'')+'" data-act="hsel" data-i="'+r[0]+'">':'<div class="cwseat on'+(mine?' me':'')+'">')+av(r[2],26,r[1])+'<b>'+esc(r[1])+'</b>'+(kind==='h'?'</button>':'</div>')}
      else if(kind==='p')h+='<button class="cwseat free" data-act="seat" data-t="'+t+'" data-s="'+s+'" aria-label="'+esc(T.n)+': bo‘sh o‘rin '+(s+1)+'"><span>＋</span><small>bo‘sh</small></button>';
      else if(kind==='h'&&sel!=null)h+='<button class="cwseat free" data-act="hseat" data-t="'+t+'" data-s="'+s+'"><span>＋</span><small>bu yerga</small></button>';
      else h+='<div class="cwseat free ro"><small>bo‘sh</small></div>'}
    h+='</div></div>'}
  h+='</div>';
  var pool=live.filter(function(r){return!(r[3]>=0&&r[3]<S.tc)});
  if(pool.length||kind==='h'){h+='<div class="cwpool"><small>'+(kind==='p'?'O‘rin tanlamaganlar':'Jamoasizlar')+'</small><div>'+pool.map(function(r){var mine=r[0]===me,on=sel===r[0];
    return kind==='h'?'<button class="cwseat on pl'+(on?' sel':'')+'" data-act="hsel" data-i="'+r[0]+'">'+av(r[2],26,r[1])+'<b>'+esc(r[1])+'</b></button>':'<span class="cwseat on pl'+(mine?' me':'')+'">'+av(r[2],26,r[1])+'<b>'+esc(r[1])+'</b></span>'}).join('')+(kind==='h'&&sel!=null?'<button class="cwseat free" data-act="hpool"><small>jamoasiz qilish</small></button>':'')+(!pool.length&&kind==='h'?'<small>hamma joylashgan</small>':'')+'</div></div>'}
  return h}
function myTeamOf(S,me){for(var k=0;k<S.ros.length;k++)if(S.ros[k][0]===me)return S.ros[k][3];return -1}
/* mezbon ekranida vaqt: chegara bo‘lsa teskari sanoq (tugasa o‘yin o‘zi yakunlanadi), bo‘lmasa o‘tgan vaqt */
function hTick(){if(!H||H.ph!=='play')return;var r=hRem();
  if(H.lim&&!H.pz&&r<=0){hFinish('time');return}
  var t=$('#cwtm');if(t){t.textContent=(H.pz?'⏸ ':'')+(H.lim?'⏳ '+tfmt(r):tfmt(hEl()));t.classList.toggle('low',!!H.lim&&r<=30&&!H.pz)}}
function hPlay(){var team=H.mode==='team';clearInterval(HC);
  view(topbar('<b class="cwchip">'+(team?'Jamoaviy':'Individual')+'</b><b class="cwchip" id="cwtm">0:00</b>'+(H.late!==0?'<button class="cwchip" data-act="showqr" aria-label="Qo‘shilish ID va QR">PIN '+pinFmt(H.pin)+'</button>':''))+'<div class="cwlc"><h2 class="cwh">'+esc(H.title)+'</h2><p class="cwmut c" id="cwsub"></p>'+
    '<div class="cwbd'+(team?'':' pj')+'" id="cwbd"></div><div class="cwfoot"><button class="cwlb ghost" data-act="pause">'+(H.pz?'▶ Davom ettirish':'⏸ To‘xtatish')+'</button><button class="cwlb bad" data-act="finish">⏹ Tugatish</button></div></div>');
  hPlayUpdate();hTick();HC=setInterval(hTick,1000)}
var TOPN=20;
function hPlayUpdate(){if(!H||H.ph!=='play')return;var b=$('#cwbd');if(!b)return;var S=snap(),team=H.mode==='team',l=S.ros.filter(function(r){return!r[4]});
  if(team){b.innerHTML=teamBoardHtml(S,-1);var dt=S.tz.filter(function(t){return t[3]}).length;
    var sub=$('#cwsub');if(sub)sub.textContent=l.length+' ishtirokchi · '+S.tz.length+' jamoa · '+dt+' tasi tugatdi'+(S.N?' · jami '+S.N+' ta so‘z':'')}
  else{var dn=l.filter(function(r){return r[7]}).length;
    var rk0=rankRows(S.ros),more=rk0.length-TOPN;/* katta sinfda proyektorda faqat birinchi 20 tasi */
    b.innerHTML=rk0.slice(0,TOPN).map(function(r,k){return rowHtml(r,k,S.N,false)}).join('')+(more>0?'<p class="cwmut">… va yana '+more+' ta ishtirokchi</p>':'');
    var sub2=$('#cwsub');if(sub2)sub2.textContent=l.length+' ishtirokchi · '+dn+' tasi tugatdi'+(S.N?' · jami '+S.N+' ta so‘z':'')}
  obs(b)}
function hFin(){var S=snap(),team=H.mode==='team',pod,list;
  if(team){var rt=rankTeams(S.tz);pod=[rt[1],rt[0],rt[2]].filter(Boolean).map(function(t){var pl=rt.indexOf(t)+1,T=tm(t[0]);return '<div class="cwpc p'+pl+'" style="border-top:4px solid '+T.c+'"><div class="cwte big">'+T.e+'</div><b>'+T.n+'</b><em>'+t[1]+(S.N?'/'+S.N:'')+'</em><small>'+['🥇','🥈','🥉'][pl-1]+'</small></div>'}).join('');
    list=rt.map(function(t,k){return teamRowHtml(t,k,S,-1)}).join('')}
  else{var rk=rankRows(S.ros);pod=[rk[1],rk[0],rk[2]].filter(Boolean).map(function(r){var pl=rk.indexOf(r)+1;return '<div class="cwpc p'+pl+'">'+av(r[2],pl===1?72:56,r[1])+'<b>'+esc(r[1])+'</b><em>'+r[5]+(S.N?'/'+S.N:'')+'</em><small>'+['🥇','🥈','🥉'][pl-1]+'</small></div>'}).join('');
    list=rk.map(function(r,k){return rowHtml(r,k,S.N,false)}).join('')}
  view(topbar('<b class="cwchip">Yakun</b>')+'<div class="cwlc fin"><h2 class="cwh big">🏆 Natijalar</h2>'+(H.why==='time'?'<p class="cwmut c">⏰ Vaqt tugadi</p>':'')+'<div class="cwpod">'+pod+'</div><div class="cwbd'+(team?'':' pj')+'">'+list+'</div><div class="cwfoot"><button class="cwlb go" data-act="replay">🔄 Qayta o‘ynash</button><button class="cwlb ghost" data-act="exitok">Yopish</button></div></div>')}

/* ===== ISHTIROKCHI ===== */
function join(s){if(H||P)return;
  P={pin:s.pin,pid:s.pid,n:s.n,a:s.a,got:false,S:null,i:0,cw:null,playing:false};
  lsSet(LSP,{pin:s.pin,pid:s.pid,n:s.n,a:s.a,ts:Date.now()});
  openOv();view(topbar()+'<div class="cwcd"><div class="cwspin"></div><p>Xonaga ulanmoqda…</p></div>');pNet()}
function pResume(s){P={pin:s.pin,pid:s.pid,n:s.n,a:s.a,got:false,S:null,i:0,cw:null,playing:false};openOv();view(topbar()+'<div class="cwcd"><div class="cwspin"></div><p>Xonaga qayta ulanmoqda…</p></div>');pNet()}
function pNet(){netOpen(P.pin,pMsg,function(s){var bad=s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED';conn(bad&&P&&P.got);if(s==='SUBSCRIBED'&&P)pLoop()})}
function pHello(){if(P)send({t:'hi',p:P.pid,n:P.n,a:P.a,cw:1})}
function pLoop(){var me=P;clearInterval(me.hl);var k=0;pHello();me.hl=setInterval(function(){if(P!==me||me.got){clearInterval(me.hl);return}if(++k>=9){clearInterval(me.hl);pFail();return}pHello()},800)}
function pFail(){if(!P)return;view(topbar()+'<div class="cwcd"><div class="em big">📡</div><h2>Tashkilotchi bilan aloqa yo‘q</h2><p>Internetni tekshiring yoki qayta urinib ko‘ring.</p><div class="cwbtns"><button class="cwlb go" data-act="retry">↻ Qayta urinish</button><button class="cwlb ghost" data-act="exitok">Chiqish</button></div></div>')}
function pMsg(m){if(!P)return;if(m.to&&m.to!==P.pid)return;
  if(m.t==='s'){if(m.to||P.got)pSnap(m)}
  else if(m.t==='go'){if(m.cw){P.cw=m.cw;if(P.got)pStart()}}
  else if(m.t==='tc'){if(m.ti!==myTeam()||!P.playing||!window.Crossword)return;
    if(m.k==='tq'){var st=window.Crossword.teamState&&window.Crossword.teamState();if(st&&st.length)send({t:'tc',k:'ts',to:m.p,ti:m.ti,p:P.pid,c:st});return}
    if(window.Crossword.teamApply)window.Crossword.teamApply(m)}
  else if(m.t==='h'){if(P.got&&P.S&&m.ph!==P.S.ph)pHello();else if(P.got)pClock(m)}
  else if(m.t==='deny')leave(m.why==='full'?'Xona to‘ldi':m.why==='fin'?'Krossvord tugagan':'Krossvord boshlangan — qo‘shilib bo‘lmaydi');
  else if(m.t==='end'){leave('Tashkilotchi xonani yopdi')}}
function myTeam(){if(!P||!P.S)return -1;for(var k=0;k<P.S.ros.length;k++)if(P.S.ros[k][0]===P.i)return P.S.ros[k][3];return -1}
/* mezbon vaqti (teskari sanoq) va to‘xtatish holati */
function pClock(m){P.rem=m.rem==null?null:+m.rem;P.remAt=Date.now();P.pz=m.pz?1:0;pPause()}
function pLeft(){if(!P||P.rem==null)return null;return P.pz?P.rem:Math.max(0,P.rem-(Date.now()-P.remAt)/1000)}
function pPause(){if(!P||!P.playing||!window.Crossword)return;var on=!!P.pz;if(on!==!!P.pzA&&window.Crossword.pause){P.pzA=on;window.Crossword.pause(on)}if(window.Crossword.clock)window.Crossword.clock()}
/* qayta o‘ynash: o‘yin tugagach mezbon kutish xonasiga qaytardi — yangi o‘yinga tayyorlanamiz */
function pReset(){clearInterval(P.pi);if(P.playing&&window.Crossword&&window.Crossword.stop)window.Crossword.stop();
  P.playing=false;P.prog=null;P.lastK='';P.pzA=false;P.cw=null;P.view='lobby';P.tyq=null;clearTimeout(P.tyT);P.tyT=0;openOv()}
function pSnap(m){var first=!P.got,prev=P.S;P.got=true;conn(false);if(m.you)P.i=m.you;P.S=m;lsSet(LSP,{pin:P.pin,pid:P.pid,n:P.n,a:P.a,ts:Date.now()});
  if(prev&&prev.ph!=='lobby'&&m.ph==='lobby')pReset();
  pClock(m);
  if(m.ph==='play'){if(!P.cw){pHello();return}if(!P.playing)pStart();else{if(window.Crossword&&window.Crossword.board)window.Crossword.board();if(P.view==='res')pResult()}return}
  if(m.ph==='fin'){clearInterval(P.pi);if(P.playing&&window.Crossword&&window.Crossword.hide)window.Crossword.hide();P.view='fin';openOv();pResult();return}
  if(first||!prev||prev.ph!==m.ph||prev.mode!==m.mode||prev.pk!==m.pk||prev.tc!==m.tc||prev.lim!==m.lim)pRender();else pLobbyUpdate()}
function lbProf(){if(!P||!window.Lobby)return;window.Lobby.profile({n:P.n,a:P.a},function(n,a){if(!P||!P.S||P.S.ph!=='lobby')return;P.n=cleanName(n);P.a=a;lsSet(LSP,{pin:P.pin,pid:P.pid,n:P.n,a:P.a,ts:Date.now()});P.S.ros.forEach(function(r){if(r[0]===P.i){r[1]=P.n;r[2]=P.a}});pHello();pRender()},function(){return!!(P&&P.S&&P.S.ph==='lobby')})}
function pRender(){var S=P.S;if(!S||S.ph!=='lobby')return;
  var team=S.mode==='team',my=myTeam(),info='';
  if(!team)info='';
  else if(S.pk==='rand')info='<p>Jamoalar boshlanganda tasodifiy tuziladi.</p>';
  else if(S.pk==='host')info=(my>=0&&my<S.tc?'<p>Jamoangiz: <b style="color:'+tm(my).c+'">'+tm(my).e+' '+tm(my).n+'</b></p>':'<p>Tashkilotchi jamoangizni belgilaydi…</p>')+seatsHtml(S,P.i,'r');
  else{info='<p>'+(my>=0&&my<S.tc?'Jamoangiz: <b style="color:'+tm(my).c+'">'+tm(my).e+' '+tm(my).n+'</b> · boshqa joyga o‘tish uchun bo‘sh o‘rinni bosing':'<b>Bo‘sh o‘rinni bosing</b> — jamoangiz shu yerda tanlanadi')+'</p>'+seatsHtml(S,P.i,'p')}
  if(S.lim)info+='<p>⏳ Vaqt: <b>'+Math.round(S.lim/60)+' daqiqa</b></p>';
  view(topbar('<b class="cwchip">Kutish xonasi</b>')+'<div class="cwlc lobby"><div class="cwcd"><div class="cwme">'+av(P.a,84,P.n)+'<b>'+esc(P.n)+'</b></div><h2>Siz xonadasiz!</h2><div class="cwinfo" id="cwinfo">'+info+'</div><div class="cwcnt"><b id="cwcnt">'+S.ros.filter(function(r){return!r[4]}).length+'</b> ishtirokchi</div></div><div id="cwppl"></div></div>');var me=M.querySelector('.cwme');if(me&&window.Lobby)window.Lobby.pencil(me.firstElementChild,lbProf);if(window.Lobby)window.Lobby.info(M,'cw');cwPeople()}
function cwPeople(){if(window.Lobby&&P.S)window.Lobby.people($('#cwppl'),P.S.ros.filter(function(r){return!r[4]}).map(function(r){return r[0]===P.i?[r[0],P.n,P.a]:[r[0],r[1],r[2]]}),P.i)}
function pLobbyUpdate(){var c=$('#cwcnt');if(c&&P.S)c.textContent=P.S.ros.filter(function(r){return!r[4]}).length;cwPeople();if(P.S&&P.S.mode==='team'&&(P.S.pk==='host'||P.S.pk==='self')){var sc=M.scrollTop;pRender();M.scrollTop=sc}}
/* O‘yin boshlandi: ishtirokchi krossvordni o‘z ekranida yechadi; har o‘zgarishda natija mezbonga yuboriladi. */
function pStart(){if(!P||P.playing||!P.cw)return;
  if(!window.Crossword||!window.Crossword.play){say('Krossvord yuklanmadi — sahifani yangilang');return}
  P.playing=true;P.view='play';P.pzA=false;R.hidden=true;document.body.style.overflow='';
  /* 200 o‘quvchi bir vaqtda yubormasligi uchun davr biroz tasodifiy */
  clearInterval(P.pi);P.pi=setInterval(function(){pushProg(true)},4000+Math.floor(Math.random()*1500));
  var team=P.S&&P.S.mode==='team',hk={leave:pLeave,badge:pBadge,boardHtml:pBoardHtml,left:pLeft};
  if(team)hk.team={send:pTeamSend};else hk.stat=pStat;
  window.Crossword.play({title:(P.S&&P.S.ttl)||'Krossvord'},P.cw,hk);pPause();
  if(team){/* jamoadoshlardan hozirgi holatni so‘raymiz (qayta ulanganda ham) */var me=P;after(700,function(){if(P===me)pTeamSend({k:'tq'})});after(3000,function(){if(P===me)pTeamSend({k:'tq'})})}}
/* jamoaviy xabarlar tezligi: harf yozish ('ty') 170 ms ichida bitta xabarga yig‘iladi (har katak uchun oxirgi qiymat).
   Boshqa xabarlar (so‘z topildi, ball) darrov ketadi, lekin undan oldin yig‘ilgan harflar yuboriladi — tartib buzilmaydi. */
function flushTy(){if(!P||!P.tyq)return;clearTimeout(P.tyT);P.tyT=0;var q=P.tyq;P.tyq=null;var t=myTeam();if(t<0)return;
  var o={k:'ty',N:q.N},ks=Object.keys(q.c);if(ks.length)o.c=ks.map(function(k){return[k,q.c[k]]});if(q.ci!=null){o.ci=q.ci;o.ck=q.ck}
  send(Object.assign({t:'tc',ti:t,p:P.pid,n:String(P.n||'').split(' ')[0].slice(0,8)},o))}
function pTeamSend(o){if(!P)return;var t=myTeam();if(t<0)return;
  if(o.k==='ty'){var q=P.tyq||(P.tyq={c:{},ci:null,ck:null,N:o.N});(o.c||[]).forEach(function(a){q.c[a[0]]=a[1]});if(o.ci!=null){q.ci=o.ci;q.ck=o.ck}q.N=o.N;
    if(!P.tyT){var me=P;P.tyT=setTimeout(function(){me.tyT=0;if(P===me)flushTy()},170)}return}
  flushTy();send(Object.assign({t:'tc',ti:t,p:P.pid,n:String(P.n||'').split(' ')[0].slice(0,8)},o))}
function pStat(o){if(!P)return;P.prog=o;pushProg()}
function pushProg(force){if(!P||!P.prog)return;var o=P.prog,k=o.f+'|'+o.s+'|'+o.d;if(!force&&k===P.lastK)return;P.lastK=k;send({t:'pg',p:P.pid,f:o.f,N:o.N,s:o.s,d:o.d,e:o.e})}
function pRank(){if(!P||!P.S)return 0;if(P.S.mode==='team'){var rt=rankTeams(P.S.tz||[]),me=myTeam();for(var q=0;q<rt.length;q++)if(rt[q][0]===me)return q+1;return 0}var rk=rankRows(P.S.ros);for(var k=0;k<rk.length;k++)if(rk[k][0]===P.i)return k+1;return 0}
function pBadge(){var r=pRank();return r?'🏆 '+r+'-o‘rin':'🏆'}
function pBoardHtml(){if(!P||!P.S)return '';return P.S.mode==='team'?teamBoardHtml(P.S,myTeam()):boardHtml(P.S,P.i)}
function pLeave(){if(!P)return;if(window.Crossword&&window.Crossword.hide)window.Crossword.hide();P.view='res';openOv();pResult()}
function pResult(){if(!P||!P.S)return;var S=P.S,team=S.mode==='team',o=P.prog||{f:0,N:S.N,s:0,d:0},fin=S.ph==='fin',r=pRank(),n=S.ros.length,mine=0;
  if(team){var my=myTeam(),te=(S.tz||[]).filter(function(t){return t[0]===my})[0];o=te?{f:te[1],N:S.N,s:te[2],d:te[3]}:{f:0,N:S.N,s:0,d:0};n=(S.tz||[]).length;
    S.ros.forEach(function(x){if(x[0]===P.i)mine=x[5]})}
  view(topbar('<b class="cwchip">'+(fin?'Yakun':'Natijalar')+'</b>')+'<div class="cwlc"><div class="cwcd"><div class="em big">'+(fin?(r===1?'🏆':'🏁'):(o.d?'🎉':'🧩'))+'</div><h2>'+(fin?(r===1?'Siz g‘olibsiz!':r+'-o‘rin'):(o.d?'Siz hammasini topdingiz!':r+'-o‘rindasiz'))+'</h2>'+(fin&&S.why==='time'?'<p>⏰ Vaqt tugadi</p>':'')+
    '<p>✅ '+o.f+(S.N?' / '+S.N:'')+' so‘z · ⭐ '+o.s+' ball'+(r?' · '+r+'/'+n+'-o‘rin':'')+(team?' · sizning hissangiz: '+mine:'')+'</p></div>'+
    '<div class="cwbd">'+pBoardHtml()+'</div>'+
    '<div class="cwfoot">'+(fin?'<div class="cwbtns" style="flex-direction:column;align-items:center"><button class="cwlb go" data-act="exitok">Chiqish</button><p class="cwmut">Tashkilotchi qayta o‘ynatsa, shu yerda qolsangiz o‘zi boshlanadi</p></div>':(o.d?'<p class="cwmut">Boshqalar tugatishini kuting…</p>':'<button class="cwlb go" data-act="back">▶ Krossvordga qaytish</button>'))+'</div></div>')}

/* ===== bosishlar ===== */
function onClick(e){var m=$('#cwmod');if(e.target===m){modalClose();return}
  var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,v=b.dataset.v;
  switch(a){
    case'exit':askExit();break;case'mclose':modalClose();break;case'exitok':leave();break;
    case'solo':{var l=CH;CH=null;closeOv();if(l&&window.Crossword&&window.Crossword.play)window.Crossword.play(l,clone(l.cw));break}
    case'room':{var l2=CH;CH=null;if(l2)hostRoom(l2);break}
    case'mode':if(H&&H.ph==='lobby'){H.mode=v;persist();hLobby();bcast()}break;
    case'tc':if(H&&H.ph==='lobby'){H.tc=+v;plist().forEach(function(p){if(p.t>=H.tc)clearSeat(p)});persist();hLobby();bcast()}break;
    case'pk':if(H&&H.ph==='lobby'){H.pk=v;HSEL=null;if(v==='rand')plist().forEach(function(p){clearSeat(p)});persist();hLobby();bcast()}break;
    case'hsel':if(H&&H.ph==='lobby'&&H.mode==='team'&&H.pk==='host'){HSEL=HSEL===+b.dataset.i?null:+b.dataset.i;hLobbyUpdate()}break;
    case'hseat':if(H&&H.ph==='lobby'&&H.mode==='team'&&H.pk==='host'&&HSEL!=null){var hp=plist().filter(function(q){return q.i===HSEL})[0];if(hp&&takeSeat(hp,+b.dataset.t,+b.dataset.s)){HSEL=null;dirty()}}break;
    case'hpool':if(H&&H.ph==='lobby'&&H.mode==='team'&&H.pk==='host'&&HSEL!=null){var hq=plist().filter(function(q){return q.i===HSEL})[0];if(hq){clearSeat(hq);HSEL=null;dirty()}}break;
    case'seat':if(P&&P.S&&P.S.ph==='lobby'&&P.S.mode==='team'&&P.S.pk==='self'){var st=+b.dataset.t,ss=+b.dataset.s;P.S.ros.forEach(function(r){if(r[0]===P.i){r[3]=st;r[9]=ss}});pLobbyUpdate();send({t:'seat',p:P.pid,ti:st,si:ss})}break;
    case'lim':if(H&&H.ph==='lobby'){H.lim=+v;persist();hLobby();bcast()}break;
    case'late':if(H&&H.ph==='lobby'){H.late=+v;persist();hLobby();bcast()}break;
    case'start':hStart();break;
    case'finish':askFinish();break;case'finishok':modalClose();hFinish();break;
    case'pause':hPause();break;case'replay':hReplay();break;
    case'showqr':showQr();break;case'fs':toggleFs();break;
    case'back':if(P&&P.S&&P.S.ph==='play'&&P.playing){P.view='play';R.hidden=true;document.body.style.overflow='';if(window.Crossword){window.Crossword.show();window.Crossword.board()}}break;
    case'pick':if(P&&P.S&&P.S.ph==='lobby'){send({t:'pick',p:P.pid,ti:+v})}break;
    case'share':if(H){var url=joinUrl();if(navigator.share&&/Android|iPhone|iPad/i.test(navigator.userAgent||''))navigator.share({title:'Krossvord',url:url}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){say('Havola nusxalandi')},function(){say(url)});else say(url)}break;
    case'retry':if(P){var s={pin:P.pin,pid:P.pid,n:P.n,a:P.a};netClose();clearInterval(P.hl);P=null;pResume(s)}break}}

/* ===== ochiq API ===== */
window.CwRoom={quit:function(){if(P)leave()},choose:choose,host:hostRoom,join:function(s){setTimeout(function(){join(s)},0)},active:function(){return !!(H||P)},
  open:function(){if(H||P)openOv()},_t:{assign:assign,minTeams:minTeams,rankRows:rankRows}};
function boot(){if(H||P||otherActive())return;var h=ls(LSH),p=ls(LSP);
  if(h&&h.pin&&Date.now()-h.ts<STALE){H=h;hBoot();return}else if(h)lsDel(LSH);
  if(p&&p.pin&&Date.now()-p.ts<STALE){pResume(p);return}else if(p)lsDel(LSP)}
if(typeof document!=='undefined'&&document.body)setTimeout(boot,500);

/* ===== uslublar ===== */
var CSS='.cwr{position:fixed;inset:0;z-index:95;color:#fff;font-family:Nunito,system-ui,sans-serif;font-weight:700;background:radial-gradient(120% 80% at 50% 0,#4A2FA0 0,#150F3A 62%);overflow:hidden;-webkit-user-select:none;user-select:none}.cwr[hidden]{display:none}.cwr *{box-sizing:border-box;margin:0}.cwr button{font:inherit;color:inherit;border:0;cursor:pointer;background:none}'+
'.cwm{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;padding:0 0 28px;-webkit-overflow-scrolling:touch}'+
'.cwt{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:10px 12px;background:rgba(21,15,58,.82);backdrop-filter:blur(8px)}.cwt .sp{flex:1}'+
'.cwib{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.12)!important;font-size:16px}.cwpill{background:linear-gradient(135deg,#8A63F5,#AE8BFF);padding:5px 12px;border-radius:99px;font-size:12px;font-weight:900;letter-spacing:.04em}.cwchip{background:rgba(255,255,255,.14);padding:4px 11px;border-radius:99px;font-size:13px}'+
'.cwlc{max-width:980px;margin:0 auto;padding:14px 16px;display:flex;flex-direction:column;gap:14px;align-items:stretch}.cwh{font:800 26px/1.1 "Baloo 2",Nunito,sans-serif;text-align:center}.cwh.big{font-size:clamp(28px,5vw,44px)}.cwmut{opacity:.7;text-align:center;font-size:14px}.cwmut.c{margin-top:-6px}'+
'.cwlb{padding:14px 22px;border-radius:16px;background:#7A4DFF!important;font-weight:800;font-size:16px;box-shadow:0 4px 0 rgba(0,0,0,.25)}.cwlb.go{background:linear-gradient(135deg,#27C99A,#1AA9CC)!important}.cwlb.bad{background:#E5484D!important}.cwlb.ghost{background:rgba(255,255,255,.14)!important;box-shadow:none}.cwlb.sm{padding:6px 12px;font-size:13px;border-radius:12px}.cwlb:disabled{opacity:.4;cursor:not-allowed}'+
'.cwopts{display:grid;gap:12px;max-width:460px;margin:0 auto;width:100%}.cwopt{display:grid;gap:4px;text-align:left;padding:18px;border-radius:20px;background:rgba(255,255,255,.1)!important;border:2px solid rgba(255,255,255,.14)}.cwopt b{font:800 20px "Baloo 2"}.cwopt small{opacity:.75;font-size:14px;font-weight:600}.cwopt.big{background:linear-gradient(135deg,#7A4DFF,#AE8BFF)!important;border-color:transparent}'+
'.cwjoin{display:flex;align-items:center;justify-content:center;gap:22px;flex-wrap:wrap}.cwpin{display:grid;gap:6px;justify-items:center}.cwpin small{opacity:.7;font-size:13px}.cwpin b{font:800 clamp(40px,8vw,64px)/1 "Baloo 2";letter-spacing:.08em}.cwqr{width:150px;height:150px;background:#fff;border-radius:16px;padding:6px;display:grid;place-items:center;color:#111;font-size:11px;word-break:break-all}.cwqr svg{width:100%;height:100%}'+
'.cwset{display:grid;gap:8px;justify-items:center;font-size:14px}.cwset label{opacity:.75;margin-top:4px}.seg{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.seg button{min-width:48px;padding:8px 14px;border-radius:12px;background:rgba(255,255,255,.12)!important;font-weight:800}.seg button.on{background:#FFC53D!important;color:#3F2E00}.cwnote{text-align:center;font-size:14px;opacity:.9}.cwcnt{text-align:center;font-size:15px}.cwcnt b{font:800 26px "Baloo 2"}'+
'.cwgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px;justify-items:center}.cwpt{display:grid;justify-items:center;gap:4px;font-size:12px;text-align:center;padding:8px 6px;border-radius:16px;border:2px solid transparent;width:100%;animation:cwpop .35s}.cwpt.tt{border-color:var(--c);background:rgba(255,255,255,.07)}.cwpt b{max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cwpt em{font-style:normal;font-size:11px;opacity:.85}button.cwpt{background:rgba(255,255,255,.05)!important}.cwfoot{display:flex;justify-content:center;gap:10px;margin-top:6px}'+
'.cwgrid.seatmode{display:block}.cwsg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;width:100%;max-width:980px;margin:0 auto;text-align:left}.cwsc{background:rgba(255,255,255,.07);border:2px solid var(--c);border-radius:18px;padding:8px;display:grid;gap:6px;align-content:start}.cwsc.mine{background:rgba(255,255,255,.14);box-shadow:0 0 0 3px var(--c)}.cwsh{display:flex;align-items:center;gap:6px;color:var(--c);font:800 16px "Baloo 2"}.cwsh span{font-size:22px}.cwsh b{flex:1}.cwsh em{font-style:normal;background:var(--c);color:#fff;border-radius:99px;min-width:24px;text-align:center;padding:0 7px;font-size:13px}.cwss{display:grid;gap:5px}.cwseat{display:flex;align-items:center;gap:7px;min-height:42px;padding:5px 8px;border-radius:12px;font-size:13px;text-align:left;width:100%}.cwseat.on{background:rgba(255,255,255,.16)!important}.cwseat.on b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cwseat.me{background:#FFC53D!important;color:#3F2E00}.cwseat.sel{outline:3px solid #FFC53D;background:rgba(255,197,61,.28)!important}.cwseat.free{justify-content:center;border:2px dashed rgba(255,255,255,.35);background:transparent!important;color:rgba(255,255,255,.8)}button.cwseat.free:hover,button.cwseat.free:focus-visible{border-color:#fff;background:rgba(255,255,255,.12)!important}.cwseat.free span{font-size:18px;line-height:1}.cwseat.free small{font-size:12px}.cwseat.free.ro{border-style:dotted;opacity:.55}.cwpool{margin-top:10px;display:grid;gap:6px;max-width:980px;margin-left:auto;margin-right:auto;text-align:left}.cwpool>small{opacity:.75}.cwpool>div{display:flex;flex-wrap:wrap;gap:6px}.cwseat.pl{width:auto;min-height:38px}'+
'.cwteams{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}.cwtc{background:rgba(255,255,255,.08);border:2px solid var(--c);border-radius:22px;padding:14px;display:grid;gap:10px;justify-items:center}.cwtn{display:flex;align-items:center;gap:8px;font:800 20px "Baloo 2";color:var(--c)}.cwtn span{font-size:28px}.cwms{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}'+
'.cwcd{display:grid;justify-items:center;gap:12px;text-align:center;padding:26px 20px}.cwcd h2{font:800 24px "Baloo 2"}.cwcd p{opacity:.85}.em{font-size:44px}.em.big{font-size:64px}.cwme{display:grid;justify-items:center;gap:8px;font-size:18px}.cwinfo{display:grid;gap:10px;justify-items:center;font-size:15px}.cwpick{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.cwpk{display:grid;justify-items:center;gap:2px;padding:10px 14px;min-width:84px;border-radius:16px;background:rgba(255,255,255,.1)!important;border:3px solid transparent;font-size:13px}.cwpk span{font-size:26px}.cwpk.on{border-color:var(--c);background:rgba(255,255,255,.2)!important}'+
'.cwspin{width:44px;height:44px;border-radius:50%;border:5px solid rgba(255,255,255,.2);border-top-color:#fff;animation:cwrot 1s linear infinite}.cwbtns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}'+
'.cwmod{position:absolute;inset:0;z-index:20;background:rgba(5,6,24,.6);display:grid;place-items:center;padding:20px}.cwmod[hidden]{display:none}.cwmb{background:#241B5C;border-radius:22px;padding:22px;max-width:360px;width:100%;display:grid;gap:12px;text-align:center}.cwmb h3{font:800 22px "Baloo 2"}.cwconn{position:absolute;left:0;right:0;top:0;z-index:30;background:#E5484D;text-align:center;padding:6px;font-size:13px}.cwconn[hidden]{display:none}'+
'.cwbd{display:grid;gap:8px;width:100%;max-width:640px;margin:0 auto}.cwrow{display:flex;align-items:center;gap:10px;background:#F4F1FF;color:#1B2340;border-radius:14px;padding:8px 12px;border-left:5px solid var(--c,#B7A6F5);text-align:left;transition:background .25s}.cwrow.me{background:#FFE9A8}.cwrow.gone{opacity:.5}.cwrow.dn{box-shadow:inset 0 0 0 2px #2DD4A7}.cwrk{font:800 18px "Baloo 2";width:22px;text-align:center}.cwrb{flex:1;min-width:0;display:grid;gap:4px}.cwrb b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px}.cwrb i{display:block;height:8px;border-radius:99px;background:rgba(0,0,0,.1);overflow:hidden}.cwrb u{display:block;height:100%;background:linear-gradient(90deg,#7A4DFF,#2DD4A7);border-radius:99px;transition:width .5s cubic-bezier(.3,1.2,.4,1)}.cwrow em{font:800 18px "Baloo 2";font-style:normal;white-space:nowrap}'+
'.cwr .cwrow{background:rgba(255,255,255,.1);color:#fff}.cwr .cwrow.me{background:rgba(255,197,61,.3)}.cwr .cwrb i{background:rgba(255,255,255,.15)}'+
'.cwte{font-size:26px}.cwte.big{font-size:44px}.cwrow.tm .cwrb b{color:var(--c)}.cwrb small{font-size:11px;opacity:.75;white-space:normal;line-height:1.3}.cwrow.tm{border-left-width:6px}'+
'.cwpod{display:flex;align-items:flex-end;justify-content:center;gap:12px;flex-wrap:wrap}.cwpc{min-width:120px;background:rgba(255,255,255,.1);border-radius:20px 20px 0 0;padding:12px 10px;display:grid;justify-items:center;gap:4px;text-align:center}.cwpc.p1{background:rgba(255,197,61,.25);padding-bottom:26px}.cwpc b{font:800 17px "Baloo 2"}.cwpc em{font:800 22px "Baloo 2";font-style:normal}.cwpc small{font-size:24px}'+
'.cwr button.cwchip{background:rgba(255,255,255,.14)}.cwchip.low{color:#FF8A8A}.cwt{padding-top:max(10px,env(safe-area-inset-top))}.cwm{padding-bottom:max(28px,env(safe-area-inset-bottom))}'+
/* proyektor / katta ekran: yirik yozuv, individual reyting ikki ustunda */
'.cwbd.pj{display:block}.cwbd.pj .cwrow{margin-bottom:8px;break-inside:avoid}.cwbd.pj>p{column-span:all;padding:6px 0}'+
'@media(min-width:900px){.cwbd.pj{column-count:2;column-gap:14px;max-width:1180px}}'+
'@media(min-width:1000px){.cwlc{max-width:1280px}.cwh{font-size:38px}.cwbd{max-width:1180px}.cwrow{padding:12px 16px}.cwrb b{font-size:20px}.cwrb small{font-size:14px}.cwrow em{font-size:26px}.cwrk{font-size:24px;width:32px}.cwpin b{font-size:84px}.cwqr{width:220px;height:220px}.cwpc{min-width:180px}.cwchip{font-size:16px}.cwcnt b{font-size:34px}.cwpt{font-size:14px}}'+
'@keyframes cwpop{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}@keyframes cwrot{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){.cwr *{animation:none!important;transition:none!important}}';
})();
