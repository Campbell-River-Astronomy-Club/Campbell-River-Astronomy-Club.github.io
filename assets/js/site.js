/* Campbell River Astronomy Club: shared site script.
   Handles the menu, accessibility settings, the SCODE splash, and the live sky widgets.
   Nothing here sets cookies. Settings are kept in this browser's localStorage only. */
(function(){
'use strict';
var $ = function(s, r){ return (r||document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };
var store = {
  get: function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
  set: function(k,v){ try{ localStorage.setItem(k,v); }catch(e){} },
  del: function(k){ try{ localStorage.removeItem(k); }catch(e){} }
};

/* ---------------- accessibility settings ---------------- */
var A11Y_KEY = 'crac-a11y';
var defaults = {text:'base', contrast:false, dark:false, night:false, motion:false, font:false, links:false};
var prefs = Object.assign({}, defaults);
try{ Object.assign(prefs, JSON.parse(store.get(A11Y_KEY) || '{}')); }catch(e){}
if(store.get('ingress-night') === '1') prefs.night = true;

function applyPrefs(){
  var h = document.documentElement;
  h.classList.toggle('a11y-text-lg', prefs.text === 'lg');
  h.classList.toggle('a11y-text-xl', prefs.text === 'xl');
  h.classList.toggle('a11y-contrast', !!prefs.contrast);
  h.classList.toggle('a11y-dark', !!prefs.dark && !prefs.contrast);
  h.classList.toggle('night', !!prefs.night);
  h.classList.toggle('a11y-motion', !!prefs.motion);
  h.classList.toggle('a11y-font', !!prefs.font);
  h.classList.toggle('a11y-links', !!prefs.links);
  store.set('ingress-night', prefs.night ? '1' : '0');
  var nb = document.getElementById('nightBtn');
  if(nb) nb.setAttribute('aria-pressed', String(!!prefs.night));
}
function savePrefs(){ store.set(A11Y_KEY, JSON.stringify(prefs)); applyPrefs(); syncPanel(); }
applyPrefs();

function syncPanel(){
  $$('.c-seg button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.text === prefs.text)); });
  $$('.c-toggle').forEach(function(b){ b.setAttribute('aria-pressed', String(!!prefs[b.dataset.pref])); });
}

document.addEventListener('DOMContentLoaded', function(){
  var panel = $('#c-a11y'), btn = $('#c-a11y-btn');
  if(panel && btn){
    syncPanel();
    var close = function(){ panel.classList.remove('open'); btn.setAttribute('aria-expanded','false'); };
    btn.addEventListener('click', function(){
      var open = !panel.classList.contains('open');
      panel.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open));
      if(open){ var f = panel.querySelector('button'); if(f) f.focus(); }
    });
    $$('.c-seg button', panel).forEach(function(b){ b.addEventListener('click', function(){ prefs.text = b.dataset.text; savePrefs(); }); });
    $$('.c-toggle', panel).forEach(function(b){ b.addEventListener('click', function(){ prefs[b.dataset.pref] = !prefs[b.dataset.pref]; savePrefs(); }); });
    var reset = $('#c-a11y-reset'); if(reset) reset.addEventListener('click', function(){ prefs = Object.assign({}, defaults); savePrefs(); });
    var x = $('#c-a11y-close'); if(x) x.addEventListener('click', function(){ close(); btn.focus(); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && panel.classList.contains('open')){ close(); btn.focus(); } });
    document.addEventListener('click', function(e){ if(panel.classList.contains('open') && !panel.contains(e.target) && !btn.contains(e.target)) close(); });
  }
  // Ingress planner's own red light button stays in sync with the site setting
  var nb = document.getElementById('nightBtn');
  if(nb){ nb.addEventListener('click', function(){ setTimeout(function(){ prefs.night = document.documentElement.classList.contains('night'); store.set(A11Y_KEY, JSON.stringify(prefs)); syncPanel(); }, 0); }); }

  // mobile menu
  var mb = $('#c-menu-btn'), nav = $('#c-nav');
  if(mb && nav){
    mb.addEventListener('click', function(){ var o = !nav.classList.contains('open'); nav.classList.toggle('open', o); mb.setAttribute('aria-expanded', String(o)); });
  }

  // SCODE splash, once per visit (Project Ingress pages run their own)
  var sp = document.getElementById('splash');
  if(sp && !document.body.hasAttribute('data-own-splash')){
    var seen = false;
    try{ seen = sessionStorage.getItem('scode-splash') === '1'; sessionStorage.setItem('scode-splash','1'); }catch(e){}
    if(seen || prefs.motion){ sp.remove(); }
    else{
      var hide = function(){ sp.classList.add('hide'); setTimeout(function(){ sp.remove(); }, 500); };
      sp.addEventListener('click', hide);
      setTimeout(hide, 1300);
    }
  }

  // year in footer
  $$('[data-year]').forEach(function(el){ el.textContent = new Date().getFullYear(); });

  initEmbeds(); initForms(); initGallery(); initAccount(); sendQueued();
  if(window.Astronomy){ initTonight(); initSkyEvents(); initScore(); initWeek(); }
  initWeather(); initAlerts(); initAurora();
  initSiteSearch();
  initLive();
});

/* ---------------- site search (v3.1): loads assets/js/search.js the first time it is opened ---------------- */
function initSiteSearch(){
  var btn = document.getElementById('c-search-btn'), me = document.querySelector('script[src*="assets/js/site.js"]'), loading = false; if(!btn || !me || !window.HTMLDialogElement){ if(btn) btn.hidden = true; return; }
  var open = function(){
    if(window.cracSearch) return window.cracSearch.open(btn); if(loading) return; loading = true;
    var s = document.createElement('script'); s.src = me.getAttribute('src').replace('site.js', 'search.js');
    s.onload = function(){ loading = false; window.cracSearch.open(btn); }; s.onerror = function(){ loading = false; s.remove(); }; document.head.appendChild(s);
  };
  btn.addEventListener('click', open);
  document.addEventListener('keydown', function(e){
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]')) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')){ e.preventDefault(); open(); }
  });
}

/* ---------------- click-to-load embeds (privacy: Google only loads when asked) ---------------- */
function initEmbeds(){
  $$('[data-embed]').forEach(function(box){
    var b = box.querySelector('button');
    if(!b) return;
    b.addEventListener('click', function(){
      var f = document.createElement('iframe');
      f.src = box.dataset.embed; f.title = box.dataset.title || 'Embedded content';
      f.className = 'embed'; f.style.height = (box.dataset.height || 640) + 'px'; f.loading = 'lazy';
      f.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
      box.replaceWith(f);
    });
  });
}

/* ---------------- forms ----------------
   Submissions go to the club's Google Apps Script (saves to the club's Google Sheet,
   emails a confirmation from the club Gmail and notifies the organizers).
   Until that address is set, messages go through Formspree instead. */
var FORMS_URL = 'https://script.google.com/macros/s/AKfycbxnbh2TzbwwaOri6SV5uH1Fr7qXkY2YN0Zg9gray5BaDXpfmNkDYLvaKwbiKScmNRuHMQ/exec';
var FALLBACK_URL = 'https://formspree.io/f/xaeyblgb';
function formBody(form){
  var fd = new FormData(form), out = new URLSearchParams(), seen = {};
  fd.forEach(function(v, k){ if(typeof v !== 'string') return; if(seen[k] !== undefined){ seen[k] += ', ' + v; } else { seen[k] = v; } });
  Object.keys(seen).forEach(function(k){ out.append(k, seen[k]); });
  return out;
}
window.cracSubmit = function(form){
  var body = formBody(form), formName = body.get('form') || 'contact';
  var backup = function(){ return fetch(FALLBACK_URL, {method:'POST', body:formBody(form), headers:{'Accept':'application/json'}}).then(function(r){ if(!r.ok) throw new Error('failed'); return {ok:true}; }); };
  var appsScript = function(){
    if(!FORMS_URL) return backup();
    return fetch(FORMS_URL, {method:'POST', body:body}).then(function(r){ return r.json(); }).then(function(j){
      if(!j.ok){ var e = new Error(j.error || 'failed'); e.user = true; throw e; }
      return j;
    }).catch(function(err){ if(err && err.user) throw err; return backup(); });
  };
  return findServer().then(function(s){
    if(s.mode === 'none') return appsScript();          // club server not set up yet
    if(s.mode === 'down'){
      var data = {}; body.forEach(function(v, k){ data[k] = v; }); data.queued_at = new Date().toISOString();
      var q = queueRead(); q.push({form:formName, data:data}); queueWrite(q);
      return {ok:true, queued:true};
    }
    return fetch(s.url + '/api/forms/' + formName, {method:'POST', body:body}).then(function(r){ return r.json(); }).then(function(j){
      if(!j.ok){ var e = new Error(j.error || 'failed'); e.user = true; throw e; }
      return j;
    });
  });
};
/* ---------------- club server (v2.7) ----------------
   The club's own server runs in Campbell River from about 7 AM to 11 PM. Its current
   address is published in server.json. Forms and member accounts use it; when it is
   off, forms are saved on this device and sent automatically next time. */
var SERVER = {p: null};
var QUEUE_KEY = 'crac-form-queue', SESSION_KEY = 'crac-session';
function rootPath(){ var l = document.querySelector('link[href*="site.css"]'); return l ? (l.getAttribute('href').match(/^(\.\.\/)*/) || [''])[0] : ''; }
function withTimeout(p, ms){ return new Promise(function(res, rej){ var t = setTimeout(function(){ rej(new Error('timeout')); }, ms); p.then(function(v){ clearTimeout(t); res(v); }, function(e){ clearTimeout(t); rej(e); }); }); }
// Resolves to {mode:'none'} (no server published yet), {mode:'up', url} or {mode:'down'}.
function findServer(){
  if(SERVER.p) return SERVER.p;
  SERVER.p = fetch(rootPath() + 'server.json?t=' + Date.now(), {cache:'no-store'}).then(function(r){
    if(!r.ok) return {mode:'none'};
    return r.json().then(function(j){
      if(!j || !j.url) return {mode:'none'};
      var url = String(j.url).replace(/\/$/, '');
      return withTimeout(fetch(url + '/api/health', {cache:'no-store'}), 3000).then(function(h){ return h.ok ? {mode:'up', url:url} : {mode:'down'}; }, function(){ return {mode:'down'}; });
    });
  }).catch(function(){ return {mode:'none'}; });
  return SERVER.p;
}
function api(path, opts){
  return findServer().then(function(s){
    if(s.mode !== 'up'){ var e = new Error('resting'); e.resting = true; throw e; }
    opts = opts || {}; opts.headers = opts.headers || {};
    var tok = store.get(SESSION_KEY); if(tok && opts.auth !== false) opts.headers['Authorization'] = 'Bearer ' + tok;
    return fetch(s.url + path, opts).then(function(r){ return r.json().then(function(j){ j._status = r.status; return j; }); });
  });
}
function queueRead(){ try{ return JSON.parse(store.get(QUEUE_KEY) || '[]'); }catch(e){ return []; } }
function queueWrite(q){ store.set(QUEUE_KEY, JSON.stringify(q.slice(-10))); }
function sendQueued(){
  var q = queueRead(); if(!q.length) return;
  findServer().then(function(s){
    if(s.mode !== 'up') return;
    var left = [], sent = 0;
    return q.reduce(function(p, item){
      return p.then(function(){
        return fetch(s.url + '/api/forms/' + item.form, {method:'POST', body:new URLSearchParams(item.data)}).then(function(r){ if(r.ok) sent++; else if(r.status >= 500) left.push(item); }, function(){ left.push(item); });
      });
    }, Promise.resolve()).then(function(){
      queueWrite(left);
      if(sent) toast(sent === 1 ? 'Your saved form has been sent. Check your inbox for a confirmation.' : sent + ' saved forms have been sent. Check your inbox for confirmations.');
    });
  });
}
function toast(msg){
  var t = document.createElement('div'); t.className = 'c-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(function(){ t.classList.add('out'); setTimeout(function(){ t.remove(); }, 400); }, 6000);
}

function initForms(){
  $$('form[data-ajax]').forEach(function(form){
    var msg = form.querySelector('.form-msg'), btn = form.querySelector('button[type=submit]');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if(btn) btn.disabled = true;
      if(msg){ msg.className = 'form-msg'; msg.textContent = 'Sending…'; }
      window.cracSubmit(form).then(function(res){
        form.reset();
        if(msg){ msg.className = 'form-msg ok'; msg.textContent = res && res.queued ?
          'Saved. Our online forms are resting overnight (the club server is off from 11 PM to 7 AM). Your form is saved on this device and will send automatically the next time you open this website after 7 AM.' :
          (form.dataset.done || 'Thank you. We have received your message, and a confirmation is on its way to your inbox.'); }
      }).catch(function(err){
        if(msg){ msg.className = 'form-msg err'; msg.textContent = (err && err.message && err.message !== 'failed' && err.message.length < 140 ? err.message + ' ' : '') + 'If this keeps happening, email campbellriverastronomyclub@gmail.com.'; }
      }).then(function(){ if(btn) btn.disabled = false; });
    });
  });
}

window.CRAC_GUIDES = {"key":{"NGC1976":"orion-nebula","M45":"pleiades","NGC224":"andromeda-galaxy","B33":"horsehead-nebula","NGC2244":"rosette-nebula","NGC2264":"cone-nebula","NGC1499":"california-nebula","NGC869":"double-cluster","IC1805":"heart-and-soul-nebulae","NGC281":"pac-man-nebula","IC1396":"elephants-trunk-nebula","SH2157":"lobster-claw-nebula","NGC598":"triangulum-galaxy","NGC5194":"whirlpool-galaxy","NGC5457":"pinwheel-galaxy","NGC3627":"leo-triplet","NGC6205":"great-hercules-cluster","NGC6720":"ring-nebula","NGC6853":"dumbbell-nebula","NGC7000":"north-america-nebula","NGC6992":"veil-nebula","NGC6888":"crescent-nebula","MOON":"moon","JUPITER":"jupiter","SATURN":"saturn","NGC884":"double-cluster","IC1848":"heart-and-soul-nebulae","NGC6960":"veil-nebula","NGC3623":"leo-triplet","NGC3628":"leo-triplet","NGC5195":"whirlpool-galaxy","IC434":"horsehead-nebula"},"id":{"M42":"orion-nebula","M45":"pleiades","M31":"andromeda-galaxy","B33":"horsehead-nebula","NGC 2244":"rosette-nebula","NGC 2264":"cone-nebula","NGC 1499":"california-nebula","NGC 869/884":"double-cluster","IC 1805":"heart-and-soul-nebulae","NGC 281":"pac-man-nebula","IC 1396":"elephants-trunk-nebula","SH2157":"lobster-claw-nebula","M33":"triangulum-galaxy","M51":"whirlpool-galaxy","M101":"pinwheel-galaxy","M65/M66":"leo-triplet","M13":"great-hercules-cluster","M57":"ring-nebula","M27":"dumbbell-nebula","NGC 7000":"north-america-nebula","NGC 6960":"veil-nebula","NGC 6888":"crescent-nebula","Moon":"moon","Jupiter":"jupiter","Saturn":"saturn"},"photo":{"cal-orion":"orion-nebula","orion":"orion-nebula","orion-newt":"orion-nebula","eyepiece-orion":"orion-nebula","pleiades":"pleiades","cal-pleiades":"pleiades","cal-andromeda":"andromeda-galaxy","andromeda":"andromeda-galaxy","cal-horsehead":"horsehead-nebula","horsehead":"horsehead-nebula","rosette":"rosette-nebula","les-cone":"cone-nebula","california":"california-nebula","double-cluster":"double-cluster","heart-soul":"heart-and-soul-nebulae","heart":"heart-and-soul-nebulae","soul":"heart-and-soul-nebulae","pacman":"pac-man-nebula","cal-elephants-trunk":"elephants-trunk-nebula","elephants-trunk":"elephants-trunk-nebula","les-lobster-claw":"lobster-claw-nebula","triangulum":"triangulum-galaxy","les-whirlpool":"whirlpool-galaxy","whirlpool":"whirlpool-galaxy","les-pinwheel":"pinwheel-galaxy","leo-triplet":"leo-triplet","leo-triplet-2026":"leo-triplet","m13":"great-hercules-cluster","m13-early":"great-hercules-cluster","ring":"ring-nebula","dumbbell":"dumbbell-nebula","eyepiece-dumbbell":"dumbbell-nebula","cal-north-america":"north-america-nebula","north-america":"north-america-nebula","north-america-2":"north-america-nebula","cal-veil":"veil-nebula","veil":"veil-nebula","cal-crescent":"crescent-nebula","crescent":"crescent-nebula","moon-clavius":"moon","moon-terminator":"moon","moon-gibbous-nov":"moon","moon-full":"moon","blood-moon":"moon","cal-jupiter":"jupiter","jupiter":"jupiter","jupiter-4":"jupiter","saturn":"saturn"}}; // made by tools/build_guides.py

/* ---------------- time helpers (Campbell River) ---------------- */
// B.C. has stayed on UTC-7 all year since 2026. A fixed offset (Etc/GMT+7 means UTC-7) is right
// even on devices whose time zone data still switches Vancouver back to UTC-8 in winter.
var TZ = 'Etc/GMT+7', API_TZ = 'America/Vancouver';
// Forecasts use Environment Canada's models (HRDPS, then GEM) through Open-Meteo.
var MODELS = '&models=gem_seamless';
var LAT = 50.02, LON = -125.25, ELEV = 20;
function fmt(d, opt){ return d.toLocaleString('en-CA', Object.assign({timeZone:TZ}, opt)); }
function tm(d){ return d ? fmt(d, {hour:'numeric', minute:'2-digit'}).replace('a.m.','AM').replace('p.m.','PM') : 'none'; }
function day(d){ return fmt(d, {weekday:'short', month:'short', day:'numeric'}); }
function compass(az){ return ['N','NE','E','SE','S','SW','W','NW'][Math.round(az/45) % 8]; }

