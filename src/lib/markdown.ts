/**
 * Lecture d'un fichier Markdown : en-tête facultatif (« --- » puis « cle: valeur »), titre, description,
 * découpage en sections selon les titres (#, ##, ###…), en ignorant les blocs de code.
 */
import type { Section } from './types.js'

export interface MarkdownLu {
  meta: Record<string, string>
  /** Nombre de lignes de l'en-tête retiré, pour garder les vrais numéros de ligne. */
  decalage: number
  corps: string
}

/** Sépare l'en-tête « --- … --- » du corps. */
export function enTete(texte: string): MarkdownLu {
  const m = texte.match(/^---\n([\s\S]*?)\n---[ \t]*(\n|$)/)
  if (!m) return { meta: {}, decalage: 0, corps: texte }
  const meta: Record<string, string> = {}
  for (const l of m[1].split('\n')) {
    const kv = l.match(/^\s*([\p{L}\w-]+)\s*:\s*(.*)$/u)
    if (kv) meta[kv[1].toLowerCase()] = kv[2].trim().replace(/^["']|["']$/g, '')
  }
  return { meta, decalage: m[0].split('\n').length - (m[2] ? 1 : 0), corps: texte.slice(m[0].length) }
}

/** Un titre sans gras ni lien (sa numérotation « 3. » est gardée). */
export function titrePropre(s: string): string {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]{1,3}([^*_`]+)[*_`]{1,3}/g, '$1')
    .trim()
}

/** Le texte sans la mise en forme Markdown la plus courante (gras, liens, puces). */
export function sansMarkdown(s: string): string {
  return titrePropre(s)
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .trim()
}

/** Les sections du document. Le texte avant le premier titre forme une section au titre du document. */
export function sections(corps: string, titreDoc: string, decalage: number): Section[] {
  const lignes = corps.split('\n')
  const sortie: Section[] = []
  const pile: { niveau: number; titre: string }[] = []
  let courante: Section = { titre: titreDoc, niveau: 0, fil: titreDoc, ligne: 1 + decalage, texte: '' }
  let tampon: string[] = []
  let code = false
  const clore = () => {
    courante.texte = tampon.join('\n').trim()
    if (courante.niveau > 0 || courante.texte) sortie.push(courante)
    tampon = []
  }
  lignes.forEach((l, i) => {
    if (/^\s*(```|~~~)/.test(l)) code = !code
    const h = code ? null : l.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (!h) {
      tampon.push(l)
      return
    }
    clore()
    const niveau = h[1].length
    const titre = titrePropre(h[2])
    while (pile.length && pile[pile.length - 1].niveau >= niveau) pile.pop()
    pile.push({ niveau, titre })
    courante = { titre, niveau, fil: pile.map((p) => p.titre).join(' › '), ligne: i + 1 + decalage, texte: '' }
  })
  clore()
  return sortie
}

/** Le premier paragraphe de texte (pas un titre, pas un tableau), en une ligne de 220 caractères au plus. */
export function premierParagraphe(corps: string): string {
  const blocs = corps.split(/\n\s*\n/).map((b) => b.trim())
  const bloc = blocs.find((b) => b && !/^(#|\||```|---|<)/.test(b)) ?? ''
  const t = sansMarkdown(bloc).replace(/\s+/g, ' ')
  return t.length > 220 ? `${t.slice(0, 217)}…` : t
}

/** Les paragraphes d'une section (blocs séparés par une ligne vide), pour la recherche. */
export function paragraphes(texte: string): string[] {
  return texte
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
}
