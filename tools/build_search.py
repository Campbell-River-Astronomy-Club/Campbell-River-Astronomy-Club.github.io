#!/usr/bin/env python3
"""Builds assets/data/search.json, the index behind the site search.
Run from the site folder after adding or editing pages: python3 tools/build_search.py  (needs beautifulsoup4)"""
import json,re,subprocess,sys,os
from urllib.parse import quote
from bs4 import BeautifulSoup
sys.path.insert(0,os.path.dirname(__file__)); from guides_data import G
clean=lambda s:re.sub(r'\s+',' ',s).strip()
files=[f for f in subprocess.check_output(['git','ls-files','--cached','--others','--exclude-standard','*.html'],text=True).split() if os.path.exists(f) and not f.endswith('email.html') and f not in('404.html','sitemap.html') and not f.startswith('objects/')]
NAMES={'index.html':'Home','sponsor.html':'Sponsor the club','plan.html':'Plan my night','conditions.html':'Sky conditions','events.html':'Events','join.html':'Join and borrow a telescope','gallery.html':'Photo gallery','publications.html':'Magazine and newsletter','about.html':'About the club','sky-map.html':'Sky map','sky-this-week.html':'This week’s sky','account/index.html':'Member account','ingress/index.html':'Project Ingress','ingress/planner.html':'Transit planner','ingress/lab.html':'Photometry lab','ingress/roles.html':'Research team roles','publications/ingress-issue-1.html':'Ingress magazine, Issue 1','publications/newsletter-4.html':'Newsletter','privacy.html':'Privacy policy','cookies.html':'Cookies and storage','terms.html':'Terms of use','accessibility.html':'Accessibility'}
W={'plan.html':1.5,'join.html':1.5,'events.html':1.4,'conditions.html':1.3,'sky-map.html':1.2,'privacy.html':.45,'cookies.html':.4,'terms.html':.3,'publications/newsletter-4.html':.6,'publications/ingress-issue-1.html':.8,'ingress/planner.html':.7,'ingress/lab.html':.7,'index.html':.75,'accessibility.html':.8}
IMGS={'plan.html':'cal-north-america','join.html':'meade-day','events.html':'tyee-presenter','conditions.html':'star-trails','gallery.html':'cal-pleiades','sky-map.html':'nightscape','ingress/index.html':'dumbbell','about.html':'public-night','sky-this-week.html':'moon-half'}
# Extra words people use for things, by page and heading id ('' is the page itself).
EXTRA={('sponsor.html',''):'sponsorship sponsors advertise advertising ads business donate donation support money logo',('plan.html',''):'tonight what to see look at go out observing list schedule planner red light mode outside',('join.html',''):'membership sign up signup become member register cost price fee how much free',('join.html','membership'):'sign up signup register form cost price fee how much free join become member age kids',
('join.html','telescopes'):'rent rental loan lend library scope hire celestron try before buy',('join.html','borrow-h'):'request loan form rent telescope how',('join.html','loan-request'):'request loan form rent telescope',('account/index.html',''):'login log in sign in signin password email alerts profile settings unsubscribe notifications',
('conditions.html',''):'weather forecast cloud clouds clear rain tonight temperature wind',('conditions.html','space-h'):'northern lights aurora borealis kp solar storm sunspots',('conditions.html','iss'):'international space station satellite pass nasa',('conditions.html','fc-h'):'cloud cover clouds clear sky',('conditions.html','score'):'should i go out is it clear worth it rating',
('events.html',''):'meeting meetings star party public viewing calendar when next date',('events.html','sky'):'meteor shower eclipse full moon new moon calendar perseids geminids equinox solstice',('events.html','expect-h'):'what to bring wear beginner first time kids family',('gallery.html','competition'):'contest photo prize winner winter astrophotography enter',('gallery.html','submit'):'send upload share my photo picture image',
('about.html','contact'):'contact email message phone reach question help president who runs',('about.html','partners'):'sponsors supporters rasc comox telescopes canada',('index.html','facebook'):'group social media fb community instagram',('publications.html',''):'read pdf magazine newsletter ingress',('ingress/index.html',''):'exoplanet transit research science hd 189733 planet star',('ingress/roles.html',''):'volunteer apply research team observer analyst',
('privacy.html',''):'personal information data',('accessibility.html',''):'screen reader wheelchair large text contrast dark mode dyslexia font',('sky-map.html',''):'star chart planetarium constellations find objects',('sky-this-week.html',''):'best night planets moon this week what is up'}
D=[]; USED=set()
def add(t,u,k,x='',e='',i='',w=1): D.append(dict(t=t,u=u,k=k,x=x,**({'e':e} if e else {}),**({'i':i} if i else {}),**({'w':w} if w!=1 else {})))
for f in files:
    s=BeautifulSoup(open(f).read(),'html.parser'); m=s.find('main') or s.body; url=re.sub(r'(^|/)index\.html$',r'\1',f) or './'; name=NAMES.get(f,f); w=W.get(f,1)
    for t in m.select('script,style,noscript,svg,nav,dialog,form,template,[hidden],.masonry,.filters,#lightbox,.hero-credit'): t.decompose()
    desc=(s.find('meta',attrs={'name':'description'}) or {}).get('content',''); add(name,url,'Page',clean(desc),EXTRA.get((f,''),''),IMGS.get(f,''),w*1.25)
    if f=='plan.html': continue
    H=m.find_all(['h2','h3']); used=set()
    for h in H:
        t=clean(h.get_text(' ')); 
        if not t or t in('Calculating','Summary') or (t=='Contact' and w<.5) or t.startswith(('Nothing selected','No frames')): continue
        own=h.get('id'); par=h.find_parent(['section','div','article'],id=True); anc=(par.get('id') if par else '') 
        sec=anc if anc and (own is None or own.endswith(('-h','Title')) or own.startswith('h')) and anc not in used else own or ''
        if anc and own and own.endswith('-h') and not par: sec=own
        txt=[]; box=h.find_parent('a') or None
        for n in h.find_all_next(['p','li','dd','td','h1','h2','h3','figcaption']):
            if n.name in('h1','h2','h3'): break
            txt.append(clean(n.get_text(' ')))
            if sum(map(len,txt))>700: break
        x=clean(' '.join(txt))[:700]; link=url if url!='./' else 'index.html'
        if (not x and f.startswith('ingress/')) or re.search(r'(Done|Clouded out|Transit detected|in advance)$',t): continue
        if box and box.get('href'):
            continue  # a card that only points somewhere else
        if sec and sec not in used: u=link+'#'+sec; used.add(sec)
        else: u=link+'#:~:text='+quote(t,safe='').replace('-','%2D')
        USED.add((f,sec)); add(t,u,name,x,EXTRA.get((f,sec),''),'',w*(1 if h.name=='h2' else .85)*(1.5 if (f,sec)==('about.html','contact') else 1))