function moonName(phaseAngle){
  var a = phaseAngle;
  if(a < 6 || a > 354) return 'New Moon';
  if(a < 84) return 'Waxing crescent';
  if(a < 96) return 'First quarter';
  if(a < 174) return 'Waxing gibbous';
  if(a < 186) return 'Full Moon';
  if(a < 264) return 'Waning gibbous';
  if(a < 276) return 'Last quarter';
  return 'Waning crescent';
}
function moonIcon(phaseAngle){
  // simple terminator drawing: lit fraction shown on the correct side (northern hemisphere view)
  var k = (1 - Math.cos(phaseAngle * Math.PI / 180)) / 2;
  var waxing = phaseAngle < 180;
  var rx = Math.abs(1 - 2*k) * 12;
  var sweepOuter = waxing ? 1 : 0;
  var sweepInner = (k < 0.5) === waxing ? 0 : 1;
  var d = 'M14 2 A12 12 0 0 ' + sweepOuter + ' 14 26 A' + rx.toFixed(2) + ' 12 0 0 ' + sweepInner + ' 14 2 Z';
  return '<svg class="moon-ico" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="#2a3038"/><path d="' + d + '" fill="#e9e4d4"/></svg>';
}

/* ---------------- tonight over Campbell River ---------------- */
function nightWindow(now){
  var A = Astronomy, obs = new A.Observer(LAT, LON, ELEV);
  var sunAlt = A.Horizon(now, obs, A.Equator(A.Body.Sun, now, obs, true, true).ra, A.Equator(A.Body.Sun, now, obs, true, true).dec, 'normal').altitude;
  var set = (sunAlt < -0.833) ? A.SearchRiseSet(A.Body.Sun, obs, -1, now, -1) : A.SearchRiseSet(A.Body.Sun, obs, -1, now, 1);
  set = set ? set.date : now;
  if(sunAlt < -0.833){ // before sunrise: once the previous night's darkness is over, "tonight" means the coming night
    var dawnPrev = A.SearchAltitude(A.Body.Sun, obs, +1, set, 1, -18), riseP = A.SearchRiseSet(A.Body.Sun, obs, +1, set, 1);
    var endDark = dawnPrev && riseP && dawnPrev.date < riseP.date ? dawnPrev.date : (riseP ? new Date(riseP.date.getTime() - 36e5) : null);
    if(endDark && now > endDark){ var nx = A.SearchRiseSet(A.Body.Sun, obs, -1, now, 2); if(nx) set = nx.date; }
  }
  var rise = A.SearchRiseSet(A.Body.Sun, obs, +1, set, 1); rise = rise ? rise.date : null;
  var dusk = A.SearchAltitude(A.Body.Sun, obs, -1, set, 1, -18);
  var dawn = dusk ? A.SearchAltitude(A.Body.Sun, obs, +1, dusk.date, 1, -18) : null;
  if(dusk && rise && dusk.date > rise) dusk = null;
  return {obs:obs, set:set, rise:rise, dusk:dusk ? dusk.date : null, dawn:(dusk && dawn) ? dawn.date : null};
}
function visiblePlanets(t, obs){
  var A = Astronomy, out = [];
  ['Mercury','Venus','Mars','Jupiter','Saturn'].forEach(function(n){
    var eq = A.Equator(A.Body[n], t, obs, true, true);
    var hz = A.Horizon(t, obs, eq.ra, eq.dec, 'normal');
    if(hz.altitude > 8) out.push({name:n, alt:hz.altitude, az:hz.azimuth});
  });
  return out.sort(function(a,b){ return b.alt - a.alt; });
}
function initTonight(){
  var box = document.getElementById('tonight');
  if(!box) return;
  var A = Astronomy, now = new Date();
  try{
    var w = nightWindow(now);
    var phase = A.MoonPhase(now);
    var illum = A.Illumination(A.Body.Moon, now).phase_fraction;
    var mrise = A.SearchRiseSet(A.Body.Moon, w.obs, +1, new Date(w.set.getTime() - 12*36e5), 2);
    var mset = A.SearchRiseSet(A.Body.Moon, w.obs, -1, mrise ? mrise.date : w.set, 2);
    var when = w.dusk || new Date(w.set.getTime() + 90*60000);
    var planets = visiblePlanets(new Date(when.getTime() + 30*60000), w.obs);
    var full = A.SearchMoonPhase(180, now, 40), newm = A.SearchMoonPhase(0, now, 40);
    var set = function(id, html){ var el = box.querySelector('[data-t="'+id+'"]'); if(el) el.innerHTML = html; };
    set('date', day(w.set));
    set('sunset', tm(w.set));
    set('sunset-sub', 'Sunrise ' + tm(w.rise));
    set('dark', w.dusk ? tm(w.dusk) : 'Twilight all night');
    set('dark-sub', w.dusk ? 'Until ' + tm(w.dawn) + ', ' + (Math.round((w.dawn - w.dusk) / 36e5 * 2) / 2) + ' hours of full darkness' : 'The Sun never gets 18° below the horizon near midsummer');
    set('moon', moonIcon(phase) + Math.round(illum*100) + '% lit');
    set('moon-sub', moonName(phase) + (mrise ? ', rises ' + tm(mrise.date) : '') + (mset ? ', sets ' + tm(mset.date) : ''));
    set('planets', planets.length ? planets.map(function(p){ return p.name; }).join(', ') : 'None well placed');
    set('planets-sub', planets.length ? planets.slice(0, 2).map(function(p){ return p.name + ' ' + Math.round(p.alt) + '° ' + compass(p.az); }).join(', ') + ' at ' + tm(new Date(when.getTime()+30*60000)) : 'Try the Moon and bright stars');
    var nf = full && newm ? (full.date < newm.date ? 'Next full Moon ' + day(full.date) : 'Next new Moon ' + day(newm.date) + ', the darkest skies of the month') : '';
    set('next', nf);
  }catch(e){ box.querySelector('[data-t="sunset"]').textContent = 'Unavailable'; if(window.console) console.warn(e); }

  initSkyBackdrop(box);
}

/* ---------------- live sky backdrop for the Tonight strip ---------------- */
// Reads the current weather for Campbell River and paints a matching sky:
// stars or blue sky when clear, drifting cloud, rain, snow or fog.
function skyScene(code, cloud, isDay){
  if(code >= 95) return {k:'rain', storm:true, label:'Thunderstorms'};
  if((code >= 71 && code <= 77) || code === 85 || code === 86) return {k:'snow', label: code === 77 ? 'Snow grains' : code >= 85 ? 'Snow showers' : 'Snow'};
  if((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return {k:'rain', label: code <= 57 ? 'Drizzle' : code >= 80 ? 'Rain showers' : 'Rain'};
  if(code === 45 || code === 48) return {k:'fog', label:'Fog'};
  if(code === 3 || cloud >= 85) return {k:'cloudy', label:'Overcast'};
  if(code === 2 || cloud >= 40) return {k:'partly', label:'Partly cloudy'};
  return {k:'clear', label: isDay ? (code === 1 ? 'Mainly sunny' : 'Sunny') : (code === 1 ? 'Mostly clear' : 'Clear')};
}
function initSkyBackdrop(box){
  var sky = box.querySelector('.tn-sky'); if(!sky || !window.fetch) return;
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON + '&current=temperature_2m,weather_code,cloud_cover,is_day,wind_speed_10m&timezone=' + encodeURIComponent(API_TZ) + MODELS;
  fetch(url).then(function(r){ return r.json(); }).then(function(d){
    var c = d.current, sc = skyScene(c.weather_code, c.cloud_cover, c.is_day === 1), day = c.is_day === 1;
    box.classList.add('sky-on', 'sky-' + sc.k, day ? 'sky-day' : 'sky-night');
    var now = box.querySelector('[data-t="now"]');
    if(now) now.innerHTML = wxIcon(c.weather_code, c.cloud_cover, day, 22) + '<span><b>' + Math.round(c.temperature_2m) + '°</b> ' + sc.label + '<span class="tn-dot" aria-hidden="true">·</span>' + c.cloud_cover + '% cloud<span class="tn-dot" aria-hidden="true">·</span>Wind ' + Math.round(c.wind_speed_10m) + ' km/h</span>';
    skyCanvas(sky, sc, day, c.weather_code);
  }).catch(function(){});
}
function skyCanvas(sky, sc, day, code){
  var cv = document.createElement('canvas'); sky.appendChild(cv);
  var ctx = cv.getContext('2d'); if(!ctx) return;
  var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), R = Math.random;
  var stars = [], drops = [], flakes = [], clouds = [], fogs = [], flash = 0, nextFlash = 4 + R()*6;
  var reduce = function(){ return document.documentElement.classList.contains('a11y-motion') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  // One soft cloud, pre-drawn once: a cluster of overlapping radial puffs.
  var cloudSprite = function(w, alpha, tint){
    var h = w * 0.5, s = document.createElement('canvas'); s.width = w; s.height = h;
    var g = s.getContext('2d'), n = 9 + Math.floor(R()*5);
    for(var i = 0; i < n; i++){
      var x = w*(0.15 + 0.7*R()), y = h*(0.45 + 0.25*(R()-0.5)), r = w*(0.12 + 0.12*R());
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(' + tint + ',' + alpha + ')'); gr.addColorStop(0.55, 'rgba(' + tint + ',' + (alpha*0.55) + ')'); gr.addColorStop(1, 'rgba(' + tint + ',0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    }
    return s;
  };
  var setup = function(){
    var r = sky.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var area = W*H, i;
    stars = []; drops = []; flakes = []; clouds = []; fogs = [];
    if(!day && (sc.k === 'clear' || sc.k === 'partly')){
      for(i = 0; i < area/3200; i++) stars.push({x:R()*W, y:R()*H, r:0.4 + R()*1.1, a:0.25 + R()*0.7, p:R()*6.28, s:0.4 + R()*1.2});
    }
    var nc = {clear:0, partly:4, cloudy:9, rain:10, snow:8, fog:3}[sc.k] || 0;
    var tint = day ? '255,255,255' : '150,165,185';
    var alpha = {partly:0.26, cloudy:0.15, rain:0.14, snow:0.15, fog:0.12}[sc.k] || 0.15;
    if(!day) alpha *= 0.6;
    for(i = 0; i < nc; i++){
      var cw = Math.max(260, W*(0.35 + R()*0.35));
      // heavy weather keeps its cloud bank near the top, like a phone weather app
      var top = (sc.k === 'partly') ? R()*H*0.7 - cw*0.15 : -cw*0.22 + R()*H*0.28;
      clouds.push({img:cloudSprite(Math.round(cw), alpha, tint), x:R()*(W + cw) - cw, y:top, v:(4 + R()*7) * (sc.k === 'partly' ? 1 : 0.7)});
    }
    if(sc.k === 'rain'){
      var dens = code <= 57 ? 2600 : (code >= 80 || code === 65) ? 1100 : 1600;
      for(i = 0; i < area/dens; i++) drops.push(newDrop(true));
    }
    if(sc.k === 'snow') for(i = 0; i < area/2600; i++) flakes.push({x:R()*W, y:R()*H, r:0.8 + R()*2.2, v:14 + R()*26, sw:R()*6.28, a:0.45 + R()*0.5});
    if(sc.k === 'fog') for(i = 0; i < 4; i++) fogs.push({y:H*(0.15 + i*0.22), h:H*0.35, x:R()*W, v:3 + R()*5});
  };
  var newDrop = function(anywhere){
    var z = R();             // depth: far drops are short, faint and slow
    return {x:R()*(W + 40) - 20, y:anywhere ? R()*H : -40 - R()*60, l:8 + z*26, v:420 + z*520, w:0.6 + z*0.9, a:0.10 + z*0.32};
  };
  var t0 = performance.now(), last = t0, running = false, visible = true;
  var frame = function(now){
    var dt = Math.min(0.05, (now - last)/1000), t = (now - t0)/1000; last = now;
    ctx.clearRect(0, 0, W, H);
    var i, o;
    for(i = 0; i < stars.length; i++){ o = stars[i];
      ctx.globalAlpha = o.a * (0.65 + 0.35*Math.sin(t*o.s + o.p)); ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.2832); ctx.fill(); }
    ctx.globalAlpha = 1;
    for(i = 0; i < clouds.length; i++){ o = clouds[i];
      o.x += o.v*dt; if(o.x > W) o.x = -o.img.width;
      ctx.drawImage(o.img, o.x, o.y); }
    if(drops.length){
      ctx.lineCap = 'round'; var slant = 0.07;
      for(i = 0; i < drops.length; i++){ o = drops[i];
        o.y += o.v*dt; o.x += o.v*slant*dt;
        if(o.y - o.l > H){ drops[i] = newDrop(false); continue; }
        var g = ctx.createLinearGradient(o.x, o.y - o.l, o.x + o.l*slant, o.y);
        g.addColorStop(0, 'rgba(225,235,248,0)'); g.addColorStop(1, 'rgba(225,235,248,' + o.a + ')');
        ctx.strokeStyle = g; ctx.lineWidth = o.w;
        ctx.beginPath(); ctx.moveTo(o.x - o.l*slant, o.y - o.l); ctx.lineTo(o.x, o.y); ctx.stroke(); }
    }
    for(i = 0; i < flakes.length; i++){ o = flakes[i];
      o.y += o.v*dt; o.sw += dt*0.9; o.x += Math.sin(o.sw)*12*dt;
      if(o.y > H + 4){ o.y = -4; o.x = R()*W; }
      ctx.globalAlpha = o.a; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.2832); ctx.fill(); }
    ctx.globalAlpha = 1;
    for(i = 0; i < fogs.length; i++){ o = fogs[i];
      o.x += o.v*dt; if(o.x > W) o.x -= W;
      var fg = ctx.createLinearGradient(0, o.y, 0, o.y + o.h);
      fg.addColorStop(0, 'rgba(230,234,240,0)'); fg.addColorStop(0.5, 'rgba(230,234,240,' + (day ? 0.16 : 0.07) + ')'); fg.addColorStop(1, 'rgba(230,234,240,0)');
      ctx.fillStyle = fg; ctx.fillRect(0, o.y, W, o.h); }
    if(sc.storm){
      nextFlash -= dt; if(nextFlash <= 0){ flash = 1; nextFlash = 6 + R()*9; }
      if(flash > 0){ ctx.fillStyle = 'rgba(220,230,255,' + (0.22*flash) + ')'; ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt*3.5); }
    }
    if(running) requestAnimationFrame(frame);
  };
  var start = function(){ if(running || reduce() || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
  var stop = function(){ running = false; };
  setup(); frame(performance.now());   // first frame, also the still image when motion is off
  start();
  var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(function(){ setup(); if(!running) frame(performance.now()); }, 150); });
  document.addEventListener('visibilitychange', function(){ document.hidden ? stop() : start(); });
  if('IntersectionObserver' in window) new IntersectionObserver(function(e){ visible = e[0].isIntersecting; visible ? start() : stop(); }).observe(sky);
}

