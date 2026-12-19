/*
 * Base do protótipo do console do CMS: dados fictícios, estado, ícones, aviso rápido e janela.
 * Tudo em memória. Nada é salvo nem enviado; só o tema e o perfil "Ver como" ficam no navegador.
 * Empresas, pessoas e endereços são inventados (domínio .example).
 */
;(function () {
  'use strict'
  var Cms = (window.Cms = {})

  Cms.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }
  var esc = Cms.esc
  Cms.copia = function (o) {
    return JSON.parse(JSON.stringify(o))
  }
  Cms.razao = function (n) {
    return n.toFixed(1).replace('.', ',') + ':1'
  }

  /* ---------- Ícones (traço, 24 px) ---------- */
  var IC = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    palette:
      '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16" cy="10" r="1"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    grid: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
    globe:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    send: '<path d="M4 12l16-8-6 16-3-7z"/>',
    users:
      '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6"/><circle cx="17" cy="9" r="2"/><path d="M17 14c2.500 0 4 1.500 4 5"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.5"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 010 10h-2"/>',
    bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
    pix: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M8 12l4-4 4 4-4 4z"/>',
    doc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    moon: '<path d="M20 14A8 8 0 0110 4a8 8 0 1010 10z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v6H4V6h6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
  }
  Cms.ico = function (n, s) {
    return (
      '<svg class="ico" width="' +
      (s || 20) +
      '" height="' +
      (s || 20) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (IC[n] || '') +
      '</svg>'
    )
  }

  /* ---------- Perfis do "Ver como" (só no protótipo) ---------- */
  Cms.PERFIS = {
    admin: { rotulo: 'Administrador do parceiro', nome: 'Admin do parceiro', sinergia: false },
    operador: { rotulo: 'Operador da Sinergia', nome: 'Marina Alves', sinergia: true },
    operador2: { rotulo: 'Outro operador da Sinergia', nome: 'Paulo Reis', sinergia: true },
  }

  /* ---------- Parceiros fictícios ---------- */
  var STATUS = {
    ativo: ['Ativo', 'sucesso'],
    implantacao: ['Em implantação', 'info'],
    suspenso: ['Suspenso', 'atencao'],
    encerrado: ['Encerrado', ''],
  }
  Cms.STATUS = STATUS

  var PARCEIROS = [
    {
      id: 'aurora',
      nome: 'Banco Aurora',
      sub: 'aurora',
      status: 'ativo',
      ini: 'A',
      cor: '#3f5bd9',
      sec: '#f2a93b',
      slogan: 'O banco que acompanha o seu dia',
      adm: 'Rafael Costa',
      ativa: 7,
      perfil: 'completo',
      draft: { cor: '#7b48d8', slogan: 'Seu banco, do seu jeito', layout: 'dividido' },
      rascunho: 'Rafael Costa · hoje 14:32',
      etapa: 'rascunho',
    },
    {
      id: 'horizonte',
      nome: 'Cooperativa Horizonte',
      sub: 'horizonte',
      status: 'ativo',
      ini: 'H',
      cor: '#1f8a70',
      sec: '#e9c46a',
      slogan: 'Crescer junto é mais forte',
      adm: 'Beatriz Lima',
      ativa: 3,
      perfil: 'comercial',
      rascunho: null,
      etapa: 'rascunho',
    },
    {
      id: 'brisapay',
      nome: 'Brisa Pay',
      sub: 'brisapay',
      status: 'implantacao',
      ini: 'B',
      cor: '#2a7fd4',
      sec: '#ff7a59',
      slogan: 'Pagar ficou leve',
      adm: 'Ainda sem administrador',
      ativa: null,
      perfil: 'comercial',
      rascunho: 'Pacote importado ontem às 17:10',
      etapa: 'rascunho',
      importado: true,
    },
    {
      id: 'valeverde',
      nome: 'Banco Vale Verde',
      sub: 'valeverde',
      status: 'suspenso',
      ini: 'V',
      cor: '#2e7d32',
      sec: '#c9a227',
      slogan: 'Raízes fortes, futuro firme',
      adm: 'Otávio Prado',
      ativa: 12,
      perfil: 'completo',
      rascunho: null,
      etapa: 'rascunho',
    },
    {
      id: 'litoral',
      nome: 'Banco Litoral',
      sub: 'litoral',
      status: 'ativo',
      ini: 'L',
      cor: '#0b7285',
      sec: '#f08c00',
      slogan: 'Do mar ao seu bolso',
      adm: 'Júlia Nogueira',
      ativa: 2,
      perfil: 'completo',
      draft: { nome: 'Banco Litoral Digital', slogan: 'Maré boa para o seu dinheiro' },
      rascunho: 'Júlia Nogueira · 17/12 16:40',
      etapa: 'revisao',
      pediuPor: 'admin',
    },
    {
      id: 'planalto',
      nome: 'Crédito Planalto',
      sub: 'planalto',
      status: 'encerrado',
      ini: 'P',
      cor: '#8a5a00',
      sec: '#2f6f8f',
      slogan: 'Crédito com prazo para respirar',
      adm: 'Ivo Castelo',
      ativa: 5,
      perfil: 'comercial',
      rascunho: null,
      etapa: 'rascunho',
    },
  ]
  Cms.PARCEIROS = PARCEIROS
  var SEMENTE = JSON.stringify(PARCEIROS)
  Cms.RESERVADOS = ['www', 'api', 'admin', 'app', 'cms', 'retaguarda', 'login', 'suporte']

  /* Recursos do registro do IB, em árvore (nomes ilustrativos). */
  Cms.RECURSOS = [
    {
      id: 'pix',
      nome: 'Pix',
      filhos: [
        ['pix-chave', 'Pix por chave'],
        ['pix-qr', 'Pix por QR Code'],
        ['pix-agenda', 'Pix agendado'],
      ],
    },
    {
      id: 'cob',
      nome: 'Cobrança',
      filhos: [
        ['cob-boleto', 'Boletos'],
        ['cob-recorr', 'Cobrança recorrente'],
      ],
    },
    {
      id: 'cart',
      nome: 'Cartões',
      filhos: [
        ['cart-virtual', 'Cartão virtual'],
        ['cart-limite', 'Ajuste de limite'],
      ],
    },
    {
      id: 'cred',
      nome: 'Crédito',
      filhos: [
        ['cred-giro', 'Capital de giro'],
        ['cred-antec', 'Antecipação de recebíveis'],
      ],
    },
    {
      id: 'ext',
      nome: 'Extrato e relatórios',
      filhos: [
        ['ext-extrato', 'Extrato'],
        ['ext-comprov', 'Comprovantes'],
      ],
    },
  ]

  function produtos(perfil) {
    var o = {}
    Cms.RECURSOS.forEach(function (r) {
      var ids = [r.id].concat(
        r.filhos.map(function (f) {
          return f[0]
        }),
      )
      ids.forEach(function (id) {
        o[id] = { web: 'liberado', app: 'liberado' }
      })
    })
    if (perfil === 'comercial') {
      ;['cred', 'cart'].forEach(function (id) {
        o[id] = { web: 'cadeado', app: 'cadeado' }
      })
      o['cart-virtual'] = { web: 'cadeado', app: 'cadeado' }
      o['cart-limite'] = { web: 'cadeado', app: 'cadeado' }
      o['cred-giro'] = { web: 'cadeado', app: 'cadeado' }
      o['cred-antec'] = { web: 'cadeado', app: 'cadeado' }
    }
    return o
  }
  Cms.produtosDe = produtos

  var NOTAS = [
    'Primeira publicação, vinda do pacote de configuração',
    'Ajuste do logo negativo e das cores',
    'Aviso de manutenção e novo texto da página institucional',
    'Cobrança recorrente oculta a pedido do parceiro',
    'Nova imagem do login e transparência do cartão',
    'Textos legais atualizados (vigente desde a data da versão)',
    'Slogan novo e rodapé revisado',
    'Correção de contraste no tema Escuro',
  ]
  var DATAS = [
    '12/12/2026 10:20',
    '28/11/2026 16:05',
    '03/11/2026 09:40',
    '14/10/2026 11:15',
    '22/09/2026 15:30',
    '05/09/2026 08:50',
    '18/08/2026 17:25',
  ]

  function versoes(p, ativa) {
    var lista = []
    var qtd = Math.min(ativa, 7)
    for (var i = 0; i < qtd; i++) {
      var n = ativa - i
      lista.push({
        n: n,
        data: DATAS[i],
        editou: p.adm.indexOf('Ainda') === 0 ? 'Marina Alves' : p.adm,
        pediu: n % 2 === 0 ? p.adm : 'Marina Alves',
        aprovou: n % 3 === 0 ? 'Paulo Reis' : 'Marina Alves',
        nota: n === 1 ? NOTAS[0] : NOTAS[(n + 1) % NOTAS.length],
      })
    }
    return lista
  }

  function estadoDe(p) {
    var m = {
      nome: p.nome,
      slogan: p.slogan,
      cor: p.cor,
      sec: p.sec,
      fundo: '',
      texto: '#13201f',
      fonte: 'Roboto',
      temaPadrao: 'claro',
      layout: 'centro',
      fundoTipo: 'degrade',
      opac: 80,
      ini: p.ini,
    }
    var conteudo = {
      titulo: 'Seu dinheiro, do seu jeito',
      sub: 'Conta, Pix e cobrança em um só lugar, com a segurança de quem cuida do que é seu.',
      benef: ['Pix sem tarifa', 'Cobrança simples', 'Atendimento de verdade'],
      rodape: p.nome + ' · SAC 0800 000 0000 · Ouvidoria 0800 000 0001',
      aviso: {
        texto: 'Manutenção programada no sábado, das 22h às 23h. O Pix continua disponível.',
        tipo: 'info',
        lugar: 'portal',
        canal: 'web e app',
        inicio: '2026-12-19',
        fim: '2026-12-20',
      },
    }
    var d = {
      id: p.id,
      p: p,
      marca: m,
      pub: Cms.copia(m),
      conteudo: conteudo,
      conteudoPub: Cms.copia(conteudo),
      prod: produtos(p.perfil),
      prodPub: null,
      sub: p.sub,
      subPub: p.sub,
      canais: { web: true, app: false },
      ativa: p.ativa,
      versoes: p.ativa ? versoes(p, p.ativa) : [],
      eventos: [],
      fluxo: {
        etapa: p.etapa || 'rascunho',
        prev: false,
        verif: false,
        pediuPor: p.pediuPor || null,
        nota: '',
        rejeicao: '',
      },
      passo: p.importado ? 3 : 1,
      feitos: p.importado ? [1, 2] : [1, 2, 3, 4, 5, 6],
    }
    if (p.draft) {
      Object.keys(p.draft).forEach(function (k) {
        m[k] = p.draft[k]
      })
    }
    if (p.id === 'aurora') {
      d.prodPub = Cms.copia(d.prod)
      d.prodPub['cob-recorr'] = { web: 'oculto', app: 'liberado' }
      d.conteudo.aviso.texto =
        'Manutenção programada no sábado, das 22h às 23h. O Pix continua disponível.'
      d.conteudoPub.aviso.texto = 'Atendimento em horário especial no feriado.'
      d.eventos = [
        {
          quando: '30/11/2026 08:12',
          quem: 'Marina Alves',
          texto: 'Versão ativa voltou de v6 para v5. Motivo: imagem do login não carregava.',
        },
      ]
    } else {
      d.prodPub = Cms.copia(d.prod)
    }
    if (p.importado) d.pub = null
    return d
  }

  /* ---------- Estado ---------- */
  var cache = {}
  Cms.d = function (id) {
    id = id || Cms.s.parceiro
    if (!cache[id]) {
      var p = PARCEIROS.filter(function (x) {
        return x.id === id
      })[0]
      cache[id] = estadoDe(p)
    }
    return cache[id]
  }
  /** Volta o parceiro ao estado inicial da demonstração. */
  Cms.reinicia = function (id) {
    id = id || Cms.s.parceiro
    var semente = JSON.parse(SEMENTE).filter(function (x) {
      return x.id === id
    })[0]
    var vivo = PARCEIROS.filter(function (x) {
      return x.id === id
    })[0]
    vivo.etapa = semente.etapa
    vivo.rascunho = semente.rascunho
    vivo.pediuPor = semente.pediuPor
    delete cache[id]
  }
  Cms.parceiro = function (id) {
    return PARCEIROS.filter(function (x) {
      return x.id === (id || Cms.s.parceiro)
    })[0]
  }
  var papel = 'operador'
  try {
    papel = window.localStorage.getItem('cms-papel') || 'operador'
  } catch (e) {
    papel = 'operador'
  }
  if (!Cms.PERFIS[papel]) papel = 'operador'
  Cms.s = {
    papel: papel,
    parceiro: 'aurora',
    aba: {},
    busca: '',
    filtro: 'todos',
    verMatriz: false,
  }
  Cms.p = { canal: 'desktop', tema: 'claro', tela: 'login', cmp: false }
  Cms.ehSinergia = function () {
    return Cms.PERFIS[Cms.s.papel].sinergia
  }
  Cms.nomeAtual = function () {
    var p = Cms.parceiro()
    return Cms.s.papel === 'admin'
      ? p.adm.indexOf('Ainda') === 0
        ? 'Admin do parceiro'
        : p.adm
      : Cms.PERFIS[Cms.s.papel].nome
  }
  /* O parceiro suspenso ou encerrado fica só leitura (RN-45). */
  Cms.somenteLeitura = function () {
    var st = Cms.parceiro().status
    return st === 'suspenso' || st === 'encerrado'
  }

  /* ---------- Aviso rápido e janela ---------- */
  Cms.toast = function (msg) {
    // A região existe antes do texto entrar, para o leitor de tela anunciar.
    var cx = document.getElementById('toasts')
    if (!cx) {
      cx = document.createElement('div')
      cx.id = 'toasts'
      cx.setAttribute('role', 'status')
      cx.setAttribute('aria-live', 'polite')
      document.body.appendChild(cx)
    }
    var t = document.createElement('div')
    t.className = 'toast'
    setTimeout(function () {
      t.textContent = msg
      cx.appendChild(t)
    }, 50)
    setTimeout(function () {
      if (t.parentNode) t.parentNode.removeChild(t)
    }, 4500)
  }

  /** Abre uma janela. `acoes`: [{rotulo, tipo, fn}]; `fn` devolvendo false mantém a janela aberta. */
  Cms.modal = function (o) {
    var ov = document.createElement('div')
    ov.className = 'dlg-overlay'
    ov.innerHTML =
      '<div class="dlg' +
      (o.larga ? ' wide' : '') +
      '" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">' +
      esc(o.titulo) +
      '</h2><div>' +
      o.html +
      '</div><div class="acoes"></div></div>'
    var box = ov.firstChild
    var ac = box.lastChild
    var anterior = document.activeElement
    function fecha() {
      if (ov.parentNode) ov.parentNode.removeChild(ov)
      document.removeEventListener('keydown', tecla)
      if (anterior && anterior.focus && document.body.contains(anterior)) anterior.focus()
      if (o.aoFechar) o.aoFechar()
    }
    function tecla(e) {
      if (e.key === 'Escape') {
        fecha()
      } else if (e.key === 'Tab') {
        var fs = box.querySelectorAll('button:not([disabled]),input,textarea,select,a[href]')
        if (!fs.length) return
        var a = fs[0]
        var z = fs[fs.length - 1]
        if (e.shiftKey && document.activeElement === a) {
          z.focus()
          e.preventDefault()
        } else if (!e.shiftKey && document.activeElement === z) {
          a.focus()
          e.preventDefault()
        }
      }
    }
    o.acoes.forEach(function (a) {
      var b = document.createElement('button')
      b.type = 'button'
      b.className = 'btn ' + (a.tipo || 'btn-ghost')
      b.textContent = a.rotulo
      b.addEventListener('click', function () {
        if (a.fn && a.fn(box) === false) return
        fecha()
      })
      ac.appendChild(b)
    })
    document.addEventListener('keydown', tecla)
    document.body.appendChild(ov)
    var primeiro = box.querySelector('textarea,input,select') || ac.lastChild
    if (primeiro && primeiro.focus) primeiro.focus()
    return { box: box, fecha: fecha }
  }
})()
