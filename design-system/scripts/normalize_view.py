import json,collections,sys
d=json.load(open('normalize.json',encoding='utf-8'))
cat=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 15
F=[f for f in d['found'] if f['cat']==cat]
print(cat,len(F),'types',collections.Counter(f['type'] for f in F))
print('COMPONENTS USED',collections.Counter((f['component'] or '').split(' › ')[0] for f in F if f['component']).most_common(n))
print('NAMES',collections.Counter(f['name'] for f in F).most_common(n))
def key(f): return (f['radius'], tuple(f['fill'][:2]), tuple(f['stroke'][:1]), f['sw'], tuple(sorted(f['fonts'])[:3]))
c=collections.Counter(key(f) for f in F)
print('STYLE SIGNATURES',len(c))
for k,v in c.most_common(n):
    ex=next(f for f in F if key(f)==k); print(' ',v,k,'| ex:',ex['name'][:35],ex['w'],'x',ex['h'],ex['id'],'|',ex['texts'][:3])
print('SECTIONS',collections.Counter(f['section'] for f in F).most_common(12))
