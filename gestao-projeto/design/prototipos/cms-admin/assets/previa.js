/*
 * Pré-visualização do parceiro (web desktop, web tablet e app; Claro e Escuro).
 * Na versão de produto, a prévia usa a MESMA lógica de desenho do portal (RN-17): aqui as telas
 * são um desenho simplificado, só para escolher a navegação do console.
 * As cores vêm de `Cor.derive` (cor.js), como o `deriveTokens` do pacote de tema.
 */
;(function () {
  'use strict'
  var C = window.Cor
  var Cms = window.Cms
  var esc = Cms.esc
  var ico = Cms.ico

  var FONTES = {
    Roboto: "'Roboto',system-ui,sans-serif",
    Montserrat: "'Montserrat',system-ui,sans-serif",
    'Open Sans': "'Open Sans',system-ui,sans-serif",
  }
  Cms.FONTES = Object.keys(FONTES)

  /** Tokens da marca do parceiro num tema ('claro' ou 'escuro'), com os ajustes de contraste. */
  Cms.tokensDe = function (m, tema) {
    var d = C.derive(m.cor)
    var t = tema === 'escuro' ? d.dark : d.light
    var o = {}
    var avisos = []
    Object.keys(t).forEach(function (k) {
      o[k] = t[k]
    })
    o['brand-secondary'] = m.sec
    o['line-control'] = tema === 'escuro' ? 'rgb(255 255 255 / 45%)' : '#6f8483'
    if (tema === 'escuro' && m.fundo) {
      if (C.ratio('#ffffff', m.fundo) >= C.AA) {
        var fim = C.over('#ffffff', 0.08, m.fundo)
        var bgs = [
          m.fundo,
          fim,
          C.over('#ffffff', 0.05, m.fundo),
          C.over('#ffffff', 0.1, m.fundo),
          C.over('#ffffff', 0.1, fim),
        ]
        o['bg-app'] = m.fundo
        o['bg-app-end'] = fim
        o['brand-primary'] = C.ensure(m.cor, bgs, C.AA, 'up')
        o['line-focus'] = o['brand-primary']
        o['content-muted'] = C.ensure('#8f8f8f', bgs, C.AA, 'up')
        o['brand-primary-subtle'] =
          'color-mix(in srgb, ' + o['brand-primary'] + ' 15%, transparent)'
      } else {
        avisos.push('O fundo escolhido é claro demais para o tema Escuro; usamos o tom calculado.')
      }
    }
    if (tema === 'claro' && m.texto) {
      o['content-primary'] = C.ensure(m.texto, d.lightBgs, C.AA, 'down')
    }
    if (String(o['brand-primary']).toLowerCase() !== String(m.cor).toLowerCase()) {
      avisos.push(
        'Cor principal ajustada de ' +
          m.cor +
          ' para ' +
          o['brand-primary'] +
          ' no tema ' +
          (tema === 'escuro' ? 'Escuro' : 'Claro') +
          ', para manter o contraste AA.',
      )
    }
    return { vars: o, avisos: avisos, fundoApp: o['bg-app'] }
  }

  /** Linhas de contraste que a tela de marca mostra ao lado das cores. */
  Cms.chipsCor = function (m) {
    return ['claro', 'escuro']
      .map(function (tema) {
        var r = Cms.tokensDe(m, tema)
        var v = r.vars
        var cor = C.ratio(v['brand-primary'], v['bg-app'])
        var btn = C.ratio(v['content-on-brand'], v['brand-fill'])
        var ok = cor >= C.AA && btn >= C.AA
        return (
          '<div><b>' +
          (tema === 'claro' ? 'Claro' : 'Escuro') +
          ':</b> cor sobre o fundo ' +
          Cms.razao(cor) +
          ' · texto do botão ' +
          Cms.razao(btn) +
          ' · <span class="' +
          (ok ? 'ok' : 'fail') +
          '">' +
          (ok ? 'AA ✓' : 'abaixo do AA') +
          '</span>' +
          r.avisos
            .map(function (a) {
              return '<div class="hint">' + ico('info', 14) + ' ' + esc(a) + '</div>'
            })
            .join('') +
          '</div>'
        )
      })
      .join('')
  }

  function estilo(m, tema) {
    var v = Cms.tokensDe(m, tema).vars
    return (
      Object.keys(v)
        .map(function (k) {
          return '--ib-' + k + ':' + v[k]
        })
        .join(';') +
      ';--pv-font:' +
      FONTES[m.fonte || 'Roboto']
    )
  }

  function logo(m) {
    return (
      '<span class="pv-logo"><span class="pv-mono">' +
      esc(m.ini) +
      '</span><span>' +
      esc(m.nome) +
      '</span></span>'
    )
  }
  var LANC = [
    ['Padaria Estrela do Sul', '− R$ 48,90'],
    ['Pix recebido · Loja Ventania', '+ R$ 1.250,00'],
    ['Energia Vale Claro', '− R$ 312,44'],
  ]
  function lancamentos() {
    return LANC.map(function (l) {
      return '<div class="pv-lanc"><span>' + esc(l[0]) + '</span><b>' + esc(l[1]) + '</b></div>'
    }).join('')
  }
  function atalhos() {
    return (
      '<div class="pv-atalhos">' +
      [
        ['pix', 'Pix'],
        ['doc', 'Boletos'],
        ['card', 'Cartões'],
        ['list', 'Extrato'],
      ]
        .map(function (a) {
          return '<div class="pv-atalho">' + ico(a[0], 22) + '<span>' + a[1] + '</span></div>'
        })
        .join('') +
      '</div>'
    )
  }
  function navWeb(on) {
    return (
      '<nav class="pv-nav" aria-hidden="true">' +
      [
        ['home', 'Início'],
        ['pix', 'Pix'],
        ['doc', 'Cobrança'],
        ['card', 'Cartões'],
        ['list', 'Extrato'],
      ]
        .map(function (n) {
          return (
            '<div class="it' +
            (n[1] === on ? ' on' : '') +
            '">' +
            ico(n[0], 20) +
            '<span>' +
            n[1] +
            '</span></div>'
          )
        })
        .join('') +
      '</nav>'
    )
  }
  function tabApp(on) {
    return (
      '<div class="pv-tab" aria-hidden="true">' +
      [
        ['home', 'Início'],
        ['pix', 'Pix'],
        ['card', 'Cartões'],
        ['user', 'Perfil'],
      ]
        .map(function (n) {
          return (
            '<div class="' +
            (n[1] === on ? 'on' : '') +
            '">' +
            ico(n[0], 22) +
            '<span>' +
            n[1] +
            '</span></div>'
          )
        })
        .join('') +
      '</div>'
    )
  }
  function aviso(d) {
    var a = d.aviso
    return (
      '<div class="pv-aviso ' +
      (a.tipo === 'atencao' ? 'atencao' : '') +
      '">' +
      ico(a.tipo === 'atencao' ? 'alert' : 'info', 18) +
      '<span>' +
      esc(a.texto) +
      '</span></div>'
    )
  }

  var PV = {}
  PV.login = function (m, c, tema) {
    var fundo = tema === 'claro' ? 'solido' : m.fundoTipo // no Claro o login é sempre branco (RN-18)
    var op = tema === 'claro' ? 1 : m.opac / 100
    var cartao =
      '<div class="cartao">' +
      logo(m) +
      '<div style="font-size:20px;line-height:24px;font-weight:700">Acesse sua conta</div>' +
      '<div class="pv-in">Agência e conta</div><div class="pv-in">Senha</div><span class="pv-btn">Entrar</span>' +
      '<span class="pv-sec" style="font-size:14px">Esqueci minha senha</span></div>'
    if (m.layout === 'dividido') {
      return (
        '<div class="pv-login l-dividido f-' +
        fundo +
        '" style="--op:' +
        op +
        '"><div class="bg"></div><div class="arte"><span>' +
        esc(m.slogan) +
        '</span></div><div class="lado">' +
        cartao +
        '</div></div>'
      )
    }
    return (
      '<div class="pv-login l-' +
      m.layout +
      ' f-' +
      fundo +
      '" style="--op:' +
      op +
      '"><div class="bg"></div>' +
      cartao +
      '</div>'
    )
  }
  PV.inicio = function (m, c, tema, d, comAviso) {
    var corpo =
      (comAviso ? aviso(d) : '') +
      '<div class="pv-saldo"><span>Saldo disponível</span><b>R$ 12.480,35</b></div>' +
      atalhos() +
      '<div>' +
      lancamentos() +
      '</div>'
    if (c === 'app') {
      return (
        '<div class="pv-main"><div class="pv-top">' +
        logo(m) +
        ico('bell', 22) +
        '</div>' +
        corpo +
        '</div>' +
        tabApp('Início')
      )
    }
    return (
      '<div class="pv-portal' +
      (c === 'tablet' ? ' tablet' : '') +
      '">' +
      navWeb('Início') +
      '<div class="pv-main"><div class="pv-top">' +
      logo(m) +
      '<span class="pv-sec">Olá, Camila</span></div>' +
      corpo +
      '</div></div>'
    )
  }
  PV.aviso = function (m, c, tema, d) {
    return PV.inicio(m, c, tema, d, true)
  }
  PV.pix = function (m, c) {
    var corpo =
      '<div style="font-size:24px;line-height:28px">Transferir com Pix</div>' +
      '<div class="pv-card sol" style="display:flex;flex-direction:column;gap:12px"><div class="pv-in">Chave do destinatário</div><div class="pv-in">Valor · R$ 0,00</div>' +
      '<div class="pv-in">Mensagem (opcional)</div><span class="pv-btn" style="align-self:flex-start">Continuar</span></div>' +
      '<div class="pv-sec" style="font-size:14px">Limite disponível hoje: R$ 5.000,00</div>'
    if (c === 'app')
      return (
        '<div class="pv-main"><div class="pv-top">' +
        logo(m) +
        '</div>' +
        corpo +
        '</div>' +
        tabApp('Pix')
      )
    return (
      '<div class="pv-portal' +
      (c === 'tablet' ? ' tablet' : '') +
      '">' +
      navWeb('Pix') +
      '<div class="pv-main"><div class="pv-top">' +
      logo(m) +
      '</div>' +
      corpo +
      '</div></div>'
    )
  }
  PV.inst = function (m, c, tema, d) {
    var bf = d.benef
      .map(function (b) {
        return (
          '<div class="pv-card">' +
          ico('check', 20) +
          '<div style="margin-top:6px;font-weight:700">' +
          esc(b) +
          '</div></div>'
        )
      })
      .join('')
    return (
      '<div class="pv-inst"><div class="pv-top" style="padding:16px 24px">' +
      logo(m) +
      '<span class="pv-btn out">Entrar</span></div>' +
      '<div class="pv-hero"><h4>' +
      esc(d.titulo) +
      '</h4><p class="pv-sec">' +
      esc(d.sub) +
      '</p><span class="pv-btn">Entrar</span></div>' +
      '<div class="pv-benef">' +
      bf +
      '</div><div class="pv-foot">' +
      esc(d.rodape) +
      '</div></div>'
    )
  }

  var DIM = { desktop: [1200, 640], tablet: [900, 620], app: [390, 780] }
  Cms.TELAS_PV = [
    ['login', 'Login'],
    ['inicio', 'Início'],
    ['pix', 'Pix'],
    ['inst', 'Institucional'],
    ['aviso', 'Aviso'],
  ]

  /** Uma prévia com moldura, na escala certa para a coluna (ver Cms.escala). */
  Cms.moldura = function (m, conteudo, tema, canal, tela, legenda, sub) {
    var ds = DIM[canal]
    var url = 'https://' + esc(sub) + '.sinergiasoft.example'
    var pv =
      '<div class="pv ' +
      (canal === 'app' ? 'pv-app' : 'pv-web') +
      '" style="' +
      estilo(m, tema) +
      '">' +
      PV[tela](m, canal, tema, conteudo) +
      '</div>'
    var quadro
    var w
    var h
    if (canal === 'app') {
      w = ds[0] + 16 + 32
      h = ds[1] + 16 + 32
      quadro =
        '<div class="pv-phone" style="width:' +
        (ds[0] + 16) +
        'px"><div class="pv-notch"></div><div class="pv-screen" style="height:' +
        ds[1] +
        'px">' +
        pv +
        '</div></div>'
    } else {
      w = ds[0] + 32
      h = ds[1] + 36 + 32
      quadro =
        '<div class="pv-browser" style="width:' +
        ds[0] +
        'px"><div class="pv-bar"><i></i><i></i><i></i><span class="pv-url">' +
        url +
        '</span></div><div class="pv-screen" style="height:' +
        ds[1] +
        'px">' +
        pv +
        '</div></div>'
    }
    return (
      '<figure style="margin:0"><figcaption class="label" style="margin-bottom:6px">' +
      esc(legenda) +
      '</figcaption>' +
      '<div class="pv-stage" data-w="' +
      w +
      '" data-h="' +
      h +
      '"><div class="pv-scale" style="width:' +
      w +
      'px">' +
      quadro +
      '</div></div></figure>'
    )
  }

  /** Ajusta a escala de cada prévia à largura da coluna. */
  Cms.escala = function () {
    var palcos = document.querySelectorAll('.pv-stage')
    for (var i = 0; i < palcos.length; i++) {
      var st = palcos[i]
      var w = +st.getAttribute('data-w')
      var h = +st.getAttribute('data-h')
      var cw = st.clientWidth
      if (!cw || !w) continue
      var k = Math.min(1, cw / w)
      st.firstChild.style.transform = 'scale(' + k + ')'
      st.style.height = Math.round(h * k) + 'px'
    }
  }
  window.addEventListener('resize', Cms.escala)

  function seg(k, itens, atual, rotulo) {
    return (
      '<div class="seg" role="group" aria-label="' +
      rotulo +
      '">' +
      itens
        .map(function (i) {
          return (
            '<button type="button" data-acao="p" data-k="' +
            k +
            '" data-v="' +
            i[0] +
            '" aria-pressed="' +
            (atual === i[0]) +
            '">' +
            i[1] +
            '</button>'
          )
        })
        .join('') +
      '</div>'
    )
  }
  var NOME_CANAL = { desktop: 'Web desktop', tablet: 'Web tablet', app: 'App' }

  /** Corpo da prévia: uma moldura, ou duas lado a lado (Publicado × Rascunho). */
  Cms.previaCorpo = function (o) {
    o = o || {}
    var p = Cms.p
    var d = Cms.d()
    var tela = o.fixaTela || p.tela
    var tema = p.tema
    var rotuloTema = tema === 'claro' ? 'Claro' : 'Escuro'
    if (p.cmp && d.pub) {
      return (
        '<div class="cmp-grid">' +
        Cms.moldura(
          d.pub,
          d.conteudoPub,
          tema,
          p.canal,
          tela,
          'Publicado · v' + d.ativa + ' · ' + rotuloTema,
          d.subPub,
        ) +
        Cms.moldura(d.marca, d.conteudo, tema, p.canal, tela, 'Rascunho · ' + rotuloTema, d.sub) +
        '</div>'
      )
    }
    return Cms.moldura(
      d.marca,
      d.conteudo,
      tema,
      p.canal,
      tela,
      'Rascunho · ' + NOME_CANAL[p.canal] + ' · ' + rotuloTema,
      d.sub,
    )
  }

  /** Bloco completo: controles e corpo. `o.fixaTela` trava a tela (ex.: Conteúdos mostra o Institucional). */
  Cms.previaHtml = function (o) {
    o = o || {}
    var p = Cms.p
    var d = Cms.d()
    var sel = o.fixaTela
      ? ''
      : '<div class="field"><label for="p-tela" class="label">Tela</label><select id="p-tela" class="select" style="width:auto" data-acao="p-sel" data-k="tela">' +
        Cms.TELAS_PV.map(function (t) {
          return (
            '<option value="' +
            t[0] +
            '"' +
            (p.tela === t[0] ? ' selected' : '') +
            '>' +
            t[1] +
            '</option>'
          )
        }).join('') +
        '</select></div>'
    var cmp = d.pub
      ? '<label class="check"><input type="checkbox" data-acao="p-cmp"' +
        (p.cmp ? ' checked' : '') +
        '> Publicado × Rascunho</label>'
      : '<span class="hint">Sem versão publicada ainda: nada a comparar.</span>'
    return (
      '<section class="previa" id="previa" data-fixa="' +
      (o.fixaTela || '') +
      '" aria-label="Pré-visualização do parceiro"><div class="previa-bar">' +
      seg(
        'canal',
        [
          ['desktop', 'Web desktop'],
          ['tablet', 'Web tablet'],
          ['app', 'App'],
        ],
        p.canal,
        'Canal',
      ) +
      seg(
        'tema',
        [
          ['claro', 'Claro'],
          ['escuro', 'Escuro'],
        ],
        p.tema,
        'Tema da prévia',
      ) +
      sel +
      cmp +
      '</div><div id="previa-corpo">' +
      Cms.previaCorpo(o) +
      '</div>' +
      '<p class="hint mt-8">Dados fictícios. O tema Claro tem fundo branco e o login é sempre branco. A prévia usa o tema do parceiro, não o do console.</p></section>'
    )
  }
})()
