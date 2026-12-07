/**
 * Un petit lecteur de Markdown pour le widget : titres, paragraphes, listes, citations, tableaux, gras,
 * italique, code et liens. Construit des éléments DOM (le texte n'est jamais interprété comme du HTML).
 */
import { el, lien, tableau } from './dom.js'

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s)<>]+|(?<![\w*])\*[^*\s][^*]*\*(?![\w*]))/g

/** Le texte d'une ligne, avec gras, italique, code et liens. */
export function enLigne(texte: string): (Node | string)[] {
  const sortie: (Node | string)[] = []
  let dernier = 0
  for (const m of texte.matchAll(INLINE)) {
    const t = m[0]
    if (m.index! > dernier) sortie.push(texte.slice(dernier, m.index))
    dernier = m.index! + t.length
    if (t.startsWith('**') || t.startsWith('__')) sortie.push(el('strong', '', t.slice(2, -2)))
    else if (t.startsWith('`')) sortie.push(el('code', '', t.slice(1, -1)))
    else if (t.startsWith('[')) {
      const [, txt, url] = t.match(/^\[([^\]]+)\]\((.+)\)$/)!
      sortie.push(lien(txt, url))
    } else if (t.startsWith('http')) sortie.push(lien(t, t))
    else sortie.push(el('em', '', t.slice(1, -1)))
  }
  if (dernier < texte.length) sortie.push(texte.slice(dernier))
  return sortie
}

const cellules = (ligne: string) =>
  ligne.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'))

/** Retire l'en-tête « --- description: … --- » et les commentaires <!-- … -->. */
function nettoyer(src: string): string[] {
  let lignes = src.replace(/<!--[\s\S]*?-->/g, '').split('\n')
  if (lignes[0]?.trim() === '---') {
    const fin = lignes.findIndex((l, i) => i > 0 && l.trim() === '---')
    if (fin > 0 && fin < 40) lignes = lignes.slice(fin + 1)
  }
  return lignes
}

export function markdown(src: string): HTMLElement[] {
  const lignes = nettoyer(src)
  const blocs: HTMLElement[] = []
  let paragraphe: string[] = []
  const finirParagraphe = () => {
    if (paragraphe.length) {
      const p = el('p')
      p.append(...enLigne(paragraphe.join(' ')))
      blocs.push(p)
    }
    paragraphe = []
  }

  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i]
    const titre = l.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    const item = l.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/)
    if (!l.trim()) { finirParagraphe(); continue }
    if (titre) {
      finirParagraphe()
      const h = el(`h${Math.min(titre[1].length + 1, 5)}` as 'h2')
      h.append(...enLigne(titre[2]))
      blocs.push(h)
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) {
      finirParagraphe()
      blocs.push(el('hr'))
    } else if (l.trim().startsWith('|')) {
      finirParagraphe()
      const rangs: string[][] = []
      for (; i < lignes.length && lignes[i].trim().startsWith('|'); i++) {
        if (!/^\|?[\s:|-]+\|?$/.test(lignes[i].trim())) rangs.push(cellules(lignes[i]))
      }
      i--
      if (rangs.length) blocs.push(tableau(rangs[0], rangs.slice(1), false))
    } else if (l.startsWith('>')) {
      finirParagraphe()
      const q = el('blockquote')
      const texte: string[] = []
      for (; i < lignes.length && lignes[i].startsWith('>'); i++) texte.push(lignes[i].replace(/^>\s?/, ''))
      i--
      q.append(...enLigne(texte.join(' ')))
      blocs.push(q)
    } else if (item) {
      finirParagraphe()
      const liste = el(/\d/.test(item[1]) ? 'ol' : 'ul')
      for (; i < lignes.length; i++) {
        const m = lignes[i].match(/^\s*([-*+]|\d+[.)])\s+(.*)$/)
        if (m) {
          const li = el('li')
          li.append(...enLigne(m[2]))
          liste.append(li)
        } else if (/^\s{2,}\S/.test(lignes[i]) && liste.lastElementChild) {
          liste.lastElementChild.append(' ', ...enLigne(lignes[i].trim()))
        } else break
      }
      i--
      blocs.push(liste)
    } else {
      paragraphe.push(l.trim())
    }
  }
  finirParagraphe()
  return blocs
}
