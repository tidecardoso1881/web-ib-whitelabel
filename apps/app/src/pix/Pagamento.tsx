import { usePix } from './usePix'
import { Comprovante } from './Comprovante'
import { useState } from 'react'
import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { dia } from '../formatar'
import { useSessao } from '../sessao'
import { enviarPix, transferir } from '../servicos/pix'
import { modoDemo } from '../servicos/cliente'
import {
  useTema,
  Campo,
  BotaoPrimario,
  BotaoSecundario,
  BottomSheet,
  LinhaLista,
  valorMonetario,
} from '../ui'
import { confirmarTransacao } from '../seguranca/confirmacao'
import { ConfirmacaoSenhaToken } from '../seguranca/ConfirmacaoSenhaToken'
import { Tela, Contas } from './AreaPix'
import { hoje, valorPix, limitePix, type Contato } from './regras'
interface FinalizarProps {
  alvo: Contato
  data: string | null
  inicial?: string
  favorito?: boolean
}
export function Finalizar({ alvo, data, inicial = '', favorito = false }: FinalizarProps) {
  const { conta, oculto, contas, lista, atualizar, agendar } = usePix()
  const { definir } = useSessao()
  const [valor, editar] = useState(inicial)
  const [pedido, abrir] = useState('')
  const [resultado, concluir] = useState('')
  const [ocupado, ocupar] = useState(false)
  const [erro, falhou] = useState(false)
  const [etapa, mudarEtapa] = useState<'resumo' | 'senha'>('resumo')
  const s = useTema()
  const quantia = valorPix.safeParse(valor).data
  const tef = alvo.canal === 'TEF'
  const destino = contas.find((c) => c.conta === alvo.chave && c.id !== conta.id)
  const limite = alvo.canal === 'Pix' ? Math.min(limitePix, conta.saldo) : conta.saldo
  async function confirmar() {
    if (ocupado) return
    ocupar(true)
    falhou(false)
    const como = await confirmarTransacao()
    if (como === 'biometria') return enviar()
    ocupar(false)
    if (como === 'senha') mudarEtapa('senha')
  }
  async function enviar() {
    if (!quantia || !data) return ocupar(false)
    ocupar(true)
    falhou(false)
    try {
      if (tef) {
        if (!destino) throw new Error()
        const r = await transferir(conta.id, destino, quantia, data, pedido)
        if (r.tipo === 'registrada') {
          definir({ ...conta, saldo: Math.round((conta.saldo + r.lancamento.valor) * 100) / 100 })
          concluir('Transferência realizada · ' + r.lancamento.id)
        } else concluir('Enviada para aprovação')
      } else {
        const enviado =
          alvo.canal === 'Pix' && data <= hoje()
            ? await enviarPix(conta.id, alvo.nome, quantia, data, pedido)
            : undefined
        if (enviado) definir({ ...conta, saldo: enviado.saldo })
        if (data > hoje() && alvo.canal === 'Pix') agendar((anteriores) => [...anteriores, quantia])
        if (favorito) atualizar([alvo, ...lista.filter((c) => c.chave !== alvo.chave)])
        concluir(
          data > hoje()
            ? 'Agendamento simulado'
            : enviado
              ? 'Pix enviado · ' + pedido
              : 'Transferência simulada com sucesso',
        )
      }
    } catch {
      falhou(true)
    } finally {
      ocupar(false)
    }
  }
  function fechar() {
    if (ocupado) return
    if (resultado) {
      router.dismissTo('/pix')
      return
    }
    abrir('')
    mudarEtapa('resumo')
    falhou(false)
  }
  if (resultado && alvo.canal === 'Pix' && data && quantia)
    return (
      <Comprovante
        alvo={alvo}
        data={data}
        valor={quantia}
        id={pedido}
        resultado={resultado}
        fechar={fechar}
      />
    )
  return (
    <>
      <Campo
        rotulo="Valor"
        placeholder="0,00"
        keyboardType="decimal-pad"
        secureTextEntry={oculto}
        value={valor}
        onChangeText={editar}
        maxLength={13}
        erro={
          valor && !quantia
            ? 'Informe um valor positivo em reais.'
            : quantia && quantia > limite
              ? 'Valor acima do saldo ou limite.'
              : undefined
        }
      />
      <BotaoPrimario
        titulo="Continuar"
        desabilitado={
          !quantia || quantia > limite || !data || !alvo.nome || !alvo.chave || (tef && !destino)
        }
        aoTocar={() => abrir('app-' + Date.now())}
      />
      <BottomSheet
        titulo={resultado || 'Confirmar ' + alvo.canal}
        aberto={!!pedido}
        aoFechar={fechar}
      >
        <LinhaLista titulo={alvo.nome} subtitulo={alvo.chave} />
        <Text style={s.forte}>
          {valorMonetario(quantia ?? 0, oculto)} · {data && dia(data)}
        </Text>
        {!tef && !modoDemo && <Text style={s.detalhe}>Simulação sem movimentação de saldo.</Text>}
        {resultado ? (
          <BotaoPrimario titulo="Voltar ao Pix" aoTocar={fechar} />
        ) : (
          <>
            {etapa === 'senha' ? (
              <ConfirmacaoSenhaToken ocupado={ocupado} aoConfirmar={enviar} />
            ) : (
              <BotaoPrimario titulo="Confirmar" ocupado={ocupado} aoTocar={confirmar} />
            )}
            {erro && (
              <Text accessibilityRole="alert" style={s.erro}>
                Não foi possível confirmar. Tente novamente.
              </Text>
            )}
            <BotaoSecundario titulo="Cancelar" desabilitado={ocupado} aoTocar={fechar} />
          </>
        )}
      </BottomSheet>
    </>
  )
}
export function Pagamento() {
  const { destino, salvar, conta, selecionar } = usePix()
  const [nome, editar] = useState(destino?.nome ?? '')
  const [agencia, mudar] = useState(destino?.chave ? '0001' : '')
  const [numero, definir] = useState(destino?.chave ?? '')
  const s = useTema()
  if (!destino)
    return (
      <Tela>
        <BotaoPrimario titulo="Escolher favorecido" aoTocar={() => router.replace('/transferir')} />
      </Tela>
    )
  const tef = destino.canal === 'TEF'
  const manual = destino.canal === 'TED' || !destino.chave
  const valida = /^\d{4}$/.test(agencia) && /^\d{1,12}(-\d)?$/.test(numero)
  return (
    <Tela>
      <Text style={s.titulo}>Transferência {destino.canal}</Text>
      {tef && destino.chave === conta.conta ? (
        <Contas
          outras
          aoEscolher={(c) => selecionar({ nome: c.razaoSocial, chave: c.conta, canal: 'TEF' })}
        />
      ) : (
        <>
          {manual ? (
            <View style={s.grupo}>
              <Campo rotulo="Nome do favorecido" value={nome} onChangeText={editar} />
              <Campo
                rotulo="Agência"
                keyboardType="number-pad"
                maxLength={4}
                value={agencia}
                onChangeText={mudar}
              />
              <Campo
                rotulo="Conta"
                value={numero}
                onChangeText={definir}
                maxLength={14}
                erro={numero && !valida ? 'Confira a agência e a conta.' : undefined}
              />
            </View>
          ) : (
            <LinhaLista titulo={destino.nome} subtitulo={destino.chave} />
          )}
          <Finalizar
            alvo={
              manual
                ? { ...destino, nome: nome.trim(), chave: valida ? agencia + ' / ' + numero : '' }
                : destino
            }
            data={hoje()}
            favorito={!manual && salvar}
          />
        </>
      )}
    </Tela>
  )
}
