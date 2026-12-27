#!/usr/bin/env python3
"""Check real compiled, anonymous loopback HTTP HTML. Never sends a POST or contacts production."""
import argparse
import email.message
import html.parser
import re
import sys
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

BASE = "https://leihnest.de"
LIMIT = 2 * 1024 * 1024
ROUTES = {
    "/": ("Gemeinsames Inventar und Ausleihen organisieren", "/en"),
    "/en": ("Shared inventory and loan management", "/"),
    "/funktionen": ("Inventar, Reservierungen und Rückgaben", "/en/features"),
    "/preise": ("Preise für Gruppen: Free und Plus", "/en/pricing"),
    "/en/features": ("Inventory, reservations and returns", "/funktionen"),
    "/en/pricing": ("Group pricing: Free and Plus", "/preise"),
    "/kontakt": ("Kontakt und Hilfe", None),
    "/impressum": ("Impressum", None),
    "/datenschutz": ("Datenschutzerklärung", None),
    "/widerruf": ("Vertrag widerrufen", "/en/withdraw"),
    "/kuendigung": ("Verträge hier kündigen", "/en/cancel"),
    "/en/withdraw": ("Withdraw from contract", "/widerruf"),
    "/en/cancel": ("Cancel contracts here", "/kuendigung"),
}

class Refuse(Exception):
    pass

def need(condition, reason):
    if not condition:
        raise Refuse(reason)

class Metadata(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.titles = []
        self.title = None
        self.title_head = False
        self.links = []
        self.meta = []
        self.in_head = False
        self.svg_depth = 0
        self.inert = []

    def handle_starttag(self, tag, attrs):
        if self.inert:
            if self.inert[-1] == 'template' and tag in ('template','noscript','textarea'):
                self.inert.append(tag)
            return
        if tag in ('template','noscript','textarea'):
            self.inert.append(tag); return
        if tag == 'svg': self.svg_depth += 1
        if self.svg_depth: return
        if tag == 'head': self.in_head = True
        if tag in ('title', 'link', 'meta'):
            record = dict(attrs)
            need(len(record) == len(attrs), 'duplicate metadata attribute')
            if tag == 'title':
                need(self.title is None, 'nested title'); self.title = []; self.title_head = self.in_head
            elif tag == 'link': self.links.append((record, self.in_head))
            else: self.meta.append((record, self.in_head))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag == 'svg' and not self.inert: self.handle_endtag(tag)

    def handle_data(self, data):
        if self.title is not None and not self.inert and not self.svg_depth: self.title.append(data)

    def handle_endtag(self, tag):
        if self.inert:
            if tag == self.inert[-1]: self.inert.pop()
            return
        if tag == 'svg' and self.svg_depth: self.svg_depth -= 1; return
        if self.svg_depth: return
        if tag == 'head': self.in_head = False
        if tag == 'title' and self.title is not None:
            self.titles.append((''.join(self.title),self.title_head)); self.title = None

    def content(self, key, attr='name', head=False):
        matches = [(r.get('content'), h) for r, h in self.meta if r.get(attr) == key]
        need(len(matches) == 1 and isinstance(matches[0][0], str) and (not head or matches[0][1]), 'missing/duplicate/misplaced meta: '+key)
        return matches[0][0]


def root_equivalent(value):
    return BASE+"/" if value==BASE else value

def validate(path, raw, head_required=True):
    title, alternate = ROUTES[path]; m = Metadata(); m.feed(raw); m.close()
    expected_title=title+' | LeihNest'
    if not (len(m.titles)==1 and m.titles[0][0]==expected_title and (not head_required or m.titles[0][1])):
        # Bounded public metadata only, never raw page HTML, env or user data.
        observed=', '.join(f'head={head}, value={ascii(value[:160])}' for value,head in m.titles[:3])
        raise Refuse(f'title count={len(m.titles)}, expected={ascii(expected_title)}, observed=[{observed}]')
    canonical = [(r.get('href'), h) for r, h in m.links if 'canonical' in (r.get('rel') or '').lower().split()]
    need(len(canonical) == 1 and root_equivalent(canonical[0][0]) == BASE+path and (not head_required or canonical[0][1]), 'wrong/duplicate canonical')
    alternates = [(r.get('hreflang'), r.get('href'), h) for r, h in m.links if 'alternate' in (r.get('rel') or '').lower().split() and 'hreflang' in r]
    expected = {} if alternate is None else {'de-DE': BASE+(alternate if path.startswith('/en') else path), 'en': BASE+(path if path.startswith('/en') else alternate)}
    need(len(alternates)==len(expected) and {lang:root_equivalent(href) for lang,href,_ in alternates}==expected and (not head_required or all(h for _,_,h in alternates)), 'wrong/duplicate/fake hreflang')
    desc = m.content('description', head=head_required)
    need(60 <= len(desc) <= 170, 'description length')
    need(m.content('og:title','property',head_required)==title+' | LeihNest', 'open graph title')
    need(m.content('og:description','property',head_required)==desc, 'open graph description')
    need(root_equivalent(m.content('og:url','property',head_required))==BASE+path, 'open graph URL')
    need(m.content('og:locale','property',head_required)==('en_GB' if path.startswith('/en') else 'de_DE'), 'open graph locale')
    need(not any('noindex' in (r.get('content') or '').lower() for r,_ in m.meta if (r.get('name') or '').lower() in ('robots','googlebot')), 'public route noindex')
    return title, desc

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def check_origin(origin):
    u=urllib.parse.urlsplit(origin)
    need(u.scheme=='http' and u.hostname=='127.0.0.1' and type(u.port) is int and 1024 <= u.port <= 65535 and u.netloc==f'127.0.0.1:{u.port}' and not (u.path or u.query or u.fragment or u.username or u.password),'loopback-only origin required')
    return origin

OPENER=urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())

