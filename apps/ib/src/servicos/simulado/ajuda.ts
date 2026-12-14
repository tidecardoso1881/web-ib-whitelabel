import { z } from 'zod'
import {
  avaliacoesSchema,
  avaliarPerguntaSchema,
  centralDeAjudaSchema,
  type AjudaServico,
  type AvaliacoesAjuda,
  type CentralDeAjuda,
} from '@ib/contratos/ajuda'
import { usuarioSchema } from '@ib/contratos/usuario'
import { ErroServico, armazenamentoSimulado, type Armazenamento } from '../http'
import { notificarMudanca } from './assinaturas'
import { executarSimulado } from './comum'
import { exigirUsuario } from './usuario'

const dominio = 'ajuda'

const central: CentralDeAjuda = {
  categorias: [
    {
      id: 'pix',
      nome: 'Pix',
      perguntas: [
        {
          id: 'pix-limite-noturno',
          pergunta: 'Qual é o limite do Pix à noite?',
          resposta:
            'No período noturno o limite é menor que o diurno. Você vê os valores e pode mudar o início do noturno em Limites.',
        },
        {
          id: 'pix-agendar',
          pergunta: 'Como agendo um Pix para outro dia?',
          resposta:
            'Em Pix, escolha Pix agendado e informe o favorecido, o valor e a data. Dá para repetir toda semana ou todo mês.',
        },
        {
          id: 'pix-devolver',
          pergunta: 'Recebi um Pix por engano. Como devolvo?',
          resposta:
            'Abra o Extrato Pix, encontre o Pix recebido e use Devolver. Você pode devolver o valor todo ou só uma parte, escolhendo o motivo.',
        },
        {
          id: 'pix-chave',
          pergunta: 'Como cadastro uma chave Pix da empresa?',
          resposta:
            'Em Pix, abra Minhas chaves e escolha Cadastrar chave. Use o CNPJ, o e-mail, o celular ou uma chave aleatória.',
        },
      ],
    },
    {
      id: 'transferencias',
      nome: 'Transferências',
      perguntas: [
        {
          id: 'transf-ted-horario',
          pergunta: 'Até que horas faço uma TED no mesmo dia?',
          resposta:
            'A TED enviada em dia útil, dentro do horário bancário, chega no mesmo dia. Depois disso, ela é processada no próximo dia útil.',
        },
        {
          id: 'transf-ted-tef',
          pergunta: 'Qual a diferença entre TED e TEF?',
          resposta:
            'A TED leva dinheiro para outro banco. A TEF é entre contas do mesmo banco e costuma ser mais rápida e mais barata.',
        },
        {
          id: 'transf-favorecido',
          pergunta: 'Posso salvar favorecidos para pagar de novo?',
          resposta:
            'Sim. Ao fazer uma transferência, marque para salvar o favorecido. Depois ele aparece na lista para você escolher.',
        },
        {
          id: 'transf-aprovacao',
          pergunta: 'Por que minha transferência foi para aprovação?',
          resposta:
            'Quando o valor passa da alçada de quem fez a operação, outra pessoa precisa aprovar. Acompanhe em Aprovações.',
        },
      ],
    },
    {
      id: 'cobranca',
      nome: 'Cobrança',
      perguntas: [
        {
          id: 'cobranca-boleto',
          pergunta: 'Como emito um boleto para um cliente?',
          resposta:
            'Em Cobrança, escolha Emitir boleto, informe o pagador, o valor e o vencimento. O boleto fica pronto para baixar ou enviar.',
        },
        {
          id: 'cobranca-qr',
          pergunta: 'Posso cobrar por QR Code do Pix?',
          resposta:
            'Sim. Em Pix, use Cobrar com QR Code. Você escolhe se o valor é fixo ou se quem paga digita.',
        },
        {
          id: 'cobranca-baixa',
          pergunta: 'Quando o boleto pago aparece na minha conta?',
          resposta:
            'O pagamento é identificado em até um dia útil e entra no extrato como Boleto recebido.',
        },
        {
          id: 'cobranca-2via',
          pergunta: 'Como emito a segunda via de um boleto?',
          resposta:
            'Abra o boleto na lista de cobranças e escolha Segunda via. Se já venceu, você pode atualizar a data.',
        },
      ],
    },
    {
      id: 'cartoes',
      nome: 'Cartões',
      perguntas: [
        {
          id: 'cartoes-bloquear',
          pergunta: 'Perdi meu cartão. O que faço primeiro?',
          resposta:
            'Bloqueie na hora em Cartões, abrindo o cartão e escolhendo Bloquear. Se não for achado, cancele e peça a segunda via.',
        },
        {
          id: 'cartoes-limite',
          pergunta: 'Como mudo o limite de um cartão?',
          resposta:
            'Em Cartões, use Ajustar limite na linha do cartão. A soma dos limites não pode passar do limite total da empresa.',
        },
        {
          id: 'cartoes-segunda-via',
          pergunta: 'Quanto tempo leva a segunda via do cartão?',
          resposta:
            'Depois do pedido, você acompanha as etapas Pedido, Produção, Enviado e Entregue na tela do cartão.',
        },
        {
          id: 'cartoes-fatura',
          pergunta: 'Onde vejo a fatura dos cartões?',
          resposta:
            'No topo de Cartões aparecem o valor da fatura atual e o vencimento. Cada compra fica na tela do cartão.',
        },
      ],
    },
    {
      id: 'credito',
      nome: 'Crédito',
      perguntas: [
        {
          id: 'credito-simular',
          pergunta: 'Como simulo um empréstimo para a empresa?',
          resposta:
            'Em Crédito, informe o valor e o prazo. A simulação mostra as parcelas e o custo total antes de você contratar.',
        },
        {
          id: 'credito-parcela',
          pergunta: 'Posso antecipar uma parcela?',
          resposta:
            'Sim. Abra o contrato em Crédito e escolha antecipar. O banco recalcula o valor com o desconto dos juros.',
        },
        {
          id: 'credito-limite',
          pergunta: 'O que é o limite pré-aprovado?',
          resposta:
            'É um valor que o banco já avaliou para a sua empresa. Você pode usar sem enviar novos documentos.',
        },
        {
          id: 'credito-atraso',
          pergunta: 'O que acontece se eu atrasar uma parcela?',
          resposta:
            'Há multa e juros por dia de atraso. Se precisar, fale com o atendimento para combinar uma nova data.',
        },
      ],
    },
    {
      id: 'seguranca',
      nome: 'Acesso e segurança',
      perguntas: [
        {
          id: 'seg-token',
          pergunta: 'Onde encontro o código do token?',
          resposta:
            'No aplicativo do banco, na área Token. O código muda a cada 30 segundos e vale só para uma operação.',
        },
        {
          id: 'seg-senha',
          pergunta: 'Como troco minha senha eletrônica?',
          resposta:
            'Em Segurança, escolha Trocar senha eletrônica. A nova senha tem 8 números, sem sequência nem todos iguais.',
        },
        {
          id: 'seg-usuario',
          pergunta: 'Como dou acesso a outra pessoa da empresa?',
          resposta:
            'Em Gestão de acessos, cadastre o usuário com o perfil e a alçada. Ele recebe um convite para criar a própria senha.',
        },
        {
          id: 'seg-dispositivo',
          pergunta: 'Vi um dispositivo que não reconheço. O que faço?',
          resposta:
            'Em Segurança, abra Dispositivos e remova o que não é seu. Depois troque a senha eletrônica.',
        },
      ],
    },
  ],
  atendimento: {
    telefones: [
      { rotulo: 'Capitais e regiões metropolitanas', numero: '(11) 4000-1234' },
      { rotulo: 'Demais localidades', numero: '0800 000 1234' },
    ],
    horario: 'Segunda a sexta, das 8h às 20h. Sábado, das 9h às 15h.',
  },
}