/* ---------------- sky events for the next 12 months ---------------- */
var SHOWERS = [
  {m:1,d:3,name:'Quadrantid meteors',zhr:'up to 80 per hour',note:'Short, sharp peak. Best after midnight.'},
  {m:4,d:22,name:'Lyrid meteors',zhr:'about 18 per hour',note:'Best in the hours before dawn.'},
  {m:5,d:6,name:'Eta Aquariid meteors',zhr:'10 to 20 per hour from BC',note:'Debris from Halley\'s Comet. Low in the southeast before dawn at our latitude.'},
  {m:8,d:12,name:'Perseid meteors',zhr:'up to 100 per hour',note:'The most popular shower of the year. Warm nights, best after midnight.'},
  {m:10,d:21,name:'Orionid meteors',zhr:'about 20 per hour',note:'Also from Halley\'s Comet. Best before dawn.'},
  {m:11,d:17,name:'Leonid meteors',zhr:'about 15 per hour',note:'Fast meteors, best before dawn.'},
  {m:12,d:14,name:'Geminid meteors',zhr:'up to 150 per hour',note:'Often the best shower of the year, and active from mid-evening.'}
];
var MOON_NAMES = ['Wolf Moon','Snow Moon','Worm Moon','Pink Moon','Flower Moon','Strawberry Moon','Buck Moon','Sturgeon Moon','Corn Moon','Hunter\'s Moon','Beaver Moon','Cold Moon'];
function initSkyEvents(){
  var list = document.getElementById('sky-events');
  if(!list) return;
  var A = Astronomy, obs = new A.Observer(LAT, LON, ELEV);
  var now = new Date(), end = new Date(now.getTime() + (+list.dataset.days || 365) * 864e5);
  var ev = [];
  var push = function(date, title, desc, kind){ if(date >= now && date <= end) ev.push({date:date, title:title, desc:desc, kind:kind}); };
  try{
    // full and new moons
    var t = now;
    for(var i=0;i<14;i++){
      var f = A.SearchMoonPhase(180, t, 40); if(!f) break;
      var mi = Number(fmt(f.date, {month:'numeric'})) - 1;
      push(f.date, 'Full Moon, the ' + MOON_NAMES[mi], 'Great for viewing the Moon itself; faint galaxies and nebulae are washed out.', 'Moon');
      t = new Date(f.date.getTime() + 864e5);
    }
    t = now;
    for(i=0;i<14;i++){
      var n = A.SearchMoonPhase(0, t, 40); if(!n) break;
      push(n.date, 'New Moon', 'The darkest skies of the month. Best week for galaxies, nebulae and astrophotography.', 'Moon');
      t = new Date(n.date.getTime() + 864e5);
    }
    // seasons
    var y = Number(fmt(now, {year:'numeric'}));
    [y, y+1].forEach(function(yy){
      var s = A.Seasons(yy);
      push(s.mar_equinox.date, 'March equinox', 'Day and night are nearly equal. Spring begins in the northern hemisphere.', 'Season');
      push(s.jun_solstice.date, 'June solstice', 'Longest day of the year. Our nights stay in twilight for weeks around this date.', 'Season');
      push(s.sep_equinox.date, 'September equinox', 'Autumn begins, and the long dark nights return.', 'Season');
      push(s.dec_solstice.date, 'December solstice', 'Longest night of the year.', 'Season');
      SHOWERS.forEach(function(sh){
        var pk = new Date(Date.UTC(yy, sh.m-1, sh.d, 10)); // pre-dawn local time
        var il = Math.round(A.Illumination(A.Body.Moon, pk).phase_fraction * 100);
        push(pk, sh.name + ' peak', sh.zhr + ' under dark skies. ' + sh.note + ' The Moon will be about ' + il + '% lit.', 'Meteors');
      });
    });
    // oppositions
    ['Mars','Jupiter','Saturn'].forEach(function(p){
      var o = A.SearchRelativeLongitude(A.Body[p], 180, now);
      if(o) push(o.date, p + ' at opposition', p + ' is opposite the Sun: up all night and at its brightest. The best time of year to observe it.', 'Planet');
    });
    // Venus greatest elongations
    var st = now;
    for(i=0;i<3;i++){
      var e = A.SearchMaxElongation(A.Body.Venus, st); if(!e) break;
      push(e.time.date, 'Venus at greatest ' + (e.visibility === 'evening' ? 'eastern' : 'western') + ' elongation', 'Venus is ' + Math.round(e.elongation) + '° from the Sun, shining brilliantly in the ' + e.visibility + ' sky.', 'Planet');
      st = new Date(e.time.date.getTime() + 30*864e5);
    }
    // eclipses visible from Campbell River
    var le = A.SearchLunarEclipse(now);
    for(i=0;i<4 && le;i++){
      var eq = A.Equator(A.Body.Moon, le.peak, obs, true, true), hz = A.Horizon(le.peak, obs, eq.ra, eq.dec, 'normal');
      if(hz.altitude > 0 && le.kind !== 'penumbral'){
        push(le.peak.date, (le.kind === 'total' ? 'Total' : 'Partial') + ' lunar eclipse', 'Visible from Campbell River. Greatest eclipse at ' + tm(le.peak.date) + ', with the Moon ' + Math.round(hz.altitude) + '° up.', 'Eclipse');
      }
      le = A.NextLunarEclipse(le.peak);
    }
    var se = A.SearchLocalSolarEclipse(now, obs);
    for(i=0;i<3 && se;i++){
      if(se.peak.altitude > 0) push(se.peak.time.date, (se.kind.charAt(0).toUpperCase() + se.kind.slice(1)) + ' solar eclipse', 'Visible from Campbell River, with ' + Math.round(se.obscuration*100) + '% of the Sun covered at ' + tm(se.peak.time.date) + '. Never look at the Sun without certified solar filters.', 'Eclipse');
      se = A.NextLocalSolarEclipse(se.peak.time, obs);
    }
  }catch(err){ if(window.console) console.warn(err); }
  ev.sort(function(a,b){ return a.date - b.date; });
  var max = +list.dataset.max || 999;
  var kinds = (list.dataset.kinds || '').split(',').filter(Boolean);
  if(kinds.length) ev = ev.filter(function(e){ return kinds.indexOf(e.kind) >= 0; });
  var ICONS = {
    Moon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/></svg>',
    Meteors:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l9 9M9 3l7 7M3 9l7 7"/><circle cx="17.5" cy="17.5" r="3" fill="currentColor" stroke="none"/></svg>',
    Planet:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="5.5" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10.5" ry="3.6" transform="rotate(-20 12 12)"/></svg>',
    Eclipse:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="currentColor" opacity=".35"/><circle cx="14.5" cy="11" r="8" fill="#0b0f14"/></svg>',
    Season:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>'
  };
  list.innerHTML = ev.slice(0, max).map(function(e){
    return '<li class="k-' + e.kind.toLowerCase() + '"><span class="ev-ico">' + (ICONS[e.kind] || '') + '</span><div class="ev-date">' + fmt(e.date, {month:'short', day:'numeric'}) + '<small>' + fmt(e.date, {weekday:'long'}) + (e.kind === 'Meteors' || e.kind === 'Season' ? '' : ', ' + tm(e.date)) + '</small></div>' +
      '<div><div class="ev-title">' + e.title + '</div><div class="ev-desc">' + e.desc + '</div></div><span class="ev-kind">' + e.kind + '</span></li>';
  }).join('') || '<li class="ev-none"><div></div><div>' + (list.dataset.empty || 'No events found.') + '</div></li>';
}

/* ---------------- observing score (v2.4) ----------------
   Rates each night hour from 0 to 10 using the Open-Meteo hourly forecast plus
   Sun and Moon positions calculated here. Shared by the Tonight strip, the Sky
   Conditions page and This week's sky. */
var SCORE_DATA = null;
// Rain chance: Environment Canada's model may not supply a probability every hour,
// so fall back to the forecast amount of precipitation.
function rainChance(h, i){
  var p = h.precipitation_probability ? h.precipitation_probability[i] : null;
  if(p != null) return p;
  var mm = h.precipitation ? h.precipitation[i] || 0 : 0;
  return mm >= 1 ? 80 : mm >= 0.3 ? 60 : mm >= 0.1 ? 35 : 0;
}
function scoreWeather(){
  if(SCORE_DATA) return SCORE_DATA;
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
    '&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation_probability,precipitation,wind_speed_10m,wind_gusts_10m,temperature_2m,dew_point_2m' +
    '&timezone=' + encodeURIComponent(API_TZ) + '&forecast_days=9' + MODELS;
  SCORE_DATA = fetch(url).then(function(r){ return r.json(); }).then(function(d){
    var h = d.hourly, off = (d.utc_offset_seconds || 0) * 1000, out = [];
    for(var i = 0; i < h.time.length; i++){
      var s = h.time[i];
      var t = new Date(Date.UTC(+s.slice(0,4), +s.slice(5,7)-1, +s.slice(8,10), +s.slice(11,13), +s.slice(14,16)) - off);
      out.push({t:t, cloud:h.cloud_cover[i], low:h.cloud_cover_low[i], mid:h.cloud_cover_mid[i], high:h.cloud_cover_high[i],
        pp:rainChance(h, i), wind:h.wind_speed_10m[i], gust:h.wind_gusts_10m[i], temp:h.temperature_2m[i], dew:h.dew_point_2m[i]});
    }
    return out;
  });
  return SCORE_DATA;
}
function bodyAlt(body, t, obs){ var A = Astronomy, eq = A.Equator(body, t, obs, true, true); return A.Horizon(t, obs, eq.ra, eq.dec, 'normal').altitude; }
function rateHour(w, obs){
  var A = Astronomy, sun = bodyAlt(A.Body.Sun, w.t, obs);
  var r = {t:w.t, w:w, sun:sun, dark:false, score:null};
  if(sun > -6) return r;                       // daylight or civil twilight: not rated
  r.dark = true;
  var darkF = sun <= -18 ? 1 : sun <= -12 ? 0.85 : 0.6;
  var eff = Math.max(w.low, w.mid, 0.6 * w.high);
  var cloudF = Math.pow(1 - Math.min(100, eff) / 100, 1.4);
  var rainF = w.pp >= 60 ? 0.15 : w.pp >= 35 ? 0.55 : 1;
  var mAlt = bodyAlt(A.Body.Moon, w.t, obs), illum = A.Illumination(A.Body.Moon, w.t).phase_fraction;
  var moonPen = mAlt > 0 ? illum * (0.2 + 0.25 * Math.min(1, mAlt / 40)) : 0;
  var windF = w.wind <= 15 ? 1 : Math.max(0.65, 1 - (w.wind - 15) / 70);
  if(w.gust > 45) windF = Math.min(windF, 0.75);
  var spread = w.temp - w.dew, dewF = spread < 1 ? 0.88 : spread < 2.5 ? 0.94 : 1;
  r.eff = eff; r.moonAlt = mAlt; r.illum = illum; r.spread = spread;
  r.parts = {cloud:cloudF * rainF, moon:1 - moonPen, dark:darkF, wind:windF, dew:dewF};
  r.score = 10 * cloudF * rainF * (1 - moonPen) * windF * dewF * darkF;
  return r;
}
function scoreLabel(s){ s = Math.round(s); return s >= 8 ? 'Excellent' : s >= 6 ? 'Good' : s >= 4 ? 'Fair' : s >= 2 ? 'Poor' : 'Stay in'; }
function scoreTone(s){ s = Math.round(s); return s >= 6 ? 'good' : s >= 4 ? 'fair' : 'poor'; }
// Group rated hours into nights (sunset to sunrise) and find each night's best window.
function scoreNights(weather){
  var A = Astronomy, obs = new A.Observer(LAT, LON, ELEV), now = new Date();
  var hours = weather.map(function(w){ return rateHour(w, obs); });
  var nights = [], cur = null;
  hours.forEach(function(r){
    if(r.dark){
      if(!cur){ cur = {hours:[]}; nights.push(cur); }
      cur.hours.push(r);
    } else cur = null;
  });
  nights = nights.filter(function(n){ return n.hours[n.hours.length-1].t > now && n.hours.length >= 3; });
  nights.forEach(function(n){
    var H = n.hours.filter(function(r){ return r.t.getTime() + 36e5 > now; });
    if(!H.length) H = n.hours;
    var k = Math.min(3, H.length), best = -1, bi = 0;
    for(var i = 0; i + k <= H.length; i++){
      var m = 0; for(var j = i; j < i + k; j++) m += H[j].score; m /= k;
      if(m > best){ best = m; bi = i; }
    }
    var peak = Math.max.apply(null, H.map(function(r){ return r.score; }));
    var a = bi, b = bi + k - 1, cut = Math.max(peak - 1.5, 4);
    while(a > 0 && H[a-1].score >= cut) a--;
    while(b < H.length - 1 && H[b+1].score >= cut) b++;
    n.score = best; n.rated = H; n.win = best >= 3 ? {from:H[a].t, to:new Date(H[b].t.getTime() + 36e5), hours:H.slice(a, b+1)} : null;
    // the evening date the night belongs to
    n.date = new Date(n.hours[0].t.getTime() - 3*36e5);
    var W = n.win ? n.win.hours : H;
    var avg = function(f){ return W.reduce(function(s, r){ return s + f(r); }, 0) / W.length; };
    n.cloud = avg(function(r){ return r.eff; }); n.pp = Math.max.apply(null, W.map(function(r){ return r.w.pp; }));
    n.wind = avg(function(r){ return r.w.wind; }); n.spread = Math.min.apply(null, W.map(function(r){ return r.spread; }));
    n.moonUp = W.filter(function(r){ return r.moonAlt > 0; }).length / W.length; n.illum = W[0].illum;
    n.temp = avg(function(r){ return r.w.temp; });
  });
  return nights.slice(0, 7);
}
function nightSummary(n){
  var s = [];
  var sky = n.pp >= 60 ? 'Rain likely' : n.cloud < 15 ? 'Clear skies' : n.cloud < 40 ? 'Mostly clear' : n.cloud < 70 ? 'Patchy cloud' : 'Cloudy';
  if(n.win && n.score >= 4) s.push(sky + ', best from ' + tm(n.win.from) + ' to ' + tm(n.win.to) + '.');
  else s.push(sky + (n.pp >= 60 ? '.' : ' most of the night.'));
  if(n.score >= 4){
    if(n.moonUp > 0.5 && n.illum > 0.5) s.push('A bright Moon is up: great for the Moon, planets and double stars, poor for faint galaxies.');
    else if(n.moonUp < 0.2 || n.illum < 0.2) s.push('No Moon in the way, so faint galaxies and nebulae are at their best.');
  }
  if(n.spread < 1.5) s.push('Damp air: bring a dew shield or heater.');
  if(n.wind > 25) s.push('Breezy, which can shake a telescope.');
  return s.join(' ');
}
function ring(score, size){
  var r = 44, c = 2 * Math.PI * r, f = Math.max(0, Math.min(10, score)) / 10;
  return '<svg class="score-ring tone-' + scoreTone(score) + '" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true">' +
    '<circle cx="50" cy="50" r="' + r + '" class="trk"/><circle cx="50" cy="50" r="' + r + '" class="val" stroke-dasharray="' + (c*f).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 50 50)"/>' +
    '<text x="50" y="45" class="num">' + Math.round(score) + '</text><text x="50" y="71" class="of">of 10</text></svg>';
}
function meter(v){ var n = Math.round(v * 5), s = ''; for(var i = 0; i < 5; i++) s += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return '<span class="meter" aria-hidden="true">' + s + '</span>'; }
function factorRows(n){
  var W = n.win ? n.win.hours : n.rated, avg = function(k){ return W.reduce(function(s, r){ return s + r.parts[k]; }, 0) / W.length; };
  var A = Astronomy, w0 = nightWindow(n.hours[0].t);
  var cloudTxt = Math.round(n.cloud) + '% cloud' + (n.pp >= 35 ? ', ' + n.pp + '% chance of rain' : '');
  var moonTxt = Math.round(n.illum * 100) + '% lit, ' + (n.moonUp > 0.6 ? 'up most of this window' : n.moonUp > 0 ? 'up for part of it' : 'below the horizon');
  var darkTxt = w0.dusk ? 'Full darkness ' + tm(w0.dusk) + ' to ' + tm(w0.dawn) : 'Twilight all night';
  var windTxt = Math.round(n.wind) + ' km/h' + (n.wind > 25 ? ', breezy' : n.wind > 15 ? ', light breeze' : ', calm');
  var dewTxt = n.spread < 1 ? 'High: air at the dew point' : n.spread < 2.5 ? 'Moderate: use a dew shield' : 'Low';
  var rows = [['Cloud and rain', avg('cloud'), cloudTxt], ['Moonlight', avg('moon'), moonTxt], ['Darkness', avg('dark'), darkTxt], ['Wind', avg('wind'), windTxt], ['Dew risk', avg('dew'), dewTxt]];
  return '<dl class="factors">' + rows.map(function(r){ return '<div><dt>' + r[0] + '</dt><dd>' + meter(r[1]) + '<span>' + r[2] + '</span></dd></div>'; }).join('') + '</dl>';
}
function outlookHTML(nights, link){
  var best = nights.reduce(function(b, n){ return !b || n.score > b.score ? n : b; }, null);
  return nights.map(function(n, i){
    var isBest = n === best && n.score >= 4;
    var cloud = n.pp >= 60 ? 'Rain' : Math.round(n.cloud) + '% cloud';
    return '<div class="ol-night tone-' + scoreTone(n.score) + (isBest ? ' is-best' : '') + '">' +
      (isBest ? '<span class="ol-best">Best night</span>' : '') +
      '<div class="ol-day">' + (i === 0 && n.hours[0].t.getTime() - Date.now() < 18*36e5 ? 'Tonight' : fmt(n.date, {weekday:'short'})) + '<small>' + fmt(n.date, {month:'short', day:'numeric'}) + '</small></div>' +
      '<div class="ol-score"><b>' + Math.round(n.score) + '</b><span>/10</span></div>' +
      '<div class="ol-label">' + scoreLabel(n.score) + '</div>' +
      '<div class="ol-meta">' + cloud + '<br>' + moonIcon(Astronomy.MoonPhase(n.hours[0].t)) + Math.round(n.illum*100) + '% Moon</div></div>';
  }).join('');
}
function hoursHTML(all){
  return '<div class="hbars" role="img" aria-label="Observing score for each hour tonight">' + all.map(function(r){
    var hh = Number(fmt(r.t, {hour:'numeric', hourCycle:'h23'})) % 24, lab = hh === 0 ? '12a' : hh < 12 ? hh + 'a' : hh === 12 ? '12p' : (hh-12) + 'p';
    var v = r.score;
    return '<div class="hb' + (v == null ? ' off' : ' tone-' + scoreTone(v)) + '" title="' + tm(r.t) + (v == null ? ': twilight or daylight' : ': ' + v.toFixed(1) + ' of 10, ' + Math.round(r.eff) + '% cloud') + '">' +
      '<span class="hb-bar" style="height:' + (v == null ? 4 : Math.max(4, v * 10)) + '%"></span><span class="hb-t">' + lab + '</span></div>';
  }).join('') + '</div>';
}
function initScore(){
  var card = document.getElementById('score-card'), outlook = document.getElementById('outlook'), pill = document.querySelector('[data-t="score"]');
  var bestBox = document.getElementById('best-night');
  if(!card && !outlook && !pill) return;
  scoreWeather().then(function(weather){
    var nights = scoreNights(weather); if(!nights.length) throw new Error('no nights');
    var n = nights[0];
    if(pill){
      pill.innerHTML = '<span class="tn-score-ring tone-' + scoreTone(n.score) + '">' + Math.round(n.score) + '</span><span><b>Observing score ' + Math.round(n.score) + '/10, ' + scoreLabel(n.score).toLowerCase() + '</b>' + (n.win && n.score >= 4 ? 'Best ' + tm(n.win.from) + ' to ' + tm(n.win.to) : 'See the hourly forecast') + '</span>';
      if(document.getElementById('score')) pill.setAttribute('href', '#score');
      pill.hidden = false;
    }
    if(card){
      card.innerHTML = '<div class="sc-top">' + ring(n.score, 132) + '<div><span class="t-label">' + (n.hours[0].t.getTime() - Date.now() < 18*36e5 ? 'Tonight' : fmt(n.date, {weekday:'long'}) + ' night') + ', ' + fmt(n.date, {month:'short', day:'numeric'}) + '</span>' +
        '<div class="sc-label tone-' + scoreTone(n.score) + '">' + scoreLabel(n.score) + '</div>' +
        '<div class="sc-win">' + (n.win && n.score >= 4 ? 'Best window ' + tm(n.win.from) + ' to ' + tm(n.win.to) : 'No good window tonight') + '</div></div></div>' +
        '<p class="sc-sum">' + nightSummary(n) + '</p>' + factorRows(n);
      // all hours from 5 PM to 8 AM around tonight, rated or not
      var A = Astronomy, obs = new A.Observer(LAT, LON, ELEV);
      var t0 = n.hours[0].t.getTime() - 2*36e5, t1 = n.hours[n.hours.length-1].t.getTime() + 2*36e5;
      var all = weather.filter(function(w){ return w.t.getTime() >= t0 && w.t.getTime() <= t1 && w.t.getTime() + 36e5 > Date.now(); }).map(function(w){ return rateHour(w, obs); });
      document.getElementById('score-hours').innerHTML = hoursHTML(all);
    }
    if(outlook) outlook.innerHTML = outlookHTML(nights);
    if(bestBox){
      var best = nights.reduce(function(b, x){ return !b || x.score > b.score ? x : b; }, null);
      var range = document.getElementById('week-range');
      if(range) range.textContent = 'The next seven nights, ' + fmt(nights[0].date, {month:'short', day:'numeric'}) + ' to ' + fmt(nights[nights.length-1].date, {month:'short', day:'numeric'});
      bestBox.innerHTML = best.score >= 4 ?
        ring(best.score, 112) + '<div><div class="bn-day">' + fmt(best.date, {weekday:'long', month:'long', day:'numeric'}) + '</div><div class="sc-label tone-' + scoreTone(best.score) + '">' + scoreLabel(best.score) + '</div><p>' + nightSummary(best) + '</p></div>' :
        ring(best.score, 112) + '<div><div class="bn-day">A cloudy week ahead</div><p>No night this week scores above ' + Math.round(best.score) + ' out of 10 yet. Coastal forecasts change quickly, so check back in a day or two. ' + fmt(best.date, {weekday:'long'}) + ' looks least bad.</p></div>';
    }
  }).catch(function(e){
    if(window.console) console.warn(e);
    if(card) card.innerHTML = '<p class="t-small">The observing score could not be calculated right now. Try again in a few minutes.</p>';
    if(bestBox) bestBox.innerHTML = '<p class="t-small">The forecast could not be loaded right now. The Moon, planets and targets below are still accurate.</p>';
  });
}