def get(origin,path,useragent):
    need(path in ROUTES or path in ('/sitemap.xml','/robots.txt','/login','/register','/bildnachweise'),'unexpected path')
    req=urllib.request.Request(origin+path,headers={'User-Agent':useragent,'Accept-Language':'en' if path.startswith('/en') else 'de','Accept-Encoding':'identity'}, method='GET')
    with OPENER.open(req,timeout=5) as response:
        need(response.status==200 and response.geturl()==origin+path,'non-200 or redirect')
        data=response.read(LIMIT+1)
        need(len(data)<=LIMIT,'HTML body exceeds bound')
        return data.decode('utf-8'), response.headers

def has_noindex_header(headers):
    return any('noindex' in value.lower() for value in (headers.get_all('X-Robots-Tag',[]) or []))

def check(origin):
    check_origin(origin)
    # HTML-limited crawler must see metadata in <head>; Googlebot may receive
    # Next.js streamed metadata. Inspect actual decoded markup, not flight JSON.
    agents=[('Twitterbot/1.0',True),('Googlebot',False)]
    # Startup only: bounded readiness before strict assertions; do not retry an incorrect page.
    deadline=time.monotonic()+20
    while True:
        try: get(origin,'/','Twitterbot/1.0'); break
        except (urllib.error.URLError,TimeoutError,ConnectionError):
            if time.monotonic()>=deadline: raise Refuse('runner not ready')
            time.sleep(0.25)
    for agent,head in agents:
        titles=set(); descriptions=set()
        for path in ROUTES:
            try:
                raw,headers=get(origin,path,agent)
                need('text/html' in headers.get('Content-Type','').lower(),'wrong content type')
                need(not has_noindex_header(headers),'public route noindex header')
                title,desc=validate(path,raw,head)
                need(title not in titles and desc not in descriptions,'duplicate title/description across routes')
                titles.add(title); descriptions.add(desc)
            except Refuse as e: raise Refuse(f'{agent} {path}: {e}') from None
        print(f'{agent}: canonical/title/description/OpenGraph/hreflang 13/13 PASS')
    raw,_=get(origin,'/sitemap.xml','Twitterbot/1.0'); root=ET.fromstring(raw)
    urls=[x.text for x in root.findall('.//{*}loc')]
    need(len(urls)==13 and {root_equivalent(x) for x in urls}=={BASE+p for p in ROUTES},'sitemap exact URL set mismatch')
    robots,_=get(origin,'/robots.txt','Twitterbot/1.0')
    need('Sitemap: '+BASE+'/sitemap.xml' in robots,'robots sitemap missing')
    for path in ('/login','/register','/bildnachweise'):
        raw,headers=get(origin,path,'Twitterbot/1.0'); m=Metadata();m.feed(raw);m.close()
        need(has_noindex_header(headers) or any('noindex' in (r.get('content') or '').lower() for r,_ in m.meta if (r.get('name') or '').lower()=='robots'),path+' noindex missing')
    print('sitemap 13/13, robots sitemap and private/noindex utility pages 3/3 PASS')


def fixture(path):
    title,alt=ROUTES[path]; desc='This is an entirely fictional fixture description for the offline parser verification.'
    lang='' if alt is None else '<link rel="alternate" hreflang="de-DE" href="'+BASE+(alt if path.startswith('/en') else path)+'"><link rel="alternate" hreflang="en" href="'+BASE+(path if path.startswith('/en') else alt)+'">'
    return f'<html><head><title>{title} | LeihNest</title><link rel="canonical" href="{BASE+path}">{lang}<meta name="description" content="{desc}"><meta property="og:title" content="{title} | LeihNest"><meta property="og:description" content="{desc}"><meta property="og:url" content="{BASE+path}"><meta property="og:locale" content="{"en_GB" if path.startswith("/en") else "de_DE"}"></head><body></body></html>'