# sky guides
for o in [None]+G:
    if o is None: add('Orion Nebula','objects/orion-nebula.html','Sky guide','A star nursery so bright you can see it from Campbell River with just your eyes. Under Orion’s Belt.','m42 ngc 1976 trapezium running man sword m43 great nebula orion belt winter','cal-orion',1.7)
    else: add(o['name'],f"objects/{o['slug']}.html",'Sky guide',o['tag']+' '+' '.join(a+' '+b for a,b in o['facts']),' '.join([o['alias'],o['id'],o['kind'],*o['con']]).lower(),o['hero'],1.7)
add('Sky guides','objects/','Page','25 things to see from Campbell River, with step-by-step directions, honest views through each kind of gear, and club photos.','objects list browse galaxies nebulae clusters planets moon deep sky how to find','heart-soul',1.7)
# photos
import html
g=json.loads(re.search(r'id="gallery-data">(.*?)</script>',open('gallery.html').read(),re.S).group(1))
for x in g: add(x['title'],'gallery.html#photo='+x['id'],'Photo by '+x['by'],x['cap'],'picture image '+x['cat'],x['id'],.62)
# everything on the sky map that has no guide of its own
sky=json.load(open('assets/data/sky.json')); have={k for k in json.loads(re.search(r'window\.CRAC_GUIDES = (\{.*\});',open('assets/js/site.js').read()).group(1))['key']}
T={'oc':'Star cluster','gc':'Globular cluster','bn':'Nebula','en':'Nebula','sfr':'Nebula','snr':'Supernova remnant','pn':'Planetary nebula','dn':'Dark nebula','ds':'Double star','as':'Star pattern'}
M=[[o[0],o[3],o[2],o[1].replace('\xa0',' '),T.get(o[4],'Galaxy')] for o in sky['objs'] if o[0] not in have]+[['STAR'+re.sub(r'[^A-Z0-9]','',a[0].upper()),a[0],'','','Star'] for a in sky['snames']]
M+=[['MARS','Mars','','','Planet'],['VENUS','Venus','','','Planet'],['MERCURY','Mercury','','','Planet'],['URANUS','Uranus','','','Planet'],['NEPTUNE','Neptune','','','Planet']]
json.dump(dict(d=D,m=M),open('assets/data/search.json','w'),ensure_ascii=False,separators=(',',':'))
miss=[k for k in EXTRA if k[1] and k not in USED]
if miss: print('Extra words with no matching section:',miss)
print(len(D),'pages, sections, guides and photos;',len(M),'sky map objects;',os.path.getsize('assets/data/search.json')//1024,'KB')