/* ---------------- this week's sky (v2.4) ---------------- */
function isoWeek(d){ var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); var dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn); var y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 864e5 + 1) / 7) + t.getUTCFullYear() * 100; }
function fists(alt){ var f = Math.round(alt / 10); return f <= 1 ? 'about 1 fist' : 'about ' + f + ' fists'; }
var DIRS16 = ['north','north-northeast','northeast','east-northeast','east','east-southeast','southeast','south-southeast','south','south-southwest','southwest','west-southwest','west','west-northwest','northwest','north-northwest'];
function dirWord(az){ return DIRS16[Math.round(az / 22.5) % 16]; }
function where(alt, az){ return (alt > 70 ? 'Almost overhead' : alt > 50 ? 'High in the ' + dirWord(az) : alt > 25 ? 'In the ' + dirWord(az) : 'Low in the ' + dirWord(az)) + ', ' + Math.round(alt) + '° up (' + fists(alt) + ')'; }
var KIT = {eyes:'Eyes', binoculars:'Binoculars', scope:'Small telescope', smart:'Smart telescope'};
function initWeek(){
  var dataEl = document.getElementById('week-data'); if(!dataEl) return;
  var D = JSON.parse(dataEl.textContent), A = Astronomy, obs = new A.Observer(LAT, LON, ELEV), now = new Date();
  var R = (document.querySelector('link[href*="site.css"]').getAttribute('href').match(/^(\.\.\/)*/) || [''])[0];
  var wk = isoWeek(now);
  // ---- the Moon, night by night
  var nightsW = [], t = now;
  for(var i = 0; i < 7; i++){
    var w = nightWindow(new Date(t.getTime()));
    var ph = A.MoonPhase(w.set), il = A.Illumination(A.Body.Moon, w.set).phase_fraction;
    var mr = A.SearchRiseSet(A.Body.Moon, obs, +1, new Date(w.set.getTime() - 12*36e5), 2), ms = A.SearchRiseSet(A.Body.Moon, obs, -1, mr ? mr.date : w.set, 2);
    var free = 0;
    if(w.dusk && w.dawn){ for(var s = w.dusk.getTime(); s < w.dawn.getTime(); s += 15*60000){ if(bodyAlt(A.Body.Moon, new Date(s), obs) < 0) free += 0.25; } }
    nightsW.push({w:w, ph:ph, il:il, mr:mr && mr.date, ms:ms && ms.date, free:free});
    t = new Date((w.rise || new Date(w.set.getTime() + 15*36e5)).getTime() + 36e5);
  }
  var mw = document.getElementById('moon-week');
  if(mw){
    var maxFree = Math.max.apply(null, nightsW.map(function(n){ return n.free; }));
    mw.innerHTML = nightsW.map(function(n, i){
      return '<div class="mw-night' + (n.free >= maxFree - 0.25 && n.free >= 3 ? ' is-dark' : '') + '"><div class="mw-day">' + (i === 0 ? 'Tonight' : fmt(n.w.set, {weekday:'short'})) + '<small>' + fmt(n.w.set, {month:'short', day:'numeric'}) + '</small></div>' +
        '<div class="mw-ico">' + moonIcon(n.ph) + '</div><div class="mw-pct">' + Math.round(n.il*100) + '%</div>' +
        '<div class="mw-rs">Rises ' + tm(n.mr) + '<br>Sets ' + tm(n.ms) + '</div>' +
        '<div class="mw-free"><b>' + (n.free % 1 ? n.free.toFixed(1).replace('.0','') : n.free) + ' h</b> Moon-free darkness</div></div>';
    }).join('');
    var fe = nightsW[0].il, trend = nightsW[6].il > fe ? 'growing' : 'shrinking';
    var ms = document.getElementById('moon-summary');
    if(ms) ms.textContent = 'The Moon is ' + moonName(nightsW[0].ph).toLowerCase() + ' and ' + trend + ' this week, from ' + Math.round(fe*100) + '% to ' + Math.round(nightsW[6].il*100) + '% lit. ' +
      (maxFree >= 3 ? 'The longest Moon-free darkness is on ' + fmt(nightsW.filter(function(n){ return n.free === maxFree; })[0].w.set, {weekday:'long'}) + ', with ' + maxFree + ' hours.' : 'Moonlight fills most of the dark hours this week, so it is a good week for the Moon, planets and bright clusters.');
  }
  // ---- planets
  var pw = document.getElementById('planet-week');
  if(pw){
    var n0 = nightsW[0].w, ev = new Date((n0.dusk || n0.set).getTime() + 30*60000), mo = n0.dawn ? new Date(n0.dawn.getTime() - 60*60000) : new Date(n0.rise.getTime() - 2*36e5);
    var cards = [];
    ['Venus','Jupiter','Saturn','Mars','Mercury'].forEach(function(p){
      var B = A.Body[p];
      var best = null;
      [[ev, 1, 'Evening sky'], [mo, -1, 'Morning sky']].forEach(function(o){
        var top = null;
        for(var k = 0; k <= 4; k++){
          var tt = new Date(o[0].getTime() + o[1] * k * 36e5);
          var eq = A.Equator(B, tt, obs, true, true), hz = A.Horizon(tt, obs, eq.ra, eq.dec, 'normal');
          if(bodyAlt(A.Body.Sun, tt, obs) > -6) continue;
          if(!top || hz.altitude > top.alt) top = {alt:hz.altitude, az:hz.azimuth, t:tt, when:o[2], ra:eq.ra, dec:eq.dec};
        }
        if(top && top.alt > 10 && (!best || top.alt > best.alt)) best = top;
      });
      if(!best) return;
      var mag = A.Illumination(B, best.t).mag, con = A.Constellation(best.ra, best.dec).name;
      var bright = mag < -1.5 ? 'Brighter than any star' : mag < 0.5 ? 'As bright as the brightest stars' : 'Easy to see';
      cards.push('<article class="planet-card"><div class="pc-head"><h3>' + p + '</h3><span class="pc-when">' + best.when + '</span></div>' +
        '<p class="pc-where">' + where(best.alt, best.az) + ' at ' + tm(best.t) + '.</p>' +
        '<dl><div><dt>Brightness</dt><dd>' + bright + ' (magnitude ' + mag.toFixed(1) + ')</dd></div><div><dt>In</dt><dd>' + con + '</dd></div></dl>' +
        '<p class="pc-note">' + D.planets[p] + '</p></article>');
    });
    pw.innerHTML = cards.join('') || '<p>No bright planets are well placed this week. Uranus and Neptune need a telescope and a star chart.</p>';
  }
  // ---- targets
  var tbox = document.getElementById('targets');
  if(tbox){
    var n1 = nightsW[0], tref = new Date(Math.max(now.getTime(), ((n1.w.dusk || n1.w.set).getTime() + 45*60000)));
    if(tref > (n1.w.dawn || n1.w.rise)) tref = new Date((n1.w.dusk || n1.w.set).getTime() + 45*60000);
    tref = new Date(Math.ceil(tref.getTime() / 18e5) * 18e5);
    var latest = new Date(Math.min((n1.w.dawn || n1.w.rise).getTime(), tref.getTime() + 3*36e5));
    var moonBright = n1.il > 0.55 && bodyAlt(A.Body.Moon, tref, obs) > 0;
    var hash = function(s){ var h = wk; for(var c = 0; c < s.length; c++) h = (h * 31 + s.charCodeAt(c)) % 9973; return h % 17; };
    var cand = D.targets.map(function(o){
      var hz = A.Horizon(tref, obs, o.ra, o.dec, 'normal'), top = {alt:-90};
      for(var s2 = tref.getTime(); s2 <= latest.getTime(); s2 += 30*60000){ var h2 = A.Horizon(new Date(s2), obs, o.ra, o.dec, 'normal'); if(h2.altitude > top.alt) top = {alt:h2.altitude, az:h2.azimuth, t:new Date(s2)}; }
      var faint = o.type === 'Galaxy' || (o.type === 'Nebula' && o.kit.indexOf('smart') < 0);
      var sc = Math.min(top.alt, 55) + hash(o.id) * 1.5 - (moonBright && faint ? 25 : 0) + (o.photos && o.photos.length ? 5 : 0);
      return {o:o, now:hz, top:top, sc:sc, faint:faint};
    }).filter(function(c){ return c.top.alt >= 30; }).sort(function(a, b){ return b.sc - a.sc; });
    var pick = [], types = {}, need = ['eyes','binoculars','scope','smart'];
    need.forEach(function(k){ var c = cand.filter(function(c){ return c.o.kit.indexOf(k) >= 0 && pick.indexOf(c) < 0; })[0]; if(c){ pick.push(c); types[c.o.type] = (types[c.o.type] || 0) + 1; } });
    cand.forEach(function(c){ if(pick.length < 6 && pick.indexOf(c) < 0 && (types[c.o.type] || 0) < 2){ pick.push(c); types[c.o.type] = (types[c.o.type] || 0) + 1; } });
    pick.sort(function(a, b){ return b.top.alt - a.top.alt; });
    var lede = document.getElementById('targets-lede');
    if(lede) lede.textContent = 'Six highlights well placed this week, chosen for every kind of gear' + (moonBright ? '. The Moon is bright, so these lean towards bright clusters and stars.' : '.');
    tbox.innerHTML = pick.map(function(c){
      var o = c.o; o.photo = o.photos && o.photos.length ? o.photos[wk % o.photos.length] : null; var img = o.photo ? '<img src="' + R + o.photo.src + '" alt="' + o.name + ', photographed by ' + o.photo.by + '" loading="lazy">' : '<div class="tg-ph"><span>' + o.id + '</span><small>' + o.type + '</small></div>';
      return '<article class="target" data-kit="' + o.kit.join(' ') + '"><div class="tg-img">' + img + '</div><div class="tg-body">' +
        '<div class="tg-type">' + o.type + (o.id !== o.name ? ', ' + o.id : '') + '</div><h3>' + o.name + '</h3>' +
        '<ul class="tg-kit">' + o.kit.map(function(k){ return '<li>' + KIT[k] + '</li>'; }).join('') + '</ul>' +
        '<p class="tg-where"><b>' + where(c.top.alt, c.top.az) + '</b> at ' + tm(c.top.t) + '.</p>' +
        '<p class="tg-blurb">' + o.blurb + (moonBright && c.faint ? ' Best once the Moon has set.' : '') + '</p>' +
        (CRAC_GUIDES.id[o.id] ? '<p class="tg-credit"><a href="' + R + 'objects/' + CRAC_GUIDES.id[o.id] + '.html">Read the sky guide</a></p>' : '') + (o.photo ? '<p class="tg-credit">Photo: ' + o.photo.by + ', club member. <a href="' + R + 'gallery.html">Gallery</a></p>' : '') + '</div></article>';
    }).join('');
    var btns = $$('.kit-filter button');
    btns.forEach(function(b){ b.addEventListener('click', function(){
      btns.forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var k = b.dataset.kit, shown = 0;
      $$('.target', tbox).forEach(function(el){ var on = k === 'all' || el.dataset.kit.split(' ').indexOf(k) >= 0; el.hidden = !on; if(on) shown++; });
      var e = $('.tg-empty', tbox); if(e) e.remove();
      if(!shown) tbox.insertAdjacentHTML('beforeend', '<p class="tg-empty">None of this week’s picks suit that gear, but check the full list next week.</p>');
    }); });
  }
  // ---- tip of the week
  var tip = document.getElementById('tip');
  if(tip){ var tp = D.tips[wk % D.tips.length]; tip.querySelector('h2').textContent = tp[0]; tip.querySelector('p').textContent = tp[1]; }
}


