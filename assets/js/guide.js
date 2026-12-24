/* Plan my night, the sky guides and the list of guides (v3.1). Sky positions are worked out in the
   browser with Astronomy Engine; nothing about the visitor is saved or sent. */
(function(){
'use strict';
if(!window.Astronomy||!document.querySelector('main.v3'))return;

const MAIN=document.querySelector('main.v3'),view=MAIN.dataset.v,R=MAIN.dataset.root;
const img=n=>/^v-/.test(n)?R+'assets/img/guide/'+n.slice(2)+'.jpg':R+'assets/img/'+(n.slice(0,2)==='t-'?'thumbs/'+n.slice(2):'photos/'+n)+'.jpg';
const A=Astronomy,$=i=>document.getElementById(i),LAT=50.02,LON=-125.25,obs=new A.Observer(LAT,LON,20),D=Math.PI/180;
// B.C. stays on UTC-7 all year since 2026. A fixed offset is right even on phones with old time zone data.
const TZ='Etc/GMT+7',f=(t,o)=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,...o}).format(t);
const tm=t=>new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'}).format(t),r5=t=>new Date(Math.round(t/3e5)*3e5);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.contains('a11y-motion');
/* ---------- sky maths ---------- */
const lst=t=>A.SiderealTime(new Date(t))*15+LON;
const aa=(ra,de,L)=>{const H=(L-ra)*D,d=de*D,p=LAT*D,s=Math.sin(d)*Math.sin(p)+Math.cos(d)*Math.cos(p)*Math.cos(H),al=Math.asin(s);let az=Math.atan2(-Math.cos(d)*Math.sin(H),Math.sin(d)*Math.cos(p)-Math.cos(d)*Math.sin(p)*Math.cos(H))/D;return{alt:al/D,az:(az+360)%360}};
const body=(b,t)=>{const e=A.Equator(b,new Date(t),obs,true,true);return{ra:e.ra*15,dec:e.dec}};
const sunAlt=t=>{const s=body('Sun',t);return aa(s.ra,s.dec,lst(t)).alt};
const now=new Date(),first=sunAlt(+now)<-.8?A.SearchRiseSet('Sun',obs,-1,new Date(now-18*36e5),1).date:A.SearchRiseSet('Sun',obs,-1,now,1).date;
let sunset,sunrise,dusk,dawn,span,good;
// The object this page is about, if any. T is the thing a night is worked out for.
const OBJ=(e=>e?JSON.parse(e.textContent):null)(document.getElementById('obj'));let T=OBJ;
const posOf=(o,t)=>{const c=o.solar?body(o.solar,t):o;return{...aa(c.ra,c.dec,lst(t)),ra:c.ra,dec:c.dec}},tp=t=>posOf(T,t);
const dir=az=>['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(az/45)%8];
const high=a=>a>72?'almost straight up':a>50?'high up':a>=5?(n=>n<2?'about 1 fist above the horizon':`about ${n} fists above the horizon`)(Math.round(a/10)):'just above the horizon';
const cap=s=>s[0].toUpperCase()+s.slice(1);
const seg=(el,items,val,on)=>{const pill=document.createElement('i');el.append(pill);items.forEach(([v,l])=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.dataset.v=v;b.onclick=()=>{set(v);on(v)};el.append(b)});
 const set=v=>{val=v;[...el.querySelectorAll('button')].forEach(b=>{const o=b.dataset.v===v;b.setAttribute('aria-pressed',o);if(o&&b.offsetWidth){pill.style.width=b.offsetWidth+'px';pill.style.transform=`translate(${b.offsetLeft}px,${b.offsetTop-4}px)`}})};set(val);new ResizeObserver(()=>set(val)).observe(el);return set};
const fit=c=>{const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=w*d;c.height=h*d}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return[g,w,h]};
const col=b=>b<0?'#cfe0ff':b<.4?'#f2f6ff':b<1?'#fff3dc':'#ffd3a1';
// The night that starts k evenings from now, and when T is up in it.
function setNight(k){sunset=k?A.SearchRiseSet('Sun',obs,-1,new Date(+first+k*864e5-3*36e5),1).date:first;sunrise=A.SearchRiseSet('Sun',obs,1,sunset,1).date;const s=t=>A.SearchAltitude('Sun',obs,t[0],t[1],1,-12);const a=s([-1,sunset]),b=a&&s([1,a.date]);dusk=a&&a.date<sunrise?a.date:sunset;dawn=b&&b.date<sunrise?b.date:sunrise;span=[];good=[];if(!T)return;const lo=T.solar?9:12,hi=T.solar?14:21;for(let t=+dusk;t<=+dawn;t+=3e5){const a=tp(t).alt;if(a>lo)span.push(t);if(a>hi)good.push(t)}}
setNight(0);
let DATA=null,pin=false;

const load=()=>fetch(R+'assets/data/guide.json?v=3.5').then(r=>r.json()).then(async d=>{DATA=d;try{await document.fonts.ready}catch(e){}});
const onW=f=>{let w=innerWidth;new ResizeObserver(()=>{if(innerWidth!==w){w=innerWidth;f()}}).observe(document.body)};

const upText=()=>{if(!span.length)return null;return span[0]-dusk<4e5&&dawn-span.at(-1)<4e5?'all night':`${tm(r5(span[0]))} to ${tm(r5(span.at(-1)))}`};
const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
// Hours in a dark sky between this noon and 1 AM, and the best moment.
const hoursOn=(o,noon)=>{let n=0,best=-9,bt=0;for(let t=noon;t<noon+468e5;t+=12e5){if(sunAlt(t)>-12)continue;const a=posOf(o,t).alt;if(a>15){n++;if(a>best){best=a;bt=t}}}return{h:n/3,bt}};
const backIn=o=>{const y=+f(now,{year:'numeric'}),m=+f(now,{month:'numeric'})-1;for(let k=0;k<14;k++)if(hoursOn(o,Date.UTC(y,m+k,k?15:+f(now,{day:'numeric'})+5,19)).h>=1)return MN[(m+k)%12];return null};

