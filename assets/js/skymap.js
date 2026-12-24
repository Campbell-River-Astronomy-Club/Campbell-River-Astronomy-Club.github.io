/* Campbell River Astronomy Club: interactive sky map (v2.14)
   Draws tonight's sky over Campbell River on a canvas: stars, constellations, the Milky Way,
   planets, the Moon and about 740 deep-sky objects. Pick your equipment to highlight what
   suits it; tap any object for details and club photos. Data: d3-celestial (BSD-3-Clause),
   positions of the Sun, Moon and planets from Astronomy Engine. */
(function(){
'use strict';
var LAT = 50.02, LON = -125.25, ELEV = 20, TZ = 'Etc/GMT+7', D = Math.PI / 180;
var CYAN = '#38d6e6', ORANGE = '#e8a057';
var $ = function(s, r){ return (r || document).querySelector(s); };
var fmt = function(d, o){ return d.toLocaleString('en-CA', Object.assign({timeZone: TZ}, o)); };
var tm = function(d){ return fmt(d, {hour: 'numeric', minute: '2-digit'}).replace('a.m.', 'AM').replace('p.m.', 'PM'); };
var esc = function(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
var compass = function(az){ return ['N','NE','E','SE','S','SW','W','NW'][Math.round(((az % 360) + 360) % 360 / 45) % 8]; };

/* ---------- object types and symbols ---------- */
var TKEY = {s:'g', s0:'g', sd:'g', e:'g', i:'g', g:'g', gg:'g', gc:'gc', oc:'oc', en:'bn', bn:'bn', sfr:'bn', rn:'bn', pn:'pn', snr:'snr', ds:'ds', as:'as', pl:'pl', moon:'moon', dn:'dn', pos:'oc'};
var TNAME = {st:'Star', g:'Galaxy', gc:'Globular cluster', oc:'Open cluster', bn:'Bright nebula', pn:'Planetary nebula', snr:'Supernova remnant', ds:'Double star', as:'Asterism', pl:'Planet', moon:'The Moon', dn:'Dark nebula'};
var TDESC = {
  st:'A star: a sun of its own, many light-years away. Its colour shows its temperature, from cool orange to hot blue-white.',
  g:'A galaxy: hundreds of billions of stars, so far away that its light left long before there were people on Earth.',
  gc:'A globular cluster: a tight ball of hundreds of thousands of very old stars orbiting our galaxy.',
  oc:'An open cluster: a loose family of young stars that formed together from the same cloud of gas.',
  bn:'A bright nebula: a cloud of gas and dust lit up by hot young stars inside or near it.',
  pn:'A planetary nebula: a glowing shell of gas thrown off by a dying Sun-like star.',
  snr:'A supernova remnant: the expanding debris of a star that exploded thousands of years ago.',
  ds:'A double star: two stars that look close together. A telescope splits them, often in contrasting colours.',
  as:'An asterism: a pattern of stars that is not one of the 88 official constellations.',
  dn:'A dark nebula: a cloud of dust that blocks the light of the stars and glowing gas behind it.',
  pl:'A planet in our solar system, shining by reflected sunlight.'};
function symSVG(k, c, s){
  var g = {
    g:'<ellipse cx="15" cy="15" rx="12.5" ry="5.6" transform="rotate(-28 15 15)" fill="none" stroke="'+c+'" stroke-width="2"/><circle cx="15" cy="15" r="2.6" fill="'+c+'"/>',
    gc:'<circle cx="15" cy="15" r="11" fill="none" stroke="'+c+'" stroke-width="2"/><path d="M15 4v22M4 15h22" stroke="'+c+'" stroke-width="1.6"/>',
    oc:'<circle cx="15" cy="15" r="11" fill="none" stroke="'+c+'" stroke-width="2" stroke-dasharray="2.6 2.8"/><g fill="'+c+'"><circle cx="11" cy="12" r="1.5"/><circle cx="18.5" cy="10.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/><circle cx="10.5" cy="18" r="1.5"/><circle cx="20" cy="16" r="1.5"/></g>',
    bn:'<rect x="4" y="4" width="22" height="22" rx="7" fill="'+c+'" fill-opacity=".18" stroke="'+c+'" stroke-width="2"/>',
    pn:'<circle cx="15" cy="15" r="7" fill="none" stroke="'+c+'" stroke-width="2"/><circle cx="15" cy="15" r="2" fill="'+c+'"/><path d="M15 2v5M15 23v5M2 15h5M23 15h5" stroke="'+c+'" stroke-width="1.8"/>',
    snr:'<path d="M6.5 9.5A11 11 0 0 1 23 7M26 15a11 11 0 0 1-6 9.8M10.5 25A11 11 0 0 1 4.2 18" fill="none" stroke="'+c+'" stroke-width="2" stroke-linecap="round"/>',
    ds:'<circle cx="11" cy="16" r="4.2" fill="'+c+'"/><circle cx="20.5" cy="11.5" r="2.6" fill="'+c+'" fill-opacity=".8"/>',
    as:'<path d="M5 20L11 12L17 17L25 9" fill="none" stroke="'+c+'" stroke-width="1.4" stroke-dasharray="2 2"/><g fill="'+c+'"><circle cx="5" cy="20" r="2.1"/><circle cx="11" cy="12" r="2.1"/><circle cx="17" cy="17" r="2.1"/><circle cx="25" cy="9" r="2.1"/></g>',
    pl:'<circle cx="15" cy="15" r="6.5" fill="'+c+'"/><ellipse cx="15" cy="15" rx="13" ry="4" fill="none" stroke="'+c+'" stroke-width="1.6" transform="rotate(-18 15 15)"/>',
    moon:'<path d="M19 4.5a11 11 0 1 0 6.5 18A9 9 0 0 1 19 4.5z" fill="'+c+'"/>',
    dn:'<rect x="4" y="4" width="22" height="22" rx="7" fill="none" stroke="'+c+'" stroke-width="1.8" stroke-dasharray="3 2.6"/>',
    st:'<path d="M15 3l2.6 9.4L27 15l-9.4 2.6L15 27l-2.6-9.4L3 15l9.4-2.6z" fill="'+c+'"/>'};
  return '<svg viewBox="0 0 30 30" width="'+s+'" height="'+s+'" aria-hidden="true">'+(g[k]||g.bn)+'</svg>';
}
var KITS = [
  ['eyes', 'Eyes', 'Eyes', '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3.2"/>'],
  ['bino', 'Binoculars', 'Binos', '<path d="M5.5 6.5h4l1 9M18.5 6.5h-4l-1 9"/><circle cx="7" cy="16.5" r="4"/><circle cx="17" cy="16.5" r="4"/><path d="M10.6 12h2.8"/>'],
  ['small', 'Telescope', 'Scope', '<path d="M3.5 13.5l13-5.5 1.6 3.8-13 5.5z"/><path d="M18 8.5l2.2-.9 1 2.4-2.2.9"/><path d="M11 15l-3 6.5M11 15l3 6.5M11 15v6.5"/>'],
  ['large', 'Dobsonian', 'Dob', '<path d="M9 2.5l6.5 2-3.3 11.2-6.4-1.9z"/><path d="M5 16h12l1.5 5.5h-15z"/><path d="M10.5 16l1-3.5"/>'],
  ['smart', 'Smart telescope', 'Smart', '<rect x="6.5" y="3" width="11" height="11" rx="3.5"/><circle cx="12" cy="8.5" r="2.4"/><path d="M12 14v2.5M7 21.5l5-5 5 5"/>']];
function kitIcon(k){ for(var i = 0; i < KITS.length; i++) if(KITS[i][0] === k) return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + KITS[i][3] + '</svg>'; return ''; }
// 2 = good, 1 = possible but hard, 0 = not suited
function rate(o, kit){
  var m = o.m, k = o.tk, d = o.size;
  if(k === 'moon') return 2;
  if(k === 'st') return kit === 'eyes' ? (m <= 4.5 ? 2 : 1) : 2;
  if(k === 'pl') return kit === 'eyes' ? (m < 3 ? 2 : 0) : kit === 'smart' ? 1 : 2;
  if(k === 'ds') return {eyes: m < 2.5 && o.k === 'MIZAR' ? 1 : 0, bino: o.k === 'MIZAR' || o.k === 'MUCEP' ? 2 : 1, small: 2, large: 2, smart: 1}[kit];
  if(k === 'as') return {eyes: m <= 4 ? 1 : 0, bino: 2, small: 1, large: 0, smart: 1}[kit];
  if(k === 'dn') return {eyes: 0, bino: 0, small: 0, large: 1, smart: 2}[kit];
  var neb = k === 'bn' || k === 'snr' || k === 'pn';
  if(neb || k === 'g'){ // diffuse objects: their light is spread out, so they need more than the magnitude suggests
    if(kit === 'eyes') return (o.m_id && m <= 4.5 && d >= 20) || (k === 'g' && m <= 3.6) ? 1 : 0;
    if(kit === 'bino') return k === 'pn' ? (m <= 8 ? 1 : 0) : m <= (k === 'g' ? 7.5 : 5.5) ? 2 : m <= 8.5 ? 1 : 0;
    if(kit === 'small') return m <= (k === 'g' ? 9 : 8) ? 2 : m <= 10.5 ? 1 : 0;
    if(kit === 'large') return m <= 10.5 ? 2 : m <= 12.5 ? 1 : 0; }
  if(kit === 'eyes') return m <= 3.8 && d >= 20 ? 2 : m <= 5 && d >= 10 ? 1 : 0;
  if(kit === 'bino') return m <= 6.3 && d >= 5 ? 2 : m <= 8 ? 1 : 0;
  if(kit === 'small') return m <= 8.6 ? 2 : m <= 10 ? 1 : 0;
  if(kit === 'large') return m <= 10.5 ? 2 : m <= 12 ? 1 : 0;
  if(kit === 'smart') return (neb || k === 'g') ? (m <= 10.5 && d >= 4 ? 2 : m <= 12 ? 1 : 0) : (k === 'gc' || k === 'oc') ? (m <= 8 ? 2 : 1) : 0;
  return 0;
}
var RWORD = ['Not suited', 'Possible', 'Good'];

/* ---------- maths ---------- */
function lst(t){ var jd = t.getTime() / 864e5 + 2440587.5; return ((280.46061837 + 360.98564736629 * (jd - 2451545) + LON) % 360 + 360) % 360; }
function altaz(ra, dec, L){ var H = (L - ra) * D, d = dec * D, p = LAT * D;
  var alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H));
  var az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(d) * Math.cos(p)) + Math.PI;
  return [az, alt]; }
