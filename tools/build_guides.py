#!/usr/bin/env python3
"""Builds the sky guide pages (objects/*.html), their simulated views and the list page.
Run from the site folder: python3 tools/build_guides.py  (needs numpy and opencv-python-headless)
Add an object in tools/guides_data.py. Then run tools/build_search.py so search can find it."""
import json,math,os,re,sys,html
import numpy as np,cv2
sys.path.insert(0,os.path.dirname(__file__))
from guides_data import G,S
V='3.1'; BASE='https://campbell-river-astronomy-club.github.io/'
sky=json.load(open('assets/data/sky.json')); gd=json.load(open('assets/data/guide.json'))
gal={x['id']:x for x in json.loads(re.search(r'id="gallery-data">(.*?)</script>',open('gallery.html').read(),re.S).group(1))}
e=html.escape; N=640
pt=lambda p:list(S[p]) if isinstance(p,str) else list(p)
# ---------------------------------------------------------------- simulated views
def field(ra,de,fov,lim,r,bg=(16,14,12)):
    A=np.zeros((N,N,3),np.float32)+np.array(bg,np.float32)
    for s in sky['stars']:
        d=((s[0]-ra+540)%360-180); y=s[1]-de; x=-d*math.cos(math.radians(s[1]))
        if abs(x)>fov*.6 or abs(y)>fov*.6 or s[2]>lim: continue
        px,py=(x/fov+.5)*N,(.5-y/fov)*N; R=max(.9,(6.4-s[2])*r); L=np.zeros((N,N),np.float32)
        cv2.circle(L,(int(px*16),int(py*16)),int(R*16),1.,-1,cv2.LINE_AA,4); L=cv2.GaussianBlur(L,(0,0),.8)+.3*cv2.GaussianBlur(L,(0,0),R*1.7)
        A+=L[...,None]*np.array([255,240,228] if s[3]<.5 else [190,215,255],np.float32)*min(1,.4+(6-s[2])*.15)
    return A
def photo(sim,fov,stars,gain,boost=1.7,blur=2.2):
    n,w,cx,cy,_=sim; im=cv2.imread(f'assets/img/photos/{n}.jpg'); H,W=im.shape[:2]; k=N/fov/(W/w); M=np.float32([[k,0,N/2-cx*W*k],[0,k,N/2-cy*H*k]])
    if k<1: im=cv2.GaussianBlur(im,(0,0),.42/k)
    B=cv2.warpAffine(im,M,(N,N),flags=1 if k<1 else 2).astype(np.float32); g=B.max(2)
    cover=cv2.warpAffine(np.ones((H,W),np.float32),M,(N,N)); yy,xx=np.mgrid[:N,:N].astype(np.float32); u=(xx-N/2)/k+cx*W; v=(yy-N/2)/k+cy*H; rr=np.hypot((u-W/2)/(W/2),(v-H/2)/(H/2)); m=np.clip((1.02-rr)/.4,0,1)*(cover>.99) if fov>3 else np.clip((cv2.GaussianBlur(cover,(0,0),14)-.5)*2,0,1)*(cover>.99)
    big=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); big=cv2.GaussianBlur(big,(0,0),blur)
    st=np.clip(g-big-stars,0,255)*boost*m; base=np.percentile(big[cover>.99],35) if (cover>.99).any() else 0
    neb=np.clip(big-base-6,0,255)*m; pk=np.percentile(neb,99.7)+1; neb=255*(neb/pk)**.9 if gain else neb*0
    return st[...,None]*np.array([1,.97,.95],np.float32)+np.clip(neb,0,255)[...,None]*gain*np.array([.98,1.03,.97],np.float32)
def save(name,A,circ=True):
    A=np.clip(A,0,255)
    if circ:
        yy,xx=np.mgrid[:N,:N]; d=np.hypot(xx-N/2,yy-N/2)/(N/2); A=A*np.clip((.985-d)/.02,0,1)[...,None]
    cv2.imwrite(f'assets/img/guide/{name}.jpg',A.astype(np.uint8),[1,84])