if(view==='guide'){
const O=OBJ,Cap=cap(O.the);
{const peak=span.length?span.reduce((a,b)=>tp(a).alt>tp(b).alt?a:b):0,pa=peak?tp(peak):null,hs=`Highest at ${tm(r5(peak||now))}, ${pa&&pa.alt>72?'almost straight up':'in the '+dir(pa?pa.az:180)}.`;
 if(span.length){$('uh').textContent='Up tonight';$('up').textContent=upText()==='all night'?`All night long. ${hs}`:`From ${upText()}. ${hs}`}else{const m=backIn(O);$('uh').textContent='Not up tonight';$('up').textContent=m?(m===MN[+f(now,{month:'numeric'})-1]?'It’s back later this month.':`It’s back in the night sky in ${m}.`):''}
 if(O.solar==='Moon')$('up').textContent+=` It’s ${Math.round(A.Illumination('Moon',dusk).phase_fraction*100)}% lit.`;
 const s=$('ug'),X=t=>(t-dusk)/(dawn-dusk)*300,Y=a=>70-Math.max(0,a)*.68;let p='';for(let t=+dusk;t<=+dawn;t+=6e5)p+=(p?'L':'M')+X(t).toFixed(1)+' '+Y(tp(t).alt).toFixed(1);
 s.setAttribute('viewBox','0 0 300 92');s.innerHTML=`<defs><linearGradient id="gg" x2="0" y2="1"><stop stop-color="#5fdeeb" stop-opacity=".5"/><stop offset="1" stop-color="#5fdeeb" stop-opacity="0"/></linearGradient></defs><path d="${p}L300 70L0 70Z" fill="url(#gg)"/><path d="${p}" fill="none" stroke="#5fdeeb" stroke-width="3" stroke-linejoin="round"/>${peak?`<circle cx="${X(peak)}" cy="${Y(tp(peak).alt)}" r="6" fill="#fff"/>`:''}<path d="M0 70H300" stroke="#ffffff40"/><text x="0" y="89">${tm(r5(dusk))}</text><text x="300" y="89" text-anchor="end">${tm(r5(dawn))}</text>`}
if(!calm)addEventListener('scroll',()=>{if(scrollY<innerHeight)$('hi').style.transform=`translateY(${-scrollY*.1}px)`},{passive:true});

/* ---------- guide: what you'll see ---------- */
const VW=O.see;
$('view').innerHTML=VW.map(v=>`<img src="${R+v.i}" alt="" loading="lazy" style="${v.s||''}">`).join('');
const see=k=>{[...$('view').children].forEach((e,i)=>e.classList.toggle('on',i===k));$('view').children[k].alt=O.name+': '+VW[k].l;$('view').classList.toggle('sq',!!VW[k].q);[...$('vb').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k));$('vc').innerHTML=`<p>${VW[k].t}</p><p class="note">${VW[k].n}</p>`};
VW.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v.l;b.onclick=()=>{see(i);const p=$('vb');p.scrollTo({left:b.offsetLeft-p.offsetLeft-(p.clientWidth-b.offsetWidth)/2,behavior:'smooth'})};$('vb').append(b)});see(O.def);

/* ---------- guide: horizon view ---------- */
const ST=O.steps,LAST=ST.length;let gs=0,ga=0,ge=1,zr=0; // gs: step shown, ga: step it is moving from, ge: progress 0 to 1
const xy=(ra,de)=>[Math.cos(de*D)*Math.cos(ra*D),Math.cos(de*D)*Math.sin(ra*D),Math.sin(de*D)];
const angs=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))/D;
const wideSc=w=>(w>700?w/98:w/50)*180/Math.PI*.5;
// Where to look and how much sky to show at each step.
const frame=(k,o,w,h)=>{if(!k){const v=(o.alt+20)*D,sc=Math.min(wideSc(w),h*.94/(4*Math.tan(Math.max(.3,v)/4)));return{az:o.alt>-14?o.az:Math.max(95,Math.min(265,o.az)),alt:o.alt>40?(o.alt+20)/2-7:Math.min(27,Math.max(14,o.alt*.8)),sc}}
 const m=ST[k-1].m,P=[[o.ra,o.dec],...(m?m.pts:[])].map(p=>xy(...p));let c=[0,1,2].map(i=>P.reduce((s,p)=>s+p[i],0));const n=Math.hypot(...c);c=c.map(x=>x/n);if(k===LAST)c=P[0];const r=!m?7:Math.max(9,...P.map(p=>angs(p,c)*1.22+3)),q=aa(Math.atan2(c[1],c[0])/D,Math.asin(c[2])/D,lst(ht));return{az:q.az,alt:Math.max(6,q.alt),sc:.42*Math.min(w,h)/(2*Math.tan(r*D/2))}};let ht=span.length?span[Math.floor(span.length*.32)]:+dusk,playing=false,az0=null;const rnd=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
