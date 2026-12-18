/*
 * Casca, roteador e ações do protótipo do console do CMS.
 * Cada opção de navegação chama `Cms.iniciar(cfg)` com o seu menu e as suas rotas.
 */
;(function () {
  'use strict'
  var Cms = window.Cms
  var esc = Cms.esc
  var ico = Cms.ico
  var C = window.Cor
  var AC = (Cms.AC = {})
  var CH = (Cms.CH = {})

  function $(s, r) {
    return (r || document).querySelector(s)
  }
  Cms.hora = function () {
    var n = new Date()
    return ('0' + n.getHours()).slice(-2) + ':' + ('0' + n.getMinutes()).slice(-2)
  }
  function agora() {
    return new Date().toLocaleDateString('pt-BR') + ' ' + Cms.hora()
  }
  function blocoSemEdicao() {
    if (Cms.somenteLeitura()) {
      Cms.toast(
        'Parceiro ' +
          Cms.STATUS[Cms.parceiro().status][0].toLowerCase() +
          ': o console fica só leitura.',
      )
      return true
    }
    return false
  }

  /* ---------- Casca ---------- */
  Cms.navItem = function (rota, icone, rotulo, atual, tag) {
    return (
      '<a class="nav-item" href="#/' +
      rota +
      '"' +
      (atual ? ' aria-current="page"' : '') +
      '>' +
      ico(icone, 20) +
      '<span>' +
      rotulo +
      '</span>' +
      (tag ? '<span class="badge tag">' + tag + '</span>' : '') +
      '</a>'
    )
  }
  Cms.pintaTopo = function () {
    var cfg = Cms.cfg
    var claro = document.documentElement.getAttribute('data-theme') === 'light'
    var perfis = Object.keys(Cms.PERFIS)
      .map(function (k) {
        return (
          '<option value="' +
          k +
          '"' +
          (Cms.s.papel === k ? ' selected' : '') +
          '>' +
          Cms.PERFIS[k].rotulo +
          '</option>'
        )
      })
      .join('')
    $('#topo').innerHTML =
      '<a class="brandmark" href="index.html"><span class="mark" aria-hidden="true">S</span><span>Sinergia Soft · Console do CMS</span></a>' +
      '<span class="badge sens">' +
      esc(cfg.nomeOpcao) +
      '</span>' +
      '<a class="btn btn-ghost btn-sm" href="index.html">Comparar opções</a><span class="grow"></span>' +
      '<div class="row"><label class="label" for="ver-como">Ver como</label><select id="ver-como" class="select sm" data-acao="papel">' +
      perfis +
      '</select></div>' +
      '<div class="seg" role="group" aria-label="Tema do console"><button type="button" data-acao="tema-console" data-v="light" aria-pressed="' +
      claro +
      '">' +
      ico('sun', 14) +
      ' Claro</button><button type="button" data-acao="tema-console" data-v="dark" aria-pressed="' +
      !claro +
      '">' +
      ico('moon', 14) +
      ' Escuro</button></div>'
  }
  /** Seletor que reencontra o controle depois de a tela ser desenhada de novo (mantém o foco do teclado). */
  function seletorDe(el) {
    if (!el || !el.getAttribute) return ''
    if (el.id) return '#' + el.id
    var a = el.getAttribute('data-acao')
    if (!a) return ''
    var s = '[data-acao="' + a + '"]'
    ;['data-v', 'data-id', 'data-canal', 'data-g', 'data-k', 'data-n', 'data-campo'].forEach(
      function (k) {
        var v = el.getAttribute(k)
        if (v !== null) s += '[' + k + '="' + v + '"]'
      },
    )
    return s
  }
  Cms.render = function () {
    var cfg = Cms.cfg
    var rota = Cms.rota
    var fn = cfg.rotas[rota] || cfg.rotas[cfg.padrao]
    var area = $('#conteudo')
    var foco =
      document.activeElement && area.contains(document.activeElement)
        ? seletorDe(document.activeElement)
        : ''
    area.innerHTML = fn()
    if (foco) {
      var volta = $(foco, area)
      if (volta && volta.focus) volta.focus({ preventScroll: true })
    }
    var menu = cfg.menu ? cfg.menu(rota) : ''
    $('#menu').innerHTML = menu
    $('#menu').classList.toggle('hide', !menu)
    $('#shell').classList.toggle('no-side', !menu)
    $('#barra').innerHTML = cfg.barra && cfg.barra(rota) ? Cms.barraParceiro(cfg.barraCompacta) : ''
    Cms.pintaTopo()
    document.documentElement.style.setProperty('--barra-h', ($('#barra').offsetHeight || 0) + 'px')
    if (cfg.pos) cfg.pos(rota)
    var sp = $('.split')
    if (sp && Cms.p.cmp && Cms.d().pub) sp.classList.add('cmp')
    Cms.escala()
  }
  Cms.vaPara = function (tela) {
    var cfg = Cms.cfg
    window.location.hash = '#/' + (cfg.rotaDe ? cfg.rotaDe(tela) : tela)
  }
  function aoMudarHash() {
    var cfg = Cms.cfg
    var partes = window.location.hash.replace(/^#\/?/, '').split('/')
    var rota = partes[0] || cfg.padrao
    if (
      partes[1] &&
      Cms.PARCEIROS.some(function (p) {
        return p.id === partes[1]
      })
    ) {
      Cms.s.parceiro = partes[1]
      Cms.s.todos = false
    }
    if (cfg.antes) {
      var r = cfg.antes(rota)
      if (r && r !== rota) {
        window.location.replace('#/' + r)
        return
      }
    }
    Cms.rota = rota
    Cms.render()
    document.title = cfg.nomeOpcao + ' · Console do CMS (protótipo)'
    var h = $('#titulo')
    if (h) h.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
  Cms.iniciar = function (cfg) {
    Cms.cfg = cfg
    window.addEventListener('hashchange', aoMudarHash)
    aoMudarHash()
  }

  /* ---------- Edição do rascunho ---------- */
  Cms.editou = function () {
    var d = Cms.d()
    var f = d.fluxo
    f.verif = false
    f.rejeicao = ''
    if (f.etapa === 'aprovada') {
      f.etapa = 'rascunho'
      f.caiu = true
    } else if (f.etapa === 'revisao') {
      f.etapa = 'rascunho'
      f.cancelou = true
      Cms.parceiro().etapa = 'rascunho'
    } else if (f.etapa === 'publicada') {
      f.etapa = 'rascunho'
    }
    Cms.parceiro().rascunho = Cms.nomeAtual() + ' · hoje ' + Cms.hora()
    var t = $('#autosave')
    if (t) t.textContent = 'Salvo agora · ' + Cms.hora()
  }
  function repintaCorpo() {
    var b = $('#previa-corpo')
    var p = $('#previa')
    if (!b || !p) return
    b.innerHTML = Cms.previaCorpo({ fixaTela: p.getAttribute('data-fixa') || undefined })
    Cms.escala()
  }
  function repinta(foco) {
    var el = $('.dlg #previa') || $('#previa')
    if (!el) return
    var tmp = document.createElement('div')
    tmp.innerHTML = Cms.previaHtml({ fixaTela: el.getAttribute('data-fixa') || undefined })
    el.parentNode.replaceChild(tmp.firstChild, el)
    var sp = $('.split')
    if (sp && !$('.dlg')) sp.classList.toggle('cmp', !!Cms.p.cmp && !!Cms.d().pub)
    Cms.escala()
    if (foco) {
      var n = $(foco, $('.dlg') || document)
      if (n) n.focus()
    }
  }
  function aoEditarMarca() {
    Cms.editou()
    repintaCorpo()
    var ch = $('#chips-cor')
    if (ch) ch.innerHTML = Cms.chipsCor(Cms.d().marca)
  }

  /* ---------- Cliques ---------- */
  AC.p = function (el) {
    Cms.p[el.getAttribute('data-k')] = el.getAttribute('data-v')
    repinta(
      '[data-acao="p"][data-k="' +
        el.getAttribute('data-k') +
        '"][data-v="' +
        el.getAttribute('data-v') +
        '"]',
    )
  }
  CH['p-sel'] = function (el) {
    Cms.p.tela = el.value
    repinta('#p-tela')
  }
  CH['p-cmp'] = function (el) {
    Cms.p.cmp = el.checked
    repinta('[data-acao="p-cmp"]')
  }
  AC.aba = function (el) {
    var g = el.getAttribute('data-g')
    var v = el.getAttribute('data-v')
    Cms.s.aba[g] = v
    if (g === 'marca') Cms.p.tela = v === 'cores' ? 'inicio' : 'login'
    if (g === 'conteudos' && Cms.cfg.aoTrocarAba) Cms.cfg.aoTrocarAba(g, v)
    Cms.render()
  }
  AC.abrir = function (el) {
    var id = el.getAttribute('data-id')
    Cms.s.parceiro = id
    Cms.s.todos = false
    window.location.hash = '#/' + Cms.cfg.entrada(id) + '/' + id
  }
  AC.ir = function (el) {
    Cms.vaPara(el.getAttribute('data-tela'))
  }
  AC['seg-campo'] = function (el) {
    if (blocoSemEdicao()) return
    var k = el.getAttribute('data-campo')
    Cms.d().marca[k] = el.getAttribute('data-v')
    if (k === 'layout' || k === 'fundoTipo') Cms.p.tela = 'login'
    Cms.editou()
    Cms.render()
  }
  CH['fundo-auto'] = function (el) {
    var d = Cms.d()
    var cor = $('#f-fundo')
    d.marca.fundo = el.checked ? '' : cor ? cor.value : '#0b1220'
    aoEditarMarca()
  }
  AC.pular = function () {
    var c = $('#conteudo')
    if (c) c.focus()
  }
  AC.upload = function () {
    Cms.toast(
      'Aceitamos PNG, JPEG, WebP ou SVG seguro, até 2 MB. Nesta demonstração nada é enviado.',
    )
  }
  AC['logo-neg'] = function () {
    if (blocoSemEdicao()) return
    var m = Cms.d().marca
    m.logoNeg = m.logoNeg === false
    Cms.editou()
    Cms.render()
  }
  AC.toast = function (el) {
    Cms.toast(el.getAttribute('data-msg'))
  }
  AC['novo-parceiro'] = function () {
    Cms.toast(
      'Novo parceiro e importação do pacote são da Retaguarda (fora deste protótipo). Aqui o parceiro chega como rascunho.',
    )
  }
  AC['limpa-filtros'] = function () {
    Cms.s.busca = ''
    Cms.s.filtro = 'todos'
    Cms.render()
  }
  CH.filtro = function (el) {
    Cms.s.filtro = el.value
    $('#tbl-parceiros').innerHTML = Cms.tabelaParceiros()
  }
  CH.papel = function (el) {
    Cms.s.papel = el.value
    try {
      window.localStorage.setItem('cms-papel', el.value)
    } catch (e) {
      /* sem armazenamento: segue sem guardar */
    }
    var cfg = Cms.cfg
    if (cfg.antes) {
      var r = cfg.antes(Cms.rota)
      if (r && r !== Cms.rota) {
        Cms.rota = r
        window.location.hash = '#/' + r
        Cms.toast('Visão de ' + Cms.PERFIS[el.value].rotulo + '.')
        return
      }
    }
    Cms.render()
    var s = $('#ver-como')
    if (s) s.focus()
    Cms.toast('Visão de ' + Cms.PERFIS[el.value].rotulo + '.')
  }
  AC['tema-console'] = function (el) {
    var v = el.getAttribute('data-v')
    document.documentElement.setAttribute('data-theme', v)
    try {
      window.localStorage.setItem('cms-tema', v)
    } catch (e) {
      /* sem armazenamento: segue sem guardar */
    }
    Cms.pintaTopo()
    var b = $('[data-acao="tema-console"][data-v="' + v + '"]')
    if (b) b.focus()
  }

  /* Produtos */
  AC.prod = function (el) {
    if (blocoSemEdicao()) return
    var d = Cms.d()
    var id = el.getAttribute('data-id')
    var canal = el.getAttribute('data-canal')
    var v = el.getAttribute('data-v')
    d.prod[id][canal] = v
    d.parcOculto = d.parcOculto || {}
    if (!Cms.ehSinergia()) {
      if (v === 'oculto') d.parcOculto[id + '|' + canal] = true
      else delete d.parcOculto[id + '|' + canal]
    }
    Cms.editou()
    Cms.render()
  }
  AC['perfil-aplica'] = function () {
    if (blocoSemEdicao()) return
    var v = $('#sel-perfil').value
    Cms.d().prod = Cms.produtosDe(v)
    Cms.editou()
    Cms.render()
    Cms.toast(
      'Perfil "' +
        (v === 'completo' ? 'Completo' : 'Comercial') +
        '" aplicado como ponto de partida. Ajuste item a item.',
    )
  }

  /* Domínio */
  AC.sub = function (el) {
    var d = Cms.d()
    var v = el.value.toLowerCase().replace(/\s+/g, '')
    if (v !== el.value) el.value = v
    d.sub = v
    $('#sub-status').innerHTML = Cms.subHtml(v)
    Cms.editou()
  }
  AC.busca = function (el) {
    Cms.s.busca = el.value
    $('#tbl-parceiros').innerHTML = Cms.tabelaParceiros()
  }

  /* Avisos */
  AC['aviso-tipo'] = function (el) {
    if (blocoSemEdicao()) return
    Cms.d().conteudo.aviso.tipo = el.getAttribute('data-v')
    Cms.editou()
    Cms.render()
  }
  AC.legal = function (el) {
    var doc = el.getAttribute('data-doc')
    Cms.modal({
      titulo: 'Propor alteração · ' + doc,
      html: '<p class="sec">A mudança é um item sensível: vai para a aprovação da Sinergia antes de publicar (RN-21, RN-23).</p><div class="field mt-16"><label for="m-legal">O que muda e por quê</label><textarea id="m-legal" class="textarea" maxlength="200"></textarea></div><p class="err mt-8" id="m-err" role="alert"></p>',
      acoes: [
        { rotulo: 'Cancelar' },
        {
          rotulo: 'Pedir revisão',
          tipo: 'btn-primary',
          fn: function (box) {
            var t = box.querySelector('#m-legal').value.trim()
            if (t.length < 10) {
              box.querySelector('#m-err').textContent = 'Escreva de 10 a 200 caracteres.'
              return false
            }
            Cms.toast('Pedido enviado: ' + doc + ' aguarda a aprovação da Sinergia.')
          },
        },
      ],
    })
  }
  AC.urgente = function () {
    if (blocoSemEdicao()) return
    var d = Cms.d()
    Cms.modal({
      titulo: 'Publicar aviso urgente agora',
      larga: true,
      html:
        '<p class="sec">Aviso é item comum: publica depois da prévia, com um clique e sem revisão (RN-26). Vai ao ar só este aviso; o resto do rascunho continua em preparo.</p><div class="mt-16">' +
        Cms.previaHtml({ fixaTela: 'aviso' }) +
        '</div>',
      acoes: [
        { rotulo: 'Cancelar' },
        {
          rotulo: 'Publicar agora',
          tipo: 'btn-danger',
          fn: function () {
            var n =
              d.versoes.reduce(function (a, v) {
                return Math.max(a, v.n)
              }, 0) + 1
            d.versoes.unshift({
              n: n,
              data: agora(),
              editou: Cms.nomeAtual(),
              pediu: Cms.nomeAtual(),
              aprovou: '— (item comum, publicação rápida)',
              nota: 'Aviso urgente publicado',
            })
            d.ativa = n
            d.conteudoPub.aviso = Cms.copia(d.conteudo.aviso)
            Cms.toast('Aviso no ar (v' + n + ') em até 1 minuto.')
            Cms.render()
          },
        },
      ],
    })
    Cms.escala()
  }

  /* ---------- Fluxo de publicação ---------- */
  AC['abre-previa'] = function () {
    var d = Cms.d()
    d.fluxo.prev = true
    Cms.modal({
      titulo: 'Pré-visualização do rascunho · ' + Cms.parceiro().nome,
      larga: true,
      html: Cms.previaHtml(),
      acoes: [{ rotulo: 'Fechar', tipo: 'btn-primary' }],
      aoFechar: function () {
        Cms.render()
      },
    })
    Cms.escala()
  }
  AC.verificar = function () {
    Cms.d().fluxo.verif = true
    Cms.render()
  }
  AC.pedir = function () {
    var d = Cms.d()
    var df = Cms.diff(d)
    var sensiveis = df.filter(function (x) {
      return x.sens
    })
    var quem =
      Cms.s.papel === 'admin' ? 'a Sinergia' : 'outro operador ou administrador da Sinergia'
    Cms.modal({
      titulo: 'Pedir revisão',
      html:
        '<p>' +
        df.length +
        ' mudança(s), ' +
        sensiveis.length +
        ' sensível(is). Quem aprova: <b>' +
        quem +
        '</b>.</p>' +
        '<div class="field mt-16"><label for="m-nota">Nota de mudança (10 a 200 caracteres)</label><textarea id="m-nota" class="textarea" maxlength="200">' +
        esc(d.fluxo.nota) +
        '</textarea></div><p class="err mt-8" id="m-err" role="alert"></p>',
      acoes: [
        { rotulo: 'Cancelar' },
        {
          rotulo: 'Enviar para revisão',
          tipo: 'btn-primary',
          fn: function (box) {
            var nota = box.querySelector('#m-nota').value.trim()
            if (nota.length < 10) {
              box.querySelector('#m-err').textContent = 'A nota precisa ter de 10 a 200 caracteres.'
              return false
            }
            d.fluxo.etapa = 'revisao'
            d.fluxo.pediuPor = Cms.s.papel
            d.fluxo.nota = nota
            d.fluxo.caiu = false
            d.fluxo.cancelou = false
            Cms.parceiro().etapa = 'revisao'
            Cms.toast('Pedido enviado. Agora outra pessoa precisa aprovar.')
            Cms.render()
          },
        },
      ],
    })
  }
  AC.aprovar = function () {
    var d = Cms.d()
    if (Cms.motivoAprovar(d)) return
    d.fluxo.etapa = 'aprovada'
    d.fluxo.aprovadoPor = Cms.s.papel
    Cms.parceiro().etapa = 'rascunho'
    Cms.toast('Aprovado por ' + Cms.nomeAtual() + '. Agora é possível publicar.')
    Cms.render()
  }
  AC.rejeitar = function () {
    var d = Cms.d()
    Cms.modal({
      titulo: 'Rejeitar a revisão',
      html: '<p class="sec">O comentário é obrigatório e volta para quem pediu (RN-25).</p><div class="field mt-16"><label for="m-rej">Comentário</label><textarea id="m-rej" class="textarea" maxlength="200"></textarea></div><p class="err mt-8" id="m-err" role="alert"></p>',
      acoes: [
        { rotulo: 'Cancelar' },
        {
          rotulo: 'Rejeitar',
          tipo: 'btn-danger',
          fn: function (box) {
            var t = box.querySelector('#m-rej').value.trim()
            if (t.length < 5) {
              box.querySelector('#m-err').textContent =
                'Escreva o motivo (pelo menos 5 caracteres).'
              return false
            }
            d.fluxo.etapa = 'rascunho'
            d.fluxo.verif = false
            d.fluxo.rejeicao = t
            Cms.parceiro().etapa = 'rascunho'
            Cms.render()
          },
        },
      ],
    })
  }
  AC.publicar = function () {
    var d = Cms.d()
    var p = Cms.parceiro()
    var df = Cms.diff(d)
    Cms.modal({
      titulo: 'Publicar em ' + p.nome,
      html:
        '<p>Você vai publicar <b>' +
        df.length +
        ' mudança(s)</b> em <b>' +
        esc(p.nome) +
        '</b> (<span class="mono">https://' +
        esc(d.sub) +
        '.sinergiasoft.example</span>). Nasce uma versão imutável e ela vira a ativa.</p>' +
        '<div class="field mt-16"><label for="m-nota">Nota de mudança (10 a 200 caracteres)</label><textarea id="m-nota" class="textarea" maxlength="200">' +
        esc(d.fluxo.nota) +
        '</textarea></div>' +
        '<label class="check mt-16"><input type="checkbox" id="m-conf"> Confirmo que o parceiro é <b>' +
        esc(p.nome) +
        '</b></label><p class="err mt-8" id="m-err" role="alert"></p>',
      acoes: [
        { rotulo: 'Cancelar' },
        {
          rotulo: 'Publicar em ' + p.nome,
          tipo: 'btn-primary',
          fn: function (box) {
            var nota = box.querySelector('#m-nota').value.trim()
            if (nota.length < 10) {
              box.querySelector('#m-err').textContent = 'A nota precisa ter de 10 a 200 caracteres.'
              return false
            }
            if (!box.querySelector('#m-conf').checked) {
              box.querySelector('#m-err').textContent = 'Confirme o nome do parceiro para publicar.'
              return false
            }
            var f = d.fluxo
            var n =
              d.versoes.reduce(function (a, v) {
                return Math.max(a, v.n)
              }, 0) + 1
            d.versoes.unshift({
              n: n,
              data: agora(),
              editou: Cms.nomeAtual(),
              pediu: f.pediuPor
                ? f.pediuPor === 'admin'
                  ? p.adm
                  : Cms.PERFIS[f.pediuPor].nome
                : Cms.nomeAtual(),
              aprovou: f.aprovadoPor ? Cms.PERFIS[f.aprovadoPor].nome : '— (só itens comuns)',
              nota: nota,
            })
            d.ativa = n
            d.pub = Cms.copia(d.marca)
            d.conteudoPub = Cms.copia(d.conteudo)
            d.prodPub = Cms.copia(d.prod)
            d.subPub = d.sub
            d.fluxo = {
              etapa: 'publicada',
              prev: false,
              verif: false,
              pediuPor: null,
              nota: '',
              rejeicao: '',
            }
            p.rascunho = null
            p.etapa = 'rascunho'
            Cms.toast('Publicado: v' + n + '. Chega ao portal e ao app em até 1 minuto.')
            Cms.render()
          },
        },
      ],
    })
  }
  AC['novo-rascunho'] = function () {
    Cms.d().fluxo.etapa = 'rascunho'
    Cms.render()
  }
  AC.reset = function () {
    Cms.reinicia()
    Cms.p.cmp = false
    Cms.render()
    Cms.toast('Demonstração reiniciada para este parceiro.')
  }
  AC.restaurar = function (el) {
    var d = Cms.d()
    var n = el.getAttribute('data-n')
    Cms.modal({
      titulo: 'Restaurar a v' + n + ' como rascunho',
      html:
        '<p>Nasce um rascunho com o conteúdo da v' +
        n +
        '. Ele segue o fluxo normal: prévia, verificação e revisão. Nada muda no que está no ar.</p>',
      acoes: [
        { rotulo: 'Cancelar' },
        {
          rotulo: 'Restaurar como rascunho',
          tipo: 'btn-primary',
          fn: function () {
            d.marca = Cms.copia(d.pub || d.marca)
            d.fluxo = {
              etapa: 'rascunho',
              prev: false,
              verif: false,
              pediuPor: null,
              nota: 'Restaura a v' + n,
              rejeicao: '',
            }
            Cms.parceiro().rascunho = Cms.nomeAtual() + ' · hoje ' + Cms.hora()
            Cms.toast(
              'Rascunho criado com o conteúdo da v' +
                n +
                '. Demonstração: usa a marca publicada como base.',
            )
            Cms.render()
          },
        },
      ],
    })
  }
  AC.reverter = function (el) {
    var d = Cms.d()
    var n = +el.getAttribute('data-n')
    Cms.modal({
      titulo: 'Voltar para a v' + n + ' agora',
      html:
        '<div class="alert atencao">' +
        ico('alert', 20) +
        '<div>A versão ativa muda <b>na hora</b>, sem revisão. Use só em emergência. Nenhuma versão é apagada (RN-14).</div></div>' +
        '<div class="field mt-16"><label for="m-just">Justificativa (obrigatória)</label><textarea id="m-just" class="textarea" maxlength="200"></textarea></div><p class="err mt-8" id="m-err" role="alert"></p>',
      acoes: [
        { rotulo: 'Cancelar' },
        {
          rotulo: 'Voltar para a v' + n,
          tipo: 'btn-danger',
          fn: function (box) {
            var j = box.querySelector('#m-just').value.trim()
            if (j.length < 10) {
              box.querySelector('#m-err').textContent =
                'A justificativa precisa ter de 10 a 200 caracteres.'
              return false
            }
            d.eventos.unshift({
              quando: agora(),
              quem: Cms.nomeAtual(),
              texto:
                'Revertida: a versão ativa voltou da v' +
                d.ativa +
                ' para a v' +
                n +
                '. Motivo: ' +
                j,
            })
            d.ativa = n
            Cms.toast(
              'Versão ativa: v' + n + '. O evento "revertida" ficou no histórico e na auditoria.',
            )
            Cms.render()
          },
        },
      ],
    })
  }
  AC.comparar = function (el) {
    var d = Cms.d()
    var n = +el.getAttribute('data-n')
    var ativa = d.ativa
    if (n === ativa) {
      Cms.toast('Esta é a versão ativa. Escolha outra para comparar.')
      return
    }
    var cor = d.pub ? d.pub.cor : '#808080'
    var corN = C.over(cor, Math.max(0.35, 1 - 0.1 * Math.abs(ativa - n)), '#808080')
    var linhas = [
      [
        'Marca · Cor principal',
        '<span class="swatch" style="background:' + corN + '"></span>' + corN,
        '<span class="swatch" style="background:' + esc(cor) + '"></span>' + esc(cor),
        false,
      ],
      [
        'Conteúdos · Aviso',
        'Atendimento em horário especial no feriado.',
        esc(d.conteudoPub.aviso.texto),
        false,
      ],
      ['Produtos · Cobrança recorrente (Web)', 'Oculto', 'Liberado', true],
    ]
    Cms.modal({
      titulo: 'Comparar v' + n + ' × v' + ativa + ' (ativa)',
      larga: true,
      html:
        '<p class="hint">Comparação de exemplo: o protótipo não guarda o conteúdo de cada versão antiga. Na versão final, a prévia de cada versão também abre aqui (H15.31).</p><div class="col gap-16 mt-16">' +
        linhas
          .map(function (l) {
            return (
              '<div><div class="row-wrap" style="margin-bottom:6px"><b>' +
              l[0] +
              '</b>' +
              (l[3] ? '<span class="badge sens">' + ico('lock', 12) + 'Sensível</span>' : '') +
              '</div><div class="diff"><div class="antes"><span class="caption sec">v' +
              n +
              '</span><br>' +
              l[1] +
              '</div><div class="depois"><span class="caption sec">v' +
              ativa +
              '</span><br>' +
              l[2] +
              '</div></div></div>'
            )
          })
          .join('') +
        '</div>',
      acoes: [{ rotulo: 'Fechar', tipo: 'btn-primary' }],
    })
  }

  /* ---------- Digitação e escolha ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-acao]') : null
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return
    var f = AC[el.getAttribute('data-acao')]
    if (f && el.tagName !== 'INPUT' && el.tagName !== 'SELECT') f(el, e)
  })
  document.addEventListener('change', function (e) {
    var el = e.target
    var a = el.getAttribute && el.getAttribute('data-acao')
    if (a && CH[a]) CH[a](el, e)
  })
  document.addEventListener('input', function (e) {
    var el = e.target
    if (!el.getAttribute) return
    if (el.id && el.maxLength > 0) {
      var c = $('[data-for="' + el.id + '"]')
      if (c) c.textContent = el.value.length + '/' + el.maxLength
    }
    var d
    if (el.hasAttribute('data-campo') && el.getAttribute('data-acao') !== 'seg-campo') {
      if (blocoSemEdicao()) return
      var k = el.getAttribute('data-campo')
      var v = el.type === 'range' ? +el.value : el.value
      Cms.d().marca[k] = v
      var hex = el.id ? $('#' + el.id + '-hex') : null
      if (hex) hex.textContent = v
      if (k === 'opac') $('#f-opac-v').textContent = v + '%'
      if (k === 'fundo') {
        var chk = $('[data-acao="fundo-auto"]')
        if (chk) chk.checked = false
      }
      aoEditarMarca()
    } else if (el.hasAttribute('data-c')) {
      d = Cms.d()
      d.conteudo[el.getAttribute('data-c')] = el.value
      Cms.editou()
      repintaCorpo()
    } else if (el.hasAttribute('data-i')) {
      d = Cms.d()
      d.conteudo.benef[+el.getAttribute('data-i')] = el.value
      Cms.editou()
      repintaCorpo()
    } else if (el.hasAttribute('data-av')) {
      d = Cms.d()
      d.conteudo.aviso[el.getAttribute('data-av')] = el.value
      Cms.editou()
      repintaCorpo()
    } else {
      var a = el.getAttribute('data-acao')
      if (a === 'busca' || a === 'sub') AC[a](el)
    }
  })
})()
