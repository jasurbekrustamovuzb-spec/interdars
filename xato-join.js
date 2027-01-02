/* Kod "Xatoni top" xonasiniki bo‘lsa, o‘sha o‘yinga o‘tkazadi. Odatdagi kirish bilan parallel ishlaydi, uni sekinlashtirmaydi.
   Ustoz xonasi holatni har soniyada yuboradi, shuni eshitsak, xona bor. */
(function(){
var URL_='https://kikehcuwjcucyspxdopd.supabase.co',KEY='sb_publishable_aBqimXgAK3ia1K_keuaICg_wIRBHx14',client,busy={};
function probe(pin){if(!/^\d{6}$/.test(pin)||busy[pin]||!window.supabase)return;busy[pin]=1;
  client=client||window.sb||window.supabase.createClient(URL_,KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'xato-probe'}});
  var ch=client.channel('xato-'+pin);
  function end(){delete busy[pin];client.removeChannel(ch)}
  var t=setTimeout(end,5000);
  ch.on('broadcast',{event:'m'},function(m){if(m.payload&&m.payload.h&&!m.payload.closed){clearTimeout(t);end();location.replace('/xato.html?pin='+pin)}}).subscribe()}
function hash(){var h=location.hash.match(/^#j=(\d{6})$/),p='';try{p=localStorage.getItem('idPendingLive')||''}catch(e){}probe(h?h[1]:p)}
hash();window.addEventListener('hashchange',hash);
function typed(){var i=document.getElementById('code')||document.getElementById('gpin');if(i)probe(i.value.replace(/\D/g,''))}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#join'))typed()},true);
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.id==='code')typed()},true);
})();
