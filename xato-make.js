/* Metodify — "Xatoni top" yaratish va tahrirlash (app ichida oyna sifatida, sahifa almashmaydi).
   Uchta yo‘l: AI (mavzu/fayl), matn joylash (AI bosqichlarga bo‘ladi), qo‘lda yozish.
   Saqlash: window.IDApp.saveLesson. Jonli o‘tkazish: window.XatoRoom.choose. Faqat kerak bo‘lganda yuklanadi. */
(function(){
'use strict';
if(window.XatoMake)return;
var R=null,S=null,busy=false;

function $(s){return R&&R.querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function say(m){var L=window.LiveQuiz;if(L&&L.say)L.say(m)}
function App(){return window.IDApp||{}}
function clone(o){return JSON.parse(JSON.stringify(o))}
var lz={};function lazy(u){return lz[u]||(lz[u]=new Promise(function(ok,no){var e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=function(){delete lz[u];no(new Error('Yuklanmadi. Internetni tekshiring'))};document.head.appendChild(e)}))}

/* matnni gaplarga bo‘lish */
function split(t){var a=String(t||'').replace(/\s+/g,' ').trim().match(/[^.!?…]+(?:[.!?…]+["»”')\]]*|$)/g)||[];return a.map(function(x){return x.trim()}).filter(Boolean)}
function blank(){return{title:'',s:[],bad:-1,right:'',w:['','']}}
function txOf(x){return x.s.join(' ')}
function okStage(x){return x&&x.title&&x.s.length>=3&&x.bad>=0&&x.bad<x.s.length&&String(x.right||'').trim()&&(x.w||[]).some(function(w){return String(w||'').trim()})}
function issue(x){if(!x.s.length)return 'Matn yozing';if(x.s.length<3)return 'Kamida 3 ta gap kerak';if(x.bad<0)return 'Xato gapni belgilang';if(!String(x.right||'').trim())return 'To‘g‘ri variantni yozing';if(!(x.w||[]).some(function(w){return String(w||'').trim()}))return 'Kamida 1 ta noto‘g‘ri variant kerak';if(!x.title)return 'Bosqich nomini yozing';return ''}

/* ===== oyna ===== */
function mount(){if(R)return;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  R=document.createElement('div');R.className='xm';R.hidden=true;R.setAttribute('role','dialog');R.setAttribute('aria-label','Xatoni top — tuzish');
  R.addEventListener('click',onClick);R.addEventListener('input',onInput);R.addEventListener('change',onChange);document.body.appendChild(R)}
function open(){mount();R.hidden=false;document.body.style.overflow='hidden';if(window.idOv)window.idOv.open(back)}
function close(){if(S&&S.bak&&S.l)S.l.xt=S.bak;if(R)R.hidden=true;document.body.style.overflow='';if(window.idOv)window.idOv.close(back);S=null;busy=false}
function back(){if(!R||R.hidden)return false;exit();return true}
function exit(){if(!S)return close();if(S.chg&&S.v==='edit'){ask('Chiqilsinmi?','Saqlanmagan o‘zgarishlar yo‘qoladi.','Chiqish',close)}else close()}
function ask(t,p,ok,fn){var m=document.createElement('div');m.className='xm-mod';m.innerHTML='<div class="xm-mb"><h3>'+esc(t)+'</h3><p>'+esc(p)+'</p><div class="xm-row"><button class="xm-b ghost" data-m="no">Bekor</button><button class="xm-b bad" data-m="ok">'+esc(ok)+'</button></div></div>';
  m.onclick=function(e){var b=e.target.closest('[data-m]');if(e.target===m||(b&&b.dataset.m==='no')){m.remove();return}if(b){m.remove();fn()}};R.appendChild(m)}

function head(t,sub,act){return '<header class="xm-h"><button class="xm-ic" data-a="exit" aria-label="Orqaga">←</button><div><h1>'+t+'</h1>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+(act||'')+'</header>'}
function paint(){if(!S)return;var v=S.v;
  if(v==='start')return start();if(v==='ai')return aiScreen();if(v==='paste')return pasteScreen();if(v==='gen')return genScreen();if(v==='edit')return editScreen();if(v==='done')return doneScreen()}

/* ===== 1. boshlash ===== */
function start(){R.innerHTML=head('Xatoni top','Yangi matn tuzamiz')+'<main class="xm-body"><div class="xm-how"><span>1</span> Matnni o‘qiydilar <span>2</span> Xato gapni topadilar <span>3</span> To‘g‘risini tanlaydilar</div>'+
  '<button class="xm-opt big" data-a="ai"><span class="oi">✨</span><span><b>AI bilan tuzish</b><small>Mavzu yozing yoki fayl yuklang — AI matnlarni tayyorlaydi</small></span></button>'+
  '<button class="xm-opt" data-a="paste"><span class="oi">📋</span><span><b>Matn joylash</b><small>Tayyor matningizni qo‘ying — AI uni bosqichlarga bo‘lib, xato kiritadi</small></span></button>'+
  '<button class="xm-opt" data-a="manual"><span class="oi">✍️</span><span><b>Qo‘lda yozish</b><small>Matnni o‘zingiz yozing va xato gapni o‘zingiz belgilang</small></span></button></main>'}
function cnt(){return '<div class="xm-lab">Nechta bosqich?</div><div class="xm-seg">'+[5,7,10].map(function(n){return '<button data-a="cnt" data-v="'+n+'" class="'+(S.count===n?'on':'')+'">'+n+' ta</button>'}).join('')+'</div>'}
function aiScreen(){R.innerHTML=head('AI bilan tuzish','Mavzu yoki fayl')+'<main class="xm-body"><label class="xm-lab" for="xm-tp">Mavzu</label><input id="xm-tp" class="xm-in" maxlength="180" placeholder="Masalan: Falsafaning kelib chiqishi" value="'+esc(S.topic||'')+'">'+
  '<label class="xm-file" for="xm-f" id="xm-fl">📎 '+(S.file?esc(S.file.name):'Fayl yuklash (PDF, Word, PowerPoint)')+'</label><input id="xm-f" type="file" hidden accept=".pdf,.doc,.docx,.ppt,.pptx">'+cnt()+
  '<p class="xm-er" id="xm-er" role="alert"></p><button class="xm-b go" data-a="gen-ai">✨ Tuzish</button></main>';
  $('#xm-f').onchange=function(){S.file=this.files[0]||null;$('#xm-fl').textContent='📎 '+(S.file?S.file.name:'Fayl yuklash (PDF, Word, PowerPoint)')}}
function pasteScreen(){R.innerHTML=head('Matn joylash','AI bosqichlarga bo‘ladi')+'<main class="xm-body"><label class="xm-lab" for="xm-tx">Matn</label><textarea id="xm-tx" class="xm-in xm-ta" placeholder="Matnni shu yerga qo‘ying…">'+esc(S.text||'')+'</textarea>'+cnt()+
  '<p class="xm-er" id="xm-er" role="alert"></p><button class="xm-b go" data-a="gen-paste">✨ Tayyorlash</button></main>'}
var MSG=['Matn o‘qilmoqda…','Muhim qismlar ajratilmoqda…','Bosqichlar tuzilmoqda…','Xatolar kiritilmoqda…','Tekshirilmoqda…'];
function genScreen(){R.innerHTML=head('Tayyorlanmoqda','')+'<main class="xm-body xm-gen"><div class="xm-book-anim"><i></i><i></i><i></i><i></i><i class="bad"></i></div><h2 id="xm-gm">'+MSG[0]+'</h2><p>Bir necha soniya ketadi</p></main>';
  var k=0;clearInterval(S.gi);S.gi=setInterval(function(){var e=$('#xm-gm');if(!e){clearInterval(S.gi);return}k=Math.min(MSG.length-1,k+1);e.textContent=MSG[k]},2600)}

async function generate(paste){if(busy)return;busy=true;var topic='',text='',f=null;
  try{
    if(paste){text=($('#xm-tx').value||'').trim();S.text=text;if(text.length<80)throw new Error('Matn juda qisqa — kamida 80 ta belgi yozing')}
    else{topic=($('#xm-tp').value||'').trim();S.topic=topic;f=S.file;if(!f&&topic.length<3)throw new Error('Mavzu yozing yoki fayl tanlang')}
    var se=(await window.sb.auth.getSession()).data.session;if(!se)throw new Error('Avval saytga kiring');
    S.v='gen';paint();
    if(f){await lazy('/ai-test.js?v=12');var r=await window.aiTestApi.read(f);if(r.err||!r.text)throw new Error('Fayldan matn o‘qilmadi');text=r.text}
    var res=await fetch('/api/generate-xato',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+se.access_token},body:JSON.stringify({topic:topic,text:text.slice(0,120000),count:S.count})});
    var j=await res.json().catch(function(){return{}});if(!res.ok)throw new Error(j.error||'AI javob bermadi');
    clearInterval(S.gi);S.l.xt=j.stages;S.l.title=topic||(f?f.name.replace(/\.\w+$/,''):(j.stages[0]&&j.stages[0].title)||'Xatoni top');S.chg=1;S.open=0;busy=false;S.v='edit';paint()}
  catch(e){busy=false;clearInterval(S&&S.gi);if(!S)return;S.v=paste?'paste':'ai';paint();var er=$('#xm-er');if(er)er.textContent=e.message||'Xatolik. Qayta urinib ko‘ring'}}

/* ===== 2. tahrirlash: kitob ko‘rinishida ===== */
function editScreen(){var xt=S.l.xt,ok=xt.filter(okStage).length;
  R.innerHTML=head('Tekshirish','Matnni o‘qing, xato gapni bosib belgilang','<button class="xm-b go sm" data-a="save"'+(ok&&S.l.title.trim()?'':' disabled')+'>Saqlash</button>')+
  '<main class="xm-body"><label class="xm-lab" for="xm-ti">Material nomi</label><input id="xm-ti" class="xm-in xm-ti" maxlength="180" value="'+esc(S.l.title)+'" placeholder="Masalan: Falsafa asoslari">'+
  '<div class="xm-stats"><b>'+xt.length+'</b> bosqich · <b>'+ok+'</b> tayyor</div>'+
  xt.map(function(x,n){return stageHtml(x,n,n===S.open)}).join('')+
  '<button class="xm-b ghost wide" data-a="add">＋ Bosqich qo‘shish</button><p class="xm-er" id="xm-er" role="alert"></p></main>'}
function stageHtml(x,n,on){var is=issue(x);
  if(!on)return '<section class="xm-st'+(is?' warn':' ok')+'"><button class="xm-sh" data-a="open" data-n="'+n+'"><span class="no">'+(n+1)+'</span><b>'+esc(x.title||'Bosqich '+(n+1))+'</b><em>'+(is?'⚠ '+is:'✓ tayyor')+'</em><i>›</i></button></section>';
  return '<section class="xm-st open'+(is?' warn':' ok')+'"><div class="xm-sh static"><span class="no">'+(n+1)+'</span><input class="xm-in xm-sti" data-f="title" data-n="'+n+'" maxlength="120" placeholder="Bosqich nomi" value="'+esc(x.title)+'"><button class="xm-ic sm" data-a="del" data-n="'+n+'" aria-label="O‘chirish" title="O‘chirish">🗑</button></div>'+
  '<label class="xm-lab">1. Matnni yozing (3–8 ta gap)</label><textarea class="xm-in xm-ta sm" data-f="text" data-n="'+n+'" placeholder="Har bir gap nuqta bilan tugasin…">'+esc(txOf(x))+'</textarea>'+
  '<label class="xm-lab">2. Xato gapni bosing</label><article class="xt-book xm-bk">'+(x.s.length?'<p class="xt-tx">'+x.s.map(function(s,i){return '<span class="xs tap'+(i===x.bad?' sel':'')+'" role="button" tabindex="0" data-a="bad" data-n="'+n+'" data-i="'+i+'">'+esc(s)+'</span> '}).join('')+'</p>':'<p class="xm-mut">Matn yozilgach, gaplar shu yerda ko‘rinadi</p>')+'</article>'+
  '<label class="xm-lab">3. Shu gapning <span class="g">to‘g‘ri</span> varianti</label><input class="xm-in ok" data-f="right" data-n="'+n+'" value="'+esc(x.right)+'" placeholder="To‘g‘ri yozilishi">'+
  '<label class="xm-lab">4. <span class="r">Noto‘g‘ri</span> variantlar (chalg‘ituvchi)</label><input class="xm-in" data-f="w0" data-n="'+n+'" value="'+esc(x.w[0]||'')+'" placeholder="Noto‘g‘ri variant 1"><input class="xm-in" data-f="w1" data-n="'+n+'" value="'+esc(x.w[1]||'')+'" placeholder="Noto‘g‘ri variant 2 (ixtiyoriy)">'+
  (is?'<p class="xm-warn">⚠ '+is+'</p>':'')+'</section>'}

function manual(){S.l={m:'xato',title:'',xt:[blank()]};S.open=0;S.chg=0;S.v='edit';paint();var t=$('.xm-ta');if(t)t.focus()}
function save(){var l=S.l,xt=l.xt.filter(okStage);var er=$('#xm-er');
  if(!l.title.trim()){if(er)er.textContent='Material nomini yozing';return}
  if(!xt.length){if(er)er.textContent='Kamida bitta to‘liq bosqich kerak';return}
  var bad=l.xt.length-xt.length;
  l.xt=xt.map(function(x){return{title:x.title.trim(),s:x.s.slice(),bad:x.bad,right:String(x.right).trim(),w:(x.w||[]).map(function(w){return String(w||'').trim()}).filter(Boolean).slice(0,2)}});
  l.title=l.title.trim();
  var a=App();if(!a.saveLesson){say('Saqlab bo‘lmadi — sahifani yangilang');return}
  try{a.saveLesson(l,S.isNew);S.isNew=false}catch(e){console.error(e);if(S.isNew&&!l.id){say('Saqlab bo‘lmadi');return}}
  S.chg=0;S.bak=null;S.v='done';S.skipped=bad;paint();if(window.confetti)try{confetti(innerWidth/2,innerHeight*.3,40)}catch(e){}}
function doneScreen(){R.innerHTML='<main class="xm-body xm-gen"><div class="xm-ok">✓</div><h2>Saqlandi!</h2><p>'+S.l.xt.length+' ta bosqich kutubxonangizda.'+(S.skipped?' ('+S.skipped+' ta to‘liq emas bosqich qoldirildi.)':'')+'</p>'+
  '<button class="xm-b go" data-a="play">🚀 Hozir o‘tkazish</button><button class="xm-b ghost" data-a="close">Kutubxonaga qaytish</button></main>'}

/* ===== hodisalar ===== */
function onInput(e){var t=e.target;if(t.id==='xm-ti'){S.l.title=t.value;S.chg=1;var b=$('[data-a=save]');if(b)b.disabled=!(S.l.xt.some(okStage)&&t.value.trim());return}
  var f=t.dataset&&t.dataset.f;if(!f||!S||S.v!=='edit')return;var x=S.l.xt[+t.dataset.n];if(!x)return;S.chg=1;
  if(f==='title')x.title=t.value;else if(f==='right')x.right=t.value;else if(f==='w0')x.w[0]=t.value;else if(f==='w1')x.w[1]=t.value;
  else if(f==='text'){var old=x.s[x.bad];x.s=split(t.value);if(old!=null){var ix=x.s.indexOf(old);x.bad=ix>-1?ix:(x.bad<x.s.length?x.bad:-1)}
    var bk=t.parentNode.querySelector('.xm-bk');if(bk)bk.innerHTML=x.s.length?'<p class="xt-tx">'+x.s.map(function(s,i){return '<span class="xs tap'+(i===x.bad?' sel':'')+'" role="button" tabindex="0" data-a="bad" data-n="'+t.dataset.n+'" data-i="'+i+'">'+esc(s)+'</span> '}).join('')+'</p>':'<p class="xm-mut">Matn yozilgach, gaplar shu yerda ko‘rinadi</p>'}
  status()}
function onChange(e){if(e.target.dataset&&e.target.dataset.f&&S&&S.v==='edit')status(true)}
function status(full){if(!S||S.v!=='edit')return;var ok=S.l.xt.filter(okStage).length,st=$('.xm-stats');if(st)st.innerHTML='<b>'+S.l.xt.length+'</b> bosqich · <b>'+ok+'</b> tayyor';
  var b=$('[data-a=save]');if(b)b.disabled=!(ok&&S.l.title.trim());
  var sec=R.querySelector('.xm-st.open');if(sec){var x=S.l.xt[S.open],is=issue(x);sec.classList.toggle('warn',!!is);sec.classList.toggle('ok',!is);var w=sec.querySelector('.xm-warn');
    if(is){if(!w){w=document.createElement('p');w.className='xm-warn';sec.appendChild(w)}w.textContent='⚠ '+is}else if(w)w.remove()}}
function onClick(e){var b=e.target.closest('[data-a]');if(!b||!S)return;var a=b.dataset.a,n=+b.dataset.n;
  switch(a){
    case'exit':if(S.v==='ai'||S.v==='paste'){S.v='start';paint()}else exit();break;
    case'close':close();break;
    case'ai':S.v='ai';paint();break;case'paste':S.v='paste';paint();break;case'manual':manual();break;
    case'cnt':S.count=+b.dataset.v;[].forEach.call(R.querySelectorAll('[data-a=cnt]'),function(x){x.classList.toggle('on',x===b)});break;
    case'gen-ai':generate(false);break;case'gen-paste':generate(true);break;
    case'open':S.open=n;paint();var o=R.querySelector('.xm-st.open');if(o)o.scrollIntoView({block:'start',behavior:'smooth'});break;
    case'bad':{var x=S.l.xt[n];x.bad=+b.dataset.i;S.chg=1;[].forEach.call(b.parentNode.querySelectorAll('.xs'),function(s){s.classList.toggle('sel',s===b)});
      if(!String(x.right||'').trim()){var ri=R.querySelector('[data-f=right][data-n="'+n+'"]');if(ri)ri.focus()}status();break}
    case'add':S.l.xt.push(blank());S.open=S.l.xt.length-1;S.chg=1;paint();var t=R.querySelector('.xm-st.open .xm-sti');if(t)t.focus();R.querySelector('.xm-st.open').scrollIntoView({block:'start',behavior:'smooth'});break;
    case'del':if(b.dataset.sure){S.l.xt.splice(n,1);if(!S.l.xt.length)S.l.xt.push(blank());S.open=Math.min(n,S.l.xt.length-1);S.chg=1;paint()}else{b.dataset.sure=1;b.textContent='Aniqmi?';b.classList.add('warnb');setTimeout(function(){if(b.isConnected){delete b.dataset.sure;b.textContent='🗑';b.classList.remove('warnb')}},2500)}break;
    case'save':save();break;
    case'play':{var l=S.l;close();if(window.XatoRoom)window.XatoRoom.choose(l);break}}}
document.addEventListener('keydown',function(e){if(R&&!R.hidden&&(e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('tap')){e.preventDefault();e.target.click()}});

window.XatoMake={
  create:function(mode){open();S={v:'start',isNew:true,count:5,l:{m:'xato',title:'',xt:[]},open:0};if(mode==='manual')manual();else if(mode==='ai'){S.v='ai';paint()}else paint()},
  edit:function(l){if(!l||!l.xt)return;open();var c=clone(l);c.xt=c.xt.map(function(x){return{title:x.title||'',s:(x.s||[]).slice(),bad:x.bad==null?-1:x.bad,right:x.right||'',w:[(x.w||[])[0]||'',(x.w||[])[1]||'']}});
    S={v:'edit',isNew:false,count:5,l:l,open:0,chg:0,bak:clone(l.xt)};l.xt=c.xt;paint()}};

var CSS='.xm{position:fixed;inset:0;z-index:9600;display:flex;flex-direction:column;background:var(--bg,#F3F5FF);color:var(--ink,#1B2150);font:600 16px/1.45 Nunito,system-ui,sans-serif;overflow:hidden}.xm[hidden]{display:none}.xm *{box-sizing:border-box}.xm button{font:inherit;color:inherit;cursor:pointer;border:0;background:none}.xm button:disabled{opacity:.45;cursor:not-allowed}'+
'.xm-h{display:flex;align-items:center;gap:12px;padding:max(12px,env(safe-area-inset-top)) 16px 12px;background:var(--card,#fff);border-bottom:2px solid var(--line,#E3E7F8)}.xm-h>div{flex:1;min-width:0}.xm-h h1{font:800 22px/1.1 "Baloo 2",Nunito,sans-serif;margin:0}.xm-h small{color:var(--muted,#6B7199);font-size:13px}'+
'.xm-ic{width:44px;height:44px;flex:none;border-radius:14px;border:2px solid var(--line,#E3E7F8)!important;background:var(--card,#fff)!important;font-size:20px;display:grid;place-items:center}.xm-ic.sm{width:38px;height:38px;font-size:16px}.xm-ic.warnb{background:#FFE9E6!important;color:#C62A2F;font-size:12px;width:auto;padding:0 10px}'+
'.xm-body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px max(16px,calc((100% - 720px)/2)) 90px;display:flex;flex-direction:column;gap:12px}'+
'.xm-how{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;font-size:14px;color:var(--muted,#6B7199);padding:4px 0 6px}.xm-how span{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#5B4FE0;color:#fff;font:800 13px "Baloo 2",sans-serif}.xm-how span:not(:first-child){margin-left:8px}'+
'.xm-opt{display:flex;gap:14px;align-items:center;text-align:left;padding:16px;border-radius:22px;background:var(--card,#fff)!important;border:2px solid var(--line,#E3E7F8)!important;box-shadow:0 5px 0 rgba(27,33,80,.07);transition:transform .12s}.xm-opt:active{transform:translateY(3px)}.xm-opt .oi{flex:none;width:52px;height:52px;border-radius:16px;background:#EDE6FF;display:grid;place-items:center;font-size:26px}.xm-opt b{display:block;font:800 19px "Baloo 2",Nunito,sans-serif}.xm-opt small{display:block;color:var(--muted,#6B7199);font-weight:600;font-size:14px;line-height:1.35}.xm-opt.big{background:linear-gradient(135deg,#7C5CFF,#B15CF7)!important;border-color:transparent!important;color:#fff;box-shadow:0 7px 0 #5B34D6}.xm-opt.big .oi{background:rgba(255,255,255,.22)}.xm-opt.big small{color:rgba(255,255,255,.88)}'+
'.xm-lab{font-weight:800;font-size:14px;margin-top:6px}.xm-lab .g{color:#0F7A5A}.xm-lab .r{color:#C62A2F}.xm-in{display:block;width:100%;font:700 16px Nunito,sans-serif;color:var(--ink,#1B2150);background:var(--card,#fff);border:2px solid var(--line,#E3E7F8);border-radius:16px;padding:13px 15px}.xm-in:focus{outline:0;border-color:#5B4FE0}.xm-in.ok{border-color:#27C99A;background:rgba(39,201,154,.08)}.xm-ta{min-height:220px;resize:vertical;line-height:1.5}.xm-ta.sm{min-height:110px}.xm-ti{font:800 20px "Baloo 2",sans-serif}'+
'.xm-file{display:block;text-align:center;border:2px dashed #B9C6FF;background:rgba(75,107,255,.08);color:#3149D6;border-radius:16px;padding:14px;cursor:pointer;word-break:break-all}'+
'.xm-seg{display:flex;gap:8px}.xm-seg button{flex:1;padding:12px;border-radius:14px;border:2px solid var(--line,#E3E7F8)!important;background:var(--card,#fff)!important;font-weight:800}.xm-seg button.on{background:#5B4FE0!important;border-color:#5B4FE0!important;color:#fff}'+
'.xm-b{padding:15px 22px;border-radius:16px;background:#4B6BFF!important;color:#fff;font:800 18px "Baloo 2",Nunito,sans-serif;box-shadow:0 5px 0 #3149D6;transition:transform .12s}.xm-b:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 #3149D6}.xm-b.go{background:#FFC53D!important;color:#3F2E00;box-shadow:0 5px 0 #D79A12}.xm-b.go:active:not(:disabled){box-shadow:0 2px 0 #D79A12}.xm-b.ghost{background:var(--card,#fff)!important;color:var(--ink,#1B2150);border:2px solid var(--line,#E3E7F8)!important;box-shadow:0 4px 0 rgba(27,33,80,.08)}.xm-b.bad{background:#E5484D!important;box-shadow:0 5px 0 #B3262B}.xm-b.sm{padding:10px 18px;font-size:16px}.xm-b.wide{width:100%}'+
'.xm-er{color:#C62A2F;font-weight:800;margin:0}.xm-er:empty{display:none}.xm-warn{margin:0;color:#B45309;font-weight:800;font-size:14px}.xm-mut{margin:0;color:var(--muted,#6B7199);text-align:center;font-size:14px}'+
'.xm-stats{color:var(--muted,#6B7199);font-size:14px}.xm-stats b{color:var(--ink,#1B2150)}'+
'.xm-st{background:var(--card,#fff);border:2px solid var(--line,#E3E7F8);border-radius:22px;padding:0;display:flex;flex-direction:column;gap:8px;overflow:hidden}.xm-st.open{padding:14px;box-shadow:0 8px 24px rgba(27,33,80,.1);border-color:#B9AFFF}.xm-st.warn{border-left:6px solid #FFB400}.xm-st.ok{border-left:6px solid #27C99A}'+
'.xm-sh{display:flex;align-items:center;gap:10px;width:100%;padding:14px;text-align:left}.xm-sh.static{padding:0}.xm-sh .no{flex:none;width:34px;height:34px;border-radius:50%;background:#5B4FE0;color:#fff;display:grid;place-items:center;font:800 17px "Baloo 2",sans-serif}.xm-sh b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.xm-sh em{font-style:normal;font-size:13px;color:var(--muted,#6B7199);white-space:nowrap}.xm-sh i{font-style:normal;font-size:22px;color:var(--muted,#6B7199)}.xm-st.warn:not(.open) em{color:#B45309}.xm-st.ok:not(.open) em{color:#0F7A5A}.xm-sti{flex:1;font:800 17px "Baloo 2",sans-serif;padding:9px 12px}'+
/* kitob ko‘rinishi (xato.js bilan bir xil) */
'.xm .xt-book{position:relative;background:linear-gradient(90deg,#E8DCC0 0,#FFF8E6 22px,#FFFBF0 100%);color:#2B2740;border-radius:6px 16px 16px 6px;padding:14px 16px 16px 32px;box-shadow:0 8px 0 -2px #D9CBA8,0 14px 26px rgba(0,0,0,.14);text-align:left}.xm .xt-book::before{content:"";position:absolute;left:11px;top:8px;bottom:8px;width:3px;border-radius:3px;background:linear-gradient(#E5A5A0,#E5A5A0 50%,transparent 50%) 0 0/3px 10px;opacity:.5}'+
'.xm .xt-tx{margin:0;font:500 18px/1.85 Georgia,"Times New Roman",serif;color:#2B2740}.xm .xs{border-radius:6px;padding:2px 1px;transition:background .15s;box-decoration-break:clone;-webkit-box-decoration-break:clone}.xm .xs.tap{cursor:pointer;background:linear-gradient(transparent 62%,rgba(124,92,255,.14) 62%)}.xm .xs.tap:hover{background:rgba(124,92,255,.2)}.xm .xs.tap:focus-visible{outline:3px solid #7C5CFF}.xm .xs.sel{background:#FFE27A!important;box-shadow:0 0 0 3px #FFE27A,0 2px 0 3px #E0A800}.xm-bk .xm-mut{padding:10px}'+
'.xm-gen{align-items:center;justify-content:center;text-align:center;gap:12px}.xm-gen h2{font:800 24px "Baloo 2",sans-serif;margin:0}.xm-gen p{margin:0;color:var(--muted,#6B7199)}.xm-gen .xm-b{width:min(100%,360px)}.xm-ok{width:84px;height:84px;border-radius:50%;background:#27C99A;color:#fff;display:grid;place-items:center;font-size:46px;animation:xmpop .6s cubic-bezier(.3,1.7,.5,1)}'+
'.xm-book-anim{position:relative;width:120px;height:88px;border-radius:6px 16px 16px 6px;background:linear-gradient(90deg,#E8DCC0 0,#FFF8E6 16px,#FFFBF0 100%);box-shadow:0 8px 0 -2px #D9CBA8;padding:16px 16px 0 26px;display:grid;gap:8px;align-content:start}.xm-book-anim i{display:block;height:7px;border-radius:4px;background:#D9D2C0;animation:xmline 1.6s ease-in-out infinite}.xm-book-anim i:nth-child(2){animation-delay:.2s;width:80%}.xm-book-anim i:nth-child(3){animation-delay:.4s;width:90%}.xm-book-anim i:nth-child(4){animation-delay:.6s;width:60%}.xm-book-anim i.bad{background:#FF7A7A;animation-delay:.8s;width:75%}'+
'.xm-mod{position:absolute;inset:0;z-index:5;background:rgba(10,12,40,.55);display:grid;place-items:center;padding:20px}.xm-mb{background:var(--card,#fff);border-radius:22px;padding:22px;max-width:360px;width:100%;text-align:center;display:grid;gap:10px}.xm-mb h3{margin:0;font:800 22px "Baloo 2",sans-serif}.xm-mb p{margin:0;color:var(--muted,#6B7199)}.xm-row{display:flex;gap:10px}.xm-row .xm-b{flex:1;padding:12px;font-size:16px}'+
'@keyframes xmpop{from{transform:scale(.3);opacity:0}to{transform:none;opacity:1}}@keyframes xmline{0%,100%{opacity:.4}50%{opacity:1}}@media(prefers-reduced-motion:reduce){.xm *{animation:none!important;transition:none!important}}';
})();
