#!/usr/bin/env python3
import json, os, re, time, hashlib, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'data'/'news.json'
CFG=json.loads((ROOT/'sources.json').read_text(encoding='utf-8'))
HEADERS={'User-Agent':'RadarMoucos/1.0 (+public RSS feed reader)'}
def clean(s):
    return re.sub(r'\\s+',' ',re.sub(r'<[^>]+>',' ',s or '')).strip()
def fetch(query):
    params=urllib.parse.urlencode({'q':query,'hl':'pt-PT','gl':'PT','ceid':'PT:pt-PT'})
    url='https://news.google.com/rss/search?'+params
    req=urllib.request.Request(url,headers=HEADERS)
    with urllib.request.urlopen(req,timeout=25) as r: raw=r.read()
    root=ET.fromstring(raw); rows=[]
    for node in root.findall('.//item'):
        title=clean(node.findtext('title'))
        link=clean(node.findtext('link'))
        desc=clean(node.findtext('description'))
        pub=clean(node.findtext('pubDate'))
        source=node.find('source')
        source_name=clean(source.text if source is not None else 'Google News')
        try:
            from email.utils import parsedate_to_datetime
            date=parsedate_to_datetime(pub).astimezone(timezone.utc).isoformat()
        except Exception: date=''
        if not title or not link: continue
        key=hashlib.sha256((title+'|'+link).encode()).hexdigest()[:16]
        low=(title+' '+desc).lower()
        cat='Evento' if any(w in low for w in ['festa','romaria','festival','concerto','caminhada','torneio','evento']) else ('Património' if any(w in low for w in ['património','história','tradição','igreja','capela']) else 'Notícia')
        rows.append({'id':key,'title':title,'summary':desc[:420],'url':link,'date':date,'source':source_name,'category':cat,'location':'Mouçós / Vila Real'})
    return rows
def main():
    old=[]
    if OUT.exists():
        try: old=json.loads(OUT.read_text(encoding='utf-8')).get('items',[])
        except Exception: pass
    by_id={x.get('id'):x for x in old if x.get('id')}
    for q in CFG['queries']:
        try:
            for item in fetch(q): by_id[item['id']]=item
            time.sleep(1)
        except Exception as e: print('Falha na pesquisa',q,':',e)
    items=list(by_id.values())
    items.sort(key=lambda x:x.get('date',''),reverse=True)
    items=items[:500]
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({'updated_at':datetime.now(timezone.utc).isoformat(),'items':items},ensure_ascii=False,indent=2),encoding='utf-8')
    print('Publicações guardadas:',len(items))
if __name__=='__main__': main()
