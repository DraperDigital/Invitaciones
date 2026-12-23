(function(){
  var KEY='invitto_us_lang', lang='es';
  try{ var q=new URLSearchParams(location.search).get('lang'); if(q==='en'||q==='es') lang=q; else { var s=localStorage.getItem(KEY); if(s==='en'||s==='es') lang=s; } }catch(e){}
  var btns=document.querySelectorAll('[data-lang]');
  function setLang(l){ lang=l; try{localStorage.setItem(KEY,l)}catch(e){}
    document.documentElement.lang=l;
    document.querySelectorAll('[data-es]').forEach(function(el){ el.hidden = l!=='es'; });
    document.querySelectorAll('[data-en]').forEach(function(el){ el.hidden = l!=='en'; });
    btns.forEach(function(b){ var on=b.getAttribute('data-lang')===l; b.setAttribute('aria-pressed',on); b.classList.toggle('bg-[#222B38]',on); b.classList.toggle('text-white',on); b.classList.toggle('text-slate-600',!on); });
    document.title = l==='en' ? 'Terms, refunds and privacy (US) | Invitto' : 'Términos, reembolsos y privacidad (EE. UU.) | Invitto';
  }
  btns.forEach(function(b){ b.addEventListener('click',function(){ setLang(b.getAttribute('data-lang')); }); });
  setLang(lang);
})();
(function(){
  function done(){ document.querySelectorAll('[data-optout-msg]').forEach(function(m){ m.hidden=false; }); }
  try{ if(localStorage.getItem('invitto_cookie_consent')==='essential' && document.querySelector('[data-optout]')){} }catch(e){}
  document.querySelectorAll('[data-optout]').forEach(function(b){ b.addEventListener('click',function(){
    try{ localStorage.setItem('invitto_cookie_consent','essential'); }catch(e){}
    try{ if(window.fbq) window.fbq('consent','revoke'); }catch(e){}
    done();
  }); });
})();
