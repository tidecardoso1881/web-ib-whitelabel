# Campos de formulário: textos 18/300 (estilo Input text) e "Selecione" -> analisa o contêiner do campo.
import json, collections, unicodedata
def norm(s): return unicodedata.normalize('NFKD', s or '').encode('ascii','ignore').decode().lower()
def hexc(c, op=1):
    a=op*c.get('a',1); h='#%02X%02X%02X'%(round(c['r']*255),round(c['g']*255),round(c['b']*255)); return h if a>=.995 else h+'@%d'%round(a*100)
def sol(n,k): return [hexc(f['color'],f.get('opacity',1)) for f in n.get(k,[]) if f.get('visible',True) and f['type']=='SOLID']
def icons(n,o):
    if n['type']=='INSTANCE': o.append(n['name'])
    for c in n.get('children',[]): icons(c,o)
    return o
res=[]
def walk(n, parents, section):
    if n['type']=='SECTION': section=n['name']
    if section and 'old' in norm(section).split(): return
    if n['type']=='TEXT':
        s=n.get('style',{}); ch=norm(n.get('characters',''))
        kind=None
        if s.get('fontWeight')==300 and s.get('fontSize') in (16,18): kind='input'
        if ch.strip().startswith('selecione'): kind='select'
        if kind:
            # sobe até o primeiro contêiner com borda/fundo/raio
            box=None
            for p in reversed(parents[-4:]):
                if sol(p,'strokes') or sol(p,'fills') or p.get('cornerRadius'):
                    box=p; break
            box=box or parents[-1]
            bb=box.get('absoluteBoundingBox') or {}
            ib=box.get('individualStrokeWeights')
            res.append({'kind':kind,'section':section,'id':box['id'],'name':box['name'],'h':round(bb.get('height',0)),'w':round(bb.get('width',0)),
              'radius':box.get('cornerRadius',0),'fill':sol(box,'fills'),'stroke':sol(box,'strokes'),
              'border':'baixo' if ib and ib.get('bottom') and not ib.get('top') else ('total' if sol(box,'strokes') else 'nenhuma'),
              'icons':sorted(set(icons(box,[])))[:3],'text':n.get('characters','')[:30]})
    for c in n.get('children',[]): walk(c, parents+[n], section)
p=json.load(open('page_16933-66973.json',encoding='utf-8'))
walk(p,[],None)
json.dump(res,open('fields.json','w',encoding='utf-8'),ensure_ascii=False)
for k in ('input','select'):
    R=[r for r in res if r['kind']==k]; print(k,len(R))
    c=collections.Counter((r['h'],r['radius'],tuple(r['fill']),tuple(r['stroke']),r['border']) for r in R)
    for sig,v in c.most_common(10): ex=next(r for r in R if (r['h'],r['radius'],tuple(r['fill']),tuple(r['stroke']),r['border'])==sig); print('  ',v,sig,ex['name'][:30],ex['id'],ex['icons'],ex['text'])
