import { describe, expect, it } from 'vitest'
import { exemploDePlanilha } from './exemploPlanilha'
import {
  colunasPlanilha,
  hojeIsoPlanilha,
  lerPlanilhaCsv,
  limiteLinhasPlanilha,
  validarLinhaPlanilha,
  type CamposLinhaPlanilha,
} from './planilha'

const hoje = '2026-12-13'
const campos: CamposLinhaPlanilha = {
  nome: 'Oficina Lago de Vidro',
  documento: '11.222.333/0001-81',
  banco: '001',
  agencia: '1234',
  conta: '12345-6',
  tipo: 'TED',
  chavePix: '',
  valor: '50,00',
  data: hoje,
  descricao: 'Manutenção de ferramentas',
}
const cabecalho = Object.values(colunasPlanilha).join(';')
const linha = Object.values(campos).join(';')

describe('CSV de transferências', () => {
  it('lê BOM, pontos e vírgulas, acentos, aspas duplas e quebras internas', () => {
    const csv = [
      `\uFEFF${cabecalho}`,
      '"";"  ";"";"";"";"";"";"";"";""',
      'Oficina Aurora;11.222.333/0001-81;001;1234;12345-6;TED;;1.234,56;13/12/2026;"Revisão; ""nº 2""\r\nManutenção"',
      '',
      linha,
    ].join('\r\n')

    const [primeira, segunda] = lerPlanilhaCsv(csv, hoje)
    expect(primeira?.pagamento).toMatchObject({
      numero: 1,
      nome: 'Oficina Aurora',
      valor: 1234.56,
      data: hoje,
      descricao: 'Revisão; "nº 2"\r\nManutenção',
    })
    expect(segunda?.pagamento).toMatchObject({ numero: 2, valor: 50 })
  })

  it('lê CSV com vírgulas, colunas em outra ordem e valor decimal entre aspas', () => {
    const csv = [
      '"Data","Valor","Tipo (TED/TEF/Pix)","Conta","Agência","Banco (código)","Documento (CPF/CNPJ)","Nome","Descrição"',
      '2026-12-14,"250,35",ted,12345-6,1234,1,11222333000181,"Oficina, Jardim de Cal",Revisão',
    ].join('\n')

    expect(lerPlanilhaCsv(csv, hoje)[0]?.pagamento).toMatchObject({
      nome: 'Oficina, Jardim de Cal',
      valor: 250.35,
      banco: '001',
      data: '2026-12-14',
      tipo: 'TED',
    })
  })

  it('mantém as linhas com número de colunas incorreto para corrigir ou remover', () => {
    const [registro] = lerPlanilhaCsv(`${cabecalho}\n${linha};célula extra`, hoje)
    expect(registro?.pagamento).toBeUndefined()
    expect(registro?.erros).toContain('A linha deve ter 10 colunas.')
    expect(registro?.campos.nome).toBe(campos.nome)
  })

  it('rejeita cabeçalho incompleto ou repetido, arquivo vazio e aspas malformadas', () => {
    expect(() => lerPlanilhaCsv('nome;banco', hoje)).toThrow('Confira as colunas do CSV.')
    expect(() => lerPlanilhaCsv(`${cabecalho};nome\n${linha}`, hoje)).toThrow('Confira as colunas')
    expect(() => lerPlanilhaCsv(cabecalho, hoje)).toThrow('sem linhas de pagamento')
    expect(() => lerPlanilhaCsv(`${cabecalho}\n"${linha}`, hoje)).toThrow('aspas do CSV')
    expect(() => lerPlanilhaCsv('\0', hoje)).toThrow('não é um CSV de texto')
  })

  it('aceita 500 registros e rejeita um arquivo com 501 registros', () => {
    const dentroDoLimite = [cabecalho, ...Array<string>(limiteLinhasPlanilha).fill(linha)].join(
      '\n',
    )
    expect(lerPlanilhaCsv(dentroDoLimite, hoje)).toHaveLength(500)
    expect(() => lerPlanilhaCsv(`${dentroDoLimite}\n${linha}`, hoje)).toThrow('até 500 linhas')
  })
})

describe('Validação da linha importada', () => {
  it('indica todos os campos inválidos e permite corrigir a mesma linha', () => {
    const registro = validarLinhaPlanilha(
      { ...campos, documento: '000.000.000-00', valor: '0,00', data: '12/12/2026', banco: '998' },
      3,
      hoje,
    )
    expect(registro.pagamento).toBeUndefined()
    expect(registro.errosPorCampo).toEqual({
      documento: 'Documento inválido.',
      banco: 'Banco desconhecido.',
      valor: 'Valor deve ser maior que zero.',
      data: 'Data passada. Escolha hoje ou uma data futura.',
    })
    expect(registro.erros).toHaveLength(4)
    expect(validarLinhaPlanilha(campos, 3, hoje).pagamento?.numero).toBe(3)
  })

  it('recusa datas impossíveis, valores ambíguos e casas decimais extras', () => {
    const registro = validarLinhaPlanilha(
      { ...campos, data: '31/02/2027', valor: '10,123' },
      1,
      hoje,
    )
    expect(registro.errosPorCampo).toMatchObject({
      data: 'Informe uma data válida.',
      valor: 'Informe um valor em reais com até duas casas decimais.',
    })
    expect(validarLinhaPlanilha({ ...campos, valor: '1e3' }, 1, hoje).pagamento).toBeUndefined()
  })

  it('usa a data bancária de São Paulo como referência', () => {
    expect(hojeIsoPlanilha(new Date('2026-12-14T02:30:00Z'))).toBe('2026-12-13')
  })

  it('confere banco de TED e TEF e aceita Pix com chave sem dados de conta', () => {
    expect(
      validarLinhaPlanilha({ ...campos, banco: '999' }, 1, hoje).errosPorCampo?.banco,
    ).toBeDefined()
    expect(
      validarLinhaPlanilha({ ...campos, tipo: 'TEF', banco: '999' }, 1, hoje).pagamento?.tipo,
    ).toBe('TEF')
    expect(
      validarLinhaPlanilha(
        {
          ...campos,
          tipo: 'pix',
          chavePix: 'LOJA@EXEMPLO.TEST',
          banco: '',
          agencia: '',
          conta: '',
        },
        1,
        hoje,
      ).pagamento,
    ).toMatchObject({ tipo: 'Pix', chavePix: 'loja@exemplo.test' })
    expect(validarLinhaPlanilha({ ...campos, tipo: 'Pix' }, 1, hoje).pagamento?.tipo).toBe('Pix')
  })

  it('oferece exemplo com 10 pagamentos válidos, uma data futura e 2 erros corrigíveis', () => {
    const exemplo = exemploDePlanilha(hoje)
    const validos = exemplo.filter(({ pagamento }) => pagamento)
    const invalidos = exemplo.filter(({ pagamento }) => !pagamento)
    expect(exemplo).toHaveLength(12)
    expect(validos).toHaveLength(10)
    expect(validos.map(({ pagamento }) => pagamento?.data)).toContain('2026-12-14')
    expect(validos.filter(({ pagamento }) => pagamento?.data === hoje)).toHaveLength(9)
    expect(invalidos.map(({ numero, erros }) => [numero, ...erros])).toEqual([
      [11, 'Documento inválido.'],
      [12, 'Valor deve ser maior que zero.'],
    ])
  })
})