function makeProj(az0, alt0, fov, W, H){ az0 *= D; alt0 *= D;
  var f = [Math.cos(alt0) * Math.sin(az0), Math.cos(alt0) * Math.cos(az0), Math.sin(alt0)], r = [Math.cos(az0), -Math.sin(az0), 0], u = [-Math.sin(alt0) * Math.sin(az0), -Math.sin(alt0) * Math.cos(az0), Math.cos(alt0)];
  var s = (Math.min(W, H * 1.15) / 2) / (2 * Math.tan(fov * D / 4));
  var fn = function(az, alt){ var ca = Math.cos(alt), p0 = ca * Math.sin(az), p1 = ca * Math.cos(az), p2 = Math.sin(alt);
    var c = p0*f[0] + p1*f[1] + p2*f[2]; if(c < -0.35) return null; var k = 2 / (1 + c);
    return [W/2 + s*k*(p0*r[0] + p1*r[1]), H/2 - s*k*(p0*u[0] + p1*u[1] + p2*u[2]), c]; };
  fn.raw = function(az, alt){ var ca = Math.cos(alt), p0 = ca * Math.sin(az), p1 = ca * Math.cos(az), p2 = Math.sin(alt);
    var c = p0*f[0] + p1*f[1] + p2*f[2]; if(1 + c < 1e-6) return null; var k = 2 / (1 + c);
    return [W/2 + s*k*(p0*r[0] + p1*r[1]), H/2 - s*k*(p0*u[0] + p1*u[1] + p2*u[2]), c]; };
  fn.scale = s; return fn; }
function bv(b){ return b < 0 ? '#cfe0ff' : b < .4 ? '#f2f6ff' : b < .8 ? '#fff7e8' : b < 1.2 ? '#ffe4bd' : '#ffcf9c'; }
function sizeArc(d){ var a = String(d || '').split('x').map(parseFloat).filter(function(x){ return x > 0; }); return a.length ? Math.max.apply(null, a) : 1; }
// hilly horizon, fixed to azimuth so it never shimmers while panning
var TERR = (function(){ var a = []; for(var i = 0; i < 360; i++){ var x = i * D; a.push(Math.max(0, 0.9 + 0.7*Math.sin(x*3 + 1.3) + 0.45*Math.sin(x*7 + 0.4) + 0.25*Math.sin(x*17 + 2.1) + 0.12*Math.sin(x*41))); } return a; })();

