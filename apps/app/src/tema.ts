import { brandSchema, deriveTokens, type ThemeMode } from '@ib/tema'
import { StyleSheet, useColorScheme } from 'react-native'

const marca = brandSchema.parse({
  name: 'Conta PJ',
  colors: { primary: '#181818', secondary: '#181818' },
})
function estilos(modo: ThemeMode) {
  const cor = deriveTokens(marca, modo)
  const fundo = cor['bg-app']
  const texto = cor['content-primary']
  // O React Native não interpreta a sintaxe CSS de rgb com barra do tema escuro.
  const detalhe = modo === 'dark' ? cor['content-muted'] : cor['content-secondary']
  const espaco = 8
  return StyleSheet.create({
    tela: { flex: 1, backgroundColor: fundo },
    pagina: {
      flexGrow: 1,
      width: '100%',
      maxWidth: 560,
      alignSelf: 'center',
      padding: 3 * espaco,
      gap: 3 * espaco,
    },
    capa: { flex: 1, justifyContent: 'center', gap: 2 * espaco },
    titulo: { color: texto, fontSize: 32, fontWeight: '700', letterSpacing: -1 },
    secao: { fontSize: 19, fontWeight: '600', color: texto },
    texto: { fontSize: 16, color: texto, fontWeight: '500' },
    detalhe: { fontSize: 14, color: detalhe, lineHeight: 21 },
    faixa: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: espaco,
    },
    flex: { flex: 1, gap: espaco / 2 },
    cartao: { padding: 3 * espaco, borderRadius: 3 * espaco, gap: espaco, backgroundColor: texto },
    inverso: { color: fundo },
    acao: {
      backgroundColor: texto,
      borderRadius: 2 * espaco,
      padding: 2 * espaco,
      alignItems: 'center',
    },
    link: { justifyContent: 'center', minHeight: 6 * espaco },
    sublinhado: { textDecorationLine: 'underline' },
    pressionado: { opacity: 0.8 },
    linha: {
      paddingVertical: 2 * espaco,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: modo === 'dark' ? cor['brand-primary-subtle'] : cor['line-subtle'],
    },
    data: { backgroundColor: fundo, paddingVertical: espaco },
    selo: {
      alignSelf: 'flex-start',
      borderRadius: espaco,
      padding: espaco,
      backgroundColor: texto,
    },
    rotulo: { fontSize: 13, fontWeight: '700', letterSpacing: 1 },
    grafico: { flexDirection: 'row', alignItems: 'flex-end', gap: espaco / 2, height: 6 * espaco },
    barra: { backgroundColor: texto, width: espaco * 1.5, borderRadius: espaco / 2 },
    curta: { height: '45%' },
    media: { height: '70%' },
    longa: { height: '100%' },
  })
}
const temas = { light: estilos('light'), dark: estilos('dark') }
export function useTema() {
  return temas[useColorScheme() === 'dark' ? 'dark' : 'light']
}
