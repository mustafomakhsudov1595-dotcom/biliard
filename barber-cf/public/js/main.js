/* =====================================================================
   BOOT — barcha CSS yuklangach birinchi render; splash yo'qoladi; fon unumdorligi nazorati.
   (Modul fayllari faqat funksiya e'lon qiladi; render() shu yerda chaqiriladi.)
   ===================================================================== */
(function(){
  let started=false;
  function start(){
    if(started)return;started=true;
    try{
      if(qs.get('lat'))S.loc={lat:+qs.get('lat'),lng:+qs.get('lng')};
      if(qs.get('tab')==='profile')S.tab='profile';
      if(qs.get('style')){S.pickStyle=qs.get('style');S.tab='home'}
      render();
    }catch(e){fatal(e)}
    ready();
  }
  /* splash: kamida ~0.45s ko'rinadi (miltillamasin), keyin yumshoq yo'qoladi */
  function ready(){
    window.__bootOK=1;
    const sp=document.getElementById('splash'),wait=Math.max(0,450-performance.now());
    setTimeout(()=>{if(sp){sp.classList.add('off');setTimeout(()=>sp.remove(),700)}perfProbe()},wait);
  }
  /* Fon animatsiyasi og'ir bo'lsa (kadr vaqti > 30ms): `lite` rejimi — statik fon, blur'siz yuzalar. Faqat shu seans uchun. */
  function perfProbe(){
    if(navigator.webdriver||HTML.classList.contains('lite'))return;
    let n=0,sum=0,last=0;
    const tick=t=>{
      if(document.hidden){n=0;sum=0;last=0;return setTimeout(()=>requestAnimationFrame(tick),600)}
      if(last){const d=t-last;if(d<200){sum+=d;n++}}last=t;
      if(n<80)return requestAnimationFrame(tick);
      if(sum/n>30)HTML.classList.add('lite');
    };
    setTimeout(()=>requestAnimationFrame(tick),1500);
  }
  (window.__cssReady||Promise.resolve()).then(start,start);
})();