def disc(n,box,size,bg=8,dots=()):
    A=np.zeros((N,N,3),np.float32)+bg; im=cv2.imread(f'assets/img/photos/{n}.jpg').astype(np.float32); x,y,w=box; H,W=im.shape[:2]
    c=im[int((y-w*W/H/2)*H):int((y+w*W/H/2)*H),int((x-w/2)*W):int((x+w/2)*W)]; c=cv2.resize(c,(size,size),interpolation=3); o=(N-size)//2; A[o:o+size,o:o+size]=np.maximum(A[o:o+size,o:o+size],c)
    for dx,r in dots:
        L=np.zeros((N,N),np.float32); cv2.circle(L,(int((N/2+dx)*16),int((N/2+dx*.12)*16)),int(r*16),1.,-1,cv2.LINE_AA,4); A+=(cv2.GaussianBlur(L,(0,0),.8)*255)[...,None]
    return A
def point(size,col,bg=(18,15,12)):
    A=np.zeros((N,N,3),np.float32)+np.array(bg,np.float32); rng=np.random.RandomState(7)
    for _ in range(46): cv2.circle(A,(rng.randint(N),rng.randint(N)),0 if rng.rand()<.7 else 1,(150,140,135),-1,cv2.LINE_AA)
    L=np.zeros((N,N),np.float32); cv2.circle(L,(N//2,N//2),size,1.,-1,cv2.LINE_AA); A+=(cv2.GaussianBlur(L,(0,0),1)+.4*cv2.GaussianBlur(L,(0,0),size*2.4))[...,None]*np.array(col,np.float32); return A
def sims(o):
    s=o['slug']; k=o['sim']
    if k=='moon': save(s+'-eyes',disc('moon-gibbous-nov',(.53,.505,.98),92,10),0); save(s+'-bino',disc('moon-gibbous-nov',(.53,.505,.98),190)); save(s+'-scope',disc('moon-gibbous-nov',(.53,.505,.98),600)); return
    if k=='jupiter': save(s+'-eyes',point(5,(215,240,255)),0); save(s+'-bino',disc('cal-jupiter',(.498,.5,.27),12,9,[(-62,1.3),(-34,1.4),(27,1.3),(88,1.4)])); save(s+'-scope',disc('cal-jupiter',(.498,.5,.27),74,6,[(-250,2),(-132,2.2),(112,2),(270,2.1)])); return
    if k=='saturn': save(s+'-eyes',point(4,(150,215,250)),0); save(s+'-bino',point(3,(150,215,250),(9,9,9))); save(s+'-scope',disc('saturn',(.5,.5,.9),120,6)); return
    ra,de=o['pos']; g=k[4]
    A=field(ra,de,26,5.4,.85,(22,19,15)); cv2.circle(A,(N//2*16,N//2*16),24*16,(200,190,80),2,cv2.LINE_AA,4)
    if o['see'][0] and o['kind']!='Star cluster' or s in('double-cluster','great-hercules-cluster'): L=np.zeros((N,N),np.float32); cv2.ellipse(L,(N//2,N//2),(9,4) if s=='andromeda-galaxy' else (4,4),-40,0,360,1.,-1,cv2.LINE_AA); A+=cv2.GaussianBlur(L,(0,0),3)[...,None]*120
    save(s+'-eyes',A,0)
    k=list(k)
    cl=o['kind'] in('Star cluster','Globular cluster'); thin=s in('veil-nebula','crescent-nebula','elephants-trunk-nebula','north-america-nebula','lobster-claw-nebula')
    save(s+'-bino',field(ra,de,6.5,6.6,1.5)+photo(k,6.5,14 if cl else 60 if thin else 34,g*(.5 if o['kind']=='Galaxy' else .7) if o['see'][1] else 0,3.4 if cl else 1.3))
    save(s+'-scope',np.zeros((N,N,3),np.float32)+10+photo(k,.8 if s=='ring-nebula' else 1.25 if o['kind']!='Star cluster' else 1.7,70 if thin else 120 if s=='ring-nebula' else 20,g*(.62 if o['kind']=='Galaxy' else .7) if o['see'][2] else 0,1.7,1.1 if s=='ring-nebula' else 3.4 if o['kind']=='Galaxy' else 2.2))
if '--no-images' not in sys.argv:
    for o in G: sims(o)
    r=cv2.imread('assets/img/photos/ring.jpg')[843-90:843+90,641-90:641+90]; cv2.imwrite('assets/img/guide/ring-nebula-close.jpg',cv2.resize(r,(720,720),interpolation=2),[1,86])
# ---------------------------------------------------------------- pages
ORION=dict(slug='orion-nebula',id='M42',key='NGC1976',name='Orion Nebula',the='the Orion Nebula',kind='Nebula',con=['Orion'],pos=(83.82,-5.39),hero='cal-orion',hp='62% 38%',
 tag='A star nursery so bright you can see it from Campbell River with just your eyes.',alias='m42 ngc 1976 trapezium running man sword m43 great nebula',
 steps=[('Find Orion’s Belt','Look for three bright stars in a short, straight row. They’re close together and about equally bright.',dict(band=['alnitak','mintaka'],lab='The Belt')),('Move down to the Sword','Just below the Belt is a fainter, shorter line of stars. That’s Orion’s Sword.',dict(arrow=['alnilam',(83.82,-4.6)],lab='The Sword')),('Look at the middle star','It looks fuzzy because it isn’t a star. That’s the Orion Nebula! Point your binoculars or telescope right at it.',None)],
 facts=[('1,350','light-years away. The light you see tonight left around the year 680.'),('24','light-years across, wide enough to hold thousands of solar systems side by side.'),('4','young stars at its heart, called the Trapezium, light up most of the cloud.')],
 photos=[('cal-orion','Orion and the Running Man','Cal Dawson'),('orion','First one processed by hand','Linden Schulz'),('orion-newt','Through a 5-inch reflector','Linden Schulz'),('eyepiece-orion','At the eyepiece','Linden Schulz')],
 labels=[['The Trapezium',.572,.487,'left:auto;right:20px;top:-15px'],['De Mairan’s Nebula (M43)',.622,.527,'left:-6px;top:20px'],['Running Man Nebula',.819,.522,''],['Iota Orionis',.357,.5,'left:-50px;top:20px']])
IMG='assets/img/'
def views(o):
    if o is ORION: return [dict(l='Just your eyes',i=IMG+'guide/eyes.jpg',q=1,t='A small, fuzzy “star” in the middle of Orion’s Sword. Wait 15 minutes for your eyes to adjust and it gets easier.',n='Simulated from real star positions and Cal Dawson’s photo.'),
        dict(l='Binoculars',i=IMG+'guide/bino.jpg',t='A soft grey glow around a few stars. The whole Sword fits in one view.',n='Simulated, 6.5-degree view.'),
        dict(l='Club telescope',i=IMG+'guide/scope.jpg',t='Grey-green wings of gas around a tight group of four stars. This is what a 4-inch club scope can show under a dark sky.',n='Simulated, 1.6-degree view.'),
        dict(l='13-inch Dobsonian',i=IMG+'photos/eyepiece-orion.jpg',s='object-position:50% 56%;transform:scale(1.18)',t='The dark notch and the curved wings stand out clearly. Bright enough that some people start to see colour.',n='A real photo through the eyepiece by Linden Schulz. The camera picks up more colour than your eye.'),
        dict(l='Camera',i=IMG+'photos/cal-orion.jpg',q=1,s='object-position:62% 50%',t='The full colour. Red is glowing hydrogen, and blue is starlight bouncing off dust.',n='Photo by Cal Dawson.')],2
    a,b,c,d=o['see']; s=IMG+'guide/'+o['slug']; by=o['photos'][0][2]; sun='solar' in o; out=[]; nv=o.get('novis')
    se='Simulated.' if sun else 'Simulated from real star positions. The circle marks the spot.'; sb='Simulated.' if sun else f'Simulated from real stars and {by}’s photo.'
    if not a and not b and not c: out.append(dict(l='Eyes, binoculars or telescope',i=s+'-bino.jpg',t=nv,n=sb))
    else:
        if not a and not b: out.append(dict(l='Eyes or binoculars',i=s+'-eyes.jpg',q=1,t=nv,n=se))
        else: out+= [dict(l='Just your eyes',i=s+'-eyes.jpg',q=1,t=a or nv,n=se), dict(l='Binoculars',i=s+'-bino.jpg',t=b,n=sb)]
        out.append(dict(l='Club telescope',i=s+'-scope.jpg',t=c,n=sb+' What you see depends on the telescope and how dark your sky is.'))
    out.append(dict(l='Camera',i=IMG+(o.get('close') or 'photos/'+o['hero']+'.jpg'),q=1,s='object-position:'+o['hp'],t=d,n=f'Photo by {by}.'))
    return out,(1 if b and o['kind']=='Star cluster' else 2 if c and len(out)==4 else 0 if len(out)==2 else 1)
def marks(m):
    if not m: return None
    for k in('path','arrow','band','ring'):
        if k in m:
            P=[pt(p) for p in m[k]] if k!='ring' else [pt(m['ring'])]+([pt(m['ring2'])] if 'ring2' in m else [])
            return dict(k=k,pts=[[round(a,2),round(b,2)] for a,b in P],lab=[m.get('lab','')]+([m['lab2']] if 'lab2' in m else []))
tgt={t['id']:t for t in gd['targets']}
KITS={'Moon':['eyes','binoculars','scope','smart'],'Jupiter':['eyes','binoculars','scope','smart'],'Saturn':['eyes','scope','smart']}
extra=[dict(id='SH2157',type='Nebula',kit=['smart']),dict(id='NGC 2264',type='Star cluster',kit=['binoculars','scope','smart'])]
ALL=[ORION]+G
for x in extra:
    if x['id'] not in tgt:
        o=next(o for o in G if o['id']==x['id']); t=dict(id=x['id'],name=o['name'],ra=round(o['pos'][0]/15,3),dec=o['pos'][1],type=x['type'],kit=x['kit'],blurb=o['tag'],photo=o['hero'],by=o['photos'][0][2]); gd['targets'].append(t); tgt[t['id']]=t
kit=lambda o:KITS.get(o['id']) or tgt[o['id']]['kit']
gd['pages']={o['id']:o['slug'] for o in ALL}; gd['the']={o['id']:o['the'] for o in ALL}
json.dump(gd,open('assets/data/guide.json','w'),ensure_ascii=False,separators=(',',':'))
def shell(title,desc,path,main,ogimg,extra_dep):
    t=open('plan.html').read(); i=t.index('<nav class="sky-tabs"'); j=t.index('</main>'); k=t.rfind('</main>'); end=t.index('<footer class="c-footer"')
    head,foot=t[:i],t[end:]
    head=re.sub(r'<title>.*?</title>',f'<title>{e(title)} | Campbell River Astronomy Club</title>',head); head=re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*',lambda m:m.group(1)+e(desc),head); head=re.sub(r'(property="og:title" content=")[^"]*',lambda m:m.group(1)+e(title)+' | Campbell River Astronomy Club',head)
    head=head.replace('github.io/plan.html','github.io/'+path).replace('assets/img/og-image.jpg',ogimg)
    head=head.replace('<a href="conditions.html" class="c-section">','<a href="conditions.html">').replace('<a href="objects/">Sky Guides</a>','<a href="objects/" class="c-section">Sky Guides</a>')
    fix=lambda x:re.sub(r'(href|src)="(?!https?:|#|mailto:|data:|/|\.\./)',r'\1="../',x)
    open(path,'w').write(fix(head)+main+fix(foot))
WORD={2:'Two',3:'Three',4:'Four',5:'Five'}
def card(o,cls='gc'):
    return f'<a class="{cls}" href="{o["slug"]}.html"><span class="gi"><img src="../{IMG}thumbs/{o["hero"]}.jpg" alt="" loading="lazy" style="object-position:{o["hp"]}"></span><b>{e(o["name"])}</b><span class="gt">{o["kind"]}</span><span class="gw"></span></a>'
for n,o in enumerate(ALL):
    vs,d=views(o); ph=[]
    for p in o['photos']:
        f=f'assets/img/photos/{p[0]}.jpg'; h,w=cv2.imread(f).shape[:2]; ph.append([p[0],p[1],p[2],round(w/h,4),1 if o.get('labels') and not ph else 0])
    J=dict(slug=o['slug'],id=o['id'],name=o['name'],the=o['the'],con=o['con'],see=vs,**{'def':d},inset=(vs[d]['i'] if (o['see'][2] or 'solar' in o) and o['slug'] not in ('elephants-trunk-nebula','crescent-nebula','rosette-nebula','north-america-nebula') else IMG+'thumbs/'+o['hero']+'.jpg') if o is not ORION else IMG+'guide/scope.jpg',steps=[dict(h=a,t=b,m=marks(c)) for a,b,c in o['steps']],photos=ph,labels=o.get('labels',[]))
    if 'solar' in o: J['solar']=o['solar']
    else: J['ra'],J['dec']=o['pos']
    alt=e(gal.get(o['hero'],{}).get('cap') or o['tag']); same=[x for x in ALL if x is not o]; rel=sorted(same,key=lambda x:(x['kind']!=o['kind'],(ALL.index(x)-n)%len(ALL)))[:2]; rel+=[x for x in same if x not in rel and kit(x)[0] in('eyes','binoculars')][n%5:n%5+2]
    year='' if o['id']=='Moon' else '<section class="lt"><div class="wrap"><h2 id="yh">When to look</h2><p class="lead">Hours each evening, before 1 AM, that it’s well up in a dark sky. Tap a month.</p><div class="year" id="yr" role="group" aria-label="Months"></div><p class="yr" id="yt" aria-live="polite"></p></div></section>\n\n'
    main=f'''<main id="main" class="v3 b-guide" data-v="guide" data-root="../">
<div class="hero"><img id="hi" fetchpriority="high" src="../{IMG}photos/{o['hero']}.jpg" alt="{alt}" style="object-position:{o['hp']}"><a class="bk" href="./">All sky guides</a><span class="cr">Photo by {ph[0][2]}</span>
<div class="wrap"><div><h1>{e(o['name'])}</h1><p class="big">{e(o['tag'])}</p><div class="acts"><a class="btn" href="../plan.html?add={o['slug']}">Add to my night</a><button class="btn q" id="ex">Explore the photo</button></div></div>
<div class="up"><b id="uh"></b><p id="up"></p><svg id="ug" role="img" aria-label="Its height through the night"></svg></div></div></div>

<section class="lt"><div class="wrap"><h2>What you’ll really see</h2><p class="lead">Photos collect light for much longer than your eye can. Here’s the honest view through each kind of gear.</p>
<div class="see"><div class="view" id="view"></div><div><div class="vert" id="vb" role="group" aria-label="Choose your gear"></div><div class="cap" id="vc" aria-live="polite"></div></div></div><noscript><ul>{''.join(f"<li><b>{e(v['l'])}:</b> {e(v['t'])}</li>" for v in vs)}</ul></noscript></div></section>

<section class="find"><div class="wrap"><h2>Find it tonight</h2><p class="lead">{WORD[len(o['steps'])+1]} quick steps. Tap Next after each one.</p>
<div class="guide"><div class="sky"><canvas id="hz" role="img" aria-label="The sky toward {e(o['the'])}"></canvas><div class="read"><b id="rt"></b></div></div>
<div class="gp"><div aria-live="polite"><p class="sn" id="gn"></p><h3 id="gh"></h3><p id="gt"></p></div><div class="gb"><button class="btn o" id="g0">Back</button><button class="btn k" id="g1">Next</button></div></div>
<div class="tl"><label for="tm">Change the time</label><button class="ic" id="pl" aria-label="Play the night"></button><input type="range" id="tm" min="0" max="1000"><span id="te"></span></div></div></div></section>

{year}<section class="lt"{' style="padding:0 0 clamp(64px,9vw,128px)"' if year else ' style="padding-inline:0"'}><div class="wrap hd"><h2>Shot by our members</h2><div class="ar"{' hidden' if len(ph)<2 else ''}><button class="ic" id="ra" aria-label="Previous photos">‹</button><button class="ic" id="rb" aria-label="Next photos">›</button></div></div><div class="reel" id="reel" tabindex="0" aria-label="Member photos"></div></section>

<section class="tealb"><div class="wrap facts">{''.join(f'<div><b>{e(a)}</b><p>{e(b)}</p></div>' for a,b in o['facts'])}</div></section>

<section class="lt"><div class="wrap"><div class="hd"><h2>Look at these next</h2><a class="btn k" href="./">See all {len(ALL)}</a></div><div class="gl four">{''.join(card(x,'gd') for x in rel[:4])}</div></div></section>
<script type="application/json" id="obj">{json.dumps(J,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')}</script>
<dialog id="vw" aria-label="Photo viewer"><div class="st"><div class="in"></div></div><div class="bar t"><button class="btn q" id="lb" aria-pressed="true">Hide labels</button><button class="ic" id="vx" aria-label="Close">✕</button></div><div class="bar b"><span class="who note"></span><button class="ic" id="z0" aria-label="Zoom out">−</button><button class="ic" id="z1" aria-label="Zoom in">+</button></div></dialog>
</main>
'''
    shell(o['name'],f"How to find {o['the']} from Campbell River, BC: what you’ll really see by eye, in binoculars or a telescope, when to look, and photos by club members.",f'objects/{o["slug"]}.html',main,'assets/img/photos/'+o['hero']+'.jpg',0)
L=[dict(id=o['id'],kit=kit(o),**({'solar':o['solar']} if 'solar' in o else dict(ra=o['pos'][0],dec=o['pos'][1]))) for o in ALL]
tabs='<nav class="sky-tabs" aria-label="Sky pages"><div class="c-wrap"><a href="../conditions.html">Sky conditions</a><a href="../plan.html">Plan my night</a><a href="./" aria-current="page">Sky guides</a><a href="../sky-map.html">Sky map</a><a href="../sky-this-week.html">This week’s sky</a></div></nav>\n'
shell('Sky guides',f'{len(ALL)} things to see in the night sky from Campbell River, BC, with step-by-step directions, honest views through each kind of gear, and club members’ photos.','objects/index.html',tabs+f'''<main id="main" class="v3 b-list" data-v="list" data-root="../"><section class="lt gls"><div class="wrap"><h1>Sky guides</h1><p class="lead">{len(ALL)} great things to see from Campbell River. Pick one to learn how to find it and what you’ll really see.</p>
<div class="seg" id="gk" role="group" aria-label="Your gear"></div><p class="gct" id="gc" aria-live="polite"></p><div class="gl" id="gl">{''.join(card(o) for o in ALL)}</div></div></section>
<script type="application/json" id="list">{json.dumps(L,separators=(',',':'))}</script></main>
''','assets/img/og-image.jpg',0)
# ---------------------------------------------------------------- lookups used by the gallery, sky map and This week's sky
more={'NGC884':'double-cluster','IC1848':'heart-and-soul-nebulae','NGC6960':'veil-nebula','NGC3623':'leo-triplet','NGC3628':'leo-triplet','NGC5195':'whirlpool-galaxy','IC434':'horsehead-nebula'}
M=dict(key={**{o['key']:o['slug'] for o in ALL},**more},id=gd['pages'],photo={p[0]:o['slug'] for o in ALL for p in o['photos']})
s=open('assets/js/site.js').read(); line='window.CRAC_GUIDES = '+json.dumps(M,ensure_ascii=False,separators=(',',':'))+'; // made by tools/build_guides.py\n'
s=re.sub(r'window\.CRAC_GUIDES = .*\n',lambda m:line,s) if 'window.CRAC_GUIDES = ' in s else s.replace('/* ---------------- time helpers',line+'\n/* ---------------- time helpers',1)
open('assets/js/site.js','w').write(s)
x=open('sitemap.xml').read(); x=re.sub(r'  <url><loc>[^<]*/objects/[^<]*</loc></url>\n','',x); x=x.replace('</urlset>',''.join(f'  <url><loc>{BASE}objects/{p}</loc></url>\n' for p in ['']+[o['slug']+'.html' for o in ALL])+'</urlset>'); open('sitemap.xml','w').write(x)
print(len(ALL),'guides')