const T0=+dusk,T1=+dawn;
function horizon(){if(!DATA)return;const[g,w,h]=fit($('hz'));if(!w)return;const L=lst(ht),o=tp(ht);
 const wide=w>700,fa=frame(ga,o,w,h),fb=frame(gs,o,w,h),e=ge,sc=Math.exp(Math.log(fa.sc)*(1-e)+Math.log(fb.sc)*e),da=((fb.az-fa.az+540)%360)-180;az0=fa.az+da*e;const alt0=fa.alt+(fb.alt-fa.alt)*e,zm=Math.min(1,Math.max(0,Math.log(sc/wideSc(w))/2)),s0=Math.sin(alt0*D),c0=Math.cos(alt0*D);
 const P=(alt,az)=>{const a=alt*D,z=(az-az0)*D,c=s0*Math.sin(a)+c0*Math.cos(a)*Math.cos(z);if(c<-.3)return null;const k=2/(1+c);return[w/2+sc*k*Math.cos(a)*Math.sin(z),h*.52-sc*k*(c0*Math.sin(a)-s0*Math.cos(a)*Math.cos(z))]};
 const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#030712');gr.addColorStop(.7,'#0b1c33');gr.addColorStop(1,'#1b3550');g.fillStyle=gr;g.fillRect(0,0,w,h);
 const E=(ra,de)=>{const p=aa(ra,de,L);return P(p.alt,p.az)};
 g.lineWidth=1.4;for(let i=0;i<DATA.lines.length;i++){const me=O.con.includes(DATA.cons[i][0]);g.strokeStyle=me?'#5fdeebb0':'#8fb0cc30';for(const ln of DATA.lines[i]){g.beginPath();let on=0;for(const q of ln){const p=E(q[0],q[1]);if(!p){on=0;continue}on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);on=1}g.stroke()}}
 for(const s of DATA.stars){const p=E(s[0],s[1]);if(!p||p[0]<-9||p[0]>w+9||p[1]<-9||p[1]>h)continue;const r=Math.max(.6,(5.6-s[2])*(wide?.62:.52))*(1+zm*.7);g.globalAlpha=Math.min(1,.35+(5.2-s[2])*.17);g.fillStyle=col(s[3]);if(s[2]<1.6){g.save();g.globalAlpha*=.22;g.beginPath();g.arc(p[0],p[1],r*3,0,7);g.fill();g.restore()}g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill()}g.globalAlpha=1;
 if(1){const s=g.createLinearGradient(0,0,0,170);s.addColorStop(0,'#030712');s.addColorStop(.55,'#030712c0');s.addColorStop(1,'#03071200');g.fillStyle=s;g.fillRect(0,0,w,170)}
 // trees
 g.fillStyle='#02050a';g.beginPath();g.moveTo(-40,h+9);const st=wide?.55:.42;const a1=Math.floor((az0-78)/st),a2=Math.ceil((az0+78)/st);for(let i=a1;i<=a2;i++){const b=2.1+1.4*Math.sin(i*st*.16)+Math.sin(i*st*.43),t=b+(((i%2)+2)%2?0:rnd(i)*2.4+.5),p=P(t,i*st);if(p)g.lineTo(p[0],p[1])}g.lineTo(w+40,h+9);g.closePath();g.fill();
 // Labels. Every one keeps inside the chart and off the others: bx holds the boxes already taken.
 const bx=[[0,0,124,54]],hit=(x,y,a,b)=>bx.some(q=>x<q[2]&&a>q[0]&&y<q[3]&&b>q[1]),F=(k,n)=>g.font=`${k} ${n}px "IBM Plex Sans",sans-serif`,dirs=[];
 F(600,15);for(const[a,n]of[[0,'North'],[45,'Northeast'],[90,'East'],[135,'Southeast'],[180,'South'],[225,'Southwest'],[270,'West'],[315,'Northwest']]){const p=P(-3.4,a);if(!p)continue;const t=g.measureText(n).width/2,y=Math.min(p[1],h-16);if(p[0]-t<12||p[0]+t>w-12)continue;dirs.push([n,p[0],y]);if(gs!==LAST)bx.push([p[0]-t-6,y-16,p[0]+t+6,y+7])}
 const q=P(o.alt,o.az),upn=o.alt>4;g.lineWidth=3;g.strokeStyle='#fff';g.fillStyle='#fff';F(600,wide?18:17);g.shadowColor='#000';g.shadowBlur=9;
 const lab=(t,x,y,r,left)=>{if(!t)return;const tw=g.measureText(t).width,cx=Math.max(14,Math.min(w-14-tw,x-tw/2)),R=[x+r+12,y+6],Lf=[x-r-12-tw,y+6],C=[...(left?[Lf,R]:[R,Lf]),[cx,y+r+28],[cx,y-r-14]],b=C.find(([a,c])=>a>=14&&a+tw<=w-14&&c>24&&c<h-12&&!hit(a-4,c-17,a+tw+4,c+6))||C[2];g.textAlign='left';g.fillText(t,...b);bx.push([b[0]-6,b[1]-19,b[0]+tw+6,b[1]+8])};
 const circ=(p,r,t,left)=>{if(!p)return;g.beginPath();g.arc(p[0],p[1],r,0,7);g.stroke();lab(t,p[0],p[1],r,left)},m=gs?ST[gs-1].m:null;
 if(upn&&!gs){g.setLineDash([6,6]);circ(q,O.solar?20:16,O.name);g.setLineDash([])}
 if(upn&&m){g.globalAlpha=ge;g.strokeStyle='#5fdeeb';const Q=m.pts.map(p=>E(...p));if(Q.every(Boolean)){
  if(m.k==='ring')Q.forEach((p,i)=>circ(p,15,m.lab[i],Q.length>1&&p[0]<Q[1-i][0]));
  if(m.k==='band'){g.lineCap='round';g.globalAlpha=.3*ge;g.lineWidth=34;g.beginPath();g.moveTo(...Q[0]);g.lineTo(...Q.at(-1));g.stroke();g.globalAlpha=ge;g.lineWidth=3;lab(m.lab[0],Math.max(Q[0][0],Q.at(-1)[0]),(Q[0][1]+Q.at(-1)[1])/2,18)}
  if(m.k==='path'){g.lineJoin='round';g.globalAlpha=.35*ge;g.lineWidth=12;g.beginPath();Q.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();g.globalAlpha=ge;g.lineWidth=3;lab(m.lab[0],Math.max(...Q.map(p=>p[0])),Q.reduce((s,p)=>s+p[1],0)/Q.length,8)}
  if(m.k==='arrow'){const[a,b]=Q,n=Math.atan2(b[1]-a[1],b[0]-a[0]),d=Math.hypot(b[0]-a[0],b[1]-a[1]),gp=Math.min(16,d*.2),x1=a[0]+Math.cos(n)*gp,y1=a[1]+Math.sin(n)*gp,x2=b[0]-Math.cos(n)*gp,y2=b[1]-Math.sin(n)*gp;g.setLineDash([8,8]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);g.beginPath();for(const k of[-.5,.5]){g.moveTo(x2,y2);g.lineTo(x2-15*Math.cos(n+k),y2-15*Math.sin(n+k))}g.stroke();lab(m.lab[0],b[0],b[1],14,b[0]<a[0])}}g.globalAlpha=1;g.strokeStyle='#fff'}
 if(upn&&gs===LAST){const r=(wide?56:44)*1.5;g.globalAlpha=ge;g.shadowBlur=0;if(NB.complete&&NB.naturalWidth){const k=r*2.06;g.save();g.beginPath();g.arc(q[0],q[1],r,0,7);g.clip();g.fillStyle='#070b12';g.fill();g.drawImage(NB,q[0]-k/2,q[1]-k/2,k,k);g.restore();g.fillStyle='#fff'}g.shadowBlur=9;g.beginPath();g.arc(q[0],q[1],r,0,7);g.stroke();g.textAlign='center';{const t=g.measureText(O.name).width/2,x=Math.max(14+t,Math.min(w-14-t,q[0]));g.fillText(O.name,x,q[1]+r+30);bx.push([x-t-8,q[1]+r+10,x+t+8,q[1]+r+40])}g.globalAlpha=1}
 g.textAlign='center';F(600,15);g.fillStyle='#d3dce4';for(const[n,x,y]of dirs){const t=g.measureText(n).width/2;if(gs!==LAST||!hit(x-t,y-14,x+t,y+4))g.fillText(n,x,y)}
 if(upn)bx.push([q[0]-22,q[1]-22,q[0]+22,q[1]+22]);
 F(500,wide?14:13);if(gs!==LAST)for(const c of [...DATA.cons].sort((a,b)=>O.con.includes(b[0])-O.con.includes(a[0]))){if(m&&m.lab&&m.lab.includes(c[0]))continue;const p=aa(c[1],c[2],L);if(p.alt<7)continue;const z=P(p.alt,p.az);if(!z||z[1]<66||z[1]>h-14)continue;const t=g.measureText(c[0]).width/2;if(z[0]-t<12||z[0]+t>w-12||hit(z[0]-t-3,z[1]-13,z[0]+t+3,z[1]+5))continue;bx.push([z[0]-t-4,z[1]-14,z[0]+t+4,z[1]+6]);g.fillStyle=O.con.includes(c[0])?'#9beef6':'#a9bfd2b0';g.fillText(c[0],...z)}
 g.shadowBlur=0;$('rt').textContent=tm(r5(ht));gtext(o);$('tm').setAttribute('aria-valuetext',tm(r5(ht)))}
