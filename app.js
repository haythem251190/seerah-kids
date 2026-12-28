/* سيرة الرسول ﷺ للأطفال — منطق التطبيق (نسخة الموكابات الجديدة) */
(function () {
  'use strict';
  var KEY = 'seerahkids.v1';
  var S = {
    theme:'day', fav:[], stars:0, quizBest:{}, gamesDone:{}, progress:{}, doneEp:{}, asked:{},
    name:'', limit:30, usedDate:'', usedSec:0, kidLock:false, pin:'1234', age:'7-9', offline:true
  };
  var view='home', param=null, stack=[];
  var TAB={home:'home',episodes:'episodes',episode:'episodes',games:'games',game:'games',
    quiz:'quiz',quizrun:'quiz',favorites:'favorites',settings:'settings'};

  function load(){ try{var raw=localStorage.getItem(KEY); if(raw){var o=JSON.parse(raw); for(var k in S) if(o[k]!==undefined) S[k]=o[k];}}catch(e){}
    var t=new Date().toISOString().slice(0,10); if(S.usedDate!==t){S.usedDate=t;S.usedSec=0;}
    document.body.classList.toggle('night', S.theme==='night');
    if(S.openCount===undefined) S.openCount=OPEN_COUNT;
    loadCat(); }
  function save(){ try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){} }
  function el(id){return document.getElementById(id);}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
  function ar(n){return String(n).replace(/[0-9]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'[+c];});}
  function stars(n){var s='';for(var i=0;i<n;i++)s+='★';return s;}
  function findEp(id){for(var i=0;i<EPISODES.length;i++) if(EPISODES[i].id===id) return EPISODES[i]; return null;}
  function unlocked(ep){return S.stars>=(ep.need||0);}
  var CAT={version:0,eps:{}};
  function loadCat(){ try{var c=JSON.parse(localStorage.getItem('seerahkids.cat')||'null'); if(c&&c.eps){CAT=c;applyCat();}}catch(e){} }
  function applyCat(){ Object.keys(CAT.eps||{}).forEach(function(id){ var ep=findEp(id), c=CAT.eps[id]; if(!ep||!c) return;
      ep.remoteUrl=c.url||''; ep.catLang=c.lang||''; ep.catDur=c.duration_sec||0; ep.catSize=c.size_bytes||0; ep.catSha=c.sha256||'';
      if(ep.catSha){ var had=''; try{ had=localStorage.getItem('seerahkids.sha.'+id)||''; }catch(e){}
        if(had && had!==ep.catSha){ LOCAL[id]=false; ep.stale=true; } }
      if(c.title) ep.title=c.title; if(c.companion&&!ep.khuluq) ep.khuluq=c.companion;
      if(c.url) ep.available=true; }); }
  function fetchCatalog(){
    if(typeof fetch!=='function') return Promise.reject(new Error('no fetch'));
    return fetch(CATALOG_URL,{cache:'no-store'}).then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); })
      .then(function(cat){
        if(!cat||!cat.episodes||!cat.episodes.length) return 0;
        var v=+(cat.catalog_version||0);
        if(v<=(CAT.version||0)){ return 0; }
        var old={}; Object.keys(CAT.eps||{}).forEach(function(k){ old[k]=CAT.eps[k]; });
        var map={}, nw=0;
        cat.episodes.forEach(function(e){ if(e&&e.id){ map[e.id]=e;
          var o=old[e.id];
          if(!o || JSON.stringify(o)!==JSON.stringify(e)) nw++; } });
        CAT={version:v,eps:map,updated:cat.updated_at||''};
        try{ localStorage.setItem('seerahkids.cat',JSON.stringify(CAT)); }catch(e){}
        applyCat(); return nw;
      });
  }
  function catNewCount(){ var n=0; Object.keys(CAT.eps||{}).forEach(function(id){ if(!LOCAL[id]) n++; }); return n; }
  // ============ تحديث نسخة التطبيق (إجباري لو النسخة قديمة) ============
  function curCode(){ try{ if(window.NativeDl && NativeDl.versionCode) return +NativeDl.versionCode()||APP_CODE; }catch(e){} return APP_CODE; }
  function openExternal(url){
    try{ if(window.NativeDl && NativeDl.openUrl){ NativeDl.openUrl(url); return; } }catch(e){}
    try{ window.location.href=url; }catch(e){}
  }
  function checkAppUpdate(){ if(!(window.NativeDl && NativeDl.versionCode)) return;
    if(typeof fetch!=='function') return;
    fetch(VERSION_URL,{cache:'no-store'}).then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); })
      .then(function(v){
        var latest=+(v&&v.latest_version_code||0), min=+(v&&v.min_supported_version_code||0), cur=curCode();
        if(latest>cur) showUpdate(v, cur<min);
      }).catch(function(){});
  }
  function showUpdate(v, forced){
    if(document.querySelector('.updwrap')) return;
    var w=document.createElement('div'); w.className='updwrap';
    w.innerHTML='<div class="updbox">'+
      '<div class="updico">'+i('download','26px')+'</div>'+
      '<h3>فيه تحديث جديد</h3>'+
      '<p>نزلنا نسخة '+esc(v.latest_version_name||'')+' من التطبيق. نزّلها عشان كل حاجة تشتغل صح.</p>'+
      (v.notes?'<p class="updnote">'+esc(v.notes)+'</p>':'')+
      '<button class="btn gold" id="updGo" style="width:100%;margin-top:10px">تحديث التطبيق</button>'+
      (forced?'<div class="updlock">لازم تحدّث عشان تكمّل</div>':
              '<button class="btn ghost" id="updLater" style="width:100%;margin-top:6px">بعدين</button>')+
      '</div>';
    document.body.appendChild(w);
    w.querySelector('#updGo').onclick=function(){
      var url=(v.apk_url||'');
      if(!url) return;
      openExternal(url);
      var b=w.querySelector('#updGo'); b.textContent='بيتحدّث… بعد التحميل اضغط تثبيت';
    };
    var later=w.querySelector('#updLater');
    if(later) later.onclick=function(){ if(w.parentNode) w.parentNode.removeChild(w); };
  }

  var ADMIN_OK=false;
  function adminOpen(){
    if(ADMIN_OK){ adminPanel(); return; }
    var w=document.createElement('div'); w.className='admwrap';
    w.innerHTML='<div class="admbox"><h3>لوحة الأدمن</h3>'+
      '<p>اكتب الباسورد عشان تفتح اللوحة</p>'+
      '<input id="admPass" class="adminp" type="tel" inputmode="numeric" maxlength="8" placeholder="••••">'+
      '<div id="admMsg" class="admerr"></div>'+
      '<button class="btn gold" id="admGo" style="width:100%;margin-top:6px">دخول</button>'+
      '<button class="btn ghost" id="admCancel" style="width:100%;margin-top:6px">إلغاء</button></div>';
    document.body.appendChild(w);
    var inp=w.querySelector('#admPass'), msg=w.querySelector('#admMsg');
    function close(){ if(w.parentNode) w.parentNode.removeChild(w); }
    function go(){
      if((inp.value||'').trim()==='7777'){ ADMIN_OK=true; close(); adminPanel(); }
      else { msg.textContent='الباسورد غلط، جرّب تاني'; inp.value=''; try{inp.focus();}catch(e){} }
    }
    w.querySelector('#admGo').onclick=go;
    w.querySelector('#admCancel').onclick=close;
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter') go(); });
    setTimeout(function(){ try{inp.focus();}catch(e){} },150);
  }
  function adminPanel(){
    if(!CAT.version){
      fetchCatalog().then(function(){ var w=document.querySelector('.admwrap'); if(w&&w.parentNode) w.parentNode.removeChild(w); adminPanel(); }).catch(function(){});
    }
    var rows=EPISODES.map(function(e){
      var st=LOCAL[e.id]?'منزّلة':(e.remoteUrl?'متاحة':'مش متاحة');
      return '<div class="admrow"><b>'+ar(e.num)+'</b> '+esc(e.title||'')+' — '+st+(e.remoteUrl?' · كتالوج':'')+'</div>';
    }).join('');
    var w=document.createElement('div'); w.className='admwrap';
    w.innerHTML='<div class="admbox"><h3>لوحة الأدمن</h3>'+
      '<p>نسخة الكتالوج: '+(CAT.version?ar(CAT.version):'—')+' · حلقات الكتالوج: '+ar(Object.keys(CAT.eps||{}).length)+
      ' · منزّل: '+ar(Object.keys(LOCAL).length)+'</p>'+rows+
      '<button class="btn gold" id="admUpd" style="width:100%;margin-top:8px">تحديث المحتوى</button>'+
      '<button class="btn ghost" id="admClr" style="width:100%;margin-top:6px">مسح التنزيلات</button>'+
      '<button class="btn ghost" id="admClose" style="width:100%;margin-top:6px">قفل</button></div>';
    document.body.appendChild(w);
    function close(){ if(w.parentNode) w.parentNode.removeChild(w); }
    w.querySelector('#admClose').onclick=close;
    w.querySelector('#admUpd').onclick=function(){
      w.querySelector('#admUpd').textContent='بيتحدّث…';
      fetchCatalog().then(function(n){
        close(); render();
        toast(n?('تم التحديث ✓ · '+ar(n)+' حلقة جديدة'):'مفيش جديد · الكتالوج محدّث');
      }).catch(function(){ close(); toast('مفيش نت دلوقتي، جرّب تاني'); });
    };
    w.querySelector('#admClr').onclick=function(){ dlClearAll(); close(); };
  }
  function toast(m){var t=el('toast');t.innerHTML='<div>'+esc(m)+'</div>';var d=t.firstChild;
    setTimeout(function(){d.classList.add('show');},10);setTimeout(function(){d.classList.remove('show');},1800);}


  // ================= تنزيل الحلقات وحفظها على الجهاز =================
  var IDB=null, LOCAL={}, OBJURL={}, DLNOW={}, AUTOPLAY={};
  function idb(){return new Promise(function(res,rej){ if(IDB) return res(IDB);
    var r=indexedDB.open('seerah',1);
    r.onupgradeneeded=function(){ r.result.createObjectStore('vids'); };
    r.onsuccess=function(){IDB=r.result;res(IDB);}; r.onerror=function(){rej(r.error);};});}
  function idbOp(mode,fn){return idb().then(function(db){return new Promise(function(res,rej){
    var st=db.transaction('vids',mode).objectStore('vids'); var q=fn(st);
    q.onsuccess=function(){res(q.result);}; q.onerror=function(){rej(q.error);};});});}
  function idbGet(k){return idbOp('readonly',function(st){return st.get(k);});}
  function idbPut(k,v){return idbOp('readwrite',function(st){return st.put(v,k);});}
  function idbDel(k){return idbOp('readwrite',function(st){return st.delete(k);});}
  function idbKeys(){return idbOp('readonly',function(st){return st.getAllKeys();}).then(function(k){return k||[];});}
  function hasNative(){ return false; }
  function nativeLocal(ep){ try{ return hasNative() && NativeDl.isDownloaded(ep.id) ? NativeDl.localUrl(ep.id) : ''; }catch(e){ return ''; } }
  function localLoad(){ return idbKeys().then(function(ks){ LOCAL={}; ks.forEach(function(k){LOCAL[k]=true;}); return LOCAL; })
      .catch(function(){ LOCAL={}; return LOCAL; }); }
  function dlUrl(ep){ return ep.remoteUrl || ((typeof MEDIA_BASE!=='undefined'?MEDIA_BASE:'') + (ep.remote||'')); }
  function canDownload(ep){ return !!(ep.remoteUrl || (!ep.bundled && ep.remote)); }
  // الكابشن القديم (فصحى) بيتعرض بس مع الفيديو المحزوم، مش مع نسخة الكتالوج (عامية، الكابشن محروق جوّاها)
  function playingCat(ep){ return !!ep.remoteUrl && (!ep.bundled || !!LOCAL[ep.id]); }
  function download(ep,onProg){
    if(hasNative()) return downloadNative(ep,onProg);
    if(DLNOW[ep.id]) return DLNOW[ep.id];
    DLNOW[ep.id]=new Promise(function(res,rej){
      if(!navigator.onLine){ rej(new Error('offline')); return; }
      fetch(dlUrl(ep),{cache:'no-store'}).then(function(r){
        if(!r.ok) throw new Error('http '+r.status);
        var total=+(r.headers.get('content-length')||0), got=0, chunks=[];
        if(!r.body||!r.body.getReader){ return r.blob(); }
        var rd=r.body.getReader();
        return (function pump(){ return rd.read().then(function(o){
          if(o.done){ return new Blob(chunks,{type:'video/mp4'}); }
          chunks.push(o.value); got+=o.value.length;
          onProg && onProg(total?got/total:Math.min(0.95,got/4400000));
          return pump();
        });})();
      }).then(function(blob){
        if(blob.size<100000) throw new Error('short');
        return idbPut(ep.id,{blob:blob,ts:Date.now(),size:blob.size,sha:ep.catSha||''}).then(function(){
          try{ if(ep.catSha) localStorage.setItem('seerahkids.sha.'+ep.id, ep.catSha); }catch(e){}
          LOCAL[ep.id]=true; onProg && onProg(1); return blob;
        });
      }).then(function(b){ delete DLNOW[ep.id]; res(b); })
        .catch(function(e){ delete DLNOW[ep.id]; rej(e); });
    });
    return DLNOW[ep.id];
  }

  var NATWAIT={};
  function downloadNative(ep,onProg){
    if(NATWAIT[ep.id]) return NATWAIT[ep.id];
    NATWAIT[ep.id]=new Promise(function(res,rej){
      var pr=window.__nativeP={id:ep.id,onProg:onProg,res:res,rej:rej};
      window.nativeDlProgress=function(id,pct){ if(pr.id!==id) return; pr.onProg && pr.onProg((pct||0)/100); };
      window.nativeDlDone=function(id){ if(pr.id!==id) return; LOCAL[id]=true; pr.onProg && pr.onProg(1); delete NATWAIT[id]; pr.res({native:true}); };
      window.nativeDlError=function(id,msg){ if(pr.id!==id) return; delete NATWAIT[id]; pr.rej(new Error(msg||'error')); };
      try{ NativeDl.download(ep.id, dlUrl(ep)); }
      catch(e){ delete NATWAIT[id]; pr.rej(e); }
    });
    return NATWAIT[ep.id];
  }
  function nativeCancel(ep){ try{ NativeDl.cancel(ep.id); }catch(e){} }

  function playUrl(ep){
    if(OBJURL[ep.id]) return OBJURL[ep.id];
    if(ep.bundled) return ep.video;
    return null;
  }
  function ensureLocal(ep){
    if(OBJURL[ep.id]) return Promise.resolve(OBJURL[ep.id]);
    return idbGet(ep.id).then(function(rec){
      if(!rec||!rec.blob) return null;
      OBJURL[ep.id]=URL.createObjectURL(rec.blob); LOCAL[ep.id]=true; return OBJURL[ep.id];
    }).catch(function(){ return null; }).then(function(u){ if(u) return u; return (ep.bundled && !ep.remoteUrl)?ep.video:null; });
  }
  function fmtMB(b){ return (b/1048576).toFixed(1); }

  var AC=null;
  function sfx(kind){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    var seq=kind==='ok'?[[880,0,.12],[1320,.1,.18]]:kind==='no'?[[320,0,.16],[220,.12,.22]]:[[660,0,.12],[880,.1,.12],[1180,.2,.22]];
    seq.forEach(function(n){var o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=n[0];
      var t0=AC.currentTime+n[1];g.gain.setValueAtTime(0.0001,t0);
      g.gain.exponentialRampToValueAtTime(0.11,t0+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t0+n[2]);
      o.connect(g);g.connect(AC.destination);o.start(t0);o.stop(t0+n[2]+0.03);});}catch(e){}}

  var IC={
    download:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em"><path d="M12 3v11"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/></svg>',
    home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3.5 10.6 12 3.6l8.5 7"/><path d="M5.6 9.4V20h12.8V9.4"/></svg>',
    film:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.6" y="6.2" width="18.8" height="13.6" rx="2.6"/><path d="M2.6 10.6h18.8M7.2 6.2v4.4M12 6.2v4.4M16.8 6.2v4.4"/></svg>',
    gamepad:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.2" y="7.2" width="19.6" height="10.6" rx="5.2"/><path d="M7.4 10.4v4M5.4 12.4h4"/><circle cx="16" cy="11.4" r=".9" fill="currentColor" stroke="none"/><circle cx="18.3" cy="14" r=".9" fill="currentColor" stroke="none"/></svg>',
    help:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.7 2.2c-.8.5-1.3 1.1-1.3 2"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/></svg>',
    heart:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.3S4.3 15.7 4.3 10.5A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 7.7 3.8c0 5.2-7.7 9.8-7.7 9.8z"/></svg>',
    heartO:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20.3S4.3 15.7 4.3 10.5A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 7.7 3.8c0 5.2-7.7 9.8-7.7 9.8z"/></svg>',
    gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>',
    book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 6.6C9.9 5 7.4 4.4 4.4 4.4v12.9c3 0 5.5.6 7.6 2.2 2.1-1.6 4.6-2.2 7.6-2.2V4.4c-3 0-5.5.6-7.6 2.2z"/><path d="M12 6.6v12.9"/></svg>',
    mosque:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.2c2.3 1.7 3.4 3.4 3.4 5.1H8.6c0-1.7 1.1-3.4 3.4-5.1z"/><path d="M5.2 20.6V13a3 3 0 0 1 3-3h7.6a3 3 0 0 1 3 3v7.6"/><path d="M3 20.6h18M10.4 20.6v-3.2a1.6 1.6 0 0 1 3.2 0v3.2"/></svg>',
    star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.3l2.7 5.5 6 .9-4.4 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.3 9.7l6-.9z"/></svg>',
    music:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9.4 17.4V6.2l9.4-2v11.2"/><circle cx="7" cy="17.6" r="2.3"/><circle cx="16.4" cy="15.6" r="2.3"/></svg>',
    play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 5.6v12.8L19 12z"/></svg>',
    pause:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.2"/></svg>',
    back10:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4.5V9h4.5"/></svg>',
    fwd10:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4.5V9h-4.5"/></svg>',
    volume:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z"/><path d="M15.6 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.8a7.5 7.5 0 0 1 0 10.4"/></svg>',
    full:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/></svg>',
    bookmark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 4h10v16l-5-3.6L7 20z"/></svg>',
    share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="17" cy="6" r="2.4"/><circle cx="7" cy="12" r="2.4"/><circle cx="17" cy="18" r="2.4"/><path d="M9.2 10.8 14.8 7.2M9.2 13.2l5.6 3.6"/></svg>',
    trophy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5V7A3 3 0 0 0 7 10M17 5.5h2.5V7A3 3 0 0 1 17 10"/><path d="M12 13v4M8.5 20h7"/></svg>',
    clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.6V12l3 1.8"/></svg>',
    chevL:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
    chevR:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>',
    moon:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.4A8.6 8.6 0 0 1 9.6 4a8.6 8.6 0 1 0 10.4 10.4z"/></svg>',
    bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6.6 10a5.4 5.4 0 0 1 10.8 0c0 4 1.4 5.4 1.4 5.4H5.2S6.6 14 6.6 10z"/><path d="M10 18.6a2.1 2.1 0 0 0 4 0"/></svg>'
  };
  function i(n,s){return '<span class="i" style="font-size:'+(s||'1em')+'">'+(IC[n]||'')+'</span>';}

  var settingsUnlocked=false;
  function go(v,p,push){if(v!=='settings') settingsUnlocked=false;
    if(push!==false) stack.push({v:view,p:param}); view=v;param=p;render();window.scrollTo(0,0);}
  window.appBack=function(){ if(el('lock').classList.contains('show')) return true;
    var vid=document.querySelector('.view.active video'); if(vid&&!vid.paused){vid.pause();return true;}
    if(stack.length){var p=stack.pop();view=p.v;param=p.p;render();return true;} return false; };
  var VIEWS=['home','episodes','episode','games','game','quiz','quizrun','favorites','settings'];

  function render(){
    VIEWS.forEach(function(n){var e=el('view-'+n); if(e) e.classList.remove('active');});
    var t=el('view-'+view); if(t) t.classList.add('active');
    var B={home:vHome,episodes:vEpisodes,episode:vEpisode,games:vGames,game:vGame,quiz:vQuiz,quizrun:vQuizRun,favorites:vFavs,settings:vSettings};
    if(B[view]) B[view](t,param);
    var cur=TAB[view]||'home';
    document.querySelectorAll('.nav-item').forEach(function(n){n.classList.toggle('on',n.getAttribute('data-tab')===cur);});
    save();
  }

  function topBar(){
    return '<div class="top"><div class="top-row">'+
      '<div class="brandchip"><img src="img/logo.jpg" alt=""><div><div class="n">سيرة الرسول ﷺ</div><div class="s">للأطفال</div></div></div>'+
      '<div class="badge-stars">'+i('star','12px')+'<span class="g">'+ar(S.stars)+'</span></div>'+
      '<button class="rbtn" data-go="favorites">'+i('heart','16px')+'</button>'+
      '<button class="rbtn" data-share>'+i('share','16px')+'</button>'+
      '</div></div>';
  }

  function epCard(ep){
    var fav=S.fav.indexOf(ep.id)>=0, open=unlocked(ep);
    var prog=Math.round((S.progress[ep.id]||0)*100);
    var st=!open?'<span class="lock">'+i('lock','13px')+' '+ar(ep.need)+' نجوم</span>'
      :ep.available?'<span class="pp">'+i('play','15px')+'</span>':'<span class="lock">قريبًا</span>';
    return '<div class="ep" data-open="'+ep.id+'"><div class="ph">'+
      '<img src="'+ep.poster+'" alt=""><span class="num">الحلقة '+ar(ep.num)+'</span>'+
      '<button class="fav '+(fav?'on':'')+'" data-fav="'+ep.id+'">'+i(fav?'heart':'heartO','13px')+'</button>'+
      st+'<span class="dur">'+i('clock','10px')+' '+ar(ep.minutes)+' د</span></div>'+
      '<div class="nm">'+esc(ep.title)+'</div>'+
      '<div class="ds">'+esc(ep.sub||ep.khuluq||'')+'</div>'+
      '<div class="bar"><i style="width:'+prog+'%"></i></div></div>';
  }

  function pageHead(title,chip){
    return '<div class="phead"><div class="ttl">'+title+'</div>'+(chip?'<div class="chip">'+chip+'</div>':'')+'</div>';
  }

  function homeHero(){
    return '<div class="homehero">'+
      '<img class="bg" src="img/hero.jpg" alt=""><div class="veil"></div>'+
      '<div class="hrow">'+
        '<button class="hchip" data-night>'+i('moon','15px')+'</button>'+
        '<button class="hchip bell" data-go="favorites">'+i('bell','16px')+'<i class="dot"></i></button>'+
      '</div>'+
      '<div class="brand" id="brandTap"><div class="t1">سيرة الرسول ﷺ</div><div class="t2">للأطفال</div></div>'+
      '<div class="hstars">'+i('star','11px')+' '+ar(S.stars)+' نجمة</div>'+
      '</div>';
  }

  function vHome(root){
    var f=EPISODES[0];
    root.innerHTML=homeHero()+
      '<div class="sec"><div class="t"><span class="ic">'+i('film','16px')+'</span>حكايات فيديو للعيال</div>'+
      '<button class="all" data-go="episodes">شوف الكل</button></div>'+
      '<div class="grid2">'+EPISODES.slice(0,4).map(epCard).join('')+'</div>'+
      '<div class="wide" data-open="'+f.id+'"><div><div class="h">حكايات قبل النوم</div>'+
      '<div class="s">حكايات هادية من سيرة النبي ﷺ</div>'+
      '<span class="go">'+i('play','11px')+' استمع الآن</span></div><img src="img/bedtime.jpg" alt=""></div>'+
      '<div class="actions">'+
      '<button class="act quiz" data-go="quiz"><span class="cir">'+i('help','20px')+'</span><span><span class="t1">أسئلة</span><br><span class="t2">جرّب معلوماتك</span></span></button>'+
      '<button class="act games" data-go="games"><span class="cir">'+i('gamepad','20px')+'</span><span><span class="t1">ألعاب</span><br><span class="t2">العب واتعلّم</span></span></button></div>'+
      '<div class="icons">'+
      '<button class="it" data-go="episodes"><span class="cir">'+i('book','22px')+'</span><span class="lb">قصص</span></button>'+
      '<button class="it" data-go="episodes"><span class="cir">'+i('mosque','22px')+'</span><span class="lb">سيرة</span></button>'+
      '<button class="it" data-go="episodes"><span class="cir">'+i('star','22px')+'</span><span class="lb">أذكار</span></button>'+
      '<button class="it" data-soon="أناشيد"><span class="cir">'+i('music','22px')+'</span><span class="lb">أناشيد</span></button></div>'+
      '<div style="height:8px"></div>';
    var br=el('brandTap');
    if(br){
      var taps=0,tmr=null,lp=null;
      br.addEventListener('click',function(){ taps++; clearTimeout(tmr); tmr=setTimeout(function(){taps=0;},1200); if(taps>=7){ taps=0; adminOpen(); } });
      br.addEventListener('touchstart',function(){ lp=setTimeout(function(){ taps=0; adminOpen(); },1600); });
      br.addEventListener('touchend',function(){ clearTimeout(lp); });
      br.addEventListener('touchmove',function(){ clearTimeout(lp); });
    }
  }

  function vEpisodes(root){
    var lim=(S.openCount||OPEN_COUNT)+LOOKAHEAD;
    var list=EPISODES.filter(function(e){ return e.num<=lim; });
    var nw=catNewCount();
    root.innerHTML=pageHead('كل الحلقات', i('film','12px')+' '+ar(EPISODES.length)+' حلقة')+
      '<div class="catrow"><span>كتالوج نسخة '+ar(CAT.version||0)+' · '+ar(Object.keys(CAT.eps||{}).length)+' حلقة</span>'+
      '<button class="btn gold" id="catUpd">تحديث</button></div>'+
      '<div class="grid2">'+list.map(epCard).join('')+'</div>'+
      (EPISODES.length>list.length?'<div class="muted" style="text-align:center;padding:8px;font-size:12px">فاضل '+ar(EPISODES.length-list.length)+' حلقة وهتفتح مع التحديثات الجاية</div>':'')+
      '<div style="height:8px"></div>';
    var ub=el('catUpd');
    if(ub) ub.addEventListener('click',function(){ ub.textContent='بيتحدّث…'; fetchCatalog().then(function(n){ toast(n?('تم التحديث ✓ · '+ar(n)+' حلقة جديدة'):'مفيش جديد · الكتالوج محدّث'); render(); }).catch(function(){ ub.textContent='حاول تاني'; toast('مفيش نت دلوقتي، جرّب تاني'); }); });
  }

  function vEpisode(root,id){
    var ep=findEp(id)||EPISODES[0], idx=EPISODES.indexOf(ep);
    var prev=EPISODES[idx-1], next=EPISODES[idx+1], fav=S.fav.indexOf(ep.id)>=0;
    var ageTxt=S.age==='4-6'?'مناسب من ٤ إلى ٦ سنوات':S.age==='10-12'?'مناسب من ١٠ إلى ١٢ سنة':'مناسب من ٧ إلى ٩ سنوات';
    root.innerHTML=
      '<div class="page"><button class="back" data-back>'+i('chevR','17px')+'</button><h2>الحلقة '+ar(ep.num)+'</h2>'+
      '<button class="rbtn" data-fav="'+ep.id+'" style="background:var(--paper);color:#D8392F;border:1px solid var(--line)">'+i(fav?'heart':'heartO','16px')+'</button></div>'+
      '<div class="pcard"><div class="vwrap" id="vwrap"><video id="pl" poster="'+ep.poster+'" playsinline preload="metadata" src="'+(ep.remoteUrl?'':(ep.bundled?ep.video:''))+'"></video>'+
      '<span class="hd">HD</span></div>'+
      ((!playingCat(ep)&&window.CAPS&&window.CAPS[ep.id])?'<div class="caps" id="caps"><span id="capTxt"></span></div>':'')+
      '<div class="ptitle"><div><div class="k">'+esc(ep.title)+'</div><div class="m">قصص من السيرة النبوية للأطفال · الحلقة '+ar(ep.num)+'</div></div>'+
      '<button class="save '+(fav?'on':'')+'" data-fav="'+ep.id+'">'+i('bookmark','13px')+(fav?' محفوظة':' حفظ')+'</button></div>'+
      '<div class="controls">'+
      '<div class="times"><span id="tdur">'+ar(ep.minutes)+':٠٠</span><span id="tcur">٠:٠٠</span></div>'+
      '<input class="seek" id="seek" type="range" min="0" max="1000" value="0">'+
      '<div class="cbtns">'+
      '<button class="cbtn" id="muteBtn"><span class="b">'+i('volume','17px')+'</span>الصوت</button>'+
      '<button class="cbtn" data-seek="10"><span class="b">'+i('fwd10','18px')+'</span>تقديم ١٠</button>'+
      '<button class="cbtn main" id="ppBtn"><span class="b">'+i('play','24px')+'</span></button>'+
      '<button class="cbtn" data-seek="-10"><span class="b">'+i('back10','18px')+'</span>رجوع ١٠</button>'+
      '<button class="cbtn" data-full><span class="b">'+i('full','17px')+'</span></button>'+
      '</div></div></div>'+
      '<div class="card"><h3>'+i('book','16px')+' ملخص القصة</h3>'+
      '<span class="agechip">'+i('clock','12px')+' '+ageTxt+'</span>'+
      '<p style="margin-top:8px">'+esc((ep.summary||[]).slice(0,3).join(' '))+'</p>'+
      '<div class="tags"><span class="tag">'+i('heart','11px')+' قيم جميلة</span><span class="tag">'+i('star','11px')+' أسلوب ممتع</span><span class="tag">'+i('volume','11px')+' صوت واضح</span></div></div>'+
      '<div class="card"><h3>'+i('star','16px')+' ٣ دروس مستفادة</h3>'+
      (ep.lessons||[]).map(function(l,k){return '<p><b>'+ar(k+1)+'.</b> '+esc(l)+'</p>';}).join('')+'</div>'+
      '<div class="card"><h3>'+i('mosque','16px')+' حديث ودعاء</h3><p>'+esc(ep.hadith.text)+'</p>'+
      '<p class="muted" style="font-size:12px">'+esc(ep.hadith.src)+' · '+esc(ep.dua)+'</p></div>'+
      '<div class="card"><h3>'+i('help','16px')+' لغز الحلقة</h3><p>'+esc(ep.riddle.q)+'</p>'+
      '<button class="btn ghost" id="riddleBtn" style="width:100%;margin:6px 0 0">اعرف الإجابة</button></div>'+
      (ep.askFamily?'<div class="card"><h3>'+i('heart','16px')+' اسأل بابا وماما</h3><p>'+esc(ep.askFamily)+'</p>'+
      '<button class="btn gold" data-ask="'+ep.id+'">'+(S.asked[ep.id]?'حكيتلهم ✓':'حكيتلهم +١ نجمة')+'</button></div>':'')+
      '<button class="btn gold" data-quiz="'+ep.id+'">ابدأ أسئلة الحلقة</button>'+
      '<div class="nav2">'+
      (prev?'<button class="prev" data-open="'+prev.id+'">'+i('chevR','16px')+'<span>الحلقة السابقة<small>'+esc(prev.title)+'</small></span></button>':'')+
      (next?'<button class="next" data-open="'+next.id+'"><span>الحلقة التالية<small>'+esc(next.title)+'</small></span>'+i('chevL','16px')+'</button>':'')+
      '</div><div style="height:8px"></div>';
    wirePlayer(ep);
    hydrateEpisode(ep);
    var rb=el('riddleBtn');
    if(rb) rb.addEventListener('click',function(){rb.outerHTML='<p style="margin-top:8px">'+esc(ep.riddle.a)+'</p>';sfx('ok');});
  }


  function hydrateEpisode(ep){
    var v=el('pl'); if(!v) return;
    var u=ep.remoteUrl||(ep.bundled?ep.video:'');
    if(u){ if(v.getAttribute('src')!==u){ v.src=u; v.load(); } return; }
    var wrap=el('vwrap'); if(!wrap) return;
    var cs=el('caps'); if(cs) cs.style.display='none';
    wrap.innerHTML='<div class="dlpanel">'+
      '<div class="dlt">الحلقة '+ar(ep.num)+' لسه مش متاحة</div>'+
      '<div class="dls">هتنزل مع التحديثات الجاية إن شاء الله</div></div>';
  }

  function showDownloadPanel(ep,wrap){
    var est=ep.catSize?(Math.round(ep.catSize/104857.6)/10):4.2;
    var cs=el('caps'); if(cs) cs.style.display='none';
    wrap.innerHTML='<div class="dlpanel">'+
      '<div class="dlt">'+i('download','16px')+' الحلقة '+ar(ep.num)+' محتاجة تتنزّل مرة واحدة</div>'+
      '<div class="dls">حوالي '+ar(Math.round(est*10)/10)+' ميجا · بعد كده تشتغل بدون نت</div>'+
      '<div class="dlbar"><i id="dlfill" style="width:0%"></i></div>'+
      '<div class="dlp" id="dlpct"></div>'+
      '<button class="btn gold" id="dlbtn">تنزيل الحلقة</button>'+
      '<button class="btn" id="dlcancel" style="display:none;background:rgba(255,255,255,.16);color:#fff;padding:4px 14px;font-size:11.5px;margin-top:2px">إلغاء</button>'+
      '<div class="dlerr" id="dlerr"></div></div>';
    var btn=el('dlbtn'), fill=el('dlfill'), pct=el('dlpct'), err=el('dlerr');
    btn.addEventListener('click',function(){
      btn.disabled=true; btn.textContent='جاري التنزيل…'; err.textContent='';
      var cx=el('dlcancel'); if(cx){ cx.style.display=''; cx.onclick=function(){ nativeCancel(ep); err.textContent='اتلغى التنزيل'; }; }
      download(ep,function(p){
        fill.style.width=Math.round(p*100)+'%';
        pct.textContent=ar(Math.round(p*100))+'٪';
      }).then(function(blob){
        var src = (blob && blob.native) ? nativeLocal(ep) : URL.createObjectURL(blob);
        if(!blob || !blob.native) OBJURL[ep.id]=src;
        var v=el('pl');
        if(v){ v.src=src; v.load(); }
        wrap.innerHTML='<video id="pl" poster="'+ep.poster+'" playsinline preload="metadata" src="'+src+'"></video><span class="hd">HD</span>';
        var cs2=el('caps'); if(cs2) cs2.style.display='none';
        wirePlayer(ep);
        sfx('ok'); toast('الحلقة اتحمّلت وبتشتغل بدون نت ✓');
        AUTOPLAY[ep.id]=true;
        render();
      }).catch(function(e){
        btn.disabled=false; btn.textContent='حاول تاني';
        var cx2=el('dlcancel'); if(cx2) cx2.style.display='none';
        err.textContent = (!navigator.onLine || String(e&&e.message)==='offline')
          ? 'مفيش إنترنت دلوقتي. وصّل النت وحاول تاني، وباقي التطبيق شغال عادي.'
          : 'التنزيل ماقدرش يكمل. جرّب تاني بعد شوية، وباقي التطبيق شغال عادي.';
      });
    });
  }


  function dlClearAll(){
    if(hasNative()){ try{ NativeDl.deleteAll(); }catch(e){} LOCAL={}; OBJURL={}; toast('اتمسحت كل التنزيلات'); render(); return; }
    idbKeys().then(function(ks){
      return Promise.all(ks.map(function(k){ return idbDel(k); }));
    }).then(function(){
      LOCAL={}; OBJURL={};
      toast('اتمسحت كل التنزيلات'); render();
    }).catch(function(){ toast('ماقدرتش أمسح، جرّب تاني'); });
  }

  function showDownloads(){
    var ids=Object.keys(LOCAL);
    var t=el('toast');
    if(!ids.length){ toast('مفيش حلقات منزّلة'); return; }
    toast('منزّل عندك '+ar(ids.length)+' حلقة');
  }

  function wirePlayer(ep){
    var v=el('pl'); if(!v) return;
    var seek=el('seek'),tcur=el('tcur'),tdur=el('tdur'),pp=el('ppBtn');
    function fmt(t){t=Math.max(0,Math.floor(t||0));return ar(Math.floor(t/60))+':'+ar(('0'+(t%60)).slice(-2));}
    v.addEventListener('loadedmetadata',function(){tdur.textContent=fmt(v.duration);});
    var capEl=el('capTxt'), caps=(!playingCat(ep)&&window.CAPS&&window.CAPS[ep.id])||null, capIdx=-1;
    function showCap(t){
      if(!caps||!capEl) return;
      var i=0;
      for(var k=0;k<caps.length;k++){ if(t>=caps[k][0]&&t<caps[k][1]){i=k;break;} if(t>=caps[k][1]) i=k; }
      if(i!==capIdx){capIdx=i;capEl.textContent=caps[i][2];}
    }
    if(caps&&capEl) showCap(0);
    v.addEventListener('timeupdate',function(){ if(v.duration){seek.value=Math.round(v.currentTime/v.duration*1000);
      tcur.textContent=fmt(v.currentTime); showCap(v.currentTime); S.progress[ep.id]=Math.min(1,v.currentTime/v.duration); save();} });
    v.addEventListener('play',function(){pp.innerHTML='<span class="b">'+i('pause','24px')+'</span>';});
    v.addEventListener('pause',function(){pp.innerHTML='<span class="b">'+i('play','24px')+'</span>';});
    v.addEventListener('ended',function(){ if(!S.doneEp[ep.id]){S.doneEp[ep.id]=true;S.stars+=2;save();sfx('win');toast('خلصت الحلقة! +٢ نجوم');} });
    pp.addEventListener('click',function(){ v.paused?v.play():v.pause(); });
    seek.addEventListener('input',function(){ if(v.duration) v.currentTime=seek.value/1000*v.duration; });
    document.querySelectorAll('[data-seek]').forEach(function(b){
      b.addEventListener('click',function(){v.currentTime=Math.max(0,Math.min(v.duration||0,v.currentTime+parseInt(b.getAttribute('data-seek'),10)));});
    });
    var mb=el('muteBtn'); if(mb) mb.addEventListener('click',function(){v.muted=!v.muted;toast(v.muted?'الصوت مقفول':'الصوت شغال');});
    var fb=document.querySelector('[data-full]');
    if(fb) fb.addEventListener('click',function(){ if(v.requestFullscreen) v.requestFullscreen(); else if(v.webkitEnterFullscreen) v.webkitEnterFullscreen(); });
  }

  function vFavs(root){
    var favs=EPISODES.filter(function(e){return S.fav.indexOf(e.id)>=0;});
    var lvl=Math.min(4,Math.floor(S.stars/10)+1), inLvl=S.stars%10, need=10-inLvl;
    var board=[{n:S.name||'أحمد',p:S.stars*10},{n:'فاطمة',p:100},{n:'يوسف',p:85}].sort(function(a,b){return b.p-a.p;});
    root.innerHTML='<div class="favhead"><div class="ttl">المفضلة <span>ولوحة الشرف</span></div>'+
      '<div class="chip">'+i('star','12px')+' '+ar(S.stars)+' نجمة</div></div>'+
      '<div class="profile"><div class="ava">'+i('trophy','26px')+'</div><div class="big">'+esc(S.name||'أحمد')+' يجمع النجوم!</div>'+
      '<div class="sub">اجمع النجوم واكسب شهادة تفوق</div>'+
      '<div class="starbar"><span class="s">'+stars(Math.min(5,Math.floor(S.stars/4)))+'</span><span>'+ar(S.stars)+' / ٢٠ نجمة</span></div></div>'+
      '<div class="level"><div class="ring">مستوى<br>'+ar(lvl)+'</div>'+
      '<div class="info"><div class="lbl">بطل السيرة</div>'+
      '<div class="bar" style="margin:6px 0 4px"><i style="width:'+(inLvl*10)+'%"></i></div>'+
      '<div class="muted" style="font-size:11px">تبقّى '+ar(need)+' نجوم للمستوى اللي بعده</div></div>'+
      '<span style="color:var(--gold)">'+i('trophy','26px')+'</span></div>'+
      '<div class="sec"><div class="t"><span class="ic">'+i('heart','15px')+'</span>الحلقات المفضلة</div>'+
      '<button class="all" data-go="episodes">شوف الكل</button></div>'+
      (favs.length?favs.map(function(e){
        return '<div class="favrow" data-open="'+e.id+'"><button data-fav="'+e.id+'" style="width:34px;height:34px;border-radius:50%;background:#FBE3E2;display:grid;place-items:center;color:#D8392F">'+i('heart','15px')+'</button>'+
        '<div class="t"><div class="n">'+esc(e.title)+'</div><div class="m">'+ar(e.minutes)+' دقيقة · الحلقة '+ar(e.num)+'</div></div>'+
        '<img src="'+e.poster+'" alt=""></div>';
      }).join(''):'<div class="empty"><span class="ico">'+i('heartO','34px')+'</span>لسه مفيش حلقات في المفضلة</div>')+
      '<div class="sec"><div class="t"><span class="ic">'+i('trophy','15px')+'</span>لوحة الشرف</div></div>'+
      '<div class="podium">'+
      '<div class="pod"><div class="p"><div class="nm">'+esc(board[1]?board[1].n:'-')+'</div><div class="pt">'+ar(board[1]?board[1].p:0)+' نقطة</div></div><div class="rk">٢</div></div>'+
      '<div class="pod first"><div class="p"><div class="nm">'+esc(board[0].n)+'</div><div class="pt">'+ar(board[0].p)+' نقطة</div></div><div class="rk">١</div></div>'+
      '<div class="pod"><div class="p"><div class="nm">'+esc(board[2]?board[2].n:'-')+'</div><div class="pt">'+ar(board[2]?board[2].p:0)+' نقطة</div></div><div class="rk">٣</div></div>'+
      '</div><div style="height:10px"></div>';
  }

  function vGames(root){
    var list=[
      {id:'order',ico:i('star','26px'),nm:'ترتيب الأحداث',ds:'رتّب الحكاية'},
      {id:'match',ico:i('mosque','26px'),nm:'توصيل الصورة',ds:'وصّل الصورة بالاسم'},
      {id:'color',ico:i('book','26px'),nm:'تلوين الكعبة',ds:'لوّن براحتك'},
      {id:'memory',ico:i('help','26px'),nm:'لعبة الذاكرة',ds:'لاقي الأزواج'},
      {soon:1,ico:i('star','26px'),nm:'لعبة البازل',ds:'قريبًا'},
      {soon:1,ico:i('book','26px'),nm:'لعبة الكلمات',ds:'قريبًا'},
      {soon:1,ico:i('star','26px'),nm:'البحث عن النجمة',ds:'قريبًا'},
      {soon:1,ico:i('mosque','26px'),nm:'الجمل في الصحراء',ds:'قريبًا'}
    ];
    root.innerHTML=pageHead('الألعاب', i('star','12px')+' '+ar(S.stars)+' / ٤٠')+
      '<div class="scoreline"><div class="h"><span>نجومي</span><span>'+ar(S.stars)+' / ٤٠</span></div>'+
      '<div class="bar"><i style="width:'+Math.min(100,S.stars/40*100)+'%"></i></div></div>'+
      '<div class="grid2 ggrid">'+list.map(function(g,k){
        var tint=['g1','g2','g3','g4','g5','g6','g7','g8'][k%8];
        return '<button class="gcard '+tint+' '+(g.soon?'soon':'')+'" '+(g.soon?'data-soon="'+g.nm+'"':'data-game="'+g.id+'"')+'>'+
        '<div class="ico">'+g.ico+'</div><div class="nm">'+g.nm+'</div><div class="ds">'+g.ds+'</div>'+
        '<span class="gp">'+i(g.soon?'lock':'play','12px')+'</span>'+
        (S.gamesDone[g.id]?'<div class="gstars">★★★</div>':'')+'</button>';
      }).join('')+'</div><div style="height:8px"></div>';
  }

  function awardGame(id){ if(!S.gamesDone[id]){S.gamesDone[id]=true;S.stars+=3;save();sfx('win');toast('برافو! +٣ نجوم');} else toast('لعبتها قبل كده'); }
  function shuffle(a){var b=a.slice();for(var i=b.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=b[i];b[i]=b[j];b[j]=t;}return b;}

  function vGame(root,id){
    if(id==='order') return gOrder(root);
    if(id==='match') return gMatch(root);
    if(id==='color') return gColor(root);
    if(id==='memory') return gMemory(root);
    root.innerHTML='<div class="empty">اللعبة غير موجودة</div>';
  }
  function gHead(t,extra){return '<div class="page"><button class="back" data-back>'+i('chevR','17px')+'</button><h2>'+t+'</h2>'+(extra||'')+'</div>';}

  function gOrder(root){
    var items=shuffle(GAME_ORDER.map(function(t,i){return {t:t,i:i};})), next=0;
    root.innerHTML=gHead('ترتيب الأحداث','<span class="pill" id="oh">١ من '+ar(GAME_ORDER.length)+'</span>')+
      '<p class="muted center" style="margin:0 16px 10px;font-size:12px">اضغط الجُملة بالترتيب الصح</p>'+
      '<div style="padding:0 12px;display:grid;gap:8px">'+items.map(function(it,k){
        return '<button class="opt" data-i="'+it.i+'"><span class="l">؟</span><span>'+esc(it.t)+'</span></button>';
      }).join('')+'</div><div style="height:8px"></div>';
    root.querySelectorAll('[data-i]').forEach(function(b){
      b.addEventListener('click',function(){
        var k=parseInt(b.getAttribute('data-i'),10);
        if(b.classList.contains('ok')) return;
        if(k===next){next++;b.classList.add('ok');b.querySelector('.l').textContent=ar(next);
          el('oh').textContent=ar(Math.min(next+1,GAME_ORDER.length))+' من '+ar(GAME_ORDER.length);sfx('ok');
          if(next===GAME_ORDER.length){awardGame('order');setTimeout(function(){go('games');},800);} }
        else {b.classList.add('bad');sfx('no');setTimeout(function(){b.classList.remove('bad');},350);}
      });
    });
  }

  function gMatch(root){
    var pics=shuffle(GAME_MATCH), names=shuffle(GAME_MATCH), sel=null, ok=0;
    root.innerHTML=gHead('توصيل الصورة','<span class="pill" id="mh">٠ من ٤</span>')+
      '<div class="grid2" style="margin-bottom:12px">'+pics.map(function(p){
        return '<button class="gcard" data-pic="'+p.id+'"><div class="ico">'+p.ico+'</div></button>';
      }).join('')+'</div><div class="grid2">'+names.map(function(p){
        return '<button class="gcard" data-nm="'+p.id+'"><div class="nm">'+esc(p.name)+'</div></button>';
      }).join('')+'</div><div style="height:8px"></div>';
    root.querySelectorAll('[data-pic]').forEach(function(b){
      b.addEventListener('click',function(){ if(b.classList.contains('ok')) return;
        root.querySelectorAll('[data-pic]').forEach(function(x){x.style.borderColor='var(--line)';});
        b.style.borderColor='var(--gold)'; sel=b.getAttribute('data-pic'); });
    });
    root.querySelectorAll('[data-nm]').forEach(function(b){
      b.addEventListener('click',function(){
        if(!sel){toast('اختار صورة الأول');return;}
        if(b.getAttribute('data-nm')===sel){ b.classList.add('ok'); var pic=root.querySelector('[data-pic="'+sel+'"]'); if(pic) pic.classList.add('ok');
          sel=null;ok++;el('mh').textContent=ar(ok)+' من ٤';sfx('ok');
          if(ok===4){awardGame('match');setTimeout(function(){go('games');},800);} }
        else {b.classList.add('bad');sfx('no');setTimeout(function(){b.classList.remove('bad');},350);}
      });
    });
  }

  function gColor(root){
    var colors=['#17603C','#D9A93C','#FFFFFF','#7BC6A4','#8FB8DE','#E39B5A','#C9506B','#5B4636'];
    root.innerHTML=gHead('تلوين الكعبة والمسجد')+
      '<svg viewBox="0 0 400 300" style="width:calc(100% - 24px);margin:0 12px;border-radius:18px;background:#fff">'+
      '<rect data-r="1" x="0" y="0" width="400" height="230" fill="#EAF3F8"/><circle data-r="1" cx="330" cy="52" r="26" fill="#FFE9A8"/>'+
      '<rect data-r="1" x="0" y="230" width="400" height="70" fill="#E8D9B5"/>'+
      '<rect data-r="1" x="60" y="130" width="120" height="110" fill="#2A2A2A"/><rect data-r="1" x="60" y="160" width="120" height="14" fill="#C9A227"/>'+
      '<rect data-r="1" x="105" y="200" width="30" height="40" fill="#C9A227"/>'+
      '<path data-r="1" d="M215 190 Q265 120 315 190 Z" fill="#2E7D5B"/><rect data-r="1" x="205" y="188" width="120" height="52" fill="#F3E9D2"/>'+
      '<rect data-r="1" x="196" y="150" width="14" height="90" fill="#F3E9D2"/><path data-r="1" d="M196 150 Q203 132 210 150 Z" fill="#2E7D5B"/>'+
      '<rect data-r="1" x="320" y="150" width="14" height="90" fill="#F3E9D2"/><path data-r="1" d="M320 150 Q327 132 334 150 Z" fill="#2E7D5B"/>'+
      '<rect data-r="1" x="352" y="196" width="10" height="44" fill="#8C6B4A"/>'+
      '<path data-r="1" d="M357 196 q-26 -18 -34 -4 q18 -2 34 8 z" fill="#2E7D5B"/><path data-r="1" d="M357 196 q26 -18 34 -4 q-18 -2 -34 8 z" fill="#2E7D5B"/>'+
      '</svg><div style="display:flex;gap:9px;flex-wrap:wrap;justify-content:center;margin:12px">'+
      colors.map(function(c){return '<button data-c="'+c+'" style="width:36px;height:36px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.2);background:'+c+'"></button>';}).join('')+
      '</div><button class="btn gold" id="cdone">خلصت التلوين</button><div style="height:8px"></div>';
    var cur=colors[0];
    root.querySelectorAll('[data-c]').forEach(function(b){b.addEventListener('click',function(){cur=b.getAttribute('data-c');});});
    root.querySelectorAll('[data-r]').forEach(function(p){p.addEventListener('click',function(){p.setAttribute('fill',cur);});});
    el('cdone').addEventListener('click',function(){awardGame('color');});
  }

  function gMemory(root){
    var cards=shuffle(GAME_MEMORY.concat(GAME_MEMORY)), open=[], found=0, busy=false;
    root.innerHTML=gHead('لعبة الذاكرة','<span class="pill" id="mh">٠ من ٦</span>')+
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:0 12px">'+
      cards.map(function(s){return '<button class="mem" data-s="'+s+'" style="aspect-ratio:1;border-radius:16px;background:linear-gradient(160deg,var(--mid),var(--deep));display:grid;place-items:center;font-size:30px;color:transparent;box-shadow:var(--shadow-s)">'+s+'</button>';}).join('')+
      '</div><div style="height:8px"></div>';
    root.querySelectorAll('.mem').forEach(function(b){
      b.addEventListener('click',function(){
        if(busy||b.dataset.open||b.dataset.match) return;
        b.dataset.open='1'; b.style.background='var(--paper)'; b.style.color='var(--ink)'; open.push(b);
        if(open.length===2){ busy=true; var a=open[0],c=open[1];
          if(a.dataset.s===c.dataset.s){ a.dataset.match=c.dataset.match='1'; a.style.background=c.style.background='#F3E3B4';
            open=[];busy=false;found++;el('mh').textContent=ar(found)+' من ٦';sfx('ok');
            if(found===6){awardGame('memory');setTimeout(function(){go('games');},800);} }
          else { setTimeout(function(){[a,c].forEach(function(x){delete x.dataset.open;x.style.background='linear-gradient(160deg,var(--mid),var(--deep))';x.style.color='transparent';});open=[];busy=false;},650); }
        }
      });
    });
  }

  var Q=null;
  function vQuiz(root){
    var eps=EPISODES.filter(function(e){return e.quiz;});
    root.innerHTML=pageHead('الأسئلة والمسابقات', i('star','12px')+' '+ar(S.stars)+' نجمة')+
      '<div class="grid2">'+eps.map(function(e){
        var best=S.quizBest[e.id]||0;
        return '<div class="ep" data-quiz="'+e.id+'"><div class="ph"><img src="'+e.poster+'"><span class="num">الحلقة '+ar(e.num)+'</span>'+
        '<span class="pp">'+i('play','15px')+'</span><span class="dur">'+(best?'أفضل '+ar(best)+' من ٥':'٥ أسئلة')+'</span></div>'+
        '<div class="nm">'+esc(e.title)+'</div><div class="ds" style="color:var(--gold)">'+(best?stars(best):'لسه ما بدأتش')+'</div></div>';
      }).join('')+'</div><div style="height:8px"></div>';
  }

  function vQuizRun(root){
    var ep=findEp(param);
    if(!ep||!ep.quiz){root.innerHTML='<div class="empty">مفيش أسئلة للحلقة دي</div>';return;}
    if(!Q) Q={i:0,right:0,ans:false,picks:[]};
    var q=ep.quiz[Q.i], L=['أ','ب','ج','د'];
    var pct=Math.round(Q.i/ep.quiz.length*100);
    root.innerHTML='<div class="quizwrap"><div class="page"><button class="back" data-back>'+i('chevR','17px')+'</button><h2>سيرة الرسول — الأسئلة</h2></div>'+
      '<div class="qhead"><div class="r"><span>'+i('star','12px')+' '+ar(S.stars)+' نجمة</span><span>السؤال '+ar(Q.i+1)+' من '+ar(ep.quiz.length)+'</span></div>'+
      '<div class="qbar"><i style="width:'+pct+'%"></i></div></div>'+
      '<div class="card qcard"><div class="qtext">'+esc(q.q)+'</div>'+
      '<div class="opts">'+q.o.map(function(o,k){return '<button class="opt o'+k+'" data-o="'+k+'"><span class="l">'+L[k]+'</span><span>'+esc(o)+'</span></button>';}).join('')+'</div>'+
      '<div id="qa"></div></div></div>';
    root.querySelectorAll('[data-o]').forEach(function(b){
      b.addEventListener('click',function(){
        if(Q.ans) return; Q.ans=true;
        var k=parseInt(b.getAttribute('data-o'),10), right=k===q.a;
        root.querySelectorAll('[data-o]')[q.a].classList.add('ok');
        if(!right) b.classList.add('bad');
        Q.picks[Q.i]=right;
        if(right){Q.right++;S.stars++;sfx('ok');} else sfx('no');
        save();
        el('qa').innerHTML='<button class="btn gold" id="qn" style="width:100%;margin:8px 0 0">'+(Q.i+1<ep.quiz.length?'التالي':'شوف نتيجتك')+'</button>';
        el('qn').addEventListener('click',function(){ Q.ans=false;
          if(Q.i+1<ep.quiz.length){Q.i++;render();} else finishQuiz(ep); });
      });
    });
  }

  function finishQuiz(ep){
    var right=Q.right, best=S.quizBest[ep.id]||0;
    if(right>best) S.quizBest[ep.id]=right;
    save();
    el('view-quizrun').innerHTML='<div class="quizwrap"><div class="card center" style="margin-top:20px">'+
      '<div style="font-size:44px">'+(right===5?'🏆':right>=3?'🌟':'💪')+'</div>'+
      '<div class="qtext" style="margin:6px 0">'+(right===5?'ممتاز! كل الإجابات صح':right>=3?'شغل حلو!':'محاولة كويسة')+'</div>'+
      '<div style="color:var(--gold);font-size:28px">'+stars(right)+'</div>'+
      '<p>جبت <b>'+ar(right)+'</b> من '+ar(ep.quiz.length)+' · مجموع نجومك '+ar(S.stars)+'</p>'+
      '<button class="btn gold" data-quiz="'+ep.id+'" style="width:100%;margin:10px 0 0">جرّب تاني</button>'+
      '<button class="btn" data-go="quiz" style="width:100%;margin:8px 0 0">رجوع للأسئلة</button></div></div>';
    Q=null;
  }

  function vSettings(root){
    if(S.kidLock && !settingsUnlocked){
      needPin(function(){ settingsUnlocked=true; render(); });
    }
    var lims=[0,15,30,45,60];
    root.innerHTML=pageHead('الإعدادات','')+
      '<div class="card" style="background:linear-gradient(150deg,var(--deep),var(--green));color:#fff;border:0">'+
      '<div style="display:flex;align-items:center;gap:10px"><div style="flex:1"><div style="font-size:17px;font-weight:800">مساحة آمنة لطفلك</div>'+
      '<div style="font-size:11px;opacity:.85">إعدادات بسيطة تساعدك على متابعة وقت استخدام طفلك للمحتوى</div></div>'+
      '<span>'+i('lock','26px')+'</span></div></div>'+
      '<div class="card"><h3>'+i('clock','16px')+' وقت المشاهدة</h3><p class="muted" style="font-size:12px">حدد المدة اليومية المسموح بها</p>'+
      '<div class="seg" style="justify-content:center;margin:8px 0">'+lims.map(function(m){
        return '<button data-lim="'+m+'" class="'+(S.limit===m?'on':'')+'">'+(m===0?'بدون حد':ar(m)+' دقيقة')+'</button>';
      }).join('')+'</div>'+
      '<div class="bar" style="height:7px"><i style="width:'+(S.limit?Math.min(100,(S.usedSec/60)/S.limit*100):0)+'%"></i></div>'+
      '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:4px"><span>'+ar(Math.floor((S.usedSec||0)/60))+' دقيقة مستخدمة</span><span>'+(S.limit?ar(S.limit):'∞')+'</span></div>'+
      '<div class="tag" style="margin-top:8px">سيتوقف التطبيق تلقائيًا بعد انتهاء الوقت</div></div>'+
      '<div class="card">'+
      '<div class="srow"><div><div class="lb">قفل الأطفال</div><div class="hint">يحمي الإعدادات بكلمة سر</div></div><button class="tgl '+(S.kidLock?'on':'')+'" data-lock><i></i></button></div>'+
      '<div class="srow"><div><div class="lb">التشغيل بدون نت</div><div class="hint">الحلقات محمّلة وبتتفرّج من النت مباشرة</div></div><button class="tgl '+(S.offline?'on':'')+'" data-off><i></i></button></div>'+
      '<div class="srow"><div><div class="lb">الوضع الليلي</div><div class="hint">ألوان هادئة مريحة للعين</div></div><button class="tgl '+(S.theme==='night'?'on':'')+'" data-night><i></i></button></div></div>'+
      '<div class="card"><h3>'+i('help','16px')+' اختيار العمر</h3><p class="muted" style="font-size:12px">لتناسب القصص والمحتوى مرحلة طفلك</p>'+
      '<div class="ages">'+[['4-6','قصص قصيرة ورسوم كبيرة'],['7-9','قصص تفاعلية وأسئلة'],['10-12','سيرة بتفاصيل وأنشطة']].map(function(a){
        var yl={'4-6':'من ٤ إلى ٦ سنوات','7-9':'من ٧ إلى ٩ سنوات','10-12':'من ١٠ إلى ١٢ سنة'}[a[0]];
        return '<button class="age '+(S.age===a[0]?'on':'')+'" data-age="'+a[0]+'"><div class="y">'+yl+'</div><div class="d">'+a[1]+'</div></button>';
      }).join('')+'</div></div>'+
      '<div class="card"><h3>'+i('download','16px')+' الحلقات المنزّلة</h3>'+
      '<p class="muted" style="font-size:12px" id="dlInfo">بتحميل الحلقات مرة واحدة تشتغل بدون نت</p>'+
      '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn gold" id="dlManage" style="flex:1">عرض الحلقات المنزّلة</button>'+
      '<button class="btn" id="dlClear" style="flex:1;background:#FBEDEC;color:#B4342B">مسح كل التنزيلات</button></div></div>'+
      '<button class="btn" data-save style="margin-bottom:14px">حفظ الإعدادات</button>';
  }

  function needPin(then){
    if(!S.kidLock){then();return;}
    var lock=el('lock');
    lock.innerHTML='<div><div class="big">'+i('lock','20px')+' قفل الأطفال</div><p style="font-size:13px">اكتب الرقم السري عشان تعدّل الإعدادات</p>'+
      '<input id="pinIn" inputmode="numeric" type="tel" maxlength="6"><div id="pinMsg" style="height:18px;font-size:12px;color:#F2A6A2"></div>'+
      '<button class="btn gold" id="pinOk" style="margin-top:4px">تأكيد</button></div>';
    lock.classList.add('show');
    el('pinOk').addEventListener('click',function(){
      if(el('pinIn').value===S.pin){lock.classList.remove('show');then();}
      else el('pinMsg').textContent='الرقم غلط، جرّب تاني';
    });
  }

  document.addEventListener('click',function(ev){
    var t=ev.target.closest('[data-tab],[data-go],[data-open],[data-fav],[data-quiz],[data-game],[data-back],[data-night],[data-soon],[data-ask],[data-lim],[data-lock],[data-off],[data-age],[data-save],[data-share],#dlClear,#dlManage');
    if(!t) return;
    if(t.hasAttribute('data-back')){window.appBack();return;}
    if(t.hasAttribute('data-share')){toast('المشاركة جاية قريبًا');return;}
    if(t.hasAttribute('data-soon')){toast(t.getAttribute('data-soon')+' جاية قريبًا إن شاء الله');return;}
    if(t.hasAttribute('data-tab')){stack=[];go(t.getAttribute('data-tab'),null,false);return;}
    if(t.hasAttribute('data-fav')){ev.stopPropagation();var id=t.getAttribute('data-fav'),k=S.fav.indexOf(id);
      if(k>=0){S.fav.splice(k,1);toast('شيلناها من المفضلة');}else{S.fav.push(id);toast('اتحفظت في المفضلة ♥');}
      save();render();return;}
    if(t.hasAttribute('data-ask')){var aid=t.getAttribute('data-ask');
      if(!S.asked[aid]){S.asked[aid]=true;S.stars+=1;save();sfx('win');toast('برافو! +١ نجمة');render();}return;}
    if(t.hasAttribute('data-open')){var eid=t.getAttribute('data-open'),ep=findEp(eid);
      if(ep&&!unlocked(ep)){toast('افتحها لما تجمع '+ar(ep.need)+' نجوم');return;}
      go('episode',eid);return;}
    if(t.hasAttribute('data-quiz')){Q=null;go('quizrun',t.getAttribute('data-quiz'));return;}
    if(t.hasAttribute('data-game')){go('game',t.getAttribute('data-game'));return;}
    if(t.hasAttribute('data-go')){go(t.getAttribute('data-go'),null);return;}
    if(t.hasAttribute('data-lim')){needPin(function(){S.limit=parseInt(t.getAttribute('data-lim'),10);save();render();toast(S.limit?'الوقت: '+ar(S.limit)+' دقيقة':'بدون حد');});return;}
    if(t.hasAttribute('data-lock')){var tog=function(){S.kidLock=!S.kidLock;save();render();toast(S.kidLock?'قفل الأطفال شغال':'قفل الأطفال مقفول');}; if(settingsUnlocked) tog(); else needPin(tog); return;}
    if(t.hasAttribute('data-off')){S.offline=!S.offline;save();render();toast(S.offline?'التشغيل بدون نت شغال':'مقفول');return;}
    if(t.hasAttribute('data-night')){S.theme=S.theme==='night'?'day':'night';document.body.classList.toggle('night',S.theme==='night');save();render();return;}
    if(t.hasAttribute('data-age')){S.age=t.getAttribute('data-age');save();render();return;}
    if(t.id==='dlClear'){ dlClearAll(); return; }
    if(t.id==='dlManage'){ showDownloads(); return; }
    if(t.hasAttribute('data-save')){save();toast('تم حفظ الإعدادات');return;}
  });

  function showLock(){
    if(el('lock').classList.contains('show')) return;
    var a=6+Math.floor(Math.random()*4), b=7+Math.floor(Math.random()*4), ans=a*b;
    var lock=el('lock');
    lock.innerHTML='<div><div class="big">'+i('clock','20px')+' خلص وقت المشاهدة</div>'+
      '<p style="font-size:13px">الوقت اللي حدده بابا وماما خلص.<br>لو عايز تكمل، خلي حد كبير يحل السؤال.</p>'+
      '<div style="font-size:21px;font-weight:800;margin-top:8px">'+ar(a)+' × '+ar(b)+' = ؟</div>'+
      '<input id="lkIn" inputmode="numeric" type="tel"><div id="lkMsg" style="height:18px;font-size:12px;color:#F2A6A2"></div>'+
      '<button class="btn gold" id="lkOk" style="margin-top:4px">افتح ٥ دقايق كمان</button></div>';
    lock.classList.add('show');
    el('lkOk').addEventListener('click',function(){
      if(parseInt(el('lkIn').value,10)===ans){S.usedSec=Math.max(0,S.limit*60-300);save();lock.classList.remove('show');toast('اتفتح ٥ دقايق');}
      else el('lkMsg').textContent='الإجابة غلط، جرّب تاني';
    });
  }
  setInterval(function(){
    if(document.hidden) return;
    S.usedSec=(S.usedSec||0)+5;
    if(S.limit>0 && S.usedSec>=S.limit*60){save();showLock();}
  },5000);

  window.appOnPause=function(){save();};
  window.appOnResume=function(){load();};
  load();
  localLoad().catch(function(){});
  if(S.limit>0 && (S.usedSec||0)>=S.limit*60) showLock();
  var h=location.hash||'';
  if(h.indexOf('shot')>=0) document.body.classList.add('noanim');
  if(h.indexOf('night')>=0){S.theme='night';document.body.classList.add('night');}
  var m=h.match(/v=([a-z]+)(?:&id=([a-z0-9]+))?/);
  if(m){view=m[1];param=m[2]||null;}
  render();
  // التطبيق بيسأل عن نسخة المحتوى لوحده كل ما يفتح
  setTimeout(function(){ fetchCatalog().then(function(n){ if(n){ toast('تم التحديث ✓ · '+ar(n)+' حلقة جديدة'); render(); } }).catch(function(){}); }, 600);
  setTimeout(checkAppUpdate, 900);
})();