/* ---------- state ---------- */
var A = window.Astronomy, obs = null, SKY = null, OBJ = [], STARS = [], BY = {};
var st = {az: 180, alt: 45, fov: 110, kit: 'bino', time: new Date(), live: true, sel: null};
try{ var sk = localStorage.getItem('crac-skymap-kit'); if(sk && /^(eyes|bino|small|large|smart)$/.test(sk)) st.kit = sk; }catch(e){}
var box, cv, ctx, W = 0, H = 0, dpr = 1, drawn = [], dirty = true;

function sunAlt(t){ var e = A.Equator(A.Body.Sun, t, obs, true, true); return A.Horizon(t, obs, e.ra, e.dec, 'normal').altitude; }
function nightWin(now){ // dusk to dawn of the coming (or current) night, Sun 12° down
  var start = now;
  if(sunAlt(now) > -12){ var dk = A.SearchAltitude(A.Body.Sun, obs, -1, now, 1, -12); start = dk ? dk.date : new Date(now.getTime() + 6*36e5); }
  var dw = A.SearchAltitude(A.Body.Sun, obs, +1, start, 1, -12);
  var end = dw ? dw.date : new Date(start.getTime() + 10*36e5);
  return {from: start, to: end}; }
function defaultTime(){ var now = new Date(); if(sunAlt(now) < -12) return {t: now, live: true};
  var w = nightWin(now), t = new Date(Math.ceil((w.from.getTime() + 30*60000) / 18e5) * 18e5); return {t: t, live: false}; }
function bodies(t){ var out = [];
  [['Moon','MOON'],['Mercury','MERCURY'],['Venus','VENUS'],['Mars','MARS'],['Jupiter','JUPITER'],['Saturn','SATURN'],['Uranus','URANUS'],['Neptune','NEPTUNE']].forEach(function(b){
    var e = A.Equator(A.Body[b[0]], t, obs, true, true), mag = b[0] === 'Moon' ? -10 : A.Illumination(A.Body[b[0]], t).mag;
    out.push({k: b[1], id: b[0], n: b[0], t: b[0] === 'Moon' ? 'moon' : 'pl', tk: b[0] === 'Moon' ? 'moon' : 'pl', m: mag, size: b[0] === 'Moon' ? 31 : 0.5, ra: e.ra * 15, dec: e.dec, body: b[0]}); });
  return out; }

/* ---------- drawing ---------- */
function resize(){ var r = cv.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); dirty = true; UI = null; }
// The parts of the map covered by buttons, measured once per size.
var UI = null;
function uiBoxes(){
  if(!UI){ var m = cv.getBoundingClientRect(); UI = []; if(!m.width) { UI = null; return []; }
    ['.sm-time', '.sm-dir', '.sm-searchbtn', '.sm-side button', '.sm-count'].forEach(function(s){ box.querySelectorAll(s).forEach(function(e){ var r = e.getBoundingClientRect(); if(r.width) UI.push([r.left - m.left - 4, r.top - m.top - 4, r.right - m.left + 4, r.bottom - m.top + 4]); }); }); }
  return UI.slice(); }
