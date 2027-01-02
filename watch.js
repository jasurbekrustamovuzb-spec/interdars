/* Halol o'yin kuzatuvi: barcha jonli xonalar uchun umumiy. live.js'dan OLDIN yuklanadi.
   O'quvchi sahifadan chiqsa (boshqa ilova, bosh ekran, ekran o'chishi, yopish) tashkilotchiga xabar boradi.
   Skrinshot va Circle to Search'ni brauzer sezmaydi — bu yerda ular aniqlanmaydi.
   Har xona netOpen ichida Watch.tap(ch, api) chaqiradi: api = {get:{H,P}, drop(pid), leave(msg)}. */
(function(){
'use strict';
if(window.Watch)return;
var MIN=2000,CH=null,API=null,out=null,queue=[],LOG={},BAN={},skip={},open=false,btn=null,box=null,sig='';
function st(){return API?API.get():{}}
function ss(k,v){try{if(v===undefined)return JSON.parse(sessionStorage.getItem(k)||'null');if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function send(p){var c=CH;if(!c||c.state&&c.state!=='joined')return false;try{var r=c.send({type:'broadcast',event:'w',payload:p});if(r&&r.catch)r.catch(function(){})}catch(e){return false}return true}
function flush(){while(queue.length&&st().P&&send(queue[0]))queue.shift()}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}

/* ===== o'quvchi tomoni ===== */
function leftPage(why){var P=st().P;if(!P||out)return;out={k:'out',p:P.pid,id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:Date.now(),why:why||''};
  ss('idWatchOut',{pin:P.pin,e:out});send(out)}
function cameBack(){var P=st().P;if(!out||document.hidden||!document.hasFocus())return;
  if(P&&P.pid===out.p)queue.push({k:'back',p:out.p,id:out.id,at:out.at,why:out.why,d:Date.now()-out.at});
  out=null;ss('idWatchOut',null);flush()}
document.addEventListener('visibilitychange',function(){if(document.hidden)leftPage();else setTimeout(cameBack,0)});
window.addEventListener('blur',function(){setTimeout(function(){if(!document.hasFocus())leftPage()},300)});
window.addEventListener('focus',function(){setTimeout(cameBack,0)});
window.addEventListener('pagehide',function(){if(out){out.why='close';ss('idWatchOut',{pin:(st().P||{}).pin,e:out});send(out)}else leftPage('close')});

function toast(text){var n=el('div','wch-toast',text);css();(document.fullscreenElement||document.body).appendChild(n);setTimeout(function(){n.remove()},4500)}
function kicked(pin){ss('idBan_'+pin,1);var a=API;out=null;queue=[];ss('idWatchOut',null);if(a)a.leave('Tashkilotchi sizni xonadan chiqardi')}

/* ===== tashkilotchi tomoni ===== */
function load(pin){if(!LOG[pin]){LOG[pin]=ss('idWatchLog_'+pin)||{};BAN[pin]=ss('idWatchBan_'+pin)||{}}return LOG[pin]}
function save(pin){ss('idWatchLog_'+pin,LOG[pin]);ss('idWatchBan_'+pin,BAN[pin])}
function banned(pin,pid){load(pin);if(!BAN[pin][pid])return false;send({k:'kick',to:pid});return true}
function ban(pin,pid){load(pin);BAN[pin][pid]=1;save(pin)}
function onEvent(m){var H=st().H,P=st().P;if(!m)return;
  if(P){if(m.to!==P.pid)return;if(m.k==='kick')kicked(P.pin);else if(m.k==='warn')toast('👁 Ustoz sahifadan chiqqaningizni ko‘rdi');return}
  if(!H||(m.k!=='out'&&m.k!=='back'))return;var pl=H.pl[m.p];if(!pl||!m.id)return;
  var log=load(H.pin),rec=log[m.p]||{n:pl.n,ev:[]},e=rec.ev.filter(function(x){return x.id===m.id})[0];
  if(!e){if(skip[m.id])return;
    if(H.ph==='lobby'||H.ph==='fin'||pl.fin){skip[m.id]=1;return}
    e={id:m.id,at:Date.now(),q:H.ph==='q'&&H.qi>=0?H.qi+1:0,d:null};rec.ev.push(e);rec.n=pl.n;log[m.p]=rec}
  if(m.why==='close')e.why='close';
  if(m.k==='back'){e.d=Math.max(0,+m.d||0);if(e.d<MIN&&e.why!=='close')rec.ev.splice(rec.ev.indexOf(e),1)}
  if(!rec.ev.length)delete log[m.p];save(H.pin)}
/* 2 soniyadan qisqa chiqish ko'rsatilmaydi */
function shown(e){return e.d!=null||Date.now()-e.at>=MIN}
function rows(pin){var log=load(pin);return Object.keys(log).map(function(pid){var ev=log[pid].ev.filter(shown);return{pid:pid,n:log[pid].n,ev:ev}}).filter(function(r){return r.ev.length}).sort(function(a,b){return b.ev.length-a.ev.length})}
function dur(e){return e.d!=null?Math.round(e.d/1000)+' soniya':'hali qaytmadi'}
function hhmm(t){return new Date(t).toTimeString().slice(0,8)}

function css(){if(document.getElementById('wch-css'))return;var s=el('style');s.id='wch-css';s.textContent=
'.wch-eye{position:fixed;left:14px;bottom:14px;z-index:100500;border:0;border-radius:99px;background:#fff;color:#1B2150;font:800 20px/1 Nunito,system-ui,sans-serif;padding:11px 15px;box-shadow:0 6px 24px rgba(0,0,0,.35);cursor:pointer}'
+'.wch-eye b{display:inline-block;margin-left:6px;min-width:22px;padding:3px 6px;border-radius:99px;background:#E5484D;color:#fff;font-size:13px}'
+'.wch-box{position:fixed;left:14px;bottom:70px;z-index:100500;width:min(380px,calc(100vw - 28px));max-height:65vh;overflow:auto;border-radius:18px;background:#fff;color:#1B2150;font:600 14px/1.4 Nunito,system-ui,sans-serif;padding:14px;box-shadow:0 12px 40px rgba(0,0,0,.4);text-align:left}'
+'.wch-box h4{margin:0 0 4px;font-size:16px}.wch-box small{display:block;color:#6B7199}.wch-r{border-top:1px solid #E3E7F8;padding:10px 0}.wch-r summary{cursor:pointer;font-weight:800;overflow-wrap:anywhere}'
+'.wch-r ul{margin:6px 0;padding-left:18px;color:#444a70}.wch-r li.long{color:#C62A2F}.wch-r button{border:0;border-radius:9px;padding:7px 11px;margin:4px 6px 0 0;font:700 13px Nunito,system-ui,sans-serif;background:#EEF0FB;color:#1B2150;cursor:pointer}.wch-r button.bad{background:#E5484D;color:#fff}'
+'.wch-x{position:absolute;top:-4px;right:-4px;width:24px;height:24px;border-radius:50%;background:#E5484D;color:#fff;font:800 12px/24px Nunito,system-ui,sans-serif;text-align:center;cursor:pointer;z-index:5}'
+'.wch-toast{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:100600;width:max-content;max-width:90vw;padding:12px 18px;border-radius:14px;background:#1B2150;color:#fff;font:700 14px/1.4 Nunito,system-ui,sans-serif;text-align:center}';
document.head.appendChild(s)}
function hide(){if(btn)btn.remove();if(box)box.remove();btn=box=null;sig='';open=false}
function act(a,pid){var H=st().H;if(!H)return;var log=load(H.pin);
  if(a==='warn'){send({k:'warn',to:pid});return}
  if(a==='skip'){(log[pid]||{ev:[]}).ev.forEach(function(e){skip[e.id]=1});delete log[pid]}
  if(a==='kick'){if(!window.confirm((log[pid]?log[pid].n:'Ishtirokchi')+' xonadan chiqarilsinmi?'))return;ban(H.pin,pid);send({k:'kick',to:pid});API.drop(pid);delete log[pid]}
  save(H.pin);sig='';draw()}
function draw(){var H=st().H;if(!H){hide();return}var r=rows(H.pin);
  if(H.ph==='lobby'&&!r.length){hide();return}
  css();var root=document.fullscreenElement||document.webkitFullscreenElement||document.body;
  if(!btn){btn=el('button','wch-eye');btn.type='button';btn.setAttribute('aria-label','Sahifadan chiqqanlar');btn.onclick=function(){open=!open;sig='';draw()}}
  if(btn.parentNode!==root)root.appendChild(btn);
  var bs='👁'+r.length;if(btn.dataset.s!==bs){btn.dataset.s=bs;btn.textContent='👁';if(r.length)btn.appendChild(el('b',null,r.length))}
  if(!open){if(box){box.remove();box=null}return}
  var ns=JSON.stringify(r.map(function(x){return[x.pid,x.ev.map(function(e){return[e.id,e.d]})]}));
  if(box&&ns===sig){if(box.parentNode!==root)root.appendChild(box);return}
  var was={};if(box)Array.prototype.forEach.call(box.querySelectorAll('details[open]'),function(d){was[d.dataset.p]=1});
  sig=ns;if(box)box.remove();box=el('div','wch-box');box.appendChild(el('h4',null,'👁 Sahifadan chiqqanlar'));
  box.appendChild(el('small',null,'Skrinshot va Circle to Search bu yerda ko‘rinmasligi mumkin. Qo‘ng‘iroq ham “chiqdi” bo‘lib yoziladi.'));
  if(!r.length)box.appendChild(el('div','wch-r','Hozircha hech kim chiqmadi.'));
  r.forEach(function(x){var d=el('details','wch-r');d.dataset.p=x.pid;d.open=!!was[x.pid];
    var total=x.ev.reduce(function(s,e){return s+(e.d||0)},0);
    d.appendChild(el('summary',null,x.n+' — '+x.ev.length+' marta, '+Math.round(total/1000)+' soniya'));
    var ul=el('ul');x.ev.forEach(function(e){ul.appendChild(el('li',e.d==null||e.d>=10000?'long':null,hhmm(e.at)+(e.q?' · '+e.q+'-savol':'')+' · '+(e.why==='close'?'sahifani yopdi yoki yangiladi · ':'chiqdi · ')+dur(e)))});d.appendChild(ul);
    [['warn','Ogohlantirish'],['kick','Chiqarish','bad'],['skip','E’tiborsiz']].forEach(function(a){var b=el('button',a[2]||null,a[1]);b.type='button';b.onclick=function(){act(a[0],x.pid)};d.appendChild(b)});
    box.appendChild(d)});
  root.appendChild(box)}
setInterval(function(){if(!API)return;var s=st();if(s.P){cameBack();flush()}draw()},500);

/* kutish zalidagi ✕: els[k] — ids[k] raqamli ishtirokchi (data-i bo'lsa, o'shanisi olinadi) */
function kickable(els,ids){Array.prototype.forEach.call(els,function(n,k){
  var i=n.dataset.i!=null?+n.dataset.i:ids&&ids[k];if(i==null)return;
  var b=n.querySelector('.wch-x');
  if(!b){css();n.style.position='relative';b=el('span','wch-x','✕');b.setAttribute('role','button');b.setAttribute('aria-label','Chiqarish');b.title='Chiqarish';b.tabIndex=0;
    b.onclick=function(e){e.stopPropagation();e.preventDefault();kickNum(+b.dataset.n)};
    b.onkeydown=function(e){if(e.key==='Enter'||e.key===' ')b.onclick(e)};n.appendChild(b)}
  b.dataset.n=i})}
function kickNum(i){var H=st().H;if(!H||H.ph!=='lobby')return;
  Object.keys(H.pl).forEach(function(pid){if(H.pl[pid].i===i){ban(H.pin,pid);send({k:'kick',to:pid});API.drop(pid);delete load(H.pin)[pid];save(H.pin)}})}

function summary(pin){return rows(pin).map(function(r){return[r.n,r.ev.length,Math.round(r.ev.reduce(function(s,e){return s+(e.d||0)},0)/1000)]})}

window.Watch={summary:summary,banned:banned,ban:ban,kickable:kickable,
  tap:function(ch,api){CH=ch;API=api;
    ch.on('broadcast',{event:'w'},function(e){try{if(CH===ch)onEvent(e.payload)}catch(x){console.warn('watch',x)}});
    setTimeout(function(){var P=st().P;if(!P)return;if(ss('idBan_'+P.pin)){kicked(P.pin);return}
      /* sahifa yopilib qayta ochilgan bo'lsa */
      var o=ss('idWatchOut');if(o&&o.pin===P.pin&&o.e&&o.e.p===P.pid&&!out){out=o.e;out.why='close';cameBack()}},0)}};
})();
