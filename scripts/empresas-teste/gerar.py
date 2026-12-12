"""Gera as 4 empresas fictícias de teste (logos e imagem de login em SVG) em public/brands/teste."""
import json, os, sys

OUT = sys.argv[1]
EMPRESAS = [
  dict(id='vertiq', nome='Vertiq', sub='PRIVATE BANK', primary='#C9A227', secondary='#8C7A5B',
       base='#0E0E12', baseEnd='#2A2418', ink='#1A1712', font='Montserrat', layout='split-left',
       theme='dark', shape='diamond'),
  dict(id='nimbuz', nome='Nimbuz', sub='PAY', primary='#4F46E5', secondary='#22D3EE',
       base='#0F1030', baseEnd='#1B1F5C', ink='#14163D', font='Roboto', layout='split-right',
       theme='light', shape='cloud'),
  dict(id='lumera', nome='Lumera', sub='DIGITAL', primary='#E11D74', secondary='#FF8A00',
       base='#1A0B14', baseEnd='#3D0F2A', ink='#2A0C1E', font='Montserrat', layout='background-card',
       theme='dark', shape='spark'),
  dict(id='raizes', nome='Raízes', sub='COOPERATIVA DO VALE', primary='#1F7A4D', secondary='#C8A951',
       base='#0C1A13', baseEnd='#163A28', ink='#10261A', font='Roboto', layout='split-left',
       theme='light', shape='leaf'),
]

def symbol(e, fill, fill2):
    s = e['shape']
    if s == 'diamond':
        return f'<path d="M50 6 90 50 50 94 10 50Z" fill="{fill}"/><path d="M50 26 74 50 50 74 26 50Z" fill="{fill2}"/>'
    if s == 'cloud':
        return (f'<circle cx="36" cy="56" r="24" fill="{fill}"/><circle cx="62" cy="44" r="30" fill="{fill}"/>'
                f'<rect x="12" y="56" width="76" height="24" rx="12" fill="{fill}"/><circle cx="62" cy="44" r="12" fill="{fill2}"/>')
    if s == 'spark':
        return (f'<path d="M50 4 60 40 96 50 60 60 50 96 40 60 4 50 40 40Z" fill="{fill}"/>'
                f'<circle cx="50" cy="50" r="10" fill="{fill2}"/>')
    return (f'<path d="M50 92C50 60 20 52 14 20 46 22 60 44 50 92Z" fill="{fill}"/>'
            f'<path d="M50 92C50 58 74 46 88 14 58 22 46 50 50 92Z" fill="{fill2}"/>')

def logo(e, text_color, sub_color):
    font = f"{e['font']}, 'Segoe UI', Arial, sans-serif"
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 104" role="img" aria-label="{e['nome']}">
  <g transform="translate(2 2)">{symbol(e, e['primary'], e['secondary'])}</g>
  <g font-family="{font}">
    <text x="112" y="62" font-size="44" font-weight="700" fill="{text_color}">{e['nome']}</text>
    <text x="114" y="88" font-size="14" font-weight="500" letter-spacing="3" fill="{sub_color}">{e['sub']}</text>
  </g>
</svg>
'''

def symbol_svg(e):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="{e['nome']}">{symbol(e, e['primary'], e['secondary'])}</svg>
'''

def login(e):
    p, s, b, be = e['primary'], e['secondary'], e['base'], e['baseEnd']
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{b}"/><stop offset="1" stop-color="{be}"/></linearGradient>
    <linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{p}"/><stop offset="1" stop-color="{s}"/></linearGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#g)"/>
  <circle cx="980" cy="160" r="260" fill="url(#a)" opacity="0.35"/>
  <g fill="{p}" opacity="0.18">
    <rect x="80" y="420" width="90" height="380"/><rect x="190" y="340" width="120" height="460"/>
    <rect x="330" y="470" width="80" height="330"/><rect x="430" y="280" width="140" height="520"/>
    <rect x="590" y="390" width="100" height="410"/><rect x="710" y="320" width="130" height="480"/>
    <rect x="860" y="450" width="90" height="350"/><rect x="970" y="360" width="150" height="440"/>
  </g>
  <path d="M0 640C220 560 420 700 640 620S1020 520 1200 600V800H0Z" fill="url(#a)" opacity="0.55"/>
  <g transform="translate(520 260) scale(1.6)" opacity="0.9">{symbol(e, p, s)}</g>
</svg>
'''

meta = []
for e in EMPRESAS:
    d = os.path.join(OUT, e['id']); os.makedirs(d, exist_ok=True)
    files = {
      'logo.svg': logo(e, e['ink'], e['primary']),
      'logo-negativo.svg': logo(e, '#FFFFFF', e['secondary']),
      'simbolo.svg': symbol_svg(e),
      'login.svg': login(e),
    }
    for n, c in files.items():
        open(os.path.join(d, n), 'w', encoding='utf8', newline='\n').write(c)
    meta.append(e)
json.dump(meta, open(os.path.join(OUT, 'empresas.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=2)
