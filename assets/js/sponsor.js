/* Sponsor page: live preview and level picker. The typed name and logo stay on this device. */
(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); }, stage = $('sp-stage'); if(!stage) return;
  var logo = '', view = 'sign', P = 'assets/img/photos/', CR = 'assets/img/brand/crac-logo-192.png';
  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; for(var i = 3; i < arguments.length; i++) e.appendChild(arguments[i]); return e; }
  function pic(src, cls){ var i = new Image(); i.src = src; i.alt = ''; if(cls) i.className = cls; return i; }
  function who(){ return $('sp-biz').value.trim() || 'Your business'; }
  function mark(){ if(!logo) return el('span', 'sp-nm', who()); var i = pic(logo, 'sp-lg'); i.alt = who() + ' logo'; return i; }
  // Biggest size where the name fits in two lines without breaking a word.
  function fit(max, min){ var n = stage.querySelector('.sp-nm'); if(!n) return;
    n.style.overflowWrap = 'normal'; var s = max;
    for(; s > min; s -= 1){ n.style.fontSize = s + 'px'; if(n.scrollWidth <= n.clientWidth + 1 && n.getBoundingClientRect().height <= s * 2.3) break; }
    n.style.fontSize = s + 'px'; if(s <= min) n.style.overflowWrap = 'anywhere'; }
  var V = {
    sign: ['Your 2027 event sign spot.', 'Set up at every public viewing night in 2027. Included from Supporter, $75, and largest for the title sponsor.', function(){
      stage.append(pic(P + 'tyee-moonrise.jpg'), el('div', 'sp-sign', null, pic(CR), el('strong', '', 'Free stargazing tonight'), el('span', '', 'Come and look through a telescope'), el('div', 'sp-box', null, el('small', '', 'Proudly supported by'), mark())));
      fit(stage.clientHeight * .085, 12); }],
    event: ['An event of your own.', 'One public night presented by you, on the website and out loud that evening. Included from Event sponsor, $150.', function(){
      stage.append(el('div', 'sp-ev', null, pic(P + 'tyee-crowd.jpg'), el('div', '', null, el('time', '', 'Example event'), el('h3', '', 'Spring viewing night'), el('p', '', 'Free, all ages, telescopes provided'), el('div', 'sp-pb', null, el('small', '', 'Presented by'), mark()))));
      fit(Math.min(40, stage.clientWidth * .062), 15); }],
    live: ['On our live streams.', 'Your name appears at the start and end of each club stream. Included from Event sponsor, $150.', function(){
      var d = el('div', 'sp-live'); d.append(el('span', 'sp-dot', 'Live'), el('div', 'sp-low', null, pic(CR), el('div', '', null, el('small', '', 'This stream is supported by'), mark())));
      stage.append(pic(P + 'moon-gibbous-nov.jpg'), d); fit(Math.min(34, stage.clientWidth * .058), 15); }],
    post: ['A thank-you post.', 'We welcome every sponsor on our Facebook group and Instagram. Included at every level.', function(){
      stage.append(el('div', 'sp-post', null, el('div', '', null, el('div', 'u', null, pic(CR), el('span', '', 'Campbell River Astronomy Club')), el('div', 'm', null, el('small', '', 'Thank you to our 2027 sponsor'), mark()), el('p', '', 'Thank you to ' + who() + ' for helping keep stargazing free in Campbell River.'))));
      fit(38, 15); }]
  };
  function draw(){ stage.replaceChildren(); V[view][2]();
    var c = $('sp-cap'); c.replaceChildren(el('b', '', V[view][0]), ' ' + V[view][1]);
    stage.setAttribute('aria-label', 'Preview: ' + who() + '. ' + V[view][0]);
    document.querySelectorAll('.sp-tabs button').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.v === view); }); }
  document.querySelectorAll('.sp-tabs button').forEach(function(b){ b.addEventListener('click', function(){ view = b.dataset.v; draw(); }); });
  var biz = $('sp-f-biz'); biz.addEventListener('input', function(){ biz.dataset.own = '1'; });
  $('sp-biz').addEventListener('input', function(){ if(!biz.dataset.own) biz.value = $('sp-biz').value.trim(); draw(); });
  $('sp-file').addEventListener('change', function(){ var f = this.files[0]; if(!f) return; var r = new FileReader(); r.onload = function(){ var i = new Image(); i.onload = function(){ logo = r.result; $('sp-clear').hidden = false; $('sp-err').textContent = ''; draw(); }; i.onerror = function(){ $('sp-err').textContent = 'That file didn’t open as a picture. Try a PNG or JPG.'; }; i.src = r.result; }; r.readAsDataURL(f); this.value = ''; });
  $('sp-clear').addEventListener('click', function(){ logo = ''; this.hidden = true; draw(); $('sp-biz').focus(); });
  var sel = $('sp-level');
  function pick(){ document.querySelectorAll('.sp-lv article').forEach(function(a){ a.classList.toggle('on', a.dataset.l === sel.value); }); }
  document.querySelectorAll('.sp-lv a.btn').forEach(function(a){ a.addEventListener('click', function(){ sel.value = a.closest('article').dataset.l; pick(); }); });
  sel.addEventListener('change', pick);
  sel.form.addEventListener('reset', function(){ setTimeout(pick); });
  var w = 0; new ResizeObserver(function(){ if(stage.clientWidth !== w){ w = stage.clientWidth; draw(); } }).observe(stage);
  if(document.fonts) document.fonts.ready.then(draw);
  draw();
})();
