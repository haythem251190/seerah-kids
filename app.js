/* سيرة الرسول ﷺ للأطفال — منطق التطبيق (نسخة الموكابات الجديدة) */
(function () {
  'use strict';
  var KEY = 'seerahkids.v1';
  var S = {
    theme:'day', fav:[], stars:0, quizBest:{}, gamesDone:{}, progress:{}, doneEp:{}, asked:{},
    name:'', limit:30, usedDate:'', usedSec:0, kidLock:false, pin:'1234', age:'7-9', offline:true, speed:0.9
  };
  var view='home', param=null;
  var TAB={home:'home',episodes:'episodes',episode:'episodes',games:'games',game:'games',
    quiz:'quiz',quizrun:'quiz',favorites:'favorites',saved:'episodes',settings:'settings'};

  function load(){ try{var raw=localStorage.getItem(KEY); if(raw){var o=JSON.parse(raw); for(var k in S) if(o[k]!==undefined) S[k]=o[k];}}catch(e){}
    var t=new Date().toISOString().slice(0,10); if(S.usedDate!==t){S.usedDate=t;S.usedSec=0;}
    document.body.classList.toggle('night', S.theme==='night');
    if(S.openCount===undefined) S.openCount=OPEN_COUNT;
    adminLoad(); statsLoad(); bumpOpens(); deviceId(); applyAdmin(); fixBundledPaths(); loadCat();
    setTimeout(navIcons,50); setTimeout(initAdminTriggers,50);
    setTimeout(function(){ try{ autoUpdate(); }catch(e){} }, 2500); }
  function save(){ try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){} }
  function el(id){return document.getElementById(id);}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  function ar(n){return String(n).replace(/[0-9]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'[+c];});}
  function stars(n){var s='';for(var i=0;i<n;i++)s+='★';return s;}
  function findEp(id){for(var i=0;i<EPISODES.length;i++) if(EPISODES[i].id===id) return EPISODES[i]; return null;}
  function unlocked(ep){return S.stars>=(ep.need||0);}
  var CAT={version:0,eps:{}};
  var ASSET_BASE='';
  function fixBundledPaths(){
    try{ if(window.NativeDl && NativeDl.assetBase) ASSET_BASE=NativeDl.assetBase()||''; }catch(e){ ASSET_BASE=''; }
    if(!ASSET_BASE) return;
    EPISODES.forEach(function(e){ if(e.video && e.video.indexOf('media/')===0) e.video=ASSET_BASE+e.video; });
  }

  function loadCat(){ try{var c=JSON.parse(localStorage.getItem('seerahkids.cat')||'null'); if(c&&c.eps){CAT=c;applyCat();}}catch(e){} }
  function applyCat(){ Object.keys(CAT.eps||{}).forEach(function(id){ var ep=findEp(id), c=CAT.eps[id]; if(!ep||!c) return;
      ep.remoteUrl=c.url||''; ep.catLang=c.lang||''; ep.catDur=c.duration_sec||0; ep.catSize=c.size_bytes||0; ep.catSha=c.sha256||'';
      ep.captionsUrl=c.captions||'';
      if(ep.catSha){ var had=''; try{ had=localStorage.getItem('seerahkids.sha.'+id)||''; }catch(e){}
        if(had && had!==ep.catSha){ LOCAL[id]=false; ep.stale=true; } }
      if(c.title) ep.title=c.title; if(c.companion&&!ep.khuluq) ep.khuluq=c.companion;
      if(c.url) ep.available=true; }); }
  function fetchCatalog(){
    if(typeof fetch!=='function') return Promise.reject(new Error('no fetch'));
    return fetch(catUrl(),{cache:'no-store'}).then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); })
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
        // تحديثات المحتوى (الواجهة/الحلقات/الألعاب) بتيجي صامتة من الـbundle.
        // مودال الـAPK بيظهر بس لو النسخة أقدم من الحد الأدنى المسموح (تحديث إجباري).
        if(latest>cur && cur<min) showUpdate(v, true);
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
    adminOpenLegacy(); return;
  }
  function adminOpenLegacy(){
    if(ADMIN_OK){ adminPanel(); return; }
    var w=document.createElement('div'); w.className='admwrap';
    w.innerHTML='<div class="admbox"><h3>لوحة الأدمن</h3>'+
      '<p>اكتب باسورد المشرف عشان تفتح اللوحة</p>'+
      '<input id="admPass" class="adminp" type="tel" inputmode="numeric" maxlength="8" placeholder="••••">'+
      '<div id="admMsg" class="admerr"></div>'+
      '<button class="btn gold" id="admGo" style="width:100%;margin-top:6px">دخول</button>'+
      '<button class="btn ghost" id="admCancel" style="width:100%;margin-top:6px">إلغاء</button></div>';
    document.body.appendChild(w);
    var inp=w.querySelector('#admPass'), msg=w.querySelector('#admMsg');
    function close(){ if(w.parentNode) w.parentNode.removeChild(w); }
    function go(){
      if((inp.value||'').trim()===String(ADMIN.pass||'7777')){ ADMIN_OK=true; close(); adminPanel(); }
      else { msg.textContent='الباسورد غلط، جرّب تاني'; inp.value=''; try{inp.focus();}catch(e){} }
    }
    w.querySelector('#admGo').onclick=go;
    w.querySelector('#admCancel').onclick=close;
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter') go(); });
    setTimeout(function(){ try{inp.focus();}catch(e){} },150);
  }
  // ============ إعدادات الأدمن والإحصائيات ============
  var AKEY='seerahkids.admin.v1', SKEY='seerahkids.stats.v1';
  var ADMIN={disabled:[],order:[],added:[],board:[],pass:'7777',upd:{url:'',auto:true}};
  var STATS={};
  function adminLoad(){ try{ var o=JSON.parse(localStorage.getItem(AKEY)||'null');
      if(o){ if(o.disabled) ADMIN.disabled=o.disabled; if(o.order) ADMIN.order=o.order; if(o.board) ADMIN.board=o.board; if(o.pass) ADMIN.pass=o.pass;
             if(o.added) ADMIN.added=o.added; if(o.upd) ADMIN.upd=o.upd; } }catch(e){} }
  function adminSave(){ try{ localStorage.setItem(AKEY,JSON.stringify(ADMIN)); }catch(e){} }
  function statsLoad(){ try{ STATS=JSON.parse(localStorage.getItem(SKEY)||'{}')||{}; }catch(e){ STATS={}; } }
  function statsSave(){ try{ localStorage.setItem(SKEY,JSON.stringify(STATS)); }catch(e){} }
  function stat(id,kind){ var s=STATS[id]||(STATS[id]={opens:0,dls:0}); s[kind]=(s[kind]||0)+1; s.last=Date.now(); statsSave(); }
  function totalStat(kind){ var n=0; Object.keys(STATS).forEach(function(k){ n+=(STATS[k][kind]||0); }); return n; }
  function bundleVer(){ try{ return (window.NativeDl && NativeDl.bundleVersion) ? +NativeDl.bundleVersion() : 0; }catch(e){ return 0; } }
  function applyBundleFlow(info){
    if(!(window.NativeDl && NativeDl.applyBundle)) return Promise.reject(new Error('no-bridge'));
    return new Promise(function(res,rej){
      window.__bundleProg=function(p){ try{ updBar(true,'بننزّل تحديث الواجهة '+ar(p||0)+'٪'); }catch(e){} };
      window.__bundleDone=function(v){ try{ toast('الواجهة اتحدّثت ✓ · نسخة '+ar(v||0)); }catch(e){} res(v); };
      window.__bundleErr=function(m){ try{ toast('تحديث الواجهة فشل ('+m+') — فضلنا على النسخة القديمة'); }catch(e){} rej(new Error(m||'err')); };
      try{ NativeDl.applyBundle(info.url, info.sha256||'', +(info.version||0)); }catch(e){ rej(e); }
    });
  }
  function checkBundle(){
    // مسار واحد بس للتحديث: الكود النيتف. (كان فيه مسارين بيشتغلوا في نفس الوقت
    // فممكن ينزّلوا نفس الحزمة في نفس اللحظة ويخلّوا التثبيت ناقص = شاشة فاضية)
    try{ if(window.NativeDl && NativeDl.checkBundleNow){ NativeDl.checkBundleNow(); } }catch(e){}
    return Promise.resolve(0);
  }

  function updBar(on,txt){
    var b=document.getElementById('updbar');
    if(!on){ if(b) b.classList.remove('on'); return; }
    if(!b){ b=document.createElement('div'); b.id='updbar'; b.innerHTML='<i></i><span>'+(txt||'بنحدّث التطبيق…')+'</span>'; document.body.appendChild(b); }
    b.querySelector('span').textContent=txt||'بنحدّث التطبيق…';
    b.classList.add('on');
  }
  function busyNow(){
    try{
      var v=document.querySelector('video'); if(v && !v.paused && !v.ended) return true;
      if(view==='game'||view==='episode'||view==='quizrun') return true;
      if(document.body.classList.contains('fsvid')) return true;
    }catch(e){}
    return false;
  }
  var updTries=0, updBusy=false;
  function updLast(){ try{ return +(localStorage.getItem('seerahkids.updcheck')||0); }catch(e){ return 0; } }
  function updMark(){ try{ localStorage.setItem('seerahkids.updcheck',String(Date.now())); }catch(e){} }
  function updDue(){ return (Date.now()-updLast())>=300000; }
  function updWhen(){ var t=updLast(); if(!t) return 'لسه'; var m=Math.round((Date.now()-t)/60000);
    if(m<1) return 'دلوقتي'; if(m<60) return 'من '+ar(m)+' دقيقة'; return 'من '+ar(Math.round(m/60))+' ساعة'; }
  function autoUpdate(force){
    if(ADMIN.upd && ADMIN.upd.auto===false) return;
    if(!(window.NativeDl && NativeDl.checkBundleNow)) return;
    if(!force && !updDue()) return;
    updMark();
    try{ NativeDl.checkBundleNow(); }catch(e){}
  }
  // لو النت رجع بعد ما التطبيق كان مقفول عليه، جرّب تاني لوحده
  window.addEventListener('online',function(){ setTimeout(function(){ try{ autoUpdate(); }catch(e){} },4000); });
  document.addEventListener('visibilitychange',function(){ if(!document.hidden){ try{ autoUpdate(); }catch(e){} } });

  function catUrl(){ return (ADMIN.upd && ADMIN.upd.url) || CATALOG_URL; }
  function applyAdmin(){
    if(ADMIN.disabled.length) for(var i=EPISODES.length-1;i>=0;i--) if(ADMIN.disabled.indexOf(EPISODES[i].id)>=0) EPISODES.splice(i,1);
    if(ADMIN.order.length) EPISODES.sort(function(a,b){
      var ia=ADMIN.order.indexOf(a.id), ib=ADMIN.order.indexOf(b.id);
      if(ia<0&&ib<0) return (a.num||0)-(b.num||0);
      if(ia<0) return 1; if(ib<0) return -1; return ia-ib; });
    (ADMIN.added||[]).forEach(function(x){ if(!findEp(x.id)) EPISODES.push(x); });
  }

  // ============ عدّادات: محلية + تحميلات جيت هَب ============
  var GH_REPO='haythem251190/seerah', GH_CACHE='seerahkids.ghcounts';
  function deviceId(){ var v=''; try{ v=localStorage.getItem('seerahkids.did')||''; }catch(e){}
    if(!v){ v='d'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4); try{ localStorage.setItem('seerahkids.did',v); }catch(e){} }
    return v; }
  function bumpOpens(){ try{ var n=(+(localStorage.getItem('seerahkids.opens')||0))+1; localStorage.setItem('seerahkids.opens',String(n));
    if(!localStorage.getItem('seerahkids.firstUse')) localStorage.setItem('seerahkids.firstUse', new Date().toISOString().slice(0,10)); }catch(e){} }
  function localOpens(){ try{ return +(localStorage.getItem('seerahkids.opens')||0); }catch(e){ return 0; } }
  function firstUse(){ try{ return localStorage.getItem('seerahkids.firstUse')||''; }catch(e){ return ''; } }
  function ghCache(){ try{ return JSON.parse(localStorage.getItem(GH_CACHE)||'null'); }catch(e){ return null; } }
  function fetchGhCounts(){
    if(typeof fetch!=='function') return Promise.reject(new Error('no fetch'));
    return fetch('https://api.github.com/repos/'+GH_REPO+'/releases?per_page=100',{cache:'no-store',headers:{'Accept':'application/vnd.github+json'}})
      .then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); })
      .then(function(list){
        if(!Array.isArray(list)) throw new Error('bad');
        var allTotal=0, apkMain=0, apkAll=0, apks=[];
        list.forEach(function(rel){
          var tag=(rel.tag_name||'');
          (rel.assets||[]).forEach(function(a){
            var c=+(a.download_count||0), nm=a.name||'';
            allTotal+=c;
            if(/\.apk$/i.test(nm)){
              apkAll+=c;
              if(tag==='kids-v1') apkMain+=c;
              apks.push({name:nm,count:c,tag:tag});
            }
          });
        });
        apks.sort(function(a,b){ return b.count-a.count; });
        var out={apk:apkMain||apkAll, apkAll:apkAll, total:allTotal, apks:apks.slice(0,6), at:Date.now()};
        try{ localStorage.setItem(GH_CACHE, JSON.stringify(out)); }catch(e){}
        return out;
      });
  }
  function fmtWhen(ts){ if(!ts) return '—'; try{ var d=new Date(ts);
    var hh=d.getHours(), mm=('0'+d.getMinutes()).slice(-2);
    return ar((hh%12)||12)+':'+ar(mm)+' '+(hh<12?'ص':'م'); }catch(e){ return '—'; } }

  function adminPanel(){
    var w=document.createElement('div'); w.className='admwrap';
    document.body.appendChild(w);
    function close(){ if(w.parentNode) w.parentNode.removeChild(w); }
    function draw(){
      var rows=EPISODES.map(function(e){
        var st=LOCAL[e.id]?'منزّلة':(e.remoteUrl?'متاحة':'مش متاحة');
        var stt=STATS[e.id]||{opens:0,dls:0};
        var off=ADMIN.disabled.indexOf(e.id)>=0;
        return '<div class="admrowx"><div class="admt"><b>'+ar(e.num)+'</b> '+esc(e.title||'')+
          '<span class="admst">'+st+' · فتح '+ar(stt.opens||0)+' · تنزيل '+ar(stt.dls||0)+'</span></div>'+
          '<div class="admbtns">'+
          '<button class="admb" data-adm-move="'+e.id+'" data-dir="-1">▲</button>'+
          '<button class="admb" data-adm-move="'+e.id+'" data-dir="1">▼</button>'+
          '<button class="admb'+(off?' on':'')+'" data-adm-off="'+e.id+'">'+(off?'مقفولة':'تعطيل')+'</button>'+
          '<button class="admb" data-adm-del="'+e.id+'">مسح التنزيل</button>'+
          '</div></div>';
      }).join('');
      var updUrl=catUrl();
      w.innerHTML='<div class="admbox"><h3>لوحة الأدمن</h3>'+
        '<div class="admstat"><span>نسخة الكتالوج: <b>'+(CAT.version?String(CAT.version):'—')+'</b></span>'+
        '<span>حلقات الكتالوج: <b>'+String(Object.keys(CAT.eps||{}).length)+'</b></span>'+
        '<span>منزّل على الجهاز: <b>'+String(Object.keys(LOCAL).length)+'</b></span>'+
        '<span>فتحات: <b>'+ar(totalStat('opens'))+'</b> · تحميلات: <b>'+ar(totalStat('dls'))+'</b></span>'+
        '<span>نسخة الواجهة: <b>'+ar(bundleVer())+'</b></span></div>'+
        '<div class="admupd">'+
          '<div class="admupdh"><span class="admupdi">'+i('download','18px')+'</span>'+
          '<div style="flex:1;text-align:right"><div class="admupdt">تحديث التطبيق</div>'+
          '<div class="admupds">الواجهة <b id="admUIVer">'+ar(bundleVer())+'</b> · الكتالوج <b id="admCatVer">'+(CAT.version?String(CAT.version):'—')+'</b> · آخر فحص <b id="admUpdWhen">'+updWhen()+'</b></div></div></div>'+
          '<button class="btn gold" id="admUpdNow" style="width:100%;margin:8px 0 0">تحديث الآن</button>'+
          '<div class="admupdn" id="admUpdMsg">التحديث بينزل ويتطبّق لوحده أول ما تفتح التطبيق ولو فيه نت. الزرار ده لو عايز تحدّث فورًا.</div>'+
        '</div>'+
        '<div class="admsec">الإحصائيات</div>'+
        '<div class="bigstats">'+
          '<div class="bs"><div class="bn" id="ghTotal">'+(ghCache()?ar(ghCache().apk||0):'—')+'</div>'+
            '<div class="bt"><div class="bl">تحميلات التطبيق (APK)</div>'+
            '<div class="bnote" id="ghWhen">آخر قراءة: '+(ghCache()?fmtWhen(ghCache().at):'لسه مفيش')+'</div>'+
            '<div class="bnote" id="ghAll">إجمالي كل الملفات: '+(ghCache()?ar(ghCache().total||0):'—')+'</div></div></div>'+
          '<div class="bs"><div class="bn">'+ar(localOpens())+'</div>'+
            '<div class="bt"><div class="bl">فتحات التطبيق على الجهاز ده</div>'+
            '<div class="bnote">من '+(firstUse()?esc(firstUse()):'—')+'</div></div></div>'+
          '<div class="bs"><div class="bn">'+ar(1)+'</div>'+
            '<div class="bt"><div class="bl">الأجهزة (محلي)</div>'+
            '<div class="bnote">معرّف: '+esc(deviceId().slice(0,10))+'</div></div></div>'+
        '</div>'+
        '<div class="bnote" style="margin:0 0 8px">الرقم الكبير = تحميلات ملفات التطبيق (APK) من إصدار kids-v1 على جيت هَب — مش التحديثات اللي جوه التطبيق، ومش الحلقات والأصوات.</div>'+
        '<button class="btn ghost" id="admGh" style="width:100%;margin-bottom:8px">تحديث أرقام جيت هَب</button>'+
        '<div class="admsec">التحديث التلقائي</div>'+
        '<div class="admboard"><div class="admbr"><span class="admme" style="flex:1;text-align:right;font-weight:700;font-size:12px;color:#123">يحدّث الواجهة لوحده أول ما يفتح</span>'+
          '<button class="admb'+(((ADMIN.upd&&ADMIN.upd.auto!==false))?' on':'')+'" id="admAuto">'+(((ADMIN.upd&&ADMIN.upd.auto!==false))?'شغّال':'مقفول')+'</button></div></div>'+
        '<div class="admsec">تغيير باسورد المشرف</div>'+
        '<div class="admboard"><div class="admbr">'+
          '<input class="adminp bdn" id="admNewPass" type="tel" inputmode="numeric" maxlength="8" placeholder="باسورد جديد (٤ لـ٨ أرقام)">'+
          '<button class="admbtns2" id="admPassSave" style="min-width:56px">حفظ</button></div>'+
          '<div class="admst" style="padding:0 2px">الباسورد بيتطلب بعد ٧ دوسات على اللوجو.</div></div>'+
        '<div class="admsec">لوحة الشرف — الأسماء والنقط</div>'+
        '<div class="admboard">'+[0,1,2].map(function(k){
          var b=(ADMIN.board&&ADMIN.board[k])||[{n:'أحمد',p:0,me:1},{n:'فاطمة',p:100},{n:'يوسف',p:85}][k];
          return '<div class="admbr"><input class="adminp bdn" data-bdn="'+k+'" value="'+esc(b.n)+'" placeholder="الاسم">'+
            '<input class="adminp bdp" data-bdp="'+k+'" type="tel" inputmode="numeric" value="'+esc(String(b.p))+'">'+
            '<span class="admme">'+(b.me?'أنا':'')+'</span></div>';
        }).join('')+
        '<button class="btn gold" id="admBoardSave" style="width:100%;margin-top:6px">حفظ الأسماء والنقط</button></div>'+
        '<div class="admsec">إدارة الحلقات</div><div class="admlist">'+rows+'</div>'+
        '<div class="admsec">إضافة حلقة</div>'+
        '<input id="admN" class="adminp" inputmode="numeric" placeholder="رقم الحلقة">'+
        '<input id="admT" class="adminp" placeholder="العنوان">'+
        '<input id="admU" class="adminp" placeholder="لينك الفيديو mp4">'+
        '<input id="admS" class="adminp" inputmode="numeric" placeholder="الحجم بالبايت (اختياري)">'+
        '<input id="admH" class="adminp" placeholder="sha256 (اختياري)">'+
        '<button class="btn gold" id="admAdd" style="width:100%;margin-top:6px">إضافة الحلقة</button>'+
        '<div class="admsec">إعدادات التحديث</div>'+
        '<input id="admUrl" class="adminp" value="'+esc(updUrl)+'" placeholder="لينك الكتالوج">'+
        '<label class="admlab"><input type="checkbox" id="admAuto"'+(ADMIN.upd.auto?' checked':'')+'> تحديث تلقائي عند الفتح</label>'+
        '<button class="btn gold" id="admUpd" style="width:100%;margin-top:6px">تحديث المحتوى الآن</button>'+
        '<button class="btn gold" id="admUI" style="width:100%;margin-top:6px">تحديث الواجهة (bundle)</button>'+
        '<button class="btn ghost" id="admClr" style="width:100%;margin-top:6px">مسح كل التنزيلات</button>'+
        '<button class="btn ghost" id="admClose" style="width:100%;margin-top:6px">قفل</button></div>';
      wire();
    }
    function wire(){
      w.querySelector('#admClose').onclick=close;
      var gb=w.querySelector('#admGh');
      if(gb) gb.onclick=function(){
        gb.textContent='بيقرأ من جيت هَب…';
        fetchGhCounts().then(function(o){
          var t=w.querySelector('#ghTotal'), wn=w.querySelector('#ghWhen');
          if(t) t.textContent=ar(o.apk||0);
          if(wn) wn.textContent='آخر قراءة: '+fmtWhen(o.at);
          var al=w.querySelector('#ghAll'); if(al) al.textContent='إجمالي كل الملفات: '+ar(o.total||0);
          gb.textContent='تحديث أرقام جيت هَب';
          toast('تحميلات التطبيق: '+ar(o.apk||0));
        }).catch(function(){ gb.textContent='مفيش نت — جرّب تاني'; });
      };
      var un=w.querySelector('#admUpdNow');
      if(un) un.onclick=function(){
        var b=this, msg=w.querySelector('#admUpdMsg');
        b.disabled=true; b.textContent='بيدوّر على تحديث…';
        if(msg) msg.textContent='بنفحص التحديثات…';
        updMark();
        checkBundle().then(function(v){
          if(v){ b.textContent='اتنزّل ✓'; if(msg) msg.textContent='الواجهة اتحدّثت لنسخة '+ar(v)+' — التطبيق هيفتح من جديد لوحده.'; return; }
          b.textContent='تحديث الآن'; b.disabled=false;
          if(msg) msg.textContent='بنفحص تحديث الواجهة والكتالوج… لو فيه جديد هينزل لوحده في ثواني.';
          return fetchCatalog().then(function(n){
            var cv=w.querySelector('#admCatVer'); if(cv) cv.textContent=String(CAT.version||'—');
            var wh=w.querySelector('#admUpdWhen'); if(wh) wh.textContent=updWhen();
            if(msg) msg.textContent = n? 'الكتالوج اتحدّث ✓' : 'كله محدّث ✓ مفيش جديد';
            toast(n?'تم التحديث ✓':'كله محدّث ✓');
          });
        }).catch(function(){ b.disabled=false; b.textContent='تحديث الآن';
          if(msg) msg.textContent='مفيش نت دلوقتي — التطبيق هيحدّث نفسه أول ما النت يرجع.'; });
      };
      w.querySelector('#admClr').onclick=function(){ dlClearAll(); close(); };
      w.querySelector('#admUpd').onclick=function(){
        var u=w.querySelector('#admUrl').value.trim();
        ADMIN.upd.url=(u===CATALOG_URL)?'':u; adminSave();
        this.textContent='بيتحدّث…';
        fetchCatalog().then(function(n){ close(); render(); toast(n?('تم التحديث ✓ · '+ar(n)+' حلقة'):'مفيش جديد · الكتالوج محدّث'); })
          .catch(function(){ close(); toast('مفيش نت دلوقتي، جرّب تاني'); });
      };
      w.querySelector('#admUI').onclick=function(){
        var b=this; b.textContent='بيدوّر على تحديث…';
        checkBundle().then(function(v){ if(!v){ b.textContent='الواجهة محدّثة ✓'; } })
          .catch(function(e){ b.textContent='فشل ('+(e&&e.message||'')+')'; });
      };
      w.querySelector('#admAuto').onchange=function(){ ADMIN.upd.auto=this.checked; adminSave(); };
      w.querySelector('#admAdd').onclick=function(){
        var n=parseInt(w.querySelector('#admN').value,10), t=w.querySelector('#admT').value.trim(),
            u=w.querySelector('#admU').value.trim(), sz=parseInt(w.querySelector('#admS').value,10)||0,
            sh=w.querySelector('#admH').value.trim();
        if(!n||!t||!u){ toast('اكتب الرقم والعنوان واللينك'); return; }
        var id='ep'+('0'+n).slice(-2)+'x';
        ADMIN.added.push({id:id,num:n,title:t,sub:'حلقة مضافة من الأدمن',poster:'img/poster.jpg',
          video:'',available:true,need:0,minutes:Math.round((sz||15000000)/1048576),bundled:false,remoteUrl:u,catSize:sz,catSha:sh});
        adminSave(); applyAdmin(); close(); render(); toast('الحلقة اتضافت ✓');
      };
      Array.prototype.forEach.call(w.querySelectorAll('[data-adm-off]'),function(b){
        b.onclick=function(){
          var id=b.getAttribute('data-adm-off'), i=ADMIN.disabled.indexOf(id);
          if(i>=0) ADMIN.disabled.splice(i,1); else ADMIN.disabled.push(id);
          adminSave(); applyAdmin(); draw();
        };
      });
      Array.prototype.forEach.call(w.querySelectorAll('[data-adm-del]'),function(b){
        b.onclick=function(){
          var id=b.getAttribute('data-adm-del');
          try{ if(hasNative()) NativeDl.delete(id); else idbDel(id); }catch(e){}
          LOCAL[id]=false; toast('اتمسح تنزيل الحلقة'); draw();
        };
      });
      Array.prototype.forEach.call(w.querySelectorAll('[data-adm-move]'),function(b){
        b.onclick=function(){
          var id=b.getAttribute('data-adm-move'), dir=parseInt(b.getAttribute('data-dir'),10);
          var ids=EPISODES.map(function(e){return e.id;});
          var i=ids.indexOf(id), j=i+dir;
          if(i<0||j<0||j>=ids.length) return;
          ids.splice(j,0,ids.splice(i,1)[0]);
          ADMIN.order=ids; adminSave(); applyAdmin(); draw();
        };
      });
    }
    draw();
    wireBoard();
  }
  function wireBoard(){
    var au=document.getElementById('admAuto');
    if(au) au.onclick=function(){
      ADMIN.upd=ADMIN.upd||{}; ADMIN.upd.auto=(ADMIN.upd.auto===false); adminSave();
      au.textContent=ADMIN.upd.auto?'شغّال':'مقفول'; au.classList.toggle('on',!!ADMIN.upd.auto);
      toast(ADMIN.upd.auto?'التحديث التلقائي شغّال':'التحديث التلقائي مقفول');
    };
    var ps=document.getElementById('admPassSave');
    if(ps) ps.onclick=function(){
      var el2=document.getElementById('admNewPass'), v2=(el2?el2.value:'').trim();
      if(!/^[0-9]{4,8}$/.test(v2)){ toast('الباسورد لازم يكون ٤ لـ٨ أرقام'); return; }
      ADMIN.pass=v2; adminSave(); if(el2) el2.value=''; toast('اتغيّر باسورد المشرف ✓');
    };
    var sv=document.getElementById('admBoardSave'); if(!sv) return;
    sv.onclick=function(){
      var arr=[];
      for(var k=0;k<3;k++){
        var n=document.querySelector('[data-bdn="'+k+'"]'), p=document.querySelector('[data-bdp="'+k+'"]');
        arr.push({n:(n?n.value.trim():'')||'لاعب', p:Math.max(0,parseInt(p?p.value:'0',10)||0), me:false});
      }
      ADMIN.board=arr; adminSave(); toast('اتحفظت الأسماء والنقط ✓');
    };
  }
  var TAPS=[];
  function initAdminTriggers(){
    if(window.__admTrig) return;
    window.__admTrig=true;
    document.addEventListener('click',function(e){
      var t=e.target;
      if(!t || !t.closest) return;
      if(t.closest('#brandTap') || t.closest('[data-ver]')){
        var now=Date.now();
        TAPS.push(now);
        TAPS=TAPS.filter(function(x){ return now-x<=5000; });
        if(TAPS.length>=7){ TAPS=[]; adminOpen(); }
      }
    },true);
  }

  function navIcons(){
    var map={home:'nav-home',episodes:'nav-episodes',games:'nav-games',quiz:'nav-quiz',favorites:'nav-fav',settings:'nav-settings'};
    Array.prototype.forEach.call(document.querySelectorAll('.nav-item'),function(b){
      if(b.__ico) return; b.__ico=true;
      var tab=b.getAttribute('data-tab'); if(!map[tab]) return;
      var host=b.querySelector('.i'); if(!host) return;
      var img=document.createElement('img');
      img.className='nico'; img.alt=''; img.src='img/icons/'+map[tab]+'.svg';
      img.onload=function(){ host.style.display='none'; };
      img.onerror=function(){ img.remove(); };
      host.parentNode.insertBefore(img, host);
    });
  }

  function bootFail(err){
    var b=document.getElementById('boot'); if(!b) return;
    b.style.display='flex';
    var msg=document.getElementById('bootMsg');
    if(msg) msg.innerHTML='في مشكلة في تحميل التطبيق.<br>اقفل التطبيق وافتحه تاني — هو بينزّل نفسه من جديد لوحده.';
    if(!document.getElementById('bootRetry')){
      var btn=document.createElement('button');
      btn.id='bootRetry'; btn.textContent='إعادة المحاولة';
      btn.style.cssText='margin-top:6px;padding:12px 22px;border-radius:14px;border:0;background:#0C5138;color:#fff;font-size:16px;font-weight:800';
      btn.onclick=function(){ location.reload(); };
      b.appendChild(btn);
    }
    try{ console && console.log && console.log('boot fail', err); }catch(e){}
  }
  function toast(m){var t=el('toast');t.innerHTML='<div>'+esc(m)+'</div>';var d=t.firstChild;
    setTimeout(function(){d.classList.add('show');},10);setTimeout(function(){d.classList.remove('show');},1500);}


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
  function hasNative(){ try{ return !!(window.NativeDl && NativeDl.available && NativeDl.available()); }catch(e){ return false; } }
  function nativeLocal(ep){ try{ return hasNative() && NativeDl.isDownloaded(ep.id) ? NativeDl.localUrl(ep.id) : ''; }catch(e){ return ''; } }
  function nativeSize(ep){ try{ return hasNative() ? (NativeDl.localSize(ep.id)||0) : 0; }catch(e){ return 0; } }
  var _lastScan=0;
  function nativeScan(force){
    if(!hasNative()) return;
    var now=Date.now(); if(!force && now-_lastScan<1500) return; _lastScan=now;
    try{ EPISODES.forEach(function(e){ if(NativeDl.isDownloaded(e.id)) LOCAL[e.id]=true; }); }catch(e){}
  }
  function isSaved(e){ return !!LOCAL[e.id] || !!(e.bundled && !e.remoteUrl && e.video); }
  function savedEpisodes(){ nativeScan(true); return EPISODES.filter(isSaved); }
  function fmtSize(b){ b=b||0; if(b>=1048576) return (Math.round(b/104857.6)/10)+' ميجا'; if(b>0) return Math.max(1,Math.round(b/1024))+' كيلو'; return '—'; }
  function localLoad(){ return idbKeys().then(function(ks){ LOCAL={}; ks.forEach(function(k){LOCAL[k]=true;}); return LOCAL; })
      .catch(function(){ LOCAL={}; return LOCAL; }); }
  function dlUrl(ep){ return ep.remoteUrl || ((typeof MEDIA_BASE!=='undefined'?MEDIA_BASE:'') + (ep.remote||'')); }
  function canDownload(ep){ return !!(ep.remoteUrl || (!ep.bundled && ep.remote)); }
  // الكابشن القديم (فصحى) بيتعرض بس مع الفيديو المحزوم، مش مع نسخة الكتالوج (عامية، الكابشن محروق جوّاها)
  function playingCat(ep){ return !!ep.remoteUrl && (!ep.bundled || !!LOCAL[ep.id]); }
  function capsOf(ep){ try{ return (window.CAPS && window.CAPS[ep.id]) || ep.caps || null; }catch(e){ return null; } }
  function hasCaps(ep){ return !!capsOf(ep); }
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
    var nu=nativeLocal(ep); if(nu){ LOCAL[ep.id]=true; return Promise.resolve(nu); }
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
    trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.6 7h14.8"/><path d="M9.4 7V4.8h5.2V7"/><path d="M6.6 7l.9 12.2h9l.9-12.2"/><path d="M10.2 10.6v5.8M13.8 10.6v5.8"/></svg>',
    chevL:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
    chevR:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>',
    moon:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.4A8.6 8.6 0 0 1 9.6 4a8.6 8.6 0 1 0 10.4 10.4z"/></svg>',
    bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6.6 10a5.4 5.4 0 0 1 10.8 0c0 4 1.4 5.4 1.4 5.4H5.2S6.6 14 6.6 10z"/><path d="M10 18.6a2.1 2.1 0 0 0 4 0"/></svg>'
  };
  function i(n,s){return '<span class="i" style="font-size:'+(s||'1em')+'">'+(IC[n]||'')+'</span>';}

  var settingsUnlocked=false;
  var HSTACK=[];
  function go(v,p,push){if(v!=='settings') settingsUnlocked=false;
    if(push!==false && v!==view){ try{ history.pushState({v:v,p:p||null},''); }catch(e){} HSTACK.push({v:v,p:p||null}); }
    view=v;param=p;render();window.scrollTo(0,0);}
  function popStep(){ if(view!=='home' && history.state && history.state.v){ history.back(); return true; }
    if(view!=='home'){ view='home';param=null;render(); return true; } return false; }
  window.addEventListener('popstate',function(){ var st=history.state;
    if(HSTACK.length) HSTACK.pop();
    view=(st&&st.v)?st.v:'home'; param=(st&&st.p)||null; render(); });
  window.appBack=function(){ if(el('lock').classList.contains('show')) return true;
    var vid=document.querySelector('.view.active video'); if(vid&&!vid.paused){vid.pause();return true;}
    return popStep(); };
  function goGames(){
    // رجوع من لعبة خلصت: لو الشاشة اللي قبلها في الهيستوري هي قائمة الألعاب نرجع خطوة،
    // غير كده نستبدل الشاشة الحالية بقائمة الألعاب (من غير ما نضيف خطوة زيادة)
    var prev=HSTACK.length>1?HSTACK[HSTACK.length-2]:null;
    if(prev && prev.v==='games'){ try{ history.back(); return; }catch(e){} }
    go('games',null,false);
    try{ history.replaceState({v:'games',p:null},''); }catch(e){}
    if(HSTACK.length) HSTACK[HSTACK.length-1]={v:'games',p:null};
  }
  var VIEWS=['home','episodes','episode','games','game','quiz','quizrun','favorites','saved','settings'];

  function render(){
    nativeScan();
    VIEWS.forEach(function(n){
      var e=el('view-'+n); if(!e) return;
      if(n!==view){
        var vv=e.querySelectorAll('video');
        for(var k=0;k<vv.length;k++){ try{ vv[k].pause(); }catch(err){} }
        if(n==='episode' && e.innerHTML) e.innerHTML='';
      }
      e.classList.remove('active');
    });
    var t=el('view-'+view); if(t) t.classList.add('active');
    var B={home:vHome,episodes:vEpisodes,episode:vEpisode,games:vGames,game:vGame,quiz:vQuiz,quizrun:vQuizRun,favorites:vFavs,saved:vSaved,settings:vSettings};
    if(B[view]) B[view](t,param);
    var bt=document.getElementById('boot'); if(bt) bt.style.display='none';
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

  var DLCUR={};
  function dlLabel(ep){
    if(!canDownload(ep)) return '';
    if(LOCAL[ep.id]) return '<button class="dlb on" data-dl="'+ep.id+'" title="منزّلة">✓ منزّلة</button>';
    if(DLCUR[ep.id]!=null) return '<button class="dlb run" data-dl="'+ep.id+'">'+ar(Math.round((DLCUR[ep.id]||0)*100))+'٪</button>';
    return '<button class="dlb" data-dl="'+ep.id+'">'+i('download','12px')+' تنزيل</button>';
  }

  function epCard(ep){
    var fav=S.fav.indexOf(ep.id)>=0, open=unlocked(ep);
    var prog=Math.round((S.progress[ep.id]||0)*100);
    var st=!open?'<span class="lock">'+i('lock','13px')+' '+ar(ep.need)+' نجوم</span>'
      :ep.available?'<span class="pp">'+i('play','15px')+'</span>':'<span class="lock">قريبًا</span>';
    return '<div class="ep" data-open="'+ep.id+'"><div class="ph">'+
      '<img src="'+ep.poster+'" alt=""><span class="num">الحلقة '+ar(ep.num)+'</span>'+
      '<button class="fav '+(fav?'on':'')+'" data-fav="'+ep.id+'">'+i(fav?'heart':'heartO','13px')+'</button>'+
      st+'<span class="dur">'+i('clock','10px')+' '+ar(ep.minutes)+' د</span>'+dlLabel(ep)+'</div>'+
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
    /* عدّاد الدوسات على مستند الصفحة (delegation) */
  }

  function vEpisodes(root){
    var lim=(S.openCount||OPEN_COUNT)+LOOKAHEAD;
    var list=EPISODES.filter(function(e){ return e.num<=lim; });
    var nw=catNewCount();
    root.innerHTML=pageHead('كل الحلقات', i('film','12px')+' '+ar(EPISODES.length)+' حلقة')+
      '<div class="catrow"><span>كتالوج نسخة '+ar(CAT.version||0)+' · '+ar(Object.keys(CAT.eps||{}).length)+' حلقة</span>'+
      '<span style="display:flex;gap:6px"><button class="btn gold" id="dlAll">تنزيل الكل</button>'+
      '<button class="btn gold" data-go="saved">المحفوظات</button>'+
      '<button class="btn gold" id="catUpd">تحديث</button></span></div>'+
      '<div class="grid2">'+list.map(epCard).join('')+'</div>'+
      (EPISODES.length>list.length?'<div class="muted" style="text-align:center;padding:8px;font-size:12px">فاضل '+ar(EPISODES.length-list.length)+' حلقة وهتفتح مع التحديثات الجاية</div>':'')+
      '<div style="height:8px"></div>';
    var db=el('dlAll');
    if(db) db.addEventListener('click',function(){ dlAll(); });
    var ub=el('catUpd');
    if(ub) ub.addEventListener('click',function(){
      ub.textContent='بيتحدّث…';
      try{ if(window.NativeDl && NativeDl.checkBundleNow) NativeDl.checkBundleNow(); }catch(e){}
      checkBundle().then(function(v){
        if(v){ toast('بنحدّث الواجهة… هيفتح لوحده بعد ثانية'); return; }
        return fetchCatalog().then(function(n){
          toast(n?'تم التحديث ✓':'كله محدّث ✓'); render();
        });
      }).catch(function(){ ub.textContent='حاول تاني'; toast('مفيش نت دلوقتي، جرّب تاني'); });
    });
  }

  function vEpisode(root,id){
    var ep=findEp(id)||EPISODES[0], idx=EPISODES.indexOf(ep);
    try{ stat(ep.id,'opens'); }catch(e){}
    var prev=EPISODES[idx-1], next=EPISODES[idx+1], fav=S.fav.indexOf(ep.id)>=0;
    var ageTxt=S.age==='4-6'?'مناسب من ٤ إلى ٦ سنوات':S.age==='10-12'?'مناسب من ١٠ إلى ١٢ سنة':'مناسب من ٧ إلى ٩ سنوات';
    root.innerHTML=
      '<div class="page"><button class="back" data-back>'+i('chevR','17px')+'</button><h2>الحلقة '+ar(ep.num)+'</h2>'+
      '<button class="rbtn" data-fav="'+ep.id+'" style="background:var(--paper);color:#D8392F;border:1px solid var(--line)">'+i(fav?'heart':'heartO','16px')+'</button></div>'+
      '<div class="pcard"><div class="vwrap" id="vwrap"><video id="pl" poster="'+ep.poster+'" playsinline preload="metadata" src="'+(ep.remoteUrl?'':(ep.bundled?ep.video:''))+'"></video>'+
      '<span class="hd">HD</span>'+
      '<div class="fscap" id="fscap"></div>'+
      '<div class="fsflash" id="fsflash"><span class="fi"></span><span class="ft"></span></div>'+
      '<div class="fsbar" id="fsbar">'+
        '<button class="fsb" id="fsPlay">'+i('play','18px')+'</button>'+
        '<span class="fst" id="fsCur">٠:٠٠</span>'+
        '<input class="fsseek" id="fsSeek" type="range" min="0" max="1000" value="0">'+
        '<span class="fst" id="fsDur">٠:٠٠</span>'+
        '<button class="fsb spd" id="fsSpeed">×٠.٩</button>'+
        '<button class="fsb" id="fsExit">'+i('shrink','18px')+'</button>'+
      '</div></div>'+
      (hasCaps(ep)?'<div class="caps on" id="caps"><span id="capTxt"></span></div>':'')+
      '<div class="ptitle"><div><div class="k">'+esc(ep.title)+'</div><div class="m">قصص من السيرة النبوية للأطفال · الحلقة '+ar(ep.num)+'</div></div>'+
      '<button class="save '+(fav?'on':'')+'" data-fav="'+ep.id+'">'+i('bookmark','13px')+(fav?' محفوظة':' حفظ')+'</button></div>'+
      ((LOCAL[ep.id]||nativeLocal(ep))?'<div class="redlrow"><span>'+i('download','13px')+' الحلقة محفوظة على الجهاز</span>'+
        '<button class="redl" data-redl="'+ep.id+'">إعادة التحميل</button></div>':'')+
      '<div class="controls">'+
      '<div class="times"><span id="tdur">'+ar(ep.minutes)+':٠٠</span><button class="spd" id="spdBtn">×٠.٩</button><span id="tcur">٠:٠٠</span></div>'+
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
      ((ep.lessons&&ep.lessons.length)?'<div class="card"><h3>'+i('star','16px')+' ٣ دروس مستفادة</h3>'+
      ep.lessons.map(function(l,k){return '<p><b>'+ar(k+1)+'.</b> '+esc(l)+'</p>';}).join('')+'</div>':'')+
      ((ep.hadith&&ep.hadith.text)?'<div class="card"><h3>'+i('mosque','16px')+' حديث ودعاء</h3><p>'+esc(ep.hadith.text)+'</p>'+
      '<p class="muted" style="font-size:12px">'+esc(ep.hadith.src||'')+(ep.dua?' · '+esc(ep.dua):'')+'</p></div>':'')+
      ((ep.riddle&&ep.riddle.q)?'<div class="card"><h3>'+i('help','16px')+' لغز الحلقة</h3><p>'+esc(ep.riddle.q)+'</p>'+
      '<button class="btn ghost" id="riddleBtn" style="width:100%;margin:6px 0 0">اعرف الإجابة</button></div>':'')+
      (ep.askFamily?'<div class="card"><h3>'+i('heart','16px')+' اسأل بابا وماما</h3><p>'+esc(ep.askFamily)+'</p>'+
      '<button class="btn gold" data-ask="'+ep.id+'">'+(S.asked[ep.id]?'حكيتلهم ✓':'حكيتلهم +١ نجمة')+'</button></div>':'')+
      '<button class="btn gold" data-quiz="'+ep.id+'">ابدأ أسئلة الحلقة</button>'+
      '<div class="nav2">'+
      (prev?'<button class="prev" data-open="'+prev.id+'">'+i('chevR','16px')+'<span>الحلقة السابقة<small>'+esc(prev.title)+'</small></span></button>':'')+
      (next?'<button class="next" data-open="'+next.id+'"><span>الحلقة التالية<small>'+esc(next.title)+'</small></span>'+i('chevL','16px')+'</button>':'')+
      '</div><div style="height:8px"></div>';
    wirePlayer(ep);
    hydrateEpisode(ep);
    loadCaps(ep).then(function(got){
      if(!got || view!=='episode' || param!==ep.id) return;
      var v0=el('pl'), t0=v0?v0.currentTime:0, wasP=v0?v0.paused:true;
      render();
      var v1=el('pl'); if(v1){ try{ v1.currentTime=t0; if(!wasP) v1.play(); }catch(e){} }
    });
    var rb=el('riddleBtn');
    if(rb) rb.addEventListener('click',function(){rb.outerHTML='<p style="margin-top:8px">'+esc((ep.riddle&&ep.riddle.a)||'')+'</p>';sfx('ok');});
  }


  function loadCaps(ep){
    if(!ep || !ep.captionsUrl || hasCaps(ep) || ep.__capTried) return Promise.resolve(false);
    ep.__capTried=1;
    return fetch(ep.captionsUrl,{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(j){
      if(!j) return false;
      window.CAPS=window.CAPS||{}; window.CAPS[ep.id]=j.lines||j;
      return true;
    }).catch(function(){ return false; });
  }

  function localOk(ep){
    var loc=nativeLocal(ep); if(!loc) return '';
    var sz=nativeSize(ep), want=+(ep.catSize||ep.sizeBytes||0);
    if(want && sz && Math.abs(sz-want) > Math.max(30000, want*0.02)){
      try{ NativeDl.delete(ep.id); }catch(e){}
      LOCAL[ep.id]=false; delete OBJURL[ep.id];
      return '';
    }
    return loc;
  }
  function netFallback(ep,v,quiet){
    if(!ep || !ep.remoteUrl || v.__fb) return false;
    v.__fb=1; var t=v.currentTime||0;
    LOCAL[ep.id]=false; delete OBJURL[ep.id];
    v.src=ep.remoteUrl; try{ v.load(); }catch(e){}
    v.addEventListener('loadedmetadata',function once(){ v.removeEventListener('loadedmetadata',once);
      try{ if(t>0) v.currentTime=t; v.play(); }catch(e){} },false);
    if(!quiet) toast('بنشغّل الحلقة من النت');
    return true;
  }
  function hydrateEpisode(ep){
    var v=el('pl'); if(!v) return;
    var loc=localOk(ep);
    if(!v.__errFix){ v.__errFix=1; v.addEventListener('error',function(){
      if(v.__fb) return;
      if(netFallback(ep,v)) return;
      if(!v.__dead){ v.__dead=1; toast('الحلقة مش بتفتح دلوقتي، جرّب تاني'); }
    }); }
    if(loc){
      LOCAL[ep.id]=true;
      if(v.getAttribute('src')!==loc){ v.src=loc; v.load(); }
      clearTimeout(v.__wd);
      if(!v.__wdHooked){ v.__wdHooked=1;
        v.addEventListener('loadeddata',function(){ clearTimeout(v.__wd); });
        v.addEventListener('canplay',function(){ clearTimeout(v.__wd); }); }
      v.__wd=setTimeout(function(){
        if(v.__fb) return;
        if(v.readyState<2) netFallback(ep,v);
      },4000);
      return;
    }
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
        sfx('ok'); toast('الحلقة اتحفظت في المحفوظات ✓');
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


  function dlOne(ep){
    if(!canDownload(ep)||LOCAL[ep.id]||DLCUR[ep.id]!=null) return Promise.resolve();
    DLCUR[ep.id]=0;
    var b=document.querySelector('[data-dl="'+ep.id+'"]');
    if(b){ b.className='dlb run'; b.textContent='٠٪'; }
    return download(ep,function(p){
      DLCUR[ep.id]=p;
      var bb=document.querySelector('[data-dl="'+ep.id+'"]');
      if(bb){ bb.className='dlb run'; bb.textContent=ar(Math.round(p*100))+'٪'; }
    }).then(function(){
      delete DLCUR[ep.id]; LOCAL[ep.id]=true;
      try{ stat(ep.id,'dls'); }catch(e){}
      toast('الحلقة '+ar(ep.num)+' اتحفظت في المحفوظات ✓');
      render();
    }).catch(function(){
      delete DLCUR[ep.id];
      toast('تنزيل الحلقة '+ar(ep.num)+' ماقدرش يكمل، جرّب تاني');
      render();
    });
  }

  function dlAll(){
    var q=EPISODES.filter(function(e){ return canDownload(e)&&!LOCAL[e.id]; });
    if(!q.length){ toast('كل الحلقات المتاحة منزّلة ✓'); return; }
    toast('بننزّل '+ar(q.length)+' حلقة…');
    var i=0;
    (function step(){
      if(i>=q.length){ toast('خلص التنزيل ✓ كل الحلقات بقت على الجهاز'); render(); return; }
      dlOne(q[i++]).then(step, step);
    })();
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

  function orient(mode){ try{ if(window.NativeDl&&NativeDl.orient) NativeDl.orient(mode); }catch(e){} }

  function wirePlayer(ep){
    var v=el('pl'); if(!v) return;
    orient('sensor');
    var seek=el('seek'),tcur=el('tcur'),tdur=el('tdur'),pp=el('ppBtn');
    function fmt(t){t=Math.max(0,Math.floor(t||0));return ar(Math.floor(t/60))+':'+ar(('0'+(t%60)).slice(-2));}
    v.addEventListener('loadedmetadata',function(){tdur.textContent=fmt(v.duration);});
    var capEl=el('capTxt'), caps=capsOf(ep), capIdx=-1;
    function showCap(t){
      if(!caps||!capEl) return;
      var i=0;
      for(var k=0;k<caps.length;k++){ if(t>=caps[k][0]&&t<caps[k][1]){i=k;break;} if(t>=caps[k][1]) i=k; }
      if(i!==capIdx){capIdx=i;capEl.textContent=caps[i][2];var f=el('fscap');if(f)f.textContent=caps[i][2];}
    }
    if(caps&&capEl) showCap(0);
    v.addEventListener('timeupdate',function(){ if(v.duration){seek.value=Math.round(v.currentTime/v.duration*1000);
      tcur.textContent=fmt(v.currentTime);
      var fs1=el('fsSeek'), fs2=el('fsCur'), fs3=el('fsDur');
      if(fs1) fs1.value=Math.round(v.currentTime/v.duration*1000);
      if(fs2) fs2.textContent=fmt(v.currentTime);
      if(fs3) fs3.textContent=fmt(v.duration);
      showCap(v.currentTime); S.progress[ep.id]=Math.min(1,v.currentTime/v.duration); save();} });
    v.addEventListener('play',function(){pp.innerHTML='<span class="b">'+i('pause','24px')+'</span>';
      var f=el('fsPlay'); if(f) f.innerHTML=i('pause','18px'); showBar();});
    v.addEventListener('pause',function(){pp.innerHTML='<span class="b">'+i('play','24px')+'</span>';
      var f=el('fsPlay'); if(f) f.innerHTML=i('play','18px'); if(barEl) barEl.classList.remove('hide');});
    v.addEventListener('ended',function(){ if(!S.doneEp[ep.id]){S.doneEp[ep.id]=true;S.stars+=2;save();sfx('win');toast('خلصت الحلقة! +٢ نجوم');} });
    pp.addEventListener('click',function(){ v.paused?v.play():v.pause(); });
    seek.addEventListener('input',function(){ if(v.duration) v.currentTime=seek.value/1000*v.duration; });
    document.querySelectorAll('[data-seek]').forEach(function(b){
      b.addEventListener('click',function(){v.currentTime=Math.max(0,Math.min(v.duration||0,v.currentTime+parseInt(b.getAttribute('data-seek'),10)));});
    });
    var mb=el('muteBtn'); if(mb) mb.addEventListener('click',function(){v.muted=!v.muted;toast(v.muted?'الصوت مقفول':'الصوت شغال');});
    var fb=document.querySelector('[data-full]');
    var wrap=el('vwrap'), flashEl=el('fsflash'), barEl=el('fsbar');
    var SPEEDS=[0.75,0.9,1,1.25];
    function speedTxt(r){ return '×'+(r===1?'١':String(r).replace('.','٫')); }
    function applySpeed(){
      var r=S.speed||0.9;
      try{ v.playbackRate=r; v.defaultPlaybackRate=r; }catch(e){}
      var b=el('spdBtn'); if(b) b.textContent=speedTxt(r);
      var f=el('fsSpeed'); if(f) f.textContent=speedTxt(r);
    }
    function cycleSpeed(){
      var i=SPEEDS.indexOf(S.speed||0.9); if(i<0) i=1;
      S.speed=SPEEDS[(i+1)%SPEEDS.length]; save(); applySpeed();
      flash('speed', speedTxt(S.speed));
    }
    v.addEventListener('loadedmetadata',applySpeed);
    v.addEventListener('play',applySpeed);
    applySpeed();
    var sb=el('spdBtn'); if(sb) sb.addEventListener('click',function(e){ e.stopPropagation(); cycleSpeed(); });
    var fsp=el('fsSpeed'); if(fsp) fsp.addEventListener('click',function(e){ e.stopPropagation(); cycleSpeed(); });

    var hideT=null;
    function showBar(){
      if(!barEl) return;
      barEl.classList.remove('hide');
      clearTimeout(hideT);
      hideT=setTimeout(function(){ if(!v.paused) barEl.classList.add('hide'); },3200);
    }
    function flash(kind,txt){
      if(!flashEl) return;
      var ic=kind==='back10'?i('back10','26px'):kind==='fwd10'?i('fwd10','26px'):kind==='speed'?i('fwd10','26px'):kind==='pause'?i('pause','26px'):i('play','26px');
      flashEl.querySelector('.fi').innerHTML=ic;
      flashEl.querySelector('.ft').textContent=txt||'';
      flashEl.classList.add('on');
      clearTimeout(flashEl.__t);
      flashEl.__t=setTimeout(function(){ flashEl.classList.remove('on'); },850);
    }
    function jump(sec){ v.currentTime=Math.max(0,Math.min(v.duration||0,v.currentTime+sec)); }
    function isFs(){ return !!(wrap && wrap.classList.contains('fsvid')); }
    function setFs(on){
      document.body.classList.toggle('fsvid',on);
      if(wrap) wrap.classList.toggle('fsvid',on);
      orient(on?'landscape':'sensor');
      var b=document.querySelector('[data-full] .b'); if(b) b.innerHTML=i(on?'shrink':'full','17px');
      if(on) showBar(); else { if(barEl) barEl.classList.add('hide'); }
    }
    if(fb) fb.addEventListener('click',function(){ setFs(!isFs()); });
    var ex=el('fsExit'); if(ex) ex.addEventListener('click',function(e){ e.stopPropagation(); setFs(false); });
    var fp=el('fsPlay'); if(fp) fp.addEventListener('click',function(e){ e.stopPropagation(); v.paused?v.play():v.pause(); showBar(); });
    var fsSeek=el('fsSeek');
    if(fsSeek) fsSeek.addEventListener('input',function(){ if(v.duration) v.currentTime=fsSeek.value/1000*v.duration; });

    var lastTap=0, tapT=null;
    if(wrap) wrap.addEventListener('click',function(e){
      if(e.target.closest && (e.target.closest('.fsbar') || e.target.closest('.dlpanel'))) return;
      var r=wrap.getBoundingClientRect(), x=(e.clientX-r.left)/Math.max(1,r.width);
      var now=Date.now();
      if(now-lastTap<300){
        lastTap=0; clearTimeout(tapT); tapT=null;
        v.play(); flash('play','تشغيل'); showBar(); return;
      }
      lastTap=now;
      tapT=setTimeout(function(){
        tapT=null;
        if(x<0.32){ jump(-10); flash('back10','-١٠ ثواني'); }
        else if(x>0.68){ jump(10); flash('fwd10','+١٠ ثواني'); }
        else { v.paused?v.play():v.pause(); flash(v.paused?'pause':'play', v.paused?'وقف':'تشغيل'); }
        showBar();
      },300);
    });
  }

  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('[data-go],[data-back],[data-home]'):null;
    if(t) orient('portrait');
  },true);

  function vFavs(root){
    var favs=EPISODES.filter(function(e){return S.fav.indexOf(e.id)>=0;});
    var lvl=Math.min(4,Math.floor(S.stars/10)+1), inLvl=S.stars%10, need=10-inLvl;
    var bd=(ADMIN.board&&ADMIN.board.length)?ADMIN.board:[{n:S.name||'أحمد',p:S.stars*10,me:1},{n:'فاطمة',p:100},{n:'يوسف',p:85}];
    var board=bd.map(function(x){ return {n:x.me?(S.name||x.n):x.n, p:x.me?(S.stars*10):x.p}; }).sort(function(a,b){return b.p-a.p;});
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

  // ===== رسومات كروت الألعاب (SVG خفيف) =====
  var GM = {
    match: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<path d="M28 34c14-16 34-16 46 0" stroke="#F0A24B" stroke-width="3" stroke-dasharray="5 5" fill="none" stroke-linecap="round"/>'+
      '<path d="M20 44h34v10a7 7 0 1 0 14 0V44h0v34H20z" fill="#5FBF6B"/>'+
      '<circle cx="37" cy="60" r="8" fill="#F7C64B"/>'+
      '<path d="M74 60h40v34H74V78a7 7 0 1 1 0-14z" fill="#E2544C"/>'+
      '<path d="M86 74h16v20H86z" fill="#FFF3DF"/><path d="M82 74l12-10 12 10z" fill="#F5893C"/>'+
      '</svg>',
    order: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<path d="M26 46a44 44 0 0 1 88 0" stroke="#9B8CE0" stroke-width="6" fill="none" stroke-linecap="round"/>'+
      '<path d="M40 46a30 30 0 0 1 60 0" stroke="#F5893C" stroke-width="6" fill="none" stroke-linecap="round"/>'+
      '<circle cx="22" cy="52" r="10" fill="#F7C64B"/>'+
      '<rect x="58" y="58" width="26" height="16" rx="4" fill="#E2544C"/><circle cx="64" cy="76" r="5" fill="#1B3A6B"/><circle cx="78" cy="76" r="5" fill="#1B3A6B"/>'+
      '<path d="M44 66h10M88 66h10" stroke="#5AA9E6" stroke-width="3" stroke-linecap="round"/>'+
      '<path d="M52 63l4 3-4 3zM90 63l4 3-4 3z" fill="#5AA9E6"/>'+
      '<rect x="106" y="52" width="8" height="22" rx="4" fill="#8B5E3C"/><circle cx="110" cy="46" r="12" fill="#5FBF6B"/>'+
      '</svg>',
    memory: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<g transform="rotate(-18 44 58)"><rect x="26" y="34" width="34" height="48" rx="6" fill="#FFF3DF" stroke="#E6D6BB"/>'+
      '<path d="M43 48l4 8 9 1-6.5 6 1.6 9-8.1-4.4-8.1 4.4 1.6-9-6.5-6 9-1z" fill="#5FBF6B"/></g>'+
      '<g transform="rotate(-6 62 58)"><rect x="48" y="30" width="34" height="50" rx="6" fill="#FFF3DF" stroke="#E6D6BB"/>'+
      '<path d="M65 56c-9-8-4-18 0-13 4-5 9 5 0 13z" fill="#E2544C"/></g>'+
      '<g transform="rotate(6 80 58)"><rect x="70" y="30" width="34" height="50" rx="6" fill="#FFF3DF" stroke="#E6D6BB"/>'+
      '<circle cx="87" cy="50" r="6" fill="#5AA9E6"/><circle cx="81" cy="58" r="5" fill="#F5893C"/><circle cx="93" cy="58" r="5" fill="#F5893C"/></g>'+
      '<g transform="rotate(18 98 58)"><rect x="92" y="34" width="34" height="48" rx="6" fill="#FFF3DF" stroke="#E6D6BB"/>'+
      '<path d="M116 44a12 12 0 1 0 4 16 10 10 0 1 1-4-16z" fill="#F7C64B"/></g>'+
      '</svg>',
    color: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<rect x="46" y="30" width="48" height="52" rx="3" fill="#2E2E36"/>'+
      '<rect x="46" y="40" width="48" height="8" fill="#F7C64B"/>'+
      '<path d="M20 74l26-10 4 8-26 10z" fill="#5AA9E6"/><path d="M18 84l8-3-4-8z" fill="#F5893C"/>'+
      '<circle cx="106" cy="66" r="14" fill="#FFF3DF" stroke="#E6D6BB"/>'+
      '<circle cx="100" cy="62" r="4" fill="#E2544C"/><circle cx="110" cy="62" r="4" fill="#5FBF6B"/><circle cx="105" cy="72" r="4" fill="#5AA9E6"/>'+
      '<path d="M96 96l16-10 4 6-16 10z" fill="#5FBF6B"/>'+
      '</svg>',
    words: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<rect x="18" y="34" width="34" height="34" rx="8" fill="#5FBF6B" transform="rotate(-6 35 51)"/>'+
      '<text x="35" y="60" font-size="20" text-anchor="middle" fill="#fff" font-family="sans-serif">ب</text>'+
      '<rect x="52" y="30" width="34" height="34" rx="8" fill="#F5893C"/>'+
      '<text x="69" y="56" font-size="20" text-anchor="middle" fill="#fff" font-family="sans-serif">ت</text>'+
      '<rect x="86" y="34" width="34" height="34" rx="8" fill="#5AA9E6" transform="rotate(6 103 51)"/>'+
      '<text x="103" y="60" font-size="20" text-anchor="middle" fill="#fff" font-family="sans-serif">ث</text>'+
      '<circle cx="98" cy="80" r="15" fill="none" stroke="#1B3A6B" stroke-width="5"/>'+
      '<path d="M108 91l12 12" stroke="#1B3A6B" stroke-width="6" stroke-linecap="round"/>'+
      '</svg>',
    puzzle: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<path d="M26 30h34v10a7 7 0 1 0 14 0V30h10v34h-8a7 7 0 1 0 0 14h8v14H26V64h8a7 7 0 1 0 0-14h-8z" fill="#5FBF6B"/>'+
      '<path d="M84 64h30v34H84V88a7 7 0 1 1 0-14z" fill="#F5893C"/>'+
      '<circle cx="52" cy="52" r="6" fill="#FFF3DF"/>'+
      '</svg>',
    camel: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<circle cx="112" cy="26" r="11" fill="#F7C64B"/>'+
      '<path d="M18 92c0-26 10-40 26-40 9 0 11 8 18 8s9-8 18-8c16 0 26 14 26 40z" fill="#E0A45C"/>'+
      '<path d="M96 62c0-10 4-16 10-18l4 8c-4 2-6 6-6 12z" fill="#C98A44"/>'+
      '<circle cx="112" cy="40" r="9" fill="#E0A45C"/>'+
      '<circle cx="116" cy="38" r="1.8" fill="#5A3E22"/>'+
      '<path d="M26 92v10M50 92v10M78 92v10M96 92v10" stroke="#8B5E3C" stroke-width="5" stroke-linecap="round"/>'+
      '<path d="M14 66c-4 6-4 14 0 20" stroke="#5FBF6B" stroke-width="6" fill="none" stroke-linecap="round"/>'+
      '<path d="M14 92h-6M14 78h-5" stroke="#5FBF6B" stroke-width="4" stroke-linecap="round"/>'+
      '</svg>',
    choice: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<rect x="34" y="16" width="72" height="60" rx="12" fill="#fff" stroke="#F0A24B" stroke-width="3"/>'+
      '<text x="70" y="58" font-size="36" font-weight="bold" text-anchor="middle" fill="#F5893C" font-family="sans-serif">؟</text>'+
      '<circle cx="26" cy="88" r="10" fill="#5FBF6B"/><path d="M21 88l4 4 7-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'+
      '<circle cx="58" cy="88" r="10" fill="#5AA9E6"/>'+
      '<circle cx="90" cy="88" r="10" fill="#F7C64B"/>'+
      '<circle cx="118" cy="88" r="10" fill="#E2544C"/>'+
      '</svg>',
    star: '<svg viewBox="0 0 140 110" class="gmsvg">'+
      '<path d="M62 22l10 20 22 3-16 15 4 22-20-11-20 11 4-22-16-15 22-3z" fill="#F7C64B" stroke="#E0A62E" stroke-width="2"/>'+
      '<circle cx="56" cy="52" r="3" fill="#1B3A6B"/><circle cx="68" cy="52" r="3" fill="#1B3A6B"/>'+
      '<path d="M58 60q4 5 8 0" stroke="#1B3A6B" stroke-width="2.5" fill="none" stroke-linecap="round"/>'+
      '<circle cx="100" cy="70" r="16" fill="none" stroke="#5AA9E6" stroke-width="5"/>'+
      '<path d="M111 82l13 13" stroke="#5AA9E6" stroke-width="6" stroke-linecap="round"/>'+
      '<path d="M30 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#9B8CE0"/>'+
      '</svg>'
  };

  var GART={
    kabaa:'<svg viewBox="0 0 64 64"><rect x="10" y="18" width="44" height="38" rx="4" fill="#1F1F1F"/><rect x="10" y="28" width="44" height="7" fill="#D9A93C"/><rect x="10" y="29" width="44" height="2" fill="#F3D98F"/><rect x="26" y="39" width="12" height="17" rx="2" fill="#D9A93C"/><rect x="6" y="15" width="52" height="4" rx="2" fill="#3A3A3A"/></svg>',
    masjid:'<svg viewBox="0 0 64 64"><rect x="4" y="46" width="56" height="12" rx="2" fill="#E8DCC0"/><path d="M20 46V34a12 12 0 0 1 24 0v12z" fill="#17724E"/><path d="M32 16c4 3 6 6 6 9H26c0-3 2-6 6-9z" fill="#D9A93C"/><rect x="11" y="30" width="5" height="16" rx="2" fill="#17724E"/><rect x="48" y="30" width="5" height="16" rx="2" fill="#17724E"/><path d="M11 30l2.5-5 2.5 5zM48 30l2.5-5 2.5 5z" fill="#D9A93C"/><rect x="29" y="50" width="6" height="8" rx="2" fill="#B99B5E"/></svg>',
    camel:'<svg viewBox="0 0 64 64"><path d="M6 47h52" stroke="#E0C089" stroke-width="3" stroke-linecap="round"/><path d="M12 45c0-7 5-11 10-11 3 0 4 2 6 2s3-2 6-2c5 0 9 4 9 11z" fill="#D9A93C"/><path d="M38 45V33c0-3 2-5 4-5s4 2 4 5v5" fill="#C99A2E"/><circle cx="47" cy="27" r="5" fill="#D9A93C"/><path d="M17 45v9M25 45v9M35 45v9M43 45v9" stroke="#B8871F" stroke-width="3" stroke-linecap="round"/></svg>',
    palm:'<svg viewBox="0 0 64 64"><path d="M32 58V30" stroke="#8C6B4A" stroke-width="6" stroke-linecap="round"/><path d="M32 31c-8-11-19-13-25-9 9-1 15 3 19 9-10-3-17 0-19 7 9-7 17-5 25 1z" fill="#2E9E6C"/><path d="M32 31c8-11 19-13 25-9-9-1-15 3-19 9 10-3 17 0 19 7-9-7-17-5-25 1z" fill="#17724E"/><circle cx="27" cy="35" r="3" fill="#C99A2E"/><circle cx="37" cy="37" r="3" fill="#C99A2E"/></svg>',
    moon:'<svg viewBox="0 0 64 64"><path d="M40 10a23 23 0 1 0 0 44 26 26 0 0 1 0-44z" fill="#D9A93C"/><circle cx="49" cy="18" r="3" fill="#F3D98F"/><circle cx="55" cy="29" r="2" fill="#F3D98F"/></svg>',
    star:'<svg viewBox="0 0 64 64"><path d="M32 8l7.5 15.5L56 26l-12 11.5L47 54l-15-8.5L17 54l3-16.5L8 26l16.5-2.5z" fill="#D9A93C" stroke="#C99A2E" stroke-width="1.5"/></svg>'
  };
  function vGames(root){
    var list=[
      {id:'match',  t:'توصيل الصورة',   ds:'وصّل الصورة بالاسم', art:GM.match,  tint:'c1'},
      {id:'order',  t:'ترتيب الأحداث',  ds:'رتّب الحكاية',        art:GM.order,  tint:'c2'},
      {id:'memory', t:'لعبة الذاكرة',   ds:'لاقي الأزواج',        art:GM.memory, tint:'c3'},
      {id:'color',  t:'تلوين الكعبة',   ds:'لوّن براحتك',         art:GM.color,  tint:'c4'},
      {id:'choice', t:'اختار الإجابة',  ds:'اختار من الإجابات',   art:GM.choice, tint:'c9'},
      {id:'words',  t:'لعبة الكلمات',   ds:'كوّن الكلمة',        art:GM.words,  tint:'c5'},
      {id:'puzzle', t:'لعبة البازل',    ds:'ركّب الصورة',        art:GM.puzzle, tint:'c6'},
      {id:'camel',  t:'الجمل في الصحراء', ds:'اجمع التمر',        art:GM.camel,  tint:'c7'},
      {id:'star',   t:'البحث عن النجمة', ds:'دوّر على النجمة',    art:GM.star,   tint:'c8'}
    ];
    var pct=Math.min(100,(S.stars/40)*100);
    root.innerHTML=
      '<div class="gmbg"><span class="cl c1"></span><span class="cl c2"></span><span class="cl c3"></span>'+
        '<i class="cf" style="left:6%;top:14%"></i><i class="cf" style="left:88%;top:9%"></i><i class="cf" style="left:46%;top:6%"></i>'+
        '<i class="cf o" style="left:93%;top:38%"></i><i class="cf o" style="left:4%;top:52%"></i><i class="cf" style="left:70%;top:70%"></i>'+
        '<i class="cf o" style="left:12%;top:80%"></i><i class="cf" style="left:90%;top:88%"></i></div>'+
      '<div class="gmwrap">'+
      '<div class="gmhead">'+
        '<div class="gmstar">'+i('star','26px')+'</div>'+
        '<div class="gmt">نجومي</div>'+
        '<div class="gmpill">'+ar(S.stars)+' / '+ar(list.length*3)+'</div>'+
        '<div class="gmbar"><i style="width:'+pct+'%"></i>'+(pct>6?'<b style="right:'+pct+'%"></b>':'')+'</div>'+
      '</div>'+
      '<div class="gmgrid">'+list.map(function(g){
        var done=S.gamesDone[g.id];
        return '<button class="gmcard '+g.tint+(g.soon?' soon':'')+'" '+
          (g.soon?'data-soon="'+g.t+' · قريبًا"':'data-game="'+g.id+'"')+'>'+
          '<div class="gmart"><span class="blob"></span>'+g.art+'</div>'+
          '<div class="gmnm">'+g.t+'</div>'+
          '<div class="gmds">'+g.ds+'</div>'+
          '<span class="gmbtn">'+(g.soon?i('lock','14px'):i('play','14px'))+'</span>'+
          (g.soon?'':'<span class="gmstars'+(done?' on':'')+'">'+(done?'★★★':'☆☆☆')+'</span>')+
        '</button>';
      }).join('')+'</div><div style="height:86px"></div></div>';
  }

  function gChoice(root){
    var qs=shuffle(GAME_CHOICE.slice()).slice(0,6), i=0, score=0, L=['أ','ب','ج','د'];
    function draw(){
      var q=qs[i];
      var opts=shuffle(q.o.map(function(t,k){return {t:t,ok:k===q.a};}));
      root.innerHTML=gHead('اختار الإجابة','<span class="pill" id="ch">'+ar(i+1)+' من '+ar(qs.length)+'</span>')+
        '<div class="qcard" style="margin:0 12px"><div class="qtext">'+esc(q.q)+'</div>'+
        '<div class="opts">'+opts.map(function(o,k){return '<button class="opt" data-ok="'+(o.ok?1:0)+'"><span class="l">'+L[k]+'</span><span>'+esc(o.t)+'</span></button>';}).join('')+'</div>'+
        '<div class="qnote" id="cn">دوس على الإجابة الصح</div></div><div style="height:12px"></div>';
      bind();
    }
    function bind(){
      var done=false;
      root.querySelectorAll('[data-ok]').forEach(function(b){
        b.addEventListener('click',function(){
          if(done) return;
          if(b.getAttribute('data-ok')==='1'){
            b.classList.add('ok'); done=true; score++; sfx('ok');
            el('cn').textContent='صح! ⭐';
            setTimeout(function(){
              i++;
              if(i<qs.length) draw(); else finish();
            },750);
          } else {
            b.classList.add('bad'); sfx('no');
            root.querySelectorAll('[data-ok="1"]')[0].classList.add('ok');
            el('cn').textContent='شوف الإجابة الصح ودوس عليها';
            setTimeout(function(){b.classList.remove('bad');},700);
          }
        });
      });
    }
    function finish(){
      root.innerHTML=gHead('اختار الإجابة','<span class="pill">خلصت</span>')+
        '<div class="qcard" style="margin:0 12px;text-align:center">'+
        '<div style="font-size:42px;line-height:1">⭐</div>'+
        '<div class="qtext" style="margin-top:6px">برافو! جاوبت '+ar(score)+' من '+ar(qs.length)+'</div>'+
        '<button class="btn gold" id="cagain" style="width:100%;margin-top:12px">العب تاني</button>'+
        '<button class="btn" id="cback" style="width:100%;margin-top:8px">رجوع للألعاب</button></div>';
      awardGame('choice');
      el('cagain').addEventListener('click',function(){i=0;score=0;qs=shuffle(GAME_CHOICE.slice()).slice(0,6);draw();});
      el('cback').addEventListener('click',function(){goGames();});
    }
    draw();
  }

  function awardGame(id){ if(!S.gamesDone[id]){S.gamesDone[id]=true;S.stars+=3;save();sfx('win');toast('برافو! +٣ نجوم');} else toast('لعبتها قبل كده'); }
  function shuffle(a){var b=a.slice();for(var i=b.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=b[i];b[i]=b[j];b[j]=t;}return b;}


  /* ================= v17: أربع ألعاب جديدة ================= */
  function gWords(root){
    var pool=shuffle(GAME_WORDS.slice()).slice(0,3), idx=0, pos=0, letters=[];
    function draw(){
      var q=pool[idx]; pos=0; letters=q.w.split('');
      var tiles=shuffle(letters.map(function(ch){return ch;}));
      root.innerHTML=gHead('لعبة الكلمات','<span class="pill" id="wh">'+ar(idx+1)+' من '+ar(pool.length)+'</span>')+
        '<p class="matchhint">'+esc(q.hint)+'</p>'+
        '<div class="wslots" data-word="'+esc(q.w)+'">'+letters.map(function(){return '<span class="wslot"></span>';}).join('')+'</div>'+
        '<div class="wtiles">'+tiles.map(function(ch){return '<button class="wtile" data-ch="'+ch+'">'+ch+'</button>';}).join('')+'</div>'+
        '<div class="wnote" id="wnote">دوس على الحروف بالترتيب</div><div style="height:10px"></div>';
      root.querySelectorAll('.wtile').forEach(function(b){
        b.addEventListener('click',function(){
          if(b.classList.contains('used')) return;
          if(b.getAttribute('data-ch')===letters[pos]){
            b.classList.add('used');
            var sl=root.querySelectorAll('.wslot')[pos]; sl.textContent=letters[pos]; sl.classList.add('on');
            pos++; sfx('ok');
            if(pos===letters.length){ setTimeout(function(){ idx++; if(idx<pool.length) draw(); else finish(); },700); }
          } else { b.classList.add('bad'); sfx('no'); setTimeout(function(){ b.classList.remove('bad'); },420); }
        });
      });
    }
    function finish(){
      awardGame('words');
      root.innerHTML=gHead('لعبة الكلمات','<span class="pill">خلصت</span>')+
        '<div class="qcard" style="margin:0 12px;text-align:center"><div style="font-size:44px">⭐</div>'+
        '<div class="qtext" style="margin-top:6px">برافو! كوّنت '+ar(pool.length)+' كلمات</div>'+
        '<button class="btn gold" id="wagain" style="width:100%;margin-top:12px">العب تاني</button>'+
        '<button class="btn" id="wback" style="width:100%;margin-top:8px">رجوع للألعاب</button></div>';
      el('wagain').addEventListener('click',function(){ pool=shuffle(GAME_WORDS.slice()).slice(0,3); idx=0; draw(); });
      el('wback').addEventListener('click',function(){ goGames(); });
    }
    draw();
  }

  function gPuzzle(root){
    var IMGS=['img/scene-mosque-medina.jpg','img/scene-oasis-well.jpg','img/scene-desert-dawn.jpg','img/hero-kaaba-mosque.jpg'];
    var src=IMGS[Math.floor(Math.random()*IMGS.length)];
    var order=[0,1,2,3,4,5,6,7,8], sel=null, moves=0;
    function solved(){ for(var i=0;i<9;i++){ if(order[i]!==i) return false; } return true; }
    var guard=0; do{ order=shuffle(order); guard++; }while(solved()&&guard<20);
    root.innerHTML=gHead('لعبة البازل','<span class="pill" id="ph">٠ حركة</span>')+
      '<p class="matchhint">دوس على قطعة، وبعدها على القطعة اللي تحل مكانها</p>'+
      '<div class="pzboard" id="pb">'+order.map(function(t,i){
        return '<button class="pzt" data-i="'+i+'" style="background-image:url(\''+src+'\');background-position:'+((t%3)*50)+'% '+((Math.floor(t/3))*50)+'%"></button>';
      }).join('')+'</div>'+
      '<div class="pzref"><img src="'+src+'" alt=""><span>الصورة الأصلية</span></div><div style="height:10px"></div>';
    function paint(b,i){ var t=order[i]; b.style.backgroundPosition=((t%3)*50)+'% '+((Math.floor(t/3))*50)+'%'; }
    root.querySelectorAll('.pzt').forEach(function(b){
      b.addEventListener('click',function(){
        var i=+b.getAttribute('data-i');
        if(sel===null){ sel=i; b.classList.add('sel'); return; }
        if(sel===i){ b.classList.remove('sel'); sel=null; return; }
        var a=root.querySelector('.pzt[data-i="'+sel+'"]');
        var t=order[sel]; order[sel]=order[i]; order[i]=t;
        if(a){ a.classList.remove('sel'); paint(a,sel); }
        paint(b,i); sel=null; moves++; el('ph').textContent=ar(moves)+' حركة'; sfx('ok');
        if(solved()){ setTimeout(finish,600); }
      });
    });
    function finish(){
      awardGame('puzzle');
      root.innerHTML=gHead('لعبة البازل','<span class="pill">خلصت</span>')+
        '<div class="qcard" style="margin:0 12px;text-align:center"><img src="'+src+'" style="width:70%;border-radius:14px;margin:0 auto 8px">'+
        '<div class="qtext">برافو! ركّبت الصورة في '+ar(moves)+' حركة</div>'+
        '<button class="btn gold" id="pagain" style="width:100%;margin-top:12px">العب تاني</button>'+
        '<button class="btn" id="pback" style="width:100%;margin-top:8px">رجوع للألعاب</button></div>';
      el('pagain').addEventListener('click',function(){ go('game','puzzle',false); });
      el('pback').addEventListener('click',function(){ goGames(); });
    }
  }

  function gCamel(root){
    var lane=1, score=0, need=6, items=[], dead=false;
    var DATE='<svg viewBox="0 0 40 40"><ellipse cx="20" cy="22" rx="11" ry="14" fill="#A9642A"/><ellipse cx="20" cy="26" rx="7" ry="8" fill="#C8873F"/><path d="M20 8v4" stroke="#6B3D14" stroke-width="3" stroke-linecap="round"/></svg>';
    var ROCK='<svg viewBox="0 0 40 40"><path d="M8 30l6-14 9-4 9 8-3 12z" fill="#8D8A80"/><path d="M14 16l9-4 3 6-9 4z" fill="#A9A69B"/></svg>';
    root.innerHTML=gHead('الجمل في الصحراء','<span class="pill" id="cmh">٠ من ٦</span>')+
      '<p class="matchhint">دوس على العمود اللي فيه التمر قبل ما يوصل الأرض</p>'+
      '<div class="camelfield" id="cf"><div class="camelsky"></div>'+
        '<div class="camelsand"></div>'+
        '<div class="camelme" id="cm">'+GART.camel+'</div></div><div style="height:10px"></div>';
    var cf=el('cf');
    function place(){ var c=el('cm'); if(c) c.style.left=((lane+0.5)/3*100)+'%'; }
    place();
    cf.addEventListener('click',function(e){
      if(dead) return;
      var r=cf.getBoundingClientRect(); var x=(e.clientX-r.left)/r.width;
      lane=Math.max(0,Math.min(2,Math.floor(x*3))); place();
    });
    function spawn(){
      if(dead) return;
      var col=Math.floor(Math.random()*3), rock=Math.random()<0.32;
      var d=document.createElement('div'); d.className='citem'; d.innerHTML=rock?ROCK:DATE;
      d.style.left=((col+0.5)/3*100)+'%'; d.style.top='-10%';
      cf.appendChild(d); items.push({el:d,col:col,y:-10,rock:rock});
    }
    var iv=setInterval(function(){
      if(dead) return;
      if(!document.body.contains(cf)){ dead=true; clearInterval(iv); clearInterval(sp); return; }
      for(var k=0;k<items.length;k++){ items[k].y+=2.6; items[k].el.style.top=items[k].y+'%'; }
      for(var i=items.length-1;i>=0;i--){
        var it=items[i];
        if(it.y>78 && it.y<100){
          if(it.col===lane){
            if(it.rock){ it.el.classList.add('bad'); }
            else { score++; el('cmh').textContent=ar(score)+' من '+ar(need); sfx('ok'); it.el.classList.add('good'); }
            setTimeout(function(e){ if(e&&e.parentNode) e.parentNode.removeChild(e); }.bind(null,it.el),220);
            items.splice(i,1);
          } else if(it.y>100){
            if(it.el.parentNode) it.el.parentNode.removeChild(it.el); items.splice(i,1);
          }
        } else if(it.y>=100){ if(it.el.parentNode) it.el.parentNode.removeChild(it.el); items.splice(i,1); }
      }
      if(score>=need) finish();
    },80);
    var sp=setInterval(spawn,850);
    function finish(){
      if(dead) return;
      dead=true; clearInterval(iv); clearInterval(sp);
      awardGame('camel');
      root.innerHTML=gHead('الجمل في الصحراء','<span class="pill">خلصت</span>')+
        '<div class="qcard" style="margin:0 12px;text-align:center"><div style="font-size:44px">🐪</div>'+
        '<div class="qtext">برافو! الجمل جمع '+ar(score)+' تمرات</div>'+
        '<button class="btn gold" id="cagain2" style="width:100%;margin-top:12px">العب تاني</button>'+
        '<button class="btn" id="cback2" style="width:100%;margin-top:8px">رجوع للألعاب</button></div>';
      el('cagain2').addEventListener('click',function(){ go('game','camel',false); });
      el('cback2').addEventListener('click',function(){ goGames(); });
    }
  }

  function gStar(root){
    var sx=18+Math.random()*64, sy=22+Math.random()*56, tries=0, found=false;
    root.innerHTML=gHead('البحث عن النجمة','<span class="pill" id="sh">٠ محاولة</span>')+
      '<p class="matchhint">النجمة دي مخفية في الصورة — دوس في المكان اللي تحس إنها فيه</p>'+
      '<div class="starq">'+GART.star+'<span>شكل النجمة اللي بتدوّر عليها</span></div>'+
      '<div class="starfield" id="sf"><img src="img/scene-night-stars.jpg" alt="">'+
      '<span class="hiddenstar" id="hstar" style="left:'+sx+'%;top:'+sy+'%">'+GART.star+'</span></div>'+
      '<div class="wnote" id="snote">دوس على الصورة</div><div style="height:10px"></div>';
    var sf=el('sf');
    sf.addEventListener('click',function(e){
      if(found) return;
      var r=sf.getBoundingClientRect();
      var x=((e.clientX-r.left)/r.width)*100, y=((e.clientY-r.top)/r.height)*100;
      var d=Math.sqrt(Math.pow(x-sx,2)+Math.pow(y-sy,2));
      tries++; el('sh').textContent=ar(tries)+' محاولة';
      if(d<8){ found=true; el('hstar').classList.add('on'); el('snote').textContent='لقيتها! ⭐'; sfx('win'); setTimeout(finish,900); return; }
      var msg = d<16?'سخنت جدًا 🔥': d<26?'دفيت 🔆': d<38?'قربت شوية':'بردت ❄️';
      el('snote').textContent=msg; sfx(d<16?'ok':'no');
    });
    function finish(){
      awardGame('star');
      root.innerHTML=gHead('البحث عن النجمة','<span class="pill">خلصت</span>')+
        '<div class="qcard" style="margin:0 12px;text-align:center"><div style="font-size:44px">⭐</div>'+
        '<div class="qtext">لقيت النجمة في '+ar(tries)+' محاولة</div>'+
        '<button class="btn gold" id="sagain" style="width:100%;margin-top:12px">العب تاني</button>'+
        '<button class="btn" id="sback" style="width:100%;margin-top:8px">رجوع للألعاب</button></div>';
      el('sagain').addEventListener('click',function(){ go('game','star',false); });
      el('sback').addEventListener('click',function(){ goGames(); });
    }
  }

  function vGame(root,id){
    if(id==='order') return gOrder(root);
    if(id==='match') return gMatch(root);
    if(id==='color') return gColor(root);
    if(id==='memory') return gMemory(root);
    if(id==='choice') return gChoice(root);
    if(id==='words') return gWords(root);
    if(id==='puzzle') return gPuzzle(root);
    if(id==='camel') return gCamel(root);
    if(id==='star') return gStar(root);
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
          if(next===GAME_ORDER.length){awardGame('order');setTimeout(function(){goGames();},800);} }
        else {b.classList.add('bad');sfx('no');setTimeout(function(){b.classList.remove('bad');},350);}
      });
    });
  }

  function gMatch(root){
    var pics=shuffle(GAME_MATCH), names=shuffle(GAME_MATCH), sel=null, ok=0;
    var tiles=shuffle(pics.map(function(p){return {t:'pic',id:p.id};})
      .concat(names.map(function(p){return {t:'nm',id:p.id,name:p.name};})));
    root.innerHTML=gHead('توصيل الصورة','<span class="pill" id="mh">٠ من ٤</span>')+
      '<p class="matchhint">دوس على الصورة، وبعدها دوس على اسمها</p>'+
      '<div class="grid2">'+tiles.map(function(t){
        return t.t==='pic'
          ? '<button class="gcard pic" data-pic="'+t.id+'"><span class="ico">'+(GART[t.id]||'')+'</span></button>'
          : '<button class="gcard nm" data-nm="'+t.id+'"><span class="nm">'+esc(t.name)+'</span></button>';
      }).join('')+'</div><div style="height:12px"></div>';
    root.querySelectorAll('[data-pic]').forEach(function(b){
      b.addEventListener('click',function(){ if(b.classList.contains('ok')) return;
        root.querySelectorAll('[data-pic]').forEach(function(x){x.classList.remove('sel');});
        b.classList.add('sel'); sel=b.getAttribute('data-pic'); });
    });
    root.querySelectorAll('[data-nm]').forEach(function(b){
      b.addEventListener('click',function(){
        if(b.classList.contains('ok')) return;
        if(!sel){toast('اختار صورة الأول');return;}
        if(b.getAttribute('data-nm')===sel){
          var pic=root.querySelector('[data-pic="'+sel+'"]');
          b.classList.add('ok'); if(pic){pic.classList.add('ok');pic.classList.remove('sel');}
          sel=null;ok++;el('mh').textContent=ar(ok)+' من ٤';sfx('ok');
          if(ok===4){awardGame('match');setTimeout(function(){goGames();},800);} }
        else {b.classList.add('bad');sfx('no');setTimeout(function(){b.classList.remove('bad');},420);}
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
    el('cdone').addEventListener('click',function(){awardGame('color');toast('برافو! التلوين خلص ✓');setTimeout(function(){goGames();},600);});
  }

  function gMemory(root){
    var cards=shuffle(GAME_MEMORY.concat(GAME_MEMORY)), open=[], found=0, busy=false;
    root.innerHTML=gHead('لعبة الذاكرة','<span class="pill" id="mh">٠ من ٦</span>')+
      '<p class="matchhint">دوس على الكارت وشوف الصورة، ولاقي زوجها</p>'+
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:0 12px">'+
      cards.map(function(s){return '<button class="mem" data-s="'+s+'">'+(GART[s]||'')+'</button>';}).join('')+
      '</div><div style="height:8px"></div>';
    root.querySelectorAll('.mem').forEach(function(b){
      b.addEventListener('click',function(){
        if(busy||b.dataset.flip||b.dataset.pair) return;
        b.dataset.flip='1'; b.classList.add('open'); open.push(b);
        if(open.length===2){ busy=true; var a=open[0],c=open[1];
          if(a.dataset.s===c.dataset.s){ a.dataset.pair=c.dataset.pair='1';
            a.classList.add('pair'); c.classList.add('pair');
            open=[];busy=false;found++;el('mh').textContent=ar(found)+' من ٦';sfx('ok');
            if(found===6){awardGame('memory');setTimeout(function(){goGames();},800);} }
          else { setTimeout(function(){[a,c].forEach(function(x){delete x.dataset.flip;x.classList.remove('open');});open=[];busy=false;},650); }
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
        '<div class="nm">'+esc(e.title)+'</div><div class="ds dsgold">'+(best?stars(best):'لسه ما بدأتش')+'</div></div>';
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

  function removeSaved(id){
    try{ if(hasNative()) NativeDl.delete(id); else idbDel(id); }catch(e){}
    LOCAL[id]=false; delete OBJURL[id];
    toast('اتمسحت من المحفوظات');
  }

  function vSaved(root){
    var list=savedEpisodes(), total=0;
    list.forEach(function(e){ total += nativeSize(e) || (e.catSize||0); });
    root.innerHTML=pageHead('المحفوظات', i('download','12px')+' '+ar(list.length)+' حلقة')+
      '<div class="card svsum"><div class="svbig">'+i('download','20px')+'</div>'+
      '<div style="flex:1"><div class="k">'+(list.length?ar(list.length)+' حلقة محفوظة على الجهاز':'مفيش حلقات محفوظة')+'</div>'+
      '<div class="m">'+(list.length? fmtSize(total)+' · بتشتغل من غير نت':'نزّل أي حلقة وهتلاقيها هنا')+'</div></div>'+
      (list.length?'<button class="btn" id="svClear">مسح الكل</button>':'')+'</div>'+
      (list.length?
        '<div class="svlist">'+list.map(function(e){
          var bnd=!!(e.bundled && !e.remoteUrl && !LOCAL[e.id]), sz=nativeSize(e);
          return '<div class="svrow"><img class="svp" src="'+e.poster+'" alt="">'+
            '<div class="svt"><div class="k">'+esc(e.title)+'</div>'+
            '<div class="m">الحلقة '+ar(e.num)+' · '+(bnd?'مع التطبيق':fmtSize(sz))+' · بدون نت</div></div>'+
            '<button class="svplay" data-open="'+e.id+'">'+i('play','15px')+'</button>'+
            (bnd?'':'<button class="svdel" data-svdel="'+e.id+'">'+i('trash','15px')+'</button>')+
            '</div>';
        }).join('')+'</div>'
        : '<div class="svempty"><div class="svico">'+i('download','34px')+'</div>'+
          '<div class="k">مفيش حلقات محفوظة لسه</div>'+
          '<div class="m">نزّل أي حلقة من شاشة الحلقات، وهتلاقيها هنا وتشتغل من غير نت.</div>'+
          '<button class="btn gold" data-go="episodes" style="margin-top:10px">روح للحلقات</button></div>')+
      '<div style="height:14px"></div>';
    var sc=el('svClear');
    if(sc) sc.addEventListener('click',function(){ dlClearAll(); go('saved'); });
  }

  function vSettings(root){
    if(S.kidLock && !settingsUnlocked){
      needPin(function(){ settingsUnlocked=true; render(); });
    }
    var lims=[0,15,30,45,60];
    root.innerHTML=pageHead('الإعدادات','')+
      '<div class="verline" style="text-align:center;font-size:11.5px;color:var(--muted);padding:2px 0 8px"><span data-ver>نسخة التطبيق '+ar(APP_CODE)+' · واجهة '+ar(bundleVer())+'</span></div>'+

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
    var t=ev.target.closest('[data-dl],[data-tab],[data-go],[data-open],[data-fav],[data-quiz],[data-game],[data-back],[data-night],[data-soon],[data-ask],[data-lim],[data-lock],[data-off],[data-age],[data-save],[data-share],[data-svdel],[data-redl],#dlClear,#dlManage');
    if(!t) return;
    if(t.hasAttribute('data-back')){window.appBack();return;}
    if(t.hasAttribute('data-share')){toast('المشاركة جاية قريبًا');return;}
    if(t.hasAttribute('data-soon')){toast(t.getAttribute('data-soon')+' جاية قريبًا إن شاء الله');return;}
    if(t.hasAttribute('data-tab')){go(t.getAttribute('data-tab'),null);return;}
    if(t.hasAttribute('data-fav')){ev.stopPropagation();var id=t.getAttribute('data-fav'),k=S.fav.indexOf(id);
      if(k>=0){S.fav.splice(k,1);toast('شيلناها من المفضلة');}else{S.fav.push(id);toast('اتحفظت في المفضلة ♥');}
      save();render();return;}
    if(t.hasAttribute('data-ask')){var aid=t.getAttribute('data-ask');
      if(!S.asked[aid]){S.asked[aid]=true;S.stars+=1;save();sfx('win');toast('برافو! +١ نجمة');render();}return;}
    if(t.hasAttribute('data-dl')){ var did=t.getAttribute('data-dl'); var dep=findEp(did); if(dep) dlOne(dep); return; }
    if(t.hasAttribute('data-open')){var eid=t.getAttribute('data-open'),ep=findEp(eid);
      if(ep&&!unlocked(ep)){toast('افتحها لما تجمع '+ar(ep.need)+' نجوم');return;}
      go('episode',eid);return;}
    if(t.hasAttribute('data-quiz')){Q=null;go('quizrun',t.getAttribute('data-quiz'));return;}
    if(t.hasAttribute('data-game')){go('game',t.getAttribute('data-game'));return;}
    if(t.hasAttribute('data-go')){go(t.getAttribute('data-go'),null);return;}
    if(t.hasAttribute('data-lim')){needPin(function(){S.limit=parseInt(t.getAttribute('data-lim'),10);save();render();toast(S.limit?'الوقت: '+ar(S.limit)+' دقيقة':'بدون حد');});return;}
    if(t.hasAttribute('data-lock')){var tog=function(){S.kidLock=!S.kidLock;save();render();toast(S.kidLock?'قفل الأطفال شغال':'قفل الأطفال مقفول');}; if(settingsUnlocked) tog(); else needPin(tog); return;}
    if(t.hasAttribute('data-svdel')){ removeSaved(t.getAttribute('data-svdel')); render(); return; }
    if(t.hasAttribute('data-redl')){ var rid=t.getAttribute('data-redl'), rep=findEp(rid);
      if(rep){ try{ if(hasNative()) NativeDl.delete(rid); else idbDel(rid); }catch(e){}
        LOCAL[rid]=false; delete OBJURL[rid]; toast('بننزّل الحلقة من جديد…'); dlOne(rep); }
      return; }
    if(t.hasAttribute('data-off')){S.offline=!S.offline;save();render();toast(S.offline?'التشغيل بدون نت شغال':'مقفول');return;}
    if(t.hasAttribute('data-night')){S.theme=S.theme==='night'?'day':'night';document.body.classList.toggle('night',S.theme==='night');save();render();return;}
    if(t.hasAttribute('data-age')){S.age=t.getAttribute('data-age');save();render();return;}
    if(t.id==='dlClear'){ dlClearAll(); return; }
    if(t.id==='dlManage'){ go('saved'); return; }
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
  localLoad().then(function(){ nativeScan(true); render(); }).catch(function(){ nativeScan(true); render(); });
  if(S.limit>0 && (S.usedSec||0)>=S.limit*60) showLock();
  var h=location.hash||'';
  if(h.indexOf('shot')>=0) document.body.classList.add('noanim');
  if(h.indexOf('night')>=0){S.theme='night';document.body.classList.add('night');}
  var m=h.match(/v=([a-z]+)(?:&id=([a-z0-9]+))?/);
  if(m){view=m[1];param=m[2]||null;}
  try{ render(); }
  catch(err){ try{ bootFail(err); }catch(e){} }
  window.addEventListener('error',function(ev){ try{ if(document.getElementById('boot') && document.getElementById('boot').style.display!=='none') bootFail(ev.error||ev.message); }catch(e){} });
  // التطبيق بيسأل عن نسخة المحتوى لوحده كل ما يفتح
  setTimeout(function(){ fetchCatalog().then(function(n){ if(n){ render(); } }).catch(function(){}); }, 600);
  setTimeout(checkAppUpdate, 900);
})();
