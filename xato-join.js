/* 6 xonali kod "Xatoni top" xonasiniki bo‘lsa, o‘sha o‘yinga o‘tkazadi; aks holda odatdagi kirish ishlaydi. */
(function(){var btn=document.getElementById('join');if(!btn||!window.sb)return;var pass=false;
btn.addEventListener('click',function(e){if(pass){pass=false;return}var i=btn.parentNode.querySelector('input'),pin=String(i&&i.value).replace(/\D/g,'');if(pin.length!==6)return;
e.stopImmediatePropagation();e.preventDefault();var ch=window.sb.channel('xato-'+pin),done=false;
function end(found){if(done)return;done=true;window.sb.removeChannel(ch);if(found)location.href='/xato.html?pin='+pin;else{pass=true;btn.click()}}
ch.on('broadcast',{event:'m'},function(m){if(m.payload.h)end(true)}).subscribe();setTimeout(function(){end(false)},1800)},true)})();
