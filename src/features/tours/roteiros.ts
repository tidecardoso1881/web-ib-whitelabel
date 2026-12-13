import type { RoteiroTour } from './tipos'

/**
 * Roteiros dos tours guiados. Os textos contam a história da Marina Duarte com os dados da
 * demonstração (conta Atlas Comércio de Alimentos). Cada `alvo` é um `data-tour` que existe
 * em um único elemento da tela do passo, logo que ela abre.
 */
export const ROTEIROS: readonly RoteiroTour[] = [
  {
    id: 'pix',
    recurso: 'tours.pix',
    titulo: 'Pix',
    descricao: 'Marina paga um fornecedor, cobra um cliente e confere o comprovante.',
    passos: [
      {
        rota: '/banco/pix',
        alvo: 'pix-atalhos',
        titulo: 'O Pix começa aqui',
        texto:
          'Marina Duarte cuida do financeiro da Atlas Comércio de Alimentos. Nesta faixa ficam os atalhos que ela mais usa: receber, enviar e ver as chaves.',
        lado: 'bottom',
      },
      {
        rota: '/banco/pix',
        alvo: 'pix-enviar',
        titulo: 'Enviar para quem já conhece',
        texto:
          'Para pagar de novo alguém que já recebeu um Pix, Marina busca o nome aqui. Também dá para enviar por chave, agência e conta ou copia e cola.',
        lado: 'right',
      },
      {
        rota: '/banco/pix',
        alvo: 'pix-resumo',
        titulo: 'Como foi o mês',
        texto:
          'O resumo mostra quantos Pix a empresa recebeu e enviou nos últimos 30 dias e quanto ainda vai sair nos agendados.',
        lado: 'left',
      },
      {
        rota: '/banco/pix/pagar',
        alvo: 'pix-pagar-destino',
        titulo: 'Para quem é o Pix',
        texto:
          'Hoje Marina vai pagar um fornecedor. Ela escolhe o favorecido e informa a chave Pix dele. O portal mostra quem vai receber antes de seguir.',
        lado: 'right',
      },
      {
        rota: '/banco/pix/pagar',
        alvo: 'pix-pagar-valor',
        titulo: 'Valor e data',
        texto:
          'Aqui ela digita o valor, escreve uma mensagem se quiser e decide se envia agora ou agenda para outro dia.',
        lado: 'right',
      },
      {
        rota: '/banco/pix/cobrar',
        alvo: 'pix-cobrar-form',
        titulo: 'Agora é a vez de receber',
        texto:
          'Para cobrar um cliente, Marina gera um QR Code. Ela escolhe a chave que vai receber e pode colocar valor e descrição.',
        lado: 'right',
      },
      {
        rota: '/banco/pix/cobrar',
        alvo: 'pix-cobrar-ultimos',
        titulo: 'QR Codes já criados',
        texto:
          'Aqui ficam os últimos QR Codes da conta. O “Pedido 1201”, de R$ 12.000,00, ainda está aberto e esperando o pagamento do cliente.',
        lado: 'top',
      },
      {
        rota: '/banco/comprovante/m3',
        alvo: 'comprovante-dados',
        titulo: 'O comprovante',
        texto:
          'Depois de pagar, Marina guarda o comprovante. Este mostra o Pix de R$ 7.800,00 enviado por QR Code para Carla Mendes, com o código para conferir.',
        lado: 'top',
      },
    ],
  },
  {
    id: 'cobranca',
    recurso: 'tours.cobranca',
    titulo: 'Cobrança',
    descricao: 'Marina acompanha a carteira, emite um boleto e confere na gestão.',
    passos: [
      {
        rota: '/banco/cobranca',
        alvo: 'cobranca-resumo',
        titulo: 'A carteira de boletos',
        texto:
          'Marina começa o dia por aqui. O painel mostra quanto há a vencer, vencido e pago, e dá para trocar o período e o cedente.',
        lado: 'top',
      },
      {
        rota: '/banco/cobranca',
        alvo: 'cobranca-vencimentos',
        titulo: 'O que vence em breve',
        texto:
          'Esta lista mostra os próximos boletos a vencer, com o nome de quem vai pagar. Ela avisa os clientes antes do vencimento.',
        lado: 'top',
      },
      {
        rota: '/banco/cobranca',
        alvo: 'cobranca-atrasos',
        titulo: 'Quem está atrasado',
        texto:
          'Aqui aparecem os pagadores com boletos vencidos e quanto cada grupo deve. Assim Marina sabe com quem falar primeiro.',
        lado: 'top',
      },
      {
        rota: '/banco/cobranca/emissao',
        alvo: 'cobranca-emissao-etapas',
        titulo: 'Emitir um boleto',
        texto:
          'Chegou um pedido novo. A emissão tem quatro etapas: pagador, cobrança, encargos e revisão. Esta barra mostra em qual delas Marina está.',
        lado: 'bottom',
      },
      {
        rota: '/banco/cobranca/emissao',
        alvo: 'cobranca-emissao-form',
        titulo: 'Escolher o pagador',
        texto:
          'Na primeira etapa ela escolhe um pagador já cadastrado, como o Armazém Lago de Cedro, ou cadastra um novo. Depois segue para o valor e o vencimento.',
        lado: 'top',
      },
      {
        rota: '/banco/cobranca/gestao',
        alvo: 'cobranca-gestao-lista',
        titulo: 'Acompanhar na gestão',
        texto:
          'Com o boleto emitido, Marina volta à gestão. As abas separam a lista por situação: a vencer, vencidos, pagos e outros.',
        lado: 'top',
      },
      {
        rota: '/banco/cobranca/gestao',
        alvo: 'cobranca-gestao-filtros',
        titulo: 'Achar um boleto',
        texto:
          'Para achar um boleto, ela busca pelo nosso número ou pelo pagador, filtra por vencimento e pode baixar a tabela.',
        lado: 'bottom',
      },
    ],
  },
  {
    id: 'extrato',
    recurso: 'tours.extrato',
    titulo: 'Extrato',
    descricao: 'Marina confere o saldo, filtra as movimentações e exporta.',
    passos: [
      {
        rota: '/banco/extrato',
        alvo: 'extrato-saldo',
        titulo: 'Saldo e período',
        texto:
          'No fim do mês, Marina confere o extrato da Atlas. No alto estão o saldo atual da conta e o período que está sendo mostrado.',
        lado: 'bottom',
      },
      {
        rota: '/banco/extrato',
        alvo: 'extrato-filtros',
        titulo: 'Buscar e filtrar',
        texto:
          'Ela busca por nome ou descrição, como “Fornecedor Alfa”. O botão Filtrar permite escolher datas, canais e valores.',
        lado: 'bottom',
      },
      {
        rota: '/banco/extrato',
        alvo: 'extrato-visualizacao',
        titulo: 'Lista ou consolidado',
        texto:
          'A lista mostra cada lançamento, dia a dia. O consolidado junta tudo e mostra o resumo do período.',
        lado: 'bottom',
      },
      {
        rota: '/banco/extrato',
        alvo: 'extrato-lista',
        titulo: 'Entradas e saídas',
        texto:
          'As abas separam o que entrou e o que saiu. Cada dia mostra o saldo no fim dele. Clicando em um lançamento, Marina abre o detalhe.',
        lado: 'top',
      },
      {
        rota: '/banco/extrato/comprovante/m8',
        alvo: 'extrato-comprovante-dados',
        titulo: 'O detalhe de um lançamento',
        texto:
          'Este é o Pix de R$ 8.400,00 enviado a João Ribeiro. O detalhe mostra o canal, a data, para quem foi e o código de autenticação.',
        lado: 'top',
      },
      {
        rota: '/banco/extrato/comprovante/m8',
        alvo: 'extrato-comprovante-baixar',
        titulo: 'Guardar o comprovante',
        texto:
          'Se o fornecedor pedir uma prova, Marina baixa o comprovante em PDF ou copia o resumo para enviar.',
        lado: 'bottom',
      },
      {
        rota: '/banco/extrato',
        alvo: 'extrato-exportar',
        titulo: 'Exportar o extrato',
        texto:
          'Para mandar ao contador, Marina clica em Exportar e escolhe o arquivo. Os filtros que ela aplicou valem para a exportação.',
        lado: 'bottom',
      },
    ],
  },
]