function draw(){
  if(!SKY) return;
  var g = ctx; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  var L = lst(st.time), P = makeProj(st.az, st.alt, st.fov, W, H);
  var pr = function(ra, dec){ var a = altaz(ra, dec, L), p = P(a[0], a[1]); return p ? [p[0], p[1], a[1], p[2], a[0]] : null; };
  var sa = sunAlt(st.time), dark = Math.max(0, Math.min(1, (-sa - 2) / 14));
  var bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, mix('#3f78b5', '#060d1c', dark)); bg.addColorStop(.65, mix('#6d9fd1', '#0d1a36', dark)); bg.addColorStop(1, mix('#a7c7e6', '#18284c', dark));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  var zoom = 110 / st.fov, magLim = Math.min(6.05, 3.9 + 0.9 * Math.log2(Math.max(1, zoom))) - (1 - dark) * 3;
  // Milky Way
  if(dark > .4){ SKY.mw.forEach(function(level, li){ g.beginPath(); level.forEach(function(poly){ poly.forEach(function(ring){ var started = false; ring.forEach(function(c){ var p = pr(c[0], c[1]); if(!p || p[3] < -.1){ started = false; return; } if(!started){ g.moveTo(p[0], p[1]); started = true; } else g.lineTo(p[0], p[1]); }); g.closePath(); }); });
    g.fillStyle = 'rgba(175,195,235,' + (0.045 * dark) + ')'; g.fill('evenodd'); }); }
  // constellation lines
  g.strokeStyle = 'rgba(232,160,87,' + (0.18 + 0.17*dark) + ')'; g.lineWidth = 1; g.beginPath();
  SKY.lines.forEach(function(f){ f.forEach(function(seg){ var prev = null; seg.forEach(function(c){ var p = pr(c[0], c[1]); if(p && prev && Math.abs(p[0]-prev[0]) + Math.abs(p[1]-prev[1]) < W){ g.moveTo(prev[0], prev[1]); g.lineTo(p[0], p[1]); } prev = p; }); }); });
  g.stroke();
  // stars
  SKY.stars.forEach(function(s){ if(s[2] > magLim) return; var p = pr(s[0], s[1]); if(!p || p[2] < -0.02) return;
    var r = Math.max(.5, (2.4 - .4*s[2]) * Math.min(1.5, Math.pow(zoom, .25))); g.globalAlpha = Math.min(.85, .35 + (magLim - s[2]) * .18);
    g.fillStyle = bv(s[3]); g.beginPath(); g.arc(p[0], p[1], r, 0, 6.2832); g.fill(); });
  g.globalAlpha = 1;
  // Names are placed at the end, most important first, only where they fit: inside the map,
  // clear of the buttons and clear of each other.
  var placed = uiBoxes(), F = '"IBM Plex Sans",system-ui,sans-serif';
  var put = function(t, font, color, spots, glow){ g.font = font + F; var w = g.measureText(t).width;
    for(var i = 0; i < spots.length; i++){ var x = spots[i][2] === 'r' ? spots[i][0] - w : spots[i][2] === 'c' ? spots[i][0] - w/2 : spots[i][0], y = spots[i][1], b = [x - 4, y - 13, x + w + 4, y + 5];
      if(b[0] < 4 || b[2] > W - 4 || b[1] < 4 || b[3] > H - 4 || placed.some(function(q){ return b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]; })) continue;
      placed.push(b); g.textAlign = 'left'; g.fillStyle = color; if(glow){ g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 4; } g.fillText(t, x, y); g.shadowBlur = 0; return; } };
  var beside = function(p, d){ return [[p[0] + d, p[1] + 4], [p[0] - d, p[1] + 4, 'r'], [p[0], p[1] + d + 9, 'c'], [p[0], p[1] - d - 1, 'c']]; };
  // deep sky objects
  drawn = []; var cand = [];
  OBJ.forEach(function(o){ var p = pr(o.ra, o.dec); if(!p || p[2] < 0.02 || p[0] < -20 || p[0] > W+20 || p[1] < -20 || p[1] > H+20) return;
    if(!o.main && zoom < 4) return;
    var r = rate(o, st.kit); if(r < 2 && !o.main && zoom < 6) return; cand.push([o, p, r, prio(o)]); });
  // keep the view readable: only the most rewarding objects are highlighted, more as you zoom in
  var cap = zoom > 4 ? 9999 : Math.round(30 * Math.pow(zoom, 1.2)), goodC = cand.filter(function(c){ return c[2] === 2; }).sort(function(a, b){ return b[3] - a[3]; });
  var keep = new Set(goodC.slice(0, cap).map(function(c){ return c[0]; }));
  cand = cand.filter(function(c){ return c[2] < 2 ? true : keep.has(c[0]); });
  cand.sort(function(a, b){ return a[2] - b[2] || b[0].m - a[0].m; });
  var labels = cand.filter(function(c){ return c[2] === 2 && c[0].n; }).sort(function(a, b){ return b[3] - a[3]; }).slice(0, zoom > 4 ? 80 : Math.round(16 * Math.min(3, zoom)));
  
  cand.forEach(function(c){ var o = c[0], p = c[1], good = c[2] === 2, s = good ? 28 : 18, img = SYM[(good ? 'c' : 'o') + o.tk];
    g.globalAlpha = good ? 1 : .65; if(img && img.complete) g.drawImage(img, p[0] - s/2, p[1] - s/2, s, s); g.globalAlpha = 1;
    drawn.push([p[0], p[1], o]); });
  var bodyNames = [];
  // Moon and planets
  bodies(st.time).forEach(function(b){ var p = pr(b.ra, b.dec); if(!p || p[2] < -0.02) return; BY[b.k] = Object.assign(BY[b.k] || {}, b); var o = BY[b.k];
    if(b.k === 'MOON'){ var ph = A.MoonPhase(st.time), ill = A.Illumination(A.Body.Moon, st.time).phase_fraction, R = Math.max(9, 9 * Math.sqrt(zoom));
      g.fillStyle = '#20283a'; g.beginPath(); g.arc(p[0], p[1], R, 0, 6.2832); g.fill();
      var waxing = ph < 180, ex = Math.abs(1 - 2*ill) * R, sgn = waxing ? 1 : -1;
      g.fillStyle = '#efe9da'; g.beginPath(); g.arc(p[0], p[1], R, -Math.PI/2, Math.PI/2, sgn < 0); g.closePath(); g.fill();
      g.fillStyle = ill < 0.5 ? '#20283a' : '#efe9da'; g.beginPath(); g.ellipse(p[0], p[1], Math.max(.01, ex), R, 0, 0, 6.2832); g.fill();
      if(ill < 0.5){ g.fillStyle = '#20283a'; g.beginPath(); g.arc(p[0], p[1], R, Math.PI/2, -Math.PI/2, sgn < 0); g.closePath(); g.fill(); } }
    else { g.fillStyle = '#ffeab5'; g.shadowColor = 'rgba(255,230,170,.8)'; g.shadowBlur = 8; g.beginPath(); g.arc(p[0], p[1], Math.max(2.4, 4 - 0.4*b.m), 0, 6.2832); g.fill(); g.shadowBlur = 0; }
    bodyNames.push([b.n, p, b.k === 'MOON' ? Math.max(9, 9 * Math.sqrt(zoom)) + 5 : 12]);
    drawn.push([p[0], p[1], o]); });
  var zen = P(0, Math.PI/2); if(zen) placed.push([zen[0] - 8, zen[1] - 20, zen[0] + 66, zen[1] + 8]);
  bodyNames.forEach(function(b){ put(b[0], '600 13px ', '#fff', beside(b[1], b[2]), 1); });
  labels.forEach(function(c){ put(c[0].n, '600 12px ', '#8ff0f9', beside(c[1], 16), 1); });
  SKY.names.forEach(function(s){ if(zoom < 1.5 && s[3] > 1) return; var p = pr(s[1], s[2]); if(p && p[2] > .05) put(s[0], '500 11px ', 'rgba(255,255,255,.7)', beside(p, 8)); });
  cand.forEach(function(c){ placed.push([c[1][0] - 10, c[1][1] - 10, c[1][0] + 10, c[1][1] + 10]); });
  SKY.cons.forEach(function(c){ var p = pr(c[1], c[2]); if(p && p[2] > .19 && p[3] > .5) put(c[0], '500 11.5px ', 'rgba(190,214,240,' + (0.45 + .2*dark) + ')', [[p[0], p[1] + 18, 'c'], [p[0], p[1] - 4, 'c']]); });
  // selection
  if(st.sel){ var sp = pr(st.sel.ra, st.sel.dec); if(sp){ g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.arc(sp[0], sp[1], 21, 0, 6.2832); g.stroke(); g.setLineDash([]); } }
  // ground
  // The horizon is a circle in this projection: fill the ground side of it, then add hills.
  g.fillStyle = '#020407';
  var h1 = P.raw((st.az) * D, 0), h2 = P.raw((st.az + 90) * D, 0), h3 = P.raw((st.az - 90) * D, 0), nad = P.raw(0, -Math.PI/2);
  if(h1 && h2 && h3){
    var ax = h1[0], ay = h1[1], bx = h2[0], by = h2[1], cx = h3[0], cy = h3[1], dd = 2 * (ax*(by - cy) + bx*(cy - ay) + cx*(ay - by));
    if(Math.abs(dd) < 1e-6){ g.fillRect(0, ay, W, H); }
    else { var ux = ((ax*ax + ay*ay)*(by - cy) + (bx*bx + by*by)*(cy - ay) + (cx*cx + cy*cy)*(ay - by)) / dd, uy = ((ax*ax + ay*ay)*(cx - bx) + (bx*bx + by*by)*(ax - cx) + (cx*cx + cy*cy)*(bx - ax)) / dd, rr = Math.hypot(ax - ux, ay - uy);
      var inside = nad ? Math.hypot(nad[0] - ux, nad[1] - uy) < rr : true;
      g.beginPath(); if(!inside){ g.rect(-10, -10, W + 20, H + 20); } g.arc(ux, uy, rr, 0, 6.2832); g.fill(inside ? 'nonzero' : 'evenodd'); }
    // hills, fixed to azimuth so they never shimmer while you pan
    g.beginPath(); var on = false, kz = Math.min(1.6, 0.8 + 0.25*zoom);
    for(var a = Math.floor(st.az) - 180; a <= Math.floor(st.az) + 180; a++){ var ai = ((a % 360) + 360) % 360, p0 = P.raw(a*D, 0), p1 = P.raw(a*D, TERR[ai]*kz*D);
      if(!p0 || !p1 || p0[2] < -0.2){ if(on){ g.closePath(); g.fill(); g.beginPath(); on = false; } continue; }
      var p2 = P.raw((a + 1)*D, 0), p3 = P.raw((a + 1)*D, TERR[(ai + 1) % 360]*kz*D); if(!p2 || !p3) continue;
      g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p3[0], p3[1]); g.lineTo(p2[0], p2[1]); g.closePath(); on = true; }
    g.fill();
    g.strokeStyle = 'rgba(56,214,230,.35)'; g.lineWidth = 1; g.beginPath(); var st0 = false;
    for(var b = Math.floor(st.az) - 180; b <= Math.floor(st.az) + 180; b += 2){ var hp = P.raw(b*D, 0); if(!hp || hp[2] < -0.2 || Math.abs(hp[0]) > 4*W){ st0 = false; continue; } if(!st0){ g.moveTo(hp[0], hp[1]); st0 = true; } else g.lineTo(hp[0], hp[1]); } g.stroke(); }
  // compass points
  g.font = '700 14px "IBM Plex Sans",system-ui,sans-serif'; g.textAlign = 'center';
  [['N',0],['NE',45],['E',90],['SE',135],['S',180],['SW',225],['W',270],['NW',315]].forEach(function(c){ var p = P(c[1]*D, -2*D); if(!p || p[0] < 8 || p[0] > W-8 || p[1] > H - 4) return;
    g.fillStyle = CYAN; g.beginPath(); g.moveTo(p[0], p[1] - 5); g.lineTo(p[0] - 6, p[1] + 5); g.lineTo(p[0] + 6, p[1] + 5); g.fill(); g.fillText(c[0], p[0], p[1] + 22); });
  var z = P(0, Math.PI/2); if(z && z[0] > 0 && z[0] < W && z[1] > 0 && z[1] < H){ g.strokeStyle = 'rgba(56,214,230,.85)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(z[0]-7, z[1]); g.lineTo(z[0]+7, z[1]); g.moveTo(z[0], z[1]-7); g.lineTo(z[0], z[1]+7); g.stroke();
    g.fillStyle = 'rgba(56,214,230,.95)'; g.font = '600 12px "IBM Plex Sans",system-ui,sans-serif'; g.textAlign = 'left'; g.fillText('Overhead', z[0] + 9, z[1] - 6); }
  // UI text
  $('.sm-time b', box).textContent = (st.live ? 'Now, ' : sameNight(st.time) ? 'Tonight, ' : fmt(st.time, {weekday: 'short'}) + ', ') + tm(st.time);
  $('.sm-dir', box).textContent = (st.alt > 70 ? 'Overhead' : 'Facing ' + compass(st.az)) + (zoom > 1.3 ? ' · ' + zoom.toFixed(zoom < 10 ? 1 : 0) + '×' : '');
  $('.sm-count', box).textContent = cand.filter(function(c){ return c[2] === 2 && c[1][2] > 15*D; }).length + ' good targets in view';
  if(sa > -6) $('.sm-day', box).hidden = false; else $('.sm-day', box).hidden = true;
}
function prio(o){ return (o.photo ? 4 : 0) + (SKY.blurbs[o.k] ? 3 : 0) + (o.m_id ? 2 : 0) + (o.n ? 1 : 0) - o.m * 0.35 + Math.min(1.5, Math.log10(1 + o.size)); }
function sameNight(t){ var w = nightWin(new Date()); return t >= new Date(w.from.getTime() - 4*36e5) && t <= w.to; }
function mix(a, b, f){ var pa = [1,3,5].map(function(i){ return parseInt(a.substr(i, 2), 16); }), pb = [1,3,5].map(function(i){ return parseInt(b.substr(i, 2), 16); });
  return 'rgb(' + pa.map(function(v, i){ return Math.round(v + (pb[i] - v) * f); }).join(',') + ')'; }
