/*
 * Telas do console do CMS. As três opções de navegação usam estas mesmas telas (critério b do
 * cartão): muda só a casca (menu, barra, passos) e a ordem em que se chega a elas.
 * Lista de parceiros · Visão geral · Marca (editor + prévia) · Conteúdos · Produtos e canais ·
 * Domínio · Publicações (fluxo, revisão e histórico de versões).
 */
;(function () {
  'use strict'
  var C = window.Cor
  var Cms = window.Cms
  var esc = Cms.esc
  var ico = Cms.ico
  var T = (Cms.telas = {})

  function dis() {
    return Cms.somenteLeitura() ? ' disabled' : ''
  }
  function contraCor(hex) {
    return C.readable(hex, '#071f1e')
  }
  Cms.badgeStatus = function (st) {
    var s = Cms.STATUS[st]
    return '<span class="badge ' + s[1] + '"><span class="dot"></span>' + s[0] + '</span>'
  }
  function sens() {
    return (
      '<span class="badge sens" title="Exige a aprovação de outra pessoa">' +
      ico('lock', 12) +
      'Sensível</span>'
    )
  }
  function monoLogo(p) {
    // Neutro de propósito: no console a marca do parceiro só aparece nas prévias e nas amostras de dado (RN-05).
    return '<span class="mono-logo" aria-hidden="true">' + esc(p.ini) + '</span>'
  }
  Cms.monoLogo = monoLogo
  function cabeca(titulo, sub, acoes) {
    return (
      '<div class="page-head"><div><h1 id="titulo" tabindex="-1">' +
      esc(titulo) +
      '</h1>' +
      (sub ? '<p>' + sub + '</p>' : '') +
      '</div>' +
      (acoes ? '<div class="row-wrap">' + acoes + '</div>' : '') +
      '</div>'
    )
  }
  Cms.cabeca = cabeca
  function abas(grupo, itens, atual) {
    return (
      '<div class="tabs" role="group" aria-label="Seções da tela">' +
      itens
        .map(function (i) {
          return (
            '<button type="button" data-acao="aba" data-g="' +
            grupo +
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
  function seg(acao, extra, itens, atual, rotulo, off) {
    return (
      '<div class="seg" role="group" aria-label="' +
      rotulo +
      '">' +
      itens
        .map(function (i) {
          return (
            '<button type="button" data-acao="' +
            acao +
            '" ' +
            extra +
            ' data-v="' +
            i[0] +
            '" aria-pressed="' +
            (atual === i[0]) +
            '"' +
            (off ? ' disabled' : '') +
            '>' +
            i[1] +
            '</button>'
          )
        })
        .join('') +
      '</div>'
    )
  }
  function contador(id, max, valor) {
    return (
      '<span class="hint" data-for="' + id + '">' + String(valor).length + '/' + max + '</span>'
    )
  }
  function aviso(tipo, html) {
    return (
      '<div class="alert ' +
      tipo +
      '" role="status">' +
      ico(
        tipo === 'erro' || tipo === 'atencao' ? 'alert' : tipo === 'sucesso' ? 'check' : 'info',
        20,
      ) +
      '<div>' +
      html +
      '</div></div>'
    )
  }
  function leitura() {
    return Cms.somenteLeitura()
      ? '<div class="mt-8"></div>' +
          aviso(
            'atencao',
            '<b>Console só leitura.</b> O parceiro está ' +
              Cms.STATUS[Cms.parceiro().status][0].toLowerCase() +
              ': nada pode ser alterado até a Sinergia reativar (RN-45).',
          )
      : ''
  }

  /* ---------- Barra fixa do parceiro (RN-06) ---------- */
  Cms.barraParceiro = function (compacta) {
    var p = Cms.parceiro()
    var d = Cms.d()
    var rasc = p.rascunho ? 'Rascunho aberto · ' + esc(p.rascunho) : 'Sem rascunho aberto'
    return (
      '<div class="pbar" role="region" aria-label="Parceiro em edição">' +
      monoLogo(p) +
      '<span class="nome">' +
      esc(p.nome) +
      '</span>' +
      Cms.badgeStatus(p.status) +
      '<div class="info"><span>' +
      (d.ativa ? 'Versão ativa v' + d.ativa : 'Sem versão publicada') +
      '</span><span>' +
      rasc +
      '</span>' +
      (compacta ? '' : '<span class="mono">' + esc(d.subPub) + '.sinergiasoft.example</span>') +
      '</div>' +
      (Cms.ehSinergia()
        ? '<a class="btn btn-ghost btn-sm" style="margin-left:auto" href="#/parceiros">Trocar parceiro</a>'
        : '') +
      '</div>'
    )
  }

  /* ---------- Lista de parceiros ---------- */
  Cms.tabelaParceiros = function () {
    var s = Cms.s
    var ehS = Cms.ehSinergia()
    var lista = Cms.PARCEIROS.filter(function (p) {
      if (!ehS && p.id !== s.parceiro) return false
      if (s.filtro !== 'todos' && p.status !== s.filtro) return false
      var q = (s.busca || '').toLowerCase()
      return !q || (p.nome + ' ' + p.sub).toLowerCase().indexOf(q) >= 0
    })
    if (!lista.length) {
      return (
        '<div class="empty">' +
        ico('search', 28) +
        '<p class="mt-8"><b>Nenhum parceiro encontrado.</b></p><p>Mude a busca ou o filtro de status.</p><button type="button" class="btn btn-secondary btn-sm mt-16" data-acao="limpa-filtros">Limpar filtros</button></div>'
      )
    }
    var linhas = lista
      .map(function (p) {
        var d = Cms.d(p.id)
        var pend =
          p.etapa === 'revisao'
            ? '<span class="badge atencao"><span class="dot"></span>Aguardando revisão</span>'
            : '<span class="muted">—</span>'
        var acao = p.importado
          ? '<button type="button" class="btn btn-primary btn-sm" data-acao="abrir" data-id="' +
            p.id +
            '" data-ir="entrada">Configurar</button>'
          : '<button type="button" class="btn btn-secondary btn-sm" data-acao="abrir" data-id="' +
            p.id +
            '" data-ir="entrada">Abrir</button>'
        return (
          '<tr><td><div class="row">' +
          monoLogo(p) +
          '<div><b>' +
          esc(p.nome) +
          '</b></div></div></td>' +
          '<td class="mono">' +
          esc(d.subPub) +
          '</td><td>' +
          Cms.badgeStatus(p.status) +
          '</td>' +
          '<td>' +
          (d.ativa ? 'v' + d.ativa : '<span class="muted">Nenhuma</span>') +
          '</td>' +
          '<td>' +
          (p.rascunho ? esc(p.rascunho) : '<span class="muted">Sem rascunho</span>') +
          '</td><td>' +
          pend +
          '</td>' +
          '<td class="num">' +
          acao +
          '</td></tr>'
        )
      })
      .join('')
    return (
      '<div class="tbl-wrap"><table class="tbl"><caption class="sr-only">Parceiros</caption><thead><tr><th scope="col">Parceiro</th><th scope="col">Subdomínio</th><th scope="col">Status</th><th scope="col">Versão ativa</th><th scope="col">Rascunho</th><th scope="col">Revisão</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead><tbody>' +
      linhas +
      '</tbody></table></div>'
    )
  }
  T.parceiros = function (o) {
    o = o || {}
    var s = Cms.s
    var ehS = Cms.ehSinergia()
    var filtros = [
      ['todos', 'Todos os status'],
      ['ativo', 'Ativo'],
      ['implantacao', 'Em implantação'],
      ['suspenso', 'Suspenso'],
      ['encerrado', 'Encerrado'],
    ]
    var novo = ehS
      ? '<button type="button" class="btn btn-primary" data-acao="novo-parceiro">' +
        ico('plus', 18) +
        'Novo parceiro</button>'
      : ''
    var acima = ehS
      ? '<div class="row-wrap" style="margin-bottom:16px"><div class="field grow" style="max-width:360px"><label for="busca">Buscar parceiro</label><input id="busca" class="input" type="search" placeholder="Nome ou subdomínio" data-acao="busca" value="' +
        esc(s.busca) +
        '"></div>' +
        '<div class="field"><label for="filtro">Status</label><select id="filtro" class="select" style="width:auto" data-acao="filtro">' +
        filtros
          .map(function (f) {
            return (
              '<option value="' +
              f[0] +
              '"' +
              (s.filtro === f[0] ? ' selected' : '') +
              '>' +
              f[1] +
              '</option>'
            )
          })
          .join('') +
        '</select></div></div>'
      : aviso(
          'info',
          'Você é administrador de um parceiro: vê só o seu (RN-03). Quem é da Sinergia vê a lista completa.',
        )
    return (
      cabeca(
        ehS ? 'Parceiros' : 'Seu parceiro',
        ehS
          ? 'Escolha o parceiro para configurar. Novos parceiros nascem na Retaguarda e chegam aqui como rascunho.'
          : '',
        novo,
      ) +
      acima +
      '<div class="card pad-0" id="tbl-parceiros">' +
      Cms.tabelaParceiros() +
      '</div>' +
      '<p class="hint mt-16">Novo parceiro e importação do pacote acontecem na Retaguarda; o CMS só referencia o ID do parceiro (RN-02).</p>'
    )
  }

  /* ---------- Visão geral (opção A) ---------- */
  T.visao = function () {
    var d = Cms.d()
    var p = Cms.parceiro()
    var df = Cms.diff(d)
    var qtdSens = df.filter(function (x) {
      return x.sens
    }).length
    var primeiro = !d.ativa
    var passos = primeiro
      ? '<section class="card mt-16" aria-labelledby="h-prim"><h2 id="h-prim">Primeira configuração</h2><p class="sec">Este parceiro ainda não foi publicado. O assistente de 7 passos (opção C) já traz o que o cliente escolheu no pedido, marcado como "Conferir".</p>' +
        '<div class="row mt-16"><progress max="7" value="' +
        d.feitos.length +
        '" aria-label="Passos concluídos"></progress><span class="label" style="white-space:nowrap">' +
        d.feitos.length +
        ' de 7</span></div>' +
        '<div class="mt-16"><a class="btn btn-primary" href="opcao-c-assistente.html#/passo-' +
        d.passo +
        '/' +
        p.id +
        '">Continuar do passo ' +
        d.passo +
        '</a> <span class="hint">abre a opção C</span></div></section>'
      : '<section class="card mt-16" aria-labelledby="h-prim"><h2 id="h-prim">Assistente de primeira configuração</h2><p class="sec">Concluído. Para rever a trilha de 7 passos, abra a opção C.</p><div class="mt-16"><a class="btn btn-ghost btn-sm" href="opcao-c-assistente.html#/passo-1/' +
        p.id +
        '">Rever o assistente</a></div></section>'
    var mudou = df.length
      ? '<ul style="margin:0;padding-left:20px">' +
        df
          .slice(0, 5)
          .map(function (x) {
            return (
              '<li>' + esc(x.area) + ' · ' + esc(x.rotulo) + (x.sens ? ' ' + sens() : '') + '</li>'
            )
          })
          .join('') +
        '</ul>' +
        (df.length > 5 ? '<p class="hint mt-8">e mais ' + (df.length - 5) + ' mudanças</p>' : '')
      : '<p class="sec">O rascunho está igual ao que está no ar.</p>'
    return (
      cabeca('Visão geral', 'Resumo de ' + esc(p.nome) + '.') +
      leitura() +
      '<div class="grid-4 mt-16"><div class="card"><div class="label sec">Status</div><div class="mt-8">' +
      Cms.badgeStatus(p.status) +
      '</div></div>' +
      '<div class="card"><div class="label sec">Versão ativa</div><div class="mt-8" style="font-size:24px;line-height:28px">' +
      (d.ativa ? 'v' + d.ativa : '—') +
      '</div></div>' +
      '<div class="card"><div class="label sec">Rascunho</div><div class="mt-8">' +
      (p.rascunho ? esc(p.rascunho) : 'Sem rascunho') +
      '</div></div>' +
      '<div class="card"><div class="label sec">Pendências de aprovação</div><div class="mt-8" style="font-size:24px;line-height:28px">' +
      (p.etapa === 'revisao' ? 1 : 0) +
      '</div></div></div>' +
      '<div class="grid-2 mt-16"><section class="card" aria-labelledby="h-mud"><h2 id="h-mud">O que mudou no rascunho</h2>' +
      mudou +
      '<div class="row-wrap mt-16"><a class="btn btn-secondary btn-sm" href="#/publicar">Ir para Publicações</a>' +
      (qtdSens
        ? '<span class="hint">' +
          qtdSens +
          ' item(ns) sensível(is): precisam de outra pessoa.</span>'
        : '') +
      '</div></section>' +
      passos +
      '</div>'
    )
  }

  /* ---------- Marca ---------- */
  var GRUPOS = [
    ['identidade', 'Identidade'],
    ['cores', 'Cores e fonte'],
    ['login', 'Login e fundo'],
  ]
  Cms.GRUPOS_MARCA = GRUPOS
  function campoTexto(id, rotulo, valor, campo, max, extra) {
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      rotulo +
      '</label><input id="' +
      id +
      '" class="input" type="text" maxlength="' +
      max +
      '" value="' +
      esc(valor) +
      '" data-campo="' +
      campo +
      '"' +
      dis() +
      '>' +
      '<div class="row between">' +
      (extra || '<span></span>') +
      contador(id, max, valor) +
      '</div></div>'
    )
  }
  function campoCor(id, rotulo, valor, campo, dica) {
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      rotulo +
      '</label><div class="row"><input id="' +
      id +
      '" type="color" value="' +
      esc(valor) +
      '" data-campo="' +
      campo +
      '"' +
      dis() +
      '><output class="mono" id="' +
      id +
      '-hex">' +
      esc(valor) +
      '</output></div>' +
      (dica ? '<span class="hint">' + dica + '</span>' : '') +
      '</div>'
    )
  }
  function logoCard(rotulo, tipo, m) {
    var fundo =
      tipo === 'neg'
        ? 'background:var(--neutral-950);color:var(--neutral-0)'
        : 'background:' + esc(m.cor) + ';color:' + contraCor(m.cor)
    var falta = tipo === 'neg' && m.logoNeg === false
    var amostra = falta
      ? '<div class="amostra" style="border:1px dashed var(--ib-line-control)"><span class="caption">Sem arquivo</span></div>'
      : '<div class="amostra" style="' +
        fundo +
        '">' +
        (tipo === 'sim' ? esc(m.ini) : esc(m.nome.split(' ').slice(-1)[0])) +
        '</div>'
    return (
      '<div class="logo-card">' +
      amostra +
      '<div class="grow"><div class="label">' +
      rotulo +
      '</div><div class="hint">PNG, JPEG, WebP ou SVG seguro · até 2 MB</div>' +
      '<div class="row-wrap mt-8"><button type="button" class="btn btn-secondary btn-sm" data-acao="upload"' +
      dis() +
      '>' +
      ico('upload', 16) +
      'Trocar</button>' +
      (tipo === 'neg'
        ? '<button type="button" class="btn btn-ghost btn-sm" data-acao="logo-neg"' +
          dis() +
          '>' +
          (falta ? 'Restaurar' : 'Remover (teste)') +
          '</button>'
        : '') +
      '</div></div></div>'
    )
  }
  function editorMarca(g) {
    var d = Cms.d()
    var m = d.marca
    if (g === 'identidade') {
      return (
        '<div class="col gap-16">' +
        campoTexto(
          'f-nome',
          'Nome do banco ' + sens(),
          m.nome,
          'nome',
          40,
          '<span class="hint">Mudar o nome pede a aprovação de outra pessoa.</span>',
        ) +
        campoTexto('f-slogan', 'Slogan', m.slogan, 'slogan', 60) +
        '<div class="field"><span class="label">Logos</span><div class="col gap-8">' +
        logoCard('Logo', 'nor', m) +
        logoCard('Logo negativo (fundo escuro)', 'neg', m) +
        logoCard('Símbolo', 'sim', m) +
        '</div></div>' +
        '<div class="alert info">' +
        ico('info', 20) +
        '<div>Favicon, ícone do app e imagem de abertura do app entram na fase 2.</div></div></div>'
      )
    }
    if (g === 'cores') {
      var auto = !m.fundo
      return (
        '<div class="col gap-16"><div class="grid-2">' +
        campoCor('f-cor', 'Cor principal', m.cor, 'cor') +
        campoCor('f-sec', 'Cor secundária', m.sec, 'sec') +
        '</div><div class="grid-2">' +
        '<div>' +
        campoCor('f-fundo', 'Fundo do tema Escuro', m.fundo || '#0b1220', 'fundo') +
        '<label class="check mt-8"><input type="checkbox" data-acao="fundo-auto"' +
        (auto ? ' checked' : '') +
        dis() +
        '> Calcular a partir da cor principal</label></div>' +
        campoCor('f-texto', 'Cor do texto no tema Claro', m.texto, 'texto') +
        '</div>' +
        '<div class="card flat" style="padding:12px 16px"><div class="label" style="margin-bottom:8px">Contraste (mínimo AA = 4,5:1)</div><div class="chips-cor" id="chips-cor">' +
        Cms.chipsCor(m) +
        '</div></div>' +
        '<div class="grid-2"><div class="field"><label for="f-fonte">Fonte</label><select id="f-fonte" class="select" data-campo="fonte"' +
        dis() +
        '>' +
        Cms.FONTES.map(function (f) {
          return '<option' + (m.fonte === f ? ' selected' : '') + '>' + f + '</option>'
        }).join('') +
        '</select><span class="hint">A prévia mostra a fonte se ela estiver instalada neste computador; senão, usa a do sistema.</span></div>' +
        '<div class="field"><span class="label">Tema padrão</span>' +
        seg(
          'seg-campo',
          'data-campo="temaPadrao"',
          [
            ['claro', 'Claro'],
            ['escuro', 'Escuro'],
          ],
          m.temaPadrao,
          'Tema padrão',
          Cms.somenteLeitura(),
        ) +
        '</div></div></div>'
      )
    }
    return (
      '<div class="col gap-16"><div class="field"><span class="label">Layout da tela de login</span>' +
      seg(
        'seg-campo',
        'data-campo="layout"',
        [
          ['centro', 'Centralizado'],
          ['dividido', 'Dividido'],
          ['lateral', 'Lateral'],
        ],
        m.layout,
        'Layout do login',
        Cms.somenteLeitura(),
      ) +
      '</div>' +
      '<div class="field"><span class="label">Fundo</span>' +
      seg(
        'seg-campo',
        'data-campo="fundoTipo"',
        [
          ['solido', 'Sólido'],
          ['degrade', 'Degradê'],
          ['imagem', 'Imagem'],
        ],
        m.fundoTipo,
        'Fundo do login',
        Cms.somenteLeitura(),
      ) +
      (m.fundoTipo === 'imagem'
        ? '<div class="row-wrap mt-8"><button type="button" class="btn btn-secondary btn-sm" data-acao="upload"' +
          dis() +
          '>' +
          ico('upload', 16) +
          'Trocar imagem</button></div>'
        : '') +
      '</div>' +
      '<div class="field"><label for="f-opac">Transparência do cartão de login: <output id="f-opac-v">' +
      m.opac +
      '%</output></label><input id="f-opac" type="range" min="0" max="100" step="5" value="' +
      m.opac +
      '" data-campo="opac"' +
      dis() +
      '><span class="hint">0% deixa o cartão transparente; 100% deixa sólido. Sobre imagem, abaixo de 50% o texto pode perder contraste (a verificação avisa).</span></div>' +
      '<div class="alert info">' +
      ico('info', 20) +
      '<div>No tema Claro o login é sempre branco (RN-18). Troque a prévia para Escuro para ver o fundo.</div></div></div>'
    )
  }
  T.marca = function (o) {
    o = o || {}
    var s = Cms.s
    var g = o.grupo || s.aba.marca || 'identidade'
    var tabs = o.grupo ? '' : abas('marca', GRUPOS, g)
    var titulo = o.titulo || 'Marca'
    return (
      cabeca(
        titulo,
        o.sub ||
          'Edite o rascunho e veja a prévia ao lado. Nada muda no que está no ar até publicar (RN-12).',
        '<span class="hint" id="autosave">Rascunho salvo automaticamente</span>',
      ) +
      leitura() +
      '<div class="mt-16"></div>' +
      tabs +
      '<div class="split" id="split-marca"><div class="editor" id="editor-marca">' +
      editorMarca(g) +
      '</div>' +
      Cms.previaHtml() +
      '</div>'
    )
  }

  /* ---------- Conteúdos ---------- */
  var ABAS_CONT = [
    ['inst', 'Institucional'],
    ['avisos', 'Avisos'],
    ['ajuda', 'Ajuda'],
    ['legais', 'Textos legais'],
  ]
  function contInst() {
    var c = Cms.d().conteudo
    return (
      '<div class="split"><div class="col gap-16">' +
      '<div class="field"><label for="c-titulo">Título</label><input id="c-titulo" class="input" maxlength="60" value="' +
      esc(c.titulo) +
      '" data-c="titulo"' +
      dis() +
      '><div class="row between"><span></span>' +
      contador('c-titulo', 60, c.titulo) +
      '</div></div>' +
      '<div class="field"><label for="c-sub">Subtítulo</label><textarea id="c-sub" class="textarea" maxlength="140" data-c="sub"' +
      dis() +
      '>' +
      esc(c.sub) +
      '</textarea><div class="row between"><span class="hint">Só formatação simples: negrito, lista e link.</span>' +
      contador('c-sub', 140, c.sub) +
      '</div></div>' +
      '<div class="field"><span class="label">Benefícios</span>' +
      c.benef
        .map(function (b, i) {
          return (
            '<div class="row" style="margin-bottom:8px"><label class="sr-only" for="c-b' +
            i +
            '">Benefício ' +
            (i + 1) +
            '</label><input id="c-b' +
            i +
            '" class="input" maxlength="30" value="' +
            esc(b) +
            '" data-i="' +
            i +
            '"' +
            dis() +
            '>' +
            contador('c-b' + i, 30, b) +
            '</div>'
          )
        })
        .join('') +
      '</div>' +
      '<div class="field"><label for="c-rodape">Rodapé</label><input id="c-rodape" class="input" maxlength="120" value="' +
      esc(c.rodape) +
      '" data-c="rodape"' +
      dis() +
      '><div class="row between"><span></span>' +
      contador('c-rodape', 120, c.rodape) +
      '</div></div>' +
      '<div class="alert info">' +
      ico('info', 20) +
      '<div>O botão "Entrar" leva ao login do parceiro. A página institucional em si é do épico Comercial e Institucional; aqui só se edita o conteúdo.</div></div></div>' +
      Cms.previaHtml({ fixaTela: 'inst' }) +
      '</div>'
    )
  }
  function contAvisos() {
    var a = Cms.d().conteudo.aviso
    return (
      '<div class="split"><div class="col gap-16"><div class="card pad-0"><div class="tbl-wrap"><table class="tbl"><caption class="sr-only">Avisos</caption><thead><tr><th scope="col">Aviso</th><th scope="col">Tipo</th><th scope="col">Período</th><th scope="col">Estado</th></tr></thead><tbody><tr><td>' +
      esc(a.texto.slice(0, 48)) +
      '…</td><td>' +
      (a.tipo === 'atencao' ? 'Atenção' : 'Informação') +
      '</td><td>' +
      esc(a.inicio) +
      ' a ' +
      esc(a.fim) +
      '</td><td><span class="badge info"><span class="dot"></span>Em rascunho</span></td></tr></tbody></table></div></div>' +
      '<div class="field"><label for="a-texto">Texto do aviso</label><textarea id="a-texto" class="textarea" maxlength="160" data-av="texto"' +
      dis() +
      '>' +
      esc(a.texto) +
      '</textarea><div class="row between"><span></span>' +
      contador('a-texto', 160, a.texto) +
      '</div></div>' +
      '<div class="field"><span class="label">Tipo</span>' +
      seg(
        'aviso-tipo',
        '',
        [
          ['info', 'Informação'],
          ['atencao', 'Atenção'],
        ],
        a.tipo,
        'Tipo do aviso',
        Cms.somenteLeitura(),
      ) +
      '</div>' +
      '<div class="grid-2"><div class="field"><label for="a-ini">Início</label><input id="a-ini" class="input" type="date" value="' +
      esc(a.inicio) +
      '" data-av="inicio"' +
      dis() +
      '></div><div class="field"><label for="a-fim">Fim</label><input id="a-fim" class="input" type="date" value="' +
      esc(a.fim) +
      '" data-av="fim"' +
      dis() +
      '></div></div>' +
      '<div class="grid-2"><div class="field"><label for="a-lugar">Onde aparece</label><select id="a-lugar" class="select" data-av="lugar"' +
      dis() +
      '><option value="portal"' +
      (a.lugar === 'portal' ? ' selected' : '') +
      '>Portal (depois do login)</option><option value="login"' +
      (a.lugar === 'login' ? ' selected' : '') +
      '>Tela de login</option></select></div><div class="field"><label for="a-canal">Canal</label><select id="a-canal" class="select" data-av="canal"' +
      dis() +
      '>' +
      ['web e app', 'só web', 'só app']
        .map(function (c) {
          return '<option' + (a.canal === c ? ' selected' : '') + '>' + c + '</option>'
        })
        .join('') +
      '</select></div></div>' +
      '<div class="row-wrap"><button type="button" class="btn btn-danger" data-acao="urgente"' +
      dis() +
      '>Publicar agora (aviso urgente)</button><span class="hint">Prévia e um clique, sem revisão (RN-26). O período acaba sozinho na data fim.</span></div></div>' +
      Cms.previaHtml({ fixaTela: 'aviso' }) +
      '</div>'
    )
  }
  function contAjuda() {
    var cats = [
      ['Pix', ['Como cadastrar uma chave?', 'Qual o limite por transferência?']],
      ['Cobrança', ['Como emitir um boleto?', 'Quando o pagamento aparece no extrato?']],
      ['Cartões', ['Como bloquear um cartão?']],
    ]
    return (
      '<div class="col gap-16" style="max-width:760px">' +
      cats
        .map(function (c) {
          return (
            '<details class="card"' +
            (c[0] === 'Pix' ? ' open' : '') +
            '><summary class="label" style="cursor:pointer;min-height:32px;display:flex;align-items:center">' +
            c[0] +
            ' · ' +
            c[1].length +
            ' pergunta(s)</summary><ul style="margin:12px 0 0;padding-left:20px">' +
            c[1]
              .map(function (q) {
                return '<li style="margin-bottom:6px">' + q + '</li>'
              })
              .join('') +
            '</ul></details>'
          )
        })
        .join('') +
      '<div class="row-wrap"><button type="button" class="btn btn-secondary" data-acao="toast" data-msg="Nova pergunta: abriria o editor de pergunta e resposta (fora deste protótipo)."' +
      dis() +
      '>' +
      ico('plus', 18) +
      'Adicionar pergunta</button><span class="hint">Canais de suporte (telefone, e-mail, horário) ficam no fim desta tela, na versão final.</span></div></div>'
    )
  }
  function contLegais() {
    var docs = [
      ['Termos de uso', 'v4', '12/03/2026'],
      ['Política de privacidade', 'v3', '12/03/2026'],
      ['SAC', 'v2', '05/09/2026'],
      ['Ouvidoria', 'v2', '05/09/2026'],
    ]
    return (
      '<div class="col gap-16">' +
      aviso(
        'atencao',
        '<b>Textos legais e contatos oficiais são itens sensíveis.</b> O parceiro propõe; a Sinergia aprova (RN-21, RN-23).',
      ) +
      '<div class="card pad-0"><div class="tbl-wrap"><table class="tbl"><caption class="sr-only">Textos legais</caption><thead><tr><th scope="col">Documento</th><th scope="col">Versão</th><th scope="col">Vigente desde</th><th scope="col">Tipo</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead><tbody>' +
      docs
        .map(function (x) {
          return (
            '<tr><td>' +
            x[0] +
            '</td><td>' +
            x[1] +
            '</td><td>' +
            x[2] +
            '</td><td>' +
            sens() +
            '</td><td class="num"><button type="button" class="btn btn-secondary btn-sm" data-acao="legal" data-doc="' +
            x[0] +
            '"' +
            dis() +
            '>Propor alteração</button></td></tr>'
          )
        })
        .join('') +
      '</tbody></table></div></div></div>'
    )
  }
  T.conteudos = function (o) {
    o = o || {}
    var a = o.aba || Cms.s.aba.conteudos || 'inst'
    var corpo =
      a === 'inst'
        ? contInst()
        : a === 'avisos'
          ? contAvisos()
          : a === 'ajuda'
            ? contAjuda()
            : contLegais()
    return (
      cabeca(
        o.titulo || 'Conteúdos',
        'Página institucional, avisos, ajuda e textos legais do parceiro.',
      ) +
      leitura() +
      '<div class="mt-16"></div>' +
      abas('conteudos', ABAS_CONT, a) +
      corpo
    )
  }

  /* ---------- Produtos e canais ---------- */
  var ROT_PROD = { liberado: 'Liberado', cadeado: 'Cadeado', oculto: 'Oculto' }
  Cms.ROT_PROD = ROT_PROD
  Cms.efetivo = function (d, id, canal, pai) {
    var v = d.prod[id][canal]
    if (pai && d.prod[pai][canal] !== 'liberado') return d.prod[pai][canal]
    return v
  }
  function celulaProd(d, id, canal, pai) {
    var v = d.prod[id][canal]
    var ef = Cms.efetivo(d, id, canal, pai)
    var ro = Cms.somenteLeitura()
    var ehS = Cms.ehSinergia()
    var forcado = pai && d.prod[pai][canal] !== 'liberado'
    var chave = id + '|' + canal
    var extra = 'data-id="' + id + '" data-canal="' + canal + '"'
    if (forcado)
      return (
        '<span class="badge"><span class="dot"></span>' + ROT_PROD[ef] + ' (pelo item pai)</span>'
      )
    if (ehS)
      return seg(
        'prod',
        extra,
        [
          ['liberado', 'Liberado'],
          ['cadeado', 'Cadeado'],
          ['oculto', 'Oculto'],
        ],
        v,
        'Estado de ' + id + ' no canal ' + canal,
        ro,
      )
    d.parcOculto = d.parcOculto || {}
    if (v === 'liberado' || d.parcOculto[chave])
      return seg(
        'prod',
        extra,
        [
          ['liberado', 'Visível'],
          ['oculto', 'Oculto'],
        ],
        v,
        'Visibilidade de ' + id + ' no canal ' + canal,
        ro,
      )
    return (
      '<span class="badge sens">' +
      ico('lock', 12) +
      ROT_PROD[v] +
      ' · definido pela Sinergia</span>'
    )
  }
  T.produtos = function (o) {
    o = o || {}
    var d = Cms.d()
    var ehS = Cms.ehSinergia()
    var linhas = ''
    Cms.RECURSOS.forEach(function (r) {
      linhas +=
        '<tr class="tree-row pai"><th scope="row" style="text-align:left;font-weight:700">' +
        esc(r.nome) +
        '</th><td>' +
        celulaProd(d, r.id, 'web') +
        '</td><td>' +
        celulaProd(d, r.id, 'app') +
        '</td></tr>'
      r.filhos.forEach(function (f) {
        linhas +=
          '<tr class="tree-row filho"><th scope="row" style="text-align:left;font-weight:400">' +
          esc(f[1]) +
          '</th><td>' +
          celulaProd(d, f[0], 'web', r.id) +
          '</td><td>' +
          celulaProd(d, f[0], 'app', r.id) +
          '</td></tr>'
      })
    })
    var topo = ehS
      ? '<div class="row-wrap"><div class="field"><label for="sel-perfil">Perfil pronto</label><select id="sel-perfil" class="select" style="width:auto"><option value="completo">Completo</option><option value="comercial">Comercial</option></select></div><button type="button" class="btn btn-secondary" data-acao="perfil-aplica"' +
        dis() +
        ' style="align-self:flex-end">Aplicar como ponto de partida</button></div>'
      : aviso(
          'info',
          'A Sinergia define o que cada recurso é; você só pode <b>ocultar</b> o que está liberado, nunca ampliar (RN-29).',
        )
    return (
      cabeca(
        o.titulo || 'Produtos e canais',
        'Cada recurso é Liberado, Cadeado ou Oculto, por canal. Bloquear o pai bloqueia os filhos (RN-28).',
        sens() + '',
      ) +
      leitura() +
      '<div class="alert atencao mt-16" role="status">' +
      ico('lock', 20) +
      '<div><b>Toda mudança aqui é sensível.</b> Ao pedir revisão, outra pessoa precisa aprovar (RN-21). A proteção real do recurso bloqueado fica no BFF; o CMS decide só o que aparece (RN-30).</div></div>' +
      '<div class="grid-3 mt-16"><div class="card"><h3>Liberado</h3><p class="detail sec mt-8">O cliente usa normalmente.</p></div><div class="card"><h3>Cadeado</h3><p class="detail sec mt-8">Aparece com cadeado: "Disponível na versão completa".</p></div><div class="card"><h3>Oculto</h3><p class="detail sec mt-8">Não aparece para o cliente.</p></div></div>' +
      '<div class="mt-16">' +
      topo +
      '</div>' +
      '<div class="card pad-0 mt-16"><div class="tbl-wrap"><table class="tbl"><caption class="sr-only">Recursos por canal</caption><thead><tr><th scope="col">Recurso</th><th scope="col">Web</th><th scope="col">App <span class="badge" style="margin-left:6px">Em preparação</span></th></tr></thead><tbody>' +
      linhas +
      '</tbody></table></div></div>' +
      '<p class="hint mt-16">O canal App só publica quando o app existir (RN-31); até lá dá para configurar. Nomes de recursos são ilustrativos (registro de 48 recursos do IB).</p>'
    )
  }

  /* ---------- Domínio ---------- */
  Cms.subStatus = function (v, d) {
    if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(v))
      return ['erro', 'Use de 3 a 30 letras minúsculas, números e hífen (não nas pontas).']
    if (Cms.RESERVADOS.indexOf(v) >= 0) return ['erro', '"' + v + '" é reservado pela plataforma.']
    var uso = Cms.PARCEIROS.filter(function (p) {
      return Cms.d(p.id).subPub === v && p.id !== d.id
    })[0]
    if (uso) return ['erro', 'Já está em uso por outro parceiro.']
    return ['sucesso', 'Livre. Endereço final: https://' + v + '.sinergiasoft.example']
  }
  Cms.subHtml = function (v) {
    var d = Cms.d()
    var st = Cms.subStatus(v, d)
    var troca =
      v !== d.subPub
        ? '<div class="mt-8"></div>' +
          aviso(
            'atencao',
            'Trocar o subdomínio publicado é <b>sensível</b>: o endereço antigo (<span class="mono">' +
              esc(d.subPub) +
              '</span>) redireciona por 90 dias (RN-33).',
          )
        : ''
    return (
      '<div class="alert ' +
      (st[0] === 'erro' ? 'erro' : 'sucesso') +
      '">' +
      ico(st[0] === 'erro' ? 'alert' : 'check', 20) +
      '<div>' +
      esc(st[1]) +
      '</div></div>' +
      troca
    )
  }
  T.dominio = function (o) {
    o = o || {}
    var d = Cms.d()
    return (
      cabeca(o.titulo || 'Domínio', 'O endereço de entrada do parceiro.', sens()) +
      leitura() +
      '<div class="grid-2 mt-16"><section class="card" aria-labelledby="h-sub"><h2 id="h-sub">Subdomínio</h2><div class="field"><label for="f-sub">Endereço do parceiro</label><div class="row"><input id="f-sub" class="input mono" style="max-width:240px" value="' +
      esc(d.sub) +
      '" data-acao="sub" maxlength="30" autocomplete="off"' +
      (Cms.ehSinergia() ? dis() : ' disabled') +
      '><span class="mono">.sinergiasoft.example</span></div></div>' +
      '<div class="mt-16" id="sub-status" aria-live="polite">' +
      Cms.subHtml(d.sub) +
      '</div>' +
      (Cms.ehSinergia()
        ? ''
        : '<p class="hint mt-8">Só a Sinergia define o domínio e o subdomínio.</p>') +
      '<p class="hint mt-16">O operador confere se o nome lembra um banco conhecido (risco de golpe). Reservados: ' +
      Cms.RESERVADOS.join(', ') +
      '.</p></section>' +
      '<section class="card" aria-labelledby="h-prop"><h2 id="h-prop">Domínio próprio <span class="badge" style="margin-left:6px">Fase 3</span></h2><p class="sec">O parceiro poderá usar o próprio domínio, depois de provar a posse por registro de DNS e de o certificado ser emitido (RN-34). Se falhar, o subdomínio continua no ar.</p>' +
      '<div class="row-wrap mt-16"><span class="badge"><span class="dot"></span>Aguardando</span><span class="badge sucesso"><span class="dot"></span>Validado</span><span class="badge erro"><span class="dot"></span>Com erro</span></div><div class="field mt-16"><label for="f-prop">Domínio</label><input id="f-prop" class="input" placeholder="banco.exemplo.com.br" disabled></div></section></div>'
    )
  }

  /* ---------- Mudanças do rascunho (antes × depois) ---------- */
  var CAMPOS = [
    ['nome', 'Nome do banco', true, ''],
    ['slogan', 'Slogan', false, ''],
    ['cor', 'Cor principal', false, 'cor'],
    ['sec', 'Cor secundária', false, 'cor'],
    ['fundo', 'Fundo do tema Escuro', false, 'cor'],
    ['texto', 'Cor do texto no Claro', false, 'cor'],
    ['fonte', 'Fonte', false, ''],
    ['temaPadrao', 'Tema padrão', false, 'tema'],
    ['layout', 'Layout do login', false, 'layout'],
    ['fundoTipo', 'Fundo do login', false, 'fundo'],
    ['opac', 'Transparência do cartão', false, 'pct'],
  ]
  var LAYOUTS = { centro: 'Centralizado', dividido: 'Dividido', lateral: 'Lateral' }
  var FUNDOS = { solido: 'Sólido', degrade: 'Degradê', imagem: 'Imagem' }
  function fmt(tipo, v) {
    if (v === undefined || v === null) return '—'
    if (tipo === 'cor')
      return v
        ? '<span class="swatch" style="background:' + esc(v) + '"></span>' + esc(v)
        : 'Calculado'
    if (tipo === 'tema') return v === 'claro' ? 'Claro' : 'Escuro'
    if (tipo === 'layout') return LAYOUTS[v] || esc(v)
    if (tipo === 'fundo') return FUNDOS[v] || esc(v)
    if (tipo === 'pct') return esc(v) + '%'
    return v === '' ? '—' : esc(v)
  }
  function nomeRecurso(id) {
    var achou = id
    Cms.RECURSOS.forEach(function (r) {
      if (r.id === id) achou = r.nome
      r.filhos.forEach(function (f) {
        if (f[0] === id) achou = f[1]
      })
    })
    return achou
  }
  Cms.diff = function (d) {
    var out = []
    if (!d.pub) {
      return [
        {
          area: 'Tudo',
          rotulo: 'Primeira publicação',
          antes: '—',
          depois: 'Marca vinda do pacote, textos, produtos e subdomínio ' + esc(d.sub),
          sens: true,
        },
      ]
    }
    CAMPOS.forEach(function (c) {
      var a = d.pub[c[0]]
      var b = d.marca[c[0]]
      if (String(a == null ? '' : a) !== String(b == null ? '' : b))
        out.push({
          area: 'Marca',
          rotulo: c[1],
          antes: fmt(c[3], a),
          depois: fmt(c[3], b),
          sens: c[2],
        })
    })
    ;[
      ['titulo', 'Título institucional'],
      ['sub', 'Subtítulo institucional'],
      ['rodape', 'Rodapé'],
    ].forEach(function (c) {
      if (d.conteudo[c[0]] !== d.conteudoPub[c[0]])
        out.push({
          area: 'Conteúdos',
          rotulo: c[1],
          antes: esc(d.conteudoPub[c[0]]),
          depois: esc(d.conteudo[c[0]]),
          sens: false,
        })
    })
    if (d.conteudo.benef.join('|') !== d.conteudoPub.benef.join('|'))
      out.push({
        area: 'Conteúdos',
        rotulo: 'Benefícios',
        antes: esc(d.conteudoPub.benef.join(' · ')),
        depois: esc(d.conteudo.benef.join(' · ')),
        sens: false,
      })
    ;['texto', 'tipo', 'inicio', 'fim', 'lugar'].forEach(function (k) {
      if (
        d.conteudo.aviso[k] !== d.conteudoPub.aviso[k] &&
        !out.some(function (x) {
          return x.rotulo === 'Aviso'
        })
      )
        out.push({
          area: 'Conteúdos',
          rotulo: 'Aviso',
          antes: esc(d.conteudoPub.aviso.texto),
          depois: esc(d.conteudo.aviso.texto),
          sens: false,
        })
    })
    Object.keys(d.prod).forEach(function (id) {
      ;['web', 'app'].forEach(function (canal) {
        if (d.prod[id][canal] !== d.prodPub[id][canal])
          out.push({
            area: 'Produtos',
            rotulo: nomeRecurso(id) + ' · ' + (canal === 'web' ? 'Web' : 'App'),
            antes: ROT_PROD[d.prodPub[id][canal]],
            depois: ROT_PROD[d.prod[id][canal]],
            sens: true,
          })
      })
    })
    if (d.sub !== d.subPub)
      out.push({
        area: 'Domínio',
        rotulo: 'Subdomínio',
        antes: esc(d.subPub) + '.sinergiasoft.example',
        depois: esc(d.sub) + '.sinergiasoft.example',
        sens: true,
      })
    return out
  }
  Cms.verifica = function (d) {
    var erros = []
    var avisos = []
    if (!d.marca.nome.trim()) erros.push(['O nome do banco está vazio.', 'marca'])
    if (d.marca.logoNeg === false)
      erros.push(['Falta o logo negativo (obrigatório para o tema Escuro).', 'marca'])
    if (!d.conteudo.titulo.trim())
      erros.push(['O título da página institucional está vazio.', 'conteudos'])
    var st = Cms.subStatus(d.sub, d)
    if (st[0] === 'erro') erros.push(['Subdomínio: ' + st[1], 'dominio'])
    ;['claro', 'escuro'].forEach(function (t) {
      Cms.tokensDe(d.marca, t).avisos.forEach(function (a) {
        avisos.push([a, 'marca'])
      })
    })
    if (d.marca.fundoTipo === 'imagem' && d.marca.opac < 50)
      avisos.push([
        'O cartão de login está muito transparente sobre a imagem: o texto pode perder contraste.',
        'marca',
      ])
    if (d.marca.slogan.length > 45)
      avisos.push(['O slogan é longo e pode quebrar em duas linhas no app.', 'marca'])
    return { erros: erros, avisos: avisos }
  }

  /* ---------- Publicações: fluxo, revisão, histórico ---------- */
  var ETAPAS = [
    'Rascunho',
    'Pré-visualização',
    'Verificação',
    'Em revisão',
    'Aprovada',
    'Publicada',
  ]
  function etapaIdx(d) {
    var f = d.fluxo
    if (f.etapa === 'publicada') return 5
    if (f.etapa === 'aprovada') return 4
    if (f.etapa === 'revisao') return 3
    if (f.verif) return 2
    if (f.prev) return 1
    return 0
  }
  function listaDiff(df) {
    if (!df.length)
      return (
        '<div class="empty">' +
        ico('check', 28) +
        '<p class="mt-8"><b>O rascunho é igual ao que está no ar.</b></p><p>Edite a marca, os conteúdos, os produtos ou o domínio para criar mudanças.</p></div>'
      )
    return (
      '<div class="col gap-16">' +
      df
        .map(function (x) {
          return (
            '<div><div class="row-wrap" style="margin-bottom:6px"><b>' +
            esc(x.area) +
            ' · ' +
            esc(x.rotulo) +
            '</b>' +
            (x.sens ? sens() : '') +
            '</div><div class="diff"><div class="antes"><span class="caption sec">Antes (no ar)</span><br>' +
            x.antes +
            '</div><div class="depois"><span class="caption sec">Depois (rascunho)</span><br>' +
            x.depois +
            '</div></div></div>'
          )
        })
        .join('') +
      '</div>'
    )
  }
  Cms.motivoAprovar = function (d) {
    var f = d.fluxo
    var papel = Cms.s.papel
    if (papel === 'admin') return 'Item sensível: só a Sinergia aprova (RN-21).'
    if (f.pediuPor === papel) return 'Quem pediu a revisão não aprova a própria mudança (RN-23).'
    return ''
  }
  function acoesFluxo(d) {
    var f = d.fluxo
    var df = Cms.diff(d)
    var temSens = df.some(function (x) {
      return x.sens
    })
    var ro = Cms.somenteLeitura()
    var nomeP = Cms.parceiro().nome
    var h = ''
    if (f.etapa === 'publicada') {
      return (
        aviso(
          'sucesso',
          '<b>Publicado.</b> A versão v' +
            d.ativa +
            ' está no ar e chega ao portal e ao app em até 1 minuto, sem derrubar quem está logado (RN-16).',
        ) +
        '<div class="mt-16"><button type="button" class="btn btn-secondary" data-acao="novo-rascunho">Começar um novo rascunho</button></div>'
      )
    }
    if (f.rejeicao)
      h +=
        aviso('erro', '<b>Revisão rejeitada.</b> Comentário: ' + esc(f.rejeicao)) +
        '<div class="mt-8"></div>'
    if (f.cancelou)
      h +=
        aviso(
          'atencao',
          '<b>O pedido de revisão foi cancelado</b> porque o rascunho foi editado depois dele. Peça a revisão de novo.',
        ) + '<div class="mt-8"></div>'
    if (f.caiu)
      h +=
        aviso(
          'atencao',
          '<b>A aprovação caiu</b> porque o rascunho foi editado depois dela (RN-25). Peça a revisão de novo.',
        ) + '<div class="mt-8"></div>'
    if (!df.length) return h + '<p class="sec">Sem mudanças para publicar.</p>'
    if (f.etapa === 'revisao') {
      var motivo = Cms.motivoAprovar(d)
      var quem = f.pediuPor ? Cms.PERFIS[f.pediuPor].nome : '—'
      return (
        h +
        aviso(
          'info',
          '<b>Em revisão.</b> Pedido de <b>' +
            esc(f.pediuPor === 'admin' ? Cms.parceiro().adm : quem) +
            '</b>' +
            (f.nota ? ': "' + esc(f.nota) + '"' : '') +
            '. Itens sensíveis: ' +
            (f.pediuPor === 'admin'
              ? 'a Sinergia aprova.'
              : 'outro operador ou administrador aprova.'),
        ) +
        '<div class="row-wrap mt-16"><button type="button" class="btn btn-primary" data-acao="aprovar"' +
        (motivo ? ' disabled aria-describedby="why-ap"' : '') +
        '>Aprovar</button><button type="button" class="btn btn-danger" data-acao="rejeitar"' +
        (Cms.ehSinergia() ? '' : ' disabled') +
        '>Rejeitar…</button>' +
        (motivo
          ? '<span class="hint" id="why-ap">' +
            esc(motivo) +
            ' Use "Ver como" para trocar de perfil.</span>'
          : '') +
        '</div>'
      )
    }
    var passos = '<div class="row-wrap">'
    passos +=
      '<button type="button" class="btn btn-secondary" data-acao="abre-previa">' +
      ico('eye', 18) +
      (f.prev ? 'Rever a pré-visualização' : '1 · Abrir a pré-visualização') +
      '</button>'
    passos +=
      '<button type="button" class="btn btn-secondary" data-acao="verificar"' +
      (f.prev && !ro ? '' : ' disabled') +
      '>' +
      ico('check', 18) +
      '2 · Verificar</button>'
    var res = f.verif ? Cms.verifica(d) : null
    var ok = res && !res.erros.length
    if (f.etapa === 'aprovada') {
      passos +=
        '<button type="button" class="btn btn-primary" data-acao="publicar"' +
        (ro ? ' disabled' : '') +
        '>3 · Publicar…</button>'
    } else if (!temSens) {
      passos +=
        '<button type="button" class="btn btn-primary" data-acao="publicar"' +
        (ok && !ro ? '' : ' disabled') +
        '>3 · Publicar…</button>'
    } else {
      passos +=
        '<button type="button" class="btn btn-primary" data-acao="pedir"' +
        (ok && !ro ? '' : ' disabled') +
        '>3 · Pedir revisão…</button>'
    }
    passos += '</div>'
    var regra = temSens
      ? aviso(
          'atencao',
          '<b>Este rascunho tem item sensível</b> (' +
            df
              .filter(function (x) {
                return x.sens
              })
              .map(function (x) {
                return esc(x.rotulo)
              })
              .slice(0, 3)
              .join(', ') +
            '). Precisa da aprovação de outra pessoa antes de publicar (RN-21, RN-24).',
        )
      : aviso(
          'info',
          'Só itens comuns: quem tem permissão publica direto, depois de abrir a prévia (RN-22).',
        )
    var verif = ''
    if (res) {
      verif =
        '<div class="mt-16"><h3 style="margin-bottom:8px">Verificação automática</h3>' +
        (res.erros.length
          ? res.erros
              .map(function (e) {
                return (
                  '<div class="alert erro" style="margin-bottom:8px">' +
                  ico('alert', 20) +
                  '<div><b>Erro (bloqueia).</b> ' +
                  esc(e[0]) +
                  ' <button type="button" class="btn btn-ghost btn-sm" data-acao="ir" data-tela="' +
                  e[1] +
                  '">Ir para o campo</button></div></div>'
                )
              })
              .join('')
          : '<div class="alert sucesso" style="margin-bottom:8px">' +
            ico('check', 20) +
            '<div>Nenhum erro.</div></div>') +
        res.avisos
          .map(function (a) {
            return (
              '<div class="alert atencao" style="margin-bottom:8px">' +
              ico('alert', 20) +
              '<div><b>Aviso (não bloqueia).</b> ' +
              esc(a[0]) +
              '</div></div>'
            )
          })
          .join('') +
        '</div>'
    }
    return (
      h +
      regra +
      '<div class="mt-16"></div>' +
      passos +
      verif +
      '<p class="hint mt-16">Parceiro: <b>' +
      esc(nomeP) +
      '</b>. A confirmação de publicar repete o nome (RN-06).</p>'
    )
  }
  function tabelaVersoes(d) {
    var ehS = Cms.ehSinergia()
    var ro = Cms.somenteLeitura()
    if (!d.versoes.length)
      return (
        '<div class="empty">' +
        ico('layers', 28) +
        '<p class="mt-8"><b>Nenhuma versão publicada ainda.</b></p><p>A primeira publicação cria a v1.</p></div>'
      )
    return (
      '<div class="tbl-wrap"><table class="tbl"><caption class="sr-only">Histórico de versões</caption><thead><tr><th scope="col">Versão</th><th scope="col">Data</th><th scope="col">Editou</th><th scope="col">Pediu</th><th scope="col">Aprovou</th><th scope="col">Nota de mudança</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead><tbody>' +
      d.versoes
        .map(function (v) {
          var ativa = v.n === d.ativa
          return (
            '<tr' +
            (ativa ? ' class="ativa"' : '') +
            '><td><b>v' +
            v.n +
            '</b> ' +
            (ativa ? '<span class="badge sucesso"><span class="dot"></span>Ativa</span>' : '') +
            '</td><td>' +
            esc(v.data) +
            '</td><td>' +
            esc(v.editou) +
            '</td><td>' +
            esc(v.pediu) +
            '</td><td>' +
            esc(v.aprovou) +
            '</td><td>' +
            esc(v.nota) +
            '</td>' +
            '<td class="num"><div class="row-wrap" style="justify-content:flex-end"><button type="button" class="btn btn-ghost btn-sm" data-acao="comparar" data-n="' +
            v.n +
            '">Comparar</button>' +
            (ativa || ro
              ? ''
              : '<button type="button" class="btn btn-secondary btn-sm" data-acao="restaurar" data-n="' +
                v.n +
                '">Restaurar como rascunho</button>') +
            (ativa || !ehS || ro
              ? ''
              : '<button type="button" class="btn btn-danger btn-sm" data-acao="reverter" data-n="' +
                v.n +
                '">Voltar para esta versão</button>') +
            '</div></td></tr>'
          )
        })
        .join('') +
      '</tbody></table></div>'
    )
  }
  Cms.tabelaVersoes = tabelaVersoes
  T.publicar = function (o) {
    o = o || {}
    var d = Cms.d()
    var idx = etapaIdx(d)
    var df = Cms.diff(d)
    var fluxo =
      '<ol class="flow" aria-label="Etapas do fluxo editorial">' +
      ETAPAS.map(function (e, i) {
        return (
          '<li' +
          (i === idx ? ' aria-current="step"' : '') +
          (i < idx ? ' class="feito"' : '') +
          '>' +
          (i < idx ? ico('check', 14) : '') +
          e +
          '</li>'
        )
      }).join('') +
      '</ol>'
    var eventos = d.eventos.length
      ? '<ul class="timeline mt-16">' +
        d.eventos
          .map(function (e) {
            return (
              '<li><b>' +
              esc(e.quando) +
              '</b> · ' +
              esc(e.quem) +
              '<br><span class="sec">' +
              esc(e.texto) +
              '</span></li>'
            )
          })
          .join('') +
        '</ul>'
      : '<p class="hint mt-16">Nenhum desfazer registrado. Desfazer move a versão ativa e nunca apaga versões (RN-14).</p>'
    return (
      cabeca(
        o.titulo || 'Publicações',
        'Rascunho, revisão e publicação, com o histórico de versões.',
        '<button type="button" class="btn btn-ghost btn-sm" data-acao="reset">Recomeçar a demonstração</button>',
      ) +
      leitura() +
      '<section class="card mt-16" aria-labelledby="h-fluxo"><h2 id="h-fluxo">Fluxo do rascunho</h2>' +
      fluxo +
      '<div class="mt-16">' +
      acoesFluxo(d) +
      '</div></section>' +
      '<section class="card mt-16" aria-labelledby="h-diff"><h2 id="h-diff">O que mudou · antes × depois</h2>' +
      listaDiff(df) +
      '</section>' +
      '<section class="card pad-0 mt-16" aria-labelledby="h-hist"><div style="padding:20px 20px 0"><h2 id="h-hist">Histórico de versões</h2><p class="detail sec">Cada publicação é uma foto imutável. "Restaurar como rascunho" segue o fluxo; "Voltar para esta versão" (só Sinergia, em emergência) muda a versão ativa na hora.</p></div><div class="mt-16" id="tbl-versoes">' +
      tabelaVersoes(d) +
      '</div><div style="padding:0 20px 20px">' +
      eventos +
      '</div></section>'
    )
  }

  /* ---------- Fora deste protótipo ---------- */
  T.fora = function (titulo, texto, fase) {
    return (
      cabeca(titulo, '') +
      '<div class="card mt-16" style="max-width:640px"><span class="badge">' +
      fase +
      '</span><p class="mt-8">' +
      texto +
      '</p><p class="hint mt-16">Fora do protótipo: o desenho desta tela não muda entre as opções de navegação.</p></div>'
    )
  }
})()
