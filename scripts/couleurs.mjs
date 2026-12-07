/**
 * Petits calculs de couleur pour le widget : la couleur d'un texte posé sur la couleur principale (noir ou blanc),
 * et une version assez foncée d'une couleur pour qu'elle reste lisible en texte sur fond blanc.
 * Ainsi, un participant qui choisit un jaune clair garde un widget lisible.
 */

export const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

function rgb(hex) {
  let h = hex.slice(1)
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

const enHex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')

/** Luminance relative (WCAG). */
function luminance(c) {
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contraste = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/** Le texte posé sur cette couleur : blanc ou presque noir, celui qui contraste le plus. */
export function texteSur(hex) {
  const c = rgb(hex)
  return contraste(c, [255, 255, 255]) >= contraste(c, [17, 17, 17]) ? '#ffffff' : '#111111'
}

/** La couleur, assombrie par pas jusqu'à un contraste de 4,5 sur blanc (texte lisible). */
export function lisibleSurBlanc(hex) {
  let c = rgb(hex)
  for (let i = 0; i < 20 && contraste(c, [255, 255, 255]) < 4.5; i++) c = c.map((v) => v * 0.9)
  return enHex(c)
}
