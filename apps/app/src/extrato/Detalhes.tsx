import type { ContaBancaria } from '@ib/contratos/contas'
import type { Lancamento } from '@ib/contratos/lancamentos'
import { useState } from 'react'
import { Modal, Pressable, ScrollView, Share, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BotaoPrimario, BotaoSecundario, BottomSheet, marca, useTema, valorMonetario } from '../ui'
import { dataHora, rotulo } from './regras'

interface DetalhesProps {
  item: Lancamento
  conta: ContaBancaria
  oculto: boolean
  fechar: () => void
}
type Campos = [string, string][]
interface DadosProps {
  campos: Campos
  linha?: boolean
}
function Dados({ campos, linha = false }: DadosProps) {
  const s = useTema()
  return (
    <View style={{ gap: linha ? s.grupo.gap : s.resumo.gap }}>
      {campos.map(([nome, valor]) => (
        <View key={nome} style={linha ? s.faixa : s.grupo}>
          <Text style={s.forte}>{nome}</Text>
          <Text style={[s.texto, linha && { flexShrink: 1, textAlign: 'right' }]}>{valor}</Text>
        </View>
      ))}
    </View>
  )
}
interface PartePixProps {
  papel: string
  pessoa: { nome: string; cnpj: string; banco: string; agencia: string; conta: string }
}
function PartePix({ papel, pessoa }: PartePixProps) {
  const s = useTema()
  const { nome, cnpj: documento, banco, agencia, conta: numero } = pessoa
  return (
    <View style={{ gap: s.flex.gap }}>
      <Text style={s.forte}>{papel}</Text>
      <Text style={s.texto}>{nome}</Text>
      <Text style={s.texto}>CNPJ {documento}</Text>
      <Text style={s.texto}>Banco {banco}</Text>
      <Text style={s.texto}>
        Agência {agencia} · Conta {numero}
      </Text>
    </View>
  )
}
export function Detalhes({ item, conta, oculto, fechar }: DetalhesProps) {
  const s = useTema()
  const [via, mostrar] = useState(false)
  const [erro, falhou] = useState(false)
  const [novo, iniciar] = useState(false)
  const pix = item.canal === 'Pix'
  const cheio = via && pix
  const dinheiro = valorMonetario(item.valor, oculto)
  const valor = valorMonetario(Math.abs(item.valor), oculto)
  const contato = {
    nome: item.contraparte,
    cnpj: '22.333.444/0001-55',
    banco: 'Banco Horizonte',
    agencia: '0024',
    conta: '84512-3',
  }
  const titular = {
    nome: conta.razaoSocial,
    cnpj: conta.cnpj,
    banco: marca.name,
    agencia: conta.agencia,
    conta: conta.conta,
  }
  const [recebedor, pagador] = item.valor > 0 ? [titular, contato] : [contato, titular]
  const pessoa = (nome: string, p: typeof titular): Campos => [
    [nome, p.nome],
    ['CNPJ', p.cnpj],
    ['Banco', p.banco],
    ['Agência', p.agencia],
    ['Conta', p.conta],
  ]
  const operacao: Campos = [
    ['Tipo de transação', item.canal],
    ['Data', dataHora(item.data)],
    ['Identificador', item.id],
    ['Valor', valor],
  ]
  const comentario: Campos = [['Comentário', 'Sem comentário']]
  const destino = pessoa('Recebedor', recebedor)
  const origem = pessoa('Pagador', pagador)
  const titulo = 'Comprovante de transferência'
  async function compartilhar() {
    falhou(false)
    const message = [
      marca.name,
      titulo,
      ...[...operacao, ...destino, ...origem, ...comentario].map(([k, v]) => k + ': ' + v),
    ].join('\n')
    try {
      await Share.share({ title: titulo, message })
    } catch {
      falhou(true)
    }
  }
  const voltar = () => (via ? mostrar(false) : fechar())
  const comprovante = (
    <View style={{ gap: s.resumo.gap }}>
      {pix ? (
        <>
          <Text style={[s.forte, s.chip]}>✓ Pix realizado com sucesso</Text>
          <View style={s.grupo}>
            <Text style={s.titulo}>Valor {valor}</Text>
            <Text style={s.texto}>Realizado em {dataHora(item.data)}</Text>
          </View>
        </>
      ) : (
        <Dados campos={operacao} linha />
      )}
      <View style={pix ? [s.resumo, s.inativo] : s.grupo}>
        {pix ? <PartePix papel="Recebedor" pessoa={recebedor} /> : <Dados campos={destino} linha />}
        <View
          style={{ borderBottomWidth: s.linha.borderBottomWidth, borderColor: s.linha.borderColor }}
        />
        {pix ? <PartePix papel="Pagador" pessoa={pagador} /> : <Dados campos={origem} linha />}
        {pix && <Text style={s.detalhe}>Identificador {item.id}</Text>}
      </View>
      <Dados campos={comentario} linha={!pix} />
      <Text style={[s.forte, s.linha]}>{marca.name} · Demonstração</Text>
      {erro && (
        <Text accessibilityRole="alert" style={s.erro}>
          Não foi possível compartilhar neste dispositivo.
        </Text>
      )}
      <BotaoPrimario titulo="Compartilhar" aoTocar={compartilhar} />
      {pix && (
        <>
          <BotaoSecundario titulo="Fazer novo Pix" aoTocar={() => iniciar(true)} />
          <BotaoSecundario titulo="Fechar" aoTocar={fechar} />
        </>
      )}
    </View>
  )
  return (
    <Modal visible onRequestClose={voltar}>
      <SafeAreaView style={s.tela}>
        <ScrollView
          key={cheio ? 'pix' : 'detalhe'}
          contentContainerStyle={[s.pagina, { paddingBottom: s.resumo.padding }]}
        >
          <View style={s.faixa}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={cheio ? 'Voltar aos detalhes' : 'Voltar ao extrato'}
              style={s.toque}
              onPress={voltar}
            >
              <Text style={s.icone}>‹</Text>
            </Pressable>
            <Text accessibilityRole="header" style={[s.titulo, s.flex]}>
              {cheio ? titulo : 'Detalhes'}
            </Text>
          </View>
          {cheio ? (
            comprovante
          ) : (
            <>
              <Dados
                campos={[
                  ['Tipo de transação', rotulo(item)],
                  ['Identificador', item.id],
                  ['Valor', (item.valor < 0 ? '↗ ' : '↙ ') + dinheiro],
                  ...comentario,
                  ...pessoa('Contato', contato),
                ]}
              />
              {item.status === 'efetivado' &&
                (pix || item.canal === 'TED' || item.canal === 'TEF') && (
                  <BotaoPrimario titulo="2ª via do comprovante" aoTocar={() => mostrar(true)} />
                )}
            </>
          )}
        </ScrollView>
        <BottomSheet aberto={via && !pix} titulo={titulo} aoFechar={voltar}>
          {comprovante}
        </BottomSheet>
        <BottomSheet aberto={novo} titulo="Novo Pix" aoFechar={() => iniciar(false)}>
          <Text style={s.texto}>O envio de Pix ainda não está disponível nesta versão.</Text>
          <BotaoSecundario titulo="Voltar ao comprovante" aoTocar={() => iniciar(false)} />
        </BottomSheet>
      </SafeAreaView>
    </Modal>
  )
}