const NB=new Image;NB.src=R+O.inset;NB.onload=()=>horizon();
let gk='';function gtext(o){const ok=o.alt>4,G=ok?(gs?[ST[gs-1].h,ST[gs-1].t]:[o.alt>72?'Look almost straight up':`Face ${dir(o.az)}`,o.alt>72?`${Cap} is nearly overhead. Lie back in a chair or on a blanket so your neck doesn’t hurt.`:o.alt>9?`${Cap} is ${o.alt>50?`high up, about ${Math.round(o.alt/10)} fists above the horizon`:high(o.alt)}. To measure, hold your fist out at arm’s length and stack fists up from the horizon.`:`${Cap} is just above the horizon, so find a spot with no trees in the way.`]):o.az<180?[`${Cap} isn’t up yet`,'Move the time slider later, or press play and watch it rise.']:[`${Cap} has set`,span.length?'Move the time slider earlier to bring it back.':'It isn’t up in a dark sky tonight. Check below for a better time of year.'];
 const k=G[0]+G[1]+gs+ok;if(k===gk)return;gk=k;$('gn').textContent=ok?`Step ${gs+1} of ${LAST+1}`:'Not visible at this time';$('gh').textContent=G[0];$('gt').textContent=G[1];$('g0').style.visibility=gs&&ok?'visible':'hidden';$('g1').hidden=!ok;$('g1').textContent=gs===LAST?'Start over':'Next'}
const gg=n=>{ga=gs;gs=n;stop();cancelAnimationFrame(zr);if(calm){ge=1;return horizon()}ge=0;const t=performance.now(),k=x=>{const u=Math.min(1,Math.max(0,(x-t)/1100));ge=u<.5?4*u**3:1-(2-2*u)**3/2;horizon();if(u<1)zr=requestAnimationFrame(k)};zr=requestAnimationFrame(k)};
$('g1').onclick=()=>gg((gs+1)%(LAST+1));$('g0').onclick=()=>gg(gs-1);
const setT=t=>{ht=t;$('tm').value=(t-T0)/(T1-T0)*1000;horizon()};$('tm').oninput=e=>{stop();ht=T0+e.target.value/1000*(T1-T0);horizon()};
const PI='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg>',PA='<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.4"/><rect x="14" y="5" width="4" height="14" rx="1.4"/></svg>';
const stop=()=>{playing=false;$('pl').innerHTML=PI;$('pl').setAttribute('aria-label','Play the night')};stop();
$('pl').onclick=()=>{if(playing)return stop();if(gs)gg(0);playing=true;$('pl').innerHTML=PA;$('pl').setAttribute('aria-label','Pause');if(ht>T1-6e5)ht=T0;let l=performance.now();const k=n=>{if(!playing)return stop();setT(Math.min(T1,ht+(n-l)*2400));l=n;ht<T1?requestAnimationFrame(k):stop()};requestAnimationFrame(k)};
$('te').textContent=`${tm(r5(T0))} to ${tm(r5(T1))}`;

/* ---------- guide: year ---------- */
if($('yr')){const y=+f(now,{year:'numeric'}),mo=+f(now,{month:'numeric'})-1,Y=[],m0=O.solar?mo:0,N=[];for(let i=0;i<12;i++){Y.push(hoursOn(O,Date.UTC(y,m0+i,15,19)));N.push(MN[(m0+i)%12])}
 const mx=Math.max(1,...Y.map(v=>v.h)),top=Y.map(v=>v.h>mx*.8);{let bs=0,bl=0;for(let i=0;i<12;i++){let l=0;while(l<12&&top[(i+l)%12]&&(!O.solar||i+l<12))l++;if(l>bl){bl=l;bs=i}}if(bl)$('yh').textContent=bl===12?'Good all year':bl===1?`Best in ${N[bs]}`:`Best from ${N[bs]} to ${N[(bs+bl-1)%12]}`}
 const sel=m=>{[...$('yr').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===m));const v=Y[m];$('yt').innerHTML=v.h<.3?`<b>${N[m]}</b><br>Not up in the dark before 1 AM.`:`<b>${N[m]}</b><br>${v.h<1?'Less than an hour':v.h<1.5?'About 1 hour':'About '+Math.round(v.h)+' hours'} each evening, best around ${tm(new Date(Math.round(v.bt/18e5)*18e5))}.`};
 Y.forEach((v,m)=>{const b=document.createElement('button');b.setAttribute('aria-label',N[m]);b.innerHTML=`<i style="height:${Math.max(2,v.h/mx*88)}%"></i>${N[m].slice(0,innerWidth<640?1:3)}`;b.onclick=()=>sel(m);$('yr').append(b)});sel(mo-m0)}

/* ---------- guide: photos and viewer ---------- */
const PHO=O.photos;
const LAB=O.labels||[];
PHO.forEach(p=>{const b=document.createElement('button');b.setAttribute('aria-label',`Open ${p[1]}, by ${p[2]}`);b.innerHTML=`<img src="${img(p[0])}" alt="" loading="lazy" style="aspect-ratio:${p[3]}"><span><b>${p[1]}</b>${p[2]}</span>`;b.onclick=()=>openP(p);$('reel').append(b)});
const rs=d=>$('reel').scrollBy({left:d*innerWidth*.6,behavior:calm?'auto':'smooth'});$('ra').onclick=()=>rs(-1);$('rb').onclick=()=>rs(1);
const V={z:1,x:0,y:0,p:null};const st=$('vw').querySelector('.st'),inn=$('vw').querySelector('.in');
const paint=()=>{const W=V.w*V.z,H=V.h*V.z,w=innerWidth,h=innerHeight;V.x=W<=w?(w-W)/2:Math.min(0,Math.max(w-W,V.x));V.y=H<=h?(h-H)/2:Math.min(0,Math.max(h-H,V.y));inn.style.width=W+'px';inn.style.transform=`translate(${V.x}px,${V.y}px)`};
const zoom=(k,cx=innerWidth/2,cy=innerHeight/2)=>{const z=Math.min(6,Math.max(1,V.z*k)),r=z/V.z;V.x=cx-(cx-V.x)*r;V.y=cy-(cy-V.y)*r;V.z=z;paint()};
const size=()=>{const a=V.p[3];V.w=Math.min(innerWidth,innerHeight*a);if(innerWidth<innerHeight&&a>1)V.w=Math.min(innerHeight*.62*a,innerWidth*1.9);V.h=V.w/a};
function openP(p){V.p=p;V.z=1;size();V.x=(innerWidth-V.w)*.62;V.y=0;inn.innerHTML=`<img src="${img(p[0])}" alt="${p[1]}" draggable="false">`+(p[4]&&LAB.length?LAB.map(l=>`<div class="tag" style="left:${l[1]*100}%;top:${l[2]*100}%"><span>${l[0]}</span></div>`).join(''):'');
 const t=inn.querySelectorAll('.tag span');if(t.length){t.forEach((x,i)=>{if(LAB[i][3])x.style.cssText=LAB[i][3]})}
 $('lb').hidden=!(p[4]&&LAB.length);$('vw').querySelector('.who').textContent=`${p[1]}, by ${p[2]}`;$('vw').showModal();paint()}
