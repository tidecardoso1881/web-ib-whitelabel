# Varre a página v5 do Figma e agrupa ocorrências de cada tipo de componente
# (tabelas, paginação, filtros, modais, selects, inputs, botões...).
# Uso (dentro de .figma-cache): python -I ../packages/ui/design-system/scripts/normalize.py
import json, re, unicodedata, collections

PAGE = 'page_16933-66973.json'
meta = json.load(open('meta.json', encoding='utf-8'))
COMP = {k: v for k, v in meta['components'].items()}
SETS = meta['componentSets']


def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    return s


CATS = [
    ('tabela', r'tabela|\btable\b|\blists?\b|lista de|listagem'),
    ('paginacao', r'paginac|pagination|paginas?\b'),
    ('filtro', r'filtro|filter'),
    ('modal', r'modal|popup|pop-up|pop up|dialog'),
    ('select', r'\bselect|dropdown|lista suspensa|listbox|combo'),
    ('selecao', r'^selecao|selecionar|selecione'),
    ('input', r'input|\bcampo|text ?field'),
    ('botao', r'botao|button|\bbtn'),
    ('abas', r'\babas?\b|\btabs?\b|seletor|segment'),
    ('busca', r'busca|search|pesquis'),
    ('calendario', r'calend'),
    ('mensagem', r'mensagem|alerta|\balert|toast|aviso|feedback'),
    ('tooltip', r'tooltip'),
    ('checkbox', r'check ?box|checkbox|radio|switch|toggle|check square'),
    ('status', r'status|badge|\btag\b|etiqueta|chip'),
    ('stepper', r'etapa|stepper|\bstep\b|passo'),
    ('comprovante', r'comprovante|recibo'),
    ('card', r'widget|\bcard\b'),
]
CATRE = [(c, re.compile(p)) for c, p in CATS]
PAG_TXT = re.compile(r'itens por pagina|exibindo \d|pagina \d+ de|resultados por|linhas por pagina|^\d+ de \d+$|^\d+-\d+ de \d+')
EMPTY_TXT = re.compile(r'nenhum[a]? .*(encontrad|cadastrad|registr)|nao ha |sem resultados|nada encontrado|nao encontramos')


def hexc(c, op=1):
    a = op * c.get('a', 1)
    h = '#%02X%02X%02X' % (round(c['r'] * 255), round(c['g'] * 255), round(c['b'] * 255))
    return h if a >= 0.995 else h + '@%d' % round(a * 100)


def fills(n, key='fills'):
    out = []
    for f in n.get(key, []):
        if not f.get('visible', True):
            continue
        if f['type'] == 'SOLID':
            out.append(hexc(f['color'], f.get('opacity', 1)))
        elif f['type'].startswith('GRADIENT'):
            out.append('grad(' + '>'.join(hexc(s['color']) for s in f['gradientStops']) + ')')
        else:
            out.append(f['type'].lower())
    return out


def comp_name(n):
    cid = n.get('componentId')
    c = COMP.get(cid)
    if not c:
        return None
    sid = c.get('componentSetId')
    if sid and sid in SETS:
        return SETS[sid]['name'] + ' › ' + c['name']
    return c['name']


def text_sig(n, acc, depth=0):
    if depth > 8:
        return acc
    if n['type'] == 'TEXT':
        s = n.get('style', {})
        acc['fonts'][f"{s.get('fontSize', 0):g}/{s.get('fontWeight')}"] += 1
        acc['texts'].append(n.get('characters', '')[:40])
        for f in fills(n):
            acc['tcolors'][f] += 1
    for c in n.get('children', []):
        if c.get('visible', True):
            text_sig(c, acc, depth + 1)
    return acc


def count_desc(n):
    return 1 + sum(count_desc(c) for c in n.get('children', []))


def sig(n, cat, section, top):
    bb = n.get('absoluteBoundingBox') or {}
    acc = text_sig(n, {'fonts': collections.Counter(), 'texts': [], 'tcolors': collections.Counter()})
    kids = [c['name'] for c in n.get('children', [])]
    return {
        'cat': cat, 'id': n['id'], 'type': n['type'], 'name': n['name'], 'section': section, 'screen': top,
        'w': round(bb.get('width', 0)), 'h': round(bb.get('height', 0)),
        'radius': n.get('cornerRadius') or (n.get('rectangleCornerRadii') and max(n['rectangleCornerRadii'])) or 0,
        'fill': fills(n), 'stroke': fills(n, 'strokes'), 'sw': n.get('strokeWeight') if n.get('strokes') else None,
        'layout': n.get('layoutMode'), 'gap': n.get('itemSpacing'),
        'pad': [n.get('paddingTop', 0), n.get('paddingRight', 0), n.get('paddingBottom', 0), n.get('paddingLeft', 0)],
        'effects': len([e for e in n.get('effects', []) if e.get('visible', True)]),
        'component': comp_name(n) if n['type'] == 'INSTANCE' else None,
        'fonts': dict(acc['fonts'].most_common(4)), 'tcolors': dict(acc['tcolors'].most_common(3)),
        'texts': [t for t in acc['texts'] if t.strip()][:6], 'nodes': count_desc(n), 'kids': kids[:8],
    }


found = []
pag_txt = []
empty_txt = []


def walk(n, section, top, active, depth):
    t = n['type']
    nm = norm(n['name'])
    if t == 'SECTION':
        section = n['name']
    if depth == 2 and t != 'SECTION':
        top = n['name']
    if depth == 3 and section and t != 'SECTION':
        top = n['name']
    if section and 'old' in norm(section).split():
        return
    if not n.get('visible', True):
        return
    if t in ('FRAME', 'INSTANCE', 'COMPONENT', 'COMPONENT_SET', 'GROUP'):
        trs = sum(1 for c in n.get('children', []) if norm(c['name']) in ('tr', 'tbody', 'thead'))
        cats = set()
        if trs >= 2 and 'tabela' not in active:
            cats.add('tabela')
        for c, rx in CATRE:
            if c not in active and rx.search(nm):
                cats.add(c)
        # dentro de um COMPONENT_SET, conta só o conjunto
        for c in cats:
            found.append(sig(n, c, section, top))
        active = active | cats
        if t == 'COMPONENT_SET':
            active = active | {c for c, _ in CATS} | {'tabela'}
    if t == 'TEXT':
        ch = norm(n.get('characters', '')).strip()
        if PAG_TXT.search(ch):
            pag_txt.append({'text': n.get('characters', '')[:60], 'section': section, 'screen': top, 'id': n['id']})
        if EMPTY_TXT.search(ch):
            empty_txt.append({'text': n.get('characters', '')[:90], 'section': section, 'screen': top, 'id': n['id']})
    for c in n.get('children', []):
        walk(c, section, top, active, depth + 1)


p = json.load(open(PAGE, encoding='utf-8'))
walk(p, None, None, frozenset(), 0)
json.dump({'found': found, 'pag_txt': pag_txt, 'empty_txt': empty_txt}, open('normalize.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(collections.Counter(f['cat'] for f in found), len(pag_txt), len(empty_txt))
