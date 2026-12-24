/* Site search (v3.1). Runs entirely in the browser: nothing typed here is sent or saved.
   The index is assets/data/search.json, made by tools/build_search.py. */
(function(){
'use strict';
var ROOT = (document.querySelector('script[src*="assets/js/site.js"]').getAttribute('src').split('assets/js/')[0]), VER = '3.1';
var DOCS = null, VOC = null, dlg, inp, out, info, more = 10, lastQ = '', opener = null;
var STOP = ' a an the to of in on at for and or is are was be do does did i my me we you your it its this that with how what where when which who can could should would will there from by as about any some get find show see ';
// Everyday words, and what the site calls them.
var SYN = {rent:'borrow', rental:'borrow', hire:'borrow', lend:'borrow', loan:'borrow', loaner:'borrow', scope:'telescope', scopes:'telescope', telescopes:'telescope', price:'free', cost:'free', fee:'free', fees:'free', signup:'membership', register:'membership', enrol:'membership', signin:'login', logon:'login', password:'login', weather:'forecast', northern:'aurora', borealis:'aurora', lights:'aurora', shooting:'meteor', meteors:'meteor', meteorite:'meteor', pic:'photo', pics:'photo', picture:'photo', pictures:'photo', image:'photo', images:'photo', astrophoto:'photo', contest:'competition', prize:'competition', map:'map', chart:'map', planetarium:'map', lunar:'moon', luna:'moon', solar:'sun', sunspot:'sun', station:'iss', spacestation:'iss', satellite:'iss', email:'contact', phone:'contact', message:'contact', address:'contact', exoplanet:'ingress', exoplanets:'ingress', research:'ingress', volunteer:'roles', job:'roles', jobs:'roles', sister:'pleiades', sisters:'pleiades', galaxies:'galaxy', nebulas:'nebula', nebulae:'nebula', clusters:'cluster', planets:'planet', donate:'supporters', sponsor:'supporters', fb:'facebook', wheelchair:'accessibility', disabled:'accessibility', colour:'colour', color:'colour', binos:'binoculars', binocular:'binoculars', cloudy:'cloud', clouds:'cloud', location:'where', newsletter:'newsletter', magazine:'magazine', kids:'beginner', children:'beginner', newbie:'beginner'};
var esc = function(s){ return String(s).replace(/[&<>"']/g, function(c){ return '&#' + c.charCodeAt(0) + ';'; }); };
function words(s){
  s = String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/\u00a0/g, ' ');
  s = s.replace(/\bsh ?2[- ]?(\d+)/g, 'sh2$1').replace(/\bmessier (\d+)/g, 'm$1').replace(/\b(m|ngc|ic|hd|b|caldwell|toi)[- ]?(\d+)\b/g, '$1$2');
  s = s.replace(/\b(sign|log)(ing)?[ -](in|on)\b/g, 'login').replace(/\bsign(ing)?[ -]up\b/g, 'signup');
  return s.split(/[^a-z0-9]+/).filter(Boolean);
}
var plain = function(a){ var b = a.filter(function(w){ return STOP.indexOf(' ' + w + ' ') < 0; }); return b.length ? b : a; };
function stem(w){ return w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^s])s$/, '$1').replace(/(ing|ed)$/, '') : w; }
function dist(a, b, max){ // edit distance, counting a swap of two letters as one slip
  if(Math.abs(a.length - b.length) > max) return 9;
  var p2 = [], p = [], c, i, j; for(j = 0; j <= b.length; j++) p[j] = j;
  for(i = 1; i <= a.length; i++){ c = [i]; var lo = i;
    for(j = 1; j <= b.length; j++){ c[j] = Math.min(p[j] + 1, c[j-1] + 1, p[j-1] + (a[i-1] === b[j-1] ? 0 : 1)); if(i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) c[j] = Math.min(c[j], p2[j-2] + 1); if(c[j] < lo) lo = c[j]; }
    if(lo > max) return 9; p2 = p; p = c; }
  return p[b.length];
}
function prepare(j){
  DOCS = j.d.slice();
  j.m.forEach(function(o){ var n = o[1] || o[3]; DOCS.push({t: n, u: 'sky-map.html#obj=' + o[0], k: 'On the sky map', x: o[4] + (o[1] && (o[2] || o[3]) ? ', also called ' + [o[2], o[3]].filter(Boolean).join(' and ') : '') + '. See where it is tonight.', e: o[2] + ' ' + o[3] + ' ' + o[4], w: o[1] || o[2] ? (o[4] === 'Planet' ? 1.3 : .6) : .4, m: 1}); });
  VOC = new Map();
  DOCS.forEach(function(d, i){
    var W = new Map(), put = function(s, w){ words(s || '').forEach(function(t){ if((W.get(t) || 0) < w) W.set(t, w); }); };
    put(d.x, 1.2); put(d.k, d.k.indexOf('Photo by') === 0 ? 4 : 1.6); put(d.e, 5); put(d.t, 8); d.W = W; d.T = plain(words(d.t)).join(' ');
    W.forEach(function(w, t){ var l = VOC.get(t); if(!l) VOC.set(t, l = []); l.push(i); });
  });
}
function expand(q, last){ // the index words that a typed word can mean, with how sure we are
  var M = new Map(), set = function(t, v){ if((M.get(t) || 0) < v) M.set(t, v); }, sq = stem(q), strong = false, isNum = /\d/.test(q);
  if(VOC.has(q)){ set(q, 1); strong = true; }
  VOC.forEach(function(l, t){
    if(t !== q && !isNum && stem(t) === sq){ set(t, .9); strong = true; }
    if(t !== q && q.length > 1 && t.indexOf(q) === 0 && !(isNum && !last)){ set(t, (last ? .8 : .55) * (.35 + .65 * q.length / t.length) * (VOC.has(q) ? .6 : 1)); if(q.length > 2) strong = true; }
  });
  var s = SYN[q] || SYN[sq]; if(s && VOC.has(s)){ set(s, .85); strong = true; }
  var fixed = null;
  if(!strong && !isNum && q.length > 3){ var max = q.length > 6 ? 2 : 1, best = 9, pool = [];
    VOC.forEach(function(l, t){ if(t.length < 4 || /\d/.test(t)) return; var d = dist(q, t, max); if(last && d > 1 && t.length > q.length) d = Math.min(d, dist(q, t.slice(0, q.length), max) + .5); if(d <= max + .5){ pool.push([d, t, l.length]); if(d < best) best = d; } });
    pool.filter(function(x){ return x[0] <= best; }).forEach(function(x){ set(x[1], best <= 1 ? .7 : .5); });
    pool.sort(function(a, b){ return a[0] - b[0] || (a[1][0] === q[0] ? 0 : 1) - (b[1][0] === q[0] ? 0 : 1) || b[2] - a[2]; }); if(pool.length) fixed = pool[0][1]; }
  return {m: M, fixed: fixed};
}
function search(q){
  var all = words(q), t = all.filter(function(w){ return STOP.indexOf(' ' + w + ' ') < 0; }); if(!t.length) t = all; if(!t.length) return {r: [], fix: null};
  var S = new Map(), N = DOCS.length, fix = null, shown = all.slice();
  t.forEach(function(w, k){
    var x = expand(w, w === all[all.length - 1] && !/\s$/.test(q)), here = new Map(); if(x.fixed){ fix = true; shown = shown.map(function(a){ return a === w ? x.fixed : a; }); }
    x.m.forEach(function(v, term){ var l = VOC.get(term), idf = Math.log(1 + N / l.length); l.forEach(function(i){ var s = v * idf * DOCS[i].W.get(term); if((here.get(i) || 0) < s) here.set(i, s); }); });
    here.forEach(function(s, i){ var c = S.get(i) || {s: 0, n: 0}; c.s += s; c.n++; S.set(i, c); });
  });
  var qs = plain(shown).join(' '), r = [];
  S.forEach(function(c, i){ var d = DOCS[i], cov = c.n / t.length; if(t.length > 1 && cov < .5) return;
    var s = c.s * cov * cov * (d.w || 1); if(d.T === qs || (d.W.get(qs) >= 5 && t.length === 1 && /\d/.test(qs))) s *= 2; else if((d.T + ' ').indexOf(qs + ' ') === 0) s *= 1.45; else if(qs.length > 3 && d.T.indexOf(qs) >= 0) s *= 1.2; r.push([s, d]); });
  r.sort(function(a, b){ return b[0] - a[0]; });
  var top = r.length ? r[0][0] : 0, seen = {}, ph = 0, res = [];
  r.forEach(function(x){ var d = x[1], key = d.t + '|' + (d.k.indexOf('Photo') === 0 ? d.i : d.m ? 'm' : d.u.split('#')[0]); if(seen[key] || x[0] < top * .06) return; if(d.k.indexOf('Photo') === 0 && ++ph > 6) return; seen[key] = 1; res.push(d); });
  return {r: res, fix: fix ? shown.join(' ') : null, terms: t.concat(words(qs))};
}
function mark(text, terms){
  var T = terms.filter(function(w){ return w.length > 1 && STOP.indexOf(' ' + w + ' ') < 0; }); if(!T.length) return esc(text);
  return text.split(/([A-Za-zÀ-ž0-9’']+)/).map(function(p, i){ if(i % 2 === 0) return esc(p); var w = words(p)[0] || ''; return T.some(function(t){ return w === t || w.indexOf(t) === 0 || (t.length > 4 && stem(w) === stem(t)); }) ? '<mark>' + esc(p) + '</mark>' : esc(p); }).join('');
}
function snip(x, terms){
  if(!x) return ''; if(x.length < 130) return x;
  var T = terms.filter(function(w){ return w.length > 2 && STOP.indexOf(' ' + w + ' ') < 0; }), l = x.toLowerCase(), p = -1; T.forEach(function(t){ var k = l.search(new RegExp('\\b' + t.replace(/[^a-z0-9]/g, ''))); if(k >= 0 && (p < 0 || k < p)) p = k; });
  var a = p > 80 ? x.indexOf(' ', p - 50) + 1 : 0, b = x.length > a + 125 ? x.lastIndexOf(' ', a + 125) : x.length; return (a ? '… ' : '') + x.slice(a, b) + (b < x.length ? ' …' : '');
}
var IC = {map: '<circle cx="12" cy="12" r="9"/><path d="M8 9.500h.01M15.500 8h.01M12 14.500h.01M8 9.500 12 14.500 15.500 8"/>', page: '<path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6"/>', go: '<path d="m9 6 6 6-6 6"/>'};
var svg = function(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; };
function row(d, terms){
  return '<li><a href="' + esc(ROOT + d.u) + '"><span class="s-im">' + (d.i ? '<img src="' + ROOT + 'assets/img/thumbs/' + d.i + '.jpg" alt="" loading="lazy">' : svg(d.m ? 'map' : 'page')) + '</span><span class="s-tx"><b>' + mark(d.t, terms) + '</b><small>' + esc(d.k === 'Page' ? 'Page' : d.k) + '</small><span>' + mark(snip(d.x, terms), terms) + '</span></span>' + svg('go') + '</a></li>';
}
var IDEAS = [['Orion Nebula', 'orion nebula'], ['Borrow a telescope', 'borrow a telescope'], ['Is it clear tonight?', 'clear tonight'], ['Northern lights', 'northern lights'], ['Next event', 'upcoming events'], ['Join the club', 'join']];
function render(){
  var q = inp.value; if(q !== lastQ){ more = 10; lastQ = q; }
  if(!DOCS) return;
  if(!q.trim()){ info.textContent = 'Try one of these'; out.innerHTML = '<li class="s-ideas">' + IDEAS.map(function(x){ return '<button type="button" data-q="' + x[1] + '">' + x[0] + '</button>'; }).join('') + '</li>'; return; }
  var R = search(q), n = R.r.length;
  if(!n){ info.textContent = 'No results for “' + q.trim() + '”'; out.innerHTML = '<li class="s-none"><p>Try a simpler word, like “moon”, “telescope” or “events”.</p><p>Still stuck? <a href="' + ROOT + 'about.html#contact">Ask us</a> and we’ll help.</p></li>'; return; }
  info.textContent = (R.fix ? 'Showing results for “' + R.fix + '”' : n === 1 ? '1 result' : n + ' results');
  out.innerHTML = R.r.slice(0, more).map(function(d){ return row(d, R.terms); }).join('') + (n > more ? '<li><button type="button" class="s-more">Show more results</button></li>' : '');
}
function build(){
  dlg = document.createElement('dialog'); dlg.className = 'c-search'; dlg.setAttribute('aria-label', 'Search this site');
  dlg.innerHTML = '<form role="search" class="s-bar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.500"/><path d="M15.500 15.500 21 21"/></svg><input type="search" id="c-search-in" aria-label="Search this site" placeholder="Search planets, events, telescopes" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="s-x">Close</button></form><p class="s-info" role="status">Loading</p><ul class="s-out"></ul>';
  document.body.appendChild(dlg); inp = dlg.querySelector('input'); out = dlg.querySelector('.s-out'); info = dlg.querySelector('.s-info');
  inp.addEventListener('input', render);
  dlg.querySelector('form').addEventListener('submit', function(e){ e.preventDefault(); var a = out.querySelector('a'); if(a && inp.value.trim()) a.click(); });
  dlg.querySelector('.s-x').addEventListener('click', close); dlg.addEventListener('click', function(e){ if(e.target === dlg) close(); });
  dlg.addEventListener('close', function(){ document.documentElement.classList.remove('s-open'); if(opener) opener.focus({preventScroll: true}); });
  out.addEventListener('click', function(e){ var b = e.target.closest('button'); if(b && b.dataset.q){ inp.value = b.dataset.q; render(); inp.focus(); } else if(b){ var n = more; more += 15; render(); var a = out.querySelectorAll('a')[n]; if(a) a.focus(); } else if(e.target.closest('a')){ opener = null; close(); } });
  dlg.addEventListener('keydown', function(e){ if(e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; var L = [inp].concat(Array.prototype.slice.call(out.querySelectorAll('a,button'))), i = L.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); if(L[i]){ e.preventDefault(); L[i].focus(); } });
  fetch(ROOT + 'assets/data/search.json?v=' + VER).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ prepare(j); render(); }).catch(function(){ info.textContent = 'Search couldn’t load. Check your connection, then close and open it again.'; dlg.dataset.bad = '1'; });
}
function close(){ if(dlg.open) dlg.close(); }
window.cracSearch = {open: function(from){ if(dlg && dlg.dataset.bad){ dlg.remove(); dlg = null; } if(!dlg) build(); opener = from || document.activeElement; if(!dlg.open) dlg.showModal(); document.documentElement.classList.add('s-open'); inp.focus(); inp.select(); render(); }, search: function(q){ return search(q).r; }, ready: function(){ return !!DOCS; }};
})();
