import json, collections, sys
meta = json.load(open('meta.json', encoding='utf-8'))
S = meta['styles']
out = {}
def hexc(c, op=1):
    a = op * c.get('a', 1)
    h = '#%02X%02X%02X' % (round(c['r']*255), round(c['g']*255), round(c['b']*255))
    return h if a >= 0.995 else h + '@%d' % round(a*100)
style_val = {}
colors = collections.Counter(); color_ctx = collections.defaultdict(collections.Counter)
radius = collections.Counter(); gaps = collections.Counter(); pads = collections.Counter()
fonts = collections.Counter(); strokes_w = collections.Counter(); effects = collections.Counter()
comps = []
def walk(n, section, page, path):
    t = n['type']
    if t == 'SECTION': section = n['name']
    st = n.get('styles', {})
    for f in n.get('fills', []):
        if f.get('visible', True) and f.get('type') == 'SOLID':
            h = hexc(f['color'], f.get('opacity', 1))
            if page == 'v5':
                colors[h] += 1; color_ctx[h][('text' if t == 'TEXT' else 'fill') + ':' + n['name'][:30]] += 1
            if 'fill' in st and st['fill'] not in style_val: style_val[st['fill']] = h
        elif f.get('visible', True) and f.get('type', '').startswith('GRADIENT') and 'fill' in st and st['fill'] not in style_val:
            style_val[st['fill']] = f['type'] + ' ' + ' > '.join(hexc(s['color']) for s in f.get('gradientStops', []))
    for f in n.get('strokes', []):
        if f.get('visible', True) and f.get('type') == 'SOLID' and page == 'v5':
            h = hexc(f['color'], f.get('opacity', 1)); colors[h] += 1; color_ctx[h]['stroke:' + n['name'][:30]] += 1
            strokes_w[n.get('strokeWeight')] += 1
    for e in n.get('effects', []):
        if e.get('visible', True) and page == 'v5':
            effects['%s x%s y%s blur%s %s' % (e['type'], e.get('offset', {}).get('x'), e.get('offset', {}).get('y'), e.get('radius'), hexc(e['color']) if 'color' in e else '')] += 1
    if t == 'TEXT':
        s = n.get('style', {})
        key = '%s|%s|%s|%s' % (s.get('fontFamily'), s.get('fontWeight'), s.get('fontSize'), round(s.get('lineHeightPx', 0)))
        if page == 'v5': fonts[key] += 1
        if 'text' in st and st['text'] not in style_val: style_val[st['text']] = key
    if page == 'v5':
        if n.get('cornerRadius'): radius[n['cornerRadius']] += 1
        if n.get('layoutMode'):
            gaps[n.get('itemSpacing', 0)] += 1
            for k in ('paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'):
                if n.get(k): pads[n[k]] += 1
    if t in ('COMPONENT_SET',) or (t == 'COMPONENT' and path and path[-1] != 'COMPONENT_SET'):
        bb = n.get('absoluteBoundingBox') or {}
        comps.append({'page': page, 'section': section, 'type': t, 'id': n['id'], 'name': n['name'],
                      'variants': len(n.get('children', [])) if t == 'COMPONENT_SET' else 0,
                      'props': list((n.get('componentPropertyDefinitions') or {}).keys()),
                      'w': round(bb.get('width', 0)), 'h': round(bb.get('height', 0))})
    for c in n.get('children', []): walk(c, section, page, path + [t])
for fn, pg in (('page_704-8512.json', 'ds'), ('page_16933-66973.json', 'v5')):
    p = json.load(open(fn, encoding='utf-8'))
    if pg == 'v5':
        out['v5_top'] = [{'id': k['id'], 'type': k['type'], 'name': k['name']} for k in p['children']]
    walk(p, None, pg, [])
    del p
out['styles'] = [{'id': k, 'name': v['name'], 'type': v['styleType'], 'value': style_val.get(k)} for k, v in S.items()]
out['colors'] = [{'hex': h, 'count': c, 'ctx': [x for x, _ in color_ctx[h].most_common(4)]} for h, c in colors.most_common()]
out['radius'] = radius.most_common(); out['gaps'] = gaps.most_common(); out['pads'] = pads.most_common()
out['fonts'] = fonts.most_common(); out['strokes'] = strokes_w.most_common(); out['effects'] = effects.most_common(20)
out['components'] = comps
json.dump(out, open('inventory.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(comps), len(out['colors']), len(out['fonts']))
