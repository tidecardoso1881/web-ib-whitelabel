import {
  cabecalhoExtrato,
  linhaDoExtrato,
  nomeDoExtrato,
  periodoDoExtrato,
  type DadosExportacao,
} from './arquivosExtrato'

/** Extrato impresso em A4 horizontal. As medidas abaixo são em milímetros. */
export async function baixarExtratoPdf(dados: DadosExportacao) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' })
  const margem = 14
  const larguras = [25, 16, 25, 60, 65, 28, 32]
  const limite = doc.internal.pageSize.getHeight() - margem
  const direita = doc.internal.pageSize.getWidth() - margem
  let y = 0

  const linhaDoPdf = (celulas: string[][], linhaY: number) => {
    let x = margem
    celulas.forEach((linhas, i) => {
      const largura = larguras[i]
      const ultima = i === larguras.length - 1
      doc.text(linhas, ultima ? x + largura - 4 : x, linhaY, {
        align: ultima ? 'right' : 'left',
      })
      x += largura
    })
  }

  const iniciarPagina = () => {
    doc.setFont('helvetica', 'bold').setFontSize(17)
    doc.text('Extrato da conta', margem, margem)
    doc.setFont('helvetica', 'normal').setFontSize(10)
    doc.text(`Conta ${dados.conta} · ${periodoDoExtrato(dados)}`, margem, margem + 7)
    doc.text(`Página ${doc.getNumberOfPages()}`, direita, margem, { align: 'right' })
    if (dados.ocultarValores) doc.text('Valores ocultos', direita, margem + 7, { align: 'right' })

    doc.setFont('helvetica', 'bold').setFontSize(9)
    linhaDoPdf(
      cabecalhoExtrato.map((texto) => [texto]),
      margem + 18,
    )
    doc.setLineWidth(0.15).line(margem, margem + 20, direita, margem + 20)
    doc.setFont('helvetica', 'normal')
    y = margem + 26
  }

  iniciarPagina()
  if (dados.itens.length === 0) doc.text('Nenhuma movimentação no período e filtros.', margem, y)

  for (const item of dados.itens) {
    const { campos, valor } = linhaDoExtrato(item, dados.ocultarValores)
    const celulas = [...campos, valor].map<string[]>((texto, i) =>
      doc.splitTextToSize(texto.replace(/\s+/gu, ' '), larguras[i] - 4),
    )
    const altura = 4 * Math.max(1, ...celulas.map((linhas) => linhas.length))
    if (y + altura > limite) {
      doc.addPage()
      iniciarPagina()
    }
    linhaDoPdf(celulas, y)
    doc.line(margem, y + altura - 2, direita, y + altura - 2)
    y += altura + 3
  }

  doc.setProperties({ title: 'Extrato da conta' })
  doc.save(`${nomeDoExtrato(dados)}.pdf`)
}