const estadoSchema = z.object({ v: z.literal(1), data: avaliacoesSchema })
const chave = (usuario: string) => `ib:${dominio}:${usuario}`

export function criarAjudaSimulado(adaptador?: Armazenamento): AjudaServico {
  const armazenamento = () => adaptador ?? armazenamentoSimulado()

  function ler(usuario: string): AvaliacoesAjuda {
    exigirUsuario(usuario)
    const salvo = armazenamento().get(chave(usuario))
    if (salvo) {
      try {
        const estado = estadoSchema.safeParse(JSON.parse(salvo))
        if (estado.success) return estado.data.data
      } catch {
        // Um valor antigo ou corrompido volta a nenhuma avaliação.
      }
    }
    return {}
  }

  return {
    central: () =>
      executarSimulado(
        dominio,
        z.undefined(),
        centralDeAjudaSchema,
        undefined,
        () => central,
        adaptador,
      ),
    avaliacoes: (entrada) =>
      executarSimulado(
        dominio,
        usuarioSchema,
        avaliacoesSchema,
        entrada,
        ({ usuario }) => ler(usuario),
        adaptador,
      ),
    avaliar: (entrada) =>
      executarSimulado(
        dominio,
        avaliarPerguntaSchema,
        avaliacoesSchema,
        entrada,
        ({ usuario, pergunta, voto }) => {
          const existe = central.categorias.some((c) => c.perguntas.some((p) => p.id === pergunta))
          if (!existe) throw new ErroServico('nao-encontrado', 'Pergunta não encontrada.')
          const novas = { ...ler(usuario), [pergunta]: voto }
          armazenamento().set(chave(usuario), JSON.stringify({ v: 1, data: novas }))
          notificarMudanca(dominio)
          return novas
        },
        adaptador,
      ),
  }
}

export const ajudaSimulado = criarAjudaSimulado()
