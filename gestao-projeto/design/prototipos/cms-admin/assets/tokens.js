/*
 * Tokens do console do CMS (protótipo).
 *
 * Fonte única das cores do console, nos dois temas. Escuro = os mesmos valores da ferramenta
 * "Monte seu banco" (`.ib-tool` em packages/ui/src/theme/theme.css), com UMA diferença: o fundo é
 * sólido (#0b1220) em vez do degradê, porque o texto "muted" (#9e9e9e) cai para cerca de 3,9:1
 * no fim do degradê (#0d3b40) e fica abaixo do AA. Claro = derivado da mesma cor principal da
 * Sinergia Soft (#3cc8c1), com os tons de texto e de marca escurecidos até o AA.
 *
 * Token NOVO proposto: `line-control` (borda de campo e de controle, 3:1 no mínimo). O
 * `line-subtle` (25% branco) fica em cerca de 2,2:1 e serve só de divisória decorativa.
 *
 * O arquivo escreve os tokens como variáveis CSS `--ib-*` e guarda o tema escolhido (Claro ou
 * Escuro) para as páginas do protótipo ficarem iguais entre si. Também alimenta contraste.html.
 */
;(function (root) {
  var T = {
    dark: {
      'bg-app': '#0b1220',
      'bg-app-end': '#0b1220',
      'bg-surface': 'rgb(255 255 255 / 5%)',
      'bg-surface-raised': 'rgb(255 255 255 / 10%)',
      'bg-overlay': 'rgb(0 0 0 / 75%)',
      'content-primary': '#ffffff',
      'content-secondary': 'rgb(255 255 255 / 75%)',
      'content-muted': '#9e9e9e',
      'content-on-brand': '#071f1e',
      'content-danger': '#f84b4b',
      'brand-primary': '#3cc8c1',
      'brand-fill': '#3cc8c1',
      'brand-primary-subtle': '#3cc8c126',
      'line-subtle': 'rgb(255 255 255 / 25%)',
      'line-control': 'rgb(255 255 255 / 45%)',
      'line-focus': '#3cc8c1',
      // Feedback: no Escuro são os valores do Design System.
      'feedback-danger': '#f84b4b',
      'feedback-success': '#2eba2f',
      'feedback-warning': '#e4c324',
      'feedback-attention': '#e78a1b',
      'feedback-info': '#338de1',
    },
    light: {
      'bg-app': '#ffffff',
      'bg-app-end': '#ffffff',
      'bg-surface': '#f6f9f9',
      'bg-surface-raised': '#ecf3f3',
      'bg-overlay': 'rgb(7 31 30 / 60%)',
      'content-primary': '#13201f',
      'content-secondary': '#3d4f4e',
      'content-muted': '#536564',
      'content-on-brand': '#071f1e',
      'content-danger': '#c62828',
      'brand-primary': '#006f6a',
      'brand-fill': '#3cc8c1',
      'brand-primary-subtle': '#006f6a1f',
      'line-subtle': '#e0e7e7',
      'line-control': '#6f8483',
      'line-focus': '#006f6a',
      // Feedback no Claro: tons mais escuros, para ponto, ícone e borda terem 3:1 sobre o branco.
      'feedback-danger': '#c62828',
      'feedback-success': '#1f8a2e',
      'feedback-warning': '#8a6d00',
      'feedback-attention': '#b45309',
      'feedback-info': '#1f6fbf',
    },
  }

  function bloco(tema) {
    return Object.keys(T[tema])
      .map(function (k) {
        return '--ib-' + k + ':' + T[tema][k]
      })
      .join(';')
  }

  var salvo = null
  try {
    salvo = root.localStorage.getItem('cms-tema')
  } catch (e) {
    salvo = null
  }
  var tema = salvo === 'light' || salvo === 'dark' ? salvo : 'dark'
  root.document.documentElement.setAttribute('data-theme', tema)

  var st = root.document.createElement('style')
  st.id = 'ib-tokens'
  st.textContent = ':root{' + bloco('dark') + '}html[data-theme="light"]{' + bloco('light') + '}'
  root.document.head.appendChild(st)

  root.CmsTokens = T
})(window)
