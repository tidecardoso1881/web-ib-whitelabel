import json,sys
page,target,maxd=sys.argv[1],sys.argv[2],int(sys.argv[3])
p=json.load(open(page,encoding='utf-8')); m=json.load(open('meta.json',encoding='utf-8')); S=m['styles']
def find(n):
    if n['id']==target: return n
    for c in n.get('children',[]):
        r=find(c)
        if r: return r
n=find(p)
json.dump(n,open('node_'+target.replace(':','-')+'.json','w',encoding='utf-8'))
def col(f):
    if f.get('type')!='SOLID' or not f.get('visible',True): return f.get('type')
    c=f['color']; a=f.get('opacity',1)*c.get('a',1)
    return '#%02X%02X%02X'%(round(c['r']*255),round(c['g']*255),round(c['b']*255))+('' if a>=0.999 else '@%.2f'%a)
def show(n,d):
    if d>maxd: return
    bb=n.get('absoluteBoundingBox') or {}
    s='  '*d+f"{n['type']} '{n['name']}' {round(bb.get('width',0))}x{round(bb.get('height',0))}"
    if n.get('layoutMode'): s+=f" auto:{n['layoutMode']} gap={n.get('itemSpacing',0)} pad={n.get('paddingTop',0)},{n.get('paddingRight',0)},{n.get('paddingBottom',0)},{n.get('paddingLeft',0)}"
    if n.get('cornerRadius'): s+=f" r={n['cornerRadius']}"
    st=n.get('styles',{})
    fills=[col(f) for f in n.get('fills',[]) if f.get('visible',True)]
    if fills: s+=' fill='+','.join(map(str,fills))+(f"[{S[st['fill']]['name']}]" if 'fill' in st and st['fill'] in S else '')
    strokes=[col(f) for f in n.get('strokes',[]) if f.get('visible',True)]
    if strokes: s+=f" stroke={','.join(map(str,strokes))} w={n.get('strokeWeight')}"
    if n['type']=='TEXT':
        t=n.get('style',{}); s+=f" text='{n.get('characters','')[:40]}' {t.get('fontFamily')} {t.get('fontWeight')} {t.get('fontSize')}px lh={round(t.get('lineHeightPx',0))}"+(f" [{S[st['text']]['name']}]" if 'text' in st and st['text'] in S else '')
    if n['type']=='INSTANCE': s+=f" ->comp {n.get('componentId')}"
    print(s)
    for c in n.get('children',[]): show(c,d+1)
show(n,0)
