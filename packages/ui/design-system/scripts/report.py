# Gera packages/ui/design-system/docs/relatorio-fase-1.html a partir de .figma-cache/inventory.json
# Uso (na raiz do repo): python -I packages/ui/design-system/scripts/report.py
import json, re, html, collections, datetime

ROOT = '.'
inv = json.load(open(f'{ROOT}/.figma-cache/inventory.json', encoding='utf-8'))
tok = json.load(open(f'{ROOT}/packages/ui/design-system/tokens/tokens.json', encoding='utf-8'))
brand = json.load(open(f'{ROOT}/packages/ui/design-system/brands/sinergia-soft/brand.json', encoding='utf-8'))
DARK = {**brand['themes']['shared'], **brand['themes']['dark']}


# Termos da marca original ficam só na pasta local (.figma-cache/brand-terms.txt), um por linha.
TERMS = [t.strip() for t in open(f'{ROOT}/.figma-cache/brand-terms.txt', encoding='utf-8') if t.strip()]


def clean(s):
    """Remove referências à marca original do Figma."""
    s = s or ''
    for term in TERMS:
        s = re.sub(re.escape(term), 'Marca', s, flags=re.I)
    return s


def e(s):
    return html.escape(clean(str(s)))


# ---------- de-para de cores ----------
MAP = {
    '#FFFFFF': ('color.text.primary', 'Texto, ícones e contornos no tema escuro; fundo do tema claro (color.bg.light)'),
    '#4BBEF8': ('color.brand.primary', 'Títulos de widgets, links, cabeçalhos de tabela, botões outline'),
    '#FFFFFF@5': ('color.bg.surface', 'Fundo de cards, widgets e botões redondos'),
    '#FFFFFF@25': ('color.border.subtle', 'Divisores de linha e tabela'),
    '#0C0E3F': ('color.bg.app', 'Fundo escuro principal e textos no tema claro'),
    '#FFFFFF@50': ('color.text.secondary', 'Texto secundário, ícones inativos'),
    '#10155D': ('color.brand.deep-2', 'Tons escuros da marca, texto no tema claro'),
    '#000000': ('(ignorar)', 'Vetores internos de ícones e imagens; não vira token'),
    '#A664F7': ('color.brand.secondary', 'Saídas, gráficos, detalhes'),
    '#FFFFFF@0': ('(ignorar)', 'Preenchimento transparente'),
    '#FFFFFF@10': ('color.bg.surface-raised', 'Campos de busca, chips, áreas destacadas'),
    '#9747FF': ('(ignorar)', 'Contorno roxo padrão do Figma em conjuntos de componentes; não aparece na tela'),
    '#000000@75': ('color.bg.overlay', 'Tooltips'),
    '#7001C2': ('color.brand.strong', 'Ícones e destaques fortes'),
    '#D0EAE7': ('color.chart.1', 'Gráficos'),
    '#338DE1': ('color.feedback.info / color.chart.2', 'Barras de gráfico, informativo'),
    '#F84B4B': ('color.feedback.danger', 'Erros, vencidos'),
    '#6D10D1': ('color.chart.6', 'Gráficos'),
    '#641D94': ('color.chart.5', 'Gráficos'),
    '#2EBA2F': ('color.feedback.success / color.chart.9', 'Sucesso, pagos, status'),
    '#A82C96': ('color.chart.7', 'Gráficos'),
    '#1C248E': ('color.brand.deep-3', 'Tons da marca'),
    '#3A0CA3': ('color.chart.3', 'Gráficos'),
    '#59C0D3': ('color.chart.4', 'Gráficos'),
    '#000000@5': ('color.bg.surface (tema claro)', 'Fundos suaves no tema claro'),
    '#3F37C9': ('color.chart.8', 'Gráficos'),
    '#8F8F8F': ('color.text.muted', 'Datas e textos apagados'),
    '#A664FA': ('color.brand.secondary', 'Mesma cor do roxo (variação mínima)'),
    '#00C7BE': ('color.feedback.positive-alt', 'Barra "total a vencer"'),
    '#E78A1B': ('color.feedback.attention / color.chart.11', 'Alertas e gráficos'),
    '#141263': ('color.brand.deep-2', 'Variação próxima de #10155D'),
    '#0C0D40@50': ('color.text.on-light (50%)', 'Texto secundário no tema claro'),
    '#151D32': ('color.bg.app', 'Variação de fundo escuro'),
    '#E4C324': ('color.feedback.warning / color.chart.10', 'Atenção e gráficos'),
    '#000000@0': ('(ignorar)', 'Transparente'),
    '#FF4142': ('color.chart.12', 'Gráficos'),
    '#1D1B20': ('color.text.on-light', 'Ícones no tema claro'),
    '#C6C6C6': ('color.neutral.5', 'Textos desabilitados'),
    '#E8E8E8': ('color.border.light', 'Divisores no tema claro'),
    '#000000@10': ('(ignorar)', 'Contorno das seções do Figma'),
    '#1A1883': ('color.brand.deep-3', 'Variação próxima de #1C248E'),
    '#727272': ('color.text.on-light-secondary', 'Texto secundário no tema claro'),
    '#5A7287': ('color.text.on-light-secondary', 'Uso isolado'),
    '#2171BD': ('color.brand.primary (tema claro)', 'Rótulos do formulário de login'),
    '#EAF7FF': ('color.bg.light-subtle', 'Fundo suave no tema claro'),
    '#E6E6E6': ('color.border.light', 'Uso isolado'),
    '#E0E0E0': ('color.border.light', 'Uso isolado'),
    '#F8F8F8': ('color.bg.light-subtle', 'Uso isolado'),
    '#A0A0A0': ('color.text.muted', 'Uso isolado'),
    '#F0F0F0': ('color.bg.light-subtle', 'Campos do login'),
    '#080A39': ('color.bg.app', 'Uso isolado'),
    '#191E79': ('color.brand.deep-3', 'Uso isolado'),
    '#1B2183': ('color.brand.deep-3', 'Uso isolado'),
    '#030216@75': ('color.bg.overlay', 'Sobreposição da landing'),
}


