import { deriveTokens, type ThemeMode } from '@ib/tema'
import { StyleSheet, useColorScheme } from 'react-native'
import { marca } from '../ui/tema'

// Mesma unidade de 4 px e mesmos tokens do ui/tema.ts; aqui ficam só os estilos que o catálogo não tem.
export const u = 4
export const margemDaPagina = 5 * u
export const larguraMaxima = 140 * u
const borda = StyleSheet.hairlineWidth

function estilos(modo: ThemeMode) {
  const c = deriveTokens(marca, modo)
  const texto = c['content-primary']
  const fundo = c['bg-app']
  const detalhe = modo === 'dark' ? c['content-muted'] : c['content-secondary']
  const linha = modo === 'dark' ? c['brand-primary-subtle'] : c['line-subtle']
  const tinta = c['content-on-brand']
  const marcaFundo = c['brand-fill']
  // Cabeçalho: no Claro, conteúdo do tema com a marca só de destaque; no Escuro, texto sobre o bloco da marca.
  const claro = modo === 'light'
  const topoDetalhe = claro ? detalhe : tinta
  const topoDestaque = claro ? c['brand-primary'] : tinta
  const topoSobreDestaque = claro ? c['bg-surface'] : marcaFundo
  const superficie = modo === 'dark' ? c['bg-app-end'] : c['bg-surface']
  const circulo = { width: 10 * u, height: 10 * u, borderRadius: 5 * u }
  const cartao = {
    backgroundColor: fundo,
    borderWidth: borda,
    borderColor: linha,
    borderRadius: 2 * u,
    boxShadow: [{ offsetX: 0, offsetY: u, blurRadius: 3 * u, color: c['brand-primary-subtle'] }],
  }
  return StyleSheet.create({
    raiz: { flex: 1 },
    somenteLeitor: { position: 'absolute', width: 1, height: 1, margin: -1, overflow: 'hidden' },
    sangria: { marginHorizontal: -margemDaPagina },
    // Cabeçalho
    coluna: { width: '100%', maxWidth: larguraMaxima, alignSelf: 'center', gap: 4 * u },
    colunaCompacta: { gap: 2 * u },
    cabecalhoCompacto: { paddingVertical: 3 * u, paddingHorizontal: margemDaPagina },
    topo: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2 * u,
    },
    acoesTopo: { flexDirection: 'row', alignItems: 'center', gap: 3 * u },
    circulo: {
      ...circulo,
      borderWidth: 1.5,
      borderColor: topoDestaque,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatar: {
      ...circulo,
      backgroundColor: topoDestaque,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarTexto: { color: topoSobreDestaque, fontWeight: '700', fontSize: 14 },
    selo: {
      position: 'absolute',
      right: -u,
      bottom: -u,
      minWidth: 4.5 * u,
      height: 4.5 * u,
      borderRadius: 2.5 * u,
      paddingHorizontal: 1,
      backgroundColor: topoDestaque,
      alignItems: 'center',
      justifyContent: 'center',
    },
    seloTexto: { color: topoSobreDestaque, fontSize: 11, fontWeight: '700' },
    cupula: {
      width: 4 * u,
      height: 3.5 * u,
      borderTopLeftRadius: 2 * u,
      borderTopRightRadius: 2 * u,
      borderWidth: 1.5,
      borderBottomWidth: 0,
      borderColor: topoDestaque,
    },
    aba: { width: 5 * u, height: 1.5, borderRadius: 1, backgroundColor: topoDestaque },
    badalo: {
      width: 1.5 * u,
      height: 1,
      marginTop: 1,
      borderRadius: 1,
      backgroundColor: topoDestaque,
    },
    dados: { fontSize: 12, lineHeight: 4 * u, fontWeight: '600', color: topoDetalhe },
    saldoGrande: { fontSize: 6 * u, fontWeight: '700', color: topoDestaque },
    saldoCompacto: { fontSize: 4 * u, fontWeight: '700', color: topoDestaque },
    linhaSaldo: { flexDirection: 'row', alignItems: 'center', gap: 2 * u },
    verExtrato: { alignSelf: 'flex-end' },
    // Espaço no fim das telas rolantes para o botão flutuante não cobrir o último item.
    fimDaPagina: { paddingBottom: 28 * u },
    // Seções
    rotuloAba: { minHeight: 8 * u, justifyContent: 'center' },
    abaAtiva: { fontSize: 14, fontWeight: '700', color: texto },
    abaInativa: { fontSize: 14, fontWeight: '600', color: detalhe },
    cartaoGrafico: {
      borderWidth: borda,
      borderColor: linha,
      borderRadius: 2 * u,
      padding: 4 * u,
      gap: 4 * u,
      alignItems: 'center',
    },
    chipsCompactos: { flexDirection: 'row', alignItems: 'center', gap: u },
    chipCompacto: { paddingHorizontal: 3 * u },
    textoChip: { fontSize: 14 },
    anel: { alignItems: 'center', justifyContent: 'center' },
    segmento: { position: 'absolute', top: 0 },
    segmentoCheio: { backgroundColor: texto },
    segmentoVazio: { backgroundColor: linha },
    centroAnel: { alignItems: 'center', gap: u },
    centroTitulo: { fontSize: 14, fontWeight: '600', color: texto },
    centroValor: { fontSize: 14, color: texto },
    agendadas: {
      ...cartao,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3 * u,
      padding: 3 * u,
    },
    redondo: {
      width: 8 * u,
      height: 8 * u,
      borderRadius: 4 * u,
      backgroundColor: superficie,
      alignItems: 'center',
      justifyContent: 'center',
    },
    acessos: { flexDirection: 'row', gap: 4 * u },
    acesso: {
      ...cartao,
      flex: 1,
      minHeight: 22 * u,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2 * u,
      padding: 3 * u,
    },
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3 * u,
      padding: 4 * u,
      borderRadius: 2 * u,
      backgroundColor: superficie,
      overflow: 'hidden',
    },
    arte: { width: 30 * u, height: 24 * u, alignItems: 'center', justifyContent: 'center' },
    cartaoArte: {
      width: 26 * u,
      height: 17 * u,
      borderRadius: 2.5 * u,
      padding: 3 * u,
      backgroundColor: marcaFundo,
      transform: [{ rotate: '-18deg' }],
    },
    chipArte: { width: 5 * u, height: 4 * u, borderRadius: u, backgroundColor: tinta },
    textoBanner: { flex: 1, gap: 2 * u, alignItems: 'flex-end' },
    destaque: { fontSize: 14, fontWeight: '700', textAlign: 'right', color: texto },
    apoio: { fontSize: 12, lineHeight: 4 * u, textAlign: 'right', color: texto },
    linhaValor: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2 * u,
    },
    divisor: { height: borda, backgroundColor: linha },
    acao: {
      ...cartao,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3 * u,
      padding: 3 * u,
      minHeight: 16 * u,
    },
    iconeAcao: { width: 8 * u, alignItems: 'center' },
    // Trocar de conta e Filtrar
    voltar: { flexDirection: 'row', alignItems: 'center', gap: 2 * u },
    tituloCentral: { flex: 1, textAlign: 'center' },
    busca: { flexDirection: 'row', alignItems: 'center', gap: 2 * u },
    campoBusca: {
      flex: 1,
      borderRadius: 5.5 * u,
      backgroundColor: superficie,
      borderWidth: 0,
      paddingHorizontal: 3 * u,
    },
    entradaBusca: { flex: 1, minHeight: 11 * u, fontSize: 4 * u, borderWidth: 0, outlineWidth: 0 },
    cartaoConta: {
      borderWidth: borda,
      borderColor: linha,
      borderRadius: 2 * u,
      padding: 4 * u,
      gap: 2 * u,
    },
    saldoConta: {
      alignSelf: 'flex-start',
      borderRadius: u,
      paddingHorizontal: 2 * u,
      paddingVertical: 1,
      backgroundColor: marcaFundo,
    },
    opcao: {
      minHeight: 11 * u,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3 * u,
      paddingLeft: 3 * u,
    },
    marcador: {
      width: 5 * u,
      height: 5 * u,
      borderRadius: 2.5 * u,
      borderWidth: 1.5,
      borderColor: texto,
      alignItems: 'center',
      justifyContent: 'center',
    },
    marcadorCheio: {
      width: 2.5 * u,
      height: 2.5 * u,
      borderRadius: 1.25 * u,
      backgroundColor: texto,
    },
    // Token
    digitos: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 * u },
    digito: { fontSize: 6 * u, fontWeight: '600', color: texto },
    barra: { height: 1.5 * u, borderRadius: u, backgroundColor: linha, overflow: 'hidden' },
    barraCheia: { height: '100%', backgroundColor: marcaFundo },
    centro: { textAlign: 'center' },
    // QR code
    leitor: {
      flex: 1,
      backgroundColor: '#000000',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8 * u,
      padding: 5 * u,
    },
    leitorTexto: { color: '#ffffff', fontSize: 16, lineHeight: 6 * u, textAlign: 'center' },
    moldura: { width: 60 * u, height: 50 * u, alignItems: 'center', justifyContent: 'center' },
    // Cantos e linha de varredura em âmbar, como o guia de câmera do protótipo (não é cor da marca).
    canto: { position: 'absolute', width: 8 * u, height: 8 * u, borderColor: '#ffb020' },
    iconeQr: { width: 6 * u, height: 6 * u, flexDirection: 'row', flexWrap: 'wrap', gap: u },
    iconeQrCelula: { width: 2.5 * u, height: 2.5 * u, borderWidth: 2, borderColor: '#ffffff' },
    iconeQrPonto: { width: 1.5 * u, height: 1.5 * u, borderWidth: 0, backgroundColor: '#ffffff' },
    codigoQr: { width: 42 * u, height: 42 * u, backgroundColor: '#ffffff' },
    celulaQr: { position: 'absolute', backgroundColor: '#000000' },
    varredura: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#ffb020' },
    // Esqueleto
    bloco: { backgroundColor: superficie, borderRadius: 2 * u },
    blocoMarca: { backgroundColor: topoDetalhe, opacity: 0.25, borderRadius: u },
  })
}
const temas = { light: estilos('light'), dark: estilos('dark') }
export function useEstilosInicio() {
  return temas[useColorScheme() === 'dark' ? 'dark' : 'light']
}
