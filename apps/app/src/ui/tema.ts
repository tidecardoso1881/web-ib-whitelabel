import { brandSchema, deriveTokens, type ThemeMode } from '@ib/tema'
import { StyleSheet, useColorScheme } from 'react-native'

export const marca = brandSchema.parse({
  name: 'Conta PJ',
  colors: { primary: '#181818', secondary: '#181818' },
})
const u = 4
const raio = 2 * u
const margem = 5 * u
const alvo = 11 * u
const corpo = 4 * u
const pequeno = 14
const borda = StyleSheet.hairlineWidth

function estilos(modo: ThemeMode) {
  const c = deriveTokens(marca, modo)
  const texto = c['content-primary']
  const fundo = c['bg-app']
  const detalhe = modo === 'dark' ? c['content-muted'] : c['content-secondary']
  const linha = modo === 'dark' ? c['brand-primary-subtle'] : c['line-subtle']
  const tinta = c['content-on-brand']
  const marcaFundo = c['brand-fill']
  const superficie = modo === 'dark' ? c['bg-app-end'] : c['bg-surface']
  // Cabeçalho da conta (ui/Cabecalho.tsx). No Escuro é o bloco na cor da marca, com texto de
  // contraste. No Claro é a superfície clara do tema, com o conteúdo do tema, e a marca entra só
  // como destaque (saldo, ícones e filete); brand-primary já sai do tema com contraste AA.
  const claro = modo === 'light'
  const topoFundo = claro ? c['bg-surface'] : marcaFundo
  const topoTexto = claro ? texto : tinta
  const topoDetalhe = claro ? detalhe : tinta
  const topoDestaque = claro ? c['brand-primary'] : tinta
  return StyleSheet.create({
    tela: { flex: 1, backgroundColor: fundo },
    pagina: {
      width: '100%',
      maxWidth: 140 * u,
      alignSelf: 'center',
      flexGrow: 1,
      gap: 6 * u,
      paddingHorizontal: margem,
      paddingBottom: 30 * u,
    },
    grupo: { gap: 2 * u },
    faixa: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2 * u,
    },
    flex: { flex: 1, gap: u },
    titulo: { fontWeight: '600', fontSize: 5 * u, color: texto },
    texto: { fontSize: corpo, color: texto },
    forte: { fontSize: corpo, fontWeight: '600', color: texto },
    detalhe: { fontSize: pequeno, lineHeight: 5 * u, color: detalhe },
    erro: { fontSize: pequeno, color: c['content-danger'] },
    cabecalho: {
      backgroundColor: marcaFundo,
      padding: margem,
      gap: 4 * u,
      borderBottomLeftRadius: margem,
      borderBottomRightRadius: margem,
    },
    inverso: { color: tinta },
    saldo: { fontSize: 6 * u, fontWeight: '700', color: tinta },
    // Somam-se a `cabecalho`, `titulo`, `texto`, `detalhe`, `icone`, `saldo`, `olho`, `pupila` e
    // `risco`, que a Início também usa e que seguem como estão.
    cabecalhoConta: {
      backgroundColor: topoFundo,
      borderBottomWidth: claro ? u / 2 : 0,
      borderBottomColor: topoDestaque,
    },
    cabecalhoTexto: { color: topoTexto },
    cabecalhoDetalhe: { color: topoDetalhe },
    cabecalhoDestaque: { color: topoDestaque },
    cabecalhoOlho: { borderColor: topoDestaque },
    cabecalhoTraco: { backgroundColor: topoDestaque },
    icone: { fontSize: 6 * u, color: texto },
    toque: { minWidth: alvo, minHeight: alvo, alignItems: 'center', justifyContent: 'center' },
    botao: {
      borderRadius: raio,
      minHeight: alvo,
      paddingHorizontal: 4 * u,
      paddingVertical: 2 * u,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primario: { backgroundColor: marcaFundo },
    secundario: { borderWidth: borda, borderColor: texto },
    pressionado: { opacity: 0.75 },
    inativo: { backgroundColor: superficie, borderColor: linha, borderWidth: borda },
    campo: {
      borderRadius: raio,
      borderWidth: borda,
      borderColor: detalhe,
      minHeight: alvo,
      paddingHorizontal: 3 * u,
      fontSize: corpo,
      color: texto,
    },
    foco: { borderColor: c['line-focus'], borderWidth: 2 },
    resumo: {
      borderWidth: borda,
      borderColor: linha,
      borderRadius: raio,
      padding: 4 * u,
      gap: 4 * u,
    },
    linha: {
      minHeight: 16 * u,
      paddingVertical: 2 * u,
      borderBottomWidth: borda,
      borderColor: linha,
    },
    faixaAtalhos: { gap: 8 * u, paddingVertical: 4 * u, paddingHorizontal: margem },
    atalho: {
      backgroundColor: fundo,
      borderWidth: borda,
      borderColor: linha,
      borderRadius: raio,
      padding: 3 * u,
      minWidth: 22.5 * u,
      minHeight: 22.5 * u,
      justifyContent: 'space-between',
      boxShadow: [{ offsetX: 0, offsetY: u, blurRadius: 3 * u, color: c['brand-primary-subtle'] }],
    },
    chip: {
      backgroundColor: superficie,
      paddingHorizontal: 4 * u,
      paddingVertical: 1.5 * u,
      borderRadius: alvo,
    },
    areaComAtalhos: { marginBottom: 22 * u },
    flutuante: {
      position: 'absolute',
      alignSelf: 'center',
      bottom: 4 * u,
      minWidth: 26 * u,
      minHeight: 16 * u,
      borderRadius: alvo,
      backgroundColor: marcaFundo,
    },
    sombra: { flex: 1, justifyContent: 'flex-end', backgroundColor: marcaFundo + '99' },
    painel: {
      backgroundColor: fundo,
      borderTopLeftRadius: 3 * u,
      borderTopRightRadius: 3 * u,
      maxHeight: '90%',
      padding: margem,
      gap: 3 * u,
    },
    alca: {
      width: 37 * u,
      height: u,
      borderRadius: raio,
      alignSelf: 'center',
      backgroundColor: linha,
    },
    olho: {
      width: 4 * u,
      height: 4 * u,
      borderWidth: 2,
      borderColor: tinta,
      borderTopLeftRadius: 3 * u,
      borderBottomRightRadius: 3 * u,
      transform: [{ rotate: '45deg' }],
      alignItems: 'center',
      justifyContent: 'center',
    },
    pupila: { width: 1.5 * u, height: 1.5 * u, borderRadius: u, backgroundColor: tinta },
    risco: {
      position: 'absolute',
      width: 6 * u,
      height: 2,
      backgroundColor: tinta,
      transform: [{ rotate: '45deg' }],
    },
  })
}
const temas = { light: estilos('light'), dark: estilos('dark') }
export function useTema() {
  return temas[useColorScheme() === 'dark' ? 'dark' : 'light']
}