$('ex').onclick=()=>openP(PHO[0]);$('vx').onclick=()=>$('vw').close();$('z1').onclick=()=>zoom(1.5);$('z0').onclick=()=>zoom(1/1.5);$('lb').onclick=()=>{const o=$('vw').classList.toggle('nolab');$('lb').textContent=o?'Show labels':'Hide labels';$('lb').setAttribute('aria-pressed',!o)};
st.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0022),e.clientX,e.clientY)},{passive:false});
{const pt=new Map();st.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);st.setPointerCapture(e.pointerId)});st.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];if(pt.size===1){V.x+=n[0]-o[0];V.y+=n[1]-o[1];paint()}else{const q=[...pt].find(x=>x[0]!==e.pointerId)[1],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);zoom(d(n,q)/Math.max(1,d(o,q)),(n[0]+q[0])/2,(n[1]+q[1])/2)}pt.set(e.pointerId,n)});for(const x of['pointerup','pointercancel'])st.addEventListener(x,e=>pt.delete(e.pointerId));st.addEventListener('dblclick',e=>zoom(V.z>1.5?1/V.z:2.6,e.clientX,e.clientY))}


onW(()=>{horizon();if($('vw').open){size();paint()}});load().then(()=>setT(ht));setT(ht);
}

if(view==='plan'){
let pinO=null,step=1,gear='scope',items=[],skip=new Set(),sel=0,domeT=0,raf=0,N0=0,N1=1,ST=1,wa=0,wb=8,nk=0,FC=null,NQ=[];const at=k=>N0+k*9e5;
// Forecast: Environment Canada models through Open-Meteo, one value an hour (0 clear, 1 overcast).
const cloud=t=>{if(!FC)return null;const k=(t-FC.t0)/36e5,i=Math.floor(k);return i<0||i>=FC.c.length-1||FC.c[i]==null||FC.c[i+1]==null?null:FC.c[i]+(FC.c[i+1]-FC.c[i])*(k-i)};
const rain=(a,b)=>{let m=0;if(FC)for(let t=a;t<=b;t+=36e5)m=Math.max(m,FC.r[Math.round((t-FC.t0)/36e5)]||0);return m};
const word=(c,r)=>c==null?null:r>=.3?'Rain likely':c<.25?'Clear skies':c<.5?'Some cloud':c<.75?'Mostly cloudy':'Cloudy';
const mean=(a,b)=>{let s=0,n=0;for(let i=0;i<9;i++){const c=cloud(a+(b-a)*i/8);if(c!=null){s+=c;n++}}return n?s/n:null};
const soon=()=>Math.ceil((Math.max(+dusk,+now)-N0)/9e5),clampW=()=>{wa=Math.max(0,Math.min(ST-2,wa));wb=Math.max(wa+2,Math.min(ST,wb))};
const nName=(k,s)=>k===0?'Tonight':new Intl.DateTimeFormat('en-CA',{timeZone:TZ,weekday:s?'short':'long'}).format(+first+k*864e5);
const moon=t=>{const b=body('Moon',t),p=aa(b.ra,b.dec,lst(t));return{...b,...p,lit:A.Illumination('Moon',new Date(t)).phase_fraction}};
function bars(){let s='';const n=48;for(let i=0;i<n;i++){const t=N0+(i+.5)/n*(N1-N0),a=sunAlt(t),k=Math.min(1,Math.max(0,(a+18)/18));s+=`<div class="h" style="background:rgb(${8+60*k|0},${20+90*k|0},${44+116*k|0});--c:${((cloud(t)||0)*.72).toFixed(2)}"></div>`}$('nt').innerHTML=s;
 const step=innerWidth<640?4:2;let q='';for(let t=Math.ceil(N0/36e5)*36e5,i=0;t<=N1;t+=36e5*step)q+=`<span>${new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric'}).format(t)}</span>`;$('hr').innerHTML=q;[$('hr')].forEach(e=>{e.style.position='relative';e.style.height='22px';[...e.children].forEach((c,i)=>{const t=Math.ceil(N0/36e5)*36e5+i*36e5*step,x=(t-N0)/(N1-N0);c.style.cssText=`white-space:nowrap;position:absolute;left:${x*100}%;transform:translateX(${x<.04?0:x>.96?-100:-50}%)`})})}
function useNight(k){nk=k;setNight(k);N0=Math.floor(sunset/18e5)*18e5;N1=Math.ceil(sunrise/18e5)*18e5;ST=(N1-N0)/9e5;wa=soon()+(k||+now<+dusk?2:0);wb=wa+8;if(wb>ST){wb=ST;wa=Math.min(wa,ST-2)}if(pin&&good.length)toOrion();clampW();for(const i of['wa','wb']){$(i).min=0;$(i).max=ST;$(i).step=1}skip.clear();bars();[...$('nts').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k));if(step===2)win()}
// How good is each of the next five nights? Judged on its clearest two hours.
function rateNights(){const keep=nk;NQ=[];for(let k=0;k<5;k++){setNight(k);let q=null,r=0;for(let t=Math.max(+dusk,k?0:+now);t+72e5<=+dawn;t+=18e5){const c=mean(t,t+72e5);if(c!=null&&(q==null||c<q)){q=c;r=rain(t,t+72e5)}}NQ.push({q,w:word(q,r),ok:q!=null&&q<.5&&r<.3})}setNight(keep);
 [...$('nts').children].forEach((b,i)=>b.lastChild.textContent=(NQ[i].w||'').replace('Clear skies','Clear').replace('Rain likely','Rain'))}
