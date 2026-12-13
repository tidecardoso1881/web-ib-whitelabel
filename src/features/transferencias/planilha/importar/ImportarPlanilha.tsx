import { Download, FileText } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/actions/Button'
import { FileDrop } from '@/components/fields/FileDrop'
import { baixarModeloPlanilha, exemploDePlanilha, nomeExemploPlanilha } from './exemploPlanilha'
import {
  lerPlanilhaCsv,
  limiteBytesPlanilha,
  limiteLinhasPlanilha,
  type LinhaPlanilha,
} from './planilha'

interface ImportarPlanilhaProps {
  onImportar: (nomeArquivo: string, linhas: LinhaPlanilha[]) => void
}

async function lerArquivoCsv(arquivo: File) {
  const bytes = await arquivo.arrayBuffer().catch(() => {
    throw new Error('Não foi possível ler o arquivo. Escolha o CSV de novo.')
  })
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('Salve o arquivo como CSV em UTF-8 e tente de novo.')
  }
}

export function ImportarPlanilha({ onImportar }: ImportarPlanilhaProps) {
  const titulo = useId()
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [lendo, setLendo] = useState(false)
  const [erro, setErro] = useState<string>()

  async function escolherArquivo(selecionado: File | null) {
    setArquivo(selecionado)
    setErro(undefined)
    if (!selecionado) return

    setLendo(true)
    let linhas: LinhaPlanilha[]
    try {
      linhas = lerPlanilhaCsv(await lerArquivoCsv(selecionado))
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : 'Não foi possível importar o CSV.')
      setArquivo(null)
      return
    } finally {
      setLendo(false)
    }
    onImportar(selecionado.name, linhas)
  }

  return (
    <section
      aria-labelledby={titulo}
      className="flex min-w-0 flex-col gap-5 rounded-lg bg-surface p-4 shadow-card lg:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titulo} className="text-subtitle text-content">
          Importar planilha
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" size="sm" icon={Download} onClick={baixarModeloPlanilha}>
            Baixar modelo
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={FileText}
            disabled={lendo}
            onClick={() => onImportar(nomeExemploPlanilha, exemploDePlanilha())}
          >
            Usar planilha de exemplo
          </Button>
        </div>
      </div>
      <FileDrop
        label="Escolher arquivo CSV"
        hint={`CSV em UTF-8 com até ${limiteLinhasPlanilha} pagamentos e 5 MB.`}
        accept=".csv"
        maxSize={limiteBytesPlanilha}
        file={arquivo}
        disabled={lendo}
        onFileChange={(selecionado) => void escolherArquivo(selecionado)}
        error={erro}
      />
      {lendo && <p role="status">Lendo planilha…</p>}
    </section>
  )
}