/* ---------------- member account page (v2.7) ---------------- */
var PREF_LABELS = [
  ['weekly', 'This week’s sky', 'Fridays: the best night of the week and what to look at.'],
  ['clear', 'Clear-sky alerts', 'An afternoon email when a clear night is forecast.'],
  ['aurora', 'Aurora alerts', 'When NOAA forecasts a storm strong enough to see from Campbell River.']
];
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function initAccount(){
  var box = document.getElementById('account'); if(!box) return;
  var q = new URLSearchParams(location.search), tok = q.get('token'), unsub = q.get('unsub');
  if(tok || unsub) history.replaceState(null, '', location.pathname);   // keep one-time codes out of history
  var view = function(html){ box.innerHTML = html; box.focus && box.focus(); };
  var note = function(kind, text){ return '<p class="acct-note ' + kind + '" role="status">' + esc(text) + '</p>'; };
  var resting = function(){ view('<div class="acct-card"><h2 class="t-h3">Accounts are resting overnight</h2><p>The club server is switched off from 11 PM to 7 AM. Member accounts are back after 7 AM.</p><p class="t-small">Need something now? Email <a href="mailto:campbellriverastronomyclub@gmail.com">campbellriverastronomyclub@gmail.com</a>.</p></div>'); };
  var fail = function(e){ if(e && e.resting) return resting(); view('<div class="acct-card">' + note('err', 'We could not reach the club server. Please try again in a minute.') + '</div>'); };
  var signedOut = function(msg){
    view('<div class="acct-card">' + (msg || '') + '<h2 class="t-h3">Sign in to your member account</h2><p>Enter the email you joined with. We will email you a one-time sign-in link, so there is no password to remember.</p>' +
      '<form class="form acct-form" id="acct-signin"><label>Email<input type="email" name="email" required autocomplete="email"></label><button class="btn btn-primary" type="submit">Email me a sign-in link</button><p class="form-msg" aria-live="polite"></p></form>' +
      '<p class="t-small mt-2">Not a member yet? <a href="' + rootPath() + 'join.html#membership">Join free</a>.</p></div>');
    var f = document.getElementById('acct-signin');
    f.addEventListener('submit', function(e){
      e.preventDefault(); var m = f.querySelector('.form-msg'), b = f.querySelector('button'); b.disabled = true; m.className = 'form-msg'; m.textContent = 'Sending…';
      api('/api/auth/request-link', {method:'POST', auth:false, body:new URLSearchParams({email:f.email.value})}).then(function(j){
        m.className = 'form-msg ' + (j.ok ? 'ok' : 'err'); m.textContent = j.ok ? j.message : j.error;
      }).catch(function(err){ m.className = 'form-msg err'; m.textContent = err && err.resting ? 'Accounts are resting overnight (11 PM to 7 AM). Please try again after 7 AM.' : 'We could not reach the club server. Please try again.'; })
        .then(function(){ b.disabled = false; });
    });
  };
  var signedIn = function(m, msg){
    var prefs = PREF_LABELS.map(function(p){ return '<label class="acct-toggle"><input type="checkbox" name="' + p[0] + '"' + (m.prefs[p[0]] ? ' checked' : '') + '><span><b>' + p[1] + '</b><small>' + p[2] + '</small></span></label>'; }).join('');
    view((msg || '') +
      '<div class="acct-grid"><div class="acct-card"><span class="t-label">Member since ' + esc(m.since) + '</span><h2 class="t-h3">' + esc(m.name || 'Member') + '</h2><p class="acct-email">' + esc(m.email) + '</p>' +
      '<form class="form acct-form" id="acct-prefs"><fieldset><legend>Emails you get</legend>' + prefs + '<p class="t-small mt-0">The club newsletter goes to every member. To stop it, reply “unsubscribe” to any issue.</p></fieldset>' +
      '<label>Name<input type="text" name="name" value="' + esc(m.name) + '" autocomplete="name"></label>' +
      '<label>Phone <span class="hint">(optional)</span><input type="tel" name="phone" value="' + esc(m.phone) + '" autocomplete="tel"></label>' +
      '<button class="btn btn-primary" type="submit">Save changes</button><p class="form-msg" aria-live="polite"></p></form></div>' +
      '<div><div class="acct-card"><h2 class="t-h3">Change your email</h2><p>We will send a confirmation link to the new address. Your email changes once you open it.</p>' +
      '<form class="form acct-form" id="acct-email"><label>New email<input type="email" name="email" required autocomplete="email"></label><button class="btn btn-ghost" type="submit">Send confirmation</button><p class="form-msg" aria-live="polite"></p></form></div>' +
      '<div class="acct-card"><h2 class="t-h3">Sign out or leave</h2><div class="btn-row"><button class="btn btn-ghost" type="button" id="acct-out">Sign out</button><button class="btn btn-danger" type="button" id="acct-del">Delete my account</button></div><p class="form-msg" id="acct-del-msg" aria-live="polite"></p></div></div></div>');
    var pf = document.getElementById('acct-prefs');
    pf.addEventListener('submit', function(e){
      e.preventDefault(); var msgEl = pf.querySelector('.form-msg'), data = new URLSearchParams();
      PREF_LABELS.forEach(function(p){ data.append(p[0], pf[p[0]].checked ? 'true' : 'false'); });
      data.append('name', pf.name.value); data.append('phone', pf.phone.value);
      msgEl.className = 'form-msg'; msgEl.textContent = 'Saving…';
      api('/api/account/preferences', {method:'POST', body:data}).then(function(j){
        if(j._status === 401){ store.del(SESSION_KEY); return signedOut(note('err', 'Please sign in again.')); }
        msgEl.className = 'form-msg ' + (j.ok ? 'ok' : 'err'); msgEl.textContent = j.ok ? 'Saved.' : j.error;
      }).catch(fail);
    });
    var ef = document.getElementById('acct-email');
    ef.addEventListener('submit', function(e){
      e.preventDefault(); var msgEl = ef.querySelector('.form-msg'); msgEl.className = 'form-msg'; msgEl.textContent = 'Sending…';
      api('/api/account/email', {method:'POST', body:new URLSearchParams({email:ef.email.value})}).then(function(j){
        msgEl.className = 'form-msg ' + (j.ok ? 'ok' : 'err'); msgEl.textContent = j.ok ? j.message : j.error;
      }).catch(fail);
    });
    document.getElementById('acct-out').addEventListener('click', function(){
      api('/api/auth/logout', {method:'POST'}).catch(function(){}).then(function(){ store.del(SESSION_KEY); signedOut(note('ok', 'You are signed out.')); });
    });
    var del = document.getElementById('acct-del'), armed = false;
    del.addEventListener('click', function(){
      var dm = document.getElementById('acct-del-msg');
      if(!armed){ armed = true; del.textContent = 'Yes, delete my account'; dm.className = 'form-msg err'; dm.textContent = 'This removes your membership and all your email settings. Select the button again to confirm.'; return; }
      api('/api/account/delete', {method:'POST'}).then(function(j){
        if(j.ok){ store.del(SESSION_KEY); signedOut(note('ok', 'Your account has been deleted. You are always welcome back.')); }
      }).catch(fail);
    });
  };
  var load = function(msg){
    if(!store.get(SESSION_KEY)) return signedOut(msg);
    api('/api/account').then(function(j){
      if(!j.ok){ store.del(SESSION_KEY); return signedOut(msg || note('err', 'Please sign in again.')); }
      signedIn(j.member, msg);
    }).catch(fail);
  };
  view('<div class="acct-card"><p class="t-small">Connecting to the club server…</p></div>');
  if(tok){
    api('/api/auth/verify', {method:'POST', auth:false, headers:{'Content-Type':'application/json'}, body:JSON.stringify({token:tok})}).then(function(j){
      if(!j.ok) return load(note('err', j.error));
      store.set(SESSION_KEY, j.session);
      signedIn(j.member, note('ok', j.changed ? 'Your email has been changed.' : 'You are signed in.'));
    }).catch(fail);
  } else if(unsub){
    api('/api/unsubscribe', {method:'POST', auth:false, body:new URLSearchParams({code:unsub})}).then(function(j){
      load(note(j.ok ? 'ok' : 'err', j.ok ? j.message + ' Sign in to change any of your emails.' : j.error));
    }).catch(fail);
  } else load();
}


/* ---------------- Environment Canada weather alerts (v2.10) ----------------
   Shows any active alert for Campbell River as a bar under the header on every
   page, using ECCC's colour-coded alerts. Wording is shown exactly as issued. */