var SYM = {};
function loadSyms(){ ['g','gc','oc','bn','pn','snr','ds','as','pl','moon','dn'].forEach(function(k){ [['c', CYAN], ['o', ORANGE]].forEach(function(v){ var i = new Image(); i.onload = function(){ dirty = true; };
  i.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(symSVG(k, v[1], 60).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); SYM[v[0] + k] = i; }); }); }
function loop(){ if(dirty){ dirty = false; draw(); } requestAnimationFrame(loop); }

/* ---------- details sheet ---------- */
function con(o){ try{ return A.Constellation(o.ra / 15, o.dec).name; }catch(e){ return ''; } }
function track(o){ // altitude through the night, every 15 minutes
  var w = nightWin(new Date(st.time.getTime() - (sameNight(st.time) ? 0 : 0))), best = null, rise = null, set = null, prevUp = null;
  for(var t = w.from.getTime(); t <= w.to.getTime(); t += 9e5){ var d = new Date(t), eq = o.body ? A.Equator(A.Body[o.body], d, obs, true, true) : null;
    var a = altaz(eq ? eq.ra*15 : o.ra, eq ? eq.dec : o.dec, lst(d)), alt = a[1] / D, up = alt > 15;
    if(!best || alt > best.alt) best = {t: d, alt: alt, az: a[0] / D};
    if(prevUp !== null && up && !prevUp) rise = d; if(prevUp !== null && !up && prevUp) set = d; prevUp = up; }
  return {w: w, best: best, rise: rise, set: set}; }
