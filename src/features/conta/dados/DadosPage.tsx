import { FilePenLine } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/actions/Button'
import { DataTable } from '@/components/data/DataTable'
import { columnsFor } from '@/components/data/tableSetup'
import { Badge } from '@/components/feedback/Badge'
import { ConsultaEstado } from '@/components/feedback/ConsultaEstado'
import { useToast } from '@/components/feedback/toastContext'
import { servicos } from '@/servicos'
import type { DadosCadastrais, SolicitacaoAlteracao } from '@/servicos/contratos/usuario'
import { useConsulta, useMutacao } from '@/servicos/react'
import { ContaPageHeader } from '../comum/ContaPageHeader'
import { useContaId, useUsuarioId } from '../comum/usePerfil'
import { SolicitarAlteracao } from './SolicitarAlteracao'

type Representante = DadosCadastrais['representantes'][number]

const FUSO = 'America/Sao_Paulo'
const diaBR = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: FUSO })
/** Data pura (AAAA-MM-DD) sem deslocar de dia pelo fuso. */
const dataPura = (d: string) => d.split('-').reverse().join('/')

const colRep = columnsFor<Representante>()
const colunasRepresentantes = colRep.columns([
  colRep.accessor('nome', { header: 'Nome', sortFn: 'text' }),
  colRep.accessor('cpfMascarado', { header: 'CPF', enableSorting: false }),
  colRep.accessor('cargo', { header: 'Cargo', sortFn: 'text' }),
  colRep.accessor('poderes', { header: 'Poderes', sortFn: 'text' }),
])

const colSol = columnsFor<SolicitacaoAlteracao>()
const colunasSolicitacoes = colSol.columns([
  colSol.accessor('protocolo', { header: 'Protocolo', sortFn: 'text' }),
  colSol.accessor('criadaEm', {
    header: 'Enviada em',
    sortFn: 'alphanumeric',
    cell: (c) => diaBR(c.getValue()),
  }),
  colSol.accessor('motivo', {
    header: 'Motivo',
    enableSorting: false,
    cell: (c) => <span className="line-clamp-2 break-words">{c.getValue()}</span>,
  }),
  colSol.accessor('status', {
    header: 'Situação',
    enableSorting: false,
    cell: () => <Badge tone="atencao">Em análise</Badge>,
  }),
])

/** Dados cadastrais (H12.4): empresa, endereço, contato, representantes, conta e pedidos de alteração. */
export function DadosPage() {
  const usuario = useUsuarioId()
  const conta = useContaId()
  const toast = useToast()
  const [abrindo, setAbrindo] = useState(false)

  const dados = useConsulta(
    usuario ? ['usuario', usuario] : null,
    () => servicos.usuario.dadosCadastrais({ usuario, conta }),
    [usuario, conta],
  )
  const solicitacoes = useConsulta(
    usuario ? ['usuario', usuario] : null,
    () => servicos.usuario.solicitacoes({ usuario, conta }),
    [usuario, conta],
  )
  const solicitar = useMutacao((motivo: string) =>
    servicos.usuario.solicitarAlteracao({ usuario, conta, motivo }),
  )

  const enviar = async (motivo: string) => {
    const criada = await solicitar.executar(motivo).catch((erro: { mensagem?: string }) => {
      throw new Error(erro.mensagem ?? 'Tente de novo em instantes.')
    })
    toast({ title: 'Solicitação enviada', description: `Protocolo ${criada.protocolo}.` })
    return criada.protocolo
  }

  const d = dados.dados
  return (
    <>
      <ContaPageHeader
        title="Dados cadastrais"
        subtitle="Os dados da sua empresa e da conta. Para mudar algo, envie uma solicitação."
        actions={
          <Button icon={FilePenLine} disabled={!d} onClick={() => setAbrindo(true)}>
            Solicitar alteração
          </Button>
        }
      />
      <ConsultaEstado carregando={dados.carregando} erro={dados.erro} recarregar={dados.recarregar}>
        {d && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Secao titulo="Empresa">
                <Dado nome="Razão social">{d.empresa.razaoSocial}</Dado>
                <Dado nome="Nome fantasia">{d.empresa.nomeFantasia}</Dado>
                <Dado nome="CNPJ">{d.empresa.cnpj}</Dado>
                <Dado nome="Abertura">{dataPura(d.empresa.aberturaEm)}</Dado>
                <Dado nome="Natureza">{d.empresa.natureza}</Dado>
              </Secao>
              <Secao titulo="Endereço">
                <Dado nome="Logradouro">
                  {d.endereco.logradouro}, {d.endereco.numero}
                </Dado>
                <Dado nome="Bairro">{d.endereco.bairro}</Dado>
                <Dado nome="Cidade">
                  {d.endereco.cidade} - {d.endereco.uf}
                </Dado>
                <Dado nome="CEP">{d.endereco.cep}</Dado>
              </Secao>
              <Secao titulo="Contato">
                <Dado nome="E-mail">{d.contato.email}</Dado>
                <Dado nome="Telefone">{d.contato.telefone}</Dado>
              </Secao>
              <Secao titulo="Conta">
                <Dado nome="Agência">{d.conta.agencia}</Dado>
                <Dado nome="Conta">{d.conta.numero}</Dado>
              </Secao>
            </div>

            <section
              aria-labelledby="dados-representantes"
              className="flex flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
            >
              <h2 id="dados-representantes" className="text-subtitle font-bold text-content">
                Representantes
              </h2>
              <DataTable
                caption="Representantes da empresa"
                data={d.representantes}
                columns={colunasRepresentantes}
                getRowId={(r) => r.cpfMascarado + r.nome}
                getRowLabel={(r) => `representante ${r.nome}`}
                pageSize={0}
                emptyText="Nenhum representante cadastrado."
              />
            </section>
          </div>
        )}
      </ConsultaEstado>

      <section
        aria-labelledby="dados-solicitacoes"
        className="flex flex-col gap-4 rounded-lg bg-surface p-6 shadow-card"
      >
        <h2 id="dados-solicitacoes" className="text-subtitle font-bold text-content">
          Solicitações de alteração
        </h2>
        <ConsultaEstado
          carregando={solicitacoes.carregando}
          erro={solicitacoes.erro}
          recarregar={solicitacoes.recarregar}
          vazio={solicitacoes.dados?.length === 0}
          tituloVazio="Nenhuma solicitação"
          mensagemVazia="Use “Solicitar alteração” para pedir uma mudança nos dados."
        >
          {solicitacoes.dados && (
            <DataTable
              caption="Solicitações de alteração desta conta"
              data={solicitacoes.dados}
              columns={colunasSolicitacoes}
              getRowId={(s) => s.protocolo}
              getRowLabel={(s) => `solicitação ${s.protocolo}`}
              pageSize={10}
            />
          )}
        </ConsultaEstado>
      </section>

      {abrindo && (
        <SolicitarAlteracao onOpenChange={(a) => !a && setAbrindo(false)} onEnviar={enviar} />
      )}
    </>
  )
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg bg-surface p-6 shadow-card">
      <h2 className="text-subtitle font-bold text-content">{titulo}</h2>
      <dl className="flex flex-col gap-3">{children}</dl>
    </section>
  )
}

function Dado({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-detail text-content-secondary">{nome}</dt>
      <dd className="text-body break-words text-content">{children}</dd>
    </div>
  )
}
