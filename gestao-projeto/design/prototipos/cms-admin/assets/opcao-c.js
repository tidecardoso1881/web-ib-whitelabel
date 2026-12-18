/*
 * Opção C · Assistente em passos, como o "Monte seu banco".
 * Trilha de 7 passos: Identidade → Cores e fonte → Login e fundo → Conteúdos → Produtos e canais
 * → Domínio → Revisar e publicar. No passo 1 de um parceiro importado, cada passo vem preenchido
 * com o que o cliente escolheu e marcado "Conferir". As mesmas telas das outras opções.
 */
;(function () {
  'use strict'
  var Cms = window.Cms
  var T = Cms.telas
  var AC = Cms.AC
  var esc = Cms.esc
  var ico = Cms.ico

  var PASSOS = [
    ['identidade', 'Identidade'],
    ['cores', 'Cores e fonte'],
    ['login', 'Login e fundo'],
    ['conteudos', 'Conteúdos'],
    ['produtos', 'Produtos e canais'],
    ['dominio', 'Domínio'],
    ['publicar', 'Revisar e publicar'],
  ]
  var TELA_PREVIA = { 1: 'login', 2: 'inicio', 3: 'login' }
  var ROTA_DE = {
    marca: 'passo-1',
    conteudos: 'passo-4',
    produtos: 'passo-5',
    dominio: 'passo-6',
    publicar: 'passo-7',
  }

  function numero(rota) {
    var m = /^passo-([1-7])$/.exec(rota || '')
    return m ? +m[1] : 0
  }
  function trilha(n) {
    var d = Cms.d()
    var itens = PASSOS.map(function (p, i) {
      var k = i + 1
      var atual = k === n
      var feito = d.feitos.indexOf(k) >= 0
      var nota = atual
        ? 'Você está aqui'
        : feito
          ? 'Feito'
          : Cms.parceiro().importado
            ? 'Conferir'
            : 'Pendente'
      return (
        '<li><button type="button" class="step' +
        (feito && !atual ? ' feito' : '') +
        '" data-acao="passo" data-n="' +
        k +
        '"' +
        (atual ? ' aria-current="step"' : '') +
        '>' +
        '<span class="n">' +
        (feito && !atual ? ico('check', 14) : k) +
        '</span><span>' +
        p[1] +
        '<small>' +
        nota +
        '</small></span></button></li>'
      )
    }).join('')
    return '<nav aria-label="Passos da configuração"><ol class="stepper">' + itens + '</ol></nav>'
  }
  function rodape(n) {
    var ult = n === 7
    return (
      '<div class="wiz-nav"><div class="row-wrap"><button type="button" class="btn btn-ghost" data-acao="passo-ant"' +
      (n === 1 ? ' disabled' : '') +
      '>Voltar</button>' +
      '<a class="btn btn-ghost" href="#/parceiros">Salvar e sair</a></div>' +
      (ult
        ? '<span class="hint">Último passo: envie para revisão ou publique acima.</span>'
        : '<button type="button" class="btn btn-primary" data-acao="passo-prox">Conferido, avançar' +
          ico('chev', 18) +
          '</button>') +
      '</div>'
    )
  }
  function passo(n) {
    return function () {
      var d = Cms.d()
      d.passo = n
      var pre =
        Cms.parceiro().importado && d.feitos.indexOf(n) < 0 && n < 7
          ? '<div class="alert info" style="margin-bottom:16px">' +
            ico('info', 20) +
            '<div><b>Conferir.</b> Este passo já vem preenchido com o que o cliente escolheu no pedido (pacote de configuração). Revise e avance.</div></div>'
          : ''
      var corpo
      var cab = '<p class="caption sec" style="margin-bottom:8px">Passo ' + n + ' de 7</p>'
      if (n === 1)
        corpo = T.marca({
          grupo: 'identidade',
          titulo: 'Identidade',
          sub: 'Nome, slogan e logos do banco.',
        })
      else if (n === 2)
        corpo = T.marca({
          grupo: 'cores',
          titulo: 'Cores e fonte',
          sub: 'Cores, fonte e tema padrão. O contraste AA é conferido ao vivo.',
        })
      else if (n === 3)
        corpo = T.marca({
          grupo: 'login',
          titulo: 'Login e fundo',
          sub: 'Layout da tela de entrada, fundo e transparência do cartão.',
        })
      else if (n === 4) corpo = T.conteudos({ titulo: 'Conteúdos' })
      else if (n === 5) corpo = T.produtos({ titulo: 'Produtos e canais' })
      else if (n === 6) corpo = T.dominio({ titulo: 'Domínio' })
      else corpo = T.publicar({ titulo: 'Revisar e publicar' })
      return trilha(n) + pre + cab + corpo + rodape(n)
    }
  }
  function irPasso(n) {
    window.location.hash = '#/passo-' + Math.max(1, Math.min(7, n))
  }
  AC.passo = function (el) {
    irPasso(+el.getAttribute('data-n'))
  }
  AC['passo-ant'] = function () {
    irPasso(numero(Cms.rota) - 1)
  }
  AC['passo-prox'] = function () {
    var n = numero(Cms.rota)
    var d = Cms.d()
    if (d.feitos.indexOf(n) < 0) d.feitos.push(n)
    d.passo = Math.min(7, n + 1)
    irPasso(n + 1)
  }

  var rotas = {
    parceiros: function () {
      return T.parceiros()
    },
  }
  for (var i = 1; i <= 7; i++) rotas['passo-' + i] = passo(i)

  Cms.iniciar({
    nomeOpcao: 'Opção C · Assistente em passos',
    padrao: 'parceiros',
    entrada: function (id) {
      return 'passo-' + Cms.d(id).passo
    },
    rotaDe: function (tela) {
      return ROTA_DE[tela] || tela
    },
    antes: function (rota) {
      var n = numero(rota)
      if (n) Cms.p.tela = TELA_PREVIA[n] || Cms.p.tela
      if (rota !== 'parceiros' && !n) return 'parceiros'
      return rota
    },
    barra: function (rota) {
      return rota !== 'parceiros'
    },
    barraCompacta: true,
    menu: function () {
      return ''
    },
    rotas: rotas,
    aoTrocarAba: function (g, v) {
      void g
      void v
    },
  })
  void esc
})()