def swatch(h):
    if not h or not h.startswith('#'):
        return ''
    base, _, a = h.partition('@')
    alpha = int(a) / 100 if a else 1
    r, g, b = int(base[1:3], 16), int(base[3:5], 16), int(base[5:7], 16)
    return f'<span class="sw" style="background:rgba({r},{g},{b},{alpha})"></span>'


def css_swatch(v):
    return f'<span class="sw" style="background:{html.escape(v)}"></span>'


def sinergia_value(token):
    key = token.split(' ')[0].split('/')[0].strip()
    if key in DARK:
        return DARK[key]
    if key.startswith('color.chart.'):
        return 'herdado do Figma'
    return ''


rows = []
for c in inv['colors']:
    tokn, use = MAP.get(c['hex'], ('a definir', ''))
    sv = sinergia_value(tokn) if not tokn.startswith('(') else ''
    rows.append(f"<tr class=\"{'ign' if tokn.startswith('(') else ''}\"><td>{swatch(c['hex'])}<code>{e(c['hex'])}</code></td>"
                f"<td class=num>{format(c['count'], ',').replace(',', '.')}</td><td>{e(use)}</td><td><code>{e(tokn)}</code></td>"
                f"<td>{css_swatch(sv) if sv.startswith(('#', 'rgb', 'linear')) else ''}<code>{e(sv)}</code></td></tr>")
color_table = '\n'.join(rows)

# estilos de cor do Figma
seen = set(); style_rows = []
for s in sorted(inv['styles'], key=lambda s: (s['type'], s['name'])):
    if s['type'] != 'FILL' or not s['value'] or (s['name'], s['value']) in seen:
        continue
    seen.add((s['name'], s['value']))
    v = s['value']
    sw = swatch(v) if v.startswith('#') else ''
    if v.startswith('GRADIENT'):
        stops = re.findall(r'#[0-9A-F]{6}', v)
        sw = f'<span class="sw" style="background:linear-gradient(90deg,{",".join(stops)})"></span>'
    style_rows.append(f'<tr><td>{e(s["name"])}</td><td>{sw}<code>{e(v)}</code></td></tr>')
style_table = '\n'.join(style_rows)