function openSheet(o){
  st.sel = o; dirty = true;
  var sh = $('.sm-sheet', box), ph = (SKY.photos[o.k] || []).slice(0, 6), L = lst(st.time);
  var eq = o.body ? A.Equator(A.Body[o.body], st.time, obs, true, true) : null, a = altaz(eq ? eq.ra*15 : o.ra, eq ? eq.dec : o.dec, L), alt = a[1] / D;
  var tr = track(o), cn = o.tk === 'pl' || o.tk === 'moon' ? '' : con(o);
  var size = o.tk === 'moon' ? '31′' : o.tk === 'pl' ? 'Tiny disc' : o.tk === 'ds' ? 'Double' : o.tk === 'st' ? 'A point' : o.size >= 60 ? (o.size/60).toFixed(o.size >= 120 ? 0 : 1) + '°' : Math.round(o.size) + '′';
  var moons = o.size >= 15 && o.tk !== 'moon' && o.tk !== 'pl' ? ' (' + (o.size / 31).toFixed(o.size >= 62 ? 0 : 1).replace('.0','') + '× the Moon)' : '';
  var best = tr.best && tr.best.alt > 10 ? tm(tr.best.t) + ', ' + Math.round(tr.best.alt) + '° ' + compass(tr.best.az) : 'Not up tonight';
  var nrm = function(x){ return String(x || '').replace(/[\s\u00a0]/g, ''); }, desig = [o.m_id, o.id && o.id !== o.n && nrm(o.id) !== nrm(o.m_id) ? o.id : ''].filter(Boolean).join(' · ');
  sh.innerHTML = '<button class="sm-close" type="button" aria-label="Close">×</button>' +
    (ph.length ? '<div class="sm-photos" tabindex="0" aria-label="Club photos">' + ph.map(function(p){ return '<figure><img src="assets/img/photos/' + p[0] + '.jpg" alt="' + esc((o.n || o.id) + ', photo by ' + p[1]) + '" loading="lazy"><figcaption>Photo: ' + esc(p[1]) + '</figcaption></figure>'; }).join('') + '</div>' +
      (ph.length > 1 ? '<p class="sm-swipe">' + ph.length + ' club photos. Swipe to see them all.</p>' : '')
     : '<div class="sm-nophoto">' + symSVG(o.tk, CYAN, 72) + '<span>' + (o.tk === 'st' ? esc(o.n) + ' is a single star' : 'No club photo yet. Take one and send it in!') + '</span></div>') +
    '<div class="sm-sh-body"><div class="sm-title">' + symSVG(o.tk, '#0a7489', 30) + '<div><h2 id="sm-sh-h">' + esc(o.n || o.id) + '</h2><p>' + esc((desig ? desig + ' · ' : '') + (TNAME[o.tk] || 'Object') + (cn ? ' in ' + cn : '')) + '</p></div></div>' +
    '<dl class="sm-facts"><div><dt>Brightness</dt><dd>' + (o.tk === 'moon' ? A.Illumination(A.Body.Moon, st.time).phase_fraction.toFixed(2).replace(/^0\./, '').replace(/^1\.00$/, '100') + '% lit' : 'Mag ' + o.m.toFixed(1)) + '</dd></div><div><dt>Size</dt><dd>' + size + '</dd></div>' +
    '<div><dt>At ' + tm(st.time) + '</dt><dd>' + (alt > 0 ? Math.round(alt) + '° ' + compass(a[0]/D) : 'Below horizon') + '</dd></div><div><dt>Best tonight</dt><dd>' + best + '</dd></div></dl>' +
    (moons ? '<p class="sm-note">Size: ' + size + moons + '.</p>' : '') +
    (o.tk === 'st' ? '<p class="sm-note">' + (o.m <= 4.5 ? 'Visible to the eye from a dark site. ' : '') + 'Colour: ' + (o.bv < 0 ? 'blue-white, a very hot star' : o.bv < .4 ? 'white' : o.bv < .8 ? 'yellow-white, like the Sun' : o.bv < 1.2 ? 'yellow-orange' : 'orange-red, a cooler star') + '.</p>' : '<div class="sm-rates">' + KITS.map(function(k){ var r = rate(o, k[0]); return '<span class="r' + r + (k[0] === st.kit ? ' cur' : '') + '">' + kitIcon(k[0]) + k[1] + ': ' + RWORD[r] + '</span>'; }).join('') + '</div>') +
    '<p class="sm-desc">' + esc(SKY.blurbs[o.k] || TDESC[o.tk] || '') + '</p>' +
    ((window.CRAC_GUIDES || {key:{}}).key[o.k] ? '<a class="sm-gal" href="objects/' + window.CRAC_GUIDES.key[o.k] + '.html">Read the sky guide</a> ' : '') +
    (ph.length ? '<a class="sm-gal" href="gallery.html">See all club photos in the gallery</a>' : '') + '</div>';
  sh.hidden = false; requestAnimationFrame(function(){ box.classList.add('sheet-open'); });
  $('.sm-close', sh).addEventListener('click', closeSheet); $('.sm-close', sh).focus({preventScroll: true});
}
function closeSheet(){ box.classList.remove('sheet-open'); st.sel = null; dirty = true; setTimeout(function(){ if(!box.classList.contains('sheet-open')) $('.sm-sheet', box).hidden = true; }, 260); }
function centreOn(o){ var eq = o.body ? A.Equator(A.Body[o.body], st.time, obs, true, true) : null, a = altaz(eq ? eq.ra*15 : o.ra, eq ? eq.dec : o.dec, lst(st.time)); if(a[1] > 0){ st.az = a[0] / D; st.alt = Math.max(15, Math.min(85, a[1] / D)); } dirty = true; }

