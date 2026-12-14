# Analisa tabelas da v5: um "tbody" no Figma é uma coluna; o pai com 2+ tbody é a tabela.
import json, collections, unicodedata
def norm(s): return unicodedata.normalize('NFKD', s or '').encode('ascii','ignore').decode().lower()
def hexc(c, op=1):
    a=op*c.get('a',1); h='#%02X%02X%02X'%(round(c['r']*255),round(c['g']*255),round(c['b']*255)); return h if a>=.995 else h+'@%d'%round(a*100)
def strokes(n): return [hexc(f['color'],f.get('opacity',1)) for f in n.get('strokes',[]) if f.get('visible',True) and f['type']=='SOLID']
def fills(n): return [hexc(f['color'],f.get('opacity',1)) for f in n.get('fills',[]) if f.get('visible',True) and f['type']=='SOLID']
def texts(n,o):
    if n['type']=='TEXT': s=n.get('style',{}); o.append((n.get('characters','')[:30], f"{s.get('fontSize',0):g}/{s.get('fontWeight')}", (fills(n) or [''])[0]))
    for c in n.get('children',[]): texts(c,o)
    return o
def has(n, pred):
    if pred(n): return True
    return any(has(c,pred) for c in n.get('children',[]))
tables=[]
def walk(n, section, screen, depth):
    if n['type']=='SECTION': section=n['name']
    if depth in (2,3) and n['type']!='SECTION': screen=n['name'] if depth==2 or section else screen
    if section and 'old' in norm(section).split(): return
    kids=n.get('children',[])
    cols=[c for c in kids if norm(c['name'])=='tbody']
    if len(cols)>=2 or (n['type'] in('FRAME','INSTANCE') and sum(1 for c in kids if norm(c['name'])=='tr')>=3):
        if not cols: cols=[n]
        rows=[r for c in cols for r in c.get('children',[]) if norm(r['name'])=='tr']
        hs=collections.Counter(round(r['absoluteBoundingBox']['height']) for r in rows if r.get('absoluteBoundingBox'))
        divs=collections.Counter(s for r in rows for s in strokes(r))
        head=texts(cols[0]['children'][0],[]) if cols[0].get('children') else []
        allt=[t for c in cols for t in texts(c,[])]
        bb=n.get('absoluteBoundingBox') or {}
        tables.append({'id':n['id'],'name':n['name'],'section':section,'screen':screen,'w':round(bb.get('width',0)),'h':round(bb.get('height',0)),
          'cols':len(cols),'rows':len(rows)//max(1,len(cols)),'row_h':dict(hs.most_common(3)),'dividers':dict(divs.most_common(2)),
          'radius':n.get('cornerRadius',0),'fill':fills(n),
          'head':[h[1]+' '+h[2] for h in head[:1]],'head_txt':[h[0] for h in head[:1]],
          'fonts':dict(collections.Counter(t[1] for t in allt).most_common(3)),
          'checkbox':has(n,lambda x:'check' in norm(x['name'])),
          'icons':has(n,lambda x: any(k in norm(x['name']) for k in ('icon','expand','seta','arrow','mais','more','dots'))),
          'cells_pad':dict(collections.Counter(','.join(str(int(x.get(k,0))) for k in ('paddingTop','paddingRight','paddingBottom','paddingLeft')) for r in rows[:30] for x in r.get('children',[])).most_common(2)) if rows else {}})
        return
    for c in kids: walk(c,section,screen,depth+1)
p=json.load(open('page_16933-66973.json',encoding='utf-8'))
walk(p,None,None,0)
json.dump(tables,open('tables.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(tables))
for k in ('row_h','dividers','head','fonts','cells_pad'):
    c=collections.Counter(json.dumps(t[k],ensure_ascii=False) for t in tables); print(k,c.most_common(8))
print('checkbox',sum(t['checkbox'] for t in tables),'icons',sum(t['icons'] for t in tables))
print('cols',collections.Counter(t['cols'] for t in tables).most_common(10))
print('sections',collections.Counter(t['section'] for t in tables).most_common(25))
