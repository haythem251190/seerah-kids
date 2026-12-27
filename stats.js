/* ============================================================
   stats.js — عدّاد الاستخدام والتحميل لتطبيقات H
   وحدة واحدة مشتركة، من غير أي مكتبات.
   ------------------------------------------------------------
   الاستخدام في أي تطبيق:
     Stats.setup({app:'seerah', ns:'hseerah', repo:'seerah-app', match:'\\.apk$'});
     Stats.boot();                                  // أول ما التطبيق يفتح
     Stats.render(document.getElementById('adStats')); // جوّه لوحة الأدمن
   ============================================================ */
(function (global) {
  'use strict';

  var API = 'https://abacus.jasoncameron.dev';
  var GH  = 'https://api.github.com';
  var CFG = null;
  var DRAWN = false;

  /* ---------- إعداد ---------- */
  function setup(o) {
    CFG = { app: 'app', ns: 'happ', owner: 'haythem251190', repo: '', match: null, days: 7, title: 'الإحصائيات' };
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) CFG[k] = o[k];
    if (typeof CFG.match === 'string' && CFG.match) CFG.match = new RegExp(CFG.match);
    return CFG;
  }

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
      return v;
    } catch (e) { return null; }
  }

  /* ---------- أرقام عربية ---------- */
  var AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function digits(s) { return String(s).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function fmt(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var s = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u066C');
    return digits(s);
  }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function dayStr(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }

  /* ---------- شبكة ---------- */
  function get(url, ms) {
    return new Promise(function (res, rej) {
      var done = false, ctl = null, t = null;
      function ok(v) { if (done) return; done = true; clearTimeout(t); res(v); }
      function no(e)  { if (done) return; done = true; clearTimeout(t); rej(e); }
      try {
        if (global.AbortController) ctl = new AbortController();
        t = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} no(new Error('timeout')); }, ms || 6000);
        fetch(url, {
          cache: 'no-store',
          signal: ctl ? ctl.signal : undefined,
          headers: { 'Accept': 'application/json' }
        }).then(function (r) {
          if (r.status === 404) return ok(null);
          if (!r.ok) throw new Error('http ' + r.status);
          return r.json().then(ok);
        }).catch(no);
      } catch (e) { no(e); }
    });
  }

  function hit(name)  { return get(API + '/hit/' + CFG.ns + '/' + encodeURIComponent(name)).then(function (j) { return j ? (j.value === undefined ? 1 : j.value) : null; }); }
  function read(name) { return get(API + '/get/' + CFG.ns + '/' + encodeURIComponent(name)).then(function (j) { return j ? (j.value || 0) : 0; }); }

  /* ---------- الإرسال: مرة عند التثبيت، ومرة كل يوم ---------- */
  var BOOT = null;

  function boot() {
    if (!CFG) return Promise.resolve();
    try { if (navigator.onLine === false) return Promise.resolve(); } catch (e) {}

    var kInst = 'st.' + CFG.app + '.inst';
    var kDay  = 'st.' + CFG.app + '.day';
    var jobs = [];

    if (!ls(kInst)) {
      jobs.push(hit('installs').then(function (v) { if (v !== null) ls(kInst, '1'); }));
    }
    var d = dayStr(new Date());
    if (ls(kDay) !== d) {
      jobs.push(hit('active-' + d).then(function (v) { if (v !== null) ls(kDay, d); }));
    }
    BOOT = Promise.all(jobs).catch(function () {});
    return BOOT;
  }

  /* ---------- التحميلات من جيت هَب ---------- */
  function downloads(fresh) {
    if (!CFG.repo) return Promise.resolve(null);
    var ck = 'st.' + CFG.app + '.dl';
    if (!fresh) {
      try {
        var c = JSON.parse(ls(ck) || 'null');
        if (c && c.n !== undefined && (Date.now() - c.at) < 600000) return Promise.resolve(c);
      } catch (e) {}
    }
    return get(GH + '/repos/' + CFG.owner + '/' + CFG.repo + '/releases?per_page=100', 9000).then(function (rel) {
      if (!rel || !rel.length) return null;
      var n = 0, i, j, a, as;
      for (i = 0; i < rel.length; i++) {
        as = rel[i].assets || [];
        for (j = 0; j < as.length; j++) {
          a = as[j];
          if (!CFG.match || CFG.match.test(a.name)) n += (a.download_count || 0);
        }
      }
      var out = { n: n, at: Date.now() };
      ls(ck, JSON.stringify(out));
      return out;
    });
  }

  /* ---------- قراءة كل الأرقام ---------- */
  function load(fresh) {
    var wait = BOOT ? BOOT.catch(function () {}) : Promise.resolve();
    return wait.then(function () {
    var now = new Date(), days = [], i;
    for (i = 0; i < CFG.days; i++) days.push(read('active-' + dayStr(new Date(now.getTime() - i * 86400000))));
    return Promise.all([downloads(fresh), read('installs')].concat(days));
    }).then(function (r) {
      var daily = r.slice(2), week = 0;
      for (var j = 0; j < daily.length; j++) week += (daily[j] || 0);
      return {
        dl: r[0] ? r[0].n : null,
        dlAt: r[0] ? r[0].at : null,
        inst: r[1],
        today: r[2],
        week: week,
        days: daily,
        at: Date.now()
      };
    });
  }

  /* ---------- الشكل ---------- */
  var CSS =
    '.stx{border-top:1px solid rgba(210,169,79,.28);margin-top:14px;padding-top:10px;direction:rtl;font-family:inherit}' +
    '.stx-h{font-size:12.5px;font-weight:600;color:var(--ink,#0F3D2E);margin:0 0 8px;display:flex;justify-content:space-between;align-items:center}' +
    '.stx-h button{background:none;border:0;font-family:inherit;font-size:11px;color:var(--gold,#B8912F);cursor:pointer;padding:4px}' +
    '.stx-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '.stx-c{background:rgba(210,169,79,.10);border:1px solid rgba(210,169,79,.22);border-radius:12px;padding:10px 8px;text-align:center}' +
    '.stx-c b{display:block;font-size:19px;font-weight:700;color:var(--ink,#0F3D2E);line-height:1.25}' +
    '.stx-c span{display:block;font-size:11px;color:var(--ink2,#5F7168);margin-top:2px}' +
    '.stx-f{font-size:10.5px;color:var(--ink2,#5F7168);margin-top:7px;line-height:1.7}' +
    'html[data-theme="dark"] .stx-h{color:#F2E9D4}' +
    'html[data-theme="dark"] .stx-c b{color:#F2E9D4}' +
    'html[data-theme="dark"] .stx-c span,html[data-theme="dark"] .stx-f{color:#A79C82}' +
    'html[data-theme="dark"] .stx-c{background:rgba(210,169,79,.08)}';

  function styleOnce() {
    if (document.getElementById('stx-css')) return;
    var s = document.createElement('style');
    s.id = 'stx-css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function el(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return d.firstChild;
  }

  function cell(v, label) {
    return '<div class="stx-c"><b>' + fmt(v) + '</b><span>' + label + '</span></div>';
  }

  function render(target, opts) {
    if (!CFG || !target) return;
    styleOnce();
    var box = el(
      '<div class="stx">' +
        '<div class="stx-h"><span>' + (CFG.title || 'الإحصائيات') + '</span>' +
          '<button type="button" class="stx-r">تحديث</button></div>' +
        '<div class="stx-g">' +
          cell(null, 'تحميل') + cell(null, 'تثبيت') + cell(null, 'فتحوا النهاردة') + cell(null, 'آخر ٧ أيام') +
        '</div>' +
        '<div class="stx-f">بيتحسب</div>' +
      '</div>'
    );
    target.innerHTML = '';
    target.appendChild(box);
    DRAWN = true;

    var grid = box.querySelector('.stx-g');
    var foot = box.querySelector('.stx-f');
    var btn = box.querySelector('.stx-r');

    function paint(fresh) {
      btn.textContent = '…';
      load(fresh).then(function (r) {
        var c = grid.children;
        c[0].firstChild.textContent = fmt(r.dl);
        c[1].firstChild.textContent = fmt(r.inst);
        c[2].firstChild.textContent = fmt(r.today);
        c[3].firstChild.textContent = fmt(r.week);
        var when = '';
        try { when = new Date(r.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); } catch (e) { when = ''; }
        foot.textContent = 'آخر تحديث ' + when + ' · التحميلات من جيت هَب، والاستخدام من عدّاد مجهول من غير أي بيانات شخصية.';
        btn.textContent = 'تحديث';
      }).catch(function () {
        foot.textContent = 'مش قادر أوصل بالأرقام دلوقتي — جرّب تاني لما النت يرجع.';
        btn.textContent = 'تحديث';
      });
    }

    btn.onclick = function (e) { e.preventDefault(); paint(true); };
    paint(false);
  }

  global.Stats = {
    setup: setup,
    boot: boot,
    load: load,
    render: render,
    fmt: fmt,
    _cfg: function () { return CFG; }
  };
})(window);