# tipografia
typo_rows = []
for k, v in tok['typography']['styles'].items():
    typo_rows.append(f'<tr><td><code>text.{k}</code></td><td>{v["size"]}px / {v["line"]}px</td><td>{v["weight"]}</td>'
                     f'<td>{e(v["figma"])}</td><td><span style="font:{v["weight"]} {min(v["size"], 30)}px/{v["line"]}px Roboto,system-ui">Saldo disponível R$ 1.234,56</span></td></tr>')
typo_table = '\n'.join(typo_rows)
font_rows = '\n'.join(f'<tr><td>{e(f.split("|")[0])}</td><td>{f.split("|")[1]}</td><td>{float(f.split("|")[2]):g}px / {f.split("|")[3]}px</td><td class=num>{format(n, ",").replace(",", ".")}</td></tr>' for f, n in inv['fonts'][:20])

# componentes consolidados (proposta para a Fase 3)
GROUPS = [
    ('Base', [
        ('Button', 'Botão (8 variantes), botão de ícone, "Mais ações", botão "ver detalhes"', 'Botão Marca ok · Botão Marca Ícone · Ícone - botão · Mais ações · Botão - Ícone - ver detalhes'),
        ('Icon', '311 ícones Feather no Figma, cada um com 6 variantes; no código, lucide-react', 'página Design system › Ícones'),
        ('Logo', 'Slot da marca, troca por tema (normal e negativo)', 'LOGO Marca (4 variantes)'),
        ('Tooltip', 'Dica escura sobre o conteúdo', 'Tooltip'),
        ('Checkbox · Radio · Switch', 'Controles de seleção', 'Checkbox (3) · Radio Button (2) · switch button (3)'),
        ('Tabs · Chips', 'Abas e seletores em pílula (Últimos 7 dias, PIX/TED/TEF...)', 'Tab (2) · Seletor (5) · Seletor - Limites (6) · Seletor - DDA'),
        ('CopyButton · ShareButton', 'Copiar e compartilhar dados (chaves PIX, comprovantes)', 'Copiar (2) · Compartilhar (2)'),
    ]),
    ('Formulário', [
        ('TextField', 'Campo de texto com rótulo e linha inferior', 'estilo "Input text"'),
        ('Select', 'Lista de opções (6 variantes)', 'Select (6)'),
        ('SearchField', 'Busca do header e busca de favorecidos', 'Busca (2) · Busca 2 (3) · Busca - header (3)'),
        ('DatePicker', 'Calendário de data e de período', 'Calendário - Data · Calendário - Período · PAGAR - Data de pagamento'),
        ('Filters', 'Filtros de período, tipo de transação, contato, endereço', 'Filtro - Período · Filtro - Tipo de transação · Filtro - Contato · Filtro - Endereço'),
        ('VirtualKeypad', 'Teclado virtual de senha do login (0 ou 5, 1 ou 6...)', 'tela Login'),
        ('TokenInput', 'Modal de token e de senha para confirmar operações', 'Modal - Token · Modal - Senha'),
        ('SelectableCard', 'Card com checkbox e detalhe', 'Card check box detail · Selecionar tudo'),
    ]),
    ('Navegação e layout', [
        ('AppShell', 'Estrutura da área logada: menu lateral + header + conteúdo', 'Home'),
        ('SideMenu', 'Menu lateral com 12 itens e estado aberto/fechado', 'Menu lateral (7) · Menu - Home, PIX, Transferências e pagamentos, Cobrança, Extrato, Aprovações, Cartões, Limites, Multicontas, Tarifas, Crédito, Ajuda (6 estados cada) · Menu - Abrir menu (4)'),
        ('Header', 'Saldo, dados da conta, busca, tema, notificações e perfil', 'Header_250115 · Header'),
        ('Footer', 'Rodapé com pesquisa de satisfação, fale conosco e dúvidas', 'Rodapé · Fale conosco · Dúvida'),
        ('Shortcuts', 'Atalhos e abas de atalhos (PIX, transferir...)', 'Atalho Marca · Atalho - Abas · Atalhos PIX'),
        ('ThemeToggle', 'Troca claro/escuro', 'Swap Light / Dark'),
        ('LayoutEditor', 'Organizar widgets da Home', 'Organizar tela · Organizar tela - botão · Widget - Mudar layout'),
    ]),
    ('Feedback', [
        ('Alert', 'Alertas (8 variantes)', 'Alerta (8)'),
        ('Message', 'Mensagens de sucesso, erro e confirmação', 'Mensagem · Mensagem - Exportar relatório'),
        ('Modal · Popup', 'Modais e popups (baixar/enviar, exportar, conferir informações)', 'Popup - Baixar ou Enviar · Popup - Exportar relatório · Modal - Conferir informações'),
        ('Skeleton', 'Carregamento da Home', 'Home - LOADING EXEMPLO'),
        ('StatusBadge', 'Status de limites e de créditos', 'Status Limites (3) · Status para créditos contratados (5)'),
        ('Notifications', 'Lista e histórico de notificações', 'Notificações'),
    ]),
    ('Dados', [
        ('DataTable', 'Tabela com linhas expansíveis, seleção e ações', 'Tabela - Cobranças emitidas (6) · Lists (6)'),
        ('Charts', 'Rosca (entradas/saídas), barras de progresso, fluxo de caixa', 'Gráfico Fluxo de caixa PIX (7) · chart 8'),
        ('BalanceDisplay', 'Saldo com opção de ocultar valores', 'Saldo em conta (2) · Home - VALORES ESCONDIDOS'),
        ('Receipt', 'Comprovante', 'Comprovante (2)'),
    ]),
    ('Bancários (widgets da Home)', [
        ('Widget', 'Card padrão com título, seta e conteúdo; 3 a 4 estados', 'Widget Extrato/Lançamentos, Pagar, Cobrança, Multicontas, Limites, Transferir, PIX, Aprovações'),
        ('CardBanner', 'Banner de oferta de cartão', 'Banner - cartão'),
        ('PixKeys · QRCode', 'QR code estático e minhas chaves', 'Widget PIX'),
        ('OperatorCard', 'Cartão do operador', 'Cartão operador'),
    ]),
]
group_html = []
for g, items in GROUPS:
    lis = ''.join(f'<tr><td><b>{e(n)}</b></td><td>{e(d)}</td><td class=small>{e(src)}</td></tr>' for n, d, src in items)
    group_html.append(f'<h3>{e(g)}</h3><table><thead><tr><th>Componente (código)</th><th>O que é</th><th>Origem no Figma</th></tr></thead><tbody>{lis}</tbody></table>')
