export async function baixar(titulo: string, message: string) {
  const arquivo = new Blob([titulo + '\n' + message], { type: 'text/plain;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(arquivo)
  link.download = titulo + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
