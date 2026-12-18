/*
 * Opção A · Por parceiro primeiro.
 * O operador escolhe o parceiro numa lista e entra no "espaço" dele; o menu é por tipo de
 * conteúdo dentro do parceiro. O admin do parceiro já abre dentro do espaço dele, sem lista.
 * Recomendação do PM: esta estrutura, com o assistente da opção C só na primeira configuração.
 */
;(function () {
  'use strict'
  var Cms = window.Cms
  var T = Cms.telas

  var ITENS = [
    ['visao', 'home', 'Visão geral'],
    ['marca', 'palette', 'Marca'],
    ['conteudos', 'file', 'Conteúdos'],
    ['produtos', 'grid', 'Produtos e canais'],
    ['dominio', 'globe', 'Domínio'],
    ['publicar', 'send', 'Publicações'],
    ['equipe', 'users', 'Equipe'],
    ['auditoria', 'shield', 'Auditoria'],
  ]

  Cms.iniciar({
    nomeOpcao: 'Opção A · Por parceiro primeiro',
    padrao: 'parceiros',
    entrada: function () {
      return 'visao'
    },
    antes: function (rota) {
      if (!Cms.ehSinergia() && rota === 'parceiros') return 'visao'
      return rota
    },
    barra: function (rota) {
      return rota !== 'parceiros'
    },
    menu: function (rota) {
      if (rota === 'parceiros') return ''
      var pend = Cms.parceiro().etapa === 'revisao' ? '1' : ''
      return (
        '<h2>' +
        Cms.esc(Cms.parceiro().nome) +
        '</h2>' +
        ITENS.map(function (i) {
          return Cms.navItem(
            i[0] + '/' + Cms.s.parceiro,
            i[1],
            i[2],
            rota === i[0],
            i[0] === 'publicar' ? pend : '',
          )
        }).join('')
      )
    },
    rotas: {
      parceiros: T.parceiros,
      visao: T.visao,
      marca: T.marca,
      conteudos: T.conteudos,
      produtos: T.produtos,
      dominio: T.dominio,
      publicar: T.publicar,
      equipe: function () {
        return T.fora(
          'Equipe',
          'Convidar e remover pessoas do parceiro, e ver a matriz de permissões de cada perfil. O último administrador não pode ser removido (RN-09).',
          'Fase 1b, convite completo na fase 2',
        )
      },
      auditoria: function () {
        return T.fora(
          'Auditoria',
          'Quem fez o quê, quando e de onde, com o antes e o depois. O parceiro vê só a dele; exportar também fica registrado (RN-47, RN-48).',
          'Fase 1b',
        )
      },
    },
  })
})()
