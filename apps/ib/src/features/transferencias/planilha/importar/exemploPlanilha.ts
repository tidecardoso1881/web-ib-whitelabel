import { addDays, parseISO } from 'date-fns'
import { diaIsoTed } from '@/features/transferencias/ted/dataTed'
import {
  colunasPlanilha,
  hojeIsoPlanilha,
  lerPlanilhaCsv,
  type CamposLinhaPlanilha,
} from './planilha'

const cabecalho = Object.values(colunasPlanilha).join(';')
export const nomeModeloPlanilha = 'modelo-transferencias.csv'
export const nomeExemploPlanilha = 'planilha-de-exemplo.csv'

const exemplos = [
  ['Ateliê Serra de Vidro', '01230000178', 'TED', '250,00', 'Serviços do mês'],
  ['Oficina Horizonte Claro', '01230000259', 'TED', '400,50', 'Reposição de materiais'],
  ['Livraria Caminho dos Ipês', '01230000330', 'TEF', '190,80', 'Material de escritório'],
  ['Armazém Folha de Açúcar', '01230000410', 'Pix', '120,00', 'Suprimentos do mês'],
  ['Papelaria Arco de Chuva', '01230000500', 'TED', '75,20', 'Papel e envelopes'],
  ['Móveis Pátio Sereno', '01230000682', 'TEF', '310,00', 'Montagem de prateleiras'],
  ['Gráfica Vento Dourado', '01230000763', 'Pix', '180,00', 'Impressão de catálogos'],
  ['Tecidos Flor de Estanho', '01230000844', 'TED', '165,10', 'Compra de tecidos'],
  ['Estúdio Campo de Tinta', '01230000925', 'TED', '245,40', 'Projeto de embalagem'],
  ['Café Ponto de Giz', '01230001069', 'Pix', '85,00', 'Café para a equipe'],
  ['Marcenaria Lago de Argila', '00000000000', 'TED', '110,00', 'Reparo de bancada'],
  ['Jardim Canto de Pedra', '01230001220', 'TED', '0,00', 'Manutenção do jardim'],
] as const

export function exemploDePlanilha(hoje = hojeIsoPlanilha()) {
  const amanha = diaIsoTed(addDays(parseISO(hoje), 1))
  const registros = exemplos.map(([nome, documento, tipo, valor, descricao], indice) => {
    const campos: CamposLinhaPlanilha = {
      nome,
      documento,
      banco: tipo === 'TEF' ? '999' : tipo === 'TED' ? '001' : '',
      agencia: tipo === 'Pix' ? '' : '0001',
      conta: tipo === 'Pix' ? '' : `${41200 + indice}-2`,
      tipo,
      chavePix: tipo === 'Pix' ? `fornecedor${indice + 1}@exemplo.test` : '',
      valor,
      data: indice === 1 ? amanha : hoje,
      descricao,
    }
    return Object.values(campos).join(';')
  })
  return lerPlanilhaCsv([cabecalho, ...registros].join('\r\n'), hoje)
}

export function baixarModeloPlanilha() {
  const conteudo = new Blob([`\uFEFF${cabecalho}\r\n`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(conteudo)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeModeloPlanilha
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