const SOLAR=[['Moon','The Moon','Moon',['eyes','binoculars','scope','smart']],['Jupiter','Jupiter','Planet',['eyes','binoculars','scope','smart']],['Saturn','Saturn','Planet',['eyes','scope','smart']],['Mars','Mars','Planet',['eyes','scope']],['Venus','Venus','Planet',['eyes','binoculars','scope']]];
const SAY={Moon:{eyes:'Look for the dark plains, called maria. They’re old lava flows.',binoculars:'Binoculars bring out the bigger craters and the bright rays around Tycho.',scope:'Start at low power, then zoom in along the edge of the shadow, where craters stand out most.',smart:'Your scope can frame the whole Moon in one shot.'},Jupiter:{eyes:'Brighter than every star in the sky, with a steady light that doesn’t twinkle.',binoculars:'Hold steady and look for up to four tiny moons in a line.',scope:'Look for two dark cloud bands and up to four moons in a line.',smart:'It will look small, but you can catch its moons in one frame.'},Saturn:{eyes:'A steady, pale gold point.',scope:'You need about 25x to see that it isn’t round. Higher power shows the rings.',smart:'It will look tiny. Go in close and keep the exposure short.'},Mars:{eyes:'A steady orange point. Compare its colour with nearby stars.',scope:'A small orange disc. Use your highest power on a steady night.'},Venus:{eyes:'Brighter than any other planet. You can’t miss it.',binoculars:'So bright it dazzles. Look while the sky is still a little blue.',scope:'It shows a phase, like a tiny Moon.'}};
const pos=posOf;
const sep=(a,b)=>Math.acos(Math.min(1,Math.sin(a.alt*D)*Math.sin(b.alt*D)+Math.cos(a.alt*D)*Math.cos(b.alt*D)*Math.cos((a.az-b.az)*D)))/D;
const pool=()=>[...SOLAR.map(s=>({id:s[0],name:s[1],type:s[2],kit:s[3],solar:s[0],blurb:(SAY[s[0]]||{})[gear]||'',photo:s[0]==='Moon'?(m=>m>.93?'moon-full':m>.62?'moon-gibbous':m>.35?'moon-half':'moon-crescent')(moon(at(wa)).lit):s[0]==='Jupiter'?'cal-jupiter':s[0]==='Saturn'?'saturn':null})),...DATA.targets.map(t=>({...t,ra:t.ra*15}))].filter(o=>o.kit.includes(gear));
const STAR={M42:9.5,M45:8.6,'NGC 869/884':7.8,M31:7.8,Moon:8.4,Jupiter:9.4,Saturn:9.2,M13:7.6,M57:7.2,Albireo:7.4,B33:7.8,'IC 1805':7.6,'NGC 2244':7.4};
function build(){if(!DATA)return;const a=at(wa),b=at(wb),n=Math.min(8,Math.max(2,Math.round((b-a)/14e5))),P=pool(),used=new Set(skip),out=[],mo=moon((a+b)/2),ml=mo.alt>0?mo.lit:0;let prev=null;
 for(let i=0;i<n;i++){const t=a+(b-a)*i/n,m=moon(t);let best=null,bs=-1e9;for(const o of P){if(used.has(o.id))continue;const p=pos(o,t),isPin=pin&&o.id===pinO.id,lim=o.type==='Moon'||o.type==='Planet'?9:o.id==='M42'?(isPin&&i<n-1?21:13):19;if(p.alt<lim)continue;
  let s=(STAR[o.id]||6)+3*Math.min(1,(p.alt-lim)/30);const later=pos(o,t+36e5).alt;if(later<lim&&p.alt>=lim)s+=1.6;else if(later>p.alt+6)s-=1.1;
  const up=m.alt>0?m.lit:0;if(o.type==='Galaxy')s-=(gear==='smart'?2.4:4)*up;if(o.type==='Nebula'&&o.id!=='M42')s-=(gear==='smart'?1:3.4)*up;if(o.type==='Globular cluster')s-=1.5*up;if(o.id!=='Moon'&&m.alt>0&&sep(p,m)<14)s-=3.5*m.lit;if(gear==='smart'&&o.type==='Planet')s-=5;if(gear==='smart'&&o.type==='Nebula')s+=1.4;
  s-=.9*out.filter(x=>x.type===o.type).length;if(prev)s-=sep(p,prev)/75;if(isPin)s+=50;if(s>bs){bs=s;best={...o,t,p}}}
  if(!best)continue;used.add(best.id);out.push(best);prev=best.p}
 items=out;sel=Math.min(sel,Math.max(0,items.length-1));
 win();$('y1').textContent=GN[gear];$('y2').textContent=`${tm(a)} to ${tm(b)}`;
 {const W=skyw(a,b),bad=W==='Cloudy'||W==='Mostly cloudy'||W==='Rain likely',m=ml>.6?`with a bright Moon. We picked ${gear==='smart'?'bright nebulae and clusters':'things that still look great in moonlight'}.`:ml>.15?'with some moonlight. Good for clusters and brighter targets.':'with no Moon in the way. A great time for faint galaxies and nebulae.';
 $('ph3').textContent=nk?`Your plan for ${nName(nk)} night`:'Your plan for tonight';$('vd').textContent=bad?`${W}, so you may not see much. Here’s what to look for if it clears.`:W?`${W}, ${m}`:cap(m);
 $('bn').replaceChildren();const nx=NQ.findIndex((x,k)=>k!==nk&&x.ok);if(bad&&nx>=0){const d=document.createElement('div'),t=document.createElement('span'),k=document.createElement('button');d.className='msg';t.textContent=`${nName(nx)} looks clearer.`;k.type='button';k.textContent=nx?`Plan ${nName(nx)} instead`:'Plan tonight instead';k.onclick=()=>{useNight(nx);clearest();sel=0;domeT=0;build()};d.append(t,k);$('bn').append(d)}}
 $('mg').replaceChildren();if(pin&&!items.some(x=>x.id===pinO.id)){const C=cap(pinO.the),d=document.createElement('div'),fits=pinO.kit.includes(gear);d.className='msg';d.innerHTML='<span></span>';d.firstChild.textContent=!fits?`${C} is too faint for this gear. ${pinO.kit[0]==='smart'?'You’d need a smart telescope or camera.':pinO.kit[0]==='scope'?'You’d need a telescope.':'Try binoculars or a telescope.'}`:good.length?`${C} is too low at that time. It’s well up from ${tm(r5(good[0]))} to ${tm(r5(good.at(-1)))}.`:span.length?`${C} is too low to see well that night.`:`${C} isn’t up that night.`;if(fits&&good.length&&good.at(-1)>+now+9e5){const k=document.createElement('button');k.textContent='Move my time';k.onclick=()=>{toOrion();build()};d.append(k)}$('mg').append(d)}
 $('sl').append($('dw'));$('ls').innerHTML='';items.forEach((o,i)=>{const li=document.createElement('li');li.className='it';li.innerHTML=`<button class="main" type="button"><span class="im"></span><span class="tx"><span class="tm"></span><b></b></span><svg class="cv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="more"><div><ol></ol><div class="slot"></div><div class="ac"><button type="button">Swap for something else</button></div></div></div>`;
  li.querySelector('.tm').textContent=tm(r5(o.t));li.querySelector('b').textContent=`${i+1}. ${o.name}`;how(o).forEach(x=>{const e=document.createElement('li');e.textContent=x.join(' ');li.querySelector('ol').append(e)});
  if(o.photo){const m=new Image;m.src=img('t-'+o.photo);m.alt='';li.querySelector('.im').append(m)}else{const c=document.createElement('canvas');li.querySelector('.im').append(c);requestAnimationFrame(()=>chip(c,o))}
  if(DATA.pages[o.id]){const k=document.createElement('a');k.href='objects/'+DATA.pages[o.id]+'.html';k.textContent='Read the sky guide';li.querySelector('.ac').append(k)}
  li.querySelector('.main').onclick=()=>pick(i);li.querySelector('.ac button').onclick=()=>{if(pin&&o.id===pinO.id){pin=false;$('pn').hidden=true}skip.add(o.id);if(skip.size>14)skip.clear();sel=i;build();$('ls').children[sel]?.querySelector('.main').focus()};$('ls').append(li)});
 if(!items.length)$('ls').innerHTML='<li class="it" style="padding:22px">Nothing good is up for this gear right then. Change your time or gear above.</li>';$('st').disabled=!items.length;pick(sel)}