class OfflineParser(unittest.TestCase):
    def reject(self,path,transform):
        with self.assertRaises(Refuse):validate(path,transform(fixture(path)))
    def test_exact_routes(self):
        for path in ROUTES:validate(path,fixture(path))
    def test_legal_fake_alternate(self):self.reject('/kontakt',lambda s:s.replace('</head>','<link rel="alternate" hreflang="en" href="https://leihnest.de/en"></head>'))
    def test_duplicate_canonical(self):self.reject('/kontakt',lambda s:s.replace('</head>','<link rel="canonical" href="https://leihnest.de/kontakt"></head>'))
    def test_wrong_canonical(self):self.reject('/kontakt',lambda s:s.replace('rel="canonical" href="https://leihnest.de/kontakt"','rel="canonical" href="https://leihnest.de/"'))
    def test_wrong_reciprocal_translation(self):self.reject('/en/cancel',lambda s:s.replace('hreflang="de-DE" href="https://leihnest.de/kuendigung"','hreflang="de-DE" href="https://leihnest.de/"'))
    def test_noindex(self):self.reject('/kontakt',lambda s:s.replace('</head>','<meta name="robots" content="noindex"></head>'))
    def test_flight_json_not_metadata(self):self.reject('/kontakt',lambda s:re.sub(r'<link rel="canonical"[^>]+>',r'<script>"<link rel=canonical href=https://leihnest.de/kontakt>"</script>',s))
    def test_body_canonical_limited_bot(self):self.reject('/kontakt',lambda s:re.sub(r'<link rel="canonical"[^>]+>','',s).replace('<body>','<body><link rel="canonical" href="https://leihnest.de/kontakt">'))
    def test_root_equivalent(self):validate("/",fixture("/").replace(f'href="{BASE}/"', f'href="{BASE}"'))
    def test_svg_title_not_document_title(self):validate("/kontakt",fixture("/kontakt").replace("<body>","<body><svg><title>Icon</title></svg>"))
    def test_body_title_limited_bot(self):self.reject('/kontakt',lambda s:re.sub(r'<title>.*?</title>','',s).replace('<body>','<body><title>Kontakt und Hilfe | LeihNest</title>'))
    def test_inert_elements_not_metadata(self):
        for tag in ('template','noscript','textarea'):
            raw=fixture('/kontakt');inert=re.search(r'<head>(.*?)</head>',raw).group(1)
            with self.subTest(tag=tag),self.assertRaises(Refuse):validate('/kontakt',f'<html><head></head><body><{tag}>{inert}</{tag}></body></html>',False)
    def test_inert_duplicate_ignored(self):
        raw=fixture('/kontakt');inert=re.search(r'<head>(.*?)</head>',raw).group(1)
        validate('/kontakt',raw.replace('<body>',f'<body><template><template>{inert}</template><noscript>{inert}</noscript><textarea>{inert}</textarea></template>'),False)
    def test_repeated_robots_headers(self):
        headers=email.message.Message();headers['X-Robots-Tag']='index, follow';headers['X-Robots-Tag']='googlebot: noindex'
        self.assertTrue(has_noindex_header(headers))
    def test_googlebot_streamed_active_metadata(self):
        raw=fixture('/kontakt');active=re.search(r'<head>(.*?)</head>',raw).group(1)
        validate('/kontakt',f'<html><head></head><body>{active}</body></html>',False)
    def test_title_diagnostic_bounded(self):
        raw=fixture('/kontakt').replace('Kontakt und Hilfe | LeihNest','x'*5000,1)
        with self.assertRaises(Refuse) as e:validate('/kontakt',raw)
        self.assertIn('title count=1',str(e.exception));self.assertIn('head=True',str(e.exception));self.assertLess(len(str(e.exception)),350)
    def test_external_refused(self):
        for origin in ('https://leihnest.de','http://localhost:3000','http://127.0.0.1:31873@evil.invalid','http://127.0.0.1:31873/path'):
            with self.assertRaises(Refuse):check_origin(origin)
        self.assertEqual(check_origin('http://127.0.0.1:31873'),'http://127.0.0.1:31873')

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--self-test',action='store_true');p.add_argument('--origin',default='http://127.0.0.1:31873');args=p.parse_args()
    if args.self_test:unittest.main(argv=[sys.argv[0]],verbosity=2)
    else:
        try:check(args.origin)
        except (Refuse,ValueError,UnicodeError,urllib.error.URLError,TimeoutError,ET.ParseError) as e:
            print('SEO_HTTP_REFUSED: '+(str(e) if isinstance(e,Refuse) else type(e).__name__),file=sys.stderr);sys.exit(1)
