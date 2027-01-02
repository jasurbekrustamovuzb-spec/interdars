/* Jonli xonalarning umumiy kutish zali: ustozda katta QR + tepada boshlash tugmasi + ishtirokchilar;
   ishtirokchida boshqalar orasida o'zi va profilni tahrirlash. live.js'dan OLDIN yuklanadi. */
(function(){
'use strict';
if(window.Lobby)return;
var setOpen=false;
function LQ(){return window.LiveQuiz||{}}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function obs(n){if(LQ().observe)LQ().observe(n)}
function av(a,s,n){if(LQ().av){var d=el('div');d.innerHTML=LQ().av(a,s,n,true);return d.firstChild}return el('span',null,String(n||'?').charAt(0))}
function css(){if(document.getElementById('lbx-css'))return;var s=el('style');s.id='lbx-css';s.textContent=
'.lbx-m{display:flex!important;flex-direction:column!important;flex:1 1 0!important;min-height:0!important;height:auto;width:100%!important;max-width:none!important;margin:0!important;box-sizing:border-box;overflow:hidden!important}'
+'.lbx-h{display:grid;grid-template-columns:minmax(300px,44%) minmax(0,1fr);gap:18px;width:100%;max-width:1500px;margin:0 auto;flex:1 1 0;min-height:0;box-sizing:border-box}'
+'.lbx-l,.lbx-r{display:flex;flex-direction:column;align-items:center;gap:10px;min-height:0;overflow-y:auto}.lbx-r{align-items:stretch}.lbx-l>*,.lbx-r>*{flex:none}'
+'.lbx-pin{font:800 clamp(34px,4.4vw,60px)/1 "Baloo 2",Nunito,sans-serif;letter-spacing:.08em;white-space:nowrap;background:#fff;color:#1B2150;border-radius:18px;padding:8px 18px;text-align:center}.lbx-pin small{display:block;font-size:13px;letter-spacing:0;color:#6B7199}.lbx-pin b{font:inherit}'
+'.lbx-h .lbx-qr{display:grid;place-items:center;box-sizing:border-box;width:min(100%,calc(100vh - 250px),560px);min-width:240px;max-width:100%;height:auto;min-height:0;aspect-ratio:1;background:#fff;color:#111;border:0;border-radius:20px;padding:14px;margin:0;flex:none}'
+'.lbx-qr>*{width:100%!important;height:100%!important;max-width:none!important;max-height:none!important}.lbx-qr>.jq-qrw{box-shadow:none;padding:0}.lbx-qr>.jq-qrw svg,.lbx-qr>.jq-qrw canvas,.lbx-qr>.jq-qrw img{width:100%;height:100%}'
+'.lbx-bar{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;background:#1B2150;color:#fff;border-radius:18px;padding:10px 14px}'
+'.lbx-bar>:first-child{font-weight:800;font-size:20px;margin:0}.lbx-bar .lbx-btns{display:flex;flex-wrap:wrap;gap:8px;margin:0}.lbx-bar button{width:auto;margin:0;flex:none}'
+'.lbx-r .lbx-grid{flex:none;max-height:none;overflow:visible;min-height:90px;width:100%}'
+'.lbx-bar .lbx-gear{border:0;border-radius:14px;padding:10px 14px;background:rgba(255,255,255,.14);color:#fff;font:800 15px Nunito,system-ui,sans-serif;cursor:pointer}.lbx-bar .lbx-gear[aria-expanded=true]{background:#FFC53D;color:#1B2150}.lbx-set{position:fixed;inset:0;z-index:100300;display:flex;padding:16px;box-sizing:border-box;overflow:auto;background:rgba(8,10,30,.28);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}.lbx-card{margin:auto;width:min(520px,100%);box-sizing:border-box;border-radius:22px;padding:12px;color:#fff;background:rgba(27,33,80,.74);border:1px solid rgba(255,255,255,.22);box-shadow:0 18px 50px rgba(0,0,0,.4)}.lbx-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px;padding-left:6px;font:800 16px Nunito,system-ui,sans-serif}.lbx-x{width:34px;height:34px;flex:none;padding:0;border:0;border-radius:10px;background:rgba(255,255,255,.14);color:#fff;font:800 15px/1 system-ui,sans-serif;cursor:pointer}.lbx-x:hover{background:rgba(255,255,255,.28)}.lbx-set[hidden]{display:none}'
+'@media(max-width:760px){.lbx-h{display:flex;flex-direction:column;overflow-y:auto;flex:1 1 0}.lbx-l{overflow:visible;flex:none;order:-1}.lbx-r{display:contents}.lbx-r>*{flex:none}.lbx-r>.lbx-bar{order:-2}.lbx-h .lbx-qr{width:min(100%,380px)}.lbx-bar{top:0}}'
+'.lbx-me{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}'
+'.lbx-avw{position:relative;display:inline-grid;place-items:center;cursor:pointer}.lbx-pen{position:absolute;right:-26px;bottom:-2px;width:30px;height:30px;display:grid;place-items:center;padding:0;border:3px solid #1B2150;border-radius:50%;background:#fff;font-size:16px;line-height:1;cursor:pointer;box-shadow:0 3px 8px rgba(0,0,0,.35);z-index:2}.lbx-pen:hover{transform:scale(1.1)}'
+'.lbx-i{width:40px;height:40px;flex:none;margin:0 4px;padding:0;border:2px solid rgba(255,255,255,.55);border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font:italic 800 20px/1 Georgia,serif;cursor:pointer}'
+'.lbx-info{z-index:100450}.lbx-info .lbx-card{text-align:left;font:600 14.5px/1.5 Nunito,system-ui,sans-serif}.lbx-info p{margin:4px 6px 8px}.lbx-info ul{margin:0 6px 6px;padding-left:20px}.lbx-info li{margin:4px 0}'
+'.lbx-pls{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:10px;width:100%;max-width:720px;margin:0 auto;align-content:start}'
+'.lbx-p{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;padding:10px 4px;border-radius:16px;background:rgba(128,128,170,.18);border:2px solid transparent;animation:lbx-in .35s ease}.lbx-p b{font-size:13px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lbx-p.me{border-color:#FFC53D;background:rgba(255,197,61,.22)}'
+'@keyframes lbx-in{from{transform:scale(.6);opacity:0}}@media(prefers-reduced-motion:reduce){.lbx-p{animation:none}}'
+'.lbx-mod{position:fixed;inset:0;z-index:100400;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,10,30,.72)}'
+'.lbx-box{width:min(560px,100%);max-height:94vh;overflow:auto;border-radius:20px;background:#fff;color:#1B2150;padding:18px;font:600 14px/1.4 Nunito,system-ui,sans-serif;text-align:center;box-sizing:border-box}.lbx-box h3{margin:0 0 10px}'
+'.lbx-box input{width:100%;box-sizing:border-box;padding:11px 14px;border:2px solid #E3E7F8;border-radius:12px;font:700 16px Nunito,system-ui,sans-serif;color:#1B2150;background:#fff}'
+'.lbx-prev{display:flex;justify-content:center;margin:0 0 12px}.lbx-cats{display:flex;flex-wrap:nowrap;gap:6px;overflow-x:auto;margin:12px 0;padding-bottom:4px;scrollbar-width:none}.lbx-cats::-webkit-scrollbar{display:none}.lbx-cats button{flex:0 0 auto;white-space:nowrap}.lbx-box button{border:0;border-radius:11px;padding:8px 12px;font:800 13px Nunito,system-ui,sans-serif;background:#EEF0FB;color:#1B2150;cursor:pointer}.lbx-box button.on{background:#4B6BFF;color:#fff}'
+'.lbx-avs{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px;height:42vh;align-content:start;overflow:auto;padding:2px}.lbx-avs button{display:grid;place-items:center;padding:6px}.lbx-btns2{display:flex;gap:10px;justify-content:center;margin-top:14px}';
document.head.appendChild(s)}

/* Ustoz: mavjud elementlarni (tugma, id, hodisalar saqlanadi) ikki ustunga qayta joylaydi.
   o: {pin, qr, share, count, start, grid, extra:[], settings:[]} */
function host(o){
  if(!o.qr||!o.start||!o.grid)return;css();
  var parent=o.mount,wrap=el('div','lbx-h'),l=el('div','lbx-l'),r=el('div','lbx-r'),bar=el('div','lbx-bar'),btns=el('div','lbx-btns');
  if(o.pin){var pin=el('div','lbx-pin');pin.appendChild(el('small',null,'Qo‘shilish ID'));var b=o.pin.querySelector('b')||o.pin;pin.appendChild(el('b',null,b.textContent));l.appendChild(pin)}
  o.qr.classList.add('lbx-qr');l.appendChild(o.qr);if(o.share)l.appendChild(o.share);
  bar.appendChild(o.count);(o.buttons||[]).forEach(function(x){if(x)btns.appendChild(x)});btns.appendChild(o.start);bar.appendChild(btns);r.appendChild(bar);
  (o.extra||[]).forEach(function(x){if(x)r.appendChild(x)});
  o.grid.classList.add('lbx-grid');r.appendChild(o.grid);(o.after||[]).forEach(function(x){if(x)r.appendChild(x)});
  var set=(o.settings||[]).filter(Boolean);
  if(set.length){var gear=el('button','lbx-gear','⚙ Sozlamalar'),pop=el('div','lbx-set'),card=el('div','lbx-card'),head=el('div','lbx-head'),x=el('button','lbx-x','✕');gear.type=x.type='button';
    x.setAttribute('aria-label','Yopish');x.title='Yopish';head.appendChild(el('span',null,'⚙ Sozlamalar'));head.appendChild(x);card.appendChild(head);
    card.setAttribute('role','dialog');card.setAttribute('aria-label','Sozlamalar');pop.appendChild(card);
    var tog=function(v){setOpen=v;pop.hidden=!v;gear.setAttribute('aria-expanded',v)};set.forEach(function(n){card.appendChild(n)});x.onclick=function(){tog(false)};
    gear.onclick=function(){tog(pop.hidden)};btns.insertBefore(gear,o.start);wrap.appendChild(pop);tog(setOpen)}
  wrap.appendChild(l);wrap.appendChild(r);parent.innerHTML='';parent.classList.add('lbx-m');parent.appendChild(wrap);
  /* ba'zi xonalarda tashqi quti flex emas: balandlikni ekranning qolgan qismidan olamiz */
  if(getComputedStyle(parent.parentNode).display!=='flex'){var top=Math.max(0,Math.ceil(parent.getBoundingClientRect().top));parent.style.setProperty('flex','none','important');parent.style.setProperty('height','calc(100vh - '+top+'px)','important');parent.style.setProperty('height','calc(100dvh - '+top+'px)','important')}}

/* Ishtirokchi: hammani kalit bo'yicha yangilaydi (avatarlar o'chib-yonmaydi). list: [[i,ism,avatar]] */
function people(box,list,me){if(!box)return;css();box.classList.add('lbx-pls');var old={};
  [].slice.call(box.children).forEach(function(c){old[c.dataset.i]=c});
  list.slice().sort(function(a,b){return (b[0]===me)-(a[0]===me)}).forEach(function(r,k){var i=String(r[0]),sig=r[1]+'|'+r[2],c=old[i];delete old[i];
    if(!c){c=el('div');c.dataset.i=i}c.className='lbx-p'+(r[0]===me?' me':'');
    if(c.dataset.sig!==sig){c.dataset.sig=sig;c.innerHTML='';c.appendChild(av(r[2],52,r[1]));c.appendChild(el('b',null,r[1]));obs(c)}
    if(box.children[k]!==c)box.insertBefore(c,box.children[k]||null)});
  Object.keys(old).forEach(function(k){old[k].remove()})}
/* Avatar burchagidagi qalamcha: bosilsa profil tahrirlanadi */
function pencil(avatar,cb,act){if(!avatar||!avatar.parentNode)return;css();
  var w=el('span','lbx-avw'),b=el('button','lbx-pen');b.type='button';
  /* ✏️ belgisi: Twemoji 270f (CC-BY 4.0), hamma qurilmada bir xil ko‘rinadi */
  b.innerHTML='<svg width="21" height="21" aria-hidden="true" style="pointer-events:none;transform:scaleX(-1)" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><path fill="#D99E82" d="M35.222 33.598c-.647-2.101-1.705-6.059-2.325-7.566-.501-1.216-.969-2.438-1.544-3.014-.575-.575-1.553-.53-2.143.058 0 0-2.469 1.675-3.354 2.783-1.108.882-2.785 3.357-2.785 3.357-.59.59-.635 1.567-.06 2.143.576.575 1.798 1.043 3.015 1.544 1.506.62 5.465 1.676 7.566 2.325.359.11 1.74-1.271 1.63-1.63z"/><path fill="#EA596E" d="M13.643 5.308a2.946 2.946 0 0 1 0 4.167l-4.167 4.168a2.948 2.948 0 0 1-4.167 0L1.141 9.475a2.948 2.948 0 0 1 0-4.167l4.167-4.167a2.946 2.946 0 0 1 4.167 0l4.168 4.167z"/><path fill="#FFCC4D" d="m31.353 23.018-4.17 4.17-4.163 4.165L7.392 15.726l8.335-8.334 15.626 15.626z"/><path fill="#292F33" d="M32.078 34.763s2.709 1.489 3.441.757c.732-.732-.765-3.435-.765-3.435s-2.566.048-2.676 2.678z"/><path fill="#CCD6DD" d="m2.183 10.517 8.335-8.335 5.208 5.209-8.334 8.335z"/><path fill="#99AAB5" d="m3.225 11.558 8.334-8.334 1.042 1.042L4.267 12.6zm2.083 2.086 8.335-8.335 1.042 1.042-8.335 8.334z"/></svg>';
  b.title='Profilni tahrirlash';b.setAttribute('aria-label',b.title);
  if(act)b.setAttribute('data-act',act);if(cb)b.onclick=cb;
  avatar.parentNode.insertBefore(w,avatar);w.appendChild(avatar);w.appendChild(b);
  if(!act)w.onclick=function(e){if(e.target!==b&&!b.contains(e.target))b.click()}}
/* alohida avatari yo'q zallar uchun: avatar + ism + qalamcha */
function mine(box,a,n,cb){if(!box)return;css();var sig=a+'|'+n;if(box.dataset.sig===sig&&box.firstChild)return;
  box.dataset.sig=sig;box.className='lbx-me';box.innerHTML='';var v=av(a,84,n);box.appendChild(v);box.appendChild(el('b',null,n));pencil(v,cb);obs(box)}

var ABOUT={
 quiz:['⚡ Jonli viktorina','Savollar hammaga bir vaqtda chiqadi, javobni o‘z telefoningizdan tanlaysiz.',['Tashkilotchi boshlashini kuting','Vaqt tugamasdan javob bering','Tez va to‘g‘ri javob ko‘proq ball keltiradi']],
 dars:['📚 Interaktiv dars','Mavzu qismlarga bo‘lib o‘tiladi: tushuntirish va topshiriqlar navbatma-navbat keladi.',['Tushuntirishni diqqat bilan o‘qing','Topshiriqlarga telefoningizdan javob bering','Yakunda natijangizni ko‘rasiz']],
 ws:['🔎 So‘z qidiruv','Harflar maydoni ichiga yashiringan atamalarni topasiz.',['Atama harflarini ketma-ket belgilang','Har bir topilgan atama ball beradi','Ko‘proq va tezroq topgan yuqori o‘rin oladi']],
 cw:['🧩 Krossvord','Ta’riflarga qarab so‘zlarni topib, kataklarni to‘ldirasiz.',['So‘zni tanlab, ta’rifini o‘qing','Javob harflarini kataklarga yozing','Jamoaviy rejimda jamoa bitta krossvordni birga yechadi']],
 race:['🏁 Jamoaviy jang','Ishtirokchilar tasodifiy jamoalarga bo‘linib, marraga poyga qiladi.',['To‘g‘ri javob faqat bitta jamoadoshingiz telefonida bo‘ladi','Jamoa bilan gaplashib, kimda ekanini toping','Xato variant bosilsa, jamoa boshiga qaytadi']],
 league:['🏆 Chempionlar ligasi','Yakkama-yakka bellashuvlardan iborat saralash turniri.',['Juftliklar qur’a orqali tuziladi','Duelda g‘olib bo‘lgan keyingi bosqichga o‘tadi','Teng natija bo‘lsa, Quyish dueli hal qiladi']],
 xt:['🧐 Xatoni top','Kitob sahifasidagi matnni o‘qib, xato gapni topasiz va uning to‘g‘ri variantini tanlaysiz.',['Matnni diqqat bilan o‘qing','Xato gapni bosing va tasdiqlang','Topsangiz, to‘g‘ri variantni tanlang — tez javob ko‘proq ball beradi']],
 cola:['🥤 Kola sinovi','Ikki ishtirokchi navbat bilan stakanga kola quyadi.',['Navbatingizda xohlagan miqdorda quying','Stakandan toshirib yubormang','Toshirib yuborgan yutqazadi']],
 adv:['🌲 Sarguzasht','O‘rmon bo‘ylab yurib, marraga yetib borasiz. Har kim o‘z tezligida yuradi.',['Yo‘ldagi mahorat topshirig‘ini bajaring','Keyin ochilgan savolga javob bering','To‘g‘ri javob sizni oldinga siljitadi']]
};
var inf=null,infT=0;
function infoClose(){if(inf){inf.remove();inf=null}clearInterval(infT)}
function infoOpen(d,root){infoClose();css();inf=el('div','lbx-set lbx-info');var c=el('div','lbx-card'),h=el('div','lbx-head'),x=el('button','lbx-x','✕'),ul=el('ul');
  x.type='button';x.title='Yopish';x.setAttribute('aria-label','Yopish');x.onclick=infoClose;h.appendChild(el('span',null,d[0]));h.appendChild(x);
  c.appendChild(h);c.appendChild(el('p',null,d[1]));d[2].forEach(function(t){ul.appendChild(el('li',null,t))});c.appendChild(ul);
  c.setAttribute('role','dialog');c.setAttribute('aria-label',d[0]);inf.appendChild(c);inf.onclick=function(e){if(e.target===inf)infoClose()};document.body.appendChild(inf);
  /* kutish zali tugasa (o'yin boshlansa yoki chiqilsa) oyna o'zi yopiladi */
  infT=setInterval(function(){if(!root.isConnected||!root.querySelector('.lbx-i'))infoClose()},300)}
/* tepa panel burchagidagi "i" */
function info(root,key){var d=ABOUT[key];if(!root||!d||root.querySelector('.lbx-i'))return;css();var sp=root.querySelector('.sp');if(!sp)return;
  var b=el('button','lbx-i','i');b.type='button';b.title='Metod haqida';b.setAttribute('aria-label',b.title);b.onclick=function(){infoOpen(d,root)};
  sp.parentNode.insertBefore(b,sp.nextSibling)}
document.addEventListener('keydown',function(e){if(e.key==='Escape')infoClose()});

var mod=null,timer=0;
function close(){if(mod){mod.remove();mod=null}clearInterval(timer)}
/* cur:{n,a}; save(n,a); alive(): kutish zali hali davom etyaptimi */
function profile(cur,save,alive){close();css();var cats=LQ().avCats||[],E={n:cur.n,a:cur.a,c:0};
  cats.forEach(function(c,i){if(c.ids.indexOf(+cur.a)>-1)E.c=i});
  mod=el('div','lbx-mod');var box=el('div','lbx-box');box.appendChild(el('h3',null,'Profilingiz'));
  var prev=el('div','lbx-prev');box.appendChild(prev);function show(){prev.innerHTML='';prev.appendChild(av(E.a,96,E.n));obs(prev)}
  var inp=el('input');inp.maxLength=20;inp.value=E.n||'';inp.setAttribute('aria-label','Ismingiz');box.appendChild(inp);
  var tabs=el('div','lbx-cats'),grid=el('div','lbx-avs');box.appendChild(tabs);box.appendChild(grid);
  function paint(){tabs.innerHTML='';grid.innerHTML='';cats.forEach(function(c,i){var t=el('button',i===E.c?'on':'',c.icon+' '+c.label);t.type='button';t.onclick=function(){E.c=i;paint()};tabs.appendChild(t)});
    ((cats[E.c]||{}).ids||[]).forEach(function(id){var b=el('button',+E.a===id?'on':'');b.type='button';b.setAttribute('aria-label','Avatar '+(id+1));var G=window.idGuest,lk=G&&G.locked(id);if(lk)b.setAttribute('data-locked','');b.appendChild(av(id,48,E.n));b.onclick=function(){if(lk){G.ask(inp.value,id);return}E.a=id;[].forEach.call(grid.children,function(x){x.className=x===b?'on':''});show()};grid.appendChild(b)});obs(grid);center()}
  function center(){var t=tabs.querySelector('.on');if(t&&tabs.clientWidth){var a=t.getBoundingClientRect(),r=tabs.getBoundingClientRect();tabs.scrollLeft+=a.left+a.width/2-(r.left+r.width/2)}}
  var row=el('div','lbx-btns2'),no=el('button',null,'Bekor'),ok=el('button','on','Saqlash');no.type=ok.type='button';no.onclick=close;
  ok.onclick=function(){var n=inp.value.trim().slice(0,20);if(!n){inp.focus();return}close();if(LQ().saveProf)LQ().saveProf(n,E.a);save(n,E.a)};
  row.appendChild(no);row.appendChild(ok);box.appendChild(row);mod.appendChild(box);paint();show();document.body.appendChild(mod);center();if(alive)timer=setInterval(function(){if(!alive())close()},300)}
/* oynadan tashqariga bosilsa yoki Esc: sozlamalar yopiladi */
function shut(){var p=document.querySelector('.lbx-set:not([hidden]):not(.lbx-info)');if(p)p.parentNode.querySelector('.lbx-gear').click()}
document.addEventListener('click',function(e){if(e.target.closest&&!e.target.closest('.lbx-card,.lbx-gear'))shut()},true);
document.addEventListener('keydown',function(e){if(e.key==='Escape')shut()});
window.Lobby={host:host,people:people,pencil:pencil,mine:mine,info:info,profile:profile};
})();