var ECCC_PAGE = 'https://weather.gc.ca/en/forecast/hourly/index.html?coords=50.02%2C-125.25';
// The feed is searched by a box, which also catches the mainland zone across the water. Keep an
// alert if it names Campbell River, or its area covers the town, or it has no usable shape.
function alertIsLocal(f){
  if(/campbell river/i.test((f.properties || {}).feature_name_en || '')) return true;
  var g = f.geometry || {}, polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null;
  if(!polys || !polys.length) return true;
  var inRing = function(p, r){ var c = false; for(var i = 0, j = r.length - 1; i < r.length; j = i++){ if((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; } return c; };
  return [[-125.27, 50.02], [-125.30, 50.02], [-125.26, 49.99], [-125.29, 50.05]].some(function(p){
    return polys.some(function(rs){ return inRing(p, rs[0]) && !rs.slice(1).some(function(h){ return inRing(p, h); }); });
  });
}
function initAlerts(){
  var KEY = 'crac-alerts-2', cached = null;
  try{ cached = JSON.parse(sessionStorage.getItem(KEY) || 'null'); }catch(e){}
  var show = function(list){
    var old = document.getElementById('wx-alerts'); if(old) old.remove();
    if(!list || !list.length) return;
    var html = '<div id="wx-alerts" role="region" aria-label="Weather alerts">' + list.map(function(a){
      return '<div class="wx-alert wx-' + a.colour + '"><div class="c-wrap"><span class="wx-dot" aria-hidden="true"></span>' +
        '<p><b>' + esc(a.name) + '</b><span>' + esc(a.area) + (a.until ? '. In effect until ' + esc(a.until) : '') + '.</span></p>' +
        '<a href="' + ECCC_PAGE + '" rel="noopener">Details from Environment Canada</a></div></div>';
    }).join('') + '</div>';
    var hdr = document.querySelector('.c-header');
    if(hdr) hdr.insertAdjacentHTML('afterend', html);
  };
  if(cached && Date.now() - cached.at < 10*60000) return show(cached.list);
  var url = 'https://api.weather.gc.ca/collections/weather-alerts/items?f=json&lang=en&limit=100&bbox=-125.32,49.97,-125.18,50.08';
  fetch(url).then(function(r){ return r.json(); }).then(function(d){
    var now = Date.now(), seen = {}, list = [];
    (d.features || []).forEach(function(f){
      var p = f.properties || {};
      var status = String(p.status_en || '').toLowerCase();
      if(/ended|cancel/.test(status) || !alertIsLocal(f)) return;
      var exp = Date.parse(p.event_end_datetime || p.expiration_datetime || '');
      if(exp && exp < now) return;
      var name = p.alert_name_en || p.alert_short_name_en || 'Weather alert';
      var colour = String(p.risk_colour_en || '').toLowerCase();
      colour = /red/.test(colour) ? 'red' : /orange/.test(colour) ? 'orange' : /yellow/.test(colour) ? 'yellow' : 'grey';
      var key = name + '|' + colour; if(seen[key]) return; seen[key] = 1;
      var until = exp ? fmt(new Date(exp), {weekday:'short'}) + ' ' + tm(new Date(exp)) : '';
      list.push({name: name.charAt(0).toUpperCase() + name.slice(1), area: p.feature_name_en || 'Campbell River area', colour: colour, until: until});
    });
    var rank = {red:0, orange:1, yellow:2, grey:3}; list.sort(function(a, b){ return rank[a.colour] - rank[b.colour]; });
    try{ sessionStorage.setItem(KEY, JSON.stringify({at: Date.now(), list: list})); }catch(e){}
    show(list);
  }).catch(function(e){ if(window.console) console.warn('Weather alerts unavailable', e); });
}

/* ---------------- night forecast charts (v2.10) ----------------
   48 hours of Environment Canada model data, drawn as small synchronized charts
   with night shading and a shared hover read-out. */
/* ---------------- weather for observers (Sky Conditions page) ---------------- */
// Current conditions, a live wind map, one chart card with a switch between
// temperature, cloud, rain, wind and humidity, and rain totals.
// Data: Environment Canada models through Open-Meteo. Coastline: Natural Earth.
var WX_ICONS = {
  sun:'<circle cx="12" cy="12" r="4.2" fill="#ffd257"/><g stroke="#ffd257" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/></g>',
  moon:'<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.9A7 7 0 0 1 15.5 3.5z" fill="#e8ecf4"/>',
  cloud:'<path d="M7 18.5h10.2a4.1 4.1 0 0 0 .5-8.2 5.6 5.6 0 0 0-10.8 1.3A3.5 3.5 0 0 0 7 18.5z" fill="#dfe5ee"/>',
  sunCloud:'<circle cx="8.5" cy="8.5" r="3.4" fill="#ffd257"/><g stroke="#ffd257" stroke-width="1.5" stroke-linecap="round"><path d="M8.5 2.3v1.6M2.3 8.5h1.6M4.1 4.1l1.1 1.1M12.9 4.1l-1.1 1.1"/></g><path d="M8.5 20h9.4a3.7 3.7 0 0 0 .4-7.4 5 5 0 0 0-9.6 1.2A3.1 3.1 0 0 0 8.5 20z" fill="#dfe5ee"/>',
  moonCloud:'<path d="M11.8 2.8a6 6 0 1 0 3.6 9.8 5 5 0 0 1-3.6-9.8z" fill="#e8ecf4"/><path d="M8.5 20h9.4a3.7 3.7 0 0 0 .4-7.4 5 5 0 0 0-9.6 1.2A3.1 3.1 0 0 0 8.5 20z" fill="#cfd6e1"/>',
  rain:'<path d="M7 14.5h10.2a4.1 4.1 0 0 0 .5-8.2 5.6 5.6 0 0 0-10.8 1.3A3.5 3.5 0 0 0 7 14.5z" fill="#dfe5ee"/><g stroke="#5fc4ff" stroke-width="1.8" stroke-linecap="round"><path d="M8.5 17.2l-1 2.6M12.5 17.2l-1 2.6M16.5 17.2l-1 2.6"/></g>',
  snow:'<path d="M7 14.5h10.2a4.1 4.1 0 0 0 .5-8.2 5.6 5.6 0 0 0-10.8 1.3A3.5 3.5 0 0 0 7 14.5z" fill="#dfe5ee"/><g fill="#ffffff"><circle cx="8.5" cy="18.4" r="1.2"/><circle cx="12.5" cy="20" r="1.2"/><circle cx="16.5" cy="18.4" r="1.2"/></g>',
  fog:'<path d="M7 12.5h10.2a4.1 4.1 0 0 0 .5-8.2 5.6 5.6 0 0 0-10.8 1.3A3.5 3.5 0 0 0 7 12.5z" fill="#cfd6e1"/><g stroke="#cfd6e1" stroke-width="1.8" stroke-linecap="round"><path d="M5 16h14M7 19.5h10"/></g>',
  storm:'<path d="M7 13.5h10.2a4.1 4.1 0 0 0 .5-8.2 5.6 5.6 0 0 0-10.8 1.3A3.5 3.5 0 0 0 7 13.5z" fill="#cfd6e1"/><path d="M12.8 13.5 10 18h2.6l-1.4 4.2L15.4 16h-2.7l1.6-2.5z" fill="#ffd257"/>'
};
function wxIcon(code, cloud, day, size){
  var sc = skyScene(code, cloud, day), k;
  if(sc.storm) k = 'storm'; else if(sc.k === 'rain') k = 'rain'; else if(sc.k === 'snow') k = 'snow'; else if(sc.k === 'fog') k = 'fog';
  else if(sc.k === 'cloudy') k = 'cloud'; else if(sc.k === 'partly') k = day ? 'sunCloud' : 'moonCloud'; else k = day ? 'sun' : 'moon';
  return '<svg class="wx-ic" viewBox="0 0 24 24" width="' + (size || 24) + '" height="' + (size || 24) + '" aria-hidden="true">' + WX_ICONS[k] + '</svg>';
}
function compass(deg){ return ['N','NE','E','SE','S','SW','W','NW'][Math.round(((deg % 360) + 360) % 360 / 45) % 8]; }
function wxCache(key, mins, url){
  try{ var c = JSON.parse(sessionStorage.getItem(key) || 'null'); if(c && Date.now() - c.t < mins*60000) return Promise.resolve(c.d); }catch(e){}
  return fetch(url).then(function(r){ if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function(d){
    try{ sessionStorage.setItem(key, JSON.stringify({t:Date.now(), d:d})); }catch(e){}
    return d;
  });
}
function initWeather(){
  if(!document.getElementById('wx-chart') || !window.fetch) return;
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
    '&current=temperature_2m,apparent_temperature,weather_code,cloud_cover,is_day,wind_speed_10m,wind_gusts_10m,wind_direction_10m,relative_humidity_2m,dew_point_2m' +
    '&hourly=temperature_2m,apparent_temperature,dew_point_2m,relative_humidity_2m,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation,weather_code,is_day' +
    '&timezone=' + encodeURIComponent(API_TZ) + '&past_hours=24&forecast_hours=48' + MODELS;
  var dataP = wxCache('crac-wx', 10, url);
  initWindMap(dataP);
  dataP.then(function(d){
    var h = d.hourly, off = (d.utc_offset_seconds || 0) * 1000, A = window.Astronomy, obs = A ? new A.Observer(LAT, LON, ELEV) : null;
    var num = function(a, i){ return a && a[i] != null ? a[i] : null; };
    var all = h.time.map(function(s, i){
      var t = new Date(Date.UTC(+s.slice(0,4), +s.slice(5,7)-1, +s.slice(8,10), +s.slice(11,13)) - off);
      return {t:t, temp:num(h.temperature_2m, i), feel:num(h.apparent_temperature, i), dew:num(h.dew_point_2m, i), rh:num(h.relative_humidity_2m, i),
        cloud:num(h.cloud_cover, i), low:num(h.cloud_cover_low, i), mid:num(h.cloud_cover_mid, i), high:num(h.cloud_cover_high, i),
        wind:num(h.wind_speed_10m, i), gust:num(h.wind_gusts_10m, i), rain:rainChance(h, i), mm:num(h.precipitation, i) || 0,
        code:num(h.weather_code, i) != null ? h.weather_code[i] : ((h.precipitation && h.precipitation[i] > 0.2) ? 61 : (h.cloud_cover[i] >= 85 ? 3 : h.cloud_cover[i] >= 40 ? 2 : 0)), day:h.is_day ? h.is_day[i] === 1 : true, night: obs ? bodyAlt(A.Body.Sun, t, obs) < -6 : false};
    });
    var now = Date.now();
    var past24 = all.filter(function(r){ return r.t.getTime() <= now && r.t.getTime() > now - 864e5; });
    var next24 = all.filter(function(r){ return r.t.getTime() > now && r.t.getTime() <= now + 864e5; });
    var rows = all.filter(function(r){ return r.t.getTime() > now - 12*36e5; }).slice(0, 48);
    if(!rows.length) throw new Error('no data');
    var c = d.current || {};
    var closest = all.reduce(function(b, r){ return Math.abs(r.t.getTime() - now) < Math.abs(b.t.getTime() - now) ? r : b; }, all[0]);
    if(c.weather_code == null) c.weather_code = closest.code;
    if(c.cloud_cover == null) c.cloud_cover = closest.cloud;
    if(c.is_day == null) c.is_day = closest.day ? 1 : 0;
    var curT = c.temperature_2m != null ? c.temperature_2m : rows[0].temp;
    var day24 = all.filter(function(r){ return Math.abs(r.t.getTime() - now) <= 12*36e5; });
    var hiT = Math.max.apply(null, day24.map(function(r){ return r.temp; })), loT = Math.min.apply(null, day24.map(function(r){ return r.temp; }));
    var sc = skyScene(c.weather_code, c.cloud_cover, c.is_day === 1);

    /* ----- now card ----- */
    var nowBox = document.getElementById('wx-now');
    if(nowBox){
      nowBox.classList.add('sky-on', 'sky-' + sc.k, c.is_day === 1 ? 'sky-day' : 'sky-night');
      nowBox.querySelector('.wx-now-body').innerHTML =
        '<p class="wx-place">Campbell River</p>' +
        '<div class="wx-temp"><span>' + Math.round(curT) + '°</span>' + wxIcon(c.weather_code, c.cloud_cover, c.is_day === 1, 56) + '</div>' +
        '<p class="wx-cond">' + sc.label + '</p>' +
        '<p class="wx-hl">H:' + Math.round(hiT) + '°&nbsp; L:' + Math.round(loT) + '°' + (c.apparent_temperature != null ? '&nbsp; Feels like ' + Math.round(c.apparent_temperature) + '°' : '') + '</p>' +
        '<dl class="wx-stats">' +
          '<div><dt>Cloud</dt><dd>' + (c.cloud_cover != null ? c.cloud_cover + '%' : '–') + '</dd></div>' +
          '<div><dt>Wind</dt><dd>' + (c.wind_speed_10m != null ? compass(c.wind_direction_10m) + ' ' + Math.round(c.wind_speed_10m) + ' km/h' : '–') + '</dd></div>' +
          '<div><dt>Humidity</dt><dd>' + (c.relative_humidity_2m != null ? c.relative_humidity_2m + '%' : '–') + '</dd></div>' +
          '<div><dt>Dew point</dt><dd>' + (c.dew_point_2m != null ? Math.round(c.dew_point_2m) + '°' : '–') + '</dd></div>' +
        '</dl>';
      var sky = nowBox.querySelector('.tn-sky'); if(sky && !sky.querySelector('canvas')) skyCanvas(sky, sc, c.is_day === 1, c.weather_code);
    }

    /* ----- rain totals ----- */
    var tot = document.getElementById('wx-totals');
    if(tot){
      var sum = function(a){ return a.reduce(function(s, r){ return s + (r.mm || 0); }, 0); };
      var mmTxt = function(v){ return v < 0.5 ? (v > 0 ? 'Under 1 mm' : 'None') : Math.round(v) + ' mm'; };
      var peak = next24.reduce(function(b, r){ return r.rain > b.rain ? r : b; }, {rain:-1});
      tot.innerHTML =
        '<div class="wx-card wx-tot"><span class="wx-k">Last 24 hours</span><b>' + mmTxt(sum(past24)) + '</b><span>Rain and melted snow</span></div>' +
        '<div class="wx-card wx-tot"><span class="wx-k">Next 24 hours</span><b>' + mmTxt(sum(next24)) + '</b><span>Expected rain and melted snow</span></div>' +
        '<div class="wx-card wx-tot"><span class="wx-k">Highest chance of rain</span><b>' + (peak.rain >= 0 ? Math.round(peak.rain) + '%' : '–') + '</b><span>' + (peak.t ? 'Around ' + tm(peak.t) + ', ' + fmt(peak.t, {weekday:'long'}) : '') + '</span></div>';
    }

    /* ----- chart card ----- */
    var card = document.getElementById('wx-chart'); if(!card) return;
    var V = {
      temp:{label:'Temperature', unit:'°', series:[['temp','Temperature','#38d6e6',1],['dew','Dew point','#9aa7ff',0]], hl:true, dew:true,
        alt:{key:'feel', label:'Feels like'}, note:'When temperature and dew point meet, dew forms on telescopes. The bar along the bottom marks hours with a high dew risk.'},
      cloud:{label:'Cloud', unit:'%', min:0, max:100, series:[['cloud','Total cloud','#cfd8e3',1],['low','Low','#38d6e6',0],['mid','Middle','#9aa7ff',0],['high','High','#ffffff',0]],
        note:'Low cloud blocks everything. Thin high cloud only dims faint objects.'},
      rain:{label:'Rain', unit:'%', min:0, max:100, peak:true, series:[['rain','Chance of rain','#5fc4ff',1]], note:'Chance of rain each hour. The chance for a whole day is usually higher than for any single hour.'},
      wind:{label:'Wind', unit:' km/h', min:0, series:[['wind','Wind','#38d6e6',1],['gust','Gusts','#cfd8e3',0]], peak:'gust', note:'Above about 25 km/h, telescopes shake and long exposures blur.'},
      rh:{label:'Humidity', unit:'%', min:0, max:100, series:[['rh','Humidity','#9aa7ff',1]], note:'High humidity softens the view and speeds up dew.'}
    };
    var cur = 'temp', feel = false;
    try{ var saved = localStorage.getItem('crac-wx-view'); if(V[saved]) cur = saved; }catch(e){}
    card.innerHTML =
      '<div class="wx-seg" role="group" aria-label="Choose what the chart shows">' + Object.keys(V).map(function(k){ return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === cur) + '">' + V[k].label + '</button>'; }).join('') + '</div>' +
      '<div class="wx-head" aria-live="polite"></div>' +
      '<div class="wx-icons" aria-hidden="true"></div>' +
      '<div class="wx-plot"></div>' +
      '<div class="wx-sub" hidden><button type="button" data-f="0" aria-pressed="true">Actual</button><button type="button" data-f="1" aria-pressed="false">Feels like</button></div>' +
      '<p class="wx-note"></p>' +
      '<details class="nf-table"><summary>Show the numbers as a table</summary><div class="tbl-wrap"><table><thead><tr><th scope="col">Time</th><th scope="col">Sky</th><th scope="col">Temp (feels)</th><th scope="col">Dew point</th><th scope="col">Cloud low / mid / high</th><th scope="col">Wind (gusts)</th><th scope="col">Rain</th><th scope="col">Humidity</th></tr></thead><tbody>' +
      rows.map(function(r){ return '<tr' + (r.night ? ' class="is-night"' : '') + (r.t.getTime() <= now ? ' data-past' : '') + '><td>' + fmt(r.t, {weekday:'short', hour:'numeric'}) + '</td><td>' + skyScene(r.code, r.cloud, r.day).label + '</td><td>' + Math.round(r.temp) + '° (' + Math.round(r.feel != null ? r.feel : r.temp) + '°)</td><td>' + Math.round(r.dew) + '°</td><td>' + r.low + ' / ' + r.mid + ' / ' + r.high + '%</td><td>' + Math.round(r.wind) + ' (' + Math.round(r.gust) + ') km/h</td><td>' + Math.round(r.rain) + '% · ' + (Math.round(r.mm*10)/10) + ' mm</td><td>' + r.rh + '%</td></tr>'; }).join('') +
      '</tbody></table></div></details>';
    var plot = card.querySelector('.wx-plot'), head = card.querySelector('.wx-head'), icons = card.querySelector('.wx-icons'), sub = card.querySelector('.wx-sub');
    var n = rows.length, nowI = 0;
    rows.forEach(function(r, i){ if(r.t.getTime() <= now) nowI = i; });
    var nowFrac = Math.min(1, Math.max(0, (now - rows[nowI].t.getTime()) / 36e5));
    var key = function(s){ return s[0] === 'temp' && feel ? 'feel' : s[0]; };
    var hourLbl = function(t){ var hh = Number(fmt(t, {hour:'numeric', hourCycle:'h23'})) % 24; return hh === 0 ? '12AM' : hh === 12 ? '12PM' : hh < 12 ? hh + 'AM' : (hh-12) + 'PM'; };
    var draw = function(){
      var v = V[cur], W = plot.clientWidth || 600, H = W < 560 ? 200 : 240, L = 8, R = 44, T = 18, B = 28;
      var cw = W - L - R, X = function(i){ return L + cw * i / (n - 1); };
      var vals = []; v.series.forEach(function(s){ rows.forEach(function(r){ var x = r[key(s)]; if(x != null) vals.push(x); }); });
      var lo = v.min != null ? v.min : Math.floor(Math.min.apply(null, vals) - 2), hi = v.max != null ? v.max : Math.ceil(Math.max.apply(null, vals) + 2);
      if(v.min === 0 && v.max == null) hi = Math.max(10, Math.ceil(Math.max.apply(null, vals) / 10) * 10);
      if(hi - lo < 6){ hi += 3; lo -= 3; }
      var Y = function(val){ return T + (H - T - B) * (1 - (val - lo) / (hi - lo)); };
      var nx = X(nowI + nowFrac), svg = '<defs>' +
        '<pattern id="wx-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(255,255,255,.07)" stroke-width="3"/></pattern>' +
        '<linearGradient id="wx-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + v.series[0][2] + '" stop-opacity=".42"/><stop offset="1" stop-color="' + v.series[0][2] + '" stop-opacity=".02"/></linearGradient>' +
        '<clipPath id="wx-past"><rect x="0" y="0" width="' + nx.toFixed(1) + '" height="' + H + '"/></clipPath>' +
        '<clipPath id="wx-fut"><rect x="' + nx.toFixed(1) + '" y="0" width="' + (W - nx).toFixed(1) + '" height="' + H + '"/></clipPath></defs>';
      // dark hours and dew risk
      var runs = function(test, cls){ var s = -1; for(var i = 0; i <= n; i++){ var on = i < n && test(rows[i]); if(on && s < 0) s = i; if(!on && s >= 0){ var x0 = Math.max(L, X(s) - cw/(n-1)/2), x1 = Math.min(W - R, X(i-1) + cw/(n-1)/2); svg += '<rect x="' + x0.toFixed(1) + '" y="' + T + '" width="' + (x1 - x0).toFixed(1) + '" height="' + (H-T-B) + '" class="' + cls + '"/>'; s = -1; } } };
      runs(function(r){ return r.night; }, 'wx-night');
      // grid, right-hand axis
      var stp = [1,2,5,10,20,25,50].filter(function(x){ return (hi - lo) / x <= 5; })[0] || 50;
      if(v.max === 100) stp = 25;
      lo = Math.floor(lo / stp) * stp; hi = Math.ceil(hi / stp) * stp;
      for(var gv = lo; gv <= hi + 1e-9; gv += stp){ var gy = Y(gv); svg += '<line x1="' + L + '" x2="' + (W-R) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" class="wx-gl"/><text x="' + (W - R + 8) + '" y="' + (gy + 4).toFixed(1) + '" class="wx-y">' + Math.round(gv) + (v.unit === '%' ? '%' : v.unit === '°' ? '°' : '') + '</text>'; }
      // hour ticks every 6 hours
      var every = W < 560 ? 12 : 6;
      rows.forEach(function(r, i){ var hh = Number(fmt(r.t, {hour:'numeric', hourCycle:'h23'})) % 24; if(hh % every === 0){ svg += '<line x1="' + X(i).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y1="' + T + '" y2="' + (H-B) + '" class="wx-tick"/><text x="' + X(i).toFixed(1) + '" y="' + (H-8) + '" class="wx-x">' + (hh === 0 ? fmt(r.t, {weekday:'short'}).toUpperCase() : hourLbl(r.t)) + '</text>'; } });
      if(v.dew){ var ds = -1; for(var di = 0; di <= n; di++){ var on = di < n && rows[di].temp - rows[di].dew < 2; if(on && ds < 0) ds = di; if(!on && ds >= 0){ var dx0 = Math.max(L, X(ds) - cw/(n-1)/2), dx1 = Math.min(W - R, X(di-1) + cw/(n-1)/2); svg += '<rect x="' + dx0.toFixed(1) + '" y="' + (H-B-5) + '" width="' + (dx1 - dx0).toFixed(1) + '" height="5" rx="2" class="wx-dew"/>'; ds = -1; } } }
      // past hours hatched
      svg += '<rect x="' + L + '" y="' + T + '" width="' + Math.max(0, nx - L).toFixed(1) + '" height="' + (H-T-B) + '" fill="url(#wx-hatch)"/>';
      // series: area under the main one, lines for all; dashed and dim before now
      v.series.slice().reverse().forEach(function(s){
        var k = key(s), pts = rows.map(function(r, i){ return r[k] == null ? null : [X(i), Y(r[k])]; }).filter(Boolean);
        if(pts.length < 2) return;
        var line = 'M' + pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L');
        if(s[3]) svg += '<path d="' + line + 'L' + pts[pts.length-1][0].toFixed(1) + ',' + Y(lo).toFixed(1) + 'L' + pts[0][0].toFixed(1) + ',' + Y(lo).toFixed(1) + 'Z" fill="url(#wx-fill)"/>';
        var sw = s[3] ? 3 : 1.6;
        svg += '<path d="' + line + '" fill="none" stroke="' + s[2] + '" stroke-width="' + sw + '" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="5 5" opacity=".55" clip-path="url(#wx-past)"/>';
        svg += '<path d="' + line + '" fill="none" stroke="' + s[2] + '" stroke-width="' + sw + '" stroke-linejoin="round" stroke-linecap="round" clip-path="url(#wx-fut)"/>';
      });
      // now line and dot
      var mk = key(v.series[0]), a = rows[nowI][mk], b = rows[Math.min(n-1, nowI+1)][mk], nv = a + (b - a) * nowFrac;
      svg += '<line x1="' + nx.toFixed(1) + '" x2="' + nx.toFixed(1) + '" y1="' + T + '" y2="' + (H-B) + '" class="wx-now-ln"/>';
      svg += '<circle cx="' + nx.toFixed(1) + '" cy="' + Y(nv).toFixed(1) + '" r="5.5" fill="#fff" stroke="#0d141c" stroke-width="2.5"/>';
      // high and low (or peak) in the next 24 hours
      var fut = []; rows.forEach(function(r, i){ var dt = r.t.getTime() - now; if(dt > 0 && dt <= 864e5 && r[mk] != null) fut.push(i); });
      var mark = function(i, lbl, above){ var x = X(i), y = Y(rows[i][mk]); svg += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5" fill="' + v.series[0][2] + '" stroke="#0d141c" stroke-width="2.5"/><text x="' + x.toFixed(1) + '" y="' + (above ? y - 12 : y + 20).toFixed(1) + '" class="wx-hl-t">' + lbl + '</text>'; };
      if(fut.length){
        var iMax = fut.reduce(function(m, i){ return rows[i][mk] > rows[m][mk] ? i : m; }, fut[0]);
        var iMin = fut.reduce(function(m, i){ return rows[i][mk] < rows[m][mk] ? i : m; }, fut[0]);
        if(v.hl){ mark(iMax, 'H', true); if(iMin !== iMax) mark(iMin, 'L', Y(rows[iMin][mk]) > H - B - 28); }
        else if(v.peak && rows[iMax][mk] > 0) mark(iMax, 'Peak', true);
      }
      svg += '<line class="wx-cross" x1="0" x2="0" y1="' + T + '" y2="' + (H-B) + '" visibility="hidden"/><circle class="wx-cdot" r="4.5" fill="#fff" visibility="hidden"/>';
      plot.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + v.label + ' for the past 12 hours and next 36 hours. Full numbers are in the table below.">' + svg + '</svg><div class="wx-tip" hidden></div>';
      // weather icons along the top, lined up with the chart
      var step = W < 560 ? 6 : 3, ic = '';
      for(var j = 0; j < n; j += step){ var r = rows[j]; ic += '<span style="left:' + (X(j) / W * 100).toFixed(2) + '%"' + (r.t.getTime() < now - 36e5 ? ' class="past"' : '') + '>' + wxIcon(r.code, r.cloud, r.day, 22) + '</span>'; }
      icons.innerHTML = ic; icons.style.marginRight = '0';
      // heading summary
      var nowRow = rows[nowI], pk = fut.length ? fut.reduce(function(m, i){ return rows[i][mk] > rows[m][mk] ? i : m; }, fut[0]) : nowI;
      var summ = {
        temp: '<b>' + Math.round(feel ? (c.apparent_temperature != null ? c.apparent_temperature : nowRow.feel) : curT) + '°</b><span>' + (feel ? 'Feels like now' : 'Now') + ', H:' + Math.round(hiT) + '° L:' + Math.round(loT) + '°</span>',
        cloud: '<b>' + Math.round(nowRow.cloud) + '%</b><span>Cloud now</span>',
        rain: '<b>' + Math.round(rows[pk].rain) + '%</b><span>Highest chance in the next 24 hours, around ' + tm(rows[pk].t) + '</span>',
        wind: '<b>' + Math.round(nowRow.wind) + ' km/h</b><span>Wind now' + (fut.length ? ', gusts to ' + Math.round(rows[fut.reduce(function(m, i){ return rows[i].gust > rows[m].gust ? i : m; }, fut[0])].gust) + ' km/h in the next 24 hours' : '') + '</span>',
        rh: '<b>' + Math.round(nowRow.rh) + '%</b><span>Humidity now</span>'
      };
      head.innerHTML = summ[cur];
      card.querySelector('.wx-note').innerHTML = '<span class="wx-legend">' + v.series.map(function(s){ return '<span><i style="--k:' + s[2] + '"></i>' + (s[0] === 'temp' && feel ? 'Feels like' : s[1]) + '</span>'; }).join('') + '<span><i class="wx-lg-night"></i>Dark hours</span>' + (v.dew ? '<span><i class="wx-lg-dew"></i>Dew risk</span>' : '') + '</span>' + v.note;
      sub.hidden = !v.alt;
      // hover and touch
      var tip = plot.querySelector('.wx-tip'), cross = plot.querySelector('.wx-cross'), cdot = plot.querySelector('.wx-cdot');
      var move = function(e){
        var rect = plot.getBoundingClientRect(), x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left, sx = x / rect.width * W;
        var i = Math.max(0, Math.min(n-1, Math.round((sx - L) / cw * (n - 1)))), r = rows[i], px = X(i);
        cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('visibility', 'visible');
        if(r[mk] != null){ cdot.setAttribute('cx', px); cdot.setAttribute('cy', Y(r[mk])); cdot.setAttribute('visibility', 'visible'); }
        tip.innerHTML = '<b>' + fmt(r.t, {weekday:'short', hour:'numeric'}).replace('a.m.','AM').replace('p.m.','PM') + (r.t.getTime() <= now ? ' (past)' : '') + '</b><span class="wx-tip-sky">' + wxIcon(r.code, r.cloud, r.day, 16) + skyScene(r.code, r.cloud, r.day).label + '</span>' +
          v.series.map(function(s){ var k = key(s); return r[k] == null ? '' : '<span><i style="--k:' + s[2] + '"></i>' + (k === 'feel' ? 'Feels like' : s[1]) + ' ' + Math.round(r[k]) + v.unit + '</span>'; }).join('') +
          (cur === 'rain' ? '<span>Amount ' + (Math.round(r.mm*10)/10) + ' mm</span>' : '');
        tip.hidden = false; var tw = tip.offsetWidth || 160; tip.style.left = Math.min(rect.width - tw, Math.max(0, x - tw/2)) + 'px';
      };
      var leave = function(){ tip.hidden = true; cross.setAttribute('visibility', 'hidden'); cdot.setAttribute('visibility', 'hidden'); };
      plot.onmousemove = move; plot.ontouchstart = move; plot.ontouchmove = move; plot.onmouseleave = leave; plot.ontouchend = leave;
    };
    $$('.wx-seg button', card).forEach(function(btn){ btn.addEventListener('click', function(){
      cur = btn.dataset.k; try{ localStorage.setItem('crac-wx-view', cur); }catch(e){}
      $$('.wx-seg button', card).forEach(function(x){ x.setAttribute('aria-pressed', String(x === btn)); }); draw();
    }); });
    $$('.wx-sub button', card).forEach(function(btn){ btn.addEventListener('click', function(){
      feel = btn.dataset.f === '1'; $$('.wx-sub button', card).forEach(function(x){ x.setAttribute('aria-pressed', String(x === btn)); }); draw();
    }); });
    draw();
    var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(draw, 200); });
  }).catch(function(e){
    if(window.console) console.warn(e);
    var cc = document.getElementById('wx-chart'); if(cc) cc.innerHTML = '<p class="t-small">The forecast could not be loaded right now. Try again in a few minutes.</p>';
    var nb = document.querySelector('#wx-now .wx-now-body'); if(nb) nb.innerHTML = '<p class="wx-place">Campbell River</p><p class="t-small">Current conditions could not be loaded.</p>';
  });
}

/* ----- live wind map: particles carried by the current wind field ----- */
function initWindMap(dataP){
  var box = document.getElementById('wx-map'); if(!box) return;
  var cvBase = box.querySelector('.wm-base'), cvFlow = box.querySelector('.wm-flow'), cap = box.querySelector('.wm-cap');
  var NX = 8, NY = 7;
  fetch('assets/data/coast.json').then(function(r){ return r.json(); }).then(function(geo){
    var bb = geo.bbox, W0 = bb[0], S0 = bb[1], E0 = bb[2], N0 = bb[3];
    var lats = [], lons = [];
    for(var y = 0; y < NY; y++) for(var x = 0; x < NX; x++){ lats.push((N0 - (N0 - S0) * y / (NY - 1)).toFixed(2)); lons.push((W0 + (E0 - W0) * x / (NX - 1)).toFixed(2)); }
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lats.join(',') + '&longitude=' + lons.join(',') + '&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m' + MODELS;
    return Promise.all([geo, wxCache('crac-windgrid', 15, url), dataP.catch(function(){ return null; })]);
  }).then(function(res){
    var geo = res[0], grid = Array.isArray(res[1]) ? res[1] : [res[1]], here = res[2], bb = geo.bbox;
    var U = [], Vv = [], S = [];
    grid.forEach(function(g){ var cc = g.current || {}, sp = cc.wind_speed_10m || 0, dir = (cc.wind_direction_10m || 0) * Math.PI / 180;
      U.push(-sp * Math.sin(dir)); Vv.push(-sp * Math.cos(dir)); S.push(sp); });
    if(U.length !== NX * NY) throw new Error('wind grid incomplete');
    var hc = here && here.current ? here.current : null;
    var lat0 = (bb[1] + bb[3]) / 2, kx = Math.cos(lat0 * Math.PI / 180), mapW = (bb[2] - bb[0]) * kx, mapH = bb[3] - bb[1];
    var W = 0, Hh = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), sc = 1, ox = 0, oy = 0;
    var P = function(lon, lat){ return [ox + (lon - bb[0]) * kx * sc, oy + (bb[3] - lat) * sc]; };
    var field = function(px, py){ // pixel -> wind (km/h), bilinear
      var gx = ((px - ox) / (kx * sc)) / (bb[2] - bb[0]) * (NX - 1), gy = ((py - oy) / sc) / (bb[3] - bb[1]) * (NY - 1);
      if(gx < 0 || gy < 0 || gx > NX - 1 || gy > NY - 1) return null;
      var x0 = Math.min(NX - 2, Math.floor(gx)), y0 = Math.min(NY - 2, Math.floor(gy)), fx = gx - x0, fy = gy - y0;
      var at = function(arr, x, y){ return arr[y * NX + x]; };
      var bl = function(arr){ return at(arr, x0, y0)*(1-fx)*(1-fy) + at(arr, x0+1, y0)*fx*(1-fy) + at(arr, x0, y0+1)*(1-fx)*fy + at(arr, x0+1, y0+1)*fx*fy; };
      return [bl(U), bl(Vv)];
    };
    var places = [['Port Hardy', -127.42, 50.72], ['Tofino', -125.91, 49.15], ['Nanaimo', -123.94, 49.17], ['Victoria', -123.37, 48.43], ['Vancouver', -123.12, 49.28]];
    var drawBase = function(){
      var g = cvBase.getContext('2d'); cvBase.width = Math.round(W*dpr); cvBase.height = Math.round(Hh*dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var bg = g.createLinearGradient(0, 0, 0, Hh); bg.addColorStop(0, '#1d4f7c'); bg.addColorStop(1, '#16416a'); g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
      g.beginPath();
      geo.land.forEach(function(ring){ ring.forEach(function(pt, i){ var p = P(pt[0], pt[1]); if(i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); });
      g.fillStyle = 'rgba(70,120,165,.55)'; g.fill();
      g.lineWidth = 1.6; g.strokeStyle = 'rgba(170,215,245,.32)'; g.stroke();
      g.lineWidth = .8; g.strokeStyle = 'rgba(210,235,255,.5)'; g.stroke();
      g.font = '600 ' + (W < 420 ? 11 : 12) + 'px "IBM Plex Sans",system-ui,sans-serif'; g.textBaseline = 'middle';
      var placed = [];
      places.forEach(function(pl){ var p = P(pl[1], pl[2]); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(p[0], p[1], 2.6, 0, 6.2832); g.fill();
        var tw = g.measureText(pl[0]).width, tx = p[0] + 6 + tw > W - 6 ? p[0] - 6 - tw : p[0] + 6; if(p[1] < 8 || p[1] > Hh - 8 || tx < 4) return;
        var bx = [tx - 4, p[1] - 9, tx + tw + 4, p[1] + 9], cr = P(LON, LAT);
        if(bx[2] > cr[0] - 60 && bx[0] < cr[0] + 60 && bx[3] > cr[1] - 30 && bx[1] < cr[1] + 52) return;
        if(placed.some(function(o){ return bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1]; })) return; placed.push(bx);
        g.fillStyle = 'rgba(235,245,255,.85)'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 3; g.fillText(pl[0], tx, p[1]); g.shadowBlur = 0; });
    };
    var parts = [], N = 0;
    var spawn = function(pt){ pt.x = Math.random()*W; pt.y = Math.random()*Hh; pt.age = Math.floor(Math.random()*60); pt.life = 50 + Math.random()*60; return pt; };
    var setup = function(){
      var r = box.querySelector('.wm-stage').getBoundingClientRect(); W = Math.max(1, r.width); Hh = Math.max(1, r.height);
      sc = Math.max(W / mapW, Hh / mapH); ox = (W - mapW * sc) / 2; oy = (Hh - mapH * sc) / 2;
      var cr = P(LON, LAT); ox += W/2 - cr[0]; oy += Hh/2 - cr[1]; // centre on Campbell River
      ox = Math.min(0, Math.max(W - mapW*sc, ox)); oy = Math.min(0, Math.max(Hh - mapH*sc, oy));
      cvFlow.width = Math.round(W*dpr); cvFlow.height = Math.round(Hh*dpr);
      drawBase();
      N = Math.round(Math.min(1400, W * Hh / 260)); parts = []; for(var i = 0; i < N; i++) parts.push(spawn({}));
      var pin = box.querySelector('.wm-pin'), p = P(LON, LAT); pin.style.left = p[0] + 'px'; pin.style.top = p[1] + 'px';
    };
    var ctx = cvFlow.getContext('2d');
    var reduce = function(){ return document.documentElement.classList.contains('a11y-motion') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
    var speed = 0.022; // px per frame per km/h, scaled by map size below
    var step = function(n){
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = 'rgba(0,0,0,.93)'; ctx.fillRect(0, 0, W, Hh);
      ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
      var k = speed * Math.max(.7, Math.min(1.6, W / 520));
      for(var s = 0; s < (n || 1); s++){
        ctx.beginPath();
        for(var i = 0; i < parts.length; i++){
          var pt = parts[i], f = field(pt.x, pt.y);
          if(!f || ++pt.age > pt.life){ spawn(pt); pt.age = 0; continue; }
          var nx = pt.x + f[0]*k, ny = pt.y - f[1]*k;
          ctx.moveTo(pt.x, pt.y); ctx.lineTo(nx, ny); pt.x = nx; pt.y = ny;
        }
        ctx.strokeStyle = 'rgba(215,238,255,.55)'; ctx.lineWidth = 1.1; ctx.stroke();
      }
    };
    var running = false, visible = true, raf = 0;
    var loop = function(){ if(!running) return; step(1); raf = requestAnimationFrame(loop); };
    var start = function(){ if(reduce()){ running = false; ctx.clearRect(0, 0, cvFlow.width, cvFlow.height); for(var i = 0; i < 30; i++) step(1); return; } if(!running && visible && !document.hidden){ running = true; raf = requestAnimationFrame(loop); } };
    var stop = function(){ running = false; cancelAnimationFrame(raf); };
    setup(); start();
    if('IntersectionObserver' in window) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if(visible) start(); else stop(); }).observe(box);
    document.addEventListener('visibilitychange', function(){ if(document.hidden) stop(); else start(); });
    var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(function(){ stop(); setup(); start(); }, 200); });
    // caption and pin
    var crW = field(P(LON, LAT)[0], P(LON, LAT)[1]);
    var sp = hc && hc.wind_speed_10m != null ? hc.wind_speed_10m : (crW ? Math.hypot(crW[0], crW[1]) : null);
    var dir = hc && hc.wind_direction_10m != null ? hc.wind_direction_10m : (crW ? (Math.atan2(-crW[0], -crW[1]) * 180 / Math.PI + 360) % 360 : null);
    box.querySelector('.wm-pin b').textContent = sp != null ? Math.round(sp) : '–';
    var strongest = Math.round(Math.max.apply(null, S));
    cap.innerHTML = '<b>Campbell River: ' + (sp != null ? compass(dir) + ' wind, ' + Math.round(sp) + ' km/h' + (hc && hc.wind_gusts_10m != null ? ', gusts ' + Math.round(hc.wind_gusts_10m) + ' km/h' : '') : 'wind unavailable') + '</b>' +
      '<span>Streaks follow the wind right now. Strongest on the map: ' + strongest + ' km/h.</span>';
    box.querySelector('.wm-stage').setAttribute('aria-label', 'Animated map of Vancouver Island showing the current wind. ' + cap.textContent);
  }).catch(function(e){ if(window.console) console.warn(e); cap.innerHTML = '<span>The wind map could not be loaded right now.</span>'; });
}



/* ---------------- aurora card (Sky Conditions page) ---------------- */
// Live NOAA SWPC data, explained in plain language for Campbell River (about 55° geomagnetic latitude).
function swpcRows(d, keys){ if(!Array.isArray(d)) return []; if(Array.isArray(d[0])){ var hd = d[0]; return d.slice(1).map(function(r){ var o = {}; hd.forEach(function(k, i){ o[k] = r[i]; }); return o; }); } return d; }
function swpcTime(s){ s = String(s || '').replace(' ', 'T'); if(!/Z|[+-]\d\d:?\d\d$/.test(s)) s += 'Z'; return new Date(s); }
function kpText(v){ var n = Math.round(v * 3) / 3, i = Math.floor(n + 1e-6), f = Math.round((n - i) * 3); return f === 0 ? String(i) : f === 1 ? i + '+' : (i + 1) + '−'; }
function initAurora(){
  var box = document.getElementById('aurora'); if(!box || !window.fetch) return;
  var body = box.querySelector('.au-body'), U = 'https://services.swpc.noaa.gov/products/';
  var get = function(u){ return fetch(u).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).catch(function(){ return null; }); };
  var J = 'https://services.swpc.noaa.gov/json/rtsw/';
  // Solar wind: try the real-time solar wind feed first, then the older 2-hour and 1-day products.
  var firstGood = function(urls, keys){ var i = 0; var next = function(){ if(i >= urls.length) return Promise.resolve([]); return get(urls[i++]).then(function(d){ var rows = swpcRows(d); var ok = rows.some(function(x){ return keys.some(function(k){ return x[k] != null && !isNaN(parseFloat(x[k])); }); }); return ok ? rows : next(); }); }; return next(); };
  Promise.all([get(U + 'noaa-planetary-k-index.json'), get(U + 'noaa-planetary-k-index-forecast.json'),
    firstGood([J + 'rtsw_wind_1m.json', U + 'solar-wind/plasma-2-hour.json', U + 'solar-wind/plasma-1-day.json'], ['proton_speed', 'speed']),
    firstGood([J + 'rtsw_mag_1m.json', U + 'solar-wind/mag-2-hour.json', U + 'solar-wind/mag-1-day.json'], ['bz_gsm'])]).then(function(r){
    var kpRows = swpcRows(r[0]), kpNow = null, kpTime = null;
    for(var i = kpRows.length - 1; i >= 0; i--){ var v = parseFloat(kpRows[i].Kp != null ? kpRows[i].Kp : kpRows[i].kp); if(!isNaN(v)){ kpNow = v; kpTime = swpcTime(kpRows[i].time_tag); break; } }
    if(kpNow == null) throw new Error('no kp');
    if(kpTime){ kpTime = new Date(Math.floor(kpTime.getTime() / 108e5) * 108e5); }
    // forecast: highest Kp in each coming night (6 PM to 6 AM local)
    var fc = swpcRows(r[1]).map(function(x){ return {t: swpcTime(x.time_tag), kp: parseFloat(x.kp != null ? x.kp : x.Kp)}; }).filter(function(x){ return !isNaN(x.kp); });
    var nights = [], now = new Date();
    for(var n = 0; n < 3; n++){
      var base = new Date(now.getTime() + n * 864e5), ymd = fmt(base, {year:'numeric', month:'2-digit', day:'2-digit'});
      var tzOff = (function(){ var s = fmt(base, {timeZoneName:'shortOffset'}).match(/GMT([+-]\d+)/); return s ? +s[1] : -7; })();
      var from = new Date(Date.UTC(+ymd.slice(0,4), +ymd.slice(5,7)-1, +ymd.slice(8,10), 18 - tzOff)); var to = new Date(from.getTime() + 12*36e5);
      if(n === 0 && now > to){ continue; }
      var inN = fc.filter(function(x){ return x.t.getTime() + 3*36e5 > from.getTime() && x.t < to; });
      if(!inN.length) continue;
      nights.push({label: n === 0 ? 'Tonight' : fmt(from, {weekday:'short'}) + ' night', kp: inN.length ? Math.max.apply(null, inN.map(function(x){ return x.kp; })) : null});
    }
    var tonight = nights[0] && nights[0].kp != null ? nights[0].kp : kpNow;
    var pl = r[2], mg = r[3];
    // newest reading: the real-time feed lists newest first, the products list oldest first
    // only the spacecraft NOAA is currently using (the real-time feed also lists the backup)
    pl = pl.filter(function(x){ return x.active === undefined || x.active === true; }); mg = mg.filter(function(x){ return x.active === undefined || x.active === true; });
    var swTime = 0, swSrc = '';
    var last = function(rows, ks){ var best = null, bt = 0, src = ''; rows.forEach(function(x){ ks.forEach(function(k){ var v = parseFloat(x[k]); if(!isNaN(v)){ var t = swpcTime(x.time_tag).getTime(); if(t >= bt){ bt = t; best = v; src = x.source || ''; } } }); }); if(bt > swTime){ swTime = bt; swSrc = src; } return best; };
    var speed = last(pl, ['proton_speed', 'speed']), dens = last(pl, ['proton_density', 'density']), bz = last(mg, ['bz_gsm']);
    var lvl = kpNow >= 9 ? 'Extreme storm' : kpNow >= 8 ? 'Severe storm' : kpNow >= 7 ? 'Strong storm' : kpNow >= 6 ? 'Moderate storm' : kpNow >= 5 ? 'Minor storm' : kpNow >= 4 ? 'Active' : kpNow >= 3 ? 'Unsettled' : 'Quiet';
    var k = Math.max(kpNow, tonight);
    var chance = k >= 7 ? ['Excellent', 'Aurora could reach high overhead. Get somewhere dark and look all around.'] : k >= 6 ? ['Very good', 'Bright aurora is likely in the northern sky after dark.'] : k >= 5 ? ['Good', 'Aurora is likely low in the north on a clear, dark night. Cameras will show it best.'] : k >= 4 ? ['Low', 'A faint glow low on the northern horizon is possible from a dark site. A phone camera may pick it up.'] : ['Very low', 'Too quiet for aurora this far south. You usually need Kp 5 or more from Campbell River.'];
    var g = Math.max(0, Math.min(1, (k - 1.5) / 6)); box.style.setProperty('--g', g.toFixed(2));
    var R = 58, C = 2 * Math.PI * R;
    var col = function(v){ return v >= 6 ? '#ff6fb1' : v >= 5 ? '#3ddc84' : v >= 4 ? '#a7e36b' : '#38d6e6'; };
    var spV = speed == null ? ['–', '', ''] : speed >= 600 ? [Math.round(speed) + ' km/s', 'Very fast. Strong push on Earth’s magnetic field', 'good'] : speed >= 450 ? [Math.round(speed) + ' km/s', 'Faster than usual. Helps', 'good'] : [Math.round(speed) + ' km/s', 'Calm. Storms usually bring 500 or more', ''];
    var bzV = bz == null ? ['–', '', ''] : bz <= -5 ? ['South ' + Math.abs(bz).toFixed(1), 'Pointing south. This lets energy in', 'good'] : bz < 0 ? ['South ' + Math.abs(bz).toFixed(1), 'Slightly south. A little help', 'meh'] : ['North ' + bz.toFixed(1), 'Pointing north. Keeps the door mostly shut', ''];
    var dnV = dens == null ? ['–', '', ''] : dens >= 15 ? [dens.toFixed(1) + ' per cm³', 'Dense. Adds to the push', 'good'] : dens >= 5 ? [dens.toFixed(1) + ' per cm³', 'Normal', ''] : [dens.toFixed(1) + ' per cm³', 'Thin', ''];
    var maxBar = 9;
    body.innerHTML =
      '<div><p class="au-k">Northern lights from Campbell River</p><div class="au-top"><div class="au-ring"><svg viewBox="0 0 140 140" role="img" aria-label="Kp index ' + kpNow.toFixed(1) + ' out of 9"><defs><linearGradient id="au-gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3ddc84"/><stop offset="1" stop-color="' + (k >= 6 ? '#ff6fb1' : '#38d6e6') + '"/></linearGradient></defs>' +
        '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="rgba(61,220,132,.14)" stroke-width="12"/><circle class="au-arc" cx="70" cy="70" r="' + R + '" fill="none" stroke="url(#au-gr)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (C * Math.max(.03, kpNow / 9)).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 70 70)"/>' +
        '<text x="70" y="72" text-anchor="middle" font-size="40" font-weight="300" fill="#fff" font-family="IBM Plex Sans,sans-serif">' + kpText(kpNow) + '</text><text x="70" y="95" text-anchor="middle" font-size="12" font-weight="600" fill="#c9f7df" font-family="IBM Plex Sans,sans-serif">Kp of 9</text></svg></div>' +
        '<div><div class="au-lvl">' + lvl + '</div><p class="au-chance">Chance of seeing it tonight<b>' + chance[0] + '</b></p></div></div>' +
        '<p class="au-explain">' + chance[1] + '</p>' +
        '<p class="au-explain" style="font-size:.86rem;color:#c9f7df">The Kp index (0 to 9) measures how disturbed Earth’s magnetic field is. This reading (' + kpText(kpNow) + ', or ' + kpNow.toFixed(2) + ') covers ' + (kpTime ? tm(kpTime) + ' to ' + tm(new Date(kpTime.getTime() + 3*36e5)) + ' ' + fmt(kpTime, {weekday:'short'}) : 'the last three hours') + ', from NOAA. Other sites may show a slightly different value from a different 3-hour period.</p></div>' +
      '<div><p class="au-k">What the Sun is sending right now</p>' + (speed == null && bz == null && dens == null ? '<p class="au-explain">Live solar wind readings are not available from NOAA at the moment. The Kp index and forecast above and below are still current.</p>' : '<div class="au-minis">' +
        (speed != null ? '<div><span>Solar wind speed</span><b>' + spV[0] + '</b><em class="' + spV[2] + '">' + spV[1] + '</em></div>' : '') +
        (bz != null ? '<div><span>Magnetic direction (Bz)</span><b>' + bzV[0] + '</b><em class="' + bzV[2] + '">' + bzV[1] + '</em></div>' : '') +
        (dens != null ? '<div><span>Solar wind density</span><b>' + dnV[0] + '</b><em class="' + dnV[2] + '">' + dnV[1] + '</em></div>' : '') + '</div>') +
        (swTime ? '<p class="au-explain" style="font-size:.8rem;color:#c9f7df;margin-top:8px">Measured ' + (swSrc ? 'by the ' + esc(String(swSrc).replace(/^SWFO.*/i, 'SOLAR-1')) + ' spacecraft ' : '') + 'at ' + tm(new Date(swTime)) + ', about 1.5 million km toward the Sun. It reaches Earth about an hour later.</p>' : '') +
        '<p class="au-explain" style="font-size:.86rem">Aurora needs fast, dense solar wind with its magnetic field pointing <b>south</b>. When all three line up, the Kp climbs, often within an hour.</p>' +
        (nights.length ? '<p class="au-k" style="margin-top:16px">Highest Kp expected each night</p><div class="au-bars">' + nights.map(function(x){ var v = x.kp == null ? 0 : x.kp; return '<div style="height:' + Math.max(10, v / maxBar * 100) + '%;background:' + col(v) + '"><small>' + (x.kp == null ? '–' : kpText(v)) + '</small></div>'; }).join('') + '</div><div class="au-bl">' + nights.map(function(x){ return '<span>' + x.label + '</span>'; }).join('') + '</div>' : '') +
        '<div class="au-foot"><span>Data: NOAA Space Weather Prediction Center</span><a class="btn btn-primary" href="account/">Get aurora alerts by email</a></div></div>';
    auroraSky(box, g, k);
  }).catch(function(e){ if(window.console) console.warn(e); body.innerHTML = '<p class="au-load">Aurora data from NOAA could not be loaded right now. Try again in a few minutes.</p>'; });
}
function auroraSky(box, g, kp){
  var cv = box.querySelector('.au-sky'); if(!cv) return; var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), raf = 0, running = false, t0 = performance.now();
  var reduce = function(){ return document.documentElement.classList.contains('a11y-motion') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var size = function(){ var r = box.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); };
  var stars = []; for(var i = 0; i < 90; i++) stars.push([Math.random(), Math.random()*0.7, Math.random()*1.1 + .3]);
  var speed = 0.12 + 0.9*g, height = 0.22 + 0.6*g, bright = 0.12 + 0.55*g, pink = kp >= 6;
  var frame = function(now){
    var t = (now - t0) / 1000 * speed; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#04070b'); bg.addColorStop(1, '#06140f'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; stars.forEach(function(s){ ctx.globalAlpha = .35; ctx.fillRect(s[0]*W, s[1]*H, s[2], s[2]); }); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    for(var x = 0; x < W; x += 3){
      var u = x / W, n = 0.5 + 0.25*Math.sin(u*9 + t*1.3) + 0.15*Math.sin(u*23 - t*2.1) + 0.1*Math.sin(u*51 + t*3.7);
      var base = H*(0.98 - 0.08*Math.sin(u*3 + t*.4)), h = H*height*(0.55 + 0.6*n), a = bright*(0.35 + 0.65*n);
      var gr = ctx.createLinearGradient(0, base, 0, base - h); gr.addColorStop(0, 'rgba(61,220,132,0)'); gr.addColorStop(.12, 'rgba(61,220,132,' + a + ')'); gr.addColorStop(.6, 'rgba(56,214,180,' + (a*.45) + ')'); gr.addColorStop(1, pink ? 'rgba(255,111,177,' + (a*.35) + ')' : 'rgba(56,214,230,0)');
      ctx.fillStyle = gr; ctx.fillRect(x, base - h, 3, h);
    }
    ctx.globalCompositeOperation = 'source-over';
    var shade = ctx.createLinearGradient(0, 0, W, 0); shade.addColorStop(0, 'rgba(4,7,11,.55)'); shade.addColorStop(.6, 'rgba(4,7,11,.25)'); shade.addColorStop(1, 'rgba(4,7,11,.45)'); ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    if(running) raf = requestAnimationFrame(frame);
  };
  var start = function(){ if(running) return; if(reduce()){ size(); frame(t0 + 4000); return; } running = true; raf = requestAnimationFrame(frame); };
  var stop = function(){ running = false; cancelAnimationFrame(raf); };
  size(); start();
  if('IntersectionObserver' in window) new IntersectionObserver(function(es){ if(es[0].isIntersecting && !document.hidden) start(); else stop(); }).observe(box);
  document.addEventListener('visibilitychange', function(){ if(document.hidden) stop(); else start(); });
  var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(size, 150); });
}

