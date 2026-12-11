import json,sys,collections
d=json.load(open(sys.argv[1],encoding='utf-8'))
print('name',d.get('name'),'lastModified',d.get('lastModified'),'role',d.get('role'),'editorType',d.get('editorType'))
print('components',len(d.get('components',{})),'componentSets',len(d.get('componentSets',{})),'styles',len(d.get('styles',{})))
st=collections.Counter(v['styleType'] for v in d.get('styles',{}).values()); print('styleTypes',dict(st))
for p in d['document']['children']:
    kids=p.get('children',[])
    print('PAGE',p['id'],p['name'],'top-level',len(kids))
    for k in kids[:40]:
        print('   ',k['type'],k['id'],k['name'][:60])
    if len(kids)>40: print('    ...')
# split per page to smaller files
for p in d['document']['children']:
    json.dump(p,open('page_'+p['id'].replace(':','-')+'.json','w',encoding='utf-8'))
json.dump({k:d[k] for k in ('components','componentSets','styles','name','lastModified','version')},open('meta.json','w',encoding='utf-8'))