/* Avatar kategoriyalarini klaviatura emojilari kabi surib almashtirish (live.js, lobby.js, adventure.js oynalari) */
(function(){var SEL='.lbx-avs,.adavg,.jq-avg',g=null,x=0,y=0,dx=0,dir=0,mute=0;
var st=document.createElement('style');st.textContent=SEL+'{touch-action:pan-y}';document.head.appendChild(st);
function tabs(){var p=g.parentNode,t=null;while(p&&!(t=p.querySelector('.lbx-cats,#adcats,.jq-avcats')))p=p.parentNode;return t}
function idx(b){for(var i=0;i<b.length;i++)if(b[i].classList.contains('on'))return i;return 0}
function move(v,anim){g.style.transition=anim?'transform .18s ease,opacity .18s ease':'none';g.style.transform=v?'translateX('+v+'px)':'';g.style.opacity=v?String(Math.max(.35,1-Math.abs(v)/g.clientWidth)):''}
document.addEventListener('touchstart',function(e){g=e.touches.length===1&&e.target.closest?e.target.closest(SEL):null;if(!g)return;x=e.touches[0].clientX;y=e.touches[0].clientY;dx=0;dir=0},{passive:true});
document.addEventListener('touchmove',function(e){if(!g)return;var a=e.touches[0].clientX-x,b=e.touches[0].clientY-y;
  if(!dir){if(Math.abs(a)<8&&Math.abs(b)<8)return;dir=Math.abs(a)>Math.abs(b)?1:2}
  if(dir!==1)return;if(e.cancelable)e.preventDefault();dx=a;var t=tabs(),n=t?t.children.length:0,i=t?idx(t.children):0,edge=(a>0&&i===0)||(a<0&&i===n-1);move(edge?a*.25:a)},{passive:false});
function end(e){if(!g)return;var el=g;if(dir===1){mute=Date.now()+350;var t=tabs(),b=t?t.children:[],i=idx(b),j=i+(dx<0?1:-1);
  if(e.type==='touchend'&&Math.abs(dx)>45&&b[j]){var w=el.clientWidth,s=dx<0?1:-1,tab=b[j];mute=0;tab.click();mute=Date.now()+350;
    move(s*w*.5);void el.offsetWidth;move(0,true);el.scrollTop=0;
    var cur=(tabs()||t).children[j];if(cur){var p=cur.parentNode,cr=cur.getBoundingClientRect(),pr=p.getBoundingClientRect();p.scrollLeft+=cr.left+cr.width/2-(pr.left+pr.width/2)}}
  else move(0,true)}g=null}
document.addEventListener('touchend',end);document.addEventListener('touchcancel',end);
/* surishdan keyin avatar tasodifan tanlanib qolmasin */
document.addEventListener('click',function(e){if(Date.now()<mute&&e.target.closest&&e.target.closest(SEL)){e.stopPropagation();e.preventDefault()}},true)})();

