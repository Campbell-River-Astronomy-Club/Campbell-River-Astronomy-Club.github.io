/* Campbell River Astronomy Club: shared site script.
   Handles the menu, accessibility settings, the SCODE splash, and the live sky widgets.
   Nothing here sets cookies. Settings are kept in this browser's localStorage only. */
(function(){
'use strict';
var $ = function(s, r){ return (r||document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };
var store = {
  get: function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
  set: function(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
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

  initEmbeds(); initForms(); initGallery();
  if(window.Astronomy){ initTonight(); initSkyEvents(); }
  initLive();
});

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
  var body = formBody(form);
  var backup = function(){ return fetch(FALLBACK_URL, {method:'POST', body:formBody(form), headers:{'Accept':'application/json'}}).then(function(r){ if(!r.ok) throw new Error('failed'); return {ok:true}; }); };
  if(!FORMS_URL) return backup();
  return fetch(FORMS_URL, {method:'POST', body:body}).then(function(r){ return r.json(); }).then(function(j){
    if(!j.ok){ var e = new Error(j.error || 'failed'); e.user = true; throw e; }
    return j;
  }).catch(function(err){ if(err && err.user) throw err; return backup(); });
};
function initForms(){
  $$('form[data-ajax]').forEach(function(form){
    var msg = form.querySelector('.form-msg'), btn = form.querySelector('button[type=submit]');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      if(btn) btn.disabled = true;
      if(msg){ msg.className = 'form-msg'; msg.textContent = 'Sending…'; }
      window.cracSubmit(form).then(function(){
        form.reset();
        if(msg){ msg.className = 'form-msg ok'; msg.textContent = form.dataset.done || 'Thank you. We have received your message, and a confirmation is on its way to your inbox.'; }
      }).catch(function(err){
        if(msg){ msg.className = 'form-msg err'; msg.textContent = (err && err.message && err.message !== 'failed' && err.message.length < 140 ? err.message + ' ' : '') + 'If this keeps happening, email campbellriverastronomyclub@gmail.com.'; }
      }).then(function(){ if(btn) btn.disabled = false; });
    });
  });
}

/* ---------------- time helpers (Campbell River) ---------------- */
var TZ = 'America/Vancouver';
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
    var mrise = A.SearchRiseSet(A.Body.Moon, w.obs, +1, w.set, 1);
    var mset = A.SearchRiseSet(A.Body.Moon, w.obs, -1, mrise ? mrise.date : w.set, 1);
    var when = w.dusk || new Date(w.set.getTime() + 90*60000);
    var planets = visiblePlanets(new Date(when.getTime() + 30*60000), w.obs);
    var full = A.SearchMoonPhase(180, now, 40), newm = A.SearchMoonPhase(0, now, 40);
    var set = function(id, html){ var el = box.querySelector('[data-t="'+id+'"]'); if(el) el.innerHTML = html; };
    set('date', day(w.set));
    set('sunset', tm(w.set));
    set('sunset-sub', 'Sunrise ' + tm(w.rise));
    set('dark', w.dusk ? tm(w.dusk) + ' to ' + tm(w.dawn) : 'Twilight all night');
    set('dark-sub', w.dusk ? 'Full astronomical darkness, Sun more than 18° below the horizon' : 'Near midsummer the Sun never gets 18° below the horizon at our latitude');
    set('moon', moonIcon(phase) + Math.round(illum*100) + '% lit');
    set('moon-sub', moonName(phase) + '. ' + (mrise ? 'Rises ' + tm(mrise.date) : '') + (mset ? ', sets ' + tm(mset.date) : '') + '.');
    set('planets', planets.length ? planets.map(function(p){ return p.name; }).join(', ') : 'None well placed');
    set('planets-sub', planets.length ? planets.map(function(p){ return p.name + ' ' + Math.round(p.alt) + '° ' + compass(p.az); }).join(', ') + ' at ' + tm(new Date(when.getTime()+30*60000)) : 'Check back in a few weeks, or try the Moon and bright stars.');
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
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON + '&current=temperature_2m,weather_code,cloud_cover,is_day,wind_speed_10m&timezone=' + encodeURIComponent(TZ);
  fetch(url).then(function(r){ return r.json(); }).then(function(d){
    var c = d.current, sc = skyScene(c.weather_code, c.cloud_cover, c.is_day === 1), day = c.is_day === 1;
    box.classList.add('sky-on', 'sky-' + sc.k, day ? 'sky-day' : 'sky-night');
    var now = box.querySelector('[data-t="now"]');
    if(now) now.textContent = 'Right now: ' + sc.label + ', ' + Math.round(c.temperature_2m) + '°C, ' + c.cloud_cover + '% cloud, wind ' + Math.round(c.wind_speed_10m) + ' km/h';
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
  }).join('') || '<li><div></div><div>No events found.</div></li>';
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
    $('.lb-desc', lb).textContent = it.cap || '';
    $('.t-meta', lb).textContent = (it.by === 'NASA' ? 'Image credit: NASA. Used under NASA media usage guidelines.' : 'Photo: ' + it.by + '. © ' + it.by + ', all rights reserved.') + ' Image ' + (idx+1) + ' of ' + visible.length + '.';
  }
  function open(i){ lastFocus = document.activeElement; show(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); }
  function close(){ lb.classList.remove('open'); document.body.style.overflow = ''; if(lastFocus) lastFocus.focus(); }
  g.addEventListener('click', function(e){ var b = e.target.closest('button[data-i]'); if(b) open(+b.dataset.i); });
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
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON + '&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation_probability&timezone=' + encodeURIComponent(TZ) + '&forecast_days=4';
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