const how=o=>{const n=Math.max(1,Math.round(o.p.alt/10));if(gear==='smart')return[['Open your telescope’s app.',`Search for ${o.name} and tell it to go there.`],['Check that nothing is in the way.',`It’s in the ${dir(o.p.az)}, ${high(o.p.alt)}.`],[o.blurb,'']];return[[`Face ${dir(o.p.az)}.`,''],o.p.alt>72?['Look almost straight up.','']:['Hold your fist out at arm’s length.',`Count ${n} fist${n>1?'s':''} up from the horizon.`],[o.blurb,'']]};
const GN={eyes:'Just my eyes',binoculars:'Binoculars',scope:'Telescope',smart:'Smart telescope'};
const skyw=(a,b)=>word(mean(a,b),rain(a,b));
function win(){const a=at(wa),b=at(wb),h=(b-a)/36e5;$('wa').value=wa;$('wb').value=wb;$('ww').style.left=wa/ST*100+'%';$('ww').style.width=(wb-wa)/ST*100+'%';$('wn').textContent=`${tm(a)} to ${tm(b)}`;$('wa').setAttribute('aria-valuetext',tm(a));$('wb').setAttribute('aria-valuetext',tm(b));const s=skyw(a,b);const L=`${h===1?'1 hour':(h%1?Math.floor(h)?Math.floor(h)+' h '+h%1*60+' min':h*60+' minutes':h+' hours')}`;$('sm').textContent=s?`${L}. ${s}${s==='Clear skies'?'. Good choice!':s==='Some cloud'?', so expect a few gaps.':'. Try another time or night if you can.'}`:FC===false?`${L}. The forecast isn’t loading right now, but your plan will still work.`:`${L}.`}
const toOrion=()=>{const l=wb-wa;wa=Math.max(0,Math.min(ST-l,Math.ceil((good[0]-N0)/9e5)-(l>>1)));if(!nk)wa=Math.max(wa,soon());wb=wa+l;clampW()};
const goS=(n,quiet)=>{step=n;for(const k of[1,2,3])$('s'+k).hidden=k!==n;[...$('pr').children].forEach((e,i)=>e.classList.toggle('on',i<n));$('pr').setAttribute('aria-label',`Step ${n} of 3`);if(n===2)win();$('pn').hidden=!pin||n===3;if(n===3){sel=0;domeT=0;build()}if(!quiet){scrollTo({top:Math.max(0,MAIN.getBoundingClientRect().top+scrollY-130),behavior:calm?'auto':'smooth'});$('s'+n).querySelector('h2').focus({preventScroll:true})}};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>goS(+b.dataset.go));
{const I={eyes:'<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',binoculars:'<path d="M5 7.5h4v4h6v-4h4l2 8.5a3.6 3.6 0 1 1-7 1v-2h-4v2a3.6 3.6 0 1 1-7-1zM6 4.5h2.4v3H6zM15.600 4.500h2.400v3h-2.400z"/>',scope:'<path d="m3.500 11 13-5.500 2 4.600-13 5.500zM16.500 5.500l2.300-1 2 4.600-2.300 1M11 13.500 7 21M12.500 13l4 8M12 13v8"/>',smart:'<rect x="8" y="3" width="8" height="11" rx="4"/><circle cx="12" cy="7" r="1.800"/><path d="M9.500 14v2.500h5V14M12 16.500V19M12 17l-4.500 4M12 17l4.500 4"/>'},T={eyes:'No gear needed. Bright stars, planets and the Moon.',binoculars:'Any pair works. Great for star clusters.',scope:'Your own, or one borrowed from the club.',smart:'A Seestar or similar that takes photos for you.'};
 for(const k in GN){const b=document.createElement('button');b.type='button';b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg><span><b>${GN[k]}</b>${T[k]}</span>`;b.onclick=()=>{gear=k;skip.clear();mark();setTimeout(()=>goS(2),calm?0:220)};b.dataset.k=k;$('gear').append(b)}}
let gear0=false;const mark=()=>{gear0=true;[...$('gear').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===gear))};
function chip(c,o){const[g,w,h]=fit(c),q=o.solar?pos(o,o.t):o,F=9;for(const s of DATA.stars){let dx=((s[0]-q.ra+540)%360-180)*Math.cos(q.dec*D),dy=s[1]-q.dec;if(Math.abs(dx)>F||Math.abs(dy)>F)continue;g.fillStyle=col(s[3]);g.beginPath();g.arc(w/2-dx/F*w/2,h/2-dy/F*h/2,Math.max(.7,(5.8-s[2])*.55),0,7);g.fill()}g.strokeStyle='#5fdeeb';g.lineWidth=2;g.beginPath();g.arc(w/2,h/2,13,0,7);g.stroke()}
function pick(i){sel=i;[...$('ls').children].forEach((e,k)=>{e.classList.toggle('on',k===i);e.querySelector('.main')?.setAttribute('aria-expanded',k===i)});if(!items[i])return;innerWidth<=860?$('ls').children[i].querySelector('.slot').append($('dw')):$('sl').append($('dw'));const to=items[i].t,from=domeT||to;cancelAnimationFrame(raf);if(calm||from===to){domeT=to;return dome()}const s=performance.now(),k=n=>{const u=Math.min(1,(n-s)/800),e=1-(1-u)**3;domeT=from+(to-from)*e;dome();if(u<1)raf=requestAnimationFrame(k)};raf=requestAnimationFrame(k)}
function dome(){if(step!==3||!DATA)return;const[g,w]=fit($('dm')),c=w/2,R=c-26,L=lst(domeT);if(!w)return;const P=(alt,az)=>{const r=R*(90-alt)/90;return[c-r*Math.sin(az*D),c-r*Math.cos(az*D)]};
 const gr=g.createRadialGradient(c,c,0,c,c,R);gr.addColorStop(0,'#071022');gr.addColorStop(1,'#13304c');g.fillStyle=gr;g.beginPath();g.arc(c,c,R,0,7);g.fill();g.save();g.clip();
 g.strokeStyle='#9cc0dd38';g.lineWidth=1.1;for(const con of DATA.lines)for(const ln of con){g.beginPath();let on=0;for(const q of ln){const p=aa(q[0],q[1],L);if(p.alt<-12){on=0;continue}const z=P(p.alt,p.az);on?g.lineTo(...z):g.moveTo(...z);on=1}g.stroke()}
 for(const s of DATA.stars){if(s[2]>4.5)continue;const p=aa(s[0],s[1],L);if(p.alt<0)continue;const z=P(p.alt,p.az);g.globalAlpha=Math.min(1,.4+(4.5-s[2])*.2);g.fillStyle=col(s[3]);g.beginPath();g.arc(z[0],z[1],Math.max(.5,(4.9-s[2])*w/1050),0,7);g.fill()}g.globalAlpha=1;g.restore();
 g.fillStyle='#c4d0db';g.font='600 16px "IBM Plex Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';for(const[a,n]of[[0,'N'],[90,'E'],[180,'S'],[270,'W']]){g.fillText(n,c-(R+14)*Math.sin(a*D),c-(R+14)*Math.cos(a*D))}
 const pins=items.map((o,i)=>[i,pos(o,domeT)]).filter(x=>x[1].alt>0).sort((a,b)=>(a[0]===sel)-(b[0]===sel));for(const[i,p]of pins){const z=P(p.alt,p.az),on=i===sel,r=on?19:13;g.beginPath();g.arc(z[0],z[1],r,0,7);g.fillStyle=on?'#5fdeeb':'#1f3a55';g.fill();g.lineWidth=2;g.strokeStyle=on?'#fff':'#8fb0cc';g.stroke();g.fillStyle=on?'#04121a':'#fff';g.font=`600 ${on?18:14}px "IBM Plex Sans",sans-serif`;g.fillText(i+1,z[0],z[1]+1)}
 $('dt').textContent=`The whole sky at ${tm(r5(domeT))}. Hold it overhead with N facing north.`}
$('wa').oninput=e=>{wa=Math.min(+e.target.value,wb-2);skip.clear();win()};$('wb').oninput=e=>{wb=Math.max(+e.target.value,wa+2);skip.clear();win()};
const clearest=()=>{let b=9e9,f=soon();const e=Math.floor((dawn-N0)/9e5)-8;for(let k=f;k<=e;k++){let c=mean(at(k),at(k+8));if(c!=null)c+=.035*Math.max(0,(at(k)-dusk)/36e5-2);if(c!=null&&c<b-.02){b=c;f=k}}wa=f;wb=wa+8;clampW()};
$('c1').onclick=()=>{wa=soon();wb=wa+8;clampW();win()};$('c2').onclick=()=>{clearest();win()};
for(let k=0;k<5;k++){const b=document.createElement('button'),n=document.createElement('b'),s=document.createElement('span');b.type='button';n.textContent=nName(k);b.append(n,s);b.onclick=()=>useNight(k);$('nts').append(b)}
useNight(0);goS(1,true);
load().then(()=>{const q=new URLSearchParams(location.search).get('add'),id=q&&Object.keys(DATA.pages).find(k=>DATA.pages[k]===q||(q==='orion'&&k==='M42'));if(id){const s=SOLAR.find(x=>x[0]===id),t=DATA.targets.find(x=>x.id===id);pinO=s?{id,solar:id,kit:s[3],the:DATA.the[id]}:t?{...t,ra:t.ra*15,the:DATA.the[id]}:null;if(pinO){pin=true;T=pinO;$('pn').textContent=`${cap(pinO.the)} will be in your plan.`;$('pn').hidden=step===3;useNight(nk)}}if(step===3)build()});
fetch('https://api.open-meteo.com/v1/forecast?latitude='+LAT+'&longitude='+LON+'&hourly=cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation&timezone=GMT&timeformat=unixtime&past_days=1&forecast_days=7&models=gem_seamless').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{const h=d.hourly;FC={t0:h.time[0]*1000,c:h.cloud_cover_low.map((l,i)=>l==null?null:Math.max(l,h.cloud_cover_mid[i]||0,.6*(h.cloud_cover_high[i]||0))/100),r:h.precipitation};rateNights();bars()}).catch(()=>{FC=false}).then(()=>{if(step===2)win();if(step===3)build()});
/* red screen: one instruction at a time */
let fi=0,fs=0;const field=()=>{const d=$('fd'),o=items[fi],nx=items[fi+1],intro=fi<0,W=intro?null:how(o),
 T=intro?['Get ready','Turn your screen brightness down and step outside. Your eyes need about 15 minutes in the dark to see their best.']:[W[fs][0],W[fs][1]],
 B=intro?'I’m outside':[gear==='smart'?'Done':'I’m facing that way',gear==='smart'?'It’s clear':'Found it',nx?'Next target':'Finish'][fs];
 d.innerHTML=`<div class="fd"><div class="tp"><span></span><button id="fx">Close</button></div><div aria-live="polite"><p class="n"></p><h2></h2><p class="d"></p></div><div><div class="bt"><button id="fp">Back</button><button id="fn"></button></div><button id="fk">Skip this target</button></div></div>`;
 d.querySelector('.tp span').textContent=intro?'':`Target ${fi+1} of ${items.length}`;d.querySelector('.n').textContent=intro?'':`${o.name}, step ${fs+1} of 3`;const h=d.querySelector('h2');h.textContent=T[0];if(T[0].length>42)h.className='sm';d.querySelector('.d').textContent=T[1];$('fn').textContent=B;$('fp').style.visibility=intro?'hidden':'visible';$('fk').style.visibility=intro||!nx?'hidden':'visible';
 $('fx').onclick=()=>d.close();$('fk').onclick=()=>{fi++;fs=0;field()};$('fp').onclick=()=>{fs?fs--:(fi--,fs=fi<0?0:2);field()};$('fn').onclick=()=>{if(intro){fi=0;fs=0}else if(fs<2)fs++;else if(nx){fi++;fs=0}else return d.close();field()};$('fn').focus()};
$('st').onclick=()=>{fi=-1;fs=0;$('fd').showModal();field()};


onW(()=>{if(step===3)pick(sel)});
}

if(view==='list'){
const L=JSON.parse(document.getElementById('list').textContent),cards=[...document.querySelectorAll('.gc')];let kit='all';
const oneAM=Math.floor((+sunset-68400e3)/864e5)*864e5+68400e3+468e5; // 1 AM tonight
L.forEach((o,i)=>{T=o;setNight(0);const u=upText(),c=cards[i],e=c.querySelector('.gw');o.up=span.length;o.i=i;
 const pk=span.length?Math.max(-30,...span.filter((t,k)=>k%6===0&&t<Math.max(+dusk+36e5,oneAM)).map(t=>tp(t).alt)):0;o.s=o.up?100+Math.min(60,pk)+(o.kit.includes('eyes')?22:o.kit.includes('binoculars')?14:o.kit.includes('scope')?8:0):0;
 if(u)e.textContent=u==='all night'?'Up all night':'Up '+u;else{const m=backIn(o);e.textContent=m?(m===MN[+f(now,{month:'numeric'})-1]?'Back later this month':'Back in '+m):'Not up now'}c.classList.toggle('off',!o.up)});
const G=$('gl'),show=()=>{let n=0,u=0;[...L].sort((a,b)=>b.s-a.s||a.i-b.i).forEach(o=>{const c=cards[o.i],on=kit==='all'||o.kit.includes(kit);c.hidden=!on;if(on){n++;if(o.up)u++}G.append(c)});$('gc').textContent=`${u} of ${n} are up tonight. The best ones come first.`};
seg($('gk'),[['all','Everything'],['eyes','Just my eyes'],['binoculars','Binoculars'],['scope','Telescope'],['smart','Smart telescope']],'all',v=>{kit=v;show()});show();
}
})();