/* ---------------- gallery ---------------- */
function initGallery(){
  var g = document.getElementById('gallery');
  var dataEl = document.getElementById('gallery-data');
  if(!g || !dataEl) return;
  var items = JSON.parse(dataEl.textContent);
  var cur = 'all', visible = [];
  var lb = document.getElementById('lightbox');
  function render(){
    visible = items.filter(function(it){ return cur === 'all' ? true : cur === 'member' ? it.member : it.cat === cur; });
    g.innerHTML = visible.map(function(it, i){
      return '<figure style="--ar:' + (it.w/it.h).toFixed(3) + '"><button type="button" data-i="' + i + '" aria-label="Enlarge ' + it.title.replace(/"/g,'&quot;') + ', by ' + it.by + '">' +
        '<img src="assets/img/thumbs/' + it.id + '.jpg" width="' + it.w + '" height="' + it.h + '" loading="lazy" alt="' + (it.title + (it.cap ? '. ' + it.cap : '')).replace(/"/g,'&quot;') + '"></button>' +
        '<figcaption><b>' + it.title + '</b><span>' + (it.by === 'NASA' ? 'Image: NASA' : it.by) + '</span></figcaption></figure>';
    }).join('');
  }
  $$('.filters button').forEach(function(b){
    b.addEventListener('click', function(){
      cur = b.dataset.f; $$('.filters button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); }); render();
    });
  });
  var idx = 0, lastFocus = null;
  function show(i){
    idx = (i + visible.length) % visible.length; var it = visible[idx];
    $('img', lb).src = 'assets/img/photos/' + it.id + '.jpg';
    $('img', lb).alt = it.title + (it.cap ? '. ' + it.cap : '');
    $('h2', lb).textContent = it.title;
    $('.lb-desc', lb).textContent = it.cap ? it.cap + ' ' : '';
    if(CRAC_GUIDES.photo[it.id]){ var ga = document.createElement('a'); ga.href = 'objects/' + CRAC_GUIDES.photo[it.id] + '.html'; ga.textContent = 'Read the sky guide'; $('.lb-desc', lb).appendChild(ga); }
    $('.t-meta', lb).textContent = (it.by === 'NASA' ? 'Image credit: NASA. Used under NASA media usage guidelines.' : 'Photo: ' + it.by + '. © ' + it.by + ', all rights reserved.') + ' Image ' + (idx+1) + ' of ' + visible.length + '.';
  }
  function open(i){ lastFocus = document.activeElement; show(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); }
  function close(){ lb.classList.remove('open'); document.body.style.overflow = ''; if(lastFocus) lastFocus.focus(); }
  g.addEventListener('click', function(e){ var b = e.target.closest('button[data-i]'); if(b) open(+b.dataset.i); });
  var fromHash = function(){ var h = location.hash.match(/^#photo=([\w-]+)$/); if(!h) return; cur = 'all'; render(); var i = items.findIndex(function(x){ return x.id === h[1]; }); if(i >= 0) open(i); }; // links from search
  window.addEventListener('hashchange', fromHash);
  $('.lb-close', lb).addEventListener('click', close);
  $('.lb-prev', lb).addEventListener('click', function(){ show(idx-1); });
  $('.lb-next', lb).addEventListener('click', function(){ show(idx+1); });
  lb.addEventListener('click', function(e){ if(e.target === lb || e.target.classList.contains('lb-stage')) close(); });
  document.addEventListener('keydown', function(e){
    if(!lb.classList.contains('open')) return;
    if(e.key === 'Escape') close();
    if(e.key === 'ArrowLeft') show(idx-1);
    if(e.key === 'ArrowRight') show(idx+1);
    if(e.key === 'Tab'){ // keep focus inside
      var f = $$('button', lb), first = f[0], last = f[f.length-1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
  render();
  fromHash();
}

/* ---------------- live data (Sky Conditions page) ---------------- */
function initLive(){
  // refresh-stamped images
  // Live images: always ask the source for a fresh copy, again every 15 minutes
  // while the page is open, and again when the page is reopened from the back button or another tab.
  var liveImgs = $$('img[data-live]');
  var refreshImgs = function(){
    liveImgs.forEach(function(img){
      var src = img.dataset.live;
      img.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 't=' + Date.now();
    });
  };
  liveImgs.forEach(function(img){
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', function(){ if(img.dataset.failed) return; img.dataset.failed = '1'; var p = img.closest('.panel-body'); if(p) p.insertAdjacentHTML('beforeend', '<p class="t-small">This image could not be loaded right now. Try the source link below.</p>'); img.style.display = 'none'; });
  });
  if(liveImgs.length){
    refreshImgs();
    setInterval(function(){ if(!document.hidden) refreshImgs(); }, 15*60000);
    var lastRefresh = Date.now();
    document.addEventListener('visibilitychange', function(){ if(!document.hidden && Date.now() - lastRefresh > 5*60000){ lastRefresh = Date.now(); refreshImgs(); } });
    window.addEventListener('pageshow', function(e){ if(e.persisted) refreshImgs(); });
  }
  // observing forecast (Open-Meteo)
  var fc = document.getElementById('forecast');
  if(fc){
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON + '&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation_probability&timezone=' + encodeURIComponent(API_TZ) + '&forecast_days=4' + MODELS;
    fetch(url).then(function(r){ return r.json(); }).then(function(d){
      var h = d.hourly, rows = [];
      for(var i=0;i<h.time.length;i++){
        var hr = Number(h.time[i].slice(11,13));
        if(hr >= 20 || hr <= 3) rows.push({t:h.time[i], c:h.cloud_cover[i], l:h.cloud_cover_low[i], m:h.cloud_cover_mid[i], hi:h.cloud_cover_high[i], p:h.precipitation_probability[i]});
      }
      // Group hours into nights by the local calendar date the night starts on.
      // Work on the date text directly so the browser's time zone can't shift it.
      var nights = {}, order = [];
      var nowKey = new Date().toLocaleString('sv-SE', {timeZone: TZ}).slice(0,13).replace(' ', 'T');
      rows.forEach(function(r){
        if(r.t.slice(0,13) < nowKey) return; // hour already over
        var hr = Number(r.t.slice(11,13)), k = r.t.slice(0,10);
        if(hr <= 3){ var y = new Date(Date.UTC(+k.slice(0,4), +k.slice(5,7)-1, +k.slice(8,10)) - 864e5); k = y.toISOString().slice(0,10); }
        if(!nights[k]){ nights[k] = []; order.push(k); }
        nights[k].push(r);
      });
      order.sort();
      var keys = order.slice(0,3);
      fc.innerHTML = keys.map(function(k){
        var n = nights[k], avg = Math.round(n.reduce(function(s,r){ return s + r.c; }, 0) / n.length);
        var verdict = avg < 25 ? 'Mostly clear' : avg < 55 ? 'Partly cloudy' : avg < 85 ? 'Mostly cloudy' : 'Overcast';
        var d = new Date(Date.UTC(+k.slice(0,4), +k.slice(5,7)-1, +k.slice(8,10), 12));
        var cells = n.map(function(r){ var c = r.c; var shade = Math.round(c < 50 ? 255 - c*2.6 : 118 - (c-50)*1.6);
          return '<td title="' + r.t.slice(11,16) + ': ' + c + '% cloud" style="background:rgb(' + shade + ',' + shade + ',' + Math.min(255, shade+8) + ');color:' + (c < 50 ? '#000' : '#fff') + '">' + c + '</td>'; }).join('');
        var hrs = n.map(function(r){ var hh = Number(r.t.slice(11,13)); return '<th scope="col">' + (hh === 0 ? '12a' : hh < 12 ? hh + 'a' : (hh-12) + 'p') + '</th>'; }).join('');
        return '<div class="fc-night"><div class="fc-head"><b>' + d.toLocaleDateString('en-CA', {weekday:'long', month:'short', day:'numeric', timeZone:'UTC'}) + ' night</b><span>' + verdict + ', ' + avg + '% average cloud</span></div>' +
          '<table class="fc-table"><caption class="c-sr">Cloud cover percent by hour</caption><tr>' + hrs + '</tr><tr>' + cells + '</tr></table></div>';
      }).join('');
    }).catch(function(){ fc.innerHTML = '<p class="t-small">The forecast could not be loaded right now.</p>'; });
  }
  // planetary K index
  var kp = document.getElementById('kp');
  if(kp){
    fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json').then(function(r){ return r.json(); }).then(function(d){
      var last = d[d.length-1]; var v = Array.isArray(last) ? Number(last[1]) : Number(last.Kp);
      var t = Array.isArray(last) ? last[0] : last.time_tag;
      var s = v >= 7 ? 'Strong storm. Aurora may be visible overhead.' : v >= 5 ? 'Geomagnetic storm. Aurora is likely visible from Campbell River on a clear, dark night; look north.' : v >= 4 ? 'Active. A low aurora glow on the northern horizon is possible.' : 'Quiet. Aurora is unlikely this far south.';
      kp.innerHTML = '<div class="tn-big" style="color:inherit">Kp ' + v.toFixed(1) + '</div><p class="mt-1">' + s + '</p><p class="t-meta">Measured ' + String(t).replace('T',' ').slice(0,16) + ' UTC</p>';
    }).catch(function(){ kp.innerHTML = '<p class="t-small">The current Kp index could not be loaded.</p>'; });
  }
  // ISS tracker
  var iss = document.getElementById('iss');
  if(iss){
    var dot = document.getElementById('iss-dot'), trail = document.getElementById('iss-trail'), pts = [];
    var R = 6371, toRad = Math.PI/180;
    var tick = function(){
      fetch('https://api.wheretheiss.at/v1/satellites/25544').then(function(r){ return r.json(); }).then(function(d){
        var x = (d.longitude + 180) / 360 * 1000, y = (90 - d.latitude) / 180 * 500;
        dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1)); dot.style.display = '';
        pts.push([x,y]); if(pts.length > 60) pts.shift();
        var path = ''; pts.forEach(function(p,i){ path += (i && Math.abs(p[0]-pts[i-1][0]) < 200 ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
        trail.setAttribute('d', path);
        var dLat = (d.latitude - LAT)*toRad, dLon = (d.longitude - LON)*toRad;
        var a = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(LAT*toRad)*Math.cos(d.latitude*toRad)*Math.sin(dLon/2)*Math.sin(dLon/2);
        var dist = 2*R*Math.asin(Math.sqrt(a));
        var set = function(k, v){ var el = iss.querySelector('[data-iss="'+k+'"]'); if(el) el.textContent = v; };
        set('lat', d.latitude.toFixed(2) + '°'); set('lon', d.longitude.toFixed(2) + '°');
        set('alt', Math.round(d.altitude) + ' km'); set('vel', Math.round(d.velocity).toLocaleString('en-CA') + ' km/h');
        set('dist', Math.round(dist).toLocaleString('en-CA') + ' km from Campbell River');
        set('vis', d.visibility === 'daylight' ? 'In sunlight' : 'In Earth\'s shadow');
      }).catch(function(){ var el = iss.querySelector('[data-iss="dist"]'); if(el) el.textContent = 'Live position unavailable right now.'; });
    };
    tick(); setInterval(function(){ if(!document.hidden) tick(); }, 10000);
  }
}
})();