/* ---------- search ---------- */
function searchIndex(q){
  q = q.toLowerCase().replace(/\s+/g, ' ').trim(); if(!q) return [];
  var qn = q.replace(/[\s-]/g, ''), res = [];
  var test = function(o){ var keys = [o.n, o.m_id, o.id].filter(Boolean).map(function(x){ return String(x).toLowerCase(); }), best = 0;
    keys.forEach(function(k){ var kn = k.replace(/[\s\u00a0-]/g, ''); if(kn === qn) best = Math.max(best, 3); else if(k.indexOf(q) === 0 || kn.indexOf(qn) === 0) best = Math.max(best, 2); else if(k.indexOf(q) > 0) best = Math.max(best, 1); });
    if(best) res.push([best, o]); };
  OBJ.forEach(test); STARS.forEach(test); bodies(st.time).forEach(function(b){ test(BY[b.k] = Object.assign(BY[b.k] || {}, b)); });
  return res.sort(function(a, b){ return b[0] - a[0] || (b[1].main ? 1 : 0) - (a[1].main ? 1 : 0) || a[1].m - b[1].m; }).slice(0, 8).map(function(r){ return r[1]; });
}
function initSearch(){
  var btn = $('.sm-searchbtn', box), panel = $('.sm-search', box); if(!btn || !panel) return;
  var inp = $('input', panel), list = $('.sm-results', panel);
  var open = function(){ panel.hidden = false; box.classList.add('searching'); inp.value = ''; list.innerHTML = '<li class="sm-hint">Try Pleiades, M42, Andromeda, Vega or Jupiter</li>'; setTimeout(function(){ inp.focus(); }, 30); };
  var close = function(){ panel.hidden = true; box.classList.remove('searching'); btn.focus({preventScroll: true}); };
  btn.addEventListener('click', open); $('.sm-sclose', panel).addEventListener('click', close);
  inp.addEventListener('keydown', function(e){ if(e.key === 'Escape') close(); if(e.key === 'Enter'){ var f = list.querySelector('button'); if(f) f.click(); } });
  inp.addEventListener('input', function(){ var r = searchIndex(inp.value), L = lst(st.time);
    list.innerHTML = r.length ? r.map(function(o){ var eq = o.body ? A.Equator(A.Body[o.body], st.time, obs, true, true) : null, a = altaz(eq ? eq.ra*15 : o.ra, eq ? eq.dec : o.dec, L);
      return '<li><button type="button" data-k="' + o.k + '">' + symSVG(o.tk, CYAN, 24) + '<span><b>' + esc(o.n || o.id) + '</b><small>' + esc([o.m_id, TNAME[o.tk]].filter(Boolean).join(' · ')) + (a[1] > 0 ? ', ' + Math.round(a[1]/D) + '° ' + compass(a[0]/D) : ', below the horizon') + '</small></span></button></li>'; }).join('')
      : (inp.value.trim() ? '<li class="sm-hint">No match. Try a common name, a Messier number like M31, or an NGC number.</li>' : '');
  });
  list.addEventListener('click', function(e){ var b = e.target.closest('button[data-k]'); if(!b) return; var o = BY[b.dataset.k]; if(!o) return; close(); centreOn(o); if(st.fov > 70) st.fov = 70; openSheet(o); });
}

/* ---------- best list ---------- */
function bestList(){
  var el = document.getElementById('sm-best'); if(!el) return;
  var w = nightWin(new Date()), samples = [];
  for(var t = w.from.getTime(); t <= w.to.getTime(); t += 18e5) samples.push(new Date(t));
  var list = OBJ.concat(bodies(new Date(w.from.getTime() + 36e5)).map(function(b){ return BY[b.k] = Object.assign(BY[b.k] || {}, b); }))
    .filter(function(o){ return rate(o, st.kit) === 2; }).map(function(o){
      var best = null; samples.forEach(function(d){ var eq = o.body ? A.Equator(A.Body[o.body], d, obs, true, true) : null, a = altaz(eq ? eq.ra*15 : o.ra, eq ? eq.dec : o.dec, lst(d)), alt = a[1]/D; if(!best || alt > best.alt) best = {t: d, alt: alt, az: a[0]/D}; });
      var score = Math.min(10, (best.alt > 25 ? 4 : best.alt > 15 ? 2 : -20) + Math.max(0, 4 - o.m * .45) + Math.min(2, Math.log10(1 + o.size)) + (o.photo ? 1.2 : 0) + (SKY.blurbs[o.k] ? .8 : 0) + (o.tk === 'moon' ? -1 : 0));
      return {o: o, best: best, score: score}; })
    .filter(function(x){ return x.best.alt > 15; }).sort(function(a, b){ return b.score - a.score; }).slice(0, 12);
  var kitName = KITS.filter(function(k){ return k[0] === st.kit; })[0][1];
  $('#sm-best-h').textContent = 'Best for ' + kitName.toLowerCase() + ' tonight';
  $('#sm-best-sub').textContent = 'Ranked for Campbell River between ' + tm(w.from) + ' and ' + tm(w.to) + ', when the sky is dark. Select one to find it on the map.';
  el.innerHTML = list.map(function(x, i){ var o = x.o, ph = (SKY.photos[o.k] || [])[0];
    return '<li><button type="button" data-k="' + o.k + '"><span class="sm-th">' + (ph ? '<img src="assets/img/thumbs/' + ph[0] + '.jpg" alt="" loading="lazy">' : symSVG(o.tk, '#0a7489', 34)) + '</span>' +
      '<span class="sm-li"><b>' + esc(o.n || o.id) + '</b><span>' + (TNAME[o.tk] || '') + (o.tk === 'pl' || o.tk === 'moon' ? '' : ' in ' + con(o)) + '</span><span class="sm-when">Best ' + tm(x.best.t) + ', ' + Math.round(x.best.alt) + '° ' + compass(x.best.az) + '</span></span>' +
      '<span class="sm-rank">' + (i + 1) + '</span></button></li>'; }).join('') || '<li class="sm-empty">Nothing well placed for this equipment tonight. Try another choice above.</li>';
}

/* ---------- setup ---------- */
function setKit(k){ st.kit = k; try{ localStorage.setItem('crac-skymap-kit', k); }catch(e){}
  Array.prototype.forEach.call(document.querySelectorAll('.sm-kit button'), function(b){ b.setAttribute('aria-pressed', String(b.dataset.k === k)); });
  dirty = true; bestList(); if(st.sel) openSheet(st.sel); }