group_html = '\n'.join(group_html)

# lista bruta
by_sec = collections.defaultdict(list)
for c in inv['components']:
    if c['section'] == 'Ícones' or (c['page'] == 'ds' and c['section'] and c['section'].startswith('Í')):
        continue
    by_sec[('Design system' if c['page'] == 'ds' else 'IB v5') + ' › ' + (c['section'] or 'raiz')].append(c)
raw = []
for sec, cs in by_sec.items():
    items = ''.join(f'<li>{e(c["name"])}{" <span class=pill>" + str(c["variants"]) + " var.</span>" if c["variants"] else ""} <span class=id>{c["id"]}</span></li>' for c in sorted(cs, key=lambda c: c['name']))
    raw.append(f'<details><summary>{e(sec)} <span class=pill>{len(cs)}</span></summary><ul class=cols>{items}</ul></details>')
raw = '\n'.join(raw)
n_icons = sum(1 for c in inv['components'] if c['page'] == 'ds' and (c['section'] or '').startswith('Í'))

# telas / épicos
sections = [t for t in inv['v5_top'] if t['type'] == 'SECTION']
sec_names = sorted({clean(t['name']) for t in sections}, key=str.lower)
screens = ''.join(f'<li>{html.escape(n)}</li>' for n in sec_names)

def hist(lst, unit='px', n=12):
    return ' · '.join(f'<b>{float(k):g}{unit}</b> ({format(v, ",").replace(",", ".")})' for k, v in lst[:n])

shadows = ''.join(f'<tr><td><code>shadow.{k}</code></td><td><code>{e(v["value"])}</code></td><td>{e(v.get("figma", ""))}</td></tr>' for k, v in tok['shadow'].items())
today = datetime.date.today().strftime('%d/%m/%Y')

