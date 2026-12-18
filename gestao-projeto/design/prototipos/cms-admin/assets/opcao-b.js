/*
 * Opção B · Por tipo de conteúdo primeiro.
 * O menu é por tipo (Marca, Conteúdos, Produtos, Domínios, Publicações, Auditoria) e o parceiro é
 * um filtro no alto de cada tela. Com "Todos os parceiros" a tela vira uma tabela comparativa
 * (ponto forte da opção); ao escolher um parceiro, abre o mesmo editor das outras opções.
 */
;(function () {
  'use strict'
  var Cms = window.Cms
  var T = Cms.telas
  var esc = Cms.esc
  var ico = Cms.ico
  var AC = Cms.AC
  var CH = Cms.CH

  Cms.s.todos = true
  var ACOES = '<span class="sr-only">Ações</span>'

  function visiveis() {
    return Cms.PARCEIROS.filter(function (p) {
      return Cms.ehSinergia() || p.id === Cms.s.parceiro
    })
  }
  function filtro() {
    var ehS = Cms.ehSinergia()
    var opts =
      (ehS
        ? '<option value="todos"' +
          (Cms.s.todos ? ' selected' : '') +
          '>Todos os parceiros</option>'
        : '') +
      visiveis()
        .map(function (p) {
          return (
            '<option value="' +
            p.id +
            '"' +
            (!Cms.s.todos && Cms.s.parceiro === p.id ? ' selected' : '') +
            '>' +
            esc(p.nome) +
            '</option>'
          )
        })
        .join('')
    var chip = ''
    if (!Cms.s.todos) {
      var p = Cms.parceiro()
      chip =
        '<span class="row">' +
        Cms.monoLogo(p) +
        '<b>' +
        esc(p.nome) +
        '</b>' +
        Cms.badgeStatus(p.status) +
        '<span class="sec">' +
        (Cms.d().ativa ? 'v' + Cms.d().ativa : 'sem versão') +
        '</span></span>'
    }
    return (
      '<div class="row-wrap" style="margin-bottom:20px"><div class="field" style="flex-direction:row;align-items:center"><label class="label" for="sel-parceiro">Parceiro</label>' +
      '<select id="sel-parceiro" class="select" style="width:auto" data-acao="sel-parceiro">' +
      opts +
      '</select></div>' +
      chip +
      '</div>'
    )
  }
  /** Vai para o endereço; se já estiver nele, só desenha de novo (o navegador não avisa quando o hash não muda). */
  function irPara(hash) {
    if (window.location.hash === hash) Cms.render()
    else window.location.hash = hash
  }
  CH['sel-parceiro'] = function (el) {
    if (el.value === 'todos') {
      Cms.s.todos = true
      irPara('#/' + Cms.rota)
    } else {
      Cms.s.todos = false
      Cms.s.parceiro = el.value
      irPara('#/' + Cms.rota + '/' + el.value)
    }
    var s = document.getElementById('sel-parceiro')
    if (s) s.focus()
  }
  AC['abrir-em'] = function (el) {
    Cms.s.parceiro = el.getAttribute('data-id')
    Cms.s.todos = false
    irPara('#/' + el.getAttribute('data-ir') + '/' + el.getAttribute('data-id'))
  }

  function tabela(cap, cols, linhas) {
    return (
      '<div class="card pad-0"><div class="tbl-wrap"><table class="tbl"><caption class="sr-only">' +
      cap +
      '</caption><thead><tr>' +
      cols
        .map(function (c) {
          return '<th scope="col">' + c + '</th>'
        })
        .join('') +
      '</tr></thead><tbody>' +
      linhas.join('') +
      '</tbody></table></div></div>'
    )
  }
  function abrir(p, ir, rotulo) {
    return (
      '<button type="button" class="btn btn-secondary btn-sm" data-acao="abrir-em" data-id="' +
      p.id +
      '" data-ir="' +
      ir +
      '">' +
      rotulo +
      '</button>'
    )
  }
  function nomeCel(p) {
    return '<td><div class="row">' + Cms.monoLogo(p) + '<b>' + esc(p.nome) + '</b></div></td>'
  }
  function areaDiff(d, area) {
    return Cms.diff(d).filter(function (x) {
      return x.area === area || x.area === 'Tudo'
    }).length
  }
  function etiqueta(n, textoIgual) {
    return n
      ? '<span class="badge info"><span class="dot"></span>' + n + ' mudança(s) no rascunho</span>'
      : '<span class="muted">' + textoIgual + '</span>'
  }

  /* Visões comparativas, com "Todos os parceiros" */
  var CRUZ = {}
  CRUZ.marca = function () {
    return (
      Cms.cabeca(
        'Marca · todos os parceiros',
        'Compare a marca de cada parceiro e abra o editor de um deles.',
      ) +
      tabela(
        'Marca por parceiro',
        ['Parceiro', 'Cor principal', 'Fonte', 'Rascunho', 'Status', ACOES],
        visiveis().map(function (p) {
          var d = Cms.d(p.id)
          return (
            '<tr>' +
            nomeCel(p) +
            '<td><span class="swatch" style="background:' +
            esc(d.marca.cor) +
            '"></span><span class="mono">' +
            esc(d.marca.cor) +
            '</span></td><td>' +
            esc(d.marca.fonte) +
            '</td><td>' +
            etiqueta(areaDiff(d, 'Marca'), 'Igual ao publicado') +
            '</td><td>' +
            Cms.badgeStatus(p.status) +
            '</td><td class="num">' +
            abrir(p, 'marca', 'Editar') +
            '</td></tr>'
          )
        }),
      )
    )
  }
  CRUZ.conteudos = function () {
    return (
      Cms.cabeca(
        'Conteúdos · todos os parceiros',
        'Estado da página institucional, dos avisos, da ajuda e dos textos legais.',
      ) +
      tabela(
        'Conteúdos por parceiro',
        ['Parceiro', 'Institucional', 'Aviso', 'Ajuda', 'Textos legais', ACOES],
        visiveis().map(function (p) {
          var d = Cms.d(p.id)
          return (
            '<tr>' +
            nomeCel(p) +
            '<td>' +
            etiqueta(areaDiff(d, 'Conteúdos'), 'Igual ao publicado') +
            '</td><td>' +
            (d.ativa
              ? 'No ar até ' + esc(d.conteudoPub.aviso.fim)
              : '<span class="muted">Sem publicação</span>') +
            '</td><td>3 categorias</td><td>Vigente desde 12/03/2026</td><td class="num">' +
            abrir(p, 'conteudos', 'Editar') +
            '</td></tr>'
          )
        }),
      )
    )
  }
  CRUZ.produtos = function () {
    var s = Cms.s
    var rec = s.mxRec || ''
    var est = s.mxEst || ''
    var linhas = visiveis().filter(function (p) {
      if (!rec || !est) return true
      return Cms.d(p.id).prod[rec].web === est
    })
    var cel = function (d, id) {
      var v = d.prod[id].web
      var cls = v === 'liberado' ? 'sucesso' : v === 'cadeado' ? 'atencao' : ''
      return (
        '<td class="c"><span class="badge ' +
        cls +
        '"><span class="dot"></span>' +
        Cms.ROT_PROD[v] +
        '</span></td>'
      )
    }
    return (
      Cms.cabeca(
        'Produtos · todos os parceiros',
        'Veja e compare o que cada parceiro enxerga na web. Aqui a opção B brilha: ação em lote.',
      ) +
      '<div class="row-wrap" style="margin-bottom:16px"><div class="field"><label for="mx-rec">Recurso</label><select id="mx-rec" class="select" style="width:auto" data-acao="mx-rec"><option value="">Todos</option>' +
      Cms.RECURSOS.map(function (r) {
        return (
          '<option value="' +
          r.id +
          '"' +
          (rec === r.id ? ' selected' : '') +
          '>' +
          esc(r.nome) +
          '</option>'
        )
      }).join('') +
      '</select></div>' +
      '<div class="field"><label for="mx-est">Estado</label><select id="mx-est" class="select" style="width:auto" data-acao="mx-est"><option value="">Qualquer</option><option value="liberado"' +
      (est === 'liberado' ? ' selected' : '') +
      '>Liberado</option><option value="cadeado"' +
      (est === 'cadeado' ? ' selected' : '') +
      '>Cadeado</option><option value="oculto"' +
      (est === 'oculto' ? ' selected' : '') +
      '>Oculto</option></select></div>' +
      '<button type="button" class="btn btn-secondary" style="align-self:flex-end" data-acao="toast" data-msg="Ação em lote (exemplo): você marcaria vários parceiros e alteraria um recurso de uma vez. Cada parceiro continua precisando da aprovação de outra pessoa, porque produtos são itens sensíveis (RN-21).">Como seria uma ação em lote</button></div>' +
      (linhas.length
        ? tabela(
            'Produtos por parceiro, canal web',
            ['Parceiro']
              .concat(
                Cms.RECURSOS.map(function (r) {
                  return esc(r.nome)
                }),
              )
              .concat([ACOES]),
            linhas.map(function (p) {
              var d = Cms.d(p.id)
              return (
                '<tr>' +
                nomeCel(p) +
                Cms.RECURSOS.map(function (r) {
                  return cel(d, r.id)
                }).join('') +
                '<td class="num">' +
                abrir(p, 'produtos', 'Editar') +
                '</td></tr>'
              )
            }),
          )
        : '<div class="card empty">Nenhum parceiro com esse recurso nesse estado.</div>') +
      '<p class="hint mt-16">Colunas: estado do recurso pai no canal web. O app só publica quando existir.</p>'
    )
  }
  CH['mx-rec'] = function (el) {
    Cms.s.mxRec = el.value
    if (el.value && !Cms.s.mxEst) Cms.s.mxEst = 'liberado'
    Cms.render()
    document.getElementById('mx-rec').focus()
  }
  CH['mx-est'] = function (el) {
    Cms.s.mxEst = el.value
    Cms.render()
    document.getElementById('mx-est').focus()
  }
  CRUZ.dominio = function () {
    return (
      Cms.cabeca(
        'Domínios · todos os parceiros',
        'Endereço de cada parceiro e mudanças de subdomínio em andamento.',
      ) +
      tabela(
        'Domínios por parceiro',
        [
          'Parceiro',
          'Subdomínio publicado',
          'Mudança pendente',
          'Domínio próprio',
          'Status',
          ACOES,
        ],
        visiveis().map(function (p) {
          var d = Cms.d(p.id)
          return (
            '<tr>' +
            nomeCel(p) +
            '<td class="mono">' +
            esc(d.subPub) +
            '.sinergiasoft.example</td><td>' +
            (d.sub !== d.subPub
              ? '<span class="badge atencao"><span class="dot"></span>' + esc(d.sub) + '</span>'
              : '<span class="muted">Nenhuma</span>') +
            '</td><td><span class="muted">Fase 3</span></td><td>' +
            Cms.badgeStatus(p.status) +
            '</td><td class="num">' +
            abrir(p, 'dominio', 'Editar') +
            '</td></tr>'
          )
        }),
      )
    )
  }
  CRUZ.publicar = function () {
    var ps = visiveis()
    var fila = ps.filter(function (p) {
      return p.etapa === 'revisao'
    })
    return (
      Cms.cabeca(
        'Publicações · todos os parceiros',
        'Fila de revisão e últimas versões de cada parceiro.',
      ) +
      '<section class="card pad-0" aria-labelledby="h-fila"><div style="padding:20px 20px 0"><h2 id="h-fila">Fila de revisão</h2></div>' +
      (fila.length
        ? tabela(
            'Aguardando revisão',
            ['Parceiro', 'Pedido de', 'Rascunho', ACOES],
            fila.map(function (p) {
              var pf = Cms.d(p.id).fluxo.pediuPor
              var quem = pf && pf !== 'admin' ? Cms.PERFIS[pf].nome : p.adm
              return (
                '<tr>' +
                nomeCel(p) +
                '<td>' +
                esc(quem) +
                '</td><td>' +
                esc(p.rascunho || '') +
                '</td><td class="num">' +
                abrir(p, 'publicar', 'Revisar') +
                '</td></tr>'
              )
            }),
          )
        : '<div class="empty">Nada aguardando revisão.</div>') +
      '</section>' +
      '<section class="mt-24"><h2 style="margin-bottom:12px">Última versão de cada parceiro</h2>' +
      tabela(
        'Última versão',
        ['Parceiro', 'Versão ativa', 'Quando', 'Nota', ACOES],
        ps.map(function (p) {
          var d = Cms.d(p.id)
          var v = d.versoes[0]
          return (
            '<tr>' +
            nomeCel(p) +
            '<td>' +
            (d.ativa ? 'v' + d.ativa : '<span class="muted">Nenhuma</span>') +
            '</td><td>' +
            (v ? esc(v.data) : '—') +
            '</td><td>' +
            (v ? esc(v.nota) : '—') +
            '</td><td class="num">' +
            abrir(p, 'publicar', 'Histórico') +
            '</td></tr>'
          )
        }),
      ) +
      '</section>'
    )
  }

  function tipo(nome, rota) {
    return function () {
      var ehS = Cms.ehSinergia()
      if (ehS && Cms.s.todos && CRUZ[nome]) return filtro() + CRUZ[nome]()
      var tela = nome === 'dominio' ? T.dominio : T[nome]
      var titulo = {
        marca: 'Marca',
        conteudos: 'Conteúdos',
        produtos: 'Produtos',
        dominio: 'Domínios',
        publicar: 'Publicações',
      }[nome]
      return filtro() + tela({ titulo: titulo })
    }
  }
  var ITENS = [
    ['parceiros', 'users', 'Parceiros'],
    ['marca', 'palette', 'Marca'],
    ['conteudos', 'file', 'Conteúdos'],
    ['produtos', 'grid', 'Produtos'],
    ['dominio', 'globe', 'Domínios'],
    ['publicar', 'send', 'Publicações'],
    ['auditoria', 'shield', 'Auditoria'],
  ]

  Cms.iniciar({
    nomeOpcao: 'Opção B · Por tipo de conteúdo',
    padrao: 'marca',
    entrada: function () {
      return 'marca'
    },
    antes: function (rota) {
      if (!Cms.ehSinergia()) Cms.s.todos = false
      return rota
    },
    barra: function () {
      return false
    },
    menu: function (rota) {
      var fila = Cms.PARCEIROS.filter(function (p) {
        return p.etapa === 'revisao'
      }).length
      return (
        '<h2>Tipo de conteúdo</h2>' +
        ITENS.map(function (i) {
          return Cms.navItem(
            i[0],
            i[1],
            i[2],
            rota === i[0],
            i[0] === 'publicar' && fila ? String(fila) : '',
          )
        }).join('')
      )
    },
    rotas: {
      parceiros: function () {
        return T.parceiros()
      },
      marca: tipo('marca'),
      conteudos: tipo('conteudos'),
      produtos: tipo('produtos'),
      dominio: tipo('dominio'),
      publicar: tipo('publicar'),
      auditoria: function () {
        return (
          filtro() +
          T.fora(
            'Auditoria',
            'Quem fez o quê, quando e de onde, em todos os parceiros (Sinergia) ou só no seu (parceiro). Exportar também fica registrado (RN-47, RN-48).',
            'Fase 1b',
          )
        )
      },
    },
  })
  void ico
})()