function init(){
  box = document.getElementById('skymap'); if(!box || !window.fetch) return;
  A = window.Astronomy; if(!A){ return setTimeout(init, 100); }
  obs = new A.Observer(LAT, LON, ELEV);
  cv = $('canvas', box); ctx = cv.getContext('2d');
  var dt = defaultTime(); st.time = dt.t; st.live = dt.live;
  // look south-west at the default time, a good view on winter evenings
  st.az = 200; st.alt = 42;
  document.querySelectorAll('.sm-kit').forEach(function(bar){ bar.innerHTML = KITS.map(function(k){ return '<button type="button" data-k="' + k[0] + '" aria-pressed="' + (k[0] === st.kit) + '" aria-label="' + k[1] + '">' + kitIcon(k[0]) + '<span class="sm-long">' + k[1] + '</span><span class="sm-short">' + k[2] + '</span></button>'; }).join(''); });
  document.querySelectorAll('.sm-kit button').forEach(function(b){ b.addEventListener('click', function(){ setKit(b.dataset.k); }); });
  Array.prototype.forEach.call(document.querySelectorAll('.sm-sym'), function(el){ el.innerHTML = symSVG(el.dataset.sym, '#0a7489', 32); });
  loadSyms(); resize(); window.addEventListener('resize', resize); initSearch();
  fetch('assets/data/sky.json').then(function(r){ return r.json(); }).then(function(d){
    SKY = d;
    OBJ = d.objs.map(function(a){ var o = {k: a[0], id: a[1], m_id: a[2], n: a[3], t: a[4], tk: TKEY[a[4]] || 'bn', m: a[5], d: a[6], size: sizeArc(a[6]), ra: a[7], dec: a[8]}; o.photo = !!d.photos[o.k]; o.main = o.photo || !!d.blurbs[o.k] || !!o.m_id || o.tk === 'ds' || o.tk === 'as' || (!!o.n && o.m <= 5); BY[o.k] = o; return o; });
    STARS = (d.snames || []).map(function(a){ var o = {k: 'STAR' + a[0].toUpperCase().replace(/[^A-Z0-9]/g, ''), id: a[0], m_id: '', n: a[0], t: 'st', tk: 'st', m: a[3], d: '', size: 0, ra: a[1], dec: a[2], bv: a[4], main: false}; BY[o.k] = o; return o; });
    box.classList.add('ready'); dirty = true; bestList(); loop();
    var q = location.hash.match(/obj=([A-Z0-9]+)/); if(q && BY[q[1]]){ centreOn(BY[q[1]]); openSheet(BY[q[1]]); }
  }).catch(function(e){ if(window.console) console.warn(e); $('.sm-load', box).textContent = 'The sky map could not be loaded. Try refreshing the page.'; });
  // time controls
  var step = function(m){ st.time = new Date(st.time.getTime() + m*60000); st.live = false; dirty = true; if(st.sel) openSheet(st.sel); };
  $('[data-act="back"]', box).addEventListener('click', function(){ step(-60); });
  $('[data-act="fwd"]', box).addEventListener('click', function(){ step(60); });
  $('[data-act="now"]', box).addEventListener('click', function(){ var d = defaultTime(); st.time = d.live ? new Date() : d.t; st.live = d.live; dirty = true; });
  setInterval(function(){ if(st.live && !document.hidden){ st.time = new Date(); dirty = true; } }, 60000);
  $('[data-act="zin"]', box).addEventListener('click', function(){ st.fov = Math.max(4, st.fov / 1.35); dirty = true; });
  $('[data-act="zout"]', box).addEventListener('click', function(){ st.fov = Math.min(150, st.fov * 1.35); dirty = true; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-dir]'), function(b){ b.addEventListener('click', function(){ st.az = +b.dataset.dir; st.alt = b.dataset.dir === '0' ? 35 : 40; dirty = true; }); });
  $('[data-act="up"]', box).addEventListener('click', function(){ st.alt = 85; dirty = true; });
  $('.sm-bestbtn', box).addEventListener('click', function(){ document.getElementById('sm-best-sec').scrollIntoView({behavior: 'smooth'}); });
  // drag, pinch and wheel
  var ptrs = {}, start = null, moved = 0, pinch0 = 0, fov0 = 0;
  cv.addEventListener('pointerdown', function(e){ cv.setPointerCapture(e.pointerId); ptrs[e.pointerId] = [e.clientX, e.clientY]; moved = 0; start = {x: e.clientX, y: e.clientY, az: st.az, alt: st.alt};
    var ids = Object.keys(ptrs); if(ids.length === 2){ var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch0 = Math.hypot(a[0]-b[0], a[1]-b[1]); fov0 = st.fov; } });
  cv.addEventListener('pointermove', function(e){ if(!ptrs[e.pointerId]) return; ptrs[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(ptrs);
    if(ids.length === 2 && pinch0){ var a = ptrs[ids[0]], b = ptrs[ids[1]], dd = Math.hypot(a[0]-b[0], a[1]-b[1]); st.fov = Math.max(4, Math.min(150, fov0 * pinch0 / Math.max(10, dd))); moved = 99; dirty = true; return; }
    var dx = e.clientX - start.x, dy = e.clientY - start.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    var k = st.fov / Math.min(W, H*1.15) * 1.25;
    st.az = ((start.az - dx * k / Math.max(.35, Math.cos(st.alt*D))) % 360 + 360) % 360; st.alt = Math.max(-5, Math.min(90, start.alt + dy * k)); dirty = true; });
  var up = function(e){ var wasTap = moved < 6 && Object.keys(ptrs).length === 1; delete ptrs[e.pointerId]; pinch0 = 0;
    if(wasTap){ var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = 34;
      drawn.forEach(function(d){ var dist = Math.hypot(d[0]-x, d[1]-y) - (d[2].tk === 'st' ? 6 : 0); if(dist < bd){ bd = dist; best = d[2]; } });
      if(best) openSheet(best); else if(box.classList.contains('sheet-open')) closeSheet(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', function(e){ delete ptrs[e.pointerId]; pinch0 = 0; });
  cv.addEventListener('wheel', function(e){ e.preventDefault(); st.fov = Math.max(4, Math.min(150, st.fov * (e.deltaY > 0 ? 1.12 : 1/1.12))); dirty = true; }, {passive: false});
  box.addEventListener('keydown', function(e){ if(e.key === 'Escape' && box.classList.contains('sheet-open')) closeSheet();
    if(e.target === cv){ var hit = {ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 6], ArrowDown: [0, -6]}[e.key]; if(hit){ e.preventDefault(); st.az = (st.az + hit[0] + 360) % 360; st.alt = Math.max(-5, Math.min(90, st.alt + hit[1])); dirty = true; } if(e.key === '+' || e.key === '='){ st.fov = Math.max(4, st.fov/1.2); dirty = true; } if(e.key === '-'){ st.fov = Math.min(150, st.fov*1.2); dirty = true; } } });
  document.getElementById('sm-best').addEventListener('click', function(e){ var b = e.target.closest('button[data-k]'); if(!b) return; var o = BY[b.dataset.k]; if(!o) return;
    if(o.body){ st.time = st.live ? st.time : st.time; } centreOn(o); openSheet(o); box.scrollIntoView({behavior: 'smooth', block: 'start'}); });
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
window.CRACSky = {symSVG: symSVG, state: st, open: function(k){ if(BY[k]){ centreOn(BY[k]); openSheet(BY[k]); } }, redraw: function(){ dirty = true; draw(); }};
})();
