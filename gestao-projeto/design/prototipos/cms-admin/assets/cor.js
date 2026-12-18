/*
 * Cálculo de cor do protótipo do console do CMS.
 *
 * Faz, em versão simplificada, o que `deriveTokens` (packages/tema/src/derive.ts) faz no produto:
 * a partir da cor principal do parceiro, gera os tokens `--ib-*` dos dois temas, ajustando o tom
 * até o texto ter contraste AA (4,5:1). O produto usa OKLCH; aqui é HSL, só para o protótipo.
 * O mesmo arquivo roda no navegador (global `Cor`) e no Node (verificação de contraste).
 */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.Cor = factory()
})(typeof self !== 'undefined' ? self : this, function () {
  var AA = 4.5

  function hexToRgb(hex) {
    var h = hex.replace('#', '')
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  function rgbToHex(rgb) {
    return (
      '#' +
      rgb
        .map(function (v) {
          var n = Math.max(0, Math.min(255, Math.round(v)))
          return (n < 16 ? '0' : '') + n.toString(16)
        })
        .join('')
    )
  }
  function rgbToHsl(rgb) {
    var r = rgb[0] / 255,
      g = rgb[1] / 255,
      b = rgb[2] / 255
    var max = Math.max(r, g, b),
      min = Math.min(r, g, b)
    var l = (max + min) / 2,
      h = 0,
      s = 0
    if (max !== min) {
      var d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
      else if (max === g) h = (b - r) / d + 2
      else h = (r - g) / d + 4
      h *= 60
    }
    return [h, s, l]
  }
  function hslToRgb(hsl) {
    var h = (((hsl[0] % 360) + 360) % 360) / 360,
      s = hsl[1],
      l = hsl[2]
    if (s === 0) return [l * 255, l * 255, l * 255]
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s
    var p = 2 * l - q
    function f(t) {
      if (t < 0) t += 1
      if (t > 1) t -= 1
      if (t < 1 / 6) return p + (q - p) * 6 * t
      if (t < 1 / 2) return q
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
      return p
    }
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]
  }
  function hsl(h, s, l) {
    return rgbToHex(hslToRgb([h, s, l]))
  }
  function lum(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  }
  /** Contraste WCAG entre duas cores sólidas (#rrggbb). */
  function ratio(a, b) {
    var la = lum(a),
      lb = lum(b)
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
  }
  /** A cor que se vê quando `fg` é pintada com `alpha` (0 a 1) por cima de `bg`. */
  function over(fg, alpha, bg) {
    var f = hexToRgb(fg),
      b = hexToRgb(bg)
    return rgbToHex(
      [0, 1, 2].map(function (i) {
        return f[i] * alpha + b[i] * (1 - alpha)
      }),
    )
  }
  function minRatio(color, bgs) {
    return Math.min.apply(
      null,
      bgs.map(function (bg) {
        return ratio(color, bg)
      }),
    )
  }
  /** Clareia ('up') ou escurece ('down') até o contraste pedido contra todos os fundos. */
  function ensure(color, bgs, target, dir) {
    var hs = rgbToHsl(hexToRgb(color))
    var out = rgbToHex(hslToRgb(hs))
    for (var i = 0; i < 100 && minRatio(out, bgs) < target; i++) {
      hs[2] = dir === 'up' ? Math.min(1, hs[2] + 0.01) : Math.max(0, hs[2] - 0.01)
      out = rgbToHex(hslToRgb(hs))
    }
    return out
  }
  /** Texto sobre a cor de preenchimento: branco, o tom escuro da marca ou preto. */
  function readable(fill, ink) {
    var w = ratio('#ffffff', fill),
      k = ratio(ink, fill)
    if (Math.max(w, k) >= AA) return w >= k ? '#ffffff' : ink
    return w >= ratio('#000000', fill) ? '#ffffff' : '#000000'
  }

  /**
   * Gera os tokens dos dois temas para uma cor principal. Devolve também os fundos usados, para a
   * verificação de contraste.
   */
  function derive(primary) {
    var hs = rgbToHsl(hexToRgb(primary))
    var h = hs[0]
    var tint = hs[1] < 0.08 ? 0 : 1
    var ink = hsl(h, 0.25 * tint, 0.1)

    // Escuro
    var dApp = hsl(h, 0.3 * tint, 0.09)
    var dEnd = hsl(h, 0.3 * tint, 0.16)
    var dSurface = over('#ffffff', 0.05, dApp)
    var dRaised = over('#ffffff', 0.1, dApp)
    var dRaisedEnd = over('#ffffff', 0.1, dEnd)
    var dBgs = [dApp, dEnd, dSurface, dRaised, dRaisedEnd]
    var dPrimary = ensure(primary, dBgs, AA, 'up')
    var dark = {
      'bg-app': dApp,
      'bg-app-end': dEnd,
      'bg-surface': 'rgb(255 255 255 / 5%)',
      'bg-surface-raised': 'rgb(255 255 255 / 10%)',
      'content-primary': '#ffffff',
      'content-secondary': 'rgb(255 255 255 / 75%)',
      'content-muted': ensure('#8f8f8f', dBgs, AA, 'up'),
      'content-on-brand': readable(primary, ink),
      'brand-primary': dPrimary,
      'brand-fill': primary,
      'brand-primary-subtle': 'color-mix(in srgb, ' + dPrimary + ' 15%, transparent)',
      'line-subtle': 'rgb(255 255 255 / 25%)',
      'line-focus': dPrimary,
      'content-danger': '#f84b4b',
    }

    // Claro: fundo sempre branco
    var lSurface = hsl(h, 0.2 * tint, 0.97)
    var lRaised = hsl(h, 0.2 * tint, 0.935)
    var lBgs = ['#ffffff', lSurface, lRaised]
    var lPrimary = ensure(primary, lBgs, AA, 'down')
    var light = {
      'bg-app': '#ffffff',
      'bg-app-end': '#ffffff',
      'bg-surface': lSurface,
      'bg-surface-raised': lRaised,
      'content-primary': ink,
      'content-secondary': ensure(hsl(h, 0.12 * tint, 0.32), lBgs, AA, 'down'),
      'content-muted': ensure(hsl(h, 0.1 * tint, 0.45), lBgs, AA, 'down'),
      'content-on-brand': readable(primary, ink),
      'brand-primary': lPrimary,
      'brand-fill': primary,
      'brand-primary-subtle': 'color-mix(in srgb, ' + lPrimary + ' 12%, transparent)',
      'line-subtle': hsl(h, 0.1 * tint, 0.9),
      'line-focus': lPrimary,
      'content-danger': ensure('#f84b4b', lBgs, AA, 'down'),
    }
    return { dark: dark, light: light, darkBgs: dBgs, lightBgs: lBgs }
  }

  return {
    AA: AA,
    ratio: ratio,
    over: over,
    ensure: ensure,
    readable: readable,
    derive: derive,
    hexToRgb: hexToRgb,
    rgbToHsl: rgbToHsl,
  }
})
