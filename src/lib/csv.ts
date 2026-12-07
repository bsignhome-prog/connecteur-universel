/**
 * Lecture d'un CSV tel qu'Excel l'exporte : séparateur « ; » (Excel belge ou français), « , » ou tabulation,
 * détecté sur la ligne d'en-tête ; champs entre guillemets (avec « ; », retours à la ligne ou "" dedans) ;
 * BOM UTF-8 retiré. Chaque ligne garde son numéro dans le fichier, comme dans Excel.
 */
import type { Ligne } from './types.js'

/** Le séparateur le plus fréquent hors guillemets sur la première ligne. */
export function detecterSeparateur(texte: string): string {
  const premiere = texte.split('\n', 1)[0] ?? ''
  const comptes: Record<string, number> = { ';': 0, ',': 0, '\t': 0, '|': 0 }
  let entre = false
  for (const c of premiere) {
    if (c === '"') entre = !entre
    else if (!entre && c in comptes) comptes[c]++
  }
  const [meilleur, n] = Object.entries(comptes).sort((a, b) => b[1] - a[1])[0]
  return n > 0 ? meilleur : ';'
}

interface Enregistrement {
  ligne: number
  champs: string[]
}

function decouper(texte: string, sep: string): Enregistrement[] {
  const sortie: Enregistrement[] = []
  let champs: string[] = []
  let champ = ''
  let entre = false
  let ligne = 1
  let debut = 1
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i]
    if (entre) {
      if (c === '"' && texte[i + 1] === '"') {
        champ += '"'
        i++
      } else if (c === '"') entre = false
      else {
        if (c === '\n') ligne++
        champ += c
      }
    } else if (c === '"') entre = true
    else if (c === sep) {
      champs.push(champ)
      champ = ''
    } else if (c === '\n') {
      champs.push(champ)
      sortie.push({ ligne: debut, champs })
      champs = []
      champ = ''
      ligne++
      debut = ligne
    } else champ += c
  }
  if (champ !== '' || champs.length) {
    champs.push(champ)
    sortie.push({ ligne: debut, champs })
  }
  return sortie
}

export interface CsvLu {
  separateur: string
  colonnes: string[]
  lignes: Ligne[]
}

export function lireCsv(texte: string): CsvLu {
  const propre = texte.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const separateur = detecterSeparateur(propre)
  const enregistrements = decouper(propre, separateur).filter((e) => e.champs.some((c) => c.trim() !== ''))
  const [entete, ...reste] = enregistrements
  if (!entete) return { separateur, colonnes: [], lignes: [] }
  // En-têtes bruts : contenu.ts les rend uniques et nomme les vides (diagnostic.ts).
  const colonnes = entete.champs.map((c) => c.trim())
  const lignes = reste.map((e) => ({
    numero: e.ligne,
    valeurs: colonnes.map((_, i) => (e.champs[i] ?? '').trim()),
  }))
  return { separateur, colonnes, lignes }
}

export const NOM_SEPARATEUR: Record<string, string> = {
  ';': 'point-virgule',
  ',': 'virgule',
  '\t': 'tabulation',
  '|': 'barre verticale',
}