HTML = f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fase 1 · Inventário do design system · Portal IB Whitelabel</title>
<style>
:root{{--ink:#1B1B2F;--muted:#5B6472;--line:#E3E8EC;--teal:#0F8385;--teal-d:#0A5457;--bg:#F7FAFA}}
*{{box-sizing:border-box}} body{{margin:0;font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--bg)}}
header{{background:linear-gradient(135deg,#0B1220,#0D3B40);color:#fff;padding:40px 48px}}
header img{{height:56px}} header h1{{margin:18px 0 6px;font-size:30px}} header p{{margin:0;opacity:.8}}
nav{{position:sticky;top:0;background:#fff;border-bottom:1px solid var(--line);padding:10px 48px;display:flex;gap:18px;flex-wrap:wrap;z-index:2}}
nav a{{color:var(--teal-d);text-decoration:none;font-weight:600;font-size:14px}}
main{{max-width:1180px;margin:0 auto;padding:24px 48px 80px}}
section{{background:#fff;border:1px solid var(--line);border-radius:14px;padding:24px 28px;margin:22px 0}}
h2{{margin:0 0 12px;font-size:22px;color:var(--teal-d)}} h3{{margin:22px 0 8px;font-size:17px}}
table{{width:100%;border-collapse:collapse;font-size:14px;margin:8px 0}} th,td{{text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:top}}
th{{background:#F1F6F6;font-weight:600}} td.num{{text-align:right;white-space:nowrap}} tr.ign td{{color:#9AA3AE}}
td code{{white-space:nowrap}} code{{font:12.5px ui-monospace,Consolas,monospace;background:#F1F4F6;padding:1px 5px;border-radius:4px}}
.sw{{display:inline-block;width:18px;height:18px;border-radius:5px;border:1px solid #0002;vertical-align:-4px;margin-right:6px;background-image:linear-gradient(45deg,#ddd 25%,transparent 25%)}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}}
.card{{border:1px solid var(--line);border-radius:12px;padding:16px}} .card b{{display:block;font-size:26px;color:var(--teal)}}
.logo-box{{border-radius:12px;padding:22px;display:flex;align-items:center;justify-content:center;min-height:120px}}
.pill{{display:inline-block;background:#E3F4F3;color:var(--teal-d);border-radius:20px;padding:0 8px;font-size:12px;font-weight:600}}
.id{{color:#9AA3AE;font:11px ui-monospace,monospace}} .small{{font-size:12.5px;color:var(--muted)}}
ul.cols{{columns:3 260px;font-size:13.5px}} details{{margin:6px 0}} summary{{cursor:pointer;font-weight:600}}
.note{{background:#FFF8E6;border:1px solid #F3DFA8;border-radius:10px;padding:12px 16px;margin:12px 0}}
.ok{{background:#E9F7F1;border:1px solid #BFE6D3;border-radius:10px;padding:12px 16px;margin:12px 0}}
.shots{{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}} .shots figure{{margin:0}} .shots img{{width:100%;border-radius:10px;border:1px solid var(--line);background:#eee;min-height:120px}}
.check li{{margin:4px 0}}
</style></head><body>
<header>
  <img src="../brands/sinergia-soft/logo-negativo.svg" alt="Sinergia Soft">
  <h1>Fase 1 · Inventário do design system</h1>
  <p>Portal IB Whitelabel · relatório gerado em {today} a partir do Figma (página Internet Banking v5)</p>
</header>
<nav><a href="#resumo">Resumo</a><a href="#fonte">Fonte</a><a href="#marca">Marca</a><a href="#cores">Cores e de-para</a><a href="#tipo">Tipografia</a><a href="#espaco">Espaços e formas</a><a href="#comp">Componentes</a><a href="#telas">Telas</a><a href="#refs">Referências</a><a href="#validar">Validar</a><a href="#proximos">Próximos passos</a><a href="#como">Como reproduzir</a></nav>
<main>

<section id="resumo"><h2>Resumo</h2>
<p>Esta fase leu o arquivo do Figma, organizou tudo o que ele usa (cores, textos, espaços, sombras, componentes e telas) e transformou isso em <b>tokens genéricos</b>, sem nenhuma referência à marca original. A marca de demonstração padrão passou a ser a <b>Sinergia Soft</b>, com o logo recriado em SVG.</p>
<div class="grid">
  <div class="card"><b>{len(inv["colors"])}</b>cores distintas na v5, mapeadas para ~35 tokens</div>
  <div class="card"><b>{len(tok["typography"]["styles"])}</b>estilos de texto (de 46 no Figma, com repetições)</div>
  <div class="card"><b>{sum(len(i) for _, i in GROUPS)}</b>componentes de código propostos em 6 grupos</div>
  <div class="card"><b>{len(sec_names)}</b>seções de telas na v5 (base dos épicos)</div>
</div>
<h3>O que foi entregue</h3>
<ul>
<li><code>packages/ui/design-system/brands/sinergia-soft/</code>: <code>logo.svg</code>, <code>logo-negativo.svg</code>, <code>symbol.svg</code> e <code>brand.json</code> (paleta e valores por tema).</li>
<li><code>packages/ui/design-system/tokens/tokens.json</code>: tokens genéricos com a origem de cada um no Figma.</li>
<li><code>packages/ui/design-system/docs/relatorio-fase-1.html</code>: este relatório.</li>
<li><code>packages/ui/design-system/scripts/</code>: scripts que leem a cópia local do Figma e regeram o inventário e este relatório.</li>
<li><code>.figma-cache/</code> (fora do Git): cópia do arquivo do Figma e imagens de referência das telas.</li>
</ul>
<div class="ok"><b>Regra de marca aplicada:</b> nenhum arquivo versionado cita a marca original. Nomes do Figma que a citavam aparecem aqui como "Marca" (por exemplo, "Botão Marca ok"). As imagens das telas originais ficam só na pasta local <code>.figma-cache/</code>.</div>
</section>

<section id="fonte"><h2>Fonte e método</h2>
<table><tbody>
<tr><th>Arquivo</th><td>"BG - IB Home" · <code>8zIfbMdllsHAh7rmWwB19T</code></td></tr>
<tr><th>Página de referência</th><td>Internet Banking v5 (<code>16933:66973</code>); também lida a página "Design system" (<code>704:8512</code>)</td></tr>
<tr><th>Outras páginas</th><td>Internet Banking v4 e v3 (versões antigas), Lixeira, Page 5. Não usadas.</td></tr>
<tr><th>Tamanho</th><td>3.704 componentes, 978 conjuntos de variantes, 121 estilos (46 de texto, 75 de cor)</td></tr>
<tr><th>Acesso</th><td>API REST do Figma com token pessoal de leitura (<code>FIGMA_TOKEN</code>, variável de usuário do Windows). O arquivo inteiro (~740 MB) veio numa única chamada e fica em cache local.</td></tr>
<tr><th>Chamadas usadas</th><td>3 no total: arquivo completo, imagem da tabela de exemplo, imagens de Landing/Login/Home</td></tr>
<tr><th>Limite</th><td>Com assento de visualização, o Figma permite poucas chamadas por mês (cerca de 20). Por isso o trabalho é feito sobre a cópia local. Só baixamos de novo quando o Figma mudar.</td></tr>
</tbody></table>
</section>

<section id="marca"><h2>Marca de demonstração: Sinergia Soft</h2>
<p>Logo recriado em SVG a partir da imagem enviada, que tinha baixa resolução e não tinha original. O símbolo é vetorial. O texto usa a fonte Montserrat, com Segoe UI e Arial como alternativas, e tem a largura travada para não mudar de tamanho entre computadores.</p>
<div class="grid">
  <div class="logo-box" style="background:#fff;border:1px solid var(--line)"><img src="../brands/sinergia-soft/logo.svg" alt="" style="height:70px"></div>
  <div class="logo-box" style="background:#0B1220"><img src="../brands/sinergia-soft/logo-negativo.svg" alt="" style="height:70px"></div>
  <div class="logo-box" style="background:#F1F6F6"><img src="../brands/sinergia-soft/symbol.svg" alt="" style="height:80px"></div>
</div>
<h3>Paleta tirada do logo</h3>
<table><tbody>{"".join(f"<tr><td>{css_swatch(v)}<code>{k}</code></td><td><code>{v}</code></td></tr>" for k, v in brand["palette"].items() if not k.startswith("$"))}</tbody></table>
<div class="note">Os valores de cor são aproximados porque a imagem estava comprimida. Se a Sinergia Soft tiver um manual de marca, basta trocar os valores no <code>brand.json</code>.</div>
</section>

<section id="cores"><h2>Cores e de-para (Figma → token)</h2>
<p>Todas as cores sólidas usadas na página v5, da mais usada para a menos usada. A coluna "Sinergia Soft" mostra o valor proposto no tema escuro. Linhas em cinza não viram token, porque são detalhes internos do Figma ou transparências.</p>
<table><thead><tr><th>Cor no Figma</th><th>Usos</th><th>Onde aparece</th><th>Token</th><th>Sinergia Soft</th></tr></thead><tbody>
{color_table}
</tbody></table>
<h3>Estilos de cor definidos no Figma</h3>
<p class="small">Observação: muitos componentes aplicam a cor direto, sem ligar ao estilo. Por isso o de-para acima parte do uso real, e não só dos estilos.</p>
<table><thead><tr><th>Estilo</th><th>Valor</th></tr></thead><tbody>{style_table}</tbody></table>
</section>

<section id="tipo"><h2>Tipografia</h2>
<p>Fonte base: <b>Roboto</b>, usada em quase todo o arquivo. Os 46 estilos de texto do Figma se resumem a 12 estilos no código:</p>
<table><thead><tr><th>Token</th><th>Tamanho / altura</th><th>Peso</th><th>Estilo no Figma</th><th>Exemplo</th></tr></thead><tbody>{typo_table}</tbody></table>
<h3>Combinações mais usadas no Figma</h3>
<table><thead><tr><th>Fonte</th><th>Peso</th><th>Tamanho / altura</th><th>Usos</th></tr></thead><tbody>{font_rows}</tbody></table>
<div class="note">O Figma foi desenhado em 1920 px. Na Fase 2 os tamanhos viram <code>rem</code>, com uma escala que funcione bem em notebooks de 1366 a 1440 px. Também há usos isolados de Raleway, Inter e Barlow, que serão padronizados em Roboto.</div>
</section>

<section id="espaco"><h2>Espaços, raios, bordas e sombras</h2>
<h3>Espaçamentos mais usados</h3>
<p><b>Padding:</b> {hist(inv["pads"])}</p>
<p><b>Gap:</b> {hist(inv["gaps"])}</p>
<p>Escala proposta: <code>{" · ".join(f"{k}={v}" for k, v in tok["space"].items() if k != "note")}</code> (px)</p>
<h3>Raios</h3>
<p>{hist(inv["radius"])}</p>
<p>Tokens: <code>{" · ".join(f"{k}={v}" for k, v in tok["radius"].items() if k != "note")}</code></p>
<h3>Bordas</h3>
<p>{hist(inv["strokes"])}. Tokens: hairline 1px, ícone 1.6px, forte 2px.</p>
<h3>Sombras</h3>
<table><thead><tr><th>Token</th><th>Valor</th><th>Origem</th></tr></thead><tbody>{shadows}</tbody></table>
</section>

<section id="comp"><h2>Componentes</h2>
<p>Proposta de biblioteca para a Fase 3. Vários componentes do Figma são o mesmo componente em estados diferentes, como "Variant2" a "Variant6" da tabela, que são linhas expandidas. No código, eles viram <b>um componente com propriedades</b>.</p>
{group_html}
<h3>Lista completa do Figma (sem os {n_icons} ícones)</h3>
<p class="small">Agrupada por seção do Figma. O número cinza é o ID do nó, usado para buscar detalhes na cópia local.</p>
{raw}
</section>

<section id="telas"><h2>Telas da v5 (base dos épicos)</h2>
<p>Seções encontradas na página v5. Na Fase 4 cada épico agrupa uma ou mais delas. Seções marcadas como OLD são versões antigas e serão ignoradas.</p>
<ul class="cols">{screens}</ul>
<p>Telas soltas importantes: <b>Landing</b> (<code>16933:135887</code>, primeira tela do fluxo), <b>Login</b> (<code>16933:135935</code>), <b>Home</b> (<code>16933:126760</code>), Home com valores ocultos, Home em edição, Home com carregamento e Home sem conta disponível.</p>
</section>

<section id="refs"><h2>Imagens de referência (só no seu computador)</h2>
<div class="note">Estas imagens mostram as telas originais, com a marca antiga. Por isso ficam em <code>.figma-cache/renders/</code>, fora do Git. Elas aparecem abaixo quando você abre este relatório na pasta do projeto, mas não aparecem no GitHub.</div>
<div class="shots">
<figure><img src="../../.figma-cache/renders/landing.png" alt="Landing (arquivo local)"><figcaption>Landing: fundo escuro com foto, menu superior, botão "Acesse sua conta", título e faixa com 5 destaques de produto.</figcaption></figure>
<figure><img src="../../.figma-cache/renders/login.png" alt="Login (arquivo local)"><figcaption>Login: foto à esquerda, formulário claro à direita, CPF, senha com teclado virtual e botão Entrar.</figcaption></figure>
<figure><img src="../../.figma-cache/renders/home.png" alt="Home (arquivo local)"><figcaption>Home: menu lateral, header com saldo e dados da conta, e grade de 9 widgets sobre o fundo escuro em degradê.</figcaption></figure>
</div>
</section>

<section id="validar"><h2>Pontos validados</h2>
<p class="ok"><b>Aprovados por Tide em 11/12/2026</b>, todos conforme a recomendação.</p>
<ol class="check">
<li><b>De-para de cores:</b> a coluna "Token" faz sentido? Em especial, o azul claro vira a cor de destaque da marca, e o roxo vira a cor secundária.</li>
<li><b>Paleta da Sinergia Soft:</b> destaque em verde-água (<code>#3CC8C1</code>) sobre fundo azul-marinho com degradê para verde-petróleo, no tema escuro. Você prefere outro tom?</li>
<li><b>Logo recriado:</b> está fiel o suficiente para a demo?</li>
<li><b>Tipografia:</b> manter Roboto como fonte base e usar Montserrat só no logo e em títulos de marketing (landing)?</li>
<li><b>Escala de tela:</b> o Figma é 1920 px. Posso adaptar para ficar bom também em notebooks de 1366 a 1440 px?</li>
<li><b>Ícones:</b> usar a biblioteca lucide-react, que é a continuação do Feather usado no Figma, em vez de exportar os 311 ícones?</li>
<li><b>Componentes:</b> os 6 grupos e a consolidação de variantes estão de acordo?</li>
</ol>
</section>

<section id="proximos"><h2>Próximos passos (Fase 2, depois do seu ok)</h2>
<ul>
<li>Transformar <code>tokens.json</code> e <code>brand.json</code> em variáveis CSS e no tema do Tailwind (<code>bg-surface</code>, <code>text-brand-primary</code>...).</li>
<li>Tema escuro e claro por marca, e seleção de marca por configuração (<code>VITE_BRAND</code> ou <code>?brand=</code>).</li>
<li>Regra que barra cor fixa no código.</li>
<li>Página simples para conferir os tokens com troca de marca ao vivo.</li>
</ul>
</section>

<section id="como"><h2>Como reproduzir e continuar</h2>
<ol>
<li>Ter a variável <code>FIGMA_TOKEN</code> configurada (token pessoal do Figma, só leitura).</li>
<li>Baixar o arquivo, se ainda não houver cache: <code>GET https://api.figma.com/v1/files/8zIfbMdllsHAh7rmWwB19T</code> → <code>.figma-cache/file.json</code>.</li>
<li>Separar por página: <code>python ../packages/ui/design-system/scripts/split-file.py file.json</code>, executado dentro de <code>.figma-cache</code>.</li>
<li>Inventário: <code>python ../packages/ui/design-system/scripts/inventory.py</code>, executado dentro de <code>.figma-cache</code>, gera <code>inventory.json</code>.</li>
<li>Relatório: <code>python packages/ui/design-system/scripts/report.py</code>, executado na raiz do repositório. Ele precisa do arquivo local <code>.figma-cache/brand-terms.txt</code>, com os termos da marca original (um por linha), para trocá-los por "Marca".</li>
<li>Detalhar um componente: <code>python ../packages/ui/design-system/scripts/node.py page_16933-66973.json &lt;id-do-nó&gt; &lt;profundidade&gt;</code>, executado dentro de <code>.figma-cache</code>.</li>
</ol>
<p class="small">Os arquivos JSON por página são grandes (a v5 tem ~280 MB). Leia com Python, porque o Node não consegue fazer o parse do arquivo inteiro.</p>
</section>
</main></body></html>
'''
open(f'{ROOT}/packages/ui/design-system/docs/relatorio-fase-1.html', 'w', encoding='utf-8').write(HTML)
print('ok', len(HTML))
